// Convierte un archivo de subtítulos en las frases que se ven en pantalla. Sin React.
import { parseSrt, type Caption } from "@remotion/captions";

export type Palabra = { texto: string; desde: number; hasta: number }; // en milisegundos
export type Frase = { palabras: Palabra[]; desde: number; hasta: number };
export type Leidos = { bloques: Palabra[][]; exactos: boolean }; // exactos: hay tiempo real de cada palabra

const MIN_MS = 1500; // lo mínimo que una frase queda en pantalla, si la siguiente lo permite
const PAUSA_MS = 600; // un silencio más largo que esto corta la frase

// Reparte la duración de una frase entre sus palabras según el largo de cada una.
const repartir = (texto: string, desde: number, hasta: number): Palabra[] => {
  const ps = texto.split(/\s+/).filter(Boolean);
  const total = ps.reduce((s, p) => s + p.length + 1, 0);
  let t = desde;
  return ps.map((p) => {
    const d = ((hasta - desde) * (p.length + 1)) / total;
    const palabra = { texto: p, desde: t, hasta: t + d };
    t += d;
    return palabra;
  });
};

// .srt (una frase por bloque) o .json con el formato Caption de Remotion (una palabra o parte
// de palabra por elemento; las que empiezan una palabra nueva llevan un espacio adelante).
export const leerSubtitulos = (archivo: string, contenido: string): Leidos => {
  if (contenido.includes("\uFFFD")) throw new Error(`${archivo}: no está en UTF-8, se perderían los acentos. Guardalo como UTF-8.`);
  const limpio = contenido.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();

  if (/\.json$/i.test(archivo)) {
    const caps = JSON.parse(limpio) as Caption[];
    if (!Array.isArray(caps)) throw new Error(`${archivo}: tiene que ser una lista de { text, startMs, endMs }.`);
    const palabras: Palabra[] = [];
    for (const c of caps) {
      const texto = c.text.trim();
      if (!texto) continue;
      const previa = palabras[palabras.length - 1];
      if (previa && !/^\s/.test(c.text)) { previa.texto += texto; previa.hasta = c.endMs; }
      else palabras.push({ texto, desde: c.startMs, hasta: c.endMs });
    }
    return { bloques: palabras.length ? [palabras] : [], exactos: true };
  }

  // Algunos programas escriben los milisegundos con punto en vez de coma.
  const srt = limpio.replace(/^.*-->.*$/gm, (l) => l.replace(/(\d)\.(\d{3})/g, "$1,$2"));
  if (!/-->/.test(srt)) throw new Error(`${archivo}: no parece un .srt (no tiene tiempos).`);
  const { captions } = parseSrt({ input: srt });
  return {
    bloques: captions.map((c) => repartir(c.text.replace(/<[^>]+>/g, ""), c.startMs, c.endMs)).filter((b) => b.length),
    exactos: false,
  };
};

// Parte cada bloque en frases de hasta `max` palabras. Corta en los puntos y en las pausas, y si
// una oración es larga la divide en partes parejas, para que no quede una palabra suelta.
export const armarFrases = (bloques: Palabra[][], max = 7): Frase[] => {
  const frases: Frase[] = [];
  for (const bloque of bloques) {
    const oraciones: Palabra[][] = [[]];
    bloque.forEach((p, i) => {
      oraciones[oraciones.length - 1].push(p);
      const sig = bloque[i + 1];
      if (sig && (/[.!?…]["»”)]?$/.test(p.texto) || sig.desde - p.hasta > PAUSA_MS)) oraciones.push([]);
    });
    for (const o of oraciones) {
      const partes = Math.ceil(o.length / max);
      let i = 0;
      for (let n = partes; n > 0; n--) {
        const quedan = o.length - i;
        let largo = Math.ceil(quedan / n);
        // Si hay una coma cerca del corte, se corta ahí.
        if (n > 1) for (const d of [0, -1, 1, -2]) {
          const l = largo + d;
          if (l >= 2 && l <= max && quedan - l <= max * (n - 1) && /[,;:]$/.test(o[i + l - 1].texto)) { largo = l; break; }
        }
        const palabras = o.slice(i, i + largo);
        frases.push({ palabras, desde: palabras[0].desde, hasta: palabras[palabras.length - 1].hasta });
        i += largo;
      }
    }
  }
  frases.sort((a, b) => a.desde - b.desde);
  // Nunca dos a la vez, y cada una se queda lo suficiente para leerla.
  frases.forEach((f, i) => {
    const tope = frases[i + 1]?.desde ?? Infinity;
    f.hasta = Math.min(Math.max(f.hasta, f.desde + MIN_MS), tope);
    if (tope - f.hasta < 250) f.hasta = tope; // sin parpadeo entre frases seguidas
  });
  return frases;
};
