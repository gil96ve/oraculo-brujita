#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
configurar.py — Asistente de configuración de La Brujita del Oráculo

Pregunta (4 pasos):
  1. @usuario TikTok del directo
  2. Modelo Ollama (lista instalados y sugiere el más rápido)
  3. Voz Edge-TTS
  4. Web opcional: usuario de Telegram y precio (se graba en app.js)

Uso:
  python configurar.py                 # interactivo
  python configurar.py --si            # acepta todos los defaults
  python configurar.py --verificar     # solo verifica el entorno
  python configurar.py --sin-web       # no toca app.js
"""

import argparse
import json
import os
import shutil
import sys
from pathlib import Path

ENV_FILE = Path(".env")
APP_JS = Path("apps/web/app.js")

# Valores por defecto
DEFAULTS = {
    "TIKTOK_USERNAME": "@tu_usuario_tiktok",
    "MODELO_OLLAMA": "llama3.2:3b",
    "VOZ_AVATAR": "es-ES-ElviraNeural",
    "TELEGRAM_USER": "",
    "PRECIO_TEXTO": "$5 USD",
}


def preguntar(clave, valor_def, opciones=None):
    if opciones:
        prompt = f"{clave} [{valor_def}] ({'/'.join(opciones)}): "
    else:
        prompt = f"{clave} [{valor_def}]: "
    resp = input(prompt).strip()
    if not resp:
        return valor_def
    return resp


def escribir_env(valores):
    lineas = [
        "# ==========================================================",
        "# Configuración de La Brujita del Oráculo",
        "# Generado por configurar.py",
        "# ==========================================================",
        "",
        f"TIKTOK_USERNAME={valores['TIKTOK_USERNAME']}",
        f"OLLAMA_URL=http://localhost:11434/api/generate",
        f"MODELO_OLLAMA={valores['MODELO_OLLAMA']}",
        f"VOZ_AVATAR={valores['VOZ_AVATAR']}",
        f"COMANDO_TIRADA=!tarot",
        f"COOLDOWN_SEGUNDOS=45",
        f"MAX_COLA=15",
        f"MODO_LECTURA=auto",
        f"MAX_ESPERA_IA=20",
        f"MAX_PALABRAS_IA=55",
        f"PRE_CALENTAR=1",
        f'CTA_FINAL=Estas tres cartas solo raspan la superficie. Entra al enlace de mi perfil y hazte la lectura completa de diez cartas, la Cruz Celta, para ver toda la verdad.',
        f'FRASE_RELLENO=Estoy barajando las cartas para {{usuario}}. Dame un momento, el oráculo me está susurrando.',
        "",
    ]
    ENV_FILE.write_text("\n".join(lineas), encoding="utf-8")
    print(f"[OK] .env escrito en {ENV_FILE}")


def parchear_app_js(valores, sin_web=False):
    if sin_web:
        return
    if not APP_JS.exists():
        print("[AVISO] app.js no encontrado, se salta el parcheo de web")
        return
    texto = APP_JS.read_text(encoding="utf-8")

    # Reemplazar CONFIG
    nuevo_config = (
        "const CONFIG = {\n"
        f'  TELEGRAM_USER: "{valores["TELEGRAM_USER"]}",\n'
        f'  PRECIO_TEXTO: "{valores["PRECIO_TEXTO"]}",\n'
        f'  MENSAJE_CONTACTO: "Hola vengo de TikTok Live, quiero mi codigo para la lectura de 10 cartas",\n'
        '  ACCESS_API_URL: ""\n'
        "};"
    )
    import re
    texto = re.sub(r"const CONFIG = \{[\s\S]*?\};", nuevo_config, texto)
    APP_JS.write_text(texto, encoding="utf-8")
    print(f"[OK] app.js parcheado con Telegram y precio")


def verificar_entorno():
    print("=== Verificación de entorno ===")
    print(f"Python: {sys.version}")
    print(f".env existe: {ENV_FILE.exists()}")
    if ENV_FILE.exists():
        print(f"Contenido .env:")
        print(ENV_FILE.read_text(encoding="utf-8"))
    return 0


def main():
    parser = argparse.ArgumentParser(description="Configura La Brujita del Oráculo")
    parser.add_argument("--si", action="store_true", help="Acepta todos los valores por defecto")
    parser.add_argument("--verificar", action="store_true", help="Solo verifica el entorno")
    parser.add_argument("--sin-web", action="store_true", help="No modifica app.js")
    args = parser.parse_args()

    if args.verificar:
        return verificar_entorno()

    print("=== Configuración de La Brujita del Oráculo ===\n")

    if args.si:
        valores = dict(DEFAULTS)
        print("Modo desatendido: usando valores por defecto")
    else:
        valores = {}
        valores["TIKTOK_USERNAME"] = preguntar("@usuario TikTok", DEFAULTS["TIKTOK_USERNAME"])
        valores["MODELO_OLLAMA"] = preguntar("Modelo Ollama", DEFAULTS["MODELO_OLLAMA"])
        valores["VOZ_AVATAR"] = preguntar("Voz Edge-TTS", DEFAULTS["VOZ_AVATAR"])
        print("\n--- Web opcional (Cruz Celta) ---")
        valores["TELEGRAM_USER"] = preguntar("Usuario de Telegram (sin @)", DEFAULTS["TELEGRAM_USER"])
        valores["PRECIO_TEXTO"] = preguntar("Precio", DEFAULTS["PRECIO_TEXTO"])

    escribir_env(valores)
    parchear_app_js(valores, sin_web=args.sin_web)

    print("\n=== Configuración completada ===")
    print(f"Edita .env si necesitas cambiar algo más tarde.")
    print(f"Para probar el bot: .\\.venv\\Scripts\\python.exe live_tarot_bot.py --test")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
