import path from "node:path";
import { Config } from "@remotion/cli/config";

// Los archivos (logo, clips, fotos) se sirven desde la carpeta real del cliente: render.mjs y
// estudio.mjs pasan --public-dir <carpeta del cliente>/altoestudIO. Por eso staticFile() va sin
// el nombre del cliente: staticFile("medios/clips/x.mp4").
Config.setVideoImageFormat("jpeg");
Config.setPixelFormat("yuv420p");
Config.setCodec("h264");
Config.setCrf(18);
// Sin caché: las piezas entran por un acceso (proyectos/<cliente>) y la caché no se entera cuando
// se agrega una, así que "npm run piezas" y "npm run render" no la encontraban.
Config.setCachingEnabled(false);

// Remotion descarga su propio navegador la primera vez. Donde esa descarga está bloqueada (por
// ejemplo, una sesión en la nube) se le indica uno ya instalado con ALTOESTUDIO_NAVEGADOR.
if (process.env.ALTOESTUDIO_NAVEGADOR) Config.setBrowserExecutable(process.env.ALTOESTUDIO_NAVEGADOR);

// Las piezas viven fuera de este repo (en la carpeta de cada cliente): se resuelven por el acceso,
// sin seguirlo hasta la ruta real, para que react y remotion salgan de node_modules de acá.
// "@altoestudio/kit", "@altoestudio/marca" y "@altoestudio/tipos" apuntan a motor/.
Config.overrideWebpackConfig((c) => ({
  ...c,
  resolve: {
    ...c.resolve,
    symlinks: false,
    alias: { ...(c.resolve?.alias ?? {}), "@altoestudio": path.resolve(process.cwd(), "motor") },
  },
}));
