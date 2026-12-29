// Hoja de contacto de un video: un cuadro cada N segundos, en grilla. Sirve para revisar
// una pieza entera de un vistazo (texto cortado, choques, cortes feos) antes de entregarla.
//   node herramientas/hoja.mjs <video.mp4> [--cada 1] [--salida <archivo.jpg>]
import fs from "node:fs";
import path from "node:path";
import { args, correr, salir } from "./comun.mjs";

const { pos, op } = args();
const video = pos[0] ?? salir("Uso: node herramientas/hoja.mjs <video.mp4> [--cada 1]");
const cada = Number(op.cada ?? 1);
const dur = Number(correr("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video], { silencio: true }).stdout.trim());
const cols = 6;
const filas = Math.max(1, Math.ceil(dur / cada / cols));
// --salida <archivo.jpg> para no escribir en la carpeta de los originales del cliente.
const salida = op.salida ?? video.replace(/\.(mp4|mov)$/i, "-hoja.jpg");
fs.mkdirSync(path.dirname(path.resolve(salida)), { recursive: true });
correr("ffmpeg", ["-y", "-v", "error", "-i", video, "-vf", `fps=1/${cada},scale=270:-2,tile=${cols}x${filas}:padding=6:color=white`, "-frames:v", "1", "-q:v", "3", salida]);
console.log(`✓ hoja de contacto: ${path.basename(salida)} (un cuadro cada ${cada} s, ${cols} por fila)`);
