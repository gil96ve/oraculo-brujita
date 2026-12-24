# Guía externa: servicios de IA gratuita

Consultada: 2026-12-22 (UTC)  
Fuente revisada: https://clevermasteria.com/guias/modelo/  
Título publicado en la página: “3 webs para usar IA sin censura gratis cada día · Guía de Alberto Moreno”.

## Alcance

Este documento resume una referencia externa. **No es una integración, una recomendación ni una verificación de los servicios mencionados.** No se crearon cuentas, no se usaron claves y no se modificó la configuración de ningún proveedor.

## Resumen de la página

La página presenta tres servicios y atribuye a cada uno capacidades y cuotas gratis. Estas afirmaciones pertenecen a la fuente y no han sido comprobadas en esta revisión:

| Servicio | Afirmaciones de la fuente | Enlaces oficiales citados por la página |
|---|---|---|
| One AI API Key | Chat y código en el navegador, modelos gratis y acceso con Google; la página también menciona un plan de pago para uso por API. | https://oneaiapikey.com y https://oneaiapikey.com/models/free |
| Inferway | Acceso por API y consola, con modelos free tier y planes de pago según uso. | https://inferway.ai y https://inferway.ai/models#pricing |
| Malibu | Router de IA con cuota gratis y acceso mediante GitHub, según la página. | https://malibu.tech y https://malibu.tech/docs/getting-started/api-key |

La página fecha su comprobación el 2026-12-17. Las cuotas, modelos, condiciones y disponibilidad pueden cambiar.

## Verificación realizada

- La URL base respondió **HTTP 200** y se obtuvo su HTML mediante `curl`.
- El connector web devolvió una pantalla de verificación automática; no se reutilizó esa respuesta como contenido de la guía.
- No se verificaron los límites, precios, modelos, términos, privacidad o seguridad de los servicios externos.
- Se omitieron los parámetros de seguimiento y el `mcp_token` de la URL original. No se reprodujo ninguna credencial en este documento.

## Advertencias antes de utilizarla

- Revisar la documentación oficial de cada proveedor antes de contar con un plan gratuito o integrarlo.
- “Sin censura” no exime del cumplimiento de la ley, los términos de uso ni las políticas de seguridad.
- No guardar tokens, API keys ni URLs secretas en documentos, código o commits.
- No integrar cuentas o servicios externos sin autorización expresa y una evaluación de privacidad y coste.

## Fuentes citadas por la página

- One AI API Key: https://oneaiapikey.com
- Inferway: https://inferway.ai
- Malibu: https://malibu.tech

## Evaluación de integración en Orca (2026-12-22)

Orca no muestra estos servicios como proveedores nativos en el catálogo consultado. Sí están instalados los agentes OpenCode/OpenCode 2, por lo que la vía posible es configurar proveedores personalizados de OpenCode; Inferway también documenta un endpoint MCP.

| Proveedor | Endpoint y documentación oficial | Vía en Orca | Requisito principal |
|---|---|---|---|
| One AI API Key | `https://api.oneaiapikey.com/v1`; [guía OpenCode](https://oneaiapikey.com/docs/guides/opencode) | Provider personalizado OpenCode `one-ai-api-key` | La API requiere una cuenta Verified Go con saldo; la página oficial consultada indica $5/month. El tier gratis del navegador no incluye API. |
| Inferway | `https://api.inferway.ai/v1`; MCP `https://api.inferway.ai/v1/mcp/sse`; [documentación](https://inferway.ai/docs) | Provider personalizado OpenCode o servidor MCP | Cuenta y `INFERWAY_API_KEY`; el free tier depende del modelo y de la cuenta. |
| Malibu | `https://api.malibu.tech/v1`; [guía OpenCode](https://malibu.tech/docs/integrations/opencode) | Provider personalizado OpenCode `malibu` | Cuenta elegible y `MALIBU_API_KEY`; la página oficial indica 1M tokens/day free para cuentas elegibles. |

## Estado aplicado en este workspace (2026-12-22)

- Se creó `opencode.json` en el formato actual `providers` con `one-ai-api-key`, `inferway` y `malibu`, sin cambiar el modelo predeterminado.
- `opencode models` y `orca agent models --agent opencode --worktree current --json` confirman 4 modelos de One AI API Key, 1 de Inferway y 4 de Malibu.
- No se modificó la configuración global de Orca ni se realizaron peticiones autenticadas.
- Las llamadas autenticadas siguen pendientes porque las credenciales no están configuradas. No se leyó `.env`.
- `mcp.inferway.example.json` permanece como plantilla no aplicada.

### Pasos pendientes

1. El usuario crea las cuentas y claves en las consolas oficiales; no compartirlas en el chat ni en documentos.
2. Configurar las credenciales con `/connect` en OpenCode o con las variables de entorno en el entorno seguro de Orca/OpenCode.
3. Probar un modelo por servicio y revisar términos, privacidad, costes y límites.
