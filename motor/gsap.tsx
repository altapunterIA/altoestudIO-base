// GSAP dentro de Remotion: la línea de tiempo está siempre en pausa y la mueve el cuadro actual
// (lo hace @remotion/gsap). Usar solo para lo que el kit no resuelve: renglones reales de un
// párrafo, una forma que se transforma en otra, secuencias con muchos elementos.
import React from "react";
import gsap from "gsap";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { SplitText } from "gsap/SplitText";
import { useGsapTimeline } from "@remotion/gsap";
import { useVideoConfig } from "remotion";
import { useMarca } from "./marca";

gsap.registerPlugin(SplitText, MorphSVGPlugin);

// Para piezas con una secuencia propia: const ref = useLineaDeTiempo(({ timeline, selector }) => …).
// Los tiempos van en segundos. No admite callbacks, random() ni play(): romperían el render.
export { gsap, SplitText, useGsapTimeline as useLineaDeTiempo };

// Texto corrido que entra renglón por renglón (o por palabras), con los cortes reales del ancho
// disponible: ConMarca dibuja la pieza recién cuando la tipografía cargó. En style va el de useEstilos().
export const TextoPartido: React.FC<{
  children: string; at?: number; out?: number; por?: "renglones" | "palabras"; paso?: number; d?: number; style?: React.CSSProperties;
}> = ({ children, at = 0, out, por = "renglones", paso = 4, d = 20, style }) => {
  const { fps } = useVideoConfig();
  const ref = useGsapTimeline<HTMLDivElement>(({ timeline, scope }) => {
    const texto = scope.firstElementChild as HTMLElement;
    const s = SplitText.create(texto, por === "renglones" ? { type: "lines", mask: "lines" } : { type: "words", mask: "words" });
    const partes = por === "renglones" ? s.lines : s.words;
    // Aire para que la máscara no corte acentos ni colas de letras.
    gsap.set(s.masks, { padding: "0.14em 0.06em 0.2em", margin: "-0.14em -0.06em -0.2em" });
    timeline.fromTo(partes, { yPercent: 135 }, { yPercent: 0, duration: d / fps, stagger: paso / fps, ease: "expo.out" }, at / fps);
    if (out !== undefined) timeline.to(partes, { yPercent: -135, duration: 10 / fps, stagger: 1 / fps, ease: "expo.in", immediateRender: false }, out / fps);
  }, { dependencies: [children, at, out, por, paso, d, fps, JSON.stringify(style)] });
  return <div ref={ref}><div key={children} style={style}>{children}</div></div>;
};

// Una silueta que se transforma en otra. formas: atributos "d" de <path>, todos en el mismo viewBox.
export const Forma: React.FC<{
  formas: string[]; at?: number; quieta?: number; d?: number; viewBox?: string; color?: string; style?: React.CSSProperties;
}> = ({ formas, at = 0, quieta = 20, d = 24, viewBox = "0 0 100 100", color, style }) => {
  const { fps } = useVideoConfig();
  const m = useMarca();
  const ref = useGsapTimeline<SVGSVGElement>(({ timeline, selector }) => {
    formas.slice(1).forEach((forma, i) =>
      timeline.to(selector("path"), { morphSVG: { shape: forma }, duration: d / fps, ease: "power3.inOut" }, (at + i * (d + quieta)) / fps));
  }, { dependencies: [formas.join("|"), at, quieta, d, fps] });
  return <svg ref={ref} viewBox={viewBox} style={style}><path d={formas[0]} fill={color ?? m.colores.acento} /></svg>;
};
