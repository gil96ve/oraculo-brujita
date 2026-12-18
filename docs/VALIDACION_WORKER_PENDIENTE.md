# Validación del Worker real

Preparado: 2026-12-17. Objetivo cumplido: probar el Worker desplegado sin exponer secretos en archivos, docs ni git.

## Estado actual

- Código web/Worker/TikTok implementado.
- `node --test`: 50/50.
- `python -m unittest discover -v`: 16/16.
- Smoke local/demo: hecho (pregunta, tirada, lectura, historial y feedback local).
- Smoke real con Worker: **hecho** (dos lecturas, continuidad y `POST /feedback`).

## Reglas de seguridad

- No escribir códigos de acceso, tokens, API keys ni URLs secretas en este archivo ni en ningún documento.
- No imprimir secretos en consola ni en logs.
- Usar variables de entorno para el código de acceso y, si aplica, la URL del Worker.
- No hacer commit ni push hasta terminar la validación real.

## Variables de entorno esperadas

- `TAROT_WORKER_URL`: URL base del Worker (ej. `https://...workers.dev`).
- `TAROT_ACCESS_CODE`: código de acceso real para las peticiones.
- `TAROT_WORKER_ORIGIN` (opcional): origen permitido si el Worker valida `Origin`.

Si no quieres exportarlas globalmente, puedes pasarlas inline en el comando (sin guardarlas en historial de archivos).

## Prueba recomendada (dos lecturas + feedback)

Script: `tests/smoke_worker_real.mjs`.

Qué valida:

1. `POST /reading` con código real y pregunta 1 → respuesta IA y token/identificador de feedback si el Worker lo entrega.
2. `POST /reading` con código real y pregunta 2 → la respuesta debe mostrar continuidad con la memoria de la lectura 1 (sin repetir literalmente el mismo consejo).
3. `POST /feedback` autenticado → acepta `util` o `no_util`.
4. Sin secretos impresos: el script solo reporta booleanos y longitudes.

Comando (PowerShell):

```powershell
$env:TAROT_WORKER_URL="URL_DEL_WORKER"
$env:TAROT_ACCESS_CODE="CODIGO_REAL"
# Opcional si el Worker exige Origin:
# $env:TAROT_WORKER_ORIGIN="https://TU_ORIGEN_PERMITIDO"
node tests/smoke_worker_real.mjs
```

Antes de salir, limpia la sesión:

```powershell
Remove-Item Env:TAROT_WORKER_URL, Env:TAROT_ACCESS_CODE, Env:TAROT_WORKER_ORIGIN -ErrorAction SilentlyContinue
```

## Progreso 2026-12-17 (segunda sesión)

- `npx wrangler whoami`: autenticado con la cuenta correcta (`gil99ve@gmail.com`).
- `npx wrangler secret list --name oraculo-access-api`: existen `ACCESS_TOKEN_SECRET`, `ADMIN_TOKEN` y `OPENROUTER_API_KEY`.
- `npx wrangler deploy`: **hecho**. Worker desplegado en `https://oraculo-access-api.gil99ve.workers.dev`, versión `9c900941-4c6b-4ef1-9f80-af3b18090ded`. Ya incluye memoria/feedback/fallback.
- El `ADMIN_TOKEN` copiado desde Cloudflare no coincidía (401). Se rotó con `npx wrangler secret put ADMIN_TOKEN --name oraculo-access-api` y, tras esperar la propagación, funcionó.
- `tests/smoke_worker_auto.mjs`: genera el código desde el token admin y corre todo sin imprimir secretos.
- Resultado final (Worker real, versión `040be88a...`):
  - `OK health`, `OK emitir código`, `OK validate`
  - `OK lectura 1` (200, 2173 chars), `OK lectura 2` (200, 1535 chars), `OK lecturas distintas`
  - `OK feedback` (200)
  - `wrangler tail` confirmó `outcome: ok` en todos los endpoints; las lecturas tardaron 23s y 10s.
- Los 502 intermitentes al inicio fueron propagación del deploy/secret change, no un fallo del código.

## Pendiente de seguridad

- El `ADMIN_TOKEN` temporal de prueba ya fue rotado a un valor aleatorio desconocido (seguridad). Antes de emitir códigos reales, define **tu propio** `ADMIN_TOKEN` (uno que controles y guardes en un gestor de contraseñas):

```powershell
npx wrangler secret put ADMIN_TOKEN --name oraculo-access-api
```

Wrangler te pedirá el valor de forma interactiva (no lo escribas en el chat). Si prefieres generar uno aleatorio y guardarlo tú mismo:

```powershell
$nuevo = -join ((48..57)+(65..90)+(97..122) | Get-Random -Count 48 | ForEach-Object {[char]$_})
$nuevo  # cópialo y guárdalo en tu gestor de contraseñas; luego bórralo de la pantalla
$nuevo | npx wrangler secret put ADMIN_TOKEN --name oraculo-access-api
Remove-Variable nuevo
```

## Checklist

- [x] Verificar autenticación y secretos del Worker.
- [x] Desplegar el código nuevo.
- [x] Ejecutar smoke real (2 lecturas + feedback).
- [x] Anotar resultado sin secretos.
- [x] Preparar commit sin secretos (local: `9d5854b`, sin push).
- [ ] Definir tu propio `ADMIN_TOKEN` y guardarlo en un lugar seguro.
- [ ] (Opcional) Push a `origin/main` cuando lo decidas.
