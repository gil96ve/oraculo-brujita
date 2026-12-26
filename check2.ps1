$procs = Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'live_tarot_bot' }
Write-Host "Procesos restantes: $($procs.Count)"
foreach ($p in $procs) { Write-Host "PID $($p.ProcessId)" }
