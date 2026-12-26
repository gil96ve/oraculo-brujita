# Servicio Worker

Contiene `src/index.js`, `schema.sql` y `wrangler.toml.example`.

`wrangler.toml` de la raíz apunta a `services/worker/src/index.js`. `worker/src/index.js` es solo un wrapper de compatibilidad para tests y consumidores existentes.

`POST /reading` de pagos requiere el binding D1 `DB`: `reading_claims` hace atómico el claim antes de llamar al proveedor y se libera si la generación falla. Sin D1 responde `503`; el modo demo no usa este flujo.

Verificación: `node --test tests/access-worker.test.mjs` y `npx wrangler deploy --dry-run` (sin publicar).

Antes de habilitar pagos en producción hay que aplicar el schema D1 y definir recuperación de claims interrumpidos; si el proceso muere con un claim activo, el consumo falla cerrado hasta limpieza manual.
