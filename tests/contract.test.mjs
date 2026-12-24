import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

async function sourceContract() {
  return JSON.parse(await readFile(new URL("../packages/tarot-core/contract.json", import.meta.url), "utf8"));
}

test("el contrato único contiene mazo, spreads, reglas y prompts", async () => {
  const contract = await sourceContract();
  const generated = await import("../packages/tarot-core/contract.js");

  assert.equal(contract.version, 1);
  assert.equal(contract.deck.length, 78);
  assert.equal(new Set(contract.deck.map(card => card.nombre)).size, 78);
  assert.equal(contract.spreads.cruz_celta.positions.length, 10);
  assert.equal(contract.spreads.live_3.positions.length, 3);
  assert.ok(contract.reading.rules.length > 0);
  for (const key of ["webSystem", "webUser", "liveReading", "liveCard", "liveSynthesis"]) {
    assert.equal(typeof contract.prompts[key], "string", key);
  }
  assert.deepEqual(generated.CONTRACT, contract);
  assert.equal(generated.renderPrompt("Hola {{nombre}}", { nombre: "Luna" }), "Hola Luna");
});

test("los motores JS consumen el mazo y las posiciones del contrato", async () => {
  const contract = await sourceContract();
  const tarot = await import("../packages/tarot-core/tarot-engine.js");
  const reading = await import("../packages/tarot-core/reading-engine.js");

  assert.equal(tarot.MAZO_COMPLETO.length, contract.deck.length);
  assert.deepEqual(tarot.POSICIONES_CRUZ_CELTA, contract.spreads.cruz_celta.positions.map(position => position.label));
  assert.deepEqual(reading.POSICIONES.map(position => position.nombre), contract.spreads.cruz_celta.positions.map(position => position.name));
  assert.deepEqual(reading.PARES, contract.spreads.cruz_celta.pairs);
});

test("el prompt del sistema deriva las posiciones del spread", async () => {
  const contract = await sourceContract();
  const generated = await import("../packages/tarot-core/contract.js");

  assert.match(contract.prompts.webSystem, /\{\{posiciones\}\}/);
  assert.doesNotMatch(contract.prompts.webSystem, /1\. El Presente \(situación central\)/);
  assert.match(generated.WEB_SYSTEM_PROMPT, /1\. El Presente/);
  assert.match(generated.WEB_SYSTEM_PROMPT, /10\. Desenlace/);
});
