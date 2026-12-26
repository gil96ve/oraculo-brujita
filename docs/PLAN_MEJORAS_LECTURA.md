# Plan de mejoras — Oráculo Sereno (Cruz Celta)

## 1. Meta del proyecto (norte)

**Meta principal:** ofrecer una experiencia web de tarot (Cruz Celta, 10 cartas) que se sienta como un ritual real y entregue al consultante una **lectura general clara** que responda su pregunta, con consejo accionable.

**Promesa al usuario:**
1. Entra, formula una pregunta y recibe una tirada de Cruz Celta.
2. Ve las cartas (nítidas, fieles al mazo Rider-Waite) revelarse una por una.
3. Escucha/lee la interpretación carta por carta (posición + carta + significado aplicado a la pregunta).
4. Al final recibe una **lectura general**: qué pasa, por qué, hacia dónde va si sigue igual y qué hacer (consejo concreto).
5. Puede probarlo en modo demo (`?demo=1`) sin código/Worker.

**Principios (de la investigación Cruz Celta):**
- No leer cartas aisladas: conectar posiciones (núcleo 1↔2, raíz↔entorno, tiempo 4→1→6, corona/futuro→desenlace 5/6→10).
- La carta 10 es tendencia, no fatalismo.
- La posición 9 es esperanza/temor (ambivalente).
- Cierre obligatorio: respuesta directa a la pregunta + tendencia + consejo accionable.
- Ética: orientación simbólica; sin consejos médicos/legales/financieros deterministas.

---

## 2. Estado actual (resumen)

- **Hecho:** tirada Cruz Celta (10 cartas), barajado/caída, voz (speechSynthesis), modo demo `?demo=1`, lectura demo local, cliente IA (Ollama/OpenRouter/Worker), tests (20), cartas más grandes sin recuadro, fix de visibilidad de lectura, `generarLecturaGeneral()` garantizada.
- **Brecha principal:** la lectura debe sentirse como respuesta real a la pregunta (no solo texto genérico) y el flujo debe ser consistente con el esquema de posiciones del proyecto.

---

## 3. Estructura de la experiencia (flujo objetivo)

1. **Umbral / acceso**: código (producción) o `?demo=1` (prueba).
2. **Cámara ritual**: usuario escribe pregunta.
3. **Barajado + tirada**: 10 cartas, una por una.
4. **Lectura carta a carta** (voz/texto): `posición → nombre/orientación → significado aplicado`.
5. **Conexiones**: presente↔desafío, raíz↔entorno, camino al desenlace.
6. **Lectura general final (obligatoria)**: responde la pregunta + tendencia + consejo concreto.
7. **Cierre**: despedida + opción copiar/nueva lectura.

---

## 4. Plan de cambios (priorizado)

### Fase A — Corrección de la lectura (valor inmediato) ✅/en curso
| # | Cambio | Archivo(s) | Criterio de aceptación | Estado |
|---|---|---|---|---|
| A1 | Generar lectura general local siempre (responde la pregunta) | `tarot-engine.js` | `generarLecturaGeneral(tirada,pregunta)` devuelve texto con pregunta + desenlace/tendencia + consejo | Hecho |
| A2 | Forzar bloque “Lectura general” aunque la IA no lo traiga | `app.js` | `State.lastReadingText` siempre contiene “Lectura General” | Hecho |
| A3 | Narración hablada con lectura general explícita | `app.js` | La voz dice “lectura general…” y menciona pregunta/presente/desafío/futuro/desenlace | Hecho |
| A4 | Prompt del Worker pide lectura general final | `worker/src/index.js` | Regla explícita en SYSTEM_PROMPT; redeploy hecho el 16/12/2026 | Hecho |
| A5 | Prueba automática de presencia de lectura general | `tests/demo-mode.test.mjs` | Test verifica “Lectura General” y “Desenlace probable” | Hecho |

### Fase B — Coherencia con Cruz Celta (calidad de interpretación)
| # | Cambio | Archivo(s) | Criterio de aceptación |
|---|---|---|---|
| B1 | Alinear nombres/guion de voz al esquema REAL del proyecto (3=Raíz/origen inconsciente, 4=Pasado reciente, 5=Corona, 6=Futuro inmediato) | `app.js` | La voz nombra cada posición según `POSICIONES_CRUZ_CELTA` y no mezcla significados de otro esquema |
| B2 | Añadir conexiones habladas concretas (1↔2, 3↔8, 5/6↔10) | `app.js` | Síntesis menciona pares reales con nombres de cartas |
| B3 | Mejorar `generarLecturaGeneral()` para incluir: núcleo (1+2), raíz/entorno (3+8), horizonte (6) y desenlace (10) + consejo imperativo | `tarot-engine.js` | Texto responde la pregunta y nombra cartas/posiciones clave |
| B4 | Ajustar prompt IA (cliente/worker) para reflejar el esquema del proyecto y exigir respuesta a la pregunta | `ai-client.js`, `worker/src/index.js` | Prompt menciona las 10 posiciones del proyecto y “responde la pregunta” |
| B5 | Tests: lectura general contiene pregunta y cartas clave | `tests/demo-mode.test.mjs` | Assert de pregunta + nombres de cartas presentes |

### Fase C — UX/UI (claridad visual)
| # | Cambio | Archivo(s) | Criterio de aceptación |
|---|---|---|---|
| C1 | Cartas grandes y sin recuadro (nitidez) | `style.css` | Cartas visibles, sin marco; responsive | Hecho |
| C2 | Mostrar bloque “Lectura general” destacado al final (sección propia) | `ui-renderer.js`/`style.css` | El usuario identifica el cierre/respuesta | Hecho |
| C3 | Mostrar la pregunta del usuario en el bloque de resultado | `app.js`/`ui-renderer.js` | La pregunta aparece junto a la lectura | Hecho |
| C4 | (Opcional) imágenes de mayor resolución para el mazo | `assets/cartas/` | Cartas nítidas a 180-240px |

### Fase D — Operación / confianza
| # | Cambio | Archivo(s) | Criterio de aceptación |
|---|---|---|---|
| D1 | Redeploy del Worker con prompt actualizado | `worker/` (wrangler) | Respuesta IA incluye lectura general | Hecho (16/12/2026; modelo `google/gemma-4-31b-it:free`) |
| D2 | Verificación manual en navegador real (demo + con IA) | — | Checklist pasado | Parcial: demo verificado en Chrome (local y producción); con IA bloqueado por `OPENROUTER_API_KEY` inválida (OpenRouter 401 "User not found") |
| D3 | Documentar modo demo y lectura general | `README.md`, informe | Docs actualizadas | Hecho (parcial) |

---

## 5. Criterios de aceptación global (Definition of Done)

- [x] En `?demo=1`, la tirada termina con una **lectura general visible** que menciona la pregunta y da tendencia + consejo.
- [ ] La voz pronuncia una **lectura general** final (no solo síntesis genérica).
- [ ] Con IA configurada, si el modelo omite el cierre, la app añade la lectura general local. (Pendiente: clave de OpenRouter inválida)
- [x] Las 10 posiciones narradas corresponden a `POSICIONES_CRUZ_CELTA` del proyecto.
- [x] `node --test` pasa.
- [x] Verificación manual en navegador: cartas visibles, lectura visible, lectura general presente. (Demo verificado; con IA pendiente por clave)

---

## 6. Próximo paso recomendado (orden)

1. ~~**B1+B2+B3** (una sola pasada): alinear voz y `generarLecturaGeneral()` al esquema real del proyecto y a las conexiones Cruz Celta.~~ Hecho.
2. ~~**B4**: alinear prompts (cliente + worker).~~ Hecho.
3. ~~**B5** + tests.~~ Hecho.
4. Verificación manual en navegador real (demo + con IA). Demo hecho; con IA pendiente de una `OPENROUTER_API_KEY` válida.
5. ~~Redeploy del Worker (D1).~~ Hecho el 16/12/2026.

**Resultado esperado:** el usuario siente que el Oráculo Sereno “le respondió su pregunta” con base en las cartas, no que solo leyó significados sueltos.
