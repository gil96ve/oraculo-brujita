# Stack para una PC limitada

La reorganización se hace por dominios y con una sola fuente de verdad: `packages/tarot-core/contract.json`.

## Objetivos

1. **Bot de TikTok:** `apps/bot/` cuando se migre; por ahora `live_tarot_bot.py` consume el contrato desde la raíz.
2. **Web de lectura:** `apps/web/` con compatibilidad mediante wrappers en la raíz.

Decisiones del MVP: demo gratuita primero; piloto TikTok con proveedor gestionado/autorizado; plan híbrido con Ollama y OBS opcionales según disponibilidad. El simulador offline está en `apps/bot/simulator.py`.

## Stack inicial recomendado

- Web estática + Cloudflare Worker/KV; D1 para el claim atómico de pagos y persistencia relacional cuando haga falta. La demo no requiere D1.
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

## Piloto TikTok autorizado — preparación, no ejecución

Estado: bloqueado hasta definir un proveedor gestionado y recibir autorización explícita. No usar TikTokLive como base del piloto real; esta restricción aplica a la conexión con una cuenta real, mientras `TikTokLive` en `requirements.txt` permanece solo como dependencia instalada para el modo local/pruebas y no se conectará sin autorización explícita. Hay un adaptador de evaluación offline en `apps/bot/bettertok_simulator.py`; soporta el subconjunto documentado `comment`/`gift` en envelope `type` + `data`, pero no valida todos los eventos ni autoriza la conexión.

1. Seleccionar un proveedor que documente soporte para TikTok Live, términos, privacidad y coste.
2. Confirmar autorización del titular de la cuenta; guardar credenciales solo en un gestor de secretos aprobado, nunca en el repo ni en el chat.
3. Antes de cobrar: configurar D1, aplicar `reading_claims` y resolver la recuperación de claims interrumpidos.
4. Integrar el proveedor con `packages/tarot-core/contract.json`; reutilizar las pruebas del simulador y no tocar configuraciones ajenas de OBS/TikTok.
5. Hacer un piloto controlado con cuenta autorizada y audiencia limitada, registrando eventos sin secretos y con criterio de parada ante errores o solicitud de detener.

Evidencia previa requerida: `node --test`, `python -m unittest discover -s tests -p 'test_*.py'`, el simulador offline y `npx wrangler deploy --dry-run`. La conexión real requiere una autorización posterior y específica.

## Límites

No leer, mostrar ni commitear `.env`, `CODIGOS_ACCESO.txt`, tokens o configuración de OBS/TikTok. No desplegar ni ejecutar un live real como parte de esta reorganización.
