#!/usr/bin/env python3
"""
analyze_image.py - Analiza imágenes con vision models para decisiones de diseño.

Uso:
    python analyze_image.py "ruta/imagen.png" --prompt "prompt de análisis"
    python analyze_image.py "ruta/imagen.png" --prompt "prompt de análisis"
    python analyze_image.py "ruta/imagen.png" --prompt "prompt" --backend ollama
    python analyze_image.py "ruta/imagen.png" --prompt "prompt" --backend hf --model llava-hf/llava-1.5-7b-hf

Backends:
    - ollama: usa modelo local en Ollama (llava:7b, bakllava, minicpm-v, etc.)
    - hf: usa transformers de HuggingFace (requiere GPU, primera vez descarga modelo)
"""

import argparse
import base64
import json
import os
import sys
import subprocess
from pathlib import Path
from typing import Optional, Dict, Any


def check_file(image_path: str) -> Path:
    """Valida que el archivo existe."""
    path = Path(image_path).expanduser().resolve()
    if not path.exists():
        raise FileNotFoundError(f"No existe: {path}")
    if not path.is_file():
        raise ValueError(f"No es un archivo: {path}")
    # Validar extensión
    valid_exts = {'.png', '.jpg', '.jpeg', '.webp', '.bmp', '.tiff', '.tif'}
    if path.suffix.lower() not in valid_exts:
        print(f"⚠️ Extensión no estándar: {path.suffix}", file=sys.stderr)
    return path


def encode_image_base64(image_path: Path) -> str:
    """Codifica imagen a base64 para APIs que lo requieran."""
    with open(image_path, "rb") as f:
        return base64.b64encode(f.read()).decode('utf-8')


def analyze_ollama(image_path: Path, prompt: str, model: str = "llava:7b") -> Dict[str, Any]:
    """
    Analiza imagen usando Ollama local.
    Requiere: ollama pull llava:7b (o el modelo que uses)
    """
    try:
        # Ollama CLI acepta imagen como argumento posicional al final
        cmd = ["ollama", "run", model, prompt, str(image_path)]
        
        # Timeout adaptativo según modelo
        # Modelos grandes necesitan más tiempo
        large_models = {"llava:13b", "llava:34b", "llava:7b", "bakllava", "minicpm-v"}
        timeout = 600 if any(m in model.lower() for m in large_models) else 180  # 10 min vs 3 min
        
        print(f"🔍 Analizando con Ollama ({model})...", file=sys.stderr)
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=timeout,
            encoding='utf-8',
            errors='replace'
        )
        
        if result.returncode != 0:
            return {
                "success": False,
                "error": f"Ollama error (code {result.returncode}): {result.stderr}",
                "backend": "ollama",
                "model": model
            }
        
        # Limpiar salida (quitar spinner chars si los hay)
        output = result.stdout.strip()
        # Remover caracteres de control ANSI/spinner
        import re
        output = re.sub(r'\x1b\[[0-9;]*m', '', output)  # ANSI colors
        output = re.sub(r'[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]', '', output)  # spinner chars
        output = re.sub(r'[\r\n]+', '\n', output).strip()
        
        return {
            "success": True,
            "analysis": output,
            "backend": "ollama",
            "model": model,
            "image": str(image_path)
        }
        
    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "error": "Timeout: el modelo tardó más de 3 minutos",
            "backend": "ollama",
            "model": model
        }
    except FileNotFoundError:
        return {
            "success": False,
            "error": "Ollama no encontrado en PATH. ¿Está instalado y en el PATH?",
            "backend": "ollama",
            "model": model
        }
    except Exception as e:
        return {
            "success": False,
            "error": f"Error inesperado: {type(e).__name__}: {e}",
            "backend": "ollama",
            "model": model
        }


def analyze_hf(image_path: Path, prompt: str, model_id: str = "llava-hf/llava-1.5-7b-hf") -> Dict[str, Any]:
    """
    Analiza imagen usando HuggingFace Transformers (LLaVA).
    Requiere: pip install transformers accelerate pillow torch
    Primera ejecución descarga modelo (~14GB para 7B).
    """
    try:
        import torch
        from PIL import Image
        from transformers import AutoProcessor, LlavaForConditionalGeneration
    except ImportError as e:
        return {
            "success": False,
            "error": f"Dependencias faltantes: {e}. Ejecuta: pip install transformers accelerate pillow torch",
            "backend": "hf",
            "model": model_id
        }
    
    try:
        print(f"🔍 Cargando modelo HF ({model_id})...", file=sys.stderr)
        
        # Cargar procesador y modelo
        processor = AutoProcessor.from_pretrained(model_id)
        model = LlavaForConditionalGeneration.from_pretrained(
            model_id,
            torch_dtype=torch.float16,
            device_map="auto",
            low_cpu_mem_usage=True
        )
        
        # Cargar imagen
        image = Image.open(image_path).convert("RGB")
        
        # Construir prompt para LLaVA
        full_prompt = f"USER: <image>\n{prompt}\nASSISTANT:"
        
        # Procesar
        inputs = processor(text=full_prompt, images=image, return_tensors="pt").to("cuda")
        
        print("🔍 Generando análisis...", file=sys.stderr)
        with torch.no_grad():
            output_ids = model.generate(
                **inputs,
                max_new_tokens=512,
                do_sample=False,
                temperature=0,
                pad_token_id=processor.tokenizer.eos_token_id
            )
        
        # Decodificar solo la parte nueva
        input_len = inputs["input_ids"].shape[1]
        new_tokens = output_ids[0][input_len:]
        analysis = processor.decode(new_tokens, skip_special_tokens=True).strip()
        
        return {
            "success": True,
            "analysis": analysis,
            "backend": "hf",
            "model": model_id,
            "image": str(image_path)
        }
        
    except torch.cuda.OutOfMemoryError:
        return {
            "success": False,
            "error": "OOM: GPU memory insuficiente. Prueba con modelo 4-bit o usa Ollama.",
            "backend": "hf",
            "model": model_id
        }
    except Exception as e:
        return {
            "success": False,
            "error": f"Error HF: {type(e).__name__}: {e}",
            "backend": "hf",
            "model": model_id
        }


def analyze_image(
    image_path: str,
    prompt: str,
    backend: str = "ollama",
    model: str = "llava:7b",
    output_json: bool = False,
    save_output: Optional[str] = None
) -> Dict[str, Any]:
    """
    Función principal de análisis.
    
    Args:
        image_path: Ruta a la imagen
        prompt: Prompt de análisis
        backend: "ollama" | "hf"
        model: Nombre del modelo (ej: "llava:7b", "bakllava", "llava-hf/llava-1.5-7b-hf")
        output_json: Si True, imprime resultado como JSON
        save_output: Ruta opcional para guardar resultado en archivo
    
    Returns:
        Dict con resultado del análisis
    """
    # Validar archivo
    image_path = check_file(image_path)
    
    # Prompt por defecto si no se proporciona (corto para compatibilidad CLI)
    if not prompt or not prompt.strip():
        prompt = (
            "Analiza esta imagen para decisiones de diseño: estilo, colores (hex), "
            "composición, pose, expresión, cabello, ojos, ropa, accesorios, "
            "iluminación, fondo, mood. Técnico y preciso."
        )
    
    print(f"📸 Imagen: {image_path}", file=sys.stderr)
    print(f"🎯 Prompt: {prompt[:100]}{'...' if len(prompt) > 100 else ''}", file=sys.stderr)
    print(f"⚙️ Backend: {backend} | Modelo: {model}", file=sys.stderr)
    
    # Ejecutar análisis según backend
    if backend.lower() == "ollama":
        # Para Ollama, el modelo se pasa como parámetro
        # Modelos que NO usan tag de tamaño (ya incluyen versión en nombre)
        no_tag_models = {"moondream", "bakllava", "minicpm-v", "phi3:vision", "llava-phi3"}
        ollama_model = model if (":" in model or model.lower() in no_tag_models) else f"{model}:7b"
        result = analyze_ollama(Path(image_path), prompt, ollama_model)
    elif backend.lower() in ("hf", "huggingface", "transformers"):
        result = analyze_hf(Path(image_path), prompt, model)
    else:
        result = {
            "success": False,
            "error": f"Backend desconocido: {backend}. Usa 'ollama' o 'hf'",
            "backend": backend
        }
    
    # Salida
    if output_json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        if result["success"]:
            print("\n" + "="*60)
            print("📊 ANÁLISIS")
            print("="*60)
            print(result["analysis"])
            print("="*60)
            print(f"\n✅ Backend: {result['backend']} | Modelo: {result['model']}")
        else:
            print(f"\n❌ ERROR: {result['error']}", file=sys.stderr)
    
    # Guardar en archivo si se solicita
    if save_output:
        with open(save_output, 'w', encoding='utf-8') as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        print(f"💾 Guardado en: {save_output}", file=sys.stderr)
    
    return result


def main():
    parser = argparse.ArgumentParser(
        description="Analiza imágenes con vision models para decisiones de diseño",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Ejemplos:
  python analyze_image.py "avatar.png" --prompt "Analiza estilo y colores para replicar"
  python analyze_image.py "img.png" --prompt "Analiza pose y composición" --backend ollama --model llava:7b
  python analyze_image.py "img.png" --prompt "Analiza" --backend hf --model llava-hf/llava-1.5-7b-hf
  python analyze_image.py "img.png" --prompt "Analiza" --output-json --save-output result.json

Backends:
  ollama    - Modelos locales en Ollama (rápido, privado, requiere ollama pull)
  hf        - HuggingFace Transformers (LLaVA, requiere GPU, primera vez descarga modelo)

Modelos recomendados:
  Ollama:   llava:7b, bakllava, minicpm-v, llava:13b, llava:34b
  HF:       llava-hf/llava-1.5-7b-hf, llava-hf/llava-v1.6-mistral-7b-hf
        """
    )
    
    parser.add_argument(
        "image",
        nargs="?",
        help="Ruta a la imagen a analizar (no requerido con --list-models)"
    )
    parser.add_argument(
        "-p", "--prompt",
        help="Prompt de análisis (si no se da, usa prompt por defecto para diseño)"
    )
    parser.add_argument(
        "-b", "--backend",
        choices=["ollama", "hf", "huggingface", "transformers"],
        default="ollama",
        help="Backend a usar (default: ollama)"
    )
    parser.add_argument(
        "-m", "--model",
        default="llava:7b",
        help="Modelo a usar (default: llava:7b para ollama, llava-hf/llava-1.5-7b-hf para hf)"
    )
    parser.add_argument(
        "--output-json",
        action="store_true",
        help="Imprimir resultado como JSON"
    )
    parser.add_argument(
        "-o", "--output",
        dest="save_output",
        help="Guardar resultado en archivo JSON"
    )
    parser.add_argument(
        "--list-models",
        action="store_true",
        help="Listar modelos recomendados y salir"
    )
    
    args = parser.parse_args()
    
    if args.list_models:
        print("""
Modelos recomendados por backend:

OLLAMA (local, rápido, privado):
  ollama pull llava:7b        # 4.7 GB - Equilibrio calidad/velocidad ⭐
  ollama pull llava:13b       # 8 GB - Mejor calidad
  ollama pull llava:34b       # 20 GB - Máxima calidad
  ollama pull bakllava        # 4.5 GB - Basado en Mistral
  ollama pull minicpm-v       # 4.5 GB - Fuerte en vision
  ollama pull moondream       # 1.7 GB - Rápido, básico

HUGGINGFACE (requiere GPU, primera vez descarga):
  llava-hf/llava-1.5-7b-hf           # 7B, clásico LLaVA
  llava-hf/llava-v1.6-mistral-7b-hf  # 7B, Mistral base, mejor reasoning
  llava-hf/llava-v1.6-vicuna-7b-hf   # 7B, Vicuna base
  llava-hf/llava-v1.6-34b-hf         # 34B, máxima calidad (requiere 24GB+ VRAM)
  microsoft/Phi-3.5-vision-instruct  # 4.2B, eficiente, bueno para OCR
  openbmb/MiniCPM-V-2_6              # 8B, fuerte en visión
        """)
        return 0
    
    # Validar que se proporcionó imagen
    if not args.image:
        parser.error("Se requiere el argumento 'image' (ruta a la imagen)")
    
    # Modelo por defecto según backend
    if args.model == "llava:7b" and args.backend in ("hf", "huggingface", "transformers"):
        model = "llava-hf/llava-1.5-7b-hf"
    else:
        model = args.model
    
    result = analyze_image(
        image_path=args.image,
        prompt=args.prompt,
        backend=args.backend,
        model=model,
        output_json=args.output_json,
        save_output=args.save_output
    )
    
    return 0 if result["success"] else 1


if __name__ == "__main__":
    sys.exit(main())