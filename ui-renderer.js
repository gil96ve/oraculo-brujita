/**
 * UI RENDERER — Renderizado de componentes visuales (pergaminos, typewriter, avatar)
 * Sin lógica de negocio, solo DOM y animaciones
 */

import { Storage } from "./storage.js";

// ============================================================
// SVG ICONS (inline, sin archivos externos)
// ============================================================

const ICONS = {
  sigil: `<svg class="benefit-sigil" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>`,
  chevron: `<svg class="ai-config-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`,
  witchSigil: `<svg class="reading-sigil" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2v20M2 12h20"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
  cross: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  spark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><polygon points="12 2 15 9 22 9 17 14 19 21 12 17 5 21 7 14 2 9 9 9"/></svg>`
};

// ============================================================
// AVATAR SVG ANIMADO (respiración + parpadeo)
// ============================================================

function createAvatarSVG() {
  return `
<svg class="avatar-breath" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="La Brujita del Oráculo">
  <defs>
    <!-- Gradiente piel -->
    <linearGradient id="skinGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#E8D5A3"/>
      <stop offset="100%" stop-color="#C9A84C"/>
    </linearGradient>
    <!-- Gradiente ojos -->
    <radialGradient id="eyeGrad" cx="50%" cy="30%" r="60%">
      <stop offset="0%" stop-color="#D47A9E"/>
      <stop offset="100%" stop-color="#B85A82"/>
    </radialGradient>
    <!-- Gradiente labios -->
    <linearGradient id="lipGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#D47A9E"/>
      <stop offset="100%" stop-color="#8B2D3E"/>
    </linearGradient>
    <!-- Brillo sutil -->
    <radialGradient id="glowGrad" cx="50%" cy="30%" r="80%">
      <stop offset="0%" stop-color="rgba(212,122,158,0.15)"/>
      <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
    </radialGradient>
  </defs>

  <!-- Aura de fondo -->
  <ellipse cx="100" cy="110" rx="85" ry="75" fill="url(#glowGrad)"/>

  <!-- Cabello (formas orgánicas) -->
  <path d="M30 80 Q20 60 40 40 Q60 20 100 15 Q140 20 160 40 Q180 60 170 80 Q180 120 140 140 Q100 160 60 140 Q20 120 30 80" fill="#1A0E1E"/>
  <path d="M45 85 Q35 65 55 45 Q75 25 100 20 Q125 25 145 45 Q165 65 155 85 Q150 110 100 130 Q50 110 45 85" fill="#24142A"/>

  <!-- Rostro base -->
  <ellipse cx="100" cy="110" rx="55" ry="65" fill="url(#skinGrad)"/>

  <!-- Sombras faciales sutiles -->
  <path d="M60 110 Q70 130 100 135 Q130 130 140 110" fill="rgba(201,168,76,0.08)"/>

  <!-- OJOS (con parpadeo animado) -->
  <!-- Ojo izquierdo -->
  <g class="avatar-eye" transform="translate(65, 95)">
    <ellipse cx="0" cy="0" rx="18" ry="14" fill="white"/>
    <ellipse cx="2" cy="-2" rx="9" ry="11" fill="url(#eyeGrad)"/>
    <ellipse cx="4" cy="0" rx="4" ry="4" fill="#0A060C"/>
    <ellipse cx="6" cy="-3" rx="1.5" ry="1.5" fill="rgba(255,255,255,0.8)"/>
  </g>

  <!-- Ojo derecho -->
  <g class="avatar-eye" transform="translate(135, 95)">
    <ellipse cx="0" cy="0" rx="18" ry="14" fill="white"/>
    <ellipse cx="2" cy="-2" rx="9" ry="11" fill="url(#eyeGrad)"/>
    <ellipse cx="4" cy="0" rx="4" ry="4" fill="#0A060C"/>
    <ellipse cx="6" cy="-3" rx="1.5" ry="1.5" fill="rgba(255,255,255,0.8)"/>
  </g>

  <!-- Cejas sutiles -->
  <path d="M55 75 Q65 70 75 75" stroke="#2A1A30" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <path d="M145 75 Q135 70 125 75" stroke="#2A1A30" stroke-width="1.5" fill="none" stroke-linecap="round"/>

  <!-- Nariz sugerida -->
  <path d="M100 105 Q103 115 100 118" stroke="rgba(201,168,76,0.3)" stroke-width="1" fill="none"/>

  <!-- Labios -->
  <path d="M85 135 Q100 142 115 135 Q115 140 100 144 Q85 140 85 135" fill="url(#lipGrad)" opacity="0.9"/>

  <!-- Joyas: pendiente izquierdo -->
  <circle cx="38" cy="125" r="4" fill="#C9A84C" opacity="0.8"/>
  <circle cx="38" cy="125" r="2" fill="#F5E6A0"/>

  <!-- Joyas: pendiente derecho -->
  <circle cx="162" cy="125" r="4" fill="#D47A9E" opacity="0.8"/>
  <circle cx="162" cy="125" r="2" fill="#F5E6A0"/>

  <!-- Choker / gargantilla -->
  <path d="M55 155 Q100 165 145 155" stroke="#C9A84C" stroke-width="2" fill="none" opacity="0.6"/>

  <!-- Partículas flotantes sutiles (decoración) -->
  <circle cx="30" cy="40" r="1.5" fill="#C9A84C" opacity="0.4">
    <animate attributeName="cy" values="40;35;40" dur="4s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0.4;0.1;0.4" dur="4s" repeatCount="indefinite"/>
  </circle>
  <circle cx="170" cy="45" r="1" fill="#D47A9E" opacity="0.4">
    <animate attributeName="cy" values="45;40;45" dur="3.5s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0.4;0.1;0.4" dur="3.5s" repeatCount="indefinite"/>
  </circle>
  <circle cx="25" cy="140" r="1" fill="#C9A84C" opacity="0.3">
    <animate attributeName="cx" values="25;28;25" dur="5s" repeatCount="indefinite"/>
  </circle>
  <circle cx="175" cy="150" r="1.5" fill="#D47A9E" opacity="0.3">
    <animate attributeName="cx" values="175;172;175" dur="4.5s" repeatCount="indefinite"/>
  </circle>
</svg>`.trim();
}

// ============================================================
// RENDER: Avatar
// ============================================================

export function renderAvatar(container) {
  // Sin avatar humano: sello del oráculo (luna + carta), el foco va en las cartas.
  container.innerHTML = `
    <div class="avatar-frame avatar-frame--sello">
      <img
        src="assets/sello-oraculo.svg"
        alt="Sello del Oráculo"
        class="avatar-emblem"
        loading="eager"
        decoding="async"
      />
    </div>
  `.trim();
}

// ============================================================
// RENDER: Pergamino (carta individual)
// ============================================================

export function renderParchment(carta, index, delayMultiplier = 1) {
  const orientClass = carta.invertida ? "reversed" : "upright";
  const orientLabel = carta.invertida ? "INVERTIDA" : "AL DERECHO";
  const orientIcon = carta.invertida ? "⟳" : "✦";

  return `
<article class="parchment ${carta.invertida ? "reversed" : ""}" style="--delay: ${index * delayMultiplier};" data-carta="${carta.nombre}">
  <div class="parchment-position">${carta.posicion}</div>
  <h3 class="parchment-name">${carta.nombre}</h3>
  <span class="parchment-orient ${orientClass}">
    <span aria-hidden="true">${orientIcon}</span>
    <span>${orientLabel}</span>
  </span>
  <p class="parchment-meaning">${escapeHtml(carta.significado)}</p>
</article>`.trim();
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ============================================================
// RENDER: Grid completo de 10 pergaminos
// ============================================================

export function renderParchmentGrid(tirada, container) {
  container.innerHTML = tirada.map((c, i) => renderParchment(c, i, 1)).join("");

  // Staggered reveal ya está en CSS via --delay
  // Pero forzamos repaint para navegadores que no respetan animation-delay en grid
  requestAnimationFrame(() => {
    container.querySelectorAll(".parchment").forEach((el, i) => {
      el.style.animationDelay = `${i * 100}ms`;
    });
  });
}

// ============================================================
// TYPEWRITER EFFECT para lectura de la Brujita
// ============================================================

export function typewriterEffect(element, text, options = {}) {
  const {
    speed = 18, // ms por caracter
    onComplete = null,
    className = "typewriter"
  } = options;

  return new Promise((resolve) => {
    element.classList.add(className);
    element.textContent = "";
    let i = 0;

    function type() {
      if (i < text.length) {
        // Manejar saltos de línea
        if (text[i] === "\n") {
          element.textContent += "\n";
        } else {
          element.textContent += text[i];
        }
        i++;
        // Scroll suave si hay contenedor con scroll
        element.scrollTop = element.scrollHeight;
        setTimeout(type, speed + Math.random() * 10); // variación humana
      } else {
        element.classList.remove(className);
        element.style.borderRight = "none";
        if (onComplete) onComplete();
        resolve();
      }
    }

    type();
  });
}

// Versión que respeta párrafos y estructura (markdown simple)
export function typewriterStructured(element, htmlContent, options = {}) {
  const { speed = 12, onComplete = null } = options;

  // Parsear HTML simple a nodos de texto
  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = htmlContent;
  const textNodes = [];

  function extractTextNodes(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      textNodes.push({ node, text: node.textContent });
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      // Preservar estructura: crear elemento vacío y llenarlo
      const clone = node.cloneNode(false);
      node.parentNode.replaceChild(clone, node);
      extractTextNodes(clone); // recursivo con el clon vacío... no, mejor estrategia:
    }
  }
  // Estrategia mejor: typewriter por bloques (párrafos, headers, listas)
  const blocks = [];
  const walker = document.createTreeWalker(tempDiv, NodeFilter.SHOW_TEXT, null, false);
  let node;
  while (node = walker.nextNode()) {
    if (node.textContent.trim()) {
      blocks.push({
        parent: node.parentElement,
        text: node.textContent,
        isHeader: node.parentElement.tagName.match(/^H[1-4]$/),
        isListItem: node.parentElement.tagName === "LI"
      });
    }
  }

  // Reconstruir DOM limpio
  element.innerHTML = "";
  let blockIndex = 0;

  function typeBlock() {
    if (blockIndex >= blocks.length) {
      element.classList.remove("typewriter");
      if (onComplete) onComplete();
      return;
    }

    const block = blocks[blockIndex];
    const container = document.createElement(block.isHeader ? "h4" : block.isListItem ? "li" : "p");
    if (block.isHeader) container.style.color = "var(--color-gold-pale)";
    if (block.isListItem) container.style.marginLeft = "1.5rem";

    // Copiar estilos del parent original
    const origStyle = window.getComputedStyle(block.parent);
    container.style.fontFamily = origStyle.fontFamily;
    container.style.fontSize = origStyle.fontSize;
    container.style.lineHeight = origStyle.lineHeight;
    container.style.color = block.isHeader ? "var(--color-gold-pale)" : "var(--color-mirror-silver)";

    element.appendChild(container);
    element.classList.add("typewriter");

    let charIndex = 0;
    const text = block.text;

    function typeChar() {
      if (charIndex < text.length) {
        container.textContent += text[charIndex];
        charIndex++;
        setTimeout(typeChar, speed + Math.random() * 8);
      } else {
        element.classList.remove("typewriter");
        blockIndex++;
        setTimeout(typeBlock, block.isHeader ? 300 : 150);
      }
    }

    typeChar();
  }

  typeBlock();
}

// ============================================================
// RENDER: Lectura completa (con typewriter)
// ============================================================

export async function renderWitchReading(readingText, container, options = {}) {
  // Parsear markdown simple a HTML
  const html = simpleMarkdownToHtml(readingText);

  // Mostrar contenedor
  container.classList.remove("hidden");
  container.innerHTML = `
    <div class="reading-header">
      ${ICONS.witchSigil}
      <h4 class="reading-title">LECTURA DE LA BRUJITA</h4>
    </div>
    <div class="reading-content" id="reading-content-target"></div>
  `.trim();

  const contentEl = container.querySelector("#reading-content-target");
  contentEl.innerHTML = html;

  // Typewriter estructurado
  await typewriterStructured(contentEl, html, {
    speed: options.speed || 10,
    onComplete: options.onComplete
  });
}

// ============================================================
// MARKDOWN SIMPLE → HTML (solo lo que usa la Brujita)
// ============================================================

function simpleMarkdownToHtml(text) {
  const lines = text.split("\n");
  let html = "";
  let inList = false;

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) {
      if (inList) { html += "</ul>"; inList = false; }
      continue;
    }

    // Headers ###
    if (/^###\s+/.test(trimmed)) {
      if (inList) { html += "</ul>"; inList = false; }
      html += `<h4>${escapeHtml(trimmed.replace(/^###\s+/, ""))}</h4>`;
      continue;
    }

    // List items - * o -
    if (/^[-*•]\s+/.test(trimmed)) {
      if (!inList) { html += "<ul>"; inList = true; }
      html += `<li>${escapeHtml(trimmed.replace(/^[-*•]\s+/, "")).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>")}</li>`;
      continue;
    }

    // Paragraph
    if (inList) { html += "</ul>"; inList = false; }
    const formatted = escapeHtml(trimmed)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>");
    html += `<p>${formatted}</p>`;
  }

  if (inList) html += "</ul>";
  return html;
}

// ============================================================
// ESTADOS DE UI (feedback visual)
// ============================================================

export function setInputState(input, state) {
  // state: "idle" | "valid" | "invalid" | "loading"
  input.classList.remove("valid", "invalid", "loading");
  if (state !== "idle") input.classList.add(state);
}

export function showStatus(element, message, type) {
  // type: "success" | "error" | "info"
  element.className = `code-status ${type}`;
  element.innerHTML = type === "success"
    ? `${ICONS.check}<span>${escapeHtml(message)}</span>`
    : type === "error"
    ? `${ICONS.cross}<span>${escapeHtml(message)}</span>`
    : `<span>${escapeHtml(message)}</span>`;
}

export function setButtonLoading(button, loading, loadingText = "⏳ Canalizando...") {
  if (loading) {
    button.dataset.originalText = button.textContent;
    button.disabled = true;
    button.textContent = loadingText;
  } else {
    button.disabled = false;
    button.textContent = button.dataset.originalText || button.textContent;
  }
}

// ============================================================
// TOAST / NOTIFICACIONES SUTILES
// ============================================================

let toastContainer = null;

function ensureToastContainer() {
  if (!toastContainer) {
    toastContainer = document.createElement("div");
    toastContainer.id = "toast-container";
    toastContainer.style.cssText = `
      position: fixed;
      bottom: var(--space-xl);
      right: var(--space-xl);
      z-index: var(--z-toast);
      display: flex;
      flex-direction: column;
      gap: var(--space-sm);
      pointer-events: none;
    `;
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
}

export function showToast(message, type = "info", duration = 3000) {
  const container = ensureToastContainer();
  const toast = document.createElement("div");
  const bg = type === "error" ? "rgba(139,45,62,0.95)"
    : type === "success" ? "rgba(201,168,76,0.95)"
    : "rgba(20,14,26,0.95)";
  const border = type === "error" ? "var(--color-wine-red)"
    : type === "success" ? "var(--color-gold-old)"
    : "var(--color-border)";

  toast.style.cssText = `
    background: ${bg};
    border: 1px solid ${border};
    border-radius: var(--radius-md);
    padding: var(--space-sm) var(--space-md);
    color: ${type === "error" ? "#fff" : type === "success" ? "var(--color-abyss)" : "var(--color-mirror-silver)"};
    font-size: var(--text-sm);
    box-shadow: var(--shadow-deep);
    transform: translateX(120%);
    opacity: 0;
    transition: all var(--motion-base);
    pointer-events: auto;
    max-width: 300px;
  `;
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.style.transform = "translateX(0)";
    toast.style.opacity = "1";
  });

  setTimeout(() => {
    toast.style.transform = "translateX(120%)";
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ============================================================
// EXPORTS
// ============================================================

export { ICONS, createAvatarSVG };