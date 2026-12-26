# Oráculo Sereno — Web Cruz Celta + Bot TikTok Live

Proyecto con tres piezas que comparten el mismo oráculo:

- **Web Cruz Celta (10 cartas):** `index.html` + `apps/web/app.js` + `packages/tarot-core/reading-engine.js`. El consultante escribe su pregunta, las 10 cartas se revelan una a una y se narran conectadas a la pregunta, y cierra con una **síntesis breve** de 2–4 frases (condicional y con agencia) revisada por `evaluarSintesis`. Memoria y feedback se guardan a través del Worker.
- **Cloudflare Worker (`services/worker/src/index.js`):** valida códigos de acceso (KV), genera lecturas con OpenRouter y guarda memoria/feedback. D1 es obligatorio para el claim atómico de `/reading` de pagos y opcional para leads/lecturas.
- **Bot TikTok Live (`live_tarot_bot.py`):** lee `!tarot` o preguntas naturales del chat, saca **3 cartas**, las revela de forma progresiva en el overlay, interpreta carta por carta con Ollama y habla con `edge-tts` + `ffplay`. El CTA final va **solo en el overlay** (no en el audio).

La organización por dominios y los wrappers de compatibilidad están documentados en `docs/ARQUITECTURA_DOMINIOS.md`.

---

## Requisitos

- Windows 10/11 (probado con Python 3.13)
- **Python 3.10+** y `.venv` con `requirements.txt` (`TikTokLive`, `edge-tts`, `requests`, `python-dotenv`)
- **Ollama** instalado y corriendo con un modelo pequeño (por defecto `llama3.2:3b`; también sirve `qwen2.5:1.5b`)
- **Node.js 18+** para `node --test`, la web y `npx wrangler` (Worker)
- **FFmpeg/ffplay** opcional: si no está, el bot usa Windows Media Player (`wmplayer`) en Windows
- Internet para `edge-tts` y, si aplica, para OpenRouter / Cloudflare
- Cuenta de Cloudflare solo si vas a desplegar el Worker o la web protegida (GitHub Pages)

---

## Instalación rápida

```powershell
# 1. Clona y entra (cambia la carpeta si el repositorio tiene otro nombre)
git clone https://github.com/gil96ve/oraculo-brujita.git
Set-Location .\oraculo-brujita

# 2. Crea el entorno e instala dependencias
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# 3. Configura todo interactivamente (escribe tu @usuario, elige modelo, voz, Telegram, precio…)
.\.venv\Scripts\python.exe configurar.py
```

> **Nota**: `configurar.py` no necesita el venv (solo stdlib). Puedes ejecutarlo con el Python del sistema: `python configurar.py`.
>
> **Cuidado al re-ejecutarlo**: `configurar.py` reescribe `.env` con un subconjunto de variables (pierde las que agregues a mano, p. ej. `CTA_SOLO_VISUAL`, `PAUSA_VISUAL_CARTA_SEG`, `MODO_CHAT`) y, salvo `--sin-web`, sobrescribe `CONFIG` en `apps/web/app.js` dejando `ACCESS_API_URL: ""` y sin `AUTO_RETURN_SEG`. Si ya tienes la web configurada, usa `--sin-web` o restaura esos valores después. `--verificar` imprime el contenido de `.env` en pantalla: no lo uses en una pantalla compartida.

---

## Uso del asistente `configurar.py`

```powershell
# Modo interactivo (recomendado la primera vez)
python configurar.py

# Modo desatendido: acepta todos los defaults
python configurar.py --si

# Solo verifica el entorno (imprime .env; no escribir en pantalla compartida)
python configurar.py --verificar

# No toques la web (apps/web/app.js)
python configurar.py --sin-web
```

**Qué pregunta (4 pasos):**
1. **@usuario TikTok** del que hará el directo
2. **Modelo Ollama** (lista los instalados y sugiere el más rápido)
3. **Voz Edge-TTS** (voces en español; default `es-ES-ElviraNeural`)
4. **Web opcional**: usuario de Telegram (sin `@`) y precio (ej. `$5 USD`) — se graba en `apps/web/app.js` dentro de `CONFIG`

---

## Variables clave en `.env`

La plantilla vigente es `.env.example`. Valores por defecto del bot:

| Variable | Default | Qué hace |
|---|---|---|
| `TIKTOK_USERNAME` | `@tu_usuario_tiktok` | Tu @ en TikTok (con @) |
| `OLLAMA_URL` | `http://localhost:11434/api/generate` | Endpoint local de Ollama |
| `MODELO_OLLAMA` | `llama3.2:3b` | Modelo local para las interpretaciones y la síntesis |
| `VOZ_AVATAR` | `es-ES-ElviraNeural` | Voz `edge-tts` |
| `MODO_CHAT` | `ambos` | `ambos` (preguntas naturales + `!tarot`) \| `natural` \| `comando` |
| `COMANDO_TIRADA` | `!tarot` | Comando que activa la lectura |
| `COOLDOWN_SEGUNDOS` | `45` | Segundos entre lecturas por usuario |
| `MAX_COLA` | `15` | Tamaño máximo de la cola |
| `PAUSA_VISUAL_CARTA_SEG` | `3.0` | Pausa visual antes de narrar cada carta (overlay progresivo) |
| `PAUSA_ENTRE_LECTURAS_SEG` | `3.5` | Pausa entre lecturas |
| `CTA_SOLO_VISUAL` | `1` | `1` = CTA solo en el overlay (recomendado); `0` = también en audio |
| `CTA_FINAL` | *(texto fijo)* | Frase final que invita a la Cruz Celta (solo visual por defecto) |
| `FRASE_RELLENO` | *(texto fijo)* | Se dice mientras la IA prepara la primera carta |
| `MODO_LECTURA` | `auto` | `auto` \| `ia` \| `rapida` |
| `MAX_ESPERA_IA` | `20` | Timeout (s) para Ollama antes de usar el respaldo |
| `MAX_PALABRAS_IA` | `55` | Límite de palabras por interpretación |
| `PRE_CALENTAR` | `1` | `1` = calienta el modelo al arrancar |
| `MATCH_TTL_SEG` | `600` | Vigencia para emparejar regalo ↔ pregunta del mismo usuario |
| `MIN_DIAMANTES_VIP` | `1` | Regalo mínimo para prioridad VIP; sin diamantes declarados no activa VIP |
| `COMANDO_REGALOS` | `!gifts` | Comando que muestra el resumen visual de regalos |
| `META_LIKES` / `META_COMPARTIDOS` / `META_SEGUIDORES` | `200` / `10` / `10` | Metas de energía colectiva mostradas en overlay |
| `REINTENTOS_CONEXION` | `5` | Reintentos de conexión a TikTok Live |
| `BACKOFF_CONEXION_SEG` | `10,30,60,120,300` | Esperas entre reintentos (segundos) |
| `OVERLAY_HANDLE` | `TIKTOK_USERNAME` | Handle que muestra el overlay |
| `WHATSAPP_CONSULTA` | *(vacío)* | WhatsApp opcional para consultas personalizadas (CTA) |

---

## Ejecutar el bot

```powershell
# Test rápido sin estar en directo (sin reproducir audio)
.\.venv\Scripts\python.exe live_tarot_bot.py --test --modo rapida --no-audio

# Test con pregunta propia (sigue siendo offline)
.\.venv\Scripts\python.exe live_tarot_bot.py --test --no-audio --pregunta "¿Volverá mi ex?" --usuario Luna

# Verificación de entorno (Ollama, modelo, edge-tts, ffplay)
.\.venv\Scripts\python.exe live_tarot_bot.py --check

# ¡EN DIRECTO!
.\.venv\Scripts\python.exe live_tarot_bot.py
```

**Flags útiles:**
- `--test` — simula una lectura completa y sale (no requiere directo)
- `--modo rapida|ia|auto` — fuerza el modo de lectura
- `--no-audio` — no genera ni reproduce MP3 durante la prueba (útil para pruebas offline)
- `--pregunta "..."` / `--usuario Nombre` — pregunta y usuario simulados para `--test`
- `--sin-precalentar` — salta el warm-up del modelo
- `--modelo <nombre>` / `--voz <voz>` — override puntual
- `--bench` — imprime latencias de Ollama y TTS y sale

---

## Flujo en directo (bot, 3 cartas)

1. Espectador escribe `!tarot` (o una pregunta natural según `MODO_CHAT`).
   Guía de interacción completa en `estrategia_tiktok_live_embudo.md`.
2. El bot comprueba cooldown/cola (`MAX_COLA`); los regalos tienen prioridad. Si un regalo llega antes de que el usuario escriba su pregunta, se emparejan por usuario dentro de `MATCH_TTL_SEG`.
3. Cada regalo deduplicado actualiza el contador y muestra un aviso sin borrar la lectura. Solo los que declaran diamantes activan VIP; si se empareja con una pregunta, primero se muestra `gracias` con audio de agradecimiento.
4. `barajando`: overlay con 3 cartas boca abajo.
5. **Flujo carta por carta (progresivo):**
   - Se revela la carta actual escribiendo `carta_actual` en `overlay_state.json`.
   - Pausa visual `PAUSA_VISUAL_CARTA_SEG` y se interpreta esa carta con Ollama (`llama3.2:3b`, timeout `MAX_ESPERA_IA`, respaldo `rapida` si falla).
   - **Pregeneración:** mientras se narra la carta `i`, se adelanta la interpretación de la carta `i+1`; al narrar la última carta se **pregenera la síntesis final**.
6. **Síntesis breve final** (se genera durante la narración de la última carta y se habla al terminar).
7. `edge-tts` genera `temp_voz_live.mp3` y se reproduce con `ffplay` (o `wmplayer` como respaldo).
8. Se escribe el estado en `overlay_state.json` y el texto en `overlay_live.txt`:
   - **Escena recomendada (OBS):** añade una *Fuente de navegador* con `overlay_live.html` (1080×1920, fondo transparente). Muestra las 3 cartas (se voltean según `carta_actual`), la pregunta y el texto.
   - Alternativa simple: *Text (GDI+) → Read from file* con `overlay_live.txt`.
9. Estado `fin`: overlay con el texto completo. `CTA_FINAL` siempre aparece en el overlay; con `CTA_SOLO_VISUAL=1` es solo visual y con `0` también se narra al final del audio.
10. Se guarda un brief para clips en `clips_sugeridos.md`.

### Escena minimalista alternativa (`overlay_minimal.html`)

- Usa la misma fuente `overlay_state.json`; no reemplaza `overlay_live.html`.
- Vista previa: `overlay_minimal.html?demo=1&fondo=1&avatar=1` (el avatar es opcional; sin `avatar=1` se omite).
- En OBS o LIVE Studio usa como Browser Source `http://localhost:8000/overlay_minimal.html`, 1080×1920. La escena incluye fondo marfil; `?fondo=1` añade la luz suave. `overlay_live.html` sigue siendo la opción transparente.
- El panel muestra regalos, diamantes, personas únicas y metas. `!gifts` publica el resumen como aviso temporal.

### Overlay de cartas (`overlay_live.html`)

- **Vista previa sin directo:** abre `overlay_live.html?demo=1&fondo=1` en el navegador (o `python -m http.server 8000` y entra a `http://localhost:8000/overlay_live.html?demo=1&fondo=1`).
- **En OBS:** Fuente → Navegador → Archivo local `overlay_live.html`, ancho 1080, alto 1920. El bot actualiza `overlay_state.json` y la escena cambia sola.
- Parámetros: `?comando=!tarot` (comando en reposo), `?estado=ruta.json` (otro archivo de estado), `?handle=@usuario`, `?cta=texto` (CTA de ejemplo en demo).
- Si el navegador bloquea `fetch()` con `file://`, sirve la carpeta con `python -m http.server 8000` y usa `http://localhost:8000/overlay_live.html` como URL en OBS.
- **Cómo hacerlo visible en TikTok LIVE Studio (PC):**
  1. En la carpeta del proyecto ejecuta `.\iniciar_live.ps1` (o haz doble clic en `iniciar_live.bat`). El script levanta en segundo plano y oculto el servidor local del overlay en `http://127.0.0.1:8000/overlay_live.html` (o reutiliza el que ya esté sirviendo), abre OBS con `--startvirtualcam` si no estaba abierto (si ya lo estaba, solo avisa y no lo cierra) y lanza el bot en otra ventana. No modifica `.env`, secretos ni la configuración de OBS/TikTok. El script no lanza una segunda instancia del bot si detecta uno en ejecución y no detiene listeners que no haya lanzado.
  2. En OBS: Configuración → Video → 1080×1920 (vertical); Fuentes → `+` → **Navegador**; URL `http://localhost:8000/overlay_live.html`; ancho 1080, alto 1920; fondo transparente. En OBS no hace falta capturar audio: la voz del bot sale por el altavoz predeterminado de Windows y TikTok LIVE Studio la captura directamente.
  3. Comprueba en OBS que se ve la pantalla de reposo («El oráculo ya está aquí»). Luego pulsa **Iniciar cámara virtual**.
  4. En TikTok LIVE Studio: añade una fuente **Cámara** → elige **OBS Virtual Camera**. En **Mezcladora de sonidos**, añade una fuente **Altavoz** apuntando al dispositivo de salida predeterminado de Windows (donde suenan los MP3 del bot), sin silenciar; silencia los micrófonos si no los usas. Si tu versión tiene fuente **Navegador**, puedes usar directamente `http://localhost:8000/overlay_live.html` (1080×1920) sin OBS.
  5. Inicia el directo en TikTok LIVE Studio. El bot arranca en otra ventana; si el directo aún no está activo, avisa y espera. El bot no inyecta video en TikTok por sí solo: necesita que este overlay esté capturado como fuente en el software del directo.
  - Opciones de `iniciar_live.ps1`: `-SinBot` (solo prepara servidor + OBS), `-Detener` (detiene únicamente el servidor local lanzado por el script; no toca OBS ni procesos ajenos), `-Comprobar` (muestra el estado sin lanzar nada) y `-Puerto` (por defecto 8000). El servidor oculto también se puede levantar a mano con `python -m http.server 8000 --bind 127.0.0.1`.

### Clips para publicar (highlights)

Cada lectura deja un brief listo en `clips_sugeridos.md`: 3 ganchos, caption, hashtags y guion de 30-60 s. Cada regalo añade además un brief de agradecimiento de 15 s.

```powershell
python contenido_clips.py                                        # usa overlay_state.json
python contenido_clips.py --pregunta "¿Me engaña?" --usuario luna
```

El bot lo genera solo al terminar cada lectura o al recibir un regalo. `clips_sugeridos.md` está en `.gitignore`.

**Formatos que funcionan en este nicho** (observados en cuentas de tarot de TikTok):

- *Respuesta a @comentario*: el gancho es la pregunta real del chat ("¿Me engaña o no me engaña?"). El brief ya lo marca como tal.
- *Highlight de 30-60 s* del live, cortado en el momento de la revelación.
- *Gracias por el regalo* (15 s): nombre + regalo en pantalla, una carta dedicada y pedir que vuelva al live.
- *El lado B del arcano*: historia o símbolo oculto de la carta que salió (el brief lo sugiere con el significado).
- *Humor* de 10-15 s con texto grande en pantalla (la carta "villana" de la tirada).
- *Unboxing* de mazos y *lectura anual* como producto de temporada.
- Cierre pidiendo comentario y like para la "parte 2".

---

## Web de la Cruz Celta (10 cartas)

### Flujo

1. El consultante entra con un código validado en el Worker (`POST /validate` → token de sesión, válido hasta el consumo o 24 h) o en modo demo (`index.html?demo=1`, ver más abajo). También se admite `?code=XXX` para precargar y validar el código desde la URL.
2. Escribe su pregunta y pulsa para barajar. Se extraen 10 cartas (`tarot-engine.js`) y se muestran una a una en la cámara de revelación.
3. **Pasada única carta por carta:** cada carta se revela y se narra conectada a la pregunta y a la anterior (`construirFraseCarta` y `clasificarDominioLectura` en `reading-engine.js`).
4. **Síntesis breve:** al terminar la pasada se pide a la IA una síntesis de 2–4 frases que responde la pregunta, conecta las cartas clave y cierra devolviendo agencia (sin repetir la pasada ni mencionar posiciones/orientaciones). `evaluarSintesis` (en `reading-engine.js`) valida formato, longitud, lenguaje condicional y fugas; si no cumple o la IA falla, se usa `generarSintesisLocal`.
5. **Memoria y feedback:** con Worker configurado, la lectura se genera en el Worker (OpenRouter) y la valoración «útil / no útil» se envía a `POST /feedback`. El Worker guarda memoria por código en KV (`memory:...`) y registra la lectura en D1; el claim atómico de pago está en `reading_claims`.
6. **Retorno automático:** tras mostrar la lectura, la web vuelve al inicio a los `AUTO_RETURN_SEG` segundos (`CONFIG.AUTO_RETURN_SEG`, por defecto 45).

### Configuración de `apps/web/app.js`

```js
const CONFIG = {
  TELEGRAM_USER: "tu_usuario",
  PRECIO_TEXTO: "$5 USD",
  MENSAJE_CONTACTO: "Hola vengo de TikTok Live, quiero mi codigo para la lectura de 10 cartas",
  ACCESS_API_URL: "https://oraculo-access-api.gil99ve.workers.dev",
  AUTO_RETURN_SEG: 45
};
```

- `ACCESS_API_URL`: URL base del Worker. Si la dejas vacía, la web no acepta códigos y usa el motor IA local del navegador (si está configurado).
- El navegador no contiene códigos de acceso ni la clave de OpenRouter. Con Worker configurado, la pregunta y las cartas de las lecturas protegidas se envían al Worker → OpenRouter.
- No dejes claves de OpenRouter grabadas en el navegador compartido; con `ACCESS_API_URL` la clave vive solo como secreto de Cloudflare.

### Publicación web (GitHub Pages)

- La web pública se sirve desde la rama **`gh-pages`** del repositorio. Debe incluir `index.html`, `apps/`, `packages/`, `storage.js`, `style.css`, `landing.css`, `assets/` y los wrappers raíz necesarios; no basta con copiar los archivos sueltos de la raíz.
- El origen público de GitHub Pages es `https://gil96ve.github.io` (sin la ruta del repositorio). `ALLOWED_ORIGIN` en `wrangler.toml` debe coincidir exactamente con ese origen; si no, el Worker responde `403 Origen no autorizado`.
- El repositorio raíz incluye `wrangler.toml` (configuración real del Worker) y `services/worker/wrangler.toml.example` (solo plantilla de referencia). El Worker se despliega desde la raíz con `main = "services/worker/src/index.js"`.

### Worker (`services/worker/src/index.js`)

- Códigos en **Cloudflare KV** (`ACCESS_CODES`): se guarda el hash SHA-256 del código y la memoria (`memory:<hash>`). Cada código permite una sola lectura exitosa; después se marca como consumido y no puede validarse ni usarse para otra lectura. El token conserva permiso de feedback hasta su expiración o revocación.
- Generación de lecturas con **OpenRouter**. Modelo primario configurado en `wrangler.toml`: `OPENROUTER_MODEL = "z-ai/glm-5.3:free"` y cadena de respaldo `OPENROUTER_MODELS = "z-ai/glm-5.3:free,google/gemma-4-31b-it:free,nvidia/nemotron-3.5-lightning:free"`. El Worker intenta los modelos en orden hasta que uno responde.
- Endpoints reales:

| Método y ruta | Auth | Qué hace |
|---|---|---|
| `GET /health` | Pública | `{ ok: true }` |
| `POST /validate` | Pública | Valida un código (`ORACULO-<32 hex>`) y devuelve `{ token }` |
| `POST /reading` | Bearer token de sesión | Requiere D1: reclama el código de forma atómica, genera la síntesis, actualiza memoria y consume el código si tuvo éxito; responde `503` si falta el binding |
| `POST /feedback` | Bearer token de sesión | Guarda `{ util: boolean }`; permite feedback posterior al consumo si el token no expiró ni fue revocado |
| `POST /payments/register` | Sin auth (CORS: `ALLOWED_ORIGIN`) | Guarda un lead en D1 (`clientes_pagos`); responde `503` si no hay binding `DB` |
| `POST /admin/codes` | Bearer `ADMIN_TOKEN` | Crea y devuelve un código nuevo |
| `POST /admin/revoke` | Bearer `ADMIN_TOKEN` | Revoca `{ "code": "..." }` |

### Despliegue del Worker

Requisitos: Node.js y sesión de Cloudflare.

```powershell
npx wrangler@latest login
npx wrangler@latest kv namespace create ACCESS_CODES
# Copia el id del namespace en [[kv_namespaces]] de wrangler.toml (raíz)
```

En `wrangler.toml` (raíz):

- `ALLOWED_ORIGIN` = origen exacto de GitHub Pages (`https://gil96ve.github.io`), sin barra final ni ruta.
- `OPENROUTER_MODEL` / `OPENROUTER_MODELS` = modelo primario y fallbacks disponibles en tu cuenta de OpenRouter. `OPENROUTER_MODEL` es obligatorio para `POST /reading`.

Guarda los secretos solo con Wrangler (nunca en `wrangler.toml` ni en git):

```powershell
npx wrangler@latest secret put ADMIN_TOKEN
npx wrangler@latest secret put ACCESS_TOKEN_SECRET
npx wrangler@latest secret put OPENROUTER_API_KEY
npx wrangler@latest deploy
```

> `services/worker/wrangler.toml.example` menciona `ACCESS_CODE_PEPPER`, pero el Worker actual **no** lo usa; los secretos necesarios son `ADMIN_TOKEN`, `ACCESS_TOKEN_SECRET` y `OPENROUTER_API_KEY`.

### Crear y revocar códigos (pago manual)

Después de confirmar el pago por Telegram, crea un código privado:

```powershell
$env:ORACULO_ADMIN_TOKEN = Read-Host "Admin token"
$headers = @{ Authorization = "Bearer $env:ORACULO_ADMIN_TOKEN" }
Invoke-RestMethod -Uri "https://oraculo-access-api.<tu-cuenta>.workers.dev/admin/codes" -Method Post -Headers $headers
Remove-Item Env:ORACULO_ADMIN_TOKEN
```

Envía al cliente el código devuelto. Para revocarlo:

```powershell
$headers = @{ Authorization = "Bearer $env:ORACULO_ADMIN_TOKEN" }
Invoke-RestMethod -Uri "https://oraculo-access-api.<tu-cuenta>.workers.dev/admin/revoke" -Method Post -Headers $headers -ContentType "application/json" -Body '{"code":"ORACULO-..."}'
```

El pago sigue siendo manual: el Worker valida el acceso y genera lecturas, pero no cobra ni confirma pagos automáticamente.

### D1 para pagos y consumo atómico

La web incluye un formulario de registro (nombre, contacto, referencia de pago) que llama a `POST /payments/register` y guarda en D1 (tabla `clientes_pagos`, ver `services/worker/schema.sql`). El mismo esquema define `lecturas` y `reading_claims`; este último es obligatorio para que dos solicitudes simultáneas no consuman dos veces el mismo código.

1. Crea la base D1 y anota su `database_id`:

```powershell
npx wrangler@latest d1 create oraculo-brujita-db
```

2. Añade el binding `DB` en `wrangler.toml` (raíz), tomando como referencia `services/worker/wrangler.toml.example`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "oraculo-brujita-db"
database_id = "REEMPLAZAR_CON_TU_ID"
```

3. Aplica el esquema en remoto:

```powershell
npx wrangler@latest d1 execute oraculo-brujita-db --remote --file=services/worker/schema.sql
npx wrangler@latest deploy
```

Si no configuras D1, la demo, la validación de códigos y el feedback pueden seguir funcionando, pero `POST /reading` de pago responde `503` y el registro de pagos también responde `503`.

### Modo demo (sin código de acceso)

Abre `index.html?demo=1` para entrar directo a la cámara sin validar código. En demo se oculta el feedback y, si hay `ACCESS_API_URL`, se fuerza la síntesis local de demostración (`generarSintesisLocal`); si no hay Worker configurado, se usa el motor IA local del navegador con el mismo respaldo local.

---

## Archivos del proyecto

```
├── live_tarot_bot.py              # Bot principal (3 cartas, overlay progresivo, Ollama + edge-tts)
├── iniciar_live.ps1               # Servidor local del overlay (8000) + OBS + bot
├── iniciar_live.bat               # Atajo de doble clic para iniciar_live.ps1
├── configurar.py                  # Asistente de configuración (stdlib)
├── .env.example                   # Plantilla de variables del bot
├── requirements.txt               # TikTokLive, edge-tts, requests, python-dotenv
├── index.html                     # Landing + flujo de la Cruz Celta (demo: ?demo=1)
├── apps/                          # Dominio web (app, IA, UI y cartas)
├── packages/                      # Núcleo compartido de tarot y contenido
├── services/worker/               # API, esquema D1 y plantilla de Worker
├── app.js                         # Wrapper de compatibilidad hacia apps/web/app.js
├── reading-engine.js              # Wrapper hacia packages/tarot-core/
├── memory-engine.js               # Wrapper hacia packages/tarot-core/
├── ai-client.js                   # Wrapper hacia apps/web/
├── storage.js                     # Persistencia local (permanece en raíz por ahora)
├── tarot-engine.js                # Wrapper hacia packages/tarot-core/
├── tarot-card-images.js           # Wrapper hacia apps/web/
├── ui-renderer.js                 # Wrapper hacia apps/web/
├── style.css / landing.css        # Estilos de la app y de la landing
├── wrangler.toml                  # Apunta a services/worker/src/index.js
├── worker/src/index.js            # Wrapper de compatibilidad del Worker
├── overlay_live.html              # Escena OBS del directo (avatar + 3 cartas progresivas)
├── overlay_state.json             # Estado que escribe el bot para el overlay (ignorado en git)
├── overlay_live.txt               # Salida de texto para OBS (alternativa, ignorada en git)
├── contenido_clips.py             # Genera briefs de clips en clips_sugeridos.md
├── estrategia_tiktok_live_embudo.md # Guía de interacción para el directo
├── analyze_image.py               # Utilidad opcional de análisis visual
├── assets/sello-oraculo.svg       # Sello del oráculo
├── assets/cartas/                 # Imágenes del mazo
├── docs/                          # Planes, validación del Worker y notas de diseño
├── tests/                         # Pruebas Node (node --test) y Python (unittest) + smokes
├── assets/avatar-brujita.svg      # Avatar vectorial de Oráculo Sereno (reposo, lectura y regalos)
└── README.md                      # Este archivo
```

> Archivos ignorados en git: `.env`, `CODIGOS_ACCESO.txt`, `.venv/`, `node_modules/`, `.wrangler/`, `overlay_state.json`, `overlay_live.txt`, `temp_voz_*.mp3`, `clips_sugeridos.md`, `__pycache__/`.

---

## Pruebas

```powershell
# Suite Node (web, motores, Worker con mocks)
node --test

# Suite Python (bot, helpers, cola y memoria)
.\.venv\Scripts\python.exe -m unittest discover -v
```

Estado verificado (suite completa): `node --test` 76/76 y `unittest` 26/26. Si añades tests nuevos, vuelve a ejecutar ambas suites para confirmar el total.

Smokes manuales contra el Worker real (no forman parte de `node --test`; leen sus datos de variables de entorno y no imprimen secretos):

```powershell
# Una lectura + segunda lectura rechazada + feedback (requiere TAROT_WORKER_URL y TAROT_ACCESS_CODE en el entorno)
node tests/smoke_worker_real.mjs

# Crear un código vía admin (TAROT_WORKER_URL + TAROT_ADMIN_TOKEN_FILE apuntando a un archivo temporal)
node tests/smoke_worker_auto.mjs
```

---

## Licencia

Uso personal / educativo. Sin garantías.
