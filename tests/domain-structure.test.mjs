import assert from "node:assert/strict";
import { test } from "node:test";

test("el núcleo de tarot está en packages/tarot-core y conserva compatibilidad", async () => {
  const core = await import("../packages/tarot-core/tarot-engine.js");
  const compat = await import("../tarot-engine.js");

  assert.equal(core.TOTAL_CARTAS, 78);
  assert.equal(compat.extraerTiradaCruzCelta, core.extraerTiradaCruzCelta);
});

test("lectura y memoria comparten el núcleo sin duplicar contratos", async () => {
  const readingCore = await import("../packages/tarot-core/reading-engine.js");
  const memoryCore = await import("../packages/tarot-core/memory-engine.js");
  const readingCompat = await import("../reading-engine.js");
  const memoryCompat = await import("../memory-engine.js");

  assert.equal(readingCompat.construirPromptLectura, readingCore.construirPromptLectura);
  assert.equal(memoryCompat.humanizarTexto, memoryCore.humanizarTexto);
});
