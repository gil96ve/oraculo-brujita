/**
 * READING ENGINE — Motor de contexto y prompt para la lectura (puro, sin DOM, sin red)
 *
 * Mejora sobre la propuesta "TarotLens":
 *  - Clasifica la pregunta por dominio (acentos y plurales incluidos).
 *  - Añade capa de POSICIÓN: el mismo arcano no significa lo mismo en La Raíz que en El Entorno.
 *  - Añade capa de DOMINIO: amor, trabajo/dinero, decisión, salud, espiritual.
 *  - Trabaja por PARES (como la narración en voz), no carta por carta.
 *  - Mantiene la orientación como información INTERNA: nunca se menciona al consultante.
 *  - Incluye limpieza y control de calidad de la salida del modelo.
 */

import { construirBloquePromptEnriquecido, crearMemoriaVacia } from "./memory-engine.js";

// ============================================================
// NORMALIZACIÓN DE TEXTO
// ============================================================

export function normalizar(texto = "") {
  return String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Coincidencia por palabra completa. Un término terminado en "*" funciona como raíz
 * ("relacion*" acepta "relaciones"; "ex" no coincide con "excelente").
 */
function coincide(texto, termino) {
  const base = termino.endsWith("*") ? termino.slice(0, -1) : termino;
  const cola = termino.endsWith("*") ? "[a-z]*" : "";
  const patron = new RegExp(`(?:^|[^a-z0-9])${escaparRegex(base)}${cola}(?:[^a-z0-9]|$)`);
  return patron.test(texto);
}

// ============================================================
// DOMINIOS DE CONSULTA
// ============================================================

const REGLAS_DOMINIO = {
  amor: {
    etiqueta: "Amor y vínculos",
    pistas: [
      ["pareja", 3], ["novio", 3], ["novia", 3], ["relacion*", 3], ["amor", 3],
      ["corazon", 2], ["sentimiento*", 2], ["crush", 3], ["ligue", 2], ["ex", 2],
      ["celos", 3], ["infidelidad", 3], ["matrimonio", 3], ["boda", 3], ["sexo", 2],
      ["atraccion", 2], ["enamorad*", 3], ["me quiere", 3], ["me ama", 3],
      ["compromiso", 2], ["convivir", 2], ["ruptura", 2], ["engan*", 2],
      ["volver con", 3], ["olvidar", 1], ["distancia", 1], ["perdon", 2]
    ]
  },
  trabajo: {
    etiqueta: "Trabajo, dinero y carrera",
    pistas: [
      ["trabajo", 3], ["jefe", 3], ["empresa", 2], ["negocio", 3], ["dinero", 3],
      ["sueldo", 2], ["salario", 2], ["entrevista", 3], ["proyecto", 2], ["carrera", 2],
      ["estudio*", 2], ["examen", 2], ["inversion*", 3], ["deuda*", 3], ["cliente*", 2],
      ["ascenso", 3], ["empleo", 3], ["despido", 3], ["emprender", 3], ["factur*", 2],
      ["socio", 2], ["renuncia", 3], ["oferta", 2], ["contrato", 2], ["ahorro", 2],
      ["alquiler", 2], ["hipoteca", 3], ["pagar", 2], ["cobrar", 2]
    ]
  },
  decision: {
    etiqueta: "Decisión y encrucijada",
    pistas: [
      ["decidir", 3], ["decision*", 3], ["eleccion*", 3], ["opcion*", 2], ["camino*", 2],
      ["deberia", 3], ["conviene", 3], ["si o no", 3], ["dudo", 2], ["encrucijada", 3],
      ["que hago", 3], ["elegir", 2], ["vale la pena", 3], ["arriesgar", 2],
      ["dos caminos", 3], ["me lanzo", 3], ["acepto", 2], ["rechazo", 2]
    ]
  },
  salud: {
    etiqueta: "Salud y bienestar",
    pistas: [
      ["salud", 3], ["enfermedad", 3], ["ansiedad", 3], ["depresion", 3], ["energia", 2],
      ["bienestar", 2], ["dolor", 2], ["terapia", 2], ["cuerpo", 2], ["mente", 2],
      ["insomnio", 3], ["cansancio", 2], ["estres", 2], ["medico", 3], ["sintoma*", 2],
      ["embarazo", 3], ["dieta", 2], ["descanso", 2]
    ]
  },
  espiritual: {
    etiqueta: "Propósito y espiritualidad",
    pistas: [
      ["proposito", 3], ["alma", 3], ["espiritual*", 3], ["destino", 3], ["karma", 3],
      ["meditacion*", 3], ["sentido", 2], ["mision", 2], ["crecimiento", 2],
      ["senal*", 2], ["guia", 2], ["fe", 2], ["aprendizaje", 2], ["camino de vida", 3]
    ]
  }
};

function puntuar(texto, pistas) {
  let puntaje = 0;
  const encontradas = [];
  for (const [termino, peso] of pistas) {
    if (coincide(texto, termino)) {
      puntaje += peso;
      encontradas.push(termino.replace(/\*$/, ""));
    }
  }
  return { puntaje, encontradas };
}

/**
 * Clasifica la pregunta del consultante.
 * @returns {{id:string, etiqueta:string, puntaje:number, confianza:"alta"|"media"|"baja",
 *            secundarios:Array<{id:string,etiqueta:string,puntaje:number}>, senales:string[]}}
 */
export function clasificarPregunta(pregunta = "") {
  const texto = normalizar(pregunta);
  const resultados = Object.entries(REGLAS_DOMINIO)
    .map(([id, regla]) => {
      const { puntaje, encontradas } = puntuar(texto, regla.pistas);
      return { id, etiqueta: regla.etiqueta, puntaje, encontradas };
    })
    .sort((a, b) => b.puntaje - a.puntaje);

  const principal = resultados[0];
  const senales = [];
  if (coincide(texto, "cuando") || coincide(texto, "plazo") || coincide(texto, "fecha") || coincide(texto, "mes")) {
    senales.push("pide tiempo");
  }
  if (coincide(texto, "deberia") || coincide(texto, "conviene") || coincide(texto, "si o no") || coincide(texto, "vale la pena")) {
    senales.push("pide una decisión");
  }
  if (coincide(texto, "urgente") || coincide(texto, "cuanto antes") || coincide(texto, "no puedo mas")) {
    senales.push("urgencia");
  }

  if (!principal || principal.puntaje === 0) {
    return { id: "general", etiqueta: "Consulta general", puntaje: 0, confianza: "baja", secundarios: [], senales };
  }

  const secundarios = resultados
    .slice(1)
    .filter(r => r.puntaje >= 2 && r.puntaje >= principal.puntaje * 0.5)
    .map(({ id, etiqueta, puntaje }) => ({ id, etiqueta, puntaje }));

  const confianza = principal.puntaje >= 6 ? "alta" : principal.puntaje >= 3 ? "media" : "baja";

  return {
    id: principal.id,
    etiqueta: principal.etiqueta,
    puntaje: principal.puntaje,
    confianza,
    secundarios,
    senales
  };
}

// ============================================================
// CAPA DE POSICIÓN (Cruz Celta del proyecto)
// ============================================================

export const POSICIONES = [
  { n: 1, nombre: "El Presente", funcion: "qué está pasando ya, sin adornos", papel: "situación" },
  { n: 2, nombre: "El Desafío", funcion: "qué se opone o frena, dónde está la fricción", papel: "obstáculo" },
  { n: 3, nombre: "La Raíz", funcion: "qué lo sostiene por debajo, causa poco consciente", papel: "causa" },
  { n: 4, nombre: "El Pasado Reciente", funcion: "qué se está cerrando y todavía pesa", papel: "residuo" },
  { n: 5, nombre: "La Corona", funcion: "qué se busca conscientemente, el ideal", papel: "meta" },
  { n: 6, nombre: "El Futuro Inmediato", funcion: "qué se mueve en las próximas semanas", papel: "tendencia" },
  { n: 7, nombre: "Tu Actitud", funcion: "cómo se está posicionando la persona", papel: "postura" },
  { n: 8, nombre: "El Entorno", funcion: "qué presión o apoyo viene de fuera", papel: "contexto" },
  { n: 9, nombre: "Esperanzas y Temores", funcion: "qué desea y qué teme, a menudo lo mismo", papel: "deseo" },
  { n: 10, nombre: "El Desenlace", funcion: "hacia dónde apunta si nada cambia", papel: "síntesis" }
];

export const PARES = [
  { a: 1, b: 2, titulo: "El nudo", lectura: "qué pasa y qué lo frena" },
  { a: 3, b: 8, titulo: "El suelo", lectura: "qué lo sostiene por debajo y qué presión viene de fuera" },
  { a: 4, b: 6, titulo: "El movimiento", lectura: "qué se está cerrando y qué empieza a entrar" },
  { a: 5, b: 10, titulo: "La dirección", lectura: "qué buscas conscientemente y hacia dónde apunta el desenlace" },
  { a: 7, b: 9, titulo: "La persona", lectura: "cómo te posicionas y qué deseas o temes" }
];

// ============================================================
// CAPA DE DOMINIO (energía del palo en cada terreno)
// ============================================================

const ENERGIA_PALO = {
  mayor: {
    etiqueta: "Arcano mayor",
    base: "lección de vida; mueve el eje, no un detalle",
    amor: "un aprendizaje de fondo en el vínculo",
    trabajo: "un cambio de etapa profesional o vocacional",
    decision: "una encrucijada que toca valores, no solo conveniencia",
    salud: "un proceso de fondo que pide mirada amplia",
    espiritual: "una prueba de sentido: qué estás aprendiendo",
    general: "un tema mayor que ordena el resto"
  },
  bastos: {
    etiqueta: "Bastos (fuego)",
    base: "fuego: impulso, acción, deseo de mover",
    amor: "pasión, iniciativa, deseo de conquistar",
    trabajo: "empuje, proyecto, competencia",
    decision: "actuar ya o medir el impulso",
    salud: "energía disponible y desgaste",
    espiritual: "voluntad puesta a prueba",
    general: "acción y energía"
  },
  copas: {
    etiqueta: "Copas (agua)",
    base: "agua: emoción, vínculo, lo que se siente",
    amor: "afecto, intimidad, lo que se da y se recibe",
    trabajo: "clima humano, vocación, satisfacción",
    decision: "decidir por lo que sientes, no solo por lo que conviene",
    salud: "estado emocional y descanso",
    espiritual: "fe y sensibilidad",
    general: "emociones y vínculos"
  },
  espadas: {
    etiqueta: "Espadas (aire)",
    base: "aire: mente, palabra, conflicto",
    amor: "comunicación, verdad, roces",
    trabajo: "estrategia, presión, decisiones",
    decision: "cortar, definir, decir que no",
    salud: "mente inquieta, estrés, insomnio",
    espiritual: "verdad que incomoda",
    general: "pensamiento y decisiones"
  },
  oros: {
    etiqueta: "Oros (tierra)",
    base: "tierra: materia, tiempo, cuerpo, dinero",
    amor: "estabilidad, compromiso práctico, rutina",
    trabajo: "dinero, oficio, constancia",
    decision: "coste real y beneficio concreto",
    salud: "cuerpo, hábitos, descanso",
    espiritual: "lo que se construye con paciencia",
    general: "lo material y lo concreto"
  }
};

const FASE_NUMERO = {
  as: "inicio puro: semilla, primera chispa",
  dos: "dualidad: elección, vínculo de a dos, equilibrio inestable",
  tres: "primer resultado: algo se expande o aparece un tercero",
  cuatro: "estabilización o encierro: se fija o se atasca",
  cinco: "crisis: fricción, pérdida, ajuste",
  seis: "tránsito: se recupera el equilibrio o se cambia de lugar",
  siete: "evaluación: estrategia, espera activa, balance",
  ocho: "movimiento: repetición, aprendizaje, velocidad",
  nueve: "casi al final: desgaste o logro a un paso",
  diez: "cierre de ciclo: plenitud o exceso",
  sota: "mensaje joven: curiosidad, comienzo torpe",
  caballero: "movimiento decidido: alguien actúa",
  reina: "madurez receptiva: cuidado y dominio interno",
  rey: "madurez externa: autoridad y dominio del terreno"
};

function energiaDeCarta(carta) {
  const clave = carta.palo ? String(carta.palo).toLowerCase() : "mayor";
  return ENERGIA_PALO[clave] || ENERGIA_PALO.mayor;
}

function faseDeCarta(carta) {
  if (!carta.palo) return "arcano mayor: pesa más que el resto y habla de fondo";
  const rango = normalizar(carta.nombre).split(" ")[0];
  return FASE_NUMERO[rango] || "fase intermedia del palo";
}

function cartaPorPosicion(tirada, n) {
  return tirada.find(c => c.posicion && c.posicion.startsWith(`${n}.`)) || tirada[n - 1];
}

// ============================================================
// CONTEXTO (RAG) — lo que recibe el modelo
// ============================================================

/**
 * Construye el bloque de contexto: pregunta + dominio + pares + las 10 cartas
 * con su función de posición y su lectura de dominio.
 */
export function construirContexto(tirada, pregunta, dominio = clasificarPregunta(pregunta)) {
  const lineas = [];

  lineas.push("PREGUNTA LITERAL DEL CONSULTANTE");
  lineas.push(`"${String(pregunta || "").trim()}"`);
  lineas.push("");
  lineas.push(`DOMINIO DETECTADO: ${dominio.etiqueta} (confianza ${dominio.confianza})`);
  if (dominio.secundarios && dominio.secundarios.length) {
    lineas.push(`Dominio secundario: ${dominio.secundarios.map(d => d.etiqueta).join(", ")}`);
  }
  if (dominio.senales && dominio.senales.length) {
    lineas.push(`Señales de la pregunta: ${dominio.senales.join(", ")}`);
  }
  lineas.push("");
  lineas.push("REGLA DE LECTURA");
  lineas.push("Cada posición responde una pregunta distinta: el mismo arcano cambia de sentido según dónde cae.");
  lineas.push("La orientación de cada carta ya está aplicada en su significado. Es información interna: no la menciones.");
  lineas.push("");
  lineas.push("PARES DE TRABAJO (piensa estos cruces antes de escribir)");
  for (const par of PARES) {
    const ca = cartaPorPosicion(tirada, par.a);
    const cb = cartaPorPosicion(tirada, par.b);
    lineas.push(`- ${par.titulo} (${par.a}+${par.b}): ${ca ? ca.nombre : "?"} + ${cb ? cb.nombre : "?"} → ${par.lectura}.`);
  }
  lineas.push("");
  lineas.push("CARTAS (10 posiciones de la Cruz Celta)");

  tirada.forEach((carta, i) => {
    const pos = POSICIONES[i] || { nombre: carta.posicion, funcion: "función de la posición" };
    const energia = energiaDeCarta(carta);
    lineas.push("");
    lineas.push(`[${pos.n}] ${pos.nombre} — ${pos.funcion}`);
    lineas.push(`    Carta: ${carta.nombre}`);
    lineas.push(`    Significado aplicado: ${carta.significado}`);
    lineas.push(`    Lente de palo: ${energia.etiqueta} → ${energia[dominio.id] || energia.general}`);
    lineas.push(`    Fase: ${faseDeCarta(carta)}`);
  });

  return lineas.join("\n");
}

// ============================================================
// PROMPT COMPLETO
// ============================================================

/**
 * Devuelve el prompt listo para el modelo y las piezas usadas.
 * @returns {{prompt:string, contexto:string, dominio:object}}
 */
export function construirPromptLectura(tirada, pregunta, opciones = {}) {
  const dominio = clasificarPregunta(pregunta);
  const contexto = construirContexto(tirada, pregunta, dominio);

  const promptBase = [
    "ROL",
    "Eres la Brujita del Oráculo: cartomántica con años de práctica, cálida, directa y simbólica. No predices el futuro como certeza: lees tendencias, tensiones y posibilidades para que la persona decida con más claridad.",
    "",
    "PREGUNTA",
    `"${String(pregunta || "").trim()}"`,
    "",
    "CONTEXTO DE LA TIRADA (uso interno; no lo repitas ni lo enumeres)",
    contexto,
    "",
    "TAREA: SÍNTESIS BREVE (la pasada carta por carta YA se narró antes)",
    "Devuelve SOLO una síntesis de 2 a 4 frases seguidas que:",
    "1) Responda directamente la pregunta del consultante.",
    "2) Conecte las cartas clave entre sí (núcleo 1+2, raíz/entorno 3+8, horizonte 6, desenlace 10) sin dar definiciones genéricas ni enumerar carta por carta.",
    "3) Use lenguaje condicional y de tendencia: \"podría\", \"tiende a\", \"sugiere\", \"si nada cambia\". Nunca prometas ni sentencies.",
    "4) Cierre devolviendo agencia: por ejemplo \"la decisión es tuya\" u \"observa y decide\".",
    "",
    "REGLAS OBLIGATORIAS",
    "- La posición y la orientación son información INTERNA: úsalas para interpretar, pero NUNCA las menciones, ni las numeres, ni digas \"invertida\" ni \"al derecho\".",
    "- No repitas la pasada carta por carta ni empieces enumerando cartas.",
    "- No uses títulos ###, listas, viñetas, numeración ni negritas.",
    "- No incluyas \"Lectura General\", no uses \"Frase para recordar\" y no añadas llamadas a la acción ni CTA.",
    "- Nada de fatalismo ni certezas: evita \"nunca\", \"jamás\", \"siempre\", \"definitivamente\" y \"va a pasar\".",
    "- No des consejo médico, legal ni financiero; si el tema lo roza, sugiere apoyo profesional.",
    "- Español neutro, tuteo, tono humano y frases cortas: esta síntesis se escucha en voz alta.",
    "- Sin emojis, sin hashtags, sin negritas y sin markdown.",
    "",
    "FORMATO DE SALIDA",
    "Solo la síntesis dirigida al consultante: 2 a 4 frases seguidas, sin títulos ni listas. Responde únicamente con esa síntesis."
  ].join("\n");

  const memoria = opciones.memoria || crearMemoriaVacia();
  const bloque = construirBloquePromptEnriquecido({
    pregunta,
    dominio: dominio.id,
    tirada,
    memoria,
    horaLocal: opciones.horaLocal || ""
  });
  const prompt = `${promptBase}\n\n---\n${bloque.texto}`;

  return {
    prompt,
    contexto,
    dominio,
    variables: bloque.variables,
    guiaEstilo: bloque.guia,
    variantIndex: bloque.variantIndex
  };
}

// ============================================================
// LIMPIEZA Y CONTROL DE CALIDAD DE LA SALIDA
// ============================================================

const PATRONES_FUGA = [
  [/\([^)]*(?:invertid[ao]|al derecho|boca abajo|al rev[eé]s)[^)]*\)/gi, ""],
  [/\b(?:invertid[ao]s?|al derecho|boca abajo|al rev[eé]s)\b/gi, ""],
  [/\ben (?:la )?posici[oó]n\s*(?:n[uú]mero\s*)?\d{1,2}\b\s*[:,]?/gi, ""],
  [/\bposici[oó]n\s*(?:n[uú]mero\s*)?\d{1,2}\b\s*[:,]?/gi, ""],
  [/\b(?:la )?carta\s*(?:n[uú]mero\s*)?\d{1,2}\b\s*[:,]?/gi, ""]
];

/**
 * Elimina cualquier fuga de posición u orientación y normaliza espacios.
 */
export function limpiarSalida(texto = "") {
  let limpio = String(texto);
  for (const [patron, reemplazo] of PATRONES_FUGA) {
    limpio = limpio.replace(patron, reemplazo);
  }
  return limpio
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/([,.;:])\1+/g, "$1")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Evalúa una SÍNTESIS breve (2-4 frases) antes de mostrarla.
 * No exige "Lectura General" ni un mínimo de nombres de carta: la pasada
 * carta por carta ya se narró antes y la síntesis solo debe cerrar y responder.
 * "graves" obligan a usar el fallback local breve; "avisos" solo informan.
 */
export function evaluarSintesis(texto, { pregunta = "", tirada = [] } = {}) {
  const limpio = String(texto || "").trim();
  const graves = [];
  const avisos = [];

  if (!limpio) graves.push("vacia");

  if (/(?:invertid[ao]s?|al derecho|boca abajo|al rev[eé]s|posici[oó]n\s*(?:n[uú]mero\s*)?\d{1,2}|carta\s*(?:n[uú]mero\s*)?\d{1,2})/i.test(limpio)) {
    graves.push("menciona_posicion_u_orientacion");
  }

  if (/\b(?:nunca|jam[aá]s|siempre va a|definitivamente|sin duda va a|te va a pasar|va a pasar|no hay salida|irreversible)\b/i.test(limpio)) {
    graves.push("determinista");
  }

  if (/###|\bfrase para recordar\b|\blectura general\b/i.test(limpio)) {
    graves.push("formato_heredado");
  }

  const nombres = (tirada || []).map(c => c && c.nombre).filter(Boolean);
  const mencionadas = nombres.filter(nombre => limpio.includes(nombre));

  if (/\b(?:podr[ií]as|deber[ií]as|ser[ií]a bueno)\b/i.test(limpio)) {
    avisos.push("consejo_vago");
  }

  const palabras = limpio.split(/\s+/).filter(Boolean).length;
  if (palabras < 20) avisos.push("corta");
  if (palabras > 140) graves.push("larga");

  return {
    ok: graves.length === 0,
    graves,
    avisos,
    mencionadas,
    palabras,
    pregunta: String(pregunta || "")
  };
}

/**
 * Alias histórico: la lectura pedida por la app ya es una síntesis breve.
 */
export function evaluarLectura(texto, opciones = {}) {
  return evaluarSintesis(texto, opciones);
}

/**
 * Fallback local breve (2-4 frases) coherente con la pasada carta por carta:
 * responde la pregunta, conecta cartas clave y cierra devolviendo agencia.
 */
export function generarSintesisLocal(tirada = [], pregunta = "") {
  const lista = Array.isArray(tirada) ? tirada : [];
  const porPos = (n) => lista.find(c => c && c.posicion && String(c.posicion).startsWith(`${n}.`)) || lista[n - 1];
  const nombre = (c) => (c && c.nombre ? c.nombre : "una carta clave");
  const sentido = (c) => {
    const s = String(c && c.significado ? c.significado : "un cambio de fondo").trim().replace(/[.]+$/, "");
    return s ? s.charAt(0).toLowerCase() + s.slice(1) : "un cambio de fondo";
  };
  const preguntaLimpia = String(pregunta || "").trim();
  const inicio = preguntaLimpia ? `Sobre "${preguntaLimpia}", ` : "";
  const presente = porPos(1);
  const desafio = porPos(2);
  const raiz = porPos(3);
  const futuro = porPos(6);
  const entorno = porPos(8);
  const desenlace = porPos(10);

  return [
    `${inicio}${nombre(presente)} sugiere que ${sentido(presente)}, mientras ${nombre(desafio)} marca la tensión que tiende a frenar el paso.`,
    `En la base, ${nombre(raiz)} y ${nombre(entorno)} conectan lo que sostiene el asunto con la presión del entorno.`,
    `Hacia adelante, ${nombre(futuro)} tiende a mover el panorama y ${nombre(desenlace)} apunta a ${sentido(desenlace)} si nada cambia.`,
    "Tómalo como una tendencia para observar, no como una sentencia: la decisión es tuya."
  ].join(" ");
}

/**
 * Guion de voz por pares: reutiliza la misma lógica que el prompt
 * para que lo que se dice y lo que se escribe no se contradigan.
 */
export function construirGuionPares(tirada) {
  return PARES.map(par => ({
    titulo: par.titulo,
    intencion: par.lectura,
    cartas: [cartaPorPosicion(tirada, par.a), cartaPorPosicion(tirada, par.b)].filter(Boolean)
  }));
}

// ============================================================
// FUNCIONES PARA EL FLUJO DE VOZ EN APP.JS (una carta a la vez)
// ============================================================

/**
 * Clasifica el dominio de la pregunta para la lectura en voz.
 * Reutiliza la lógica de clasificarPregunta pero devuelve una estructura simplificada.
 */
export function clasificarDominioLectura(pregunta = "") {
  const dominio = clasificarPregunta(pregunta);
  return {
    principal: dominio.id,
    etiqueta: dominio.etiqueta,
    confianza: dominio.confianza,
    secundarios: (dominio.secundarios || []).map(s => s.id),
    senales: dominio.senales || []
  };
}

/**
 * Construye la frase que se dice en voz para cada carta individual.
 * @param {Object} carta - { nombre, significado, posicion, invertida, tipo, palo }
 * @param {string} pregunta - Pregunta literal del consultante
 * @param {Object} temas - Resultado de clasificarDominioLectura
 * @param {string} anterior - Texto de la carta anterior para conectar
 * @param {number} indice - Índice 0-9 de la carta en la tirada
 */
export function construirFraseCarta(carta, pregunta, temas, anterior, indice) {
  const POSICIONES_CORTA = [
    "Presente", "Desafío", "Raíz", "Pasado", "Corona",
    "Futuro", "Actitud", "Entorno", "Esperanzas", "Desenlace"
  ];
  const posicion = POSICIONES_CORTA[indice] || `carta ${indice + 1}`;

  // Conectar con la anterior si hay algo previo
  const puente = anterior
    ? " Esto se conecta con lo que acabamos de ver: "
    : "";

  // Lenguaje según dominio para la frase de esta carta
  const lente = lentePorDominio(temas.principal, carta);

  return `${puente}En el ${posicion.toLowerCase()}, ${carta.nombre} muestra ${lente}. ${carta.significado}`;
}

function lentePorDominio(dominio, carta) {
  const clave = (carta.palo || carta.tipo || "").toLowerCase();
  const esMayor = carta.tipo === "mayor" || !carta.palo;

  const MAPA = {
    amor: {
      mayor: "un aprendizaje de fondo en el vínculo",
      bastos: "pasión, iniciativa o deseo de mover algo",
      copas: "afecto, intimidad o lo que se da y recibe",
      espadas: "comunicación, verdad o roces mentales",
      oros: "estabilidad, compromiso práctico o rutina"
    },
    trabajo: {
      mayor: "un cambio de etapa profesional",
      bastos: "empuje, proyecto o competencia",
      copas: "clima humano, vocación o satisfacción",
      espadas: "estrategia, presión o decisión clara",
      oros: "dinero, oficio o constancia"
    },
    decision: {
      mayor: "una encrucijada de valores",
      bastos: "actuar ya o medir el impulso",
      copas: "decidir por lo que sientes",
      espadas: "cortar, definir o decir que no",
      oros: "coste real y beneficio concreto"
    },
    salud: {
      mayor: "un proceso de fondo que pide mirada amplia",
      bastos: "energía disponible y desgaste",
      copas: "estado emocional y descanso",
      espadas: "mente inquieta, estrés o insomnio",
      oros: "cuerpo, hábitos y descanso"
    },
    espiritual: {
      mayor: "una prueba de sentido",
      bastos: "voluntad puesta a prueba",
      copas: "fe y sensibilidad",
      espadas: "verdad que incomoda",
      oros: "lo que se construye con paciencia"
    },
    general: {
      mayor: "un tema mayor que ordena el resto",
      bastos: "acción y energía",
      copas: "emociones y vínculos",
      espadas: "pensamiento y decisiones",
      oros: "lo material y lo concreto"
    }
  };

  const dominioMapa = MAPA[dominio] || MAPA.general;
  return dominioMapa[clave] || dominioMapa.mayor;
}

export { lentePorDominio };

// Exportaciones principales ya están en memory-engine.js
