// Wygląd bohaterów: głowy z wymiennych części (zrobione w Blenderze), kolory, zarost, malunki i sylwetka
import * as T from 'three';
import { M } from './world.js';
export const SKINS = {
  czlowiek: ['#f3c3a0', '#e3a981', '#c98a5e', '#a36a42', '#7c4b2e', '#573422'],
  elf: ['#f6d6bd', '#e8c0a0', '#d9c4e6', '#bcd3e6', '#b08562', '#7d6086'],
  krasnolud: ['#e79a78', '#d88763', '#efb394', '#b26f4c', '#9a9590', '#784a34'],
  ork: ['#7aa653', '#5a8a48', '#94a05a', '#6d827a', '#a8644a', '#4c6838'],
};
export const HAIRC = [['Blond', '#d9a94e'], ['Miodowy', '#b97a36'], ['Brąz', '#7a4a26'], ['Ciemny brąz', '#48290f'], ['Czarny', '#1f1a1e'], ['Rudy', '#c4501a'], ['Miedziany', '#8f3314'], ['Siwy', '#9a9794'], ['Biały', '#e6e2da'], ['Granatowy', '#2f4a8c'], ['Zielony', '#3f7a3c'], ['Fioletowy', '#6d3f96']];
export const EYES = ['#17141c', '#2c62c4', '#2f8a44', '#8a5320', '#c23322', '#d69a12', '#7b36c0', '#1f9a9a'];
export const PAINTC = ['#a11f1f', '#1f57a8', '#e8e2d4', '#1d1a20', '#2f8a44', '#d99a1c', '#7a34b0', '#8c4a3c'];
export const CLOTH = [['Klasowy', ''], ['Czerwony', '#ff8d80'], ['Niebieski', '#8db4ff'], ['Zielony', '#9ee08a'], ['Fioletowy', '#d0a0ff'], ['Złoty', '#ffd98a'], ['Turkusowy', '#86e0d2'], ['Ciemny', '#8c8a9c'], ['Różowy', '#ffaed0']];
export const HAIRS = [['', 'Bez włosów'], ['krotkie', 'Krótkie'], ['rozwiane', 'Rozwiane'], ['dlugie', 'Długie'], ['kucyk', 'Kucyk'], ['kok', 'Kok'], ['warkocze', 'Warkocze'], ['loki', 'Loki'], ['irokez', 'Irokez'], ['wojownik', 'Wojownik']];
export const BEARDS = [['', 'Bez brody'], ['zarost', 'Zarost'], ['wasy', 'Wąsy'], ['krotka', 'Krótka'], ['kozia', 'Kozia'], ['dluga', 'Długa'], ['krasnoludzka', 'Krasnoludzka'], ['warkocze', 'W warkocze'], ['rozwidlona', 'Rozwidlona']];
export const PAINTS = [['', 'Czysta'], ['blizna', 'Blizna'], ['pasy', 'Pasy'], ['wojna', 'Maska'], ['runa', 'Runa'], ['polowa', 'Pół twarzy'], ['lza', 'Łzy']];
export const BUILDS = [['0', 'Szczupła'], ['1', 'Zwykła'], ['2', 'Krzepka']], HEIGHTS = [['0', 'Niski'], ['1', 'Średni'], ['2', 'Wysoki']];
const R = n => Math.floor(Math.random() * n), has = (l, v) => l.some(q => q[0] === v);
// Domyślny wygląd rasy. Stare zapisy (bez pola lk) też go dostają.
export function defLook(race, sex, beard) {
  const k = sex === 'k', d = race === 'krasnolud', o = race === 'ork', e = race === 'elf';
  return { sk: 0, h: k ? (d ? 'warkocze' : o ? 'wojownik' : 'dlugie') : d ? 'wojownik' : o ? 'irokez' : e ? 'dlugie' : 'krotkie', hc: d ? 5 : o ? 4 : e ? 0 : k ? 3 : 2, b: k ? '' : d ? 'warkocze' : beard ? 'dluga' : '', ec: e ? 2 : o ? 5 : 0, p: o ? 'pasy' : '', pc: o ? 3 : 0, bd: 1, ht: 1, oc: 0 };
}
export function cleanLook(l, race, sex, beard) {
  const d = defLook(race, sex, beard); if (!l || typeof l !== 'object') return d; const n = (v, m, q) => Number.isInteger(+v) && +v >= 0 && +v < m ? +v : q;
  return { sk: n(l.sk, 6, 0), h: has(HAIRS, l.h) ? l.h : d.h, hc: n(l.hc, HAIRC.length, d.hc), b: sex === 'k' ? '' : has(BEARDS, l.b) ? l.b : d.b, ec: n(l.ec, EYES.length, 0), p: has(PAINTS, l.p) ? l.p : '', pc: n(l.pc, PAINTC.length, 0), bd: n(l.bd, 3, 1), ht: n(l.ht, 3, 1), oc: n(l.oc, CLOTH.length, 0) };
}
export function randLook(race, sex) { const p = l => l[R(l.length)][0]; return cleanLook({ sk: R(6), h: Math.random() < 0.06 ? '' : HAIRS[1 + R(HAIRS.length - 1)][0], hc: R(Math.random() < 0.8 ? 9 : 12), b: sex === 'k' ? '' : race === 'krasnolud' ? BEARDS[3 + R(6)][0] : race === 'elf' ? '' : p(BEARDS), ec: R(EYES.length), p: Math.random() < 0.5 ? '' : p(PAINTS), pc: R(PAINTC.length), bd: R(3), ht: R(3), oc: R(CLOTH.length) }, race, sex); }
let SRC; const LOW = {}, LONG = { dlugie: 1, warkocze: 1, wojownik: 1, kucyk: 1 };
const part = n => { if (!SRC) { SRC = {}; M.looks.traverse(o => { if (o.isMesh) SRC[(o.parent.name.startsWith('L_') ? o.parent.name : o.name).slice(2)] = o; }); } return SRC[n]; };
// Pod hełmem zostają tylko włosy poniżej jego krawędzi
function low(o, y) {
  const k = o.uuid + y; if (LOW[k]) return LOW[k]; const g = o.geometry, p = g.attributes.position, ix = g.index, v = new T.Vector3(), out = []; o.updateMatrix();
  const Y = i => v.fromBufferAttribute(p, i).applyMatrix4(o.matrix).y; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (Math.max(Y(a), Y(b), Y(c)) < y) out.push(a, b, c); }
  const n = new T.BufferGeometry(); for (const q in g.attributes) n.setAttribute(q, g.attributes[q]); n.setIndex(out); return LOW[k] = n;
}
// Składa głowę na kości 'head'. cover: 0 odkryta, 1 hełm, 2 kapelusz, 3 kaptur
export function buildHead(a, L, cover) {
  const hb = a.bone('head'), l = L.lk, k = L.sex === 'k', race = L.race, dw = race === 'krasnolud', ork = race === 'ork', S = SKINS[race] || SKINS.czlowiek; if (!hb) return;
  hb.children.filter(c => c.userData.lk).forEach(c => hb.remove(c)); const g = new T.Group(); g.userData.lk = 1; hb.add(g); const mats = {}; a.mats = a.mats.filter(m => !m.userData.lk);
  const mat = (key, col, rough = 0.85) => { if (mats[key]) return mats[key]; const m = new T.MeshStandardMaterial({ color: col, roughness: rough, metalness: 0 }); if (key === 'gold') { m.metalness = 0.35; m.emissive.set('#5a3a08'); m.emissiveIntensity = 0.5; } m.userData = { e: m.emissive.clone(), ei: m.emissiveIntensity, lk: 1 }; a.mats.push(m); return mats[key] = m; };
  const add = (n, m, cut) => { const o = part(n); if (!o) return null; const c = new T.Mesh(cut ? low(o, cut) : o.geometry, m); c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.castShadow = true; c.receiveShadow = true; c.name = 'lk_' + n; g.add(c); return c; };
  const skin = mat('skin', S[l.sk]), hair = mat('hair', HAIRC[l.hc][1], 0.75), s = k ? 'k' : 'm', gold = () => mat('gold', '#e0a63a', 0.45); m2(skin);
  function m2(m) { m.side = T.DoubleSide; }
  add('face_m', skin); add('ear_' + (race === 'elf' ? 'e' : ork ? 'o' : s), skin); { const n = add('nose_' + (dw ? 'd' : ork && !k ? 'o' : s), skin); if (dw && k && n) { const q = new T.Group(); g.add(q); q.position.set(0, 0.4, 0.5); q.scale.setScalar(0.74); n.position.sub(q.position); q.add(n); } } add('eye_' + s, mat('eye', EYES[l.ec], 0.3)); if (cover !== 3) add(dw && !k ? 'brow_d' : 'brow_' + s, hair); if (ork) { add('tusk', mat('white', '#f3e8cc', 0.6)); }
  if (dw && !l.p) add('cheek', mat('cheek', new T.Color(S[l.sk]).lerp(new T.Color('#c0392b'), 0.26)));
  if (l.p) add('p_' + l.p, mat('paint', l.p === 'blizna' && !l.pc ? new T.Color(S[l.sk]).lerp(new T.Color('#8a2020'), 0.55) : PAINTC[l.pc]));
  if (l.b) { hair.side = T.DoubleSide; add('b_' + l.b, hair); const q = 'b_' + l.b + '_g'; if (part(q)) add(q, gold()); }
  if (l.h) { hair.side = T.DoubleSide; const cut = cover === 1 ? 0.3 : cover === 2 ? 0.62 : 0; if (cover !== 3 && (!cover || cover === 2 || LONG[l.h])) { add('h_' + l.h, hair, cut); const q = 'h_' + l.h + '_g'; if (part(q)) add(q, gold(), cut); } }
  if (cover === 3) add('hood', mat('hood', CLOTH[l.oc][1] ? new T.Color(CLOTH[l.oc][1]).multiplyScalar(0.5) : '#2f6b4a')).material.side = T.DoubleSide;
  return g;
}
// Czarodzieje mają gołe dłonie w tej samej siatce co rękawy, więc wydzielamy je i dajemy im kolor skóry
const HANDS = {};
export function hands(a, L) {
  const col = (SKINS[L.race] || SKINS.czlowiek)[L.lk.sk], list = []; a.o.traverse(c => { if (c.isSkinnedMesh && /^Mage_Arm/.test(c.name)) list.push(c); }); if (!list.length) return;
  const m = new T.MeshStandardMaterial({ color: col, roughness: 0.85 }); m.userData = { e: m.emissive.clone(), ei: 1 }; a.mats.push(m);
  for (const c of list) {
    const H = HANDS[c.name] ||= (() => { const g = c.geometry, uv = g.attributes.uv, ix = g.index, A = [], B = [], v = new T.Vector2(), t = c.material.map; t?.updateMatrix(); for (let i = 0; i < ix.count; i += 3) { const q = [0, 1, 2].map(k => ix.getX(i + k)); v.fromBufferAttribute(uv, q[0]); if (t) v.applyMatrix3(t.matrix); (v.x > 0.935 && v.x < 0.97 && v.y > 0.6 && v.y < 0.7 ? B : A).push(...q); } return [A, B].map(l => { const n = new T.BufferGeometry(); for (const q in g.attributes) n.setAttribute(q, g.attributes[q]); n.setIndex(l); return n; }); })();
    c.geometry = H[0]; const s = new T.SkinnedMesh(H[1], m); s.name = 'lk_hand'; s.castShadow = true; s.frustumCulled = false; s.position.copy(c.position); s.quaternion.copy(c.quaternion); s.scale.copy(c.scale); s.bind(c.skeleton, c.bindMatrix); c.parent.add(s);
  }
}
// Sylwetka: krasnolud ma krótkie nogi, szeroki tors i dużą głowę
export function shape(a, L, sc) {
  const l = L.lk, dw = L.race === 'krasnolud', b = [0.93, 1, 1.09][l.bd], h = [0.95, 1, 1.05][l.ht], ch = a.bone('chest'), hd = a.bone('head');
  if (dw) { a.g.scale.set(0.94 * h, 0.76 * h, 0.94 * h); ch?.scale.setScalar(1.24 * b); hd?.scale.set(0.98 / b, 1.1 / b, 0.98 / b); } else { a.g.scale.set(sc[0] * h, sc[1] * h, sc[2] * h); ch?.scale.setScalar(b); hd?.scale.setScalar(1 / b); }
}
