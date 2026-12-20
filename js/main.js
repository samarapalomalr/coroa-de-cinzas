// A Coroa de Cinzas: laço do jogo e as cenas (título, mundo, menus, batalha, finais).
import { initAudio, playMusic, sfx, toggleMute, isMuted, stopMusic } from "./audio.js";
import { BattleScene } from "./battlescene.js";
import { ITEMS, newHero, xpToNext } from "./data.js";
import { bindTouch, input } from "./input.js";
import { makeRng } from "./rng.js";
import { box, characterFrame, OVERLAY, sprite, text, tileAt, TILE, W, H } from "./render.js";
import { hasSave, load, save } from "./save.js";
import { Dialog, Menu } from "./ui.js";
import { MAPS, SHOP, SOLID, dialogue, pickEncounter } from "./world-data.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const STEP_TIME = 0.17;

export const game = {
  hero: null, rng: makeRng(Date.now() & 0xffffffff),
  stats: { battles: 0, playTime: 0, steps: 0 },
  scene: null
};

function setScene(s) { game.scene = s; s.enter && s.enter(); }

// ============================================================ título
class TitleScene {
  enter() {
    this.t = 0;
    this.items = [{ label: "Novo jogo", id: "new" }, { label: "Continuar", id: "load", disabled: !hasSave() }];
    this.menu = new Menu(this.items, { x: W / 2 - 50, y: 118, w: 100, rows: 2, onPick: (it) => this.pick(it.id) });
    if (hasSave()) this.menu.i = 1;
    playMusic("title");
  }
  pick(id) {
    if (id === "new") {
      game.hero = newHero("Aria");
      game.stats = { battles: 0, playTime: 0, steps: 0 };
      const intro = ["Há muitos invernos, o Cristal da Aurora protegia o vale de Brumavale.",
        "Até a noite em que o Rei Lich Morthal o roubou para a sua coroa de cinzas.",
        "Desde então, uma névoa cinzenta cobre a aldeia...",
        "Você é Aria, aprendiz de cavaleira. A Anciã Odete chamou você."];
      setScene(new StoryScene(intro, () => setScene(new WorldScene({ banner: true }))));
    } else {
      const d = load();
      game.hero = d.hero; game.stats = d.stats || game.stats;
      setScene(new WorldScene({ banner: true }));
    }
  }
  update(dt) { this.t += dt; this.menu.update(); }
  draw(c) {
    drawNightSky(c, this.t);
    text(c, "A Coroa de Cinzas", W / 2, 34, { align: "center", size: 30, font: "Pixelify Sans", color: "#f6e7c1", weight: "700" });
    text(c, "um RPG em pixel art", W / 2, 70, { align: "center", color: "#b8b2d6" });
    this.menu.draw(c);
    text(c, "setas: mover · Z/Enter: confirmar · X: voltar · M: som", W / 2, H - 14, { align: "center", size: 13, color: "#8c87ad" });
  }
}

function drawNightSky(c, t) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0b0a1e"); g.addColorStop(0.7, "#2a2350"); g.addColorStop(1, "#4a3360");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    const x = (i * 97) % W, y = (i * 53) % 110, tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
    c.fillStyle = `rgba(255,255,255,${0.3 + 0.6 * tw})`; c.fillRect(x, y, 1, 1);
  }
  c.fillStyle = "#f3ecd2"; c.beginPath(); c.arc(258, 40, 14, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#0b0a1e"; c.beginPath(); c.arc(264, 36, 12, 0, Math.PI * 2); c.fill();
  // silhueta da cripta e das montanhas
  c.fillStyle = "#151129";
  c.beginPath(); c.moveTo(0, 150); for (let x = 0; x <= W; x += 20) c.lineTo(x, 140 - ((x * 13) % 30)); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.fillStyle = "#0c0a18";
  c.fillRect(214, 106, 46, 60); c.fillRect(222, 92, 10, 20); c.fillRect(242, 86, 10, 26);
  c.beginPath(); c.moveTo(220, 92); c.lineTo(227, 80); c.lineTo(234, 92); c.fill();
  c.beginPath(); c.moveTo(240, 86); c.lineTo(247, 70); c.lineTo(254, 86); c.fill();
  c.fillStyle = `rgba(255,154,46,${0.5 + 0.4 * Math.sin(t * 6)})`; c.fillRect(234, 130, 4, 6);
}

// ============================================================ narração
class StoryScene {
  constructor(pages, onDone) { this.pages = pages; this.onDone = onDone; }
  enter() { this.t = 0; this.dialog = new Dialog(this.pages, { onDone: this.onDone }); }
  update(dt) { this.t += dt; this.dialog.update(dt); }
  draw(c) { drawNightSky(c, this.t); this.dialog.draw(c); }
}

// ============================================================ mundo
class WorldScene {
  constructor({ banner = false } = {}) { this.bannerT = banner ? 2.5 : 0; }
  enter() {
    const hero = game.hero;
    this.map = MAPS[hero.map];
    this.rows = this.map.tiles;
    this.t = 0; this.moving = null; this.stepFrame = 0; this.sinceBattle = 0;
    this.dialog = null; this.menu = null; this.fade = 0.4;
    this.npcs = this.map.npcs.map((n) => ({ ...n, dir: "down", home: [n.x, n.y], wanderT: 2 + Math.random() * 3 }));
    playMusic(this.map.music);
  }

  tileCh(x, y) { return this.rows[y] && this.rows[y][x] !== undefined ? this.rows[y][x] : "#"; }
  bossAt(x, y) { return (this.map.bosses || []).find((b) => b.x === x && b.y === y && !game.hero.flags[b.flag]); }
  npcAt(x, y) { return this.npcs.find((n) => n.x === x && n.y === y); }
  chestAt(x, y) { return this.map.chests.find((c) => c.x === x && c.y === y); }
  signAt(x, y) { return this.map.signs.find((s) => s.x === x && s.y === y); }
  blocked(x, y) {
    if (SOLID.has(this.tileCh(x, y))) return true;
    if (this.npcAt(x, y) || this.bossAt(x, y)) return true;
    const h = game.hero;
    return x === h.x && y === h.y;
  }

  say(pages, speaker = null, onDone = null) {
    this.dialog = new Dialog(pages, { speaker, onDone: () => { this.dialog = null; onDone && onDone(); } });
  }

  update(dt) {
    this.t += dt;
    game.stats.playTime += dt;
    this.fade = Math.max(0, this.fade - dt);
    this.bannerT = Math.max(0, this.bannerT - dt);
    if (input.hit("mute")) toggleMute();
    if (this.dialog) return this.dialog.update(dt);
    if (this.menu) return this.menu.update(dt);
    this.updateNpcs(dt);

    const hero = game.hero;
    if (this.moving) {
      this.moving.t += dt;
      if (this.moving.t >= STEP_TIME) { this.moving = null; this.arrive(); }
      else return;
    }
    if (input.hit("menu") || input.hit("back")) { sfx.ok(); this.menu = new WorldMenu(this); return; }
    if (input.hit("ok")) { this.interact(); return; }
    for (const d of ["up", "down", "left", "right"]) {
      if (!input.isDown(d)) continue;
      hero.dir = d;
      const [dx, dy] = DIRS[d];
      const nx = hero.x + dx, ny = hero.y + dy;
      const warp = this.map.warps.find((w) => w.x === nx && w.y === ny);
      if (warp) return this.useWarp(warp);
      if (!this.blocked(nx, ny)) {
        this.moving = { fx: hero.x, fy: hero.y, t: 0 };
        hero.x = nx; hero.y = ny;
        this.stepFrame += 1;
      }
      break;
    }
  }

  updateNpcs(dt) {
    for (const n of this.npcs) {
      if (!n.wander) continue;
      n.wanderT -= dt;
      if (n.wanderT > 0) continue;
      n.wanderT = 1.5 + Math.random() * 2.5;
      const d = ["up", "down", "left", "right"][Math.floor(Math.random() * 4)];
      const [dx, dy] = DIRS[d];
      const nx = n.x + dx, ny = n.y + dy;
      n.dir = d;
      if (Math.abs(nx - n.home[0]) > 2 || Math.abs(ny - n.home[1]) > 2) continue;
      if (!this.blocked(nx, ny)) { n.x = nx; n.y = ny; n.moveT = 0; n.from = [nx - dx, ny - dy]; }
    }
  }

  arrive() {
    const hero = game.hero;
    game.stats.steps += 1;
    this.sinceBattle += 1;
    const enc = this.map.encounters;
    if (enc && enc.tiles.includes(this.tileCh(hero.x, hero.y)) && this.sinceBattle > 6 && game.rng() < enc.rate) {
      this.sinceBattle = 0;
      this.startBattle(pickEncounter(hero.map, hero, game.rng));
    }
  }

  useWarp(w) {
    const hero = game.hero;
    if (w.need && !hero.flags[w.need]) { hero.dir = w.dir === "down" ? "up" : hero.dir; return this.say(w.locked); }
    sfx.ok();
    Object.assign(hero, { map: w.to, x: w.tx, y: w.ty, dir: w.dir });
    setScene(new WorldScene({ banner: true }));
  }

  interact() {
    const hero = game.hero;
    const [dx, dy] = DIRS[hero.dir];
    const x = hero.x + dx, y = hero.y + dy;
    const npc = this.npcAt(x, y);
    if (npc) {
      npc.dir = { up: "down", down: "up", left: "right", right: "left" }[hero.dir];
      const pages = dialogue(npc.talk, hero);
      if (npc.talk === "bento") return this.say(pages, npc.name, () => { this.menu = new ShopMenu(this); });
      if (npc.talk === "lia") {
        hero.hp = hero.maxHp; hero.mp = hero.maxMp; sfx.heal();
        save(hero, game.stats);
        return this.say(pages, npc.name);
      }
      return this.say(pages, npc.name);
    }
    const boss = this.bossAt(x, y);
    if (boss) return this.say(boss.intro, null, () => this.startBattle([boss.id], boss));
    const chest = this.chestAt(x, y);
    if (chest) {
      if (hero.flags[chest.flag]) return this.say(["O baú está vazio."]);
      hero.flags[chest.flag] = true;
      hero.items[chest.item] = (hero.items[chest.item] || 0) + chest.n;
      sfx.chest();
      return this.say([`Você encontrou ${chest.n}× ${ITEMS[chest.item].name}!`]);
    }
    const sign = this.signAt(x, y);
    if (sign) return this.say(sign.text);
  }

  startBattle(enemyIds, boss = null) {
    sfx.encounter();
    const hero = game.hero;
    const world = this;
    setScene(new Transition(() => new BattleScene(game, enemyIds, {
      bg: this.map.bg || "floresta", boss: !!boss,
      onEnd: (outcome) => {
        if (outcome === "lose") return setScene(new GameOverScene());
        if (boss && outcome === "win") {
          hero.flags[boss.flag] = true;
          if (boss.gives) hero.flags[boss.gives] = true;
          if (boss.final) return setScene(new EndingScene());
          setScene(world); world.fade = 0.4; playMusic(world.map.music);
          return world.say(boss.after);
        }
        setScene(world); world.fade = 0.3; playMusic(world.map.music);
      }
    })));
  }

  // ---------------------------------------------------------- desenho
  camera() {
    const hero = game.hero;
    let px = hero.x * TILE, py = hero.y * TILE;
    if (this.moving) {
      const k = this.moving.t / STEP_TIME;
      px = (this.moving.fx + (hero.x - this.moving.fx) * k) * TILE;
      py = (this.moving.fy + (hero.y - this.moving.fy) * k) * TILE;
    }
    const mw = this.rows[0].length * TILE, mh = this.rows.length * TILE;
    const cx = Math.round(Math.max(0, Math.min(mw - W, px + 8 - W / 2)));
    const cy = Math.round(Math.max(0, Math.min(mh - H, py + 8 - H / 2)));
    return { cx, cy, px, py };
  }

  draw(c) {
    const { cx, cy, px, py } = this.camera();
    const frame = Math.floor(this.t * 2) % 2;
    const x0 = Math.floor(cx / TILE), y0 = Math.floor(cy / TILE);
    const hero = game.hero;
    for (let y = y0; y <= y0 + Math.ceil(H / TILE); y++) {
      for (let x = x0; x <= x0 + Math.ceil(W / TILE); x++) {
        const ch = this.tileCh(x, y);
        c.drawImage(tileAt(ch, x, y, frame), x * TILE - cx, y * TILE - cy);
        if (OVERLAY[ch]) c.drawImage(sprite(OVERLAY[ch]), x * TILE - cx, y * TILE - cy);
      }
    }
    // baús
    for (const ch of this.map.chests) c.drawImage(sprite(game.hero.flags[ch.flag] ? "chest_open" : "chest"), ch.x * TILE - cx, ch.y * TILE - cy);
    // personagens em ordem de profundidade
    const actors = this.npcs.map((n) => ({ y: n.y, draw: () => c.drawImage(characterFrame(n.look, n.dir, 0), n.x * TILE - cx, n.y * TILE - cy - 2) }));
    for (const b of this.map.bosses || []) {
      if (game.hero.flags[b.flag]) continue;
      const s = sprite(b.sprite);
      const bob = Math.round(Math.sin(this.t * 3) * 1);
      actors.push({ y: b.y, draw: () => c.drawImage(s, b.x * TILE - cx + 8 - s.width / 2, b.y * TILE - cy + 16 - s.height + bob) });
    }
    if (this.map.dark && !game.hero.flags.morthal_derrotado) {
      const s = sprite("crystal");
      actors.push({ y: 2, draw: () => c.drawImage(s, 14 * TILE - cx, 2 * TILE - cy - 6 + Math.round(Math.sin(this.t * 2) * 2)) });
    }
    const walking = this.moving ? 1 + (this.stepFrame % 2) : 0;
    actors.push({ y: hero.y, draw: () => c.drawImage(characterFrame("hero", hero.dir, walking === 2 ? 1 : 0), Math.round(px - cx), Math.round(py - cy) - 2) });
    actors.sort((a, b) => a.y - b.y).forEach((a) => a.draw());

    if (this.map.dark) this.drawDarkness(c, cx, cy, px, py);
    // nome do lugar ao entrar
    if (this.bannerT > 0) {
      c.globalAlpha = Math.min(1, this.bannerT);
      box(c, W / 2 - 80, 10, 160, 24);
      text(c, this.map.name, W / 2, 14, { align: "center", color: "#f6e7c1" });
      c.globalAlpha = 1;
    }
    if (this.fade > 0) { c.fillStyle = `rgba(0,0,0,${Math.min(1, this.fade * 2.5)})`; c.fillRect(0, 0, W, H); }
    if (this.dialog) this.dialog.draw(c);
    if (this.menu) this.menu.draw(c);
  }

  drawDarkness(c, cx, cy, px, py) {
    if (!this.dark) { this.dark = document.createElement("canvas"); this.dark.width = W; this.dark.height = H; }
    const d = this.dark.getContext("2d");
    d.globalCompositeOperation = "source-over";
    d.fillStyle = "rgba(6,4,14,0.74)"; d.fillRect(0, 0, W, H);
    d.globalCompositeOperation = "destination-out";
    const hole = (x, y, r) => { const g = d.createRadialGradient(x, y, r * 0.2, x, y, r); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)"); d.fillStyle = g; d.beginPath(); d.arc(x, y, r, 0, Math.PI * 2); d.fill(); };
    hole(px - cx + 8, py - cy + 8, 70);
    this.rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "i") hole(x * TILE - cx + 8, y * TILE - cy + 8, 40 + Math.sin(this.t * 8 + x) * 3); }));
    if (!game.hero.flags.morthal_derrotado) hole(14 * TILE - cx + 8, 2 * TILE - cy + 4, 46);
    c.drawImage(this.dark, 0, 0);
    // brilho quente das tochas
    this.rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== "i") return;
      c.fillStyle = `rgba(255,154,46,${0.08 + 0.04 * Math.sin(this.t * 9 + x)})`;
      c.beginPath(); c.arc(x * TILE - cx + 8, y * TILE - cy + 8, 30, 0, Math.PI * 2); c.fill();
    }));
  }
}

// ============================================================ menus do mundo
class WorldMenu {
  constructor(world) {
    this.world = world;
    this.root();
  }
  root() {
    this.sub = null;
    this.menu = new Menu([
      { label: "Itens", id: "itens" }, { label: "Status", id: "status" },
      { label: "Salvar", id: "salvar" }, { label: isMuted() ? "Som: desligado" : "Som: ligado", id: "som" }, { label: "Fechar", id: "fechar" }
    ], { x: W - 112, y: 8, w: 104, rows: 5, onBack: () => this.close(), onPick: (it) => this.pick(it.id) });
  }
  close() { this.world.menu = null; }
  pick(id) {
    const hero = game.hero;
    if (id === "fechar") return this.close();
    if (id === "som") { toggleMute(); return this.root(); }
    if (id === "salvar") { save(hero, game.stats); this.close(); return this.world.say(["Jogo salvo."]); }
    if (id === "status") { this.sub = "status"; return; }
    if (id === "itens") {
      const list = Object.entries(hero.items).filter(([, n]) => n > 0);
      if (!list.length) { this.close(); return this.world.say(["Sua bolsa está vazia."]); }
      this.menu = new Menu(list.map(([k, n]) => ({ label: ITEMS[k].name, right: `x${n}`, id: k, info: ITEMS[k].text })),
        { x: W - 152, y: 8, w: 144, rows: 5, onBack: () => this.root(), onPick: (it) => this.useItem(it.id) });
    }
  }
  useItem(id) {
    const hero = game.hero, it = ITEMS[id];
    if ((it.heal.hp && hero.hp < hero.maxHp) || (it.heal.mp && hero.mp < hero.maxMp)) {
      hero.items[id] -= 1;
      if (it.heal.hp) hero.hp = Math.min(hero.maxHp, hero.hp + it.heal.hp);
      if (it.heal.mp) hero.mp = Math.min(hero.maxMp, hero.mp + it.heal.mp);
      sfx.heal();
    } else sfx.back();
    this.pick("itens");
  }
  update() {
    if (this.sub === "status") { if (input.hit("ok") || input.hit("back")) { sfx.back(); this.root(); } return; }
    this.menu.update();
  }
  draw(c) {
    if (this.sub === "status") {
      const h = game.hero;
      box(c, 20, 14, W - 40, 128);
      c.drawImage(characterFrame("hero", "down", 0), 34, 28, 32, 32);
      text(c, h.name, 78, 26, { color: "#f0c044", size: 20, font: "Pixelify Sans" });
      text(c, `Nível ${h.level}    XP ${h.xp}/${xpToNext(h.level)}    Moedas ${h.gold}`, 78, 46);
      const rows = [["Vida", `${h.hp}/${h.maxHp}`], ["Magia", `${h.mp}/${h.maxMp}`], ["Ataque", h.atk], ["Defesa", h.def], ["Magia (poder)", h.mag], ["Agilidade", h.spd]];
      rows.forEach(([k, v], i) => { const col = i % 2, row = Math.floor(i / 2); text(c, k, 34 + col * 130, 72 + row * 16, { color: "#b8b2d6" }); text(c, String(v), 150 + col * 130, 72 + row * 16, { align: "right" }); });
      const t = Math.floor(game.stats.playTime);
      text(c, `Tempo ${Math.floor(t / 60)}min ${t % 60}s · batalhas ${game.stats.battles}`, 34, 122, { color: "#8c87ad" });
      return;
    }
    this.menu.draw(c);
    const h = game.hero;
    box(c, 8, 8, 124, 52);
    text(c, `${h.name}  Nv ${h.level}`, 16, 13, { color: "#f0c044" });
    text(c, `PV ${h.hp}/${h.maxHp}   PM ${h.mp}/${h.maxMp}`, 16, 27);
    text(c, `${h.gold} moedas`, 16, 39, { color: "#b8b2d6" });
  }
}

class ShopMenu {
  constructor(world) {
    this.world = world;
    this.build();
  }
  build(keep = 0) {
    const h = game.hero;
    const items = SHOP.map((id) => ({ label: ITEMS[id].name, right: `${ITEMS[id].price}$`, id, disabled: h.gold < ITEMS[id].price, info: `${ITEMS[id].text} Você tem ${h.items[id] || 0}.` }));
    items.push({ label: "Sair", id: "sair" });
    this.menu = new Menu(items, { x: 40, y: 20, w: 150, rows: 4, title: "Banca do Bento", onBack: () => this.close(), onPick: (it) => this.buy(it.id) });
    this.menu.i = keep;
  }
  close() { this.world.menu = null; this.world.say(["Volte sempre!"], "Bento, o mercador"); }
  buy(id) {
    if (id === "sair") return this.close();
    const h = game.hero, it = ITEMS[id];
    h.gold -= it.price;
    h.items[id] = (h.items[id] || 0) + 1;
    sfx.chest();
    this.build(this.menu.i);
  }
  update() { this.menu.update(); }
  draw(c) {
    this.menu.draw(c);
    box(c, 200, 20, 90, 24);
    text(c, `${game.hero.gold} moedas`, 245, 25, { align: "center", color: "#f0c044" });
  }
}

// ============================================================ transição, derrota e final
class Transition {
  constructor(next) { this.next = next; }
  enter() { this.t = 0; this.snap = document.createElement("canvas"); this.snap.width = W; this.snap.height = H; this.snap.getContext("2d").drawImage(canvas, 0, 0); }
  update(dt) { this.t += dt; if (this.t > 0.6) setScene(this.next()); }
  draw(c) {
    c.drawImage(this.snap, 0, 0);
    const n = Math.floor(this.t / 0.6 * 12);
    c.fillStyle = "#000";
    for (let y = 0; y < H; y += 15) for (let x = 0; x < W; x += 16) if (((x / 16 + y / 15) % 12) < n) c.fillRect(x, y, 16, 15);
    if (this.t < 0.15) { c.fillStyle = "rgba(255,255,255,0.7)"; c.fillRect(0, 0, W, H); }
  }
}

class GameOverScene {
  enter() {
    this.t = 0; stopMusic();
    const can = hasSave();
    this.menu = new Menu([{ label: can ? "Continuar do último save" : "Recomeçar", id: "load" }, { label: "Título", id: "title" }],
      { x: W / 2 - 80, y: 110, w: 160, rows: 2, onPick: (it) => {
        if (it.id === "title") return setScene(new TitleScene());
        const d = load();
        if (d) { game.hero = d.hero; game.stats = d.stats || game.stats; }
        else game.hero = newHero("Aria");
        setScene(new WorldScene({ banner: true }));
      } });
  }
  update(dt) { this.t += dt; if (this.t > 1) this.menu.update(); }
  draw(c) {
    c.fillStyle = "#12060c"; c.fillRect(0, 0, W, H);
    c.globalAlpha = Math.min(1, this.t);
    text(c, "Aria caiu...", W / 2, 50, { align: "center", size: 26, font: "Pixelify Sans", color: "#e07070" });
    text(c, "Mas a esperança de Brumavale ainda não se apagou.", W / 2, 84, { align: "center", color: "#b8b2d6" });
    c.globalAlpha = 1;
    if (this.t > 1) this.menu.draw(c);
  }
}

class EndingScene {
  enter() {
    this.t = 0;
    playMusic("final");
    const h = game.hero, s = game.stats, t = Math.floor(s.playTime);
    this.lines = [
      ["O Rei Lich Morthal se desfaz em cinzas.", "#f6f1e7"],
      ["Aria ergue o Cristal da Aurora", "#f6f1e7"],
      ["e a luz volta a Brumavale.", "#f6f1e7"],
      null,
      [`Nível ${h.level} · ${s.battles} batalhas · ${Math.floor(t / 60)} min ${t % 60} s`, "#f0c044"],
      null,
      ["A Coroa de Cinzas", "#f6e7c1", "title"],
      ["jogo de Samara Paloma", "#b8b2d6"],
      ["fontes Pixelify Sans e VT323 (OFL)", "#8c87ad"],
      null,
      ["Obrigada por jogar!", "#7ee787"]
    ];
    save(h, s);
  }
  update(dt) {
    this.t += dt;
    if (this.t > 14 && input.hit("ok")) setScene(new TitleScene());
  }
  draw(c) {
    const g = c.createLinearGradient(0, 0, 0, H);
    const k = Math.min(1, this.t / 6);
    g.addColorStop(0, `rgb(${11 + 110 * k},${10 + 150 * k},${30 + 190 * k})`); g.addColorStop(1, `rgb(${74 + 160 * k},${51 + 150 * k},${96 + 80 * k})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const s = sprite("crystal");
    const glow = c.createRadialGradient(W / 2, 40, 2, W / 2, 40, 60);
    glow.addColorStop(0, "rgba(255,255,240,0.9)"); glow.addColorStop(1, "rgba(255,255,240,0)");
    c.fillStyle = glow; c.fillRect(0, 0, W, H);
    c.drawImage(s, W / 2 - 16, 22 + Math.sin(this.t * 2) * 2, 32, 32);
    let y = Math.max(62, 190 - this.t * 12);
    for (const ln of this.lines) {
      if (!ln) { y += 6; continue; }
      const [str, col, kind] = ln;
      const big = kind === "title";
      if (y < H - 6) text(c, str, W / 2, y, { align: "center", color: col, size: big ? 18 : 15, font: big ? "Pixelify Sans" : "VT323" });
      y += big ? 17 : 11;
    }
    if (this.t > 14) text(c, "Z: voltar ao título", W - 8, 6, { align: "right", size: 13, color: "#3a3550", shadow: null });
  }
}

// ============================================================ laço principal
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (input.hit("mute") && !(game.scene instanceof WorldScene)) toggleMute();
  game.scene.update(dt);
  ctx.imageSmoothingEnabled = false;
  game.scene.draw(ctx);
  input.endFrame();
  requestAnimationFrame(frame);
}

function fit() {
  const s = Math.max(1, Math.min(Math.floor(innerWidth / W) || 1, Math.floor((innerHeight - (matchMedia("(pointer: coarse)").matches ? 170 : 0)) / H) || 1));
  const scale = innerWidth < W * 2 ? Math.min(innerWidth / W, (innerHeight * 0.6) / H) : s;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}

canvas.width = W; canvas.height = H;
addEventListener("resize", fit);
fit();
input.onFirst = () => { initAudio(); input.onFirst = null; };
bindTouch(document);
document.fonts.load('16px "VT323"').then(() => document.fonts.load('16px "Pixelify Sans"')).finally(() => {
  setScene(new TitleScene());
  requestAnimationFrame(frame);
});

// ganchos para testes automáticos (não interferem no jogo)
window.__rpg = { game, setScene, WorldScene, TitleScene, EndingScene, BattleScene, newHero, MAPS };
