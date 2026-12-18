// Smoke del Worker real: valida código, hace dos lecturas y envía feedback.
// Seguridad: los secretos se leen de variables de entorno y nunca se imprimen.

const WORKER_URL = (process.env.TAROT_WORKER_URL || "").replace(/\/+$/, "");
const ACCESS_CODE = process.env.TAROT_ACCESS_CODE || "";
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
  ok("worker URL configurada", Boolean(WORKER_URL), WORKER_URL ? "redactada" : "falta TAROT_WORKER_URL");
  ok("código configurado", Boolean(ACCESS_CODE), ACCESS_CODE ? "redactado" : "falta TAROT_ACCESS_CODE");
  if (!WORKER_URL || !ACCESS_CODE) return;

  const health = await fetch(`${WORKER_URL}/health`, ORIGIN ? { headers: { Origin: ORIGIN } } : undefined);
  ok("health", health.status === 200, `status=${health.status}`);

  const valida = await post("/validate", { code: ACCESS_CODE });
  ok("validate", valida.status === 200 && typeof valida.data.token === "string", `status=${valida.status}`);
  if (valida.status !== 200 || typeof valida.data.token !== "string") return;

  const token = valida.data.token;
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
