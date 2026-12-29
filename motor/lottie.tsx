// Animaciones Lottie (íconos, stickers y adornos exportados de After Effects o LottieFiles)
// dentro de una pieza. Se avanzan con el cuadro de Remotion, así que el render es exacto.
import React, { useEffect, useMemo, useState } from "react";
import { Lottie as LottieRemotion, type LottieAnimationData } from "@remotion/lottie";
import { Sequence, cancelRender, continueRender, delayRender, useVideoConfig } from "remotion";
import { useMarca, useMedio, type Marca } from "./marca";

type Rol = keyof Marca["colores"];

const aHex = (c: number[]) =>
  "#" + c.slice(0, 3).map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("");
const deHex = (h: string) => {
  const m = h.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) throw new Error(`Lottie: "${h}" no es un color #rrggbb.`);
  const s = m[1].length === 3 ? m[1].split("").map((x) => x + x).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
};

// Cambia los colores lisos de rellenos ("fl") y trazos ("st"), fijos o animados.
// Los degradés y las imágenes incrustadas quedan como vienen.
const pintar = (nodo: unknown, mapa: Map<string, number[]>): unknown => {
  if (Array.isArray(nodo)) return nodo.map((n) => pintar(n, mapa));
  if (typeof nodo !== "object" || nodo === null) return nodo;
  const o = Object.fromEntries(Object.entries(nodo).map(([k, v]) => [k, pintar(v, mapa)])) as Record<string, any>;
  if ((o.ty === "fl" || o.ty === "st") && Array.isArray(o.c?.k)) {
    const cambiar = (c: number[]) => {
      const n = mapa.get(aHex(c));
      return n ? [...n, ...c.slice(3)] : c;
    };
    const k = o.c.k;
    o.c = {
      ...o.c,
      k: typeof k[0] === "number" ? cambiar(k)
        : k.map((p: any) => ({ ...p, ...(p.s ? { s: cambiar(p.s) } : {}), ...(p.e ? { e: cambiar(p.e) } : {}) })),
    };
  }
  return o;
};

// <Lottie src="tilde" at={20} style={{ width: 300 }} colores={{ "#00c853": "acento" }} />
// src: lottie/<src>.json. colores: color original → rol de la marca.
export const Lottie: React.FC<{
  src: string; at?: number; bucle?: boolean; ritmo?: number; colores?: Record<string, Rol>; style?: React.CSSProperties;
}> = ({ src, at = 0, bucle = false, ritmo = 1, colores, style }) => {
  const url = useMedio()(`lottie/${src}.json`);
  const marca = useMarca();
  const { fps } = useVideoConfig();
  const [crudo, setCrudo] = useState<LottieAnimationData | null>(null);
  const [espera] = useState(() => delayRender(`Lottie ${src}`));

  useEffect(() => {
    let vigente = true;
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`No se pudo leer lottie/${src}.json (${r.status}).`);
        return r.json();
      })
      .then((d) => { if (vigente) { setCrudo(d); continueRender(espera); } })
      .catch((e) => { if (vigente) cancelRender(e); });
    return () => { vigente = false; continueRender(espera); };
  }, [url, src, espera]);

  const clave = JSON.stringify(colores ?? {});
  const datos = useMemo(() => {
    if (!crudo) return null;
    const pares = Object.entries(JSON.parse(clave) as Record<string, Rol>);
    if (!pares.length) return crudo;
    return pintar(crudo, new Map(pares.map(([de, rol]) => [aHex(deHex(de)), deHex(marca.colores[rol])]))) as LottieAnimationData;
  }, [crudo, clave, marca]);

  if (!datos) return null;
  // El archivo trae sus propios cuadros por segundo: se ajusta para que dure lo que debe.
  // El contenedor ocupa su lugar desde el principio: al aparecer no corre lo que tiene al lado.
  return (
    <div style={{ aspectRatio: `${datos.w} / ${datos.h}`, ...style }}>
      <Sequence from={at} layout="none">
        <LottieRemotion animationData={datos} loop={bucle} playbackRate={(ritmo * datos.fr) / fps} style={{ width: "100%", height: "100%" }} />
      </Sequence>
    </div>
  );
};
