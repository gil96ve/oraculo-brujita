import contextlib
import io
import json
import os
import tempfile
import unittest
from unittest.mock import AsyncMock, MagicMock, patch

import live_tarot_bot


TIRADA_FIJA = [
    {
        "posicion": "1. Raíz Oculta",
        "nombre": "El Sol",
        "invertida": False,
        "significado": "claridad y éxito",
    },
    {
        "posicion": "2. Bloqueo Actual",
        "nombre": "La Luna",
        "invertida": True,
        "significado": "confusión y secretos",
    },
    {
        "posicion": "3. Desenlace Inmediato",
        "nombre": "Tres de Copas",
        "invertida": False,
        "significado": "celebración con amigos",
    },
]


class OverlayProgresivoTests(unittest.IsolatedAsyncioTestCase):
    async def test_procesar_consulta_emite_barajando_leyendo_por_carta_y_fin(self):
        with tempfile.TemporaryDirectory() as directorio:
            ruta_estado = os.path.join(directorio, "overlay_state.json")
            ruta_overlay = os.path.join(directorio, "overlay_live.txt")
            estados = []
            original_escribir_estado = live_tarot_bot.escribir_estado

            def espia_escribir_estado(*args, **kwargs):
                ronda = original_escribir_estado(*args, **kwargs)
                with open(ruta_estado, encoding="utf-8") as f:
                    estados.append(json.load(f))
                return ronda

            def generar_carta(carta, pregunta, usuario, indice, total):
                return f"Interpretación {indice + 1}."

            hablar = AsyncMock()
            registrar_clip = MagicMock()

            with (
                patch.object(live_tarot_bot, "ARCHIVO_ESTADO", ruta_estado),
                patch.object(live_tarot_bot, "ARCHIVO_OVERLAY", ruta_overlay),
                patch.object(live_tarot_bot, "sacar_3_cartas", return_value=TIRADA_FIJA),
                patch.object(live_tarot_bot, "extraer_match", return_value=None),
                patch.object(live_tarot_bot, "generar_interpretacion_carta", side_effect=generar_carta),
                patch.object(
                    live_tarot_bot,
                    "_generar_sintesis_final",
                    return_value="Síntesis final breve. La decisión es tuya.",
                ),
                patch.object(live_tarot_bot, "hablar_avatar", hablar),
                patch.object(live_tarot_bot, "registrar_clip", registrar_clip),
                patch.object(live_tarot_bot.asyncio, "sleep", new_callable=AsyncMock),
                patch.object(live_tarot_bot, "_aviso_actual", ""),
                patch.object(live_tarot_bot, "_aviso_ts", 0),
                patch.object(
                    live_tarot_bot,
                    "escribir_estado",
                    side_effect=espia_escribir_estado,
                ),
            ):
                with contextlib.redirect_stdout(io.StringIO()):
                    await live_tarot_bot.procesar_consulta(
                        "Luna", "¿Volverá mi ex?", "PRUEBA", reproducir_audio=True
                    )

            with open(ruta_overlay, encoding="utf-8") as f:
                texto_overlay = f.read()

        # 1. Secuencia de estados: barajando -> leyendo(0,1,2) -> fin, con la misma ronda.
        self.assertEqual(
            [estado["etapa"] for estado in estados],
            ["barajando", "leyendo", "leyendo", "leyendo", "fin"],
        )
        ronda = estados[0]["ronda"]
        self.assertTrue(all(estado["ronda"] == ronda for estado in estados))
        self.assertIsNone(estados[0]["carta_actual"])
        self.assertEqual([estado["carta_actual"] for estado in estados[1:4]], [0, 1, 2])
        self.assertIsNone(estados[4]["carta_actual"])
        for estado in estados:
            self.assertEqual(estado["cartas"], TIRADA_FIJA)
            self.assertEqual(estado["usuario"], "Luna")
            self.assertEqual(estado["pregunta"], "¿Volverá mi ex?")

        # 2. Durante el revelado secuencial el texto permanece vacío.
        self.assertEqual([estado["lectura"] for estado in estados[1:4]], ["", "", ""])

        # 3. Al cerrar, el overlay recibe la lectura completa con CTA solo en visual.
        interpretaciones = ["Interpretación 1.", "Interpretación 2.", "Interpretación 3."]
        sintesis = "Síntesis final breve. La decisión es tuya."
        interpretacion_completa = " ".join(interpretaciones + [sintesis])
        self.assertEqual(
            estados[4]["lectura"],
            live_tarot_bot.unir_con_cta(interpretacion_completa),
        )
        self.assertTrue(estados[4]["lectura"].endswith(live_tarot_bot.CTA_FINAL))

        # 4. Audio: filler, una interpretación por carta en orden y síntesis; sin CTA.
        frase_relleno = live_tarot_bot.FRASE_RELLENO.replace("{usuario}", "Luna")
        if not frase_relleno.strip().endswith((".", "!", "?")):
            frase_relleno = frase_relleno.strip() + "."
        textos_audio = [llamada.args[0] for llamada in hablar.await_args_list]
        self.assertEqual(textos_audio, [frase_relleno] + interpretaciones + [sintesis])
        self.assertNotIn(live_tarot_bot.CTA_FINAL, " ".join(textos_audio[1:]))

        # 5. El brief del clip tampoco incluye el CTA.
        registrar_clip.assert_called_once()
        self.assertEqual(
            registrar_clip.call_args.args[0]["lectura"], interpretacion_completa
        )

        # 6. El overlay de texto libre recibe pregunta y tirada.
        self.assertIn("Consulta de Luna:", texto_overlay)
        self.assertIn("¿Volverá mi ex?", texto_overlay)
        for carta in TIRADA_FIJA:
            self.assertIn(carta["nombre"], texto_overlay)

    def test_actualizar_aviso_conserva_el_revelado_y_la_lectura_en_curso(self):
        with tempfile.TemporaryDirectory() as directorio:
            ruta_estado = os.path.join(directorio, "overlay_state.json")
            with (
                patch.object(live_tarot_bot, "ARCHIVO_ESTADO", ruta_estado),
                patch.object(live_tarot_bot, "_aviso_actual", ""),
                patch.object(live_tarot_bot, "_aviso_ts", 0),
                patch.object(live_tarot_bot.time, "time", return_value=1700000000),
            ):
                live_tarot_bot.escribir_estado(
                    "leyendo",
                    "Luna",
                    "¿Y ahora?",
                    TIRADA_FIJA,
                    lectura="Texto en curso",
                    ronda=55,
                    carta_actual=1,
                )
                live_tarot_bot.escribir_aviso("Meta desbloqueada")
                with open(ruta_estado, encoding="utf-8") as f:
                    datos = json.load(f)

            self.assertFalse(os.path.exists(ruta_estado + ".tmp"))

        self.assertEqual(datos["etapa"], "leyendo")
        self.assertEqual(datos["ronda"], 55)
        self.assertEqual(datos["carta_actual"], 1)
        self.assertEqual(datos["lectura"], "Texto en curso")
        self.assertEqual(datos["cartas"], TIRADA_FIJA)
        self.assertEqual(datos["aviso"], "Meta desbloqueada")
        self.assertEqual(datos["aviso_ts"], 1700000000)

    async def test_cta_tambien_se_narra_cuando_flag_desactivado(self):
        with tempfile.TemporaryDirectory() as directorio:
            ruta_estado = os.path.join(directorio, "overlay_state.json")
            hablar = AsyncMock()
            with (
                patch.object(live_tarot_bot, "ARCHIVO_ESTADO", ruta_estado),
                patch.object(live_tarot_bot, "ARCHIVO_OVERLAY", os.path.join(directorio, "overlay_live.txt")),
                patch.object(live_tarot_bot, "CTA_SOLO_VISUAL", False),
                patch.object(live_tarot_bot, "sacar_3_cartas", return_value=TIRADA_FIJA),
                patch.object(live_tarot_bot, "extraer_match", return_value=None),
                patch.object(live_tarot_bot, "generar_interpretacion_carta", return_value="Interpretación."),
                patch.object(live_tarot_bot, "_generar_sintesis_final", return_value="Síntesis final."),
                patch.object(live_tarot_bot, "hablar_avatar", hablar),
                patch.object(live_tarot_bot, "registrar_clip", MagicMock()),
                patch.object(live_tarot_bot.asyncio, "sleep", new_callable=AsyncMock),
                patch.object(live_tarot_bot, "_aviso_actual", ""),
                patch.object(live_tarot_bot, "_aviso_ts", 0),
            ):
                await live_tarot_bot.procesar_consulta(
                    "Luna", "¿Volverá mi ex?", "PRUEBA", reproducir_audio=True
                )
            with open(ruta_estado, encoding="utf-8") as f:
                estado_final = json.load(f)

        textos_audio = [llamada.args[0] for llamada in hablar.await_args_list]
        self.assertIn(live_tarot_bot.CTA_FINAL, textos_audio[-1])
        self.assertIn(live_tarot_bot.CTA_FINAL, estado_final["lectura"])


if __name__ == "__main__":
    unittest.main()
