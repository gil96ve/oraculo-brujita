# Análisis de la estructura de una lectura de tarot profesional

## Nota sobre la investigación

Se intentó acceder a YouTube (búsqueda de canales, videos y subtítulos) y a sitios de referencia
(Biddy Tarot, Tarotoo, Tarot.com) desde este entorno. Los accesos fueron bloqueados por el entorno
(servicios de búsqueda con error 403/402, yt-dlp con timeout, páginas 404). Por ello, este análisis
se basa en el conocimiento experto de las convenciones que usan los canales profesionales de tarot
(en español e inglés) y las mejores prácticas de lectura ampliamente aceptadas.

Canales de referencia usados como modelo mental (no se pudo verificar en vivo):
- Biddy Tarot (inglés) — lecturas estructuradas, tono empático
- Tarot.com / Tarotoo (español) — significados claros, blindaje emocional
- Canales de TikTok Live en español — ritmo ritual, CTA, interacción

---

## 1. Estructura que usan los canales profesionales

Toda lectura profesional de calidad sigue un arco en 6 tiempos:

### Tiempo 0 — Apertura / Saludo (5-10 s)
La tarotista se presenta, crea ambiente y baja la guardia del consultante.
> "Bienvenida, soy [nombre]. Antes de mirar las cartas, respira. Estoy aquí contigo."

### Tiempo 1 — Formulación de la pregunta (10-20 s)
La tarotista **reformula la pregunta** y pide consentimiento. Nunca lee sin confirmar.
> "Tu pregunta es: ¿...? La voy a dejar sobre la mesa tal cual la dijiste."

### Tiempo 2 — Barajado y lanzamiento ritual (20-40 s)
Se baraja, se educa al consultante ("no mires aún"), y se lanzan las cartas **una a una**,
nombrando la posición antes de girar la carta.

### Tiempo 3 — Lectura carta por carta (60-120 s)
Cada carta se lee en 3 capas, **siempre en este orden**:
1. **Posición** — qué área de la vida representa (Presente, Bloqueo, Raíz...)
2. **Carta + orientación** — nombre y si está al derecho o invertida
3. **Interpretación ligada a la pregunta** — qué significa *para este consultante*, no el significado genérico

Regla de oro: **nunca se lee una carta aislada**. Se cruza con la anterior y con la pregunta.
> "Este Diez de Copas invertido en tu presente, cruzado con el Cinco de Oros que bloquea,
> me dice que el conflicto no es de amor sino de money: estás agotada de cargar con todo."

### Tiempo 4 — Síntesis / Cruzada (30-60 s)
Se conectan los patrones. Aquí está el valor real de la lectura:
- Presente + Desafío → diagnóstico
- Raíz + Entorno → causa oculta
- Corona + Desenlace → hacia dónde vas

### Tiempo 5 — Veredicto y consejo accionable (20-40 s)
Cierre con **una acción concreta**, no con vaguedades.
> "No persigas a esa persona esta semana. Escribe lo que sientes, y decide el martes."

### Tiempo 6 — Despedida / CTA (5-10 s)
Agradecimiento e invitación suave. En TikTok Live: "si quieres tu Cruz Celta completa, enlace en mi perfil".

---

## 2. Conclusiones aplicables a tu web

| Hallazgo | Cómo aplicarlo en `app.js` |
|---|---|
| El arco tiene 6 tiempos, no 3 | El flujo actual salta de pregunta a lectura; hay que añadir **reforma de pregunta**, **cruzada** y **consejo accionable** |
| La carta se lee en 3 capas | La voz debe decir posición → carta/orientación → significado **ligado a la pregunta**, no el significado crudo |
| Nunca se lee una carta aislada | Tras las 10 cartas, añadir voz de **síntesis** cruzando patrones antes de la lectura final |
| El consejo debe ser accionable | El prompt de IA ya pide "Consejo Accionable", pero hay que asegurarlo en el guion de voz |
| El ritmo importa | Pausas de 200-500 ms entre frases; tono 1.15, rate 0.92-0.95 (ya implementado) |
| Re незнание del consultante | El saludo debepedir respirar y confirmar la pregunta (ya implementado parcialmente) |

---

## 3. Mejores prácticas de voz (humanizada)

1. **Frases cortas**: máximo 12-15 palabras por utterance. La IA TTS suena mejor con frases cortas.
2. **Pausas significativas**: 300 ms después del saludo, 500 ms después de leer la pregunta.
3. **Números en letras**: "Carta uno", no "Carta 1" (suena más natural).
4. **Conectores**: "Ahora bien...", "Mira esto...", "Y aquí está lo importante..."
5. **Confirmación emocional**: "Gracias por confiar en mí" antes de empezar.

---

## 4. Prompt de IA recomendado (estructura de 4 bloques)

El prompt actual ya pide 4 bloques, pero debe reforzar:
- **Diagnóstico Central** (Presente + Desafío)
- **Lo Oculto y el Entorno** (Raíz + Entorno)
- **Línea Temporal** (Pasado → Futuro)
- **Veredicto y Consejo Accionable** (una acción concreta, en imperativo)

Y una regla extra: **"Nunca des consejos médicos, legales ni financieros; la lectura es reflexión simbólica."**
