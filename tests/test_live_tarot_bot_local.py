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


class DetectarTemaYPalabrasTests(unittest.TestCase):
    def test_ex_solo_con_límite_de_palabra(self):
        self.assertEqual(live_tarot_bot._detectar_tema("¿Volverá mi ex?"), "amor")
        self.assertEqual(live_tarot_bot._detectar_tema("mi ex me escribirá"), "amor")
        self.assertEqual(
            live_tarot_bot._detectar_tema("¿mejorará mi conexión de trabajo?"),
            "trabajo",
        )
        self.assertEqual(live_tarot_bot._detectar_tema("¿tendré éxito?"), "general")
        self.assertEqual(live_tarot_bot._detectar_tema("¿aprobaré el examen?"), "general")

    def test_ira_no_dispara_en_mentira(self):
        self.assertFalse(live_tarot_bot.es_pregunta_lectura("esto parece una mentira"))
        self.assertTrue(live_tarot_bot.es_pregunta_lectura("me ira bien este mes"))
        self.assertNotIn("ira", live_tarot_bot._PALABRAS_PREGUNTA)


class VerificarEntornoTests(unittest.TestCase):
    def _ejecutar(self, edge, tiktok):
        salida = io.StringIO()
        with (
            patch.object(live_tarot_bot, "edge_tts", edge),
            patch.object(live_tarot_bot, "TikTokLiveClient", tiktok),
            patch.object(
                live_tarot_bot, "_modelos_instalados", return_value=[live_tarot_bot.MODELO_OLLAMA]
            ),
            contextlib.redirect_stdout(salida),
        ):
            codigo = live_tarot_bot.verificar_entorno()
        return codigo, salida.getvalue()

    def test_sin_edge_tts_falla_con_mensaje_claro(self):
        codigo, salida = self._ejecutar(edge=None, tiktok=None)
        self.assertEqual(codigo, 1)
        self.assertIn("edge-tts", salida)

    def test_tiktok_ausente_es_solo_informativo(self):
        codigo, salida = self._ejecutar(edge=object(), tiktok=None)
        self.assertEqual(codigo, 0)
        self.assertIn("TikTokLiveClient", salida)
        self.assertIn("no instalado", salida)

    def test_tiktok_instalado_se_informa(self):
        codigo, salida = self._ejecutar(edge=object(), tiktok=object())
        self.assertEqual(codigo, 0)
        self.assertIn("TikTokLiveClient: instalado", salida)


class PromptContextoTests(unittest.TestCase):
    def test_carta_incluye_memoria_y_match_solo_si_existen(self):
        carta = TIRADA_FIJA[0]
        capturados = []

        def falso_consultar(prompt, **kwargs):
            capturados.append(prompt)
            return "La energía fluye con claridad hoy."

        with (
            patch.object(live_tarot_bot, "_modo_actual", "ia"),
            patch.object(live_tarot_bot, "consultar_modelo", side_effect=falso_consultar),
            patch.object(live_tarot_bot, "_fallos_ia", 0),
        ):
            live_tarot_bot.generar_interpretacion_carta(
                carta,
                "¿Volverá conmigo?",
                "Luna",
                0,
                3,
                contexto_memoria="MEMORIA INTERNA: datos previos",
                match=("Ana", "Lucas"),
            )
            live_tarot_bot.generar_interpretacion_carta(carta, "¿Volverá conmigo?", "Luna", 0, 3)

        self.assertIn("MEMORIA INTERNA: datos previos", capturados[0])
        self.assertIn("Ana", capturados[0])
        self.assertIn("Lucas", capturados[0])
        self.assertIn("conexión entre ambas", capturados[0])
        self.assertNotIn("MEMORIA INTERNA", capturados[1])
        self.assertNotIn("Hay dos personas", capturados[1])

    def test_sintesis_incluye_memoria_y_match_solo_si_existen(self):
        capturados = []

        def falso_consultar(prompt, **kwargs):
            capturados.append(prompt)
            return "La tendencia se abre y la decisión es tuya."

        with (
            patch.object(live_tarot_bot, "_modo_actual", "ia"),
            patch.object(live_tarot_bot, "consultar_modelo", side_effect=falso_consultar),
        ):
            live_tarot_bot._generar_sintesis_final(
                TIRADA_FIJA,
                "¿Volverá conmigo?",
                "Luna",
                ["Uno.", "Dos.", "Tres."],
                contexto_memoria="MEMORIA INTERNA: datos previos",
                match=("Ana", "Lucas"),
            )
            live_tarot_bot._generar_sintesis_final(
                TIRADA_FIJA, "¿Volverá conmigo?", "Luna", ["Uno.", "Dos.", "Tres."]
            )

        self.assertIn("MEMORIA INTERNA: datos previos", capturados[0])
        self.assertIn("Ana", capturados[0])
        self.assertIn("Lucas", capturados[0])
        self.assertIn("conexión entre ambas", capturados[0])
        self.assertNotIn("MEMORIA INTERNA", capturados[1])
        self.assertNotIn("Hay dos personas", capturados[1])


class ProcesarConsultaLocalTests(unittest.IsolatedAsyncioTestCase):
    async def test_modo_rapido_registra_memoria_al_final(self):
        with tempfile.TemporaryDirectory() as directorio:
            ruta_memoria = live_tarot_bot.Path(directorio) / "memoria_tiktok.json"
            ruta_estado = os.path.join(directorio, "overlay_state.json")
            ruta_overlay = os.path.join(directorio, "overlay_live.txt")
            with (
                patch.object(live_tarot_bot, "MEMORIA_TIKTOK_PATH", ruta_memoria),
                patch.object(live_tarot_bot, "ARCHIVO_ESTADO", ruta_estado),
                patch.object(live_tarot_bot, "ARCHIVO_OVERLAY", ruta_overlay),
                patch.object(live_tarot_bot, "_modo_actual", "rapida"),
                patch.object(live_tarot_bot, "extraer_match", return_value=None),
                patch.object(live_tarot_bot, "sacar_3_cartas", return_value=TIRADA_FIJA),
                patch.object(live_tarot_bot, "hablar_avatar", AsyncMock()),
                patch.object(live_tarot_bot, "registrar_clip", MagicMock()),
                patch.object(live_tarot_bot, "_aviso_actual", ""),
                patch.object(live_tarot_bot, "_aviso_ts", 0),
                contextlib.redirect_stdout(io.StringIO()),
            ):
                await live_tarot_bot.procesar_consulta(
                    "Luna", "¿Volverá mi ex?", "PRUEBA", reproducir_audio=False
                )

            datos = json.loads(ruta_memoria.read_text(encoding="utf-8"))
            self.assertEqual(datos["luna"]["total"], 1)
            self.assertEqual(datos["luna"]["ultima_pregunta"], "¿Volverá mi ex?")

    async def test_pasa_match_y_contexto_a_carta_y_sintesis(self):
        with tempfile.TemporaryDirectory() as directorio:
            ruta_memoria = live_tarot_bot.Path(directorio) / "memoria_tiktok.json"
            live_tarot_bot.actualizar_memoria_tiktok(
                "luna", "¿Y ahora?", TIRADA_FIJA, "Consejo: observa hechos.", ruta_memoria
            )
            ruta_estado = os.path.join(directorio, "overlay_state.json")
            ruta_overlay = os.path.join(directorio, "overlay_live.txt")
            carta = MagicMock(return_value="Interpretación breve.")
            sintesis = MagicMock(return_value="Síntesis final. La decisión es tuya.")
            with (
                patch.object(live_tarot_bot, "MEMORIA_TIKTOK_PATH", ruta_memoria),
                patch.object(live_tarot_bot, "ARCHIVO_ESTADO", ruta_estado),
                patch.object(live_tarot_bot, "ARCHIVO_OVERLAY", ruta_overlay),
                patch.object(live_tarot_bot, "_modo_actual", "ia"),
                patch.object(live_tarot_bot, "extraer_match", return_value=("Ana", "Lucas")),
                patch.object(live_tarot_bot, "sacar_3_cartas_match", return_value=TIRADA_FIJA),
                patch.object(live_tarot_bot, "generar_interpretacion_carta", carta),
                patch.object(live_tarot_bot, "_generar_sintesis_final", sintesis),
                patch.object(live_tarot_bot, "hablar_avatar", AsyncMock()),
                patch.object(live_tarot_bot, "registrar_clip", MagicMock()),
                patch.object(live_tarot_bot, "_aviso_actual", ""),
                patch.object(live_tarot_bot, "_aviso_ts", 0),
                contextlib.redirect_stdout(io.StringIO()),
            ):
                await live_tarot_bot.procesar_consulta(
                    "Luna", "Ana volvió con Lucas", "PRUEBA", reproducir_audio=False
                )

            self.assertEqual(carta.call_count, 3)
            for llamada in carta.call_args_list:
                self.assertEqual(llamada.kwargs.get("match"), ("Ana", "Lucas"))
                self.assertIn("MEMORIA INTERNA", llamada.kwargs.get("contexto_memoria", ""))
            self.assertEqual(sintesis.call_count, 1)
            self.assertEqual(sintesis.call_args.kwargs.get("match"), ("Ana", "Lucas"))
            self.assertIn(
                "MEMORIA INTERNA", sintesis.call_args.kwargs.get("contexto_memoria", "")
            )
            perfil = live_tarot_bot.obtener_memoria_usuario("luna", ruta_memoria)
            self.assertEqual(perfil["total"], 2)

    async def test_fallo_de_memoria_no_rompe_la_lectura(self):
        with tempfile.TemporaryDirectory() as directorio:
            ruta_estado = os.path.join(directorio, "overlay_state.json")
            ruta_overlay = os.path.join(directorio, "overlay_live.txt")
            with (
                patch.object(live_tarot_bot, "ARCHIVO_ESTADO", ruta_estado),
                patch.object(live_tarot_bot, "ARCHIVO_OVERLAY", ruta_overlay),
                patch.object(live_tarot_bot, "_modo_actual", "rapida"),
                patch.object(live_tarot_bot, "extraer_match", return_value=None),
                patch.object(live_tarot_bot, "sacar_3_cartas", return_value=TIRADA_FIJA),
                patch.object(
                    live_tarot_bot,
                    "construir_contexto_memoria_tiktok",
                    side_effect=RuntimeError("memoria rota"),
                ),
                patch.object(
                    live_tarot_bot,
                    "registrar_memoria_usuario",
                    side_effect=RuntimeError("disco lleno"),
                ),
                patch.object(live_tarot_bot, "hablar_avatar", AsyncMock()),
                patch.object(live_tarot_bot, "registrar_clip", MagicMock()),
                patch.object(live_tarot_bot, "_aviso_actual", ""),
                patch.object(live_tarot_bot, "_aviso_ts", 0),
                contextlib.redirect_stdout(io.StringIO()),
            ):
                await live_tarot_bot.procesar_consulta(
                    "Luna", "¿Volverá mi ex?", "PRUEBA", reproducir_audio=False
                )

            with open(ruta_estado, encoding="utf-8") as f:
                estado = json.load(f)
            self.assertEqual(estado["etapa"], "fin")


class PublicarEstadoWindowsTests(unittest.TestCase):
    def test_reintenta_reemplazo_bloqueado_y_limpia_temporal(self):
        with tempfile.TemporaryDirectory() as tmp:
            ruta = os.path.join(tmp, "overlay_state.json")
            intentos = {"n": 0}
            real_replace = os.replace

            def replace_flaky(src, dst):
                intentos["n"] += 1
                if intentos["n"] <= 2:
                    raise PermissionError(5, "Acceso denegado", src, dst)
                return real_replace(src, dst)

            with patch.object(live_tarot_bot, "ARCHIVO_ESTADO", ruta), patch.object(
                live_tarot_bot.os, "replace", side_effect=replace_flaky
            ), patch.object(live_tarot_bot.time, "sleep"):
                live_tarot_bot._publicar_estado_json({"etapa": "leyendo"}, "escribir estado")

            with open(ruta, encoding="utf-8") as f:
                self.assertEqual(json.load(f)["etapa"], "leyendo")
            self.assertEqual(intentos["n"], 3)
            self.assertFalse(os.path.exists(ruta + f".{os.getpid()}.tmp"))

    def test_respaldo_escritura_directa_si_reemplazo_falla_siempre(self):
        with tempfile.TemporaryDirectory() as tmp:
            ruta = os.path.join(tmp, "overlay_state.json")

            with patch.object(live_tarot_bot, "ARCHIVO_ESTADO", ruta), patch.object(
                live_tarot_bot.os, "replace", side_effect=PermissionError(5, "Acceso denegado")
            ), patch.object(live_tarot_bot.time, "sleep"), contextlib.redirect_stdout(io.StringIO()):
                live_tarot_bot._publicar_estado_json({"etapa": "fin"}, "escribir estado")

            with open(ruta, encoding="utf-8") as f:
                self.assertEqual(json.load(f)["etapa"], "fin")


if __name__ == "__main__":
    unittest.main()
