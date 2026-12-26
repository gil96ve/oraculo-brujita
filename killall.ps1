$targets = Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'live_tarot_bot|http\.server 8000' }
Write-Host "Matando $($targets.Count) procesos"
foreach ($t in $targets) { Stop-Process -Id $t.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 2
$left = Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'live_tarot_bot|http\.server 8000' }
Write-Host "Restantes: $($left.Count)"
