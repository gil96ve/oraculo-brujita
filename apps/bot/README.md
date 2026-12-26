# Dominio bot TikTok

Este directorio es el destino del bot; todavía no se movió `live_tarot_bot.py`.

La migración debe preservar y probar: carga de `.env`, Paths de overlay/estado, audio, memoria, `contenido_clips`, `iniciar_live.ps1` y tests que hacen patch de globals de Python. No iniciar el bot real durante la restructuración.

## Simulador offline

```bash
python apps/bot/simulator.py --seed 7 --usuario Luna --pregunta "¿Volverá mi ex?"
```

Genera 3 cartas y una lectura de plantilla sin TikTok, OBS, audio, memoria, clips ni IA remota. Importar el bot ya no carga `.env`; el modo script normal sí lo carga. `--seed` fija las cartas, no las variantes del texto.

## Adaptador BetterTok simulado

```bash
python apps/bot/bettertok_simulator.py --seed 7 --usuario Luna --pregunta "¿Volverá mi ex?"
```

Simula `gift → comment`, empareja el regalo con la siguiente pregunta y genera la tirada/lectura. Acepta el envelope documentado `type` + `data` para `comment`/`gift` y el formato plano del simulador. No abre WebSocket, no instala BetterTok y no valida los otros eventos del proveedor. Es una evaluación offline, no una integración autorizada.

El checklist y las condiciones del piloto autorizado están en `docs/PC_LIMITADA.md`.
