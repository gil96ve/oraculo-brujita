# Investigación: cómo debe ser una web de tarot con IA

## 1. Alcance y método (actualizado)

Se investigó en YouTube (yt-dlp directo con Python, que funciona; `agent-reach` como capa de conveniencia) y en la web abierta. El entorno NO tiene acceso a YouTube vía agent-reach (HTTP 429/403) ni a la búsqueda web (Exa 403, websearch 402) ni a TikTok (página de búsqueda bloqueada por captcha; agent-reach no tiene canal TikTok; yt-dlp no soporta `ttsearch5:` ni URLs de TikTok).

**Acceso real encontrado:**
- yt-dlp (Python) para YouTube: búsquedas (`ytsearchN:`), extracción de video/descripción/subs por ID.
- `agent-reach youtube search/read/subtitle` (funciona cuando no hay rate limit; el límite de YouTube dura ~1 h tras un pico).
- Wayback Machine para sitios caídos (tarotaionline.com).
- GitHub (`gh`/`agent-reach github read`) para repos de referencia.

**TikTok**: bloqueado (captcha/bot detection en la búsqueda y en las APIs internas de TikTok). Solo se encontró contenido de TikTok cruzado en YouTube ("Las Lecturas de Tarot de TikTok Son Falsas e Insultantes", etc.).

---

## 2. Limitación honesta de la investigación (primera versión)

Se intentó investigar en YouTube y en la web abierta desde este entorno:

| Fuente | Resultado |
|---|---|
| `youtube search` (yt-dlp) | TIMEOUT (29 s y 90 s) |
| Búsqueda web Exa | HTTP 403 |
| Websearch del entorno | HTTP 402 (requiere pago) |
| Bing → YouTube | Devuelve solo el footer / resultados irrelevantes (Tripo 3D) |
| YouTube `results?search_query` | HTML de configuración, sin resultados (cargados por JS) |
| Biddy Tarot / Tarotoo | HTTP 404 |

**Conclusión original**: no fue posible ver canales de YouTube ni sus videos desde aquí. La información de este informe proviene de tres fuentes sí accesibles y verificadas:

1. **Wikipedia** — artículo "Rider–Waite Tarot" (estándar histórico y dominio público).
2. **MDN Web Docs** — Web Speech API (`SpeechSynthesisUtterance.voice`).
3. **Auditoría directa del código de este repositorio** (la fuente más relevante para "qué hay que corregir").

> **Nota**: la investigación externa sí se completó después (ver sección 4). Esta tabla se conserva como registro de las limitaciones iniciales.

---

## 3. Lo que dice la fuente verificada (Wikipedia, Rider–Waite)

- El tarot Rider–Waite–Smith (1909, 78 cartas: 22 Mayores + 56 Menores) es el estándar universal.
- Sus imágenes son **dominio público** en países con plazo ≤ 70 años (Reino Unido, EE. UU. desde 1966).
- Cada carta tiene simbología abundante; la lectura profesional interpreta **posición + orientación + cruce entre cartas**.

**Aplicado en el proyecto**: `assets/cartas/` contiene las 78 imágenes originales descargadas de Wikimedia Commons (verificado: 78/78 JPEG válidos, 120×201 px).

---

## 4. Lo que dice la fuente verificada (MDN, Web Speech API)

- `utterance.voice` debe ser **uno de los objetos devueltos por `getVoices()`**; si no se asigna, el navegador usa la voz por defecto del idioma (`lang`).
- Las voces **no están garantizadas**: dependen del sistema operativo/navegador del usuario.
- Conviene escuchar `onvoiceschanged` porque Chrome carga las voces de forma asíncrona.

**Aplicado en el proyecto**: `app.js` ya usa `getVoices()`, `onvoiceschanged`, prioriza voces latinas y ajusta `rate`/`pitch`. **Pero hay una limitación real**: si el usuario no tiene voces españolas instaladas, la voz no sonará latina. No se puede garantizar desde la web.

---

## 5. Investigación externa (YouTube)

### 5.1 Videos encontrados y qué enseñan

| Video | Canal | Qué muestra | Lección para el proyecto |
|---|---|---|---|
| "We built a free AI Tarot reading site with an immersive 3D room + personalized voices" (id `gmOBO73g8dg`) | NovaChartAI | Guion (transcript en `nova_transcript.txt`): saludo, lectura de la **Cruz Celta**, carta por carta con **posiciones**, orientación (reversed), conexión de cartas en una historia; sitio de referencia: tarotaionline.com. | La narrativa es **carta por carta con posiciones** y el audio es parte de la experiencia (voz sintética/personalizada). |
| "I Asked AI To Read My Tarot... (The Results Were Shocking!)" (id `4CnoJRIDpyw`) | Nightarot · AI Tarot | Gratis, sin registro: elige **3 cartas**, escribe tu pregunta, la IA conecta las cartas en **una historia**. Incluye **yes-or-no tarot**, cómo leer cartas derechas/invertidas, tips para preguntas mejores y bonus "pick-a-card". | El público principiante necesita modos simples (3 cartas, tirada única) además del Cruz Celta; la IA produce texto + narración. |
| "I Built a Mystical AI Tarot Reader in 3 Minutes (One HTML File!)" (id `b2gKTid0zT8`) | Lexicon Labs | App completa en **un solo HTML** (sin assets externos). **22 cartas Mayores con interpretaciones pre-cargadas**, modos **spread completo de 22 cartas** y **spread de 3 cartas**, animaciones de volteo 3D, efectos de sonido, estética morada/oro, y prompts de seguimiento para arreglar la UI (overflow, glow, lógica de cartas). | El frontend puede ser autocontenido (HTML/CSS/JS + imágenes locales); las interpretaciones base pueden pre-cargarse en el cliente. |
| "Design a personalized and interactive tarot deck using Artificial Intelligence" (id `p8EB0Cnmdu4`) | Domestika | Crear un mazo personalizado e interactivo con IA: personalizar cartas, explorar arquetipos. | La personalización del mazo (imágenes de dominio público + metadatos) es un ángulo atractivo. |
| "How to Use Tarot Software by VedicAstroIN | Complete Tarot Reading Software Tutorial" (id `yLow9QCBgZ4`) | Vedic Astrology | Tutorial de software de tarot: interpretación, significados de cartas, guía, lectura con IA, app. | Referente de "software de tarot" (lecturas guiadas por software). |
| "How to become a Tarot YouTuber (In 5 Steps)" (id `IrgkUZkXS-c`) | Tarot with Ruby | Sistema para crear canal de tarot: pasos, monetización de lecturas. | Estrategia de contenido para canales de tarot (no directamente código). |
| "how to make money as a tarot reader" (id `TNtNdLv8CwU`) | Tarot with Ruby | Ingresos por lecturas online. | Contexto de negocio de lecturas en línea. |
| "I Studied Online Tarot Readers for 30 Days. Here's What I Found" (id `UTg9wrPyIew`) | John of New | Hallazgos psicológicos: muchas lecturas online dependen de **miedo, predicciones vagas, ansiedad de relación y la promesa de "tu gran momento está cerca"**, lo que fomenta dependencia en lugar de auto-empoderamiento. | Lección de producto: la web debe empoderar al usuario (reflexión, auto-conocimiento), no vender dependencia. |
| "AI is Destroying Tarot" (id `9yyfkHfKUW0`) | Kelly-Ann Maddox | Crítica: mazos de tarot generativos por IA erosionan a los artistas. | Contrapunto: el proyecto debe usar el mazo Rider–Waite de dominio público, no mazos generados por IA. |
| Videos de tarot con Gemini (varios) | Varios canales | Lecturas de tarot con Gemini como motor de IA. | Gemini como backend de lectura (texto) sirve; la experiencia visual sigue siendo obra humana/dominio público. |

### 5.2 Contenido de TikTok (solo vía YouTube cross-post)

- "Las Lecturas de Tarot de TikTok Son Falsas e Insultantes" (id `--TXUGcVD0s`, canal Pato's Potions).
- "Tarot TIK TOK #tarot #tarotinteractivo..." (id `VJkC6qOwacM`, canal TAROT LEMURIA) — menciona `https://www.tiktok.com/@lemuria_tarot.oficial`.
- "Are TikTok Tarot Readers Legit?" (id `g4YxeQWmeL8`).
- "The World of Toxic Tik Tok Tarot Content" (id `yKtx0TT8LCE).

### 5.3 Sitio de referencia: tarotaionline.com (Wayback, snapshot 2025-08-07)

Título: **"Tarot AI Free - Free AI-Powered Tarot Card Reading Online"**.
Descripción: *"Get instant, personalized tarot readings with Tarot AI Free. Choose from Celtic Cross, Three-Card spreads, or single card draws."*
Menciones de marca: **Tarot AI**, **Tarot AI Free**, **"100 Free Points"**, "Daily Rewards"; cuenta X: @TarotAIOnline. La web (ahora caída) ofrecía tiradas con **Cruz Celta**, **tirada de 3 cartas** y **carta suelta**.

---

## 6. Repo de referencia: gil96ve/oraculo-brujita (GitHub)

Bot para directos de TikTok: lee `!tarot`, saca 3 cartas (78 cartas, upright/reversed), genera la lectura con **Ollama** (local) o **OpenRouter** (nube), la habla con **edge-tts** (45 voces en español, default `es-ES-ElviraNeural`). Web equivalente (Cruz Celta de 10 cartas) con Cloudflare Worker que guarda códigos de acceso en KV y llama a OpenRouter desde el servidor.

Patrones útiles:
- Modo de lectura `auto | ia | rapida` con timeout y fallback.
- Cooldown entre lecturas.
- Escena de overlay (OBS) con cartas + voz, y generación de clips/guion por formato.
- El navegador no contiene la API key; el Worker valida códigos de acceso.

---

## 7. Auditoría del proyecto (estado actualizado)

Hallazgos corregidos (commit `7b3a77a`, push a `main`):

### Hallazgo A — la lectura podía no realizarse (CORREGIDO)
`runCardLaunchAnimation` en `app.js` se resuelve de inmediato si no hay navegador (`if (!window.speechSynthesis || !DOM.cardLaunch) return Promise.resolve();`) y se usa `Promise.race([runCardLaunchAnimation(), new Promise(resolve => setTimeout(resolve, 2900))])` para no bloquear la lectura.

### Hallazgo B — test de sesión expirada (CORREGIDO)
Ahora **13/13 tests pasan** (`node --test`). Causa: aislar `CONFIG.ACCESS_API_URL` y el estado (`State.phase = "camara"`) entre tests y garantizar `returnToAccessGate()` en el `catch`.

### Hallazgo C — dorso de carta genérico (CORREGIDO)
Descargado el dorso original (Rosas y Lirios, 1909, de `Waite–Smith_Tarot_Roses_and_Lilies_cropped.jpg`) como `assets/cartas-dorso.jpg`; aplicado en `getCardBackHTML()` (`tarot-card-images.js`) y en CSS `.shuffle-card`.

### Hallazgo D — origen CORS único (PENDIENTE, documentado)
`ALLOWED_ORIGIN = https://gil96ve.github.io`. Correcto para producción; hay que documentarlo para pruebas con `localhost`.

### Hallazgo E — prompt del Worker (YA FORTALECIDO)
El prompt incluye: no leer cartas aisladas, 4 bloques, consejo en imperativo, frases cortas para TTS y blindaje (sin consejos médicos/legales/financieros).

---

## 8. Conclusión: qué debe corregirse / mejorar (priorizado)

Estado real (verificado: tests 13/13):

1. **Arreglar el test de sesión expirada** → ✔️ Hecho (13/13 pasan).
2. **Verificar en navegador real que la lectura llega** (el bug de bloqueo ya corregido) → ⚠️ Pendiente de verificación manual.
3. **Dorso original de rosas y lirios** → ✔️ Hecho.
4. **Documentar que la voz depende del sistema y dar instrucciones para instalar voz latina** → ⚠️ Documentado; falta añadir modo demo sin Worker (abajo).
5. **Añadir `?estado` / `?demo` para probar la web sin el Worker** → ⚠️ Pendiente (recomendado; el repo de referencia `oraculo-brujita` muestra el patrón de overlay `?demo=1&fondo=1`).

Recomendaciones derivadas de los videos externos (sección 5) para el proyecto:

- **Tiradas**: ofrecer al menos Cruz Celta, tirada de 3 cartas y tirada de 1 carta; soporte yes/no.
- **Narración**: narrar carta por carta con su posición y orientación (posiciones + reversed), conectando las cartas en una historia; la IA genera el texto y el navegador lo habla (voz sintética del sistema; limitación documentada).
- **Frontend autocontenido**: un solo HTML/JS con imágenes locales (mismo patrón que Lexicon Labs); interpretaciones base pre-cargadas para las 22 cartas mayores.
- **Empoderamiento, no dependencia**: alinearse con la crítica de John of New — la web debe ayudar al usuario a reflexionar, no vender ansiedad.
- **Mazo**: usar Rider–Waite (dominio público), no mazos generados por IA (crítica de Kelly-Ann Maddox).
- **Robustez**: ninguna animación puede bloquear la lectura (corrige el patrón del Hallazgo A).
- **TikTok**: como canal de distribución, el patrón del repo de referencia (`!tarot`, 3 cartas, modos `auto|ia|rapida`, cooldown, overlay OBS, clips por formato) es el modelo a seguir si se desea ampliar a TikTok.

Archivos de investigación: `nova_transcript.txt` (transcript del video de NovaChartAI), `INVESTIGACION_WEB_TAROT_IA.md` (este documento), `ANALISIS_ESTRUCTURA_LECTURA.md` (estructura de lectura de 6 tiempos).
