# La Brujita del Oráculo — TikTok Live Tarot Bot

Bot gratuito para directos de TikTok: lee `!tarot` en el chat, saca 3 cartas, genera la lectura con Ollama y la habla con edge-tts. Ollama funciona localmente; edge-tts requiere Internet. OpenRouter es una alternativa de IA en la nube.

---

## Requisitos

- Windows 10/11 (probado en Python 3.13)
- **Ollama** instalado y corriendo con un modelo pequeño (ej. `llama3.2:3b` o `qwen2.5:1.5b`)
- Python 3.10+
- FFmpeg/ffplay opcional; en Windows, el bot puede reproducir con Windows Media Player si no está instalado.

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

> **Nota**: `configurar.py` **no necesita el venv** (solo stdlib). Puedes ejecutarlo con el Python del sistema:
> ```powershell
> python configurar.py
> ```

---

## Uso del asistente `configurar.py`

```powershell
# Modo interactivo (recomendado la primera vez)
python configurar.py

# Modo desatendido: acepta todos los defaults
python configurar.py --si

# Solo verifica el entorno (no escribe nada)
python configurar.py --verificar

# No toques la web (app.js)
python configurar.py --sin-web
```

**Qué pregunta (4 pasos):**
1. **@usuario TikTok** del que hará el directo
2. **Modelo Ollama** (lista los instalados y sugiere el más rápido)
3. **Voz Edge-TTS** (45 voces en español, default `es-ES-ElviraNeural`)
4. **Web opcional**: usuario de Telegram (sin `@`) y precio (ej. `$5 USD`) — se graba en `app.js` dentro de `CONFIG`

Al terminar escribe/actualiza `.env` y, si no usas `--sin-web`, parchea `app.js`.

---

## Variables clave en `.env`

| Variable | Default | Qué hace |
|---|---|---|
| `TIKTOK_USERNAME` | `@tu_usuario_tiktok` | Tu @ en TikTok (con @) |
| `MODELO_OLLAMA` | `llama3.2:3b` | Modelo local para la lectura |
| `VOZ_AVATAR` | `es-ES-ElviraNeural` | Voz edge-tts |
| `COMANDO_TIRADA` | `!tarot` | Comando que activa la lectura |
| `COOLDOWN_SEGUNDOS` | `45` | Segundos entre lecturas por usuario |
| `MODO_LECTURA` | `auto` | `auto` \| `ia` \| `rapida` |
| `MAX_ESPERA_IA` | `20` | Timeout (s) para la IA antes de fallback |
| `MAX_PALABRAS_IA` | `55` | Límite de palabras en lectura IA |
| `PRE_CALENTAR` | `1` | 1 = calienta el modelo al arrancar |
| `CTA_FINAL` | *(texto fijo)* | Frase final que invita a la Cruz Celta |
| `FRASE_RELLENO` | *(texto fijo)* | Se dice mientras la IA “piensa” |

---

## Ejecutar el bot

```powershell
# Test rápido sin estar en directo (modo plantilla, sin reproducir audio)
.\.venv\Scripts\python.exe live_tarot_bot.py --test --modo rapida --no-audio

# Verificación de entorno
.\.venv\Scripts\python.exe live_tarot_bot.py --check

# ¡EN DIRECTO!
.\.venv\Scripts\python.exe live_tarot_bot.py
```

**Flags útiles:**
- `--test` — simula una lectura y sale
- `--modo rapida|ia|auto` — fuerza modo de lectura
- `--no-audio` — genera el MP3, pero no lo reproduce
- `--sin-precalentar` — salta el warm-up del modelo
- `--modelo <nombre>` / `--voz <voz>` — override puntual
- `--bench` — imprime latencias de Ollama y TTS y sale

---

## Flujo en directo

1. Espectador escribe `!tarot` (o tu `COMANDO_TIRADA`) en el chat.
2. Bot comprueba cooldown y cola (regalos saltan la cola).
3. **Si es un regalo**, primero se muestra la etapa `gracias`: nombre del que regaló + regalo en pantalla, con audio de agradecimiento.
4. Saca 3 cartas únicas (78 cartas, upright/reversed).
5. **Modo `auto`**: pide lectura a Ollama (timeout `MAX_ESPERA_IA`); si tarda o falla → plantilla instantánea.
6. Limpia la respuesta (quita *, #, emojis, Unicode invisible).
7. `edge-tts` → `temp_voz_live.mp3` → `ffplay` la reproduce.
8. Escribe el estado en `overlay_state.json` y el texto en `overlay_live.txt`:
   - **Escena recomendada (OBS):** añade una *Fuente de navegador* con `overlay_live.html` (1080×1920, fondo transparente). Muestra las 3 cartas boca abajo → se voltean al revelarse, la pregunta del consultante y el texto de la lectura. Sin avatar.
   - Alternativa simple: *Text (GDI+) → Read from file* con `overlay_live.txt`.
9. **Siempre** añade `CTA_FINAL` invitando a la Cruz Celta de 10 cartas (enlace de perfil → web → Telegram).

### Overlay de cartas (`overlay_live.html`)

- **Vista previa sin directo:** abre `overlay_live.html?demo=1&fondo=1` en el navegador (o `python -m http.server 8000` y entra a `http://localhost:8000/overlay_live.html?demo=1&fondo=1`).
- **En OBS:** Fuente → Navegador → Archivo local `overlay_live.html`, ancho 1080, alto 1920. El bot actualiza `overlay_state.json` y la escena cambia sola.
- `?comando=!tarot` cambia el comando que se muestra en reposo; `?estado=ruta.json` apunta a otro archivo de estado.
- Si el navegador bloquea `fetch()` con `file://`, sirve la carpeta con `python -m http.server 8000` y usa `http://localhost:8000/overlay_live.html` como URL en OBS.
- **Cómo hacerlo visible en TikTok LIVE Studio (PC):**
  1. En la carpeta del proyecto ejecuta `.\iniciar_live.ps1` (o haz doble clic en `iniciar_live.bat`). El script levanta en segundo plano y oculto el servidor local del overlay en `http://127.0.0.1:8000/overlay_live.html` (o reutiliza el que ya esté sirviendo), abre OBS con `--startvirtualcam` si no estaba abierto (si ya lo estaba, solo avisa y no lo cierra) y lanza el bot en otra ventana. No modifica `.env`, secretos ni la configuración de OBS/TikTok.
  2. En OBS: Configuración → Video → 1080×1920 (vertical); Fuentes → `+` → **Navegador**; URL `http://localhost:8000/overlay_live.html`; ancho 1080, alto 1920; fondo transparente. En OBS no hace falta capturar audio: la voz del bot sale por el altavoz predeterminado de Windows y TikTok LIVE Studio la captura directamente.
  3. Comprueba en OBS que se ve la pantalla de reposo («El oráculo ya está aquí»). Luego pulsa **Iniciar cámara virtual**.
  4. En TikTok LIVE Studio: añade una fuente **Cámara** → elige **OBS Virtual Camera**. En **Mezcladora de sonidos**, añade una fuente **Altavoz** apuntando al dispositivo de salida predeterminado de Windows (donde suenan los MP3 del bot), sin silenciar; silencia los micrófonos si no los usas. Si tu versión tiene fuente **Navegador**, puedes usar directamente `http://localhost:8000/overlay_live.html` (1080×1920) sin OBS.
  5. Inicia el directo en TikTok LIVE Studio. El bot arranca en otra ventana; si el directo aún no está activo, avisa y espera. El bot no inyecta video en TikTok por sí solo: necesita que este overlay esté capturado como fuente en el software del directo.
  - Opciones de `iniciar_live.ps1`: `-SinBot` (solo prepara servidor + OBS), `-Detener` (detiene únicamente el servidor local lanzado por el script; no toca OBS ni procesos ajenos) y `-Comprobar` (muestra el estado sin lanzar nada). El servidor oculto también se puede levantar a mano con `python -m http.server 8000 --bind 127.0.0.1`.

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

- `index.html` + `app.js` + `style.css` → subir a **GitHub Pages**.
- La validación y generación de lecturas protegidas se ejecutan en un **Cloudflare Worker**; los códigos se guardan en Cloudflare KV y OpenRouter se llama desde el Worker.
- El navegador no contiene códigos de acceso ni la clave de OpenRouter. Configura esa clave como secreto de Cloudflare; las preguntas y cartas de las lecturas protegidas se envían a OpenRouter.
- En `app.js`, configura el origen público del Worker:
  ```js
  const CONFIG = {
    TELEGRAM_USER: "tu_usuario",
    PRECIO_TEXTO: "$5 USD",
    MENSAJE_CONTACTO: "Hola vengo de TikTok Live, quiero mi codigo para la lectura de 10 cartas",
    ACCESS_API_URL: "https://oraculo-access-api.<tu-cuenta>.workers.dev"
  };
  ```
- Inicia sesión en Cloudflare con `npx wrangler@latest login`.
- Crea un namespace KV con `npx wrangler@latest kv namespace create ACCESS_CODES` y copia su ID en `wrangler.toml`.
- Configura `ALLOWED_ORIGIN` en `wrangler.toml` con el origen exacto de GitHub Pages; no incluyas la ruta del repositorio.
- Cambia `OPENROUTER_MODEL` si el modelo de ejemplo no está disponible en tu cuenta. Guarda el token de administrador, el secreto de firma aleatorio y la clave de OpenRouter solo con los comandos siguientes; no los escribas en `wrangler.toml`.
- Configura los secretos y publica el Worker:
  ```powershell
  npx wrangler@latest secret put ADMIN_TOKEN
  npx wrangler@latest secret put ACCESS_TOKEN_SECRET
  npx wrangler@latest secret put OPENROUTER_API_KEY
  npx wrangler@latest deploy
  ```
- Después de confirmar el pago por Telegram, crea un código privado en PowerShell:
  ```powershell
  $env:ORACULO_ADMIN_TOKEN = Read-Host "Admin token"
  $headers = @{ Authorization = "Bearer $env:ORACULO_ADMIN_TOKEN" }
  Invoke-RestMethod -Uri "https://oraculo-access-api.<tu-cuenta>.workers.dev/admin/codes" -Method Post -Headers $headers
  Remove-Item Env:ORACULO_ADMIN_TOKEN
  ```
- Envía al cliente el código devuelto. Cada código puede volver a usarse hasta que lo revoques; cada sesión dura 24 horas. Para revocarlo, envía `POST /admin/revoke` con `{"code":"CODIGO"}` y el mismo encabezado de administrador.
- El pago sigue siendo manual: el Worker valida el acceso y procesa lecturas, pero no cobra ni confirma pagos automáticamente.

---

## Archivos del proyecto

```
├── live_tarot_bot.py      # Bot principal
├── iniciar_live.ps1       # Prepara servidor del overlay + OBS + bot para TikTok Live
├── iniciar_live.bat       # Atajo de doble clic para iniciar_live.ps1
├── configurar.py          # Asistente de configuración (stdlib)
├── .env                   # Tu config (no commitear)
├── .env.example           # Plantilla
├── requirements.txt       # TikTokLive, edge-tts, requests, python-dotenv
├── app.js                 # Lógica web (CONFIG editable)
├── ai-client.js           # Cliente Ollama / OpenRouter
├── storage.js             # Persistencia local de preferencias e historial
├── tarot-engine.js        # Mazo y tirada Cruz Celta
├── ui-renderer.js         # Componentes y renderizado de la web
├── worker/src/index.js    # API privada: valida códigos y genera lecturas
├── wrangler.toml          # Configuración de despliegue Cloudflare
├── index.html             # Landing Cruz Celta
├── style.css              # Estilos web
├── overlay_live.html      # Escena OBS del directo (cartas + voz, sin avatar)
├── overlay_state.json     # Estado que escribe el bot para el overlay
├── analyze_image.py       # Utilidad opcional de análisis visual
├── tests/                 # Pruebas de regresión
├── assets/sello-oraculo.svg   # Sello del oráculo (reemplaza al avatar)
├── assets/avatar-brujita.svg  # Avatar anterior (sin usar)
├── overlay_live.txt       # Salida de texto para OBS (alternativa)
└── README.md              # Este archivo
```

## Pruebas

```powershell
node --test
.\.venv\Scripts\python.exe -m unittest discover -v
```

---

## Licencia

Uso personal / educativo. Sin garantías.

---

## Registro de pagos (Paso 4)

La web incluye un formulario de registro (nombre, contacto, referencia de pago). El worker expone `POST /payments/register` y guarda en D1 (tabla `clientes_pagos`, ver `worker/schema.sql`).

Configura un D1 binding `DB` en `worker/wrangler.toml` (ver `worker/wrangler.toml.example`) y aplica el esquema:

```bash
wrangler d1 execute oraculo-brujita-db --file=worker/schema.sql
```

## Modo demo (sin código de acceso)

Abre `index.html?demo=1` para saltar el umbral de acceso. Si no hay ningún motor IA configurado (sin Ollama/OpenRouter), la lectura se genera con la lectura de demostración local (`generarLecturaDemo`). Con IA configurada, el flujo usa la IA normalmente.