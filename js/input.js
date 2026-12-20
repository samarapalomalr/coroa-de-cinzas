// Teclado e controles de toque, com "apertou agora" separado de "está segurando".
const KEYMAP = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  KeyZ: "ok", Enter: "ok", Space: "ok", KeyX: "back", Escape: "back", Backspace: "back", KeyC: "menu", KeyM: "mute"
};
const held = new Set();
const pressed = new Set();
export const input = {
  isDown: (a) => held.has(a),
  hit: (a) => pressed.has(a),
  endFrame: () => pressed.clear(),
  press(a) { if (!held.has(a)) pressed.add(a); held.add(a); },
  release(a) { held.delete(a); },
  any: () => pressed.size > 0,
  onFirst: null
};
addEventListener("keydown", (e) => {
  const a = KEYMAP[e.code];
  if (!a) return;
  e.preventDefault();
  if (!e.repeat) input.press(a);
  input.onFirst && input.onFirst();
});
addEventListener("keyup", (e) => { const a = KEYMAP[e.code]; if (a) input.release(a); });
addEventListener("blur", () => held.clear());

/** Botões na tela (celular): data-act="up|down|left|right|ok|back|menu". */
export function bindTouch(root) {
  root.querySelectorAll("[data-act]").forEach((el) => {
    const a = el.dataset.act;
    const down = (e) => { e.preventDefault(); input.press(a); el.classList.add("on"); input.onFirst && input.onFirst(); };
    const up = (e) => { e.preventDefault(); input.release(a); el.classList.remove("on"); };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", up);
  });
}
