# Comparación de bots de TikTok LIVE con Oráculo Sereno

Fecha: 2026-12-25. Alcance: bot Python en `live_tarot_bot.py`, overlays HTML y pruebas offline.

## 1. Repositorios revisados

| Repositorio | Stack | Patrón útil para nosotros |
|---|---|---|
| klucilla/teddytravolta | Node + tiktok-live-connector, Ollama, Edge TTS, OBS | Cola secuencial estricta; escenas OBS por evento; saludo a nuevos espectadores con freno; desafío relámpago; charla automática por inactividad; caché de TTS; actualización de OBS solo cuando termina el audio |
| MartinHWolch/tiktok-ai-streamer | Python, TikTokLive, Groq, Kokoro/Piper/gTTS, panel web | Cliente TTS desacoplado con mezcla de voces y velocidad; panel de control web para activar/desactivar TTS e IA; servidor SSE; gestor de puntos |
| onykage/tiktok-live-toolkit | Node, Socket.IO | 20+ eventos normalizados; trigger→acción con cooldowns y filtros por rol; overlays (chat, alertas, goal bar, leaderboard, event feed); puntos de lealtad; analítica de sesión con snapshots cada 60 s |
| rslcia11/GeneradorAutomaticoLivesTiktok | Python/JS, Gemini, Edge TTS, PixiJS | Avatar animado de tarot; respuestas cortas sin cartas para quien no regala; lectura con cartas 3D solo tras regalo; menú de regalos con imagen y precio real; escala 9:16 completa |
| duycuf/tiktok-live-kit | Web | Panel de reglas editable sin código; biblioteca de regalos que aprende; modo de prueba con espectadores falsos y ráfagas; vista previa de efectos |
| talkaboutdesign/tiklive | TypeScript | Overlays con acciones sin código; modo demo; servidor local sin login |
| tokio-app/tokio | Multiplataforma | TTS con clonación de voz; alertas por evento; overlays instalables; acciones por evento |

## 2. Lo que ya tenemos (fortalezas)

- Conexión a TikTok Live con reconexión y backoff (`ejecutar_cliente_con_reintentos`).
- Chat natural + comando `!tarot`, cooldown por usuario, cola priorizada (regalo VIP primero).
- Dedupe de regalos por evento, valor por repeticiones, aviso inmediato en overlay.
- Emparejamiento regalo↔pregunta por usuario con TTL.
- Metas de comunidad (likes, compartidos, seguidores) con aviso.
- Memoria ligera por usuario en `memoria_tiktok.json`.
- Flujo carta por carta con pregeneración de la siguiente carta y síntesis final.
- Overlay progresivo y minimalista, contadores de regalos, estado atómico en Windows.
- Generación de briefs de clips (`contenido_clips.py`).
- Pruebas offline amplias (Python + Node).

## 3. Brechas frente a los referentes

| Capacidad | Estado actual | Referente clave | Esfuerzo |
|---|---|---|---|
| Saludo a nuevos espectadores | `on_join` solo refresca metas | teddytravolta | Bajo |
| Charla automática por inactividad | No existe | teddytravolta | Medio |
| Desafío relámpago (primer tipo X gana shout-out) | No existe | teddytravolta | Medio |
| Caché de TTS | No existe; regenera cada vez | teddytravolta | Bajo |
| Top gifters / leaderboard | Solo resumen total | onykage toolkit | Medio |
| Puntos de lealtad y recompensas | No existe | onykage toolkit | Alto |
| Trigger→acción configurable | No existe | onykage toolkit | Alto |
| Panel de control web | No existe | MartinHWolch | Alto |
| Menú de regalos con imagen/precio real | No existe | GeneradorAutomatico | Medio |
| Respuestas cortas sin cartas para no-donantes | No existe | GeneradorAutomatico | Medio |
| Analítica de sesión (peak viewers, snapshots) | No existe | onykage toolkit | Medio |
| Cambio de escenas OBS automático | No se toca OBS por diseño | teddytravolta | Alto / riesgo |
| Clonación/m mezcla de voz | No existe | tokio, MartinHWolch | Medio |

## 4. Mejoras recomendadas (priorizadas)

### P0 — Bajo riesgo, alto valor

1. **Saludo a nuevos espectadores con freno** (`live_tarot_bot.py`, `on_join`).
   - Añadir `JOIN_GREETING_ENABLED` y `JOIN_GREETING_COOLDOWN_SEG`.
   - Saludar por nombre en overlay (aviso) y opcionalmente en voz, con throttle por usuario y límite global.
   - Verificación: prueba unitaria de throttle + estado.

2. **Caché de TTS** (`hablar_avatar`).
   - Guardar MP3 por hash de texto+voz en `cache_tts/`; reutilizar si existe; refrescar fecha de uso; limpieza por edad.
   - Verificación: prueba con `edge_tts` simulado y archivo temporal.

3. **Ráfaga de likes → acción especial** (ya hay meta; falta detección de ráfaga).
   - Detectar N likes en ventana corta y disparar aviso/acción (p. ej. “moonwalk” en overlay).
   - Verificación: prueba de ventana deslizante.

### P1 — Valor medio, esfuerzo medio

4. **Desafío relámpago**.
   - Comando interno que publica “el primero que escriba X gana shout-out”; detectar ganador en `on_comment`.
   - Verificación: prueba de concurrencia básica.

5. **Charla automática por inactividad**.
   - Temporizador que, si no hay eventos en X segundos, genera una frase corta con Ollama y la dice.
   - Verificación: prueba con reloj simulado.

6. **Top gifters en overlay**.
   - Mantener ranking en `_regalos_resumen` y publicarlo en el estado.
   - Actualizar `overlay_live.html` y `overlay_minimal.html`.
   - Verificación: prueba de estado + test JS de overlay.

7. **Analítica de sesión**.
   - Registrar inicio/fin, peak viewers, totales; exportar JSON/CSV al terminar el directo.
   - Verificación: prueba de escritura y formato.

### P2 — Mayor esfuerzo o riesgo

8. **Menú de regalos con imagen/precio real** (requiere obtener catálogo de regalos de la sala).
9. **Respuestas cortas sin cartas para no-donantes** (cambiar flujo y política de uso de IA).
10. **Panel de control web** (servidor local con SSE/WebSocket).
11. **Puntos de lealtad y recompensas**.
12. **Trigger→acción configurable** (motor de reglas).

## 5. Lo que no conviene copiar

- Automatizar cambios de escena en OBS por código: aumenta riesgo y viola el límite de no tocar configuración de OBS/TikTok. Dejar como uso manual documentado.
- Clonación de voz o TTS de pago: solo si el encargo lo pide; mantener Edge TTS gratuito.
- Renderizado 3D pesado (Three.js): fuera del objetivo de PC limitada.
- Bases de datos o servicios externos nuevos sin necesidad: mantener estado local simple.

## 6. Próximos pasos sugeridos

- Elegir 1–2 mejoras P0 y crear tareas con tests.
- Mantener la política de no sockets reales en pruebas.
- Actualizar `docs/MEJORA_BOT_TIKTOK.md` con el estado de cada mejora tras implementarla.
