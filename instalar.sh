#!/usr/bin/env bash
# Instala todo lo que necesita altoestudIO en macOS o Linux. Se puede correr de nuevo sin problema.
#   bash instalar.sh
set -euo pipefail
cd "$(dirname "$0")"

NODE_MINIMO=18
paso() { printf '\n→ %s\n' "$1"; }
cortar() { printf '\n✗ %s\n\n' "$1" >&2; exit 1; }
hay() { command -v "$1" >/dev/null 2>&1; }
node_sirve() { hay node && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge "$NODE_MINIMO" ]; }
con_hdr() { ffmpeg -hide_banner -filters 2>/dev/null | grep -w zscale >/dev/null; }

# Instalar programas pide la contraseña de la computadora: hace falta una terminal de verdad.
pedir_permiso() {
  [ "$(id -u)" -eq 0 ] && return
  hay sudo || cortar "Hace falta sudo (permisos de administrador) para instalar programas."
  sudo -n true 2>/dev/null && return
  [ -t 0 ] || cortar "Hace falta la contraseña de la computadora. Abrí la aplicación Terminal y pegá esto:

    cd \"$PWD\" && bash instalar.sh"
  sudo -v
}
como_admin() { if [ "$(id -u)" -eq 0 ]; then "$@"; else sudo "$@"; fi; }

faltantes=()
hay git || faltantes+=(git)
node_sirve || faltantes+=(node)
{ hay ffmpeg && hay ffprobe; } || faltantes+=(ffmpeg)

case "$(uname -s)" in
  Darwin)
    # Homebrew puede estar instalado y no figurar todavía en esta terminal.
    for b in /opt/homebrew/bin/brew /usr/local/bin/brew; do
      if ! hay brew && [ -x "$b" ]; then eval "$("$b" shellenv)"; fi
    done
    if [ ${#faltantes[@]} -gt 0 ]; then
      if ! hay brew; then
        paso "Instalo Homebrew (el instalador de programas para Mac)"
        pedir_permiso
        NONINTERACTIVE=1 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
        for b in /opt/homebrew/bin/brew /usr/local/bin/brew; do
          if [ -x "$b" ]; then
            eval "$("$b" shellenv)"
            # Para que las terminales nuevas también lo encuentren.
            linea="eval \"\$($b shellenv)\""
            grep -qsF "$linea" "$HOME/.zprofile" || printf '\n%s\n' "$linea" >> "$HOME/.zprofile"
          fi
        done
        hay brew || cortar "Homebrew no quedó instalado. Mirá el error de arriba."
      fi
      paso "Instalo: ${faltantes[*]}"
      brew install "${faltantes[@]}"
    fi
    if ! con_hdr; then
      paso "Sumo el ffmpeg completo, para los videos HDR del iPhone"
      { brew install ffmpeg-full && { brew unlink ffmpeg || true; } && brew link --overwrite --force ffmpeg-full; } \
        || { brew link ffmpeg || true; echo "! No se pudo. Todo anda igual, menos los videos HDR."; }
    fi
    ;;
  Linux)
    hay apt-get || [ ${#faltantes[@]} -eq 0 ] || cortar "Instalá con el gestor de tu sistema: ${faltantes[*]}. Después corré de nuevo este archivo."
    if hay apt-get; then
      # El navegador de Remotion usa estas bibliotecas; en Ubuntu 24.04 algunas cambiaron de nombre.
      bibliotecas=()
      for lib in libnss3 libdbus-1-3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libpango-1.0-0 libcairo2 libasound2; do
        dpkg -s "$lib" >/dev/null 2>&1 || dpkg -s "${lib}t64" >/dev/null 2>&1 || bibliotecas+=("$lib")
      done
      paquetes=()
      for f in ${faltantes[@]+"${faltantes[@]}"}; do
        if [ "$f" = node ]; then paquetes+=(nodejs npm); else paquetes+=("$f"); fi
      done
      if [ ${#paquetes[@]} -gt 0 ] || [ ${#bibliotecas[@]} -gt 0 ]; then
        pedir_permiso
        paso "Instalo: ${paquetes[*]:-} ${bibliotecas[*]:-}"
        como_admin apt-get update -qq
        # libasound2 y otras existen con el sufijo t64 en las versiones nuevas.
        for lib in ${bibliotecas[@]+"${bibliotecas[@]}"}; do
          if apt-cache show "${lib}t64" >/dev/null 2>&1; then paquetes+=("${lib}t64"); else paquetes+=("$lib"); fi
        done
        como_admin apt-get install -y "${paquetes[@]}"
      fi
    fi
    ;;
  *) cortar "Este instalador es para macOS y Linux. En Windows usá instalar.ps1." ;;
esac

hash -r
node_sirve || cortar "Hace falta Node $NODE_MINIMO o más nuevo y hay $(node -v 2>/dev/null || echo ninguno). Bajalo de https://nodejs.org y corré de nuevo este archivo."

paso "Instalo los paquetes del proyecto"
npm ci --no-audit --no-fund

paso "Reviso que todo funcione"
node herramientas/revisar.mjs
