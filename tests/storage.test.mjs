import assert from "node:assert/strict";
import { test } from "node:test";

test("OpenRouter API keys are stored in session storage, not persistent local storage", async () => {
  const local = new Map();
  const session = new Map();
  local.set("tarot_apikey", "legacy-secret");
  local.set("tarot_last_code", "old-code");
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

  const { Storage } = await import("../storage.js?session-key-test");
  Storage.setApiKey("test-secret");
  Storage.setAccessToken("session-token");

  assert.equal(session.get("tarot_apikey"), "test-secret");
  assert.equal(session.get("tarot_access_token"), "session-token");
  assert.equal(local.get("tarot_apikey"), undefined);
  assert.equal(local.get("tarot_access_token"), undefined);
  assert.equal(local.get("tarot_last_code"), undefined);
});

test("storage migration tolerates browsers where storage access is blocked", async () => {
  globalThis.localStorage = {
    getItem() {
      throw new Error("storage blocked");
    },
    setItem() {
      throw new Error("storage blocked");
    },
    removeItem() {
      throw new Error("storage blocked");
    }
  };
  globalThis.sessionStorage = globalThis.localStorage;
  globalThis.window = undefined;

  await assert.doesNotReject(import("../storage.js?blocked-storage-test"));
});

test("malformed history data does not break new readings", async () => {
  const local = new Map([["tarot_history", "null"]]);
  globalThis.localStorage = {
    getItem: key => local.get(key) ?? null,
    setItem: (key, value) => local.set(key, String(value)),
    removeItem: key => local.delete(key)
  };
  globalThis.sessionStorage = globalThis.localStorage;
  globalThis.window = undefined;

  const { Storage } = await import("../storage.js?invalid-history-test");

  assert.deepEqual(Storage.getHistory(), []);
  assert.equal(Storage.addToHistory({ question: "¿Qué viene?" }), true);
});
