// Lee los estilos del sitio del cliente y arma su marca.
//   node herramientas/extraer-marca.mjs <cliente> [--rehacer]
// Siempre reescribe marca/extraida.json (todo lo que encontró, en bruto).
// marca/marca.json (la que usan las piezas) se crea solo la primera vez, con roles propuestos;
// después se edita a mano. --rehacer la vuelve a proponer desde cero.
import fs from "node:fs";
import path from "node:path";
import { args, escribirJson, leerProyecto, salir } from "./comun.mjs";

const { pos, op } = args();
const slug = pos[0] ?? salir("Uso: node herramientas/extraer-marca.mjs <cliente> [--rehacer]");
const { dir, p, resolver } = leerProyecto(slug);

// ---------- Color ----------
const NOMBRES = { white: "#ffffff", black: "#000000" };
const color = (v) => {
  v = (NOMBRES[v?.trim().toLowerCase()] ?? v ?? "").trim();
  let m = v.match(/^#([0-9a-f]{3,8})$/i);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = h.split("").map((x) => x + x).join("");
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
  }
  m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i);
  if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] ? (m[4].endsWith("%") ? parseFloat(m[4]) / 100 : +m[4]) : 1 };
  return null;
};
const hex = ({ r, g, b }) => "#" + [r, g, b].map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");
const lum = ({ r, g, b }) => {
  const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const sat = ({ r, g, b }) => { const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, l = (mx + mn) / 2; return mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)); };
const mezcla = (a, b, t) => ({ r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t, a: 1 });
const rgba = (c, a) => `rgba(${c.r},${c.g},${c.b},${a})`;
const BLANCO = { r: 255, g: 255, b: 255, a: 1 }, NEGRO = { r: 0, g: 0, b: 0, a: 1 };

// ---------- Leer archivos ----------
const estilos = (p.estilos ?? []).map(resolver);
const htmls = (p.fuentesHtml ?? []).map(resolver);
const faltan = [...estilos, ...htmls].filter((f) => !fs.existsSync(f));
if (faltan.length) salir(`No encuentro:\n  ${faltan.join("\n  ")}\nRevisá "estilos" y "fuentesHtml" en proyecto.json.`);
if (!estilos.length) salir(`proyecto.json no tiene "estilos": poné la ruta del CSS del sitio.`);

const css = estilos.map((f) => fs.readFileSync(f, "utf8")).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
const textoHtml = htmls.map((f) => fs.readFileSync(f, "utf8")).join("\n");

// Variables: vale la primera definición (la del tema por defecto).
const vars = {};
for (const m of css.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) if (!(m[1] in vars)) vars[m[1]] = m[2].trim();
const resolverVar = (v, n = 0) => (n > 8 ? v : v.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)/g, (_, k, def) => resolverVar(vars[k] ?? def ?? "", n + 1)));

const paleta = {};
for (const [k, v] of Object.entries(vars)) {
  const r = resolverVar(v);
  if (color(r)) paleta[k.slice(2)] = r;
}

// Tipografías: Google Fonts del sitio, y qué familia usa cada tipo de selector.
const urls = [...new Set([...(textoHtml + "\n" + css).matchAll(/https:\/\/fonts\.googleapis\.com\/css2?\?[^"'\s)<>`]+/g)].map((m) => m[0].replace(/&amp;/g, "&")))];
const google = {};
for (const u of urls) {
  for (const fam of new URL(u).searchParams.getAll("family")) {
    const [nombre, ejes] = fam.split(":");
    const g = (google[nombre] ??= { familia: nombre, pesos: new Set(), italicas: new Set() });
    if (!ejes) { g.pesos.add(400); continue; }
    const [claves, valores] = ejes.split("@");
    const cs = claves.split(",");
    for (const tupla of (valores ?? "").split(";")) {
      const vs = tupla.split(",");
      const ital = cs.includes("ital") ? vs[cs.indexOf("ital")] === "1" : false;
      const w = cs.includes("wght") ? vs[cs.indexOf("wght")] : "400";
      for (const peso of w.includes("..") ? [400, 500, 600, 700, 800, 900].filter((x) => x >= +w.split("..")[0] && x <= +w.split("..")[1]) : [+w]) {
        (ital ? g.italicas : g.pesos).add(peso);
      }
    }
  }
}

const usos = {}; // familia → { titulo, cuerpo, total, generica }
const primera = (stack) => {
  const s = resolverVar(stack).split(",").map((x) => x.trim().replace(/^["']|["']$/g, ""));
  return { familia: s[0], generica: s.find((x) => /^(serif|sans-serif|monospace|cursive)$/.test(x)) ?? "" };
};
for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const sel = m[1].trim();
  const ff = m[2].match(/font-family\s*:\s*([^;]+)/);
  if (!ff || sel.startsWith("@font-face")) continue;
  const { familia, generica } = primera(ff[1]);
  if (!familia || /^(inherit|initial|serif|sans-serif|system-ui)$/.test(familia)) continue;
  const u = (usos[familia] ??= { titulo: 0, cuerpo: 0, total: 0, generica });
  u.total++;
  if (/\bh[1-3]\b|titul|title|heading|display|hero/i.test(sel)) u.titulo++;
  if (/(^|,)\s*(body|html|p)\s*(,|$)/i.test(sel)) u.cuerpo++;
}
for (const [k, v] of Object.entries(vars)) {
  if (!/font|titul|texto|cuerpo|body|heading/i.test(k) || !/["']|serif/.test(v)) continue;
  const { familia, generica } = primera(v);
  const u = (usos[familia] ??= { titulo: 0, cuerpo: 0, total: 0, generica });
  u.total += 2;
  if (/titul|heading|display/i.test(k)) u.titulo += 3;
  if (/texto|cuerpo|body/i.test(k)) u.cuerpo += 3;
}

const familias = [...new Set([...Object.keys(google), ...Object.keys(usos)])].map((f) => ({
  familia: f,
  enGoogle: f in google,
  pesos: [...(google[f]?.pesos ?? [])].sort((a, b) => a - b),
  italicas: [...(google[f]?.italicas ?? [])].sort((a, b) => a - b),
  ...(usos[f] ?? { titulo: 0, cuerpo: 0, total: 0, generica: "" }),
})).sort((a, b) => b.total - a.total);

escribirJson(path.join(dir, "marca", "extraida.json"), { fuentes: [...estilos, ...htmls], paleta, familias, googleFonts: urls });
console.log(`✓ marca/extraida.json: ${Object.keys(paleta).length} colores, ${familias.length} familias, ${urls.length} enlaces de Google Fonts.`);

// ---------- Propuesta de roles ----------
const destino = path.join(dir, "marca", "marca.json");
if (fs.existsSync(destino) && !op.rehacer) {
  console.log("· marca/marca.json ya existe: no la toco (usá --rehacer para proponerla de nuevo).");
  process.exit(0);
}

const notas = [];
const opacos = Object.entries(paleta).map(([k, v]) => ({ k, c: color(resolverVar(v)) })).filter((x) => x.c.a === 1);
const unicos = [...new Map(opacos.map((x) => [hex(x.c), x])).values()];
if (!unicos.length) salir("No encontré colores en el CSS. Completá marca/marca.json a mano.");

let fondo = unicos.reduce((a, b) => (lum(b.c) < lum(a.c) ? b : a));
const claros = unicos.filter((x) => lum(x.c) > 0.75);
const texto = claros.filter((x) => hex(x.c) !== "#ffffff").sort((a, b) => lum(b.c) - lum(a.c))[0] ?? claros[0] ?? { k: "(agregado)", c: { r: 247, g: 243, b: 238, a: 1 } };
const candidatos = unicos.filter((x) => x !== fondo && x !== texto && lum(x.c) > 0.02 && lum(x.c) < 0.75);
const acento = candidatos.sort((a, b) => sat(b.c) * (1 - Math.abs(lum(b.c) - 0.18)) - sat(a.c) * (1 - Math.abs(lum(a.c) - 0.18)))[0] ?? texto;

let cFondo = fondo.c;
if (lum(cFondo) > 0.1) {
  cFondo = mezcla(acento.c, NEGRO, 0.82);
  notas.push(`El sitio no tiene un color oscuro: el fondo es el acento (${acento.k}) muy oscurecido.`);
} else if (lum(cFondo) > 0.015) {
  cFondo = mezcla(cFondo, NEGRO, 0.35);
  notas.push(`El fondo es --${fondo.k} oscurecido un 35 % para que el texto claro resalte.`);
}
let claro = acento.c;
for (let i = 0; i < 12 && contraste(claro, cFondo) < 3.2; i++) claro = mezcla(claro, BLANCO, 0.08);
if (hex(claro) !== hex(acento.c)) notas.push(`acentoClaro es --${acento.k} aclarado para que se lea sobre el fondo.`);

// Tipografías por rol
const porRol = (campo) => familias.filter((f) => f[campo] > 0).sort((a, b) => b[campo] - a[campo])[0];
const ft = porRol("titulo") ?? familias[0];
const fx = porRol("cuerpo") ?? familias.find((f) => f !== ft) ?? ft;
const pesoHasta = (f, max) => (f?.pesos.filter((w) => w <= max).pop() ?? 400);
const conItalica = [ft, fx, ...familias].find((f) => f?.italicas.length && f.generica !== "sans-serif");
const fd = conItalica ?? ft;
const sans = familias.find((f) => f.generica === "sans-serif" || /sans|inter|grotesk|helvetica|arial/i.test(f.familia)) ?? fx;
if (!ft) salir("No encontré tipografías en el sitio. Completá marca/marca.json a mano.");
if (!conItalica) notas.push(`Ninguna tipografía del sitio trae itálica: "destacado" usa ${fd.familia} en itálica pedida aparte (puede no existir).`);
if (!familias.some((f) => f.enGoogle)) notas.push("Las tipografías no vienen de Google Fonts: copiá los archivos a marca/fuentes/ y declaralos en fuentesLocales.");

const googleFonts = [...urls];
if (fd.enGoogle && !fd.italicas.length) googleFonts.push(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(fd.familia).replace(/%20/g, "+")}:ital@1&display=swap`);

// Logo
let logo = "marca/logo.png";
if (p.logo) {
  const src = resolver(p.logo);
  if (fs.existsSync(src)) {
    logo = `marca/logo${path.extname(src).toLowerCase()}`;
    fs.copyFileSync(src, path.join(dir, logo));
  } else notas.push(`No encontré el logo en ${src}.`);
} else notas.push("Falta el logo: poné su ruta en proyecto.json (\"logo\") y volvé a correr con --rehacer, o copialo a marca/logo.png.");

const sc = (f) => /\bSC$/.test(f.familia);
const marca = {
  colores: {
    fondo: hex(cFondo),
    superficie: hex(mezcla(mezcla(cFondo, acento.c, 0.12), BLANCO, 0.03)),
    texto: hex(texto.c),
    acento: hex(acento.c),
    acentoClaro: hex(claro),
    suave: rgba(texto.c, 0.72),
    filete: rgba(texto.c, 0.3),
  },
  fuentes: {
    titulo: { familia: ft.familia, peso: pesoHasta(ft, 700) },
    destacado: { familia: fd.familia, peso: fd.italicas.length ? fd.italicas.filter((w) => w <= 600).pop() ?? fd.italicas[0] : 400, estilo: "italic" },
    texto: { familia: fx.familia, peso: pesoHasta(fx, 500) },
    etiqueta: { familia: sans.familia, peso: pesoHasta(sans, 600), mayusculas: !sc(sans), espaciado: "0.2em" },
  },
  googleFonts,
  logo,
  logoEnCirculo: true,
  _origen: {
    fondo: `--${fondo.k}`, texto: `--${texto.k}`, acento: `--${acento.k}`,
    notas: [...notas, "Revisar con el cliente antes de la primera pieza. logoEnCirculo: false si el logo ya se lee sobre el fondo."],
  },
};
escribirJson(destino, marca);
console.log(`✓ marca/marca.json propuesta:
   fondo ${marca.colores.fondo} · texto ${marca.colores.texto} · acento ${marca.colores.acento} (claro ${marca.colores.acentoClaro})
   título ${ft.familia} · destacado ${fd.familia} itálica · texto ${fx.familia} · etiqueta ${sans.familia}`);
for (const n of notas) console.log(`   ! ${n}`);
