// Ejemplo de trazos y fondos orgánicos del kit: sin fotos ni videos, solo la marca.
// Usa tres recursos (manchas, logo que se dibuja y trazo); es el máximo por pieza.
import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { useEstilos, useMarca, useProyecto } from "@altoestudio/marca";
import { Linea, LogoTrazo, Manchas, Olas, Trazo, ajustar } from "@altoestudio/kit";
import type { PiezaCodigo } from "@altoestudio/tipos";

// Subrayado hecho a mano: ida larga y vuelta corta.
const SUBRAYADO = "M4 22C110 6 260 2 396 12C300 14 190 20 120 34";

const Apertura: React.FC = () => {
  const p = useProyecto();
  const { TITULO } = useEstilos();
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 70 }}>
      <LogoTrazo size={520} at={8} dur={54} out={104} grosor={6} />
      <Linea at={62} out={106} style={{ ...TITULO, fontSize: ajustar(p.nombreCorto, 920, 150, TITULO), textAlign: "center" }}>{p.nombreCorto}</Linea>
    </AbsoluteFill>
  );
};

const Mensaje: React.FC = () => {
  const { TITULO, DESTACADO, TEXTO } = useEstilos();
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: 430 }}>
      <Linea at={4} style={{ ...TITULO, fontSize: 150 }}>Tu marca</Linea>
      <Linea at={10} style={{ ...DESTACADO, fontSize: 170, marginTop: 14 }}>a mano</Linea>
      <Trazo d={SUBRAYADO} at={26} w={760} grosor={12} style={{ marginTop: 24 }} />
      <Linea at={44} style={{ ...TEXTO, fontSize: 46, marginTop: 60 }}>Un trazo que se dibuja{"\n"}y un fondo que respira.</Linea>
    </div>
  );
};

const Reel: React.FC = () => (
  <AbsoluteFill>
    <Manchas at={0} />
    <Sequence durationInFrames={120}><Apertura /></Sequence>
    <Sequence from={118}><Mensaje /></Sequence>
  </AbsoluteFill>
);

// Placa fija: el mismo fondo sirve quieto. Las olas van solas, sin manchas.
const Placa: React.FC = () => {
  const c = useMarca().colores;
  const { TITULO, TEXTO } = useEstilos();
  return (
    <AbsoluteFill style={{ background: c.fondo }}>
      <Olas alto={0.38} />
      <div style={{ position: "absolute", left: 80, right: 80, top: 230 }}>
        <div style={{ ...TITULO, fontSize: 170, lineHeight: 1.05 }}>Olas con{"\u00a0"}la marca</div>
        <div style={{ ...TEXTO, fontSize: 46, marginTop: 50 }}>Una placa sin foto.</div>
      </div>
    </AbsoluteFill>
  );
};

export const piezas: PiezaCodigo[] = [
  { id: "organico", segundos: 8, componente: Reel },
  { id: "organico-placa", componente: Placa, alto: 1350 },
];
