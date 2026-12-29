---
name: nuevo-cliente
description: Da de alta un cliente o empresa nueva en altoestudIO: crea su carpeta, saca colores, tipografías y logo de su sitio web y deja todo listo para hacer reels y flyers. Usala cuando digan "tengo un cliente nuevo", "sumemos a <empresa>", "arranquemos con <marca>", o pidan una primera pieza para alguien que todavía no está en proyectos/.
---

# Cliente nuevo

## 1. Juntar lo mínimo
Preguntá en un solo mensaje lo que falte de esto (lo demás se deduce):
- nombre completo y nombre corto de la marca;
- la carpeta del cliente (la que el usuario ya arma con su sitio y su material): ahí adentro se
  crea `altoestudIO/` con todo lo de las piezas;
- carpeta del sitio web, si no es la misma (o, si no hay sitio, colores y tipografías de
  referencia: un flyer, el Instagram, el manual de marca);
- carpeta del material (videos y fotos);
- datos de contacto para los cierres (web, Instagram, teléfono) — o confirmá que salen del sitio.

## 2. Crear
```
npm run nuevo -- <cliente> --carpeta "<carpeta del cliente>" --nombre "Nombre completo" --corto "Nombre" --sitio "<carpeta del sitio>" --material "<carpeta de material>"
```
Antes, mirá cómo publica el sitio (script de build o deploy): tiene que publicar solo una
carpeta armada (`dist/`, `public/`) o una lista de archivos, para que `altoestudIO/` no llegue a
la web. Si publica la raíz entera, avisá y excluí la carpeta en ese script.

El script copia `plantilla-cliente/` a `<carpeta del cliente>/altoestudIO/`, anota el cliente en
`clientes.json`, crea el acceso `proyectos/<cliente>`, detecta el CSS, el enlace de Google Fonts y
el logo, y propone `marca/marca.json`. Leé lo que imprime: los "!" son decisiones que tomó solo.

Sin sitio: completá `proyecto.json` → `estilos` con cualquier CSS que tenga las variables, o
escribí `marca/marca.json` a mano copiando la forma de
`pruebas/cliente-prueba/altoestudIO/marca/marca.json`.

## 3. Revisar la marca (no saltear)
Abrí `marca/extraida.json` y `marca/marca.json`. Chequeá:
- **fondo**: las piezas usan fondo oscuro y texto claro. Si la marca es clara de verdad, se puede
  invertir (fondo crema, texto oscuro) pero revisá contraste en todo.
- **acento / acentoClaro**: el color que identifica a la marca, y su versión legible sobre el fondo.
- **tipografías**: título, destacado (itálica para la palabra clave), texto y etiqueta (versalitas
  espaciadas). Si el sitio usa una sola familia, combinala con una itálica que le quede bien.
- **logo**: abrilo. Si se lee sobre fondo oscuro, `logoEnCirculo: false`; si es oscuro, `true`.
  Si hay una versión clara, ponela en `logoSobreOscuro`. Otros logos encontrados quedan en
  `proyecto.json` → `_otrosLogos`.

## 4. Pieza de prueba
Hacé un flyer de prueba (`piezas/prueba.json`, tipo flyer, con una foto del material) y exportalo.
Miralo. Si algo no se ve como la marca, corregí `marca.json` y repetí. Borrá la prueba al final
(o dejala si sirve de ejemplo).

## 5. Completar
- `proyecto.json` → `contacto`: `cta`, `destacado`, `detalle` y `lineas` del cierre.
- `proyecto.json` → `grade` (opcional): filtro de ffmpeg para el color de los clips.
- `reglas.md`: todo lo que el usuario cuente del cliente (tono, palabras prohibidas, qué no
  mostrar, permisos de imagen).

## 6. Mostrar y guardar
Mostrá la pieza de prueba y un resumen de la marca (colores con su origen, tipografías, logo).
En este repositorio no se commitea nada del cliente: `clientes.json` y `proyectos/` están ignorados
a propósito. Si el cliente tiene su propio repositorio, ahí sí va su carpeta `altoestudIO/`
(consultá antes de commitear en un repo ajeno).
