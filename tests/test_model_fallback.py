import unittest
from unittest.mock import patch

import live_tarot_bot as bot


class FakeResponse:
    def __init__(self, payload):
        self.payload = payload

    def raise_for_status(self):
        return None

    def json(self):
        return self.payload


class ModeloFallbackTests(unittest.TestCase):
    def setUp(self):
        self.valores = {
            "OLLAMA_URL": "http://local.invalid/api/generate",
            "MODELO_OLLAMA": "local-small",
            "OPENROUTER_URL": "https://remote.invalid/v1/chat/completions",
            "OPENROUTER_API_KEY": "clave-falsa",
            "OPENROUTER_MODEL": "remote-model",
            "MAX_ESPERA_IA": 1,
        }
        self.anterior = {name: getattr(bot, name, None) for name in self.valores}
        for name, value in self.valores.items():
            setattr(bot, name, value)

    def tearDown(self):
        for name, value in self.anterior.items():
            if value is None:
                try:
                    delattr(bot, name)
                except AttributeError:
                    pass
            else:
                setattr(bot, name, value)

    @patch.object(bot.requests, "post")
    def test_usa_remote_si_ollama_falla(self, post):
        post.side_effect = [
            RuntimeError("Ollama caído"),
            FakeResponse({"choices": [{"message": {"content": "Respuesta remota suficiente"}}]}),
        ]

        texto = bot.consultar_modelo("Prompt de prueba", min_words=2, num_predict=20)

        self.assertEqual(texto, "Respuesta remota suficiente")
        self.assertEqual(post.call_count, 2)
        self.assertEqual(
            post.call_args_list[1].kwargs["headers"]["Authorization"],
            "Bearer clave-falsa",
        )

    @patch.object(bot.requests, "post")
    def test_usa_remote_si_ollama_devuelve_texto_corto(self, post):
        post.side_effect = [
            FakeResponse({"response": "corto"}),
            FakeResponse({"choices": [{"message": {"content": "Respuesta remota con más palabras"}}]}),
        ]

        texto = bot.consultar_modelo("Prompt de prueba", min_words=3, num_predict=20)

        self.assertEqual(texto, "Respuesta remota con más palabras")
        self.assertEqual(post.call_count, 2)


if __name__ == "__main__":
    unittest.main()
