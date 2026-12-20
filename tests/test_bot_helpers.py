#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tests de helpers de limpieza y recorte del bot."""

import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import live_tarot_bot as bot


class TestRecorteYBote(unittest.TestCase):
    def test_recorta_en_punto_y_coma_sin_cortar_frase(self):
        texto = (
            "Estoy conectada con tu energía y siento una gran pasión por este cambio laboral; "
            "el Ocho de Bastos sugiere que estás listo para dejar atrás algo que ya no te apasiona "
            "y empezar algo nuevo que te inspire y te haga sentir vivo; es una oportunidad para crear algo que "
            "no termina nunca más y sigue creciendo"
        )
        recorte = bot.recortar_palabras(texto, 50)
        self.assertTrue(recorte.endswith("sentir vivo."))
        self.assertNotIn("crear algo que", recorte)

    def test_no_deja_conector_colgando_al_final(self):
        texto = " ".join(["palabra"] * 17) + " que extra"
        recorte = bot.recortar_palabras(texto, 18)
        self.assertTrue(recorte.endswith("palabra."))
        self.assertFalse(recorte.endswith("que."))

    def test_limpiar_texto_ia_colapsa_puntos_dobles(self):
        limpio = bot.limpiar_texto_ia("Tu progreso sigue avanzando..")
        self.assertEqual(limpio, "Tu progreso sigue avanzando.")


if __name__ == "__main__":
    unittest.main(verbosity=2)
