# Plan de mejora visual — overlay_live.html (live de TikTok)

Integra el plan de diseño (frontend-design) y la inspección estática de `overlay_live.html` (cambios sin commitear: bandas seguras, clamps, `MOVIMIENTO_REDUCIDO`, `aria-live="off"`).

## 1. Contexto y objetivo

Escena OBS 1080×1920 (9:16) que se muestra durante el live de Tarot (3 cartas, lectura en voz, CTA). Objetivos: gancho en la primera impresión, retención (el espectador ve la lectura completa) y llamada a dar regalos.

## 2. Visión actual de la escena

Flujo en columna (flex del `#scene`, que respeta `--safe-top: 150px`, `--safe-bottom: 300px`, `--safe-x: 64px`):
- Marca/handle (arriba).
- Bloque de consulta: `Consulta de {usuario}` + pregunta entre comillas.
- Mesa: 3 slots/caras (boca abajo → reveladas según `carta_actual`).
- Panel de voz: etiqueta "La brujita dice" + texto de lectura con typewriter (`ajustarVoz` ajusta el tamaño).
- Pie: CTA ("Lectura completa de 10 cartas · enlace en mi perfil · ¡Dale una estrella ♥ al usuario que más interactuó!").
- Extras: meta panel (likes/compartidos/seguidores) en `barajando`/`pausando`; aviso emergente; badge de conexión; overlays de reposo y de agradecimiento.

## 3. Hallazgos de errores (inspección estática) y correcciones

1. `.aviso` usa `left/right: 60px`, pero `--safe-x: 64px`: se desborda 4px en cada lado de la banda segura.
   - Corrección: `left/right: var(--safe-x)`.
2. `.conexion` usa `right: 28px; top: 28px`. Con `--safe-x: 64px` y `--safe-top: 150px`, el badge queda fuera de las bandas (right 28 < 64; top 28 < 150).
   - Corrección: `right: var(--safe-x)` (o ≥64px) y `top: calc(var(--safe-top) - altura)` o al menos respetar `--safe-top`.
3. Comentario en `.aviso` ("se corta a 3 líneas") es incorrecto: `max-height: 200px` con line-height 1.3 y font-size 28 permite ~5 líneas.
   - Corrección: actualizar el comentario o ajustar `max-height` a ~4 líneas (≈146px).

**Estado: 1, 2 y 3 aplicados** en `overlay_live.html` (`.aviso` usa `left/right: var(--safe-x)`; `.conexion` usa `right: var(--safe-x)` y `top: calc(var(--safe-top) + 8px)`; comentario corregido).

**Hallazgos de la captura visual local (Playwright, 1080×1920):**
4. El título terminaba en `x=904` y el badge comenzaba en `x=864`: se solapaban.
   - Corrección: `.brand-title` baja de 44px a 38px.
5. Las cartas rotadas llegaban a `x=42` y `x=1038`, fuera de las bandas `64–1016`.
   - Corrección: mesa con `padding: 0 32px`, `gap: 20px` y slots/cartas de 280px.

**Estado: 4 y 5 aplicados** y verificados con capturas de `barajando`, `leyendo` y `fin`.

Lo demás verificado como correcto/consistente:
- `#scene` padding usa las safe vars; `.idle` y `.gracias` también.
- Clamps coherentes: `.posicion` (47px, 2 líneas), `.cara-nombre` (3.75em, 3 líneas), `.gracias-nombre` (3.3em, 3 líneas), `.gracias-regalo` (2.6em, 2 líneas).
- `MOVIMIENTO_REDUCIDO` está definido (matchMedia) y controla escalonado y escritura.
- `programarTexto` evita que un temporizador tardío borre el texto en `fin`.
- `aria-live="off"` en `#voz` (el typewriter ya lo anuncia el texto completo).

## 4. Plan de diseño (tokens, estructura, principios)

**Tokens**
- Base: degradado profundo (`#120B18 → #060409`), panel `#0A060C` con borde dorado tenue `rgba(201,168,76,.22)`.
- Acentos: dorado `#C9A84C`, rosa `#D27A9E`, vela `#F0C96B`.
- Tipografía: display `Cinzel`, UI `DM Sans`; jerarquía eyebrow → título → cuerpo.

**Estructura (ASCII)**
```
│ @handle            [EN VIVO]      [aviso]      (dentro de safe-top)
│ "Consulta de Luna"                                  (meta panel en barajando/pausando)
│ "¿Volverá mi ex?"  (fuente grande)
│  ┌─ mesa: 3 cartas (boca abajo → reveladas) ─┐  │
│  └──────────────────────────────────────────┘  │
│ [La brujita dice]  (etiqueta)                  │
│ ───────────────────────────────────────────   │
│ │ texto de la lectura (typewriter) │ panel voz │
│ └──────────────────────────────────────────┘  │
│ CTA: "Lectura completa… · enlace en mi perfil"  (prominente en fin)
```

**Principios y cambios concretos**
- Gancho: en `leyendo`, la primera carta se voltea con un "zoom-in" dramático (una sola animación orquestada). **Aplicado:** `.slot.entrada` con `entrada-zoom` (700ms), tanto en el revelado progresivo como en el fallback.
- Retención: texto de lectura carta por carta con pausas; en `fin`, texto completo visible y CTA prominente (más grande, glow dorado).
- Regalos: **aplicado** en el pie con "¡Dale una estrella ♥ al usuario que más interactuó!".
- Jerarquía: pregunta en fuente grande (34→30px según longitud), lectura en 32px con ajuste (`ajustarVoz`), posición/etiqueta de cartas compacta (2 líneas), pie CTA en 24px con prefijo "→".
- Sin adornos redundantes: una sola acentuación, sin sombras idénticas en todas las tarjetas.

## 5. Roadmap de implementación

1. **Hecho:** `.aviso` y `.conexion` respetan `var(--safe-x)` y `var(--safe-top)`.
2. **Hecho:** el comentario de `.aviso` describe el recorte real (~5 líneas).
3. **Hecho:** el CTA del pie incluye la llamada a dar una estrella.
4. **Hecho:** la primera carta recibe `entrada` en el revelado progresivo y en el fallback.
5. **Hecho:** los clamps y el revealed progresivo pasan las pruebas de overlay.
6. **Hecho:** el título ya no se solapa con el badge de conexión.
7. **Hecho:** las cartas rotadas respetan las bandas laterales.

## 6. Verificación

- `node --test tests/overlay-progressive.test.mjs` → 5/5.
- Suite completa `node --test tests` → 76/76.
- `python -m unittest discover -v` → 26/26 OK.
- Playwright 1080×1920: capturas de `barajando`, `leyendo` y `fin`; sin solape título/badge, cartas dentro de `x=64–1016` y CTA dentro de la banda inferior; consola sin errores.
- La comprobación visual en OBS/TikTok LIVE sigue pendiente de confirmación por el usuario.
