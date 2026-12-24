# Dominio web

Contiene el orquestador `app.js`, el cliente IA, el renderizador y los recursos de cartas.

`index.html` y `storage.js` permanecen en la raíz durante esta fase. Los wrappers raíz conservan las importaciones existentes. Al migrar `storage.js`, hay que preservar los query strings usados por `tests/storage.test.mjs`.
