/**
 * AI CLIENT — Cliente unificado para Ollama (local) y OpenRouter (nube)
 * Interfaz común: ask(systemPrompt, userPrompt, options) → Promise<string>
 */

const SYSTEM_PROMPT_BRUJITA = `Eres la Brujita del Oráculo, una tarotista cálida, directa y simbólica.
TAREA: devuelve SOLO una síntesis de 2 a 4 frases que responda la pregunta y conecte las cartas clave.
Usa lenguaje condicional y de tendencia; nunca prometas el futuro ni des una sentencia cerrada.
No uses títulos ###, listas, markdown, numeración, posiciones, orientaciones ni "Lectura General".
Habla en primera persona, dirígete al consultante con "tú" y cierra devolviendo agencia.
No des consejos médicos, legales ni financieros.`;

export class AIClient {
  constructor(options = {}) {
    this.provider = options.provider || "ollama";
    this.model = options.model || "";
    this.apiKey = options.apiKey || "";
    this.baseURL = options.baseURL || "";
    this.timeout = options.timeout || 60000; // 60s default
  }

  setConfig({ provider, model, apiKey, baseURL }) {
    if (provider) this.provider = provider;
    if (model) this.model = model;
    if (apiKey !== undefined) this.apiKey = apiKey;
    if (baseURL) this.baseURL = baseURL;
  }

  async ask(userPrompt, customSystemPrompt = null, meta = {}) {
    const systemPrompt = customSystemPrompt || SYSTEM_PROMPT_BRUJITA;

    if (this.provider === "ollama") {
      return this._askOllama(systemPrompt, userPrompt);
    } else if (this.provider === "worker") {
      return this._askWorker(userPrompt, meta);
    } else {
      return this._askOpenRouter(systemPrompt, userPrompt);
    }
  }

  async _askWorker(userPrompt, meta = {}) {
    if (!this.baseURL) {
      throw new Error("Falta configurar el servidor de acceso");
    }
    if (!this.apiKey) {
      throw new Error("Tu sesión de acceso expiró. Valida tu código de nuevo.");
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const res = await fetch(`${this.baseURL.replace(/\/+$/, "")}/reading`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({ prompt: userPrompt, ...meta }),
        signal: controller.signal
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const error = new Error(data.error || `Servidor de lectura HTTP ${res.status}`);
        error.status = res.status;
        throw error;
      }

      const content = data.reading || "";
      if (!content.trim()) {
        throw new Error("Respuesta vacía del servidor de lectura");
      }

      return content.trim();
    } catch (err) {
      if (err.name === "AbortError") {
        throw new Error(`Timeout (${this.timeout / 1000}s) esperando al servidor de lectura`);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async _askOllama(systemPrompt, userPrompt) {
    const url = this.baseURL || "http://localhost:11434/api/chat";
    const model = this.model || "llama3.2:3b";

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          stream: false,
          options: { temperature: 0.7, top_p: 0.9 }
        }),
        signal: controller.signal
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(`Ollama HTTP ${res.status}: ${errText}`);
      }

      const data = await res.json();
      const content = data.message?.content || data.response || "";

      if (!content.trim()) {
        throw new Error("Respuesta vacía del modelo local");
      }

      return content.trim();
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === "AbortError") {
        throw new Error(`Timeout (${this.timeout / 1000}s) esperando a Ollama`);
      }
      if (err.message.includes("Failed to fetch") || err.message.includes("ECONNREFUSED")) {
        throw new Error("No se puede conectar a Ollama. ¿Está corriendo? (ollama serve)");
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async _askOpenRouter(systemPrompt, userPrompt) {
    if (!this.apiKey) {
      throw new Error("Falta API Key de OpenRouter");
    }

    const model = this.model || "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free";
    const url = "https://openrouter.ai/api/v1/chat/completions";

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${this.apiKey}`,
          "HTTP-Referer": window.location.origin,
          "X-Title": "La Brujita del Oráculo"
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          temperature: 0.7,
          max_tokens: 1600,
          reasoning: { enabled: false }
        }),
        signal: controller.signal
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(`OpenRouter HTTP ${res.status}: ${errData.error?.message || "Error desconocido"}`);
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content || "";

      if (!content.trim()) {
        throw new Error("Respuesta vacía de OpenRouter");
      }

      return content.trim();
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === "AbortError") {
        throw new Error(`Timeout (${this.timeout / 1000}s) esperando a OpenRouter`);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // Verificar conectividad
  async healthCheck() {
    try {
      if (this.provider === "ollama") {
        const res = await fetch(this.baseURL?.replace("/api/chat", "") || "http://localhost:11434", {
          method: "GET",
          signal: AbortSignal.timeout(3000)
        });
        return res.ok;
      } else {
        // OpenRouter: solo validamos que haya API key
        return !!this.apiKey;
      }
    } catch {
      return false;
    }
  }
}

// Factory function para uso simple
export function createAIClient(config) {
  return new AIClient(config);
}