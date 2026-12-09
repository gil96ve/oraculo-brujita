// ================= CONFIGURACIÓN DEL NEGOCIO =================
const CONFIG = {
  WHATSAPP_NUMBER: "TUNUMERO", // Ej: "584121234567" (código país + número sin +)
  PRECIO_TEXTO: "$10 USD",
  MENSAJE_WA: "Hola vengo de TikTok Live, quiero mi código para la lectura de 10 cartas",
  // Códigos válidos para entregar tras confirmar pago (Pago Móvil / Zinli / Binance / PayPal)
  CODIGOS_VALIDOS: ["TAROT-VIP", "BRUJITA10", "ORACULO2026", "CLIENTE01"]
};
// =============================================================

const POSICIONES_CRUZ_CELTA = [
  "1. El Presente (Situación central)",
  "2. El Desafío (Lo que cruza o bloquea)",
  "3. La Raíz (Origen inconsciente)",
  "4. El Pasado Reciente (Lo que se aleja)",
  "5. La Corona (Potencial o meta consciente)",
  "6. El Futuro Inmediato (Próximas semanas)",
  "7. Tu Actitud (Cómo te posicionas)",
  "8. El Entorno (Influencia externa / otra persona)",
  "9. Esperanzas y Temores",
  "10. Desenlace Final (Síntesis)"
];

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

function construirBaraja() {
  const mazo = ARC_MAYORES.map(([nombre, der, inv]) => ({ nombre, der, inv }));
  for (const [palo, cartas] of Object.entries(ARCANOS_MENORES)) {
    for (const [num, der, inv] of cartas) {
      mazo.push({ nombre: `${num} de ${palo}`, der, inv });
    }
  }
  return mazo;
}

const MAZO = construirBaraja();

// Inicializar enlace de WhatsApp y precio
document.getElementById("price-display").textContent = CONFIG.PRECIO_TEXTO;
document.getElementById("btn-pagar").href =
  `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${encodeURIComponent(CONFIG.MENSAJE_WA)}`;

// Persistencia de configuración IA
const providerEl = document.getElementById("provider-select");
const modelEl = document.getElementById("model-name");
const apiKeyEl = document.getElementById("api-key");

if (localStorage.getItem("tarot_provider")) providerEl.value = localStorage.getItem("tarot_provider");
if (localStorage.getItem("tarot_model")) modelEl.value = localStorage.getItem("tarot_model");
if (localStorage.getItem("tarot_apikey")) apiKeyEl.value = localStorage.getItem("tarot_apikey");

providerEl.addEventListener("change", () => {
  localStorage.setItem("tarot_provider", providerEl.value);
  if (providerEl.value === "ollama" && modelEl.value.includes(":free")) {
    modelEl.value = "llama3.2:3b";
  } else if (providerEl.value === "openrouter" && !modelEl.value.includes("/")) {
    modelEl.value = "meta-llama/llama-3.2-3b-instruct:free";
  }
  localStorage.setItem("tarot_model", modelEl.value);
});
modelEl.addEventListener("change", () => localStorage.setItem("tarot_model", modelEl.value.trim()));
apiKeyEl.addEventListener("change", () => localStorage.setItem("tarot_apikey", apiKeyEl.value.trim()));

function validarCodigo(rawCode) {
  const code = rawCode.trim().toUpperCase();
  const status = document.getElementById("code-status");
  if (CONFIG.CODIGOS_VALIDOS.includes(code)) {
    status.textContent = "✨ Código verificado. Bienvenido a tu sesión privada.";
    document.getElementById("reading-workspace").classList.remove("hidden");
    return true;
  }
  status.textContent = "❌ Código inválido. Solicita tu acceso arriba para desbloquear las 10 cartas.";
  return false;
}

document.getElementById("btn-validar").addEventListener("click", () => {
  validarCodigo(document.getElementById("access-code").value);
});

// Auto-desbloqueo si viene ?code=XXX en la URL
const urlCode = new URLSearchParams(window.location.search).get("code");
if (urlCode) {
  document.getElementById("access-code").value = urlCode;
  validarCodigo(urlCode);
}

function extraer10Cartas() {
  const indices = new Set();
  while (indices.size < 10) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    indices.add(arr[0] % MAZO.length);
  }
  return Array.from(indices).map((idx, i) => {
    const randOrient = new Uint32Array(1);
    crypto.getRandomValues(randOrient);
    const invertida = (randOrient[0] % 2) === 1;
    const carta = MAZO[idx];
    return {
      posicion: POSICIONES_CRUZ_CELTA[i],
      nombre: carta.nombre,
      invertida,
      significado: invertida ? carta.inv : carta.der
    };
  });
}

function renderSimpleMarkdown(text) {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const lines = escaped.split("\n");
  let html = "";
  let inList = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (inList) { html += "</ul>"; inList = false; }
      continue;
    }
    const formatted = trimmed.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    if (/^#{1,4}\s+/.test(trimmed)) {
      if (inList) { html += "</ul>"; inList = false; }
      html += `<h4>${formatted.replace(/^#{1,4}\s+/, "")}</h4>`;
    } else if (/^[-*•]\s+/.test(trimmed)) {
      if (!inList) { html += "<ul>"; inList = true; }
      html += `<li>${formatted.replace(/^[-*•]\s+/, "")}</li>`;
    } else {
      if (inList) { html += "</ul>"; inList = false; }
      html += `<p>${formatted}</p>`;
    }
  }
  if (inList) html += "</ul>";
  return html;
}

let ultimaLecturaTexto = "";

document.getElementById("btn-draw").addEventListener("click", async () => {
  const pregunta = document.getElementById("user-question").value.trim();
  if (!pregunta) {
    alert("Escribe primero tu pregunta para que las cartas respondan con precisión.");
    return;
  }

  const btnDraw = document.getElementById("btn-draw");
  btnDraw.disabled = true;
  btnDraw.textContent = "⏳ Barajando y canalizando...";

  const tirada = extraer10Cartas();
  const grid = document.getElementById("cards-grid");
  grid.innerHTML = tirada.map(c => `
    <div class="tarot-card ${c.invertida ? "reversed" : ""}">
      <div class="pos">${c.posicion}</div>
      <div class="name">${c.nombre}</div>
      <div class="orient">${c.invertida ? "🔄 Invertida" : "⬆️ Al Derecho"}</div>
      <div class="meaning">${c.significado}</div>
    </div>
  `).join("");

  const output = document.getElementById("ai-output");
  const actions = document.getElementById("reading-actions");
  output.classList.remove("hidden");
  actions.classList.add("hidden");
  output.innerHTML = "<p>🔮 Canalizando la lectura cruzada de tus 10 cartas...</p>";

  const resumenTirada = tirada.map(c =>
    `${c.posicion}: ${c.nombre} (${c.invertida ? "INVERTIDA" : "AL DERECHO"}) -> Base: ${c.significado}`
  ).join("\n");

  const systemPrompt = `Eres la Brujita del Oráculo, una maestra cartomántica carismática, seductora, directa y profundamente certera.
El cliente ha pagado por su lectura completa de 10 cartas (Cruz Celta).
REGLAS OBLIGATORIAS:
1. Analiza las 10 cartas respetando estrictamente su posición y orientación (al derecho o invertida).
2. Cruza las combinaciones entre cartas (ej. Presente + Desafío, Corona + Desenlace, Actitud + Entorno).
3. Estructura la respuesta en 4 bloques claros con títulos ###: Diagnóstico Central, Lo Oculto y el Entorno, Línea Temporal (Pasado-Futuro) y Veredicto Final con Consejo Accionable.`;

  const userPrompt = `Pregunta del consultante: "${pregunta}"\n\nCartas extraídas:\n${resumenTirada}`;
  const provider = providerEl.value;
  const model = modelEl.value.trim();
  const apiKey = apiKeyEl.value.trim();

  try {
    let respuesta = "";
    if (provider === "ollama") {
      const res = await fetch("http://localhost:11434/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: model || "llama3.2:3b",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          stream: false
        })
      });
      if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
      const data = await res.json();
      respuesta = data.message?.content || "No se recibió respuesta del motor local.";
    } else {
      if (!apiKey) {
        throw new Error("Falta la API Key de OpenRouter en la configuración.");
      }
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: model || "meta-llama/llama-3.2-3b-instruct:free",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ]
        })
      });
      if (!res.ok) throw new Error(`OpenRouter HTTP ${res.status}`);
      const data = await res.json();
      respuesta = data.choices?.[0]?.message?.content || "No se recibió respuesta de OpenRouter.";
    }

    ultimaLecturaTexto = `PREGUNTA: ${pregunta}\n\n${resumenTirada}\n\n--- LECTURA ---\n${respuesta}`;
    output.innerHTML = renderSimpleMarkdown(respuesta);
    actions.classList.remove("hidden");
  } catch (err) {
    output.innerHTML = `<p>⚠️ Error al conectar con el motor de IA (${err.message}).</p>
    <p>Si usas <strong>Ollama local</strong> desde GitHub Pages (HTTPS) o navegador, asegúrate de iniciar Ollama con <code>OLLAMA_ORIGINS=*</code> y tener el modelo descargado (ej. <code>llama3.2:3b</code>).</p>`;
  } finally {
    btnDraw.disabled = false;
    btnDraw.textContent = "Barajar y Revelar Mis 10 Cartas";
  }
});

document.getElementById("btn-copy").addEventListener("click", async () => {
  if (!ultimaLecturaTexto) return;
  await navigator.clipboard.writeText(ultimaLecturaTexto);
  const btn = document.getElementById("btn-copy");
  btn.textContent = "✅ ¡Copiada!";
  setTimeout(() => { btn.textContent = "📋 Copiar Lectura Completa"; }, 2000);
});
