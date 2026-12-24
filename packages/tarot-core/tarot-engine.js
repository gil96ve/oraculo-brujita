/**
 * TAROT ENGINE — Lógica pura del Tarot (sin DOM, sin red)
 * Testable, portable, determinista (salvo crypto.getRandomValues)
 */

import { clasificarPregunta } from "./reading-engine.js";
import { DECK, SPREADS } from "./contract.js";

// ============================================================
// DATOS DEL CONTRATO (78 cartas)
// ============================================================

const ARC_MAYORES = DECK
  .filter(carta => carta.tipo === "mayor")
  .map(({ nombre, der, inv }) => [nombre, der, inv]);

const ARCANOS_MENORES = DECK
  .filter(carta => carta.tipo === "menor")
  .reduce((porPalo, { numero, der, inv, palo }) => {
    if (!porPalo[palo]) porPalo[palo] = [];
    porPalo[palo].push([numero, der, inv]);
    return porPalo;
  }, {});

const POSICIONES_CRUZ_CELTA = SPREADS.cruz_celta.positions.map(p => p.label);

const MAZO_COMPLETO = DECK; // 78 cartas

// ============================================================
// UTILIDADES DE ALEATORIEDAD CRIPTOGRÁFICA
// ============================================================

/**
 * Entero uniforme en [0, max) usando crypto y rechazo de muestras.
 * El rechazo evita el sesgo del módulo (2^32 no es múltiplo exacto de max).
 */
function aleatorioSeguro(max) {
  if (!Number.isInteger(max) || max <= 0) {
    throw new RangeError("aleatorioSeguro necesita un entero positivo");
  }
  const cripto = globalThis.crypto;
  if (!cripto || typeof cripto.getRandomValues !== "function") {
    throw new Error("El navegador no ofrece crypto.getRandomValues; no se puede barajar con seguridad.");
  }

  const rango = 0x100000000;
  const limite = Math.floor(rango / max) * max;
  const buffer = new Uint32Array(1);
  let valor;
  do {
    cripto.getRandomValues(buffer);
    valor = buffer[0];
  } while (valor >= limite);

  return valor % max;
}

/** Fisher-Yates parcial: mezcla todo y devuelve las primeras `cantidad` posiciones. */
function barajarIndices(cantidad, total) {
  if (cantidad > total) throw new RangeError("No se pueden sacar más cartas que las del mazo");
  const indices = Array.from({ length: total }, (_, i) => i);
  for (let i = total - 1; i > 0; i--) {
    const j = aleatorioSeguro(i + 1);
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }
  return indices.slice(0, cantidad);
}

/**
 * Orientación 50/50 real, independiente por carta.
 * No se usa un porcentaje fijo tipo 35 %: cada carta tiene la misma probabilidad.
 */
function orientacionAleatoria() {
  return aleatorioSeguro(2) === 1; // true = invertida (información interna)
}

// ============================================================
// EXTRACCIÓN DE TIRADA (10 cartas únicas)
// ============================================================

/**
 * Extrae 10 cartas únicas para Cruz Celta
 * @returns {Array<{posicion, nombre, invertida, significado, tipo, palo?}>}
 */
export function extraerTiradaCruzCelta() {
  const indices = barajarIndices(10, MAZO_COMPLETO.length);

  return indices.map((idx, i) => {
    const invertida = orientacionAleatoria();
    const carta = MAZO_COMPLETO[idx];
    return {
      posicion: POSICIONES_CRUZ_CELTA[i],
      nombre: carta.nombre,
      invertida,
      significado: invertida ? carta.inv : carta.der,
      tipo: carta.tipo,
      palo: carta.palo
    };
  });
}

// ============================================================
// RESUMEN PARA PROMPT DE IA
// ============================================================

/**
 * Genera resumen textual para el prompt del LLM
 */
export function generarResumenTirada(tirada) {
  return tirada.map(c =>
    `${c.nombre}: ${c.significado}`
  ).join("\n");
}

// ============================================================
// LECTURA DE DEMOSTRACIÓN (sin IA)
// ============================================================

/**
 * Genera una lectura de demostración local a partir de la tirada y la pregunta.
 * Se usa en modo demo (?demo=1) cuando no hay ningún motor IA configurado.
 */
/**
 * Genera una lectura general final (siempre disponible, sin IA).
 * Responde la pregunta del consultante según las cartas clave.
 */
function contarPor(arr, fn) {
  const m = new Map();
  for (const x of arr) { const k = fn(x); if(!k) continue; m.set(k, (m.get(k)||0)+1); }
  return m;
}

export function analizarCombinaciones(tirada) {
  const porPos = (n) => tirada.find(c => c.posicion.startsWith(`${n}.`)) || tirada[n - 1];
  const p = (n) => porPos(n);
  const nombre = (c) => c ? c.nombre : "carta";
  const lineas = [];

  // Cruces clave. Sin números de posición ni orientación: eso es información interna.
  lineas.push(`${nombre(p(1))} con ${nombre(p(2))} marca el centro del asunto: lo que vives y lo que se le opone.`);
  lineas.push(`${nombre(p(3))} con ${nombre(p(8))} muestra la causa de fondo y la influencia del entorno.`);
  lineas.push(`${nombre(p(4))} se aleja mientras ${nombre(p(6))} señala lo que se acerca.`);
  lineas.push(`${nombre(p(5))} apunta a lo que buscas y ${nombre(p(10))} marca hacia dónde puede ir el desenlace.`);
  lineas.push(`${nombre(p(7))} refleja tu postura y ${nombre(p(9))} deja ver lo que deseas y temes.`);

  // Patrones por palo/tipo (sin contar invertidas: la orientación no se verbaliza).
  const palos = contarPor(tirada, c => c.palo || c.tipo);
  const dominante = [...palos.entries()].sort((a,b)=>b[1]-a[1])[0];
  if (dominante && dominante[1] >= 3) {
    const mapa = { bastos:"acción, energía y conflicto", copas:"emociones y vínculos", espadas:"mente, decisiones y tensión", oros:"materia, trabajo y estabilidad", mayor:"lecciones de vida y cambios importantes" };
    lineas.push(`Patrón dominante: ${dominante[0]} (${dominante[1]} cartas) → énfasis en ${mapa[dominante[0]] || "un tema marcado"}.`);
  }

  const mayores = tirada.filter(c => c.tipo === "mayor").length;
  if (mayores >= 4) lineas.push(`Alto número de Arcanos Mayores (${mayores}): tema de vida importante, no algo menor.`);

  return lineas;
}

const CONSEJO_POR_DOMINIO = {
  amor: "Di en voz alta lo que necesitas y ponle fecha a esa conversación esta semana.",
  trabajo: "Elige una acción concreta sobre tu trabajo o tu dinero y ejecútala antes del viernes.",
  decision: "Escribe las dos opciones con su coste real y decide antes de que acabe la semana.",
  salud: "Fija un hábito de descanso y busca apoyo profesional si el malestar continúa.",
  espiritual: "Reserva un rato a solas y escribe qué te está pidiendo esta etapa.",
  general: "Elige una acción pequeña, concreta y verificable, y hazla esta semana."
};

export function generarLecturaGeneral(tirada, pregunta) {
  const porPos = (n) => tirada.find(c => c.posicion.startsWith(`${n}.`)) || tirada[n - 1];
  const presente = porPos(1);
  const desafio = porPos(2);
  const raiz = porPos(3);
  const pasado = porPos(4);
  const corona = porPos(5);
  const futuro = porPos(6);
  const actitud = porPos(7);
  const entorno = porPos(8);
  const esperanzas = porPos(9);
  const desenlace = porPos(10);
  const nombreCarta = (c) => c ? c.nombre : "una carta clave";
  const sentido = (c) => c ? c.significado.toLowerCase() : "un cambio importante";
  const dominio = clasificarPregunta(pregunta);
  const consejo = CONSEJO_POR_DOMINIO[dominio.id] || CONSEJO_POR_DOMINIO.general;
  const combos = analizarCombinaciones(tirada).slice(0, 5).map(x => `- ${x}`).join("\n");

  return `### Lectura General
Tu pregunta fue: "${pregunta}". La tirada responde desde el centro: ${nombreCarta(presente)} muestra lo que vives y ${nombreCarta(desafio)} lo que lo frena.
En la base, ${nombreCarta(raiz)} explica el origen, mientras ${nombreCarta(entorno)} añade la presión del entorno.
Lo que se cierra es ${nombreCarta(pasado)}; lo que entra es ${nombreCarta(futuro)}: ${sentido(futuro)}.
Tu postura la marca ${nombreCarta(actitud)}. Buscas ${nombreCarta(corona)} y a la vez deseas o temes ${nombreCarta(esperanzas)}.
Desenlace probable (tendencia, no sentencia): ${nombreCarta(desenlace)} indica ${sentido(desenlace)}.
Si sigues el camino actual, la respuesta a tu pregunta se orienta hacia ese desenlace.
Claves de combinación:
${combos}
Consejo: ${consejo}`;
}

export function generarLecturaDemo(tirada, pregunta) {
  const resumen = generarResumenTirada(tirada);
  const general = generarLecturaGeneral(tirada, pregunta);
  const porPos = (n) => tirada.find(c => c.posicion.startsWith(`${n}.`)) || tirada[n - 1];
  const presente = porPos(1);
  const desafio = porPos(2);
  const raiz = porPos(3);
  const futuro = porPos(6);
  const entorno = porPos(8);

  const nombreCarta = (c) => c ? c.nombre : "una carta clave";
  const sentido = (c) => c ? c.significado.toLowerCase() : "un cambio importante";

  return `### Diagnóstico Central
Tu pregunta fue: "${pregunta}".
El presente lo marca ${nombreCarta(presente)}, que habla de ${sentido(presente)}.
El desafío que la cruza es ${nombreCarta(desafio)}, y ahí se concentra la tensión.

### Lo Oculto y el Entorno
En la raíz aparece ${nombreCarta(raiz)}, mostrando lo que sostiene esta situación por dentro.
El entorno se refleja en ${nombreCarta(entorno)}, así que no todo depende solo de ti.

### Línea Temporal (Pasado-Futuro)
Lo que viene en el corto plazo se asoma con ${nombreCarta(futuro)}: ${sentido(futuro)}.
Esto indica un movimiento gradual, no un salto brusco.

${general}

Consejo: elige una acción concreta esta semana que esté alineada con lo que quieres y sosténla.

Resumen de la tirada:
${resumen}

(LECTURA DE DEMOSTRACIÓN generada localmente, sin conexión con un modelo de IA.)`;
}

// ============================================================
// EXPORTS ADICIONALES PARA TESTING/DEBUG
// ============================================================

export { MAZO_COMPLETO, POSICIONES_CRUZ_CELTA, ARC_MAYORES, ARCANOS_MENORES };
export const TOTAL_CARTAS = MAZO_COMPLETO.length; // 78