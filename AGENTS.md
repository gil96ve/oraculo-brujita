# Reglas para agentes — Oráculo Sereno

## 1. Inspeccionar, evaluar y verificar
- Antes de tocar nada: mirar `git status`, leer los archivos implicados y comprobar el estado real (procesos, puertos, HTTP, servicios) con comandos acotados.
- No dar por hecho el estado de conversaciones anteriores: verificarlo.
- No afirmar que algo está hecho sin evidencia (test, HTTP 200, captura o salida de comando).

## 2. Delegación a modelos gratuitos (ahorro de tokens)
- Reparto de trabajo: el orquestador inspecciona, planifica, integra y verifica; la ejecución se delega salvo que la tarea sea trivial (≤3 llamadas, 1 archivo, sin riesgo).
- Antes de delegar, comprobar vigencia con `tools.opencode.models({provider:"opencode", type:"chat", all:true})` y actualizar `docs/modelos-opencode-gratis.txt` si cambió la lista.
- Matriz verificada el 2026-12-25 (todos con costo $0; 9 modelos chat; ver `docs/modelos-opencode-gratis.txt` y `docs/SUBMODELOS_TAREAS.md`):

  | Tarea | Modelo | Effort | Nota |
  |---|---|---|---|
  | Mecánica: formateo, renombres, docs, textos, revisión de listas | `opencode/flint-v1.1-free` | bajo | sin variantes; no refactors |
  | Moderada: bug localizado, test, script, refactor pequeño | `opencode/deepseek-v4.1-flash-free` | high | modelo por defecto |
  | Compleja: arquitectura, debugging difuso, revisión profunda | `opencode/deepseek-v4.1-flash-free` | high/max | segunda opinión: mismo modelo con effort max (`subq-savant-1.4-free` ya no figura en la lista 2026-12-25) |
  | Visión: capturas, overlay, UI | `opencode/nemotron-3.5-super-vl-free` | high | si falla el endpoint, reintentar 1 vez; luego pedir texto al usuario |
  | Reserva si el primario falla | `opencode/hy4-flash-free`, `opencode/big-pickle`, `opencode/iceman-free`, `opencode/mimo-v2.6-flash-free`, `opencode/nemotron-3.5-lightning-free` | según variante | usar por cuota/endpoint caído |
  | Clasificación | `opencode/jev-1.13-free` (decision) | — | para `classify` |
  | Imagen/video gratis | `muse-image-2.0`, `seedream-5.5`, `grok-imagine-image-2.0`; `seedance-2.5-flash`, `veo-3.1`, `minimax-h3*` | — | solo si el encargo lo pide |
  | Prohibido como primario | `opencode/muse-ember-1.1-free` | — | "not available in your country" (2026-12-21) |

- Brief obligatorio en una sola llamada: objetivo, rutas exactas, alcance permitido y prohibido, criterio de verificación ejecutable (comando/test/HTTP), formato de salida acotado (≤15 líneas, sin volcar archivos ni logs) y la prohibición de leer o tocar `.env`, `CODIGOS_ACCESO.txt`, tokens, configuración de OBS/TikTok y procesos ajenos.
- Paralelismo: solo tareas independientes y sin archivos compartidos; máximo 3 subagentes a la vez. Nunca dos escribiendo el mismo archivo.
- Ahorro: pasar al subagente los hallazgos ya obtenidos para que no re-explore; pedir solo el delta; no delegar lo que resuelve un `grep` o un `Get-Content`; no repetir lecturas ni búsquedas.
- Fallos: si el modelo falla (país, cuota o endpoint), reintentar 1 vez con effort menor y pasar al siguiente de la reserva; anotar el fallo en `docs/modelos-opencode-gratis.txt`.
- Verificación: el orquestador ejecuta el criterio de aceptación y no acepta "hecho" sin evidencia (test, parser, HTTP 200 o captura).
- No se delegan: secretos, pagos, cambios destructivos, `git commit`/`push`, decisiones finales ni configuración de OBS/TikTok.

## 3. Ahorro de tokens
- No repetir lecturas o búsquedas ya hechas; usar consultas y salidas acotadas (límites, extractos, JSON resumido).
- Evitar volcar logs o archivos completos si basta un fragmento.
- Responder en español, breve y con rutas concretas.

## 4. Seguridad y límites
- No leer, mostrar ni commitear `.env`, `CODIGOS_ACCESO.txt`, tokens de OBS/Twitch ni códigos de acceso.
- No tocar configuraciones ajenas ni cerrar procesos que no pertenezcan al proyecto.
- Los scripts del proyecto no deben modificar `.env`, secretos ni la configuración de OBS/TikTok.
