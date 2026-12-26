/**
 * STORAGE — Wrapper seguro para localStorage con valores por defecto y migración
 */

const STORAGE_KEYS = {
  // Configuración IA
  PROVIDER: "tarot_provider",
  MODEL: "tarot_model",
  API_KEY: "tarot_apikey",

  // Estado de sesión
  ACCESS_TOKEN: "tarot_access_token",
  LAST_QUESTION: "tarot_last_question",
  LAST_READING: "tarot_last_reading",
  READING_HISTORY: "tarot_history",

  // Preferencias UI
  REDUCED_MOTION: "tarot_reduced_motion",
  THEME: "tarot_theme"
};

const DEFAULTS = {
  [STORAGE_KEYS.PROVIDER]: "ollama",
  [STORAGE_KEYS.MODEL]: "llama3.2:3b",
  [STORAGE_KEYS.API_KEY]: "",
  [STORAGE_KEYS.LAST_QUESTION]: "",
  [STORAGE_KEYS.LAST_READING]: "",
  [STORAGE_KEYS.READING_HISTORY]: "[]",
  [STORAGE_KEYS.REDUCED_MOTION]: "false",
  [STORAGE_KEYS.THEME]: "ritual"
};

// ---- Helpers internos ----

function safeGet(key) {
  try {
    const value = localStorage.getItem(key);
    return value !== null ? value : DEFAULTS[key] || "";
  } catch {
    return DEFAULTS[key] || "";
  }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, String(value));
    return true;
  } catch {
    return false;
  }
}

function safeSessionGet(key) {
  try {
    return sessionStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function safeSessionSet(key, value) {
  try {
    sessionStorage.setItem(key, String(value));
    return true;
  } catch {
    return false;
  }
}

function safeSessionRemove(key) {
  try {
    sessionStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function parseJSON(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function stringifyJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// ---- API Pública ----

export const Storage = {
  // Config IA
  getProvider() { return safeGet(STORAGE_KEYS.PROVIDER); },
  setProvider(v) { return safeSet(STORAGE_KEYS.PROVIDER, v); },

  getModel() { return safeGet(STORAGE_KEYS.MODEL); },
  setModel(v) { return safeSet(STORAGE_KEYS.MODEL, v); },

  getApiKey() { return safeSessionGet(STORAGE_KEYS.API_KEY); },
  setApiKey(v) { return safeSessionSet(STORAGE_KEYS.API_KEY, v); },

  // Sesión actual
  getAccessToken() { return safeSessionGet(STORAGE_KEYS.ACCESS_TOKEN); },
  setAccessToken(v) { return safeSessionSet(STORAGE_KEYS.ACCESS_TOKEN, v); },

  getLastQuestion() { return safeGet(STORAGE_KEYS.LAST_QUESTION); },
  setLastQuestion(v) { return safeSet(STORAGE_KEYS.LAST_QUESTION, v); },

  getLastReading() { return safeGet(STORAGE_KEYS.LAST_READING); },
  setLastReading(v) { return safeSet(STORAGE_KEYS.LAST_READING, v); },

  // Historial (máx 20 entradas)
  getHistory() {
    const history = parseJSON(STORAGE_KEYS.READING_HISTORY, []);
    return Array.isArray(history) ? history : [];
  },

  addToHistory(entry) {
    const history = this.getHistory();
    const newEntry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      timestamp: new Date().toISOString(),
      code: entry.code || "",
      question: entry.question || "",
      reading: entry.reading || "",
      cards: entry.cards || [],
      feedback: entry.feedback === "util" || entry.feedback === "no_util" ? entry.feedback : null
    };
    history.unshift(newEntry);
    if (history.length > 20) history.pop();
    return stringifyJSON(STORAGE_KEYS.READING_HISTORY, history);
  },

  setLastHistoryFeedback(util) {
    const history = this.getHistory();
    if (!history.length) return false;
    const last = history[0];
    const feedback = util === true ? "util" : util === false ? "no_util" : null;
    if (last.feedback === feedback) return true;
    last.feedback = feedback;
    return stringifyJSON(STORAGE_KEYS.READING_HISTORY, history);
  },

  clearHistory() {
    return stringifyJSON(STORAGE_KEYS.READING_HISTORY, []);
  },

  // Preferencias
  getReducedMotion() {
    return safeGet(STORAGE_KEYS.REDUCED_MOTION) === "true";
  },
  setReducedMotion(v) {
    return safeSet(STORAGE_KEYS.REDUCED_MOTION, v ? "true" : "false");
  },

  getTheme() { return safeGet(STORAGE_KEYS.THEME); },
  setTheme(v) { return safeSet(STORAGE_KEYS.THEME, v); },

  // Utilidades
  clearSession({ preserveReading = false } = {}) {
    safeRemove(STORAGE_KEYS.LAST_QUESTION);
    if (!preserveReading) safeRemove(STORAGE_KEYS.LAST_READING);
    safeSessionRemove(STORAGE_KEYS.ACCESS_TOKEN);
  },

  clearAll() {
    Object.values(STORAGE_KEYS).forEach(k => safeRemove(k));
    safeSessionRemove(STORAGE_KEYS.API_KEY);
    safeSessionRemove(STORAGE_KEYS.ACCESS_TOKEN);
  },

  // Migración desde versión anterior (si existe)
  migrateFromLegacy() {
    const legacyKeys = {
      "tarot_provider": STORAGE_KEYS.PROVIDER,
      "tarot_model": STORAGE_KEYS.MODEL
    };
    let migrated = false;
    try {
      Object.entries(legacyKeys).forEach(([oldKey, newKey]) => {
        const val = localStorage.getItem(oldKey);
        if (val && !localStorage.getItem(newKey)) {
          safeSet(newKey, val);
          migrated = true;
        }
      });
      safeRemove(STORAGE_KEYS.API_KEY);
      safeRemove(STORAGE_KEYS.ACCESS_TOKEN);
      safeRemove("tarot_last_code");
    } catch {
      return migrated;
    }
    return migrated;
  }
};

// Inicializar migración al cargar
Storage.migrateFromLegacy();

// Detectar prefers-reduced-motion del sistema
if (typeof window !== "undefined") {
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const setReduced = (e) => Storage.setReducedMotion(e.matches);
  mediaQuery.addEventListener?.("change", setReduced);
  // Sync inicial
  if (mediaQuery.matches && !Storage.getReducedMotion()) {
    Storage.setReducedMotion(true);
  }
}