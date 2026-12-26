# Plantillas de proveedores para Orca/OpenCode

Son plantillas de referencia y no contienen API keys reales. El workspace tiene una configuración derivada en `opencode.json`, sin modelo predeterminado ni claves; estas plantillas no modifican cuentas por sí solas.

## Archivos

- `opencode.one-ai-api-key.example.json`: provider personalizado `one-ai-api-key`.
- `opencode.inferway.example.json`: provider personalizado `inferway`.
- `opencode.malibu.example.json`: provider personalizado `malibu`.
- `mcp.inferway.example.json`: servidor MCP de Inferway, opcional si OpenCode no es la vía elegida.

## Antes de configurar

1. Confirmar que la instancia OpenCode gestionada por Orca admite `opencode.json` y providers con `@opencode/ai/providers/openai-compatible`.
2. Crear las cuentas y claves en las consolas oficiales. One AI API Key requiere Verified Go con saldo para API; la página consultada indica $5/month. Inferway y Malibu condicionan el free tier a la cuenta y al modelo.
3. Reemplazar el campo `model` de cada plantilla OpenCode por el selector exacto `proveedor/modelo`. Los modelos incluidos bajo `models` son ejemplos de las guías públicas; hay que verificar catálogo, límites y coste antes de ejecutar.
4. Guardar las credenciales de forma segura. La vía recomendada es ejecutar `/connect` dentro de OpenCode, seleccionar `one-ai-api-key`, `inferway` o `malibu` e introducir la clave directamente en el prompt de OpenCode, sin compartirla en el chat; luego usar `/models`. Si tu versión no permite `/connect` para ese provider, configura estas variables de entorno:

| Variable | Uso |
|---|---|
| `ONEAIAPIKEY_API_KEY` | One AI API Key |
| `INFERWAY_API_KEY` | Inferway, OpenCode o MCP |
| `MALIBU_API_KEY` | Malibu |

5. En `mcp.inferway.example.json`, reemplazar `REEMPLAZAR_CON_INFERWAY_API_KEY` mediante el mecanismo seguro de inyección de secretos compatible con Orca. No escribir la clave en el archivo.

## Seguridad y costes

- No pegar API keys en el chat, en estos JSON ni en commits.
- No copiar `.env` ni archivos con secretos al repositorio.
- Revisar términos, privacidad, límites y costes antes de hacer una petición real.
- El token de la URL original no se reprodujo; si era una credencial real, revócalo.

## Fuentes oficiales

- One AI API Key OpenCode: https://oneaiapikey.com/docs/guides/opencode
- Inferway OpenCode: https://inferway.ai/docs/tools/opencode
- Inferway API/MCP: https://inferway.ai/docs
- Malibu OpenCode: https://malibu.tech/docs/integrations/opencode
- OpenCode providers y `/connect`: https://opencode.ai/docs/providers/

Los tres JSON OpenCode se validan contra el esquema público de OpenCode; el JSON MCP se valida como sintaxis JSON. La validación estructural no equivale a una integración autenticada probada.
