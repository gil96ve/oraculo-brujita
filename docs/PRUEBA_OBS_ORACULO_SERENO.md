# Prueba local de OBS — Oráculo Sereno

## Alcance

Esta guía prepara una **preview offline** de la escena clara y del nuevo nombre. No abre OBS, no modifica su configuración, no conecta TikTok y no inicia un directo real.

## 1. Levantar solo el servidor local

Desde PowerShell, en la carpeta del proyecto:

```powershell
cd "C:\Users\Gfive\orca\workspaces\cartas del tarot\goldfish"
.\.venv\Scripts\python.exe -m http.server 8000 --bind 127.0.0.1
```

Si no existe el entorno virtual, usa `python` en lugar de `.\.venv\Scripts\python.exe`.

No uses `iniciar_live.ps1` para esta prueba: ese script también puede abrir OBS y lanzar el bot. Aquí solo se necesita el servidor HTTP.

## 2. URLs de prueba

| Uso | URL |
|---|---|
| Escena minimalista clara con demo y avatar | `http://127.0.0.1:8000/overlay_minimal.html?demo=1&fondo=1&avatar=1` |
| Escena minimalista con el estado real local | `http://127.0.0.1:8000/overlay_minimal.html` |
| Escena actual con demo | `http://127.0.0.1:8000/overlay_live.html?demo=1&fondo=1` |

Sin `fondo=1`, la escena minimalista usa marfil sólido. Con `fondo=1`, añade la luz suave. El avatar se muestra solo con `avatar=1`.

## 3. Pasos en OBS

1. Añade una fuente **Browser Source** y pega una de las URLs anteriores.
2. Usa lienzo **1080×1920** y conserva las safe areas ya definidas en el HTML.
3. Comprueba que se vea **Oráculo Sereno**, el fondo claro, las cartas y el panel de comunidad/regalos.
4. Revisa que la alerta de regalo no tape la pregunta y que el CTA quede dentro de la zona segura inferior.
5. Si ya usas **OBS Virtual Camera**, comprueba la preview sin cambiar la configuración de TikTok. Si tu versión de LIVE Studio permite Browser Source directamente, puedes probar la URL sin cámara virtual.
6. Abre la consola del navegador con F12 y confirma que no hay errores de JavaScript.

## Checklist

- [ ] Las URLs responden HTTP 200.
- [ ] El nombre visible es **Oráculo Sereno**.
- [ ] La escena es clara y el texto tiene contraste legible.
- [ ] Las cartas se revelan sin desbordes a 1080×1920.
- [ ] La alerta de regalo no solapa la pregunta.
- [ ] El CTA queda por encima de la banda inferior de TikTok.
- [ ] No hay errores de JavaScript en la consola.
- [ ] Al terminar, se detiene solo el servidor con `Ctrl+C`; no se cierran OBS ni procesos ajenos.

## Estado de la verificación

Verificación local realizada: las tres URLs respondieron HTTP 200 y contenían **Oráculo Sereno**; el servidor temporal se detuvo correctamente. Chromium también verificó el nombre en la web y en ambas escenas. **La validación dentro de OBS queda pendiente de la revisión manual de esta guía**; no se afirma que OBS haya renderizado la escena hasta que se compruebe visualmente.
