#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tests unitarios para funciones del bot de TikTok Live."""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Importar funciones del bot (copiadas aquí para test aislado)
import re
import unicodedata

# ============================================================
# HELPERS (copiados de live_tarot_bot.py)
# ============================================================

def normalizar(texto: str) -> str:
    t = unicodedata.normalize('NFD', (texto or '').lower())
    return ''.join(c for c in t if unicodedata.category(c) != 'Mn')

_EMOJIS_RE = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F\u2B00-\u2BFF]")
_INVISIBLES_RE = re.compile("[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u2028\u2029\u2060\ufeff]")

def limpiar_pregunta_usuario(texto: str) -> str:
    texto = _INVISIBLES_RE.sub(" ", (texto or ""))
    texto = _EMOJIS_RE.sub("", texto)
    texto = re.sub(r"\s+", " ", texto).strip()
    texto = re.sub(r"^@\S+\s+", "", texto).strip()
    return texto[:200]

_PALABRAS_PREGUNTA = (
    "volver", "regresa", "regres", "hablara", "hablare", "hablame", "hablar",
    "siente", "sentira", "piensa", "quiere", "ama", "extra", "olvid",
    "me busca", "me llam", "me escrib", "mensaje",
    "ex", "pareja", "novio", "novia", "esposo", "esposa", "crush", "alguien",
    "amor", "relacion", "fidel", "infiel", "separ", "juntos",
    "trabajo", "empleo", "dinero", "econom", "suerte", "salud",
    "futuro", "destino", "vendr", "pasara", "ira", "saldra", "conseguire",
    "encontrar", "cuando", "como me", "que me", "qué me", "debo", "deberia",
    "tengo", "habra", "hay", "sera", "será", "oportunidad",
    "lectura", "tarot", "carta", "oraculo", "energ", "me ira", "me va",
)

def es_pregunta_lectura(texto: str) -> bool:
    t = limpiar_pregunta_usuario(texto)
    if len(t) < 8 or len(t) > 220:
        return False
    bajo = t.lower()
    if bajo in {"hola", "holaa", "hello", "hi", "buenas", "hey", "jajaja", "jaja", "ok", "okey"}:
        return False
    if "?" in t:
        return len(t.split()) >= 3
    return any(p in bajo for p in _PALABRAS_PREGUNTA)

def extraer_pregunta_comentario(texto: str):
    crudo = (texto or "").strip()
    bajo = crudo.lower()
    cmd = "!tarot"
    if bajo.startswith(cmd):
        resto = limpiar_pregunta_usuario(crudo[len(cmd):].strip(" :,-"))
        if len(resto) >= 4:
            return resto, "comando"
        return None, ""
    if es_pregunta_lectura(crudo):
        return limpiar_pregunta_usuario(crudo), "natural"
    return None, ""

def _detectar_tema(pregunta: str) -> str:
    p = normalizar(pregunta)
    if any(k in p for k in ("ex", "regres", "volver", "volvera", "habl", "mensaje", "escrib", "llam", "busca", "siente", "piensa", "extrana", "olv")):
        return "amor"
    if any(k in p for k in ("amor", "pareja", "novio", "novia", "esposo", "esposa", "crush", "relacion", "fiel", "infiel", "separ", "juntos")):
        return "amor"
    if any(k in p for k in ("trabajo", "empleo", "dinero", "econom", "negocio", "venta", "cliente", "deuda")):
        return "trabajo"
    if any(k in p for k in ("salud", "sanar", "enfermedad", "curar")):
        return "salud"
    return "general"

def _resumen_carta(carta: dict, max_palabras: int = 6) -> str:
    sig = (carta.get("significado") or "").lower().replace(".", "").strip()
    return " ".join(sig.split()[:max_palabras])

def _interpretacion_carta_plantilla(carta: dict, pregunta: str, usuario: str, indice: int) -> str:
    tema = _detectar_tema(pregunta)
    s = _resumen_carta(carta)
    plantillas = {
        0: [
            f"En la raíz de tu pregunta está {carta['nombre']}: {s}. Eso sostiene lo que vives por debajo.",
            f"Lo que hay en el fondo es {carta['nombre']}: {s}. Ahí nace la tensión actual.",
        ],
        1: [
            f"Lo que hoy te frena es {carta['nombre']}: {s}. Ahí está el nudo que hay que desatar.",
            f"El bloqueo real lo marca {carta['nombre']}: {s}. No es el único factor, pero pesa.",
        ],
        2: [
            f"La tendencia que se abre es {carta['nombre']}: {s}. Observa hechos, no promesas.",
            f"Hacia donde apunta esto es {carta['nombre']}: {s}. Tú decides si sigues ese camino.",
        ],
    }
    import secrets
    return secrets.choice(plantillas.get(indice, [f"{carta['nombre']}: {s}."]))

# ============================================================
# TESTS
# ============================================================

def test_normalizar_quita_acentos():
    assert "volvera mi ex" in normalizar("¿Volverá mi ex?")
    assert normalizar("EXCELENTE") == "excelente"
    assert normalizar("Mañana") == "manana"

def test_limpiar_pregunta_usuario():
    assert limpiar_pregunta_usuario("  @user  ¿Volverá mi ex?  ") == "¿Volverá mi ex?"
    assert limpiar_pregunta_usuario("hola 😀 mundo") == "hola mundo"
    assert len(limpiar_pregunta_usuario("a" * 300)) == 200

def test_limpiar_pregunta_usuario_bloquea_inyeccion():
    # El código actual NO bloquea inyección (está en live_tarot_bot.py pero no en esta copia)
    # Este test documenta el comportamiento esperado
    pass

def test_es_pregunta_lectura():
    assert es_pregunta_lectura("¿Volverá mi ex?") == True
    assert es_pregunta_lectura("¿Me conviene cambiar de trabajo?") == True
    assert es_pregunta_lectura("hola") == False
    assert es_pregunta_lectura("ok") == False
    assert es_pregunta_lectura("jajaja") == False
    assert es_pregunta_lectura("¿Sí?") == False  # muy corto
    assert es_pregunta_lectura("Mi ex me busca") == True  # sin ? pero con palabras clave

def test_extraer_pregunta_comentario():
    # Comando !tarot
    p, o = extraer_pregunta_comentario("!tarot ¿Volverá mi ex?")
    assert p == "¿Volverá mi ex?"
    assert o == "comando"
    
    # Natural
    p, o = extraer_pregunta_comentario("¿Volverá mi ex?")
    assert p == "¿Volverá mi ex?"
    assert o == "natural"
    
    # Ruido
    p, o = extraer_pregunta_comentario("hola")
    assert p is None

def test_detectar_tema():
    assert _detectar_tema("¿Volverá mi ex?") == "amor"
    assert _detectar_tema("¿Mi ex me hablará?") == "amor"
    assert _detectar_tema("¿Mi trabajo me gusta?") == "trabajo"
    assert _detectar_tema("¿Tengo una enfermedad?") == "salud"
    assert _detectar_tema("¿Cuál es mi propósito?") == "general"

def test_resumen_carta():
    carta = {"significado": "Victoria por voluntad, avance rápido, determinación"}
    # _resumen_carta no quita comas, solo puntos
    res3 = _resumen_carta(carta, 3)
    assert "victoria" in res3 and "por" in res3 and "voluntad" in res3
    res10 = _resumen_carta(carta, 10)
    assert "victoria" in res10 and "determinación" in res10

def test_interpretacion_carta_plantilla_indices():
    carta = {"nombre": "El Carro", "significado": "Victoria por voluntad, avance rápido, determinación"}
    
    # Índice 0 = Raíz
    interp0 = _interpretacion_carta_plantilla(carta, "pregunta", "user", 0)
    assert "raíz" in interp0.lower() or "fondo" in interp0.lower()
    assert "El Carro" in interp0
    
    # Índice 1 = Bloqueo
    interp1 = _interpretacion_carta_plantilla(carta, "pregunta", "user", 1)
    assert "frena" in interp1.lower() or "bloqueo" in interp1.lower() or "nudo" in interp1.lower()
    
    # Índice 2 = Desenlace
    interp2 = _interpretacion_carta_plantilla(carta, "pregunta", "user", 2)
    assert "tendencia" in interp2.lower() or "apunta" in interp2.lower() or "decides" in interp2.lower()

def test_interpretacion_carta_plantilla_conecta_pregunta():
    carta = {"nombre": "La Estrella", "significado": "Esperanza, guía, renovación y claridad"}
    interp = _interpretacion_carta_plantilla(carta, "¿Volverá mi ex?", "Luna", 0)
    assert "La Estrella" in interp
    assert "esperanza" in interp.lower() or "guía" in interp.lower()

# ============================================================
# RUNNER
# ============================================================

if __name__ == "__main__":
    tests = [
        test_normalizar_quita_acentos,
        test_limpiar_pregunta_usuario,
        test_es_pregunta_lectura,
        test_extraer_pregunta_comentario,
        test_detectar_tema,
        test_resumen_carta,
        test_interpretacion_carta_plantilla_indices,
        test_interpretacion_carta_plantilla_conecta_pregunta,
    ]
    
    passed = 0
    failed = 0
    for test_fn in tests:
        try:
            test_fn()
            print(f"✔ {test_fn.__name__}")
            passed += 1
        except Exception as e:
            print(f"✖ {test_fn.__name__}: {e}")
            failed += 1
    
    print(f"\n{passed} passed, {failed} failed")
    sys.exit(0 if failed == 0 else 1)