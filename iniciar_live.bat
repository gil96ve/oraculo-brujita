@echo off
rem Atajo para iniciar_live.ps1 (acepta los mismos parametros: -SinBot, -Detener, -Comprobar)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0iniciar_live.ps1" %*
set "RC=%ERRORLEVEL%"
if "%~1"=="" pause
exit /b %RC%
