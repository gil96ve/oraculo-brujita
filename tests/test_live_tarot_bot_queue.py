import asyncio
import json
import os
import tempfile
import time
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import live_tarot_bot


class ConsultaQueueTests(unittest.IsolatedAsyncioTestCase):
    async def test_full_queue_reports_that_the_request_was_rejected(self):
        queue = asyncio.PriorityQueue(maxsize=1)
        queue.put_nowait((2, 0, "Existente", "Pregunta", "Chat"))

        with (
            patch.object(live_tarot_bot, "_cola_consultas", queue),
            patch.object(live_tarot_bot, "_procesando", False),
        ):
            accepted = await live_tarot_bot.encolar_consulta(
                2, "Nueva", "Pregunta", "Chat"
            )

        self.assertIs(accepted, False)
        self.assertEqual(queue.qsize(), 1)

    async def test_only_one_worker_is_scheduled_before_the_queue_starts(self):
        queue = asyncio.PriorityQueue()
        scheduled_workers = []

        with (
            patch.object(live_tarot_bot, "_cola_consultas", queue),
            patch.object(live_tarot_bot, "_procesando", False),
            patch.object(
                live_tarot_bot.asyncio,
                "create_task",
                side_effect=lambda task: scheduled_workers.append(task),
            ),
        ):
            await live_tarot_bot.encolar_consulta(2, "Primera", "Pregunta", "Chat")
            await live_tarot_bot.encolar_consulta(2, "Segunda", "Pregunta", "Chat")

        for task in scheduled_workers:
            task.close()

        self.assertEqual(len(scheduled_workers), 1)

    async def test_worker_continues_after_a_consultation_fails(self):
        queue = asyncio.PriorityQueue()
        queue.put_nowait((1, 0, "Primera", "Pregunta", "Chat"))
        queue.put_nowait((1, 1, "Segunda", "Pregunta", "Chat"))
        processed = []

        async def process_consultation(user, question, label, reproducir_audio=True, regalo=None, clave_usuario=None):
            processed.append(user)
            if user == "Primera":
                raise RuntimeError("fallo simulado")

        with (
            patch.object(live_tarot_bot, "_cola_consultas", queue),
            patch.object(live_tarot_bot, "procesar_consulta", process_consultation),
            patch.object(live_tarot_bot, "escribir_estado"),
            patch.object(live_tarot_bot.asyncio, "sleep", new_callable=AsyncMock),
        ):
            await live_tarot_bot.procesar_cola()

        self.assertEqual(processed, ["Primera", "Segunda"])
        self.assertEqual(queue.qsize(), 0)


class Ola2HelpersTests(unittest.TestCase):
    def test_extraer_match_con_acentos_y_capitalizacion(self):
        self.assertEqual(
            live_tarot_bot.extraer_match("lucas volvió con Berenisse?"),
            ("lucas", "Berenisse"),
        )
        self.assertEqual(
            live_tarot_bot.extraer_match("Ana y Lucas se separaron?"),
            ("Ana", "Lucas"),
        )
        self.assertEqual(
            live_tarot_bot.extraer_match("mi ex Daniel me escribirá?"),
            ("ti", "Daniel"),
        )

    def test_extraer_match_ignora_preguntas_generales(self):
        self.assertIsNone(
            live_tarot_bot.extraer_match("Cristian querrá verme nuevamente?")
        )
        self.assertIsNone(
            live_tarot_bot.extraer_match("cómo me irá lo que resta del año?")
        )

    def test_purge_expirados_limpia_cooldown_antiguo(self):
        ahora = time.monotonic()
        uso = {"viejo": ahora - 20, "activo": ahora}
        with (
            patch.object(live_tarot_bot, "_ultimo_uso_usuario", uso),
            patch.object(live_tarot_bot, "_preguntas_pendientes", {}),
            patch.object(live_tarot_bot, "_regalos_pendientes", {}),
            patch.object(live_tarot_bot, "_regalos_vistos", {}),
            patch.object(live_tarot_bot, "COOLDOWN_SEGUNDOS", 10),
            patch.object(live_tarot_bot.time, "monotonic", return_value=ahora),
        ):
            live_tarot_bot._purge_expirados()

        self.assertNotIn("viejo", uso)
        self.assertIn("activo", uso)

    def test_sumar_meta_resetea_al_siguiente_nivel(self):
        meta = {"actual": 4, "meta": 5, "nivel": 1}
        with patch.object(live_tarot_bot, "_metas", {"likes": meta}):
            self.assertFalse(live_tarot_bot.sumar_meta("likes", 0))
            self.assertTrue(live_tarot_bot.sumar_meta("likes", 1))
        self.assertEqual(meta, {"actual": 0, "meta": 5, "nivel": 2})

    def test_aviso_vigente_caduca(self):
        ahora = int(time.time())
        with (
            patch.object(live_tarot_bot, "_aviso_actual", "Meta desbloqueada"),
            patch.object(live_tarot_bot, "_aviso_ts", ahora),
            patch.object(live_tarot_bot.time, "time", return_value=ahora + 5),
        ):
            self.assertEqual(live_tarot_bot._aviso_vigente(), ("Meta desbloqueada", ahora))
        with patch.object(live_tarot_bot.time, "time", return_value=ahora + 20):
            self.assertEqual(live_tarot_bot._aviso_vigente(), ("", 0))

    def test_reintentos_crean_cliente_nuevo_y_publican_estado(self):
        ejecutados = []
        intentos_creacion = []
        estados = []

        class Cliente:
            def run(self):
                ejecutados.append("run")

        def crear_cliente():
            intentos_creacion.append(1)
            if len(intentos_creacion) < 3:
                raise RuntimeError("sin red")
            return Cliente()

        with (
            patch.object(live_tarot_bot, "crear_cliente", side_effect=crear_cliente),
            patch.object(
                live_tarot_bot, "escribir_estado_conexion",
                side_effect=lambda estado, aviso=None: estados.append(estado),
            ),
            patch.object(live_tarot_bot.time, "sleep"),
        ):
            live_tarot_bot.ejecutar_cliente_con_reintentos()

        self.assertEqual(ejecutados, ["run"])
        self.assertEqual(
            estados, ["conectando", "reconectando", "reconectando", "offline"]
        )

    def test_escribir_estado_conserva_aviso_y_match(self):
        with tempfile.TemporaryDirectory() as directorio:
            ruta = os.path.join(directorio, "overlay_state.json")
            ahora = int(time.time())
            with (
                patch.object(live_tarot_bot, "ARCHIVO_ESTADO", ruta),
                patch.object(live_tarot_bot, "_aviso_actual", "Meta desbloqueada"),
                patch.object(live_tarot_bot, "_aviso_ts", ahora),
            ):
                live_tarot_bot.escribir_estado(
                    "leyendo", "Luna", "Ana y Lucas", [], "respuesta", 1,
                    match=("Ana", "Lucas"),
                )
            with open(ruta, encoding="utf-8") as f:
                datos = json.load(f)
        self.assertEqual(datos["match"], ["Ana", "Lucas"])
        self.assertEqual(datos["aviso"], "Meta desbloqueada")
        self.assertEqual(datos["aviso_ts"], ahora)

    def test_escribir_estado_conexion_limpia_aviso_caducado(self):
        with tempfile.TemporaryDirectory() as directorio:
            ruta = os.path.join(directorio, "overlay_state.json")
            ahora = int(time.time())
            with (
                patch.object(live_tarot_bot, "ARCHIVO_ESTADO", ruta),
                patch.object(live_tarot_bot, "_aviso_actual", "Conectado"),
                patch.object(live_tarot_bot, "_aviso_ts", ahora - 30),
            ):
                live_tarot_bot.escribir_estado_conexion("online")
            with open(ruta, encoding="utf-8") as f:
                datos = json.load(f)
        self.assertEqual(datos["conexion"], "online")
        self.assertEqual(datos["aviso"], "")
        self.assertEqual(datos["aviso_ts"], 0)


class QueueGiftPairingTests(unittest.IsolatedAsyncioTestCase):
    async def test_procesar_cola_empareja_regalo_pendiente_por_clave(self):
        queue = asyncio.PriorityQueue()
        queue.put_nowait((2, 0, "Luna", "¿Volverá?", "Chat", None, "luna_id"))
        llamadas = []

        async def fake_procesar(usuario, pregunta, etiqueta, reproducir_audio=True, regalo=None, clave_usuario=None):
            llamadas.append((usuario, pregunta, etiqueta, regalo))

        pendientes = {"luna_id": {"usuario": "Luna", "regalo": "Rosa", "ts": time.monotonic()}}
        with (
            patch.object(live_tarot_bot, "_cola_consultas", queue),
            patch.object(live_tarot_bot, "_regalos_pendientes", pendientes),
            patch.object(live_tarot_bot, "procesar_consulta", fake_procesar),
            patch.object(live_tarot_bot.asyncio, "sleep", new_callable=AsyncMock),
        ):
            await live_tarot_bot.procesar_cola()

        self.assertEqual(llamadas, [("Luna", "¿Volverá?", "REGALO VIP", "Rosa")])
        self.assertEqual(pendientes, {})

    async def test_type_error_no_retries_the_consultation(self):
        queue = asyncio.PriorityQueue()
        queue.put_nowait((1, 0, "Luna", "Pregunta", "REGALO VIP", "Rosa", "luna_id"))
        regalos = []

        async def fake_procesar(usuario, pregunta, etiqueta, reproducir_audio=True, regalo=None, clave_usuario=None):
            regalos.append(regalo)
            raise TypeError("fallo interno")

        with (
            patch.object(live_tarot_bot, "_cola_consultas", queue),
            patch.object(live_tarot_bot, "_procesando", False),
            patch.object(live_tarot_bot, "_regalos_pendientes", {}),
            patch.object(live_tarot_bot, "procesar_consulta", fake_procesar),
            patch.object(live_tarot_bot.asyncio, "sleep", new_callable=AsyncMock),
        ):
            await live_tarot_bot.procesar_cola()

        self.assertEqual(regalos, ["Rosa"])

    async def test_cola_llena_conserva_regalo_pendiente(self):
        class FakeClient:
            def __init__(self):
                self.handlers = {}

            def on(self, event):
                def decorator(handler):
                    self.handlers[event] = handler
                    return handler
                return decorator

        fake = FakeClient()
        queue = asyncio.PriorityQueue(maxsize=1)
        queue.put_nowait((2, 0, "Existente", "Pregunta", "Chat"))
        pendientes = {
            "luna_id": {"usuario": "Luna", "regalo": "Rosa", "ts": time.monotonic()}
        }
        evento = SimpleNamespace(
            comment="¿Volverá mi ex?",
            user=SimpleNamespace(unique_id="luna_id", nick_name="Luna"),
        )

        with (
            patch.object(live_tarot_bot, "TikTokLiveClient", return_value=fake),
            patch.object(live_tarot_bot, "_cola_consultas", queue),
            patch.object(live_tarot_bot, "_procesando", True),
            patch.object(live_tarot_bot, "_regalos_pendientes", pendientes),
            patch.object(live_tarot_bot, "_preguntas_pendientes", {}),
            patch.object(live_tarot_bot, "_regalos_vistos", {}),
            patch.object(live_tarot_bot, "_ultimo_uso_usuario", {}),
        ):
            live_tarot_bot.crear_cliente()
            await fake.handlers[live_tarot_bot.CommentEvent](evento)

        self.assertIn("luna_id", pendientes)
        self.assertEqual(pendientes["luna_id"]["regalo"], "Rosa")
        self.assertEqual(queue.qsize(), 1)


if __name__ == "__main__":
    unittest.main()
