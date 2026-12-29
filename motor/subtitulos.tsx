// Voz y subtítulos con la marca del cliente. Sirven igual en la plantilla de reel y en las
// piezas escritas a mano:
//   <Voz src="relato" />                       medios/voces/relato.wav
//   <Subtitulos archivo="relato.srt" />        subtitulos/relato.srt (o .json con tiempos por palabra)
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { armarFrases, leerSubtitulos, type Frase, type Palabra } from "./frases";
import { ease } from "./kit";
import { alfa, useEstilos, useMarca, useMedio } from "./marca";

export type VozProps = { src: string; desde?: number; volumen?: number };
export type SubtitulosProps = {
  archivo: string;
  desde?: number;       // segundos que se corren (lo mismo que la voz, si no arranca en 0)
  posicion?: "abajo" | "centro" | "arriba";
  estilo?: "placa" | "limpio"; // con fondo de la marca, o solo texto con sombra
  tamano?: number;
  palabras?: number;    // máximo por pantalla
  resaltar?: boolean;   // marca la palabra que se está diciendo
};

// Lugar que ocupan los subtítulos de abajo: los textos de la plantilla se corren esto hacia arriba.
export const ALTO_SUBTITULOS = 250;
const MARGEN = 340; // por encima de la interfaz de Instagram

export const Voz: React.FC<VozProps> = ({ src, desde = 0, volumen = 1 }) => {
  const { fps } = useVideoConfig();
  const medio = useMedio();
  return (
    <Sequence from={Math.round(desde * fps)} layout="none">
      <Audio src={medio(`medios/voces/${src}.wav`)} volume={volumen} />
    </Sequence>
  );
};

// Renglones parejos, para que la placa abrace el texto (cortado solo, ocuparía todo el ancho).
const renglones = (palabras: Palabra[], porRenglon: number) => {
  const largo = palabras.reduce((s, p) => s + p.texto.length + 1, 0);
  const n = Math.ceil(largo / porRenglon);
  const filas: number[][] = Array.from({ length: n }, () => []);
  let t = 0;
  palabras.forEach((p, i) => {
    filas[Math.min(n - 1, Math.floor(((t + p.texto.length / 2) / largo) * n))].push(i);
    t += p.texto.length + 1;
  });
  return filas.filter((x) => x.length);
};

const useFrases = (archivo: string, max: number) => {
  const medio = useMedio();
  const url = medio(`subtitulos/${archivo}`);
  const [r, setR] = useState<{ frases: Frase[]; exactos: boolean } | null>(null);
  useEffect(() => {
    let vigente = true;
    const h = delayRender(`Subtítulos ${archivo}`);
    fetch(url)
      .then((x) => {
        if (!x.ok) throw new Error(`No existe subtitulos/${archivo} en la carpeta del cliente.`);
        return x.text();
      })
      .then((t) => {
        const { bloques, exactos } = leerSubtitulos(archivo, t);
        if (vigente) setR({ frases: armarFrases(bloques, max), exactos });
        continueRender(h);
      })
      .catch((e) => cancelRender(e));
    return () => { vigente = false; continueRender(h); };
  }, [url, archivo, max]);
  return r;
};

export const Subtitulos: React.FC<SubtitulosProps> = ({
  archivo, desde = 0, posicion = "abajo", estilo = "placa", tamano = 56, palabras = 7, resaltar,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = useMarca().colores;
  const { TEXTO } = useEstilos();
  const leidos = useFrases(archivo, palabras);
  const ms = (f / fps - desde) * 1000;
  const frase = leidos?.frases.find((x) => ms >= x.desde && ms < x.hasta);
  if (!leidos || !frase) return null;

  // Con un .srt no se sabe cuándo se dice cada palabra: solo se resalta si se pide.
  const marcar = resaltar ?? leidos.exactos;
  const entra = ease(ms, frase.desde, frase.desde + 200, 0, 1);
  const lugar: React.CSSProperties = posicion === "abajo" ? { justifyContent: "flex-end", paddingBottom: MARGEN }
    : posicion === "arriba" ? { justifyContent: "flex-start", paddingTop: MARGEN } : { justifyContent: "center" };
  const placa: React.CSSProperties = estilo === "placa"
    ? { background: alfa(c.fondo, 0.86), padding: "22px 36px 26px", borderRadius: 18 }
    : { textShadow: `0 2px 6px ${alfa(c.fondo, 0.9)}, 0 0 28px ${alfa(c.fondo, 0.85)}` };
  return (
    <AbsoluteFill style={{ alignItems: "center", ...lugar }}>
      <div style={{
        ...TEXTO, fontSize: tamano, textAlign: "center", maxWidth: 936, boxSizing: "border-box",
        opacity: entra, transform: `translateY(${(1 - entra) * 14}px)`, ...placa,
      }}>
        {renglones(frase.palabras, 864 / (tamano * 0.56)).map((fila, r) => (
          <div key={r}>
            {fila.map((i, j) => {
              const p = frase.palabras[i];
              const activa = marcar && ms >= p.desde && ms < (frase.palabras[i + 1]?.desde ?? frase.hasta);
              return <React.Fragment key={i}>{j > 0 && " "}<span style={{ color: activa ? c.acentoClaro : undefined }}>{p.texto}</span></React.Fragment>;
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
