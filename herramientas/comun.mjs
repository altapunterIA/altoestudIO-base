// Utilidades compartidas por los scripts de herramientas/.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const PROYECTOS = path.join(RAIZ, "proyectos");
export const PLANTILLA = path.join(RAIZ, "plantilla-cliente");
export const REGISTRO = path.join(RAIZ, "clientes.json");
// Dentro de la carpeta de cada cliente, todo lo de altoestudIO vive en esta subcarpeta.
export const SUBCARPETA = "altoestudIO";

export const leerJson = (f) => JSON.parse(fs.readFileSync(f, "utf8"));

// clientes.json: { "<cliente>": "<carpeta del cliente>" }. proyectos/<cliente> es solo un acceso
// (junction de Windows) a <carpeta del cliente>/altoestudIO: Remotion y los scripts entran por ahí.
// Una ruta relativa se toma desde este repo (así está anotado el cliente de prueba, pruebas/).
// El archivo no se versiona: cada uno tiene los suyos. Hasta sumar el primero, está solo el de prueba.
export const registroCrudo = () => (fs.existsSync(REGISTRO) ? leerJson(REGISTRO) : { "cliente-prueba": "pruebas/cliente-prueba" });
export const registro = () => Object.fromEntries(Object.entries(registroCrudo()).map(([slug, c]) => [slug, path.resolve(RAIZ, c)]));
export const datosDe = (carpeta) => path.join(carpeta, SUBCARPETA);

const apuntaA = (enlace) => {
  try { return path.resolve(fs.readlinkSync(enlace)); } catch { return null; }
};

export const enlazar = ({ avisar = false } = {}) => {
  fs.mkdirSync(PROYECTOS, { recursive: true });
  for (const [slug, carpeta] of Object.entries(registro())) {
    const destino = path.resolve(datosDe(carpeta));
    const enlace = path.join(PROYECTOS, slug);
    if (!fs.existsSync(destino)) { console.warn(`! ${slug}: no existe ${destino}`); continue; }
    const actual = apuntaA(enlace);
    if (actual && actual.toLowerCase() === destino.toLowerCase()) continue;
    if (fs.existsSync(enlace) && !actual) { console.warn(`! proyectos/${slug} es una carpeta común, no un acceso: no la toco.`); continue; }
    if (actual) fs.rmSync(enlace, { recursive: false, force: true });
    fs.symlinkSync(destino, enlace, "junction");
    if (avisar) console.log(`· proyectos/${slug} → ${destino}`);
  }
};

export const clientes = () => {
  enlazar();
  return Object.keys(registro()).filter((s) => fs.existsSync(path.join(PROYECTOS, s, "proyecto.json")));
};

export const carpetaDe = (slug) => {
  enlazar();
  const d = path.join(PROYECTOS, slug);
  if (!fs.existsSync(path.join(d, "proyecto.json"))) salir(`No existe el cliente "${slug}". Clientes: ${clientes().join(", ") || "(ninguno)"}`);
  return d;
};
export const escribirJson = (f, o) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(o, null, 2) + "\n");
};

// Carga proyecto.json y resuelve "{carpeta}/archivo" con las carpetas declaradas.
// Las rutas relativas se toman desde la carpeta del cliente.
export const leerProyecto = (slug) => {
  const dir = carpetaDe(slug);
  const p = leerJson(path.join(dir, "proyecto.json"));
  // {cliente} es siempre la carpeta del cliente; las demás salen de "carpetas".
  const carpetas = { cliente: registro()[slug], ...p.carpetas };
  const resolver = (r) => {
    if (!r) return r;
    const s = r.replace(/\{(\w+)\}/g, (_, k) => {
      if (!carpetas[k]) salir(`proyecto.json: falta la carpeta "${k}" en "carpetas".`);
      return carpetas[k];
    });
    return path.isAbsolute(s) ? s : path.resolve(dir, s);
  };
  return { dir, p, resolver };
};

export const args = () => {
  const pos = [], op = {};
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith("--")) {
      const k = a[i].slice(2);
      if (a[i + 1] !== undefined && !a[i + 1].startsWith("--")) op[k] = a[++i];
      else op[k] = true;
    } else pos.push(a[i]);
  }
  return { pos, op };
};

export const correr = (cmd, argv, opts = {}) => {
  const r = spawnSync(cmd, argv, { stdio: opts.silencio ? "pipe" : "inherit", encoding: "utf8", shell: opts.shell ?? false, cwd: opts.cwd ?? RAIZ });
  if (r.status !== 0 && !opts.tolerar) salir(`Falló: ${cmd} ${argv.join(" ")}\n${r.stderr ?? ""}`);
  return r;
};

export const salir = (msg) => {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
};

export const slugDe = (s) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
