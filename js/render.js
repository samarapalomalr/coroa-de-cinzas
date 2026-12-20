// Desenho: sprites a partir do texto de art.js (com troca de cores e espelho)
// e as peças do cenário, geradas por código com ruído de semente fixa.

import { ART } from "./art.js";

export const TILE = 16;
export const W = 320, H = 180;

const cache = new Map();
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

/** Canvas de um sprite. swap troca letras da paleta (ex.: {h: "g"} deixa o cabelo cinza). */
export function sprite(name, { swap = null, flip = false, tint = null } = {}) {
  const key = `${name}|${swap ? JSON.stringify(swap) : ""}|${flip}|${tint || ""}`;
  if (cache.has(key)) return cache.get(key);
  const rows = ART.sprites[name];
  const w = rows[0].length, h = rows.length;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let ch = rows[y][flip ? w - 1 - x : x];
      if (ch === ".") continue;
      if (swap && swap[ch]) ch = swap[ch];
      let [r, g, b] = hex(tint && ch !== "k" ? tint : ART.palette[ch]);
      const i = (y * w + x) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  cache.set(key, c);
  return c;
}

// aparência dos personagens: a base do herói com outras cores
export const LOOKS = {
  hero: {},
  elder: { h: "g", H: "G", b: "p", B: "P", y: "w" },
  merchant: { h: "l", H: "L", b: "o", B: "O", y: "y" },
  healer: { h: "y", H: "Y", b: "w", B: "C", y: "r" },
  child: { h: "L", H: "k", b: "r", B: "R" },
  guard: { h: "L", H: "k", b: "g", B: "G", y: "y" },
  knight: { h: "y", H: "Y", b: "g", B: "G", y: "r", s: "S" }
};

export function characterFrame(look, dir, step) {
  const swap = LOOKS[look] || {};
  const two = step % 2 === 1;
  if (dir === "up") return sprite(two ? "hero_up2" : "hero_up", { swap });
  if (dir === "left") return sprite(two ? "hero_side2" : "hero_side", { swap, flip: true });
  if (dir === "right") return sprite(two ? "hero_side2" : "hero_side", { swap });
  return sprite(two ? "hero_down2" : "hero_down", { swap });
}

// ----------------------------------------------------------------- peças do cenário
function rnd(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function tileCanvas(draw, seed) {
  const c = document.createElement("canvas");
  c.width = c.height = TILE;
  const ctx = c.getContext("2d");
  draw(ctx, rnd(seed));
  return c;
}
const px = (ctx, x, y, col, w = 1, h = 1) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };

function grass(ctx, r, dark = false) {
  px(ctx, 0, 0, dark ? "#3f7d3a" : "#5a9e4b", 16, 16);
  for (let i = 0; i < 14; i++) px(ctx, (r() * 16) | 0, (r() * 16) | 0, r() < 0.5 ? (dark ? "#356c32" : "#4c8c41") : (dark ? "#4a8a42" : "#6db25a"));
  for (let i = 0; i < 3; i++) { const x = (r() * 14) | 0, y = (r() * 13) | 0; px(ctx, x, y, dark ? "#2f6230" : "#3f7d3a", 1, 2); px(ctx, x + 1, y + 1, dark ? "#2f6230" : "#3f7d3a"); }
}

const TILE_DRAW = {
  ".": (ctx, r) => grass(ctx, r),
  ",": (ctx, r) => { grass(ctx, r); const cols = ["#f4d35e", "#f28b82", "#ffffff", "#b39ddb"]; for (let i = 0; i < 4; i++) { const x = 2 + ((r() * 12) | 0), y = 2 + ((r() * 12) | 0); px(ctx, x, y, cols[(r() * 4) | 0]); px(ctx, x, y + 1, "#3f7d3a"); } },
  ":": (ctx, r) => { px(ctx, 0, 0, "#c9a46a", 16, 16); for (let i = 0; i < 16; i++) px(ctx, (r() * 16) | 0, (r() * 16) | 0, r() < 0.6 ? "#b48f58" : "#dcbb83"); },
  "=": (ctx) => { px(ctx, 0, 0, "#3a6fb0", 16, 16); for (let y = 0; y < 16; y += 4) { px(ctx, 0, y, "#9a6a3c", 16, 3); px(ctx, 0, y + 3, "#5a3a1e", 16, 1); } px(ctx, 0, 0, "#5a3a1e", 1, 16); px(ctx, 15, 0, "#5a3a1e", 1, 16); },
  "#": (ctx, r) => { px(ctx, 0, 0, "#7b7f88", 16, 16); for (let y = 0; y < 16; y += 5) { px(ctx, 0, y, "#4f535b", 16, 1); const off = (y / 5) % 2 ? 4 : 0; for (let x = off; x < 16; x += 8) px(ctx, x, y, "#4f535b", 1, 5); } for (let i = 0; i < 6; i++) px(ctx, (r() * 16) | 0, (r() * 16) | 0, "#9298a2"); },
  "H": (ctx) => { px(ctx, 0, 0, "#c69a62", 16, 16); for (let x = 0; x < 16; x += 4) px(ctx, x, 0, "#8a6238", 1, 16); px(ctx, 0, 15, "#6b4a2a", 16, 1); },
  "R": (ctx) => { px(ctx, 0, 0, "#b0453a", 16, 16); for (let y = 0; y < 16; y += 4) { px(ctx, 0, y + 3, "#7e2b24", 16, 1); for (let x = (y / 4) % 2 ? 0 : 4; x < 16; x += 8) px(ctx, x, y, "#7e2b24", 1, 3); } px(ctx, 0, 0, "#cf6a5c", 16, 1); },
  "D": (ctx) => { px(ctx, 0, 0, "#c69a62", 16, 16); px(ctx, 3, 2, "#5a3a1e", 10, 14); px(ctx, 4, 3, "#8a5a32", 8, 13); px(ctx, 8, 3, "#5a3a1e", 1, 13); px(ctx, 10, 9, "#f0c044"); },
  "F": (ctx, r) => { grass(ctx, r); px(ctx, 0, 5, "#8a5a32", 16, 2); px(ctx, 0, 10, "#8a5a32", 16, 2); for (const x of [1, 8, 14]) { px(ctx, x, 3, "#5a3a1e", 2, 11); px(ctx, x, 3, "#a8763f", 1, 10); } },
  "r": (ctx, r) => { grass(ctx, r); px(ctx, 3, 6, "#1b1526", 10, 8); px(ctx, 4, 5, "#1b1526", 8, 10); px(ctx, 4, 6, "#8d939d", 8, 7); px(ctx, 5, 6, "#b6bcc5", 4, 2); px(ctx, 9, 10, "#6a707b", 3, 3); },
  "f": (ctx, r) => { px(ctx, 0, 0, "#3a3550", 16, 16); px(ctx, 0, 0, "#2c2840", 16, 1); px(ctx, 0, 0, "#2c2840", 1, 16); px(ctx, 8, 0, "#2c2840", 1, 8); px(ctx, 0, 8, "#2c2840", 16, 1); for (let i = 0; i < 5; i++) px(ctx, (r() * 16) | 0, (r() * 16) | 0, "#4a4566"); },
  "X": (ctx, r) => { px(ctx, 0, 0, "#24203a", 16, 16); for (let y = 0; y < 16; y += 4) { px(ctx, 0, y, "#17142a", 16, 1); for (let x = (y / 4) % 2 ? 2 : 6; x < 16; x += 8) px(ctx, x, y, "#17142a", 1, 4); } for (let i = 0; i < 4; i++) px(ctx, (r() * 16) | 0, (r() * 16) | 0, "#332e4d"); },
  "G": (ctx) => { px(ctx, 0, 0, "#3a3550", 16, 16); px(ctx, 2, 0, "#17142a", 12, 16); px(ctx, 3, 1, "#0d0b18", 10, 15); },
  "E": (ctx) => { px(ctx, 0, 0, "#7b7f88", 16, 16); px(ctx, 2, 2, "#1b1526", 12, 14); px(ctx, 3, 3, "#0b0912", 10, 13); px(ctx, 2, 2, "#4f535b", 12, 1); }
};

export function tile(ch, frame = 0) {
  const key = `t:${ch}:${frame}`;
  if (cache.has(key)) return cache.get(key);
  let c;
  const seed = ch.charCodeAt(0) * 97 + frame * 13;
  if (ch === "~") {
    c = tileCanvas((ctx) => {
      px(ctx, 0, 0, "#3a6fb0", 16, 16);
      for (let y = 2; y < 16; y += 5) for (let x = 0; x < 16; x++) if ((x + frame * 3 + y) % 8 < 3) px(ctx, x, y + ((x + frame) % 4 === 0 ? 1 : 0), "#6aa3e0");
    }, seed);
  } else if (ch === "T" || ch === "W" || ch === "s" || ch === "C") {
    c = tileCanvas((ctx, r) => grass(ctx, r), seed);
  } else if (ch === "i") {
    c = tileCanvas((ctx, r) => TILE_DRAW.X(ctx, r), seed);
  } else if (TILE_DRAW[ch]) {
    c = tileCanvas(TILE_DRAW[ch], seed);
  } else {
    c = tileCanvas((ctx, r) => grass(ctx, r), seed);
  }
  cache.set(key, c);
  return c;
}

/** Variação do chão por posição (para a grama não parecer repetida). */
export function tileAt(ch, x, y, frame) {
  if (ch === "." || ch === ",") {
    const v = ((x * 7 + y * 13) % 4);
    const key = `t:${ch}:v${v}`;
    if (!cache.has(key)) cache.set(key, tileCanvas((ctx, r) => TILE_DRAW[ch](ctx, r), ch.charCodeAt(0) * 31 + v * 101));
    return cache.get(key);
  }
  if (ch === "f" || ch === "X" || ch === ":") {
    const v = ((x * 5 + y * 11) % 3);
    const key = `t:${ch}:v${v}`;
    if (!cache.has(key)) cache.set(key, tileCanvas((ctx, r) => TILE_DRAW[ch](ctx, r), ch.charCodeAt(0) * 17 + v * 53));
    return cache.get(key);
  }
  return tile(ch, frame);
}

// objetos desenhados por cima do chão
export const OVERLAY = { T: "tree", W: "well", s: "sign", i: "torch" };

// ----------------------------------------------------------------- texto
export function text(ctx, str, x, y, { size = 16, color = "#f6f1e7", align = "left", font = "VT323", shadow = "#1b1526", weight = "" } = {}) {
  ctx.font = `${weight} ${size}px "${font}", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  if (shadow) { ctx.fillStyle = shadow; ctx.fillText(str, x + 1, y + 1); }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function wrap(ctx, str, maxW, size = 16, font = "VT323") {
  ctx.font = `${size}px "${font}", monospace`;
  const words = str.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Caixa no estilo dos RPGs antigos: fundo azul-escuro e borda dupla. */
export function box(ctx, x, y, w, h) {
  ctx.fillStyle = "#1b1526"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#f6f1e7"; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = "#1b1526"; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#2b3a8f"); g.addColorStop(1, "#141a4a");
  ctx.fillStyle = g; ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
}

export function bar(ctx, x, y, w, h, frac, col) {
  ctx.fillStyle = "#1b1526"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#3a2e4a"; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = col; ctx.fillRect(x + 1, y + 1, Math.max(0, Math.round((w - 2) * Math.max(0, Math.min(1, frac)))), h - 2);
}
