// Exporta una pieza (todos sus formatos) a <carpeta del cliente>/altoestudIO/salida/.
//   node herramientas/render.mjs <cliente> <pieza> [--formato post] [--escala 0.5] [--audio]
// Videos: MP4 H.264 yuv420p listo para Instagram, más una hoja de contacto para revisar.
// Fijas: PNG y JPG.
// Si una tipografía de la marca no cargó, la pieza sale igual y se avisa al final (ver marca.tsx).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { renderStill, selectComposition } from "@remotion/renderer";
import { RAIZ, args, carpetaDe, correr, datosDe, leerJson, registro, salir } from "./comun.mjs";

const { pos, op } = args();
const [slug, pieza] = pos;
if (!slug) salir("Uso: node herramientas/render.mjs <cliente> <pieza> [--formato post] [--escala 0.5] [--audio]");
const dir = carpetaDe(slug);
const CLI = path.join(RAIZ, "node_modules", "@remotion", "cli", "remotion-cli.js");

// Se empaqueta una sola vez y todo lo demás sale de ahí. La carpeta pública es la real del cliente
// (no el acceso): Remotion la copia y no puede recrear accesos.
const PAQUETE = fs.mkdtempSync(path.join(os.tmpdir(), "altoestudio-"));
process.on("exit", () => fs.rmSync(PAQUETE, { recursive: true, force: true }));
correr(process.execPath, [CLI, "bundle", "motor/index.ts", "--out-dir", PAQUETE, "--public-dir", path.resolve(datosDe(registro()[slug])), "--log=error"], { silencio: true });

// Avisos de marca.tsx: llegan por la consola del navegador, uno por pestaña.
const avisos = new Set();
const anotar = (texto) => {
  for (const m of (texto ?? "").matchAll(/\[altoestudio:tipografia\] (.+)/g)) avisos.add(m[1].trim());
};

const composiciones = () => {
  const r = correr(process.execPath, [CLI, "compositions", PAQUETE], { silencio: true });
  return r.stdout.split("\n").map((l) => l.trim().split(/\s+/)).filter((t) => /^[a-z0-9-]+$/.test(t[0] ?? "") && t.length >= 3)
    .map((t) => ({ id: t[0], fija: t.includes("Still") }));
};

const todas = composiciones().filter((c) => c.id.startsWith(`${slug}-`));
if (!pieza) {
  console.log(`Piezas de ${slug}:\n  ${todas.map((c) => c.id.slice(slug.length + 1) + (c.fija ? "  (fija)" : "")).join("\n  ") || "(ninguna)"}`);
  process.exit(0);
}
const base = `${slug}-${pieza}`;
let elegidas = todas.filter((c) => c.id === base || c.id.startsWith(`${base}-`));
if (op.formato) elegidas = elegidas.filter((c) => c.id.endsWith(`-${op.formato}`));
if (!elegidas.length) salir(`No hay ninguna pieza "${pieza}" en ${slug}. Hay: ${todas.map((c) => c.id.slice(slug.length + 1)).join(", ") || "(ninguna)"}`);

const json = path.join(dir, "piezas", `${pieza}.json`);
if (!op.audio && fs.existsSync(json) && leerJson(json).voz) console.warn("! La pieza tiene voz pero se exporta muda: agregá --audio para que se escuche.");

const salida = path.join(dir, "salida");
fs.mkdirSync(salida, { recursive: true });
const escala = Number(op.escala ?? 1);
const navegador = process.env.ALTOESTUDIO_NAVEGADOR || undefined;
// Ruta en la carpeta del cliente, que es donde queda de verdad lo exportado.
const real = (f) => path.join(path.resolve(datosDe(registro()[slug])), path.relative(dir, f));

for (const c of elegidas) {
  if (c.fija) {
    const png = path.join(salida, `${c.id}.png`);
    // Por código y no con el comando "still", que se guarda los avisos de la consola.
    const comun = { serveUrl: PAQUETE, browserExecutable: navegador, logLevel: "error", onBrowserLog: (l) => anotar(l.text) };
    const composition = await selectComposition({ ...comun, id: c.id });
    await renderStill({ ...comun, composition, output: png, imageFormat: "png", scale: escala });
    correr("ffmpeg", ["-y", "-v", "error", "-i", png, "-q:v", "2", png.replace(/\.png$/, ".jpg")]);
    console.log(`✓ ${real(png)} (+ .jpg)`);
  } else {
    const mp4 = path.join(salida, `${c.id}.mp4`);
    const tmp = mp4.replace(/\.mp4$/, ".tmp.mp4");
    const r = correr(process.execPath, [CLI, "render", PAQUETE, c.id, tmp, "--scale", String(escala), ...(op.audio ? [] : ["--muted"]), "--log=error"], { silencio: true });
    anotar(r.stderr);
    const otros = r.stderr.split("\n").filter((l) => l.trim() && !l.includes("[altoestudio:tipografia]")).join("\n");
    if (otros) console.error(otros);
    correr("ffmpeg", ["-y", "-v", "error", "-i", tmp, "-c", "copy", "-movflags", "+faststart", mp4]);
    fs.rmSync(tmp);
    correr(process.execPath, [path.join(RAIZ, "herramientas", "hoja.mjs"), mp4]);
    console.log(`✓ ${real(mp4)}`);
  }
}

if (avisos.size) console.error(`\n⚠ TIPOGRAFÍAS: revisá antes de entregar.\n${[...avisos].map((a) => `  · ${a}`).join("\n")}\n`);
