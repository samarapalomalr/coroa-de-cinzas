// Simula o jogo com uma estratégia simples para conferir se os chefes são vencíveis
// e quantas batalhas comuns são necessárias. Uso: node tools/balance.mjs
import { act, createBattle, living } from "../js/battle.js";
import { ENEMIES, SPELLS, knownSpells, newHero, statsAt } from "../js/data.js";
import { pickEncounter } from "../js/world-data.js";
import { makeRng } from "../js/rng.js";

function heroAt(level) {
  const h = newHero(); const s = statsAt(level);
  Object.assign(h, s, { level, maxHp: s.hp, maxMp: s.mp, items: { pocao: 4, eter: 3 } });
  return h;
}

function choose(b) {
  const h = b.hero, sp = knownSpells(h), foes = living(b);
  if (h.hp < h.maxHp * 0.35) {
    if (sp.includes("cura") && h.mp >= SPELLS.cura.mp) return { type: "spell", id: "cura" };
    if (h.items.pocao > 0) return { type: "item", id: "pocao" };
  }
  if (h.mp < 6 && h.items.eter > 0 && b.boss) return { type: "item", id: "eter" };
  const t = foes[0].uid;
  if (foes[0].weak === "luz" && sp.includes("aurora") && h.mp >= 9) return { type: "spell", id: "aurora", target: t };
  if (foes.length > 1 && sp.includes("raio") && h.mp >= 6) return { type: "spell", id: "raio" };
  if (foes[0].weak === "fogo" && h.mp >= 3) return { type: "spell", id: "chama", target: t };
  return { type: "attack", target: t };
}

function fight(hero, ids, rng) {
  const b = createBattle(hero, ids, rng);
  for (let i = 0; i < 200 && !b.outcome; i++) act(b, choose(b));
  return b.outcome;
}

function bossRate(id, level, n = 400) {
  let wins = 0;
  for (let s = 0; s < n; s++) { const h = heroAt(level); if (fight(h, [id], makeRng(s + 1)) === "win") wins++; }
  return wins / n;
}

// campanha: grinda na floresta até nível L1, enfrenta o lobo; grinda na cripta até L2, enfrenta Morthal
function campaign(seed, L1 = 4, L2 = 7) {
  const rng = makeRng(seed);
  const h = newHero(); let battles = 0;
  const rest = () => { h.hp = h.maxHp; h.mp = h.maxMp; h.items.pocao = Math.max(h.items.pocao, 3); h.items.eter = Math.max(h.items.eter || 0, 2); };
  const grind = (map, L) => { while (h.level < L) { rest(); battles++; if (fight(h, pickEncounter(map, h, rng), rng) === "lose") return false; } return true; };
  if (!grind("floresta", L1)) return { ok: false, where: "floresta", battles };
  rest(); battles++; if (fight(h, ["lobo"], rng) !== "win") return { ok: false, where: "lobo", battles, level: h.level };
  if (!grind("cripta", L2)) return { ok: false, where: "cripta", battles };
  rest(); battles++; if (fight(h, ["morthal"], rng) !== "win") return { ok: false, where: "morthal", battles, level: h.level };
  return { ok: true, battles, level: h.level };
}

console.log("Vitória contra o Lobo Sombrio por nível:");
for (const L of [2, 3, 4, 5]) console.log(`  nível ${L}: ${(bossRate("lobo", L) * 100).toFixed(0)}%`);
console.log("Vitória contra Morthal por nível:");
for (const L of [5, 6, 7, 8]) console.log(`  nível ${L}: ${(bossRate("morthal", L) * 100).toFixed(0)}%`);
const runs = Array.from({ length: 200 }, (_, i) => campaign(i + 1));
const ok = runs.filter((r) => r.ok);
console.log(`Campanha (lobo no nível 4, Morthal no 7): ${ok.length}/200 vitórias, média de ${(ok.reduce((s, r) => s + r.battles, 0) / ok.length).toFixed(1)} batalhas`);
const fails = {}; runs.filter((r) => !r.ok).forEach((r) => { fails[r.where] = (fails[r.where] || 0) + 1; });
console.log("Derrotas:", fails);
