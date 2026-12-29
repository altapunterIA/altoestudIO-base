# altoestudIO

Programa para hacer reels y flyers de cualquier cliente. Lee el sitio web del cliente, saca de ahí
los colores, las tipografías y el logo, y con eso arma piezas listas para Instagram. Se maneja
hablando con Claude Code en español; por debajo usa [Remotion](https://www.remotion.dev).

No hace falta saber programar.

## Instalación

### 1. Instalá Claude Code

Necesitás una cuenta de Claude paga (Pro, Max, Team o Enterprise) o de la consola de Anthropic.
Abrí la terminal y pegá la línea que corresponda.

**Windows** (menú Inicio → *PowerShell*):

```powershell
irm https://claude.ai/install.ps1 | iex
```

**Mac** (aplicación *Terminal*) **o Linux**:

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

Cerrá la terminal y abrila de nuevo.

### 2. Bajá este repositorio

En esta página, botón verde **Code → Download ZIP**. Descomprimilo donde quieras tenerlo, por ejemplo
en tu carpeta de usuario. En Windows, mejor fuera de OneDrive: son miles de archivos chicos y la
sincronización lo hace lento.

Si ya usás Git, cloná en lugar de bajar el ZIP. Es lo que después te deja actualizar con `git pull`:

```bash
git clone https://github.com/altapunterIA/altoestudIO-base.git
```

### 3. Pedile a Claude que instale el resto

Abrí la terminal **dentro de la carpeta** (Windows: clic derecho en la carpeta → *Abrir en Terminal*;
Mac: clic derecho → *Servicios → Nueva terminal en la carpeta*) y escribí:

```bash
claude
```

La primera vez te pide iniciar sesión. Después escribile:

> Instalá todo lo que haga falta y mostrame la prueba.

Claude lee `CLAUDE.md`, instala lo que falte (Git, Node.js, ffmpeg, los paquetes del proyecto y el
navegador de Remotion), exporta un flyer y un reel de prueba y te los muestra. Te va a ir pidiendo
permiso para cada paso. En Mac y Linux puede pedirte que pegues un comando en otra terminal, porque la
contraseña de la computadora la tenés que escribir vos.

Cuando termine, cerrá la terminal, abrila de nuevo en la misma carpeta y volvé a escribir `claude`.

<details>
<summary>Instalar sin Claude</summary>

Windows:

```powershell
powershell -ExecutionPolicy Bypass -File instalar.ps1
```

Mac o Linux:

```bash
bash instalar.sh
```

Para revisar la instalación en cualquier momento:

```bash
npm run revisar
```

</details>

## Uso

Siempre igual: terminal en esta carpeta, `claude`, y pedís lo que necesitás.

- *"Tengo un cliente nuevo: Panadería Lo de Ana. Su carpeta es Escritorio/lo-de-ana, el sitio está en
  Escritorio/lo-de-ana/web y las fotos en Escritorio/lo-de-ana/fotos."*
- *"Haceme un flyer para Lo de Ana: feria de panes, sábado 15 de noviembre de 10 a 18."*
- *"Un reel de 20 segundos para Lo de Ana con los videos de la carpeta fotos."*
- *"El título va más grande y sacá la segunda foto."*

Las piezas terminadas quedan en la carpeta del cliente, en `altoestudIO/salida/`.

**La guía completa está en [GUIA.md](GUIA.md)**: primer cliente paso a paso, cómo pedir bien una pieza,
reels con voz y subtítulos, comandos y problemas comunes.

## Los clientes no van a este repositorio

Cada uno trabaja con sus clientes en su computadora. Los datos viven en la carpeta de cada cliente, y la
lista (`clientes.json`) y los accesos (`proyectos/`) están excluidos de Git. Acá se comparte solo el
programa. El único cliente incluido, `cliente-prueba`, es inventado.

## Actualizar

Si clonaste con Git:

```bash
git pull
```

```bash
npm ci
```

Si bajaste el ZIP, bajá el nuevo en otra carpeta, copiá ahí tu `clientes.json` y pedile a Claude que
instale. Los clientes no se tocan: están en sus propias carpetas.

## Licencias de lo que usa

- **Remotion** es gratis para personas, organizaciones sin fines de lucro y empresas de hasta 3
  empleados. Una empresa más grande necesita una [licencia paga](https://www.remotion.dev/docs/license/pricing).
- **GSAP** es gratis también para trabajos comerciales, salvo para hacer un editor visual que compita con
  Webflow.
- Las tipografías del cliente de prueba son de licencia abierta (OFL).
