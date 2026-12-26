#!/usr/bin/env python3
"""Simulador offline del bot: 3 cartas y lectura de plantilla, sin servicios."""

import argparse
import random
import secrets
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

# El simulador no debe heredar credenciales remotas del entorno del script.
import os
os.environ["OPENROUTER_API_KEY"] = ""
os.environ["OPENROUTER_MODEL"] = ""

import live_tarot_bot as bot


def crear_tirada(seed=None):
    rng = random.Random(seed) if seed is not None else secrets.SystemRandom()
    elegidas = rng.sample(bot.MAZO_COMPLETO, 3)
    tirada = []
    for posicion, carta in zip(bot.POSICIONES_3, elegidas):
        invertida = rng.randrange(2) == 1
        tirada.append({
            "posicion": posicion,
            "nombre": carta["nombre"],
            "invertida": invertida,
            "significado": carta["inv"] if invertida else carta["der"],
        })
    return tirada


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=None, help="Fija las cartas de la tirada")
    parser.add_argument("--usuario", default="Luna", help="Nombre del consultante simulado")
    parser.add_argument(
        "--pregunta",
        default="¿Qué siente por mí y qué viene en los próximos días?",
        help="Pregunta simulada",
    )
    args = parser.parse_args()
    pregunta = " ".join(args.pregunta.split())[:200] or "Lectura general"
    tirada = crear_tirada(args.seed)
    lectura = bot.lectura_plantilla(args.usuario, tirada, pregunta)

    print("[SIMULACIÓN OFFLINE — sin TikTok, OBS, audio ni IA remota]")
    print(f"Consultante: {args.usuario}")
    print(f"Pregunta: {pregunta}")
    print("TIRADA:")
    print(bot.formatear_tirada(tirada))
    print("LECTURA:")
    print(lectura)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
