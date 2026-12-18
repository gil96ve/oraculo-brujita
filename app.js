/**
 * APP.JS — Orquestador principal de La Brujita del Oráculo
 * Estados: UMBRAL → CÁMARA RITUAL → REVELACIÓN
 */

import { extraerTiradaCruzCelta, generarResumenTirada, generarLecturaDemo, generarLecturaGeneral } from "./tarot-engine.js?v=3";
import { construirPromptLectura, limpiarSalida, evaluarLectura } from "./reading-engine.js?v=4";
import { createAIClient } from "./ai-client.js?v=3";
import { Storage } from "./storage.js?v=3";
import { humanizarTexto, evaluarHumanizacion, memoriaDesdeHistorialLocal } from "./memory-engine.js?v=1";
import {
  renderAvatar,
  renderParchmentGrid,
  appendParchment,
  renderWitchReading,
  setInputState,
  showStatus,
  setButtonLoading,
  showToast
} from "./ui-renderer.js?v=3";

// ============================================================
// CONFIGURACIÓN DE NEGOCIO (editable por configurar.py)
// ============================================================

const CONFIG = {
  TELEGRAM_USER: "",
  PRECIO_TEXTO: "$5 USD",
  MENSAJE_CONTACTO: "Hola vengo de TikTok Live, quiero mi codigo para la lectura de 10 cartas",
  ACCESS_API_URL: "https://oraculo-access-api.gil99ve.workers.dev"
};

// ============================================================
// ESTADO DE LA APLICACIÓN
// ============================================================

const State = {
  phase: "umbral", // "umbral" | "camara" | "revelacion"
  validatedCode: null,
  accessToken: null,
  currentTirada: null,
  currentQuestion: null,
  aiClient: null,
  isDrawing: false,
  hasCompletedReading: false,
  feedbackToken: null,
  lastReadingFromWorker: false,
  feedbackSent: false
};

// ============================================================
// ELEMENTOS DOM (cacheados)
// ============================================================

const DOM = {};

// Inicializar referencias DOM
function cacheDOM() {
  DOM.avatarAltar = document.querySelector(".avatar-altar");
  DOM.ritualBadge = document.querySelector(".ritual-badge");
  DOM.offerVeil = document.querySelector(".offer-veil");
  DOM.priceDisplay = document.getElementById("price-display");
  DOM.btnPagar = document.getElementById("btn-pagar");
  DOM.ritualDivider = document.querySelector(".ritual-divider");
  DOM.unlockChamber = document.querySelector(".unlock-chamber");
  DOM.accessBand = document.querySelector(".access-band");
  DOM.codeInput = document.getElementById("access-code");
  DOM.btnValidar = document.getElementById("btn-validar");
  DOM.codeStatus = document.getElementById("code-status");
  DOM.payNombre = document.getElementById("pay-nombre");
  DOM.payContacto = document.getElementById("pay-contacto");
  DOM.payReferencia = document.getElementById("pay-referencia");
  DOM.btnRegistrarPago = document.getElementById("btn-registrar-pago");
  DOM.payStatus = document.getElementById("pay-status");

  // Cámara ritual
  DOM.ritualWorkspace = document.getElementById("ritual-workspace");
  DOM.workspaceGreeting = document.getElementById("workspace-title");
  DOM.workspaceHeader = document.querySelector(".workspace-header");
  DOM.questionTextarea = document.getElementById("user-question");
  DOM.questionVessel = document.querySelector(".question-vessel");
  DOM.questionDisplay = document.getElementById("question-display");
  DOM.aiConfigVeil = document.getElementById("ai-config-veil");
  DOM.secureAINotice = document.getElementById("secure-ai-notice");
  DOM.providerSelect = document.getElementById("provider-select");
  DOM.modelInput = document.getElementById("model-name");
  DOM.apiKeyInput = document.getElementById("api-key");
  DOM.btnDraw = document.getElementById("btn-draw");

  // Revelación
  DOM.revelationChamber = document.getElementById("revelation-chamber");
  DOM.parchmentGrid = document.getElementById("parchment-grid");
  DOM.witchReading = document.getElementById("witch-reading");
  DOM.readingActions = document.getElementById("reading-actions");
  DOM.readingFeedback = document.getElementById("reading-feedback");
  DOM.btnFeedbackYes = document.getElementById("btn-feedback-yes");
  DOM.btnFeedbackNo = document.getElementById("btn-feedback-no");
  DOM.btnCopy = document.getElementById("btn-copy");
  DOM.btnNewReading = document.getElementById("btn-new-reading");
  DOM.btnVoice = document.getElementById("btn-voice");
  DOM.cardLaunch = document.getElementById("card-launch-animation");
  DOM.launchText = document.getElementById("launch-text");
  DOM.shuffleCards = [
    document.getElementById("shuffle-1"),
    document.getElementById("shuffle-2"),
    document.getElementById("shuffle-3"),
    document.getElementById("shuffle-4"),
    document.getElementById("shuffle-5"),
    document.getElementById("shuffle-6"),
    document.getElementById("shuffle-7"),
    document.getElementById("shuffle-8"),
    document.getElementById("shuffle-9"),
    document.getElementById("shuffle-10")
  ];
  DOM.synth = window.speechSynthesis;
  DOM.isSpeaking = false;
}

// ============================================================
// INICIALIZACIÓN
// ============================================================

function init() {
  cacheDOM();
  renderAvatar(DOM.avatarAltar);
  bindEvents();
  DOM.aiConfigVeil.hidden = Boolean(CONFIG.ACCESS_API_URL);
  DOM.secureAINotice.hidden = !CONFIG.ACCESS_API_URL;
  restoreConfig();
  updatePriceDisplay();
  checkURLCode();
  detectReducedMotion();
}

function bindEvents() {
  // Unlock
  DOM.btnValidar.addEventListener("click", handleValidateCode);
  DOM.codeInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleValidateCode();
  });
  DOM.codeInput.addEventListener("input", () => setInputState(DOM.codeInput, "idle"));

  // Registro de pago
  if (DOM.btnRegistrarPago) DOM.btnRegistrarPago.addEventListener("click", handleRegisterPayment);

  // Config IA
  DOM.providerSelect.addEventListener("change", handleProviderChange);
  DOM.modelInput.addEventListener("change", () => saveConfig());
  DOM.apiKeyInput.addEventListener("change", () => saveConfig());

  // Tirada
  DOM.btnDraw.addEventListener("click", handleDrawCards);

  // Acciones post-lectura
  DOM.btnCopy.addEventListener("click", handleCopyReading);
  DOM.btnNewReading.addEventListener("click", handleNewReading);
  DOM.btnVoice.addEventListener("click", handleVoiceReading);
  DOM.btnFeedbackYes?.addEventListener("click", () => handleFeedback(true));
  DOM.btnFeedbackNo?.addEventListener("click", () => handleFeedback(false));

  // Botones de pago (Telegram)
  document.querySelectorAll("[data-pagar]").forEach((boton) => {
    boton.addEventListener("click", (e) => {
      const user = (CONFIG.TELEGRAM_USER || "").trim();
      if (!user || user === "TUUSUARIO") {
        e.preventDefault();
        showToast("Telegram no configurado. Edita CONFIG en app.js", "error");
      }
    });
  });
}

// ============================================================
// CONFIGURACIÓN IA (localStorage)
// ============================================================

function restoreConfig() {
  DOM.providerSelect.value = Storage.getProvider();
  DOM.modelInput.value = Storage.getModel();
  DOM.apiKeyInput.value = Storage.getApiKey();
  updateAIClient();
}

function saveConfig() {
  Storage.setProvider(DOM.providerSelect.value);
  Storage.setModel(DOM.modelInput.value.trim());
  Storage.setApiKey(DOM.apiKeyInput.value.trim());
  updateAIClient();
}

function handleProviderChange() {
  const provider = DOM.providerSelect.value;
  if (provider === "ollama" && DOM.modelInput.value.includes(":free")) {
    DOM.modelInput.value = "llama3.2:3b";
  } else if (provider === "openrouter" && !DOM.modelInput.value.includes("/")) {
    DOM.modelInput.value = "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free";
  }
  saveConfig();
}

function updateAIClient() {
  if (CONFIG.ACCESS_API_URL) {
    DOM.aiConfigVeil.hidden = true;
    DOM.secureAINotice.hidden = false;
    State.aiClient = createAIClient({
      provider: "worker",
      apiKey: State.accessToken || Storage.getAccessToken(),
      baseURL: CONFIG.ACCESS_API_URL.replace(/\/+$/, ""),
      timeout: 60000
    });
    return;
  }

  State.aiClient = createAIClient({
    provider: Storage.getProvider(),
    model: Storage.getModel(),
    apiKey: Storage.getApiKey(),
    timeout: 60000
  });
}

// ============================================================
// PRECIO Y TELEGRAM
// ============================================================

function updatePriceDisplay() {
  DOM.priceDisplay.textContent = CONFIG.PRECIO_TEXTO;
  const mobilePrice = document.getElementById("mobile-price");
  if (mobilePrice) mobilePrice.textContent = CONFIG.PRECIO_TEXTO;
  const user = (CONFIG.TELEGRAM_USER || "").trim().replace(/^@/, "");
  const enlace = `https://t.me/${user}?text=${encodeURIComponent(CONFIG.MENSAJE_CONTACTO)}`;
  document.querySelectorAll("[data-pagar]").forEach((boton) => {
    boton.href = enlace;
  });
  if (DOM.btnPagar) DOM.btnPagar.href = enlace;
}

// ============================================================
// MODO DEMO (?demo=1): entra a la cámara sin validar código
// ============================================================

function activarModoDemo() {
  State.phase = "camara";
  State.validatedCode = "demo";
  // En demo no hay token del worker: forzar lectura local de demostración.
  if (CONFIG.ACCESS_API_URL) {
    State.aiClient = null;
  }
  enterCamaraRitual();
}

// ============================================================
// AUTO-DESBLOQUEO DESDE URL (?code=XXX)
// ============================================================

function checkURLCode() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("demo")) {
    activarModoDemo();
    return;
  }
  const urlCode = params.get("code");
  if (urlCode) {
    DOM.codeInput.value = urlCode.toUpperCase();
    handleValidateCode(true); // silent = no toast si falla
  } else if (CONFIG.ACCESS_API_URL && Storage.getAccessToken()) {
    State.accessToken = Storage.getAccessToken();
    State.phase = "camara";
    State.validatedCode = "consultante";
    enterCamaraRitual();
  }
}

// ============================================================
// VALIDACIÓN DE CÓDIGO (UMBRAL → CÁMARA)
// ============================================================

async function handleRegisterPayment() {
  const nombre = (DOM.payNombre?.value || "").trim();
  const contacto = (DOM.payContacto?.value || "").trim();
  const referencia_pago = (DOM.payReferencia?.value || "").trim();
  if (!nombre || !contacto) {
    showStatus(DOM.payStatus, "Escribe tu nombre y un contacto (WhatsApp/Telegram).", "error");
    return;
  }
  if (!CONFIG.ACCESS_API_URL) {
    showStatus(DOM.payStatus, "Registro no disponible en este momento (falta configurar el servidor).", "error");
    return;
  }
  const btn = DOM.btnRegistrarPago;
  const original = btn ? btn.textContent : "";
  if (btn) { btn.disabled = true; btn.textContent = "Guardando..."; }
  try {
    const res = await fetch(`${CONFIG.ACCESS_API_URL.replace(/\/+$/, "")}/payments/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre, contacto, referencia_pago })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "No se pudo guardar el registro.");
    showStatus(DOM.payStatus, data.message || "Registro recibido.", "success");
    if (DOM.payNombre) DOM.payNombre.value = "";
    if (DOM.payContacto) DOM.payContacto.value = "";
    if (DOM.payReferencia) DOM.payReferencia.value = "";
  } catch (err) {
    showStatus(DOM.payStatus, err.message || "Error al registrar.", "error");
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = original; }
  }
}

async function handleValidateCode(silent = false) {
  const rawCode = DOM.codeInput.value.trim().toUpperCase();

  if (!rawCode) {
    setInputState(DOM.codeInput, "invalid");
    showStatus(DOM.codeStatus, "Ingresa tu código de acceso", "error");
    return;
  }

  setInputState(DOM.codeInput, "loading");

  await new Promise(resolve => setTimeout(resolve, 400));
  try {
    const token = await validateAccessCode(rawCode);
    State.accessToken = token;
    State.phase = "camara";
    State.validatedCode = "consultante";
    Storage.setAccessToken(token);
    updateAIClient();

    setInputState(DOM.codeInput, "valid");
    showStatus(DOM.codeStatus, "✨ Código verificado. Tu acceso está activo.", "success");

    // La clave se consume al entrar: no quedar escrita ni en el campo ni en la URL.
    DOM.codeInput.value = "";
    setInputState(DOM.codeInput, "idle");

    if (!silent) showToast("Acceso concedido", "success");

    enterCamaraRitual();
    if (window.history?.replaceState && window.location.href) {
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.delete("code");
      window.history.replaceState({}, "", currentUrl);
    }
  } catch (err) {
    setInputState(DOM.codeInput, "invalid");
    showStatus(DOM.codeStatus, `❌ ${err.message}`, "error");
    if (!silent) showToast(err.message, "error");
  }
}

async function validateAccessCode(code) {
  const apiUrl = CONFIG.ACCESS_API_URL.trim().replace(/\/+$/, "");
  if (!apiUrl) {
    throw new Error("Servidor de acceso seguro no configurado; no se aceptan códigos públicos.");
  }

  const response = await fetch(`${apiUrl}/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.token) {
    throw new Error(data.error || "Código inválido o desactivado.");
  }
  return data.token;
}

// ============================================================
// TRANSICIÓN: UMBRAL → CÁMARA RITUAL
// ============================================================

function enterCamaraRitual() {
  // Ocultar umbral
  DOM.offerVeil.style.display = "none";
  DOM.ritualDivider.style.display = "none";
  DOM.unlockChamber.style.display = "none";
  if (DOM.accessBand) DOM.accessBand.style.display = "none";

  // Mostrar cámara ritual
  DOM.ritualWorkspace.classList.remove("hidden");
  DOM.ritualWorkspace.hidden = false;
  window.scrollTo({ top: 0, behavior: "auto" });

  // Personalizar saludo
  DOM.workspaceGreeting.textContent = `Bienvenido, ${State.validatedCode}.`;

  // Cada consulta comienza limpia: no restaurar la pregunta anterior.
  DOM.questionTextarea.value = "";
  Storage.setLastQuestion("");

  // Focus en textarea
  setTimeout(() => DOM.questionTextarea.focus(), 300);

  // Voz automática: saludo y pregunta
  setTimeout(() => vozBienvenida(), 400);
}

// ============================================================
// ANIMACIÓN DE CARTAS LANZÁNDOSE
// ============================================================

function runCardLaunchAnimation() {
  // En entornos sin navegador (tests) no hay animación: resolver de inmediato
  if (!window.speechSynthesis || !DOM.cardLaunch) return Promise.resolve();
  DOM.cardLaunch.classList.remove("hidden");
  DOM.cardLaunch.dataset.fase = "mazo";
  if (DOM.launchText) DOM.launchText.textContent = "Barajando las cartas...";

  // Preparar cada carta del mazo: índice, destino de lanzamiento y giro
  DOM.shuffleCards.forEach((card, i) => {
    if (!card) return;
    card.style.setProperty("--i", i);
    const angulo = (Math.random() * 160 - 80);
    card.style.setProperty("--fx", `${angulo * 3}px`);
    card.style.setProperty("--fr", `${angulo}deg`);
  });

  return new Promise(resolve => {
    // Fase 1: mazo junto (0.5 s)
    setTimeout(() => {
      DOM.cardLaunch.dataset.fase = "barajando";
      if (DOM.launchText) DOM.launchText.textContent = "El oráculo mezcla tus cartas...";
    }, 500);

    // Fase 2: barajado real (1.6 s)
    setTimeout(() => {
      DOM.cardLaunch.dataset.fase = "lanzando";
      if (DOM.launchText) DOM.launchText.textContent = "¡Las cartas vuelan a la mesa!";
    }, 2100);

    // Fase 3: lanzamiento y fin (2.9 s)
    setTimeout(() => {
      DOM.cardLaunch.classList.add("hidden");
      DOM.cardLaunch.dataset.fase = "";
      resolve();
    }, 2900);
  });
}

// ============================================================
// SÍNTESIS DE VOZ (Voz femenina humanizada + cola de frases)
// ============================================================

let vozFemenina = null;

// Chrome carga las voces de forma asíncrona: las refrescamos cuando estén listas
if ("speechSynthesis" in window) {
  window.speechSynthesis.onvoiceschanged = () => { vozFemenina = null; };
}

function seleccionarVozFemenina() {
  if (vozFemenina) return vozFemenina;
  if (!window.speechSynthesis || typeof window.speechSynthesis.getVoices !== "function") return null;
  const voices = window.speechSynthesis.getVoices() || [];
  // Prioridad: voces femeninas LATINAS y, entre ellas, las neurales/naturales.
  const latinas = ["monica", "mónica", "lucia", "lucía", "helena", "elvira",
    "maria", "maría", "paulina", "sofia", "sofía", "valeria", "camila",
    "google español", "google es-es", "google es-mx", "microsoft elvira",
    "microsoft helena", "es-mx", "es-ar", "es-co"];
  const neural = /neural|natural|premium|enhanced|studio|online/i;
  const femenina = v => !/david|pablo|jorge|alex|male|hombre/i.test(v.name);
  const esVoices = voices.filter(v => v.lang.toLowerCase().startsWith("es"));
  const esFemeninas = esVoices.filter(femenina);
  vozFemenina =
    esFemeninas.find(v => neural.test(v.name) && latinas.some(n => v.name.toLowerCase().includes(n))) ||
    esFemeninas.find(v => neural.test(v.name)) ||
    esFemeninas.find(v =>
      latinas.some(n => v.name.toLowerCase().includes(n) || v.lang.toLowerCase().includes(n))
    ) ||
    esFemeninas.find(v =>
      v.lang.toLowerCase().includes("mx") || v.lang.toLowerCase().includes("ar") ||
      v.lang.toLowerCase().includes("co")
    ) ||
    esFemeninas[0] || esVoices[0] || null;
  return vozFemenina;
}

/**
 * Habla un texto con voz femenina y resuelve la Promise al terminar.
 * @param {string} texto
 * @param {object} opciones - { rate, pitch, pausaDespues }
 */
function hablar(texto, opciones = {}) {
  return new Promise(resolve => {
    if (!texto || !texto.trim() || !window.speechSynthesis ||
        typeof SpeechSynthesisUtterance === "undefined") {
      resolve();
      return;
    }
    const limpio = texto
      .replace(/\*\*/g, "").replace(/###/g, "").replace(/#{1,4}\s+/g, "")
      .replace(/\s+/g, " ").trim();
    const utterance = new SpeechSynthesisUtterance(limpio);
    const voz = seleccionarVozFemenina();
    utterance.lang = voz?.lang || "es-ES";
    // Ritmo más pausado y tono menos agudo: suena menos robótico.
    utterance.rate = opciones.rate ?? 0.94;
    utterance.pitch = opciones.pitch ?? 1.0;
    utterance.volume = 1.0;
    if (voz) utterance.voice = voz;

    utterance.onend = () => setTimeout(resolve, opciones.pausaDespues ?? 220);
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

function detenerVoz() {
  if ("speechSynthesis" in window && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

/** Voz automática: saludo + pregunta al abrir la cámara ritual */
async function vozBienvenida() {
  detenerVoz();
  await hablar("Bienvenida, consultante. Yo soy la Brujita del Oráculo.", { pausaDespues: 300 });
  await hablar("He sentido tu energía antes de que escribieras. Dime ahora, ¿cuál es tu pregunta?", { pausaDespues: 200 });
}

/** Voz automática: lee la pregunta, anuncia las cartas y va leyendo cada una */
async function vozLecturaCompleta(pregunta, tirada, lecturaIA) {
  detenerVoz();
  DOM.isSpeaking = true;
  DOM.btnVoice.textContent = "⏹️ Detener Lectura";

  await hablar("Gracias. He escuchado tu pregunta.", { pausaDespues: 200 });
  await hablar(`Preguntas: ${pregunta}`, { rate: 0.98, pausaDespues: 500 });
  await hablar("Voy a lanzar las diez cartas sobre la mesa, una por una, mientras el oráculo habla.", { pausaDespues: 400 });

  // Leer cada carta a medida que aparece (sin mencionar posición ni orientación)
  for (let i = 0; i < tirada.length; i++) {
    const carta = tirada[i];
    await hablar(`${carta.nombre}. ${carta.significado}.`, {
      rate: 0.95,
      pausaDespues: 250
    });
  }

  await hablar("Ahora, esto es lo que las cartas me susurran para ti.", { pausaDespues: 400 });
  if (lecturaIA) {
    await hablar(lecturaIA, { rate: 0.98, pausaDespues: 200 });
  }

  DOM.isSpeaking = false;
  DOM.btnVoice.textContent = "🔊 Escuchar Lectura (Voz Femenina)";
}

function handleVoiceReading() {
  if (DOM.isSpeaking) {
    detenerVoz();
    DOM.isSpeaking = false;
    DOM.btnVoice.textContent = "🔊 Escuchar Lectura (Voz Femenina)";
    return;
  }
  const lectura = State.lastReadingText;
  if (!lectura) return;
  DOM.isSpeaking = true;
  DOM.btnVoice.textContent = "⏹️ Detener Lectura";
  hablar(lectura).then(() => {
    DOM.isSpeaking = false;
    DOM.btnVoice.textContent = "🔊 Escuchar Lectura (Voz Femenina)";
  });
}

// ============================================================
// MANEJO DE TIRADA (CÁMARA → REVELACIÓN)
// ============================================================

async function handleDrawCards() {
  if (State.isDrawing) return;

  if (State.hasCompletedReading) {
    showToast("Esta consulta ya terminó. Vuelve al inicio para una nueva consulta.", "info");
    return;
  }

  const pregunta = DOM.questionTextarea.value.trim();
  if (!pregunta) {
    showToast("Formula tu pregunta primero. Las cartas necesitan dirección.", "error");
    DOM.questionTextarea.focus();
    return;
  }

  State.isDrawing = true;
  State.currentQuestion = pregunta;
  State.lastReadingText = null;
  Storage.setLastReading("");
  Storage.setLastQuestion(pregunta);
  DOM.btnCopy.classList.add("hidden");
  if (DOM.questionVessel) DOM.questionVessel.hidden = true;
  if (DOM.workspaceHeader) DOM.workspaceHeader.hidden = true;
  if (DOM.questionDisplay) {
    DOM.questionDisplay.textContent = `Tu pregunta: ${pregunta}`;
    DOM.questionDisplay.hidden = false;
  }

  setButtonLoading(DOM.btnDraw, true, "⏳ Barajando y canalizando...");

  try {
    // 1. Extraer cartas
    const tirada = extraerTiradaCruzCelta();
    State.currentTirada = tirada;

    // 2. TIEMPO 0-1: Apertura, reformulación de la pregunta y consentimiento
    detenerVoz();
    DOM.isSpeaking = true;
    DOM.btnVoice.textContent = "⏹️ Detener Lectura";
    await hablar("Gracias por confiar en mí. Respira hondo, estoy aquí contigo.", { pausaDespues: 350 });
    await hablar("He escuchado tu pregunta. La dejo sobre la mesa tal cual la dijiste.", { pausaDespues: 300 });
    await hablar(`Preguntas: ${pregunta}`, { rate: 0.98, pausaDespues: 500 });
    await hablar("Voy a barajar y a lanzar las diez cartas, una por una.", { rate: 1.0, pausaDespues: 450 });

    // 3. TIEMPO 2: Animación de barajado (no bloquea la lectura si falla)
    await Promise.race([
      runCardLaunchAnimation(),
      new Promise(resolve => setTimeout(resolve, 2900))
    ]);

    // 4. Mostrar cámara de revelación vacía
    DOM.parchmentGrid.innerHTML = "";
    DOM.revelationChamber.classList.remove("hidden");
    DOM.revelationChamber.hidden = false;
    DOM.ritualWorkspace.classList.add("hidden");
    DOM.ritualWorkspace.hidden = true;
    window.scrollTo({ top: 0, behavior: "auto" });
    if (DOM.btnDraw) DOM.btnDraw.classList.add("hidden");
    if (DOM.secureAINotice) DOM.secureAINotice.hidden = true;

    // 5. TIEMPO 3: Lanzar y leer en pares (menos repetición, cartas activas elevadas)
    const marcarPar = (indices) => {
      if (!DOM.parchmentGrid || typeof DOM.parchmentGrid.querySelectorAll !== "function") return;
      const cards = Array.from(DOM.parchmentGrid.querySelectorAll(".parchment"));
      cards.forEach((el, idx) => {
        const active = indices.includes(idx);
        el.classList.toggle("is-speaking", active);
        el.classList.toggle("is-dimmed", !active && indices.length > 0);
      });
      if (indices.length > 0 && cards[indices[0]] && typeof cards[indices[0]].scrollIntoView === "function") {
        cards[indices[0]].scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      }
    };
    for (let i = 0; i < tirada.length; i += 2) {
      const a = tirada[i];
      const b = tirada[i + 1];
      appendParchment(a, i, DOM.parchmentGrid);
      if (b) appendParchment(b, i + 1, DOM.parchmentGrid);
      marcarPar(b ? [i, i + 1] : [i]);

      const describe = (carta) => {
        // No mencionar posición ni orientación al usuario; la orientación ya influyó en el significado.
        return `${carta.nombre}: ${carta.significado}`;
      };

      if (b) {
        await hablar(`${describe(a)}`, { rate: 0.98, pausaDespues: 180 });
        await hablar(`${describe(b)}`, { rate: 0.98, pausaDespues: 260 });
      } else {
        await hablar(`${describe(a)}`, { rate: 0.98, pausaDespues: 260 });
      }
    }
    marcarPar([]); // quitar resaltado al terminar

    // 6. TIEMPO 4: Síntesis cruzada (sin mencionar posición ni orientación al usuario)
    await hablar("Ahora bien, mira cómo se cruzan las cartas.", { pausaDespues: 350 });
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
    const nC = (c) => c ? c.nombre : "una carta clave";
    await hablar(`${nC(presente)} y ${nC(desafio)} marcan el centro de tu situación.`, { rate: 0.98, pausaDespues: 250 });
    await hablar(`${nC(raiz)} con ${nC(entorno)} muestran lo que hay detrás y lo que te rodea.`, { rate: 0.98, pausaDespues: 250 });
    await hablar(`${nC(pasado)} se va cerrando y ${nC(corona)} señala hacia dónde apunta esto.`, { rate: 0.98, pausaDespues: 250 });

    // 7. TIEMPO 5: Lectura general (siempre) + lectura IA
    await hablar("Ahora te doy la lectura general de tu pregunta.", { pausaDespues: 350 });
    await hablar(`Sobre lo que preguntaste: ${pregunta}.`, { rate: 0.98, pausaDespues: 250 });
    await hablar(`${nC(presente)} muestra lo que estás viviendo ahora. ${presente ? presente.significado : ""}`, { rate: 0.98, pausaDespues: 220 });
    await hablar(`${nC(desafio)} pone la tensión principal. ${desafio ? desafio.significado : ""}`, { rate: 0.98, pausaDespues: 220 });
    await hablar(`${nC(actitud)} habla de tu postura, y ${nC(esperanzas)} de lo que deseas y temes.`, { rate: 0.98, pausaDespues: 220 });
    await hablar(`Lo que se acerca lo marca ${nC(futuro)}. ${futuro ? futuro.significado : ""}`, { rate: 0.98, pausaDespues: 250 });
    await hablar(`El desenlace probable lo marca ${nC(desenlace)}. ${desenlace ? desenlace.significado : ""}`, { rate: 0.98, pausaDespues: 280 });
    await hablar("Si sigues el camino actual, esta es la tendencia. Consejo: toma una decisión concreta esta semana y sosténla.", { rate: 0.98, pausaDespues: 350 });

    await solicitarLecturaIA(tirada, pregunta);

    // 8. TIEMPO 6: Despedida ritual
    await hablar("Con esto me despido. Gracias por abrir tu energía conmigo.", { pausaDespues: 200 });
    DOM.isSpeaking = false;
    DOM.btnVoice.textContent = "🔊 Escuchar Lectura (Voz Femenina)";

    // 8. Guardar en historial (sin orientación/posición: son internas)
    Storage.addToHistory({
      code: State.validatedCode,
      question: pregunta,
      reading: State.lastReadingText || "",
      cards: tirada.map(c => ({ nombre: c.nombre }))
    });

    // Resetear cuadro de pregunta y finalizar sesión (una consulta por pago)
    State.hasCompletedReading = true;
    DOM.questionTextarea.value = "";
    Storage.setLastQuestion(""); // limpiar para que no reaparezca al volver/entrar
    if (DOM.questionVessel) DOM.questionVessel.hidden = false;
    if (DOM.workspaceHeader) DOM.workspaceHeader.hidden = false;
    if (DOM.questionDisplay) {
      DOM.questionDisplay.textContent = `Última pregunta: ${pregunta}`;
      DOM.questionDisplay.hidden = false;
    }
    // Consumir sesión: una sola consulta por pago
    State.feedbackToken = (State.lastReadingFromWorker && (State.accessToken || Storage.getAccessToken())) || null;
    State.validatedCode = null;
    State.accessToken = null;
    try { Storage.clearAccessToken(); Storage.clearSession(); } catch {}
    if (DOM.btnNewReading) DOM.btnNewReading.textContent = "Volver al inicio";
    setTimeout(() => {
      // volver al inicio después de mostrar la lectura
      if (!DOM.isSpeaking) handleNewReading();
    }, 15000);

  } catch (err) {
    console.error("Error en tirada:", err);
    if (err.status === 401 && CONFIG.ACCESS_API_URL) {
      returnToAccessGate();
      showToast("Tu sesión expiró o fue revocada. Ingresa de nuevo tu código.", "error");
      return;
    }
    showToast(err.message, "error");
    DOM.ritualWorkspace.classList.remove("hidden");
    DOM.ritualWorkspace.hidden = false;
    if (DOM.btnDraw) DOM.btnDraw.classList.remove("hidden");
    if (DOM.questionVessel) DOM.questionVessel.hidden = false;
    if (DOM.workspaceHeader) DOM.workspaceHeader.hidden = false;
    DOM.witchReading.innerHTML = `
      <div class="reading-header">
        <svg class="reading-sigil" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
        <h4 class="reading-title">LAS CARTAS CALLAN</h4>
      </div>
      <div class="reading-content">
        <p>⚠️ ${escapeHtml(err.message)}</p>
        <p>Si usas <strong>Ollama local</strong>, asegúrate de tener <code>ollama serve</code> corriendo y el modelo descargado (<code>llama3.2:3b</code>).</p>
        <p>Si usas <strong>OpenRouter</strong>, verifica tu API Key.</p>
      </div>
    `.trim();
    DOM.witchReading.classList.remove("hidden");
    DOM.witchReading.hidden = false;
    DOM.readingActions.classList.remove("hidden");
    DOM.readingActions.hidden = false;
  } finally {
    State.isDrawing = false;
    setButtonLoading(DOM.btnDraw, false);
  }
}

function returnToAccessGate() {
  Storage.clearSession();
  State.phase = "umbral";
  State.validatedCode = null;
  State.accessToken = null;
  State.feedbackToken = null;
  State.feedbackSent = false;
  State.currentTirada = null;
  State.currentQuestion = null;
  State.lastReadingText = null;
  updateAIClient();

  DOM.offerVeil.style.display = "";
  DOM.ritualDivider.style.display = "";
  DOM.unlockChamber.style.display = "";
  DOM.ritualWorkspace.classList.add("hidden");
  DOM.ritualWorkspace.hidden = true;
  DOM.revelationChamber.classList.add("hidden");
  DOM.revelationChamber.hidden = true;
  DOM.readingActions.classList.add("hidden");
  DOM.codeInput.value = "";
  setInputState(DOM.codeInput, "idle");
  showStatus(DOM.codeStatus, "Tu sesión terminó. Ingresa de nuevo tu código.", "info");
}

// ============================================================
// SOLICITUD A IA + TYPEWRITER
// ============================================================

async function solicitarLecturaIA(tirada, pregunta) {
  const resumen = generarResumenTirada(tirada);
  const memoriaLocal = memoriaDesdeHistorialLocal(Storage.getHistory());
  const horaLocal = (() => {
    try {
      return new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  })();
  const esWorker = State.aiClient?.provider === "worker";
  const { prompt: userPrompt, contexto, dominio } = construirPromptLectura(tirada, pregunta, {
    memoria: esWorker ? null : memoriaLocal,
    horaLocal
  });
  State.lastReadingFromWorker = esWorker;

  // Mostrar estado "canalizando"
  DOM.witchReading.classList.remove("hidden");
  DOM.witchReading.hidden = false;
  DOM.readingActions.classList.add("hidden");
  DOM.readingActions.hidden = true;

  try {
    let respuesta;
    const lecturaGeneral = generarLecturaGeneral(tirada, pregunta);
    if (!State.aiClient || typeof State.aiClient.ask !== "function") {
      respuesta = generarLecturaDemo(tirada, pregunta);
    } else {
      respuesta = await State.aiClient.ask(userPrompt, null, {
        pregunta,
        cartas: contexto,
        dominio: dominio.id,
        cartasNombres: tirada.map(carta => carta.nombre).filter(Boolean),
        horaLocal
      });
      // Red de seguridad: quitar cualquier mención a posición u orientación y pulir clichés
      respuesta = humanizarTexto(limpiarSalida(respuesta), { memoria: memoriaLocal });
      // Control de calidad: si falta lo esencial, se completa con la lectura local
      const qa = evaluarLectura(respuesta, { pregunta, tirada });
      if (!qa.ok) {
        console.warn("Lectura incompleta; se completa con la local:", qa.graves);
        respuesta = humanizarTexto([respuesta, lecturaGeneral].filter(Boolean).join("\n\n"), { memoria: memoriaLocal });
      } else if (qa.avisos.length) {
        console.warn("Avisos de la lectura:", qa.avisos);
      }
      const humanizacion = evaluarHumanizacion(respuesta, memoriaLocal);
      if (!humanizacion.ok) {
        console.warn("Avisos de humanización:", humanizacion.problemas);
      }
    }
    // Garantía final: nunca dejar sin lectura general
    if (!respuesta || !/lectura general/i.test(respuesta)) {
      respuesta = [respuesta, lecturaGeneral].filter(Boolean).join("\n\n");
    }
    State.lastReadingText = respuesta;

    // Renderizar con typewriter
    await renderWitchReading(respuesta, DOM.witchReading, {
      speed: 8,
      onComplete: () => {
        DOM.btnCopy.classList.remove("hidden");
        DOM.btnCopy.hidden = false;
        DOM.readingActions.classList.remove("hidden");
        DOM.readingActions.hidden = false;
        mostrarFeedbackLectura();
      }
    });

    // Guardar para copiar
    Storage.setLastReading(
      `PREGUNTA: ${pregunta}\n\n${resumen}\n\n--- LECTURA ---\n${respuesta}`
    );

  } catch (err) {
    throw err; // Re-lanzar para manejo en handleDrawCards
  }
}

// ============================================================
// ACCIONES POST-LECTURA
// ============================================================

function mostrarFeedbackLectura() {
  if (!DOM.readingFeedback) return;
  State.feedbackSent = false;
  const esDemo = State.validatedCode === "demo";
  const mostrar = !esDemo;
  DOM.readingFeedback.hidden = !mostrar;
  DOM.readingFeedback.classList.toggle("hidden", !mostrar);
  if (!mostrar) return;
  [DOM.btnFeedbackYes, DOM.btnFeedbackNo].forEach(btn => {
    if (!btn) return;
    btn.disabled = false;
    btn.classList.remove("is-selected");
  });
}

async function handleFeedback(util) {
  if (State.feedbackSent) return;
  const botones = [DOM.btnFeedbackYes, DOM.btnFeedbackNo].filter(Boolean);
  botones.forEach(btn => { btn.disabled = true; });
  try {
    if (State.lastReadingFromWorker && State.feedbackToken && CONFIG.ACCESS_API_URL) {
      const res = await fetch(`${CONFIG.ACCESS_API_URL.replace(/\/+$/, "")}/feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${State.feedbackToken}`
        },
        body: JSON.stringify({ util })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "No se pudo guardar tu valoración.");
      State.feedbackToken = null;
    } else {
      Storage.setLastHistoryFeedback(util);
    }
    State.feedbackSent = true;
    (util ? DOM.btnFeedbackYes : DOM.btnFeedbackNo)?.classList.add("is-selected");
    botones.forEach(btn => { btn.disabled = true; });
    showToast("Gracias. Lo tendré en cuenta para tu próxima lectura.", "success");
  } catch (err) {
    botones.forEach(btn => { btn.disabled = false; });
    showToast(err.message || "No se pudo guardar tu valoración.", "error");
  }
}

async function handleCopyReading() {
  const text = Storage.getLastReading();
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    DOM.btnCopy.textContent = "✅ ¡Copiada!";
    showToast("Lectura copiada al portapapeles", "success");
    setTimeout(() => {
      DOM.btnCopy.textContent = "📋 Copiar Lectura Completa";
    }, 2000);
  } catch {
    showToast("No se pudo copiar. Selecciona y copia manualmente.", "error");
  }
}

function handleNewReading() {
  // Una consulta por pago: al finalizar/volver, regresar al inicio.
  State.currentTirada = null;
  State.currentQuestion = null;
  State.lastReadingText = null;
  State.validatedCode = null;
  State.accessToken = null;
  State.feedbackToken = null;
  State.feedbackSent = false;
  State.hasCompletedReading = false;
  try { Storage.clearAccessToken(); Storage.clearSession(); } catch {}
  Storage.setLastQuestion(""); // no restaurar la pregunta de una consulta ya consumida

  DOM.revelationChamber.classList.add("hidden");
  DOM.revelationChamber.hidden = true;
  DOM.witchReading.classList.add("hidden");
  DOM.witchReading.hidden = true;
  DOM.readingActions.classList.add("hidden");
  DOM.readingActions.hidden = true;
  if (DOM.readingFeedback) {
    DOM.readingFeedback.hidden = true;
    DOM.readingFeedback.classList.add("hidden");
  }
  DOM.parchmentGrid.innerHTML = "";
  DOM.questionTextarea.value = "";
  if (DOM.questionVessel) DOM.questionVessel.hidden = false;
  if (DOM.workspaceHeader) DOM.workspaceHeader.hidden = false;
  if (DOM.questionDisplay) { DOM.questionDisplay.textContent = ""; DOM.questionDisplay.hidden = true; }
  if (DOM.btnNewReading) DOM.btnNewReading.textContent = "🔄 Nueva Consulta";

  // Volver a la página de inicio
  State.phase = "umbral";
  DOM.avatarAltar.hidden = false;
  DOM.ritualBadge.hidden = false;
  DOM.offerVeil.style.display = "";
  DOM.offerVeil.hidden = false;
  DOM.ritualDivider.style.display = "";
  DOM.ritualDivider.hidden = false;
  DOM.unlockChamber.style.display = "";
  DOM.unlockChamber.hidden = false;
  if (DOM.accessBand) DOM.accessBand.style.display = "";
  DOM.ritualWorkspace.classList.add("hidden");
  DOM.ritualWorkspace.hidden = true;
  if (DOM.btnDraw) DOM.btnDraw.classList.remove("hidden");
  if (DOM.secureAINotice) DOM.secureAINotice.hidden = !CONFIG.ACCESS_API_URL;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ============================================================
// UTILIDADES
// ============================================================

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function detectReducedMotion() {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) {
    document.documentElement.style.setProperty("--motion-quick", "0ms");
    document.documentElement.style.setProperty("--motion-base", "0ms");
    document.documentElement.style.setProperty("--motion-ritual", "0ms");
    document.documentElement.style.setProperty("--motion-slow", "0ms");
    Storage.setReducedMotion(true);
  }
}

// ============================================================
// ARRANQUE
// ============================================================

document.addEventListener("DOMContentLoaded", init);

// Exportar para debugging en consola
window.__BRUJITA__ = {
  State,
  CONFIG,
  Storage,
  activarModoDemo,
  drawTest: () => handleDrawCards()
};