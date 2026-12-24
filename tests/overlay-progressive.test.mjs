import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import vm from "node:vm";

const html = await readFile(new URL("../overlay_live.html", import.meta.url), "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script, "overlay_live.html debe incluir su script inline");

class FakeClassList {
  constructor() {
    this.names = new Set();
  }

  add(...names) {
    names.forEach(name => this.names.add(name));
  }

  remove(...names) {
    names.forEach(name => this.names.delete(name));
  }

  contains(name) {
    return this.names.has(name);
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
    if (this.id === "mesa") this.children = [];
  }

  get innerHTML() {
    return this._innerHTML;
  }

  appendChild(child) {
    this.children.push(child);
    return child;
  }

  querySelectorAll(selector) {
    if (selector === ".slot") {
      return this.children.filter(child => child.className.split(/\s+/).includes("slot"));
    }
    return [];
  }

  addEventListener() {}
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
    getElementById
  };
  const window = { innerWidth: 1080, innerHeight: 1920, addEventListener() {} };

  const fakeSetTimeout = (fn, ms = 0, ...args) => {
    const id = nextTimerId++;
    timers.set(id, { due: now + Math.max(0, Number(ms) || 0), fn, args });
    return id;
  };
  const fakeClearTimeout = id => {
    timers.delete(id);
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
    location: { search: "" },
    URLSearchParams,
    console,
    setTimeout: fakeSetTimeout,
    clearTimeout: fakeClearTimeout,
    setInterval: () => 0,
    clearInterval: () => {},
    fetch: () => new Promise(() => {})
  });
  vm.runInContext(script, context, { filename: "overlay_live.html" });
  await Promise.resolve();

  const dots = () => getElementById("mesa")
    .querySelectorAll(".slot")
    .map(slot => slot.classList.contains("revelada"));

  return { context, elements, body, getElementById, flush, dots };
}

function cartasDeTirada(sufijo = "") {
  return [
    { posicion: "1. Raíz Oculta", nombre: `El Sol${sufijo}`, invertida: false, significado: "claridad" },
    { posicion: "2. Bloqueo Actual", nombre: `La Luna${sufijo}`, invertida: true, significado: "confusión" },
    { posicion: "3. Desenlace Inmediato", nombre: `Tres de Copas${sufijo}`, invertida: false, significado: "encuentro" }
  ];
}

test("el overlay revela las cartas en secuencia según carta_actual y completa el texto en fin", async () => {
  const { context, body, getElementById, flush, dots } = await cargarOverlay();
  const cartas = cartasDeTirada();

  context.aplicarEstado({
    ronda: 101,
    etapa: "barajando",
    usuario: "Luna",
    pregunta: "¿Volverá mi ex?",
    cartas,
    lectura: ""
  });
  assert.equal(body.dataset.etapa, "barajando");
  assert.equal(dots().length, 3);
  assert.deepEqual(dots(), [false, false, false]);
  assert.match(getElementById("quien").textContent, /Luna/);
  assert.match(getElementById("pregunta").textContent, /¿Volverá mi ex\?/);
  assert.equal(getElementById("voz-texto").textContent, "");

  context.aplicarEstado({ ronda: 101, etapa: "leyendo", usuario: "Luna", pregunta: "¿Volverá mi ex?", cartas, lectura: "", carta_actual: 0 });
  assert.equal(body.dataset.etapa, "leyendo");
  assert.deepEqual(dots(), [true, false, false]);
  flush(1000);

  context.aplicarEstado({ ronda: 101, etapa: "leyendo", usuario: "Luna", pregunta: "¿Volverá mi ex?", cartas, lectura: "", carta_actual: 1 });
  assert.deepEqual(dots(), [true, true, false]);

  // El overlay consulta el estado cada 900 ms: repetir el mismo carta_actual no duplica ni retrocede el revelado.
  context.aplicarEstado({ ronda: 101, etapa: "leyendo", usuario: "Luna", pregunta: "¿Volverá mi ex?", cartas, lectura: "", carta_actual: 1 });
  assert.deepEqual(dots(), [true, true, false]);
  flush(1000);

  context.aplicarEstado({ ronda: 101, etapa: "leyendo", usuario: "Luna", pregunta: "¿Volverá mi ex?", cartas, lectura: "", carta_actual: 2 });
  assert.deepEqual(dots(), [true, true, true]);
  flush(1000);

  context.aplicarEstado({
    ronda: 101,
    etapa: "fin",
    usuario: "Luna",
    pregunta: "¿Volverá mi ex?",
    cartas,
    lectura: "Lectura completa de cierre. La decisión es tuya.",
    carta_actual: null
  });
  assert.equal(body.dataset.etapa, "fin");
  assert.deepEqual(dots(), [true, true, true]);
  assert.equal(getElementById("voz-texto").textContent, "Lectura completa de cierre. La decisión es tuya.");
});

test("la primera carta progresiva recibe el zoom de entrada", async () => {
  const { context, getElementById } = await cargarOverlay();
  const cartas = cartasDeTirada();

  context.aplicarEstado({
    ronda: 55,
    etapa: "barajando",
    usuario: "Luna",
    pregunta: "¿Volverá mi ex?",
    cartas,
    lectura: ""
  });
  context.aplicarEstado({
    ronda: 55,
    etapa: "leyendo",
    usuario: "Luna",
    pregunta: "¿Volverá mi ex?",
    cartas,
    lectura: "",
    carta_actual: 0
  });

  assert.equal(
    getElementById("mesa").children[0].classList.contains("entrada"),
    true,
    "la primera carta revelada progresivamente debe activar entrada-zoom"
  );
});

test("en fin se revelan todas las cartas aunque el overlay no haya visto los pasos intermedios", async () => {
  const { context, body, getElementById, flush, dots } = await cargarOverlay();
  const cartas = cartasDeTirada();

  context.aplicarEstado({ ronda: 7, etapa: "barajando", usuario: "Ana", pregunta: "¿Y ahora?", cartas, lectura: "" });
  context.aplicarEstado({ ronda: 7, etapa: "leyendo", usuario: "Ana", pregunta: "¿Y ahora?", cartas, lectura: "", carta_actual: 0 });
  assert.deepEqual(dots(), [true, false, false]);
  flush(400);

  context.aplicarEstado({
    ronda: 7,
    etapa: "fin",
    usuario: "Ana",
    pregunta: "¿Y ahora?",
    cartas,
    lectura: "Cierre completo sin pasos intermedios.",
    carta_actual: null
  });
  flush(1200);
  assert.equal(body.dataset.etapa, "fin");
  assert.deepEqual(dots(), [true, true, true]);
  assert.equal(getElementById("voz-texto").textContent, "Cierre completo sin pasos intermedios.");
});

test("una nueva ronda en barajando limpia el revelado y el texto de la ronda anterior", async () => {
  const { context, body, getElementById, flush, dots } = await cargarOverlay();

  context.aplicarEstado({
    ronda: 1,
    etapa: "leyendo",
    usuario: "Luna",
    pregunta: "¿Volverá?",
    cartas: cartasDeTirada(" A"),
    lectura: "",
    carta_actual: 2
  });
  assert.deepEqual(dots(), [true, true, true]);

  context.aplicarEstado({
    ronda: 2,
    etapa: "barajando",
    usuario: "Andre",
    pregunta: "¿Me conviene aceptar?",
    cartas: cartasDeTirada(" B"),
    lectura: ""
  });
  flush(1000);
  assert.equal(body.dataset.etapa, "barajando");
  assert.equal(dots().length, 3);
  assert.deepEqual(dots(), [false, false, false]);
  assert.match(getElementById("quien").textContent, /Andre/);
  assert.match(getElementById("pregunta").textContent, /¿Me conviene aceptar\?/);
  assert.equal(getElementById("voz-texto").textContent, "");
});

test("pasar de leyendo a fin antes de 300 ms no borra el texto de cierre", async () => {
  const { context, body, getElementById, flush } = await cargarOverlay();
  const cartas = cartasDeTirada();

  context.aplicarEstado({ ronda: 9, etapa: "barajando", usuario: "Sol", pregunta: "¿Sigo?", cartas, lectura: "" });
  context.aplicarEstado({ ronda: 9, etapa: "leyendo", usuario: "Sol", pregunta: "¿Sigo?", cartas, lectura: "Texto de la carta.", carta_actual: 0 });
  // Llega "fin" antes de que dispare el temporizador de 300 ms de "leyendo".
  context.aplicarEstado({ ronda: 9, etapa: "fin", usuario: "Sol", pregunta: "¿Sigo?", cartas, lectura: "Cierre completo.", carta_actual: null });

  flush(1200);
  assert.equal(body.dataset.etapa, "fin");
  assert.equal(getElementById("voz-texto").textContent, "Cierre completo.");
});

test("la escena incluye avatar, gancho de pregunta e invitación de regalo", () => {
  assert.match(html, /assets\/avatar-brujita\.svg/);
  assert.match(html, /class="avatar-mini"/);
  assert.match(html, /¿Tienes una pregunta que no te deja dormir\?/);
  assert.match(html, /regálame una estrella/);
});
