import json
import os
import tempfile
import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

import live_tarot_bot


class GiftHelpersTests(unittest.TestCase):
    def test_resumen_acumula_todos_los_regalos_y_usuarios_unicos(self):
        resumen = {"total": 0, "diamantes": 0, "usuarios": {}, "ultimo": None}
        with patch.object(live_tarot_bot, "_regalos_resumen", resumen):
            live_tarot_bot.registrar_regalo("Ana", "Rosa", 4, "ana")
            live_tarot_bot.registrar_regalo("Ana", "Estrella", 2, "ana")
            live_tarot_bot.registrar_regalo("Luna", "Rosa", 0, "luna")
            publicado = live_tarot_bot._regalos_publicados()
            texto_resumen = live_tarot_bot.resumen_regalos_texto()

        self.assertEqual(publicado["total"], 3)
        self.assertEqual(publicado["diamantes"], 6)
        self.assertEqual(publicado["usuarios"], {"ana": "Ana", "luna": "Luna"})
        self.assertEqual(publicado["ultimo"]["regalo"], "Rosa")
        self.assertIn("3 regalos", texto_resumen)

    def test_dedupe_no_confunde_el_tipo_de_regalo_con_el_evento(self):
        gift = SimpleNamespace(id="rose-type", gift_name="Rosa")
        evento_ana = SimpleNamespace(
            gift=gift,
            user=SimpleNamespace(unique_id="ana"),
            timestamp=100,
        )
        evento_luna = SimpleNamespace(
            gift=gift,
            user=SimpleNamespace(unique_id="luna"),
            timestamp=100,
        )
        self.assertNotEqual(
            live_tarot_bot._gift_event_key(evento_ana),
            live_tarot_bot._gift_event_key(evento_luna),
        )
        evento_ana_repetido = SimpleNamespace(**vars(evento_ana))
        self.assertEqual(
            live_tarot_bot._gift_event_key(evento_ana),
            live_tarot_bot._gift_event_key(evento_ana_repetido),
        )
        otra_entrega = SimpleNamespace(**vars(evento_ana))
        otra_entrega.timestamp = 101
        otra_entrega.id = "rose-type"  # no debe sustituir al identificador del evento
        self.assertNotEqual(
            live_tarot_bot._gift_event_key(evento_ana),
            live_tarot_bot._gift_event_key(otra_entrega),
        )

    def test_sin_diamantes_declarados_no_hay_valor_vip(self):
        evento = SimpleNamespace(
            gift=SimpleNamespace(id="rose-type", repeat_count=5),
        )
        self.assertEqual(live_tarot_bot._gift_diamantes(evento), 0)

    def test_repeticiones_y_id_del_common_se_usan_del_evento_real(self):
        evento = SimpleNamespace(
            gift=SimpleNamespace(id="rose-type", diamond_count=4),
            repeat_count=3,
            common=SimpleNamespace(msg_id=987654),
        )
        self.assertEqual(live_tarot_bot._gift_diamantes(evento), 12)
        self.assertTrue(live_tarot_bot._gift_event_key(evento).endswith(":987654"))


class GiftEventTests(unittest.IsolatedAsyncioTestCase):
    async def test_evento_registra_avisa_y_solo_marca_vip_con_diamantes(self):
        class FakeClient:
            def __init__(self):
                self.handlers = {}

            def on(self, event):
                def decorator(handler):
                    self.handlers[event] = handler
                    return handler
                return decorator

        class GiftMarker:
            pass

        fake = FakeClient()
        resumen = {"total": 0, "diamantes": 0, "usuarios": {}, "ultimo": None}
        with tempfile.TemporaryDirectory() as directorio:
            ruta = os.path.join(directorio, "overlay_state.json")
            with (
                patch.object(live_tarot_bot, "TikTokLiveClient", return_value=fake),
                patch.object(live_tarot_bot, "GiftEvent", GiftMarker),
                patch.object(live_tarot_bot, "ARCHIVO_ESTADO", ruta),
                patch.object(live_tarot_bot, "_regalos_resumen", resumen),
                patch.object(live_tarot_bot, "_regalos_vistos", {}),
                patch.object(live_tarot_bot, "_regalos_pendientes", {}),
                patch.object(live_tarot_bot, "_preguntas_pendientes", {}),
                patch.object(live_tarot_bot, "_aviso_actual", ""),
                patch.object(live_tarot_bot, "_aviso_ts", 0),
                patch.object(live_tarot_bot, "MIN_DIAMANTES_VIP", 1),
            ):
                live_tarot_bot.crear_cliente()
                handler = fake.handlers[GiftMarker]
                gift = SimpleNamespace(
                    id="rose-type", gift_name="Rosa", diamond_count=4, streakable=False
                )
                evento_ana = SimpleNamespace(
                    gift=gift,
                    user=SimpleNamespace(unique_id="ana", nick_name="Ana"),
                    timestamp=100,
                    streaking=False,
                )
                await handler(evento_ana)
                await handler(evento_ana)  # el mismo evento no se cuenta dos veces

                evento_luna = SimpleNamespace(
                    gift=gift,
                    user=SimpleNamespace(unique_id="luna", nick_name="Luna"),
                    timestamp=100,
                    streaking=False,
                )
                await handler(evento_luna)

                gift_sin_valor = SimpleNamespace(
                    id="rose-type", gift_name="Rosa", repeat_count=5, streakable=False
                )
                evento_desconocido = SimpleNamespace(
                    gift=gift_sin_valor,
                    user=SimpleNamespace(unique_id="carol", nick_name="Carol"),
                    timestamp=101,
                    streaking=False,
                )
                await handler(evento_desconocido)

                with open(ruta, encoding="utf-8") as f:
                    estado = json.load(f)
                pendientes_finales = dict(live_tarot_bot._regalos_pendientes)

        self.assertEqual(estado["regalos"]["total"], 3)
        self.assertEqual(estado["regalos"]["diamantes"], 8)
        self.assertEqual(len(estado["regalos"]["usuarios"]), 3)
        self.assertIn("Carol", estado["aviso"])
        self.assertIn("ana", pendientes_finales)
        self.assertIn("luna", pendientes_finales)
        self.assertNotIn("carol", pendientes_finales)

    async def test_comando_gifts_publica_resumen_sin_crear_lectura(self):
        class FakeClient:
            def __init__(self):
                self.handlers = {}

            def on(self, event):
                def decorator(handler):
                    self.handlers[event] = handler
                    return handler
                return decorator

        class CommentMarker:
            pass

        fake = FakeClient()
        aviso = Mock()
        with (
            patch.object(live_tarot_bot, "TikTokLiveClient", return_value=fake),
            patch.object(live_tarot_bot, "CommentEvent", CommentMarker),
            patch.object(live_tarot_bot, "escribir_aviso", aviso),
            patch.object(live_tarot_bot, "extraer_pregunta_comentario") as extraer,
        ):
            live_tarot_bot.crear_cliente()
            await fake.handlers[CommentMarker](
                SimpleNamespace(comment="!gifts", user=SimpleNamespace(unique_id="ana"))
            )

        aviso.assert_called_once()
        extraer.assert_not_called()


if __name__ == "__main__":
    unittest.main()
