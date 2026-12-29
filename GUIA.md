# Guía de uso

Para usar altoestudIO alcanza con hablarle a Claude. Los comandos están al final, por si querés hacer
algo a mano.

Para empezar: abrí la terminal en la carpeta de altoestudIO y escribí `claude`.

## Tu primer cliente

1. **Prepará una carpeta para el cliente**, fuera de la de altoestudIO. Adentro poné lo que tengas: los
   archivos del sitio web, el logo, las fotos y los videos.

   ```
   Escritorio/lo-de-ana/
     web/       los archivos del sitio (HTML y CSS)
     fotos/     fotos y videos
   ```

2. **Pedile a Claude que lo dé de alta:**

   > Tengo un cliente nuevo: Panadería Lo de Ana. Su carpeta es Escritorio/lo-de-ana, el sitio está en
   > la subcarpeta web y el material en fotos. El contacto es @lodeana.

3. **Revisá la marca.** Claude te muestra los colores, las tipografías, el logo y un flyer de prueba. Si algo
   no se parece a la marca, decíselo: *"el color principal es el verde del logo, no el naranja"*.

Se crea una subcarpeta `altoestudIO/` dentro de la carpeta del cliente, con todo lo de sus piezas. Los
originales no se tocan nunca.

**Si el cliente no tiene sitio**, o no tenés los archivos, decilo y pasale otra referencia: un flyer
anterior, el manual de marca, los colores y las tipografías.

## Pedir una pieza

Cuanto más concreto, mejor sale la primera versión. Conviene decir:

| Qué | Ejemplo |
|---|---|
| Tipo y formato | reel, historia, post (1080×1350) o cuadrado |
| Para qué es | anunciar una feria, mostrar el lugar, abrir inscripciones |
| Datos exactos | fecha, hora, dirección, precio. Claude no los inventa: si faltan, avisa |
| Material | qué fotos o videos usar, o "elegí vos" |
| Duración | unos 20 segundos, salvo que pidas otra cosa |
| Lo que no va | personas que no quieren aparecer, palabras que el cliente no usa |

Ejemplos:

> Un flyer para Lo de Ana, en post e historia: "Feria de panes", sábado 15 de noviembre, de 10 a 18.
> Usá la foto del mostrador.

> Un reel de 20 segundos para Lo de Ana que muestre cómo se hace el pan. Elegí los planos de los videos y
> cerrá con el Instagram.

> Una placa sin foto, solo con los colores de la marca, que diga que el lunes está cerrado.

Los videos salen **sin sonido**, para sumarles la música en Instagram.

## Corregir

Decilo con tus palabras: *"el título más grande"*, *"cambiá el segundo plano"*, *"dura mucho, dejalo en
15 segundos"*. Si es una preferencia del cliente que vale para siempre, aclaralo: *"anotá que este cliente
no quiere signos de exclamación"*. Queda en su `reglas.md`, y Claude lo lee antes de cada pieza.

## Reel con voz y subtítulos

Dejá el audio de la voz con el material del cliente y pedilo:

> Hacé un reel con la voz de fotos/relato.m4a y subtítulos. El texto que dice es: …

Pasale el texto, o un archivo `.srt` si lo tenés: altoestudIO no transcribe solo. Con voz, el video sale
con sonido.

## Dónde queda cada cosa

```
Escritorio/lo-de-ana/altoestudIO/
  salida/           las piezas terminadas: esto es lo que se publica
  reglas.md         lo que el cliente pidió o prohibió
  marca/            colores, tipografías y logo
  piezas/           cómo está armada cada pieza
  medios/           clips y fotos ya recortados (se vuelven a generar)
```

Junto a cada video queda una imagen terminada en `-hoja.jpg`, con cuadros de toda la pieza para revisarla
de un vistazo. No se publica.

Si movés la carpeta de un cliente, avisale a Claude dónde quedó.

## Hacerlo a mano

En la terminal, dentro de la carpeta de altoestudIO. `cliente-prueba` viene incluido para practicar.

| Comando | Qué hace |
|---|---|
| `npm run revisar` | Revisa la instalación y exporta una prueba |
| `npm run piezas -- <cliente>` | Lista las piezas de un cliente |
| `npm run medios -- <cliente>` | Recorta y prepara las fotos y los videos |
| `npm run render -- <cliente> <pieza>` | Exporta una pieza a `salida/` |
| `npm run render -- <cliente> <pieza> --escala 0.5` | Exporta en chico, para probar rápido |
| `npm run render -- <cliente> <pieza> --audio` | Exporta el video con sonido |
| `npm run estudio -- <cliente>` | Abre Remotion Studio en el navegador, para ver las piezas moverse |

Por ejemplo:

```bash
npm run medios -- cliente-prueba
```

```bash
npm run render -- cliente-prueba flyer-largo
```

Los demás comandos y las opciones de las plantillas están en `CLAUDE.md` y en
`.claude/skills/pieza/SKILL.md`.

## Problemas comunes

Lo primero es siempre `npm run revisar`, o decirle a Claude *"revisá la instalación"*.

- **"npm", "node" o "ffmpeg" no se reconoce como un comando** (Windows). Cerrá todas las ventanas de la
  terminal y abrí una nueva. Si sigue igual, corré de nuevo el instalador.
- **"La ejecución de scripts está deshabilitada en este sistema"** (Windows). Escribí `npm.cmd` en lugar de
  `npm`, o usá el *Símbolo del sistema* en vez de PowerShell.
- **No pudo bajar el navegador de Remotion.** Suele ser la red de una oficina que lo bloquea: probá con otra
  conexión. También podés indicar un Chrome Headless Shell ya instalado en la variable de entorno
  `ALTOESTUDIO_NAVEGADOR`.
- **Aparece "⚠ TIPOGRAFÍAS".** La pieza salió con otra letra porque no se pudo cargar la de la marca, casi
  siempre por falta de internet. No la publiques: revisá la conexión y exportala de nuevo.
- **"No existe el cliente…"** El cliente no está dado de alta en esta computadora, o se movió su carpeta.
- **El video sale mudo.** Es lo esperado: la música se suma en Instagram. Con voz propia, pedilo con sonido.
