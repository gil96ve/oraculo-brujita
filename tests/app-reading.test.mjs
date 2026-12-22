import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

class FakeElement {
  constructor() {
    this.classList = {
      names: new Set(),
      add: (...names) => names.forEach(name => this.classList.names.add(name)),
      remove: (...names) => names.forEach(name => this.classList.names.delete(name)),
      contains: name => this.classList.names.has(name)
    };
    this.dataset = {};
    this.listeners = {};
    this.style = {};
    this.value = "";
    this.textContent = "";
    this.innerHTML = "";
  }

  addEventListener(name, callback) {
    this.listeners[name] = callback;
  }

  async fire(name) {
    return this.listeners[name]?.();
  }

  focus() {}

  querySelectorAll() {
    return [];
  }

  appendChild() {}

  remove() {}
}

const elements = new Map();
const selectors = new Map();
const stored = new Map();
const sessionStored = new Map();
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
let onReady;
globalThis.localStorage = {
  getItem: key => stored.get(key) ?? null,
  setItem: (key, value) => stored.set(key, String(value)),
  removeItem: key => stored.delete(key)
};
globalThis.sessionStorage = {
  getItem: key => sessionStored.get(key) ?? null,
  setItem: (key, value) => sessionStored.set(key, String(value)),
  removeItem: key => sessionStored.delete(key)
};
globalThis.window = {
  location: { search: "", origin: "http://localhost" },
  matchMedia: () => ({ matches: false }),
  scrollTo() {}
};
globalThis.document = {
  body: new FakeElement(),
  documentElement: { style: { setProperty() {} } },
  addEventListener(name, callback) {
    if (name === "DOMContentLoaded") onReady = callback;
  },
  createElement: () => new FakeElement(),
  getElementById(id) {
    if (!htmlIds.has(id)) return null;
    if (!elements.has(id)) elements.set(id, new FakeElement());
    return elements.get(id);
  },
  querySelector(selector) {
    if (!selectors.has(selector)) selectors.set(selector, new FakeElement());
    return selectors.get(selector);
  },
  querySelectorAll() {
    return [];
  }
};
globalThis.requestAnimationFrame = callback => callback();

await import("../app.js?v=7");
onReady();

test("failed AI reading falls back to brief local synthesis without keeping the previous reading", async () => {
  stored.set("tarot_last_reading", "Lectura anterior");
  elements.get("user-question").value = "¿Qué viene después?";
  window.__BRUJITA__.State.hasCompletedReading = false;
  window.__BRUJITA__.State.aiClient = {
    async ask() {
      throw new Error("Ollama no disponible");
    }
  };
  const originalSetTimeout = globalThis.setTimeout;
  const originalConsoleWarn = console.warn;
  globalThis.setTimeout = cb => { cb(); return 0; };
  console.warn = () => {};

  try {
    await elements.get("btn-draw").fire("click");
  } finally {
    globalThis.setTimeout = originalSetTimeout;
    console.warn = originalConsoleWarn;
  }

  const lectura = window.__BRUJITA__.State.lastReadingText || "";
  assert.match(lectura, /¿Qué viene después\?/);
  assert.match(lectura, /la decisión es tuya/i);
  assert.doesNotMatch(lectura, /###|lectura general|frase para recordar/i);
  assert.notEqual(lectura, "Lectura anterior");
});

test("valid access code is checked by the configured server", async () => {
  const { CONFIG } = window.__BRUJITA__;
  CONFIG.ACCESS_API_URL = "https://access.example.test";
  const originalFetch = globalThis.fetch;
  const originalSetTimeout = globalThis.setTimeout;
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    return {
      ok: true,
      async json() {
        return { token: "server-session-token" };
      }
    };
  };
  globalThis.setTimeout = callback => {
    callback();
    return 0;
  };
  elements.get("access-code").value = "ORACULO-AB12CD34";

  try {
    await elements.get("btn-validar").fire("click");
  } finally {
    globalThis.fetch = originalFetch;
    globalThis.setTimeout = originalSetTimeout;
  }

  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "https://access.example.test/validate");
  assert.equal(JSON.parse(requests[0].options.body).code, "ORACULO-AB12CD34");
  assert.equal(sessionStored.get("tarot_access_token"), "server-session-token");
  assert.equal(window.__BRUJITA__.State.aiClient.provider, "worker");
  assert.equal(elements.get("ai-config-veil").hidden, true);
  assert.equal(elements.get("secure-ai-notice").hidden, false);
  assert.equal(elements.get("ritual-workspace").hidden, false);
  assert.equal(elements.get("workspace-title").textContent, "Bienvenido, consultante.");
});

test("access is denied when the payment-validation backend is not configured", async () => {
  window.__BRUJITA__.CONFIG.ACCESS_API_URL = "";
  elements.get("ritual-workspace").hidden = true;
  const originalSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = callback => {
    callback();
    return 0;
  };
  elements.get("access-code").value = "TAROT-VIP";

  try {
    await elements.get("btn-validar").fire("click");
  } finally {
    globalThis.setTimeout = originalSetTimeout;
  }

  assert.equal(elements.get("ritual-workspace").hidden, true);
  assert.match(elements.get("code-status").innerHTML, /servidor/i);
});

test("expired access returns the user to the code-entry gate", async () => {
  const { State, CONFIG } = window.__BRUJITA__;
  // Aislar estado: los tests anteriores pudieron mutar CONFIG
  CONFIG.ACCESS_API_URL = "https://access.example.test";
  State.phase = "camara";
  State.hasCompletedReading = false;
  State.aiClient = {
    async ask() {
      const error = new Error("Sesión expirada");
      error.status = 401;
      throw error;
    }
  };
  State.validatedCode = "consultante";
  sessionStored.set("tarot_access_token", "expired-token");
  elements.get("ritual-workspace").hidden = false;
  elements.get("user-question").value = "¿Qué viene después?";
  const originalSetTimeout = globalThis.setTimeout;
  const originalConsoleError = console.error;
  globalThis.setTimeout = cb => { cb(); return 0; };
  console.error = () => {};

  try {
    await elements.get("btn-draw").fire("click");
  } finally {
    globalThis.setTimeout = originalSetTimeout;
    console.error = originalConsoleError;
  }

  assert.equal(sessionStored.has("tarot_access_token"), false);
  assert.equal(elements.get("ritual-workspace").hidden, true);
  assert.notEqual(selectors.get(".unlock-chamber").style.display, "none");
});

test("la lectura enviada al modelo incluye dominio, pares y regla de posición interna", async () => {
  const { State, CONFIG } = window.__BRUJITA__;
  CONFIG.ACCESS_API_URL = "";
  State.phase = "camara";
  State.hasCompletedReading = false;
  State.validatedCode = "consultante";

  let enviado = null;
  State.aiClient = {
    async ask(prompt, system, meta) {
      enviado = { prompt, system, meta };
      return "Sobre tu trabajo, La Torre y El Sol sugieren que un cambio de etapa tiende a abrirse si nada cambia. Observa qué te frena y decide con calma: la decisión es tuya.";
    }
  };

  elements.get("ritual-workspace").hidden = false;
  elements.get("user-question").value = "¿Debo dejar mi trabajo para emprender?";
  const originalSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = cb => { cb(); return 0; };

  try {
    await elements.get("btn-draw").fire("click");
  } finally {
    globalThis.setTimeout = originalSetTimeout;
  }

  assert.ok(enviado, "el modelo debe recibir un prompt");
  assert.match(enviado.prompt, /DOMINIO DETECTADO/);
  assert.match(enviado.prompt, /PARES DE TRABAJO/);
  assert.match(enviado.prompt, /SÍNTESIS BREVE/);
  assert.match(enviado.prompt, /2 a 4 frases/);
  assert.match(enviado.prompt, /lenguaje condicional/i);
  assert.match(enviado.prompt, /la decisión es tuya/i);
  assert.match(enviado.prompt, /no la menciones/i);
  assert.doesNotMatch(enviado.prompt, /###\s*(?:Diagnóstico Central|Lo Oculto|Línea Temporal|Veredicto Final)/);
  assert.doesNotMatch(enviado.prompt, /320-420 palabras/);
  assert.equal(enviado.meta.dominio, "trabajo");
  assert.match(enviado.meta.cartas, /PREGUNTA LITERAL/);
  // El contexto no debe exponer orientación; en el prompt solo aparece en la regla que la prohíbe.
  assert.ok(!/invertid/i.test(enviado.meta.cartas));
  assert.equal((enviado.prompt.match(/invertid/gi) || []).length, 1);
  const lectura = State.lastReadingText || "";
  assert.match(lectura, /La Torre y El Sol sugieren/);
  assert.doesNotMatch(lectura, /###|Lectura General/i);
});

test("una síntesis inválida de la IA se reemplaza por el fallback local breve", async () => {
  const { State, CONFIG } = window.__BRUJITA__;
  CONFIG.ACCESS_API_URL = "";
  State.phase = "camara";
  State.hasCompletedReading = false;
  State.validatedCode = "consultante";
  State.aiClient = {
    async ask() {
      return "### Diagnóstico Central\nLa Torre invertida en la posición 1 dice que nunca vas a salir de esto.";
    }
  };

  elements.get("user-question").value = "¿Debo dejar mi trabajo?";
  const originalSetTimeout = globalThis.setTimeout;
  const originalConsoleWarn = console.warn;
  globalThis.setTimeout = cb => { cb(); return 0; };
  console.warn = () => {};

  try {
    await elements.get("btn-draw").fire("click");
  } finally {
    globalThis.setTimeout = originalSetTimeout;
    console.warn = originalConsoleWarn;
  }

  const lectura = State.lastReadingText || "";
  assert.match(lectura, /¿Debo dejar mi trabajo\?/);
  assert.match(lectura, /la decisión es tuya/i);
  assert.doesNotMatch(lectura, /###|invertida|posici[oó]n 1|nunca vas a salir/i);
});

test("al volver al inicio se eliminan la sesión y la última lectura", async () => {
  sessionStored.set("tarot_access_token", "token-a-consumir");
  stored.set("tarot_last_reading", "lectura anterior");
  stored.set("tarot_last_question", "¿qué viene?");

  await elements.get("btn-new-reading").fire("click");

  assert.equal(sessionStored.has("tarot_access_token"), false);
  assert.equal(stored.has("tarot_last_reading"), false);
  assert.equal(stored.get("tarot_last_question"), "");
});
