import * as T from 'three';
import { RACES, CLOAKS, DIFF, SKILLS, TREE, RAR, SLOTS, STAT, BASES, PRE, SUF, LEG, FX, MOBS, QUESTS, TALK } from './data.js';
import { loadAll, buildWorld, lifeMat, prop, PROPS, glow, Particles, U, M, AREAS, solids, inWorld, grass, heart } from './world.js';
import { Actor, graft } from './actor.js';
import { initPhysics, stepPhysics, addBreakables, breakables, posOf, smash, bones, shatter, blast } from './physics.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { initAudio, music, play, vol, setVol, pauseAudio } from './audio.js';

const $ = i => document.getElementById(i), R = Math.random, pick = a => a[Math.floor(R() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), show = (e, v) => $(e).classList.toggle('hide', !v), KEY = 'agarot-v1';

/* ---------- Ustawienia i zapis ---------- */
const coarse = matchMedia('(pointer:coarse)').matches;
const SET = { quality: coarse ? 'srednia' : 'wysoka', shadows: true, scale: 1, grass: true, music: 0.5, sfx: 0.7, zoom: 1, shake: true, nums: true, fps: false, bloom: !coarse, cam: 'izo', sens: 1 };
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* brak miejsca lub blokada */ } } };
Object.assign(SET, store.get(KEY + '-set'));
let P = null; // stan gracza
const newHero = o => ({ v: 1, name: 'Rycerz', race: 'czlowiek', sex: 'm', beard: false, helm: true, cloak: 0, diff: 'normalny', lvl: 1, xp: 0, pts: 0, gold: 30, pots: 3, tree: {}, bag: [], eq: {}, q: { g1: 0 }, done: [], life: false, tier: 0, uid: 1, gate: false, ...o });
const save = () => { if (P && !DEMO) store.set(KEY, P); };
const DEMO = false;

/* ---------- Scena ---------- */
const rn = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
rn.outputColorSpace = T.SRGBColorSpace; rn.toneMapping = T.ACESFilmicToneMapping; rn.toneMappingExposure = 1.25; rn.shadowMap.type = T.PCFShadowMap;
const sc = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.5, 160), ov = $('ov'), cx = ov.getContext('2d');
sc.fog = new T.Fog('#3a3f52', 26, 64); sc.background = new T.Color('#3a3f52');
const hemi = new T.HemisphereLight('#c3c8f0', '#4b4152', 1.5), sun = new T.DirectionalLight('#dcd2ff', 2.1); sc.add(hemi, sun, sun.target);
sun.castShadow = true; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; const sh = sun.shadow.camera; sh.left = sh.bottom = -26; sh.right = sh.top = 26; sh.near = 1; sh.far = 90;
const torch = new T.PointLight('#ffd9a0', 14, 13, 1.6); sc.add(torch); const fire = new T.PointLight('#ff9340', 60, 22, 1.7); fire.position.set(0, 2, 64); sc.add(fire);
let W = 1, H = 1, DPR = 1, comp = null, bloomP;
function draw() { if (!SET.bloom) return rn.render(sc, cam); if (!comp) { comp = new EffectComposer(rn, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 })); comp.addPass(new RenderPass(sc, cam)); bloomP = new UnrealBloomPass(new T.Vector2(W / 2, H / 2), 0.34, 0.5, 1.15); comp.addPass(bloomP); comp.addPass(new OutputPass()); comp.setPixelRatio(rn.getPixelRatio()); comp.setSize(W, H); } comp.render(); }
function resize() {
  W = innerWidth; H = innerHeight; const q = { niska: 0.75, srednia: 1.25, wysoka: 1.75, ultra: 2.5 }[SET.quality];
  rn.setPixelRatio(Math.min(devicePixelRatio, q) * SET.scale); rn.setSize(W, H, false); if (comp) { comp.setPixelRatio(rn.getPixelRatio()); comp.setSize(W, H); } DPR = Math.min(devicePixelRatio, 2); ov.width = W * DPR; ov.height = H * DPR; cam.aspect = W / H; cam.fov = W < H ? 54 : 42; cam.updateProjectionMatrix(); if (parts) parts.mat.uniforms.h.value = H * rn.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360));
}
function applySet() {
  store.set(KEY + '-set', SET); vol.music = SET.music; vol.sfx = SET.sfx; setVol(); const sz = { niska: 1024, srednia: 1024, wysoka: 2048, ultra: 4096 }[SET.quality];
  if (rn.shadowMap.enabled !== SET.shadows) { rn.shadowMap.enabled = SET.shadows; sc.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
  if (sun.shadow.mapSize.x !== sz) { sun.shadow.mapSize.set(sz, sz); sun.shadow.map?.dispose(); sun.shadow.map = null; } sun.castShadow = SET.shadows;
  grass.forEach(g => { g.visible = SET.grass; }); resize();
}
let parts;

/* ---------- Stan świata ---------- */
let hero, state = 'load', time = 0, shake = 0, slow = 0, paused = false, mobs = [], shots = [], tele = [], drops = [], texts = [], things = [], zones = [], npcs = [], boss = null, bossOn = false, barrier, wave = 0;
const pl = { x: 0, z: 58, r: 0.5, a: Math.PI, hp: 100, mp: 50, cds: [0, 0, 0, 0], dodge: 0, atk: 0, combo: 0, inv: 0, hurt: 0, slowT: 0, lastStand: 0, pot: 0, dead: 0, nova: 0 };
let S = {}; // policzone statystyki

function stats() {
  const r = RACES[P.race], t = k => P.tree[k] || 0, s = { dmg: 6 + (P.lvl - 1) * 1.7, armor: 0, hp: 100 + (P.lvl - 1) * 14, crit: 5 + (r.crit || 0), haste: 0, leech: r.leech || 0, regen: 3, power: 0, fx: {}, spd: 1 };
  for (const k in P.eq) { const i = P.eq[k]; if (!i) continue; for (const a in i.st) s[a] += val(i, a); if (i.fx) s.fx[i.fx] = 1; if (k === 'bron') s.spd = i.spd || 1; }
  s.dmg *= (1 + t('sila') * 0.06) * (r.dmg || 1); s.hp = Math.round(s.hp * (1 + t('hart') * 0.08) * (r.hp || 1)); s.armor *= 1 + t('mur') * 0.12; s.crit += t('kat') * 4; s.regen *= 1 + t('skupienie') * 0.12;
  s.mp = 50 + P.lvl * 5; s.move = 6.4 * (r.spd || 1) * (s.fx.swift ? 1.15 : 1); S = s; pl.hp = Math.min(pl.hp, s.hp); return s;
}
const val = (i, a) => { const v = i.st[a] * (1 + (['dmg', 'armor', 'hp'].includes(a) ? 0.08 : 0.04) * (i.up || 0)); return a === 'dmg' || a === 'armor' || a === 'hp' ? Math.round(v) : Math.round(v * 10) / 10; };

/* ---------- Przedmioty ---------- */
function makeItem(lvl, luck = 0, min = 0) {
  const x = R() * 100 / (1 + luck * 0.6 + DIFF[P.diff].loot * 0.4), rr = Math.max(min, x < 1.6 ? 3 : x < 10 ? 2 : x < 38 ? 1 : 0), rar = RAR[rr];
  let b, n, fx, mdl; const k = (1 + (lvl - 1) * 0.2) * rar.m;
  if (rr === 3) { const l = pick(LEG); b = pick(BASES.filter(q => q.s === l.s && (!l.mdl || q.mdl === (l.b || l.mdl)))) || pick(BASES.filter(q => q.s === l.s)); n = l.n; fx = l.fx; mdl = l.mdl; } else { b = pick(BASES); mdl = b.mdl; n = b.n; }
  const st = {}; for (const a of ['dmg', 'armor', 'hp']) if (b[a]) st[a] = Math.max(1, Math.round(b[a] * k * (0.88 + R() * 0.28)));
  const add = a => { st[a] = (st[a] || 0) + ({ dmg: 2 * k, armor: 3 * k, hp: 9 * k, crit: 2 + rr + R() * 2, haste: 4 + rr * 2 + R() * 4, leech: 0.6 + rr * 0.5, regen: 0.6 + rr * 0.5 + lvl * 0.05, power: 5 + rr * 4 + R() * 4 })[a]; };
  if (rar.aff) { const p = pick(PRE); if (rr < 3) { n = p[0][b.g] + ' ' + n[0].toLowerCase() + n.slice(1); if (rr > 1) n += ' ' + pick(SUF); } add(p[1]); for (let i = 1; i < rar.aff; i++) add(pick(Object.keys(STAT))); }
  for (const a in st) st[a] = Math.round(st[a] * 10) / 10;
  return { id: P.uid++, n, s: b.s, r: rr, lvl, st, up: 0, mdl, spd: b.spd, fx };
}
const price = i => Math.round((6 + i.lvl * 4) * (1 + i.r * 1.6) * (1 + (i.up || 0) * 0.3)), upCost = i => Math.round((18 + i.lvl * 9) * (1 + i.r * 0.7) * 1.45 ** (i.up || 0) * (RACES[P.race].smith || 1));
const score = i => Object.keys(i.st).reduce((s, a) => s + val(i, a) * ({ dmg: 5, armor: 2, hp: 0.8, crit: 3, haste: 2.5, leech: 9, regen: 6, power: 2 })[a], 0) * (i.spd ? 0.4 + i.spd * 0.6 : 1) + (i.fx ? 25 : 0);

/* ---------- Bohater ---------- */
function buildHero() {
  if (hero) { sc.remove(hero.g); } const r = RACES[P.race]; hero = new Actor('knight', 0.92); hero.g.scale.set(...r.sc); sc.add(hero.g);
  const src = P.sex === 'k' ? 'mage' : P.beard ? 'barbarian' : null;
  if (src) { const h = hero.part(/^Knight_Head$/); h.forEach(o => { o.visible = false; }); graft(hero, src, src === 'mage' ? /^Mage_Head$/ : /^Barbarian_Head$/); }
  hero.o.traverse(c => { if (c.isMesh && /_Head$/.test(c.name)) c.material.color.set(r.skin); if (c.isMesh && /_Cape$/.test(c.name) && P.cloak) { c.material.map = null; c.material.color.set(CLOAKS[P.cloak]); c.material.needsUpdate = true; } });
  hero.part(/^Knight_Helmet$/).forEach(o => { o.visible = P.helm; });
  const hb = hero.bone('head'), cone = (rad, h, col, x, y, z, rx, rz) => { const m = new T.Mesh(new T.ConeGeometry(rad, h, 6), new T.MeshStandardMaterial({ color: col, roughness: 0.8, flatShading: true })); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; hb.add(m); };
  if (P.race === 'elf' && !P.helm) for (const s of [-1, 1]) cone(0.13, 0.62, '#eab48e', s * 0.66, 0.5, -0.06, -0.35, -s * 1.15);
  if (P.race === 'ork') for (const s of [-1, 1]) cone(0.055, 0.24, '#fff4d8', s * 0.17, 0.27, 0.5, 0.15, -s * 0.12);
  hero.g.position.set(pl.x, 0, pl.z); hero.g.rotation.y = pl.a; gear();
}
// Pancerz z Blendera jest zrobiony w przestrzeni całej postaci, więc cofamy przekształcenie kości z pozy T
let bindInv; const SETB = { h: ['head'], a: ['chest'] };
function wear(a, name, bone) { if (!bindInv) { bindInv = {}; M.knight.updateMatrixWorld(true); M.knight.traverse(o => { if (o.isBone || /^(head|chest|upperarm[lr])$/.test(o.name)) bindInv[o.name] = o.matrixWorld.clone().invert(); }); } const g = new T.Group(); g.userData.armor = 1; g.matrixAutoUpdate = false; g.matrix.copy(bindInv[bone]); const o = prop(name); o.position.set(0, 0, 0); if (bone === 'head') { o.scale.multiplyScalar(1.06); o.position.y = -0.105; } g.add(o); a.bone(bone).add(g); }
function dress(a, helm, armor) { const old = []; a.o.traverse(c => { if (c.userData.armor) old.push(c); }); old.forEach(c => c.parent.remove(c)); if (helm) wear(a, helm, 'head'); if (armor) { const k = armor.slice(2); wear(a, armor, 'chest'); wear(a, 'n_' + k + '_l', 'upperarml'); wear(a, 'n_' + k + '_r', 'upperarmr'); } }
function gear() {
  const hm = P.eq.helm?.mdl; dress(hero, P.helm && hm ? hm : null, P.eq.zbroja?.mdl); hero.part(/^Knight_Helmet$/).forEach(o => { o.visible = P.helm && !hm; });
  const w = P.eq.bron, s = P.eq.tarcza; const m = hero.hold('r', w ? w.mdl : 'sword_1handed', /2handed|gniew|przysiega|kosa|halabarda|mlot/.test(w?.mdl) ? 0.85 : 1); hero.hold('l', s ? s.mdl : 'shield_round');
  if (m && w && w.r >= 2) { const g = glow(RAR[w.r].c, 1.5, w.r > 2 ? 0.5 : 0.35); g.position.y = 0.8; m.add(g); }
}
const heroPos = () => hero.g.position.set(pl.x, 0, pl.z);

/* ---------- Potwory ---------- */
function spawn(type, x, z, lvl, o = {}) {
  const d = MOBS[type], df = DIFF[P.diff], k = 1.25 + (lvl - 1) * 0.34, a = new Actor(d.mdl, d.sc * (d.mdl === 'wolf' ? 0.95 : d.mdl === 'spider' ? 0.95 : 0.86)); if (d.tint) a.tint(d.tint);
  if (d.wpn) a.hold('r', d.wpn); if (d.shd) a.hold('l', d.shd); if (d.helm) dress(a, d.helm); a.g.position.set(x, 0, z); a.g.rotation.y = R() * 6; sc.add(a.g); a.mx.update(R());
  if (d.elite) { const g = glow('#c65cff', 4 * d.sc, 0.35); g.position.y = 1; a.g.add(g); }
  const m = { type, d, n: d.n, x, z, hx: x, hz: z, r: d.r, h: d.h, hp: d.hp * k * df.hp, max: d.hp * k * df.hp, dmg: d.dmg * (1.1 + (lvl - 1) * 0.2) * df.dmg, lvl, act: a, st: 'idle', t: R() * 3, cd: R(), stun: 0, burn: 0, a: a.g.rotation.y, wx: x, wz: z, kx: 0, kz: 0, ...o };
  mobs.push(m); return m;
}
const CL = { wolf: { idle: 'idle-alert', run: 'run', walk: 'walk', atk: ['bite'], die: 'death' }, spider: { idle: 'idle', run: 'walk', walk: 'walk', atk: ['attack'], die: 'death' }, sk: { idle: 'Idle_Combat', run: 'Running_A', walk: 'Walking_D_Skeletons', atk: ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal'], die: 'Death_A' } };
const clips = m => CL[m.d.mdl] || CL.sk;
const CAMPS = [['wilk', -38, 30, 9, 13, 1], ['wilk', 8, 28, 2, 6, 1], ['wilk', -14, 12, 3, 7, 2], ['alfa', -44, 26, 1, 1, 3], ['pajak', 42, 10, 8, 13, 2], ['pajak', 18, 14, 3, 6, 2], ['matka', 46, 5, 1, 1, 4], ['kosciej', -28, -20, 6, 13, 4], ['wojownik', -34, -32, 4, 12, 5], ['nekromanta', -36, -26, 3, 11, 5], ['krypta', -40, -35, 1, 1, 6], ['kosciej', 4, -24, 3, 7, 4], ['lucznik', 34, -34, 4, 7, 5], ['wojownik', 34, -36, 2, 4, 5], ['lucznik', -2, -46, 3, 6, 5], ['nekromanta', 3, -48, 1, 3, 6]];
function populate() { for (const [t, x, z, n, r, l] of CAMPS) for (let i = 0; i < n; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * r; spawn(t, x + Math.cos(a) * q, z + Math.sin(a) * q, l + (P.tier || 0) * 4, { camp: 1 }); } }
function addCrystals() { [[-44, -24], [-24, -40], [-21, -22]].forEach(([x, z], i) => { if ((P.q.g3 || 0) > i || P.done.includes('g3')) return; const g = new T.Group(), o = prop('krysztal'), mats = []; o.traverse(c => { if (c.isMesh) { c.material = c.material.clone(); if (c.material.emissiveIntensity > 1) mats.push(c.material); } }); o.rotation.y = i * 2; g.add(o); const gl = glow('#c65cff', 7, 0.45); gl.position.y = 1.6; g.add(gl); g.position.set(x, 0, z); sc.add(g); mobs.push({ type: 'krysztal', d: { n: 'Kryształ spaczenia', xp: 25, elite: 1 }, n: 'Kryształ spaczenia', x, z, r: 1.1, h: 3.9, hp: 150 * DIFF[P.diff].hp, max: 150 * DIFF[P.diff].hp, lvl: 5, stat: 1, grp: g, mat: { set emissiveIntensity(v) { mats.forEach(m => { m.emissiveIntensity = v; }); this.v = v; }, get emissiveIntensity() { return this.v || 1.3; } }, stun: 0, burn: 0, t: 0 }); }); }

/* ---------- Walka ---------- */
function dmgText(x, y, z, t, c, big) { if (SET.nums) texts.push({ x: x + (R() - 0.5) * 0.7, y, z, t, c, big, l: 0.9 }); }
function hurtMob(m, base, o = {}) {
  if (m.hp <= 0 || m.immune) return; let d = base * (0.9 + R() * 0.2); const cr = !o.dot && R() * 100 < S.crit; if (cr) d *= 1.9; if (P.tree.egzekucja && m.hp < m.max * 0.3) d *= 1.4; m.hp -= d;
  if (!o.dot) { m.act?.flash(); if (m.mat) m.mat.emissiveIntensity = 3; play(cr ? 'crit' : 'hit'); parts.burst(m.x, m.h * 0.5, m.z, m.stat ? '#d98cff' : cr ? '#ffd76a' : '#ff8a6a', cr ? 16 : 9, 5, 0.3); if (S.leech) heal(d * S.leech / 100, 1); if (S.fx.burn) m.burn = 3; if (S.fx.frost && !m.boss && !m.stat && R() < 0.16) { m.stun = Math.max(m.stun, 1); parts.burst(m.x, 1, m.z, '#a9e4ff', 16, 4, 0.4, 0.6); } if (cr) shake = Math.max(shake, 0.18); }
  dmgText(m.x, m.h, m.z, Math.round(d), o.dot ? '#ffb45c' : cr ? '#ffe14d' : '#ffffff', cr);
  if (o.stun && !m.boss && !m.stat) { m.stun = Math.max(m.stun, m.d.elite ? o.stun * 0.5 : o.stun); if (m.tl) { m.tl.dead = 1; m.tl = null; } m.st = 'chase'; m.act.free(); }
  if (o.push && !m.boss && !m.stat) { const a = Math.atan2(m.x - pl.x, m.z - pl.z), f = o.push / (m.d.elite ? 3 : 1); m.kx = Math.sin(a) * f; m.kz = Math.cos(a) * f; if (o.up) m.vy = o.up / (m.d.elite ? 2 : 1); m.hitF = f; }
  if (!m.stat && !m.boss && m.st === 'idle') alertMob(m); if (m.hp <= 0) killMob(m);
}
function alertMob(m) { m.st = 'chase'; for (const o of mobs) if (o.st === 'idle' && !o.stat && !o.boss && dist(o, m) < 6) o.st = 'chase'; }
function killMob(m) {
  m.hp = 0; m.st = 'dead'; m.t = 0; if (m.tl) m.tl.dead = 1; play(m.stat ? 'shatter' : 'die'); if (S.fx.heal) heal(S.hp * 0.05);
  gainXp(m.d.xp * (1 + (m.lvl - 1) * 0.12)); const L = P.lvl;
  if (m.boss) return bossDead(m);
  m.act?.free(); if (/^sk_/.test(m.d.mdl) && bones(m, pl, Math.max(4, m.hitF || 4))) { m.gone = 1; m.act.g.visible = false; } else m.act?.shot(clips(m).die, 0, 1); parts.burst(m.x, 1, m.z, '#b06cff', m.stat ? 50 : 14, m.stat ? 9 : 4, 0.4, 0.8, 3); if (m.stat) { m.grp.visible = false; shake = 0.6; shatter(m.x, 2, m.z, 'crystal', 18, 8); blast(m.x, m.z, 6, 7); ring(m.x, m.z, 6, '#d77bff'); }
  dropGold(m.x, m.z, Math.round((3 + m.lvl * 2) * (m.d.elite ? 6 : 1) * (0.7 + R() * 0.7))); const lv = Math.max(1, Math.round((m.lvl + L) / 2));
  if (m.d.elite) { dropItem(m.x, m.z, makeItem(lv, 3, 1)); if (R() < 0.6) dropItem(m.x, m.z, makeItem(lv, 2)); } else if (R() < 0.24) dropItem(m.x, m.z, makeItem(lv));
  if (R() < 0.1) drops.push(mkDrop(m.x, m.z, 'pot'));
  if (/wilk|alfa/.test(m.type)) prog('g2'); if (m.stat) prog('g3'); if (m.type === 'matka') prog('p2'); if (m.type === 'krypta') prog('p3');
}
function gainXp(x) {
  P.xp += Math.round(x * (RACES[P.race].xp || 1)); let up = 0; while (P.xp >= need()) { P.xp -= need(); P.lvl++; P.pts++; up = 1; }
  if (up) { stats(); pl.hp = S.hp; pl.mp = S.mp; play('level'); const sk = SKILLS.find(s => s.lvl === P.lvl); msg('Poziom ' + P.lvl, sk ? 'Nowa umiejętność: ' + sk.n : 'Masz punkt do wydania w drzewku'); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28; parts.add(pl.x + Math.cos(a), 0.1, pl.z + Math.sin(a), 0, 3 + R() * 4, 0, '#ffe58a', 0.4, 0.9); } save(); hudBtns(); }
}
const need = () => Math.round(60 * P.lvl ** 1.45);
function heal(v, q) { if (pl.dead) return; const b = pl.hp; pl.hp = Math.min(S.hp, pl.hp + v); if (!q && pl.hp - b > 2) dmgText(pl.x, 2.6, pl.z, '+' + Math.round(pl.hp - b), '#8cf07a'); }
function hurtPl(d, from) {
  if (pl.dead || pl.inv > 0) return; d = Math.max(1, d * (1 - S.armor / (S.armor + 55 + P.lvl * 9)) * (0.9 + R() * 0.2)); pl.hp -= d; pl.hurt = 0.35; play('hurt'); hero.flash('#ff3030'); shake = Math.max(shake, 0.2); dmgText(pl.x, 2.7, pl.z, Math.round(d), '#ff7a7a');
  if (S.fx.thorns && from && from.hp > 0) hurtMob(from, d * 0.4, { dot: 1 });
  if (pl.hp <= 0) { if (P.tree.niezlom && time > pl.lastStand) { pl.lastStand = time + 60; pl.hp = S.hp * 0.3; pl.inv = 2; play('holy'); msg('Niezłomność', ''); return; } die(); }
}
function die() { pl.hp = 0; pl.dead = 4; hero.free(); hero.shot('Death_A', 0, 1); play('die'); const g = Math.round(P.gold * 0.1); P.gold -= g; msg('Poległeś', g ? `Tracisz ${g} złota. Światło odprowadza Cię do obozu.` : 'Światło odprowadza Cię do obozu.', 3.6); }
function revive() { pl.dead = 0; Object.assign(pl, { x: 0, z: 57, a: Math.PI, inv: 2, slowT: 0 }); stats(); pl.hp = S.hp; pl.mp = S.mp; P.pots = Math.max(P.pots, 3); hero.free(); hero.cur?.stop(); hero.cur = null; tele.forEach(t => { t.dead = 1; }); shots.forEach(s => { s.l = 0; }); if (boss && bossOn) resetBoss(); mobs.forEach(m => { if (!m.stat && !m.boss && m.st !== 'dead') { m.st = 'back'; m.stun = 0; } }); save(); }

function aimAt() { // mysz albo najbliższy wróg
  if (tpp()) { const f = look3.y + Math.PI; let b, bs = 99; for (const m of mobs) if (m.hp > 0) { const d = dist(m, pl) - m.r; if (d > 9) continue; let a = Math.atan2(m.x - pl.x, m.z - pl.z) - f; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (a > (d < 3 ? 1.5 : 0.7)) continue; const q = d + a * 4; if (q < bs) { bs = q; b = m; } } return b ? Math.atan2(b.x - pl.x, b.z - pl.z) : f; }
  if (!touch && mouse.on) { const a = Math.atan2(mouse.wx - pl.x, mouse.wz - pl.z); return a; }
  let b, bd = 9; for (const m of mobs) if (m.hp > 0) { const d = dist(m, pl) - m.r; if (d < bd) { bd = d; b = m; } } return b ? Math.atan2(b.x - pl.x, b.z - pl.z) : pl.a;
}
const cone = (range, half, fn) => { let n = 0; for (const m of [...mobs]) { if (m.hp <= 0) continue; const d = dist(m, pl) - m.r; if (d > range) continue; let a = Math.atan2(m.x - pl.x, m.z - pl.z) - pl.a; a = Math.atan2(Math.sin(a), Math.cos(a)); if (d < 0.5 || Math.abs(a) < half) { fn(m); n++; } } return n; };
let queue = []; const later = (t, f) => queue.push({ t, f });
function attack() {
  if (pl.atk > 0 || pl.dodge > 0 || pl.dead) return; const dur = 0.52 / (S.spd * (1 + S.haste / 100)); pl.a = aimAt(); pl.atk = dur; pl.combo = (pl.combo + 1) % 3; const heavy = pl.combo === 0;
  hero.free(); hero.shot(['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal'][pl.combo], dur * 1.15); play('swing'); pl.lunge = 0.1;
  later(dur * 0.42, () => { slash(pl.a, heavy ? 3.2 : 2.7, heavy ? '#ffe9a8' : '#ffffff'); const n = cone(heavy ? 2.9 : 2.4, heavy ? 1.5 : 1.15, m => hurtMob(m, S.dmg * (heavy ? 1.5 : 1), { push: heavy ? 7 : 3 })); blast(pl.x, pl.z, 3, heavy ? 5 : 3, 2, pl.a, 1.2); hitWood(2.6, 1.3); if (n) { pl.mp = Math.min(S.mp, pl.mp + 3); if (S.fx.nova && R() < 0.22) nova(4.5, S.dmg * 0.9); } });
}
const slashes = [];
function hitWood(r, half, x = pl.x, z = pl.z) { for (const b of [...breakables]) { const p = posOf(b), dx = p.x - x, dz = p.z - z; if (Math.hypot(dx, dz) > r) continue; if (half) { const da = Math.atan2(dx, dz) - pl.a; if (Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) > half) continue; } const q = smash(b, { x, z }); play('bash'); const k = R(); if (k < 0.55) dropGold(q.x, q.z, Math.round(4 + P.lvl * 3 * R())); else if (k < 0.75) drops.push(mkDrop(q.x, q.z, 'pot')); else if (k < 0.82) dropItem(q.x, q.z, makeItem(P.lvl)); } }
function slash(a, r, col, full) { const g = new T.RingGeometry(r * 0.55, r, 28, 1, full ? 0 : -1.2, full ? 6.28 : 2.4); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.rotation.set(-Math.PI / 2, 0, a - Math.PI / 2); m.position.set(pl.x, 1.05, pl.z); sc.add(m); slashes.push({ m, l: 0.2, t: 0.2 }); }
function nova(r, d) { ring(pl.x, pl.z, r, '#ffe58a'); blast(pl.x, pl.z, r, 7); play('holy'); for (const m of [...mobs]) if (m.hp > 0 && dist(m, pl) < r + m.r) hurtMob(m, d, { push: 5 }); }
function ring(x, z, r, col) { const m = new T.Mesh(new T.RingGeometry(0.82, 1, 48), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.15, z); sc.add(m); slashes.push({ m, l: 0.45, t: 0.45, grow: r }); }
function skill(i) {
  const s = SKILLS[i]; if (!s || pl.dead || pl.dodge > 0 || P.lvl < s.lvl || pl.cds[i] > 0) return; if (pl.mp < s.mana) { note('Za mało many'); return; }
  pl.mp -= s.mana; pl.cds[i] = s.cd; const pw = S.dmg * (1 + S.power / 100), t = k => P.tree[k] || 0; pl.a = aimAt(); hero.free();
  if (i === 0) { pl.atk = 0.42; pl.lunge = 0.24; pl.lungeV = 17; pl.inv = Math.max(pl.inv, 0.2); hero.shot('Block_Attack', 0.5); play('bash'); later(0.18, () => { slash(pl.a, 3.4, '#9fc8ff'); shake = 0.3; blast(pl.x, pl.z, 4.5, 13, 5, pl.a, 1.3); hitWood(3.4, 1.4); parts.burst(pl.x + Math.sin(pl.a) * 1.6, 1, pl.z + Math.cos(pl.a) * 1.6, '#9fd0ff', 26, 9, 0.4); cone(3.1, 1.3, m => hurtMob(m, pw * 1.6, { stun: 1.6 + t('grom') * 0.5, push: 14, up: 5 })); }); }
  if (i === 1) { pl.atk = 0.95; pl.spin = 0.95; hero.shot('2H_Melee_Attack_Spinning', 0.95); for (let k = 0; k < 4; k++) later(0.1 + k * 0.23, () => { play('swing'); slash(0, 3.7, '#ffd0a0', 1); blast(pl.x, pl.z, 4.4, 8, 3); hitWood(3.7); for (let e = 0; e < 14; e++) { const a = e * 0.45 + k; parts.add(pl.x + Math.sin(a) * 3, 1, pl.z + Math.cos(a) * 3, Math.cos(a) * 9, 1, -Math.sin(a) * 9, '#ffc48a', 0.35, 0.35); } for (const m of [...mobs]) if (m.hp > 0 && dist(m, pl) < 3.7 + m.r) hurtMob(m, pw * 0.72 * (1 + t('krwawywir') * 0.2), { push: 4, up: k === 3 ? 6 : 0 }); }); }
  if (i === 2) { pl.atk = 0.4; hero.shot('Spellcast_Raise', 0.7); play('holy'); const g = new T.Group(), d = new T.Mesh(new T.CircleGeometry(4.6, 48), new T.MeshBasicMaterial({ color: '#ffd95e', transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false })), e = new T.Mesh(new T.RingGeometry(4.35, 4.6, 48), new T.MeshBasicMaterial({ color: '#fff0a8', transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false })); d.rotation.x = e.rotation.x = -Math.PI / 2; g.add(d, e); g.position.set(pl.x, 0.12, pl.z); sc.add(g); zones.push({ g, x: pl.x, z: pl.z, l: 6, t: 0, r: 4.6, p: 1 + t('uswiecenie') * 0.25, pw }); }
  if (i === 3) { pl.atk = 0.5; hero.shot('2H_Melee_Attack_Chop', 0.9); let b = null, bn = 0; for (const m of mobs) if (m.hp > 0 && dist(m, pl) < 13) { const n = mobs.filter(o => o.hp > 0 && dist(o, m) < 4.5).length + (m.boss ? 5 : 0); if (n > bn) { bn = n; b = m; } } const x = b ? b.x : pl.x + Math.sin(pl.a) * 5, z = b ? b.z : pl.z + Math.cos(pl.a) * 5;
    const g = new T.Group(), mt = new T.MeshBasicMaterial({ color: '#ffe79a' }); const hd = new T.Mesh(new T.BoxGeometry(2.6, 1.4, 1.4), mt), hn = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 3.4), mt); hn.position.y = 2; g.add(hd, hn, glow('#ffd34d', 8, 0.8)); g.position.set(x, 15, z); sc.add(g); shots.push({ hammer: 1, g, x, z, l: 0.55, f() { sc.remove(g); play('boom'); shake = 0.8; ring(x, z, 6, '#ffe58a'); ring(x, z, 9, '#ffffff'); blast(x, z, 9, 17, 9); hitWood(5.5, 0, x, z); parts.burst(x, 0.5, z, '#ffe07a', 60, 11, 0.6, 0.8); for (let e = 0; e < 26; e++) parts.add(x, 0.3 + e * 0.5, z, (R() - 0.5) * 2, 2, (R() - 0.5) * 2, '#fff0b0', 1.4, 0.5); for (const m of [...mobs]) if (m.hp > 0 && Math.hypot(m.x - x, m.z - z) < 5.2 + m.r) hurtMob(m, pw * 4.2 * (1 + t('gniew') * 0.25), { stun: 1.4, push: 9, up: 10 }); } }); }
}
function dodge() { if (pl.dodge > 0 || pl.dcd > 0 || pl.dead) return; const v = moveVec(); if (v.l > 0.1) pl.a = Math.atan2(v.x, v.z); pl.dodge = 0.36; pl.dcd = 0.9; pl.inv = 0.4; pl.atk = 0; queue = queue.filter(q => q.keep); hero.free(); hero.shot('Dodge_Forward', 0.42); play('dodge'); }
function potion() { if (P.pots < 1 || pl.pot > 0 || pl.dead || pl.hp >= S.hp) return; P.pots--; pl.pot = 1; heal(S.hp * 0.45); play('heal'); parts.burst(pl.x, 1, pl.z, '#ff6a7a', 20, 3, 0.35, 0.8, -2); hudBtns(); }
// Ostrzeżenia na ziemi: koło albo stożek
function telegraph(o) { const g = o.half ? new T.CircleGeometry(o.r, 36, -Math.PI / 2 - o.half, o.half * 2) : new T.CircleGeometry(o.r, 44), mk = op => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: o.c || '#ff3528', transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; }; const a = mk(0.22), b = mk(0.35), G = new T.Group(); G.add(a, b); G.position.set(o.x, 0.1, o.z); G.rotation.y = o.a || 0; sc.add(G); const t = { ...o, G, b, l: o.t, t: o.t }; tele.push(t); return t; }
const inTele = t => { const d = Math.hypot(pl.x - t.x, pl.z - t.z); if (d > t.r + 0.3) return false; if (!t.half) return true; let a = Math.atan2(pl.x - t.x, pl.z - t.z) - t.a; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a) < t.half + 0.08; };
function bolt(x, z, a, sp, dmg, from, col = '#c86bff') { const g = glow(col, 1.7, 1); g.position.set(x, 1.3, z); sc.add(g); shots.push({ g, x, z, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, l: 3, dmg, from, col }); play('shot'); }

/* ---------- Boss ---------- */
function mkBoss() {
  const k = 1 + P.tier * 0.7, df = DIFF[P.diff], a = new Actor('dragon', 1.75); sc.add(a.g); a.loop('idle'); const hp = 7000 * k * df.hp;
  boss = { boss: 1, type: 'boss', d: { xp: 400, elite: 1 }, n: P.tier ? `Echo Vharos, krąg ${P.tier + 1}` : 'Vharos, Zaraza Puszczy', act: a, r: 2.4, h: 4.2, hp, max: hp, dmg: 32 * k * df.dmg, lvl: 7 + P.tier * 4, stun: 0, burn: 0, immune: 1, x: 0, z: -92, a: 0, st: 'sleep', t: 0, n2: 0, y: 0 }; a.g.position.set(0, 0, -92); mobs.push(boss);
}
function resetBoss() { sc.remove(boss.act.g); mobs = mobs.filter(m => m !== boss && !m.add); mobs.forEach(m => m); bossOn = false; show('boss', false); mkBoss(); }
function startBoss() { bossOn = true; boss.st = 'intro'; boss.t = 2.2; boss.act.shot('roar', 2.2); play('roar'); shake = 0.9; music('boss'); $('bn').textContent = boss.n; show('boss', true); }
function bossAI(b, dt) {
  const A = b.act, p2 = b.hp < b.max * 0.55; let da = Math.atan2(pl.x - b.x, pl.z - b.z) - b.a; da = Math.atan2(Math.sin(da), Math.cos(da)); const d = dist(b, pl); b.t -= dt;
  const turn = s => { b.a += clamp(da, -s * dt, s * dt); };
  if (b.st === 'sleep') { A.loop('idle', 0.7); if (dist(pl, { x: 0, z: -84 }) > 26) b.arm = 1; if (P.gate && (b.arm || !P.tier) && dist(pl, { x: 0, z: -84 }) < 18 && !pl.dead) startBoss(); }
  else if (b.st === 'intro') { turn(1); if (b.t <= 0) { b.immune = 0; b.st = 'move'; b.t = 0.6; A.free(); } }
  else if (b.st === 'move') {
    turn(p2 ? 2.6 : 2); if (d > 6) { const s = (p2 ? 4.4 : 3.5) * dt; b.x += Math.sin(b.a) * s; b.z += Math.cos(b.a) * s; A.loop('walk', 1.2); } else A.loop('idle');
    if (b.t <= 0 && !pl.dead) {
      const o = [d < 7.5 ? 'claw' : 'fire', 'fire', 'slam', p2 ? 'rain' : 'claw', b.n2 % 5 === 3 ? 'call' : 'slam']; b.n2++; let c = d > 9 && R() < 0.5 ? 'slam' : pick(o); if (c === 'call' && mobs.filter(m => m.add && m.hp > 0).length > 3) c = 'fire'; b.st = c; b.once = 0;
      if (c === 'claw') { b.t = 0.75; A.shot('attack', 1.15); telegraph({ x: b.x, z: b.z, a: b.a, r: 7.6, half: 1.05, t: 0.7, f: t => { play('boom'); shake = 0.35; blast(t.x, t.z, 8, 11, 4, t.a, 1.1); if (inTele(t)) hurtPl(b.dmg, b); } }); }
      if (c === 'fire') { b.t = 2.8; A.shot('fire-breath', 2.8); b.fa = b.a; telegraph({ x: b.x, z: b.z, a: b.a, r: 15, half: 0.42, t: 1.05, f: () => play('fire') }); }
      if (c === 'slam') { b.t = 1.5; A.shot('fly-flap', 1.5); b.sx = b.x; b.sz = b.z; const q = Math.hypot(pl.x, pl.z + 84); b.tx = pl.x * Math.min(1, 15 / q); b.tz = -84 + (pl.z + 84) * Math.min(1, 15 / q); telegraph({ x: b.tx, z: b.tz, r: 6.2, t: 1.35, f: t => { play('boom'); shake = 1; ring(t.x, t.z, 8, '#d77bff'); blast(t.x, t.z, 11, 16, 8); parts.burst(t.x, 0.3, t.z, '#c79bff', 40, 10, 0.6); if (inTele(t)) hurtPl(b.dmg * 1.35, b); } }); }
      if (c === 'rain') { b.t = 2.3; A.shot('roar', 2.1); play('roar'); for (let i = 0; i < 9; i++) later(i * 0.17, () => { const a = R() * 6.28, q = i % 3 ? 2 + R() * 7 : 0; telegraph({ x: pl.x + Math.cos(a) * q, z: pl.z + Math.sin(a) * q, r: 2.5, t: 1, c: '#c13bff', f: t => { play('boom'); parts.burst(t.x, 0.3, t.z, '#d06bff', 18, 7, 0.5); if (inTele(t)) hurtPl(b.dmg * 0.75, b); } }); }); }
      if (c === 'call') { b.t = 1.8; A.shot('roar', 1.8); play('roar'); shake = 0.6; for (let i = 0; i < (p2 ? 4 : 3); i++) { const a = R() * 6.28, m = spawn(p2 && i === 0 ? 'wojownik' : 'kosciej', Math.cos(a) * 13, -84 + Math.sin(a) * 13, Math.max(4, b.lvl - 2), { add: 1, st: 'rise', t: 1.3 }); m.act.shot('Spawn_Ground_Skeletons', 1.3); } }
    }
  }
  else if (b.st === 'fire') { const e = 2.8 - b.t; if (e > 1.05 && e < 2.5) { b.a += Math.sin((e - 1.05) * 4.3) * 0.62 * dt; const ox = b.x + Math.sin(b.a) * 4.4, oz = b.z + Math.cos(b.a) * 4.4; for (let i = 0; i < 6; i++) { const a = b.a + (R() - 0.5) * 0.7, v = 10 + R() * 8; parts.add(ox, 2.6 - R() * 0.8, oz, Math.sin(a) * v, -1.6, Math.cos(a) * v, pick(['#ff8a2a', '#ffcf4a', '#ff4a2a', '#d24bff']), 1.3 + R(), 0.6); } b.once -= dt; if (b.once <= 0 && inTele({ x: b.x, z: b.z, r: 14.5, half: 0.44, a: b.a })) { b.once = 0.28; hurtPl(b.dmg * 0.42, b); } } if (b.t <= 0) after(); }
  else if (b.st === 'slam') { const e = clamp(1 - b.t / 1.4, 0, 1); b.x = b.sx + (b.tx - b.sx) * e; b.z = b.sz + (b.tz - b.sz) * e; b.y = Math.sin(Math.min(1, e) * Math.PI) * 6; turn(3); if (b.t <= 0) { b.y = 0; after(1.1); } }
  else if (b.t <= -0.35) after();
  function after(p) { b.st = 'move'; b.t = p || (p2 ? 0.7 : 1.15); A.free(); }
  const q = Math.hypot(b.x, b.z + 84); if (q > 16) { b.x *= 16 / q; b.z = -84 + (b.z + 84) * 16 / q; }
  A.g.position.set(b.x, b.y, b.z); A.g.rotation.y = b.a; $('bh').style.width = b.hp / b.max * 100 + '%';
}
function bossDead(b) {
  tele.forEach(t => { t.dead = 1; }); queue = []; b.act.free(); b.act.shot('death', 0, 1); play('roar'); play('boom'); shake = 1.2; slow = 1.3; bossOn = false; b.y = 0; b.act.g.position.y = 0; show('boss', false); mobs.forEach(m => { if (m.add && m.hp > 0) { m.hp = 0; m.st = 'dead'; m.t = 0; m.act.free(); m.act.shot('Death_A', 0, 1); } });
  const L = P.lvl + 1; for (let i = 0; i < 5; i++) dropItem(b.x, b.z, makeItem(L, 9 + P.tier * 2, i === 0 ? (R() < 0.4 ? 3 : 2) : 1), 4); dropGold(b.x, b.z, 250 + P.tier * 120); addChest(0, -78, 1);
  prog('g4');
  if (!P.life) { P.life = true; wave = 0.01; music('zycie'); msg('Puszcza oddycha', 'Vharos pokonana. Życie wraca do lasu.', 6); } else { music('zycie'); msg('Echo ucichło', 'Następne będzie silniejsze.', 4); }
  P.tier++; save(); later(14, () => { if (state !== 'play') return; mobs = mobs.filter(m => m !== b); sc.remove(b.act.g); mkBoss(); }); queue.at(-1).keep = 1;
}

/* ---------- Łupy, skrzynie, zioła, NPC ---------- */
function mkDrop(x, z, k, it, gold) {
  const a = R() * 6.28, d = 0.8 + R() * 1.4, g = new T.Group(); let o; if (k === 'gold') { o = prop('coin_stack_small'); o.scale.multiplyScalar(0.8); } else if (k === 'pot') { o = new T.Mesh(new T.SphereGeometry(0.24, 10, 8), new T.MeshStandardMaterial({ color: '#ff3d55', emissive: '#a01025', roughness: 0.2 })); o.position.y = 0.3; } else { o = it.mdl && PROPS[it.mdl] ? prop(it.mdl) : new T.Mesh(new T.DodecahedronGeometry(0.3), new T.MeshStandardMaterial({ color: RAR[it.r].c, flatShading: true, roughness: 0.4, metalness: 0.3 })); o.position.y = 0.5; if (it.mdl) { if (/^[ha]_/.test(it.mdl)) { const q = o; q.position.set(0, it.mdl[0] === 'h' ? -1.76 : -0.95, 0); o = new T.Group(); o.add(q); o.position.y = 0.8; o.scale.setScalar(0.75); } else { o.scale.multiplyScalar(0.7); o.rotation.set(0, 0, 1.1); } } }
  g.add(o); if (it) { const b = new T.Mesh(new T.CylinderGeometry(0.06, 0.2, [1.6, 2.8, 5, 9][it.r], 8, 1, true), new T.MeshBasicMaterial({ color: RAR[it.r].c, transparent: true, opacity: 0.42, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); b.position.y = b.geometry.parameters.height / 2; g.add(b); const s = glow(RAR[it.r].c, 1.4 + it.r * 0.7, 0.5); s.position.y = 0.3; g.add(s); }
  sc.add(g); return { k, it, gold, g, x, z, tx: x + Math.cos(a) * d, tz: z + Math.sin(a) * d, l: 0, sx: x, sz: z };
}
const dropGold = (x, z, n) => drops.push(mkDrop(x, z, 'gold', null, n));
function dropItem(x, z, it, sp = 1) { const d = mkDrop(x, z, 'item', it); d.tx = x + (d.tx - x) * Math.min(sp, 2.4); d.tz = z + (d.tz - z) * Math.min(sp, 2.4); drops.push(d); if (it.r > 1) play(it.r === 3 ? 'leg' : 'loot'); }
function take(d) { if (d.k === 'gold') { P.gold += d.gold; play('gold'); dmgText(pl.x, 2.6, pl.z, '+' + d.gold + ' zł', '#ffd35c'); } else if (d.k === 'pot') { P.pots = Math.min(9, P.pots + 1); play('heal'); hudBtns(); } else { if (P.bag.length >= 40) { if (!(d.warn > time)) { note('Plecak pełny. Sprzedaj coś u Borina.'); d.warn = time + 4; } return; } P.bag.push(d.it); play('loot'); const c = P.eq[d.it.s]; note(`<b style="color:${RAR[d.it.r].c}">${esc(d.it.n)}</b>${!c || score(d.it) > score(c) ? ' <span class="up">lepsze</span>' : ''}`); fresh = 1; hudBtns(); save(); } sc.remove(d.g); drops = drops.filter(o => o !== d); }
let fresh = 0;
function addChest(x, z, gold) { const o = prop(gold ? 'chest_gold' : 'chest'); o.position.set(x, 0, z); o.rotation.y = R() - 0.5; o.scale.multiplyScalar(gold ? 1.3 : 1); sc.add(o); const g = glow(gold ? '#ffd34d' : '#9bd85c', 3, 0.35); g.position.set(x, 0.8, z); sc.add(g); things.push({ k: 'chest', x, z, o, g, gold, lab: 'Otwórz skrzynię' }); }
function openChest(t) { t.used = 1; const lid = t.o.getObjectByName(t.gold ? 'chest_gold_lid' : 'chest_lid') || t.o.children[0]?.children?.[0]; if (lid) t.lid = lid; sc.remove(t.g); play('loot'); parts.burst(t.x, 1, t.z, '#ffe07a', 26, 5, 0.35, 0.8); dropGold(t.x, t.z, (t.gold ? 120 : 25) + P.lvl * 6); const n = t.gold ? 3 : 2; for (let i = 0; i < n; i++) dropItem(t.x, t.z + 0.6, makeItem(P.lvl, t.gold ? 8 : 1.5, t.gold ? (i ? 1 : 2) : i ? 0 : 1)); t.re = time + 240; }
function placeThings() {
  for (const [x, z] of [[-48, 36], [51, 14], [36, -39], [-50, -33], [24, 41], [-20, 6]]) addChest(x, z);
  for (const [x, z] of [[22, 36], [-13, 40], [34, 24], [-8, -12], [24, -20], [-50, 14], [12, 6]]) { const g = new T.Group(); for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.ConeGeometry(0.09, 0.9, 4), new T.MeshStandardMaterial({ color: '#dff5ff', emissive: '#6fc8ff', emissiveIntensity: 0.7 })); m.position.set(Math.cos(i * 1.26) * 0.2, 0.4, Math.sin(i * 1.26) * 0.2); m.rotation.set(Math.sin(i * 1.26) * 0.4, 0, -Math.cos(i * 1.26) * 0.4); g.add(m); } const gl = glow('#8fd8ff', 2.2, 0.5); gl.position.y = 0.6; g.add(gl); g.position.set(x, 0, z); sc.add(g); things.push({ k: 'herb', x, z, o: g, lab: 'Zbierz srebrzeń' }); }
  const mk = (mdl, n, x, z, a, id, an) => { const c = new Actor(mdl, 0.9); c.g.position.set(x, 0, z); c.g.rotation.y = a; sc.add(c.g); npcs.push({ k: 'npc', n, x, z, act: c, id, lab: 'Porozmawiaj: ' + n, an, a }); solids.push({ x, z, r: 0.6 }); return c; };
  mk('mage', 'Mirael', -5, 62, 0.9, 'mirael', 'Idle').hold('r', 'staff'); mk('barbarian', 'Borin', 6.5, 63.4, -1, 'borin', 'Idle').hold('r', 'axe_1handed'); mk('rogue', 'Sorel', -7.4, 55.5, 1.6, 'sorel', 'Idle').hold('r', 'dagger');
  // Ognisko
  const lg = new T.MeshStandardMaterial({ color: '#6b4630', flatShading: true }); for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.CylinderGeometry(0.13, 0.16, 1.5, 6), lg); m.rotation.set(1.1, i * 1.57, 0, 'YXZ'); m.position.set(0, 0.35, 64); m.castShadow = true; sc.add(m); } for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.DodecahedronGeometry(0.26), new T.MeshStandardMaterial({ color: '#77757f', flatShading: true })); m.position.set(Math.cos(i * 0.7) * 1.05, 0.1, 64 + Math.sin(i * 0.7) * 1.05); sc.add(m); } solids.push({ x: 0, z: 64, r: 1.1 });
  barrier = new T.Mesh(new T.PlaneGeometry(7.2, 5.4), new T.MeshBasicMaterial({ color: '#b13dff', transparent: true, opacity: 0.45, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false })); barrier.position.set(0, 2.7, -61); sc.add(barrier);
}

/* ---------- Zadania ---------- */
const active = q => P.q[q] !== undefined && !P.done.includes(q);
function prog(q) { if (!active(q)) return; P.q[q] = Math.min(QUESTS[q].need, P.q[q] + 1); if (P.q[q] >= QUESTS[q].need) { if (q === 'g4') return finish(q, 'g5'); if (q === 'g3') { P.gate = true; msg('Brama otwarta', 'Wróć do Mirael albo ruszaj na północ.'); return finish(q, 'g4'); } if (q === 'g2') { return finish(q, 'g3'); } if (q[0] === 'p') { if (q === 'p1') msg('Zioła zebrane', ''); finish(q); } } track(); }
function finish(q, next) { const Q = QUESTS[q]; P.done.push(q); if (Q.gold) P.gold += Q.gold; if (Q.xp) gainXp(Q.xp); note(`Ukończono: <b>${Q.n}</b>${Q.gold ? ` (+${Q.gold} zł)` : ''}`); if (Q.xp && q[0] === 'p') { P.bag.length < 40 && P.bag.push(makeItem(P.lvl, 4, 2)); note('Nagroda: epicki przedmiot w plecaku'); fresh = 1; hudBtns(); } if (next) P.q[next] = 0; P.say ??= {}; track(); save(); }
const mainQ = () => ['g1', 'g2', 'g3', 'g4', 'g5'].find(active);
function track() { let h = ''; for (const q in P.q) if (active(q)) { const Q = QUESTS[q]; h += `<p><b>${Q.n}</b>${Q.d}${Q.need > 1 ? ` ${P.q[q]}/${Q.need}` : ''}</p>`; } $('track').innerHTML = h || (P.done.includes('g5') ? '<p><b>Puszcza wolna</b>Zmierz się z echem Vharos albo zbieraj legendy.</p>' : ''); }
const marker = n => n.id === 'mirael' ? active('g1') || active('g5') || (P.done.includes('g2') && !P.said?.g2) || (P.done.includes('g3') && !P.said?.g3 && !P.done.includes('g4')) : n.id === 'borin' ? P.q.p1 === undefined : P.q.p2 === undefined;
function talk(n) { if (document.pointerLockElement) document.exitPointerLock();
  P.said ??= {}; let key, end = () => {}, opts = [];
  if (n.id === 'mirael') { if (active('g1')) { key = 'g1'; end = () => { P.q.g1 = 1; finish('g1', 'g2'); }; } else if (active('g5')) { key = 'g4'; end = () => { P.q.g5 = 1; finish('g5'); }; } else if (P.done.includes('g3') && !P.said.g3 && !P.done.includes('g4')) { key = 'g3'; end = () => { P.said.g3 = P.said.g2 = 1; }; } else if (P.done.includes('g2') && !P.said.g2) { key = 'g2'; end = () => { P.said.g2 = 1; }; } else key = P.done.includes('g5') ? 'done' : 'wait'; }
  if (n.id === 'borin') { if (P.q.p1 === undefined) { key = 'p1'; end = () => { P.q.p1 = 0; shop(); }; } else return shop(); }
  if (n.id === 'sorel') { key = 'p2'; if (P.q.p2 === undefined) end = () => { P.q.p2 = 0; P.q.p3 = 0; }; else key = 'wait'; }
  const L = TALK[key]; let i = 0; state = 'talk'; const c = $('talk'); show('talk', true);
  const next = () => { if (i >= L.length) { show('talk', false); state = 'play'; end(); track(); save(); return; } c.innerHTML = `<h3>${n.n}</h3><p>${L[i]}</p><button class="go" id="tn">${i < L.length - 1 ? 'Dalej' : 'Ruszam'}</button>`; $('tn').onclick = () => { play('ui'); i++; next(); }; }; talkNext = next; talkInc = () => { i++; next(); }; next(); n.act.shot('Interact');
}
let talkNext, talkInc;

/* ---------- Okna ---------- */
const ic = { cam: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>', bag: '<path d="M6 8h12l1.5 12h-15zM9 8V6a3 3 0 0 1 6 0v2"/>', tree: '<path d="M12 21v-9M12 15l-5-4M12 13l5-4"/><circle cx="12" cy="8" r="3"/><circle cx="5.500" cy="9.500" r="2"/><circle cx="18.500" cy="7.500" r="2"/>', book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 8h6M9 12h6"/>', gear: '<circle cx="12" cy="12" r="3.500"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200"/>', sw: '<path d="M14 4h6v6L10 18l-4-4zM5 13l6 6M8 16l-4 4"/>', bash: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM12 7v9M8 11h8"/>', whirl: '<path d="M20 12a8 8 0 1 1-3-6.200M17 2v4h-4M12 8a4 4 0 1 0 4 4"/>', ground: '<ellipse cx="12" cy="17" rx="9" ry="4"/><path d="M12 14V3M8 13V7M16 13V7"/>', hammer: '<path d="M6 4h12v6H6zM12 10v11"/>', dodge: '<path d="M4 7h9M2 12h12M4 17h9M14 6l6 6-6 6"/>', pot: '<path d="M10 3h4M11 3v5l-5 8a3.500 3.500 0 0 0 3 5h6a3.500 3.500 0 0 0 3-5l-5-8V3M7.500 14h9"/>' }, svg = k => `<svg viewBox="0 0 24 24">${ic[k]}</svg>`;
let win = '';
function open(html, title, id) { if (document.pointerLockElement) document.exitPointerLock(); win = id; state = 'win'; $('win').innerHTML = `<div class="box" role="dialog" aria-label="${title}"><header><h2>${title}</h2><button id="x">Zamknij</button></header>${html}</div>`; show('win', true); $('x').onclick = close; play('ui'); }
function close() { show('win', false); win = ''; if (state === 'win') state = 'play'; save(); hudBtns(); }
const stl = (i, c) => Object.keys({ ...i.st, ...(c?.st || {}) }).map(a => { const v = i.st[a] ? val(i, a) : 0, d = c ? Math.round((v - (c.st[a] ? val(c, a) : 0)) * 10) / 10 : 0; return `<p>${v ? `+${v}${STAT[a][0] === '%' ? '' : ' '}${STAT[a]}` : `<span class="dim">brak ${STAT[a].replace('% ', '')}</span>`}${c && d ? ` <span class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${d}</span>` : ''}</p>`; }).join('') + (i.spd ? `<p class="dim">Szybkość ataku ${i.spd.toFixed(2)}${c?.spd ? `, założona ${c.spd.toFixed(2)}` : ''}</p>` : '') + (i.fx ? `<p style="color:${RAR[3].c}">${FX[i.fx]}</p>` : '');
const itB = (i, on) => `<button class="it ${on ? 'on' : ''}" data-i="${i.id}" style="border-left-color:${RAR[i.r].c}"><b style="color:${RAR[i.r].c}">${esc(i.n)}${i.up ? ' +' + i.up : ''}</b><span class="dim">${SLOTS[i.s]}, poz. ${i.lvl}</span></button>`;
let sel = 0; const all = () => [...Object.values(P.eq).filter(Boolean), ...P.bag];
function bag(smith) {
  fresh = 0; const i = all().find(q => q.id === sel) || null, eq = i && P.eq[i.s] === i; const list = [...P.bag].sort((a, b) => b.r - a.r || score(b) - score(a));
  const det = i ? `<h3 style="color:${RAR[i.r].c};margin:0">${esc(i.n)}${i.up ? ' +' + i.up : ''}</h3><p class="dim">${RAR[i.r].n}, ${SLOTS[i.s].toLowerCase()}, poziom ${i.lvl}</p>${stl(i, eq ? null : P.eq[i.s])}<div class="row">${eq ? '<button id="uneq">Zdejmij</button>' : '<button class="go" id="eq">Załóż</button>'}${smith ? (i.up < 10 ? `<button id="up" ${P.gold < upCost(i) ? 'disabled' : ''}>Ulepsz do +${(i.up || 0) + 1} za ${upCost(i)} zł</button>` : '<span class="dim">Najwyższe ulepszenie</span>') : ''}${eq ? '' : `<button id="sell">${smith ? 'Sprzedaj' : 'Rozbij'} za ${smith ? price(i) : Math.round(price(i) / 3)} zł</button>`}</div>` : `<p class="dim">Wybierz przedmiot, żeby go porównać${smith ? ', ulepszyć albo sprzedać' : ' i założyć'}.</p>`;
  open(`<div class="cols"><div><h3 style="margin-top:0">Założone</h3><div class="grid">${Object.keys(SLOTS).map(s => P.eq[s] ? itB(P.eq[s], P.eq[s].id === sel) : `<button class="it" disabled><b>${SLOTS[s]}</b>puste</button>`).join('')}</div><h3>${esc(P.name)}</h3><div>${RACES[P.race].n}, paladyn, poziom ${P.lvl}</div><div>Obrażenia ${Math.round(S.dmg)}, pancerz ${Math.round(S.armor)}, życie ${S.hp}</div><div>Krytyk ${Math.round(S.crit)}%, szybkość +${Math.round(S.haste)}%, moc +${Math.round(S.power)}%</div><div>Wampiryzm ${S.leech.toFixed(1)}%, mana ${S.regen.toFixed(1)}/s</div></div>
  <div><div id="det">${det}</div><h3>Plecak ${P.bag.length}/40, złoto ${P.gold}</h3>${smith ? '<div class="row" style="margin:0 0 8px"><button id="junk">Sprzedaj wszystkie zwykłe</button>' + `<button id="bpot" ${P.gold < 25 || P.pots > 8 ? 'disabled' : ''}>Kup miksturę za 25 zł (${P.pots}/9)</button></div>` : ''}<div class="grid">${list.map(q => itB(q, q.id === sel)).join('') || '<p class="dim">Pusto. Łupy zbierasz, przechodząc po nich.</p>'}</div></div></div>`, smith ? 'Kuźnia Borina' : 'Ekwipunek', smith ? 'smith' : 'bag');
  const re = () => { const b = $('win').firstChild, y = b.scrollTop; stats(); gear(); bag(smith); $('win').firstChild.scrollTop = y; };
  $('win').querySelectorAll('[data-i]').forEach(b => { b.onclick = () => { sel = +b.dataset.i; const w = $('win').firstChild; const y = innerWidth < 641 ? 1e4 : w.scrollTop; bag(smith); if (y === 1e4) $('det').scrollIntoView({ block: 'center' }); else $('win').firstChild.scrollTop = y; }; });
  const on = (k, f) => { if ($(k)) $(k).onclick = () => { f(); re(); }; };
  on('eq', () => { const o = P.eq[i.s]; P.bag = P.bag.filter(q => q !== i); if (o) P.bag.push(o); P.eq[i.s] = i; play('smith'); }); on('uneq', () => { if (P.bag.length < 40) { P.eq[i.s] = null; P.bag.push(i); } });
  on('sell', () => { P.gold += smith ? price(i) : Math.round(price(i) / 3); P.bag = P.bag.filter(q => q !== i); play('gold'); }); on('up', () => { P.gold -= upCost(i); i.up = (i.up || 0) + 1; play('smith'); }); on('junk', () => { let s = 0; P.bag = P.bag.filter(q => { if (q.r) return true; s += price(q); return false; }); P.gold += s; if (s) play('gold'); }); on('bpot', () => { P.gold -= 25; P.pots++; });
}
const shop = () => bag(true);
function tree() {
  open(`<p>Punkty do wydania: <b class="up">${P.pts}</b>. Punkt dostajesz za każdy poziom, a kolejne węzły otwierają się po 2 punktach w poprzednim.</p><div class="br">${TREE.map(b => `<div><h3 style="color:${b.c}">${b.n}</h3>${b.nodes.map((n, i) => { const r = P.tree[n.id] || 0, ok = !i || (P.tree[b.nodes[i - 1].id] || 0) >= 2; return `<button data-n="${n.id}" class="${r ? 'on' : ''}" ${!ok || r >= n.max || !P.pts ? 'disabled' : ''}><b>${n.n} ${r}/${n.max}</b>${n.d(Math.max(1, r))}</button>`; }).join('')}</div>`).join('')}</div><h3>Umiejętności</h3>${SKILLS.map((s, i) => `<p style="margin:4px 0"><b>${i + 1}. ${s.n}</b> ${P.lvl < s.lvl ? `<span class="dim">(od poziomu ${s.lvl})</span>` : ''} ${s.d} <span class="dim">Mana ${s.mana}, odnowa ${s.cd} s.</span></p>`).join('')}<div class="row"><button id="rst">Zresetuj drzewko za ${P.lvl * 20} zł</button></div>`, 'Drzewko umiejętności', 'tree');
  $('win').querySelectorAll('[data-n]').forEach(b => { b.onclick = () => { P.tree[b.dataset.n] = (P.tree[b.dataset.n] || 0) + 1; P.pts--; stats(); play('level'); tree(); }; }); $('rst').disabled = P.gold < P.lvl * 20; $('rst').onclick = () => { P.gold -= P.lvl * 20; P.pts += Object.values(P.tree).reduce((a, b) => a + b, 0); P.tree = {}; stats(); tree(); };
}
function journal() { const f = (l, d) => l.map(q => `<div id="det" style="min-height:0"><b class="${d ? 'dim' : 'up'}">${QUESTS[q].n}</b><p>${QUESTS[q].d}${QUESTS[q].need > 1 ? ` ${P.q[q]}/${QUESTS[q].need}` : ''}</p>${d || !QUESTS[q].xp ? '' : `<p class="dim">Nagroda: ${Math.round(QUESTS[q].xp)} doświadczenia, ${QUESTS[q].gold} zł${q[0] === 'p' ? ', epicki przedmiot' : ''}</p>`}</div>`).join(''); const k = Object.keys(P.q); open(`${f(k.filter(active)) || '<p>Brak zadań w toku.</p>'}${P.done.length ? '<h3>Ukończone</h3>' + f(P.done, 1) : ''}`, 'Dziennik', 'journal'); }
function settings() {
  const sl = (k, n, a, b, s) => `<label class="set">${n}<input type="range" id="o_${k}" min="${a}" max="${b}" step="${s}" value="${SET[k]}"></label>`, ch = (k, n) => `<label class="set">${n}<input type="checkbox" id="o_${k}" ${SET[k] ? 'checked' : ''}></label>`, se = (k, n, o, v) => `<label class="set">${n}<select id="o_${k}">${o.map(([a, b]) => `<option value="${a}" ${v === a ? 'selected' : ''}>${b}</option>`).join('')}</select></label>`;
  open(`<div class="cols"><div><h3 style="margin-top:0">Grafika</h3>${se('quality', 'Jakość', [['niska', 'Niska'], ['srednia', 'Średnia'], ['wysoka', 'Wysoka'], ['ultra', 'Ultra']], SET.quality)}${sl('scale', 'Skala rozdzielczości', 0.5, 1, 0.05)}${ch('shadows', 'Cienie')}${ch('grass', 'Trawa i kwiaty')}${ch('bloom', 'Poświata')}${ch('fps', 'Licznik klatek')}<h3>Kamera i walka</h3>${se('cam', 'Widok', [['izo', 'Izometryczny'], ['tpp', 'Trzecia osoba']], SET.cam)}${sl('zoom', 'Oddalenie kamery', 0.7, 1.5, 0.05)}${sl('sens', 'Czułość obrotu', 0.3, 2.5, 0.1)}${ch('shake', 'Wstrząsy ekranu')}${ch('nums', 'Liczby obrażeń')}${P ? `<label class="set">Pokazuj hełm<input type="checkbox" id="o_helm" ${P.helm ? 'checked' : ''}></label>` : ''}${P ? se('diff', 'Poziom trudności', Object.entries(DIFF).map(([k, v]) => [k, v.n]), P.diff) : ''}</div>
  <div><h3 style="margin-top:0">Dźwięk</h3>${sl('music', 'Muzyka', 0, 1, 0.05)}${sl('sfx', 'Efekty', 0, 1, 0.05)}<h3>Sterowanie</h3><p>WSAD: ruch. Mysz: celowanie, lewy przycisk: atak. 1 do 4: umiejętności. Spacja: unik. Q: mikstura. E: rozmowa i skrzynie. I: ekwipunek, K: drzewko, J: dziennik, V: zmiana kamery.</p><p>W trzeciej osobie kliknij obraz, żeby obracać kamerę myszą. Escape zwalnia kursor.</p><p>Na telefonie: lewa strona ekranu to gałka ruchu, przyciski są po prawej. Cel wybiera się sam. W trzeciej osobie przeciągaj palcem po prawej stronie, żeby się rozglądać.</p><p class="dim">Trudniejszy poziom daje lepsze łupy. Działa na potwory, które pojawią się po zmianie.</p><div class="row"><button id="menuB">Menu główne</button></div><p class="dim" style="font-size:14px">Modele: KayKit (Kay Lousberg) i Mesh2Motion, licencja CC0. Silnik: three.js, fizyka: Rapier.</p></div></div>`, 'Ustawienia', 'set');
  for (const k of Object.keys(SET).concat('diff')) { const e = $('o_' + k); if (e) e.oninput = () => { if (k === 'diff') { P.diff = e.value; return; } SET[k] = e.type === 'checkbox' ? e.checked : e.type === 'range' ? +e.value : e.value; applySet(); }; } if ($('o_helm')) $('o_helm').onchange = e => { P.helm = e.target.checked; buildHero(); }; $('menuB').onclick = () => { save(); location.reload(); };
}

/* ---------- HUD ---------- */
let msgT; function msg(a, b = '', t = 2.6) { $('msg').innerHTML = `<h2>${a}</h2><p>${b}</p>`; $('msg').style.opacity = 1; clearTimeout(msgT); msgT = setTimeout(() => { $('msg').style.opacity = 0; }, t * 1000); }
function note(h) { const d = document.createElement('div'); d.innerHTML = h; $('log').append(d); while ($('log').children.length > 5) $('log').firstChild.remove(); setTimeout(() => d.remove(), 6000); }
function buildHud() {
  $('menu').innerHTML = [['cam', 'Zmień kamerę'], ['bag', 'Ekwipunek'], ['tree', 'Drzewko umiejętności'], ['book', 'Dziennik'], ['gear', 'Ustawienia']].map(([k, n]) => `<button id="m_${k}" aria-label="${n}" title="${n}">${svg(k)}</button>`).join('');
  $('m_cam').onclick = () => camMode(); $('m_bag').onclick = () => bag(); $('m_tree').onclick = tree; $('m_book').onclick = journal; $('m_gear').onclick = settings;
  const b = (id, k, key, n) => `<button class="sk" id="${id}" aria-label="${n}" title="${n}">${svg(k)}<small>${key}</small><i class="cd"></i><em></em></button>`;
  $('skills').innerHTML = b('atk', 'sw', '', 'Atak') + SKILLS.map((s, i) => b('s' + i, s.id, i + 1, s.n)).join('') + b('dodge', 'dodge', 'spacja', 'Unik') + b('pot', 'pot', 'Q', 'Mikstura');
  const tap = (id, f) => { $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (state === 'play') f(); }); };
  $('atk').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); held.atk = 1; $('atk').setPointerCapture(e.pointerId); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('atk').addEventListener(t, () => { held.atk = 0; }); SKILLS.forEach((s, i) => tap('s' + i, () => skill(i))); tap('dodge', dodge); tap('pot', potion); $('act').addEventListener('pointerdown', e => { e.stopPropagation(); }); $('act').onclick = interact; hudBtns();
}
function hudBtns() { if (!$('m_bag') || !P) return; $('m_bag').classList.toggle('dot', !!fresh); $('m_tree').classList.toggle('dot', P.pts > 0); $('pot').querySelector('small').textContent = 'Q ' + P.pots; if (touch) $('pot').querySelector('em').textContent = P.pots; track(); }
function hud() {
  $('nm').textContent = `${P.name}, poz. ${P.lvl}`; $('gold').textContent = P.gold + ' zł'; const w = (i, v) => { $(i).style.width = clamp(v, 0, 1) * 100 + '%'; }; w('hp', pl.hp / S.hp); w('mp', pl.mp / S.mp); w('xpi', P.xp / need()); $('hpt').textContent = `${Math.ceil(pl.hp)} / ${S.hp}`; $('mpt').textContent = `${Math.floor(pl.mp)} / ${S.mp}`;
  SKILLS.forEach((s, i) => { const b = $('s' + i), c = pl.cds[i]; b.classList.toggle('lock', P.lvl < s.lvl); b.classList.toggle('nom', pl.mp < s.mana); b.children[2].style.height = c / s.cd * 100 + '%'; b.children[3].textContent = P.lvl < s.lvl ? '' : c > 0 ? Math.ceil(c) : ''; }); $('vig').style.opacity = pl.hurt > 0 ? 0.55 : pl.hp < S.hp * 0.28 ? 0.35 : 0;
}
const v3 = new T.Vector3(); const proj = (x, y, z) => { v3.set(x, y, z).project(cam); return v3.z > 1 ? null : [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
let fps = 60;
function overlay(dt) {
  cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.clearRect(0, 0, W, H); if (state === 'menu') return; cx.textAlign = 'center'; cx.lineJoin = 'round'; const F = "'Alegreya Sans',sans-serif", txt = (s, x, y, c, f) => { cx.font = f; cx.strokeStyle = '#140d1ccc'; cx.lineWidth = 4; cx.strokeText(s, x, y); cx.fillStyle = c; cx.fillText(s, x, y); };
  for (const m of mobs) { if (m.hp <= 0 || m.boss || dist(m, pl) > 24) continue; const near = m.hp < m.max || m.st !== 'idle' || m.stat || dist(m, pl) < 8; if (!near) continue; const p = proj(m.x, m.h + 0.35, m.z); if (!p) continue; const w = m.d.elite ? 76 : 42; cx.fillStyle = '#140d1ccc'; cx.fillRect(p[0] - w / 2 - 1, p[1] - 1, w + 2, 7); cx.fillStyle = m.stun > 0 ? '#8fc0ff' : m.d.elite ? '#d05cff' : '#e2464f'; cx.fillRect(p[0] - w / 2, p[1], w * m.hp / m.max, 5); if (m.d.elite) txt(m.n, p[0], p[1] - 6, '#eac8ff', `700 15px ${F}`); }
  for (const n of npcs) { const p = proj(n.x, 3, n.z); if (!p || dist(n, pl) > 26) continue; txt(n.n, p[0], p[1], '#f3e9d6', `700 16px ${F}`); if (marker(n)) txt('!', p[0], p[1] - 20 + Math.sin(time * 4) * 3, '#9bd85c', `700 40px 'Grenze Gotisch',serif`); }
  for (const d of drops) if (d.it && d.l > 0.4 && dist(d, pl) < 15) { const p = proj(d.x, 1.3, d.z); if (p) txt(d.it.n, p[0], p[1], RAR[d.it.r].c, `700 ${d.it.r > 1 ? 16 : 14}px ${F}`); }
  for (const t of texts) { t.l -= dt; t.y += dt * 2; const p = proj(t.x, t.y, t.z); if (!p) continue; cx.globalAlpha = clamp(t.l * 2.4, 0, 1); txt(t.t, p[0], p[1], t.c, `800 ${t.big ? 30 : 20}px ${F}`); } cx.globalAlpha = 1; texts = texts.filter(t => t.l > 0);
  // Strzałka do celu
  const q = mainQ() || Object.keys(P.q).find(active), at = q && QUESTS[q].at; if (at && !bossOn && state === 'play') { const d = Math.hypot(at[0] - pl.x, at[1] - pl.z); if (d > 16) { const Y = yaw(), a = Math.atan2(at[1] - pl.z, at[0] - pl.x) + Y, r = Math.min(W, H) * 0.24, x = W / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r * 0.8; cx.save(); cx.translate(x, y); cx.rotate(a); cx.globalAlpha = 0.85; cx.fillStyle = '#9bd85c'; cx.strokeStyle = '#140d1c'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(15, 0); cx.lineTo(-9, 10); cx.lineTo(-4, 0); cx.lineTo(-9, -10); cx.closePath(); cx.stroke(); cx.fill(); cx.restore(); cx.globalAlpha = 1; txt(Math.round(d) + ' m', x, y + 27, '#d9f5bd', `700 14px ${F}`); } }
  if (SET.fps) { fps += (1 / Math.max(dt, 0.001) - fps) * 0.05; txt(Math.round(fps) + ' kl./s', W / 2, 20, '#fff', `700 14px ${F}`); }
  mmT -= dt; if (mmT < 0) { mmT = 0.12; minimap(at); }
}
let mmT = 0, mmBg; function minimap(at) {
  const c = $('mm'), x = c.getContext('2d'), k = 3; if (!mmBg) { mmBg = document.createElement('canvas'); mmBg.width = 480; mmBg.height = 630; const b = mmBg.getContext('2d'); b.fillStyle = '#3a4a3f'; b.fillRect(0, 0, 480, 630); b.fillStyle = '#1d2a24'; for (const s of solids) { b.beginPath(); b.arc((s.x + 80) * k, (s.z + 118) * k, 4 + s.r * 2, 0, 7); b.fill(); } b.fillStyle = '#b8a07a55'; for (const a of Object.values(AREAS)) { b.beginPath(); b.arc((a[0] + 80) * k, (a[1] + 118) * k, a[2] * k, 0, 7); b.fill(); } }
  x.clearRect(0, 0, 264, 264); x.save(); x.beginPath(); x.arc(132, 132, 130, 0, 7); x.clip(); x.fillStyle = '#1d2a24'; x.fillRect(0, 0, 264, 264); x.translate(132, 132); x.rotate(yaw()); x.translate(-132, -132); x.drawImage(mmBg, 132 - (pl.x + 80) * k, 132 - (pl.z + 118) * k); const dot = (o, c, r) => { x.fillStyle = c; x.beginPath(); x.arc(132 + (o.x - pl.x) * k, 132 + (o.z - pl.z) * k, r, 0, 7); x.fill(); };
  for (const m of mobs) if (m.hp > 0) dot(m, m.d.elite ? '#d86bff' : '#ff6464', m.d.elite ? 7 : 4); for (const n of npcs) dot(n, '#fff', 5); for (const t of things) if (!t.used) dot(t, t.k === 'herb' ? '#8fd8ff' : '#ffd34d', 4); if (at) { let dx = (at[0] - pl.x) * k, dz = (at[1] - pl.z) * k; const l = Math.hypot(dx, dz), q = Math.min(1, 118 / l); x.fillStyle = '#9bd85c'; x.beginPath(); x.arc(132 + dx * q, 132 + dz * q, 9, 0, 7); x.fill(); }
  x.translate(132, 132); x.rotate(-pl.a + Math.PI); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -11); x.lineTo(8, 9); x.lineTo(-8, 9); x.fill(); x.restore();
}

/* ---------- Sterowanie ---------- */
const keys = {}, held = { atk: 0 }, mouse = { on: 0, x: 0, y: 0, wx: 0, wz: 0 }, joy = { id: null, x: 0, y: 0, ox: 0, oy: 0 }; let touch = coarse; if (touch) document.body.classList.add('touch');
addEventListener('keydown', e => { if (/INPUT|SELECT/.test(e.target.tagName)) return; const k = e.code; if (e.repeat) return; keys[k] = 1; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(k) && state === 'play') e.preventDefault(); if (state === 'talk' && ['Space', 'Enter', 'KeyE'].includes(k)) { e.preventDefault(); return talkInc(); } if (k === 'Escape') return state === 'win' ? close() : state === 'play' ? settings() : 0; const w = { KeyI: ['bag', () => bag()], KeyK: ['tree', tree], KeyJ: ['journal', journal] }[k]; if (w && state === 'win' && win === w[0]) return close(); if (w && (state === 'play' || state === 'win')) return w[1](); if (state !== 'play') return; if (/^Digit[1-4]$/.test(k)) skill(+k[5] - 1); if (k === 'Space') dodge(); if (k === 'KeyV') camMode(); if (k === 'KeyQ') potion(); if (k === 'KeyE') interact(); });
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; held.atk = 0; });
$('gl').addEventListener('pointerdown', e => {
  initAudio(); if (e.pointerType === 'touch') { if (!touch) { touch = true; document.body.classList.add('touch'); hudBtns(); } if (joy.id === null && e.clientX < W * 0.6 && state === 'play') { joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0; const j = $('joy'); j.style.display = 'block'; j.style.left = e.clientX - 60 + 'px'; j.style.top = e.clientY - 60 + 'px'; j.firstChild.style.transform = ''; } else if (tpp() && look3.id === null) { look3.id = e.pointerId; look3.x = e.clientX; look3.yy = e.clientY; } return; }
  if (touch && !coarse) { touch = false; document.body.classList.remove('touch'); } mouse.on = 1; mouse.x = e.clientX; mouse.y = e.clientY; if (tpp() && state === 'play' && !document.pointerLockElement) { try { $('gl').requestPointerLock()?.catch?.(() => {}); } catch { /* ramka może blokować */ } } if (e.button === 0) held.atk = 1; if (e.button === 2) skill(0);
});
addEventListener('pointermove', e => { if (e.pointerId === joy.id) { let x = e.clientX - joy.ox, y = e.clientY - joy.oy; const l = Math.hypot(x, y), m = Math.min(1, 48 / (l || 1)); x *= m; y *= m; joy.x = x / 48; joy.y = y / 48; $('joy').firstChild.style.transform = `translate(${x}px,${y}px)`; } else if (e.pointerId === look3.id) { turnCam((e.clientX - look3.x) * 1.7, (e.clientY - look3.yy) * 1.4); look3.x = e.clientX; look3.yy = e.clientY; } else if (e.pointerType === 'mouse') { if (tpp() && state === 'play') { if (document.pointerLockElement) turnCam(e.movementX, e.movementY); else if (e.buttons & 2) turnCam(e.clientX - mouse.x, e.clientY - mouse.y); } mouse.on = 1; mouse.x = e.clientX; mouse.y = e.clientY; } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joy').style.display = 'none'; } else if (e.pointerId === look3.id) look3.id = null; else if (e.pointerType === 'mouse') held.atk = 0; });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', e => { if (state === 'play') { SET.zoom = clamp(SET.zoom + Math.sign(e.deltaY) * 0.06, 0.7, 1.5); store.set(KEY + '-set', SET); } }, { passive: true }); addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { pauseAudio(document.hidden); if (document.hidden) save(); });
const tpp = () => SET.cam === 'tpp' && state !== 'menu', yaw = () => tpp() ? look3.y : Math.PI / 4, look3 = { y: 0, p: 0.34, id: null, x: 0, yy: 0 };
function camMode(v) { SET.cam = v || (SET.cam === 'tpp' ? 'izo' : 'tpp'); if (SET.cam === 'tpp') look3.y = pl.a + Math.PI; else if (document.pointerLockElement) document.exitPointerLock(); applySet(); note(SET.cam === 'tpp' ? 'Kamera: trzecia osoba' : 'Kamera: izometryczna'); }
const turnCam = (dx, dy) => { look3.y -= dx * 0.0042 * SET.sens; look3.p = clamp(look3.p + dy * 0.003 * SET.sens, 0.08, 1.05); };
function moveVec() { let x = joy.x, z = joy.y; if (keys.KeyW || keys.ArrowUp) z--; if (keys.KeyS || keys.ArrowDown) z++; if (keys.KeyA || keys.ArrowLeft) x--; if (keys.KeyD || keys.ArrowRight) x++; const l = Math.hypot(x, z), q = Math.max(1, l), y = yaw(), c = Math.cos(y), s = Math.sin(y); return { x: (x * c + z * s) / q, z: (z * c - x * s) / q, l: Math.min(1, l) }; }
let target = null; function interact() { if (!target || state !== 'play') return; const t = target; if (t.k === 'npc') { pl.a = Math.atan2(t.x - pl.x, t.z - pl.z); talk(t); } if (t.k === 'chest') openChest(t); if (t.k === 'herb') { t.used = 1; t.o.visible = false; play('loot'); parts.burst(t.x, 0.6, t.z, '#a8e4ff', 18, 3, 0.3, 0.8, 0); if (active('p1')) prog('p1'); else { heal(S.hp * 0.3); note('Srebrzeń leczy Twoje rany'); } if (!active('p1')) t.re = time + 180; } }

/* ---------- Kolizje ---------- */
let gridC = {}; const ck = (x, z) => Math.floor(x / 5) + ',' + Math.floor(z / 5); function mkGrid() { gridC = {}; for (const s of solids) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = ck(s.x + i * 5, s.z + j * 5); (gridC[k] ??= []).push(s); } }
function collide(o, r) { for (const s of gridC[ck(o.x, o.z)] || []) { const dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz), m = s.r + r; if (d < m && d > 0.001) { o.x = s.x + dx / d * m; o.z = s.z + dz / d * m; } } o.x = clamp(o.x, -73, 73); o.z = clamp(o.z, -111, 83); }

/* ---------- Pętla ---------- */
function step(dt) {
  time += dt; for (const q of [...queue]) { q.t -= dt; if (q.t <= 0) { queue.splice(queue.indexOf(q), 1); q.f(); } }
  for (const k of ['atk', 'dodge', 'dcd', 'inv', 'hurt', 'slowT', 'pot', 'spin']) pl[k] = Math.max(0, (pl[k] || 0) - dt); pl.cds = pl.cds.map(c => Math.max(0, c - dt)); pl.mp = Math.min(S.mp, pl.mp + S.regen * dt); if (Math.hypot(pl.x, pl.z - 64) < 14) { pl.hp = Math.min(S.hp, pl.hp + S.hp * 0.12 * dt); if (P.pots < 3) { P.pots = 3; hudBtns(); } }
  if (pl.dead) { pl.dead -= dt; if (pl.dead <= 0) revive(); }
  else {
    const v = moveVec(); let sp = S.move * (pl.slowT ? 0.6 : 1); if (touch || !mouse.on) { if (v.l > 0.1 && !pl.atk) turnTo(Math.atan2(v.x, v.z), dt); } else if (v.l > 0.1 && !pl.atk) turnTo(Math.atan2(v.x, v.z), dt);
    if (pl.dodge > 0) { pl.x += Math.sin(pl.a) * 15 * dt; pl.z += Math.cos(pl.a) * 15 * dt; } else { if (pl.lunge > 0) { const s = (pl.lungeV || 7) * dt; pl.lunge -= dt; pl.x += Math.sin(pl.a) * s; pl.z += Math.cos(pl.a) * s; if (pl.lunge <= 0) pl.lungeV = 0; } if (pl.atk && !pl.spin) sp *= 0.35; pl.x += v.x * sp * dt; pl.z += v.z * sp * dt; if (held.atk || keys.KeyF) attack(); }
    if (v.l > 0.1) { if (hero.once && !pl.atk && !pl.dodge) hero.free(); hero.loop('Running_A', 0.75 + v.l * 0.4 * S.move / 6.4); if (R() < dt * 6) parts.add(pl.x, 0.1, pl.z, 0, 0.6, 0, P.life ? '#7a9a5a' : '#6a6a80', 0.5, 0.5); } else hero.loop('Idle');
    collide(pl, pl.r); const q = Math.hypot(pl.x, pl.z + 84); if (!P.gate && q < 24) { pl.x *= 24 / q; pl.z = -84 + (pl.z + 84) * 24 / q; } if (bossOn && q > 20) { pl.x *= 20 / q; pl.z = -84 + (pl.z + 84) * 20 / q; }
    if (P.tree.aura) { pl.aura = (pl.aura || 0) - dt; if (pl.aura <= 0) { pl.aura = 0.7; for (const m of [...mobs]) if (m.hp > 0 && dist(m, pl) < 3.6 + m.r) hurtMob(m, S.dmg * 0.22, { dot: 1 }); } }
  }
  hero.g.position.set(pl.x, 0, pl.z); hero.g.rotation.y = pl.a; hero.update(dt); stepPhysics(dt, pl, boss);
  for (const m of [...mobs]) mob(m, dt);
  // Pociski, strefy, ostrzeżenia
  for (const s of shots) { s.l -= dt; if (s.hammer) { s.g.position.y = Math.max(0.8, s.l / 0.55 * 15); s.g.rotation.z = s.l * 3; if (s.l <= 0) s.f(); continue; } s.x += s.vx * dt; s.z += s.vz * dt; s.g.position.set(s.x, 1.3, s.z); if (R() < 0.6) parts.add(s.x, 1.3, s.z, 0, 0.5, 0, s.col, 0.5, 0.35); if (Math.hypot(s.x - pl.x, s.z - pl.z) < 0.85 && !pl.dead) { if (pl.inv <= 0) { hurtPl(s.dmg, s.from); s.l = 0; } } if ((gridC[ck(s.x, s.z)] || []).some(o => Math.hypot(o.x - s.x, o.z - s.z) < o.r)) s.l = 0; if (s.l <= 0) { sc.remove(s.g); parts.burst(s.x, 1.3, s.z, s.col, 10, 4, 0.35); } } shots = shots.filter(s => s.l > 0);
  for (const t of tele) { t.l -= dt; if (t.dead) { sc.remove(t.G); continue; } const k = clamp(1 - t.l / t.t, 0.02, 1); t.b.scale.set(k, k, 1); if (t.l <= 0) { t.dead = 1; sc.remove(t.G); t.f(t); } } tele = tele.filter(t => !t.dead);
  for (const z of zones) { z.l -= dt; z.t -= dt; if (R() < 0.5) { const a = R() * 6.28, q = R() * z.r; parts.add(z.x + Math.cos(a) * q, 0.1, z.z + Math.sin(a) * q, 0, 2.5, 0, '#ffe58a', 0.3, 0.8); } if (z.t <= 0) { z.t = 0.5; if (Math.hypot(pl.x - z.x, pl.z - z.z) < z.r) heal(S.hp * 0.035 * z.p); for (const m of [...mobs]) if (m.hp > 0 && Math.hypot(m.x - z.x, m.z - z.z) < z.r + m.r) hurtMob(m, z.pw * 0.38 * z.p, { dot: 1 }); } if (z.l <= 0) sc.remove(z.g); } zones = zones.filter(z => z.l > 0);
  for (const s of slashes) { s.l -= dt; const k = s.l / s.t; s.m.material.opacity = k * 0.6; if (s.grow) s.m.scale.setScalar(s.grow * (1.05 - k)); if (s.l <= 0) { sc.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); } } for (let i = slashes.length; i--;) if (slashes[i].l <= 0) slashes.splice(i, 1);
  for (const d of [...drops]) { d.l += dt; const k = Math.min(1, d.l / 0.45); if (k < 1 || !d.set) { d.x = d.sx + (d.tx - d.sx) * k; d.z = d.sz + (d.tz - d.sz) * k; d.g.position.set(d.x, Math.sin(k * Math.PI) * 1.8, d.z); if (k === 1) d.set = 1; } if (d.k === 'item') d.g.children[0].rotation.y += dt * 1.6; const q = dist(d, pl); if (d.l > 0.5 && !pl.dead) { if (d.k !== 'item' && q < 3.4 && q > 0.1) { d.x += (pl.x - d.x) / q * 11 * dt; d.z += (pl.z - d.z) / q * 11 * dt; d.g.position.set(d.x, 0, d.z); } if (q < 1.25) take(d); } }
  // Interakcje
  target = null; let bd = 3; for (const t of [...things, ...npcs]) { if (t.re && time > t.re) { t.re = 0; t.used = 0; if (t.k === 'herb') t.o.visible = true; else { sc.add(t.g); if (t.lid) t.lid.rotation.x = 0; } } if (t.used) { if (t.lid && t.re) t.lid.rotation.x += (-1.7 - t.lid.rotation.x) * Math.min(1, dt * 9); continue; } const d = dist(t, pl); if (d < bd) { bd = d; target = t; } }
  const A = $('act'); show('act', !!target); if (target) { const s = (touch ? '' : 'E: ') + target.lab; if (A.textContent !== s) A.textContent = s; }
  for (const n of npcs) { n.act.loop(n.an); const d = dist(n, pl), want = d < 7 ? Math.atan2(pl.x - n.x, pl.z - n.z) : n.a; let da = want - n.act.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); n.act.g.rotation.y += da * Math.min(1, dt * 5); if (d < 34) n.act.update(dt); }
  const want = bossOn ? 'boss' : P.life ? 'zycie' : 'las'; music(want); hud();
}
const turnTo = (a, dt) => { let d = a - pl.a; d = Math.atan2(Math.sin(d), Math.cos(d)); pl.a += d * Math.min(1, dt * 14); };
function mob(m, dt) {
  if (m.stat) { m.t += dt; if (m.hp > 0) { m.mat.emissiveIntensity += (1 + Math.sin(m.t * 3) * 0.35 - m.mat.emissiveIntensity) * Math.min(1, dt * 6); if (R() < dt * 5 && dist(m, pl) < 30) parts.add(m.x + (R() - 0.5) * 2, 0.4, m.z + (R() - 0.5) * 2, 0, 1.6, 0, '#c65cff', 0.35, 1.4); } else mobs.splice(mobs.indexOf(m), 1); return; }
  const A = m.act, d = dist(m, pl); if (m.boss) { if (m.hp > 0) bossAI(m, dt); A.update(dt); if (m.burn > 0 && m.hp > 0) burn(m, dt); return; }
  if (m.st === 'dead') { m.t += dt; if (m.y > 0) { m.vy -= 22 * dt; m.y = Math.max(0, m.y + m.vy * dt); A.g.position.y = m.y; } if (m.kx) { m.x += m.kx * dt; m.z += m.kz * dt; m.kx *= Math.exp(-4 * dt); m.kz *= Math.exp(-4 * dt); A.g.position.x = m.x; A.g.position.z = m.z; } if (m.t < 3) A.update(dt); if (m.t > 3) A.g.position.y -= dt * 0.8; if (m.t > 5) { sc.remove(A.g); if (m.camp && (m.t < 60 || d < 32)) return; mobs.splice(mobs.indexOf(m), 1); if (m.camp && !(m.type === 'matka' && 0)) spawn(m.type, m.hx, m.hz, CAMPS.find(c => c[0] === m.type)[5] + P.tier * 4, { camp: 1 }); } return; }
  const far = d > (tpp() ? 48 : 34); A.g.visible = !far; if (far) return; if (m.vy || m.y) { m.vy -= 22 * dt; m.y = Math.max(0, (m.y || 0) + m.vy * dt); if (!m.y) { m.vy = 0; parts.burst(m.x, 0.1, m.z, '#8a8296', 6, 3, 0.5, 0.4); } else m.stun = Math.max(m.stun, 0.3); } const c = clips(m), D = m.d; m.cd -= dt; m.t -= dt; if (m.burn > 0) { burn(m, dt); if (m.hp <= 0) return; }
  if (Math.abs(m.kx) + Math.abs(m.kz) > 0.1) { m.x += m.kx * dt; m.z += m.kz * dt; const f = Math.exp(-9 * dt); m.kx *= f; m.kz *= f; }
  const go = (x, z, s) => { const a = Math.atan2(x - m.x, z - m.z); let da = a - m.a; da = Math.atan2(Math.sin(da), Math.cos(da)); m.a += da * Math.min(1, dt * 9); m.x += Math.sin(a) * s * dt; m.z += Math.cos(a) * s * dt; };
  if (m.stun > 0) { m.stun -= dt; A.loop(c.idle, 0.25); if (R() < dt * 8) parts.add(m.x + (R() - 0.5), m.h, m.z + (R() - 0.5), 0, 0.6, 0, '#9fd0ff', 0.3, 0.5); }
  else if (m.st === 'rise') { if (m.t <= 0) { m.st = 'chase'; A.free(); } }
  else if (m.st === 'idle') { if (d < 9.5 && !pl.dead && Math.hypot(pl.x, pl.z - 64) > 15) alertMob(m); if (m.t < 0) { m.t = 3 + R() * 5; const a = R() * 6.28; m.wx = m.hx + Math.cos(a) * 3.5; m.wz = m.hz + Math.sin(a) * 3.5; } if (Math.hypot(m.wx - m.x, m.wz - m.z) > 0.6 && m.t > 1.5) { go(m.wx, m.wz, 1.2); A.loop(c.walk, 0.8); } else A.loop(c.idle); }
  else if (m.st === 'back') { go(m.hx, m.hz, D.spd); A.loop(c.run); m.hp = Math.min(m.max, m.hp + m.max * 0.4 * dt); if (Math.hypot(m.hx - m.x, m.hz - m.z) < 1.5) m.st = 'idle'; }
  else if (m.st === 'wind') { if (m.t <= 0) { m.st = 'rec'; m.t = 0.45; if (D.ranged) { for (const k of (m.lvl > 8 ? [-0.2, 0, 0.2] : [0])) bolt(m.x + Math.sin(m.a), m.z + Math.cos(m.a), m.a + k, 11, m.dmg, m); } else if (!m.tl) { let da = Math.atan2(pl.x - m.x, pl.z - m.z) - m.a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (d < D.rng + m.r * 0.5 + 0.75 && Math.abs(da) < 1.2) { hurtPl(m.dmg, m); if (D.slow) pl.slowT = 1.4; } } m.tl = null; } }
  else if (m.st === 'rec') { if (m.t <= 0) { m.st = 'chase'; A.free(); } }
  else { // pościg
    if (pl.dead || Math.hypot(pl.x, pl.z - 64) < 13 || (!m.add && Math.hypot(m.x - m.hx, m.z - m.hz) > 30)) { m.st = 'back'; return; }
    const want = D.ranged ? D.rng : D.rng + 0.2; if (d > want) { go(pl.x, pl.z, D.spd); A.loop(c.run, D.mdl === 'spider' ? 1.7 : D.spd / 4.6); } else { let a = Math.atan2(pl.x - m.x, pl.z - m.z), da = a - m.a; da = Math.atan2(Math.sin(da), Math.cos(da)); m.a += da * Math.min(1, dt * 8); if (D.ranged && d < 4.5) { m.x -= Math.sin(a) * D.spd * 0.7 * dt; m.z -= Math.cos(a) * D.spd * 0.7 * dt; A.loop('Walking_A', -1); } else A.loop(c.idle);
      if (m.cd <= 0) { m.st = 'wind'; m.t = D.wind; m.cd = D.cd * (0.85 + R() * 0.4); m.a = a; A.shot(D.ranged ? 'Spellcast_Shoot' : pick(c.atk), D.wind + 0.45); if (D.elite) m.tl = telegraph({ x: m.x + Math.sin(a) * 0.5, z: m.z + Math.cos(a) * 0.5, a, r: D.rng + 2, half: 0.95, t: D.wind, f: t => { shake = Math.max(shake, 0.25); play('bash'); if (inTele(t) && m.hp > 0) { hurtPl(m.dmg, m); if (D.slow) pl.slowT = 1.6; } } }); } }
  }
  for (const o of mobs) if (o !== m && o.hp > 0 && !o.stat) { const dx = m.x - o.x, dz = m.z - o.z, r = m.r + o.r; if (Math.abs(dx) < r && Math.abs(dz) < r) { const q = Math.hypot(dx, dz); if (q < r && q > 0.01) { m.x += dx / q * (r - q) * 0.3; m.z += dz / q * (r - q) * 0.3; } } }
  if (d < m.r + pl.r && !pl.dodge) { const q = d || 1; m.x += (m.x - pl.x) / q * (m.r + pl.r - d); m.z += (m.z - pl.z) / q * (m.r + pl.r - d); } collide(m, m.r * 0.7); A.g.position.set(m.x, m.y || 0, m.z); A.g.rotation.set(m.y ? -Math.min(1.1, m.y * 0.5) : 0, m.a, 0); A.update(dt);
}
function burn(m, dt) { m.burn -= dt; m.bt = (m.bt || 0) - dt; if (R() < 0.4) parts.add(m.x + (R() - 0.5) * m.r * 2, R() * m.h, m.z + (R() - 0.5) * m.r * 2, 0, 2, 0, '#ff9a3c', 0.5, 0.4); if (m.bt <= 0) { m.bt = 0.6; hurtMob(m, S.dmg * 0.25, { dot: 1 }); } }

const cp = new T.Vector3(0, 12, 70), look = new T.Vector3(0, 1, 58), ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), nd = new T.Vector2(), hit = new T.Vector3(); const DEAD = { fog: new T.Color('#3a3f52'), sun: new T.Color('#dcd2ff'), sky: new T.Color('#c3c8f0'), gr: new T.Color('#4b4152') }, LIVE = { fog: new T.Color('#a9d8d2'), sun: new T.Color('#fff0cc'), sky: new T.Color('#e4f4ff'), gr: new T.Color('#6f8a4a') };
let lifeK = 0, lastT = 0;
function atmosphere(dt) {
  if (wave > 0 && wave < 260) { wave += dt * (8 + wave * 0.35); U.uR.value = wave; } const near = wave > 0 ? clamp((wave - Math.hypot(pl.x, pl.z + 84)) / 14, 0, 1) : 0; lifeK += (near - lifeK) * Math.min(1, dt * 1.6); const mix = (o, k) => o.copy(DEAD[k]).lerp(LIVE[k], lifeK); mix(sc.fog.color, 'fog'); sc.background.copy(sc.fog.color); mix(sun.color, 'sun'); mix(hemi.color, 'sky'); mix(hemi.groundColor, 'gr'); sun.intensity = 2.1 + lifeK * 0.45; hemi.intensity = 1.5 - lifeK * 0.1; torch.intensity = 6 * (1 - lifeK); fire.intensity = 55 + Math.sin(time * 11) * 9 + Math.sin(time * 17) * 6;
  { const hd = wave > 0 ? clamp((wave - 38) / 40, 0, 1) : 0, L = heart.leaves; if (L) { L.visible = hd > 0.01; L.scale.setScalar(Math.max(0.01, hd)); L.position.set(0, 5.4 + (1 - hd) * 8, 0); if (hd > 0 && !heart.done) { heart.done = 1; for (const m of heart.mats) { if (m.emissiveIntensity > 1) { m.color.set('#9bff5c'); m.emissive.set('#7be03a'); } else m.color.set('#6b4a33'); } } } }
  if (barrier) { barrier.visible = !P?.gate || bossOn; barrier.material.opacity = 0.35 + Math.sin(time * 3) * 0.12; }
  if (R() < dt * 34) parts.add((R() - 0.5) * 0.7, 0.4, 64 + (R() - 0.5) * 0.7, (R() - 0.5) * 0.5, 1.6 + R() * 1.6, (R() - 0.5) * 0.5, pick(['#ff8a2a', '#ffb84a', '#ff5a2a']), 0.9, 0.7);
  if (R() < dt * 9) { const x = pl.x + (R() - 0.5) * 30, z = pl.z + (R() - 0.5) * 26; parts.add(x, 0.3 + R() * 2, z, (R() - 0.5) * 0.6, 0.25 + R() * 0.3, (R() - 0.5) * 0.6, lifeK > 0.5 ? '#fff3a0' : '#a06adf', 0.22, 4); }
}
function camera(dt) {
  const f = state === 'menu' ? menuCam() : null; if (f) { cp.lerp(f[0], Math.min(1, dt * 4)); look.lerp(f[1], Math.min(1, dt * 4)); }
  else { if (tpp()) { let zz = SET.zoom * (bossOn ? 1.5 : 1) * (W < H ? 1.25 : 1); const y = look3.y; { const L = Math.cos(look3.p) * 6.2 * zz; for (let t = 0.8; t < L; t += 0.35) { const x = pl.x + Math.sin(y) * t, z = pl.z + Math.cos(y) * t; if ((gridC[ck(x, z)] || []).some(s => s.r >= 0.9 && Math.hypot(s.x - x, s.z - z) < s.r + 0.25)) { zz *= Math.max(0.46, (t - 0.3) / L); break; } } } const h = Math.cos(look3.p) * 6.2 * zz; if (touch && look3.id === null && joy.id !== null && !bossOn) { let d = pl.a + Math.PI - look3.y; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 2.4) look3.y += d * dt * 0.9; } cp.lerp(v3.set(pl.x + Math.sin(y) * h, 1.9 + Math.sin(look3.p) * 6.2 * zz, pl.z + Math.cos(y) * h), Math.min(1, dt * 16)); look.lerp(v3.set(pl.x - Math.sin(y) * 1.5, 1.9, pl.z - Math.cos(y) * 1.5), Math.min(1, dt * 18)); } else { const z = SET.zoom * (W < H ? 1.12 : 1) * (bossOn ? 1.18 : 1), k = Math.min(1, dt * 7), bx = bossOn ? (boss.x - pl.x) * 0.36 : 0, bz = bossOn ? (boss.z - pl.z) * 0.36 : 0; cp.lerp(v3.set(pl.x + bx + 8.2 * z, 14 * z, pl.z + bz + 8.2 * z), k); look.lerp(v3.set(pl.x + bx - 0.4, 0.9, pl.z + bz - 0.4), k); } }
  const T3 = tpp(), yy = yaw(); U.uD.value.set(Math.sin(yy), Math.cos(yy)); T3 ? U.uF.value.set(8, 1.2, 0.3) : U.uF.value.set(10, 1.6, 1.1); sc.fog.near = T3 ? 26 : 26; sc.fog.far = T3 ? 95 : 64;
  cam.position.copy(cp); cam.lookAt(look); if (SET.shake && shake > 0.01) { cam.position.x += (R() - 0.5) * shake * 0.7; cam.position.y += (R() - 0.5) * shake * 0.7; } shake *= Math.exp(-6 * dt); { const o = T3 ? 12 : 3, sx = pl.x - Math.sin(yy) * o, sz = pl.z - Math.cos(yy) * o; sun.position.set(sx - 14, 30, sz + 12); sun.target.position.set(sx, 0, sz); } torch.position.set(pl.x, 3.2, pl.z + 0.5); U.uP.value.set(pl.x, 0, pl.z); cam.updateMatrixWorld();
  if (mouse.on && !touch) { nd.set(mouse.x / W * 2 - 1, 1 - mouse.y / H * 2); ray.setFromCamera(nd, cam); if (ray.ray.intersectPlane(plane, hit)) { mouse.wx = hit.x; mouse.wz = hit.z; } }
}
const menuCam = () => { const p = W < 700; return p ? [new T.Vector3(1.1, 2.4, 66.6), new T.Vector3(0, -1.35, 58)] : [new T.Vector3(-1.2, 2.3, 64.2), new T.Vector3(-1.5, 1.25, 58)]; };
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now; const rd = dt; tickAll(dt, rd); draw();
}
function tickAll(dt, rd) {
  if (slow > 0) { slow -= dt; dt *= 0.35; } U.uT.value += dt; if (state === 'play') step(dt); else { time += dt; if (hero && state === 'menu') { hero.loop('Idle'); hero.g.rotation.y = 0.1 + Math.sin(time * 0.5) * 0.25; hero.update(dt); npcs.forEach(n => { n.act.loop('Idle'); n.act.update(dt); }); } if (state === 'talk') { hero.loop('Idle'); hero.update(dt); npcs.forEach(n => { n.act.loop('Idle'); n.act.update(dt); }); } }
  atmosphere(dt); parts.update(dt); camera(rd); overlay(rd);
}

/* ---------- Menu i start ---------- */
function menu() {
  state = 'menu'; const old = store.get(KEY); P = old || newHero(); pl.x = 0; pl.z = 58; pl.a = 0; stats(); buildHero(); show('start', true); const m = $('make');
  if (old) { m.innerHTML = `<button class="go" id="cont">Graj dalej: ${esc(old.name)}, poziom ${old.lvl}</button><div class="row"><button id="newG">Nowy bohater</button><button id="setG">Ustawienia</button></div>`; $('cont').onclick = begin; $('newG').onclick = () => { $('newG').textContent = 'Na pewno? Stary bohater zniknie'; $('newG').onclick = () => { P = newHero(); creator(); }; }; $('setG').onclick = () => { settings(); back(); }; } else creator();
}
const back = () => { $('x').onclick = () => { close(); state = 'menu'; }; };
function creator() {
  const seg = (k, l) => `<div class="seg">${l.map(([v, n]) => `<button data-k="${k}" data-v="${v}" class="${String(P[k]) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`; stats(); buildHero();
  $('make').innerHTML = `<label for="hn">Imię paladyna</label><input id="hn" maxlength="16" autocomplete="off" value="${esc(P.name)}">${seg('race', Object.entries(RACES).map(([k, r]) => [k, r.n]))}<div class="dim" style="margin:-6px 0 10px">${RACES[P.race].d}</div>${seg('sex', [['m', 'Mężczyzna'], ['k', 'Kobieta']])}${seg('helm', [['true', 'W hełmie'], ['false', 'Bez hełmu']])}${P.sex === 'm' ? seg('beard', [['false', 'Bez brody'], ['true', 'Z brodą']]) : ''}<div class="seg">${CLOAKS.map((c, i) => `<button class="sw ${P.cloak === i ? 'on' : ''}" data-k="cloak" data-v="${i}" aria-label="Peleryna ${i + 1}" style="background:${i ? c : '#d8434a'}"></button>`).join('')}</div>${seg('diff', Object.entries(DIFF).map(([k, d]) => [k, d.n]))}<button class="go" id="goB">Ruszaj do puszczy</button>`;
  $('hn').oninput = e => { P.name = e.target.value; }; $('make').querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { const k = b.dataset.k, v = b.dataset.v; P[k] = v === 'true' ? true : v === 'false' ? false : k === 'cloak' ? +v : v; play('ui'); initAudio(); creator(); }; }); $('goB').onclick = () => { P.name = P.name.trim() || 'Rycerz'; const w = makeItem(1); Object.assign(w, { n: 'Miecz rekruta', s: 'bron', r: 0, mdl: 'sword_1handed', st: { dmg: 8 }, spd: 1, fx: undefined }); P.eq.bron = w; begin(); };
}
function begin() {
  initAudio(); show('start', false); show('hud', true); buildHud(); stats(); pl.hp = S.hp; pl.mp = S.mp; pl.x = 0; pl.z = 57; pl.a = Math.PI; gear(); mobs.forEach(m => sc.remove(m.act?.g || m.grp)); mobs = []; populate(); addCrystals(); mkBoss(); if (P.life) { wave = 260; U.uR.value = 260; } state = 'play'; track(); save(); msg('Spaczona puszcza', active('g1') ? 'Znajdź Mirael przy ognisku' : 'Witaj z powrotem'); setInterval(save, 15000);
}
async function boot() {
  await loadAll(p => { $('lb').style.width = p * 90 + '%'; }); $('lt').textContent = 'Sadzę drzewa…'; await new Promise(r => setTimeout(r, 30)); buildWorld(sc); parts = new Particles(sc); placeThings(); mkGrid(); $('lt').textContent = 'Budzę potwory…'; await initPhysics(sc); addBreakables(); applySet(); rn.compile(sc, cam); window.READY = 1; menu(); cp.copy(menuCam()[0]); look.copy(menuCam()[1]); show('load', false); requestAnimationFrame(frame);
}
// Do testów z konsoli przeglądarki
window.G = { pl, get P() { return P; }, get S() { return S; }, get mobs() { return mobs; }, get state() { return state; }, get boss() { return boss; }, get drops() { return drops; }, get things() { return things; }, step(n, dt = 1 / 30) { for (let i = 0; i < n; i++) tickAll(dt, dt); }, render() { draw(); }, camMode, SET, look3, applySet, breakables, blast, info: rn.info, begin, skill, attack, killMob, hurtMob, makeItem, bag, tree, settings, journal, interact, talkInc: () => talkInc(), stats, gear, held, keys, prog, score, pot: potion };
window.JOY = (x, z) => { mouse.on = 0; const y = yaw(), c = Math.cos(y), s = Math.sin(y); joy.x = x * c - z * s; joy.y = z * c + x * s; };
if ('serviceWorker' in navigator && location.protocol === 'https:' && /github\.io$/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
boot().catch(e => { console.error(e); $('lt').textContent = 'Nie udało się uruchomić gry: ' + e.message; });
