// Cena de batalha: menus de comando e a animação dos eventos de battle.js.
import { act, createBattle, living } from "./battle.js";
import { ITEMS, SPELLS, knownSpells } from "./data.js";
import { input } from "./input.js";
import { playMusic, sfx } from "./audio.js";
import { bar, box, characterFrame, sprite, text, wrap, W, H } from "./render.js";
import { Menu } from "./ui.js";

const ENEMY_SCALE = 2;

export class BattleScene {
  constructor(game, enemyIds, { bg = "floresta", boss = false, onEnd }) {
    this.game = game;
    this.b = createBattle(game.hero, enemyIds, game.rng);
    this.bg = bg; this.onEnd = onEnd;
    this.t = 0; this.phase = "intro";
    this.queue = []; this.msg = ""; this.wait = 0;
    this.fx = []; this.shake = 0; this.flash = 0; this.heroFlash = 0;
    this.shownHp = game.hero.hp; this.shownMp = game.hero.mp;
    this.vis = this.b.enemies.map((e) => ({ hp: e.hp, alpha: 1, flash: 0, lunge: 0 }));
    this.layout();
    const names = [...new Set(this.b.enemies.map((e) => e.name.replace(/ [ABC]$/, "")))].join(" e ");
    this.msg = this.b.boss ? `${this.b.enemies[0].name} desafia você!` : `${names} ${this.b.enemies.length > 1 ? "apareceram" : "apareceu"}!`;
    playMusic(boss || this.b.boss ? "chefe" : "batalha");
    this.game.stats.battles += 1;
  }

  layout() {
    const es = this.b.enemies;
    const widths = es.map((e) => sprite(e.sprite).width * ENEMY_SCALE);
    const total = widths.reduce((a, b) => a + b, 0) + (es.length - 1) * 10;
    let x = 120 - total / 2;
    this.pos = es.map((e, i) => {
      const s = sprite(e.sprite);
      const p = { x: Math.round(x), y: Math.round(98 - s.height * ENEMY_SCALE), w: s.width * ENEMY_SCALE, h: s.height * ENEMY_SCALE };
      x += widths[i] + 10;
      return p;
    });
  }

  // ------------------------------------------------------------ comandos
  commandMenu() {
    const hero = this.game.hero;
    this.phase = "command";
    this.menu = new Menu([
      { label: "Atacar", id: "attack" },
      { label: "Magia", id: "spell", disabled: !knownSpells(hero).length },
      { label: "Itens", id: "item", disabled: !Object.values(hero.items).some((n) => n > 0) },
      { label: "Defender", id: "defend" },
      { label: "Fugir", id: "flee", disabled: this.b.boss }
    ], { x: 8, y: H - 82, w: 90, rows: 5, onPick: (it) => this.pick(it.id) });
  }

  pick(id) {
    const hero = this.game.hero;
    if (id === "attack") return this.chooseTarget((t) => this.run({ type: "attack", target: t }));
    if (id === "defend") return this.run({ type: "defend" });
    if (id === "flee") return this.run({ type: "flee" });
    if (id === "spell") {
      this.phase = "sub";
      this.menu = new Menu(knownSpells(hero).map((s) => ({ label: SPELLS[s].name, right: `${SPELLS[s].mp} PM`, id: s,
        disabled: hero.mp < SPELLS[s].mp, info: SPELLS[s].text })),
      { x: 8, y: H - 82, w: 152, rows: 5, onBack: () => this.commandMenu(), onPick: (it) => {
        const sp = SPELLS[it.id];
        if (sp.kind === "heal" || sp.all) this.run({ type: "spell", id: it.id, target: 0 });
        else this.chooseTarget((t) => this.run({ type: "spell", id: it.id, target: t }), () => this.pick("spell"));
      } });
    }
    if (id === "item") {
      this.phase = "sub";
      this.menu = new Menu(Object.entries(hero.items).filter(([, n]) => n > 0).map(([k, n]) => ({ label: ITEMS[k].name, right: `x${n}`, id: k, info: ITEMS[k].text })),
        { x: 8, y: H - 82, w: 130, rows: 5, onBack: () => this.commandMenu(), onPick: (it) => this.run({ type: "item", id: it.id }) });
    }
  }

  chooseTarget(done, back = () => this.commandMenu()) {
    const alive = this.b.enemies.map((e, i) => (e.alive ? i : -1)).filter((i) => i >= 0);
    if (alive.length === 1) return done(alive[0]);
    this.phase = "target";
    this.target = { list: alive, k: 0, done, back };
  }

  run(action) {
    this.menu = null;
    this.queue = act(this.b, action);
    this.phase = "anim";
    this.wait = 0;
  }

  // ------------------------------------------------------------ eventos
  next() {
    const ev = this.queue.shift();
    if (!ev) {
      if (this.b.outcome) return;
      this.msg = "";
      return this.commandMenu();
    }
    const hero = this.game.hero;
    switch (ev.kind) {
      case "text":
        this.msg = ev.text; this.wait = 0.85;
        if (ev.anim) this.animate(ev);
        break;
      case "damage":
        if (ev.target === "hero") {
          this.shake = 0.35; this.heroFlash = 0.4; sfx.hurt();
          this.float(262, 66, `-${ev.amount}`, "#ff6b6b");
        } else {
          const v = this.vis[ev.target], p = this.pos[ev.target];
          v.flash = 0.35; ev.crit ? sfx.crit() : sfx.hit();
          v.hp = this.b.enemies[ev.target].hp;
          this.float(p.x + p.w / 2, p.y + 4, `${ev.amount}`, ev.weak ? "#ffd166" : "#ffffff", ev.weak ? "FRAQUEZA!" : ev.crit ? "CRÍTICO!" : null);
        }
        this.wait = 0.45;
        break;
      case "heal":
        if (ev.target === "hero") this.float(262, 66, `+${ev.amount}`, "#7ee787");
        else { const p = this.pos[ev.target]; this.vis[ev.target].hp = this.b.enemies[ev.target].hp; this.float(p.x + p.w / 2, p.y, `+${ev.amount}`, "#7ee787"); }
        sfx.heal(); this.wait = 0.4;
        break;
      case "mp":
        this.wait = 0.05;
        break;
      case "defeat":
        this.vis[ev.target].dying = true; this.msg = ev.text; this.wait = 0.8;
        break;
      case "end":
        this.phase = "end"; this.endEv = ev;
        if (ev.outcome === "win") playMusic("vitoria");
        this.wait = 0.5;
        break;
    }
    if (ev.text && ev.text.includes("subiu para o nível")) sfx.levelup();
    this.shownMp = hero.mp;
  }

  animate(ev) {
    const targetPos = (i) => this.pos[i] || this.pos[0];
    if (ev.actor === "hero") {
      if (["fogo", "raio", "luz"].includes(ev.anim)) {
        sfx[ev.anim]();
        living(this.b).concat(this.b.enemies.filter((e) => !e.alive)).forEach((e) => {
          const p = targetPos(e.uid);
          this.fx.push({ type: ev.anim, x: p.x + p.w / 2, y: p.y + p.h / 2, t: 0, life: 0.6 });
        });
      } else if (ev.anim === "slash") {
        this.heroLunge = 0.25;
      } else if (ev.anim === "heal") {
        this.fx.push({ type: "sparkle", x: 262, y: 70, t: 0, life: 0.7 });
      } else if (ev.anim === "guard") {
        this.fx.push({ type: "shield", x: 262, y: 70, t: 0, life: 0.6 });
      }
    } else if (typeof ev.actor === "number") {
      this.vis[ev.actor].lunge = 0.3;
      if (ev.anim === "rage") { this.flash = 0.5; sfx.crit(); }
      if (ev.anim === "spell") this.fx.push({ type: "dark", x: 262, y: 70, t: 0, life: 0.6 });
    }
    if (ev.anim === "levelup") this.fx.push({ type: "sparkle", x: 262, y: 70, t: 0, life: 1 });
  }

  float(x, y, str, color, tag = null) {
    this.fx.push({ type: "num", x, y, str, color, tag, t: 0, life: 0.9 });
  }

  // ------------------------------------------------------------ laço
  update(dt) {
    this.t += dt;
    this.shake = Math.max(0, this.shake - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.heroFlash = Math.max(0, this.heroFlash - dt);
    this.heroLunge = Math.max(0, (this.heroLunge || 0) - dt);
    for (const v of this.vis) {
      v.flash = Math.max(0, v.flash - dt);
      v.lunge = Math.max(0, v.lunge - dt);
      if (v.dying) v.alpha = Math.max(0, v.alpha - dt * 2);
    }
    this.fx = this.fx.filter((f) => (f.t += dt) < f.life);
    const hero = this.game.hero;
    this.shownHp += (hero.hp - this.shownHp) * Math.min(1, dt * 8);

    if (this.phase === "intro") {
      if (this.t > 1.1 || (this.t > 0.4 && input.hit("ok"))) { this.msg = ""; this.commandMenu(); }
      return;
    }
    if (this.phase === "command" || this.phase === "sub") { this.menu.update(); return; }
    if (this.phase === "target") {
      const tg = this.target;
      if (input.hit("left") || input.hit("up")) { tg.k = (tg.k + tg.list.length - 1) % tg.list.length; sfx.cursor(); }
      if (input.hit("right") || input.hit("down")) { tg.k = (tg.k + 1) % tg.list.length; sfx.cursor(); }
      if (input.hit("ok")) { sfx.ok(); tg.done(tg.list[tg.k]); }
      else if (input.hit("back")) { sfx.back(); tg.back(); }
      return;
    }
    if (this.phase === "anim") {
      this.wait -= dt;
      if (this.wait <= 0 || (input.hit("ok") && this.wait < 0.6)) this.next();
      return;
    }
    if (this.phase === "end") {
      this.wait -= dt;
      if (this.queue.length) { if (this.wait <= 0 || input.hit("ok")) { const ev = this.queue.shift(); if (ev.text) { this.msg = ev.text; this.wait = 1; } } return; }
      if (this.wait <= 0 && (input.hit("ok") || this.endEv.outcome === "fled")) this.onEnd(this.endEv.outcome, this.endEv);
    }
  }

  // ------------------------------------------------------------ desenho
  drawBackground(ctx) {
    if (this.bg === "cripta") {
      const g = ctx.createLinearGradient(0, 0, 0, 120);
      g.addColorStop(0, "#0c0a17"); g.addColorStop(1, "#2a2440");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, 120);
      ctx.fillStyle = "#1a1630";
      for (let x = 0; x < W; x += 40) { ctx.fillRect(x + 8, 20, 18, 80); ctx.fillStyle = "#231e3d"; ctx.fillRect(x + 10, 20, 4, 80); ctx.fillStyle = "#1a1630"; }
      ctx.fillStyle = "#3a3550"; ctx.fillRect(0, 98, W, 22);
      ctx.fillStyle = "#2c2840"; for (let x = 0; x < W; x += 16) ctx.fillRect(x, 98, 1, 22);
      for (const x of [40, 160, 280]) { const fl = 0.6 + 0.4 * Math.sin(this.t * 9 + x); ctx.fillStyle = `rgba(255,154,46,${0.18 * fl})`; ctx.beginPath(); ctx.arc(x, 40, 26, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#ffb84d"; ctx.fillRect(x - 1, 36, 3, 5); }
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, 120);
      g.addColorStop(0, "#7ec3e8"); g.addColorStop(1, "#cfe8c4");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, 120);
      ctx.fillStyle = "#3f7d3a";
      for (let x = -10; x < W; x += 22) { const h = 30 + ((x * 37) % 23); ctx.beginPath(); ctx.moveTo(x, 80); ctx.lineTo(x + 12, 80 - h); ctx.lineTo(x + 24, 80); ctx.fill(); }
      ctx.fillStyle = "#2f6b3a"; ctx.fillRect(0, 78, W, 6);
      ctx.fillStyle = "#5a9e4b"; ctx.fillRect(0, 84, W, 36);
      ctx.fillStyle = "#4c8c41"; for (let i = 0; i < 40; i++) ctx.fillRect((i * 53) % W, 86 + ((i * 29) % 30), 2, 1);
    }
  }

  draw(ctx) {
    const sx = this.shake > 0 ? Math.round((Math.random() - 0.5) * 6) : 0;
    const sy = this.shake > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
    ctx.save(); ctx.translate(sx, sy);
    this.drawBackground(ctx);

    // inimigos
    this.b.enemies.forEach((e, i) => {
      const v = this.vis[i], p = this.pos[i];
      if (v.alpha <= 0) return;
      const bob = Math.round(Math.sin(this.t * 3 + i) * 1.5);
      const lx = v.lunge > 0 ? Math.round(Math.sin((v.lunge / 0.3) * Math.PI) * 10) : 0;
      ctx.globalAlpha = v.alpha;
      const s = v.flash > 0 && Math.floor(v.flash * 20) % 2 === 0 ? sprite(e.sprite, { tint: "#ffffff" }) : sprite(e.sprite);
      ctx.drawImage(s, p.x + lx, p.y + bob, p.w, p.h);
      ctx.globalAlpha = 1;
      if (v.alpha > 0.5 && e.alive) bar(ctx, p.x + p.w / 2 - 16, p.y + p.h + 3, 32, 4, v.hp / e.maxHp, e.boss ? "#c77dff" : "#ff6b6b");
      if (this.phase === "target" && this.target.list[this.target.k] === i) {
        const ay = p.y - 8 + Math.round(Math.sin(this.t * 8) * 2);
        ctx.fillStyle = "#f6f1e7"; ctx.fillRect(p.x + p.w / 2 - 3, ay, 7, 2); ctx.fillRect(p.x + p.w / 2 - 2, ay + 2, 5, 2); ctx.fillRect(p.x + p.w / 2 - 1, ay + 4, 3, 2);
        text(ctx, e.name, p.x + p.w / 2, p.y - 22, { align: "center" });
      }
    });

    // heroína (de lado, olhando para os inimigos)
    const hero = this.game.hero;
    const lunge = this.heroLunge > 0 ? Math.round(Math.sin((this.heroLunge / 0.25) * Math.PI) * -14) : 0;
    const step = Math.floor(this.t * 3) % 2;
    let hs = characterFrame("hero", "left", step);
    if (this.heroFlash > 0 && Math.floor(this.heroFlash * 20) % 2 === 0) hs = sprite("hero_side", { flip: true, tint: "#ff6b6b" });
    ctx.drawImage(hs, 246 + lunge, 62, 32, 32);

    // efeitos
    for (const f of this.fx) this.drawFx(ctx, f);
    ctx.restore();
    if (this.flash > 0) { ctx.fillStyle = `rgba(200,40,60,${this.flash * 0.6})`; ctx.fillRect(0, 0, W, H); }

    // painel de baixo
    box(ctx, 0, H - 60 + 0, W, 60);
    box(ctx, W - 112, H - 60, 112, 60);
    text(ctx, `${hero.name}  Nv ${hero.level}`, W - 104, H - 54, { color: "#f0c044" });
    text(ctx, "PV", W - 104, H - 40); bar(ctx, W - 86, H - 36, 74, 6, this.shownHp / hero.maxHp, this.shownHp / hero.maxHp < 0.3 ? "#ff6b6b" : "#7ee787");
    text(ctx, `${Math.round(this.shownHp)}/${hero.maxHp}`, W - 12, H - 32, { align: "right", size: 12 });
    text(ctx, "PM", W - 104, H - 22); bar(ctx, W - 86, H - 18, 74, 6, hero.mp / hero.maxMp, "#6aa3e0");
    text(ctx, `${hero.mp}/${hero.maxMp}`, W - 12, H - 14, { align: "right", size: 12 });
    if (this.menu && (this.phase === "command" || this.phase === "sub")) {
      this.menu.draw(ctx);
      if (this.phase === "command") text(ctx, "O que fazer?", 108, H - 52, { color: "#d8d3e8" });
    } else if (this.msg) {
      wrap(ctx, this.msg, W - 132).slice(0, 3).forEach((ln, k) => text(ctx, ln, 10, H - 52 + k * 13));
      if (this.phase === "end" && !this.queue.length && this.wait <= 0 && this.endEv.outcome !== "fled") text(ctx, "Z: continuar", W - 122, H - 16, { align: "right", color: "#9a95b8", size: 14 });
    } else if (this.phase === "target") {
      text(ctx, "Escolha o alvo e aperte Z.", 10, H - 52);
    }
  }

  drawFx(ctx, f) {
    const k = f.t / f.life;
    if (f.type === "num") {
      const y = f.y - 10 - k * 14;
      ctx.globalAlpha = 1 - Math.max(0, k - 0.6) / 0.4;
      text(ctx, f.str, f.x, y, { align: "center", size: 20, color: f.color, font: "Pixelify Sans" });
      if (f.tag) text(ctx, f.tag, f.x, y - 12, { align: "center", size: 12, color: f.color });
      ctx.globalAlpha = 1;
    } else if (f.type === "fogo") {
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4 + f.t * 6, r = 4 + k * 18 * ((i % 3) + 1) / 3;
        ctx.fillStyle = i % 3 ? "#ff9a2e" : "#ffe07a";
        ctx.fillRect(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r - k * 10, 3, 3);
      }
    } else if (f.type === "raio") {
      ctx.strokeStyle = k < 0.5 ? "#ffffff" : "#ffe07a"; ctx.lineWidth = 2;
      ctx.beginPath(); let x = f.x, y = f.y - 60; ctx.moveTo(x, y);
      for (let i = 0; i < 6; i++) { x += (Math.sin(i * 7 + f.t * 40) * 8); y += 11; ctx.lineTo(x, y); }
      ctx.stroke();
    } else if (f.type === "luz") {
      const w = 22 * (1 - Math.abs(k - 0.5) * 2) + 4;
      ctx.fillStyle = "rgba(255,250,220,0.85)"; ctx.fillRect(f.x - w / 2, 0, w, f.y + 20);
      ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(f.x - w / 4, 0, w / 2, f.y + 20);
    } else if (f.type === "sparkle") {
      for (let i = 0; i < 8; i++) {
        const a = i * 0.8 + k * 3, r = 14 + i % 3 * 4;
        ctx.fillStyle = i % 2 ? "#7ee787" : "#ffffff";
        ctx.fillRect(f.x + Math.cos(a) * r, f.y - k * 20 + Math.sin(a) * r, 2, 2);
      }
    } else if (f.type === "shield") {
      ctx.strokeStyle = `rgba(160,200,255,${1 - k})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.x, f.y + 6, 18 + k * 4, 0, Math.PI * 2); ctx.stroke();
    } else if (f.type === "dark") {
      for (let i = 0; i < 10; i++) {
        const a = i * 0.63, r = 26 * (1 - k);
        ctx.fillStyle = "#7a55ad";
        ctx.fillRect(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 3, 3);
      }
    }
  }
}
