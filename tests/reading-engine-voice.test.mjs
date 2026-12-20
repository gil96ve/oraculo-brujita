import assert from "node:assert/strict";
import { test } from "node:test";
import { clasificarDominioLectura, construirFraseCarta, lentePorDominio } from "../reading-engine.js?v=6";

test("clasificarDominioLectura devuelve estructura esperada", () => {
  const temas = clasificarDominioLectura("¿Volverá mi ex?");
  assert.equal(typeof temas, "object");
  assert.ok(["amor", "trabajo", "decision", "salud", "espiritual", "general"].includes(temas.principal));
  assert.equal(typeof temas.etiqueta, "string");
  assert.ok(["alta", "media", "baja"].includes(temas.confianza));
  assert.ok(Array.isArray(temas.secundarios));
  assert.ok(Array.isArray(temas.senales));
});

test("clasificarDominioLectura detecta amor", () => {
  const temas = clasificarDominioLectura("¿Mi ex volverá a hablarme?");
  assert.equal(temas.principal, "amor");
  assert.ok(temas.etiqueta.includes("Amor"));
});

test("clasificarDominioLectura detecta trabajo", () => {
  const temas = clasificarDominioLectura("¿Conseguiré el ascenso en mi trabajo?");
  assert.equal(temas.principal, "trabajo");
});

test("clasificarDominioLectura detecta decision", () => {
  const temas = clasificarDominioLectura("¿Debo elegir entre dos caminos?");
  assert.equal(temas.principal, "decision");
});

test("lentePorDominio mapea correctamente por palo", () => {
  const cartaMayor = { nombre: "El Sol", tipo: "mayor", palo: null };
  const cartaBastos = { nombre: "As de Bastos", tipo: "menor", palo: "Bastos" };
  const cartaCopas = { nombre: "Dos de Copas", tipo: "menor", palo: "Copas" };
  const cartaEspadas = { nombre: "Tres de Espadas", tipo: "menor", palo: "Espadas" };
  const cartaOros = { nombre: "Cuatro de Oros", tipo: "menor", palo: "Oros" };

  // Dominio amor
  assert.ok(lentePorDominio("amor", cartaMayor).includes("aprendizaje") || lentePorDominio("amor", cartaMayor).includes("vínculo"));
  assert.ok(lentePorDominio("amor", cartaBastos).includes("pasión") || lentePorDominio("amor", cartaBastos).includes("iniciativa"));
  assert.ok(lentePorDominio("amor", cartaCopas).includes("afecto") || lentePorDominio("amor", cartaCopas).includes("intimidad"));
  assert.ok(lentePorDominio("amor", cartaEspadas).includes("comunicación") || lentePorDominio("amor", cartaEspadas).includes("verdad"));
  assert.ok(lentePorDominio("amor", cartaOros).includes("estabilidad") || lentePorDominio("amor", cartaOros).includes("compromiso"));

  // Dominio trabajo
  assert.ok(lentePorDominio("trabajo", cartaMayor).includes("etapa") || lentePorDominio("trabajo", cartaMayor).includes("profesional"));
  assert.ok(lentePorDominio("trabajo", cartaBastos).includes("empuje") || lentePorDominio("trabajo", cartaBastos).includes("proyecto"));
  assert.ok(lentePorDominio("trabajo", cartaCopas).includes("clima") || lentePorDominio("trabajo", cartaCopas).includes("vocación"));
  assert.ok(lentePorDominio("trabajo", cartaEspadas).includes("estrategia") || lentePorDominio("trabajo", cartaEspadas).includes("decisión"));
  assert.ok(lentePorDominio("trabajo", cartaOros).includes("dinero") || lentePorDominio("trabajo", cartaOros).includes("oficio"));
});

test("construirFraseCarta genera frase conectada a la pregunta", () => {
  const carta = { nombre: "El Sol", significado: "Éxito rotundo, vitalidad", tipo: "mayor", palo: null };
  const temas = { principal: "amor", etiqueta: "Amor y vínculos", confianza: "alta", secundarios: [], senales: [] };
  
  const frase = construirFraseCarta(carta, "¿Volverá mi ex?", temas, "", 0);
  
  assert.ok(frase.includes("El Sol"));
  assert.ok(frase.includes("presente"));
  assert.ok(frase.includes("aprendizaje") || frase.includes("vínculo"));
  assert.ok(frase.includes("Éxito rotundo"));
});

test("construirFraseCarta incluye puente con carta anterior", () => {
  const carta = { nombre: "La Luna", significado: "Ilusiones, miedos", tipo: "mayor", palo: null };
  const temas = { principal: "amor", etiqueta: "Amor y vínculos", confianza: "alta", secundarios: [], senales: [] };
  const anterior = "El Sol: Éxito rotundo";
  
  const frase = construirFraseCarta(carta, "¿Volverá mi ex?", temas, anterior, 1);
  
  assert.ok(frase.includes("se conecta con lo que acabamos de ver"));
  assert.ok(frase.includes("La Luna"));
  assert.ok(frase.includes("desafío") || frase.includes("bloqueo") || frase.includes("desafío"));
});

test("construirFraseCarta usa posición correcta por índice", () => {
  const carta = { nombre: "El Carro", significado: "Victoria por voluntad", tipo: "mayor", palo: null };
  const temas = { principal: "general", etiqueta: "Consulta general", confianza: "media", secundarios: [], senales: [] };
  
  const frase0 = construirFraseCarta(carta, "pregunta", temas, "", 0);
  const frase2 = construirFraseCarta(carta, "pregunta", temas, "", 2);
  const frase9 = construirFraseCarta(carta, "pregunta", temas, "", 9);
  
  assert.ok(frase0.includes("presente"));
  assert.ok(frase2.includes("raíz"));
  assert.ok(frase9.includes("desenlace"));
});

test("construirFraseCarta maneja carta sin palo ni tipo", () => {
  const carta = { nombre: "Carta Test", significado: "Significado test", tipo: undefined, palo: undefined };
  const temas = { principal: "general", etiqueta: "Consulta general", confianza: "media", secundarios: [], senales: [] };
  
  const frase = construirFraseCarta(carta, "pregunta", temas, "", 0);
  
  assert.ok(frase.includes("Carta Test"));
  assert.ok(frase.includes("presente"));
});