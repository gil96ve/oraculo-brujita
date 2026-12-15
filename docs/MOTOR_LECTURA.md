# Motor de lectura (`reading-engine.js`)

Motor puro (sin DOM, sin red) que prepara la lectura antes de llamar al modelo.
Sustituye al antiguo armado de prompt suelto en `app.js`.

## Qué hace

1. **Clasifica la pregunta** por dominio: amor, trabajo/dinero, decisión, salud, espiritual o general.
   - Normaliza acentos, plurales y mayúsculas.
   - Devuelve dominio principal, secundarios, confianza y señales ("pide tiempo", "pide una decisión").
2. **Añade capa de posición**: cada una de las 10 posiciones de la Cruz Celta tiene una función
   ("qué se opone", "qué lo sostiene por debajo", "hacia dónde apunta"...). El mismo arcano cambia de sentido según dónde cae.
3. **Añade capa de dominio**: la energía del palo (fuego, agua, aire, tierra, arcano mayor) se traduce
   al terreno de la pregunta. En amor, Bastos es deseo; en trabajo, es empuje.
4. **Trabaja por pares** (1+2, 3+8, 4+6, 5+10, 7+9), igual que la narración en voz.
5. **Construye el prompt** con rol, contexto, método, reglas y formato de salida.
6. **Limpia y evalúa la respuesta** del modelo antes de mostrarla.

## Regla de orientación

La orientación (al derecho / invertida) ya está aplicada en `carta.significado`.
El contexto **no** imprime la palabra: es información interna.
El prompt prohíbe mencionarla y `limpiarSalida()` borra cualquier fuga
("(invertida)", "al derecho", "en la posición 3", "carta 7").

## Control de calidad

`evaluarLectura(texto, { pregunta, tirada })` devuelve:

- `graves`: vacía, sin "LECTURA GENERAL", menos de 3 cartas nombradas, fuga de posición/orientación.
- `avisos`: lectura corta/larga, lenguaje determinista, consejo vago.

Si hay `graves`, `app.js` completa la lectura con `generarLecturaGeneral()` (fallback local).

## Uso

```js
import { construirPromptLectura, limpiarSalida, evaluarLectura } from "./reading-engine.js";

const { prompt, contexto, dominio } = construirPromptLectura(tirada, pregunta);
const respuesta = limpiarSalida(await ai.ask(prompt, null, { pregunta, cartas: contexto, dominio: dominio.id }));
```

## Pruebas

`tests/reading-engine.test.mjs` cubre clasificación, contexto, prompt, limpieza y QA.
`tests/app-reading.test.mjs` verifica que el prompt enviado incluye dominio, pares y la regla de posición interna.
