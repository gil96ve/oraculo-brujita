#Requires -Version 5.1
<#
.SYNOPSIS
    Prepara el overlay del bot de tarot para TikTok Live en un solo paso.

.DESCRIPTION
    - Levanta en segundo plano (oculto) `python -m http.server 8000 --bind 127.0.0.1`
      en la carpeta del proyecto si el puerto 8000 esta libre, y espera a que
      http://127.0.0.1:8000/overlay_live.html responda 200. Si ya esta sirviendo, lo reutiliza.
      (El bot tambien sirve el overlay embebido; si ya esta corriendo se reutiliza.)
    - Lanza `python -u live_tarot_bot.py` en una ventana visible (salvo -SinBot) y muestra
      las instrucciones para TikTok LIVE Studio (fuente Navegador, sin OBS).
    - No toca .env, secretos ni configuracion de OBS/TikTok.

.PARAMETER SinBot
    Solo prepara el servidor local y OBS; no lanza el bot.

.PARAMETER Detener
    Detiene el servidor local lanzado por este script (segun el PID guardado en %TEMP%).
    No detiene procesos ajenos ni OBS.

.PARAMETER Comprobar
    Muestra el estado actual (servidor/overlay, PID guardado, OBS, Python) sin lanzar nada.

.PARAMETER Puerto
    Puerto local del overlay. Por defecto 8000 (el que usa TikTok LIVE Studio / OBS).

.EXAMPLE
    .\iniciar_live.ps1
    .\iniciar_live.ps1 -SinBot
    .\iniciar_live.ps1 -Detener
    .\iniciar_live.ps1 -Comprobar
#>
[CmdletBinding()]
param(
    [switch]$SinBot,
    [switch]$Detener,
    [switch]$Comprobar,
    [ValidateRange(1, 65535)]
    [int]$Puerto = 8000
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$Raiz = $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($Raiz)) { $Raiz = (Get-Location).Path }

$UrlOverlay = "http://127.0.0.1:$Puerto/overlay_minimal.html?fondo=1&avatar=1"
$ObsExe = 'C:\Program Files\obs-studio\bin\64bit\obs64.exe'
$PidFile = Join-Path $env:TEMP "oraculo_tarot_live_http_$Puerto.pid"

function Get-PythonExe {
    # Usar el Python base (evita el shim del venv que crea un segundo proceso)
    $base = 'C:\Users\Gfive\AppData\Local\Programs\Python\Python313\python.exe'
    if (Test-Path -LiteralPath $base) { return $base }
    $cmd = Get-Command python -ErrorAction SilentlyContinue
    if ($null -ne $cmd -and -not [string]::IsNullOrWhiteSpace($cmd.Source)) { return $cmd.Source }
    return $null
}

function Get-CommandLine {
    param([int]$ProcessId)
    if ($ProcessId -le 0) { return '' }
    try {
        $p = Get-CimInstance Win32_Process -Filter "ProcessId = $ProcessId" -ErrorAction Stop
        if ($null -ne $p -and $null -ne $p.CommandLine) { return [string]$p.CommandLine }
    } catch { }
    return ''
}

function Get-ListenerPid {
    param([int]$Port)
    try {
        $lines = netstat -ano -p tcp | Select-String -Pattern "^\s*TCP\s+\S+:$Port\s+\S+:0\s+\S+\s+(\d+)\s*$"
        foreach ($line in $lines) {
            $found = [int]$line.Matches[0].Groups[1].Value
            if ($found -gt 0) { return $found }
        }
    } catch { }
    try {
        $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop | Select-Object -First 1
        if ($null -ne $conn -and [int]$conn.OwningProcess -gt 0) { return [int]$conn.OwningProcess }
    } catch { }
    return $null
}

function Test-Overlay {
    param([int]$TimeoutSec = 3)
    $resp = $null
    try {
        $req = [System.Net.HttpWebRequest]::Create($UrlOverlay)
        $req.Method = 'GET'
        $req.Timeout = $TimeoutSec * 1000
        $req.ReadWriteTimeout = $TimeoutSec * 1000
        $req.Proxy = $null
        $req.KeepAlive = $false
        $resp = $req.GetResponse()
        return ([int]$resp.StatusCode -eq 200)
    } catch {
        return $false
    } finally {
        if ($null -ne $resp) {
            try { $resp.Close() } catch { }
        }
    }
}

function Test-EsServidorOverlay {
    param([int]$ProcessId)
    if ($ProcessId -le 0) { return $false }
    $proc = Get-Process -Id $ProcessId -ErrorAction SilentlyContinue
    if ($null -eq $proc) { return $false }
    if ($proc.ProcessName -notmatch '^python') { return $false }
    $cmd = Get-CommandLine -ProcessId $ProcessId
    if ([string]::IsNullOrWhiteSpace($cmd)) { return $false }
    if ($cmd -notmatch 'http\.server') { return $false }
    if ($cmd -notmatch "(^|\s)$Puerto(\s|$)") { return $false }
    return $true
}

function Get-PidFileInfo {
    if (-not (Test-Path -LiteralPath $PidFile)) { return $null }
    try {
        $raw = Get-Content -LiteralPath $PidFile -Raw -ErrorAction Stop
        if ([string]::IsNullOrWhiteSpace($raw)) { return $null }
        $obj = $raw | ConvertFrom-Json
        if ($null -eq $obj) { return $null }
        $p = 0
        if (-not [int]::TryParse([string]$obj.pid, [ref]$p)) { return $null }
        $l = 0
        try { [void][int]::TryParse([string]$obj.lanzador, [ref]$l) } catch { $l = 0 }
        $raizGuardada = ''
        try { if ($null -ne $obj.raiz) { $raizGuardada = [string]$obj.raiz } } catch { $raizGuardada = '' }
        $inicioGuardado = $null
        try {
            $txtInicio = [string]$obj.inicio
            if (-not [string]::IsNullOrWhiteSpace($txtInicio)) {
                $inicioGuardado = [datetime]::ParseExact($txtInicio, 's', [System.Globalization.CultureInfo]::InvariantCulture)
            }
        } catch { $inicioGuardado = $null }
        return [pscustomobject]@{ Pid = $p; Lanzador = $l; Raiz = $raizGuardada; Inicio = $inicioGuardado }
    } catch {
        return $null
    }
}

function Remove-PidFile {
    if (Test-Path -LiteralPath $PidFile) {
        try { Remove-Item -LiteralPath $PidFile -Force -ErrorAction Stop } catch { }
    }
}

function Start-ServidorLocal {
    $listenerPid = Get-ListenerPid -Port $Puerto
    if ($null -ne $listenerPid) {
        if (Test-Overlay -TimeoutSec 3) {
            Write-Host "El puerto $Puerto ya sirve el overlay (PID $listenerPid). Se reutiliza el servidor existente." -ForegroundColor Green
            return $true
        }
        Write-Host "El puerto $Puerto esta ocupado por el PID $listenerPid, pero $UrlOverlay no responde 200." -ForegroundColor Red
        Write-Host "No se toca ese proceso. Libera el puerto o revisa que servidor esta escuchando." -ForegroundColor Red
        return $false
    }

    $python = Get-PythonExe
    if ([string]::IsNullOrWhiteSpace($python)) {
        Write-Host "No se encontro Python (.venv\Scripts\python.exe ni python en PATH)." -ForegroundColor Red
        return $false
    }

    Write-Host "Levantando servidor local oculto para el overlay..." -ForegroundColor Cyan
    try {
        # Sin redireccion de salida: Start-Process usa ShellExecute y el proceso oculto
        # no hereda los handles de stdout/stderr del script (evita bloqueos si se redirige la salida).
        $proc = Start-Process -FilePath $python -ArgumentList @('-m', 'http.server', "$Puerto", '--bind', '127.0.0.1') -WorkingDirectory $Raiz -WindowStyle Hidden -PassThru -ErrorAction Stop
    } catch {
        Write-Host "No se pudo lanzar el servidor local: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }

    $limite = (Get-Date).AddSeconds(15)
    $listo = $false
    while ((Get-Date) -lt $limite) {
        if (Test-Overlay -TimeoutSec 1) { $listo = $true; break }
        Start-Sleep -Milliseconds 300
    }

    if (-not $listo) {
        Write-Host "El servidor local no respondio 200 en $UrlOverlay." -ForegroundColor Red
        Write-Host "Comprueba que el puerto $Puerto no este bloqueado y que Python pueda ejecutar http.server." -ForegroundColor DarkRed
        # Limpiar solo lo que acabamos de lanzar nosotros.
        try {
            $proc.Refresh()
            if (-not $proc.HasExited) { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue }
        } catch { }
        # No detenemos un listener que no hayamos lanzado: puede pertenecer a otro proyecto.
        Remove-PidFile
        return $false
    }

    $serverPid = Get-ListenerPid -Port $Puerto
    if ($null -eq $serverPid) { $serverPid = $proc.Id }

    $info = [pscustomobject]@{
        pid      = [int]$serverPid
        lanzador = [int]$proc.Id
        puerto   = $Puerto
        raiz     = $Raiz
        inicio   = (Get-Date).ToString('s')
    }
    try {
        ($info | ConvertTo-Json) | Set-Content -LiteralPath $PidFile -Encoding UTF8 -ErrorAction Stop
    } catch {
        Write-Host "Aviso: no se pudo guardar el PID en $PidFile ($($_.Exception.Message))." -ForegroundColor Yellow
    }

    Write-Host "Servidor local listo: $UrlOverlay (PID $serverPid)." -ForegroundColor Green
    return $true
}

function Start-Obs {
    $obs = Get-Process -Name 'obs64' -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($null -ne $obs) {
        Write-Host "OBS ya esta abierto (PID $($obs.Id)). No se reinicia ni se cierra." -ForegroundColor Yellow
        return 'ya-abierto'
    }

    if (-not (Test-Path -LiteralPath $ObsExe)) {
        Write-Host "No se encontro OBS en $ObsExe. Abre OBS manualmente y activa la camara virtual." -ForegroundColor Yellow
        return 'no-encontrado'
    }

    try {
        Start-Process -FilePath $ObsExe -ArgumentList '--startvirtualcam' -WorkingDirectory (Split-Path -Parent $ObsExe) -ErrorAction Stop
        Write-Host "OBS lanzado con camara virtual (--startvirtualcam)." -ForegroundColor Green
        return 'lanzado'
    } catch {
        Write-Host "No se pudo lanzar OBS: $($_.Exception.Message). Abre OBS manualmente." -ForegroundColor Yellow
        return 'error'
    }
}

function Start-Bot {
    $botScript = Join-Path $Raiz 'live_tarot_bot.py'
    # El Python base necesita el site-packages del venv para las dependencias.
    $env:PYTHONPATH = (Join-Path $Raiz '.venv\Lib\site-packages')
    if (-not (Test-Path -LiteralPath $botScript)) {
        Write-Host "No se encontro live_tarot_bot.py en $Raiz." -ForegroundColor Red
        return $false
    }
    $python = Get-PythonExe
    if ([string]::IsNullOrWhiteSpace($python)) {
        Write-Host "No se encontro Python para lanzar el bot." -ForegroundColor Red
        return $false
    }
    try {
        $existingBot = Get-CimInstance Win32_Process -ErrorAction Stop |
            Where-Object {
                $_.Name -match '^python' -and $_.CommandLine -match 'live_tarot_bot\.py'
            } | Select-Object -First 1
    } catch {
        Write-Host "No se pudo comprobar si ya existe un bot; no se lanza otra instancia." -ForegroundColor Red
        return $false
    }
    if ($null -ne $existingBot) {
        Write-Host "Ya existe un bot en ejecucion (PID $($existingBot.ProcessId)). No se lanza otra instancia." -ForegroundColor Yellow
        return $false
    }
    & $python $botScript --check
    if ($LASTEXITCODE -ne 0) {
        Write-Host "La verificacion del bot fallo; no se lanza. Revisa 'python live_tarot_bot.py --check'." -ForegroundColor Red
        return $false
    }
    try {
        $bot = Start-Process -FilePath $python -ArgumentList @('-u', 'live_tarot_bot.py') -WorkingDirectory $Raiz -PassThru -ErrorAction Stop
        Start-Sleep -Milliseconds 1200
        if ($bot.HasExited) {
            Write-Host "El bot termino al arrancar (codigo $($bot.ExitCode)); no se reporta exito." -ForegroundColor Red
            return $false
        }
        Write-Host "Bot lanzado en una ventana visible (PID $($bot.Id))." -ForegroundColor Green
        return $true
    } catch {
        Write-Host "No se pudo lanzar el bot: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

function Stop-ServidorLocal {
    $detenido = $false
    $info = Get-PidFileInfo

    if ($null -ne $info) {
        # Verificar que el archivo de PID corresponde a esta carpeta antes de tocar nada.
        $mismaRaiz = $false
        if (-not [string]::IsNullOrWhiteSpace($info.Raiz)) {
            try {
                $rGuardada = [System.IO.Path]::GetFullPath($info.Raiz).TrimEnd([char]'\')
                $rActual = [System.IO.Path]::GetFullPath($Raiz).TrimEnd([char]'\')
                $mismaRaiz = [string]::Equals($rGuardada, $rActual, [System.StringComparison]::OrdinalIgnoreCase)
            } catch { $mismaRaiz = $false }
        }
        if (-not $mismaRaiz) {
            Write-Host "El archivo de PID no tiene raiz registrada o pertenece a otra carpeta ($($info.Raiz)); no se detiene ningun proceso ni se toca el archivo." -ForegroundColor Yellow
            return $false
        }
        # Sin fecha de inicio no se puede verificar que el PID sea el servidor de esta carpeta:
        # no se mata ni se borra el archivo (fail-safe).
        if ($null -eq $info.Inicio) {
            Write-Host "El archivo de PID no tiene fecha de inicio; no se detiene ningun proceso ni se toca el archivo." -ForegroundColor Yellow
            return $false
        }

        $ids = @($info.Pid)
        if ($info.Lanzador -gt 0 -and $info.Lanzador -ne $info.Pid) { $ids += $info.Lanzador }

        $algunoValido = $false
        foreach ($id in $ids) {
            $proc = Get-Process -Id $id -ErrorAction SilentlyContinue
            if ($null -eq $proc) { continue }
            # Evitar matar un proceso ajeno si el PID fue reutilizado tras quedar obsoleto el archivo.
            $mismoInicio = $false
            if ($null -ne $info.Inicio) {
                try {
                    $seg = ($proc.StartTime - $info.Inicio).TotalSeconds
                    $mismoInicio = ($seg -le 2 -and $seg -ge -60)
                } catch { $mismoInicio = $false }
            }
            if ($mismoInicio -and (Test-EsServidorOverlay -ProcessId $id)) {
                $algunoValido = $true
                try {
                    Stop-Process -Id $id -Force -ErrorAction Stop
                    $detenido = $true
                    Write-Host "Detenido servidor local (PID $id)." -ForegroundColor Yellow
                } catch {
                    Write-Host "No se pudo detener el PID $id : $($_.Exception.Message)" -ForegroundColor Red
                }
            } else {
                Write-Host "El PID guardado ($id) ya no corresponde al servidor http.server del overlay; no se toca." -ForegroundColor Yellow
            }
        }
        if (-not $algunoValido) {
            Write-Host "El PID guardado ya no existe o no es el servidor; se limpia el archivo de PID." -ForegroundColor DarkGray
        }
        Remove-PidFile
    } else {
        Write-Host "No hay ningun servidor lanzado por este script (sin archivo de PID)." -ForegroundColor DarkGray
    }

    if ($detenido) {
        $limite = (Get-Date).AddSeconds(4)
        while ((Get-Date) -lt $limite) {
            if ($null -eq (Get-ListenerPid -Port $Puerto)) { break }
            Start-Sleep -Milliseconds 150
        }
    }

    $restante = Get-ListenerPid -Port $Puerto
    if ($null -ne $restante) {
        if ($detenido) {
            Write-Host "El puerto $Puerto sigue ocupado por el PID $restante; no se detiene ningun proceso ajeno." -ForegroundColor Yellow
        } elseif (Test-EsServidorOverlay -ProcessId $restante) {
            Write-Host "El puerto $Puerto esta ocupado por PID $restante (http.server), pero no fue lanzado por este script; no se detiene." -ForegroundColor Yellow
            Write-Host "Si es tuyo y quieres cerrarlo: Stop-Process -Id $restante" -ForegroundColor DarkGray
        } else {
            Write-Host "El puerto $Puerto esta ocupado por PID $restante (otro proceso); no se detiene." -ForegroundColor Yellow
        }
        return $false
    }

    if ($detenido) {
        Write-Host "Servidor local detenido; puerto $Puerto libre." -ForegroundColor Green
    } else {
        Write-Host "Puerto $Puerto libre." -ForegroundColor Green
    }
    return $true
}

function Show-Estado {
    $listenerPid = Get-ListenerPid -Port $Puerto
    $overlayOk = Test-Overlay -TimeoutSec 3
    $pidInfo = Get-PidFileInfo
    $obs = Get-Process -Name 'obs64' -ErrorAction SilentlyContinue | Select-Object -First 1
    $python = Get-PythonExe

    Write-Host ""
    Write-Host "=== Estado del overlay para TikTok Live ===" -ForegroundColor Cyan
    Write-Host "Carpeta          : $Raiz"
    if ($null -eq $listenerPid) {
        Write-Host "Puerto $Puerto      : libre" -ForegroundColor Yellow
    } else {
        $esNuestro = Test-EsServidorOverlay -ProcessId $listenerPid
        $tipo = 'otro proceso'
        if ($esNuestro) { $tipo = 'http.server' }
        Write-Host "Puerto $Puerto      : ocupado por PID $listenerPid ($tipo)" -ForegroundColor Cyan
    }
    if ($overlayOk) {
        Write-Host "Overlay ($UrlOverlay): OK (HTTP 200)" -ForegroundColor Green
    } else {
        Write-Host "Overlay ($UrlOverlay): NO responde 200" -ForegroundColor Red
    }
    if ($null -ne $pidInfo) {
        $procGuardado = Get-Process -Id $pidInfo.Pid -ErrorAction SilentlyContinue
        if ($null -ne $procGuardado -and (Test-EsServidorOverlay -ProcessId $pidInfo.Pid)) {
            Write-Host "PID guardado     : $($pidInfo.Pid) (servidor de este script)" -ForegroundColor Green
        } else {
            Write-Host "PID guardado     : $($pidInfo.Pid) (obsoleto o no coincide)" -ForegroundColor Yellow
        }
    } else {
        Write-Host "PID guardado     : ninguno" -ForegroundColor DarkGray
    }
    if ($null -ne $obs) {
        Write-Host "OBS              : abierto (PID $($obs.Id))" -ForegroundColor Green
    } else {
        Write-Host "OBS              : cerrado" -ForegroundColor Yellow
    }
    if ([string]::IsNullOrWhiteSpace($python)) {
        Write-Host "Python           : no encontrado" -ForegroundColor Red
    } else {
        Write-Host "Python           : $python" -ForegroundColor Green
    }
    Write-Host ""
    return $overlayOk
}

# ------------------------------- Modos -------------------------------

if ($Detener) {
    $ok = Stop-ServidorLocal
    if ($ok) { exit 0 } else { exit 1 }
}

if ($Comprobar) {
    $ok = Show-Estado
    if ($ok) { exit 0 } else { exit 1 }
}

Write-Host ""
Write-Host "=== Oráculo Sereno - preparacion de TikTok Live ===" -ForegroundColor Cyan
Write-Host "Carpeta: $Raiz"

if (-not (Start-ServidorLocal)) {
    Write-Host "No se pudo preparar el servidor del overlay. Se cancela." -ForegroundColor Red
    exit 1
}

# OBS ya no se lanza: el bot sirve el overlay directamente y TikTok LIVE Studio
# lo consume con la fuente Navegador (sin OBS).
Write-Host ""
Write-Host "=== Instrucciones en TikTok LIVE Studio (PC) ===" -ForegroundColor Cyan
Write-Host "  1. Abre TikTok LIVE Studio e inicia sesion."
Write-Host "  2. En Fuentes pulsa '+' -> Navegador (Browser Source)."
Write-Host "  3. URL: $UrlOverlay"
Write-Host "     Ancho: 1080  Alto: 1920  (9:16)."
Write-Host "     Overlay claro (minimal): $UrlOverlay"
Write-Host "  4. Marca 'Permitir transparencia' si tu version lo ofrece."
Write-Host "  5. Comprueba en la vista previa que se ve 'Oráculo Sereno'."
Write-Host "  6. Inicia el directo en TikTok LIVE Studio."
Write-Host "  7. El bot lee el chat cuando el directo este activo (comando !tarot)."
Write-Host ""
Write-Host "(Alternativa con OBS: abre OBS manualmente, carga el overlay y usa la camara virtual.)" -ForegroundColor DarkGray

$py = Get-PythonExe
if ([string]::IsNullOrWhiteSpace($py)) { $py = 'python' }

Write-Host ""
if ($SinBot) {
    Write-Host "Modo -SinBot: no se lanza el bot." -ForegroundColor Yellow
    Write-Host "Cuando el directo este activo, ejecuta en otra terminal:"
    Write-Host "  & '$py' -u live_tarot_bot.py"
    Write-Host "O vuelve a ejecutar .\iniciar_live.ps1 (reutilizara servidor y OBS)."
} else {
    if (Start-Bot) {
        Write-Host "El bot se inicia en otra ventana; si TikTok aun no esta en directo avisara y esperara." -ForegroundColor Green
    } else {
        Write-Host "Lanza el bot manualmente: & '$py' -u live_tarot_bot.py" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "Para detener el servidor local: .\iniciar_live.ps1 -Detener"
Write-Host "Para ver el estado sin lanzar nada: .\iniciar_live.ps1 -Comprobar"
exit 0
