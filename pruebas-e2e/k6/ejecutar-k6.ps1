<#
.SYNOPSIS
    Ejecuta las pruebas de carga de Rewind & Relive (k6) con distintas vistas de terminal.

.DESCRIPTION
    Modos disponibles:
      humo        1 usuario virtual durante 30 s y resumen JSON (por defecto).
      carga       Rampa gradual hasta 10 usuarios (define LOAD=moderate).
      completo    Resumen con p(99) y tiempos en milisegundos.
      detallado   Registra cada peticion y respuesta HTTP (cabeceras).
      json        Escribe cada muestra en un NDJSON y resume estados, endpoints y latencias.
      resumen     No ejecuta k6: lee un resumen exportado y lo muestra como tabla.
      interactivo Deja la API REST en 127.0.0.1:6565 para consultar en vivo con curl.
      panel       Panel web en el navegador (http://127.0.0.1:5665); no es terminal.

.EXAMPLE
    .\k6\ejecutar-k6.ps1

.EXAMPLE
    .\k6\ejecutar-k6.ps1 -Modo completo -Duracion 15s

.EXAMPLE
    .\k6\ejecutar-k6.ps1 -Modo resumen -Resumen k6-moderate-summary.json
#>
[CmdletBinding()]
param(
    [ValidateSet('humo', 'carga', 'completo', 'detallado', 'json', 'resumen', 'interactivo', 'panel')]
    [string]$Modo = 'humo',

    # Sobrescribe la duracion del test, por ejemplo -Duracion 10s.
    [string]$Duracion = '',

    # Archivo de salida del modo actual.
    [string]$Salida = '',

    # Resumen exportado que lee el modo resumen.
    [string]$Resumen = '',

    # Ruta a k6.exe si no esta en el PATH.
    [string]$K6 = ''
)

$ErrorActionPreference = 'Stop'

# Los resumenes traen tildes; sin esto la consola de Windows las imprime mal.
$codificacionPrevia = [Console]::OutputEncoding
try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false) } catch { }

$carpetaPruebas = Split-Path -Parent $PSScriptRoot
$scriptK6 = Join-Path $PSScriptRoot 'consultas.js'

function Get-RutaK6 {
    param([string]$Ruta)

    if ($Ruta) {
        if (-not (Test-Path $Ruta)) { throw "No existe el ejecutable indicado: $Ruta" }
        return (Resolve-Path $Ruta).Path
    }

    $comando = Get-Command k6 -ErrorAction SilentlyContinue
    if ($comando) { return $comando.Source }

    $porDefecto = 'C:\Program Files\k6\k6.exe'
    if (Test-Path $porDefecto) { return $porDefecto }

    throw 'No se encontro k6. Instalalo con: winget install k6 --source winget, o pasa -K6 <ruta a k6.exe>.'
}

function Resolver-Ruta {
    param([string]$Archivo, [string]$Base)

    if ([System.IO.Path]::IsPathRooted($Archivo)) { return $Archivo }
    return (Join-Path $Base $Archivo)
}

function Show-Resumen {
    param([string]$Archivo)

    if (-not (Test-Path $Archivo)) {
        throw "No existe $Archivo. Ejecuta primero el modo humo o carga."
    }

    $datos = Get-Content -Raw -Encoding UTF8 $Archivo | ConvertFrom-Json
    $m = $datos.metrics

    # En k6 2.x los booleanos "thresholds" del JSON exportado no reflejan el
    # resultado real (salen en false aunque el umbral se cumpla), asi que el
    # veredicto se calcula con los valores medidos.
    $fallos = [double]$m.http_req_failed.value
    $checks = [double]$m.checks.value
    $p95 = [double]$m.http_req_duration.'p(95)'
    $p90 = [double]$m.http_req_duration.'p(90)'
    $media = [double]$m.http_req_duration.avg

    $estadoFallos = 'OK'
    if ($fallos -ge 0.01) { $estadoFallos = 'FALLA' }

    $estadoChecks = 'OK'
    if ($checks -le 0.99) { $estadoChecks = 'FALLA' }

    $estadoP95 = 'OK'
    if ($p95 -ge 2000) { $estadoP95 = 'FALLA' }

    Write-Host ""
    Write-Host "Resumen de $Archivo" -ForegroundColor Cyan

    @(
        [pscustomobject]@{ Metrica = 'http_reqs'; Valor = [string]$m.http_reqs.count; Criterio = 'peticiones totales'; Estado = '' }
        [pscustomobject]@{ Metrica = 'iterations'; Valor = [string]$m.iterations.count; Criterio = 'iteraciones completas'; Estado = '' }
        [pscustomobject]@{ Metrica = 'http_req_failed'; Valor = ('{0:P2}' -f $fallos); Criterio = '< 1 %'; Estado = $estadoFallos }
        [pscustomobject]@{ Metrica = 'checks'; Valor = ('{0:P2}' -f $checks); Criterio = '> 99 %'; Estado = $estadoChecks }
        [pscustomobject]@{ Metrica = 'http_req_duration p(95)'; Valor = ('{0:N0} ms' -f $p95); Criterio = '< 2000 ms'; Estado = $estadoP95 }
        [pscustomobject]@{ Metrica = 'http_req_duration p(90)'; Valor = ('{0:N0} ms' -f $p90); Criterio = 'informativo'; Estado = '' }
        [pscustomobject]@{ Metrica = 'http_req_duration avg'; Valor = ('{0:N0} ms' -f $media); Criterio = 'informativo'; Estado = '' }
    ) | Format-Table -AutoSize

    $propiedades = $datos.root_group.checks.PSObject.Properties
    if ($propiedades) {
        Write-Host "Checks por nombre:"
        $propiedades | ForEach-Object {
            [pscustomobject]@{
                Check  = $_.Name
                Ok     = $_.Value.passes
                Fallos = $_.Value.fails
            }
        } | Format-Table -AutoSize
    }

    if ($estadoFallos -eq 'OK' -and $estadoChecks -eq 'OK' -and $estadoP95 -eq 'OK') {
        Write-Host 'VEREDICTO: APROBADO (umbrales cumplidos)' -ForegroundColor Green
    }
    else {
        Write-Host 'VEREDICTO: FALLIDO (algún umbral incumplido)' -ForegroundColor Red
    }
}

function Show-DetalleJson {
    param([string]$Archivo)

    if (-not (Test-Path $Archivo)) { throw "No existe $Archivo." }

    $peticiones = @()
    $duraciones = @()

    foreach ($linea in (Get-Content -Encoding UTF8 $Archivo)) {
        if ($linea -notlike '*"type":"Point"*') { continue }
        $punto = $linea | ConvertFrom-Json
        if ($punto.metric -eq 'http_reqs') {
            $peticiones += $punto
        }
        elseif ($punto.metric -eq 'http_req_duration') {
            $duraciones += [double]$punto.data.value
        }
    }

    Write-Host ""
    Write-Host ("Muestras http_reqs registradas: {0}" -f $peticiones.Count) -ForegroundColor Cyan

    $peticiones | Group-Object { $_.data.tags.status } | Sort-Object Name |
        Format-Table @{ n = 'Estado HTTP'; e = { $_.Name } },
                     @{ n = 'Peticiones'; e = { $_.Count } } -AutoSize

    if ($duraciones.Count -gt 0) {
        $ordenadas = @($duraciones | Sort-Object)
        $indice = [int][Math]::Ceiling($ordenadas.Count * 0.95) - 1
        if ($indice -lt 0) { $indice = 0 }
        Write-Host ("Duracion media: {0:N0} ms   p95: {1:N0} ms   max: {2:N0} ms" -f
            ($duraciones | Measure-Object -Average).Average,
            $ordenadas[$indice],
            $ordenadas[$ordenadas.Count - 1])
    }

    if ($peticiones.Count -gt 0) {
        Write-Host ""
        Write-Host "Peticiones por endpoint:"
        # Se quita esquema, host y contexto para que quepa el nombre del JSP.
        $peticiones | Group-Object { $_.data.tags.name } | Sort-Object Count -Descending |
            ForEach-Object {
                $nombre = ([string]$_.Name) -replace '^https?://[^/]+/(?:[^/]+/)?', ''
                if ($nombre.Length -gt 58) { $nombre = $nombre.Substring(0, 55) + '...' }
                [pscustomobject]@{ Endpoint = $nombre; Peticiones = $_.Count }
            } | Format-Table -AutoSize
    }
}

$k6Exe = Get-RutaK6 -Ruta $K6

$url = $env:BASE_URL
if (-not $url) { $url = 'http://localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/ (por defecto)' }

Write-Host ("k6:     {0}" -f $k6Exe)
Write-Host ("Script: {0}" -f $scriptK6)
Write-Host ("Modo:   {0}" -f $Modo)
Write-Host ("URL:    {0}" -f $url)

$loadPrevio = $env:LOAD
$panelPrevio = $env:K6_WEB_DASHBOARD
$exportPrevio = $env:K6_WEB_DASHBOARD_EXPORT

Push-Location $carpetaPruebas
try {
    $argumentos = @('run')
    $archivoSalida = ''

    switch ($Modo) {
        'humo' {
            if (-not $Salida) { $Salida = 'k6-smoke-summary.json' }
            $archivoSalida = Resolver-Ruta -Archivo $Salida -Base $carpetaPruebas
            $argumentos += @('--summary-export', $archivoSalida)
            if ($Duracion) { $argumentos += @('-d', $Duracion) }
        }
        'carga' {
            if (-not $Salida) { $Salida = 'k6-moderate-summary.json' }
            $env:LOAD = 'moderate'
            $archivoSalida = Resolver-Ruta -Archivo $Salida -Base $carpetaPruebas
            $argumentos += @('--summary-export', $archivoSalida)
            if ($Duracion) { $argumentos += @('-d', $Duracion) }
        }
        'completo' {
            if (-not $Salida) { $Salida = 'k6-completo-summary.json' }
            $archivoSalida = Resolver-Ruta -Archivo $Salida -Base $carpetaPruebas
            $argumentos += @(
                '--summary-mode', 'full',
                '--summary-trend-stats', 'avg,min,med,max,p(90),p(95),p(99)',
                '--summary-time-unit', 'ms',
                '--summary-export', $archivoSalida
            )
            if ($Duracion) { $argumentos += @('-d', $Duracion) }
        }
        'detallado' {
            # --log-format raw evita el prefijo time=... level=info y deja ver
            # la peticion tal cual; --http-debug-redact oculta las cookies.
            $argumentos += @('--http-debug=headers', '--http-debug-redact', '--log-format', 'raw')
            if ($Duracion) { $argumentos += @('-d', $Duracion) }
        }
        'json' {
            if (-not $Salida) { $Salida = 'k6-detalle.ndjson' }
            $archivoSalida = Resolver-Ruta -Archivo $Salida -Base $carpetaPruebas
            $argumentos += @('-q', '--summary-mode', 'disabled', '--out', ("json=$archivoSalida"))
            if ($Duracion) { $argumentos += @('-d', $Duracion) }
        }
        'interactivo' {
            if (-not $Salida) { $Salida = 'k6-interactivo-summary.json' }
            $archivoSalida = Resolver-Ruta -Archivo $Salida -Base $carpetaPruebas
            $argumentos += @('-a', '127.0.0.1:6565', '--summary-export', $archivoSalida)
            if ($Duracion) { $argumentos += @('-d', $Duracion) }
        }
        'panel' {
            if (-not $Salida) { $Salida = 'k6-smoke-summary.json' }
            $archivoSalida = Resolver-Ruta -Archivo $Salida -Base $carpetaPruebas
            $env:K6_WEB_DASHBOARD = 'true'
            if (-not $exportPrevio) { $env:K6_WEB_DASHBOARD_EXPORT = 'k6-panel.html' }
            $argumentos += @('--summary-export', $archivoSalida)
            if ($Duracion) { $argumentos += @('-d', $Duracion) }
        }
        'resumen' {
            $archivo = $Resumen
            if (-not $archivo) { $archivo = 'k6-smoke-summary.json' }
            Show-Resumen (Resolver-Ruta -Archivo $archivo -Base $carpetaPruebas)
            return
        }
    }

    $argumentos += 'k6/consultas.js'

    Write-Host ""
    Write-Host ("Comando: k6 {0}" -f ($argumentos -join ' ')) -ForegroundColor DarkGray
    Write-Host ""

    if ($Modo -eq 'interactivo') {
        Write-Host 'Mientras corre el test, en otra ventana de PowerShell:' -ForegroundColor Cyan
        Write-Host '  curl.exe http://127.0.0.1:6565/v1/status    # estado, VUs, pausa'
        Write-Host '  curl.exe -s http://127.0.0.1:6565/v1/metrics # metricas en vivo'
        Write-Host ''
    }
    if ($Modo -eq 'panel') {
        Write-Host 'Abre el panel en http://127.0.0.1:5665 mientras corre el test.' -ForegroundColor Cyan
        Write-Host 'k6 no termina hasta que cierres esa pestana del navegador.' -ForegroundColor Cyan
        Write-Host ''
    }

    & $k6Exe @argumentos
    $codigo = $LASTEXITCODE

    switch ($Modo) {
        'humo' { Show-Resumen $archivoSalida }
        'carga' { Show-Resumen $archivoSalida }
        'completo' { Show-Resumen $archivoSalida }
        'json' { Show-DetalleJson $archivoSalida }
        'interactivo' { Show-Resumen $archivoSalida }
        'panel' {
            $exportado = Join-Path $carpetaPruebas 'k6-panel.html'
            if (Test-Path $exportado) {
                Write-Host ""
                Write-Host "HTML autocontenido: $exportado" -ForegroundColor Cyan
            }
        }
    }

    Write-Host ""
    if ($codigo -eq 0) {
        Write-Host 'k6 termino OK (codigo 0): umbrales cumplidos.' -ForegroundColor Green
    }
    elseif ($codigo -eq 99) {
        Write-Host 'k6 termino con codigo 99: algun umbral incumplido.' -ForegroundColor Red
    }
    else {
        Write-Host ("k6 termino con codigo {0}." -f $codigo) -ForegroundColor Yellow
    }
}
finally {
    if ($null -eq $loadPrevio) { Remove-Item Env:LOAD -ErrorAction SilentlyContinue } else { $env:LOAD = $loadPrevio }
    if ($null -eq $panelPrevio) { Remove-Item Env:K6_WEB_DASHBOARD -ErrorAction SilentlyContinue } else { $env:K6_WEB_DASHBOARD = $panelPrevio }
    if ($null -eq $exportPrevio) { Remove-Item Env:K6_WEB_DASHBOARD_EXPORT -ErrorAction SilentlyContinue } else { $env:K6_WEB_DASHBOARD_EXPORT = $exportPrevio }
    try { [Console]::OutputEncoding = $codificacionPrevia } catch { }
    Pop-Location
}
