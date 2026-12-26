# Configuración de TikTok LIVE Studio — Oráculo Sereno

## Estado actual
- Bot: `live_tarot_bot.py` corriendo con un solo proceso (python 3.13 + PYTHONPATH al venv).
- Overlay: `http://127.0.0.1:8000/overlay_minimal.html?fondo=1&avatar=1` (fondo blanco, cartas reales).
- Audio: TTS vía edge-tts + ffplay (salida al PC, capturado por TikTok LIVE Studio como audio de escritorio).

## Pasos de configuración en TikTok LIVE Studio

### 1. Escena "Tarot" (Portrait 9:16)
1. Abre TikTok LIVE Studio.
2. En la sección **Scenes**, haz clic en **Add scene**.
3. Selecciona layout **Portrait**.
4. Renombra la escena a "Tarot".

### 2. Fuentes a añadir (en este orden, de abajo a arriba)

| Orden | Tipo | Configuración |
|-------|------|---------------|
| 1 | **Link** (web page) | URL: `http://127.0.0.1:8000/overlay_minimal.html?fondo=1&avatar=1` · Ancho 1080 · Alto 1920 |
| 2 | **Alert** (Widget) | Activa: Gift, Follow, Subscribe. Sonido ON. |
| 3 | **Chatbox** (Widget) | Muestra chat en pantalla. Posición: esquina inferior. |
| 4 | **Goal** (Widget) | Meta de regalos o followers. |
| 5 | **Viewer ranking** (Widget) | Leaderboard de top gifters. |
| 6 | **Camera** (opcional) | Tu cara en esquina superior. |
| 7 | **Microphone** | Selecciona tu micrófono. Verifica nivel. |

### 3. Audio
- En **Settings → Audio**, activa **Desktop audio** (para capturar el TTS del bot).
- Activa **Play sound when receiving Gifts** (alertas de voz).
- Verifica que el micrófono se captura (nivel se mueve al hablar).

### 4. Chat y moderación
- Usa el panel **LIVE chat** para ver mensajes.
- Filtros: **Show messages for** y **Show messages only from** para centrarte en preguntas.
- **Pin comments** para mantener una pregunta visible.
- **Detach** el chat a ventana flotante para leerlo sin cambiar de app.

### 5. Monetización (nativa de TikTok)
- **LIVE goal**: meta de regalos/followers (se muestra automáticamente).
- **Viewer Wishes**: viewers envían deseos.
- **Gift Gallery**: muestra regalos disponibles.
- **Fan Club**: para fans recurrentes.
- **LIVE match**: competir con otro creator.

### 6. Bot (live_tarot_bot.py)
El bot se conecta a TikTok Live y responde a:
- Comentarios con `!tarot` o preguntas directas.
- Regalos (agradece y reacciona).
- Joins (saluda a visitantes nuevos y recurrentes).
- Charla general (responde a mensajes no-pregunta).
- El overlay se actualiza automáticamente vía HTTP (puerto 8000).
- El bot recuerda visitantes y les pregunta cómo les ha ido.

### 7. Verificación antes del live
1. Ejecuta `.\iniciar_live.ps1` (un solo proceso python).
2. Verifica `http://127.0.0.1:8000/overlay_minimal.html` → 200.
3. En TikTok LIVE Studio, recarga la fuente Link.
4. Prueba un `!tarot` en el chat de prueba.
5. Verifica que el TTS se oye en el live (audio de escritorio).

### 8. Comandos útiles
- `python live_tarot_bot.py --check` → verifica Ollama, modelo, edge-tts, ffplay.
- `python live_tarot_bot.py --test --no-audio --pregunta "¿Volverá mi ex?"` → prueba sin audio.
- `node --test tests/overlay-minimal.test.mjs` → tests del overlay.

## Notas
- No tocar `.env`, secretos ni configuraciones de OBS/TikTok.
- El bot usa el Python base 3.13 + PYTHONPATH al venv para evitar el doble proceso del shim.
- El overlay se sirve embebido en el bot (puerto 8000), no necesita `python -m http.server` externo.
