/**
 * TAROT CARD IMAGES — SVG representaciones visuales de las 78 cartas del tarot
 * Diseño ritualístico consistente con el diseño del oráculo
 * Sin imágenes externas: todo SVG inline generado por código
 */

// Paleta de colores ritualística
const COLORS = {
  abyss: "#0A060C",
  surface: "#140E1A",
  gold: "#C9A84C",
  goldPale: "#E8D5A3",
  rose: "#D47A9E",
  silver: "#B8B3C7",
  wine: "#8B2D3E",
  deepPurple: "#1A0E24",
  candle: "#F5E6A0"
};

// Colores por palo de Arcanos Menores
const SUIT_COLORS = {
  Bastos: "#D47A9E",    // Rosa bruja - Fuego
  Copas: "#8B9DC3",     // Plata azulada - Agua
  Espadas: "#C9A84C",   // Oro viejo - Aire
  Oros: "#C9A84C"       // Oro viejo - Tierra
};

// Símbolos por palo (SVG inline)
const SUIT_SYMBOLS = {
  Bastos: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 12v76" stroke="#C9A84C" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M40 20c0-7 20-7 20 0s-20 7-20 0Z" fill="#C9A84C"/><path d="M42 40h16M42 58h16" stroke="#C9A84C" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M36 88h28" stroke="#C9A84C" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`,
  Copas: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M26 24h48c0 22-9 34-24 34S26 46 26 24Z" fill="none" stroke="#8B9DC3" stroke-width="4"/><path d="M50 58v18" stroke="#8B9DC3" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M36 86h28" stroke="#8B9DC3" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M50 18v6" stroke="#8B9DC3" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`,
  Espadas: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 10v56" stroke="#C9A84C" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M38 22l12-12 12 12" stroke="#C9A84C" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M32 66h36" stroke="#C9A84C" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M50 66v14" stroke="#C9A84C" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M42 90h16" stroke="#C9A84C" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`,
  Oros: `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="26" fill="none" stroke="#C9A84C" stroke-width="4"/><circle cx="50" cy="50" r="18" fill="none" stroke="#C9A84C" stroke-width="2"/><path d="M50 32l5 13 13 5-13 5-5 13-5-13-13-5 13-5Z" fill="#C9A84C"/></svg>`
};

// ============================================================
// SVG DE CADA CARTA INDIVIDUAL (78 cartas)
// ============================================================

function cartaMayorSVG(numero, nombre, tipo) {
  return `
<svg viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="cardGrad${numero}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1A0E24"/>
      <stop offset="50%" stop-color="#2A1438"/>
      <stop offset="100%" stop-color="#1A0E24"/>
    </linearGradient>
    <filter id="glow${numero}" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>
  <!-- Fondo de carta -->
  <rect width="100" height="100" rx="12" fill="url(#cardGrad${numero})" stroke="${COLORS.gold}" stroke-width="2"/>
  <!-- Borde dorado interno -->
  <rect x="6" y="6" width="88" height="88" rx="8" fill="none" stroke="${COLORS.goldPale}" stroke-width="1" opacity="0.3"/>
  <!-- Símbolo del Arcano Mayor (estilo simplificado) -->
  <g transform="translate(50, 45)">
    <circle cx="0" cy="0" r="18" fill="none" stroke="${COLORS.gold}" stroke-width="2"/>
    <text x="0" y="4" font-family="Cinzel, serif" font-size="20" fill="${COLORS.goldPale}" text-anchor="middle" font-weight="bold">${numero}</text>
  </g>
  <!-- Nombre de la carta -->
  <text x="50" y="85" font-family="Cinzel, serif" font-size="9" fill="${COLORS.goldPale}" text-anchor="middle" letter-spacing="0.5">${nombre}</text>
</svg>`;
}

function cartaMenorSVG(numero, palo, tipo) {
  const color = SUIT_COLORS[palo] || COLORS.gold;
  const symbol = SUIT_SYMBOLS[palo] || SUIT_SYMBOLS.Oros;
  return `
<svg viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="cardGradMenor${numero}${palo}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1A0E24"/>
      <stop offset="50%" stop-color="#241428"/>
      <stop offset="100%" stop-color="#1A0E24"/>
    </linearGradient>
  </defs>
  <!-- Fondo de carta -->
  <rect width="100" height="100" rx="12" fill="url(#cardGradMenor${numero}${palo})" stroke="${color}" stroke-width="2"/>
  <!-- Borde interno -->
  <rect x="6" y="6" width="88" height="88" rx="8" fill="none" stroke="${COLORS.goldPale}" stroke-width="1" opacity="0.3"/>
  <!-- Símbolo del palo centrado -->
  <g transform="translate(50, 38) scale(0.6)">${symbol}</g>
  <!-- Número y palo -->
  <text x="50" y="78" font-family="Cinzel, serif" font-size="10" fill="${COLORS.goldPale}" text-anchor="middle" font-weight="bold">${numero}</text>
  <text x="50" y="90" font-family="DM Sans, sans-serif" font-size="7" fill="${COLORS.silver}" text-anchor="middle">${palo}</text>
</svg>`;
}

// ============================================================
// MAPA DE IMAGENES: nombre de carta -> SVG
// ============================================================

const CARD_IMAGES = {};

// Arcanos Mayores (22)
const MAYORES_DATA = [
  ["0", "El Loco"], ["I", "El Mago"], ["II", "La Sacerdotisa"], ["III", "La Emperatriz"],
  ["IV", "El Emperador"], ["V", "El Sumo Sacerdote"], ["VI", "Los Enamorados"], ["VII", "El Carro"],
  ["VIII", "La Fuerza"], ["IX", "El Ermitaño"], ["X", "La Rueda de la Fortuna"], ["XI", "La Justicia"],
  ["XII", "El Colgado"], ["XIII", "La Muerte"], ["XIV", "La Templanza"], ["XV", "El Diablo"],
  ["XVI", "La Torre"], ["XVII", "La Estrella"], ["XVIII", "La Luna"], ["XIX", "El Sol"],
  ["XX", "El Juicio"], ["XXI", "El Mundo"]
];

MAYORES_DATA.forEach(([numero, nombre]) => {
  CARD_IMAGES[numero + ". " + nombre] = cartaMayorSVG(numero, nombre, "mayor");
});

// Arcanos Menores (56)
const PALOS = ["Bastos", "Copas", "Espadas", "Oros"];
const NUMEROS_MENORES = ["As", "Dos", "Tres", "Cuatro", "Cinco", "Seis", "Siete", "Ocho", "Nueve", "Diez", "Sota", "Caballero", "Reina", "Rey"];

PALOS.forEach(palo => {
  NUMEROS_MENORES.forEach(numero => {
    const nombre = numero + " de " + palo;
    CARD_IMAGES[nombre] = cartaMenorSVG(numero, palo, "menor");
  }
);
});

// ============================================================
// FUNCIONES PÚBLICAS
// ============================================================

/**
 * Obtiene el SVG de una carta por su nombre completo
 * @param {string} nombreCarta - Ej: "I. El Mago" o "As de Bastos"
 * @returns {string} SVG string
 */
export function getCardImageSVG(nombreCarta) {
  return CARD_IMAGES[nombreCarta] || null;
}

/**
 * Obtiene el SVG del dorso de la carta
 * @returns {string} SVG string
 */
export function getCardBackSVG() {
  return `
<svg viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="backGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2A1438"/>
      <stop offset="50%" stop-color="#1A0E24"/>
      <stop offset="100%" stop-color="#0A060C"/>
    </linearGradient>
    <filter id="moonGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="4" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>
  <rect width="100" height="100" rx="12" fill="url(#backGrad)" stroke="${COLORS.gold}" stroke-width="2"/>
  <rect x="6" y="6" width="88" height="88" rx="8" fill="none" stroke="${COLORS.goldPale}" stroke-width="1" opacity="0.2"/>
  <circle cx="50" cy="40" r="20" fill="none" stroke="${COLORS.gold}" stroke-width="2" filter="url(#moonGlow)" opacity="0.8"/>
  <circle cx="50" cy="40" r="14" fill="none" stroke="${COLORS.goldPale}" stroke-width="1" opacity="0.4"/>
  <path d="M30 60 Q50 80 70 60" fill="none" stroke="${COLORS.gold}" stroke-width="2" stroke-linecap="round"/>
  <path d="M40 70 Q50 75 60 70" fill="none" stroke="${COLORS.goldPale}" stroke-width="1" stroke-linecap="round" opacity="0.5"/>
</svg>`;
}

// Exportar para uso en otros módulos
export { CARD_IMAGES, COLORS, SUIT_COLORS, SUIT_SYMBOLS };
