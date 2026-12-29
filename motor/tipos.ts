import type React from "react";

// Lo que exporta una pieza escrita a mano (proyectos/<cliente>/piezas/<Nombre>.tsx):
//   export const piezas: PiezaCodigo[] = [{ id: "anuncio", segundos: 15, componente: Anuncio }];
// Sin "segundos" es una imagen fija (flyer). El tamaño por defecto es 1080×1920.
export type PiezaCodigo = {
  id: string;
  componente: React.FC<any>;
  segundos?: number;
  fps?: number;
  ancho?: number;
  alto?: number;
  props?: Record<string, unknown>;
};
