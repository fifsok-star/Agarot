// Fizyka (Rapier): beczki i skrzynie do rozbicia, odłamki, kości, fale uderzeniowe z umiejętności
import * as T from 'three';
import { prop, solids } from './world.js';
let RP, w, sc, hero, boss, bodies = []; export const breakables = [];
const plank = new T.MeshStandardMaterial({ color: '#5f3a22', roughness: 0.9 }), wood = new T.MeshStandardMaterial({ color: '#8a5a36', roughness: 0.85, flatShading: true }), iron = new T.MeshStandardMaterial({ color: '#6d7384', roughness: 0.6, flatShading: true }), shard = new T.MeshStandardMaterial({ color: '#b03dff', emissive: '#8a1fe0', emissiveIntensity: 1.2, flatShading: true, roughness: 0.3 });
const gBox = new T.BoxGeometry(1, 1, 1), gOct = new T.OctahedronGeometry(0.6, 0), Q = new T.Quaternion(), E = new T.Euler();
export async function initPhysics(scene) { sc = scene; try { const m = await import('./vendor/rapier.js'); RP = m.default?.init ? m.default : m; await RP.init(); } catch (e) { console.warn('Fizyka wyłączona', e); RP = null; } }
// Nowy świat fizyki dla każdej krainy
export function resetPhysics() {
  if (!RP) return; for (const r of [...bodies]) sc.remove(r.o); bodies = []; breakables.length = 0; if (w) w.free(); w = new RP.World({ x: 0, y: -16, z: 0 });
  w.createCollider(RP.ColliderDesc.cuboid(120, 1, 140).setTranslation(0, -1, -14).setFriction(0.9)); for (const s of solids) w.createCollider(RP.ColliderDesc.cylinder(2, s.r).setTranslation(s.x, 2, s.z));
  hero = w.createRigidBody(RP.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 1, 58)); w.createCollider(RP.ColliderDesc.capsule(0.5, 0.45), hero); boss = w.createRigidBody(RP.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -20, 0)); w.createCollider(RP.ColliderDesc.ball(2.2), boss); addBreakables();
}
function body(o, p, half, vel, o2 = {}) {
  const b = w.createRigidBody(RP.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(Q.setFromEuler(E.set(Math.random() * 6 * (o2.up ? 0 : 1), Math.random() * 6, 0))).setLinearDamping(o2.damp || 0.15).setAngularDamping(o2.up ? 1.2 : 0.5));
  w.createCollider((o2.cyl ? RP.ColliderDesc.cylinder(half[1], half[0]) : RP.ColliderDesc.cuboid(...half)).setRestitution(0.25).setFriction(0.7).setDensity(o2.den || 1), b); if (vel) { b.setLinvel({ x: vel[0], y: vel[1], z: vel[2] }, true); b.setAngvel({ x: (Math.random() - 0.5) * 16, y: (Math.random() - 0.5) * 16, z: (Math.random() - 0.5) * 16 }, true); }
  sc.add(o); const r = { b, o, l: o2.life ?? 5 + Math.random() * 3, s: o.scale.clone(), oy: o2.oy || 0 }; bodies.push(r); if (bodies.length > 150) { const i = bodies.findIndex(q => q.l < 90); if (i >= 0) drop(bodies[i]); } return r;
}
function drop(r) { w.removeRigidBody(r.b); sc.remove(r.o); bodies.splice(bodies.indexOf(r), 1); }
const fly = (dx, dz, f, up) => { const a = Math.atan2(dx, dz) + (Math.random() - 0.5) * 1.5, s = f * (0.4 + Math.random() * 0.8); return [Math.sin(a) * s, up * (0.5 + Math.random()), Math.cos(a) * s]; };
// Kościotrup rozsypuje się na kości
export function bones(m, from, f) {
  if (!w) return false; const dx = m.x - from.x, dz = m.z - from.z, s = m.d.sc; const mk = (n, y, h, sc1 = 1) => { const o = prop(n); o.position.set(0, 0, 0); o.scale.multiplyScalar(s * sc1); body(o, { x: m.x + (Math.random() - 0.5) * 0.5, y: y * s, z: m.z + (Math.random() - 0.5) * 0.5 }, h.map(v => v * s), fly(dx, dz, f, 5)); };
  mk('skull', 1.7, [0.26, 0.24, 0.26], 1); for (const n of ['bone_A', 'bone_B', 'bone_C', 'bone_A', 'bone_B', 'bone_C', 'bone_A']) mk(n, 0.4 + Math.random(), [0.1, 0.07, 0.24], 0.75); if (m.d.wpn) mk(m.d.wpn, 1, [0.14, 0.5, 0.06], 0.9); if (m.d.shd) mk(m.d.shd, 1, [0.35, 0.4, 0.08], 0.9); return true;
}
export function shatter(x, y, z, kind, n, f = 7, from) {
  if (!w) return; for (let i = 0; i < n; i++) { const o = kind === 'wood' ? new T.Mesh(gBox, i % 5 ? wood : iron) : new T.Mesh(gOct, shard); const a = kind === 'wood' ? [0.1 + Math.random() * 0.1, 0.35 + Math.random() * 0.4, 0.06] : [0.15 + Math.random() * 0.4, 0.4 + Math.random() * 0.9, 0.15 + Math.random() * 0.3]; o.scale.set(...a); o.castShadow = true; const q = Math.random() * 6.28; body(o, { x: x + Math.cos(q) * 0.4, y: y * (0.3 + Math.random()), z: z + Math.sin(q) * 0.4 }, a.map(v => v * (kind === 'wood' ? 0.5 : 0.4)), from ? fly(x - from.x, z - from.z, f, 4) : fly(Math.cos(q), Math.sin(q), f, 7)); }
}
function addBreakables() {
  const L = [[9, 58], [10.4, 59], [-9.5, 60], [6, 48], [-6.5, 46], [-7.4, 45], [-32, 38], [-33.4, 37.2], [-46, 22], [-30, 24], [36, 2], [37.3, 2.8], [50, 18], [35, 18], [20, 42], [25, 34], [26.2, 34.6], [-22, -18], [-23.5, -17.6], [-40, -16], [-20, -34], [30, -30], [31.3, -29], [37, -34], [5, -12], [-6, -34], [-7.2, -33.2], [6, -44], [-3.5, -56], [3.5, -56]].filter(([x, z]) => !solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 0.6));
  L.forEach(([x, z], i) => { const c = i % 3 === 1, o = c ? new T.Group() : prop('barrel_large'); if (c) { const m = new T.Mesh(gBox, wood); m.castShadow = m.receiveShadow = true; m.scale.setScalar(1.1); o.add(m); const bar = (x, y, z, a, b, c2) => { const e = new T.Mesh(gBox, plank); e.position.set(x, y, z); e.scale.set(a, b, c2); e.castShadow = true; o.add(e); }; for (const s of [-1, 1]) for (const k of [-1, 1]) { bar(s * 0.52, 0, k * 0.52, 0.17, 1.2, 0.17); bar(0, s * 0.52, k * 0.52, 1.2, 0.17, 0.17); bar(s * 0.52, k * 0.52, 0, 0.17, 0.17, 1.2); } } else { o.position.set(0, 0, 0); o.scale.multiplyScalar(0.62); }
    const r = body(o, { x, y: c ? 0.6 : 0.65, z }, c ? [0.55, 0.55, 0.55] : [0.5, 0.6], null, { cyl: !c, up: 1, life: 1e9, damp: 1.4, den: 0.5, oy: c ? 0 : -0.6 }); r.hit = 1; breakables.push(r); });
}
export const posOf = r => r.b.translation();
export function smash(r, from) { const p = posOf(r); const q = { x: p.x, y: p.y, z: p.z }; breakables.splice(breakables.indexOf(r), 1); drop(r); shatter(q.x, 0.8, q.z, 'wood', 12, 6, from); return q; }
// Fala: odpycha wszystko, co się rusza. half: kąt stożka
export function blast(x, z, rad, f, up = 4, a, half) {
  if (!w) return; for (const r of bodies) { const p = r.b.translation(), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d > rad) continue; if (half) { let da = Math.atan2(dx, dz) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > half) continue; } const k = (1 - d / rad * 0.6) * f, m = r.b.mass(); r.b.applyImpulse({ x: dx / (d || 1) * k * m, y: up * m * (0.6 + Math.random() * 0.6), z: dz / (d || 1) * k * m }, true); r.b.applyTorqueImpulse({ x: (Math.random() - 0.5) * m, y: (Math.random() - 0.5) * m, z: (Math.random() - 0.5) * m }, true); }
}
export function stepPhysics(dt, pl, b) {
  if (!w) return; hero.setNextKinematicTranslation({ x: pl.x, y: 1, z: pl.z }); boss.setNextKinematicTranslation(b && b.hp > 0 ? { x: b.x, y: 1.5 + b.y, z: b.z } : { x: 0, y: -30, z: 0 }); w.timestep = Math.max(0.004, dt); w.step();
  for (let i = bodies.length; i--;) { const r = bodies[i], p = r.b.translation(); r.o.quaternion.copy(r.b.rotation()); r.o.position.set(p.x, p.y, p.z); if (r.oy) r.o.position.add(new T.Vector3(0, r.oy, 0).applyQuaternion(r.o.quaternion)); if ((r.l -= dt) < 0.6) r.o.scale.copy(r.s).multiplyScalar(Math.max(0.01, r.l / 0.6)); if (r.l <= 0 || p.y < -5) { const k = breakables.indexOf(r); if (k >= 0) breakables.splice(k, 1); drop(r); } }
}
export const physOn = () => !!w;
