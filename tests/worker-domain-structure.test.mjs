import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("el Worker vive en services/worker y conserva su interfaz pública", async () => {
  const service = await import("../services/worker/src/index.js");
  const compat = await import("../worker/src/index.js");

  assert.equal(compat.handleRequest, service.handleRequest);
  assert.equal(compat.default.fetch, service.handleRequest);
});

test("la configuración y el esquema usan el dominio del Worker", async () => {
  const config = await readFile(new URL("../wrangler.toml", import.meta.url), "utf8");
  const schema = await readFile(new URL("../services/worker/schema.sql", import.meta.url), "utf8");

  assert.match(config, /main = "services\/worker\/src\/index\.js"/);
  assert.match(schema, /clientes_pagos/);
  assert.match(schema, /reading_claims/);
});
