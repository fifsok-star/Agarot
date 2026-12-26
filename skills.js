// Wykonanie umiejętności, zwykłych ataków i duchów przywoływacza. Opisy i liczby są w classes.js.
import * as T from 'three';
import { SKILL, CLASSES, PETS } from './classes.js';
import { Actor } from './actor.js';
import { play } from './audio.js';
import * as FX from './spellfx.js';
// Brzmienie umiejętności: k_<id>, a dla kilku wspólne
const CASTS = { chain: 'bolt_mag', shards: 'k_frost', pillar: 'firecast', judge: 'k_rays', smite: 'holycast', frenzy: 'k_frenzy' }, castSnd = id => CASTS[id] || 'k_' + id;
import { net, send, sendTo } from './net.js';
let g; export const initSkills = x => { g = x; FX.initFx(x, vis); };
const R = Math.random, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), add = { blending: T.AdditiveBlending, depthWrite: false, transparent: true, side: T.DoubleSide };
export const rank = id => (g.P.tree[id] || 0) + (CLASSES[g.P.cls].first === id ? 1 : 0);
export const cdOf = s => (s.id === 'miracle' ? 600 : s.cd * (1 - 0.06 * (g.P.tree.tempo || 0)));
const power = id => 1 + 0.25 * (Math.max(1, rank(id)) - 1);
const dmgOf = s => g.S.dmg * (1 + g.S.power / 100) * (s.p || 0) * power(s.id);

/* ---------- Efekty widoczne dla całej drużyny ---------- */
const vis = []; // {l, t, f(dt,k), end}
const V = {
  ring(x, z, r, c) { FX.wave(x, z, r, '#ffffff', c, 0.45); },
  slash(x, z, a, r, c, full) { FX.arc(x, z, a, r, full ? '#fff0d8' : '#ffffff', c, full ? 6.28 : 2.6, full ? 0.3 : 0.2, full ? 0.9 + R() * 0.5 : 1.05, full ? (R() - 0.5) * 0.25 : (R() - 0.5) * 0.5); },
  nova(id, x, z, r, c, a) { FX.NOVA[id]?.(x, z, r, c, a); },
  burst(x, y, z, c, n, sp, size, life) { g.parts.burst(x, y, z, c, n, sp, size, life); },
  zap(pts, c) { const sh = c === SKILL.disc.c, q = pts[Math.min(1, pts.length - 1)]; play(sh ? 'dischit' : 'zap', q[0], q[2]); FX.bolts(pts, c, sh); },
  shot(x, z, a, v, size, c, life, arrow, id) { const o = FX.shotMesh(size, c, arrow, id); o.position.set(x, 1.2, z); o.rotation.y = a; g.dyn.add(o); vis.push({ l: life, t: life, f(dt) { x += Math.sin(a) * v * dt; z += Math.cos(a) * v * dt; o.position.set(x, 1.2, z); FX.spinShot(o, dt); if (g.hitSolid(x, z)) this.l = 0; }, end() { FX.dropShot(o); g.parts.burst(x, 1.2, z, c, 6, 3, 0.3); } }); },
  // Uderzenie z góry: młot, meteor, słup, ogień, strzały, smok
  fall(look, x, z, r, delay, c) { const hit = (FX.FALL[look] || FX.FALL.pillar)(x, z, r, delay, c), big = look === 'hammer' || look === 'meteor'; vis.push({ l: delay, t: delay, end() { if (this.x) return; this.x = 1; if (quiet) return; hit(); play(look === 'dragon' ? 'f_fire' : 'f_' + look, x, z); if (big) g.shake(look === 'meteor' ? 1 : 0.8); g.blast(x, z, r + (big ? 4 : 1), big ? 17 : 7, big ? 9 : look === 'fire' ? 8 : 4); } }); },
  scorch(x, z, r) { const m = new T.Mesh(new T.CircleGeometry(r * 0.8, 24), new T.MeshBasicMaterial({ color: '#1a1014', transparent: true, opacity: 0.6, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z); g.dyn.add(m); vis.push({ l: 6, t: 6, f(dt, k) { m.material.opacity = Math.min(0.6, k); }, end() { g.dyn.remove(m); } }); },
  flyby(x0, z0, a, len, c) { const A = new Actor('dragon', 1.1); A.tint(c); A.o.traverse(o => { if (o.isMesh) { o.material.transparent = true; o.material.opacity = 0.62; o.material.emissive.set(c); o.material.emissiveIntensity = 0.5; } }); A.loop('fly-flap', 1.6); g.dyn.add(A.g); play('m_dragon', x0, z0, 0.8); const T0 = 1.9; vis.push({ l: T0, t: T0, f(dt, k) { const q = (1 - k) * (len + 22) - 13; A.g.position.set(x0 + Math.sin(a) * q, 4.2, z0 + Math.cos(a) * q); A.g.rotation.y = a; A.update(dt); }, end() { g.dyn.remove(A.g); } }); },
  zone(x, z, r, dur, c, pid, trap, id) { return FX.zone(id, x, z, r, dur, c, pid, trap); },
  aura(pid, c, dur) { FX.aura(pid, c, dur); },
  bubble(pid, c, dur) { FX.bubble(pid, c, dur, pid === net.id); },
  line(x, z, a, len, w, c) { FX.beamLine(x, z, a, len, w, c); },
  heal(pid) { FX.healUp(pid); },
  rise(pid) { const h = g.heroOf(pid); if (h) { FX.pillarOf(h.x, h.z, 1.2, 18, '#fff0a0', 0.9); FX.sigil(h.x, h.z, 2.4, '#fff0a0', 1.3, 2); FX.healUp(pid, '#fff0a0'); V.ring(h.x, h.z, 4, '#fff0a0'); play('level'); } },
  sound(n, x, z, r) { play(n, x, z, r); },
};
export const playFx = (n, a) => V[n]?.(...a);
export const fx = (n, ...a) => { V[n]?.(...a); if (net.on) send({ t: 'fx', n, a }); };
export const local = V, warmFx = () => FX.warm();
let quiet = 0;
export function clearSkills() { quiet = 1; for (const v of vis) v.end?.(); quiet = 0; vis.length = 0; shots.length = 0; zones.length = 0; clearPets(); }

/* ---------- Pociski gracza ---------- */
const shots = [], zones = [];
function fire(o) { const m = FX.shotMesh(o.size || 1, o.c, o.arrow, o.id); m.position.set(o.x, 1.2, o.z); m.rotation.y = o.a; g.dyn.add(m); shots.push({ ...o, m, seen: new Map(), pierce: o.pierce || 0, l: o.life || 1.1 }); if (net.on) send({ t: 'fx', n: 'shot', a: [+o.x.toFixed(1), +o.z.toFixed(1), +o.a.toFixed(2), o.v, o.size || 1, o.c, o.life || 1.1, o.arrow, o.id] }); }
function shotEnd(s) { if (s.boom) { fx('nova', 'boom', +s.x.toFixed(1), +s.z.toFixed(1), s.boom, s.c); fx('burst', s.x, 1, s.z, s.c, 18, 8, 0.45, 0.6); fx('sound', s.id === 'ballling' ? 'zap' : 'x_fire', +s.x.toFixed(1), +s.z.toFixed(1)); g.blast(s.x, s.z, s.boom + 2, 11, 6); g.hitWood(s.boom, 0, s.x, s.z); for (const m of [...g.mobs]) if (m.hp > 0 && Math.hypot(m.x - s.x, m.z - s.z) < s.boom + m.r) g.hurtMob(m, s.d, { burn: s.burn, push: s.push, up: s.up, fx: s.x, fz: s.z }); } else g.parts.burst(s.x, 1.2, s.z, s.c, 7, 4, 0.3); FX.dropShot(s.m); }
export function basic() { // zwykły atak na dystans
  const { P, pl, S } = g, C = CLASSES[P.cls], lotr = C.kind === 'lotr', dur = (lotr ? 0.5 : 0.56) / (S.spd * (1 + S.haste / 100)); pl.a = g.aimAt(); pl.atk = dur; pl.combo = (pl.combo + 1) % 3; g.hero.free(); g.hero.shot(lotr ? '2H_Ranged_Shoot' : pl.combo === 2 ? '1H_Ranged_Shoot' : 'Spellcast_Shoot', dur * 1.2); g.anim(lotr ? '2H_Ranged_Shoot' : 'Spellcast_Shoot', dur * 1.2);
  g.later(dur * 0.32, () => { fx('sound', lotr ? 'bow' : C.kind === 'paladyn' ? 'swing' : { uzdr: 'bolt_uz', przyw: 'bolt_pr' }[P.cls] || 'bolt_mag', +pl.x.toFixed(1), +pl.z.toFixed(1)); const n = P.tree.grad ? 3 : 1, boost = !lotr && pl.combo === 2 ? 1.5 : 1; for (let i = 0; i < n; i++) fire({ x: pl.x + Math.sin(pl.a) * 0.8, z: pl.z + Math.cos(pl.a) * 0.8, a: pl.a + (i - (n - 1) / 2) * 0.13, v: lotr ? 30 : 21, d: S.dmg * (lotr ? 0.95 : 0.88) * boost * (n > 1 ? 0.62 : 1), c: C.bolt, size: boost > 1 ? 1.5 : 1, arrow: lotr ? 1 : 0, push: 2.5, mana: 2.2, life: 0.75, basic: 1 }); });
}
function shotTick(dt) {
  for (const s of shots) {
    s.l -= dt; if (s.homing) { let b, bd = 12; for (const m of g.mobs) if (m.hp > 0) { const d = Math.hypot(m.x - s.x, m.z - s.z); if (d < bd) { bd = d; b = m; } } if (b) s.a += Math.max(-7 * dt, Math.min(7 * dt, wrap(Math.atan2(b.x - s.x, b.z - s.z) - s.a))); }
    s.x += Math.sin(s.a) * s.v * dt; s.z += Math.cos(s.a) * s.v * dt; s.m.position.set(s.x, 1.2, s.z); s.m.rotation.y = s.a; FX.spinShot(s.m, dt); if (R() < 0.7) g.parts.add(s.x, 1.2, s.z, 0, 0.4, 0, s.c, 0.35 * (s.size || 1), 0.3); if (s.v < 10 && !s.homing && R() < 0.25) local.zap([[s.x, 1.2, s.z], [s.x + (R() - 0.5) * 5, 0.2, s.z + (R() - 0.5) * 5]], s.c);
    for (const m of [...g.mobs]) { if (m.hp <= 0 || s.l <= 0) continue; const d = Math.hypot(m.x - s.x, m.z - s.z); if (d > m.r + (s.wide || 0.45)) continue; const last = s.seen.get(m); if (last !== undefined && (!s.again || last - s.l < s.again)) continue; s.seen.set(m, s.l); if (s.boom) { s.l = 0; break; } g.hurtMob(m, s.d, { push: s.push, up: s.up, burn: s.burn, slow: s.slow, fx: s.x - Math.sin(s.a), fz: s.z - Math.cos(s.a) }); if (s.mana) g.pl.mp = Math.min(g.S.mp, g.pl.mp + s.mana); if (s.leech) g.heal(g.S.hp * s.leech, 1); if (s.basic) g.onBasic(m); if (s.pierce-- <= 0) s.l = 0; }
    if (s.l > 0 && g.hitSolid(s.x, s.z)) { g.hitWood(1, 0, s.x, s.z); s.l = 0; } if (s.l > 0 && !s.boom && g.woodNear(s.x, s.z)) { g.hitWood(1.1, 0, s.x, s.z); if (!s.pierce) s.l = 0; } if (s.l <= 0) shotEnd(s);
  }
  for (let i = shots.length; i--;) if (shots[i].l <= 0) shots.splice(i, 1);
}

/* ---------- Umiejętności ---------- */
function spotAim(s, max = 13) { // myszą: miejsce kursora, inaczej największa grupa wrogów
  const { pl } = g, c = g.cursor(); if (c) { const d = Math.hypot(c.x - pl.x, c.z - pl.z), k = Math.min(1, max / (d || 1)); return [pl.x + (c.x - pl.x) * k, pl.z + (c.z - pl.z) * k]; }
  let b = null, bn = 0; for (const m of g.mobs) if (m.hp > 0 && Math.hypot(m.x - pl.x, m.z - pl.z) < max) { const n = g.mobs.filter(o => o.hp > 0 && Math.hypot(o.x - m.x, o.z - m.z) < s.r).length + (m.boss ? 5 : 0); if (n > bn) { bn = n; b = m; } } return b ? [b.x, b.z] : [pl.x + Math.sin(pl.a) * 6, pl.z + Math.cos(pl.a) * 6];
}
const near = (x, z, r, f) => { for (const m of [...g.mobs]) if (m.hp > 0 && Math.hypot(m.x - x, m.z - z) < r + m.r) f(m); };
export function useSkill(slot) {
  const { P, pl, S } = g, id = P.bar[slot], s = SKILL[id]; if (!s || pl.dead || pl.down || pl.dodge > 0) return; if ((pl.cd[id] || 0) > 0) return; if (pl.mp < s.mana) { g.note('Za mało many'); play('err'); return; }
  if (s.k === 'miracle' && P.mir > Date.now()) { g.note(`Cud wróci za ${Math.ceil((P.mir - Date.now()) / 60000)} min`); return; }
  pl.mp -= s.mana; pl.cd[id] = P.tree.echo && R() < 0.2 ? 0.4 : cdOf(s); if (s.k === 'miracle') { P.mir = Date.now() + 600000; g.save(); } pl.a = g.aimAt(); run(s); g.hudBtns();
}
export function run(s) {
  const { pl, S, hero } = g, d = dmgOf(s), pw = power(s.id), me = net.id, an = (n, t) => { hero.free(); hero.shot(n, t); g.anim(n, t); }; fx('sound', castSnd(s.id), +pl.x.toFixed(1), +pl.z.toFixed(1)); const hit = { stun: s.stun ? s.stun + (s.id === 'bash' ? 0 : 0) : 0, push: s.push, up: s.up, burn: s.burn, slow: s.slow };
  if (s.k === 'proj') { pl.atk = 0.38; an(s.arrow ? '2H_Ranged_Shoot' : 'Spellcast_Shoot', 0.45); const n = s.cnt || 1; g.later(0.12, () => { for (let i = 0; i < n; i++) { const a = pl.a + (n > 1 ? (i / (n - 1) - 0.5) * s.spread : 0); fire({ ...s, d, x: pl.x + Math.sin(a) * 0.8, z: pl.z + Math.cos(a) * 0.8, a }); } }); }
  if (s.k === 'nova') { const go = () => { if (s.hits) fx('slash', pl.x, pl.z, 0, s.r, s.c, 1); g.blast(pl.x, pl.z, s.r + 1, s.push ? s.push * 1.3 : 6, 3); g.hitWood(s.r); near(pl.x, pl.z, s.r, m => g.hurtMob(m, d, hit)); }; const n = s.hits || 1; pl.atk = s.ad || 0.45; if (s.hits) pl.spin = s.ad; an(s.an || 'Spellcast_Raise', s.ad || 0.6); for (let i = 0; i < n; i++) g.later((s.hits ? 0.08 : 0.16) + i * (s.every || 0), () => { if (!s.hits) { fx('nova', s.id, +pl.x.toFixed(1), +pl.z.toFixed(1), s.r, s.c); g.shake(0.3); } go(); }); if (s.inv) g.hide(s.inv); if (s.pets) for (const q of pets) g.later(0.2, () => { fx('nova', s.id, +q.x.toFixed(1), +q.z.toFixed(1), s.r, s.c); near(q.x, q.z, s.r, m => g.hurtMob(m, d * 0.7, hit)); }); }
  if (s.k === 'spot') {
    const [x, z] = spotAim(s), n = s.cnt || 1, a = Math.atan2(x - pl.x, z - pl.z); pl.a = a; pl.atk = 0.5; an(s.look === 'hammer' ? '2H_Melee_Attack_Chop' : s.look === 'arrows' ? '2H_Ranged_Shoot' : 'Spellcast_Raise', 0.8); if (s.line) fx('flyby', x - Math.sin(a) * s.spread, z - Math.cos(a) * s.spread, a, s.spread * 2, s.c); 
    for (let i = 0; i < n; i++) { let X = x, Z = z; if (s.line) { const q = (i / (n - 1) - 0.5) * 2 * s.spread; X += Math.sin(a) * q; Z += Math.cos(a) * q; } else if (i && s.spread) { const t = g.mobs.filter(m => m.hp > 0 && Math.hypot(m.x - x, m.z - z) < s.spread + 1); if (s.look === 'pillar' && t.length && R() < 0.7) { const m = t[Math.floor(R() * t.length)]; X = m.x; Z = m.z; } else { const b = R() * 6.28, q = Math.sqrt(R()) * s.spread; X += Math.cos(b) * q; Z += Math.sin(b) * q; } }
      g.later(i * (s.every || 0) + (s.line ? 0.35 : 0), () => { fx('fall', s.look, +X.toFixed(1), +Z.toFixed(1), s.r, s.delay, s.c); g.later(s.delay, () => { near(X, Z, s.r, m => g.hurtMob(m, d, { ...hit, fx: X, fz: Z })); g.hitWood(s.r, 0, X, Z); }); }); }
  }
  if (s.k === 'zone') { let x = pl.x, z = pl.z; if (s.aim) [x, z] = spotAim(s, 11); pl.atk = 0.4; an('Spellcast_Raise', 0.7); const v = V.zone(x, z, s.r, s.dur, s.c, s.follow ? me : 0, s.trap, s.id); if (net.on) send({ t: 'fx', n: 'zone', a: [+x.toFixed(1), +z.toFixed(1), s.r, s.dur, s.c, s.follow ? me : 0, s.trap, s.id] }); zones.push({ s, x, z, l: s.dur, t: s.trap ? 0.6 : 0, d, v, pw }); }
  if (s.k === 'dash') { const c = g.cursor(); let len = s.len; if (s.jump && c) len = Math.max(0.25, Math.min(s.len, Math.hypot(c.x - pl.x, c.z - pl.z) / s.v)); pl.atk = len + 0.15; pl.lunge = len; pl.lungeV = s.v; pl.jump = s.jump ? len : 0; pl.jumpT = len; pl.jumpH = s.jump || 0; pl.inv = Math.max(pl.inv, s.inv ? Math.min(0.6, s.inv) : len); if (s.an) an(s.an, len + 0.25); else { an('Dodge_Forward', 0.35); fx('nova', 'gone', +pl.x.toFixed(1), +pl.z.toFixed(1), 1, s.c); } if (s.inv > 1) g.hide(s.inv); if (s.crit) pl.sure = time() + 5; if (s.p) g.later(len, () => { const cone = s.half; fx('nova', s.id, +pl.x.toFixed(1), +pl.z.toFixed(1), s.r, s.c, +pl.a.toFixed(2)); g.shake(s.jump ? 0.7 : 0.3); if (s.jump) fx('sound', 'slam', +pl.x.toFixed(1), +pl.z.toFixed(1)); g.blast(pl.x, pl.z, s.r + 1.5, 13, 6, cone ? pl.a : undefined, cone); g.hitWood(s.r, cone); const o = { ...hit }; if (s.id === 'bash') o.stun += 0.5 * (rank('bash') - 1); near(pl.x, pl.z, s.r, m => { if (cone && Math.abs(wrap(Math.atan2(m.x - pl.x, m.z - pl.z) - pl.a)) > cone && Math.hypot(m.x - pl.x, m.z - pl.z) > m.r + 0.5) return; g.hurtMob(m, d, o); }); }); }
  if (s.k === 'line') { pl.atk = 0.42; an('Spellcast_Shoot', 0.5); g.later(0.15, () => { fx('line', +pl.x.toFixed(1), +pl.z.toFixed(1), +pl.a.toFixed(2), s.len, s.w, s.c); near(pl.x, pl.z, s.len, m => { const dx = m.x - pl.x, dz = m.z - pl.z, al = dx * Math.sin(pl.a) + dz * Math.cos(pl.a), pe = Math.abs(dx * Math.cos(pl.a) - dz * Math.sin(pl.a)); if (al > 0 && pe < s.w + m.r) g.hurtMob(m, d, hit); }); g.blast(pl.x, pl.z, s.len, 8, 3, pl.a, 0.3); }); }
  if (s.k === 'chain') { pl.atk = 0.4; an(s.id === 'disc' ? '1H_Melee_Attack_Slice_Horizontal' : 'Spellcast_Shoot', 0.5); const pts = [[pl.x, 1.4, pl.z]], done = new Set(); let x = pl.x, z = pl.z, first = 1; for (let i = 0; i < s.cnt; i++) { let b = null, bd = first ? 13 : s.jump; for (const m of g.mobs) if (m.hp > 0 && !done.has(m)) { let q = Math.hypot(m.x - x, m.z - z) - m.r; if (q > (first ? 13 : s.jump)) continue; if (first) { const o = Math.abs(wrap(Math.atan2(m.x - x, m.z - z) - pl.a)); if (o > 0.9 && g.aiming()) continue; q += o * 4; } if (q < bd || !b) { bd = q; b = m; } } if (!b) break; first = 0; done.add(b); x = b.x; z = b.z; pts.push([+x.toFixed(1), Math.min(3, b.h * 0.6), +z.toFixed(1)]); const k = i; g.later(0.1 + i * 0.06, () => g.hurtMob(b, d * 0.92 ** k, hit)); } if (pts.length > 1) g.later(0.1, () => fx('zap', pts, s.c)); else { pts.push([pl.x + Math.sin(pl.a) * 7, 1, pl.z + Math.cos(pl.a) * 7]); fx('zap', pts, s.c); } }
  if (s.k === 'buff') { an('Cheer', 0.7); pl.atk = 0.35; const b = Object.fromEntries(Object.entries(s.b).map(([k, v]) => [k, +(v * pw).toFixed(2)])); fx('nova', 'buff', +pl.x.toFixed(1), +pl.z.toFixed(1), 5, s.c); g.addBuff(s.id, b, s.dur, s.c); fx('aura', me, s.c, s.dur); if (s.party) for (const p of g.allies(18)) { sendTo(p.id, { t: 'buff', k: s.id, b, d: s.dur, c: s.c }); fx('aura', p.id, s.c, s.dur); } }
  if (s.k === 'shield') { an('Spellcast_Raise', 0.6); pl.atk = 0.3; const v = S.hp * s.pct * pw * (1 + S.power / 200); g.addShield(v, s.dur); fx('bubble', me, s.c, s.dur); if (s.party) for (const p of g.allies(18)) { sendTo(p.id, { t: 'shield', v, d: s.dur }); fx('bubble', p.id, s.c, s.dur); } }
  if (s.k === 'heal') { an('Spellcast_Raise', 0.6); pl.atk = 0.3; const k = s.pct * pw * (1 + S.power / 200); g.heal(S.hp * k); fx('heal', me); fx('nova', 'healing', +pl.x.toFixed(1), +pl.z.toFixed(1), 5, s.c); for (const p of g.allies(s.r)) if (!p.down) { sendTo(p.id, { t: 'heal', k }); fx('heal', p.id); } if (s.pets) for (const q of pets) q.hp = Math.min(q.max, q.hp + q.max * 0.5); }
  if (s.k === 'revive') { an('Spellcast_Long', 0.9); pl.atk = 0.5; const dn = g.allies(s.r).filter(p => p.down).sort((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(b.x - pl.x, b.z - pl.z))[0]; if (dn) { g.revive(dn.id, s.pct * pw); g.note(`Wskrzeszasz: ${dn.name}`); } else { const al = g.allies(s.r).filter(p => !p.down).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (al && al.hp / al.max < pl.hp / S.hp) { sendTo(al.id, { t: 'heal', k: 0.6 * pw }); fx('heal', al.id); } else { g.heal(S.hp * 0.6 * pw); fx('heal', me); } play('heal'); } }
  if (s.k === 'miracle') { an('Spellcast_Long', 1); pl.atk = 0.7; g.shake(0.4); g.heal(S.hp); fx('rise', me); fx('nova', 'miracle', +pl.x.toFixed(1), +pl.z.toFixed(1), 22, s.c); for (const p of g.allies(999)) { if (p.down) g.revive(p.id, 1); else { sendTo(p.id, { t: 'heal', k: 1 }); fx('heal', p.id); } } }
  if (s.k === 'summon') { an('Spellcast_Summon', 0.9); pl.atk = 0.45; const lg = g.P.tree.legion ? 1 : 0, n = s.cnt + (lg && s.cnt > 1 ? 1 : 0), max = s.max + (lg && /wilk|orzel/.test(s.pet) ? 1 : 0); for (let i = 0; i < n; i++) { const mine = pets.filter(p => p.kind === s.pet); if (mine.length >= max) killPet(mine.sort((a, b) => a.l - b.l)[0]); summon(s.pet, s.dur, pw); } }
}
const time = () => g.time;
function zoneTick(dt) {
  for (const z of zones) {
    const s = z.s; z.l -= dt; z.t -= dt; if (s.follow) { z.x = g.pl.x; z.z = g.pl.z; }
    if (s.pull) for (const m of g.mobs) if (m.hp > 0 && !m.boss && !m.stat && Math.hypot(m.x - z.x, m.z - z.z) < s.r + m.r) { const a = Math.atan2(z.x - m.x, z.z - m.z), v = s.pull * dt * (m.d.elite ? 0.4 : 1); g.nudge(m, Math.sin(a) * v, Math.cos(a) * v); }
    if (z.t <= 0) { z.t = s.every; if (s.trap) { if (g.mobs.some(m => m.hp > 0 && Math.hypot(m.x - z.x, m.z - z.z) < 1.4 + m.r)) { z.l = 0; if (z.v) z.v.l = 0; fx('sound', 'trapsnap', +z.x.toFixed(1), +z.z.toFixed(1)); fx('nova', 'trap', +z.x.toFixed(1), +z.z.toFixed(1), s.r, s.c); near(z.x, z.z, s.r, m => g.hurtMob(m, z.d, { stun: s.stun })); } continue; }
      if (s.heal) { if (Math.hypot(g.pl.x - z.x, g.pl.z - z.z) < s.r) g.heal(g.S.hp * s.heal * z.pw); for (const p of g.allies(99)) if (!p.down && Math.hypot(p.x - z.x, p.z - z.z) < s.r) sendTo(p.id, { t: 'heal', k: s.heal * z.pw, q: 1 }); }
      if (s.pull) g.blast(z.x, z.z, s.r, -6, 1); near(z.x, z.z, s.r, m => g.hurtMob(m, z.d, { dot: 1, slow: s.slow ? 0.8 : 0, burn: s.burn })); }
    if (z.l <= 0 && s.end) { fx('nova', 'void', +z.x.toFixed(1), +z.z.toFixed(1), s.r, s.c); fx('burst', z.x, 1, z.z, s.c, 60, 12, 0.7, 0.8); fx('sound', 'x_void', +z.x.toFixed(1), +z.z.toFixed(1)); g.shake(0.8); g.blast(z.x, z.z, s.r + 3, 16, 8); near(z.x, z.z, s.r, m => g.hurtMob(m, z.d / s.p * s.end, { push: 8, up: 7, fx: z.x, fz: z.z })); }
  }
  for (let i = zones.length; i--;) if (zones[i].l <= 0) zones.splice(i, 1);
}

/* ---------- Duchy ---------- */
export const pets = [];
export function petActor(kind) { const D = PETS[kind], a = new Actor(D.mdl, D.sc * (D.mdl.startsWith('sk_') ? 0.86 : 0.95)); a.tint(D.tint); if (D.wpn) a.hold('r', D.wpn); if (D.armor) g.dress(a, null, D.armor); a.o.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.72; o.material.emissive?.set(D.tint); o.material.emissiveIntensity = 0.35; o.castShadow = false; } }); a.mats = []; a.o.traverse(o => { if (o.isMesh) { o.material.userData = { e: o.material.emissive.clone(), ei: 0.35 }; a.mats.push(o.material); } }); g.dyn.add(a.g); return a; }
function summon(kind, dur, pw) { const D = PETS[kind], a = R() * 6.28, x = g.pl.x + Math.cos(a) * 1.8, z = g.pl.z + Math.sin(a) * 1.8, hp = g.S.hp * D.hp * pw; pets.push({ kind, D, act: petActor(kind), x, z, a, hp, max: hp, l: dur, cd: 0.3, pw, r: 0.6 }); fx('nova', 'summon', +x.toFixed(1), +z.toFixed(1), 2.1, D.tint); }
export function killPet(p) { p.hp = 0; g.bin(p.act.g); g.parts.burst(p.x, 1, p.z, p.D.tint, 22, 4, 0.4, 0.8, 0); pets.splice(pets.indexOf(p), 1); }
export function clearPets() { for (const p of [...pets]) { g.dyn.remove(p.act.g); } pets.length = 0; }
export function hurtPet(i, d) { const p = pets[i]; if (!p) return; p.hp -= d * (1 - g.S.armor * 0.6 / (g.S.armor * 0.6 + g.armK())); p.act.flash('#ff4040'); if (p.hp <= 0) killPet(p); }
export const PCL = { wolf: ['idle-alert', 'run', 'bite'], bear: ['idle-alert', 'run', 'bite'], eagle: ['flap', 'flap', 'glide'], sk_warrior: ['Idle_Combat', 'Running_A', '2H_Melee_Attack_Chop'] };
function petTick(dt) {
  for (const p of [...pets]) {
    const D = p.D, c = PCL[D.mdl], pl = g.pl; p.l -= dt; p.cd -= dt; if (p.l <= 0) { killPet(p); continue; } let b = null, bd = 13; for (const m of g.mobs) if (m.hp > 0 && !m.immune) { const q = Math.hypot(m.x - p.x, m.z - p.z) - m.r + Math.hypot(m.x - pl.x, m.z - pl.z) * 0.4; if (q < bd) { bd = q; b = m; } }
    const tx = b ? b.x : pl.x - Math.sin(pl.a) * 2 + (pets.indexOf(p) - 1) * 1.3, tz = b ? b.z : pl.z - Math.cos(pl.a) * 2, d = Math.hypot(tx - p.x, tz - p.z); if (Math.hypot(pl.x - p.x, pl.z - p.z) > 24) { p.x = pl.x + R() * 2; p.z = pl.z + R() * 2; } const want = b ? D.rng + b.r * 0.6 : 1.4; const a = Math.atan2(tx - p.x, tz - p.z); if (d > 0.3) p.a += wrap(a - p.a) * Math.min(1, dt * 10);
    if (d > want) { const v = Math.min(D.spd * dt, d - want + 0.05); p.x += Math.sin(a) * v; p.z += Math.cos(a) * v; p.act.loop(c[1], D.mdl === 'eagle' ? 1 : D.spd / 5); p.st = 1; } else { p.act.loop(c[0]); p.st = 0; if (b && p.cd <= 0) { p.cd = D.cd; p.st = 2; p.act.free(); p.act.shot(c[2], 0.5); g.anim2?.(p); const dm = g.S.dmg * D.p * p.pw * (1 + g.S.power / 200); g.later(0.2, () => { if (D.ranged) fire({ x: p.x, z: p.z, a: p.a, v: 20, d: dm, c: D.ranged, life: 0.8, size: 1 }); else if (D.aoe) { fx('ring', p.x + Math.sin(p.a) * 1.5, p.z + Math.cos(p.a) * 1.5, 3, D.tint); near(p.x + Math.sin(p.a) * 1.5, p.z + Math.cos(p.a) * 1.5, 2.4, m => g.hurtMob(m, dm, { stun: D.stun, push: 4, pet: 1 })); } else if (b.hp > 0) g.hurtMob(b, dm, { pet: 1 }); }); } }
    for (const o of pets) if (o !== p) { const dx = p.x - o.x, dz = p.z - o.z, q = Math.hypot(dx, dz); if (q < 1.2 && q > 0.01) { p.x += dx / q * dt * 3; p.z += dz / q * dt * 3; } } g.collide(p, 0.4); p.act.g.position.set(p.x, D.fly ? D.fly + Math.sin(g.time * 3) * 0.2 : 0, p.z); p.act.g.rotation.y = p.a; p.act.update(dt);
  }
}
export function skillTick(dt) { shotTick(dt); zoneTick(dt); petTick(dt); for (const v of vis) { v.l -= dt; v.f?.(dt, Math.max(0, v.l / v.t)); } for (let i = vis.length; i--;) if (vis[i].l <= 0) { const v = vis[i]; vis.splice(i, 1); v.end?.(); } }
