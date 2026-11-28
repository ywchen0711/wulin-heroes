// 漢服: Chinese clothes made on the body. A robe's skirt (長袍下擺) of four panels skinned to the hips and thighs - joined
// at the waist, each lower down following its own leg, so the slits at the sides open on a stride and the front swings
// with a kick; wide bell sleeves (寬袖); a crossed collar, right lapel over left (交領右衽); a broad waist band (腰封)
// with a jade pendant; a monk's kasaya (袈裟); bracers (護腕). Each is measured from the body's bind pose, so it fits
// any build; all are props (cleared and remade when the look changes).
import * as THREE from 'three';
import { GRAD } from './rig.js?v=39';

const toon = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD, ...o });
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// the body at rest, in its own terms (+x the body's left, +y up, +z ahead): where the hips, knees and ankles are
function measure(ch) {
  ch.body.skeleton.pose(); ch.root.updateMatrixWorld(true);
  const v = (bn) => ch.root.worldToLocal(ch.bones[bn].getWorldPosition(new THREE.Vector3()));
  return { pel: v('pelvis'), tl: v('thigh_l'), tr: v('thigh_r'), kl: v('calf_l'), al: v('foot_l'), sp: v('spine_02') };
}
function skinned(ch, geo, mat, boneNames) {
  const bones = boneNames.map((n) => ch.bones[n]), m = new THREE.SkinnedMesh(geo, mat);
  m.castShadow = true; m.frustumCulled = false; ch.root.add(m); ch.root.updateMatrixWorld(true);
  m.bind(new THREE.Skeleton(bones), m.matrixWorld); ch.props.push(m); return m;
}

// the skirt: len, how far from the waist toward the ankle the hem falls (0.5 above the knee, 0.75 mid-calf, 0.95 the floor)
// map: a pattern for the cloth (round the skirt left to right, waist to hem; it carries its own hem band)
export function robe(ch, { len = 0.8, color = 0x3a4a6a, trim = 0x1a1a22, flare = 1.3, map = null } = {}) {
  const M = measure(ch), b = Math.sqrt(ch.shape.build || 1), waistY = M.pel.y + 0.1, ankleY = M.al.y, hemY = waistY - (waistY - ankleY) * len;
  const hipR = (Math.abs(M.tl.x - M.tr.x) * 0.5 + 0.1) * b, rz = 0.14 * b, cx = M.pel.x, cz = M.pel.z + 0.01;
  // four panels: ahead, the left side, behind, the right side; [centre angle, weight on the left thigh, on the right]
  const PANELS = [[0, 0.5, 0.5], [Math.PI / 2, 1, 0], [Math.PI, 0.5, 0.5], [-Math.PI / 2, 0, 1]], SEG = 7, ROWS = 9;
  const pos = [], col = [], uv = [], si = [], sw = [], idx = [], cA = map ? new THREE.Color(1, 1, 1) : new THREE.Color(color), cT = map ? cA : new THREE.Color(trim);
  PANELS.forEach(([a0, wl, wr], pi) => {
    const base = pos.length / 3;
    for (let r = 0; r <= ROWS; r++) {
      const t = r / ROWS, y = waistY + (hemY - waistY) * t, grow = 1 + (flare - 1) * Math.pow(t, 1.4), legs = smooth(0.12, 0.55, t), c = t > 0.88 ? cT : cA;
      for (let s = 0; s <= SEG; s++) {
        const a = a0 - Math.PI / 4 + (Math.PI / 2) * (s / SEG);
        pos.push(cx + Math.sin(a) * hipR * grow, y, cz + Math.cos(a) * rz * grow * (1 + 0.25 * t)); col.push(c.r, c.g, c.b); uv.push((pi * SEG + s) / (4 * SEG) * 2, t);
        si.push(0, 1, 2, 0); sw.push(1 - legs, legs * wl, legs * wr, 0);
      }
    }
    for (let r = 0; r < ROWS; r++) for (let s = 0; s < SEG; s++) { const i = base + r * (SEG + 1) + s, j = i + SEG + 1; idx.push(i, j, i + 1, i + 1, j, j + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  return skinned(ch, g, toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide, map }), ['pelvis', 'thigh_l', 'thigh_r']);
}
// on a bone, along its length: obj's +y runs from the bone toward its child, starting `at` of the way down it
function alongBone(ch, bn, obj, at = 0) {
  const b = ch.bones[bn], ax = ch.axis[bn], kid = b.children.find((c) => c.isBone), len = kid ? kid.position.length() : 0.25;
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax); obj.position.copy(ax).multiplyScalar(len * at);
  const s = new THREE.Vector3(); b.getWorldScale(s); const k = ch.root.scale.x / (s.x || 1); obj.scale.multiplyScalar(k);
  b.add(obj); ch.props.push(obj); return len;
}
// wide sleeves: a bell from the elbow, past the wrist, the trim at its mouth
export function sleeves(ch, { color = 0x3a4a6a, trim = 0x1a1a22, wide = 0.17, map = null } = {}) {
  for (const s of ['l', 'r']) {
    const kid = ch.bones['lowerarm_' + s].children.find((c) => c.isBone), len = kid ? kid.position.length() : 0.25, h = len * 1.05;
    const g = new THREE.Group(), bell = new THREE.Mesh(new THREE.CylinderGeometry(wide, 0.06, h, 18, 1, true), toon(map ? 0xffffff : color, { side: THREE.DoubleSide, map })); bell.position.y = h / 2 + len * 0.05; bell.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(wide + 0.004, wide + 0.006, 0.05, 18, 1, true), toon(trim, { side: THREE.DoubleSide })); cuff.position.y = h + len * 0.05 - 0.02;
    g.add(bell, cuff); alongBone(ch, 'lowerarm_' + s, g, 0);
  }
}
export function bracers(ch, color = 0x3a2a1c, { rings = 2, ring = 0x8a7040, long = 0.12 } = {}) {
  for (const s of ['l', 'r']) { const g = new THREE.Group(), m = toon(color); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, long, 12), m); c.castShadow = true; g.add(c);
    for (let k = 0; k < rings; k++) { const y = rings === 1 ? 0 : -long / 3 + (k / (rings - 1)) * (long * 2 / 3), r = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.005, 4, 14), toon(ring)); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); }
    const len = alongBone(ch, 'lowerarm_' + s, g, 0); g.position.multiplyScalar(0).addScaledVector(ch.axis['lowerarm_' + s], len * 0.72); }
}
// the crossed collar: two bands from the neck, the right lapel over the left, meeting under the right arm
export function collar(ch, trim = 0x1a1a22) {
  const b = Math.sqrt(ch.shape.build || 1), g = new THREE.Group(), m = toon(trim), f = 0.125 * b;
  const band = (a, z0, c, w = 0.045) => { const d = new THREE.Vector3().subVectors(c, a), o = new THREE.Mesh(new THREE.BoxGeometry(w, d.length(), 0.012), m); o.position.copy(a).addScaledVector(d, 0.5).setZ(z0); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); o.castShadow = true; g.add(o); };
  band(new THREE.Vector3(-0.07, 0.16, 0), f - 0.004, new THREE.Vector3(0.04, -0.06, 0));   // (the left lapel, underneath)
  band(new THREE.Vector3(0.07, 0.16, 0), f + 0.004, new THREE.Vector3(-0.1, -0.12, 0));    // (the right lapel over it, down toward the right side)
  const back = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 5, 16, Math.PI), m); back.position.set(0, 0.17, -0.01); back.rotation.set(-Math.PI / 2 + 0.25, 0, Math.PI); g.add(back);
  ch.attach('spine_03', g, { u: 0, f: 0 });
}
// the broad waist band, maybe with a jade pendant on a red cord
export function waistband(ch, { color = 0x1a1a22, jade = false } = {}) {
  const M = measure(ch), b = Math.sqrt(ch.shape.build || 1), g = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.09, 24, 1, true), toon(color, { side: THREE.DoubleSide })); band.scale.set((Math.abs(M.tl.x - M.tr.x) * 0.5 + 0.11) * b, 1, 0.155 * b); band.castShadow = true; g.add(band);
  if (jade) { const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 4), toon(0xb02020)); cord.position.set(-0.06, -0.1, 0.16 * b); g.add(cord);
    const j = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.012, 6, 14), toon(0x6ac8a0)); j.position.set(-0.06, -0.19, 0.16 * b); g.add(j);
    const tas = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.08, 6), toon(0xb02020)); tas.position.set(-0.06, -0.25, 0.16 * b); tas.rotation.x = Math.PI; g.add(tas); }
  ch.attach('pelvis', g, { u: 0.1, f: 0.01 });
}
// a monk's kasaya: a broad band over the left shoulder and under the right arm, saffron with a darker border
export function kasaya(ch, color = 0xc8741c) {
  const b = Math.sqrt(ch.shape.build || 1), g = new THREE.Group();
  const k = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 4, 28), toon(color)); k.scale.set(1.05 * b, 1.25, 0.72 * b); k.rotation.z = -0.62; k.castShadow = true; g.add(k);
  const e = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.066, 4, 28), toon(0x7a2a10, { side: THREE.BackSide })); e.scale.copy(k.scale); e.rotation.copy(k.rotation); g.add(e);
  ch.attach('spine_02', g, { u: 0.06, f: 0.0 });
}

// ---------------------------------------------------------------- armour
// a lamellar or scale vest: rows of plates round the torso from the waist to the chest, maybe a round chest mirror (護心鏡)
export function vest(ch, { color = 0x6a4a2c, edge = 0x2a1c10, rows = 6, mirror = false, rim = 0xc8a050, alt = null, studs = false } = {}) {
  const b = Math.sqrt(ch.shape.build || 1), g = new THREE.Group(), c0 = new THREE.Color(color), c1 = alt != null ? new THREE.Color(alt) : c0.clone().multiplyScalar(0.8);
  for (let r = 0; r < rows; r++) { const t = r / (rows - 1), rx = (0.165 + 0.02 * Math.sin(t * Math.PI)) * b, rz = (0.125 + 0.03 * t) * b;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1, 0.075, 22, 1, true), toon(r % 2 ? c1 : c0, { side: THREE.DoubleSide })); band.scale.set(rx, 1, rz); band.position.y = -0.16 + t * 0.34; band.castShadow = true; g.add(band);
    const e = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 3, 22), toon(edge)); e.rotation.x = Math.PI / 2; e.scale.set(rx + 0.004, rz + 0.004, 1); e.position.y = band.position.y - 0.037; g.add(e);
    if (studs && r % 2 === 0) for (let k = -2; k <= 2; k++) { const a = k * 0.42, st = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 4), toon(rim)); st.position.set(Math.sin(a) * rx * 1.04, band.position.y, Math.cos(a) * rz * 1.04); g.add(st); } }
  if (mirror) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 20), toon(0xc8ccd4, { emissive: 0x30343a })); m.rotation.x = Math.PI / 2; m.position.set(0, 0.08, 0.16 * b + 0.01); g.add(m);
    const rr = new THREE.Mesh(new THREE.TorusGeometry(0.077, 0.01, 5, 20), toon(rim)); rr.position.copy(m.position); g.add(rr); }
  ch.attach('spine_02', g, { u: 0.02, f: 0.0 }); return g;
}
// shoulder plates (披膊): three overlapping curved plates hanging over each upper arm
export function pibo(ch, { color = 0x5a5e66, edge = 0xc8a050, layers = 3 } = {}) {
  const out = [];
  for (const s of ['l', 'r']) { const g = new THREE.Group();
    for (let i = 0; i < layers; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.075 + i * 0.008, 0.08 + i * 0.008, 0.07, 14, 1, true, -Math.PI * 0.7, Math.PI * 1.4), toon(i === layers - 1 ? edge : color, { side: THREE.DoubleSide })); p.position.y = 0.02 + i * 0.055; p.castShadow = true; g.add(p); }
    alongBone(ch, 'upperarm_' + s, g, 0.02); out.push(g); }
  return out;
}
// a helmet: a dome, a gilt brim, a neck guard, and on top a spike, two wings, two horns or a long plume, in its colour
export function helmet(ch, { color = 0x8a8e96, trim = 0xc8a050, crest = 'spike', plume = 0xb02020 } = {}) {
  const g = new THREE.Group(), m = toon(color), mk = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = true; g.add(o); return o; };
  const dome = mk(new THREE.SphereGeometry(0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m); dome.scale.y = 1.05;
  const brim = mk(new THREE.TorusGeometry(0.125, 0.012, 4, 22), toon(trim)); brim.rotation.x = Math.PI / 2;
  const guard = mk(new THREE.CylinderGeometry(0.13, 0.15, 0.1, 18, 1, true, Math.PI * 0.35, Math.PI * 1.3), toon(color, { side: THREE.DoubleSide })); guard.position.y = -0.05;
  if (crest === 'spike') { mk(new THREE.ConeGeometry(0.012, 0.1, 6), toon(trim)).position.y = 0.17; const p = mk(new THREE.ConeGeometry(0.035, 0.12, 8), toon(plume)); p.position.y = 0.13; p.rotation.x = Math.PI; }
  else if (crest === 'wings') for (const s of [-1, 1]) { const w = mk(new THREE.BoxGeometry(0.02, 0.14, 0.07), toon(trim)); w.position.set(0.12 * s, 0.1, -0.02); w.rotation.z = -0.5 * s; }
  else if (crest === 'horns') for (const s of [-1, 1]) { const h = mk(new THREE.ConeGeometry(0.02, 0.16, 6), toon(trim)); h.position.set(0.09 * s, 0.13, 0.02); h.rotation.z = -0.6 * s; }
  else { const st = mk(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 4), toon(trim)); st.position.y = 0.16; const p = mk(new THREE.ConeGeometry(0.05, 0.26, 8), toon(plume)); p.position.set(0, 0.16, -0.1); p.rotation.x = Math.PI * 0.72; }
  ch.attach('Head', g, { u: 0.14, f: -0.01 }); return g;
}
// make a piece's trim (its parts in that colour) shine: for the unique, set and runeword pieces
export function shine(objs, trim, k = 0.5) {
  const want = new THREE.Color(trim).getHex();
  for (const o of objs) o.traverse((m) => { if (m.isMesh && m.material && m.material.color && m.material.color.getHex() === want && 'emissive' in m.material) { m.material.emissive = new THREE.Color(trim).multiplyScalar(k); } });
}
