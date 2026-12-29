// Revisa que esté todo instalado y exporta dos piezas del cliente de prueba.
//   node herramientas/revisar.mjs [--rapido]      (--rapido: no exporta nada)
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { RAIZ, args } from "./comun.mjs";

const { op } = args();
const NODE_MINIMO = 18;
let fallas = 0;
const bien = (t) => console.log(`✓ ${t}`);
const mal = (t, arreglo) => { fallas++; console.log(`✗ ${t}\n    ${arreglo}`); };
const INSTALADOR = process.platform === "win32" ? "powershell -ExecutionPolicy Bypass -File instalar.ps1" : "bash instalar.sh";
const probar = (cmd, argv) => {
  const r = spawnSync(cmd, argv, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
};

const node = Number(process.versions.node.split(".")[0]);
if (node >= NODE_MINIMO) bien(`Node ${process.versions.node}`);
else mal(`Node ${process.versions.node} es viejo`, `Hace falta la versión ${NODE_MINIMO} o más nueva: https://nodejs.org`);

for (const cmd of ["ffmpeg", "ffprobe"]) {
  const v = probar(cmd, ["-version"]);
  if (v) bien(v.split("\n")[0].split(" Copyright")[0]);
  else mal(`No encuentro ${cmd}`, `Corré ${INSTALADOR}. Si lo acabás de instalar, abrí una terminal nueva.`);
}
if (!/\bzscale\b/.test(probar("ffmpeg", ["-hide_banner", "-filters"]) ?? "")) {
  console.log("! Este ffmpeg no puede convertir videos HDR (los de muchos iPhone). Todo lo demás anda igual.");
}

if (probar("git", ["--version"])) bien("Git");
else console.log("! No encuentro Git: hace falta solo para actualizar el programa con git pull.");

if (fs.existsSync(path.join(RAIZ, "node_modules", "@remotion", "cli"))) bien("Paquetes del proyecto");
else mal("Faltan los paquetes del proyecto", "Corré  npm ci  en esta carpeta.");

if (!fallas && !op.rapido) {
  const herramienta = (n, ...a) => spawnSync(process.execPath, [path.join(RAIZ, "herramientas", n), "cliente-prueba", ...a], { stdio: "inherit", cwd: RAIZ }).status === 0;
  const salida = path.join(RAIZ, "pruebas", "cliente-prueba", "altoestudIO", "salida");
  const esperados = ["cliente-prueba-flyer-corto-post.jpg", "cliente-prueba-reel-corto.mp4"].map((f) => path.join(salida, f));
  for (const f of esperados) fs.rmSync(f, { force: true });
  console.log("\nExporto un flyer y un reel de prueba (la primera vez baja el navegador de Remotion, tarda más)…");
  const ok = herramienta("preparar-medios.mjs")
    && herramienta("render.mjs", "flyer-corto", "--formato", "post")
    && herramienta("render.mjs", "reel-corto", "--escala", "0.5")
    && esperados.every((f) => fs.existsSync(f));
  if (ok) bien(`Piezas de prueba en ${salida}`);
  else mal("No se pudo exportar la prueba", "El error está arriba. Si no pudo bajar el navegador, ver \"Problemas comunes\" en GUIA.md.");
}

console.log(fallas ? `\n✗ Faltan ${fallas} cosa(s): están marcadas arriba.\n` : `\n✓ ${op.rapido ? "Los programas están instalados." : "Todo listo."}\n`);
process.exit(fallas ? 1 : 0);
