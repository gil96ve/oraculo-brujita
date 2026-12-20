import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { extraerTiradaCruzCelta, generarLecturaDemo, generarLecturaGeneral } from "../tarot-engine.js";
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
  location: { search: "?demo=1", origin: "http://localhost" },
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


test("demo=1 entra a la camara sin validar codigo", () => {
  assert.equal(window.__BRUJITA__.State.phase, "camara");
  assert.equal(window.__BRUJITA__.State.validatedCode, "demo");
  assert.equal(elements.get("ritual-workspace").hidden, false);
});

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


test("generarLecturaDemo genera una lectura de demostracion con resumen y pregunta", () => {
  const tirada = extraerTiradaCruzCelta();
  const texto = generarLecturaDemo(tirada, "¿Qué quieres saber?");
  assert.match(texto, /LECTURA DE DEMOSTRACIÓN/);
  assert.ok(texto.includes(tirada[0].nombre));
  assert.match(texto, /¿Qué quieres saber\?/);
  assert.match(texto, /Lectura General/i);
  assert.match(texto, /Desenlace probable/i);
  // no exponer posición/orientación al usuario
  assert.ok(!/AL DERECHO|INVERTIDA/.test(texto));
});

test("generarLecturaGeneral responde la pregunta e incluye cartas clave", () => {
  const tirada = extraerTiradaCruzCelta();
  const texto = generarLecturaGeneral(tirada, "¿Volveré con mi ex?");
  assert.match(texto, /Lectura General/i);
  assert.match(texto, /¿Volveré con mi ex\?/);
  assert.ok(texto.includes(tirada[0].nombre));
  assert.ok(texto.includes(tirada[9].nombre));
  assert.match(texto, /Consejo:/);
});


test("modo demo sin IA produce una síntesis local breve", async () => {
  const { State } = window.__BRUJITA__;
  State.phase = "camara";
  State.hasCompletedReading = false;
  State.validatedCode = "demo";
  State.aiClient = null;
  elements.get("user-question").value = "¿Qué viene después?";
  const originalSetTimeout = globalThis.setTimeout;
  const originalConsoleWarn = console.warn;
  globalThis.setTimeout = callback => { callback(); return 0; };
  console.warn = () => {};
  try {
    await elements.get("btn-draw").fire("click");
  } finally {
    globalThis.setTimeout = originalSetTimeout;
    console.warn = originalConsoleWarn;
  }
  const lectura = State.lastReadingText || "";
  assert.match(lectura, /¿Qué viene después\?/);
  assert.match(lectura, /la decisión es tuya/i);
  assert.doesNotMatch(lectura, /###|lectura general|frase para recordar|LECTURA DE DEMOSTRACIÓN/i);
});
