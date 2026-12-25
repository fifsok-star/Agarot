// Muzyka i dźwięki tworzone na żywo (Web Audio), bez plików
let ac, mus, sfx, rev, amb, hall, mode = '', step = 0, next = 0;
export const vol = { music: 0.5, sfx: 0.7, amb: 0.6 };
/* Nagrania: sounds.js wczytuje się po pierwszym dotknięciu, żeby nie opóźniać startu */
const BUF = {}; let ready = 0;
async function loadBank() {
  if (ready) return; ready = 1; try {
    const { IDX, DATA } = await import('./sounds.js'), bin = Uint8Array.from(atob(DATA), c => c.charCodeAt(0)), names = Object.keys(IDX).sort((a, b) => (a.startsWith('a_') ? 1 : 0) - (b.startsWith('a_') ? 1 : 0));
    for (let i = 0; i < names.length; i += 12) await Promise.all(names.slice(i, i + 12).map(async n => { try { BUF[n] = await Promise.all(IDX[n].map(([o, l]) => new Promise((ok, no) => ac.decodeAudioData(bin.slice(o, o + l).buffer, ok, no)))); } catch { /* bez tego dźwięku */ } })); ready = 2;
  } catch (e) { console.warn('dźwięki', e); }
}
const EAR = { x: 0, z: 0, rx: 1, rz: 0 }; let live = 0; const cnt = {};
export function ear(x, z, yaw) { EAR.x = x; EAR.z = z; EAR.rx = Math.cos(yaw); EAR.rz = -Math.sin(yaw); }
// Odgrywa nagranie. Z pozycją cichnie z odległością i przesuwa się w stereo.
function sample(n, x, z, rate, v) {
  const l = BUF[n]; let g = v, pan = 0; if (x !== undefined && x !== null) { const dx = x - EAR.x, dz = z - EAR.z, d = Math.hypot(dx, dz); if (d > 42) return; g *= 1 / (1 + (d / 13) ** 2); pan = Math.max(-0.8, Math.min(0.8, (dx * EAR.rx + dz * EAR.rz) / 15)); }
  if (live > 30 || (cnt[n] || 0) > 4) return; const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = l[Math.floor(Math.random() * l.length)]; s.playbackRate.value = rate * (n === 'rune' ? 1 : 0.95 + Math.random() * 0.1); a.gain.value = g; s.connect(a); let o = a; if (pan && ac.createStereoPanner) { o = ac.createStereoPanner(); o.pan.value = pan; a.connect(o); } o.connect(sfx); live++; cnt[n] = (cnt[n] || 0) + 1; s.onended = () => { live--; cnt[n]--; }; s.start();
}
// Tło krainy: pętla sklejana na zakładkę
let ambN = '', ambG = null, ambT = 0, fireG = null, fireT = 0; export function ambient(n) { if (n === ambN) return; ambN = n; if (ambG) { ambG.gain.setTargetAtTime(0, ac.currentTime, 0.7); ambG = null; } ambT = 0; }
export function hearth(v) { if (ac && fireG) fireG.gain.setTargetAtTime(v, ac.currentTime, 0.3); }
function loop(n, out, at) { const b = BUF[n]?.[0]; if (!b) return at; if (at > ac.currentTime + 1) return at; const t = Math.max(at, ac.currentTime + 0.05), s = ac.createBufferSource(), a = ac.createGain(), X = 1.6, D = b.duration; s.buffer = b; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(1, t + X); a.gain.setValueAtTime(1, t + D - X); a.gain.linearRampToValueAtTime(0, t + D - 0.05); s.connect(a).connect(out); s.start(t); return t + D - X; }
function ambTick() { if (ambN && BUF[ambN]) { if (!ambG) { ambG = ac.createGain(); ambG.connect(amb); } ambT = loop(ambN, ambG, ambT); } if (BUF.a_ogien) { if (!fireG) { fireG = ac.createGain(); fireG.gain.value = 0; fireG.connect(amb); } fireT = loop('a_ogien', fireG, fireT); } }
export function setHall(v) { if (ac && hall) hall.gain.setTargetAtTime(v, ac.currentTime, 0.4); }
export function initAudio() {
  if (ac) { ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    mus = ac.createGain(); sfx = ac.createGain(); rev = ac.createConvolver();
    const L = ac.sampleRate * 2.4, b = ac.createBuffer(2, L, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3; }
    rev.buffer = b; const rg = ac.createGain(); rg.gain.value = 0.35; rev.connect(rg).connect(mus);
    amb = ac.createGain(); amb.connect(comp); hall = ac.createGain(); hall.gain.value = 0; const hr = ac.createConvolver(); hr.buffer = b; sfx.connect(hall); hall.connect(hr).connect(comp); mus.connect(comp); sfx.connect(comp); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18; setVol(); loadBank(); next = ac.currentTime + 0.1; setInterval(tick, 60);
  } catch { ac = null; }
}
export function setVol() { if (ac) { mus.gain.value = vol.music * 0.55; sfx.gain.value = vol.sfx * 1.6; amb.gain.value = vol.amb * 1.6; } }
export function pauseAudio(p) { if (ac) p ? ac.suspend() : ac.resume(); }
export function music(m) { if (m !== mode) { mode = m; step = 0; if (ac) next = Math.max(next, ac.currentTime + 0.05); } }
const hz = n => 440 * 2 ** ((n - 69) / 12);
function tone(t, n, len, type, g, cut = 3000, wet = 0.5, att = 0.01) {
  const o = ac.createOscillator(), a = ac.createGain(), f = ac.createBiquadFilter();
  o.type = type; o.frequency.value = hz(n); f.type = 'lowpass'; f.frequency.value = cut;
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + att); a.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(f).connect(a); a.connect(mus); if (wet) a.connect(rev); o.start(t); o.stop(t + len + 0.05);
}
let nb; function noise() { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; return s; }
function drum(t, f, len, g, out = mus) {
  const o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.35, t + len);
  a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(a).connect(out); if (out === mus) a.connect(rev); o.start(t); o.stop(t + len);
}
function hiss(t, len, g, f0, f1, out = mus, q = 1) {
  const s = noise(), f = ac.createBiquadFilter(), a = ac.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
  a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(f).connect(a).connect(out); s.start(t, Math.random()); s.stop(t + len);
}
// Każdy utwór: tempo i akordy (nuty MIDI). Krok = szesnastka.
const SONG = {
  las: { bpm: 72, ch: [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]] },
  zycie: { bpm: 88, ch: [[48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69], [41, 57, 60, 65]] },
  pustynia: { bpm: 84, ch: [[38, 50, 54, 57], [39, 51, 55, 58], [38, 50, 57, 62], [36, 48, 55, 58]] }, gory: { bpm: 66, ch: [[40, 52, 55, 59], [36, 48, 55, 60], [38, 50, 57, 62], [35, 47, 54, 59]] }, lod: { bpm: 60, ch: [[45, 57, 64, 71], [41, 57, 60, 67], [38, 57, 62, 65], [40, 56, 59, 64]] }, cytadela: { bpm: 96, ch: [[36, 48, 51, 55], [37, 49, 52, 56], [36, 48, 51, 58], [34, 46, 50, 53]] }, loch: { bpm: 78, ch: [[33, 45, 48, 52], [32, 44, 47, 51], [33, 45, 51, 54], [28, 40, 47, 50]] },
  final: { bpm: 162, ch: [[36, 48, 51, 55], [36, 48, 51, 56], [32, 48, 51, 56], [34, 46, 50, 53], [36, 48, 51, 55], [39, 51, 55, 58], [41, 48, 53, 56], [31, 47, 50, 55]] },
  boss: { bpm: 148, ch: [[38, 50, 53, 57], [38, 50, 53, 58], [34, 50, 53, 58], [36, 48, 52, 55], [38, 50, 53, 57], [41, 53, 57, 60], [43, 50, 55, 58], [33, 49, 52, 57]] },
};
function tick() {
  if (ac.state === 'running') ambTick();
  const s = SONG[mode]; if (!s || ac.state !== 'running') return;
  if (next < ac.currentTime) next = ac.currentTime + 0.02;
  while (next < ac.currentTime + 0.25) { note(s, step, next); next += 60 / s.bpm / 4; step++; }
}
function perc(n, t, g) { const b = BUF[n]?.[0]; if (!b) return; const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = b; a.gain.value = g; s.connect(a).connect(mus); s.start(t); }
function note(s, i, t) {
  const bar = Math.floor(i / 16), k = i % 16, c = s.ch[bar % s.ch.length], L = 60 / s.bpm * 4;
  if (mode === 'boss' || mode === 'final') {
    if (k % 2 === 0) tone(t, c[0] + (k % 8 === 6 ? 7 : k % 8 === 4 ? 12 : 0), 0.19, 'sawtooth', 0.16, 900, 0.1);
    if ([0, 3, 6, 10, 12].includes(k)) { drum(t, k ? 95 : 70, 0.28, 0.45); perc(k ? 'perc_hi' : 'perc_lo', t, k ? 0.5 : 0.8); } if (k === 0 && bar % 8 === 0) perc('perc_big', t, 0.5); if (bar % 8 === 7 && k === 8) perc('perc_roll', t, 0.4); if (k % 4 === 2) hiss(t, 0.05, 0.1, 7000, 5000); if (k === 4 || k === 12) hiss(t, 0.16, 0.24, 1800, 700);
    if (k === 0) for (const n of c.slice(1)) { tone(t, n + 12, L * 1.02, 'sawtooth', 0.035, 1600, 0.7, 0.12); tone(t, n + 12.08, L, 'sawtooth', 0.03, 1500, 0.7, 0.12); }
    const mel = [0, , , 1, , , 2, , 3, , , 2, , 1, , ,][k]; if (bar % 8 >= 4 && mel !== undefined) tone(t, c[mel] + 24, 0.4, 'square', 0.05, 2400, 0.8);
  } else {
    if (k === 0) { for (const n of c) tone(t, n, L * 1.3, 'triangle', 0.075, 900, 0.8, 0.9); tone(t, c[0] - 12, L * 1.1, 'sine', 0.16, 300, 0, 0.4); }
    const live = mode === 'zycie', pat = live ? [0, 2, 1, 3, 2, 1, 3, 2] : [0, -1, 2, -1, 1, 3, -1, -1];
    if (k % 2 === 0) { const p = pat[(k / 2 + bar * 3) % 8]; if (p >= 0) tone(t, c[p] + 12 + (bar % 2 && k > 8 ? 12 : 0), 1.3, 'triangle', live ? 0.09 : 0.065, 2600, 0.9); }
    if (live && k % 8 === 0) drum(t, 80, 0.2, 0.18); if (!live && k === 12 && bar % 4 === 3) hiss(t, 2, 0.03, 300, 900);
  }
}
let last = {}; const ALIAS = { holy: 'k_heal', fire: 'f_fire', roar: 'bossroar', loot: 'take', cast: 'bolt_mag', arrow: 'bow' };
export function play(n, x, z, rate = 1, v = 1) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime; if (ready === 2) n = ALIAS[n] || n; if (t - (last[n] || 0) < 0.045) return; last[n] = t; if (BUF[n]) return sample(n, x, z, rate, v); if (ready === 2) return;
  v = 0.9 + Math.random() * 0.2; const bl = (f, d, g = 0.2, ty = 'sine') => { const o = ac.createOscillator(), a = ac.createGain(); o.type = ty; o.frequency.value = f; a.gain.setValueAtTime(g, t + d); a.gain.exponentialRampToValueAtTime(0.001, t + d + 0.5); o.connect(a).connect(sfx); o.start(t + d); o.stop(t + d + 0.55); };
  ({
    swing: () => hiss(t, 0.16, 0.4, 900 * v, 2600, sfx, 1.5), hit: () => { drum(t, 190 * v, 0.12, 0.7, sfx); hiss(t, 0.08, 0.6, 3000, 700, sfx); },
    crit: () => { drum(t, 240, 0.18, 0.9, sfx); hiss(t, 0.14, 0.8, 5000, 900, sfx); bl(1200, 0, 0.1, 'triangle'); }, hurt: () => { drum(t, 120 * v, 0.2, 0.8, sfx); hiss(t, 0.1, 0.3, 900, 300, sfx); },
    die: () => { hiss(t, 0.35, 0.4, 1200, 160, sfx); drum(t, 90, 0.3, 0.5, sfx); }, gold: () => { bl(1500 * v, 0, 0.12); bl(2100 * v, 0.06, 0.1); },
    loot: () => [660, 880, 1100].forEach((f, i) => bl(f, i * 0.07, 0.14, 'triangle')), leg: () => [440, 554, 659, 880, 1108, 1318].forEach((f, i) => bl(f, i * 0.09, 0.2, 'triangle')),
    level: () => [523, 659, 784, 1046].forEach((f, i) => bl(f, i * 0.1, 0.22, 'triangle')), ui: () => bl(700, 0, 0.05, 'triangle'), heal: () => [520, 780].forEach((f, i) => bl(f, i * 0.1, 0.15)),
    bash: () => { drum(t, 130, 0.3, 1, sfx); hiss(t, 0.2, 0.5, 2200, 500, sfx, 4); }, holy: () => { [392, 587, 784].forEach((f, i) => bl(f, i * 0.03, 0.18)); hiss(t, 0.6, 0.15, 5000, 9000, sfx); },
    boom: () => { drum(t, 80, 0.7, 1.2, sfx); hiss(t, 0.7, 0.9, 1400, 90, sfx); }, dodge: () => hiss(t, 0.2, 0.3, 500, 1500, sfx), zap: () => { hiss(t, 0.18, 0.6, 6000, 1800, sfx, 2); bl(180 * v, 0, 0.18, 'sawtooth'); }, arrow: () => { hiss(t, 0.12, 0.35, 2600, 5200, sfx, 3); drum(t, 260, 0.06, 0.3, sfx); }, cast: () => { bl(620 * v, 0, 0.09, 'triangle'); bl(930 * v, 0.03, 0.07, 'triangle'); hiss(t, 0.15, 0.12, 1500, 4000, sfx); }, chat: () => bl(880, 0, 0.08), shot: () => { bl(300 * v, 0, 0.16, 'sawtooth'); hiss(t, 0.2, 0.2, 2000, 600, sfx); },
    fire: () => hiss(t, 1.5, 0.8, 500, 900, sfx, 0.5), smith: () => [0, 0.16].forEach(d => { hiss(t + d, 0.05, 0.5, 6000, 3000, sfx); bl(1700, d, 0.12, 'triangle'); }), shatter: () => { hiss(t, 0.5, 0.7, 7000, 1500, sfx, 3); [1900, 1400, 1000].forEach((f, i) => bl(f, i * 0.05, 0.12, 'triangle')); },
    roar: () => { const o = ac.createOscillator(), a = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 1.6); f.frequency.value = 700; a.gain.setValueAtTime(0.001, t); a.gain.linearRampToValueAtTime(0.7, t + 0.2); a.gain.exponentialRampToValueAtTime(0.001, t + 1.7); o.connect(f).connect(a).connect(sfx); o.start(t); o.stop(t + 1.8); hiss(t, 1.6, 0.9, 700, 150, sfx, 0.6); },
  })[n]?.();
}

export const audioInfo = () => ({ ready, state: ac?.state, live, amb: ambN, n: Object.keys(BUF).length, ac, sfx, mus, bus: amb });
