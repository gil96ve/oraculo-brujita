/**
 * TAROT ENGINE — Lógica pura del Tarot (sin DOM, sin red)
 * Testable, portable, determinista (salvo crypto.getRandomValues)
 */

// ============================================================
// DATOS: ARCANOS MAYORES Y MENORES (78 cartas)
// ============================================================

const ARC_MAYORES = [
  ["0. El Loco", "Nuevos comienzos, salto de fe, espontaneidad", "Imprudencia, bloqueo, miedo a avanzar"],
  ["I. El Mago", "Poder personal, iniciativa, recursos disponibles", "Manipulación, talento desperdiciado, engaño"],
  ["II. La Sacerdotisa", "Intuición, secretos revelados, sabiduría interior", "Secretos ocultos, desconexión, superficialidad"],
  ["III. La Emperatriz", "Abundancia, fertilidad, creación, atracción", "Dependencia, bloqueo creativo, estancamiento"],
  ["IV. El Emperador", "Estructura, autoridad, estabilidad, control", "Rigidez, tiranía, falta de disciplina"],
  ["V. El Sumo Sacerdote", "Tradición, consejo sabio, compromiso formal", "Dogmatismo, rebeldía sin causa, mal consejo"],
  ["VI. Los Enamorados", "Elección importante, unión, alineación de valores", "Indecisión, desarmonía, tentación engañosa"],
  ["VII. El Carro", "Victoria por voluntad, avance rápido, determinación", "Falta de dirección, agresión, pérdida de control"],
  ["VIII. La Fuerza", "Dominio interno, coraje suave, resiliencia", "Duda propia, debilidad, impulsividad"],
  ["IX. El Ermitaño", "Introspección, búsqueda de verdad, pausa necesaria", "Aislamiento excesivo, soledad no deseada"],
  ["X. La Rueda de la Fortuna", "Cambio de ciclo, destino, golpe de suerte", "Resistencia al cambio, mala racha pasajera"],
  ["XI. La Justicia", "Verdad, equilibrio, consecuencia kármica justa", "Injusticia, desequilibrio, evitar responsabilidad"],
  ["XII. El Colgado", "Nueva perspectiva, pausa estratégica, entrega", "Estancamiento inútil, sacrificio en vano"],
  ["XIII. La Muerte", "Transformación profunda, cierre definitivo, renacer", "Miedo a soltar, resistencia al fin de ciclo"],
  ["XIV. La Templanza", "Alquimia, paciencia, sanación y equilibrio", "Excesos, impaciencia, falta de armonía"],
  ["XV. El Diablo", "Atadura, deseo intenso, obsesión o apego material", "Liberación de cadenas, despertar de un vicio"],
  ["XVI. La Torre", "Ruptura repentina, revelación brusca, caída de falsedades", "Evitar lo inevitable, miedo al desastre"],
  ["XVII. La Estrella", "Esperanza, guía, renovación y claridad", "Desánimo, falta de fe, desconexión"],
  ["XVIII. La Luna", "Ilusiones, miedos subconscientes, engaño oculto", "Claridad tras la confusión, verdad que sale a la luz"],
  ["XIX. El Sol", "Éxito rotundo, vitalidad, verdad y alegría", "Optimismo ciego, éxito retrasado"],
  ["XX. El Juicio", "Llamado interior, renacimiento, decisión definitiva", "Duda, negarse a escuchar la verdad"],
  ["XXI. El Mundo", "Culminación exitosa, cierre de ciclo, plenitud", "Ciclo inconcluso, falta de cierre"]
];

const ARCANOS_MENORES = {
  Bastos: [
    ["As", "Impulso creativo, inicio apasionado", "Falta de energía, retraso"],
    ["Dos", "Planificación, visión futura", "Miedo a salir de zona de confort"],
    ["Tres", "Expansión, primeros frutos", "Obstáculos en planes, demoras"],
    ["Cuatro", "Celebración, estabilidad hogar", "Inestabilidad, tensión interna"],
    ["Cinco", "Competencia, roce de egos", "Evitar conflicto, caos interno"],
    ["Seis", "Triunfo público, reconocimiento", "Ego herido, caída tras éxito"],
    ["Siete", "Defensa de posición, coraje", "Rendirse ante presión"],
    ["Ocho", "Rapidez, noticias inmediatas", "Frenazo, malentendidos"],
    ["Nueve", "Resistencia final, cautela", "Agotamiento, paranoia"],
    ["Diez", "Sobrecarga de responsabilidades", "Soltar cargas, delegar"],
    ["Sota", "Noticia entusiasta, exploración", "Inmadurez, impulsividad"],
    ["Caballero", "Acción veloz, aventura, pasión", "Imprudencia, inconstancia"],
    ["Reina", "Carisma, magnetismo, liderazgo", "Celos, temperamento explosivo"],
    ["Rey", "Visión empresarial, dominio", "Autoritarismo, intolerancia"]
  ],
  Copas: [
    ["As", "Nuevo amor, apertura emocional", "Bloqueo afectivo, vacío"],
    ["Dos", "Conexión mutua, alianza", "Desacuerdo, ruptura de vínculo"],
    ["Tres", "Celebración con amigos, alegría", "Excesos, chismes en grupo"],
    ["Cuatro", "Apatía, rechazar oportunidad", "Despertar emocional, aceptar ayuda"],
    ["Cinco", "Duelo, enfocarse en la pérdida", "Aceptación, mirar lo que queda"],
    ["Seis", "Nostalgia, recuerdos del pasado", "Vivir atrapado en el ayer"],
    ["Siete", "Ilusiones, muchas opciones", "Claridad, elegir con realismo"],
    ["Ocho", "Alejarse en busca de sentido", "Miedo a abandonar lo conocido"],
    ["Nueve", "Deseo cumplido, satisfacción", "Insatisfacción oculta, exceso"],
    ["Diez", "Plenitud familiar, armonía", "Tensión doméstica, ruptura"],
    ["Sota", "Mensaje romántico, sensibilidad", "Inmadurez emocional, drama"],
    ["Caballero", "Propuesta romántica, encanto", "Seducción vacía, engaño"],
    ["Reina", "Empatía profunda, intuición", "Dependencia emocional, victimismo"],
    ["Rey", "Madurez emocional, calma", "Frialdad, manipulación afectiva"]
  ],
  Espadas: [
    ["As", "Claridad mental, verdad cortante", "Confusión, uso cruel de palabras"],
    ["Dos", "Bloqueo por indecisión", "Tomar decisión difícil, ver verdad"],
    ["Tres", "Dolor emocional, decepción", "Sanación tras herida, perdón"],
    ["Cuatro", "Descanso mental, tregua", "Agotamiento extremo, estrés"],
    ["Cinco", "Conflicto sin ganadores, ego", "Reconciliación, soltar orgullo"],
    ["Seis", "Transición hacia aguas calmas", "Resistencia a dejar problemas"],
    ["Siete", "Estrategia oculta, astucia", "Confesión, ser descubierto"],
    ["Ocho", "Parálisis mental autoimpuesta", "Liberarse de miedos mentales"],
    ["Nueve", "Ansiedad nocturna, culpa", "Alivio, pedir ayuda, esperanza"],
    ["Diez", "Fin doloroso, tocar fondo", "Recuperación lenta, sobrevivir"],
    ["Sota", "Vigilancia, mente curiosa", "Espionaje, rumores hirientes"],
    ["Caballero", "Acción mental rápida, directo", "Impulsividad verbal, agresión"],
    ["Reina", "Objetividad, límites claros", "Frialdad extrema, rencor"],
    ["Rey", "Autoridad intelectual, justicia", "Abuso de poder, crueldad"]
  ],
  Oros: [
    ["As", "Oportunidad financiera, semilla", "Oportunidad perdida, codicia"],
    ["Dos", "Equilibrio de recursos, adaptación", "Desorganización financiera"],
    ["Tres", "Trabajo en equipo, maestría", "Falta de cooperación, mediocridad"],
    ["Cuatro", "Ahorro, control material", "Avaricia, miedo a perder"],
    ["Cinco", "Carencia temporal, aislamiento", "Recuperación económica, apoyo"],
    ["Seis", "Generosidad, intercambio justo", "Deudas, caridad interesada"],
    ["Siete", "Paciencia, evaluar cosecha", "Impaciencia, mala inversión"],
    ["Ocho", "Dedicación, perfeccionar oficio", "Perfeccionismo estéril, rutina"],
    ["Nueve", "Independencia material, lujo", "Dependencia económica, apariencia"],
    ["Diez", "Legado, estabilidad patrimonial", "Pérdida familiar, disputa herencia"],
    ["Sota", "Estudio, noticia de dinero", "Falta de enfoque, pereza"],
    ["Caballero", "Constancia, avance seguro", "Estancamiento, terquedad"],
    ["Reina", "Prosperidad, cuidado práctico", "Materialismo excesivo, descuido"],
    ["Rey", "Éxito material, abundancia", "Corrupción, obsesión por dinero"]
  ]
};

// ============================================================
// POSICIONES CRUZ CELTA (orden fijo)
// ============================================================

const POSICIONES_CRUZ_CELTA = [
  "1. El Presente — Situación central",
  "2. El Desafío — Lo que cruza o bloquea",
  "3. La Raíz — Origen inconsciente",
  "4. El Pasado Reciente — Lo que se aleja",
  "5. La Corona — Potencial o meta consciente",
  "6. El Futuro Inmediato — Próximas semanas",
  "7. Tu Actitud — Cómo te posicionas",
  "8. El Entorno — Influencia externa / otra persona",
  "9. Esperanzas y Temores",
  "10. Desenlace Final — Síntesis"
];

// ============================================================
// CONSTRUCCIÓN DEL MAZO
// ============================================================

function construirMazo() {
  const mazo = [];

  // Arcanos Mayores (22)
  ARC_MAYORES.forEach(([nombre, der, inv]) => {
    mazo.push({ nombre, der, inv, tipo: "mayor" });
  });

  // Arcanos Menores (56)
  Object.entries(ARCANOS_MENORES).forEach(([palo, cartas]) => {
    cartas.forEach(([num, der, inv]) => {
      mazo.push({ nombre: `${num} de ${palo}`, der, inv, tipo: "menor", palo });
    });
  });

  return mazo;
}

const MAZO_COMPLETO = construirMazo(); // 78 cartas

// ============================================================
// UTILIDADES DE ALEATORIEDAD CRIPTOGRÁFICA
// ============================================================

function aleatorioSeguro(max) {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % max;
}

function barajarIndices(cantidad, total) {
  const indices = new Set();
  while (indices.size < cantidad) {
    indices.add(aleatorioSeguro(total));
  }
  return Array.from(indices);
}

function orientacionAleatoria() {
  return aleatorioSeguro(2) === 1; // true = invertida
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
    `${c.posicion}: ${c.nombre} (${c.invertida ? "INVERTIDA" : "AL DERECHO"}) → Base: ${c.significado}`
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
  const inv = (c) => c && c.invertida;
  const lineas = [];

  // Núcleo 1-2
  lineas.push(`Núcleo (1-2): ${nombre(p(1))} con ${nombre(p(2))} indica que el tema central se define por la tensión entre situación y bloqueo.`);
  // Raíz-entorno 3-8
  lineas.push(`Raíz/entorno (3-8): ${nombre(p(3))} muestra la causa profunda y ${nombre(p(8))} refleja la presión externa.`);
  // Tiempo 4-6
  lineas.push(`Tiempo (4-6): ${nombre(p(4))} se aleja mientras ${nombre(p(6))} marca el próximo movimiento.`);
  // Meta/desenlace 5-10
  lineas.push(`Meta/desenlace (5-10): ${nombre(p(5))} es lo que buscas conscientemente y ${nombre(p(10))} marca la tendencia si nada cambia.`);
  // Actitud/temores 7-9
  lineas.push(`Actitud/temores (7-9): ${nombre(p(7))} describe tu postura y ${nombre(p(9))} revela deseo o miedo que influye.`);

  // Patrones por palo/tipo
  const palos = contarPor(tirada, c => c.palo || c.tipo);
  const dominante = [...palos.entries()].sort((a,b)=>b[1]-a[1])[0];
  if (dominante && dominante[1] >= 3) {
    const mapa = { bastos:"acción/energía/conflicto", copas:"emociones/vínculos", espadas:"mente/decisiones/tensión", oros:"materia/trabajo/estabilidad", mayor:"lecciones de vida y cambios importantes" };
    lineas.push(`Patrón dominante: ${dominante[0]} (${dominante[1]} cartas) → énfasis en ${mapa[dominante[0]] || "un tema marcado"}.`);
  }
  const invertidas = tirada.filter(inv).length;
  if (invertidas >= 5) lineas.push(`Muchas cartas invertidas (${invertidas}/10): hay bloqueos internos o procesos retrasados.`);
  else if (invertidas <= 2) lineas.push(`Pocas invertidas (${invertidas}/10): la energía fluye con más claridad externa.`);

  const mayores = tirada.filter(c => c.tipo === "mayor").length;
  if (mayores >= 4) lineas.push(`Alto número de Arcanos Mayores (${mayores}): tema de vida importante, no algo menor.`);

  return lineas;
}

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
  const nombreCarta = (c) => c ? `${c.nombre}${c.invertida ? " (invertida)" : ""}` : "una carta clave";
  const sentido = (c) => c ? c.significado.toLowerCase() : "un cambio importante";
  const combos = analizarCombinaciones(tirada).slice(0, 4).map(x => `- ${x}`).join("\n");

  return `### Lectura General
Sobre tu pregunta ("${pregunta}"), las cartas responden esto.
Núcleo (presente + desafío): ${nombreCarta(presente)} muestra ${sentido(presente)}, pero ${nombreCarta(desafio)} cruza con ${sentido(desafio)}.
Raíz y entorno: ${nombreCarta(raiz)} revela el origen (${sentido(raiz)}), mientras el entorno (${nombreCarta(entorno)}) aporta ${sentido(entorno)}.
Camino: lo que se aleja (${nombreCarta(pasado)}) deja paso a un futuro inmediato marcado por ${nombreCarta(futuro)} (${sentido(futuro)}). Tu actitud (${nombreCarta(actitud)}) y tu corona/meta (${nombreCarta(corona)}) inclinan el resultado.
Esperanzas y temores: ${nombreCarta(esperanzas)} señala ${sentido(esperanzas)}.
Desenlace probable (tendencia, no sentencia): ${nombreCarta(desenlace)} indica ${sentido(desenlace)}. Si sigues el camino actual, la respuesta a tu pregunta se orienta hacia ese desenlace, con ajustes según tu actitud.
Claves de combinación:
${combos}
Consejo: toma hoy una decisión concreta alineada con ${nombreCarta(corona)} y sosténla durante esta semana.`;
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

  const nombreCarta = (c) => c ? `${c.nombre}${c.invertida ? " (invertida)" : ""}` : "una carta clave";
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