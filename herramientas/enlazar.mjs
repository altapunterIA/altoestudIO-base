// Crea (o arregla) los accesos proyectos/<cliente> → <carpeta del cliente>/altoestudIO
// según clientes.json. Corre solo después de npm install; hace falta a mano solo si se
// movió la carpeta de un cliente (actualizar antes su ruta en clientes.json).
//   node herramientas/enlazar.mjs
import { clientes, enlazar, registro } from "./comun.mjs";

enlazar({ avisar: true });
const ok = clientes();
const todos = Object.keys(registro());
console.log(`✓ ${ok.length} de ${todos.length} clientes enlazados${ok.length < todos.length ? ` (revisá: ${todos.filter((s) => !ok.includes(s)).join(", ")})` : ""}.`);
