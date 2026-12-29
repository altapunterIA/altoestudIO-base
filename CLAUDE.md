# altoestudIO

Programa para producir reels y flyers de cualquier cliente con Remotion. La identidad visual
(colores, tipografías, logo) se saca del sitio web del cliente y queda en un archivo de marca.
Las plantillas y el kit leen ese archivo: ninguna pieza tiene colores ni tipografías escritos a mano.

Hablá en español rioplatense (voseo). El usuario prefiere recibir piezas terminadas antes que
muchas consultas intermedias, pero sí consultá lo que no se puede deducir (ver "Antes de empezar").

## Primera vez en esta computadora

Si no existe `node_modules/`, el programa todavía no está instalado: antes de cualquier otra cosa,
instalalo vos. El usuario puede no saber de programación: no le pases una lista de tareas, hacelo y
contale en palabras simples qué vas haciendo.

1. Decile en un mensaje qué se va a instalar: Git, Node.js y ffmpeg (solo lo que falte), los
   paquetes del proyecto y el navegador que usa Remotion. Son unos cuantos minutos de descarga.
2. Corré el instalador desde la carpeta del repositorio. Se puede repetir sin problema.
   - Windows: `powershell -ExecutionPolicy Bypass -File instalar.ps1`. Pueden abrirse ventanas de
     Windows pidiendo permiso: avisale que las acepte.
   - macOS y Linux: `bash instalar.sh`. Si termina diciendo que necesita la contraseña, vos no podés
     escribirla: pedile al usuario que abra la aplicación Terminal y pegue el comando que muestra.
   - Usá un tiempo de espera largo (10 minutos) o correlo en segundo plano.
3. Termina con una revisión que exporta un flyer y un reel de prueba (`npm run revisar`). Está
   instalado solo si dice "Todo listo". Si algo falla, el mensaje dice qué: resolvelo y repetí.
4. Mostrale el flyer y la hoja del reel que quedaron en `pruebas/cliente-prueba/altoestudIO/salida/`.
5. En Windows, los programas recién instalados no se ven en las ventanas que ya estaban abiertas:
   pedile que cierre la terminal, abra otra en esta carpeta y vuelva a escribir `claude`.
6. Preguntale con qué cliente quiere empezar y seguí con la skill `nuevo-cliente`.

Si algo deja de andar más adelante, `npm run revisar` dice qué falta. Para actualizar el programa:
`git pull` y después `npm ci`.

## Este repositorio se comparte: nada de clientes acá

Lo usan varias personas, cada una con sus clientes. **Nunca** commitees ni subas acá nombres, logos,
fotos, textos, piezas ni rutas de un cliente: tampoco en comentarios, ejemplos o mensajes de commit.
`clientes.json` y `proyectos/` están en `.gitignore`: no los fuerces con `git add -f`. Para ejemplos
está `cliente-prueba`, que es inventado. Acá solo se suben mejoras del programa, y solo si te lo piden.

## Mapa

```
README.md                 instalación y uso, para personas
GUIA.md                   guía de uso con ejemplos de pedidos
instalar.ps1 / .sh        instaladores (Windows / macOS y Linux)
CLAUDE.md                 este archivo: cómo se trabaja acá
motor/                    código Remotion compartido por todos los clientes
  marca.tsx               contexto de marca: useMarca(), useEstilos(), useMedio(), alfa()
  kit.tsx                 piezas de animación: Clip, Foto, Logo, Linea, Letras, Filete, Sombra,
                          Cabecera, Mosaico, Barrido(s), Fundido, Tarjeta, Cierre
  lottie.tsx              Lottie: íconos y stickers animados, con los colores de la marca
  gsap.tsx                TextoPartido, Forma y useLineaDeTiempo (GSAP movido por el cuadro)
  organico.tsx            trazos SVG que se dibujan (Trazo, LogoTrazo) y fondos orgánicos
                          (Olas, Manchas); se importan desde @altoestudio/kit
  subtitulos.tsx          Voz y Subtitulos, con la marca del cliente (frases.ts: arma las frases)
  plantillas/Reel.tsx     reel armado desde JSON (escenas)
  plantillas/Flyer.tsx    flyer armado desde JSON (post, historia, cuadrado)
  Root.tsx                registra solo las piezas de proyectos/: no hace falta editarlo
herramientas/             scripts (ver "Comandos")
pruebas/cliente-prueba/   cliente inventado para comparar piezas antes y después de tocar motor/
plantilla-cliente/        lo que se copia a la carpeta de cada cliente nuevo
clientes.json             registro: { "<cliente>": "<carpeta del cliente>" } — de cada computadora, no se versiona
proyectos/<cliente>       ACCESO (junction) a <carpeta del cliente>/altoestudIO — no se versiona
```

**Los datos de cada cliente viven en su propia carpeta**, en la subcarpeta `altoestudIO/`
(por ejemplo `Desktop/lo-de-ana/altoestudIO/`), y se versionan en el repositorio del cliente, si tiene.
Este repo tiene solo el programa. Se trabaja siempre por el acceso `proyectos/<cliente>/`, que
apunta ahí; `npm run enlazar` lo recrea si falta. Contenido de esa carpeta:

```
<carpeta del cliente>/altoestudIO/
    proyecto.json         nombre, carpetas de origen, estilos del sitio, logo, contacto, grade
                          ({cliente} en una ruta = la carpeta del cliente)
    marca/marca.json      LA marca: colores por rol, tipografías por rol, logo
    marca/extraida.json   lo que encontró el extractor en el sitio (en bruto, se regenera)
    reglas.md             lo que el cliente pidió, prohibió o corrigió
    medios.json           catálogo de clips, fotos y voces a preparar (cortes de los originales)
    subtitulos/           textos de las voces: .srt, o .json con el tiempo de cada palabra
    piezas/<pieza>.json   pieza armada con plantilla
    piezas/<Pieza>.tsx    pieza compuesta a mano con el kit
    lottie/               animaciones .json (se versionan: no se pueden regenerar)
    medios/               clips, fotos y voces preparados (no se versiona)
    salida/               lo exportado: lo que se publica (no se versiona)
```

Ningún sitio de cliente publica esa subcarpeta (cada uno publica solo su `dist/` o `public/`).
En un cliente nuevo, revisá cómo se publica su sitio antes de crearla.

## Comandos

```
npm run revisar [-- --rapido]               revisa la instalación (--rapido: sin exportar la prueba)
npm run nuevo -- <cliente> --carpeta <carpeta del cliente> --nombre "Nombre" --corto "Corto" --sitio <carpeta> [--material <carpeta>]
npm run enlazar                             recrea los accesos de proyectos/ según clientes.json
npm run marca -- <cliente> [--rehacer]      vuelve a leer el sitio (marca.json no se pisa sin --rehacer)
npm run medios -- <cliente> [pieza] [--forzar]
npm run piezas -- <cliente>                 lista las piezas registradas
npm run render -- <cliente> <pieza> [--formato post] [--escala 0.5] [--audio]
npm run hoja -- <video.mp4> [--cada 0.5]    hoja de contacto para revisar
npm run estudio -- <cliente>                Remotion Studio con los archivos de ese cliente
```

## Flujo de trabajo

### Cliente nuevo
Seguí la skill `nuevo-cliente`. En resumen: `npm run nuevo`, revisar la marca propuesta mirando
una pieza de prueba, completar contacto y `reglas.md`, y confirmar con el usuario lo dudoso.

### Pieza nueva (reel o flyer)
Seguí la skill `pieza`. En resumen:
1. Leé `proyectos/<cliente>/reglas.md` y `marca/marca.json` antes de cualquier otra cosa.
2. Mirá el material de verdad (hojas de contacto de los videos, las fotos) antes de elegir planos.
3. Elegí el camino: **plantilla JSON** para algo rápido y estándar; **.tsx con el kit** para una
   pieza con idea propia (casi siempre conviene para reels importantes: las piezas compuestas a
   mano se distinguen; la plantilla es el piso, no el techo).
4. Declarar medios → `npm run medios` → `npm run render` → revisar la hoja de contacto o la imagen.
5. Corregir hasta que no haya texto cortado, choques ni planos prohibidos. Recién ahí mostrar.

## Antes de empezar una pieza: qué confirmar

- **Duración.** Reels de ~20 s salvo que pidan otra cosa. Si piden más de un minuto (sobre todo
  si dicen "corto"), preguntá si no se equivocaron antes de arrancar.
- **Formato y destino:** reel 1080×1920, post 1080×1350, historia 1080×1920, cuadrado 1080×1080.
- **Datos:** fechas, horarios, teléfonos y direcciones salen del pedido o del sitio del cliente.
  No inventes ninguno; si falta, dejalo marcado y avisá.
- **Permisos de imagen** de las personas que aparecen, si el cliente no los confirmó.

## Criterios de calidad (valen para todos los clientes)

- **Tipografía grande**, protagonista. Nada que no se lea en un teléfono: texto corrido desde 36 px,
  etiquetas desde 22 px en 1080 de ancho.
- **Elegante, no recargado.** Dos o tres recursos de transición distintivos por pieza, no más.
  Los trazos y los fondos orgánicos cuentan como recursos, y va un solo fondo por pieza:
  `Olas` o `Manchas`, no los dos. Nada de glitch, zooms bruscos, transiciones de plantilla de
  editor ni efectos "porque sí".
- **Cierre a pantalla completa**: planos de ~2 s encadenados con los datos encima (`Cierre` del
  kit). No achicar la imagen a una tarjeta o marco: recorta mal el material.
- **Textos llanos**: frases cortas (6–8 palabras por pantalla, ≥ 1,5 s en pantalla), sin clichés
  ni frases poéticas forzadas, sin nombres de lugares concretos salvo que el cliente los pida.
- **Zona segura**: nada importante en el 15 % superior ni en el inferior (ahí va la interfaz de
  Instagram).
- **Videos sin pista de audio** por defecto: la música se suma en Instagram. Con voz o música
  propia, `--audio`. Un reel con voz lleva subtítulos: mucha gente lo mira sin sonido.
- **Revisar antes de entregar**: hoja de contacto completa, no cuadro por cuadro. Buscar texto
  cortado, superposiciones, planos negros, planos repetidos y cualquier cosa de `reglas.md`.
- Los originales del cliente no se tocan nunca: todo se corta en `medios/`.
- **Tipografías**: si al terminar `npm run render` aparece "⚠ TIPOGRAFÍAS", la pieza salió con otra
  letra: no se entrega así. Arreglá la conexión o `marca.json` y exportá de nuevo.

## Lottie y GSAP: cuándo usarlos

El kit va primero. Estos dos cubren lo que el kit no hace y cuentan dentro de los dos o tres
recursos por pieza.

- **`Lottie`** (`@altoestudio/lottie`): un ícono, sticker o adorno animado que ya existe como `.json`.
  Va en `lottie/<nombre>.json`. `colores={{ "#00c853": "acento" }}` cambia un color liso del
  original por un rol de la marca; los degradés y las imágenes no se cambian. De LottieFiles, bajá
  "Lottie JSON" (no `.lottie`) y revisá la licencia de esa animación antes de usarla.
- **`TextoPartido`** (`@altoestudio/gsap`): un párrafo que entra por `renglones` reales o por
  `palabras`. Para títulos cortos alcanza con `Linea` y `Letras`.
- **`Forma`** (`@altoestudio/gsap`): una silueta que se transforma en otra (paths con el mismo viewBox).
- **`useLineaDeTiempo`** (`@altoestudio/gsap`): secuencias propias con muchos elementos. Tiempos en
  segundos; sin callbacks, `random()` ni `play()`: el render los rechaza.
- La licencia de GSAP es gratuita también para trabajos comerciales, pero no permite usarlo en una
  herramienta para armar animaciones sin código que compita con Webflow. Hacer piezas está bien;
  si altoestudIO se ofreciera como editor visual a terceros, hay que revisarla antes.

## Al cerrar una pieza

- Dejá en `salida/` el archivo final y avisá la ruta real (en la carpeta del cliente, no la del acceso).
- Si el cliente dio una devolución, anotala en `reglas.md` con la fecha (eso es lo que hace que la
  próxima pieza salga bien de entrada).
- Si una mejora del kit o de una plantilla sirve para todos los clientes, hacela en `motor/`, no
  en la pieza. Si un recurso nuevo nació en una pieza y funcionó, subilo al kit.
- Si el cliente tiene repositorio propio, commit ahí con un mensaje que diga qué pieza es. Acá no.

## Cómo se extiende

- **Paquetes `@remotion/*`**: siempre en la misma versión exacta que `remotion` (sin `^`). Si se
  actualiza uno, se actualizan todos.
- **Componente nuevo del kit**: en `motor/kit.tsx`, siempre con `useMarca()`/`useEstilos()`,
  nunca con colores fijos.
- **Tamaño de los títulos**: `ajustar(texto, ancho, max, ESTILO)` mide con la tipografía real; pasale
  el mismo estilo con el que se dibuja (`TITULO`, `DESTACADO`). Sin estilo solo estima por cantidad
  de caracteres: quedó para las piezas ya hechas.
- **Antes de cambiar `motor/` o actualizar Remotion**: exportá las piezas de `cliente-prueba` (textos
  cortos y largos), hacé el cambio, exportá de nuevo y compará.
- **Pieza a mano**: `proyectos/<cliente>/piezas/<Nombre>.tsx` que importe de `@altoestudio/kit`,
  `@altoestudio/marca`, `@altoestudio/subtitulos`, `@altoestudio/lottie`, `@altoestudio/gsap` y
  `@altoestudio/tipos` (nunca con rutas relativas a motor/) y exporte
  `piezas: PiezaCodigo[]` (ver `motor/tipos.ts`). Se registra sola con el id `<cliente>-<id>`.
- **Escena nueva de la plantilla de reel**: agregar el tipo en `motor/plantillas/Reel.tsx`.
- **Marca que no está en Google Fonts**: copiar los archivos a `marca/fuentes/` y declararlos en
  `fuentesLocales` de `marca.json`.
