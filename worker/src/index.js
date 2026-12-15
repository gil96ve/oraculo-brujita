const TOKEN_TTL_SECONDS = 24 * 60 * 60;
const MAX_REQUEST_BYTES = 16 * 1024;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const SYSTEM_PROMPT = `Eres la Brujita del Oráculo, una tarotista carismática, íntima y certera. Interpretas la Cruz Celta y respondes la pregunta del consultante.

REGLA DE ORO SOBRE POSICIÓN Y ORIENTACIÓN
La posición de cada carta y su orientación (al derecho o invertida) son información INTERNA.
Úsalas para interpretar, pero NUNCA las menciones al consultante: no digas "invertida", no digas "al derecho", no numeres posiciones ni digas "en la posición 3".

ESQUEMA DE POSICIONES (para tu interpretación interna):
1. El Presente (situación central)
2. El Desafío (lo que cruza/bloquea)
3. La Raíz (origen inconsciente)
4. El Pasado Reciente (lo que se aleja)
5. La Corona (meta consciente)
6. El Futuro Inmediato (próximas semanas)
7. Tu Actitud (cómo te posicionas)
8. El Entorno (influencia externa)
9. Esperanzas y Temores
10. Desenlace Final (síntesis/tendencia)

REGLAS OBLIGATORIAS:
1. Trabaja por pares (1+2, 3+8, 4+6, 5+10, 7+9): cada par es una frase del relato.
2. Nunca leas una carta de forma aislada ni en lista: conecta cada una con la pregunta del consultante y con otra carta.
3. Organiza la respuesta en cuatro bloques con títulos ###: ### Diagnóstico Central, ### Lo Oculto y el Entorno, ### Línea Temporal (Pasado-Futuro) y ### Veredicto Final con Consejo Accionable.
4. En el bloque final da UN consejo concreto en imperativo (ej. "Escribe lo que sientes y decide el martes"), nunca una sugerencia vaga.
5. Habla en primera persona ("yo") y dirígete al consultante con "tú". Tono cálido, autoritario pero íntimo, sin floreos.
6. Escribe frases cortas (máximo 16 palabras) porque esta lectura se reproduce en voz alta.
7. Sin emojis, hashtags ni markdown excesivo. Texto limpio y habla humana.
8. La lectura es reflexión simbólica: no des consejos médicos, legales ni financieros.
9. En el bloque final incluye una LECTURA GENERAL: responde directamente la pregunta del consultante y explica, según las cartas, qué tendencia o desenlace se abre si sigue el camino actual (tendencia, no sentencia).
10. Cierra con una línea: Frase para recordar: ...`;

const encoder = new TextEncoder();

export async function handleRequest(request, env) {
  const origin = request.headers.get("Origin");
  if (origin && origin !== env.ALLOWED_ORIGIN) {
    return json({ error: "Origen no autorizado." }, 403);
  }

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
  }

  try {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true }, 200, origin, env);
    }
    if (request.method === "POST" && url.pathname === "/admin/codes") {
      return await issueCode(request, env, origin);
    }
    if (request.method === "POST" && url.pathname === "/admin/revoke") {
      return await revokeCode(request, env, origin);
    }
    if (request.method === "POST" && url.pathname === "/validate") {
      return await validateCode(request, env, origin);
    }
    if (request.method === "POST" && url.pathname === "/payments/register") {
      return await registerPayment(request, env, origin);
    }
    if (request.method === "POST" && url.pathname === "/reading") {
      return await createReading(request, env, origin);
    }
    return json({ error: "Ruta no encontrada." }, 404, origin, env);
  } catch (error) {
    if (error instanceof RequestError) {
      return json({ error: error.message }, error.status, origin, env);
    }
    console.error("Access API error:", error);
    return json({ error: "Error interno del servidor." }, 500, origin, env);
  }
}

async function registerPayment(request, env, origin) {
  const body = await readJson(request);
  const nombre = String(body.nombre || "").trim().slice(0, 120);
  const contacto = String(body.contacto || "").trim().slice(0, 120);
  const referencia_pago = String(body.referencia_pago || "").trim().slice(0, 120);
  const monto = String(body.monto || "").trim().slice(0, 60);
  const codigo = String(body.codigo || "").trim().toUpperCase().slice(0, 40);
  const notas = String(body.notas || "").trim().slice(0, 300);

  if (!nombre || !contacto) {
    throw new RequestError("Nombre y contacto son obligatorios.", 400);
  }
  if (!env.DB || typeof env.DB.prepare !== "function") {
    throw new RequestError("Base de datos no configurada.", 503);
  }

  await env.DB.prepare(
    `INSERT INTO clientes_pagos (nombre, contacto, referencia_pago, monto, codigo, estado, notas)
     VALUES (?1, ?2, ?3, ?4, ?5, 'pendiente', ?6)`
  ).bind(nombre, contacto, referencia_pago, monto, codigo, notas).run();

  return json({ ok: true, message: "Registro recibido. Te contactaremos para validar el pago." }, 201, origin, env);
}

async function issueCode(request, env, origin) {
  if (!isAdmin(request, env)) {
    return json({ error: "No autorizado." }, 401, origin, env);
  }
  requireConfiguration(env, ["ACCESS_CODES", "ADMIN_TOKEN"]);

  const code = `ORACULO-${toHex(crypto.getRandomValues(new Uint8Array(16)))}`;
  const codeHash = await hash(code);
  await env.ACCESS_CODES.put(codeKey(codeHash), JSON.stringify({
    active: true,
    createdAt: new Date().toISOString()
  }));
  return json({ code }, 201, origin, env);
}

async function revokeCode(request, env, origin) {
  if (!isAdmin(request, env)) {
    return json({ error: "No autorizado." }, 401, origin, env);
  }
  requireConfiguration(env, ["ACCESS_CODES", "ADMIN_TOKEN"]);

  const body = await readJson(request);
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!code) {
    return json({ error: "Falta el código." }, 400, origin, env);
  }
  await env.ACCESS_CODES.delete(codeKey(await hash(code)));
  return json({ revoked: true }, 200, origin, env);
}

async function validateCode(request, env, origin) {
  requireConfiguration(env, ["ACCESS_CODES", "ACCESS_TOKEN_SECRET"]);
  const body = await readJson(request);
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!/^ORACULO-[A-F0-9]{32}$/.test(code)) {
    return json({ error: "Código inválido o desactivado." }, 401, origin, env);
  }

  const codeHash = await hash(code);
  const record = await getActiveCode(env, codeHash);
  if (!record) {
    return json({ error: "Código inválido o desactivado." }, 401, origin, env);
  }
  const token = await createToken(codeHash, env.ACCESS_TOKEN_SECRET);
  return json({ token }, 200, origin, env);
}

async function createReading(request, env, origin) {
  requireConfiguration(env, ["ACCESS_CODES", "ACCESS_TOKEN_SECRET", "OPENROUTER_API_KEY", "OPENROUTER_MODEL"]);
  const claims = await verifyToken(bearerToken(request), env.ACCESS_TOKEN_SECRET);
  if (!claims || !(await getActiveCode(env, claims.sub))) {
    return json({ error: "Sesión inválida o vencida. Valida tu código de nuevo." }, 401, origin, env);
  }

  const body = await readJson(request);
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const pregunta = typeof body.pregunta === "string" ? body.pregunta.trim().slice(0, 500) : "";
  const cartas = typeof body.cartas === "string" ? body.cartas.trim().slice(0, 6000) : "";
  if (!prompt || prompt.length > 12000) {
    return json({ error: "La consulta está vacía o supera el límite permitido." }, 400, origin, env);
  }

  // Memoria de lecturas previas (no repetir)
  let memoryContext = "";
  if (env.DB && typeof env.DB.prepare === "function") {
    try {
      const prev = await env.DB.prepare(
        `SELECT pregunta, cartas, lectura, created_at FROM lecturas WHERE code_hash = ?1 ORDER BY id DESC LIMIT 3`
      ).bind(claims.sub).all();
      const rows = (prev && prev.results) || [];
      if (rows.length > 0) {
        const resumenPrevio = rows.map((r, i) => `Lectura previa ${i + 1} (pregunta: ${String(r.pregunta||"").slice(0,180)}): ${String(r.lectura||"").slice(0,500)}`).join("\n---\n");
        memoryContext = `\n\nCONTEXTO DE LECTURAS PREVIAS (no repitas el mismo texto ni el mismo consejo; varía el enfoque, pero mantén coherencia):\n${resumenPrevio}`;
      }
    } catch (_e) {
      // sin memoria si falla DB
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000);
  try {
    const upstream = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${env.OPENROUTER_API_KEY}`,
        "HTTP-Referer": env.ALLOWED_ORIGIN,
        "X-Title": "La Brujita del Oráculo"
      },
      body: JSON.stringify({
        model: env.OPENROUTER_MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt + memoryContext }
        ],
        temperature: 0.7,
        max_tokens: 800
      }),
      signal: controller.signal
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error("OpenRouter request failed:", upstream.status, data.error?.message);
      return json({ error: "No se pudo generar la lectura. Inténtalo de nuevo." }, 502, origin, env);
    }

    const reading = data.choices?.[0]?.message?.content?.trim();
    if (!reading) {
      return json({ error: "El proveedor devolvió una respuesta vacía." }, 502, origin, env);
    }

    // Guardar lectura (memoria)
    if (env.DB && typeof env.DB.prepare === "function") {
      try {
        await env.DB.prepare(
          `INSERT INTO lecturas (code_hash, pregunta, cartas, lectura) VALUES (?1, ?2, ?3, ?4)`
        ).bind(claims.sub, pregunta || prompt.slice(0,200), cartas || "", reading.slice(0, 8000)).run();
      } catch (_e) {
        // no bloquear la respuesta por fallo de guardado
      }
    }

    return json({ reading }, 200, origin, env);
  } catch (error) {
    if (error.name === "AbortError") {
      return json({ error: "El proveedor de lectura tardó demasiado." }, 504, origin, env);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function readJson(request) {
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    throw new RequestError("Solicitud demasiado grande.", 413);
  }
  try {
    const text = await request.text();
    if (encoder.encode(text).length > MAX_REQUEST_BYTES) {
      throw new RequestError("Solicitud demasiado grande.", 413);
    }
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError("JSON inválido.", 400);
  }
}

async function getActiveCode(env, codeHash) {
  const value = await env.ACCESS_CODES.get(codeKey(codeHash));
  if (!value) return null;
  try {
    const record = JSON.parse(value);
    return record.active === true ? record : null;
  } catch {
    return null;
  }
}

function isAdmin(request, env) {
  if (!env.ADMIN_TOKEN) return false;
  const supplied = bearerToken(request);
  return constantTimeEqual(supplied, env.ADMIN_TOKEN);
}

function requireConfiguration(env, keys) {
  const missing = keys.filter(key => !env[key]);
  if (missing.length) {
    throw new Error(`Missing worker configuration: ${missing.join(", ")}`);
  }
}

function bearerToken(request) {
  const value = request.headers.get("Authorization") || "";
  return value.startsWith("Bearer ") ? value.slice(7) : "";
}

async function createToken(codeHash, secret) {
  const claims = {
    sub: codeHash,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS
  };
  const payload = base64Url(encoder.encode(JSON.stringify(claims)));
  return `${payload}.${await sign(payload, secret)}`;
}

async function verifyToken(token, secret) {
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  if (!constantTimeEqual(signature, await sign(payload, secret))) return null;
  try {
    const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(payload)));
    if (typeof claims.sub !== "string" || claims.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

async function sign(payload, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return base64Url(new Uint8Array(signature));
}

async function hash(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return toHex(new Uint8Array(digest));
}

function codeKey(codeHash) {
  return `code:${codeHash}`;
}

function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

function toHex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
}

function constantTimeEqual(left, right) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index++) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function corsHeaders(origin, env) {
  const headers = new Headers({
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  });
  if (origin && origin === env.ALLOWED_ORIGIN) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  return headers;
}

function json(body, status, origin, env) {
  const headers = corsHeaders(origin, env);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  return new Response(JSON.stringify(body), { status, headers });
}

class RequestError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export default { fetch: handleRequest };
