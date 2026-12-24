import unittest
from pathlib import Path

import configurar


class ConfiguracionDominioWebTests(unittest.TestCase):
    def test_edita_el_orquestador_del_dominio_web(self):
        self.assertEqual(configurar.APP_JS, Path("apps/web/app.js"))


if __name__ == "__main__":
    unittest.main()
