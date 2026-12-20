import test from "node:test";
import assert from "node:assert/strict";
import { MAPS, SOLID, pickEncounter } from "../js/world-data.js";
import { ENEMIES, newHero } from "../js/data.js";
import { makeRng } from "../js/rng.js";

const at = (m, x, y) => (MAPS[m].tiles[y] || "")[x];

// casas alcançáveis a partir de (x, y), sem atravessar sólidos
function reach(m, x, y) {
  const seen = new Set([`${x},${y}`]), q = [[x, y]];
  while (q.length) {
    const [cx, cy] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy, k = `${nx},${ny}`;
      const ch = at(m, nx, ny);
      if (ch === undefined || SOLID.has(ch) || seen.has(k)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return seen;
}
const nextTo = (set, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => set.has(`${x + dx},${y + dy}`));

test("todas as linhas de cada mapa têm a mesma largura", () => {
  for (const [id, m] of Object.entries(MAPS)) {
    const w = m.tiles[0].length;
    m.tiles.forEach((row, y) => assert.equal(row.length, w, `${id} linha ${y}`));
  }
});

test("saídas levam a casas livres e alcançáveis", () => {
  for (const [id, m] of Object.entries(MAPS)) {
    for (const w of m.warps) {
      assert.ok(MAPS[w.to], `${id}: destino ${w.to}`);
      assert.ok(!SOLID.has(at(w.to, w.tx, w.ty)), `${id} → ${w.to} (${w.tx},${w.ty}) é sólido`);
    }
  }
});

test("a partir da chegada dá para falar com todos, abrir os baús e chegar aos chefes", () => {
  const starts = { vila: [14, 12], floresta: [1, 7], cripta: [14, 17] };
  for (const [id, m] of Object.entries(MAPS)) {
    const r = reach(id, ...starts[id]);
    for (const n of m.npcs) assert.ok(nextTo(r, n.x, n.y), `${id}: ${n.name}`);
    for (const c of m.chests) assert.ok(nextTo(r, c.x, c.y), `${id}: baú ${c.flag}`);
    for (const b of m.bosses || []) assert.ok(nextTo(r, b.x, b.y), `${id}: chefe ${b.id}`);
    for (const w of m.warps) assert.ok(nextTo(r, w.x, w.y), `${id}: saída para ${w.to}`);
  }
});

test("encontros usam inimigos que existem e são leves no nível 1", () => {
  for (const m of Object.values(MAPS)) for (const g of m.encounters?.groups || []) g.forEach((e) => assert.ok(ENEMIES[e], e));
  const rng = makeRng(3), h = newHero();
  for (let i = 0; i < 50; i++) assert.equal(pickEncounter("floresta", h, rng).length, 1);
});
