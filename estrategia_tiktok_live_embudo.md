# Estrategia del Directo — Guía de Interacción

Guía para que los espectadores interactúen con el bot de Tarot en el LIVE y el
directo sea fluido. El archivo estaba vacío; este contenido lo completa.

## Antes del directo (configuración previa)

- `.env` con `TIKTOK_USERNAME`, `TIKTOK_CONSULTA` (opcional) y modelo Ollama.
- Ollama corriendo (`ollama serve`, modelo `llama3.2:3b`).
- `python live_tarot_bot.py` en ejecución.
- Overlay en OBS/Live Studio (ver README, sección "En el directo").
- Live Studio con fuente **Cámara** → **OBS Virtual Camera** y mezclador con la
  salida de audio donde suenan los MP3 del bot.

## Cómo interactúa el bot

El bot escucha el chat del LIVE y acepta dos formas de pregunta:

1. **Comando:** `!tarot <tu pregunta>` (por defecto; configurable con `COMANDO_TIRADA`).
2. **Natural (modo natural/ambos):** cualquier comentario que parezca una
   pregunta de tarot/amor/futuro (p. ej. `¿Volverá mi ex?`).

Comentarios que no son preguntas (saludos, "ok", "jajaja") se ignoran; las
inyecciones de prompt se bloquean.

## Reglas de oro para los espectadores

- Pregunta por persona o por tema; máximo 1 pregunta por ronda.
- Escribe tu nombre + pregunta (`Nombre: ¿Volverá mi ex?`).
- Deja que la ronda termine (3 cartas, lectura en voz, síntesis, CTA) antes de
  lanzar la siguiente; el bot procesa la cola en orden.
- Sin spam, sin repetir la misma tirada, sin intentar cambiar el rol del bot.

## Lo que verán los espectadores

- Escena OBS: mesa con 3 cartas (se revelan una a una según `carta_actual`),
  pregunta, texto de la lectura con efecto de escritura, síntesis breve en voz,
  y CTA al final.
- El bot habla por altavoces del PC; en OBS no hace falta capturar audio.

## Verificación antes de empezar

- `python live_tarot_bot.py --test --no-audio --pregunta "¿Volverá mi ex?"`
- Comprobar en consola: `[IA carta 1] Respuesta en Xs`, `AVATAR DICE COMPLETO`.
- Comprobar el overlay en OBS tras la primera consulta.
