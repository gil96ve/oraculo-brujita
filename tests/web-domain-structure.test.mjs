import assert from "node:assert/strict";
import { test } from "node:test";

const local = new Map();
const session = new Map();
globalThis.localStorage = {
  getItem: key => local.get(key) ?? null,
  setItem: (key, value) => local.set(key, String(value)),
  removeItem: key => local.delete(key)
};
globalThis.sessionStorage = {
  getItem: key => session.get(key) ?? null,
  setItem: (key, value) => session.set(key, String(value)),
  removeItem: key => session.delete(key)
};
globalThis.window = undefined;

test("AI client, UI y cartas viven en apps/web con compatibilidad", async () => {
  const aiCore = await import("../apps/web/ai-client.js");
  const aiCompat = await import("../ai-client.js");
  const uiCore = await import("../apps/web/ui-renderer.js");
  const uiCompat = await import("../ui-renderer.js");
  const cardsCore = await import("../apps/web/tarot-card-images.js");
  const cardsCompat = await import("../tarot-card-images.js");

  assert.equal(aiCompat.AIClient, aiCore.AIClient);
  assert.equal(uiCompat.renderWitchReading, uiCore.renderWitchReading);
  assert.equal(cardsCompat.getCardImageSVG, cardsCore.getCardImageSVG);
});
