import subprocess
import subprocess
import sys
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class BetterTokSimulatorTests(unittest.TestCase):
    def run_simulator(self, *extra):
        return subprocess.run(
            [
                sys.executable,
                "apps/bot/bettertok_simulator.py",
                "--seed",
                "7",
                "--usuario",
                "Luna",
                "--pregunta",
                "¿Volverá mi ex?",
                *extra,
            ],
            cwd=ROOT,
            capture_output=True,
            text=True,
            encoding="utf-8",
        )

    def test_simula_regalo_y_lectura_sin_conexion(self):
        result = self.run_simulator()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("SIMULACIÓN BETTERTOK LOCAL", result.stdout)
        self.assertIn("REGALO VIP: Rosa", result.stdout)
        self.assertIn("TIRADA:", result.stdout)
        self.assertIn("LECTURA:", result.stdout)
        self.assertIn("Luna", result.stdout)

    def test_seed_fija_las_cartas(self):
        first = self.run_simulator()
        second = self.run_simulator()
        self.assertEqual(first.returncode, 0, first.stderr)
        self.assertEqual(second.returncode, 0, second.stderr)

        def tirada(output):
            return output.split("TIRADA:\n", 1)[1].split("LECTURA:", 1)[0]

        self.assertEqual(tirada(first.stdout), tirada(second.stdout))

    def test_acepta_envelope_documentado_de_bettertok(self):
        from apps.bot.bettertok_simulator import normalizar_evento, simular_eventos

        gift = {
            "v": 1,
            "id": "evt-gift-1",
            "type": "gift",
            "data": {
                "viewer_username": "Luna",
                "display_name": "Luna",
                "gift_name": "Rose",
                "gift_count": 2,
                "gift_value": 3,
                "gift_total_value": 6,
            },
        }
        comment = {
            "v": 1,
            "id": "evt-comment-1",
            "type": "comment",
            "data": {
                "viewer_username": "Luna",
                "comment": "¿Volverá mi ex?",
            },
        }

        normalized_gift = normalizar_evento(gift)
        self.assertEqual(normalized_gift["usuario"], "Luna")
        self.assertEqual(normalized_gift["regalo"], "Rose")
        self.assertEqual(normalized_gift["diamantes"], 6)
        normalized_comment = normalizar_evento(comment)
        self.assertIsNotNone(normalized_comment)
        self.assertEqual(normalized_comment["pregunta"], "¿Volverá mi ex?")
        resultados = simular_eventos([gift, comment], seed=7)
        self.assertEqual(resultados[-1]["regalo"], "Rose")


if __name__ == "__main__":
    unittest.main()
