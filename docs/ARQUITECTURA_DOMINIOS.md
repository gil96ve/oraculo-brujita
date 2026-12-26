# Arquitectura por dominios

Estado: 2026-12-24 — primer lote de reorganización, sin commit ni despliegue.

| Dominio | Ubicación actual | Compatibilidad | Siguiente paso |
|---|---|---|---|
| Núcleo de tarot | `packages/tarot-core/` | `tarot-engine.js`, `reading-engine.js` y `memory-engine.js` en raíz re-exportan el núcleo. | Centralizar también los contratos Python cuando se migre el bot. |
| Web | `apps/web/` | `app.js`, `ai-client.js`, `ui-renderer.js` y `tarot-card-images.js` en raíz conservan imports. `storage.js` permanece en raíz por sus tests de aislamiento. | Mover `storage.js` con wrappers que preserven query strings y probar GitHub Pages. |
| Worker | `services/worker/` | `worker/src/index.js` re-exporta `handleRequest` y `default`; `wrangler.toml` apunta al servicio. | Vincular D1 y aplicar `reading_claims` para el consumo atómico de pagos; probar dry-run antes de publicar. |
| Bot TikTok | Pendiente: `apps/bot/` | `live_tarot_bot.py`, overlay y scripts permanecen en raíz; `apps/bot/simulator.py` ya simula offline. | Migrar con tests de `__file__`, `.env`, overlay, audio y `iniciar_live.ps1`; piloto real solo con proveedor autorizado. |
| Contenido/clips | Pendiente: `packages/content/` | `contenido_clips.py` permanece en raíz. | Migrar imports de bot y scripts de prueba junto con el bot. |

## Reglas de la migración

- No eliminar wrappers hasta que todos los consumidores use las rutas de dominio.
- No commitear, publicar ni desplegar como parte de esta restructuración.
- Al publicar GitHub Pages incluir `apps/`, `packages/`, `storage.js`, assets y los wrappers raíz necesarios.
- No leer ni commitear `.env`, `CODIGOS_ACCESO.txt`, tokens o configuración de OBS/TikTok.

## Fuente de verdad y PC limitada

`packages/tarot-core/contract.json` contiene mazo, spreads, posiciones, reglas y prompts. `contract.js` se genera con `python scripts/generate_contract.py`; `--check` detecta desincronización. Web y Worker usan `WEB_SYSTEM_PROMPT`, y Python deriva los roles del bot desde las posiciones de `live_3`.

El stack inicial para una PC limitada está documentado en `docs/PC_LIMITADA.md`: web estática + Worker/KV, bot Python local con fallback remoto y overlay HTML + OBS.
