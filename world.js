// Świat: modele, teren, drzewa, światło, efekty
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const M = {}, PROPS = {}, ANIM = {};
export const U = { uR: { value: 0 }, uC: { value: new T.Vector2(0, -84) }, uP: { value: new T.Vector3() }, uT: { value: 0 }, uD: { value: new T.Vector2(0, 1) }, uF: { value: new T.Vector3(9, 1.7, 1.1) } };
const BASE = { oboz: [0, 64, 15], arena: [0, -84, 21] };
export let AREAS = {}, PATHS = [], Z = null;
export const solids = [];
let seed = 7; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const pathD = (x, z) => { let d = 99; for (const p of PATHS) for (let i = 1; i < p.length; i++) d = Math.min(d, segD(x, z, p[i - 1], p[i])); return d; };
export const areaD = (x, z) => { let d = 99; for (const k in AREAS) { const a = AREAS[k]; d = Math.min(d, Math.hypot(x - a[0], z - a[1]) - a[2]); } return d; };
export const inWorld = (x, z) => Math.abs(x) < 72 && z < 82 && z > -110;
const n2 = (x, z) => Math.sin(x * 0.21 + Math.sin(z * 0.13) * 2) * 0.5 + Math.sin(z * 0.27 + Math.sin(x * 0.17) * 2) * 0.5;

export async function loadAll(prog) {
  await MeshoptDecoder.ready;
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), names = Object.keys(window.ASSETS); let i = 0;
  await Promise.all(names.map(async n => {
    const s = atob(window.ASSETS[n]), b = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) b[k] = s.charCodeAt(k);
    const g = await L.parseAsync(b.buffer, ''); prog(++i / names.length);
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 4; o.material.metalness = 0; o.material.roughness = Math.max(0.65, o.material.roughness); } });
    if (/^custom/.test(n)) g.scene.traverse(o => { if (o.isMesh) { o.material.flatShading = true; o.material.side = T.DoubleSide; if (o.material.emissiveIntensity > 1) o.material.emissiveIntensity = 1.5; } });
    if (/^(weapons|hal|dun|custom\d?|weapons2)$/.test(n)) g.scene.children.slice().forEach(c => { PROPS[c.name.replace(/^P_/, '')] = c; });
    if (/^(anims|\w+_a)$/.test(n)) ANIM[n] = Object.fromEntries(g.animations.map(a => [a.name, a])); else M[n] = g.scene;
  }));
  window.ASSETS = null;
}
export const inst = n => { const o = skClone(M[n]); o.traverse(c => { if (c.isMesh) { c.material = c.material.clone(); c.frustumCulled = false; } }); return o; };
export const prop = n => PROPS[n].clone(true);

// Materiał, który zmienia kolor z martwego na żywy, gdy fala życia (uR) przejdzie przez świat
export function lifeMat(dead, alive, o = {}) {
  const m = new T.MeshLambertMaterial({ color: '#fff', flatShading: !o.ground, vertexColors: !!o.vc, side: o.ds ? T.DoubleSide : T.FrontSide });
  const cd = new T.Color(dead), ca = new T.Color(alive);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { cD: { value: cd }, cA: { value: ca } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uT;${o.ground ? 'attribute vec3 colB;varying vec3 vB;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${o.ground ? 'vB=colB;' : ''}
        #ifdef USE_INSTANCING
          vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);
          ${o.wind ? `transformed.x+=sin(uT*1.6+wp.x*.35+wp.z*.2)*${o.wind}*position.y;wp=modelMatrix*instanceMatrix*vec4(transformed,1.);` : ''}
        #else
          vec4 wp=modelMatrix*vec4(transformed,1.);
        #endif
        vW=wp.xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uR;uniform vec2 uC;uniform vec3 uP,cD,cA,uF;uniform vec2 uD;${o.ground ? 'varying vec3 vB;' : ''}`)
      .replace('#include <color_fragment>', `
        float ld=distance(vW.xz,uC);float life=smoothstep(uR,uR-9.,ld);float edge=smoothstep(3.5,0.,abs(ld-uR+3.))*step(.5,uR);
        ${o.ground ? 'diffuseColor.rgb=mix(vColor.rgb,vB,life);' : `diffuseColor.rgb*=mix(cD,cA,life)${o.vc ? '*vColor.rgb' : ''};`}
        diffuseColor.rgb+=vec3(.75,1.,.35)*edge*.8;
        ${o.fade ? 'vec2 q=vW.xz-uP.xz;float al=dot(q,uD);float pe=abs(q.x*uD.y-q.y*uD.x);if(vW.y>uF.z&&al>.6&&al<uF.x&&pe<2.6&&vW.y<2.+al*uF.y){if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5||mod(floor(gl_FragCoord.x*.5)+floor(gl_FragCoord.y*.5),2.)<.5)discard;}' : ''}`);
  };
  m.customProgramCacheKey = () => JSON.stringify(o); return m;
}
const paint = (g, c, k = 0) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), col = new T.Color(c); for (let i = 0; i < n; i++) { const s = 1 - k * 0.5 + (g.attributes.position.getY(i) % 1) * k * 0.4; a.set([col.r * s, col.g * s, col.b * s], i * 3); } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };

function treeGeos() {
  const pine = []; for (let i = 0; i < 4; i++) { const g = new T.ConeGeometry(1.75 - i * 0.36, 1.9, 7); g.rotateY(i * 0.7); g.rotateX((rnd() - 0.5) * 0.12); g.translate(0, 1.9 + i * 1.05, 0); pine.push(paint(g, new T.Color().setScalar(0.72 + i * 0.13))); }
  const oak = []; for (const [x, y, z, r] of [[0, 3.5, 0, 1.6], [1.1, 3, 0.4, 1.1], [-1, 3.1, -0.5, 1.2], [0.2, 4.5, -0.3, 1.1], [-0.3, 3, 1.1, 1]]) { const g = new T.IcosahedronGeometry(r, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = 1 + Math.sin(p.getX(i) * 7 + p.getY(i) * 5) * 0.07; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.86, p.getZ(i) * s); } g.translate(x, y, z); oak.push(paint(g, new T.Color().setScalar(0.75 + y * 0.06))); }
  const trunk = h => { const g = new T.CylinderGeometry(0.16, 0.34, h, 6); g.translate(0, h / 2, 0); return paint(g, '#fff'); };
  const bush = [[0, 0.35, 0, 0.6], [0.5, 0.25, 0.2, 0.42], [-0.4, 0.28, 0.25, 0.45]].map(([x, y, z, r]) => { const g = new T.IcosahedronGeometry(r, 0); g.translate(x, y, z); return paint(g, new T.Color().setScalar(0.85 + y * 0.4)); });
  const blade = []; for (let i = 0; i < 5; i++) { const a = i * 1.26, g = new T.BufferGeometry(); const c = Math.cos(a), s = Math.sin(a), h = 0.32 + (i % 3) * 0.12; g.setAttribute('position', new T.Float32BufferAttribute([c * 0.05 - s * 0.05, 0, s * 0.05 + c * 0.05, c * 0.05 + s * 0.05, 0, s * 0.05 - c * 0.05, c * 0.24, h, s * 0.24], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('color', new T.Float32BufferAttribute([0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 1.15, 1.15, 1.15], 3)); blade.push(g); }
  const fl = []; for (let i = 0; i < 5; i++) { const g = new T.CircleGeometry(0.09, 5); g.rotateX(-1.2); g.translate(0, 0.42, 0.1); g.rotateY(i * 1.257); fl.push(paint(g, '#fff')); }
  const st = new T.IcosahedronGeometry(0.62, 1), sp = st.attributes.position; for (let i = 0; i < sp.count; i++) { const k = 1 + Math.sin(sp.getX(i) * 9 + sp.getZ(i) * 7) * 0.14; sp.setXYZ(i, sp.getX(i) * k * 1.15, sp.getY(i) * k * 0.75 + 0.22, sp.getZ(i) * k); }
  return { stone: paint(st, '#ddd'), pine: mergeGeometries(pine), oak: mergeGeometries(oak), trunk: trunk(2.6), bush: mergeGeometries(bush), blade: mergeGeometries(blade), flower: mergeGeometries(fl) };
}
// Instancje dzielone na kwadraty 40 m, żeby karta rysowała tylko to, co widać
function scatter(scene, geo, mat, list, shadow, grp, base) {
  const ch = {}; for (const t of list) (ch[Math.floor(t.x / 40) + ',' + Math.floor(t.z / 40)] ??= []).push(t);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color();
  for (const k in ch) {
    const l = ch[k], im = new T.InstancedMesh(geo, mat, l.length);
    l.forEach((t, i) => { e.set(t.tx || 0, t.r, t.tz || 0); m4.compose(new T.Vector3(t.x, t.y || 0, t.z), q.setFromEuler(e), new T.Vector3(t.s, t.s * (t.sy || 1), t.s)); if (base) m4.multiply(base); im.setMatrixAt(i, m4); });
    im.castShadow = !!shadow; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); if (grp) grp.push(im);
  }
}
export const grass = [];
let root = null, GEO = null;
// Rekwizyty z Blendera rozsiane po krainie: jedna instancja na siatkę, kolory gasną w martwej krainie
const natCache = new Map();
function natMat(m) {
  if (natCache.has(m)) return natCache.get(m); const q = new T.MeshLambertMaterial({ color: m.color, map: m.map, flatShading: !m.map, side: T.DoubleSide, emissive: m.emissive, emissiveIntensity: Math.min(1, m.emissiveIntensity || 1) });
  q.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
      vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #else
      vW=(modelMatrix*vec4(transformed,1.)).xyz;
    #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uR;uniform vec2 uC,uD;uniform vec3 uP,uF;').replace('#include <map_fragment>', `#include <map_fragment>
      float ld=distance(vW.xz,uC);float life=smoothstep(uR,uR-9.,ld);float gy=dot(diffuseColor.rgb,vec3(.3,.5,.2));diffuseColor.rgb=mix(mix(vec3(gy),diffuseColor.rgb,.45)*vec3(.78,.74,.9),diffuseColor.rgb,life);
      vec2 q=vW.xz-uP.xz;float al=dot(q,uD);float pe=abs(q.x*uD.y-q.y*uD.x);if(vW.y>uF.z&&al>.6&&al<uF.x&&pe<2.6&&vW.y<2.+al*uF.y){if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5||mod(floor(gl_FragCoord.x*.5)+floor(gl_FragCoord.y*.5),2.)<.5)discard;}`); };
  q.customProgramCacheKey = () => 'nat' + (m.map ? 1 : 0); natCache.set(m, q); return q;
}
function scatterProp(sc, name, list, shadow = 1) { if (!list.length || !PROPS[name]) return; const o = PROPS[name]; o.position.set(0, 0, 0); o.updateMatrixWorld(true); o.traverse(c => { if (c.isMesh) scatter(sc, c.geometry, natMat(c.material), list, shadow, null, c.matrixWorld); }); }
const tooNear = (x, z, r) => solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + r);
export function clearWorld(scene) { if (root) { scene.remove(root); root.traverse(o => { if (o.userData.own) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); } root = null; grass.length = 0; solids.length = 0; heart.mats = []; heart.leaves = null; heart.done = 0; }
export function buildWorld(scene, zone, sd = 7) {
  clearWorld(scene); Z = zone; seed = sd; root = new T.Group(); scene.add(root); AREAS = { ...BASE, ...zone.areas }; PATHS = zone.paths; if (!GEO) GEO = treeGeos(); const G = GEO, sc = root;
  const col = (l, n, dirt, v, c, c2) => c.set(l[0]).lerp(c2.set(l[1]), T.MathUtils.clamp(0.45 + n * 0.48, 0, 1)).lerp(c2.set(l[2]), dirt).multiplyScalar(v);
  // Teren
  const g = new T.PlaneGeometry(220, 260, 176, 208); g.rotateX(-Math.PI / 2); g.translate(0, 0, -14);
  const p = g.attributes.position, A = new Float32Array(p.count * 3), B = new Float32Array(p.count * 3), c = new T.Color(), c2 = new T.Color(), hill = zone.tight ? 0.9 : 0.55, top = zone.lvl >= 21 ? 14 : 9;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), n = n2(x, z), pd = pathD(x, z), ad = areaD(x, z), out = zone.tight ? Math.max(0, Math.min(pd - 6.5, ad - 1.5)) : Math.max(0, Math.abs(x) - 74, z - 84, -112 - z);
    p.setY(i, out > 0 ? Math.min(top, out * hill) * (0.8 + n * 0.3) : ad > 1 && pd > 3 ? Math.max(0, n * 0.18) : 0);
    const dirt = Math.max(T.MathUtils.smoothstep(2.6 + n * 0.8 - pd, 0, 1.6), T.MathUtils.smoothstep(-ad - 4 + n * 2.4, 0, 5) * 0.65), v = 0.93 + n * 0.12 + ((i * 7919) % 13) * 0.006;
    col(zone.ground.d, n, dirt, v, c, c2); A.set([c.r, c.g, c.b], i * 3); col(zone.ground.a, n, dirt, v, c, c2); B.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(A, 3)); g.setAttribute('colB', new T.BufferAttribute(B, 3)); g.computeVertexNormals();
  const gr = new T.Mesh(g, lifeMat('#fff', '#fff', { ground: 1, vc: 1 })); gr.userData.own = 1; gr.receiveShadow = true; sc.add(gr);
  // Rekwizyty: [nazwa, x, z, obrót, skala, promień kolizji]. Ujemny promień oznacza łuk z dwoma filarami.
  const put = (n, x, z, r = 0, s = 1, cr = 0) => { if (n === 'SERCE') { heartTree(sc, G.oak); return; } const o = prop(n); o.position.set(x, 0, z); o.rotation.y = r; o.scale.multiplyScalar(s); sc.add(o); if (cr > 0) solids.push({ x, z, r: cr }); if (cr < 0) for (const e of [-1, 1]) solids.push({ x: x + Math.cos(r) * cr * e, z: z - Math.sin(r) * cr * e, r: 0.8 * Math.max(1, s * 0.8) }); return o; };
  // Obóz
  if (!zone.dung) {
    for (const a of [['crates_stacked', 7, 70, 0.4, 1, 1.5], ['barrel_large', 12.6, 68, 0, 1, 1], ['barrel_small_stack', -9, 71, 1, 1, 1.2], ['table_medium_decorated_A', 4.6, 71.5, 0.5, 1, 1.4], ['r_kuznia', 11.8, 61.5, -1.3, 1.1, 1.8], ['r_namiot', -10.6, 66.5, 1.1, 1.1, 2.1], ['r_namiot', 9.8, 74.5, 3.6, 1, 1.9], ['r_studnia', -5.4, 74, 0.4, 1, 1.5], ['r_woz', 8.6, 47, 0.7, 1, 1.6], ['bench', -3.6, 67.6, 2.4, 1, 0.7], ['bench', 3.2, 67.8, -2.4, 1, 0.7], ['r_mapa', 5.4, 57, -0.4, 1.15, 0.9], ['r_portal', -12.4, 57.4, 0.95, 1, 0], ['post_lantern', -4, 52, 0, 1, 0.4], ['post_lantern', 5, 51, 3, 1, 0.4], ...[38, 26, 12, -4, -20, -36, -50].filter(z => zone.mid).map(z => [zone.lvl === 31 ? 'i_kolce' : 'post_lantern', zone.mid(z)[0] + 4.4, z, 3, zone.lvl === 31 ? 0.5 : 1, 0.4])]) put(zone.lvl === 31 && a[0] === 'r_namiot' ? 'i_iglo' : a[0], ...a.slice(1)); solids.push({ x: 11, z: 63.6, r: 0.9 }, { x: -13.6, z: 55.7, r: 0.7 }, { x: -11.2, z: 59.1, r: 0.7 });
    for (let i = 0; i < 9; i++) { const a = 0.5 + i * 0.33 + (i > 4 ? 0.7 : 0), x = Math.sin(a + 0.6) * 15.5, z = 64 + Math.cos(a + 0.6) * 15.5; if (!tooNear(x, z, 1.6)) put(i % 4 == 2 ? 'fence_broken' : 'fence', x, z, a + 0.6, 1, 1.4); }
  } else put('r_portal', 0, 71, Math.PI, 1, 0);
  const gt = zone.gate; put(gt[0], 0, -61, 0, gt[1]); for (const e of [-1, 1]) solids.push({ x: e * 4.6, z: -61, r: 1.4 }); for (const a of zone.set) put(...a);
  // Woda albo lód, wieniec roślin i przerywane grzbiety, które dzielą krainę na części
  if (zone.pool) { const [x, z, r, c, wet] = zone.pool, m = new T.Mesh(new T.CircleGeometry(r, 40), new T.MeshStandardMaterial({ color: c, roughness: 0.12, metalness: 0.15, emissive: c, emissiveIntensity: 0.12 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.07, z); m.receiveShadow = true; m.userData.own = 1; sc.add(m); if (wet) solids.push({ x, z, r: r - 0.3 }); }
  for (const [n, s, d, k, cr] of zone.ring || []) for (let i = 0; i < k; i++) { const a = i / k * 6.283 + d, x = zone.pool[0] + Math.cos(a) * d, z = zone.pool[1] + Math.sin(a) * d; if (pathD(x, z) > 2.6) put(n, x, z, a * 3, s * (0.85 + rnd() * 0.35), cr); }
  for (const [n, s, cr, P] of zone.ridges || []) { let i = 0; for (let q = 1; q < P.length; q++) { const [ax, az] = P[q - 1], [bx, bz] = P[q], L = Math.hypot(bx - ax, bz - az), st = cr * 1.7; for (let t = 0; t < L; t += st) { if (i++ % 7 > 4) continue; const x = ax + (bx - ax) * t / L + (rnd() - 0.5), z = az + (bz - az) * t / L + (rnd() - 0.5); if (pathD(x, z) < 3.6 + cr || areaD(x, z) < cr - 1 || tooNear(x, z, cr * 0.4)) continue; put(n, x, z, rnd() * 6, s * (0.8 + rnd() * 0.45), cr); } } }
  if (zone.graves) { const [gx, gz] = zone.graves, gv = ['grave_A', 'grave_B', 'grave_A_destroyed', 'gravestone', 'gravemarker_A', 'gravemarker_B']; for (let i = 0; i < 16; i++) { const x = gx - 12 + (i % 5) * 6.2 + rnd() * 1.6, z = gz - 14 + Math.floor(i / 5) * 8 + rnd() * 1.6; if (tooNear(x, z, 1.5) || pathD(x, z) < 2.5) continue; put(gv[Math.floor(rnd() * 6)], x, z, (rnd() - 0.5) * 0.5, 1, 0.9); } for (let i = 0; i < 12; i++) { const a = i * 0.52, x = gx + Math.sin(a) * 21, z = gz + Math.cos(a) * 21; if (pathD(x, z) > 4) put(i % 3 ? 'fence' : 'fence_broken', x, z, a, 1, 1.5); } }
  for (const [n, s, r] of zone.decor) for (let i = 0; i < 9; i++) { const k = Object.values(zone.areas)[i % 5], a = rnd() * 6.28, x = k[0] + Math.cos(a) * (k[2] - 2), z = k[1] + Math.sin(a) * (k[2] - 2); if (pathD(x, z) > 2.8 && !tooNear(x, z, 1.4) && inWorld(x, z)) put(n, x, z, a, s * (0.85 + rnd() * 0.4), r); }
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, x = Math.sin(a) * 22.5, z = -84 + Math.cos(a) * 22.5; if (pathD(x, z) < 5 || (z < -103 && Math.abs(x) < 7) || tooNear(x, z, 1.4)) continue; put(i % 3 ? 'pillar' : 'rubble_large', x, z, a, i % 3 ? 1.5 : 0.75, 1.9); }
  put('bone_A', 8, -90, 1, 1.6); put('bone_B', -9, -79, 2, 1.6); put('skull', -6, -93, 1, 1.6); put('skull', 11, -78, 4, 1.4);
  // Roślinność
  const V = zone.veg, L = { pine: [], oak: [], bush: [], blade: [], flower: [], stone: [] }, PL = zone.props.map(() => []), trees = V.pine || V.oak, near0 = solids.slice();
  for (let x = -100; x < 100; x += 3.3) for (let z = -132; z < 104; z += 3.3) {
    const px = x + rnd() * 2.6, pz = z + rnd() * 2.6, pd = pathD(px, pz), ad = areaD(px, pz), n = n2(px, pz), edge = !inWorld(px, pz), wall = zone.tight && Math.min(pd - 6, ad - 1) > 0 && Math.min(pd, ad + 4) < 12;
    if (pd < 3.4 || ad < 1.4 || (zone.tight && !wall) || near0.some(s => Math.hypot(s.x - px, s.z - pz) < s.r + 1.3)) continue; const far = Math.min(pd, ad + 2);
    if (rnd() > (edge ? Math.max(0.5, zone.dens) : zone.tight ? zone.dens : far > 9 ? zone.dens : zone.dens * 0.65)) { if (rnd() < 0.35) (V.bush && rnd() < 0.8 ? L.bush : L.stone).push({ x: px, z: pz, r: rnd() * 6, s: 0.7 + rnd() * 0.8 }); continue; }
    const s = 0.85 + rnd() * 0.65, out = zone.tight ? Math.max(0, Math.min(pd - 6.5, ad - 1.5)) : edge ? Math.max(0, Math.abs(px) - 74, pz - 84, -112 - pz) : 0, y = Math.min(8, out * hill * 0.85), t = { x: px, z: pz, y, r: rnd() * 6, s, sy: 0.9 + rnd() * 0.35 };
    let q = rnd(), k = -1; for (let i = 0; i < zone.props.length; i++) { if (q < zone.props[i][3]) { k = i; break; } q -= zone.props[i][3]; }
    if (k >= 0) { t.s *= zone.props[k][1]; PL[k].push(t); if (!edge) solids.push({ x: px, z: pz, r: zone.props[k][2] * t.s }); } else if (trees) { (V.oak && (!V.pine || n + rnd() * 0.8 > 0.5) ? L.oak : L.pine).push(t); if (!edge) solids.push({ x: px, z: pz, r: 0.42 * s }); } else L.stone.push({ ...t, s: s * 1.5 });
  }
  for (let i = 0; i < zone.grass; i++) { const x = rnd() * 156 - 78, z = rnd() * 202 - 114, pd = pathD(x, z), ad = areaD(x, z); if (pd < 1.6 + rnd() || (ad < -3 && rnd() < 0.6) || (zone.tight && Math.min(pd - 5, ad) > 0)) continue; (i % 7 && V.blade ? L.blade : V.flower ? L.flower : L.blade).push({ x, z, r: rnd() * 6, s: 0.8 + rnd() * 0.9 }); }
  const O = { trunk: { vc: 1, fade: 1 }, pine: { vc: 1, wind: 0.012, fade: 1 }, oak: { vc: 1, wind: 0.012, fade: 1 }, bush: { vc: 1, wind: 0.03 }, blade: { vc: 1, wind: 0.16, ds: 1 }, flower: { vc: 1, wind: 0.1, ds: 1 }, stone: { vc: 1 } }; L.trunk = [...L.pine, ...L.oak];
  for (const k in O) if (V[k] && L[k].length) scatter(sc, G[k], lifeMat(V[k][0], V[k][1], O[k]), L[k], !/blade|flower/.test(k), /blade|flower/.test(k) ? grass : null);
  zone.props.forEach((q, i) => scatterProp(sc, q[0], PL[i]));
}
// Serce Puszczy: ogromne drzewo z Blendera. Liście wyrastają, gdy dotrze fala życia.
export const heart = { leaves: null, mats: [], x: -34, z: -89 };
function heartTree(scene, geo) {
  const o = prop('serce'); o.position.set(heart.x, 0, heart.z); o.rotation.y = 0.75; scene.add(o); solids.push({ x: heart.x, z: heart.z, r: 3 }); o.traverse(c => { if (c.isMesh) { c.material = c.material.clone(); heart.mats.push(c.material); } });
  const tips = [[3.35, .73, 16.16], [5.71, -1.69, 14.21], [2.97, -.96, 14.94], [.92, 5.67, 14.53], [1.67, 4.7, 15.13], [1.19, 6.64, 15.57], [-.56, 8.26, 14.92], [1.65, 6.37, 13.26], [-7.57, -.03, 14.07], [-7.35, -2.34, 13.99], [-5.06, -1.95, 14.15], [-1.1, -4.46, 16.4], [.17, -1.9, 16.28], [1.24, -.69, 14.26], [4.92, -4.76, 16.11], [4.28, -2.01, 16.12], [4.92, -.56, 15.21], [-3.4, 3.4, 15], [-3, 0, 17]];
  const g = heart.leaves = new T.InstancedMesh(geo, lifeMat('#6d5878', '#8fd14a', { vc: 1, wind: 0.01 }), tips.length); const d = new T.Object3D(); tips.forEach(([x, y, z], i) => { d.position.set(x, z - 5.4, -y); d.scale.setScalar(1.35 + (i % 3) * 0.3); d.rotation.y = i; d.updateMatrix(); g.setMatrixAt(i, d.matrix); }); g.castShadow = true; g.frustumCulled = false; g.visible = false; g.userData.own = 0; o.add(g);
}
// Tekstura miękkiej poświaty
export const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#ffffff88'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
export const glow = (c, s, o = 0.8) => { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); m.scale.setScalar(s); return m; };

// Cząsteczki w jednej puli
const N = 700;
export class Particles {
  constructor(scene) {
    this.g = new T.BufferGeometry(); this.p = new Float32Array(N * 3).fill(-99); this.c = new Float32Array(N * 4); this.s = new Float32Array(N); this.v = new Float32Array(N * 3); this.l = new Float32Array(N); this.m = new Float32Array(N); this.gr = new Float32Array(N); this.i = 0;
    this.g.setAttribute('position', new T.BufferAttribute(this.p, 3)); this.g.setAttribute('color', new T.BufferAttribute(this.c, 4)); this.g.setAttribute('size', new T.BufferAttribute(this.s, 1));
    this.mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: glowTex }, h: { value: 900 } }, vertexShader: 'attribute vec4 color;attribute float size;varying vec4 c;uniform float h;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=size*h/-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform sampler2D t;varying vec4 c;void main(){gl_FragColor=vec4(c.rgb,c.a*texture2D(t,gl_PointCoord).a);}' });
    const pts = new T.Points(this.g, this.mat); pts.frustumCulled = false; scene.add(pts);
  }
  add(x, y, z, vx, vy, vz, col, size, life, grav = 0) { const i = this.i = (this.i + 1) % N, c = new T.Color(col); this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.c.set([c.r, c.g, c.b, 1], i * 4); this.s[i] = size; this.l[i] = this.m[i] = life; this.gr[i] = grav; }
  burst(x, y, z, col, n = 12, sp = 5, size = 0.35, life = 0.5, grav = 9) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random(); this.add(x, y, z, Math.cos(a) * sp * u, (0.3 + Math.random()) * sp * 0.7, Math.sin(a) * sp * u, col, size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.7), grav); } }
  update(dt) { for (let i = 0; i < N; i++) { if (this.l[i] <= 0) continue; this.l[i] -= dt; const k = i * 3; if (this.l[i] <= 0) { this.p[k + 1] = -99; continue; } this.v[k + 1] -= this.gr[i] * dt; for (let j = 0; j < 3; j++) this.p[k + j] += this.v[k + j] * dt; if (this.p[k + 1] < 0.05) { this.p[k + 1] = 0.05; this.v[k + 1] *= -0.3; } this.c[i * 4 + 3] = Math.min(1, this.l[i] / this.m[i] * 1.6); } for (const a of ['position', 'color', 'size']) this.g.attributes[a].needsUpdate = true; }
}
