// Som 8-bit sintetizado com Web Audio: efeitos e músicas curtas em loop.
let pending = null;
let ac = null, master = null, musicGain = null, muted = false, current = null, timer = null;

export function initAudio() {
  if (ac) return;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.18; master.connect(ac.destination);
    musicGain = ac.createGain(); musicGain.gain.value = 0.55; musicGain.connect(master);
  } catch { ac = null; }
  if (ac && pending) { const p = pending; pending = null; playMusic(p); }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.18;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, { type = "square", vol = 0.5, slide = 0, when = 0, dest = null } = {}) {
  if (!ac) return;
  const t = ac.currentTime + when;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(dest || master);
  o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.4, when = 0) {
  if (!ac) return;
  const t = ac.currentTime + when;
  const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; g.gain.value = vol; s.connect(g); g.connect(master); s.start(t);
}

export const sfx = {
  cursor: () => tone(880, 0.05, { vol: 0.25 }),
  ok: () => { tone(660, 0.06, { vol: 0.3 }); tone(990, 0.08, { vol: 0.3, when: 0.05 }); },
  back: () => tone(440, 0.07, { vol: 0.25, slide: -120 }),
  hit: () => { noise(0.12, 0.5); tone(140, 0.12, { type: "square", vol: 0.3, slide: -60 }); },
  crit: () => { noise(0.2, 0.7); tone(220, 0.2, { vol: 0.4, slide: -150 }); },
  hurt: () => { noise(0.15, 0.5); tone(110, 0.18, { type: "sawtooth", vol: 0.3, slide: -50 }); },
  fogo: () => { noise(0.35, 0.5); tone(300, 0.35, { type: "sawtooth", vol: 0.25, slide: 400 }); },
  raio: () => { for (let i = 0; i < 4; i++) tone(1200 - i * 200, 0.06, { vol: 0.25, when: i * 0.05 }); noise(0.25, 0.4, 0.1); },
  luz: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, { type: "triangle", vol: 0.35, when: i * 0.06 })),
  heal: () => [523, 659, 784].forEach((f, i) => tone(f, 0.18, { type: "triangle", vol: 0.35, when: i * 0.07 })),
  levelup: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { vol: 0.3, when: i * 0.1 })),
  chest: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.14, { vol: 0.3, when: i * 0.08 })),
  encounter: () => { for (let i = 0; i < 6; i++) tone(200 + i * 120, 0.06, { vol: 0.25, when: i * 0.04 }); },
  step: () => tone(90, 0.03, { type: "triangle", vol: 0.15 })
};

// músicas: [nota, duração em batidas]; "-" é pausa. Notas no formato C4, D#5...
const SONGS = {
  title: { bpm: 84, lead: "E4 2 G4 2 B4 2 E5 4 D5 2 B4 2 C5 4 A4 4 - 2 G4 2 A4 2 B4 6 - 2", bass: "E2 8 C3 8 A2 8 B2 8" },
  vila: { bpm: 112, lead: "C5 1 E5 1 G5 2 E5 1 D5 1 C5 2 D5 1 E5 1 D5 1 C5 1 A4 4 G4 1 A4 1 C5 2 D5 1 E5 1 G5 2 E5 2 D5 2 C5 4", bass: "C3 4 A2 4 F2 4 G2 4 C3 4 A2 4 F2 4 G2 4" },
  floresta: { bpm: 96, lead: "A4 2 C5 1 D5 1 E5 2 D5 1 C5 1 D5 4 C5 2 A4 2 G4 2 A4 1 C5 1 A4 6 - 2", bass: "A2 4 F2 4 G2 4 E2 4 A2 4 F2 4 E2 8" },
  cripta: { bpm: 72, lead: "D4 3 F4 1 A4 2 G#4 2 A4 4 - 2 D5 2 C5 2 A4 2 F4 2 E4 6 - 2", bass: "D2 8 A#1 8 C2 8 A1 8" },
  batalha: { bpm: 150, lead: "A4 1 A4 1 C5 1 A4 1 D5 1 A4 1 E5 2 D5 1 C5 1 A4 1 G4 1 A4 4 F4 1 G4 1 A4 1 C5 1 B4 2 G#4 2 A4 4", bass: "A2 2 A2 2 F2 2 F2 2 G2 2 G2 2 E2 2 E2 2" },
  chefe: { bpm: 160, lead: "D5 1 D5 1 A#4 1 A4 1 G4 1 A4 1 A#4 2 A4 1 G4 1 F4 1 E4 1 D4 4 F4 1 G4 1 A4 2 C#5 2 D5 4", bass: "D2 2 D2 2 A#1 2 A#1 2 C2 2 C2 2 A1 2 A1 2" },
  vitoria: { bpm: 140, lead: "C5 1 C5 1 C5 1 C5 3 G#4 3 A#4 3 C5 2 A#4 1 C5 6", bass: "C3 6 G#2 3 A#2 3 C3 6", once: true },
  final: { bpm: 90, lead: "C5 2 E5 2 G5 4 F5 2 E5 2 D5 4 C5 2 D5 2 E5 2 G5 2 C6 8", bass: "C3 8 F2 8 G2 8 C3 8" }
};
const NOTE = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
const freq = (n) => { const m = n.match(/^([A-G]#?)(\d)$/); return 440 * 2 ** ((NOTE[m[1]] + (Number(m[2]) + 1) * 12 - 69) / 12); };
const parse = (s) => { const t = s.split(" "); const out = []; for (let i = 0; i < t.length; i += 2) out.push([t[i], Number(t[i + 1])]); return out; };

export function playMusic(name) {
  if (!ac) { pending = name; return; }
  if (current === name) return;
  stopMusic();
  current = name;
  const song = SONGS[name];
  if (!song) return;
  const beat = 60 / song.bpm;
  const lead = parse(song.lead), bass = parse(song.bass);
  const len = lead.reduce((s, [, d]) => s + d, 0) * beat;
  const schedule = () => {
    let t = 0;
    for (const [n, d] of lead) { if (n !== "-") tone(freq(n), d * beat * 0.9, { type: "square", vol: 0.16, when: t, dest: musicGain }); t += d * beat; }
    t = 0;
    for (const [n, d] of bass) { if (n !== "-") tone(freq(n), d * beat * 0.95, { type: "triangle", vol: 0.32, when: t, dest: musicGain }); t += d * beat; }
  };
  schedule();
  if (!song.once) timer = setInterval(schedule, len * 1000);
}
export function stopMusic() { clearInterval(timer); timer = null; current = null; pending = null; }
