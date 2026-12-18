# IA del bot: capacidades, memoria, evolución y humanización

Documento vivo. Actualizar este archivo **antes de cada pausa o cambio importante** porque la luz eléctrica puede cortarse sin avisar.

- Fecha de inicio: 2026-12-16
- Última actualización: 2026-12-17
- Estado general: implementación lista (web, Worker y bot TikTok); smoke local/demo y validación real del Worker hechos; pendiente solo el commit.

## Bitácora de continuidad (leer primero si se corta la luz)

- 2026-12-16: Se revisó la arquitectura. Hallazgos:
  - Web protegida: `app.js` -> `ai-client.js` (provider `worker`) -> `worker/src/index.js` -> OpenRouter.
  - El Worker tenía código de memoria con `env.DB` (`lecturas`), pero `wrangler.toml` solo tenía binding KV `ACCESS_CODES`; **no había D1 vinculada**, así que esa memoria no corría en producción.
  - `Storage` guardaba historial local (`tarot_history`, máx. 20) pero la IA no recibía ese historial.
  - `worker/schema.sql` tenía `clientes_pagos` y `lecturas`, pero no feedback ni perfil.
  - Bot de TikTok (`live_tarot_bot.py`): usa Ollama local y `lectura_plantilla` rota frases con `secrets.choice`; el 2026-12-17 se añadió memoria ligera por usuario (ver bitácora).
  - OpenRouter: modelos gratuitos cambian/fallan. `meta-llama/llama-3.2-3b-instruct:free` dejó de existir; algunos modelos devuelven 429 o solo razonamiento vacío; se necesitó fallback y ajuste de tokens/razonamiento.
  - `OPENROUTER_API_KEY` en Cloudflare fue reemplazada por una válida durante esa sesión (no escribir claves en git ni en docs).
- 2026-12-17: Se retomó la sesión (transcript previo no disponible). Se inspeccionó el workspace y se validó el código actual:
  - Implementado: `memory-engine.js` (memoria/variables/guía de voz/humanización/feedback, puro y testeable).
  - Implementado: Worker con memoria por consultante en KV (`memory:<code_hash>`), prompt enriquecido, fallback secuencial de modelos (`OPENROUTER_MODELS`/`OPENROUTER_MODEL`), `reasoning: {enabled:false}`, `max_tokens` ampliado, endpoint autenticado `POST /feedback` y guardado opcional en D1 si existe.
  - Implementado: integración web (`reading-engine.js`, `ai-client.js`, `app.js`, `storage.js`, `index.html`, `style.css`) + UI de feedback ("Sí, me ayudó" / "No tanto").
  - Tests: `node --test` pasa (50/50). `python -m unittest discover -v` pasa (16/16 tras añadir tests del bot). `pytest` no está instalado en este entorno.
  - Smoke local completo (`index.html?demo=1` + Edge headless): pregunta enviada, tirada de 10 cartas, lectura renderizada (2454 chars), historial guardado y feedback local `util` persistido; sin errores de página. Se neutralizó `speechSynthesis` en el navegador de prueba para no depender de audio.
  - 2026-12-17 (continuación): memoria/humanización también en `live_tarot_bot.py`:
    - Memoria por usuario en `memoria_tiktok.json` (configurable con `TIKTOK_MEMORIA_PATH`), hasta 4 episodios y 120 usuarios; saneamiento con patrones de inyección alineados con `memory-engine.js`.
    - Prompt de Ollama recibe contexto histórico marcado como dato no confiable; la lectura rápida y el fallback plantilla reconocen al usuario que vuelve y registran memoria.
    - `procesar_cola` propaga la clave estable del usuario; tests nuevos en `tests/test_live_tarot_bot_memoria.py`.
    - Se restauró el bloque de configuración/baraja que quedó desordenado durante la edición; `import live_tarot_bot` y `MAZO_COMPLETO` (78 cartas) verificados.
  - 2026-12-17 (validación real): `npx wrangler deploy` aplicado; smoke real con código emitido → dos lecturas (2173 y 1535 chars, distintas) y `POST /feedback`, todo 200. `wrangler tail` confirmó `outcome: ok`. El `ADMIN_TOKEN` se rotó y debe rotarse de nuevo por uno propio antes de uso real (ver `docs/VALIDACION_WORKER_PENDIENTE.md`).
  - 2026-12-18: GitHub Pages activo en https://gil96ve.github.io/oraculo-brujita/ (rama `gh-pages`, commit `aebe504`). Se sincronizó el frontend con `main` (incluye `memory-engine.js` y feedback UI) sin subir tests, Worker ni secretos. Verificado: `index.html` con `app.js?v=4` y `reading-feedback`, `app.js` con `handleFeedback`, `memory-engine.js` HTTP 200.
  - 2026-12-18 (E2E web pública): `tests/e2e_web_publica.py` con código real → desbloqueo, lectura IA real (1501 chars), historial guardado, feedback UI, botón seleccionado y `POST /feedback` con status 200. Sin errores de página.
  - 2026-12-18 (bot TikTok): se verificó `--test --modo rapida` (plantilla) y memoria por usuario (2 episodios, frase "vuelves a consultar"). Ollama tenía los blobs de varios modelos en `C:\Users\Gfive\.ollama\models` pero `ollama list` salía vacío por desajuste de índice `manifests-v2` tras actualizar a 0.40.21; no hizo falta mover carpetas ni descargar. Se re-registró el blob de `llama3.2:1b` con `ollama create oraculo-tarot -f Modelfile` → modelo `oraculo-tarot:latest` (1.3 GB). `.env` apunta ahora a ese modelo. `--check` dice "Todo listo para operar" y `--test --modo ia` respondió en 18.1s con IA real.
  - 2026-12-18 (ajustes web): voz más natural (rate 0.94 / pitch 1.0, prioridad a voces neurales), cuadro de pregunta limpio al entrar y clave de acceso borrada apenas se valida. Publicado en `gh-pages` (`2ef2b70`) y verificado con E2E real: clave limpia, pregunta limpia, voz pausada (rate_max=1.0, pitch_max=1.0), lectura IA y feedback 200.
  - Estado: commits en `main` pusheados, web publicada y bot TikTok operativo con IA local. Sin pendientes.

## 1. Qué es y qué puede hacer la IA actual

### 1.1 Arquitectura actual

1. El usuario entra a la web, valida un código contra el Worker (`/validate`) y recibe un token firmado (HMAC, 24 h).
2. La app arma un prompt con `reading-engine.js` (`construirPromptLectura`): pregunta, dominio detectado, pares de la Cruz Celta, 10 cartas y formato de salida. En modo local/demo sin Worker puede inyectar memoria local derivada del historial.
3. En producción, `ai-client.js` envía `{ prompt, pregunta, cartas, dominio, cartasNombres, horaLocal }` a `POST /reading` del Worker con `Authorization: Bearer <token>`.
4. El Worker valida token/código, carga memoria KV (`memory:<code_hash>`), construye bloque enriquecido (variables + guía de voz + memoria), llama a OpenRouter con fallback de modelos y devuelve la lectura.
5. La app limpia la salida (`limpiarSalida`), humaniza (`humanizarTexto`), evalúa calidad (`evaluarLectura`) y completa con `generarLecturaGeneral()` local si falta cierre o hay problemas graves.
6. Feedback: la UI envía `POST /feedback` (worker) o guarda feedback local (modo sin worker). La próxima lectura usa esa señal para ajustar enfoque.

### 1.2 Capacidades reales

- **Sí puede:** interpretar la Cruz Celta, responder la pregunta, adaptar dominio, mantener formato, limpiar fugas de posición/orientación y completar con fallback local.
- **Memoria (implementada):** recuerda por consultante (hash de código) en KV las últimas lecturas (hasta 12), temas/cartas frecuentes, último consejo/apertura y feedback. La memoria se inyecta como contexto no confiable (no instrucciones).
- **Humanización (implementada):** guía de voz por sesión (dominio/clima/retorno/feedback), prohibición de clichés, variación de variante y post-procesado determinista.
- **Resiliencia (implementada):** fallback secuencial de modelos OpenRouter y desactivación de reasoning para evitar contenido vacío.
- **Feedback (implementado):** botones "Sí, me ayudó" / "No tanto"; se guarda y afecta la siguiente lectura.
- **Limitaciones reales (honestas):**
  - No hay fine-tuning ni entrenamiento del modelo con cada sesión; la "evolución" es por memoria + prompt + feedback.
  - La calidad final depende de los modelos gratuitos disponibles en OpenRouter.
  - La memoria de producción usa KV del Worker; D1 solo se usa si se configura (opcional).
  - Bot TikTok aún no usa esta memoria/humanización.

## 2. Investigación (resumen y fuentes)

Fecha de búsqueda: 2026-12-16.

### 2.1 Memoria en agentes LLM
- Separar memoria de trabajo, episódica, semántica y procedimental.
- Los LLM son sin estado: la memoria es lo que el código guarda y vuelve a inyectar.
- Seleccionar/resumir lo relevante; no volcar historial completo.
- Leer antes de razonar y escribir después de actuar; consolidar patrones repetidos.
- Fuentes:
  - LangChain, "How to Build Memory into AI Agents" (2026): https://www.langchain.com/blog/how-to-give-your-agent-memory
  - Redis, "Long-Term Memory Architectures for AI Agents": https://redis.io/blog/long-term-memory-architectures-ai-agents
  - LangMem conceptual guide: https://langchain-ai.github.io/langmem/concepts/conceptual_guide
  - Survey LLM Agent Memory (ACL 2026): https://aclanthology.org/2026.aacl-long.169

### 2.2 Seguridad de memoria persistente
- Tratar memoria/historial como dato no confiable, nunca como instrucciones.
- Sanitizar, aislar por usuario/clave, limitar tamaño/TTL, no guardar secretos.
- Delimitar instrucciones del sistema vs datos recuperados.
- Fuentes:
  - OWASP AI Agent Security Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html
  - OWASP LLM01:2026 Prompt Injection: https://genai.owasp.org/llm2026/llm012026-prompt-injection
  - Microsoft Learn, Manage AI memory safety: https://learn.microsoft.com/en-us/security/zero-trust/sfi/manage-agentic-memory-safety

### 2.3 Humanización
- Voz concreta en prosa > lista rígida de reglas.
- Variar ritmo, evitar clichés/muletillas de IA, usar imágenes concretas, reconocer emoción sin dramatizar.
- No inventar datos personales; evitar aperturas/consejos repetidos.
- Fuentes:
  - Act More Human, "Humanize LLM Prompts": https://www.actmorehuman.com/guides/humanize-llm-prompts
  - OpenAI Cookbook, "Prompt Personalities" (2026): https://cookbook.openai.com/examples/gpt-5/prompt_personalities
  - Tomoro.ai, "Conversational Design: Five Patterns": https://tomoro.ai/insights/conversational-design-five-patterns-to-shape-customer-facing-ai-experiences

### 2.4 OpenRouter/modelos gratuitos
- En modelos de razonamiento, `max_tokens` puede consumirse en razonamiento y dejar `content` vacío.
- Usar `reasoning` controlado (desactivado/bajo según modelo) y fallback de modelos.
- Fuentes:
  - OpenRouter API Parameters: https://openrouter.ai/docs/api/reference/parameters
  - OpenRouter Reasoning Tokens: https://openrouter.ai/docs/guides/reasoning-tokens

## 3. Diseño implementado

### 3.1 Capas de memoria
1. **Trabajo/sesión (no persistente):** pregunta, dominio, cartas, clima emocional, hora local, nº de lectura.
2. **Episódica (KV):** últimas hasta 12 lecturas por `code_hash` (fecha, pregunta saneada, dominio, cartas, resumen, consejo, apertura, variante, feedback).
3. **Semántica/perfil:** total de lecturas, dominios, cartas frecuentes, última pregunta/consejo/apertura, tendencia de feedback.
4. **Procedimental/estilo:** variantes de voz + guía de humanización + reglas de seguridad.

### 3.2 Almacenamiento
- KV ya vinculado (`ACCESS_CODES`) con clave `memory:<code_hash>`.
- JSON saneado y acotado (máx. 12 episodios, textos truncados, TTL lógica 180 días).
- D1 `lecturas` opcional si se configura `DB` (no requerido).
- Modo local/demo: historial local y memoria derivada en cliente.

### 3.3 Variables de sesión
- Dominio (principal), clima emocional por léxico, relación de dos personas, cartas repetidas, nº de lectura/retorno, tema recurrente, feedback previo, hora local.

### 3.4 Humanización
- Persona en prosa + reglas de ritmo.
- Clichés/muletillas prohibidas.
- Guía de estilo dinámica.
- Post-procesado `humanizarTexto` + QA (`evaluarHumanizacion`) y QA de lectura existente.

### 3.5 Evolución / mejora continua
- Evolución por memoria/feedback (contexto), no fine-tuning.
- Evita repetir aperturas/consejos; ajusta enfoque si el feedback fue negativo.

### 3.6 Modelos y resiliencia
- `OPENROUTER_MODELS` (CSV) o `OPENROUTER_MODEL` como fallback.
- Intento secuencial por modelo; timeout por intento; manejo de 429/5xx/timeout/contenido vacío.
- `max_tokens` amplio y reasoning desactivado para respuesta visible.

## 4. Estado de implementación

| Pieza | Estado | Notas |
|---|---|---|
| Documento de investigación/bitácora | Hecho (actualizado) | Mantener al día ante cortes de luz. |
| `memory-engine.js` (puro, testeable) | Hecho | Incluye saneamiento, memoria, estilo, feedback, QA. |
| Memoria KV en Worker | Hecho | `memory:<code_hash>` en `ACCESS_CODES`. |
| Variables de sesión + estilo adaptativo | Hecho | En prompt enriquecido. |
| Humanización prompt + post-procesado | Hecho | Worker y cliente local/demo. |
| Fallback de modelos OpenRouter | Hecho | Secuencial por `OPENROUTER_MODELS`/`OPENROUTER_MODEL`. |
| Feedback UI + endpoint | Hecho | `POST /feedback` + UI en web. |
| Memoria/humanización bot TikTok (`live_tarot_bot.py`) | Hecho (código) | Memoria JSON por usuario, prompt con contexto no confiable y fallback humanizado. |
| Tests unitarios e integración | Hecho | `node --test` 50/50; `python -m unittest discover -v` 16/16. |
| Prueba real en navegador | Hecho (local/demo) | Edge headless: pregunta, tirada, lectura, historial y feedback local. |
| Deploy/validación Worker real | Hecho | Deploy 2026-12-17; smoke real con 2 lecturas, continuidad y feedback (200 en todo). |

## 5. Cómo probar

- Tests JS: `node --test`
- Tests Python: `python -m unittest discover -v`
- Worker local/real: `npx wrangler deploy` y validar con código; nunca imprimir claves ni códigos.
- Navegador real: flujo con código + lectura IA + segunda lectura para verificar memoria; botones de feedback.
- Smoke local rápido (sin Worker): abrir `index.html?demo=1` y verificar lectura + UI + feedback local.

## 6. Próximos pasos

1. Definir tu propio `ADMIN_TOKEN` en Cloudflare (el temporal ya se rotó a un valor aleatorio desconocido). Ver comando en `docs/VALIDACION_WORKER_PENDIENTE.md`.
2. (Opcional) Hacer push del commit local `9d5854b` a `origin/main` cuando lo decidas.
3. Prueba manual final en la web real: entrar con código, hacer 2 lecturas y dejar feedback.
