import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("el entrypoint web no retrasa la inicialización con top-level await", async () => {
  const wrapper = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(wrapper, /import "\.\/apps\/web\/app\.js";/);
  assert.doesNotMatch(wrapper, /\bawait\s+import/);
  assert.match(html, /<script type="module" src="apps\/web\/app\.js\?v=5"><\/script>/);
});
