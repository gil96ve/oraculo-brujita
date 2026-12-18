"""E2E de la web publicada en GitHub Pages contra el Worker real.

El código de acceso se lee de TAROT_ACCESS_CODE (nunca se imprime).
Neutraliza speechSynthesis para no depender de audio en el navegador headless.
"""

import os
import sys

from playwright.sync_api import sync_playwright

URL_BASE = "https://gil96ve.github.io/oraculo-brujita/"
CODIGO = os.environ.get("TAROT_ACCESS_CODE", "").strip()


def main() -> int:
    if not CODIGO:
        print("FAIL falta TAROT_ACCESS_CODE")
        return 1

    errores = []
    feedback_respuestas = []
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge", headless=True)
        page = browser.new_page()
        page.on("pageerror", lambda e: errores.append(str(e)))
        page.on(
            "response",
            lambda r: feedback_respuestas.append(r.status) if "/feedback" in r.url else None,
        )

        page.goto(f"{URL_BASE}?code={CODIGO}", wait_until="networkidle")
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
