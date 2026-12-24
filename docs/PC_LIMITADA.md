# Stack para una PC limitada

La reorganización se hace por dominios y con una sola fuente de verdad: `packages/tarot-core/contract.json`.

## Objetivos

1. **Bot de TikTok:** `apps/bot/` cuando se migre; por ahora `live_tarot_bot.py` consume el contrato desde la raíz.
2. **Web de lectura:** `apps/web/` con compatibilidad mediante wrappers en la raíz.

## Stack inicial recomendado

- Web estática + Cloudflare Worker/KV; D1 solo cuando haga falta persistencia relacional.
- Bot local Python con un modelo pequeño (Ollama) y fallback remoto configurado por variables de entorno.
- Overlay HTML + OBS, sin 3D ni renderizado pesado.
- FFmpeg únicamente para recortar o preparar clips.
- Remotion/HyperFrames como opciones posteriores, no como requisito inicial.

## Orden de trabajo

1. Mantener mazo, posiciones y prompts en el contrato; regenerar `contract.js` con `python scripts/generate_contract.py`.
2. Verificar web y Worker con las pruebas de estructura y `wrangler deploy --dry-run` (sin publicar).
3. Migrar el bot a `apps/bot/` conservando tests de rutas, overlay, audio y `.env` sin leer secretos.
4. Migrar clips a `packages/content/` solo cuando el bot y sus imports estén listos.
5. Añadir edición de clips o video programático después de validar los dos objetivos principales.

## Límites

No leer, mostrar ni commitear `.env`, `CODIGOS_ACCESO.txt`, tokens o configuración de OBS/TikTok. No desplegar ni ejecutar un live real como parte de esta reorganización.
