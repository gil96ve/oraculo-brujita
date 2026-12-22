from pathlib import Path
import asyncio
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

import live_tarot_bot as bot
from contenido_clips import registrar_clip as original_registrar_clip
from contenido_clips import registrar_gracias as original_registrar_gracias

OUT = Path(__file__).resolve().parent
bot.ARCHIVO_ESTADO = str(OUT / "overlay_state.json")
bot.ARCHIVO_OVERLAY = str(OUT / "overlay_live.txt")
bot.ARCHIVO_AUDIO = str(OUT / "temp_voz_live.mp3")
bot.ARCHIVO_RELLENO = str(OUT / "temp_voz_relleno.mp3")


def registrar_clip_temp(estado):
    return original_registrar_clip(estado, OUT / "clips_sugeridos.md")


def registrar_gracias_temp(usuario, regalo):
    return original_registrar_gracias(usuario, regalo, OUT / "clips_sugeridos.md")


bot.registrar_clip = registrar_clip_temp
bot.registrar_gracias = registrar_gracias_temp
bot._modo_actual = "rapida"
bot.MODO_LECTURA = "rapida"
bot._fallos_ia = 0
bot._aviso_actual = ""
bot._aviso_ts = 0

asyncio.run(
    bot.procesar_consulta(
        "Luna Visual",
        "¿Volverá mi ex?",
        "PRUEBA VISUAL OFFLINE",
        reproducir_audio=False,
    )
)
print(f"ESTADO_VISUAL={bot.ARCHIVO_ESTADO}")
