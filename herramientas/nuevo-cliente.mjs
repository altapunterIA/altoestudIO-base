// Da de alta un cliente: crea <carpeta del cliente>/altoestudIO/, lo anota en clientes.json,
// crea el acceso proyectos/<cliente> y, si se le da el sitio, saca la marca de ahí.
//   node herramientas/nuevo-cliente.mjs <cliente> --carpeta <carpeta del cliente> --nombre "Nombre completo"
//        [--corto "Nombre"] [--sitio <carpeta del sitio>] [--material <carpeta de fotos y videos>]
// Sin --carpeta se usa la del sitio.
import fs from "node:fs";
import path from "node:path";
import { PLANTILLA, PROYECTOS, RAIZ, REGISTRO, SUBCARPETA, args, correr, datosDe, enlazar, escribirJson, leerJson, registro, registroCrudo, salir, slugDe } from "./comun.mjs";

const { pos, op } = args();
const carpetaCliente = op.carpeta ?? op.sitio;
if (!pos[0] || !carpetaCliente) salir(`Uso: node herramientas/nuevo-cliente.mjs <cliente> --carpeta <carpeta del cliente> --nombre "Nombre completo" [--corto "Nombre"] [--sitio <carpeta>] [--material <carpeta>]`);
const slug = slugDe(pos[0]);
const raizCliente = path.resolve(carpetaCliente);
if (!fs.existsSync(raizCliente)) salir(`No existe ${raizCliente}.`);
if (registro()[slug]) salir(`"${slug}" ya está registrado en clientes.json (${registro()[slug]}).`);
const destino = datosDe(raizCliente);
if (fs.existsSync(destino)) salir(`Ya existe ${destino}. Si es de este cliente, agregalo a clientes.json y corré npm run enlazar.`);

fs.cpSync(PLANTILLA, destino, { recursive: true });
escribirJson(REGISTRO, { ...registroCrudo(), [slug]: raizCliente.split(path.sep).join("/") });
enlazar();
const dir = path.join(PROYECTOS, slug);
const p = leerJson(path.join(dir, "proyecto.json"));
p.nombre = op.nombre ?? pos[0];
p.nombreCorto = op.corto ?? p.nombre;

const IGNORAR = new Set(["node_modules", ".git", "dist", "build", ".next", ".remotion", "out", SUBCARPETA]);
const recorrer = (d, prof = 0, acc = []) => {
  if (prof > 3) return acc;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (IGNORAR.has(e.name) || e.name.startsWith(".")) continue;
    const f = path.join(d, e.name);
    if (e.isDirectory()) recorrer(f, prof + 1, acc);
    else acc.push(f);
  }
  return acc;
};
const rel = (f) => "{sitio}/" + path.relative(p.carpetas.sitio, f).split(path.sep).join("/");

if (op.sitio) {
  const sitio = path.resolve(op.sitio);
  if (!fs.existsSync(sitio)) salir(`No existe ${sitio}.`);
  p.carpetas.sitio = sitio.split(path.sep).join("/");
  const todos = recorrer(sitio);

  const css = todos.filter((f) => f.endsWith(".css") && !f.endsWith(".min.css"));
  const principales = css.filter((f) => /^(styles?|main|site|global)\.css$/i.test(path.basename(f)));
  p.estilos = (principales.length ? principales : css.slice(0, 3)).map(rel);

  // El archivo más cercano a la raíz que pida Google Fonts (index.html, el script de build…):
  // los de carpetas internas suelen ser borradores o piezas sueltas con otras tipografías.
  const conFuentes = todos
    .filter((f) => /\.(html?|js|mjs|php)$/i.test(f) && fs.statSync(f).size < 2e6 && fs.readFileSync(f, "utf8").includes("fonts.googleapis"))
    .sort((a, b) => a.split(path.sep).length - b.split(path.sep).length);
  p.fuentesHtml = conFuentes.slice(0, 1).map(rel);

  const logos = todos.filter((f) => /logo|isotipo|marca/i.test(path.basename(f)) && /\.(png|svg|jpe?g|webp)$/i.test(f));
  const puntaje = (f) => (/^logo\.(png|svg)$/i.test(path.basename(f)) ? 0 : /\.(png|svg)$/i.test(f) ? 1 : 2) + (/footer|favicon|badge|og/i.test(f) ? 3 : 0);
  logos.sort((a, b) => puntaje(a) - puntaje(b));
  if (logos[0]) p.logo = rel(logos[0]);
  if (logos.length > 1) p._otrosLogos = logos.slice(1, 6).map(rel);
}
if (op.material) p.carpetas.material = path.resolve(op.material).split(path.sep).join("/");

escribirJson(path.join(dir, "proyecto.json"), p);
console.log(`✓ ${destino} creado (acceso: proyectos/${slug}).`);
console.log(`   estilos: ${p.estilos.join(", ") || "(ninguno)"}\n   fuentes: ${p.fuentesHtml.join(", ") || "(ninguna)"}\n   logo: ${p.logo || "(no encontrado)"}`);

if (p.estilos.length) correr(process.execPath, [path.join(RAIZ, "herramientas", "extraer-marca.mjs"), slug]);
else console.log(`\n· Sin sitio: completá "estilos" en proyecto.json y corré  npm run marca -- ${slug}`);

console.log(`\nFalta completar a mano:
   proyectos/${slug}/proyecto.json → contacto (cta, líneas de cierre), carpetas de material
   proyectos/${slug}/reglas.md     → lo que el cliente pidió o prohibió
   y revisar proyectos/${slug}/marca/marca.json`);
