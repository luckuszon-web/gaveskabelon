// Stregtegninger til passets fire stempler. Tegnet i 24 × 24 og farves med currentColor.
// Et stempel gemmes som "" (skabelonens symbol), "m:<id>" (motiv) eller "i:<billed-id>" (uploadet foto).
const P = (d) => `<path d="${d}"/>`;
const C = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const E = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;

export const MOTIFS = {
  plane: ["Fly", P("M21 15.5l-8-4.5V5a1.5 1.5 0 0 0-3 0v6L2 15.5V17l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-4.5l8 2.5z")],
  tower: ["Tårn", P("M12 2v3M9 22l2-12h2l2 12M7.5 22h9M10 10h4M9.4 15.5h5.2M11 5h2l.5 5h-3z")],
  castle: ["Borg", P("M3 21h18M5 21V9h3v2h2V9h4v2h2V9h3v12M10 21v-4a2 2 0 0 1 4 0v4M5 9V5h3v4M16 9V5h3v4")],
  bridge: ["Bro", P("M2 18h20M4 18V8M20 18V8M2 8h20M4 8c4 0 8 4 8 10M20 8c-4 0-8 4-8 10")],
  tram: ["Sporvogn", P("M6 5h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM4 11h16M8 18l-2 3M16 18l2 3M9 2l3 3 3-3") + C(8, 14.5, 0.6) + C(16, 14.5, 0.6)],
  boat: ["Båd", P("M3 17l2 4h14l2-4zM12 3v14M12 4l6 10h-6M11 6l-5 8h5")],
  palm: ["Palme", P("M12 22c0-6 1-10 3-13M15 9c-2-3-6-3-8-1M15 9c3-2 6-1 7 1M15 9c1-3 4-4 6-3M15 9c-3-1-6 1-7 4M7 22h11")],
  mountain: ["Bjerg", P("M2 20l7-12 4 7 3-4 6 9zM7.3 11l1.7 1.5L10.6 11")],
  camera: ["Kamera", P("M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z") + C(12, 13, 4)],
  sun: ["Sol", C(12, 12, 4) + P("M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8")],
  wine: ["Vin", P("M8 3h8l-.5 5a3.5 3.5 0 0 1-7 0zM12 11.5V20M8.5 21h7")],
  food: ["Mad", P("M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1-3 4-3 8h3v10")],
  coffee: ["Kaffe", P("M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3c-1 1 1 2 0 3M12 3c-1 1 1 2 0 3")],
  pin: ["Sted", P("M12 22s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z") + C(12, 10, 2.5)],
  suitcase: ["Kuffert", P("M6 7h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M9 11v5M15 11v5")],
  note: ["Musik", P("M9 18V5l11-2v13") + C(6, 18, 3) + C(17, 16, 3)],
  mic: ["Mikrofon", P("M12 2a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3zM5 10a7 7 0 0 0 14 0M12 17v4M8 21h8")],
  ticket: ["Billet", P("M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v2M14 11v2M14 15v2")],
  masks: ["Teater", P("M3 4h8v6a4 4 0 0 1-8 0zM5.5 7h.01M8.5 7h.01M5.5 10.5a2 2 0 0 0 3 0M13 9h8v6a4 4 0 0 1-8 0zM15.5 12h.01M18.5 12h.01M15.5 16a2 2 0 0 1 3 0")],
  star: ["Stjerne", P("M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z")],
  cocktail: ["Drink", P("M4 4h16l-8 9zM12 13v8M8 21h8M15 4l3-2")],
  fireworks: ["Fyrværkeri", P("M12 12V3M12 12l6.4-6.4M12 12h9M12 12l6.4 6.4M12 12v9M12 12l-6.4 6.4M12 12H3M12 12L5.6 5.6")],
  trophy: ["Pokal", P("M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4l1 4H9z")],
  heart: ["Hjerte", P("M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z")],
  film: ["Film", P("M4 9h16v11H4zM4 9l1.5-5h14L18 9M9 4L7.5 9M14 4l-1.5 5")],
  balloon: ["Ballon", P("M12 3a5 6 0 0 1 5 6c0 3.5-2.5 6-5 6s-5-2.5-5-6a5 6 0 0 1 5-6zM11 15h2l-1 2zM12 17c0 2-2 2-2 4")],
  lotus: ["Lotus", P("M12 20c-4 0-8-2-9-5 3-1 6 0 9 2 3-2 6-3 9-2-1 3-5 5-9 5zM12 17c-2-2-3-5-2-9 1 0 2 1 2 1s1-1 2-1c1 4 0 7-2 9z")],
  leaf: ["Blad", P("M5 19C5 10 11 5 20 5c0 9-5 15-14 15zM5 19l8-8")],
  drop: ["Dråbe", P("M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z")],
  candle: ["Lys", P("M9 10h6v11H9zM12 10V7.5M12 3c1.5 1.5 1 3 0 4-1-1-1.5-2.5 0-4z")],
  stones: ["Sten", E(12, 18, 7, 2.6) + E(12, 13.4, 5, 2) + E(12, 9.4, 3.4, 1.6)],
  tea: ["Te", P("M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 11h1.5a2 2 0 0 1 0 4H16M3 21h16M11 3v4")],
  wave: ["Bølger", P("M2 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0")],
  flower: ["Blomst", C(12, 12, 2) + P("M12 10a3 3 0 1 1 0-6 3 3 0 1 1 0 6zM12 14a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM10 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0zM14 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0z")],
  bath: ["Bad", P("M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM5 12V5a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2")],
  moon: ["Måne", P("M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z")],
  steam: ["Sauna", P("M8 4c-1.5 2 1.5 3 0 5M12 4c-1.5 2 1.5 3 0 5M16 4c-1.5 2 1.5 3 0 5M4 13h16v7H4zM4 16.5h16")],
};

// Rækkefølgen i vælgeren: skabelonens egne motiver først.
export const MOTIF_SETS = {
  fly: ["plane", "tower", "castle", "bridge", "tram", "boat", "palm", "mountain", "camera", "sun", "wine", "food", "coffee", "pin", "suitcase", "heart"],
  oplevelse: ["note", "mic", "ticket", "masks", "star", "cocktail", "fireworks", "trophy", "heart", "film", "balloon", "food", "wine", "camera", "sun", "pin"],
  spa: ["lotus", "leaf", "drop", "candle", "stones", "tea", "wave", "flower", "bath", "moon", "steam", "sun", "heart", "star", "wine", "food"],
};

export const motifSvg = (id, cls = "motif") =>
  MOTIFS[id] ? `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MOTIFS[id][1]}</svg>` : "";

// Rens et stempelvalg fra data, der kan komme udefra.
export function cleanStamp(v) {
  const s = String(v || "");
  if (/^m:[a-z]+$/.test(s) && MOTIFS[s.slice(2)]) return s;
  if (/^i:[a-z0-9]{16}$/.test(s)) return s;
  return "";
}
