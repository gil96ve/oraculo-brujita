#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
BOT DE DIRECTOS EN TIKTOK LIVE - TAROT INTERACTIVO CON AVATAR
Requisitos 100% gratuitos:
  pip install -r requirements.txt

Modos de uso:
  python live_tarot_bot.py                  -> Conecta al directo de TikTok Live
  python live_tarot_bot.py --check          -> Verifica Ollama, modelo, edge-tts y ffplay
  python live_tarot_bot.py --test           -> Simula una consulta completa sin estar en vivo
  python live_tarot_bot.py --test --no-audio --pregunta "¿Volverá mi ex?"
"""

import argparse
import asyncio
import itertools
import json
import os
import re
import secrets
import shutil
import sys
import time
import requests
import edge_tts
from dotenv import load_dotenv
from TikTokLive import TikTokLiveClient
from TikTokLive.events import ConnectEvent, CommentEvent, GiftEvent

from contenido_clips import registrar_clip, registrar_gracias

load_dotenv()

# La consola de Windows usa cp1252 por defecto y puede romper el bot al imprimir
# acentos o caracteres del modelo. Forzamos UTF-8 tolerante.
for _flujo in (sys.stdout, sys.stderr):
    try:
        _flujo.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

# ================= CONFIGURACION =================
TIKTOK_USERNAME = os.getenv("TIKTOK_USERNAME", "@tu_usuario_tiktok")
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434/api/generate")
MODELO_OLLAMA = os.getenv("MODELO_OLLAMA", "llama3.2:3b")
VOZ_AVATAR = os.getenv("VOZ_AVATAR", "es-ES-ElviraNeural")
COMANDO_TIRADA = os.getenv("COMANDO_TIRADA", "!tarot").lower()
COOLDOWN_SEGUNDOS = int(os.getenv("COOLDOWN_SEGUNDOS", "45"))
MAX_COLA = int(os.getenv("MAX_COLA", "15"))
MAX_ESPERA_IA = float(os.getenv("MAX_ESPERA_IA", "20"))
MAX_PALABRAS_IA = int(os.getenv("MAX_PALABRAS_IA", "55"))
MODO_LECTURA = os.getenv("MODO_LECTURA", "auto").lower()  # auto | ia | rapida
PRE_CALENTAR = os.getenv("PRE_CALENTAR", "1").lower() not in ("0", "false", "no", "off")
CTA_FINAL = os.getenv(
    "CTA_FINAL",
    "Estas tres cartas solo raspan la superficie. Entra al enlace de mi perfil y hazte la lectura completa de diez cartas, la Cruz Celta, para ver toda la verdad.",
)
ARCHIVO_AUDIO = "temp_voz_live.mp3"
ARCHIVO_RELLENO = "temp_voz_relleno.mp3"
ARCHIVO_OVERLAY = "overlay_live.txt"
ARCHIVO_ESTADO = "overlay_state.json"
FRASE_RELLENO = os.getenv(
    "FRASE_RELLENO",
    "Estoy barajando las cartas para {usuario}. Dame un momento, el oráculo me está susurrando.",
)
# Momento de agradecimiento por regalo: es el formato que más se publica como clip.
FRASES_GRACIAS = [
    "¡{usuario} me mandó {regalo}! Gracias, mi amor, que la abundancia te vuelva multiplicada.",
    "Gracias, {usuario}, por el regalo: {regalo}. El oráculo toma nota y te lo devuelve en bendiciones.",
    "{usuario}, recibí tu regalo: {regalo}. Gracias por sostener este live, mi amor. Ahora sí, tu lectura.",
]
POSICIONES_3 = ["1. Raíz Oculta", "2. Bloqueo Actual", "3. Desenlace Inmediato"]
# =================================================

# Baraja completa de 78 cartas
ARC_MAYORES = [
    ("0. El Loco", "Nuevos comienzos, salto de fe, espontaneidad", "Imprudencia, bloqueo, miedo a avanzar"),
    ("I. El Mago", "Poder personal, iniciativa, recursos disponibles", "Manipulación, talento desperdiciado, engaño"),
    ("II. La Sacerdotisa", "Intuición, secretos revelados, sabiduría interior", "Secretos ocultos, desconexión, superficialidad"),
    ("III. La Emperatriz", "Abundancia, fertilidad, creación, atracción", "Dependencia, bloqueo creativo, estancamiento"),
    ("IV. El Emperador", "Estructura, autoridad, estabilidad, control", "Rigidez, tiranía, falta de disciplina"),
    ("V. El Sumo Sacerdote", "Tradición, consejo sabio, compromiso formal", "Dogmatismo, rebeldía sin causa, mal consejo"),
    ("VI. Los Enamorados", "Elección importante, unión, alineación de valores", "Indecisión, desarmonía, tentación engañosa"),
    ("VII. El Carro", "Victoria por voluntad, avance rápido, determinación", "Falta de dirección, agresión, pérdida de control"),
    ("VIII. La Fuerza", "Dominio interno, coraje suave, resiliencia", "Duda propia, debilidad, impulsividad"),
    ("IX. El Ermitaño", "Introspección, búsqueda de verdad, pausa necesaria", "Aislamiento excesivo, soledad no deseada"),
    ("X. La Rueda de la Fortuna", "Cambio de ciclo, destino, golpe de suerte", "Resistencia al cambio, mala racha pasajera"),
    ("XI. La Justicia", "Verdad, equilibrio, consecuencia kármica justa", "Injusticia, desequilibrio, evitar responsabilidad"),
    ("XII. El Colgado", "Nueva perspectiva, pausa estratégica, entrega", "Estancamiento inútil, sacrificio en vano"),
    ("XIII. La Muerte", "Transformación profunda, cierre definitivo, renacer", "Miedo a soltar, resistencia al fin de ciclo"),
    ("XIV. La Templanza", "Alquimia, paciencia, sanación y equilibrio", "Excesos, impaciencia, falta de armonía"),
    ("XV. El Diablo", "Atadura, deseo intenso, obsesión o apego material", "Liberación de cadenas, despertar de un vicio"),
    ("XVI. La Torre", "Ruptura repentina, revelación brusca, caída de falsedades", "Evitar lo inevitable, miedo al desastre"),
    ("XVII. La Estrella", "Esperanza, guía, renovación y claridad", "Desánimo, falta de fe, desconexión"),
    ("XVIII. La Luna", "Ilusiones, miedos subconscientes, engaño oculto", "Claridad tras la confusión, verdad que sale a la luz"),
    ("XIX. El Sol", "Éxito rotundo, vitalidad, verdad y alegría", "Optimismo ciego, éxito retrasado"),
    ("XX. El Juicio", "Llamado interior, renacimiento, decisión definitiva", "Duda, negarse a escuchar la verdad"),
    ("XXI. El Mundo", "Culminación exitosa, cierre de ciclo, plenitud", "Ciclo inconcluso, falta de cierre")
]

PALOS = {
    "Bastos": ("Fuego/Acción", [
        ("As", "Impulso creativo, inicio apasionado", "Falta de energía, retraso"),
        ("Dos", "Planificación, visión futura", "Miedo a salir de zona de confort"),
        ("Tres", "Expansión, primeros frutos", "Obstáculos en planes, demoras"),
        ("Cuatro", "Celebración, estabilidad hogar", "Inestabilidad, tensión interna"),
        ("Cinco", "Competencia, roce de egos", "Evitar conflicto, caos interno"),
        ("Seis", "Triunfo público, reconocimiento", "Ego herido, caída tras éxito"),
        ("Siete", "Defensa de posición, coraje", "Rendirse ante presión"),
        ("Ocho", "Rapidez, noticias inmediatas", "Frenazo, malentendidos"),
        ("Nueve", "Resistencia final, cautela", "Agotamiento, paranoia"),
        ("Diez", "Sobrecarga de responsabilidades", "Soltar cargas, delegar"),
        ("Sota", "Noticia entusiasta, exploración", "Inmadurez, impulsividad"),
        ("Caballero", "Acción veloz, aventura, pasión", "Imprudencia, inconstancia"),
        ("Reina", "Carisma, magnetismo, liderazgo", "Celos, temperamento explosivo"),
        ("Rey", "Visión empresarial, dominio", "Autoritarismo, intolerancia")
    ]),
    "Copas": ("Agua/Emociones", [
        ("As", "Nuevo amor, apertura emocional", "Bloqueo afectivo, vacío"),
        ("Dos", "Conexión mutua, alianza", "Desacuerdo, ruptura de vínculo"),
        ("Tres", "Celebración con amigos, alegría", "Excesos, chismes en grupo"),
        ("Cuatro", "Apatía, rechazar oportunidad", "Despertar emocional, aceptar ayuda"),
        ("Cinco", "Duelo, enfocarse en la pérdida", "Aceptación, mirar lo que queda"),
        ("Seis", "Nostalgia, recuerdos del pasado", "Vivir atrapado en el ayer"),
        ("Siete", "Ilusiones, muchas opciones", "Claridad, elegir con realismo"),
        ("Ocho", "Alejarse en busca de sentido", "Miedo a abandonar lo conocido"),
        ("Nueve", "Deseo cumplido, satisfacción", "Insatisfacción oculta, exceso"),
        ("Diez", "Plenitud familiar, armonía", "Tensión doméstica, ruptura"),
        ("Sota", "Mensaje romántico, sensibilidad", "Inmadurez emocional, drama"),
        ("Caballero", "Propuesta romántica, encanto", "Seducción vacía, engaño"),
        ("Reina", "Empatía profunda, intuición", "Dependencia emocional, victimismo"),
        ("Rey", "Madurez emocional, calma", "Frialdad, manipulación afectiva")
    ]),
    "Espadas": ("Aire/Mente", [
        ("As", "Claridad mental, verdad cortante", "Confusión, uso cruel de palabras"),
        ("Dos", "Bloqueo por indecisión", "Tomar decisión difícil, ver verdad"),
        ("Tres", "Dolor emocional, decepción", "Sanación tras herida, perdón"),
        ("Cuatro", "Descanso mental, tregua", "Agotamiento extremo, estrés"),
        ("Cinco", "Conflicto sin ganadores, ego", "Reconciliación, soltar orgullo"),
        ("Seis", "Transición hacia aguas calmas", "Resistencia a dejar problemas"),
        ("Siete", "Estrategia oculta, astucia", "Confesión, ser descubierto"),
        ("Ocho", "Parálisis mental autoimpuesta", "Liberarse de miedos mentales"),
        ("Nueve", "Ansiedad nocturna, culpa", "Alivio, pedir ayuda, esperanza"),
        ("Diez", "Fin doloroso, tocar fondo", "Recuperación lenta, sobrevivir"),
        ("Sota", "Vigilancia, mente curiosa", "Espionaje, rumores hirientes"),
        ("Caballero", "Acción mental rápida, directo", "Impulsividad verbal, agresión"),
        ("Reina", "Objetividad, límites claros", "Frialdad extrema, rencor"),
        ("Rey", "Autoridad intelectual, justicia", "Abuso de poder, crueldad")
    ]),
    "Oros": ("Tierra/Materia", [
        ("As", "Oportunidad financiera, semilla", "Oportunidad perdida, codicia"),
        ("Dos", "Equilibrio de recursos, adaptación", "Desorganización financiera"),
        ("Tres", "Trabajo en equipo, maestría", "Falta de cooperación, mediocridad"),
        ("Cuatro", "Ahorro, control material", "Avaricia, miedo a perder"),
        ("Cinco", "Carencia temporal, aislamiento", "Recuperación económica, apoyo"),
        ("Seis", "Generosidad, intercambio justo", "Deudas, caridad interesada"),
        ("Siete", "Paciencia, evaluar cosecha", "Impaciencia, mala inversión"),
        ("Ocho", "Dedicación, perfeccionar oficio", "Perfeccionismo estéril, rutina"),
        ("Nueve", "Independencia material, lujo", "Dependencia económica, apariencia"),
        ("Diez", "Legado, estabilidad patrimonial", "Pérdida familiar, disputa herencia"),
        ("Sota", "Estudio, noticia de dinero", "Falta de enfoque, pereza"),
        ("Caballero", "Constancia, avance seguro", "Estancamiento, terquedad"),
        ("Reina", "Prosperidad, cuidado práctico", "Materialismo excesivo, descuido"),
        ("Rey", "Éxito material, abundancia", "Corrupción, obsesión por dinero")
    ])
}


def construir_mazo():
    mazo = []
    for nombre, der, inv in ARC_MAYORES:
        mazo.append({"nombre": nombre, "elemento": "Arcano Mayor", "der": der, "inv": inv})
    for palo, (elem, cartas) in PALOS.items():
        for num, der, inv in cartas:
            mazo.append({"nombre": f"{num} de {palo}", "elemento": elem, "der": der, "inv": inv})
    return mazo


MAZO_COMPLETO = construir_mazo()
_cola_consultas = None
_contador_orden = itertools.count()
_procesando = False
_ultimo_uso_usuario = {}
_modo_actual = MODO_LECTURA
_fallos_ia = 0


def get_cola() -> asyncio.PriorityQueue:
    global _cola_consultas
    if _cola_consultas is None:
        _cola_consultas = asyncio.PriorityQueue(maxsize=MAX_COLA)
    return _cola_consultas


def obtener_nombre_usuario(user) -> str:
    if not user:
        return "Consultante"
    return (
        getattr(user, "nick_name", None)
        or getattr(user, "unique_id", None)
        or getattr(user, "username", None)
        or getattr(user, "nickname", None)
        or "Consultante"
    )


def sacar_3_cartas() -> list:
    elegidas = secrets.SystemRandom().sample(MAZO_COMPLETO, 3)
    tirada = []
    for posicion, carta in zip(POSICIONES_3, elegidas):
        invertida = secrets.randbelow(2) == 1
        tirada.append({
            "posicion": posicion,
            "nombre": carta["nombre"],
            "invertida": invertida,
            "significado": carta["inv"] if invertida else carta["der"],
        })
    return tirada


def formatear_tirada(tirada: list) -> str:
    return "\n".join(
        f"{c['posicion']}: {c['nombre']} ({'INVERTIDA' if c['invertida'] else 'AL DERECHO'}) -> {c['significado']}"
        for c in tirada
    )


def escribir_estado(etapa: str, usuario: str, pregunta: str, tirada: list,
                    lectura: str | None = None, ronda: int | None = None) -> int:
    """Publica el estado de la lectura para overlay_live.html (escena OBS sin avatar).

    etapas: "barajando" (cartas boca abajo) -> "leyendo" (cartas reveladas + texto)
            -> "fin" (se mantiene la tirada hasta la siguiente consulta).
    """
    estado = {
        "ronda": ronda or int(time.time() * 1000),
        "etapa": etapa,
        "usuario": usuario,
        "pregunta": pregunta,
        "cartas": tirada,
        "lectura": lectura or "",
        "actualizado": int(time.time()),
    }
    temporal = ARCHIVO_ESTADO + ".tmp"
    try:
        with open(temporal, "w", encoding="utf-8") as f:
            json.dump(estado, f, ensure_ascii=False, indent=2)
        os.replace(temporal, ARCHIVO_ESTADO)  # reemplazo atómico: el overlay nunca lee un archivo a medias
    except OSError as exc:
        print(f"[OVERLAY] No se pudo escribir {ARCHIVO_ESTADO}: {exc}")
    return estado["ronda"]


_EMOJIS_RE = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F\u2B00-\u2BFF]")
_INVISIBLES_RE = re.compile("[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u2028\u2029\u2060\ufeff]")


def limpiar_texto_ia(texto: str) -> str:
    """Quita emojis, caracteres invisibles y markdown para que el TTS lo lea limpio."""
    texto = _INVISIBLES_RE.sub(" ", texto or "")
    texto = _EMOJIS_RE.sub("", texto)
    texto = texto.replace("*", "").replace("`", "").replace("#", "")
    texto = re.sub(r"\s+", " ", texto).strip()
    return texto.strip('"').strip("'").strip()


def recortar_palabras(texto: str, limite: int) -> str:
    palabras = texto.split()
    if limite <= 0 or len(palabras) <= limite:
        return texto
    corte = " ".join(palabras[:limite])
    ultimo = max(corte.rfind(". "), corte.rfind("? "), corte.rfind("! "))
    if ultimo > len(corte) // 3:
        return corte[: ultimo + 1].strip()
    return corte.rstrip(" ,;:-") + "."


def lectura_plantilla(usuario: str, tirada: list) -> str:
    """Lectura instantánea sin IA, con redacción mística y variada."""
    carta_raiz, carta_bloqueo, carta_desenlace = tirada
    entradas = [
        f"{usuario}, el oráculo abre tu camino y las cartas hablan sin rodeos.",
        f"{usuario}, mira lo que se mueve en tu energía en este momento.",
        f"{usuario}, las cartas se han girado para ti y esto es lo que veo.",
    ]
    cruces = [
        "En la raíz de todo está {n1}, {s1}; y sobre eso se cruza {n2}, {s2}.",
        "Todo nace en {n1}, {s1}, pero el bloqueo aparece con {n2}, {s2}.",
        "La base es {n1}, {s1}, y lo que hoy te frena es {n2}, {s2}.",
    ]
    desenlaces = [
        "El desenlace inmediato lo marca {n3}: {s3}.",
        "Hacia donde apunta esto es {n3}: {s3}.",
        "Y lo que se acerca es {n3}: {s3}.",
    ]
    return " ".join([
        secrets.choice(entradas),
        secrets.choice(cruces).format(
            n1=carta_raiz["nombre"], s1=carta_raiz["significado"].lower(),
            n2=carta_bloqueo["nombre"], s2=carta_bloqueo["significado"].lower(),
        ),
        secrets.choice(desenlaces).format(
            n3=carta_desenlace["nombre"], s3=carta_desenlace["significado"].lower(),
        ),
    ])


def generar_respuesta_brujita(usuario: str, pregunta: str, tirada: list) -> str:
    global _modo_actual, _fallos_ia

    if _modo_actual == "rapida":
        return f"{lectura_plantilla(usuario, tirada)} {CTA_FINAL}".strip()

    tirada_texto = formatear_tirada(tirada)
    prompt = (
        "Eres una brujita carismática y mística en un directo de TikTok Live.\n"
        f"Consultante: {usuario}. Pregunta: {pregunta}\n"
        f"Cartas:\n{tirada_texto}\n"
        f"Escribe una sola interpretación de máximo {MAX_PALABRAS_IA} palabras, en español neutro, "
        "tono magnético y directo. Integra las tres cartas en una narración; "
        "no repitas la pregunta, no enumeres las cartas ni copies sus significados literalmente. "
        "No escribas despedidas ni invitaciones: el sistema las añade. "
        "No uses emojis, asteriscos, comillas, hashtags ni saltos de línea."
    )

    t0 = time.monotonic()
    interpretacion = ""
    try:
        res = requests.post(
            OLLAMA_URL,
            json={
                "model": MODELO_OLLAMA,
                "prompt": prompt,
                "stream": False,
                "keep_alive": "30m",
                "options": {
                    "temperature": 0.6,
                    "num_predict": MAX_PALABRAS_IA + 25,
                    "num_ctx": 768,
                    "top_k": 40,
                    "top_p": 0.9,
                },
            },
            timeout=MAX_ESPERA_IA,
        )
        res.raise_for_status()
        interpretacion = limpiar_texto_ia(res.json().get("response", ""))
    except Exception as exc:
        print(f"[AVISO IA]: {exc}")

    segundos = time.monotonic() - t0
    if len(interpretacion.split()) < 8:
        _fallos_ia += 1
        interpretacion = lectura_plantilla(usuario, tirada)
        print(f"[RESPALDO] Lectura plantilla ({segundos:.1f}s). Fallos de IA seguidos: {_fallos_ia}.")
        if MODO_LECTURA == "auto" and _fallos_ia >= 2:
            _modo_actual = "rapida"
            print("[MODO RAPIDO] Ollama no responde a tiempo en este equipo. Se usará la lectura instantánea.")
    else:
        _fallos_ia = 0
        print(f"[IA] Respuesta en {segundos:.1f}s con {MODELO_OLLAMA}.")

    interpretacion = recortar_palabras(interpretacion, MAX_PALABRAS_IA)
    return f"{interpretacion} {CTA_FINAL}".strip()


def calentar_modelo() -> None:
    """Deja el modelo cargado en RAM para que la primera consulta no espere la carga."""
    if not PRE_CALENTAR:
        return
    t0 = time.monotonic()
    try:
        requests.post(
            OLLAMA_URL,
            json={
                "model": MODELO_OLLAMA,
                "prompt": "responde ok",
                "stream": False,
                "keep_alive": "30m",
                "options": {"num_predict": 1, "num_ctx": 512},
            },
            timeout=180,
        )
        print(f"[PRECALENTADO] {MODELO_OLLAMA} listo en memoria ({time.monotonic() - t0:.1f}s).")
    except Exception as exc:
        print(f"[AVISO PRECALENTAR]: {exc}")


async def hablar_avatar(texto: str, reproducir_audio: bool = True, archivo: str = ARCHIVO_AUDIO):
    comunicador = edge_tts.Communicate(texto, VOZ_AVATAR, rate="+5%", pitch="-2Hz")
    await comunicador.save(archivo)
    if not reproducir_audio:
        return

    ffplay_path = shutil.which("ffplay")
    if ffplay_path:
        proc = await asyncio.create_subprocess_exec(
            ffplay_path, "-nodisp", "-autoexit", "-loglevel", "quiet", archivo,
            stdout=asyncio.subprocess.DEVNULL,
            stderr=asyncio.subprocess.DEVNULL,
        )
        await proc.wait()
        return

    if os.name == "nt":
        proc = await asyncio.create_subprocess_shell(
            f'start /min wmplayer /close "{archivo}"'
        )
        await proc.wait()
    else:
        mpg_path = shutil.which("mpg123")
        if mpg_path:
            proc = await asyncio.create_subprocess_exec(mpg_path, "-q", archivo)
            await proc.wait()


async def momento_gracias(usuario: str, regalo: str, reproducir_audio: bool = True) -> None:
    """Saludo de regalo en pantalla y en voz alta (etapa \"gracias\" del overlay)."""
    frase = secrets.choice(FRASES_GRACIAS).format(usuario=usuario, regalo=regalo)
    print(f"[GRACIAS] {usuario} -> {regalo}: {frase}")
    escribir_estado("gracias", usuario, regalo, [], frase)
    await hablar_avatar(frase, reproducir_audio=reproducir_audio)
    try:
        registrar_gracias(usuario, regalo)
    except Exception as exc:
        print(f"[CLIPS] No se pudo guardar el clip de agradecimiento: {exc}")


async def procesar_consulta(usuario: str, pregunta: str, etiqueta: str, reproducir_audio: bool = True,
                            regalo: str | None = None):
    if regalo:
        await momento_gracias(usuario, regalo, reproducir_audio)

    pregunta = re.sub(r"\s+", " ", (pregunta or "").strip())[:200] or "Lectura general"
    tirada = sacar_3_cartas()
    tirada_texto = formatear_tirada(tirada)
    print(f"\n{'='*50}\n[EN DIRECTO] Consultante: {usuario} | Tipo: {etiqueta}")
    print(f"Pregunta: {pregunta}\n{tirada_texto}\n{'-'*50}")

    with open(ARCHIVO_OVERLAY, "w", encoding="utf-8") as f:
        f.write(f"Consulta de {usuario}:\n{pregunta}\n\n{tirada_texto}")

    ronda = escribir_estado("barajando", usuario, pregunta, tirada)

    tarea_relleno = None
    if reproducir_audio:
        frase_relleno = FRASE_RELLENO.replace("{usuario}", usuario)
        if not frase_relleno.strip().endswith((".", "!", "?")):
            frase_relleno = frase_relleno.strip() + "."
        tarea_relleno = asyncio.create_task(hablar_avatar(frase_relleno, True, ARCHIVO_RELLENO))

    respuesta = await asyncio.to_thread(generar_respuesta_brujita, usuario, pregunta, tirada)
    if tarea_relleno:
        await tarea_relleno
    print(f"[AVATAR DICE]: {respuesta}\n{'='*50}")
    escribir_estado("leyendo", usuario, pregunta, tirada, respuesta, ronda)
    await hablar_avatar(respuesta, reproducir_audio=reproducir_audio)
    escribir_estado("fin", usuario, pregunta, tirada, respuesta, ronda)

    # Brief listo para publicar el highlight (ganchos, caption, hashtags y guion).
    try:
        registrar_clip({
            "usuario": usuario,
            "pregunta": pregunta,
            "cartas": tirada,
            "lectura": respuesta.replace(CTA_FINAL, "").strip(),
        })
    except Exception as exc:
        print(f"[CLIPS] No se pudo generar el brief: {exc}")


async def procesar_cola():
    global _procesando
    _procesando = True
    cola = get_cola()
    try:
        while not cola.empty():
            _prioridad, _orden, usuario, pregunta, etiqueta, regalo = await cola.get()
            try:
                await procesar_consulta(usuario, pregunta, etiqueta, reproducir_audio=True, regalo=regalo)
            except Exception as exc:
                print(f"[ERROR CONSULTA] Falló la lectura de {usuario}: {exc}")
            finally:
                cola.task_done()
            await asyncio.sleep(1.5)
    finally:
        _procesando = False


async def encolar_consulta(prioridad: int, usuario: str, pregunta: str, etiqueta: str,
                           regalo: str | None = None) -> bool:
    global _procesando
    cola = get_cola()
    if cola.full():
        print(f"[COLA LLENA] Se omitió consulta de {usuario}.")
        return False
    await cola.put((prioridad, next(_contador_orden), usuario, pregunta, etiqueta, regalo))
    if not _procesando:
        _procesando = True
        asyncio.create_task(procesar_cola())
    return True


def _modelos_instalados() -> list:
    tags_url = OLLAMA_URL.replace("/api/generate", "/api/tags")
    r = requests.get(tags_url, timeout=5)
    r.raise_for_status()
    return [m.get("name") for m in r.json().get("models", [])]


def verificar_entorno() -> int:
    print("=== Verificación del entorno ===")
    print(f"Modelo Ollama configurado: {MODELO_OLLAMA}")
    print(f"Modo de lectura: {MODO_LECTURA} | Espera máxima de IA: {MAX_ESPERA_IA:.0f}s | Palabras máx: {MAX_PALABRAS_IA}")
    print(f"Voz Edge TTS: {VOZ_AVATAR}")
    print(f"ffplay disponible: {'SI' if shutil.which('ffplay') else 'NO (se usará wmplayer en Windows)'}")
    print(f"Cartas en mazo: {len(MAZO_COMPLETO)}")
    print(f"Comando de tirada: {COMANDO_TIRADA} | Cooldown: {COOLDOWN_SEGUNDOS}s | Cola: {MAX_COLA}")
    print(f"Usuario TikTok: {TIKTOK_USERNAME}")
    try:
        modelos = _modelos_instalados()
        print(f"Ollama activo. Modelos instalados: {modelos}")
        if MODELO_OLLAMA not in modelos:
            print(f"[ADVERTENCIA] '{MODELO_OLLAMA}' no aparece en la lista exacta de Ollama.")
            if modelos:
                print(f"            Sugerencia: usa --modelo {modelos[0]} o instala con 'ollama pull {MODELO_OLLAMA}'.")
            return 1
    except Exception as exc:
        print(f"[ERROR] No se pudo conectar con Ollama en {OLLAMA_URL}: {exc}")
        return 1
    print("=== Todo listo para operar ===")
    return 0


def benchmark_modelos() -> int:
    """Mide velocidad real en este equipo para elegir el modelo más ágil en directo."""
    try:
        modelos = _modelos_instalados()
    except Exception as exc:
        print(f"[ERROR] No se pudo conectar con Ollama: {exc}")
        return 1
    if not modelos:
        print("[ERROR] No hay modelos instalados. Ejecuta: ollama pull llama3.2:3b")
        return 1

    prompt = (
        "Brujita mística de TikTok. En 40 palabras, interpreta estas cartas para Luna: "
        "El Sol al derecho, Sota de Copas al derecho, Caballero de Copas invertida. "
        "Sin emojis ni asteriscos."
    )
    print("=== Benchmark de modelos (una pasada por modelo, 60 tokens) ===")
    resultados = []
    for modelo in modelos:
        t0 = time.monotonic()
        try:
            res = requests.post(
                OLLAMA_URL,
                json={
                    "model": modelo,
                    "prompt": prompt,
                    "stream": False,
                    "keep_alive": "5m",
                    "options": {"temperature": 0.6, "num_predict": 60, "num_ctx": 512},
                },
                timeout=600,
            )
            res.raise_for_status()
            datos = res.json()
            transcurrido = time.monotonic() - t0
            tok_s = (datos.get("eval_count") or 0) / max((datos.get("eval_duration") or 1) / 1e9, 0.001)
            resultados.append((transcurrido, modelo, tok_s, datos.get("eval_count") or 0))
            print(f"  {modelo:<20} {transcurrido:6.1f}s  {tok_s:5.1f} tok/s  ({datos.get('eval_count') or 0} tokens)")
        except Exception as exc:
            print(f"  {modelo:<20} ERROR: {exc}")

    if resultados:
        resultados.sort()
        mejor = resultados[0]
        print("-" * 60)
        print(f"Recomendado para directo en este equipo: {mejor[1]} ({mejor[0]:.1f}s)")
        print(f"Configúralo en .env -> MODELO_OLLAMA={mejor[1]}")
    return 0


def crear_cliente() -> TikTokLiveClient:
    client = TikTokLiveClient(unique_id=TIKTOK_USERNAME)

    @client.on(ConnectEvent)
    async def on_connect(event: ConnectEvent):
        print(f"[CONECTADO] Escuchando chat en vivo de {TIKTOK_USERNAME}...")
        print(f"[LISTO] Comando '{COMANDO_TIRADA} <pregunta>' | Los regalos entran con prioridad VIP.")

    @client.on(CommentEvent)
    async def on_comment(event: CommentEvent):
        texto = (event.comment or "").strip()
        if not texto.lower().startswith(COMANDO_TIRADA):
            return
        pregunta = texto[len(COMANDO_TIRADA):].strip()
        if len(pregunta) < 4:
            return
        usuario = obtener_nombre_usuario(event.user)
        ahora = time.monotonic()
        if ahora - _ultimo_uso_usuario.get(usuario, 0.0) < COOLDOWN_SEGUNDOS:
            return
        if await encolar_consulta(2, usuario, pregunta, "Chat"):
            _ultimo_uso_usuario[usuario] = ahora

    @client.on(GiftEvent)
    async def on_gift(event: GiftEvent):
        if event.gift and event.gift.streakable and event.streaking:
            return
        usuario = obtener_nombre_usuario(event.user)
        regalo = getattr(event.gift, "gift_name", "Regalo") if event.gift else "Regalo"
        await encolar_consulta(1, usuario, f"Lectura general urgente por {regalo}", "REGALO VIP", regalo)

    return client


def main():
    global MODELO_OLLAMA, VOZ_AVATAR, PRE_CALENTAR, MODO_LECTURA, _modo_actual

    parser = argparse.ArgumentParser(description="Bot de Tarot en vivo para TikTok Live")
    parser.add_argument("--check", action="store_true", help="Verifica Ollama, modelo y audio sin conectar")
    parser.add_argument("--test", action="store_true", help="Ejecuta una lectura de prueba offline")
    parser.add_argument("--bench", action="store_true", help="Mide la velocidad de cada modelo instalado")
    parser.add_argument("--modelo", help="Fuerza el modelo de Ollama (sobreescribe .env)")
    parser.add_argument("--voz", help="Fuerza la voz de Edge TTS (sobreescribe .env)")
    parser.add_argument("--modo", choices=["auto", "ia", "rapida"], help="auto: IA con respaldo | ia: solo IA | rapida: plantilla instantánea")
    parser.add_argument("--sin-precalentar", action="store_true", help="No cargar el modelo al iniciar")
    parser.add_argument("--pregunta", default="¿Qué siente por mí y qué viene en los próximos días?", help="Pregunta para --test")
    parser.add_argument("--usuario", default="LunaPrueba", help="Usuario simulado para --test")
    parser.add_argument("--no-audio", action="store_true", help="No reproducir MP3 al probar (solo generar)")
    args = parser.parse_args()

    if args.modelo:
        MODELO_OLLAMA = args.modelo
    if args.voz:
        VOZ_AVATAR = args.voz
    if args.modo:
        MODO_LECTURA = args.modo
        _modo_actual = args.modo
    if args.sin_precalentar:
        PRE_CALENTAR = False

    if args.check:
        raise SystemExit(verificar_entorno())

    if args.bench:
        raise SystemExit(benchmark_modelos())

    if args.test:
        if _modo_actual != "rapida":
            calentar_modelo()
        asyncio.run(procesar_consulta(args.usuario, args.pregunta, "PRUEBA OFFLINE", reproducir_audio=not args.no_audio))
        return

    if TIKTOK_USERNAME == "@tu_usuario_tiktok":
        print("[ADVERTENCIA] Configura TIKTOK_USERNAME en .env antes de conectar a un directo real.")
        print("            Ejecuta: python configurar.py")
    print(f"Iniciando motor de TikTok Live para {TIKTOK_USERNAME}...")
    if _modo_actual != "rapida":
        calentar_modelo()
    crear_cliente().run()


if __name__ == "__main__":
    main()
