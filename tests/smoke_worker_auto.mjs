// Smoke del Worker real que genera el código de acceso desde el admin_token.
// Seguridad: el token se lee de un archivo temporal, nunca se imprime; el código generado tampoco.

import { readFileSync } from "node:fs";

const WORKER_URL = (process.env.TAROT_WORKER_URL || "https://oraculo-access-api.gil99ve.workers.dev").replace(/\/+$/, "");
const TOKEN_FILE = process.env.TAROT_ADMIN_TOKEN_FILE || "";
const ORIGIN = process.env.TAROT_WORKER_ORIGIN || undefined;

function ok(label, condition, detail = "") {
  console.log(`${condition ? "OK" : "FAIL"} ${label}${detail ? ` (${detail})` : ""}`);
  if (!condition) process.exitCode = 1;
}

function headers(token) {
  const h = { "Content-Type": "application/json" };
  if (ORIGIN) h.Origin = ORIGIN;
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function post(path, body, token) {
  const res = await fetch(`${WORKER_URL}${path}`, {
    method: "POST",
    headers: headers(token),
    body: JSON.stringify(body)
  });
  let data = null;
  try {
    data = await res.json();
  } catch (_e) {
    data = {};
  }
  return { status: res.status, data };
}

async function main() {
  ok("archivo de token configurado", Boolean(TOKEN_FILE), TOKEN_FILE ? "ruta redactada" : "falta TAROT_ADMIN_TOKEN_FILE");
  if (!TOKEN_FILE) return;

  let adminToken = "";
  try {
    adminToken = readFileSync(TOKEN_FILE, "utf8").trim();
  } catch (_e) {
    ok("leer token", false, "no se pudo leer el archivo");
    return;
  }
  ok("token leído", adminToken.length > 0, `${adminToken.length} chars (redactado)`);
  if (!adminToken) return;

  const health = await fetch(`${WORKER_URL}/health`, ORIGIN ? { headers: { Origin: ORIGIN } } : undefined);
  ok("health", health.status === 200, `status=${health.status}`);

  const emitido = await post("/admin/codes", {}, adminToken);
  const codigo = typeof emitido.data.code === "string" ? emitido.data.code : "";
  ok("emitir código", emitido.status === 201 && codigo.length > 0, `status=${emitido.status}`);
  if (!codigo) return;

  const valida = await post("/validate", { code: codigo });
  const token = typeof valida.data.token === "string" ? valida.data.token : "";
  ok("validate", valida.status === 200 && Boolean(token), `status=${valida.status}`);
  if (!token) return;

  const base = {
    dominio: "amor",
    cartasNombres: ["El Sol", "La Luna", "El Mundo"],
    cartas: "El Sol, La Luna, El Mundo",
    horaLocal: "10:30"
  };

  const lectura1 = await post("/reading", {
    ...base,
    pregunta: "¿Volverá mi ex?",
    prompt: "Lee estas cartas para una consulta sobre amor. Dame una lectura concreta y un consejo distinto."
  }, token);
  const texto1 = typeof lectura1.data.reading === "string" ? lectura1.data.reading : "";
  ok("lectura 1", lectura1.status === 200 && texto1.length > 80, `status=${lectura1.status}, chars=${texto1.length}`);

  const lectura2 = await post("/reading", {
    ...base,
    pregunta: "¿Y ahora qué hago con esa persona?",
    prompt: "Profundiza en la misma situación sin repetir el consejo anterior."
  }, token);
  const texto2 = typeof lectura2.data.reading === "string" ? lectura2.data.reading : "";
  ok("lectura 2", lectura2.status === 200 && texto2.length > 80, `status=${lectura2.status}, chars=${texto2.length}`);
  ok("lecturas distintas", texto1 !== texto2, texto1 === texto2 ? "idénticas" : "distintas");

  const feedback = await post("/feedback", { util: true, nota: "Smoke automatizado" }, token);
  ok("feedback", feedback.status === 200 && feedback.data.ok === true, `status=${feedback.status}`);
}

main().catch((error) => {
  console.error("FAIL smoke:", error instanceof Error ? error.message : "error desconocido");
  process.exitCode = 1;
});
