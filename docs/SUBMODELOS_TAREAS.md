# Guía de delegación a modelos gratuitos (opencode)

Verificación en vivo: 2026-12-25. Total: 9 modelos chat, todos con costo $0. subq-savant-1.4-free retirado de la lista.

## 1. Matriz tarea → modelo / effort

| Tarea | Modelo | Effort | Nota |
|---|---|---|---|
| Mecánico (formateo, renombres, docs, textos, revisión de listas) | opencode/flint-v1.1-free | bajo | sin variantes; no refactors |
| Moderado (bug localizado, test, script, refactor pequeño) | opencode/deepseek-v4.1-flash-free | high | modelo por defecto |
| Complejo (arquitectura, debugging difuso, revisión profunda) | opencode/deepseek-v4.1-flash-free | high o max | segunda opinión: mismo modelo con effort max |
| Visión / capturas / UI | opencode/nemotron-3.5-super-vl-free | high | si falla el endpoint, reintentar 1 vez; luego pedir texto al usuario |
| Clasificación | opencode/jev-1.13-free | — | para `classify` |
| Reserva (cuota/endpoint caído) | hy4-flash-free, big-pickle, iceman-free, mimo-v2.6-flash-free, nemotron-3.5-lightning-free | según variante | muse-ember-1.1-free prohibido como primario ("not available in your country") |

## 2. Plantilla de brief (obligatoria, una sola llamada)

Objetivo: …
Rutas exactas permitidas: …
Alcance permitido: …
Prohibido: …
Criterio de verificación ejecutable (comando/test/HTTP): …
Salida: ≤15 líneas, sin volcar archivos ni logs.
Prohibición: leer/tocar .env, CODIGOS_ACCESO.txt, tokens, ni configuración de OBS/TikTok.

## 3. Paralelismo

Máximo 3 subagentes, sin archivos compartidos.

## 4. Manejo de fallos

Cuota/endpoint caído: 1 reintento con effort menor; si sigue fallando, pasar a reserva.

## 5. Paquetes de tareas ya redactados (copiar/pegar)

1. Revisión de bot (GUIA_IA_EXTERNA_GRATIS.md, LANDING.md, PLAN_*.md).
2. Tests (verificar scripts en docs/pruebas, validar con criterio de verificación).
3. Docs (modelos-opencode-gratis.txt y SUBMODELOS_TAREAS.md, reglas de AGENTS.md).
