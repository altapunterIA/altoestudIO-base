// Corta y prepara el material para Remotion. Los originales no se tocan.
//   node herramientas/preparar-medios.mjs <cliente> [pieza] [--forzar]
// Lee medios.json del cliente y la clave "medios" de las piezas JSON:
//   "clips": { "frente": { "fuente": "{material}/VIDEO.MP4", "desde": 12.5, "dur": 5, "vel": 1, "x": 0.5, "y": 0.5 } }
//   "fotos": { "grupo": "{material}/fotos/grupo.jpg" }
//            con "audio": true el clip conserva su sonido
//   "voces": { "relato": "{material}/voz.m4a" }  o  { "fuente": …, "desde": 2, "dur": 18, "nivelar": false }
// Salida: proyectos/<cliente>/medios/clips/<nombre>.mp4 (1080×1920, 30 fps, sin audio salvo que se pida)
//         proyectos/<cliente>/medios/voces/<nombre>.wav  (48 kHz, volumen parejo a -16 LUFS)
//         proyectos/<cliente>/medios/fotos/<nombre>.jpg  (lado mayor ≤ 2160)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { args, correr, escribirJson, leerJson, leerProyecto, salir } from "./comun.mjs";

const { pos, op } = args();
const slug = pos[0] ?? salir("Uso: node herramientas/preparar-medios.mjs <cliente> [pieza] [--forzar]");
const { dir, p, resolver } = leerProyecto(slug);

const clips = {}, fotos = {}, voces = {};
const sumar = (m) => { Object.assign(clips, m?.clips ?? {}); Object.assign(fotos, m?.fotos ?? {}); Object.assign(voces, m?.voces ?? {}); };
const catalogo = path.join(dir, "medios.json");
if (fs.existsSync(catalogo)) sumar(leerJson(catalogo));
const piezas = path.join(dir, "piezas");
for (const f of fs.existsSync(piezas) ? fs.readdirSync(piezas) : []) {
  if (!f.endsWith(".json") || (pos[1] && f !== `${pos[1]}.json`)) continue;
  sumar(leerJson(path.join(piezas, f)).medios);
}
if (!Object.keys(clips).length && !Object.keys(fotos).length && !Object.keys(voces).length) salir("No hay medios declarados (medios.json o \"medios\" en la pieza).");

const registro = path.join(dir, "medios", ".hechos.json");
const hechos = fs.existsSync(registro) ? leerJson(registro) : {};
const huella = (o) => crypto.createHash("md5").update(JSON.stringify(o) + (p.grade ?? "")).digest("hex").slice(0, 10);
const listo = (clave, salida, spec) => !op.forzar && fs.existsSync(salida) && hechos[clave] === huella(spec);

const esHdr = (f) => {
  const r = correr("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer", "-of", "csv=p=0", f], { silencio: true, tolerar: true });
  return /smpte2084|arib-std-b67/.test(r.stdout ?? "");
};
const tieneAudio = (f) => !!correr("ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=codec_type", "-of", "csv=p=0", f], { silencio: true }).stdout.trim();
const tramo = (c) => ["-ss", String(c.desde ?? 0), ...(c.dur ? ["-t", String(c.dur)] : c.hasta ? ["-t", String(c.hasta - (c.desde ?? 0))] : [])];
// atempo acepta de 0,5 en adelante: para más lento se encadena.
const tempo = (v) => (v === 1 ? [] : v < 0.5 ? ["atempo=0.5", ...tempo(v / 0.5)] : [`atempo=${v}`]);
const TONEMAP = "zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p";

let n = 0;
for (const [nombre, c] of Object.entries(clips)) {
  const salida = path.join(dir, "medios", "clips", `${nombre}.mp4`);
  if (listo(`clip:${nombre}`, salida, c)) continue;
  const fuente = resolver(c.fuente);
  if (!fs.existsSync(fuente)) salir(`Clip "${nombre}": no existe ${fuente}`);
  const W = c.ancho ?? 1080, H = c.alto ?? 1920, vel = c.vel ?? 1;
  const filtros = [
    esHdr(fuente) && TONEMAP,
    vel !== 1 && `setpts=PTS/${vel}`,
    `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos`,
    `crop=${W}:${H}:(iw-${W})*${c.x ?? 0.5}:(ih-${H})*${c.y ?? 0.5}`,
    "fps=30",
    p.grade || null,
    "format=yuv420p",
  ].filter(Boolean).join(",");
  const entrada = [...tramo(c), "-i", fuente];
  if (c.audio && !tieneAudio(fuente)) salir(`Clip "${nombre}": pide "audio" pero ${fuente} no tiene sonido.`);
  const sonido = c.audio ? ["-af", [...tempo(vel), "aresample=48000"].join(","), "-ac", "2", "-c:a", "aac", "-b:a", "192k"] : ["-an"];
  fs.mkdirSync(path.dirname(salida), { recursive: true });
  console.log(`· clip ${nombre}`);
  correr("ffmpeg", ["-y", "-v", "error", ...entrada, "-vf", filtros, ...sonido, "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-g", "15", "-movflags", "+faststart", salida]);
  hechos[`clip:${nombre}`] = huella(c);
  n++;
}

for (const [nombre, f] of Object.entries(fotos)) {
  const spec = typeof f === "string" ? { fuente: f } : f;
  const salida = path.join(dir, "medios", "fotos", `${nombre}.jpg`);
  if (listo(`foto:${nombre}`, salida, spec)) continue;
  const fuente = resolver(spec.fuente);
  if (!fs.existsSync(fuente)) salir(`Foto "${nombre}": no existe ${fuente}`);
  const max = spec.max ?? 2160;
  fs.mkdirSync(path.dirname(salida), { recursive: true });
  console.log(`· foto ${nombre}`);
  correr("ffmpeg", ["-y", "-v", "error", "-i", fuente, "-vf", `scale='if(gt(iw,ih),min(${max},iw),-2)':'if(gt(iw,ih),-2,min(${max},ih))':flags=lanczos`, "-frames:v", "1", "-q:v", "2", salida]);
  hechos[`foto:${nombre}`] = huella(spec);
  n++;
}

for (const [nombre, v] of Object.entries(voces)) {
  const spec = typeof v === "string" ? { fuente: v } : v;
  const salida = path.join(dir, "medios", "voces", `${nombre}.wav`);
  if (listo(`voz:${nombre}`, salida, spec)) continue;
  const fuente = resolver(spec.fuente);
  if (!fs.existsSync(fuente)) salir(`Voz "${nombre}": no existe ${fuente}`);
  if (!tieneAudio(fuente)) salir(`Voz "${nombre}": ${fuente} no tiene sonido.`);
  const filtros = [spec.nivelar !== false && "loudnorm=I=-16:TP=-1.5:LRA=11", "aresample=48000"].filter(Boolean).join(",");
  fs.mkdirSync(path.dirname(salida), { recursive: true });
  correr("ffmpeg", ["-y", "-v", "error", ...tramo(spec), "-i", fuente, "-vn", "-af", filtros, "-c:a", "pcm_s16le", salida]);
  const dur = correr("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", salida], { silencio: true }).stdout.trim();
  console.log(`· voz ${nombre} (${Number(dur).toFixed(1)} s: el reel tiene que durar al menos eso)`);
  hechos[`voz:${nombre}`] = huella(spec);
  n++;
}

escribirJson(registro, hechos);
console.log(`✓ ${n} archivo(s) preparado(s) en proyectos/${slug}/medios/ (${Object.keys(clips).length} clips, ${Object.keys(fotos).length} fotos y ${Object.keys(voces).length} voces declarados).`);
