import assert from "node:assert/strict";
import { test } from "node:test";

import { handleRequest } from "../worker/src/index.js";
import { POSICIONES, construirPromptLectura, evaluarSintesis } from "../reading-engine.js";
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

async function unlockTestToken(env) {
  const issued = await handleRequest(new Request("https://api.example.test/admin/codes", {
    method: "POST",
    headers: {
      Origin: "https://site.example.test",
      Authorization: "Bearer admin-secret"
    }
  }), env);
  const { code } = await issued.json();
  const validated = await handleRequest(new Request("https://api.example.test/validate", {
    method: "POST",
    headers: { Origin: "https://site.example.test", "Content-Type": "application/json" },
    body: JSON.stringify({ code })
  }), env);
  return (await validated.json()).token;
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

function tiradaFija() {
  const cartas = [
    ["La Torre", "mayor", "Ruptura repentina, revelación brusca"],
    ["As de Espadas", "menor", "Claridad mental, verdad cortante", "Espadas"],
    ["La Sacerdotisa", "mayor", "Intuición, secretos revelados"],
    ["Cinco de Copas", "menor", "Duelo, enfocarse en la pérdida", "Copas"],
    ["El Sol", "mayor", "Éxito rotundo, vitalidad"],
    ["Ocho de Bastos", "menor", "Rapidez, noticias inmediatas", "Bastos"],
    ["Dos de Oros", "menor", "Equilibrio de recursos", "Oros"],
    ["La Emperatriz", "mayor", "Abundancia, fertilidad, creación"],
    ["Nueve de Espadas", "menor", "Ansiedad nocturna, culpa", "Espadas"],
    ["El Mundo", "mayor", "Culminación exitosa, cierre de ciclo"]
  ];
  return cartas.map(([nombre, tipo, significado, palo], i) => ({
    posicion: POSICIONES[i].nombre,
    nombre,
    invertida: i % 3 === 0,
    significado,
    tipo,
    palo
  }));
}

test("el system prompt del Worker y el prompt de la web comparten el contrato de síntesis breve", async () => {
  const env = createEnv();
  const token = await unlockTestToken(env);
  const tirada = tiradaFija();
  const pregunta = "¿Me conviene cambiar de trabajo?";
  const webPrompt = construirPromptLectura(tirada, pregunta).prompt;
  const mock = mockUpstream(() => ({
    ok: true,
    async json() {
      return {
        choices: [{
          message: {
            content: "Sobre tu trabajo, La Torre y El Sol sugieren que un cambio de etapa tiende a abrirse si nada cambia. Observa qué te frena y decide con calma: la decisión es tuya."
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
        prompt: webPrompt,
        pregunta,
        dominio: "trabajo",
        cartasNombres: tirada.map(carta => carta.nombre),
        horaLocal: "10:30"
      })
    }), env);
    assert.equal(response.status, 200);
    const { reading } = await response.json();

    const system = mock.requests[0].body.messages[0].content;
    const user = mock.requests[0].body.messages[1].content;
    const reglasCompartidas = [
      /SÍNTESIS BREVE/,
      /2 a 4 frases/,
      /No repitas la pasada carta por carta/i,
      /lenguaje condicional/i,
      /la decisión es tuya/i,
      /NUNCA las menciones/i,
      /No incluyas "Lectura General"/i,
      /t[ií]tulos ###/i,
      /Sin emojis/i,
      /consejos? m[eé]dic[oa]s?,? legal(?:es)? ni financier[oa]s?/i
    ];
    for (const regla of reglasCompartidas) {
      assert.match(system, regla, `system del Worker sin ${regla}`);
      assert.match(webPrompt, regla, `prompt web sin ${regla}`);
    }
    const formatoHeredado = [
      /320-420 palabras/,
      /###\s*(?:Diagnóstico Central|Lo Oculto|Línea Temporal|Veredicto Final)/,
      /Frase para recordar:\s*\.\.\./
    ];
    for (const patron of formatoHeredado) {
      assert.doesNotMatch(system, patron);
      assert.doesNotMatch(webPrompt, patron);
    }

    assert.ok(user.startsWith(`${webPrompt}\n\n---\n`), "el Worker debe conservar el prompt de la web y añadir el bloque enriquecido");
    assert.match(user, /VARIABLES DE ESTA SESIÓN/);
    assert.match(user, /"dominio": "trabajo"/);
    assert.match(user, /"horaLocal": "10:30"/);
    assert.match(user, /GUÍA DE VOZ Y HUMANIZACIÓN/);

    const qa = evaluarSintesis(reading, { pregunta, tirada });
    assert.equal(qa.ok, true, `la síntesis devuelta debe cumplir el contrato: ${qa.graves.join(", ")}`);
  } finally {
    mock.restore();
  }
});

test("el Worker responde 502 y no guarda memoria si todos los modelos fallan o devuelven vacío", async () => {
  const env = createEnv();
  env.OPENROUTER_MODELS = "modelo-a, modelo-a , modelo-b";
  const token = await unlockTestToken(env);
  const mock = mockUpstream((body, n) => {
    if (n === 1) {
      return { ok: false, status: 500, async json() { return { error: { message: "fallo" } }; } };
    }
    return { ok: true, async json() { return { choices: [{ message: { content: "   " } }] }; } };
  });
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
        dominio: "general"
      })
    }), env);
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: "No se pudo generar la lectura. Inténtalo de nuevo." });
    assert.deepEqual(mock.requests.map(r => r.body.model), ["modelo-a", "modelo-b"]);
    const guardadas = [...env.ACCESS_CODES.values.keys()].filter(k => k.startsWith("memory:"));
    assert.deepEqual(guardadas, []);
  } finally {
    mock.restore();
  }
});
