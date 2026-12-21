# Plan de continuación — Oráculo de la Brujita (web + bot TikTok)

Fecha: 2026-12-20
Base: `docs/PLAN_MEJORAS_LECTURA.md` (fases A–D) + cambios P0 de esta semana.

## 1. Objetivo (norte)

Entregar una experiencia de tarot que se sienta humana y útil:

- **Web (Cruz Celta, 10 cartas):** el consultante escribe su pregunta, ve las cartas revelarse, escucha una lectura **carta por carta conectada a su pregunta**, recibe una **síntesis breve** que responde y devuelve la agencia, y puede continuar (memoria/feedback).
- **Bot TikTok Live (3 cartas):** la pregunta se captura y repite, las cartas se muestran en pantalla con pausa, cada carta se interpreta conectada a la pregunta, cierre breve con agencia. **Sin CTA de venta en el audio**; CTA solo visual/opcional.
- **Ética:** sin miedo/maldición, sin órdenes, sin consejos médicos/legales/financieros deterministas, lenguaje condicional, transparencia discreta.
- **Operación:** Worker en Cloudflare con códigos/acceso, memoria y feedback; web estática desplegable; bot local con Ollama.

## 2. Estado actual (hecho y verificado)

| Área | Estado |
|---|---|
| Web P0 | Una sola pasada carta-por-carta conectada a la pregunta; sin las 3 repeticiones; cierre con agencia; `AUTO_RETURN_SEG=45`; funciones `clasificarDominioLectura`, `construirFraseCarta` en `reading-engine.js`. |
| Bot P0 | Flujo carta-por-carta; overlay progresivo (`carta_actual`); CTA solo visual; filtro de inyección; try/except TTS; espera del filler antes del loop. |
| Modelo bot | `llama3.2:3b` descargado e instalado; `.env` apunta a él. Prompts por carta y síntesis ajustados; limpieza de saludos. |
| Worker | Desplegado y validado (smoke real con 2 lecturas + feedback); memoria/feedback/fallback funcionando. |
| Tests | Node: 59/59 (2 smoke fallan solo por env vars). Python bot: 8/8. Voice: 9/9. |
| Docs | Investigación, plan anterior, validación del Worker, modelos gratis. |

## 3. Brechas / lo que falta

### P0 — Consistencia y cierre
1. **Prompt del Worker desalineado:** `worker/src/index.js` aún exige formato largo de 4 bloques/pares/“LECTURA GENERAL”/“Frase para recordar”, mientras la web ya hace la pasada carta-por-carta y pide una **síntesis breve**. Hay que decidir y alinear: (a) Worker devuelve solo síntesis breve, o (b) lectura larga solo como texto ampliado (no hablado).
2. **Commit pendiente:** cambios P0 de web/bot, tests y docs sin commit. Hacer checkpoint seguro (sin secretos).
3. **ADMIN_TOKEN propio:** el token de prueba fue rotado; falta definir uno propio y guardarlo en gestor de contraseñas (pendiente de `docs/VALIDACION_WORKER_PENDIENTE.md`).
4. **Verificación E2E real post-P0:** demo + con IA/Worker válido + bot con audio real (no solo `--test --no-audio`).
5. **Deploy web:** confirmar dominio (GitHub Pages/Netlify/Vercel) y que `ALLOWED_ORIGIN` del Worker coincida.

### P1 — Operación y producto
6. **Analytics:** no hay tracking. Mínimo: eventos `lectura_iniciada`, `lectura_completada`, `feedback_util`, `error_ia`, `click_cta` (Cloudflare Web Analytics / Plausible / Umami).
7. **Pagos:** `/payments/register` solo guarda leads; no hay pasarela (Stripe/MercadoPago). Decidir si se integra o se deja como registro manual.
8. **Calidad de prompts:** afinar recortes (frases cortadas), tono de carta 3 (empatía florida), y medir latencia con `llama3.2:3b`.
9. **UX/accesibilidad:** overlay 9:16, safe areas, reduced-motion, móvil, contraste.
10. **Tests faltantes:** E2E de overlay progresivo, tests del prompt de síntesis del Worker, smoke de web+Worker con el flujo nuevo.
11. **Docs:** README con flujo nuevo, requisitos (`llama3.2:3b`), variables de entorno, deploy y operación.

## 4. Estructura de trabajo (fases)

| Fase | Objetivo | Entregable | Criterio de aceptación |
|---|---|---|---|
| 0 | Consolidar | Commit de checkpoint + doc de estado | `git status` limpio (o solo docs nuevos), tests verdes |
| 1 | Alinear Worker a síntesis breve | `worker/src/index.js` + `reading-engine.js` ajustados | La web recibe una síntesis breve coherente con la pasada carta-por-carta; tests actualizados |
| 2 | Verificación E2E | Checklist demo + IA + bot audio | Flujo completo sin errores; latencias aceptables |
| 3 | Deploy y seguridad | Worker redeploy, web deploy, `ADMIN_TOKEN` propio, origin correcto | Web pública funciona contra el Worker; secretos fuera de git |
| 4 | Analytics (opcional) | Script de analytics + eventos | Eventos visibles en el panel |
| 5 | Calidad/UX | Overlay, prompts, accesibilidad | Checklist visual y de voz |
| 6 | Organización de subagentes | `.orca/agents/` + matriz | Subagentes listos para delegar |

## 5. Organización de subagentes

Usar subagentes para tareas independientes; el orquestador (esta sesión) mantiene el plan y valida.

| Tarea | Subagente recomendado | Modelo sugerido | Entregable |
|---|---|---|---|
| Alinear prompt del Worker / lógica de síntesis | Frontend Developer + API Tester | `opencode/deepseek-v4.1-flash-free` (effort high) | Cambio + tests |
| Overlay progresivo / UI 9:16 | UI Designer | `opencode/deepseek-v4.1-flash-free` (high) | Overlay pulido |
| Tests E2E web/overlay | Test Automation Engineer | `opencode/deepseek-v4.1-flash-free` | Suite E2E |
| Smoke y contratos del Worker | API Tester | `opencode/deepseek-v4.1-flash-free` | Reporte de endpoints |
| Seguridad (secretos, auth, inyección) | Application Security Engineer | `opencode/deepseek-v4.1-flash-free` (high) | Checklist y fixes |
| Copy TikTok / landing | Content Creator | `opencode/flint-v1.1-free` | Guiones y textos |
| Revisión visual con capturas | UI Designer / Frontend Developer | `opencode/nemotron-3.5-super-vl-free` | Feedback visual |

Regla: una tarea mecánica (formateo, renombres) va a `tareas-mecanicas`; una tarea de razonamiento va a `tareas-complejas`. No delegar dos subagentes sobre los mismos archivos a la vez.

## 6. Próximo paso inmediato

**Fase 1 — Alinear el prompt del Worker a “síntesis breve”.**

- Cambiar `SYSTEM_PROMPT` y/o `construirPromptLectura` para que, en el flujo web nuevo, la IA devuelva una síntesis de 2–4 frases que:
  1. responda la pregunta,
  2. conecte las cartas clave sin enumerar definiciones,
  3. cierre devolviendo agencia,
  4. no repita la pasada carta-por-carta.
- Actualizar tests de `reading-engine`/worker para el nuevo contrato.
- Verificar con una lectura real (demo + Worker).

Antes de tocar código: commit de checkpoint de los cambios P0 actuales (sin secretos).

## 7. Avance verificado (2026-12-20)

- **Fase 1 (Worker → síntesis breve):** completada y desplegada. Evaluador rechaza formato heredado, posición/orientación, determinismo y textos >140 palabras; fallback local breve.
- **Web pública:** rama `gh-pages` sincronizada; GitHub Pages sirve `app.js?v=5` y `reading-engine.js?v=6` con `evaluarSintesis`.
- **Worker:** modelo primario `z-ai/glm-5.3:free` con fallbacks `google/gemma-4-31b-it:free` y `nvidia/nemotron-3.5-lightning:free` (el Nemotron Ultra free daba error 400). Versión `5b23e2df-...`.
- **E2E real:** `tests/e2e_web_publica.py` pasa con lectura del Worker 200 y feedback 200; detecta fallos reales de `/reading`.
- **Bot con audio real:** validado con Edge TTS + ffplay. Pipeline: carta 0 se genera durante el filler; cada carta siguiente y la síntesis se pre-generan mientras se narra la anterior. CTA solo en overlay visual. Se corrigieron cortes por `num_predict` bajo, puntuación doble, conectores colgantes y agencia explícita en síntesis.
- **Conexión real TikTok Live (2026-12-20):** con `TikTokLive 7.0.1` instalado, el bot conecta con la API de TikTok y `@thegriff96` devuelve `UserOfflineError` (no está transmitiendo). Se añadió manejo explícito de `UserOfflineError` / `UserNotFoundError` con mensajes claros y estado del overlay, en lugar de un error genérico. La conexión real queda pendiente de probar durante un directo activo.
- **P1 (2026-12-21):** README actualizado al flujo real; tests nuevos de contrato de síntesis del Worker (`tests/worker-synthesis-contract.test.mjs`), overlay progresivo (`tests/overlay-progressive.test.mjs`, `tests/test_live_tarot_bot_overlay.py`); corregida carrera en `overlay_live.html` (temporizador de `leyendo` ya no borra el texto en `fin`). Suites: Node 72/72, Python 22/22.
- **Pendiente siguiente:** probar conexión real durante un directo activo (requiere LIVE del usuario), revisar latencia restante del bot en vivo, analítica/UX/accesibilidad y `ADMIN_TOKEN` propio.
