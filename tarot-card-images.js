/**
 * TAROT CARD IMAGES — Imágenes originales Rider-Waite-Smith (1909)
 * 78 cartas en assets/cartas/ (dominio público, Wikimedia Commons)
 *
 * Fuente: https://en.wikipedia.org/wiki/Rider-Waite_Tarot
 * Descargadas por descargar_cartas.py
 */

// Mapeo: nombre exacto de carta (tarot-engine.js) -> archivo en assets/cartas/
const CARD_FILES = {
  // Arcanos Mayores (22)
  "0. El Loco": "0-el-loco",
  "I. El Mago": "01-el-mago",
  "II. La Sacerdotisa": "02-la-sacerdotisa",
  "III. La Emperatriz": "03-la-emperatriz",
  "IV. El Emperador": "04-el-emperador",
  "V. El Sumo Sacerdote": "05-el-sumo-sacerdote",
  "VI. Los Enamorados": "06-los-enamorados",
  "VII. El Carro": "07-el-carro",
  "VIII. La Fuerza": "08-la-fuerza",
  "IX. El Ermitaño": "09-el-ermitano",
  "X. La Rueda de la Fortuna": "10-la-rueda-de-la-fortuna",
  "XI. La Justicia": "11-la-justicia",
  "XII. El Colgado": "12-el-colgado",
  "XIII. La Muerte": "13-la-muerte",
  "XIV. La Templanza": "14-la-templanza",
  "XV. El Diablo": "15-el-diablo",
  "XVI. La Torre": "16-la-torre",
  "XVII. La Estrella": "17-la-estrella",
  "XVIII. La Luna": "18-la-luna",
  "XIX. El Sol": "19-el-sol",
  "XX. El Juicio": "20-el-juicio",
  "XXI. El Mundo": "21-el-mundo"
};

// Arcanos Menores (56) — 14 por palo
const PALOS = {
  Bastos: "bastos",
  Copas: "copas",
  Espadas: "espadas",
  Oros: "oros"
};

const NUMEROS = ["As", "Dos", "Tres", "Cuatro", "Cinco", "Seis", "Siete",
  "Ocho", "Nueve", "Diez", "Sota", "Caballero", "Reina", "Rey"];
const NUMEROS_ARCHIVO = ["01", "02", "03", "04", "05", "06", "07",
  "08", "09", "10", "11", "12", "13", "14"];

Object.entries(PALOS).forEach(([palo, slug]) => {
  NUMEROS.forEach((numero, i) => {
    CARD_FILES[`${numero} de ${palo}`] = `${slug}-${NUMEROS_ARCHIVO[i]}-${numero.toLowerCase()}`;
  });
});

/** Devuelve el HTML <img> de una carta, o "" si no se encuentra */
export function getCardImageHTML(nombreCarta) {
  const archivo = CARD_FILES[nombreCarta];
  if (!archivo) return "";
  return `<img src="assets/cartas/${archivo}.jpg" alt="${nombreCarta}" loading="eager" decoding="async" />`;
}

/** Alias usado por ui-renderer (mantiene compatibilidad) */
export function getCardImageSVG(nombreCarta) {
  return getCardImageHTML(nombreCarta);
}

/** Dorso de carta — diseño original de rosas y lirios (1909) */
export function getCardBackHTML() {
  return `<img src="assets/cartas-dorso.jpg" alt="Dorso de la carta: rosas y lirios" loading="eager" />`;
}

export function getCardBackSVG() {
  return getCardBackHTML();
}

export { CARD_FILES };
