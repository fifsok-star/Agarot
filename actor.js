// Animowana postać: ładowanie modelu, animacje, broń, błysk po trafieniu
import * as T from 'three';
import { inst, prop, ANIM, M } from './world.js';
const LIB = { wolf: 'wolf_a', spider: 'spider_a', dragon: 'dragon_a', bear: 'wolf_a', snake: 'snake_a', trex: 'kaiju_a', eagle: 'bird_a' };
export class Actor {
  constructor(mdl, scale = 1) {
    this.g = new T.Group(); this.o = inst(mdl); this.o.scale.multiplyScalar(scale); this.g.add(this.o); this.mx = new T.AnimationMixer(this.o); this.lib = ANIM[LIB[mdl] || 'anims']; this.acts = {}; this.fl = 0; this.mats = [];
    this.o.traverse(c => { if (c.isMesh) { this.mats.push(c.material); c.material.userData.e = c.material.emissive.clone(); c.material.userData.ei = c.material.emissiveIntensity; } });
  }
  bone(n) { return this.o.getObjectByName(n.replace('.', '')) || this.o.getObjectByName(n); }
  part(re) { const r = []; this.o.traverse(c => { if (re.test(c.name)) r.push(c); }); return r; }
  act(n) { if (!this.acts[n]) { if (!this.lib[n]) return null; this.acts[n] = this.mx.clipAction(this.lib[n]); } return this.acts[n]; }
  // Animacja ciągła (bieg, postój). Nie przerywa jednorazowej.
  loop(n, sp = 1) { if (this.once) return; const a = this.act(n); if (!a) return; a.timeScale = sp; if (this.cur === a) return; a.reset().setLoop(T.LoopRepeat).setEffectiveWeight(1).fadeIn(0.16).play(); this.cur?.fadeOut(0.16); this.cur = a; }
  shot(n, dur, hold) { const a = this.act(n); if (!a) return; const L = a.getClip().duration; a.reset().setLoop(T.LoopOnce).setEffectiveWeight(1); a.clampWhenFinished = true; a.timeScale = dur ? L / dur : 1; if (this.cur !== a) { this.cur?.fadeOut(0.08); a.fadeIn(0.08); } a.play(); this.cur = a; this.once = hold ? 1e9 : (dur || L) - 0.04; }
  free() { this.once = 0; }
  flash(c = '#ffffff', t = 0.12) { this.fl = t; for (const m of this.mats) { m.emissive.set(c); m.emissiveIntensity = 0.4; } }
  tint(c) { for (const m of this.mats) m.color.multiply(new T.Color(c)); }
  hold(slot, name, sc = 1) { const h = this.bone('handslot.' + slot); if (!h) return; h.children.filter(c => c.userData.w).forEach(c => h.remove(c)); if (!name) return null; const w = prop(name); w.position.set(0, 0, 0); w.userData.w = 1; w.scale.multiplyScalar(sc); h.add(w); return w; }
  update(dt) { if (this.once) { this.once -= dt; if (this.once <= 0) this.once = 0; } if (this.fl > 0 && (this.fl -= dt) <= 0) for (const m of this.mats) { m.emissive.copy(m.userData.e); m.emissiveIntensity = m.userData.ei; } this.mx.update(dt); }
}
// Przeszczep części skóry (np. głowy) z innego modelu na ten sam szkielet
export function graft(actor, src, re) {
  let ref; actor.o.traverse(c => { if (c.isSkinnedMesh && !ref) ref = c; }); const out = [];
  M[src].updateMatrixWorld(true);
  M[src].traverse(c => { if (c.isSkinnedMesh && re.test(c.name)) {
    const m = new T.SkinnedMesh(c.geometry, c.material.clone()); m.name = c.name; m.castShadow = true; m.frustumCulled = false; m.position.copy(c.position); m.quaternion.copy(c.quaternion); m.scale.copy(c.scale);
    m.bind(new T.Skeleton(c.skeleton.bones.map(b => actor.o.getObjectByName(b.name)), c.skeleton.boneInverses), c.bindMatrix); ref.parent.add(m); m.material.userData = { e: m.material.emissive.clone(), ei: 1 }; actor.mats.push(m.material); out.push(m); } });
  return out;
}
