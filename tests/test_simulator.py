import subprocess
import subprocess
import sys
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class SimuladorTests(unittest.TestCase):
    def test_importar_el_bot_no_carga_dotenv(self):
        code = """
import sys
import types
dotenv = types.ModuleType('dotenv')
def forbidden(*args, **kwargs):
    raise RuntimeError('load_dotenv no debe ejecutarse al importar')
dotenv.load_dotenv = forbidden
sys.modules['dotenv'] = dotenv
import live_tarot_bot
print('import-ok')
"""
        result = subprocess.run(
            [sys.executable, "-c", code],
            cwd=ROOT,
            capture_output=True,
            text=True,
            encoding="utf-8",
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("import-ok", result.stdout)

    def test_simulador_offline_imprime_tirada_y_lectura(self):
        result = subprocess.run(
            [
                sys.executable,
                "apps/bot/simulator.py",
                "--seed",
                "7",
                "--usuario",
                "Luna",
                "--pregunta",
                "¿Volverá mi ex?",
            ],
            cwd=ROOT,
            capture_output=True,
            text=True,
            encoding="utf-8",
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("SIMULACIÓN", result.stdout)
        self.assertIn("TIRADA", result.stdout)
        self.assertIn("Luna", result.stdout)
        self.assertIn("¿Volverá mi ex?", result.stdout)


if __name__ == "__main__":
    unittest.main()
