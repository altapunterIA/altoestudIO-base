// Flyer armado desde un JSON. Sale en los formatos que pida la pieza (post, historia, cuadrado).
// Estructura: foto arriba que se funde
// en el fondo, marco fino, título en tres alturas, fecha en una píldora y actividades en fila.
import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { alfa, useEstilos, useMarca, useMedio, useProyecto } from "../marca";
import { Logo, ajustar } from "../kit";

export const FORMATOS = {
  post: { ancho: 1080, alto: 1350 },
  historia: { ancho: 1080, alto: 1920 },
  cuadrado: { ancho: 1080, alto: 1080 },
  reel: { ancho: 1080, alto: 1920 },
} as const;
export type Formato = keyof typeof FORMATOS;

export type PiezaFlyer = {
  tipo: "flyer";
  formatos?: Formato[];
  foto?: string;          // medios/fotos/<foto>.jpg
  posFoto?: string;       // objectPosition, p. ej. "50% 20%"
  etiqueta?: string;      // línea chica de arriba
  titulo: string;
  destacado?: string;     // la palabra grande en la fuente destacada
  fecha?: string;
  hora?: string;
  detalle?: string;
  items?: string[];
  cierre?: string;
  firma?: string;
};

export const Flyer: React.FC<{ pieza: PiezaFlyer; formato: Formato }> = ({ pieza: p, formato }) => {
  const m = useMarca();
  const pr = useProyecto();
  const medio = useMedio();
  const { TITULO, DESTACADO, ETIQUETA, TEXTO } = useEstilos();
  const c = m.colores;
  const { alto } = FORMATOS[formato];
  const alta = alto >= 1900;
  const sc = alta ? 1 : alto >= 1300 ? 0.86 : 0.74;
  const altoFoto = alta ? 1000 : alto * 0.62;
  return (
    <AbsoluteFill style={{ background: c.fondo }}>
      {p.foto && (
        <Img src={medio(`medios/fotos/${p.foto}.jpg`)} style={{
          position: "absolute", left: 0, top: 0, width: "100%", height: altoFoto, objectFit: "cover", objectPosition: p.posFoto ?? "50% 30%",
          filter: "saturate(0.94) contrast(1.05) brightness(0.92)",
        }} />
      )}
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${alfa(c.fondo, alta ? 1 : 0.7)} ${alta ? 5 : 0}%, ${alfa(c.fondo, 0.12)} ${alta ? 18 : 14}%, ${alfa(c.fondo, 0.1)} 28%, ${alfa(c.fondo, 0.85)} ${alta ? 46 : 44}%, ${c.fondo} ${alta ? 56 : 62}%, ${c.superficie} 100%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 30% at 50% 108%, ${alfa(c.acento, 0.5)} 0%, ${alfa(c.acento, 0)} 70%)` }} />
      <div style={{ position: "absolute", inset: 34, border: `2px solid ${c.filete}`, borderRadius: 6 }} />

      <div style={{ position: "absolute", left: 0, right: 0, top: alta ? 190 : 72, display: "flex", justifyContent: "center", alignItems: "center", gap: 18, ...ETIQUETA, fontSize: 26 * sc, textShadow: "0 2px 12px rgba(0,0,0,0.6)" }}>
        <Logo size={56 * sc} />
        {pr.nombre}
      </div>

      <div style={{ position: "absolute", left: 60, right: 60, bottom: alta ? 150 : 62 * sc, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        {p.etiqueta && <div style={{ ...ETIQUETA, fontSize: 34 * sc, color: c.acentoClaro, textShadow: "0 2px 14px rgba(0,0,0,0.7)" }}>{p.etiqueta}</div>}
        <div style={{ ...TITULO, fontSize: ajustar(p.titulo, 960, 150, TITULO) * sc, marginTop: 18 * sc, whiteSpace: "pre-line", textShadow: "0 6px 30px rgba(0,0,0,0.55)" }}>{p.titulo}</div>
        {p.destacado && <div style={{ ...DESTACADO, fontSize: ajustar(p.destacado, 960, 230, DESTACADO) * sc, marginTop: -8 * sc, lineHeight: 0.95, whiteSpace: "pre-line" }}>{p.destacado}</div>}

        {(p.fecha || p.hora) && (
          <div style={{ display: "flex", marginTop: 40 * sc, border: `2px solid ${c.acentoClaro}`, borderRadius: 999, overflow: "hidden", ...TEXTO, fontWeight: 700, fontSize: 44 * sc, lineHeight: 1 }}>
            {p.fecha && <div style={{ background: c.acentoClaro, color: c.texto, padding: `${16 * sc}px ${34 * sc}px` }}>{p.fecha}</div>}
            {p.hora && <div style={{ padding: `${16 * sc}px ${34 * sc}px` }}>{p.hora}</div>}
          </div>
        )}
        {p.detalle && <div style={{ ...ETIQUETA, fontSize: 28 * sc, marginTop: 22 * sc, color: c.suave }}>{p.detalle}</div>}

        {p.items && p.items.length > 0 && (
          <div style={{ display: "flex", marginTop: (alta ? 60 : 40) * sc, width: 960 }}>
            {p.items.map((it, i) => (
              <div key={it} style={{ flex: 1, padding: "6px 12px", borderLeft: i ? `1.5px solid ${c.filete}` : undefined, ...TEXTO, fontWeight: 600, fontSize: (alta ? 34 : 30) * sc, whiteSpace: "pre-line", lineHeight: 1.12 }}>{it}</div>
            ))}
          </div>
        )}

        {p.cierre && <div style={{ ...DESTACADO, color: c.texto, fontSize: (alta ? 84 : 64) * sc, marginTop: (alta ? 60 : 34) * sc }}>{p.cierre}</div>}
        {p.firma && <div style={{ ...ETIQUETA, fontSize: (alta ? 24 : 20) * sc, color: c.suave, marginTop: 12 }}>{p.firma}</div>}
      </div>
    </AbsoluteFill>
  );
};
