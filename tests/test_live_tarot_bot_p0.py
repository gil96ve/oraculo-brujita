import contextlib
import io
import json
import os
import tempfile
import unittest
from unittest.mock import AsyncMock, MagicMock, patch

import live_tarot_bot


class SaludoNuevoTests(unittest.IsolatedAsyncioTestCase):
    async def test_saluda_primera_vez(self):
        with (
            patch.object(live_tarot_bot, "JOIN_GREETING_ENABLED", True),
            patch.object(live_tarot_bot, "JOIN_GREETING_COOLDOWN_SEG", 30.0),
            patch.object(live_tarot_bot, "JOIN_GREETING_GLOBAL_COOLDOWN_SEG", 8.0),
            patch.object(live_tarot_bot, "JOIN_GREETING_VOICE", False),
            patch.object(live_tarot_bot, "_join_greetings", {}),
            patch.object(live_tarot_bot, "_join_greeting_ultimo_global", 0.0),
            patch.object(live_tarot_bot, "escribir_aviso") as aviso,
            patch.object(live_tarot_bot.time, "monotonic", return_value=100.0),
            contextlib.redirect_stdout(io.StringIO()),
        ):
            ok = await live_tarot_bot.saludar_nuevo_espectador("Ana", "ana")
            self.assertTrue(ok)
            aviso.assert_called_once_with("✦ Bienvenido/a Ana")

    async def test_no_saluda_si_cooldown_usuario(self):
        with (
            patch.object(live_tarot_bot, "JOIN_GREETING_ENABLED", True),
            patch.object(live_tarot_bot, "JOIN_GREETING_COOLDOWN_SEG", 30.0),
            patch.object(live_tarot_bot, "JOIN_GREETING_GLOBAL_COOLDOWN_SEG", 8.0),
            patch.object(live_tarot_bot, "JOIN_GREETING_VOICE", False),
            patch.object(live_tarot_bot, "_join_greetings", {"ana": 95.0}),
            patch.object(live_tarot_bot, "_join_greeting_ultimo_global", 0.0),
            patch.object(live_tarot_bot, "escribir_aviso") as aviso,
            patch.object(live_tarot_bot.time, "monotonic", return_value=100.0),
            contextlib.redirect_stdout(io.StringIO()),
        ):
            ok = await live_tarot_bot.saludar_nuevo_espectador("Ana", "ana")
            self.assertFalse(ok)
            aviso.assert_not_called()

    async def test_no_saluda_si_cooldown_global(self):
        with (
            patch.object(live_tarot_bot, "JOIN_GREETING_ENABLED", True),
            patch.object(live_tarot_bot, "JOIN_GREETING_COOLDOWN_SEG", 30.0),
            patch.object(live_tarot_bot, "JOIN_GREETING_GLOBAL_COOLDOWN_SEG", 8.0),
            patch.object(live_tarot_bot, "JOIN_GREETING_VOICE", False),
            patch.object(live_tarot_bot, "_join_greetings", {}),
            patch.object(live_tarot_bot, "_join_greeting_ultimo_global", 95.0),
            patch.object(live_tarot_bot, "escribir_aviso") as aviso,
            patch.object(live_tarot_bot.time, "monotonic", return_value=100.0),
            contextlib.redirect_stdout(io.StringIO()),
        ):
            ok = await live_tarot_bot.saludar_nuevo_espectador("Ana", "ana")
            self.assertFalse(ok)
            aviso.assert_not_called()

    async def test_desactivado_no_saluda(self):
        with (
            patch.object(live_tarot_bot, "JOIN_GREETING_ENABLED", False),
            patch.object(live_tarot_bot, "escribir_aviso") as aviso,
            contextlib.redirect_stdout(io.StringIO()),
        ):
            ok = await live_tarot_bot.saludar_nuevo_espectador("Ana", "ana")
            self.assertFalse(ok)
            aviso.assert_not_called()


class LikeBurstTests(unittest.TestCase):
    def test_no_dispara_si_bajo_umbral(self):
        with (
            patch.object(live_tarot_bot, "LIKE_BURST_THRESHOLD", 5),
            patch.object(live_tarot_bot, "LIKE_BURST_WINDOW_SEG", 5.0),
            patch.object(live_tarot_bot, "LIKE_BURST_COOLDOWN_SEG", 30.0),
            patch.object(live_tarot_bot, "_like_burst_eventos", []),
            patch.object(live_tarot_bot, "_like_burst_ultimo", 0.0),
            patch.object(live_tarot_bot, "escribir_aviso") as aviso,
            patch.object(live_tarot_bot.time, "monotonic", return_value=100.0),
            contextlib.redirect_stdout(io.StringIO()),
        ):
            self.assertFalse(live_tarot_bot.registrar_like_rafaga(2))
            aviso.assert_not_called()

    def test_dispara_si_supera_umbral(self):
        with (
            patch.object(live_tarot_bot, "LIKE_BURST_THRESHOLD", 5),
            patch.object(live_tarot_bot, "LIKE_BURST_WINDOW_SEG", 5.0),
            patch.object(live_tarot_bot, "LIKE_BURST_COOLDOWN_SEG", 30.0),
            patch.object(live_tarot_bot, "_like_burst_eventos", []),
            patch.object(live_tarot_bot, "_like_burst_ultimo", 0.0),
            patch.object(live_tarot_bot, "escribir_aviso") as aviso,
            patch.object(live_tarot_bot.time, "monotonic", return_value=100.0),
            contextlib.redirect_stdout(io.StringIO()),
        ):
            self.assertTrue(live_tarot_bot.registrar_like_rafaga(5))
            aviso.assert_called_once()

    def test_cooldown_evita_repetir(self):
        with (
            patch.object(live_tarot_bot, "LIKE_BURST_THRESHOLD", 5),
            patch.object(live_tarot_bot, "LIKE_BURST_WINDOW_SEG", 5.0),
            patch.object(live_tarot_bot, "LIKE_BURST_COOLDOWN_SEG", 30.0),
            patch.object(live_tarot_bot, "_like_burst_eventos", []),
            patch.object(live_tarot_bot, "_like_burst_ultimo", 95.0),
            patch.object(live_tarot_bot, "escribir_aviso") as aviso,
            patch.object(live_tarot_bot.time, "monotonic", return_value=100.0),
            contextlib.redirect_stdout(io.StringIO()),
        ):
            self.assertFalse(live_tarot_bot.registrar_like_rafaga(5))
            aviso.assert_not_called()


class TTSCacheTests(unittest.IsolatedAsyncioTestCase):
    async def test_cache_hit_no_llama_edge_tts(self):
        with tempfile.TemporaryDirectory() as d:
            cache_dir = os.path.join(d, "cache")
            os.makedirs(cache_dir)
            cache_file = os.path.join(cache_dir, "abc.mp3")
            with open(cache_file, "wb") as f:
                f.write(b"cached")
            archivo = os.path.join(d, "out.mp3")
            edge = MagicMock()
            with (
                patch.object(live_tarot_bot, "TTS_CACHE_ENABLED", True),
                patch.object(live_tarot_bot, "TTS_CACHE_DIR", cache_dir),
                patch.object(live_tarot_bot, "_tts_cache_key", return_value="abc"),
                patch.object(live_tarot_bot, "edge_tts", edge),
                patch.object(live_tarot_bot, "VOZ_AVATAR", "voz"),
                patch.object(live_tarot_bot, "ARCHIVO_AUDIO", archivo),
                contextlib.redirect_stdout(io.StringIO()),
            ):
                await live_tarot_bot.hablar_avatar("hola", reproducir_audio=False, archivo=archivo)
            self.assertTrue(os.path.isfile(archivo))
            with open(archivo, "rb") as f:
                self.assertEqual(f.read(), b"cached")
            edge.Communicate.assert_not_called()

    async def test_cache_miss_genera_y_guarda(self):
        with tempfile.TemporaryDirectory() as d:
            cache_dir = os.path.join(d, "cache")
            os.makedirs(cache_dir)
            archivo = os.path.join(d, "out.mp3")
            edge = MagicMock()
            comunicador = MagicMock()

            async def _guardar(path):
                with open(path, "wb") as f:
                    f.write(b"generated")

            comunicador.save = AsyncMock(side_effect=_guardar)
            edge.Communicate.return_value = comunicador
            with (
                patch.object(live_tarot_bot, "TTS_CACHE_ENABLED", True),
                patch.object(live_tarot_bot, "TTS_CACHE_DIR", cache_dir),
                patch.object(live_tarot_bot, "_tts_cache_key", return_value="xyz"),
                patch.object(live_tarot_bot, "edge_tts", edge),
                patch.object(live_tarot_bot, "VOZ_AVATAR", "voz"),
                contextlib.redirect_stdout(io.StringIO()),
            ):
                await live_tarot_bot.hablar_avatar("hola", reproducir_audio=False, archivo=archivo)
            self.assertTrue(os.path.isfile(archivo))
            self.assertTrue(os.path.isfile(os.path.join(cache_dir, "xyz.mp3")))
            comunicador.save.assert_awaited_once()


if __name__ == "__main__":
    unittest.main()


class TopGiftersTests(unittest.TestCase):
    def test_registrar_regalo_actualiza_top(self):
        with (
            patch.object(live_tarot_bot, "_regalos_resumen", {
                "total": 0, "diamantes": 0, "usuarios": {}, "por_usuario": {}, "ultimo": None
            }),
            patch.object(live_tarot_bot.time, "time", return_value=1.0),
            contextlib.redirect_stdout(__import__("io").StringIO()),
        ):
            live_tarot_bot.registrar_regalo("Ana", "Rosa", 4, "ana")
            live_tarot_bot.registrar_regalo("Luna", "Corazon", 10, "luna")
            publicado = live_tarot_bot._regalos_publicados()
            self.assertEqual(publicado["top"][0]["usuario"], "Luna")
            self.assertEqual(publicado["por_usuario"]["ana"]["regalos"], 1)


class DesafioTests(unittest.TestCase):
    def test_iniciar_y_resolver_desafio(self):
        with (
            patch.object(live_tarot_bot, "DESAFIO_PALABRAS", ["corazon"]),
            patch.object(live_tarot_bot, "DESAFIO_DURACION_SEG", 30.0),
            patch.object(live_tarot_bot, "_desafio_actual", None),
            patch.object(live_tarot_bot, "escribir_aviso") as aviso,
            patch.object(live_tarot_bot.time, "monotonic", return_value=100.0),
            contextlib.redirect_stdout(__import__("io").StringIO()),
        ):
            estado = live_tarot_bot.iniciar_desafio()
            self.assertEqual(estado["palabra"], "corazon")
            # resolver exacto
            with patch.object(live_tarot_bot, "_desafio_actual", estado):
                self.assertTrue(live_tarot_bot.resolver_desafio("tengo corazon", "Ana"))
            aviso.assert_called()

    def test_desafio_expirado_no_resuelve(self):
        estado = {"palabra": "corazon", "inicio": 0.0, "fin": 50.0, "ganador": None}
        with (
            patch.object(live_tarot_bot, "_desafio_actual", estado),
            patch.object(live_tarot_bot.time, "monotonic", return_value=100.0),
            patch.object(live_tarot_bot, "escribir_aviso"),
            contextlib.redirect_stdout(__import__("io").StringIO()),
        ):
            self.assertFalse(live_tarot_bot.resolver_desafio("corazon", "Ana"))


class SesionTests(unittest.TestCase):
    def test_exportar_sesion_escribe_json(self):
        with tempfile.TemporaryDirectory() as d:
            ruta = os.path.join(d, "sesion.json")
            with (
                patch.object(live_tarot_bot, "SESION_ANALITICA_HABILITADA", True),
                patch.object(live_tarot_bot, "SESION_ANALITICA_PATH", ruta),
                patch.object(live_tarot_bot, "_sesion_inicio", 100.0),
                patch.object(live_tarot_bot.time, "time", return_value=110.0),
                patch.object(live_tarot_bot, "_sesion_stats", {
                    "likes": 5, "regalos": 1, "diamantes": 4, "follows": 1,
                    "shares": 0, "comentarios": 2, "lecturas": 1, "usuarios_unicos": 2,
                }),
                contextlib.redirect_stdout(__import__("io").StringIO()),
            ):
                live_tarot_bot.exportar_sesion()
            self.assertTrue(os.path.isfile(ruta))
            datos = json.loads(open(ruta, encoding="utf-8").read())
            self.assertEqual(datos["stats"]["likes"], 5)
            self.assertEqual(datos["duracion_seg"], 10.0)

    def test_exportar_deshabilitado_no_escribe(self):
        with tempfile.TemporaryDirectory() as d:
            ruta = os.path.join(d, "sesion.json")
            with (
                patch.object(live_tarot_bot, "SESION_ANALITICA_HABILITADA", False),
                patch.object(live_tarot_bot, "SESION_ANALITICA_PATH", ruta),
                contextlib.redirect_stdout(__import__("io").StringIO()),
            ):
                live_tarot_bot.exportar_sesion()
            self.assertFalse(os.path.isfile(ruta))


class PuntosTests(unittest.TestCase):
    def test_sumar_puntos_acumula(self):
        with (
            patch.object(live_tarot_bot, "PUNTOS_HABILITADOS", True),
            patch.object(live_tarot_bot, "_puntos_usuarios", {}),
            patch.object(live_tarot_bot, "_guardar_puntos", lambda: None),
            contextlib.redirect_stdout(__import__("io").StringIO()),
        ):
            live_tarot_bot.sumar_puntos("ana", "Ana", 5, "like")
            live_tarot_bot.sumar_puntos("ana", "Ana", 3, "like")
            self.assertEqual(live_tarot_bot._puntos_usuarios["ana"]["puntos"], 8)
            self.assertEqual(live_tarot_bot._puntos_usuarios["ana"]["nivel"], 1)


class CatalogoTests(unittest.TestCase):
    def test_actualizar_catalogo_crea_entrada(self):
        with (
            patch.object(live_tarot_bot, "REGALOS_CATALOGO_HABILITADO", True),
            patch.object(live_tarot_bot, "_catalogo_regalos", {}),
            patch.object(live_tarot_bot, "_guardar_catalogo", lambda: None),
            contextlib.redirect_stdout(__import__("io").StringIO()),
        ):
            live_tarot_bot.actualizar_catalogo("Rosa", 4)
            live_tarot_bot.actualizar_catalogo("Rosa", 4)
            self.assertEqual(live_tarot_bot._catalogo_regalos["Rosa"]["veces"], 2)
            self.assertEqual(live_tarot_bot._catalogo_regalos["Rosa"]["diamantes"], 4)


class RespuestaCortaTests(unittest.TestCase):
    def test_puede_respuesta_corta_respeto_cooldown(self):
        with (
            patch.object(live_tarot_bot, "RESPUESTA_CORTA_HABILITADA", True),
            patch.object(live_tarot_bot, "RESPUESTA_CORTA_COOLDOWN_SEG", 10.0),
            patch.object(live_tarot_bot, "_respuestas_cortas", {"ana": 95.0}),
            patch.object(live_tarot_bot.time, "monotonic", return_value=100.0),
        ):
            self.assertFalse(live_tarot_bot.puede_respuesta_corta("ana"))
            self.assertTrue(live_tarot_bot.puede_respuesta_corta("luna"))
