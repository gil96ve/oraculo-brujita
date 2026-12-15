import assert from "node:assert/strict";
import { test } from "node:test";
import {
  normalizar,
  clasificarPregunta,
  construirContexto,
  construirPromptLectura,
  limpiarSalida,
  evaluarLectura,
  construirGuionPares,
  POSICIONES
} from "../reading-engine.js";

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

test("normalizar quita acentos y signos", () => {
  assert.equal(normalizar("¿Qué siento por mi relación?"), "que siento por mi relacion");
});

test("clasifica preguntas de amor", () => {
  const d = clasificarPregunta("¿Me va a dejar mi pareja?");
  assert.equal(d.id, "amor");
  assert.ok(["media", "alta"].includes(d.confianza));
});

test("clasifica preguntas de trabajo y dinero", () => {
  const d = clasificarPregunta("¿Me van a ascender en el trabajo este año?");
  assert.equal(d.id, "trabajo");
});

test("clasifica preguntas de decisión", () => {
  const d = clasificarPregunta("No sé si debería renunciar o quedarme, ¿qué hago?");
  assert.ok(["decision", "trabajo"].includes(d.id));
  assert.ok(d.senales.includes("pide una decisión"));
});

test("clasifica salud y espiritualidad", () => {
  assert.equal(clasificarPregunta("¿Voy a superar esta ansiedad?").id, "salud");
  assert.equal(clasificarPregunta("¿Cuál es mi propósito de alma?").id, "espiritual");
});

test("sin pistas devuelve consulta general", () => {
  const d = clasificarPregunta("¿Qué me quieres decir hoy?");
  assert.equal(d.id, "general");
});

test("'ex' no coincide dentro de 'excelente'", () => {
  const d = clasificarPregunta("¿Es excelente mi trabajo actual?");
  assert.notEqual(d.id, "amor");
});

test("detecta dominio secundario en preguntas mixtas", () => {
  const d = clasificarPregunta("¿Debo dejar mi trabajo por amor?");
  assert.ok(d.secundarios.length >= 1);
});

test("el contexto incluye las 10 cartas y la función de cada posición", () => {
  const tirada = tiradaFija();
  const contexto = construirContexto(tirada, "¿Debo dejar mi trabajo?");
  for (const carta of tirada) {
    assert.ok(contexto.includes(carta.nombre), `falta ${carta.nombre}`);
  }
  assert.match(contexto, /El Presente/);
  assert.match(contexto, /La Raíz/);
  assert.match(contexto, /PARES DE TRABAJO/);
  assert.match(contexto, /no la menciones/i);
  // La orientación es interna: no debe aparecer la palabra
  assert.ok(!/invertid/i.test(contexto));
});

test("el prompt incluye pregunta, reglas y formato de salida", () => {
  const tirada = tiradaFija();
  const { prompt, dominio } = construirPromptLectura(tirada, "¿Me va a dejar mi pareja?");
  assert.equal(dominio.id, "amor");
  assert.ok(prompt.includes("¿Me va a dejar mi pareja?"));
  assert.match(prompt, /LECTURA GENERAL/);
  assert.match(prompt, /Diagnóstico Central/);
  assert.match(prompt, /Veredicto Final/);
  assert.match(prompt, /NUNCA las menciones/i);
  assert.match(prompt, /Frase para recordar/);
});

test("limpiarSalida elimina posición y orientación", () => {
  const entrada = "En la posición 3, La Torre (invertida) muestra caída. La carta 7, al derecho, habla de ti.";
  const salida = limpiarSalida(entrada);
  assert.ok(!/invertid/i.test(salida));
  assert.ok(!/al derecho/i.test(salida));
  assert.ok(!/posici[oó]n\s*3/i.test(salida));
  assert.ok(!/carta\s*7/i.test(salida));
  assert.ok(salida.includes("La Torre"));
});

test("evaluarLectura acepta una lectura completa", () => {
  const tirada = tiradaFija();
  const texto = [
    "### Diagnóstico Central",
    "La Torre y el As de Espadas marcan el centro. Algo se rompe para que la verdad salga.",
    "### Lo Oculto y el Entorno",
    "La Sacerdotisa guarda lo que aún no se dice. La Emperatriz sostiene desde el cuidado.",
    "### Línea Temporal (Pasado-Futuro)",
    "El Cinco de Copas se cierra. El Ocho de Bastos trae movimiento en semanas.",
    "### Veredicto Final con Consejo Accionable",
    "LECTURA GENERAL: la tendencia es romper con lo que ya no sostiene y reconstruir con datos claros.",
    "Frase para recordar: lo que cae deja ver el suelo."
  ].join("\n");
  const qa = evaluarLectura(texto, { pregunta: "¿Debo dejar mi trabajo?", tirada });
  assert.equal(qa.ok, true);
  assert.deepEqual(qa.graves, []);
});

test("evaluarLectura detecta fugas y falta de lectura general", () => {
  const tirada = tiradaFija();
  const qa = evaluarLectura("La Torre invertida en la posición 1 lo explica todo.", { tirada });
  assert.equal(qa.ok, false);
  assert.ok(qa.graves.includes("sin_lectura_general"));
  assert.ok(qa.graves.includes("menciona_posicion_u_orientacion"));
  assert.ok(qa.graves.includes("pocas_cartas"));
});

test("el guion de voz devuelve 5 pares con dos cartas", () => {
  const pares = construirGuionPares(tiradaFija());
  assert.equal(pares.length, 5);
  for (const par of pares) {
    assert.equal(par.cartas.length, 2);
    assert.ok(par.intencion.length > 5);
  }
});
