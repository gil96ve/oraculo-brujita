import assert from "node:assert/strict";
import { test } from "node:test";
import {
  normalizar,
  clasificarPregunta,
  construirContexto,
  construirPromptLectura,
  limpiarSalida,
  evaluarLectura,
  evaluarSintesis,
  generarSintesisLocal,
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

test("el prompt pide una síntesis breve alineada con la pasada carta por carta", () => {
  const tirada = tiradaFija();
  const { prompt, dominio } = construirPromptLectura(tirada, "¿Me va a dejar mi pareja?");
  assert.equal(dominio.id, "amor");
  assert.ok(prompt.includes("¿Me va a dejar mi pareja?"));
  assert.match(prompt, /SÍNTESIS BREVE/);
  assert.match(prompt, /2 a 4 frases/);
  assert.match(prompt, /lenguaje condicional/i);
  assert.match(prompt, /la decisión es tuya/i);
  assert.match(prompt, /No repitas la pasada carta por carta/i);
  assert.match(prompt, /NUNCA las menciones/i);
  assert.match(prompt, /DOMINIO DETECTADO/);
  assert.match(prompt, /VARIABLES DE ESTA SESIÓN/);
  // No debe pedir el formato largo anterior
  assert.doesNotMatch(prompt, /###\s*(?:Diagnóstico Central|Lo Oculto|Línea Temporal|Veredicto Final)/);
  assert.doesNotMatch(prompt, /320-420 palabras/);
  assert.doesNotMatch(prompt, /Frase para recordar:\s*\.\.\./);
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

test("evaluarSintesis acepta una síntesis breve sin exigir Lectura General ni 3 cartas", () => {
  const tirada = tiradaFija();
  const texto = "Sobre tu relación, La Torre y El Mundo sugieren que algo se rompe para cerrar un ciclo. Si nada cambia, la tensión tiende a crecer. La decisión es tuya: observa y decide.";
  const qa = evaluarSintesis(texto, { pregunta: "¿Me va a dejar mi pareja?", tirada });
  assert.equal(qa.ok, true);
  assert.deepEqual(qa.graves, []);
  assert.equal(qa.mencionadas.length, 2);
  assert.doesNotMatch(texto, /lectura general/i);
  // El alias histórico evalúa con el mismo contrato
  assert.equal(evaluarLectura(texto, { pregunta: "¿Me va a dejar mi pareja?", tirada }).ok, true);
});

test("evaluarSintesis detecta texto vacío", () => {
  const qa = evaluarSintesis("   ", { tirada: tiradaFija() });
  assert.equal(qa.ok, false);
  assert.ok(qa.graves.includes("vacia"));
});

test("evaluarSintesis detecta posición u orientación", () => {
  const qa = evaluarSintesis("La Torre invertida en la posición 1 lo explica todo.", { tirada: tiradaFija() });
  assert.equal(qa.ok, false);
  assert.ok(qa.graves.includes("menciona_posicion_u_orientacion"));
});

test("evaluarSintesis detecta determinismo", () => {
  const qa = evaluarSintesis("Esto definitivamente va a pasar y nunca vas a salir de ahí.", { tirada: tiradaFija() });
  assert.equal(qa.ok, false);
  assert.ok(qa.graves.includes("determinista"));
});

test("evaluarSintesis rechaza el formato heredado y avisa consejo vago", () => {
  const tirada = tiradaFija();
  const heredado = evaluarSintesis("### Diagnóstico Central\nLa Torre rompe lo viejo.", { tirada });
  assert.equal(heredado.ok, false);
  assert.ok(heredado.graves.includes("formato_heredado"));

  const conLecturaGeneral = evaluarSintesis("Lectura general: La Torre sugiere un cierre de ciclo y la decisión es tuya.", { tirada });
  assert.equal(conLecturaGeneral.ok, false);
  assert.ok(conLecturaGeneral.graves.includes("formato_heredado"));

  const vago = evaluarSintesis("Podrías hablar con ella cuando puedas, sin apuro, y ver qué pasa después.", { tirada });
  assert.ok(vago.avisos.includes("consejo_vago"));
});

test("evaluarSintesis rechaza una lectura excesivamente larga", () => {
  const tirada = tiradaFija();
  const larga = Array.from({ length: 160 }, (_, i) => `palabra${i}`).join(" ") + ".";
  const qa = evaluarSintesis(larga, { tirada });
  assert.equal(qa.ok, false);
  assert.ok(qa.graves.includes("larga"));
});

test("generarSintesisLocal produce un fallback breve y válido", () => {
  const tirada = tiradaFija();
  const pregunta = "¿Me va a dejar mi pareja?";
  const texto = generarSintesisLocal(tirada, pregunta);
  const qa = evaluarSintesis(texto, { pregunta, tirada });
  assert.equal(qa.ok, true);
  assert.match(texto, /¿Me va a dejar mi pareja\?/);
  assert.match(texto, /la decisión es tuya/i);
  assert.doesNotMatch(texto, /###|lectura general|frase para recordar/i);
  const frases = (texto.match(/[.!?](?=\s|$)/g) || []).length;
  assert.ok(frases >= 2 && frases <= 4, `frases inesperadas: ${frases}`);
});

test("el guion de voz devuelve 5 pares con dos cartas", () => {
  const pares = construirGuionPares(tiradaFija());
  assert.equal(pares.length, 5);
  for (const par of pares) {
    assert.equal(par.cartas.length, 2);
    assert.ok(par.intencion.length > 5);
  }
});
