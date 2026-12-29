import React from "react";
import { AbsoluteFill } from "remotion";
import { useEstilos, useMarca } from "@altoestudio/marca";
import { Lottie } from "@altoestudio/lottie";
import { Forma, TextoPartido } from "@altoestudio/gsap";
import type { PiezaCodigo } from "@altoestudio/tipos";

const CIRCULO = "M50 10 A40 40 0 1 1 49.9 10 Z";
const GOTA = "M50 5 C64 28 82 44 82 63 A32 32 0 1 1 18 63 C18 44 36 28 50 5 Z";
const HOJA = "M12 88 C8 40 40 10 90 10 C92 60 62 94 12 88 Z";

const Librerias: React.FC = () => {
  const { TEXTO, TITULO } = useEstilos();
  const c = useMarca().colores;
  return (
    <AbsoluteFill style={{ background: c.fondo, padding: "330px 90px", gap: 70, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Lottie src="tilde" at={5} colores={{ "#00c853": "acento" }} style={{ width: 360 }} />
        <Forma formas={[CIRCULO, GOTA, HOJA]} at={15} quieta={12} d={20} style={{ width: 360 }} />
      </div>
      <TextoPartido por="palabras" at={10} out={100} style={{ ...TITULO, fontSize: 150, lineHeight: 1.15 }}>Ñandú, águila y pingüino</TextoPartido>
      <TextoPartido at={25} out={104} style={{ ...TEXTO, fontSize: 56, lineHeight: 1.3 }}>
        Este párrafo se parte solo en los renglones que entran en el ancho, con la tipografía de la marca ya cargada.
      </TextoPartido>
    </AbsoluteFill>
  );
};
export const piezas: PiezaCodigo[] = [{ id: "librerias", segundos: 4, componente: Librerias }];
