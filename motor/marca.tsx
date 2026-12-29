// La marca de cada cliente llega a las piezas por contexto: ningún componente tiene colores
// ni tipografías escritos a mano. Todo sale de proyectos/<cliente>/marca/marca.json.
import React, { createContext, useContext, useEffect, useState } from "react";
import { measureText } from "@remotion/layout-utils";
import { continueRender, delayRender, staticFile } from "remotion";

export type Fuente = { familia: string; peso?: number; estilo?: "normal" | "italic"; mayusculas?: boolean; espaciado?: string };

export type Marca = {
  colores: {
    fondo: string;      // fondo de las piezas (suele ser el tono más oscuro)
    superficie: string; // segundo fondo, apenas distinto
    texto: string;      // texto sobre el fondo
    acento: string;     // el color de la marca
    acentoClaro: string;// el acento cuando va como texto sobre fondo oscuro
    suave: string;      // texto secundario
    filete: string;     // líneas finas
  };
  fuentes: { titulo: Fuente; destacado: Fuente; texto: Fuente; etiqueta: Fuente };
  googleFonts?: string | string[]; // el enlace del sitio primero; si un pedido extra falla, no frena
  fuentesLocales?: { familia: string; archivo: string; peso?: number; estilo?: string }[];
  logo: string;          // relativo a la carpeta del cliente
  logoSobreOscuro?: string;
  logoEnCirculo?: boolean; // el logo necesita un círculo claro detrás para leerse
};

export type Proyecto = {
  nombre: string;
  nombreCorto: string;
  contacto?: { cta?: string; destacado?: string; detalle?: string; lineas?: string[] };
};

type Ctx = { slug: string; marca: Marca; proyecto: Proyecto };
const MarcaCtx = createContext<Ctx | null>(null);

const ctx = () => {
  const c = useContext(MarcaCtx);
  if (!c) throw new Error("La pieza no está dentro de <ConMarca>.");
  return c;
};
export const useMarca = () => ctx().marca;
export const useProyecto = () => ctx().proyecto;
// Ruta a un archivo del cliente, relativa a su carpeta altoestudIO: medio("medios/clips/x.mp4").
// Se exporta con --public-dir apuntando a esa carpeta (lo hacen render.mjs y estudio.mjs).
export const useMedio = () => {
  ctx();
  return (ruta: string) => staticFile(ruta);
};

// ---------- Fuentes ----------
// Una pieza no se dibuja hasta que sus tipografías terminaron de cargar: el tamaño de los títulos
// se mide con la letra real (ver ajustar en kit.tsx). Si una no carga, la pieza sale con la letra
// de reemplazo y queda un aviso en la consola; render.mjs busca AVISO_FUENTE y lo repite al final.
const AVISO_FUENTE = "[altoestudio:tipografia]";
const ESPERA = 20000; // menos que los 30 s de Remotion, para avisar en vez de cortar la exportación

const conLimite = (t: Promise<unknown>) =>
  Promise.race([t, new Promise((_, no) => setTimeout(() => no(new Error("tardó demasiado")), ESPERA))]);

const hoja = (url: string) => new Promise<void>((ok, no) => {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = url;
  link.onload = () => ok();
  link.onerror = () => no(new Error("no se pudo descargar"));
  document.head.appendChild(link);
});

// El navegador no avisa si usó una letra de reemplazo: se nota porque el texto mide lo mismo
// que sin la tipografía, contra dos reemplazos de anchos distintos.
const disponible = (f: Fuente) => ["monospace", "serif"].some((reemplazo) => {
  const ancho = (fontFamily: string) => measureText({
    text: "Muestra de texto 0123 WMil", fontFamily, fontSize: 100, fontWeight: f.peso ?? 400,
    additionalStyles: { fontStyle: f.estilo ?? "normal" },
  }).width;
  return ancho(`"${f.familia}", ${reemplazo}`) !== ancho(reemplazo);
});

const cargarFuentes = async (slug: string, m: Marca) => {
  const problemas: string[] = [];
  const intentar = (que: string, t: Promise<unknown>) =>
    conLimite(t).catch((e) => { problemas.push(`${que}: ${e instanceof Error ? e.message : e}`); });

  await Promise.all([
    ...(m.fuentesLocales ?? []).map((f) => intentar(f.archivo,
      new FontFace(f.familia, `url("${staticFile(f.archivo)}")`, { weight: String(f.peso ?? 400), style: f.estilo ?? "normal" })
        .load().then((x) => document.fonts.add(x)))),
    ...[m.googleFonts ?? []].flat().map((url) => intentar(url, hoja(url))),
  ]);
  const usadas = Object.values(m.fuentes);
  await Promise.all(usadas.map((f) => intentar(f.familia,
    document.fonts.load(`${f.estilo === "italic" ? "italic " : ""}${f.peso ?? 400} 60px "${f.familia}"`))));

  // Solo importa lo que la marca usa: un pedido extra que falla no molesta si la letra está.
  const faltan = [...new Set(usadas.filter((f) => !disponible(f)).map((f) => f.familia))];
  if (faltan.length) {
    console.error(`${AVISO_FUENTE} ${slug}: no cargó ${faltan.map((x) => `"${x}"`).join(", ")}. La pieza sale con otra letra.${problemas.length ? ` (${problemas.join("; ")})` : ""}`);
  }
};

const cargas = new Map<string, Promise<void>>();
const fuentesDe = (slug: string, m: Marca) => {
  const previa = cargas.get(slug);
  if (previa) return previa;
  const nueva = cargarFuentes(slug, m).catch((e) => console.error(`${AVISO_FUENTE} ${slug}: ${e}`));
  cargas.set(slug, nueva);
  return nueva;
};

export const ConMarca: React.FC<{ slug: string; marca: Marca; proyecto: Proyecto; children: React.ReactNode }> = ({ slug, marca, proyecto, children }) => {
  const [lista, setLista] = useState(false);
  const [espera] = useState(() => delayRender(`Fuentes de ${slug}`));
  useEffect(() => {
    let viva = true;
    fuentesDe(slug, marca).then(() => { if (viva) setLista(true); });
    return () => { viva = false; continueRender(espera); };
  }, [slug, marca, espera]);
  // Recién acá está dibujado el contenido, y sus clips y fotos ya pidieron su propia espera.
  useEffect(() => { if (lista) continueRender(espera); }, [lista, espera]);
  return <MarcaCtx.Provider value={{ slug, marca, proyecto }}>{lista ? children : null}</MarcaCtx.Provider>;
};

// ---------- Estilos de texto ----------
export const tipo = (f: Fuente, color: string): React.CSSProperties => ({
  fontFamily: `"${f.familia}", Georgia, serif`,
  fontWeight: f.peso ?? 400,
  fontStyle: f.estilo ?? "normal",
  textTransform: f.mayusculas ? "uppercase" : undefined,
  letterSpacing: f.espaciado,
  color,
});

export const useEstilos = () => {
  const m = useMarca();
  const c = m.colores;
  return {
    TITULO: { ...tipo(m.fuentes.titulo, c.texto), lineHeight: 0.9 } as React.CSSProperties,
    DESTACADO: { ...tipo(m.fuentes.destacado, c.acentoClaro), lineHeight: 0.92 } as React.CSSProperties,
    TEXTO: { ...tipo(m.fuentes.texto, c.texto), lineHeight: 1.2 } as React.CSSProperties,
    ETIQUETA: { ...tipo(m.fuentes.etiqueta, c.texto), fontSize: 30, lineHeight: 1.1 } as React.CSSProperties,
  };
};

// "#a4000b" + 0.5 → "rgba(164,0,11,0.5)"
export const alfa = (color: string, a: number) => {
  const m = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return color;
  const h = m[1].length === 3 ? m[1].split("").map((x) => x + x).join("") : m[1];
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
