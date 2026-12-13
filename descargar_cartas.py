#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Descarga las 78 imágenes originales del Tarot Rider-Waite-Smith (1909)
desde Wikimedia Commons (dominio público) y las guarda en assets/cartas/.

Fuente: https://en.wikipedia.org/wiki/Rider-Waite_Tarot
Dominio público confirmado (publicado 1909, autor fallecido 1951).
"""

import os
import time
import urllib.request
from pathlib import Path

BASE = "https://thumb.wikimedia.org/wikipedia/commons"
OUT = Path("assets/cartas")
OUT.mkdir(parents=True, exist_ok=True)

# (nombre de archivo en Commons, nombre de carta en español, hash de la ruta)
# Las rutas se obtienen del MD5 del nombre de archivo en MediaWiki
import hashlib

def thumb_url(nombre_archivo, ancho=120):
    md5 = hashlib.md5(nombre_archivo.encode("utf-8")).hexdigest()
    a, b = md5[0], md5[:2]
    return f"{BASE}/thumb/{a}/{b}/{nombre_archivo}/{ancho}px-{nombre_archivo}"

MAYORES = [
    ("RWS_Tarot_00_Fool.jpg", "0-el-loco"),
    ("RWS_Tarot_01_Magician.jpg", "01-el-mago"),
    ("RWS_Tarot_02_High_Priestess.jpg", "02-la-sacerdotisa"),
    ("RWS_Tarot_03_Empress.jpg", "03-la-emperatriz"),
    ("RWS_Tarot_04_Emperor.jpg", "04-el-emperador"),
    ("RWS_Tarot_05_Hierophant.jpg", "05-el-sumo-sacerdote"),
    ("RWS_Tarot_06_Lovers.jpg", "06-los-enamorados"),
    ("RWS_Tarot_07_Chariot.jpg", "07-el-carro"),
    ("RWS_Tarot_08_Strength.jpg", "08-la-fuerza"),
    ("RWS_Tarot_09_Hermit.jpg", "09-el-ermitano"),
    ("RWS_Tarot_10_Wheel_of_Fortune.jpg", "10-la-rueda-de-la-fortuna"),
    ("RWS_Tarot_11_Justice.jpg", "11-la-justicia"),
    ("RWS_Tarot_12_Hanged_Man.jpg", "12-el-colgado"),
    ("RWS_Tarot_13_Death.jpg", "13-la-muerte"),
    ("RWS_Tarot_14_Temperance.jpg", "14-la-templanza"),
    ("RWS_Tarot_15_Devil.jpg", "15-el-diablo"),
    ("RWS_Tarot_16_Tower.jpg", "16-la-torre"),
    ("RWS_Tarot_17_Star.jpg", "17-la-estrella"),
    ("RWS_Tarot_18_Moon.jpg", "18-la-luna"),
    ("RWS_Tarot_19_Sun.jpg", "19-el-sol"),
    ("RWS_Tarot_20_Judgement.jpg", "20-el-juicio"),
    ("RWS_Tarot_21_World.jpg", "21-el-mundo"),
]

PALOS = [
    ("Wands", "bastos", ["as", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "sota", "caballero", "reina", "rey"]),
    ("Cups", "copas", ["as", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "sota", "caballero", "reina", "rey"]),
    ("Swords", "espadas", ["as", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "sota", "caballero", "reina", "rey"]),
    ("Pents", "oros", ["as", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "sota", "caballero", "reina", "rey"]),
]

def descargar(nombre_archivo, destino):
    url = thumb_url(nombre_archivo)
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (TarotApp/1.0)"})
        with urllib.request.urlopen(req, timeout=30) as r:
            datos = r.read()
        if not datos.startswith(b"\xff\xd8"):
            print(f"  AVISO: no es JPEG, se omite: {destino.name}")
            return False
        destino.write_bytes(datos)
        time.sleep(0.4)  # pausa para evitar rate limiting
        return True
    except Exception as e:
        print(f"  ERROR: {destino.name}: {e}")
        return False

def main():
    ok = 0
    total = 0
    for archivo, nombre in MAYORES:
        total += 1
        if descargar(archivo, OUT / f"{nombre}.jpg"):
            ok += 1
            print(f"OK: {nombre}.jpg")

    for prefijo, palo, numeros in PALOS:
        for i, numero in enumerate(numeros, 1):
            archivo = f"{prefijo}{i:02d}.jpg"
            nombre = f"{palo}-{i:02d}-{numero}"
            total += 1
            if descargar(archivo, OUT / f"{nombre}.jpg"):
                ok += 1
                print(f"OK: {nombre}.jpg")

    print(f"\nDescargadas {ok} de {total} imágenes en {OUT}")

if __name__ == "__main__":
    main()
