// Caixa de diálogo com efeito de máquina de escrever e menus de lista.
import { input } from "./input.js";
import { sfx } from "./audio.js";
import { box, text, wrap, W, H } from "./render.js";

export class Dialog {
  /** pages: lista de textos; speaker: nome mostrado em cima da caixa. */
  constructor(pages, { speaker = null, onDone = null } = {}) {
    this.pages = pages; this.speaker = speaker; this.onDone = onDone;
    this.i = 0; this.shown = 0; this.done = false; this.blink = 0;
  }
  update(dt) {
    this.blink += dt;
    const full = this.pages[this.i].length;
    if (this.shown < full) {
      this.shown = Math.min(full, this.shown + dt * 48);
      if (input.hit("ok") || input.hit("back")) this.shown = full;
      return;
    }
    if (input.hit("ok") || input.hit("back")) {
      sfx.cursor();
      this.i += 1; this.shown = 0;
      if (this.i >= this.pages.length) { this.done = true; this.onDone && this.onDone(); }
    }
  }
  draw(ctx) {
    if (this.done) return;
    const x = 8, y = H - 62, w = W - 16, h = 56;
    box(ctx, x, y, w, h);
    if (this.speaker) {
      ctx.font = '16px "VT323", monospace';
      const tw = ctx.measureText(this.speaker).width + 14;
      box(ctx, x + 6, y - 13, tw, 17);
      text(ctx, this.speaker, x + 13, y - 11, { color: "#f0c044" });
    }
    const lines = wrap(ctx, this.pages[this.i], w - 22);
    let left = Math.floor(this.shown);
    lines.slice(0, 3).forEach((ln, k) => {
      const part = ln.slice(0, Math.max(0, left));
      left -= ln.length + 1;
      text(ctx, part, x + 11, y + 8 + k * 14);
    });
    if (this.shown >= this.pages[this.i].length && Math.floor(this.blink * 3) % 2 === 0) {
      ctx.fillStyle = "#f6f1e7";
      ctx.fillRect(x + w - 16, y + h - 12, 6, 2); ctx.fillRect(x + w - 15, y + h - 10, 4, 2); ctx.fillRect(x + w - 14, y + h - 8, 2, 2);
    }
  }
}

/** Lista vertical de opções com cursor. items: [{label, right?, disabled?, info?}] */
export class Menu {
  constructor(items, { x, y, w, title = null, onPick, onBack = null, rows = 6 }) {
    Object.assign(this, { items, x, y, w, title, onPick, onBack, rows });
    this.i = 0; this.top = 0;
  }
  update() {
    const n = this.items.length;
    if (input.hit("up")) { this.i = (this.i + n - 1) % n; sfx.cursor(); }
    if (input.hit("down")) { this.i = (this.i + 1) % n; sfx.cursor(); }
    if (this.i < this.top) this.top = this.i;
    if (this.i >= this.top + this.rows) this.top = this.i - this.rows + 1;
    if (input.hit("ok")) {
      const it = this.items[this.i];
      if (it.disabled) { sfx.back(); return; }
      sfx.ok(); this.onPick(it, this.i);
    } else if (input.hit("back") && this.onBack) { sfx.back(); this.onBack(); }
  }
  draw(ctx) {
    const shown = Math.min(this.rows, this.items.length);
    const h = shown * 14 + 12 + (this.title ? 14 : 0);
    box(ctx, this.x, this.y, this.w, h);
    let yy = this.y + 6;
    if (this.title) { text(ctx, this.title, this.x + 10, yy, { color: "#f0c044" }); yy += 14; }
    this.items.slice(this.top, this.top + shown).forEach((it, k) => {
      const idx = this.top + k;
      const sel = idx === this.i;
      if (sel) {
        ctx.fillStyle = "#f6f1e7";
        ctx.fillRect(this.x + 6, yy + 5, 2, 6); ctx.fillRect(this.x + 8, yy + 6, 2, 4); ctx.fillRect(this.x + 10, yy + 7, 1, 2);
      }
      text(ctx, it.label, this.x + 14, yy, { color: it.disabled ? "#7d7a92" : sel ? "#ffffff" : "#d8d3e8" });
      if (it.right != null) text(ctx, String(it.right), this.x + this.w - 9, yy, { align: "right", color: it.disabled ? "#7d7a92" : "#d8d3e8" });
      yy += 14;
    });
    if (this.items.length > shown) {
      if (this.top > 0) text(ctx, "▲", this.x + this.w - 12, this.y + 2, { size: 10 });
      if (this.top + shown < this.items.length) text(ctx, "▼", this.x + this.w - 12, this.y + h - 12, { size: 10 });
    }
    const info = this.items[this.i] && this.items[this.i].info;
    if (info) {
      box(ctx, 8, 6, W - 16, 26);
      text(ctx, info, 18, 12);
    }
  }
}
