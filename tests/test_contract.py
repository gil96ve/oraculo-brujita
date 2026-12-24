import json
import unittest
from pathlib import Path

import live_tarot_bot as bot


CONTRACT_PATH = Path(__file__).resolve().parents[1] / "packages" / "tarot-core" / "contract.json"


class ContratoPythonTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.contract = json.loads(CONTRACT_PATH.read_text(encoding="utf-8"))

    def test_bot_carga_el_contrato_unico(self):
        self.assertEqual(bot.CONTRACT, self.contract)
        self.assertEqual(bot.PROMPTS, self.contract["prompts"])
        self.assertEqual(
            bot.POSICIONES_3,
            [position["label"] for position in self.contract["spreads"]["live_3"]["positions"]],
        )
        self.assertEqual(
            bot.ROLES_CARTA_3,
            [position["prompt"] for position in self.contract["spreads"]["live_3"]["positions"]],
        )
        expected = [
            {"nombre": card["nombre"], "der": card["der"], "inv": card["inv"]}
            for card in self.contract["deck"]
        ]
        actual = [
            {"nombre": card["nombre"], "der": card["der"], "inv": card["inv"]}
            for card in bot.MAZO_COMPLETO
        ]
        self.assertEqual(actual, expected)

    def test_renderiza_las_plantillas_del_contrato(self):
        rendered = bot.render_prompt(
            self.contract["prompts"]["liveCard"],
            {
                "pregunta": "¿Volverá?",
                "rol_carta": "raíz",
                "nombre_carta": "El Sol",
                "significado": "claridad",
            },
        )
        self.assertIn("¿Volverá?", rendered)
        self.assertIn("El Sol", rendered)
        self.assertNotIn("{{pregunta}}", rendered)


if __name__ == "__main__":
    unittest.main()
