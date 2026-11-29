// 漢服: Chinese clothes made on the body. A robe's skirt (長袍下擺) of four panels skinned to the hips and thighs - joined
// at the waist, each lower down following its own leg, so the slits at the sides open on a stride and the front swings
// with a kick; wide bell sleeves (寬袖); a crossed collar, right lapel over left (交領右衽); a broad waist band (腰封)
// with a jade pendant; a monk's kasaya (袈裟); bracers (護腕). Each is measured from the body's bind pose, so it fits
// any build; all are props (cleared and remade when the look changes).
import * as THREE from 'three';
import { GRAD } from './rig.js?v=42';

const toon = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD, ...o });
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// the body at rest, in its own terms (+x the body's left, +y up, +z ahead): where the hips, knees and ankles are
function measure(ch) {
  ch.body.skeleton.pose(); ch.root.updateMatrixWorld(true);
  const v = (bn) => ch.root.worldToLocal(ch.bones[bn].getWorldPosition(new THREE.Vector3()));
  return { pel: v('pelvis'), tl: v('thigh_l'), tr: v('thigh_r'), kl: v('calf_l'), al: v('foot_l'), s1: v('spine_01'), sp: v('spine_02'), s3: v('spine_03') };
}
function skinned(ch, geo, mat, boneNames) {
  const bones = boneNames.map((n) => ch.bones[n]), m = new THREE.SkinnedMesh(geo, mat);
  m.castShadow = true; m.frustumCulled = false; ch.root.add(m); ch.root.updateMatrixWorld(true);
  m.bind(new THREE.Skeleton(bones), m.matrixWorld); ch.props.push(m); return m;
}

// the skirt: len, how far from the waist toward the ankle the hem falls (0.5 above the knee, 0.75 mid-calf, 0.95 the floor)
// map: a pattern for the cloth (round the skirt left to right, waist to hem; it carries its own hem band)
// top: the gown's body too (長袍, one piece from the chest to the hem, not a skirt over a shirt)
export function robe(ch, { len = 0.8, color = 0x3a4a6a, trim = 0x1a1a22, flare = 1.3, map = null, top = false } = {}) {
  if (top) gownTop(ch, { color, map });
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
// the gown's body: a tube round the torso from the waist to under the arms, skinned up the spine so it bends as the body does
export function gownTop(ch, { color = 0x3a4a6a, map = null } = {}) {
  const M = measure(ch), b = Math.sqrt(ch.shape.build || 1), y0 = M.pel.y + 0.08, y1 = M.s3.y + 0.1, hipR = (Math.abs(M.tl.x - M.tr.x) * 0.5 + 0.1) * b, ROWS = 8, SEG = 24;
  const hs = [M.pel.y, M.s1.y, M.sp.y, M.s3.y], pos = [], uv = [], si = [], sw = [], idx = [];
  for (let r = 0; r <= ROWS; r++) {
    const t = r / ROWS, y = y0 + (y1 - y0) * t, rx = (hipR * 1.0 + (0.215 * b - hipR * 1.0) * smooth(0, 0.6, t)) * (1 - 0.1 * smooth(0.75, 1, t)), rz = (0.16 + 0.025 * smooth(0.2, 0.7, t)) * b * (1 - 0.12 * smooth(0.8, 1, t));
    let k = 0; while (k < 2 && y > hs[k + 1]) k++; const f = Math.max(0, Math.min(1, (y - hs[k]) / Math.max(0.01, hs[k + 1] - hs[k])));
    for (let s = 0; s <= SEG; s++) { const a = (s / SEG) * Math.PI * 2; pos.push(M.pel.x + Math.sin(a) * rx, y, M.pel.z + 0.03 + 0.02 * t + Math.cos(a) * rz); uv.push((s / SEG) * 2, t);
      si.push(k, k + 1, 0, 0); sw.push(1 - f, f, 0, 0); }
  }
  for (let r = 0; r < ROWS; r++) for (let s = 0; s < SEG; s++) { const i = r * (SEG + 1) + s, j = i + SEG + 1; idx.push(i, i + 1, j, i + 1, j + 1, j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  let m2 = null; if (map) { m2 = map.clone(); m2.repeat.set(1, 0.8); m2.needsUpdate = true; }   // (the pattern without its hem band)
  return skinned(ch, g, toon(map ? 0xffffff : color, { map: m2, side: THREE.DoubleSide }), ['pelvis', 'spine_01', 'spine_02', 'spine_03']);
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
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.05, 24, 1, true), toon(color, { side: THREE.DoubleSide })); band.scale.set((Math.abs(M.tl.x - M.tr.x) * 0.5 + 0.11) * b, 1, 0.155 * b); band.castShadow = true; g.add(band);
  const knot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.03), toon(color)); knot.position.set(0.02, 0, 0.158 * b); g.add(knot);   // (the knot, and its two ribbons hanging)
  for (const [x, rz, len] of [[0.0, 0.08, 0.34], [0.045, -0.1, 0.28]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.03, len, 0.006), toon(color, { side: THREE.DoubleSide })); r.position.set(x, -len / 2, 0.165 * b); r.rotation.z = rz; r.castShadow = true; g.add(r); }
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
const SCALE_CACHE = {};
export function scaleTex(color, edge) {
  const key = color + '|' + edge; if (SCALE_CACHE[key]) return SCALE_CACHE[key];
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'), hex = (n) => '#' + new THREE.Color(n).getHexString();
  x.fillStyle = hex(new THREE.Color(color).multiplyScalar(0.55)); x.fillRect(0, 0, 128, 128);
  for (let r = -1; r < 12; r++) for (let k = -1; k < 9; k++) { const cx = k * 16 + (r % 2 ? 8 : 0), cy = r * 11;
    const gr = x.createLinearGradient(cx, cy, cx, cy + 14); gr.addColorStop(0, hex(new THREE.Color(color).multiplyScalar(1.15))); gr.addColorStop(1, hex(new THREE.Color(color).multiplyScalar(0.75)));
    x.fillStyle = gr; x.beginPath(); x.moveTo(cx - 8, cy); x.lineTo(cx + 8, cy); x.lineTo(cx + 8, cy + 6); x.quadraticCurveTo(cx, cy + 16, cx - 8, cy + 6); x.closePath(); x.fill(); x.strokeStyle = hex(edge); x.lineWidth = 1.2; x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 3); return (SCALE_CACHE[key] = t);
}
export function vest(ch, { color = 0x6a4a2c, edge = 0x2a1c10, mirror = false, rim = 0xc8a050 } = {}) {
  const b = Math.sqrt(ch.shape.build || 1), g = new THREE.Group(), rx = 0.2 * b, rz = 0.155 * b, H = 0.38;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.96, H, 28, 1, true), toon(0xffffff, { map: scaleTex(color, edge), side: THREE.DoubleSide })); body.scale.set(rx, 1, rz); body.position.set(0, 0.02, 0.025); body.castShadow = true; g.add(body);
  for (const y of [0.02 + H / 2, 0.02 - H / 2]) { const e = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 4, 28), toon(rim)); e.rotation.x = Math.PI / 2; e.scale.set(rx + 0.006, rz + 0.006, 1); e.position.set(0, y, 0.025); g.add(e); }
  const discs = mirror ? [-0.075, 0.075] : [0];   // (two round mirrors on the chest for the finest, a small one for the rest)
  for (const dx of discs) { const r = mirror ? 0.06 : 0.04, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.012, 20), toon(0xd0d4dc, { emissive: 0x30343a })); m.rotation.x = Math.PI / 2; m.position.set(dx, 0.11, rz + 0.032); g.add(m);
    const rr = new THREE.Mesh(new THREE.TorusGeometry(r + 0.003, 0.009, 5, 20), toon(rim)); rr.position.copy(m.position); g.add(rr); }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(1, 0.016, 4, 28), toon(rim)); strap.rotation.x = Math.PI / 2; strap.scale.set(rx + 0.012, rz + 0.012, 1); strap.position.set(0, -0.1, 0.025); g.add(strap);   // (the belt round the armour)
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
  const dome = mk(new THREE.SphereGeometry(0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m); dome.scale.y = 1.25;   // (taller, as Chinese helmets are)
  const brim = mk(new THREE.TorusGeometry(0.125, 0.012, 4, 22), toon(trim)); brim.rotation.x = Math.PI / 2;
  const guard = mk(new THREE.CylinderGeometry(0.13, 0.15, 0.1, 18, 1, true, Math.PI * 0.35, Math.PI * 1.3), toon(color, { side: THREE.DoubleSide })); guard.position.y = -0.05;
  for (const sd of [-1, 1]) { const ear = mk(new THREE.BoxGeometry(0.02, 0.12, 0.09), toon(color)); ear.position.set(0.13 * sd, -0.08, 0.0); ear.rotation.z = 0.12 * sd; }   // (ear guards)
  if (crest === 'spike') { mk(new THREE.ConeGeometry(0.012, 0.1, 6), toon(trim)).position.y = 0.17; const p = mk(new THREE.ConeGeometry(0.035, 0.12, 8), toon(plume)); p.position.y = 0.13; p.rotation.x = Math.PI; }
  else { const st = mk(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 4), toon(trim)); st.position.y = 0.16; const p = mk(new THREE.ConeGeometry(0.05, 0.26, 8), toon(plume)); p.position.set(0, 0.16, -0.1); p.rotation.x = Math.PI * 0.72; }
  ch.attach('Head', g, { u: 0.14, f: -0.01 }); return g;
}
// make a piece's trim (its parts in that colour) shine: for the unique, set and runeword pieces
export function shine(objs, trim, k = 0.5) {
  const want = new THREE.Color(trim).getHex();
  for (const o of objs) o.traverse((m) => { if (m.isMesh && m.material && m.material.color && m.material.color.getHex() === want && 'emissive' in m.material) { m.material.emissive = new THREE.Color(trim).multiplyScalar(k); } });
}
