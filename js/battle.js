// Lógica de batalha por turnos, sem desenho: recebe ações e devolve eventos.
// A cena (battlescene.js) só anima os eventos. Assim dá para testar as regras.

import { ENEMIES, ITEMS, SPELLS, knownSpells, statsAt, xpToNext } from "./data.js";

export function createBattle(hero, enemyIds, rng) {
  const enemies = enemyIds.map((id, i) => {
    const e = ENEMIES[id];
    return { id, uid: i, ...e, maxHp: e.hp, hp: e.hp, alive: true, enraged: false };
  });
  // nomes repetidos ganham letra: Gosma A, Gosma B
  const count = {};
  enemyIds.forEach((id) => { count[id] = (count[id] || 0) + 1; });
  const seen = {};
  for (const e of enemies) {
    if (count[e.id] > 1) { seen[e.id] = (seen[e.id] || 0) + 1; e.name = `${e.name} ${"ABC"[seen[e.id] - 1]}`; }
  }
  return { hero, enemies, rng, defending: false, outcome: null, turn: 1, boss: enemies.some((e) => e.boss) };
}

export const living = (b) => b.enemies.filter((e) => e.alive);

export function physicalDamage(atk, def, rng) {
  const base = atk * 1.6 - def * 0.8;
  return Math.max(1, Math.round(base + rng.int(-2, 2)));
}

export function magicDamage(mag, power, def, rng) {
  return Math.max(1, Math.round(mag * power - def * 0.5 + rng.int(-2, 3)));
}

function hitEnemy(b, e, amount, ev, extra = {}) {
  e.hp = Math.max(0, e.hp - amount);
  ev.push({ kind: "damage", target: e.uid, amount, ...extra });
  if (e.hp === 0) {
    e.alive = false;
    ev.push({ kind: "defeat", target: e.uid, text: `${e.name} foi derrotado!` });
  }
}

/** Ação do herói. Devolve a lista de eventos do turno inteiro (herói + inimigos). */
export function act(b, action) {
  if (b.outcome) return [];
  const { hero, rng } = b;
  const ev = [];
  b.defending = false;

  if (action.type === "attack") {
    const e = b.enemies[action.target] && b.enemies[action.target].alive ? b.enemies[action.target] : living(b)[0];
    const crit = rng() < 0.08;
    let dmg = physicalDamage(hero.atk, e.def, rng);
    if (crit) dmg = Math.round(dmg * 1.75);
    ev.push({ kind: "text", text: crit ? `${hero.name} acerta um golpe crítico!` : `${hero.name} ataca ${e.name}.`, actor: "hero", anim: "slash" });
    hitEnemy(b, e, dmg, ev, { crit });
  } else if (action.type === "spell") {
    const sp = SPELLS[action.id];
    if (!sp || !knownSpells(hero).includes(action.id)) return [{ kind: "text", text: "Você ainda não conhece essa magia." }];
    if (hero.mp < sp.mp) return [{ kind: "text", text: "Magia insuficiente." }];
    hero.mp -= sp.mp;
    ev.push({ kind: "mp", amount: -sp.mp });
    if (sp.kind === "heal") {
      const amount = Math.min(hero.maxHp - hero.hp, Math.round(hero.mag * sp.power + 6 + rng.int(0, 4)));
      hero.hp += amount;
      ev.push({ kind: "text", text: `${hero.name} usa ${sp.name}.`, actor: "hero", anim: "heal" });
      ev.push({ kind: "heal", target: "hero", amount });
    } else {
      ev.push({ kind: "text", text: `${hero.name} lança ${sp.name}!`, actor: "hero", anim: sp.element });
      const targets = sp.all ? living(b) : [b.enemies[action.target]?.alive ? b.enemies[action.target] : living(b)[0]];
      for (const e of targets) {
        let dmg = magicDamage(hero.mag, sp.power, e.def, rng);
        const weak = e.weak === sp.element;
        if (weak) dmg *= 2;
        hitEnemy(b, e, dmg, ev, { weak, element: sp.element });
      }
    }
  } else if (action.type === "item") {
    const it = ITEMS[action.id];
    if (!it || !(hero.items[action.id] > 0)) return [{ kind: "text", text: "Você não tem esse item." }];
    hero.items[action.id] -= 1;
    ev.push({ kind: "text", text: `${hero.name} usa ${it.name}.`, actor: "hero", anim: "heal" });
    if (it.heal.hp) { const a = Math.min(hero.maxHp - hero.hp, it.heal.hp); hero.hp += a; ev.push({ kind: "heal", target: "hero", amount: a }); }
    if (it.heal.mp) { const a = Math.min(hero.maxMp - hero.mp, it.heal.mp); hero.mp += a; ev.push({ kind: "mp", amount: a }); }
  } else if (action.type === "defend") {
    b.defending = true;
    ev.push({ kind: "text", text: `${hero.name} se defende.`, actor: "hero", anim: "guard" });
  } else if (action.type === "flee") {
    if (b.boss) {
      ev.push({ kind: "text", text: "Não dá para fugir desta luta!" });
    } else {
      const fastest = Math.max(...living(b).map((e) => e.spd));
      const chance = Math.min(0.95, Math.max(0.25, 0.55 + (hero.spd - fastest) * 0.06));
      if (rng() < chance) {
        b.outcome = "fled";
        ev.push({ kind: "text", text: "Você fugiu!" }, { kind: "end", outcome: "fled" });
        return ev;
      }
      ev.push({ kind: "text", text: "Não conseguiu fugir!" });
    }
  }

  if (!living(b).length) return ev.concat(win(b));
  ev.push(...enemyTurn(b));
  b.turn += 1;
  return ev;
}

function enemyTurn(b) {
  const { hero, rng } = b;
  const ev = [];
  for (const e of living(b)) {
    // o chefe fica furioso na metade da vida: ataca mais forte
    if (e.boss && !e.enraged && e.hp <= e.maxHp / 2) {
      e.enraged = true;
      e.atk = Math.round(e.atk * 1.25);
      e.mag = Math.round(e.mag * 1.25);
      ev.push({ kind: "text", text: `${e.name} fica furioso!`, actor: e.uid, anim: "rage" });
    }
    const move = (e.moves || []).find((m) => rng() < m.chance);
    let dmg, text;
    if (move) {
      dmg = move.magic ? magicDamage(e.mag, move.power, hero.def, rng) : Math.round(physicalDamage(e.atk, hero.def, rng) * move.power);
      text = `${e.name} usa ${move.name}!`;
    } else {
      dmg = physicalDamage(e.atk, hero.def, rng);
      text = `${e.name} ataca.`;
    }
    if (b.defending) dmg = Math.max(1, Math.round(dmg / 2));
    hero.hp = Math.max(0, hero.hp - dmg);
    ev.push({ kind: "text", text, actor: e.uid, anim: move ? "spell" : "lunge" });
    ev.push({ kind: "damage", target: "hero", amount: dmg });
    if (move && move.drain) {
      const heal = Math.min(e.maxHp - e.hp, Math.round(dmg / 2));
      e.hp += heal;
      if (heal) ev.push({ kind: "heal", target: e.uid, amount: heal });
    }
    if (hero.hp === 0) {
      b.outcome = "lose";
      ev.push({ kind: "text", text: `${hero.name} caiu...` }, { kind: "end", outcome: "lose" });
      return ev;
    }
  }
  return ev;
}

/** Vitória: soma XP e ouro e sobe de nível quantas vezes for preciso. */
function win(b) {
  const { hero } = b;
  const xp = b.enemies.reduce((s, e) => s + e.xp, 0);
  const gold = b.enemies.reduce((s, e) => s + e.gold, 0);
  b.outcome = "win";
  const ev = [{ kind: "text", text: `Vitória! +${xp} XP e ${gold} moedas.` }];
  hero.xp += xp;
  hero.gold += gold;
  ev.push(...gainLevels(hero));
  ev.push({ kind: "end", outcome: "win", xp, gold });
  return ev;
}

export function gainLevels(hero) {
  const ev = [];
  while (hero.xp >= xpToNext(hero.level)) {
    hero.xp -= xpToNext(hero.level);
    const before = knownSpells(hero);
    hero.level += 1;
    const s = statsAt(hero.level);
    const dHp = s.hp - hero.maxHp, dMp = s.mp - hero.maxMp;
    Object.assign(hero, { atk: s.atk, def: s.def, mag: s.mag, spd: s.spd, maxHp: s.hp, maxMp: s.mp });
    hero.hp = Math.min(hero.maxHp, hero.hp + dHp);
    hero.mp = Math.min(hero.maxMp, hero.mp + dMp);
    ev.push({ kind: "text", text: `${hero.name} subiu para o nível ${hero.level}!`, anim: "levelup" });
    for (const id of knownSpells(hero)) {
      if (!before.includes(id)) ev.push({ kind: "text", text: `Aprendeu a magia ${SPELLS[id].name}!` });
    }
  }
  return ev;
}
