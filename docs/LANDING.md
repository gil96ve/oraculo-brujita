# Landing y sistema visual (`landing.css`)

Reestructura de la página de venta del Oráculo (2026).

## Dirección de arte

Ocultismo editorial, no "web mística genérica".

| Antes | Ahora |
|---|---|
| Degradados morados + oro brillante | Negro cálido (`#0B0809`), marfil (`#EFE7DA`), vino (`#7E1E2B`) y latón (`#C9A84C`) |
| Todo dentro de tarjetas redondeadas | Bandas a sangre completa con filetes de 1px |
| Cinzel en mayúsculas para todo | Fraunces (serif de contraste alto) para titulares; DM Sans para lectura; JetBrains Mono para etiquetas |
| Un solo bloque de oferta | Recorrido: héroe → qué recibes → cómo funciona → precio → pago → acceso → FAQ |

El degradado morado se reserva solo para las cartas y la lectura: así el mazo resalta y la página se lee como una publicación.

## Estructura

1. **Header sticky** (`site-header`): marca, navegación y CTA. Se oculta durante la sesión privada.
2. **Héroe**: titular editorial + tríptico de cartas inclinadas (La Luna, La Estrella, El Sol).
3. **Cinta** (`strip`): datos en monoespaciada (10 cartas · Cruz Celta · voz · 3 minutos · pago único).
4. **Tres cosas que te llevas**: el nudo, lo oculto, hacia dónde va, cada una con su carta.
5. **Cómo funciona**: pasos con numerales huecos (01/02/03).
6. **Precio**: panel vino con checklist y tarjeta `$5 USD`.
7. **Dos formas de entrar**: pago por Telegram y registro de datos (mismos IDs que espera `app.js`).
8. **Banda de acceso**: código existente, integrado antes de la FAQ.
9. **FAQ** con `<details>` (SEO: `FAQPage` en JSON-LD).
10. **Footer** + CTA fijo en móvil.

## Reglas de integración

- `app.js` sigue usando los mismos IDs (`price-display`, `access-code`, `btn-draw`, etc.).
- Todos los enlaces de pago llevan `data-pagar`; `updatePriceDisplay()` les asigna el enlace de Telegram y `bindEvents()` valida que esté configurado.
- `#ritual-workspace` y `#revelation-chamber` viven fuera de `.offer-veil` para poder ocultar la landing sin ocultar la sesión.
- Al entrar a la sesión se ocultan `offer-veil`, `access-band` y el header; al volver al inicio se restauran con `style.display = ""`.
- El CTA fijo de móvil se oculta cuando hay sesión activa (`body:has(...)`) y en pantallas ≥761px.

## Verificación

- `node --test` → 36/36.
- Playwright: desktop 1440, tablet 834, móvil 390 sin desbordamiento horizontal
  (`scrollWidth === innerWidth`), 10 cartas, 0 errores de consola.
