// Registra solo las piezas de todos los clientes: no hace falta tocar este archivo para sumar
// un cliente o una pieza. Cada carpeta de proyectos/ con proyecto.json y marca/marca.json es
// un cliente; cada piezas/<nombre>.json o piezas/<Nombre>.tsx es una pieza.
import React from "react";
import { Composition, Folder, Still } from "remotion";
import { ConMarca, type Marca, type Proyecto } from "./marca";
import { Reel, duracionReel, type PiezaReel } from "./plantillas/Reel";
import { FORMATOS, Flyer, type PiezaFlyer } from "./plantillas/Flyer";
import type { PiezaCodigo } from "./tipos";

type Contexto = { keys(): string[]; (k: string): any };
declare const require: { context(dir: string, sub: boolean, re: RegExp): Contexto };

// Los accesos que empiezan con "_" no se registran.
const proyectos = require.context("../proyectos", true, /^\.\/[a-z0-9-]+\/proyecto\.json$/);
const marcas = require.context("../proyectos", true, /^\.\/[a-z0-9-]+\/marca\/marca\.json$/);
const json = require.context("../proyectos", true, /^\.\/[a-z0-9-]+\/piezas\/[a-z0-9-]+\.json$/);
const codigo = require.context("../proyectos", true, /^\.\/[a-z0-9-]+\/piezas\/[A-Za-z0-9-]+\.tsx$/);

const claves = (c: Contexto) => c.keys().filter((k) => k.startsWith("./"));
const partes = (k: string) => k.slice(2).split("/"); // ["cliente", "piezas", "nombre.json"]

const enMarca = (slug: string, marca: Marca, proyecto: Proyecto, Comp: React.FC<any>) => {
  const Envuelta: React.FC<Record<string, unknown>> = (props) => (
    <ConMarca slug={slug} marca={marca} proyecto={proyecto}><Comp {...props} /></ConMarca>
  );
  return Envuelta;
};

type Registro = { slug: string; nodos: React.ReactNode[] };
const registros: Registro[] = [];

for (const k of claves(proyectos)) {
  const slug = partes(k)[0];
  const marcaK = `./${slug}/marca/marca.json`;
  if (!claves(marcas).includes(marcaK)) continue;
  const proyecto: Proyecto = proyectos(k);
  const marca: Marca = marcas(marcaK);
  const nodos: React.ReactNode[] = [];

  for (const pk of claves(json).filter((x) => partes(x)[0] === slug)) {
    const nombre = partes(pk)[2].replace(/\.json$/, "");
    const pieza = json(pk) as PiezaReel | PiezaFlyer;
    const id = `${slug}-${nombre}`;
    if (pieza.tipo === "reel") {
      nodos.push(<Composition key={id} id={id} component={enMarca(slug, marca, proyecto, Reel)} defaultProps={{ pieza }}
        durationInFrames={duracionReel(pieza)} fps={pieza.fps ?? 30} width={1080} height={1920} />);
    } else if (pieza.tipo === "flyer") {
      for (const formato of pieza.formatos ?? ["post", "historia"]) {
        const { ancho, alto } = FORMATOS[formato];
        nodos.push(<Still key={`${id}-${formato}`} id={`${id}-${formato}`} component={enMarca(slug, marca, proyecto, Flyer)}
          defaultProps={{ pieza, formato }} width={ancho} height={alto} />);
      }
    }
  }

  for (const ck of claves(codigo).filter((x) => partes(x)[0] === slug)) {
    const lista: PiezaCodigo[] = codigo(ck).piezas ?? [];
    for (const p of lista) {
      const id = `${slug}-${p.id}`;
      const comp = enMarca(slug, marca, proyecto, p.componente);
      const w = p.ancho ?? 1080, h = p.alto ?? 1920;
      nodos.push(p.segundos
        ? <Composition key={id} id={id} component={comp} defaultProps={p.props ?? {}} durationInFrames={Math.round(p.segundos * (p.fps ?? 30))} fps={p.fps ?? 30} width={w} height={h} />
        : <Still key={id} id={id} component={comp} defaultProps={p.props ?? {}} width={w} height={h} />);
    }
  }
  registros.push({ slug, nodos });
}

export const Root: React.FC = () => (
  <>
    {registros.map((r) => <Folder key={r.slug} name={r.slug}>{r.nodos}</Folder>)}
  </>
);
