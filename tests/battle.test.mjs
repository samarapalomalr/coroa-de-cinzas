import { test } from "node:test";
import assert from "node:assert/strict";
import { act, createBattle, gainLevels, living, physicalDamage } from "../js/battle.js";
import { ENEMIES, newHero, statsAt, xpToNext } from "../js/data.js";
import { makeRng } from "../js/rng.js";

test("rng com semente é reproduzível", () => {
  const a = makeRng(42), b = makeRng(42);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
});

test("dano físico nunca é menor que 1", () => {
  const rng = makeRng(1);
  for (let i = 0; i < 200; i++) assert.ok(physicalDamage(1, 50, rng) >= 1);
});

test("atacar até vencer dá XP e ouro", () => {
  const hero = newHero();
  const b = createBattle(hero, ["gosma"], makeRng(7));
  let ev = [];
  while (!b.outcome) ev = act(b, { type: "attack", target: 0 });
  assert.equal(b.outcome, "win");
  assert.equal(hero.gold, 15 + ENEMIES.gosma.gold);
  assert.ok(ev.some((e) => e.kind === "end" && e.outcome === "win"));
});

test("fraqueza dobra o dano da magia", () => {
  const hero = newHero();
  const b1 = createBattle(hero, ["gosma"], makeRng(3));
  const ev = act(b1, { type: "spell", id: "chama", target: 0 });
  const hit = ev.find((e) => e.kind === "damage" && e.target === 0);
  assert.ok(hit.weak && hit.amount >= 10);
  assert.equal(hero.mp, hero.maxMp - 3);
});

test("magia sem MP não acontece e não gasta o turno", () => {
  const hero = newHero(); hero.mp = 0;
  const b = createBattle(hero, ["goblin"], makeRng(3));
  const ev = act(b, { type: "spell", id: "chama", target: 0 });
  assert.equal(ev.length, 1);
  assert.equal(hero.hp, hero.maxHp);
});

test("defender reduz o dano pela metade", () => {
  const dmg = (defend) => {
    const hero = newHero();
    const b = createBattle(hero, ["goblin"], makeRng(11));
    act(b, defend ? { type: "defend" } : { type: "item", id: "pocao" });
    return hero.maxHp - hero.hp;
  };
  assert.ok(dmg(true) < dmg(false));
});

test("não dá para fugir de chefe", () => {
  const b = createBattle(newHero(), ["lobo"], makeRng(5));
  const ev = act(b, { type: "flee" });
  assert.equal(b.outcome, null);
  assert.ok(ev[0].text.includes("Não dá para fugir"));
});

test("subir de nível aumenta atributos e ensina magias", () => {
  const hero = newHero();
  hero.xp = xpToNext(1) + xpToNext(2) + xpToNext(3);
  const ev = gainLevels(hero);
  assert.equal(hero.level, 4);
  assert.equal(hero.maxHp, statsAt(4).hp);
  assert.ok(ev.some((e) => e.text.includes("Cura")) && ev.some((e) => e.text.includes("Raio")));
});

test("chefe fica furioso na metade da vida", () => {
  const hero = newHero(); hero.hp = hero.maxHp = 9999; hero.atk = 60;
  const b = createBattle(hero, ["morthal"], makeRng(9));
  let raged = false;
  while (!b.outcome && !raged) raged = act(b, { type: "attack", target: 0 }).some((e) => e.anim === "rage");
  assert.ok(raged && b.enemies[0].enraged);
});

test("perder quando a vida chega a zero", () => {
  const hero = newHero(); hero.hp = 1;
  const b = createBattle(hero, ["morthal"], makeRng(2));
  act(b, { type: "defend" });
  assert.equal(b.outcome, "lose");
  assert.equal(living(b).length, 1);
});
