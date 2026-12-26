import assert from "node:assert/strict";
import { test } from "node:test";

import { handleRequest } from "../worker/src/index.js";
import { createFakeD1 } from "./helpers/fake-d1.mjs";

function createKV() {
  const values = new Map();
  return {
    values,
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
    DB: createFakeD1(),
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

async function unlockTestSession(env) {
  const adminHeaders = {
    Origin: "https://site.example.test",
    Authorization: "Bearer admin-secret"
  };
  const issued = await handleRequest(new Request("https://api.example.test/admin/codes", {
    method: "POST",
    headers: adminHeaders
  }), env);
  const { code } = await issued.json();
  const validated = await handleRequest(new Request("https://api.example.test/validate", {
    method: "POST",
    headers: { Origin: "https://site.example.test", "Content-Type": "application/json" },
    body: JSON.stringify({ code })
  }), env);
  const { token } = await validated.json();
  return { code, token };
}

async function unlockTestToken(env) {
  return (await unlockTestSession(env)).token;
}

function mockUpstream(handler) {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, options) => {
    const body = JSON.parse(options.body);
    requests.push({ url, options, body });
    return handler(body, requests.length);
  };
  return { requests, restore: () => { globalThis.fetch = originalFetch; } };
}

test("una consulta por pago consume el código y conserva el feedback", async () => {
  const env = createEnv();
  const { code, token } = await unlockTestSession(env);
  const mock = mockUpstream(() => ({
    ok: true,
    async json() {
      return { choices: [{ message: { content: "Lectura única" } }] };
    }
  }));
  const headers = {
    Origin: "https://site.example.test",
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };
  const reading = () => handleRequest(new Request("https://api.example.test/reading", {
    method: "POST",
    headers,
    body: JSON.stringify({ prompt: "Pregunta de prueba" })
  }), env);
  const validate = () => handleRequest(new Request("https://api.example.test/validate", {
    method: "POST",
    headers: { Origin: "https://site.example.test", "Content-Type": "application/json" },
    body: JSON.stringify({ code })
  }), env);

  try {
    const primera = await reading();
    assert.equal(primera.status, 200);
    const segunda = await reading();
    assert.equal(segunda.status, 401);
    const revalidacion = await validate();
    assert.equal(revalidacion.status, 401);
    const feedback = await handleRequest(new Request("https://api.example.test/feedback", {
      method: "POST",
      headers,
      body: JSON.stringify({ util: true })
    }), env);
    assert.equal(feedback.status, 200);
    assert.equal(mock.requests.length, 1);
  } finally {
    mock.restore();
  }
});

test("worker guarda memoria por consultante y bloquea una segunda lectura", async () => {
  const env = createEnv();
  const token = await unlockTestToken(env);
  const mock = mockUpstream((body, n) => ({
    ok: true,
    async json() {
      return { choices: [{ message: { content: n === 1
        ? "### Diagnóstico Central\nLa Torre rompe lo viejo.\n\n### Lectura General\nSí te conviene cambiar de trabajo. Consejo: Haz una lista de gastos esta semana."
        : "### Lectura General\nSegunda lectura con otro ángulo para tu trabajo." } }] };
    }
  }));
  const headers = {
    Origin: "https://site.example.test",
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };
  try {
    const primera = await handleRequest(new Request("https://api.example.test/reading", {
      method: "POST",
      headers,
      body: JSON.stringify({
        prompt: "Pregunta: ¿Me conviene cambiar de trabajo?",
        pregunta: "¿Me conviene cambiar de trabajo?",
        dominio: "trabajo",
        cartasNombres: ["La Torre", "El Sol"],
        horaLocal: "10:30"
      })
    }), env);
    assert.equal(primera.status, 200);
    assert.match((await primera.json()).reading, /Sí te conviene cambiar de trabajo/);

    const memoriaKey = [...env.ACCESS_CODES.values.keys()].find(k => k.startsWith("memory:"));
    assert.ok(memoriaKey, "debe guardar la memoria en KV");
    const memoria = JSON.parse(env.ACCESS_CODES.values.get(memoriaKey));
    assert.equal(memoria.profile.totalLecturas, 1);
    assert.equal(memoria.episodes[0].pregunta, "¿Me conviene cambiar de trabajo?");
    assert.equal(memoria.episodes[0].cartas[0], "La Torre");
    assert.match(memoria.episodes[0].consejo, /Haz una lista de gastos/);

    const segunda = await handleRequest(new Request("https://api.example.test/reading", {
      method: "POST",
      headers,
      body: JSON.stringify({
        prompt: "Pregunta: ¿Y si espero un mes más?",
        pregunta: "¿Y si espero un mes más?",
        dominio: "trabajo",
        cartasNombres: ["La Torre", "La Luna"],
        horaLocal: "10:35"
      })
    }), env);
    assert.equal(segunda.status, 401);

    assert.equal(mock.requests.length, 1);
  } finally {
    mock.restore();
  }
});

test("worker usa modelos de respaldo si el primero falla o devuelve contenido vacío", async () => {
  const env = createEnv();
  env.OPENROUTER_MODELS = "modelo-a,modelo-b,modelo-c";
  const token = await unlockTestToken(env);
  const mock = mockUpstream((body, n) => {
    if (n === 1) {
      return { ok: false, status: 429, async json() { return { error: { message: "rate limit" } }; } };
    }
    if (n === 2) {
      return { ok: true, async json() { return { choices: [{ message: { content: "   " } }] }; } };
    }
    return { ok: true, async json() { return { choices: [{ message: { content: "### Lectura General\nLectura desde el respaldo." } }] }; } };
  });
  try {
    const response = await handleRequest(new Request("https://api.example.test/reading", {
      method: "POST",
      headers: {
        Origin: "https://site.example.test",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ prompt: "Pregunta: prueba", pregunta: "prueba", dominio: "general" })
    }), env);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).reading, "### Lectura General\nLectura desde el respaldo.");
    assert.deepEqual(mock.requests.map(r => r.body.model), ["modelo-a", "modelo-b", "modelo-c"]);
  } finally {
    mock.restore();
  }
});

test("worker guarda feedback autenticado después de consumir la lectura", async () => {
  const env = createEnv();
  const token = await unlockTestToken(env);
  const mock = mockUpstream((body, n) => ({
    ok: true,
    async json() {
      return { choices: [{ message: { content: n === 1
        ? "### Lectura General\nPrimera lectura sobre tu trabajo. Consejo: Espera una semana."
        : "### Lectura General\nSegunda lectura con un enfoque distinto." } }] };
    }
  }));
  const headers = {
    Origin: "https://site.example.test",
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };
  try {
    const primera = await handleRequest(new Request("https://api.example.test/reading", {
      method: "POST", headers, body: JSON.stringify({ prompt: "Pregunta: prueba", pregunta: "¿Cambio de trabajo?", dominio: "trabajo" })
    }), env);
    assert.equal(primera.status, 200);

    const feedbackInvalido = await handleRequest(new Request("https://api.example.test/feedback", {
      method: "POST",
      headers,
      body: JSON.stringify({ util: "sí" })
    }), env);
    assert.equal(feedbackInvalido.status, 400);

    const feedback = await handleRequest(new Request("https://api.example.test/feedback", {
      method: "POST",
      headers,
      body: JSON.stringify({ util: false, nota: "Muy genérica" })
    }), env);
    assert.equal(feedback.status, 200);
    assert.deepEqual(await feedback.json(), { ok: true, saved: true });

    const feedbackSinToken = await handleRequest(new Request("https://api.example.test/feedback", {
      method: "POST",
      headers: { Origin: "https://site.example.test", "Content-Type": "application/json" },
      body: JSON.stringify({ util: true })
    }), env);
    assert.equal(feedbackSinToken.status, 401);

    const segunda = await handleRequest(new Request("https://api.example.test/reading", {
      method: "POST", headers, body: JSON.stringify({ prompt: "Pregunta: prueba 2", pregunta: "¿Y ahora?", dominio: "trabajo" })
    }), env);
    assert.equal(segunda.status, 401);
    assert.equal(mock.requests.length, 1);

    const memoriaKey = [...env.ACCESS_CODES.values.keys()].find(k => k.startsWith("memory:"));
    const memoria = JSON.parse(env.ACCESS_CODES.values.get(memoriaKey));
    assert.equal(memoria.profile.totalLecturas, 1);
    assert.equal(memoria.profile.feedback.no_util, 1);
    assert.equal(memoria.episodes.length, 1);
    assert.equal(memoria.episodes[0].feedback, "no_util");
    assert.equal(memoria.episodes[0].feedbackNota, "Muy genérica");
  } finally {
    mock.restore();
  }
});

test("worker envía un system prompt de síntesis breve alineado con la web", async () => {
  const env = createEnv();
  const token = await unlockTestToken(env);
  const mock = mockUpstream(() => ({
    ok: true,
    async json() {
      return {
        choices: [{
          message: {
            content: "La Torre y el Sol sugieren que el cambio tiende a abrirse si nada cambia. La decisión es tuya."
          }
        }]
      };
    }
  }));
  try {
    const response = await handleRequest(new Request("https://api.example.test/reading", {
      method: "POST",
      headers: {
        Origin: "https://site.example.test",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        prompt: "Pregunta: ¿Y ahora?",
        pregunta: "¿Y ahora?",
        dominio: "general",
        cartasNombres: ["La Torre", "El Sol"]
      })
    }), env);
    assert.equal(response.status, 200);
    const system = mock.requests[0].body.messages[0].content;
    assert.match(system, /SÍNTESIS BREVE/);
    assert.match(system, /2 a 4 frases/);
    assert.match(system, /lenguaje condicional/i);
    assert.match(system, /la decisión es tuya/i);
    assert.match(system, /No repitas la pasada carta por carta/i);
    assert.doesNotMatch(system, /###\s*(?:Diagnóstico Central|Lo Oculto|Línea Temporal|Veredicto Final)/);
    assert.doesNotMatch(system, /Frase para recordar:/);
    const user = mock.requests[0].body.messages[1].content;
    assert.match(user, /VARIABLES DE ESTA SESIÓN/);
    assert.match(user, /GUÍA DE VOZ/);
  } finally {
    mock.restore();
  }
});

test("dos lecturas simultáneas con el mismo código producen una sola lectura", async () => {
  const env = createEnv();
  const { token } = await unlockTestSession(env);
  const originalGet = env.ACCESS_CODES.get;
  let codeReads = 0;
  let releaseReads;
  const bothReads = new Promise(resolve => { releaseReads = resolve; });
  const readTimer = setTimeout(() => releaseReads(), 100);
  env.ACCESS_CODES.get = async key => {
    const value = await originalGet(key);
    if (key.startsWith("code:")) {
      codeReads += 1;
      if (codeReads === 2) releaseReads();
      if (codeReads <= 2) await bothReads;
    }
    return value;
  };
  const mock = mockUpstream(async () => {
    await new Promise(resolve => setTimeout(resolve, 25));
    return {
      ok: true,
      async json() {
        return { choices: [{ message: { content: "Lectura única" } }] };
      }
    };
  });
  const headers = {
    Origin: "https://site.example.test",
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };
  const reading = () => handleRequest(new Request("https://api.example.test/reading", {
    method: "POST",
    headers,
    body: JSON.stringify({ prompt: "Pregunta simultánea" })
  }), env);

  try {
    const responses = await Promise.all([reading(), reading()]);
    assert.deepEqual(responses.map(response => response.status).sort((a, b) => a - b), [200, 401]);
    assert.equal(mock.requests.length, 1);
  } finally {
    clearTimeout(readTimer);
    env.ACCESS_CODES.get = originalGet;
    mock.restore();
  }
});

test("un fallo del proveedor libera el claim para permitir el reintento", async () => {
  const env = createEnv();
  const { token } = await unlockTestSession(env);
  let calls = 0;
  const mock = mockUpstream(async () => {
    calls += 1;
    if (calls === 1) {
      return { ok: false, status: 500, async json() { return { error: { message: "fallo" } }; } };
    }
    return {
      ok: true,
      async json() {
        return { choices: [{ message: { content: "Reintento válido" } }] };
      }
    };
  });
  const headers = {
    Origin: "https://site.example.test",
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };
  const reading = () => handleRequest(new Request("https://api.example.test/reading", {
    method: "POST",
    headers,
    body: JSON.stringify({ prompt: "Pregunta con reintento" })
  }), env);

  try {
    const primera = await reading();
    assert.equal(primera.status, 502);
    assert.equal(env.DB.claims.size, 0);
    const segunda = await reading();
    assert.equal(segunda.status, 200);
    assert.equal(calls, 2);
  } finally {
    mock.restore();
  }
});

test("el reading de pago requiere D1 y no llama al proveedor sin binding", async () => {
  const env = createEnv();
  delete env.DB;
  const { token } = await unlockTestSession(env);
  const mock = mockUpstream(() => {
    throw new Error("El proveedor no debe llamarse sin D1");
  });
  try {
    const response = await handleRequest(new Request("https://api.example.test/reading", {
      method: "POST",
      headers: {
        Origin: "https://site.example.test",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ prompt: "Pregunta sin D1" })
    }), env);
    assert.equal(response.status, 503);
    assert.equal(mock.requests.length, 0);
  } finally {
    mock.restore();
  }
});
