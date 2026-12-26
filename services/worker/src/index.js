import {
  actualizarMemoria,
  construirBloquePromptEnriquecido,
  crearMemoriaVacia,
  humanizarTexto,
  normalizarMemoria,
  registrarFeedback
} from "../../../packages/tarot-core/memory-engine.js";
import { WEB_SYSTEM_PROMPT } from "../../../packages/tarot-core/contract.js";

const TOKEN_TTL_SECONDS = 24 * 60 * 60;
const MAX_REQUEST_BYTES = 24 * 1024;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MAX_UPSTREAM_TOKENS = 1600;
const MODEL_ATTEMPT_TIMEOUT_MS = 28000;
const MEMORY_KEY_PREFIX = "memory:";
const SYSTEM_PROMPT = WEB_SYSTEM_PROMPT;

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
    if (request.method === "POST" && url.pathname === "/feedback") {
      return await saveFeedback(request, env, origin);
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

function modelosDisponibles(env) {
  const raw = env.OPENROUTER_MODELS || env.OPENROUTER_MODEL || "";
  return [...new Set(raw.split(",").map(m => m.trim()).filter(Boolean))];
}

async function cargarMemoria(env, codeHash) {
  if (!env.ACCESS_CODES || typeof env.ACCESS_CODES.get !== "function") return crearMemoriaVacia();
  try {
    const raw = await env.ACCESS_CODES.get(MEMORY_KEY_PREFIX + codeHash);
    return normalizarMemoria(raw);
  } catch (_e) {
    return crearMemoriaVacia();
  }
}

async function guardarMemoria(env, codeHash, memoria) {
  if (!env.ACCESS_CODES || typeof env.ACCESS_CODES.put !== "function") return;
  try {
    await env.ACCESS_CODES.put(MEMORY_KEY_PREFIX + codeHash, JSON.stringify(memoria));
  } catch (_e) {
    // no bloquear la lectura si falla el guardado
  }
}

async function solicitarOpenRouter(env, model, systemPrompt, userPrompt, timeoutMs = MODEL_ATTEMPT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const upstream = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${env.OPENROUTER_API_KEY}`,
        "HTTP-Referer": env.ALLOWED_ORIGIN,
        "X-Title": "Oráculo Sereno"
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: MAX_UPSTREAM_TOKENS,
        reasoning: { enabled: false }
      }),
      signal: controller.signal
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return {
        ok: false,
        error: `OpenRouter ${upstream.status}: ${data.error?.message || "error"}`
      };
    }
    const reading = data.choices?.[0]?.message?.content?.trim();
    if (!reading) {
      return { ok: false, error: "El proveedor devolvió una respuesta vacía." };
    }
    return { ok: true, reading };
  } catch (error) {
    if (error.name === "AbortError") {
      return { ok: false, error: "El proveedor de lectura tardó demasiado." };
    }
    return { ok: false, error: error?.message || "Error de red" };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function createReading(request, env, origin) {
  requireConfiguration(env, ["ACCESS_CODES", "ACCESS_TOKEN_SECRET", "OPENROUTER_API_KEY", "OPENROUTER_MODEL"]);
  const claims = await verifyToken(bearerToken(request), env.ACCESS_TOKEN_SECRET);
  const codeRecord = claims ? await getActiveCode(env, claims.sub) : null;
  if (!claims || !codeRecord) {
    return json({ error: "Sesión inválida o vencida. Valida tu código de nuevo." }, 401, origin, env);
  }

  const body = await readJson(request);
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const pregunta = typeof body.pregunta === "string" ? body.pregunta.trim().slice(0, 500) : "";
  const cartas = typeof body.cartas === "string" ? body.cartas.trim().slice(0, 6000) : "";
  const dominio = typeof body.dominio === "string" ? body.dominio.trim().slice(0, 30) : "";
  const cartasNombres = Array.isArray(body.cartasNombres)
    ? body.cartasNombres.filter(c => typeof c === "string").map(c => c.trim().slice(0, 60)).filter(Boolean).slice(0, 12)
    : [];
  const horaLocal = typeof body.horaLocal === "string" ? body.horaLocal.trim().slice(0, 40) : "";
  if (!prompt || prompt.length > 12000) {
    return json({ error: "La consulta está vacía o supera el límite permitido." }, 400, origin, env);
  }
  if (!env.DB || typeof env.DB.prepare !== "function") {
    return json({ error: "Pagos requieren D1 configurado para consumo atómico." }, 503, origin, env);
  }

  // KV no tiene compare-and-swap: D1 decide quién recibe el único claim.
  const claim = await claimReading(env, claims.sub);
  if (!claim) {
    return json({ error: "Sesión inválida o vencida. Valida tu código de nuevo." }, 401, origin, env);
  }

  let claimCompleted = false;
  try {
    const modelos = modelosDisponibles(env);
    if (!modelos.length) {
      throw new Error("Missing worker configuration: OPENROUTER_MODEL");
    }

    const memoria = await cargarMemoria(env, claims.sub);
    const bloque = construirBloquePromptEnriquecido({
      pregunta,
      dominio,
      tirada: cartasNombres,
      memoria,
      horaLocal
    });
    const promptEnriquecido = `${prompt}\n\n---\n${bloque.texto}`;

    let reading = "";
    let ultimoError = "No se pudo generar la lectura.";
    for (const model of modelos) {
      const intento = await solicitarOpenRouter(env, model, SYSTEM_PROMPT, promptEnriquecido);
      if (intento.ok) {
        reading = intento.reading;
        break;
      }
      ultimoError = intento.error;
      console.error("OpenRouter request failed:", model, intento.error);
    }
    if (!reading) {
      return json({ error: ultimoError.includes("tardó demasiado") ? "El proveedor de lectura tardó demasiado." : "No se pudo generar la lectura. Inténtalo de nuevo." }, 502, origin, env);
    }

    const lecturaHumana = humanizarTexto(reading, { memoria });
    if (!lecturaHumana.trim()) {
      return json({ error: "El proveedor devolvió una respuesta vacía." }, 502, origin, env);
    }

    const memoriaActualizada = actualizarMemoria({
      pregunta,
      dominio,
      tirada: cartasNombres,
      lectura: lecturaHumana,
      variante: bloque.variantIndex
    }, memoria);
    await guardarMemoria(env, claims.sub, memoriaActualizada);

    try {
      await env.DB.prepare(
        `INSERT INTO lecturas (code_hash, pregunta, cartas, lectura) VALUES (?1, ?2, ?3, ?4)`
      ).bind(claims.sub, pregunta || prompt.slice(0, 200), cartas || "", lecturaHumana.slice(0, 8000)).run();
    } catch (_e) {
      // no bloquear la respuesta por fallo de guardado
    }

    await completeReadingClaim(env, claims.sub, claim);
    claimCompleted = true;
    return json({ reading: lecturaHumana }, 200, origin, env);
  } finally {
    if (!claimCompleted) {
      try {
        await releaseReadingClaim(env, claims.sub, claim.claimId);
      } catch (error) {
        console.error("No se pudo liberar el claim de lectura:", error);
      }
    }
  }
}

async function saveFeedback(request, env, origin) {
  requireConfiguration(env, ["ACCESS_CODES", "ACCESS_TOKEN_SECRET"]);
  const claims = await verifyToken(bearerToken(request), env.ACCESS_TOKEN_SECRET);
  const codeRecord = claims ? await getCodeRecord(env, claims.sub) : null;
  if (!claims || !codeRecord || (codeRecord.active !== true && !codeRecord.consumedAt)) {
    return json({ error: "Sesión inválida o vencida. Valida tu código de nuevo." }, 401, origin, env);
  }
  const body = await readJson(request);
  if (typeof body.util !== "boolean") {
    return json({ error: "Falta valorar la lectura." }, 400, origin, env);
  }
  const memoria = await cargarMemoria(env, claims.sub);
  const { memoria: actualizada, guardado } = registrarFeedback(memoria, {
    util: body.util,
    nota: typeof body.nota === "string" ? body.nota.slice(0, 160) : ""
  });
  if (guardado) await guardarMemoria(env, claims.sub, actualizada);
  return json({ ok: true, saved: guardado }, 200, origin, env);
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

async function getCodeRecord(env, codeHash) {
  const value = await env.ACCESS_CODES.get(codeKey(codeHash));
  if (!value) return null;
  try {
    const record = JSON.parse(value);
    return record && typeof record === "object" ? record : null;
  } catch {
    return null;
  }
}

async function getActiveCode(env, codeHash) {
  const record = await getCodeRecord(env, codeHash);
  return record?.active === true ? record : null;
}

async function claimReading(env, codeHash) {
  const claimId = crypto.randomUUID();
  const result = await env.DB.prepare(
    `INSERT INTO reading_claims (code_hash, claim_id, status)
     VALUES (?1, ?2, 'claimed')
     ON CONFLICT(code_hash) DO NOTHING`
  ).bind(codeHash, claimId).run();
  if (result.meta?.changes !== 1) return null;

  try {
    const codeRecord = await getActiveCode(env, codeHash);
    if (!codeRecord) {
      await releaseReadingClaim(env, codeHash, claimId);
      return null;
    }
    return { claimId, codeRecord };
  } catch (error) {
    try {
      await releaseReadingClaim(env, codeHash, claimId);
    } catch (_releaseError) {
      // El claim permanece en D1 para fallar cerrado si no se puede liberar.
    }
    throw error;
  }
}

async function releaseReadingClaim(env, codeHash, claimId) {
  await env.DB.prepare(
    `DELETE FROM reading_claims
     WHERE code_hash = ?1 AND claim_id = ?2 AND status = 'claimed'`
  ).bind(codeHash, claimId).run();
}

async function completeReadingClaim(env, codeHash, claim) {
  const consumedAt = new Date().toISOString();
  const result = await env.DB.prepare(
    `UPDATE reading_claims
     SET status = 'consumed', consumed_at = ?2
     WHERE code_hash = ?1 AND claim_id = ?3 AND status = 'claimed'`
  ).bind(codeHash, consumedAt, claim.claimId).run();
  if (result.meta?.changes !== 1) {
    throw new Error("El claim de lectura ya no está activo.");
  }
  await env.ACCESS_CODES.put(codeKey(codeHash), JSON.stringify({
    ...claim.codeRecord,
    active: false,
    consumedAt
  }));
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
