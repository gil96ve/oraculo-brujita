#!/usr/bin/env python3
"""Simula eventos BetterTok locales; no abre WebSocket ni conecta TikTok."""

import argparse
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

# No heredar credenciales remotas ni usar fallback de IA en esta simulación.
os.environ["OPENROUTER_API_KEY"] = ""
os.environ["OPENROUTER_MODEL"] = ""

from apps.bot.simulator import crear_tirada
import live_tarot_bot as bot


def _texto(valor):
    return str(valor or "").strip()


def _usuario(evento):
    data = evento.get("data")
    if isinstance(data, dict):
        valor = data.get("viewer_username") or data.get("display_name") or data.get("viewer_id")
        if valor:
            return _texto(valor)
    valor = evento.get("user") or evento.get("username")
    if isinstance(valor, dict):
        valor = valor.get("unique_id") or valor.get("username") or valor.get("nick_name")
    return _texto(valor) or "Consultante"


def _numero(valor, default=0):
    try:
        return max(0, int(valor))
    except (TypeError, ValueError):
        return default


def normalizar_evento(evento):
    """Acepta el envelope documentado y el formato plano del simulador."""
    if not isinstance(evento, dict):
        return None
    data = evento.get("data") if isinstance(evento.get("data"), dict) else {}
    tipo = _texto(evento.get("type")).lower()
    usuario = _usuario(evento)

    if tipo == "gift":
        cantidad = _numero(data.get("gift_count"), 1)
        unitario = _numero(data.get("gift_value"), 0)
        diamantes = _numero(data.get("gift_total_value"), unitario * cantidad)
        if not data:
            diamantes = _numero(evento.get("diamonds"), 0)
        return {
            "type": "gift",
            "usuario": usuario,
            "regalo": _texto(data.get("gift_name") or evento.get("gift") or evento.get("gift_name")) or "Regalo",
            "diamantes": diamantes,
            "id": _texto(evento.get("id") or data.get("gift_id")),
        }

    if tipo == "comment":
        texto = _texto(data.get("comment") or evento.get("text") or evento.get("comment"))
        pregunta, origen = bot.extraer_pregunta_comentario(texto)
        if not pregunta:
            return None
        return {
            "type": "comment",
            "usuario": usuario,
            "pregunta": pregunta,
            "origen": origen,
        }

    return None


def simular_eventos(eventos, seed=None):
    """Empareja un regalo pendiente con la siguiente pregunta del mismo usuario."""
    pendientes = {}
    resultados = []
    for evento in eventos:
        normalizado = normalizar_evento(evento)
        if not normalizado:
            continue
        if normalizado["type"] == "gift":
            pendientes[normalizado["usuario"]] = normalizado
            resultados.append({**normalizado, "estado": "pendiente"})
            continue

        regalo = pendientes.pop(normalizado["usuario"], None)
        tirada = crear_tirada(seed)
        lectura = bot.lectura_plantilla(
            normalizado["usuario"], tirada, normalizado["pregunta"]
        )
        resultados.append({
            "type": "reading",
            "usuario": normalizado["usuario"],
            "pregunta": normalizado["pregunta"],
            "tirada": tirada,
            "lectura": lectura,
            "regalo": regalo["regalo"] if regalo else None,
            "etiqueta": "REGALO VIP" if regalo else "Chat",
        })
    return resultados


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=None, help="Fija las cartas de la tirada")
    parser.add_argument("--usuario", default="Luna", help="Usuario de los eventos simulados")
    parser.add_argument(
        "--pregunta",
        default="¿Volverá mi ex?",
        help="Pregunta del comentario simulado",
    )
    args = parser.parse_args()
    eventos = [
        {
            "type": "gift",
            "user": args.usuario,
            "gift": "Rosa",
            "diamonds": 1,
            "id": "demo-gift-1",
        },
        {
            "type": "comment",
            "user": args.usuario,
            "text": args.pregunta,
        },
    ]

    print("[SIMULACIÓN BETTERTOK LOCAL — sin WebSocket, TikTok ni credenciales]")
    for resultado in simular_eventos(eventos, args.seed):
        if resultado["type"] == "gift":
            print(
                f"[GIFT] {resultado['usuario']}: {resultado['regalo']} "
                f"({resultado['diamantes']} diamantes) — {resultado['estado']}"
            )
            continue
        print(f"[LECTURA] {resultado['usuario']} | {resultado['etiqueta']}")
        if resultado["regalo"]:
            print(f"REGALO VIP: {resultado['regalo']}")
        print(f"Pregunta: {resultado['pregunta']}")
        print("TIRADA:")
        print(bot.formatear_tirada(resultado["tirada"]))
        print("LECTURA:")
        print(resultado["lectura"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
