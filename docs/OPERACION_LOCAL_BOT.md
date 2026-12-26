# Operación local del bot — Oráculo Sereno

Alcance: dejar operativo el stack local (overlay, voz, Ollama, simuladores y arranque asistido) **sin conectar a TikTok, sin abrir WebSockets y sin tocar configuraciones de OBS/TikTok**. El piloto real sigue bloqueado a la espera de proveedor gestionado y autorización (`docs/PC_LIMITADA.md`).

## Estado verificado (2026-12-25)

| Comprobación | Resultado |
|---|---|
| `python live_tarot_bot.py --check` | "Todo listo para operar" (Ollama activo: `llama3.2:3b`, `oraculo-tarot:latest`; `ffplay` sí; `edge-tts` y `TikTokLive 7.0.1` instalados) |
| `python -m unittest discover -s tests -p 'test_*.py'` | OK |
| `node --test` | 95 pass, 0 fail |
| `npx wrangler deploy --dry-run` | OK (sin publicar) |
| HTTP 200 en `overlay_live.html`, `overlay_minimal.html`, `overlay_state.json` | OK; ambas escenas contienen "Oráculo Sereno" |
| `python apps/bot/simulator.py --seed 7 --usuario Luna --pregunta "¿Volverá mi ex?"` | OK |
| `python apps/bot/bettertok_simulator.py --seed 7 --usuario Luna --pregunta "¿Volverá mi ex?"` | OK |

## Arranque local paso a paso

1. Estado sin lanzar nada:
   ```powershell
   .\iniciar_live.ps1 -Comprobar
   ```
2. Preparar servidor del overlay y OBS (sin bot, sin conexión):
   ```powershell
   .\iniciar_live.ps1 -SinBot
   ```
   Levanta `http://127.0.0.1:8000/overlay_live.html` y abre OBS con `--startvirtualcam` solo si estaba cerrado. Si prefieres solo el servidor HTTP:
   ```powershell
   .\.venv\Scripts\python.exe -m http.server 8000 --bind 127.0.0.1
   ```
3. En OBS / TikTok LIVE Studio, añadir manualmente una **Browser Source** a 1080×1920:
   - Escena clara recomendada: `http://127.0.0.1:8000/overlay_minimal.html?fondo=1` (añadir `&avatar=1` para avatar opcional, `&demo=1` para demo sin bot).
   - Escena clásica: `http://127.0.0.1:8000/overlay_live.html`.
4. Probar el motor sin TikTok:
   ```powershell
   .\.venv\Scripts\python.exe live_tarot_bot.py --test --no-audio --modo rapida
   .\.venv\Scripts\python.exe live_tarot_bot.py --test --no-audio
   ```
   La primera es instantánea (plantillas); la segunda usa Ollama local y en esta PC tarda ~130 s (35 + 25 + 24 s por carta). Con audio (`--test` sin `--no-audio`) se añade TTS con `edge-tts` y `ffplay`.
5. Detener solo el servidor que lanzó el script:
   ```powershell
   .\iniciar_live.ps1 -Detener
   ```

`iniciar_live.ps1` sin `-SinBot` ejecuta `--check` antes de lanzar el bot y comprueba que el proceso no muera al arrancar; **no lo uses sin `-SinBot` si no quieres que el bot intente conectarse al handle configurado** (sin un directo activo solo mostrará "usuario no está transmitiendo" y reintentará con backoff).

## Rendimiento en PC limitada

- `MODO_LECTURA=rapida`: lectura por plantilla instantánea, sin espera de Ollama; es la opción segura para mantener el ritmo del directo.
- `MODO_LECTURA=auto` con `MAX_ESPERA_IA=45` (o `60`, valor actual) permite IA local; tras dos fallos/timeout seguidos conmuta a `rapida` automáticamente.
- `.env.example` está alineado con los valores por defecto del código (`PAUSA_VISUAL_CARTA_SEG=3.0`, `MAX_ESPERA_IA=45`, CTA con `está`).
- Si en pantalla aparece `est? en el enlace del perfil`, la variable `CTA_FINAL` de tu `.env` local tiene `?` en lugar de `á`; corrígela manualmente (este flujo no lee ni modifica `.env`).
- `overlay_state.json` se dejó en estado inicial limpio (sin lecturas de prueba ni CTA corrupto); se regenera con cada consulta.

## Límites

No se conecta TikTok ni se modifica OBS; no se leen `.env`, `CODIGOS_ACCESO.txt`, tokens ni configuraciones ajenas. Para el piloto autorizado ver `docs/PC_LIMITADA.md` y `docs/MEJORA_BOT_TIKTOK.md`.
