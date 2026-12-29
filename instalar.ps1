# Instala todo lo que necesita altoestudIO en Windows. Se puede correr de nuevo sin problema.
#   powershell -ExecutionPolicy Bypass -File instalar.ps1
# (Se guarda en UTF-8 con BOM: sin eso, el PowerShell que trae Windows rompe los acentos.)
$NodeMinimo = 18
Set-Location -LiteralPath $PSScriptRoot
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}

function Paso($texto) { Write-Host "`n→ $texto" -ForegroundColor Cyan }
function Cortar($texto) { Write-Host "`n✗ $texto`n" -ForegroundColor Red; exit 1 }
function Hay($programa) { [bool](Get-Command $programa -ErrorAction SilentlyContinue) }

# Lo recién instalado no figura en esta ventana hasta volver a leer el PATH de Windows.
function Actualizar-Path {
  $partes = @(
    $env:Path
    [Environment]::GetEnvironmentVariable('Path', 'Machine')
    [Environment]::GetEnvironmentVariable('Path', 'User')
    "$env:LOCALAPPDATA\Microsoft\WinGet\Links"
  )
  $env:Path = ($partes | Where-Object { $_ }) -join ';'
}

function Node-Sirve {
  if (-not (Hay 'node')) { return $false }
  $version = (& node -v) -replace '^v', ''
  return [int]($version.Split('.')[0]) -ge $NodeMinimo
}

function Instalar($nombre, $id) {
  if (-not (Hay 'winget')) {
    Cortar "Falta winget, el instalador de programas de Windows. Instalá 'Instalador de aplicación' desde Microsoft Store y corré de nuevo este archivo."
  }
  Paso "Instalo $nombre (si Windows pide permiso, aceptá)"
  & winget install --id $id --exact --source winget --accept-package-agreements --accept-source-agreements | Out-Host
  Actualizar-Path
}

Actualizar-Path
if (-not (Hay 'git')) { Instalar 'Git' 'Git.Git' }
if (-not (Hay 'node')) { Instalar 'Node.js' 'OpenJS.NodeJS.LTS' }
if (-not ((Hay 'ffmpeg') -and (Hay 'ffprobe'))) { Instalar 'ffmpeg' 'Gyan.FFmpeg' }

if (-not (Hay 'node')) { Cortar 'Node.js no quedó disponible. Abrí una terminal nueva y corré de nuevo este archivo.' }
if (-not (Node-Sirve)) { Cortar "Hace falta Node $NodeMinimo o más nuevo y hay $(& node -v). Bajalo de https://nodejs.org y corré de nuevo este archivo." }
if (-not ((Hay 'ffmpeg') -and (Hay 'ffprobe'))) { Cortar 'ffmpeg no quedó disponible. Abrí una terminal nueva y corré de nuevo este archivo.' }

Paso 'Instalo los paquetes del proyecto'
# npm.cmd y no npm: Windows suele tener bloqueados los scripts .ps1, y "npm" a secas es uno.
$npm = if (Hay 'npm.cmd') { 'npm.cmd' } else { 'npm' }
& $npm ci --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { Cortar 'No se pudieron instalar los paquetes. Mirá el error de arriba.' }

Paso 'Reviso que todo funcione'
& node herramientas/revisar.mjs
$resultado = $LASTEXITCODE
if ($resultado -eq 0) { Write-Host 'Cerrá esta ventana y abrí una nueva para que Windows reconozca los programas recién instalados.' }
exit $resultado
