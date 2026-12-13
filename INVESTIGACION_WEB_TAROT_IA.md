# Investigación: cómo debe ser una web de tarot con IA

## 1. Limitación honesta de la investigación

Se intentó investigar en YouTube y en la web abierta desde este entorno:

| Fuente | Resultado |
|---|---|
| `youtube search` (yt-dlp) | TIMEOUT (29 s y 90 s) |
| Búsqueda web Exa | HTTP 403 |
| Websearch del entorno | HTTP 402 (requiere pago) |
| Bing → YouTube | Devuelve solo el footer / resultados irrelevantes (Tripo 3D) |
| YouTube `results?search_query` | HTML de configuración, sin resultados (cargados por JS) |
| Biddy Tarot / Tarotoo | HTTP 404 |

**Conclusión**: no fue posible ver canales de YouTube ni sus videos desde aquí. La información
de este informe proviene de tres fuentes sí accesibles y verificadas:

1. **Wikipedia** — artículo "Rider–Waite Tarot" (estándar histórico y dominio público).
2. **MDN Web Docs** — Web Speech API (`SpeechSynthesisUtterance.voice`).
3. **Auditoría directa del código de este repositorio** (la fuente más relevante para "qué hay que corregir").

---

## 2. Lo que dice la fuente verificada (Wikipedia, Rider–Waite)

- El tarot Rider–Waite–Smith (1909, 78 cartas: 22 Mayores + 56 Menores) es el estándar universal.
- Sus imágenes son **dominio público** en países con plazo ≤ 70 años (Reino Unido, EE. UU. desde 1966).
- Cada carta tiene simbología abundante; la lectura profesional interpreta **posición + orientación + cruce entre cartas**.

**Aplicado en el proyecto**: `assets/cartas/` contiene las 78 imágenes originales descargadas de
Wikimedia Commons (verificado: 78/78 JPEG válidos, 120×201 px).

---

## 3. Lo que dice la fuente verificada (MDN, Web Speech API)

- `utterance.voice` debe ser **uno de los objetos devueltos por `getVoices()`**; si no se asigna,
  el navegador usa la voz por defecto del idioma (`lang`).
- Las voces **no están garantizadas**: dependen del sistema operativo/navegador del usuario.
- Conviene escuchar `onvoiceschanged` porque Chrome carga las voces de forma asíncrona.

**Aplicado en el proyecto**: `app.js` ya usa `getVoices()`, `onvoiceschanged`, prioriza voces
latinas y ajusta `rate`/`pitch`. **Pero hay una limitación real**: si el usuario no tiene voces
españolas instaladas, la voz no sonará latina. No se puede garantizar desde la web.

---

## 4. Auditoría del proyecto (hallazgos concretos)

### Hallazgo A — la lectura podía no realizarse (CRÍTICO, ya corregido)
`handleDrawCards` hacía `await runCardLaunchAnimation()`. Esa función se resolvía con `setTimeout`.
Si el callback no se ejecutaba (o el navegador estaba ocupado), la Promise nunca resolvía y
**la lectura de IA nunca empezaba**. Esto coincide exactamente con el reporte del usuario:
"la lectura no se realiza".

Corrección aplicada: la animación se resuelve de inmediato en entornos sin navegador y se usa
`Promise.race` con un límite de 2.9 s para que nunca bloquee.

### Hallazgo B — test de regresión fallante (PENDIENTE)
`tests/app-reading.test.mjs:166` ("expired access returns the user to the code-entry gate")
sigue fallando: el token de sesión no se elimina al recibir 401. Los demás 12 tests pasan.
Causa probable: estado compartido entre tests (`CONFIG.ACCESS_API_URL` se muta en tests anteriores)
y/o el flujo de voz añadido antes de la llamada a IA. **Acción**: aislar el estado en cada test y
asegurar que `returnToAccessGate()` se ejecuta en el `catch` sin importar qué fase falle.

### Hallazgo C — dorso de carta genérico (MEJORA PENDIENTE)
`getCardBackHTML()` usa `assets/sello-oraculo.svg` en lugar del dorso original de rosas y lirios
(1909). Wikipedia muestra ese diseño; se puede descargar como `Waite–Smith_Tarot_Roses_and_Lilies_cropped.jpg`.

### Hallazgo D — origen CORS único (RIESGO operativo)
`ALLOWED_ORIGIN = https://gil96ve.github.io`. Si la web se sirve desde `localhost` o desde otra
ruta, el Worker devuelve 403. Es correcto para producción, pero hay que documentarlo para pruebas.

### Hallazgo E — prompt del Worker (YA FORTALECIDO)
El prompt ya incluye: no leer cartas aisladas, 4 bloques, consejo en imperativo, frases cortas
para TTS y blindaje (sin consejos médicos/legales/financieros).

---

## 5. Conclusiones: cómo deben ser las cosas

1. **Arquitectura**: frontend estático (GitHub Pages) + Worker (Cloudflare) que guarda el secreto
   de OpenRouter. El navegador nunca contiene la API key. ✔️ Implementado.
2. **Acceso**: códigos admin-emitidos en KV, hash SHA-256, JWT HMAC con TTL 24 h, revocación. ✔️
3. **Imágenes**: usar el estándar Rider-Waite en dominio público, no ilustraciones inventadas. ✔️
4. **Narración**: 6 tiempos (saludo → pregunta → barajar → carta por carta en 3 capas → síntesis
   cruzada → consejo y despedida). ✔️
5. **Voz**: dependiente del sistema del usuario; priorizar latina pero con fallback. ✔️ (con limitación)
6. **Robustez**: NINGUNA animación debe poder bloquear la lectura. ⚠️ Corregido, verificar con tests.
7. **Tests**: 12/13 pasan; arreglar el test de sesión expirada antes de dar por terminado. ❌ Pendiente.
8. **Dorso original**: sustituir el sello por el dorso de rosas y lirios 1909. ⚠️ Mejora pendiente.

---

## 6. Qué hay que corregir (priorizado)

| Prioridad | Acción |
|---|---|
| 1 | Arreglar el test de sesión expirada (aislar `CONFIG` entre tests y garantizar `returnToAccessGate` en el `catch`) |
| 2 | Verificar en navegador real que la lectura llega aía (el bug de bloqueo ya corregido) |
| 3 | Descargar el dorso original de rosas y lirios para las cartas boca abajo del barajado |
| 4 | Documentar que la voz depende del sistema y dar instrucciones para instalar voz latina |
| 5 | Añadir `?estado` / `?demo` para probar la web sin el Worker |
