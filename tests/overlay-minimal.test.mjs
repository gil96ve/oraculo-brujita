import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import vm from "node:vm";

const html = await readFile(new URL("../overlay_minimal.html", import.meta.url), "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script, "overlay_minimal.html debe incluir su script inline");

class FakeClassList {
  constructor() { this.names = new Set(); }
  add(...names) { names.forEach(name => this.names.add(name)); }
  remove(...names) { names.forEach(name => this.names.delete(name)); }
  contains(name) { return this.names.has(name); }
  toggle(name, force) {
    const active = force === undefined ? !this.names.has(name) : Boolean(force);
    if (active) this.names.add(name); else this.names.delete(name);
    return active;
  }
}

class FakeElement {
  constructor(tag = "div", id = "") {
    this.tagName = tag;
    this.id = id;
    this.children = [];
    this.dataset = {};
    this.style = {};
    this.className = "";
    this.textContent = "";
    this.hidden = false;
    this.classList = new FakeClassList();
    this._innerHTML = "";
  }
  set innerHTML(value) {
    this._innerHTML = String(value);
    if (this.id === "cards") this.children = [];
  }
  get innerHTML() { return this._innerHTML; }
  appendChild(child) { this.children.push(child); return child; }
}

async function cargarOverlay() {
  const elements = new Map();
  const timers = new Map();
  let now = 0;
  let nextTimerId = 1;
  const getElementById = id => {
    if (!elements.has(id)) elements.set(id, new FakeElement("div", id));
    return elements.get(id);
  };
  const body = new FakeElement("body", "body");
  const document = {
    body,
    createElement: tag => new FakeElement(tag),
    getElementById,
  };
  const window = { innerWidth: 1080, innerHeight: 1920, addEventListener() {} };
  const fakeSetTimeout = (fn, ms = 0, ...args) => {
    const id = nextTimerId++;
    timers.set(id, { due: now + Math.max(0, Number(ms) || 0), fn, args });
    return id;
  };
  const flush = ms => {
    now += ms;
    let iterations = 0;
    while (iterations++ < 1000) {
      const pendientes = [...timers.entries()]
        .filter(([, timer]) => timer.due <= now)
        .sort((a, b) => a[1].due - b[1].due || a[0] - b[0]);
      if (!pendientes.length) break;
      const [id, timer] = pendientes[0];
      timers.delete(id);
      timer.fn(...timer.args);
    }
  };
  const context = vm.createContext({
    document,
    window,
    location: { search: "?demo=1&fondo=1&avatar=1" },
    URLSearchParams,
    console,
    Date,
    setTimeout: fakeSetTimeout,
    clearTimeout: id => timers.delete(id),
    setInterval: () => 0,
    clearInterval: () => {},
    fetch: () => new Promise(() => {}),
  });
  vm.runInContext(script, context, { filename: "overlay_minimal.html" });
  await Promise.resolve();
  return { context, elements, body, getElementById, flush };
}

function cartas() {
  return [
    { posicion: "1. Raíz", nombre: "El Sol", invertida: false, significado: "Claridad" },
    { posicion: "2. Bloqueo", nombre: "La Luna", invertida: true, significado: "Secretos" },
    { posicion: "3. Desenlace", nombre: "Tres de Copas", invertida: false, significado: "Encuentro" },
  ];
}

test("el demo minimalista revela las cartas y muestra contadores sin avatar obligatorio", async () => {
  const { body, getElementById } = await cargarOverlay();
  assert.equal(body.dataset.etapa, "fin");
  assert.equal(getElementById("cards").children.length, 3);
  assert.ok(getElementById("cards").children.every(card => card.classList.contains("revealed")));
  assert.equal(getElementById("gift-total").textContent, "3");
  assert.equal(getElementById("gift-users").textContent, "2");
  assert.equal(getElementById("avatar").hidden, false);
  assert.ok(body.classList.contains("con-fondo"));
});

test("la escena minimalista respeta el revelado progresivo y el cierre", async () => {
  const { context, getElementById } = await cargarOverlay();
  const estado = { ronda: 10, usuario: "Ana", pregunta: "¿Y ahora?", cartas: cartas(), lectura: "" };
  context.aplicarEstado({ ...estado, etapa: "barajando" });
  assert.ok(getElementById("cards").children.every(card => !card.classList.contains("revealed")));
  context.aplicarEstado({ ...estado, etapa: "leyendo", carta_actual: 0 });
  assert.deepEqual(getElementById("cards").children.map(card => card.classList.contains("revealed")), [true, false, false]);
  context.aplicarEstado({ ...estado, etapa: "leyendo", carta_actual: 0 });
  assert.equal(getElementById("cards").children.length, 3);
  context.aplicarEstado({ ...estado, etapa: "fin", lectura: "Cierre completo.", carta_actual: null });
    assert.ok(getElementById("cards").children.every(card => card.classList.contains("revealed")));

});

test("un regalo actual actualiza el total y muestra una alerta temporal", async () => {
  const { context, getElementById, flush } = await cargarOverlay();
  const claveConexion = String.fromCharCode(99, 111, 110, 101, 120, 105, 111, 110);
  context.aplicarEstado({
    ronda: 20,
    etapa: "idle",
    [claveConexion]: "online",
    regalos: {
      total: 2,
      diamantes: 7,
      usuarios: { ana: "Ana", luna: "Luna" },
      ultimo: { usuario: "Ana", regalo: "Rosa", diamantes: 4, ts: Math.floor(Date.now() / 1000) },
    },
  });
  assert.equal(getElementById("gift-total").textContent, "2");
  assert.equal(getElementById("gift-diamonds").textContent, "7 ◆");
  assert.equal(getElementById("gift-alert").hidden, false);
  assert.match(getElementById("gift-alert").textContent, /Ana.*Rosa/);
  assert.equal(getElementById("connection").textContent, "EN VIVO");
  flush(7000);
  assert.equal(getElementById("gift-alert").hidden, true);
});

test("la escena usa una paleta blanca con contraste legible y fondo claro", () => {
  const root = html.match(/:root\s*\{([\s\S]*?)\}/)?.[1] || "";
  const token = name => root.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, "i"))?.[1];
  assert.equal(token("bg")?.toUpperCase(), "#FFFFFF");
  assert.equal(token("panel")?.toUpperCase(), "#FFFFFF");
  assert.equal(token("text")?.toUpperCase(), "#27232B");
  assert.equal(token("muted")?.toUpperCase(), "#625B66");
  assert.equal(token("gold")?.toUpperCase(), "#8A5A2B");

  const luminance = hex => {
    const channels = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255)
      .map(value => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const contrast = (a, b) => {
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
  };
  assert.ok(contrast(token("text"), token("bg")) >= 4.5);
  assert.ok(contrast(token("muted"), token("bg")) >= 4.5);
  assert.ok(contrast(token("gold"), token("bg")) >= 4.5);
  assert.ok(contrast(token("text"), token("panel")) >= 4.5);
  assert.match(html, /html, body\s*\{[^}]*background:\s*var\(--bg\)/s);
});
