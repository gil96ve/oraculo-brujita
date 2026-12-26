"""E2E local de copia y sesión; no usa Worker, códigos ni servicios externos."""

import os
import sys

from playwright.sync_api import sync_playwright


BASE_URL = os.environ.get("TAROT_LOCAL_URL", "http://127.0.0.1:8000").rstrip("/")


def main() -> int:
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(permissions=["clipboard-read", "clipboard-write"])
        page = context.new_page()
        page.add_init_script("""
            if (window.speechSynthesis) {
                window.speechSynthesis.cancel = function () {};
                window.speechSynthesis.getVoices = function () { return []; };
                window.speechSynthesis.speak = function (u) {
                    setTimeout(function () { if (u.onend) u.onend(); }, 0);
                };
            }
        """)
        page.on("pageerror", lambda error: errors.append(f"pageerror: {error}"))
        page.goto(f"{BASE_URL}/index.html?demo=1", wait_until="domcontentloaded", timeout=60000)
        page.wait_for_load_state("networkidle")
        page.wait_for_selector("#btn-draw:not([hidden])", timeout=30000)
        page.evaluate("""
            () => {
                if (window.__BRUJITA__) window.__BRUJITA__.CONFIG.AUTO_RETURN_SEG = 300;
                sessionStorage.setItem('tarot_access_token', 'e2e-session-token');
            }
        """)
        page.fill("#user-question", "¿Volverá mi ex?")
        page.click("#btn-draw")
        page.wait_for_selector("#reading-actions:not([hidden])", timeout=150000)
        page.wait_for_selector("#btn-copy:not([hidden])", timeout=30000)
        cards = page.locator("#parchment-grid .parchment").count()
        if cards != 10:
            errors.append(f"la demo debe mostrar 10 cartas; encontró {cards}")
        else:
            print("OK demo gratuita muestra 10 cartas")

        saved = page.evaluate("() => localStorage.getItem('tarot_last_reading') || ''")
        session = page.evaluate("() => sessionStorage.getItem('tarot_access_token')")
        if not saved:
            errors.append("la lectura no quedó guardada para copiar")
        else:
            print(f"OK lectura guardada para copia chars={len(saved)}")
        if session is not None:
            errors.append("el token de sesión no se limpió al terminar")
        else:
            print("OK token de sesión limpiado al terminar")

        page.click("#btn-copy")
        try:
            page.wait_for_function(
                "() => document.querySelector('#btn-copy')?.textContent.includes('Copiada')",
                timeout=10000,
            )
        except Exception:
            errors.append("el botón no confirmó la copia")
        copied = page.evaluate("() => navigator.clipboard.readText()")
        normalized_saved = saved.replace("\r\n", "\n")
        normalized_copied = copied.replace("\r\n", "\n")
        if not copied or normalized_copied != normalized_saved:
            errors.append("el portapapeles no recibió la lectura guardada")
        else:
            print("OK copia coincide con la lectura guardada")

        page.click("#btn-new-reading")
        remaining = page.evaluate("() => localStorage.getItem('tarot_last_reading')")
        if remaining is not None:
            errors.append("al volver al inicio no se eliminó la última lectura")
        else:
            print("OK volver al inicio eliminó la última lectura")
        if errors:
            for error in errors:
                print(f"FAIL {error}")
        browser.close()
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
