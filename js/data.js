// Números do jogo: herói, inimigos, magias, itens e curva de níveis.

export const HERO_BASE = { hp: 32, mp: 12, atk: 8, def: 4, mag: 7, spd: 6 };
export const GROWTH = { hp: 8, mp: 3, atk: 2, def: 1.5, mag: 2, spd: 1 };

/** XP necessária para ir do nível lv para o lv + 1. */
export const xpToNext = (lv) => Math.round(12 * lv ** 1.6);

export function statsAt(level) {
  const s = {};
  for (const k of Object.keys(HERO_BASE)) s[k] = Math.round(HERO_BASE[k] + GROWTH[k] * (level - 1));
  return s;
}

export const SPELLS = {
  chama: { name: "Chama", mp: 3, kind: "damage", element: "fogo", power: 2.1, learn: 1, text: "Uma labareda que queima um inimigo." },
  cura: { name: "Cura", mp: 4, kind: "heal", power: 2.6, learn: 2, text: "Recupera vida." },
  raio: { name: "Raio", mp: 6, kind: "damage", element: "raio", power: 2.2, all: true, learn: 4, text: "Atinge todos os inimigos." },
  aurora: { name: "Luz da Aurora", mp: 9, kind: "damage", element: "luz", power: 3.6, learn: 6, text: "Luz sagrada, terrível para mortos-vivos." }
};

export const ITEMS = {
  pocao: { name: "Poção", price: 8, heal: { hp: 30 }, text: "Recupera 30 de vida." },
  eter: { name: "Éter", price: 15, heal: { mp: 12 }, text: "Recupera 12 de magia." },
  elixir: { name: "Elixir", price: 0, heal: { hp: 999, mp: 999 }, text: "Recupera tudo. Raro." }
};

// sprite: chave em sprites.js; weak: elemento que causa dano dobrado
export const ENEMIES = {
  gosma: { name: "Gosma", hp: 15, atk: 6, def: 2, mag: 0, spd: 3, xp: 4, gold: 3, sprite: "slime", weak: "fogo" },
  morcego: { name: "Morcego", hp: 11, atk: 7, def: 1, mag: 0, spd: 10, xp: 5, gold: 2, sprite: "bat", weak: "raio" },
  goblin: { name: "Goblin", hp: 22, atk: 8, def: 4, mag: 0, spd: 6, xp: 9, gold: 8, sprite: "goblin" },
  lobo: { name: "Lobo Sombrio", hp: 85, atk: 12, def: 6, mag: 0, spd: 9, xp: 45, gold: 30, sprite: "wolf", boss: true,
          moves: [{ name: "Mordida Feroz", power: 1.5, chance: 0.3 }] },
  esqueleto: { name: "Esqueleto", hp: 36, atk: 13, def: 7, mag: 0, spd: 5, xp: 16, gold: 12, sprite: "skeleton", weak: "luz" },
  espectro: { name: "Espectro", hp: 30, atk: 8, def: 3, mag: 10, spd: 8, xp: 18, gold: 10, sprite: "ghost", weak: "luz",
              moves: [{ name: "Grito Gélido", power: 1.3, magic: true, chance: 0.5 }] },
  morthal: { name: "Rei Lich Morthal", hp: 300, atk: 15, def: 9, mag: 15, spd: 7, xp: 0, gold: 0, sprite: "lich", boss: true, weak: "luz",
             moves: [{ name: "Toque Sombrio", power: 1.4, magic: true, drain: true, chance: 0.35 },
                     { name: "Chuva de Ossos", power: 1.8, magic: true, chance: 0.2 }] }
};

export function newHero(name = "Aria") {
  const s = statsAt(1);
  return { name, level: 1, xp: 0, gold: 15, ...s, maxHp: s.hp, maxMp: s.mp,
           items: { pocao: 3, eter: 1 }, flags: {}, map: "vila", x: 14, y: 12, dir: "down" };
}

export function knownSpells(hero) {
  return Object.entries(SPELLS).filter(([, s]) => hero.level >= s.learn).map(([id]) => id);
}
