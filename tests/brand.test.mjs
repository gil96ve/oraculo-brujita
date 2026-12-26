import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const archivosVisibles = [
  "README.md",
  "index.html",
  "overlay_live.html",
  "overlay_minimal.html",
  "apps/web/app.js",
  "apps/web/ai-client.js",
  "apps/web/ui-renderer.js",
  "services/worker/src/index.js",
  "assets/avatar-brujita.svg",
  "packages/tarot-core/contract.json",
];

test("la marca visible es Oráculo Sereno y no conserva La Brujita", async () => {
  for (const archivo of archivosVisibles) {
    const texto = await readFile(new URL(`../${archivo}`, import.meta.url), "utf8");
    assert.match(texto, /Oráculo Sereno/, `${archivo} debe incluir Oráculo Sereno`);
    assert.doesNotMatch(
      texto,
      /La Brujita|LA BRUJITA|la brujita|La Brujita del Oraculo/,
      `${archivo} conserva el nombre anterior`,
    );
  }
});

test("los prompts usan la identidad serena y prudente", async () => {
  const contrato = await readFile(new URL("../packages/tarot-core/contract.json", import.meta.url), "utf8");
  assert.match(contrato, /Eres el Oráculo Sereno en directo de TikTok/);
  assert.doesNotMatch(contrato, /Eres tarotista en directo/);
  assert.doesNotMatch(contrato, /Eres una tarotista de carne y hueso/);
});
