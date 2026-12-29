// Abre Remotion Studio con los archivos de un cliente (logo, clips, fotos).
//   node herramientas/estudio.mjs <cliente>
// Se ven las piezas de todos los clientes, pero solo las de este cliente tienen sus archivos.
import path from "node:path";
import { RAIZ, args, carpetaDe, clientes, correr, datosDe, registro, salir } from "./comun.mjs";

const { pos } = args();
const slug = pos[0] ?? salir(`Uso: node herramientas/estudio.mjs <cliente>\nClientes: ${clientes().join(", ")}`);
carpetaDe(slug);
const CLI = path.join(RAIZ, "node_modules", "@remotion", "cli", "remotion-cli.js");
correr(process.execPath, [CLI, "studio", "motor/index.ts", "--public-dir", path.resolve(datosDe(registro()[slug]))]);
