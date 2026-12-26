# Plan de mejora del bot de TikTok LIVE

## Objetivo

Hacer que el directo tenga una escena legible, una voz breve y una interacción clara con el chat y los regalos, sin exigir una PC potente ni depender de renderizado 3D. El piloto real de TikTok queda fuera de esta fase hasta tener proveedor autorizado y autorización explícita.

## Evidencia de la investigación

Se revisaron 12 referentes públicos o tutoriales. Las fichas confirman las funciones descritas, pero no se verificó independientemente que todos tengan un bot operando en vivo; YouTube limitó la lectura de subtítulos y algunas páginas oficiales no devolvieron el contenido esperado.

| Referencia | Patrón útil | Ajuste para este proyecto |
|---|---|---|
| Daniel Alcaide — `cgU8vlraz_Q` | Avatar con voz, respuesta a regalos y comentarios | Mantener como referencia de interacción, no copiar guion |
| Jackmathewscreative — `Qz2sJGdDayI` | Live automatizado con IA | Evitar automatismos comerciales invasivos |
| TT LIVE With Harry — `5ynrm9CSkR0` | NPC animado que reacciona a regalos | Evaluar avatar opcional; priorizar escenas HTML ligeras |
| Criss Mettle — `KuwaaxPdl9Y` | HOSTS que leen chat, reconocen regalos y dan shout-outs | Incorporar saludos breves y reconocimiento de usuarios |
| Tun Kind / GenAidol — `eSBMu8cHkWk` | OBS Browser Source, scripts, voz y router de eventos | Apropiado para el overlay local actual |
| Santi Studio — `KtRWbPz1fiU` | Agradecimiento de regalos y saludos a seguidores | Mejorar alertas sin interrumpir lecturas |
| anlusoft — `9rO1_lT7PhE` | Bot con Python, FastAPI y Sheets | Mantener el estado local simple; no añadir base de datos ahora |
| TT LIVE With Harry — `vcvNLfveckU` | Comandos y mensajes automáticos por eventos | Comandos con cooldown y límite de spam |
| TikPlay — `re7bAFdQne8` | Agradecimiento, `!gifts` y “spam brake” | Añadir comando de estadísticas y protección de ritmo |
| Agent — `zmwESSwQN1A` | Alertas de follow/sub/gift | Alertas compactas, no pantallas completas |
| ControlDavid — `fEUM50i6mJ8` | Animaciones activadas por regalos | Una animación breve y opcional |
| Tarot Insight — `M4iiiJ9g4Qg` | Preguntas en orden, cartas visibles y voz | Ya coincide con el flujo actual; conservar compatibilidad |

URLs reconstruibles: `https://www.youtube.com/watch?v=<id>`.

## Capacidades aprovechables

- **OBS:** Browser Source para `overlay_minimal.html`, Virtual Camera para llevar la escena a LIVE Studio, escenas separadas para directo y pausa, y canal de audio para voz local.
- **TikTok LIVE Studio:** selección de cámara virtual y composición vertical; no requiere modificar su configuración desde el código.
- **Bot:** chat natural + `!tarot`, cola priorizada, cooldown por usuario, dedupe de regalos, emparejamiento regalo–pregunta y metas de comunidad.
- **Contenido posterior:** `contenido_clips.py` ya genera briefs para recortes; FFmpeg solo cuando sea necesario.

La integración con OBS/LIVE Studio se documenta como uso manual. No se leen ni modifican sus configuraciones ni se cierran procesos ajenos.

## Decisión visual

La marca visible es Oráculo Sereno. Escena minimalista clara, 1080×1920, con un solo foco visual: las cartas. Fondo marfil `#F7F3EC`, superficie `#FFFDF8`, texto `#27232B`, texto secundario `#625B66` y acento dorado oscuro `#8A5A2B`. La luz suave se aplica con `?fondo=1`; el fondo marfil está incluido por defecto. Sin avatar de forma predeterminada; se puede activar con `?avatar=1`. El avatar actual se conserva intacto en `overlay_live.html`.

- Safe areas: superior 150 px, inferior 300 px y laterales 100 px.
- Una sola llamada a la acción visible.
- Alertas de regalo compactas y temporales.
- Movimiento reducido respetando `prefers-reduced-motion`.

## Prioridades de implementación

1. **Escena minimalista opcional** en `overlay_minimal.html`, compatible con `overlay_state.json`.
2. **Contadores de regalo y chat** publicados por el bot, con dedupe y actualización atómica.
3. **Aviso inmediato en pantalla** para regalos válidos; el audio de agradecimiento se mantiene al emparejar la lectura para no interrumpirla.
4. **Comando `!gifts`** para mostrar totales sin generar otra lectura.
5. **Pruebas offline** del estado, del simulador y del overlay; ningún socket real.
6. Después: avatar opcional, clips con FFmpeg y piloto autorizado.

## Criterio de engagement

El éxito no se mide por cuántas frases dice el bot, sino por: preguntas recibidas, lecturas completadas, usuarios únicos que interactúan, regalos reconocidos y retorno al chat. El bot debe responder con pausas, cooldown y sin saturar el chat.

## Estado de esta iteración

- `overlay_minimal.html`: escena alternativa, demo, avatar opcional, contadores y alertas.
- `live_tarot_bot.py`: resumen de regalos, dedupe por evento, valor por repeticiones y comando `!gifts`.
- `tests/overlay-minimal.test.mjs`, `tests/brand.test.mjs` y `tests/test_live_tarot_bot_gifts.py`: cobertura offline.
- Verificación: 95 pruebas JS y 42 pruebas Python; Chromium 1080×1920 verificó los cinco estados, la alerta clara y la marca Oráculo Sereno sin errores de consola.

## Límites

No se conectará TikTok, no se abrirán sockets reales, no se desplegará nada y no se tocarán secretos o configuraciones de OBS/TikTok en esta fase.
