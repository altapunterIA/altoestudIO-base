---
name: pieza
description: Produce un reel, video, historia, flyer o post para un cliente de altoestudIO, con su marca y su material. Usala siempre que pidan un video, reel, flyer, placa, historia, publicación, promo o invitación para cualquier cliente que esté en proyectos/, aunque no digan "pieza".
---

# Pieza nueva

## 1. Contexto
- Identificá el cliente (`proyectos/<cliente>/`). Si no existe, primero la skill `nuevo-cliente`.
- Leé `reglas.md`, `marca/marca.json` y `proyecto.json` del cliente.
- Confirmá lo que diga "Antes de empezar una pieza" en CLAUDE.md (duración, formato, datos).

## 2. Mirar el material
Nunca elijas planos a ciegas.
- Videos: hoja de contacto de cada original con
  `npm run hoja -- "<video>" --cada 1 --salida proyectos/<cliente>/salida/revision/<video>.jpg`
  (nunca escribas en la carpeta de originales). Anotá rango → contenido → uso.
- Fotos: hoja con ffmpeg (xstack/tile) o abrirlas. Anotá dónde está lo importante para el recorte.
- Descartá todo lo que `reglas.md` prohíba.

## 3. Elegir el camino
- **Plantilla JSON** (`piezas/<pieza>.json`): flyers estándar y reels rápidos.
  - Flyer: `tipo: "flyer"`, `formatos`, `foto`, `etiqueta`, `titulo`, `destacado`, `fecha`,
    `hora`, `detalle`, `items`, `cierre`, `firma`. Ver `motor/plantillas/Flyer.tsx`.
  - Reel: `tipo: "reel"`, `cabecera`, `escenas` de tipo `apertura`, `clips`, `fotos`, `frase`,
    `cierre`, cada una con `duracion` (s), textos y `entrada` (barrido, mosaico, fundido, corte).
    Ver `motor/plantillas/Reel.tsx`.
- **Código con el kit** (`piezas/<Nombre>.tsx`): cuando la pieza tiene una idea visual propia o
  es importante. Importá de `@altoestudio/kit` y `@altoestudio/marca` (no con rutas relativas: la pieza vive en la carpeta del cliente); exportá
  `piezas: PiezaCodigo[]`. Mirá `proyectos/*/piezas/*.tsx` como modelo (los de `cliente-prueba` vienen incluidos).
- **Lottie y GSAP**: para un ícono animado, un párrafo que entra renglón por renglón o una forma que
  se transforma en otra. Ver "Lottie y GSAP: cuándo usarlos" en CLAUDE.md.

### Trazos y fondos orgánicos
Para piezas con poco material o con una idea gráfica. Toman los colores de la marca y se importan
de `@altoestudio/kit`. Cuentan dentro de los dos o tres recursos por pieza; un solo fondo por pieza.
```tsx
<Trazo d="M4 22C110 6 260 2 396 12" at={26} w={620} grosor={12} />   // subrayado, flecha, círculo…
<LogoTrazo size={420} at={8} dur={54} />                             // el logo se dibuja y se rellena
<Manchas at={0} />                                                   // formas grandes que respiran
<Olas alto={0.35} />                                                 // capas de olas desde abajo
```
- `Trazo`: `d` es el de un `<path>` (o una lista, que entra de a uno); `w` es el ancho final en px.
  Con `out` se borra. Para una línea recta alcanza con `Filete`.
- `LogoTrazo`: necesita el logo en SVG con formas. Con un PNG entra con un fundido, sin dibujarse:
  pedile el SVG al cliente. `archivo` permite usar otro SVG de su carpeta.
- `Olas` y `Manchas`: `semilla` cambia el dibujo, `velocidad={0}` lo deja quieto, `colores` o
  `manchas` cambian los tonos (siempre de `useMarca()`). Sirven en flyers y en cualquier formato.
- Ejemplo completo: `pruebas/cliente-prueba/altoestudIO/piezas/Organico.tsx` (reel de 8 s y placa).
- El texto va sobre las zonas lisas: revisá el contraste donde lo cruza una forma.

## 4. Medios
Declarar en `medios.json` (si se reusan) o en `"medios"` de la pieza JSON:
```json
"clips": { "nombre": { "fuente": "{material}/VIDEO.MP4", "desde": 12.5, "dur": 3, "vel": 1, "x": 0.5, "y": 0.5 } },
"fotos": { "nombre": "{material}/fotos/foto.jpg" }
```
`{material}` y demás son las `carpetas` de `proyecto.json`. Un clip debe durar al menos lo que
dura en pantalla. Los videos HDR del iPhone se pasan a SDR solos. Después: `npm run medios -- <cliente>`.

### Voz y subtítulos
```json
"voz": "relato",
"subtitulos": "relato.srt",
"medios": { "voces": { "relato": "{material}/voz.m4a" } }
```
- **Voz**: `voces` acepta también `{ "fuente": …, "desde": 2, "dur": 18 }`. Queda en
  `medios/voces/`, con el volumen nivelado (`"nivelar": false` lo evita). `npm run medios` dice
  cuánto dura: el reel tiene que durar al menos eso, o la voz se corta.
- **Subtítulos**: van en `subtitulos/` del cliente, en UTF-8. Con `.srt` aparece cada frase; con
  `.json` (lista de `{ text, startMs, endMs }` por palabra, el formato Caption de Remotion) además
  se marca la palabra que se dice. Las frases se parten solas (7 palabras como máximo).
- **Opciones**: `"voz": { "src": "relato", "desde": 1, "volumen": 0.9 }` y `"subtitulos":
  { "archivo": "relato.srt", "posicion": "abajo|centro|arriba", "estilo": "placa|limpio",
  "tamano": 56, "palabras": 7, "resaltar": true }`. Con `resaltar` y un `.srt`, el tiempo de cada
  palabra es estimado. Abajo, los textos de las escenas se corren solos; en centro o arriba, revisá
  que no se pisen.
- **Sonido propio de un clip**: `"audio": true` en el clip de `medios`, y `"sonido": true` (o un
  volumen, `0.2`) en el plano: `{ "src": "olas", "sonido": 0.2 }`.
- **En código**: `<Voz src="relato" />` y `<Subtitulos archivo="relato.srt" />` de
  `@altoestudio/subtitulos`; `<Clip sonido={0.2} … />` del kit.
- Exportá con `--audio`, o el video sale mudo. Revisá que el texto diga lo mismo que la voz:
  nombres, fechas y teléfonos sobre todo.

## 5. Exportar y revisar
```
npm run render -- <cliente> <pieza>
```
- Video: abrí `salida/<id>-hoja.jpg` (o `npm run hoja -- <mp4> --cada 0.5` para más detalle).
- Flyer: abrí el `.jpg` de cada formato.
Corregí y repetí hasta que esté bien. Para probar rápido: `--escala 0.5`.

## 6. Entregar
- Mostrá la pieza (y la hoja si es video) y contá en dos líneas qué resolviste vos (textos,
  planos elegidos) y qué falta confirmar.
- Devoluciones del cliente → `reglas.md` con fecha.
- Commit `<Cliente>: <pieza>` solo en el repositorio del cliente, si tiene. Nunca en este.
