// Salvar e carregar no navegador (localStorage), com proteção contra dados quebrados.
const KEY = "coroa-de-cinzas:save:v1";

export function save(hero, stats) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ hero, stats, at: Date.now() }));
    return true;
  } catch { return false; }
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d.hero || typeof d.hero.level !== "number") return null;
    return d;
  } catch { return null; }
}

export function hasSave() { return !!load(); }
export function clearSave() { try { localStorage.removeItem(KEY); } catch { /* sem armazenamento */ } }
