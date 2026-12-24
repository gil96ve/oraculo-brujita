# Núcleo de tarot

Responsabilidad: mazo, posiciones, tiradas, prompts, memoria y humanización, sin DOM ni red.

- `tarot-engine.js`: mazo y Cruz Celta.
- `reading-engine.js`: clasificación, contexto y contratos de lectura.
- `memory-engine.js`: memoria, feedback y humanización.

Los archivos homónimos en la raíz son wrappers de compatibilidad. No duplicar lógica en `apps/` o `services/`.

## Contrato único

- `contract.json` es la fuente de verdad para mazo, spreads, posiciones, reglas y prompts.
- Cada posición tiene `prompt`: el texto que se inserta en los prompts sin copiar listas en Python, JS o Worker.
- `contract.js` es un artefacto generado. Web y Worker consumen `WEB_SYSTEM_PROMPT`; el bot Python lee el JSON directamente.

## Generación y verificación

```bash
python scripts/generate_contract.py
python scripts/generate_contract.py --check
node --test tests/contract.test.mjs
python -m unittest tests.test_contract
```

No editar `contract.js` a mano: si cambia el JSON, regenerar y ejecutar `--check`.
