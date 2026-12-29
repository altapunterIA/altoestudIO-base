// Reel armado desde un JSON (proyectos/<cliente>/piezas/<pieza>.json): una lista de escenas.
// Sirve para piezas rápidas. Para una pieza compuesta a mano, escribir un .tsx con el kit.
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { alfa, useEstilos, useMarca } from "../marca";
import {
  Barrido, Barridos, Cabecera, Cierre, Clip, Fundido, Linea, Mosaico, Sombra, Tarjeta, Vineta, ajustar, ease,
  type PlanoCierre,
} from "../kit";
import { ALTO_SUBTITULOS, Subtitulos, Voz, type SubtitulosProps, type VozProps } from "../subtitulos";

type Plano = string | { src: string; start?: number; pos?: string; rate?: number; sonido?: boolean | number };
type Textos = { texto?: string; destacado?: string; detalle?: string };
type Comun = Textos & { duracion: number; entrada?: "barrido" | "mosaico" | "fundido" | "corte" };
export type Escena =
  | (Comun & { tipo: "apertura"; clip: Plano })
  | (Comun & { tipo: "clips"; planos: Plano[] })
  | (Comun & { tipo: "fotos"; fotos: string[] })
  | (Comun & { tipo: "frase"; clip?: Plano })
  | (Comun & { tipo: "cierre"; planos: Plano[]; cta?: string; lineas?: string[] });

export type PiezaReel = {
  tipo: "reel"; fps?: number; cabecera?: boolean | string; escenas: Escena[];
  voz?: string | VozProps;               // medios/voces/<voz>.wav
  subtitulos?: string | SubtitulosProps; // subtitulos/<archivo>
};

const pl = (p: Plano): PlanoCierre & { sonido?: boolean | number } => (typeof p === "string" ? { src: p } : p);
const SOLAPE = 8;
const ANCHO_TEXTO = 1080 - 72 * 2; // entre los márgenes de 72 de cada escena

export const duracionReel = (p: PiezaReel) => Math.round(p.escenas.reduce((s, e) => s + e.duracion, 0) * (p.fps ?? 30));

// Bloque de texto: texto grande, palabra destacada y una etiqueta. Entra línea por línea.
const Bloque: React.FC<Textos & { at: number; out: number; centro?: boolean }> = ({ texto, destacado, detalle, at, out, centro }) => {
  const { TITULO, DESTACADO, ETIQUETA } = useEstilos();
  const al: React.CSSProperties = centro ? { textAlign: "center" } : {};
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: centro ? "center" : "flex-start", gap: 6 }}>
      {texto && <Linea at={at} out={out} style={{ ...TITULO, ...al, fontSize: ajustar(texto, ANCHO_TEXTO, 150, TITULO) }}>{texto}</Linea>}
      {destacado && <Linea at={at + 5} out={out + 2} style={{ ...DESTACADO, ...al, fontSize: ajustar(destacado, ANCHO_TEXTO, 240, DESTACADO) }}>{destacado}</Linea>}
      {detalle && <Linea at={at + 10} out={out + 4} style={{ ...ETIQUETA, ...al, fontSize: 34, marginTop: 22 }}>{detalle}</Linea>}
    </div>
  );
};

const EscenaVista: React.FC<{ e: Escena; dur: number; subir?: number }> = ({ e, dur, subir = 0 }) => {
  const m = useMarca();
  const salida = dur - 14;
  const abajo: React.CSSProperties = { position: "absolute", left: 72, right: 72, bottom: 340 + subir };
  switch (e.tipo) {
    case "apertura": {
      const c = pl(e.clip);
      return (
        <AbsoluteFill style={{ background: m.colores.fondo }}>
          <Clip src={c.src} start={c.start} pos={c.pos} rate={c.rate} sonido={c.sonido} dur={dur} />
          <Sombra k={0.85} alcance={62} />
          <Vineta />
          <div style={abajo}><Bloque {...e} at={6} out={salida} /></div>
        </AbsoluteFill>
      );
    }
    case "clips": {
      const n = e.planos.length;
      const cada = Math.floor(dur / n);
      return (
        <AbsoluteFill style={{ background: m.colores.fondo }}>
          <Barridos planos={e.planos.map((p, i) => {
            const c = pl(p);
            const d = i === n - 1 ? dur - cada * (n - 1) : cada;
            return [<Clip key={i} src={c.src} start={c.start} pos={c.pos} rate={c.rate} sonido={c.sonido} dur={d + SOLAPE} />, d];
          })} />
          <Sombra k={0.82} alcance={58} />
          <div style={abajo}><Bloque {...e} at={8} out={salida} /></div>
        </AbsoluteFill>
      );
    }
    case "fotos": {
      const pos = [
        { x: 70, y: 700, w: 560, h: 720, rot: -6, desde: [-300, 900] as [number, number] },
        { x: 450, y: 820, w: 560, h: 720, rot: 5, desde: [300, 900] as [number, number] },
        { x: 230, y: 1000, w: 600, h: 520, rot: -2, desde: [0, 1000] as [number, number] },
      ];
      return (
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 60% at 50% 60%, ${m.colores.superficie} 0%, ${m.colores.fondo} 75%)` }}>
          <div style={{ position: "absolute", left: 72, right: 72, top: 330 }}><Bloque {...e} at={4} out={salida} /></div>
          {e.fotos.slice(0, 3).map((src, i) => (
            <Tarjeta key={src} src={src} at={10 + i * 9} out={salida - 4 + i * 2} {...pos[i]} />
          ))}
        </AbsoluteFill>
      );
    }
    case "frase": {
      const c = e.clip ? pl(e.clip) : null;
      return (
        <AbsoluteFill style={{ background: m.colores.fondo, justifyContent: "center", alignItems: "center" }}>
          {c && <><Clip src={c.src} start={c.start} pos={c.pos} rate={c.rate} sonido={c.sonido} dur={dur} /><AbsoluteFill style={{ background: alfa(m.colores.fondo, 0.62) }} /></>}
          <div style={{ position: "relative", padding: "0 72px" }}><Bloque {...e} at={6} out={salida} centro /></div>
        </AbsoluteFill>
      );
    }
    case "cierre":
      return <Cierre subir={subir} planos={e.planos.map(pl)} seg={Math.round(dur / Math.max(e.planos.length, 1))} cta={e.cta ?? e.texto} destacado={e.destacado} detalle={e.detalle} lineas={e.lineas} />;
  }
};

export const Reel: React.FC<{ pieza: PiezaReel }> = ({ pieza }) => {
  const fps = pieza.fps ?? 30;
  const f = useCurrentFrame();
  const m = useMarca();
  const voz = typeof pieza.voz === "string" ? { src: pieza.voz } : pieza.voz;
  const sub = typeof pieza.subtitulos === "string" ? { archivo: pieza.subtitulos } : pieza.subtitulos;
  // Los textos de las escenas dejan libre el lugar de los subtítulos.
  const subir = sub && (sub.posicion ?? "abajo") === "abajo" ? ALTO_SUBTITULOS : 0;
  let t = 0;
  const tramos = pieza.escenas.map((e, i) => {
    const desde = t;
    const dur = Math.round(e.duracion * fps);
    t += dur;
    const entrada = e.entrada ?? (i === 0 ? "corte" : i % 2 ? "barrido" : "mosaico");
    return { e, desde, dur, entrada, i };
  });
  const ultimo = tramos[tramos.length - 1];
  return (
    <AbsoluteFill style={{ background: m.colores.fondo }}>
      {tramos.map(({ e, desde, dur, entrada, i }) => {
        const adelanto = entrada === "barrido" ? SOLAPE : entrada === "fundido" ? 10 : 0;
        const vista = <EscenaVista e={e} dur={dur + adelanto} subir={subir} />;
        return (
          <Sequence key={i} from={desde - adelanto} durationInFrames={dur + adelanto}>
            {entrada === "barrido" ? <Barrido dur={dur} solape={SOLAPE} ultimo>{vista}</Barrido>
              : entrada === "fundido" ? <Fundido>{vista}</Fundido> : vista}
          </Sequence>
        );
      })}
      {tramos.filter((x) => x.entrada === "mosaico").map((x) => <Mosaico key={x.i} at={x.desde - 19} />)}
      {pieza.cabecera && ultimo && (
        <Cabecera out={ultimo.e.tipo === "cierre" ? ultimo.desde - 10 : ultimo.desde + ultimo.dur} rotulo={typeof pieza.cabecera === "string" ? pieza.cabecera : undefined} />
      )}
      {sub && <Subtitulos desde={voz?.desde} {...sub} />}
      {voz && <Voz {...voz} />}
      <AbsoluteFill style={{ background: m.colores.fondo, opacity: 1 - ease(f, 0, 6, 0, 1) }} />
    </AbsoluteFill>
  );
};
