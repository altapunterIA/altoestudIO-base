// Trazos que se dibujan y fondos orgánicos, con @remotion/paths y @remotion/noise. Se importan
// desde "@altoestudio/kit", como el resto. Todo depende solo del cuadro (nada de Math.random ni
// animaciones CSS): sale igual en cada exportación y sirve también para piezas fijas.
import React, { useEffect, useMemo, useState } from "react";
import { evolvePath, getBoundingBox, getSubpaths } from "@remotion/paths";
import { noise2D, noise3D } from "@remotion/noise";
import { AbsoluteFill, Easing, Img, cancelRender, continueRender, delayRender, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { alfa, useMarca, useMedio } from "./marca";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const DIBUJA = Easing.bezier(0.65, 0, 0.35, 1);
const BORRA = Easing.bezier(0.7, 0, 0.84, 0);
const tramo = (f: number, a: number, d: number, e = DIBUJA) => interpolate(f, [a, a + Math.max(d, 1)], [0, 1], { ...cl, easing: e });

// ---------- Trazos ----------
// Un trazo SVG que se dibuja: como Filete, pero con cualquier forma. "d" es el atributo d de un
// <path> (o varios, que entran de a uno cada "paso" cuadros). El recuadro se calcula solo y el
// trazo se escala a "w" píxeles de ancho; "grosor" es en píxeles finales. Con "out" se va por
// donde entró, de principio a fin.
export const Trazo: React.FC<{
  d: string | string[]; at: number; w: number; dur?: number; out?: number; paso?: number;
  color?: string; grosor?: number; style?: React.CSSProperties;
}> = ({ d, at, w, dur = 30, out, paso = 6, color, grosor = 6, style }) => {
  const f = useCurrentFrame();
  const m = useMarca();
  const clave = [d].flat().join("|");
  const { grupos, x, y, ancho, alto } = useMemo(() => {
    const ds = clave.split("|");
    const cajas = ds.map((p) => getBoundingBox(p));
    const x1 = Math.min(...cajas.map((b) => b.x1)), y1 = Math.min(...cajas.map((b) => b.y1));
    const x2 = Math.max(...cajas.map((b) => b.x2)), y2 = Math.max(...cajas.map((b) => b.y2));
    // Cada contorno por separado: si no, los cortos terminan antes que los largos.
    return { grupos: ds.map((p) => getSubpaths(p)), x: x1, y: y1, ancho: x2 - x1, alto: y2 - y1 };
  }, [clave]);
  // Un trazo vertical no tiene ancho: ahí "w" es el alto.
  const k = w / (ancho || alto || 1);
  const g = grosor / k;
  return (
    <svg width={ancho * k + grosor} height={alto * k + grosor} viewBox={`${x - g / 2} ${y - g / 2} ${ancho + g} ${alto + g}`}
      style={{ display: "block", overflow: "visible", ...style }}>
      {grupos.map((subs, i) => {
        const p = tramo(f, at + i * paso, dur);
        const q = out === undefined ? 0 : tramo(f, out + i * 2, 12, BORRA);
        if (p <= 0 || q >= 1) return null;
        return subs.map((s, j) => {
          const { strokeDasharray, strokeDashoffset } = evolvePath(p, s);
          const largo = parseFloat(strokeDasharray);
          return <path key={`${i}-${j}`} d={s} fill="none" stroke={color ?? m.colores.acentoClaro} strokeWidth={g} strokeLinecap="round" strokeLinejoin="round"
            strokeDasharray={p < 1 || q > 0 ? strokeDasharray : undefined} strokeDashoffset={q > 0 ? -q * largo : strokeDashoffset} />;
        });
      })}
    </svg>
  );
};

// Deja del SVG del logo solo los contornos. Cada forma lleva pathLength=1 y lee su avance de una
// variable CSS (--t0, --t1…), así el SVG se arma una sola vez y por cuadro cambian las variables.
const FORMAS = "path,circle,ellipse,rect,line,polygon,polyline";
const contornos = (texto: string) => {
  const svg = new DOMParser().parseFromString(texto, "image/svg+xml").documentElement;
  if (svg.nodeName.toLowerCase() !== "svg") return null;
  const medida = (a: string) => parseFloat(svg.getAttribute(a) ?? "");
  const vb = svg.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number) ?? [0, 0, medida("width"), medida("height")];
  if (vb.length !== 4 || vb.some((n) => !Number.isFinite(n)) || !vb[2] || !vb[3]) return null;
  // El SVG entra en la página: afuera todo lo que pueda ejecutar o cambiar algo de la pieza.
  svg.querySelectorAll("script,style,foreignObject,image,text,animate,animateTransform,set").forEach((e) => e.remove());
  svg.querySelectorAll("*").forEach((e) => [...e.attributes].forEach((a) => { if (/^on/i.test(a.name)) e.removeAttribute(a.name); }));
  let n = 0;
  svg.querySelectorAll<SVGElement>(FORMAS).forEach((e) => {
    if (e.closest("defs,clipPath,mask,symbol,pattern,marker")) return;
    // Un rectángulo del tamaño del logo es el fondo, no parte del dibujo.
    const lado = (a: string, total: number) => { const v = e.getAttribute(a) ?? ""; return v === "100%" || parseFloat(v) >= total * 0.99; };
    if (e.nodeName === "rect" && lado("width", vb[2]) && lado("height", vb[3])) { e.remove(); return; }
    e.setAttribute("pathLength", "1");
    e.setAttribute("style", `fill:none;stroke:currentColor;stroke-width:var(--g);stroke-linejoin:round;stroke-opacity:1;opacity:var(--v${n});stroke-dasharray:1 1;stroke-dashoffset:calc(1 - var(--t${n}))`);
    n++;
  });
  return n ? { html: svg.innerHTML, vb, n } : null;
};

// El logo de la marca dibujándose: primero el contorno, después aparece el logo real encima.
// Necesita un logo SVG con formas; con un PNG (o un SVG que solo trae texto o una foto adentro)
// el logo entra con un fundido. Respeta logoEnCirculo, igual que <Logo>.
export const LogoTrazo: React.FC<{
  size: number; at?: number; dur?: number; out?: number; archivo?: string; color?: string; grosor?: number; style?: React.CSSProperties;
}> = ({ size, at = 0, dur = 40, out, archivo, color, grosor = 3, style }) => {
  const f = useCurrentFrame();
  const m = useMarca();
  const medio = useMedio();
  const src = medio(archivo ?? m.logoSobreOscuro ?? m.logo);
  const esSvg = /\.svg$/i.test(src);
  const [dibujo, setDibujo] = useState<ReturnType<typeof contornos>>(null);
  const [espera] = useState(() => (esSvg ? delayRender(`Logo ${src}`) : null));
  useEffect(() => {
    if (espera === null) return;
    fetch(src)
      .then((r) => { if (!r.ok) throw new Error(`No pude leer el logo ${src} (${r.status}).`); return r.text(); })
      .then((t) => {
        const c = contornos(t);
        if (!c) console.warn(`LogoTrazo: ${src} no tiene formas para dibujar; entra con un fundido.`);
        setDibujo(c);
        continueRender(espera);
      })
      .catch((e) => cancelRender(e));
  }, [espera, src]);

  const sale = out === undefined ? 0 : tramo(f, out, 12, BORRA);
  const salida: React.CSSProperties = sale > 0 ? { opacity: 1 - sale, transform: `scale(${1 - sale * 0.12})` } : {};
  const lado = m.logoEnCirculo ? size * 0.68 : size;
  const relleno = tramo(f, dibujo ? at + dur * 0.8 : at, dibujo ? dur * 0.4 : 14, Easing.inOut(Easing.quad));
  const vars: Record<string, string | number> = {};
  if (dibujo) {
    const paso = dibujo.n > 1 ? (dur * 0.35) / (dibujo.n - 1) : 0;
    for (let i = 0; i < dibujo.n; i++) {
      const p = tramo(f, at + i * paso, dibujo.n > 1 ? dur * 0.65 : dur);
      vars[`--t${i}`] = p;
      vars[`--v${i}`] = p > 0 ? 1 : 0;
    }
    vars["--g"] = grosor * Math.max(dibujo.vb[2], dibujo.vb[3]) / lado;
  }
  const marca = (
    <div style={{ position: "relative", width: lado, height: lado }}>
      <Img src={src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", opacity: relleno }} />
      {dibujo && relleno < 1 && (
        <svg viewBox={dibujo.vb.join(" ")} width={lado} height={lado} dangerouslySetInnerHTML={{ __html: dibujo.html }}
          style={{ position: "absolute", inset: 0, overflow: "visible", opacity: 1 - relleno, color: color ?? (m.logoEnCirculo ? m.colores.acento : m.colores.acentoClaro), ...vars } as React.CSSProperties} />
      )}
    </div>
  );
  if (!m.logoEnCirculo) return <div style={{ ...salida, ...style }}>{marca}</div>;
  const c = tramo(f, at - 4, 18, Easing.bezier(0.16, 1, 0.3, 1));
  return (
    <div style={{ position: "relative", width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", ...salida, ...style }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: m.colores.texto, boxShadow: "0 20px 50px rgba(0,0,0,0.45)", transform: `scale(${c})` }} />
      {marca}
    </div>
  );
};

// ---------- Fondos orgánicos ----------
type Punto = [number, number];
const n1 = (v: number) => v.toFixed(1);

// Curva suave que pasa cerca de los puntos (de punto medio a punto medio).
const curva = (p: Punto[], cerrada: boolean) => {
  const medio = (a: Punto, b: Punto) => `${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2)}`;
  if (cerrada) {
    return `M${medio(p[p.length - 1], p[0])}` + p.map((a, i) => `Q${n1(a[0])} ${n1(a[1])} ${medio(a, p[(i + 1) % p.length])}`).join("") + "Z";
  }
  return `M${n1(p[0][0])} ${n1(p[0][1])}` + p.slice(1, -1).map((a, i) => `Q${n1(a[0])} ${n1(a[1])} ${medio(a, p[i + 2])}`).join("") + `L${n1(p[p.length - 1][0])} ${n1(p[p.length - 1][1])}`;
};

// Olas en capas que suben desde abajo (o bajan desde arriba). "alto" es la parte de la pieza que
// ocupan; "colores" va de la capa de atrás a la de adelante. Con "at" entran subiendo.
export const Olas: React.FC<{
  alto?: number; capas?: number; colores?: string[]; amplitud?: number; velocidad?: number;
  semilla?: string; arriba?: boolean; at?: number; style?: React.CSSProperties;
}> = ({ alto = 0.32, capas = 3, colores, amplitud = 70, velocidad = 1, semilla = "olas", arriba, at, style }) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const c = useMarca().colores;
  const tonos = colores ?? [c.superficie, alfa(c.acento, 0.45), c.acento];
  const t = (f / fps) * velocidad;
  const N = 14;
  return (
    <AbsoluteFill style={{ transform: arriba ? "scaleY(-1)" : undefined, ...style }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {Array.from({ length: capas }, (_, i) => {
          const base = H * (1 - alto * (1 - (i / capas) * 0.75));
          const sube = at === undefined ? 0 : (1 - tramo(f, at + i * 5, 34, Easing.bezier(0.16, 1, 0.3, 1))) * (H - base + amplitud * 2);
          const pts: Punto[] = Array.from({ length: N + 1 }, (_, j) => {
            const u = j / N;
            return [u * W, base + sube + noise2D(`${semilla}-${i}`, u * 1.7 + i * 7.3 + t * 0.1 * (i % 2 ? -1 : 1), t * 0.16) * amplitud];
          });
          return <path key={i} d={`${curva(pts, false)}L${W} ${H}L0 ${H}Z`} fill={tonos[Math.min(i, tonos.length - 1)]} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

// Manchas grandes que respiran, tono sobre tono, para fondos sin foto. Posiciones y radio son
// fracciones de la pieza (x, y: del ancho y el alto; r: del ancho), así sirven en todos los formatos.
export type Mancha = { x: number; y: number; r: number; color?: string };
export const Manchas: React.FC<{
  manchas?: Mancha[]; irregular?: number; velocidad?: number; semilla?: string; fondo?: string; at?: number; style?: React.CSSProperties;
}> = ({ manchas, irregular = 0.28, velocidad = 1, semilla = "manchas", fondo, at, style }) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const c = useMarca().colores;
  const lista: Mancha[] = manchas ?? [
    { x: 0.92, y: 0.1, r: 0.55, color: c.superficie },
    { x: 0.04, y: 0.94, r: 0.58, color: alfa(c.acento, 0.55) },
    { x: 0.98, y: 0.78, r: 0.3, color: alfa(c.acento, 0.28) },
  ];
  const t = (f / fps) * velocidad;
  const N = 12;
  return (
    <AbsoluteFill style={{ background: fondo ?? c.fondo, ...style }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {lista.map((b, i) => {
          const s = `${semilla}-${i}`;
          const entra = at === undefined ? 1 : tramo(f, at + i * 5, 36, Easing.bezier(0.16, 1, 0.3, 1));
          const cx = b.x * W + noise2D(`${s}x`, t * 0.12, 0) * W * 0.03;
          const cy = b.y * H + noise2D(`${s}y`, 0, t * 0.12) * W * 0.03;
          const pts: Punto[] = Array.from({ length: N }, (_, j) => {
            const a = (j / N) * Math.PI * 2;
            const r = b.r * W * entra * (1 + noise3D(s, Math.cos(a) * 0.6 + i * 5.1, Math.sin(a) * 0.6, t * 0.14) * irregular);
            return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
          });
          return <path key={i} d={curva(pts, true)} fill={b.color ?? alfa(c.acento, 0.4)} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};
