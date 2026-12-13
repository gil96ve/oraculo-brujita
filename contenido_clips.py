#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Genera el brief de clips a partir de cada lectura del directo.

Formato inspirado en los lives de tarot que crecen con highlights:
gancho corto + lectura + cierre con CTA, listo para cortar en 30-60 s
y publicar como "Respuesta a @comentario" o highlight del LIVE.

Uso:
  python contenido_clips.py                       # usa overlay_state.json
  python contenido_clips.py --pregunta "¿Vuelve?" --usuario Luna
  python contenido_clips.py --archivo estado.json --no-guardar
"""

import argparse
import json
import random
import re
from datetime import datetime
from pathlib import Path

ARCHIVO_CLIPS = Path("clips_sugeridos.md")
HASHTAGS = [
    "#tarot", "#tarotlive", "#lecturadetarot", "#cartasdetarot",
    "#tarotista", "#tiktoklive",
]

# Cierres con la mecánica de "parte 2" que usan las cuentas de tarot en TikTok.
CIERRES = [
    "¿Querés la parte 2 con la lectura completa? Dejá tu comentario y tu like.",
    "Si esto te llegó, escribí “yo” en los comentarios y te leo la Cruz Celta completa.",
    "Guardá este video y pasá por el enlace de mi perfil para tus 10 cartas.",
]


def _limpiar(texto: str, maximo: int = 120) -> str:
    texto = re.sub(r"\s+", " ", (texto or "")).strip()
    return texto[:maximo].strip()


def _cartas_cortas(cartas: list) -> str:
    partes = []
    for carta in cartas or []:
        nombre = carta.get("nombre", "").strip()
        if carta.get("invertida"):
            nombre += " (inv.)"
        partes.append(nombre)
    return " · ".join(p for p in partes if p)


def ganchos(pregunta: str, cartas: list) -> list:
    """Tres ganchos de 3 segundos, del más directo al más curioso."""
    tema = _limpiar(pregunta) or "lo que me preguntaron hoy"
    nombres = [c.get("nombre", "") for c in (cartas or []) if c.get("nombre")]

    opciones = [
        f"«{tema}» — esto me preguntaron en el live y el mazo fue clarísimo.",
        f"Me preguntaron: «{tema}». Tres cartas después, ya tenía la respuesta.",
        f"Esto es lo que el tarot me mostró cuando me preguntaron: «{tema}».",
        f"Tres cartas, una sola respuesta. La pregunta era: «{tema}».",
    ]
    if nombres:
        opciones.append(f"{nombres[0]} Salió esta carta y no me lo esperaba: «{tema}».")
    random.shuffle(opciones)
    return opciones[:3]


def caption(pregunta: str, cartas: list) -> str:
    tema = _limpiar(pregunta) or "tu pregunta"
    resumen = _cartas_cortas(cartas)
    cierre = random.choice(CIERRES)
    cuerpo = f"«{tema}»: {resumen}." if resumen else f"«{tema}»."
    return f"{cuerpo} {cierre}"


def guion() -> list:
    return [
        "0-3 s — Gancho a cámara con la pregunta en pantalla (texto grande, arriba).",
        "3-20 s — Muestra las 3 cartas, una por una, y da la lectura corta sin leer la pantalla.",
        "20-30 s — Cierre: «lectura completa de 10 cartas en el enlace de mi perfil» + pedir comentario.",
    ]


def brief(estado: dict) -> str:
    usuario = (estado.get("usuario") or "consultante").strip()
    pregunta = _limpiar(estado.get("pregunta") or "")
    cartas = estado.get("cartas") or []
    lectura = re.sub(r"\s+", " ", (estado.get("lectura") or "")).strip()
    fecha = datetime.now().strftime("%Y-%m-%d %H:%M")

    lineas = [
        f"## {fecha} — @{usuario}",
        f"**Pregunta:** {pregunta or '(lectura general)'}",
        f"**Cartas:** {_cartas_cortas(cartas) or '—'}",
        f"**Formato:** Respuesta a @{usuario} (súbelo como respuesta a su comentario).",
        "",
        "**Ganchos (elige 1):**",
    ]
    lineas += [f"{i}. {g}" for i, g in enumerate(ganchos(pregunta, cartas), 1)]
    lineas += [
        "",
        f"**Caption:** {caption(pregunta, cartas)}",
        f"**Hashtags:** {' '.join(HASHTAGS)}",
        "",
        "**Guion 30-60 s:**",
    ]
    lineas += [f"- {paso}" for paso in guion()]
    if cartas:
        primera = cartas[0]
        lineas += [
            "",
            f"**Extra — el lado B de {primera.get('nombre', 'la carta')}:** "
            f"cuenta su historia o su símbolo oculto y usa como base: {primera.get('significado', '')}.",
        ]
    if lectura:
        lineas += ["", f"**Lectura para el corte:** {lectura[:600]}"]
    lineas += ["", "---", ""]
    return "\n".join(lineas)


def brief_gracias(usuario: str, regalo: str) -> str:
    """Clip de 15 s agradeciendo un regalo (formato más publicado por las cuentas de live)."""
    fecha = datetime.now().strftime("%Y-%m-%d %H:%M")
    return "\n".join([
        f"## {fecha} — Gracias @{usuario}",
        f"**Regalo:** {regalo}",
        "",
        f"**Gancho (0-3 s):** «{usuario} me mandó {regalo}» con el regalo en pantalla.",
        "**Guion (15 s):** agradece por su nombre, dile qué carta le dedicas hoy y pídele que vuelva al live.",
        f"**Caption:** Gracias {usuario} 🫶 por el {regalo}. ¿Quién se anima al siguiente?",
        f"**Hashtags:** {' '.join(HASHTAGS)}",
        "",
        "---",
        "",
    ])


def registrar_gracias(usuario: str, regalo: str, archivo: Path | str = ARCHIVO_CLIPS) -> Path:
    """Añade el brief de agradecimiento por regalo al archivo de clips. Devuelve la ruta."""
    destino = Path(archivo)
    nuevo = not destino.exists()
    with destino.open("a", encoding="utf-8") as f:
        if nuevo:
            f.write("# Clips sugeridos del directo\n\n")
        f.write(brief_gracias(usuario, regalo))
    return destino


def registrar_clip(estado: dict, archivo: Path | str = ARCHIVO_CLIPS) -> Path:
    """Añade el brief de la lectura al archivo de clips. Devuelve la ruta."""
    destino = Path(archivo)
    nuevo = not destino.exists()
    with destino.open("a", encoding="utf-8") as f:
        if nuevo:
            f.write("# Clips sugeridos del directo\n\n")
        f.write(brief(estado))
    return destino


def main() -> int:
    parser = argparse.ArgumentParser(description="Genera el brief de clip de una lectura.")
    parser.add_argument("--pregunta", help="Pregunta del consultante")
    parser.add_argument("--usuario", default="consultante", help="Nombre del consultante")
    parser.add_argument("--lectura", default="", help="Texto de la lectura (opcional)")
    parser.add_argument("--archivo", default="overlay_state.json", help="Estado de la lectura")
    parser.add_argument("--no-guardar", action="store_true", help="Solo imprime, no escribe el .md")
    args = parser.parse_args()

    if args.pregunta:
        estado = {"usuario": args.usuario, "pregunta": args.pregunta, "lectura": args.lectura, "cartas": []}
    else:
        try:
            estado = json.loads(Path(args.archivo).read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            print(f"[ERROR] No pude leer {args.archivo}: {exc}")
            print("        Ejecuta primero una lectura o pasa --pregunta.")
            return 1

    texto = brief(estado)
    print(texto)
    if not args.no_guardar:
        print(f"[OK] Añadido a {registrar_clip(estado)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
