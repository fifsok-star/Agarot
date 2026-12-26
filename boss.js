// Bossowie: jeden zestaw ciosów, różne modele i kolory. Gospodarz wybiera cios, a każdy gracz sam liczy, czy oberwał.
import * as T from 'three';
import { BOSSES } from './zones.js';
import { Actor } from './actor.js';
import { play, music } from './audio.js';
import { net, send } from './net.js';
let g; export const initBoss = x => { g = x; };
const R = Math.random, pick = a => a[Math.floor(R() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), CZ = -84;
const H = { idle: 'Idle_Combat', walk: 'Walking_A', claw: '2H_Melee_Attack_Chop', nova: '2H_Melee_Attack_Spin', lines: '1H_Melee_Attack_Chop', orbs: 'Spellcast_Raise', rain: 'Spellcast_Raise', slam: '2H_Melee_Attack_Chop', breath: 'Spellcasting', call: 'Taunt', charge: 'Running_B', die: 'Death_A', intro: 'Taunt' };
const CL = { dragon: { idle: 'idle', walk: 'walk', claw: 'attack', breath: 'fire-breath', slam: 'fly-flap', die: 'death', x: 'roar' }, snake: { idle: 'idle', walk: 'sidewinding', claw: 'bite', breath: 'bite', slam: 'hit', die: 'death', x: 'hit' }, trex: { idle: 'idle', walk: 'walk', claw: 'attack', nova: 'tail-attack', slam: 'attack', charge: 'walk', die: 'death', x: 'roar' } };
const clip = (b, k) => { const c = CL[b.D.mdl]; return c ? c[k] || c.x : H[k]; };
export function makeBoss() {
  const W = g.W, key = W.cfg.boss, D = BOSSES[key], tier = W.dung ? 0 : W.tier || 0, df = g.diff(), n = g.party(), k = (1 + tier * 0.7) * (1.35 + (W.lvl - 1) * 0.29) * (W.dung?.grp ? 1.7 : 1), a = new Actor(D.mdl, D.sc); if (D.tint) a.tint(D.tint); if (D.wpn) a.hold('r', D.wpn); if (D.shd) a.hold('l', D.shd); if (D.helm || D.armor) g.dress(a, D.helm, D.armor, D.wings); if (D.crown) { const gl = g.glow(D.c, 7, 0.35); gl.position.y = 3; a.g.add(gl); }
  g.dyn.add(a.g); const hp = D.hp * k * df.hp * (df.dmg === 1 ? 1 : 1.25) * (1 + (n - 1) * 0.75);
  const b = { id: 'boss', boss: 1, type: 'boss', D, d: { xp: 400, elite: 1, n: D.n, g: 'm' }, n: tier && D.echo ? `${D.echo}, krąg ${tier + 1}` : D.n, act: a, r: D.r, h: D.h, hp, max: hp, dmg: D.dmg * (1 + tier * 0.5) * (1.2 + (W.lvl - 1) * 0.17) * (df.dmg === 1 ? 1 : 1.25) * df.dmg * (W.dung?.grp ? 1.3 : 1), lvl: W.lvl + (W.dung ? 5 : 9) + tier * 6, stun: 0, burn: 0, immune: 1, x: 0, z: CZ - 7, a: 0, st: 'sleep', t: 0, y: 0, cnt: 0, ph: 1 };
  a.g.position.set(b.x, 0, b.z); a.loop(clip(b, 'idle')); g.mobs.push(b); g.boss = b; g.bossOn = false; return b;
}
export function resetBoss(quiet) { const b = g.boss; if (b) { g.bin(b.act.g); g.removeMob(b); } g.mobs.filter(m => m.add).forEach(m => { g.dyn.remove(m.act.g); g.removeMob(m); }); g.bossOn = false; document.getElementById('boss').classList.add('hide'); makeBoss(); if (net.on && net.host && !quiet) send({ t: 'breset' }); }
export function startBoss() { const b = g.boss; g.bossOn = true; b.st = 'intro'; b.t = 2.2; b.act.free(); b.act.shot(clip(b, 'intro'), 2.2); play('bossroar'); g.shake(0.9); music('boss'); document.getElementById('bn').textContent = b.n; document.getElementById('boss').classList.remove('hide'); if (net.host) send({ t: 'bstart' }); }
const inArena = o => Math.hypot(o.x, o.z - CZ) < 21;
export function bossTick(b, dt, auth) {
  const A = b.act; b.t -= dt; const tg = auth ? g.nearest(b.x, b.z, 60, true) : null, tx = tg ? tg.x : b.p?.tx ?? g.pl.x, tz = tg ? tg.z : b.p?.tz ?? g.pl.z, da = wrap(Math.atan2(tx - b.x, tz - b.z) - b.a), d = Math.hypot(tx - b.x, tz - b.z), p2 = b.hp < b.max * 0.55;
  const turn = s => { b.a += clamp(da, -s * dt, s * dt); };
  if (b.st === 'sleep') { A.loop(clip(b, 'idle'), 0.7); if (auth) { const near = g.heroes().some(h => inArena(h)); if (!near) b.arm = 1; if (g.W.gate && near && (b.arm || !g.W.tier || g.W.dung) && !g.pl.dead) startBoss(); } }
  else if (b.st === 'intro') { if (auth) turn(1.4); if (b.t <= 0) { b.immune = 0; b.st = 'move'; b.t = 0.6; A.free(); } }
  else if (b.st === 'move') {
    if (auth) {
      turn(p2 ? 2.8 : 2.1); if (d > b.r + 3.6) { const s = (p2 ? 4.6 : 3.6) * dt; b.x += Math.sin(b.a) * s; b.z += Math.cos(b.a) * s; b.mv = 1; } else b.mv = 0;
      if (tg && b.t <= 0) choose(b, tg, d, p2);
      const need = g.heroes().filter(h => inArena(h)); if (!need.length) { b.lone = (b.lone || 0) + dt; if (b.lone > 2.5) { b.lone = 0; resetBoss(); return; } } else b.lone = 0;
    }
    A.loop(clip(b, b.mv ? 'walk' : 'idle'), b.mv ? 1.2 : 1);
  } else ability(b, dt, auth, p2);
  const q = Math.hypot(b.x, b.z - CZ); if (q > 16) { b.x *= 16 / q; b.z = CZ + (b.z - CZ) * 16 / q; }
  if (!auth && b.sx !== undefined && b.st !== 'slam' && b.st !== 'charge') { const k = Math.min(1, dt * 10); b.x += (b.sx - b.x) * k; b.z += (b.sz - b.z) * k; b.a += wrap(b.sa - b.a) * k; }
  A.g.position.set(b.x, b.y, b.z); A.g.rotation.y = b.a; document.getElementById('bh').style.width = b.hp / b.max * 100 + '%';
}
function choose(b, tg, d, p2) {
  const D = b.D, kit = D.kit; b.cnt++; let k = pick(kit); if (d < b.r + 5.5 && kit.includes('claw') && R() < 0.4) k = 'claw'; if (d > 9 && k === 'claw') k = kit.includes('charge') ? 'charge' : kit.includes('slam') ? 'slam' : pick(kit.filter(x => x !== 'claw')); if (k === b.last && R() < 0.7) k = pick(kit);
  const ph = b.hp / b.max; if (D.phases && b.ph < D.phases && ph < 1 - b.ph / D.phases + 0.01) { b.ph++; k = 'call'; g.msg(b.ph === 2 ? 'Okumen rozpościera skrzydła' : 'Okumen płonie gniewem', '', 2.4); send({ t: 'say', a: b.ph === 2 ? 'Okumen rozpościera skrzydła' : 'Okumen płonie gniewem' }); }
  if (k === 'call' && g.mobs.filter(m => m.add && m.hp > 0).length > 3) k = kit.find(x => x !== 'call'); b.last = k;
  const hs = g.heroes().filter(h => inArena(h)), lim = (x, z, m) => { const q = Math.hypot(x, z - CZ); return q > m ? [x * m / q, CZ + (z - CZ) * m / q] : [x, z]; }, [tx, tz] = lim(tg.x, tg.z, 15), p = { x: b.x, z: b.z, a: Math.atan2(tg.x - b.x, tg.z - b.z), tx, tz, p2: p2 ? 1 : 0, ph: b.ph };
  if (k === 'rain') { p.pts = []; for (const h of hs) for (let i = 0; i < (p2 ? 9 : 7); i++) { const a = R() * 6.28, q = i % 3 ? 2 + R() * 7 : 0; p.pts.push([+(h.x + Math.cos(a) * q).toFixed(1), +(h.z + Math.sin(a) * q).toFixed(1), +(i * 0.18).toFixed(2)]); } }
  if (k === 'lines') p.off = R() * 6.28; if (k === 'nova') p.in = R() < 0.5 ? 1 : 0; if (k === 'orbs') p.off = R() * 6.28;
  cast(b, k, p); send({ t: 'ab', k, p });
}
export function cast(b, k, p) {
  const A = b.act, D = b.D, dm = b.dmg; b.st = k; b.p = p; b.x = p.x; b.z = p.z; b.tick = 0; const tl = o => g.telegraph(o), hit = (t, m, o) => { if (g.inTele(t)) g.hurtPl(dm * m, b, o); g.petsHit(t, dm * m); }; A.free();
  if (k !== 'charge') A.shot(clip(b, k), { claw: 1.15, breath: 2.8, slam: 1.5, rain: 2.1, call: 1.8, nova: 1.5, lines: 1.4, orbs: 1.2 }[k]);
  if (k === 'claw') { play('swing2', b.x, b.z, 0.65, 1.3); b.t = 0.85; b.a = p.a; tl({ x: b.x, z: b.z, a: p.a, r: b.r + 5.4, half: 1.05, t: 0.75, f: t => { play('boom', t.x, t.z); g.shake(0.35); g.blast(t.x, t.z, 8, 11, 4, t.a, 1.1); hit(t, 1); } }); }
  if (k === 'breath') { b.t = 2.8; b.a = b.fa = p.a; tl({ x: b.x, z: b.z, a: p.a, r: 15, half: 0.42, t: 1.05, f: () => play('breath', b.x, b.z) }); }
  if (k === 'slam') { b.t = 1.5; b.sx0 = b.x; b.sz0 = b.z; tl({ x: p.tx, z: p.tz, r: 6.2, t: 1.35, f: t => { play('boom', t.x, t.z); g.shake(1); g.ring(t.x, t.z, 8, D.c); g.blast(t.x, t.z, 11, 16, 8); g.parts.burst(t.x, 0.3, t.z, D.c, 40, 10, 0.6); hit(t, 1.35); } }); }
  if (k === 'rain') { b.t = 2.3; play('bossroar', b.x, b.z, 1.25, 0.6); for (const [x, z, w] of p.pts) g.later(w, () => tl({ x, z, r: 2.5, t: 1, c: D.c, f: t => { play('boom', t.x, t.z); g.parts.burst(x, 0.3, z, D.c, 18, 7, 0.5); hit(t, 0.75); } })); }
  if (k === 'call') { b.t = 1.8; play('bossroar', b.x, b.z); g.shake(0.6); if (net.host || !net.on) { const n = (p.p2 ? 4 : 3) + (p.ph > 1 ? 1 : 0); for (let i = 0; i < n; i++) { const a = R() * 6.28; g.spawn(D.adds[i % D.adds.length], Math.cos(a) * 13, CZ + Math.sin(a) * 13, Math.max(1, b.lvl - 4), { add: 1, st: 'rise', t: 1.3 }); } } }
  if (k === 'nova') { b.t = 1.7; b.a = p.a; tl({ x: b.x, z: b.z, r: p.in ? 5.5 : 17, ri: p.in ? 0 : 5.2, t: 1.35, f: t => { play('boom', t.x, t.z); g.shake(0.8); g.ring(t.x, t.z, t.r, D.c); g.blast(t.x, t.z, t.r, 14, 6); for (let i = 0; i < 50; i++) { const a = i * 0.126, q = t.ri + (t.r - t.ri) * R(); g.parts.add(t.x + Math.sin(a) * q, 0.2, t.z + Math.cos(a) * q, 0, 4 + R() * 3, 0, D.c, 0.7, 0.7); } hit(t, 1.2, { slow: 1.5 }); } }); }
  if (k === 'lines') { b.t = 1.6; b.a = p.a; const n = p.p2 ? 8 : 6; for (let i = 0; i < n; i++) { const a = p.a + i / n * 6.283; tl({ x: b.x, z: b.z, a, r: 20, w: 1.15, t: 1.05, f: t => { if (!i) { play('shatter', b.x, b.z); g.shake(0.5); } for (let q = 2; q < 20; q += 1.2) g.parts.add(t.x + Math.sin(a) * q, 0.2, t.z + Math.cos(a) * q, 0, 6, 0, D.c, 0.9, 0.5, 9); hit(t, 0.95); } }); } }
  if (k === 'orbs') { play('orb', b.x, b.z, 0.7, 1.4); b.t = p.p2 ? 2.4 : 1.8; b.off = p.off; }
  if (k === 'charge') { b.t = 1.75; b.a = p.a; b.sx0 = b.x; b.sz0 = b.z; b.got = 0; A.loop(clip(b, 'charge'), 2); tl({ x: b.x, z: b.z, a: p.a, r: 24, w: b.r + 0.4, t: 0.85, f: () => { play('charge', b.x, b.z); g.shake(0.5); } }); }
}
function ability(b, dt, auth, p2) {
  const p = b.p || {}, D = b.D, end = t => { b.st = 'move'; b.t = t || (p2 ? 0.6 : 1.05); b.act.free(); b.y = 0; b.sx = b.x; b.sz = b.z; b.sa = b.a; };
  if (b.st === 'breath') { const e = 2.8 - b.t; if (e > 1.05 && e < 2.5) { b.a = b.fa + Math.sin((e - 1.05) * 4.3) * 0.2; const o = b.r + 1.6, ox = b.x + Math.sin(b.a) * o, oz = b.z + Math.cos(b.a) * o, oy = Math.min(3.6, b.h * 0.6); for (let i = 0; i < 6; i++) { const a = b.a + (R() - 0.5) * 0.7, v = 10 + R() * 8; g.parts.add(ox, oy - R() * 0.8, oz, Math.sin(a) * v, -oy * 0.6, Math.cos(a) * v, pick(D.f), 1.3 + R(), 0.6); } b.tick -= dt; if (b.tick <= 0) { b.tick = 0.28; const t = { x: b.x, z: b.z, r: 14.5, half: 0.44, a: b.a }; if (g.inTele(t)) g.hurtPl(b.dmg * 0.42, b); g.petsHit(t, b.dmg * 0.4); } } if (b.t <= 0) end(); return; }
  if (b.st === 'slam') { const e = clamp(1 - b.t / 1.4, 0, 1); b.x = b.sx0 + (p.tx - b.sx0) * e; b.z = b.sz0 + (p.tz - b.sz0) * e; b.y = Math.sin(e * Math.PI) * 6; if (b.t <= 0) end(1.1); return; }
  if (b.st === 'charge') { const e = 1.75 - b.t; if (e > 0.85) { const s = 26 * dt; b.x += Math.sin(b.a) * s; b.z += Math.cos(b.a) * s; g.blast(b.x, b.z, b.r + 2, 7, 4); if (!b.got && Math.hypot(g.pl.x - b.x, g.pl.z - b.z) < b.r + 0.9) { b.got = 1; g.hurtPl(b.dmg * 1.25, b); g.knock(b.a, 9); } if (R() < 0.7) g.parts.add(b.x, 0.3, b.z, 0, 3, 0, '#a89a90', 1.2, 0.6); } if (b.t <= 0 || Math.hypot(b.x, b.z - CZ) > 15.9 && e > 0.9) end(1.3); return; }
  if (b.st === 'orbs') { b.tick -= dt; if (b.tick <= 0 && b.t > 0.4) { b.tick = 0.17; b.off += 0.42; for (let i = 0; i < (p2 ? 3 : 2); i++) g.bolt(b.x, b.z, b.off + i * 6.283 / (p2 ? 3 : 2), 8.5, b.dmg * 0.55, b, D.c); } if (b.t <= 0) end(); return; }
  if (b.t <= -0.3) end();
}
export const dieClip = b => clip(b, 'die');
