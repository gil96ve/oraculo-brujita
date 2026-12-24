# Servicio Worker

Contiene `src/index.js`, `schema.sql` y `wrangler.toml.example`.

`wrangler.toml` de la raíz apunta a `services/worker/src/index.js`. `worker/src/index.js` es solo un wrapper de compatibilidad para tests y consumidores existentes.

Pendiente: hacer atómico el consumo de códigos y verificar un despliegue dry-run antes de publicar.
