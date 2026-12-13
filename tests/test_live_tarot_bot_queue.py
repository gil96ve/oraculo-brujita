import asyncio
import unittest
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

        async def process_consultation(user, question, label, reproducir_audio=True):
            processed.append(user)
            if user == "Primera":
                raise RuntimeError("fallo simulado")

        with (
            patch.object(live_tarot_bot, "_cola_consultas", queue),
            patch.object(live_tarot_bot, "procesar_consulta", process_consultation),
            patch.object(live_tarot_bot.asyncio, "sleep", new_callable=AsyncMock),
        ):
            await live_tarot_bot.procesar_cola()

        self.assertEqual(processed, ["Primera", "Segunda"])
        self.assertEqual(queue.qsize(), 0)


if __name__ == "__main__":
    unittest.main()
