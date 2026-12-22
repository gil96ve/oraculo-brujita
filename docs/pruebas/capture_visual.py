import json
from pathlib import Path

from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parent
URL = "http://127.0.0.1:8877/overlay_live.html?estado=docs/pruebas/overlay_state.json&fondo=1"

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    try:
        page = browser.new_page(viewport={"width": 1080, "height": 1920})
        page.emulate_media(reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(URL, wait_until="networkidle", timeout=30000)
        page.wait_for_selector("body[data-etapa='fin']", timeout=15000)
        page.wait_for_timeout(500)
        result = page.evaluate(
            """() => ({
                etapa: document.body.dataset.etapa,
                reveladas: document.querySelectorAll('.slot.revelada').length,
                pregunta: document.querySelector('#pregunta')?.textContent || '',
                texto: document.querySelector('#voz-texto')?.textContent || '',
                cta: document.querySelector('#cta-texto')?.textContent || ''
            })"""
        )
        result["errores_js"] = errors
        print("VISUAL_DOM=" + json.dumps(result, ensure_ascii=False))
        assert result["etapa"] == "fin"
        assert result["reveladas"] == 3
        assert result["texto"]
        assert not errors
        page.screenshot(path=str(OUT / "visual_bot.png"), full_page=True)
        print(f"CAPTURA={OUT / 'visual_bot.png'}")
    finally:
        browser.close()
