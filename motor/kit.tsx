// Piezas de construcción para reels y flyers, sin colores fijos: todo toma la marca del cliente
// con useMarca().
import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, useCurrentFrame } from "remotion";
import { measureText } from "@remotion/layout-utils";
import { alfa, useEstilos, useMarca, useMedio, useProyecto } from "./marca";

export const SALE = Easing.bezier(0.16, 1, 0.3, 1);
export const ENTRA = Easing.bezier(0.7, 0, 0.84, 0);
export const AMBAS = Easing.bezier(0.83, 0, 0.17, 1);
export const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = (f: number, a: number, b: number, from: number, to: number, e = SALE) =>
  interpolate(f, [a, b], [from, to], { ...cl, easing: e });

// Tamaño de letra con el que el texto entra en un ancho dado, sin pasar de max. Se mide con la
// tipografía real: hay que pasarle el mismo estilo con el que se dibuja, p. ej.
//   ajustar(titulo, 936, 150, TITULO)
// Los renglones son los del texto (\n); nunca parte una línea. Con un número (o nada) en lugar del
// estilo estima por cantidad de caracteres, como antes: queda solo para las piezas ya hechas.
export const ajustar = (texto: string, ancho: number, max: number, estilo: React.CSSProperties | number = 0.56) => {
  if (typeof estilo === "number") {
    const larga = Math.max(...texto.split("\n").map((l) => l.length), 1);
    return Math.round(Math.min(max, ancho / (larga * estilo)));
  }
  const medir = (fontSize: number) => measureText({
    text: texto,
    fontSize,
    fontFamily: String(estilo.fontFamily),
    fontWeight: estilo.fontWeight,
    letterSpacing: estilo.letterSpacing === undefined ? undefined : typeof estilo.letterSpacing === "number" ? `${estilo.letterSpacing}px` : estilo.letterSpacing,
    textTransform: estilo.textTransform as Parameters<typeof measureText>[0]["textTransform"],
    additionalStyles: { fontStyle: String(estilo.fontStyle ?? "normal") },
  }).width;
  let t = Math.max(1, Math.floor(Math.min(max, (ancho / Math.max(medir(100), 1)) * 100)));
  while (t > 1 && medir(t) > ancho) t--; // el espaciado en px no crece con la letra
  return t;
};

// ---------- Material ----------
// Clip preparado (medios/clips/<src>.mp4) con un acercamiento lento. Va mudo salvo que se pida
// sonido (true, o un volumen de 0 a 1); el clip tiene que estar preparado con "audio": true.
export const Clip: React.FC<{
  src: string; dur: number; start?: number; z?: [number, number]; pos?: string; rate?: number; sonido?: boolean | number; style?: React.CSSProperties;
}> = ({ src, dur, start = 0, z = [1.0, 1.06], pos = "50% 50%", rate = 1, sonido = false, style }) => {
  const f = useCurrentFrame();
  const medio = useMedio();
  const s = interpolate(f, [0, dur], z, cl);
  return (
    <AbsoluteFill style={{ transform: `scale(${s})`, ...style }}>
      <OffthreadVideo src={medio(`medios/clips/${src}.mp4`)} startFrom={start} playbackRate={rate} muted={!sonido} volume={Number(sonido)}
        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: pos }} />
    </AbsoluteFill>
  );
};

// Foto preparada (medios/fotos/<src>.jpg) que se asienta.
export const Foto: React.FC<{ src: string; style?: React.CSSProperties; z?: [number, number]; at?: number; dur?: number; pos?: string }> = ({ src, style, z = [1.12, 1], at = 0, dur = 60, pos = "50% 50%" }) => {
  const f = useCurrentFrame();
  const medio = useMedio();
  const s = ease(f, at, at + dur, z[0], z[1], Easing.out(Easing.quad));
  return <Img src={medio(`medios/fotos/${src}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: pos, transform: `scale(${s})`, ...style }} />;
};

export const Logo: React.FC<{ size: number; style?: React.CSSProperties }> = ({ size, style }) => {
  const m = useMarca();
  const medio = useMedio();
  const img = <Img src={medio(m.logoSobreOscuro ?? m.logo)} style={{ width: m.logoEnCirculo ? size * 0.68 : size, height: m.logoEnCirculo ? size * 0.68 : size, objectFit: "contain" }} />;
  if (!m.logoEnCirculo) return <div style={style}>{img}</div>;
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: m.colores.texto, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 20px 50px rgba(0,0,0,0.45)", ...style }}>{img}</div>
  );
};

// ---------- Tipografía cinética ----------
// Línea con máscara: sube, se endereza y pierde el desenfoque. La máscara deja 0.3em arriba y
// abajo para las tildes de las mayúsculas y las letras que bajan (el interlineado es ajustado), y el
// recorrido suma esos dos márgenes para que el texto quede escondido del todo.
export const Linea: React.FC<{ at: number; out?: number; style?: React.CSSProperties; children: React.ReactNode; d?: number; dir?: 1 | -1 }> = ({ at, out, style, children, d = 20, dir = 1 }) => {
  const f = useCurrentFrame();
  const p = ease(f, at, at + d, 0, 1);
  const q = out === undefined ? 0 : ease(f, out, out + 10, 0, 1, ENTRA);
  const y = ((1 - p) - q) * dir;
  const blur = (1 - p) * 7 + q * 7;
  return (
    <div style={{ overflow: "hidden", fontSize: style?.fontSize, padding: "0.3em 0.06em", margin: "-0.3em -0.06em" }}>
      <div style={{ transform: `translateY(calc(${y * 100}% + ${y * 0.62}em)) skewY(${(1 - p) * 5 * dir}deg)`, transformOrigin: "left", filter: blur > 0.2 ? `blur(${blur}px)` : undefined, whiteSpace: "pre-line", ...style, fontSize: undefined }}>
        {children}
      </div>
    </div>
  );
};

// Letra por letra, para palabras gigantes.
export const Letras: React.FC<{ texto: string; at: number; out?: number; paso?: number; style?: React.CSSProperties }> = ({ texto, at, out, paso = 2, style }) => (
  <div style={{ display: "flex", justifyContent: style?.textAlign === "center" ? "center" : "flex-start" }}>
    {texto.split("").map((c, i) => (
      <Linea key={i} at={at + i * paso} out={out === undefined ? undefined : out + i} style={style}>{c === " " ? " " : c}</Linea>
    ))}
  </div>
);

// Filete que se dibuja.
export const Filete: React.FC<{ at: number; out?: number; w: number; color?: string; h?: number; origen?: string }> = ({ at, out, w, color, h = 4, origen = "left" }) => {
  const f = useCurrentFrame();
  const m = useMarca();
  const s = ease(f, at, at + 18, 0, 1) * (out === undefined ? 1 : 1 - ease(f, out, out + 10, 0, 1, ENTRA));
  return <div style={{ width: w, height: h, background: color ?? m.colores.acentoClaro, transform: `scaleX(${s})`, transformOrigin: origen }} />;
};

// Degradé del fondo para que el texto se lea sobre el material.
export const Sombra: React.FC<{ k?: number; arriba?: boolean; alcance?: number }> = ({ k = 0.8, arriba = false, alcance = 55 }) => {
  const c = useMarca().colores.fondo;
  return <AbsoluteFill style={{ background: `linear-gradient(to ${arriba ? "bottom" : "top"}, ${alfa(c, k)} 0%, ${alfa(c, k * 0.6)} ${alcance * 0.45}%, ${alfa(c, 0)} ${alcance}%)` }} />;
};

export const Vineta: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.4) 100%)", pointerEvents: "none" }} />
);

// Cabecera fina: logo, nombre del cliente y un número o rótulo a la derecha.
export const Cabecera: React.FC<{ at?: number; out: number; rotulo?: string; top?: number }> = ({ at = 6, out, rotulo, top = 236 }) => {
  const f = useCurrentFrame();
  const m = useMarca();
  const p = useProyecto();
  const { ETIQUETA } = useEstilos();
  const o = ease(f, at, at + 14, 0, 1) * (1 - ease(f, out, out + 8, 0, 1, ENTRA));
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 72, right: 72, top, opacity: o }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", ...ETIQUETA, fontSize: 24 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Logo size={40} />
          {p.nombreCorto}
        </span>
        {rotulo && <span style={{ opacity: 0.8 }}>{rotulo}</span>}
      </div>
      <div style={{ height: 1.5, marginTop: 20, background: m.colores.filete, transform: `scaleX(${ease(f, at + 4, at + 30, 0, 1)})`, transformOrigin: "left" }} />
    </div>
  );
};

// ---------- Transiciones ----------
// Cortina de mosaicos en diagonal: tapa el corte en at + 19.
export const Mosaico: React.FC<{ at: number; cols?: number; rows?: number }> = ({ at, cols = 6, rows = 10 }) => {
  const f = useCurrentFrame();
  const m = useMarca();
  if (f < at || f > at + 40) return null;
  const w = 1080 / cols, h = 1920 / rows;
  const t = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const d = ((c + r) / (cols + rows - 2)) * 10;
    const s = ease(f, at + d, at + d + 9, 0, 1, Easing.out(Easing.cubic)) * (1 - ease(f, at + d + 20, at + d + 29, 0, 1, Easing.in(Easing.cubic)));
    if (s <= 0) continue;
    const hot = (c * 7 + r * 3) % 9 === 0;
    t.push(<div key={`${r}-${c}`} style={{ position: "absolute", left: c * w - 0.5, top: r * h - 0.5, width: w + 1, height: h + 1, background: hot ? m.colores.acento : m.colores.fondo, transform: `scale(${s})`, borderRadius: (1 - s) * 40 }} />);
  }
  return <AbsoluteFill>{t}</AbsoluteFill>;
};

// Entrada con barrido y desenfoque direccional (whip pan).
export const Barrido: React.FC<{ dur: number; solape?: number; dir?: "x" | "y"; primero?: boolean; ultimo?: boolean; children: React.ReactNode }> = ({ dur, solape = 8, dir = "x", primero, ultimo, children }) => {
  const f = useCurrentFrame();
  const id = "mb" + React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const pin = primero ? 1 : ease(f, 0, solape, 0, 1, AMBAS);
  const pout = ultimo ? 0 : ease(f, dur, dur + solape, 0, 1, AMBAS);
  const off = (1 - pin) * 100 - pout * 35;
  const v = primero ? 0 : Math.sin(pin * Math.PI) * 60 + (ultimo ? 0 : Math.sin(pout * Math.PI) * 30);
  return (
    <AbsoluteFill style={{ transform: dir === "x" ? `translateX(${off}%)` : `translateY(${off}%)`, filter: v > 0.5 ? `url(#${id})` : undefined }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation={dir === "x" ? `${v} 0` : `0 ${v}`} />
        </filter>
      </svg>
      {children}
    </AbsoluteFill>
  );
};

// Fundido de entrada.
export const Fundido: React.FC<{ d?: number; children: React.ReactNode }> = ({ d = 10, children }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: d > 0 ? ease(f, 0, d, 0, 1, Easing.inOut(Easing.quad)) : 1 }}>{children}</AbsoluteFill>;
};

// Planos encadenados con barrido: [contenido, duración].
export const Barridos: React.FC<{ planos: [React.ReactNode, number][]; dir?: "x" | "y"; solape?: number }> = ({ planos, dir = "x", solape = 8 }) => {
  let t = 0;
  return (
    <>
      {planos.map(([nodo, d], i) => {
        const from = t;
        t += d;
        return (
          <Sequence key={i} from={from} durationInFrames={d + (i === planos.length - 1 ? 0 : solape)}>
            <Barrido dur={d} solape={solape} dir={dir} primero={i === 0} ultimo={i === planos.length - 1}>{nodo}</Barrido>
          </Sequence>
        );
      })}
    </>
  );
};

// Tarjeta de foto con perspectiva: entra girando en 3D.
export const Tarjeta: React.FC<{
  src: string; at: number; out: number; x: number; y: number; w: number; h: number; rot: number; desde?: [number, number]; ry?: number; pos?: string;
}> = ({ src, at, out, x, y, w, h, rot, desde = [0, 900], ry = 35, pos }) => {
  const f = useCurrentFrame();
  if (f < at || f > out + 14) return null;
  const p = ease(f, at, at + 22, 0, 1);
  const q = ease(f, out, out + 14, 0, 1, ENTRA);
  const tx = (1 - p) * desde[0] + q * -desde[0] * 0.6;
  const ty = (1 - p) * desde[1] - q * 1200;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, perspective: 1600 }}>
      <div style={{
        width: "100%", height: "100%", borderRadius: 26, overflow: "hidden",
        transform: `translate(${tx}px, ${ty}px) rotateY(${(1 - p) * ry}deg) rotateX(${(1 - p) * 18}deg) rotate(${rot + (1 - p) * rot * 2}deg)`,
        boxShadow: "0 40px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.12) inset",
      }}>
        <Foto src={src} at={at} dur={70} pos={pos} />
      </div>
    </div>
  );
};

// ---------- Cierre ----------
// Pantalla completa: planos de ~2 s encadenados con fundido corto, y los datos encima.
// Sin tarjeta ni marco: achicar la imagen recorta mal el material.
export type PlanoCierre = { src: string; start?: number; rate?: number; pos?: string };
export const Cierre: React.FC<{
  planos: PlanoCierre[]; seg?: number; at?: number;
  cta?: string; destacado?: string; detalle?: string; lineas?: string[];
  subir?: number; // corre los datos hacia arriba, para dejar lugar a los subtítulos
}> = ({ planos, seg = 60, at = 0, subir = 0, ...txt }) => {
  const f = useCurrentFrame();
  const m = useMarca();
  const p = useProyecto();
  const { TITULO, DESTACADO, ETIQUETA, TEXTO } = useEstilos();
  const c = m.colores;
  const cta = txt.cta ?? p.contacto?.cta ?? p.nombreCorto;
  const destacado = txt.destacado ?? p.contacto?.destacado;
  const detalle = txt.detalle ?? p.contacto?.detalle;
  const lineas = txt.lineas ?? p.contacto?.lineas ?? [];
  const x = 8;
  const t = at + 6;
  return (
    <AbsoluteFill style={{ background: c.fondo }}>
      {planos.map((pl, i) => {
        const from = i * seg - (i ? x : 0);
        const dur = seg + (i ? x : 0);
        const ultimo = i === planos.length - 1;
        return (
          <Sequence key={i} from={from} durationInFrames={ultimo ? Infinity : dur}>
            <Fundido d={i ? x : 0}><Clip src={pl.src} dur={ultimo ? dur + 20 : dur} start={pl.start} rate={pl.rate} pos={pl.pos} z={[1.08, 1.0]} /></Fundido>
          </Sequence>
        );
      })}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 95% 42% at 50% calc(50% - ${subir}px), ${alfa(c.fondo, 0.8)} 0%, ${alfa(c.fondo, 0.52)} 70%, ${alfa(c.fondo, 0.44)} 100%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 30% at 50% 100%, ${alfa(c.acento, 0.45)} 0%, ${alfa(c.acento, 0)} 70%)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 560 - subir, display: "flex", justifyContent: "center", transform: `scale(${ease(f, t, t + 20, 0, 1, Easing.out(Easing.back(1.4)))})` }}>
        <Logo size={172} />
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 790 - subir, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <Linea at={t + 4} style={{ ...TITULO, fontSize: ajustar(cta, 960, 118, TITULO) }}>{cta}</Linea>
        {destacado && <Linea at={t + 8} style={{ ...DESTACADO, fontSize: ajustar(destacado, 960, 160, DESTACADO), marginTop: -6 }}>{destacado}</Linea>}
        {detalle && (
          <div style={{ display: "flex", alignItems: "center", gap: 26, marginTop: 30 }}>
            <Filete at={t + 12} w={90} color={c.filete} h={2} origen="right" />
            <Linea at={t + 12} style={{ ...ETIQUETA, fontSize: 32 }}>{detalle}</Linea>
            <Filete at={t + 12} w={90} color={c.filete} h={2} />
          </div>
        )}
        <div style={{ marginTop: 56, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          {lineas.map((s, i) => (
            <Linea key={s} at={t + 16 + i * 3} style={{ ...TEXTO, fontSize: 40, color: i === lineas.length - 1 ? c.texto : c.suave }}>{s}</Linea>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// Trazos que se dibujan y fondos orgánicos.
export { LogoTrazo, Manchas, Olas, Trazo, type Mancha } from "./organico";
