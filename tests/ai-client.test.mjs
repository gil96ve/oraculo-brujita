import assert from "node:assert/strict";
import { test } from "node:test";

import { AIClient } from "../ai-client.js";

test("Ollama timeout covers response-body parsing too", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, { signal }) => ({
    ok: true,
    json: () => new Promise((_resolve, reject) => {
      signal.addEventListener("abort", () => {
        const error = new Error("aborted");
        error.name = "AbortError";
        reject(error);
      }, { once: true });
    })
  });
  const client = new AIClient({
    provider: "ollama",
    model: "test-model",
    timeout: 25
  });

  try {
    const result = await Promise.race([
      client.ask("test").then(
        () => "resolved",
        error => error.message
      ),
      new Promise(resolve => setTimeout(() => resolve("hung"), 100))
    ]);

    assert.match(result, /^Timeout \(0\.025s\) esperando a Ollama$/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("secure provider sends the access token to the reading API", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      async json() {
        return { reading: "Lectura segura" };
      }
    };
  };
  const client = new AIClient({
    provider: "worker",
    baseURL: "https://access.example.test",
    apiKey: "session-token"
  });

  try {
    const reading = await client.ask("Pregunta y cartas");

    assert.equal(reading, "Lectura segura");
    assert.equal(calls[0].url, "https://access.example.test/reading");
    assert.equal(calls[0].options.headers.Authorization, "Bearer session-token");
    assert.equal(JSON.parse(calls[0].options.body).prompt, "Pregunta y cartas");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
