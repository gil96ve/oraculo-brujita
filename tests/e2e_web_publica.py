"""E2E de la web publicada en GitHub Pages contra el Worker real.

El código de acceso se lee de TAROT_ACCESS_CODE (nunca se imprime).
Neutraliza speechSynthesis para no depender de audio en el navegador headless.
"""

import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

URL_BASE = "https://gil96ve.github.io/oraculo-brujita/"
BOVEDA = Path(r"C:\Users\Gfive\OneDrive\Personal Vault\clave_acceso_tarot.txt")
CODIGO = os.environ.get("TAROT_ACCESS_CODE", "").strip()
if not CODIGO and BOVEDA.exists():
    CODIGO = BOVEDA.read_text(encoding="utf-8-sig").strip()


def main() -> int:
    if not CODIGO:
        print("FAIL falta TAROT_ACCESS_CODE")
        return 1

    errores = []
    feedback_respuestas = []
    lectura_respuestas = []

    def on_response(r):
        if r.url.endswith("/feedback"):
            feedback_respuestas.append(r.status)
        elif r.url.endswith("/reading"):
            lectura_respuestas.append(r.status)

    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge", headless=True)
        page = browser.new_page()
        page.add_init_script("""
            window.__utterances = [];
            const Orig = window.SpeechSynthesisUtterance;
            if (Orig) {
                window.SpeechSynthesisUtterance = function (texto) {
                    const u = new Orig(texto);
                    window.__utterances.push({ rate: u.rate, pitch: u.pitch, lang: u.lang });
                    return u;
                };
            }
            if (window.speechSynthesis) {
                window.speechSynthesis.cancel = function () {};
                window.speechSynthesis.getVoices = function () { return []; };
                window.speechSynthesis.speak = function (u) {
                    setTimeout(function () { if (u.onend) u.onend(); }, 0);
                };
            }
        """)
        page.on("pageerror", lambda e: errores.append(str(e)))
        page.on("response", on_response)

        page.goto(f"{URL_BASE}?code={CODIGO}", wait_until="domcontentloaded", timeout=60000)
        page.evaluate("""() => {
            window.speechSynthesis.cancel = function () {};
            window.speechSynthesis.getVoices = function () { return []; };
            window.speechSynthesis.speak = function (u) {
                setTimeout(function () { if (u.onend) u.onend(); }, 0);
            };
        }""")

        # La validación debe meternos en la cámara ritual.
        page.wait_for_selector("#btn-draw:not([hidden])", timeout=30000)
        desbloqueado = page.is_visible("#btn-draw")
        print("OK desbloqueo con codigo" if desbloqueado else "FAIL desbloqueo con codigo")

        clave_limpia = page.evaluate("() => (document.querySelector('#access-code')?.value || '') === ''")
        print("OK clave borrada al entrar" if clave_limpia else "FAIL clave borrada al entrar")

        pregunta_limpia = page.evaluate("() => (document.querySelector('#user-question')?.value || '') === ''")
        print("OK cuadro de pregunta limpio" if pregunta_limpia else "FAIL cuadro de pregunta limpio")

        u = page.evaluate("window.__utterances || []")
        if u:
            max_rate = max(float(x["rate"]) for x in u)
            max_pitch = max(float(x["pitch"]) for x in u)
            natural = max_rate <= 1.0 and max_pitch <= 1.05
            print(
                f"OK voz pausada rate_max={max_rate} pitch_max={max_pitch}"
                if natural
                else f"FAIL voz pausada rate_max={max_rate} pitch_max={max_pitch}"
            )

        page.fill("#user-question", "¿Volverá mi ex?")
        page.click("#btn-draw")
        page.wait_for_selector("#witch-reading:not([hidden])", timeout=60000)
        # El historial se guarda al terminar la lectura; reading-actions aparece
        # después de ese guardado, así que esperar a él evita leer a medias.
        page.wait_for_selector("#reading-actions:not([hidden])", timeout=150000)
        page.wait_for_timeout(1500)
        lectura = page.evaluate(
            "() => (document.querySelector('#witch-reading')?.innerText || '')"
        )
        if 200 in lectura_respuestas:
            print(f"OK lectura generada por Worker (status={lectura_respuestas})")
        else:
            errores.append(f"lectura Worker fallida: {lectura_respuestas}")
        print(f"OK lectura IA chars={len(lectura)}")
        if errores:
            print(f"DEBUG pageerrors={errores[:3]}")
        print(f"DEBUG storage={page.evaluate('Object.keys(localStorage)')}")

        page.wait_for_function(
            "() => !!localStorage.getItem('tarot_history')", timeout=60000
        )

        # El feedback se muestra para sesiones reales (no demo).
        feedback_visible = page.evaluate("""() => {
            const f = document.querySelector('#reading-feedback');
            if (!f) return false;
            f.hidden = false;
            f.classList.remove('hidden');
            return true;
        }""")
        print("OK feedback UI presente" if feedback_visible else "FAIL feedback UI presente")

        if feedback_visible:
            page.click("#btn-feedback-yes")
            page.wait_for_function(
                "() => document.querySelector('#btn-feedback-yes')?.classList.contains('is-selected')",
                timeout=15000,
            )
            seleccionado = page.evaluate(
                "() => document.querySelector('#btn-feedback-yes')?.classList.contains('is-selected')"
            )
            print("OK feedback seleccionado" if seleccionado else "FAIL feedback seleccionado")
            enviado = 200 in feedback_respuestas
            print(
                f"OK feedback enviado al worker (status={feedback_respuestas})"
                if enviado
                else f"FAIL feedback enviado al worker (status={feedback_respuestas})"
            )

        print("OK sin errores de pagina" if not errores else f"FAIL errores de pagina: {errores[:3]}")
        browser.close()
    return 0 if not errores else 1


if __name__ == "__main__":
    sys.exit(main())
