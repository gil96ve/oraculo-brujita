import assert from "node:assert/strict";
import { test } from "node:test";

import { handleRequest } from "../worker/src/index.js";

function createKV() {
  const values = new Map();
  return {
    async get(key) {
      return values.get(key) ?? null;
    },
    async put(key, value) {
      values.set(key, value);
    },
    async delete(key) {
      values.delete(key);
    }
  };
}

function createEnv() {
  return {
    ACCESS_CODES: createKV(),
    ADMIN_TOKEN: "admin-secret",
    ACCESS_TOKEN_SECRET: "a-long-random-secret-for-tests",
    OPENROUTER_API_KEY: "provider-secret",
    OPENROUTER_MODEL: "test/model",
    ALLOWED_ORIGIN: "https://site.example.test"
  };
}

test("admin-issued codes unlock only server-backed readings and can be revoked", async () => {
  const env = createEnv();
  const adminHeaders = {
    Origin: "https://site.example.test",
    Authorization: "Bearer admin-secret"
  };
  const issued = await handleRequest(new Request("https://api.example.test/admin/codes", {
    method: "POST",
    headers: adminHeaders
  }), env);
  assert.equal(issued.status, 201);
  const { code } = await issued.json();
  assert.match(code, /^ORACULO-[A-F0-9]{32}$/);

  const validated = await handleRequest(new Request("https://api.example.test/validate", {
    method: "POST",
    headers: {
      Origin: "https://site.example.test",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ code })
  }), env);
  assert.equal(validated.status, 200);
  const { token } = await validated.json();

  const denied = await handleRequest(new Request("https://api.example.test/reading", {
    method: "POST",
    headers: {
      Origin: "https://site.example.test",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ prompt: "lectura" })
  }), env);
  assert.equal(denied.status, 401);

  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    return {
      ok: true,
      async json() {
        return { choices: [{ message: { content: "Lectura del servidor" } }] };
      }
    };
  };
  try {
    const reading = await handleRequest(new Request("https://api.example.test/reading", {
      method: "POST",
      headers: {
        Origin: "https://site.example.test",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ prompt: "Pregunta y cartas" })
    }), env);
    assert.equal(reading.status, 200);
    assert.deepEqual(await reading.json(), { reading: "Lectura del servidor" });
    assert.equal(requests[0].url, "https://openrouter.ai/api/v1/chat/completions");
    assert.equal(requests[0].options.headers.Authorization, "Bearer provider-secret");

    const revoked = await handleRequest(new Request("https://api.example.test/admin/revoke", {
      method: "POST",
      headers: {
        ...adminHeaders,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ code })
    }), env);
    assert.equal(revoked.status, 200);

    const afterRevoke = await handleRequest(new Request("https://api.example.test/reading", {
      method: "POST",
      headers: {
        Origin: "https://site.example.test",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ prompt: "Pregunta y cartas" })
    }), env);
    assert.equal(afterRevoke.status, 401);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("worker rejects requests from unconfigured website origins", async () => {
  const response = await handleRequest(new Request("https://api.example.test/validate", {
    method: "POST",
    headers: {
      Origin: "https://attacker.example.test",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ code: "ORACULO-INVALIDO" })
  }), createEnv());

  assert.equal(response.status, 403);
});

test("worker rejects unauthenticated reading requests", async () => {
  const env = createEnv();
  const response = await handleRequest(new Request("https://api.example.test/reading", {
    method: "POST",
    headers: {
      Origin: "https://site.example.test",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ prompt: "sin token" })
  }), env);

  assert.equal(response.status, 401);
});

test("worker reports malformed JSON as a client error", async () => {
  const response = await handleRequest(new Request("https://api.example.test/validate", {
    method: "POST",
    headers: {
      Origin: "https://site.example.test",
      "Content-Type": "application/json"
    },
    body: "{"
  }), createEnv());

  assert.equal(response.status, 400);
});
