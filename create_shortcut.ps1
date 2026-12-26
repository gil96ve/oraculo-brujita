$desktop = [Environment]::GetFolderPath('Desktop')
$wsh = New-Object -ComObject WScript.Shell
$sc = $wsh.CreateShortcut("$desktop\Iniciar Live Oraculo.lnk")
$sc.TargetPath = "C:\Users\Gfive\orca\workspaces\cartas del tarot\goldfish\iniciar_live.bat"
$sc.WorkingDirectory = "C:\Users\Gfive\orca\workspaces\cartas del tarot\goldfish"
$sc.IconLocation = "C:\Windows\System32\shell32.dll,137"
$sc.Save()
Write-Host "Creado: $desktop\Iniciar Live Oraculo.lnk"
