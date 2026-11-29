// 漢服: Chinese clothes made on the body. A robe's skirt (長袍下擺) of four panels skinned to the hips and thighs - joined
// at the waist, each lower down following its own leg, so the slits at the sides open on a stride and the front swings
// with a kick; wide bell sleeves (寬袖); a crossed collar, right lapel over left (交領右衽); a broad waist band (腰封)
// with a jade pendant; a monk's kasaya (袈裟); bracers (護腕). Each is measured from the body's bind pose, so it fits
// any build; all are props (cleared and remade when the look changes).
import * as THREE from 'three';
import { GRAD } from './rig.js?v=84';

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
  const knot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.03), toon(color)); knot.position.set(-0.075, 0, 0.15 * b); g.add(knot);   // (the knot, and its two ribbons hanging)
  for (const [x, rz, len] of [[-0.09, 0.12, 0.2], [-0.06, -0.06, 0.16]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.03, len, 0.006), toon(color, { side: THREE.DoubleSide })); r.position.set(x, -len / 2, 0.165 * b); r.rotation.z = rz; r.castShadow = true; g.add(r); }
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
  const b = Math.pow(ch.shape.build || 1, 0.75), g = new THREE.Group(), rx = 0.235 * b, rz = 0.215 * b, H = 0.4;   // (over the costume's body)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.96, H, 28, 1, true), toon(0xffffff, { map: scaleTex(color, edge), side: THREE.DoubleSide })); body.scale.set(rx, 1, rz); body.position.set(0, 0.02, 0.01); body.castShadow = true; g.add(body);
  for (const y of [0.02 + H / 2, 0.02 - H / 2]) { const e = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 4, 28), toon(rim)); e.rotation.x = Math.PI / 2; e.scale.set(rx + 0.006, rz + 0.006, 1); e.position.set(0, y, 0.025); g.add(e); }
  const discs = [0];   // (one round mirror on the chest, larger on the finest)
  for (const dx of discs) { const r = mirror ? 0.06 : 0.04, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.012, 20), toon(0xd0d4dc, { emissive: 0x30343a })); m.rotation.x = Math.PI / 2; m.position.set(dx, 0.11, rz + 0.032); g.add(m);
    const rr = new THREE.Mesh(new THREE.TorusGeometry(r + 0.003, 0.009, 5, 20), toon(rim)); rr.position.copy(m.position); g.add(rr); }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(1, 0.016, 4, 28), toon(rim)); strap.rotation.x = Math.PI / 2; strap.scale.set(rx + 0.012, rz + 0.012, 1); strap.position.set(0, -0.1, 0.025); g.add(strap);   // (the belt round the armour)
  ch.attach('spine_02', g, { u: 0.02, f: 0.0 }); return g;
}
// shoulder plates (披膊): three overlapping curved plates hanging over each upper arm
export function pibo(ch, { color = 0x5a5e66, edge = 0xc8a050, layers = 3, beast = true } = {}) {
  const out = [];
  for (const s of ['l', 'r']) { const g = new THREE.Group();
    for (let i = 0; i < layers; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.078 + i * 0.006, 0.086 + i * 0.006, 0.06, 14, 1, true, -Math.PI * 0.75, Math.PI * 1.5), toon(i === layers - 1 ? edge : color, { side: THREE.DoubleSide })); p.position.y = 0.02 + i * 0.055; p.castShadow = true; g.add(p); }
    const head = new THREE.Group(), hm = toon(edge); const skull = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), hm); skull.scale.set(1.1, 0.8, 1.2); head.add(skull);   // (吞肩: a beast's head over the shoulder)
    for (const e of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 4), toon(0xb02020)); eye.position.set(0.025 * e, 0.025, 0.05); head.add(eye); }
    const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 4, 10, Math.PI), hm); jaw.position.set(0, -0.03, 0.03); jaw.rotation.x = Math.PI / 2; head.add(jaw);
    head.position.y = 0.02 + layers * 0.06; if (beast) g.add(head);
    alongBone(ch, 'upperarm_' + s, g, 0.0); out.push(g); }
  return out;
}
// a helmet: a dome, a gilt brim, a neck guard, and on top a spike, two wings, two horns or a long plume, in its colour
export function helmet(ch, { color = 0x8a8e96, trim = 0xc8a050, crest = 'spike', plume = 0xb02020 } = {}) {
  const g = new THREE.Group(), m = toon(color), mk = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = true; g.add(o); return o; };
  const dome = mk(new THREE.SphereGeometry(0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m); dome.scale.y = 1.25;   // (taller, as Chinese helmets are)
  const brim = mk(new THREE.TorusGeometry(0.125, 0.012, 4, 22), toon(trim)); brim.rotation.x = Math.PI / 2;
  const guard = mk(new THREE.CylinderGeometry(0.13, 0.15, 0.1, 18, 1, true, Math.PI * 0.35, Math.PI * 1.3), toon(color, { side: THREE.DoubleSide })); guard.position.y = -0.05;
  for (const sd of [-1, 1]) { const ear = mk(new THREE.BoxGeometry(0.02, 0.12, 0.09), toon(color)); ear.position.set(0.128 * sd, -0.085, 0.0); }   // (ear guards)
  if (crest === 'spike') { mk(new THREE.ConeGeometry(0.012, 0.1, 6), toon(trim)).position.y = 0.17; const p = mk(new THREE.ConeGeometry(0.035, 0.12, 8), toon(plume)); p.position.y = 0.13; p.rotation.x = Math.PI; }
  else { const st = mk(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 4), toon(trim)); st.position.y = 0.16; const p = mk(new THREE.ConeGeometry(0.05, 0.26, 8), toon(plume)); p.position.set(0, 0.16, -0.1); p.rotation.x = Math.PI * 0.72; }
  ch.attach('Head', g, { u: 0.14, f: -0.01 }); return g;
}
// 比甲: a long sleeveless coat over the costume, its edges bound - a wanderer's leather vest
export function overcoat(ch, { color = 0x5a3a24, trim = 0x2a1a10, len = 0.62 } = {}) {
  torsoShell(ch, { color, grow: 0.012, from: 0.0, to: 0.86, rows: 10 });
  torsoShell(ch, { color: trim, grow: 0.016, from: 0.84, to: 0.88, rows: 1 });
  torsoShell(ch, { color: trim, grow: 0.018, from: 0.1, to: 0.15, rows: 1 });   // (a belt over it)
  robe(ch, { len, color, trim, flare: 1.08 });
}
// 披風: a long cape from the shoulders, cloth that hangs, streams behind as he runs, sways in the air and lies over the
// back - points joined in a grid (each held to its neighbours), the top row on the shoulders, kept outside the body,
// carried by the body's own motion in the world; outside in its colour, lined in another
export function cape(ch, { color = 0x2a2a36, lining = 0x8a2020, len = 1.05, collar = null } = {}) {
  const C = 7, R = 12, b = Math.pow(ch.shape.build || 1, 0.75), V3 = THREE.Vector3, N = C * R;
  const pos = Array.from({ length: N }, () => new V3()), prev = Array.from({ length: N }, () => new V3()), up = new V3(0, 1, 0);
  const geo = new THREE.BufferGeometry(), arr = new Float32Array(N * 3), uv = [], idx = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) uv.push(c / (C - 1), 1 - r / (R - 1));
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) { const i = r * C + c; idx.push(i, i + C, i + 1, i + 1, i + C, i + C + 1); }
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const outer = new THREE.Mesh(geo, toon(color, { side: THREE.FrontSide })), inner = new THREE.Mesh(geo, toon(lining, { side: THREE.BackSide }));
  for (const m of [outer, inner]) { m.frustumCulled = false; m.castShadow = true; ch.root.add(m); ch.props.push(m); }
  if (collar != null) { const k = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 6, 16), toon(collar)); k.rotation.x = Math.PI / 2; k.scale.set(1.15, 1, 0.9); ch.attach('neck_01', k, { u: -0.02, f: -0.01 }); }
  const wTop = (r) => 0.44 * b * (1 + (r / (R - 1)) * 0.75), seg = len / (R - 1);   // (wider toward the hem)
  const loc = (bn) => ch.root.worldToLocal(ch.bones[bn].getWorldPosition(new V3()));
  let M0 = null, init = false, t = Math.random() * 10;
  function link(a, b2, rest) { const pa = pos[a], pb = pos[b2], d = pa.clone().sub(pb), l = d.length() || 1e-6, k = (l - rest) / l;
    if (b2 < C) pa.addScaledVector(d, -k); else { pa.addScaledVector(d, -k * 0.5); pb.addScaledVector(d, k * 0.5); } }
  const step = (dt) => {
    dt = Math.min(1 / 30, Math.max(1 / 240, dt || 1 / 60)); t += dt; ch.root.updateMatrixWorld(true);
    const L = loc('upperarm_l'), Rr = loc('upperarm_r'), lat = L.clone().sub(Rr).setY(0).normalize(), fwd = new V3().crossVectors(lat, up), back = fwd.clone().negate();
    const mid = L.clone().lerp(Rr, 0.5), pel = loc('pelvis'), sp = loc('spine_03');
    const anchor = (c) => Rr.clone().lerp(L, -0.05 + 1.1 * (c / (C - 1))).addScaledVector(back, 0.13 * b).add(new V3(0, 0.02, 0)).lerp(mid.clone().addScaledVector(back, 0.15 * b), 0.1);
    if (!init) { for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const p = anchor(c).addScaledVector(back, r * 0.02).add(new V3(0, -r * seg, 0)); pos[r * C + c].copy(p); prev[r * C + c].copy(p); } M0 = ch.root.matrixWorld.clone(); init = true; }
    // the body's own motion in the world: last frame's points carried into this frame's frame (a jump of more than a stride starts it over)
    const T = ch.root.matrixWorld.clone().invert().multiply(M0), jump = new V3().setFromMatrixPosition(T).length();
    if (jump > 1.5) { init = false; return step(dt); }
    for (let i = 0; i < N; i++) { pos[i].applyMatrix4(T); prev[i].applyMatrix4(T); }
    M0 = ch.root.matrixWorld.clone();
    // gravity, a breath of wind, a little drag
    const wind = back.clone().multiplyScalar(0.6 + Math.sin(t * 1.3) * 0.5).addScaledVector(lat, Math.sin(t * 0.9) * 0.4), g = new V3(0, -9.8 * dt * dt, 0);
    for (let i = C; i < N; i++) { const p = pos[i], q = prev[i], v = p.clone().sub(q).multiplyScalar(0.96); q.copy(p); p.add(v).add(g).addScaledVector(wind, dt * dt * (i / N) * 2.2); }
    for (let it = 0; it < 4; it++) {
      for (let c = 0; c < C; c++) pos[c].copy(anchor(c));
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const i = r * C + c;
        if (r > 0) link(i, i - C, seg); if (c > 0) link(i, i - 1, wTop(r) / (C - 1)); if (r > 1) link(i, i - 2 * C, seg * 2); }
      // the body: a column from the hips to the shoulders, the legs below a little wider
      for (let i = C; i < N; i++) { const p = pos[i], cy = Math.max(0.2, Math.min(sp.y, p.y)), axis = (p.y > pel.y ? pel.clone().lerp(sp, (p.y - pel.y) / Math.max(0.01, sp.y - pel.y)) : pel.clone()).setY(cy);
        const rad = (p.y > pel.y ? 0.19 : 0.24) * b, d = p.clone().sub(axis).setY(0), dl = d.length();
        if (dl < rad) { if (dl < 1e-4) d.copy(back); d.setLength(rad); p.x = axis.x + d.x; p.z = axis.z + d.z; }
        if (p.y < 0.03) p.y = 0.03; }
    }
    for (let i = 0; i < N; i++) { arr[i * 3] = pos[i].x; arr[i * 3 + 1] = pos[i].y; arr[i * 3 + 2] = pos[i].z; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  (ch.sims = ch.sims || []).push(step); step(1 / 60);
  return outer;
}
// make a piece's trim (its parts in that colour) shine: for the unique, set and runeword pieces
export function shine(objs, trim, k = 0.5) {
  const want = new THREE.Color(trim).getHex();
  for (const o of objs) o.traverse((m) => { if (m.isMesh && m.material && m.material.color && m.material.color.getHex() === want && 'emissive' in m.material) { m.material.emissive = new THREE.Color(trim).multiplyScalar(k); } });
}

// ---------------------------------------------------------------- the whole costume (古裝): no western shirt under it
// A long gown (長袍) or a short martial jacket (短打) over the trousers: its body from the waist up over the shoulders to
// the neck, skinned up the spine; sleeves round each arm from the shoulder to the wrist, skinned to the upper and lower
// arm - narrow cuffs (箭袖) for fighters, loose hanging sleeves for scholars; a crossed collar the Chinese way (右衽: one
// lapel from the left of the neck down to the right underarm) over a white inner collar; a belt with its knot and
// ribbons. The outfit's own shirt and sleeves are taken off first.
function armTube(ch, s, { color, map, cuff = 'arrow' }) {
  ch.body.skeleton.pose(); ch.root.updateMatrixWorld(true);
  const v = (bn) => ch.root.worldToLocal(ch.bones[bn].getWorldPosition(new THREE.Vector3()));
  const sh = v('upperarm_' + s), el = v('lowerarm_' + s), wr = v('hand_' + s), b = Math.pow(ch.shape.build || 1, 0.75), fem = ch.sex === 'female' ? 0.88 : 1;
  const RINGS = 12, SEG = 14, pos = [], uv = [], si = [], sw = [], idx = [], up = new THREE.Vector3(0, 1, 0);
  const endR = cuff === 'wide' ? 0.15 : cuff === 'mid' ? 0.085 : 0.047;
  for (let r = 0; r <= RINGS; r++) {
    const t = r / RINGS, upper = t <= 0.5, k = upper ? t * 2 : (t - 0.5) * 2;
    const a = upper ? sh.clone().addScaledVector(el.clone().sub(sh).normalize(), -0.07) : el, z = upper ? el : wr.clone().addScaledVector(wr.clone().sub(el).normalize(), 0.03);
    const c = a.clone().lerp(z, k), d = z.clone().sub(a).normalize(), u = new THREE.Vector3().crossVectors(d, up).normalize(), w = new THREE.Vector3().crossVectors(u, d).normalize();
    let rad = (upper ? 0.088 - 0.026 * Math.min(1, k * 1.5) : 0.062 + (endR - 0.062) * Math.pow(k, cuff === 'arrow' ? 1 : 2.2)) * b * fem;
    if (cuff === 'wide' && !upper) c.y -= (rad - 0.06) * 0.7 * k;   // (a loose sleeve hangs)
    const wu = upper ? (r === RINGS / 2 ? 0.5 : 1) : (r === RINGS / 2 ? 0.5 : 0);
    for (let q = 0; q <= SEG; q++) { const ang = (q / SEG) * Math.PI * 2, p = c.clone().addScaledVector(u, Math.cos(ang) * rad).addScaledVector(w, Math.sin(ang) * rad);
      pos.push(p.x, p.y, p.z); uv.push(q / SEG, t * 0.8); si.push(0, 1, 0, 0); sw.push(wu, 1 - wu, 0, 0); }
  }
  for (let r = 0; r < RINGS; r++) for (let q = 0; q < SEG; q++) { const i = r * (SEG + 1) + q, j = i + SEG + 1; idx.push(i, j, i + 1, i + 1, j, j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  let m2 = null; if (map) { m2 = map.clone(); m2.repeat.set(1, 1); m2.needsUpdate = true; }
  return skinned(ch, g, toon(map ? 0xffffff : color, { map: m2, side: THREE.DoubleSide }), ['upperarm_' + s, 'lowerarm_' + s]);
}
// the body's outline from the waist to the neck: a shell round it between two heights (as fractions, waist 0 to neck
// 1), grown outward by `grow`; skinned up the spine. The costume's body is one, a breastplate another, its edges others.
function torsoShell(ch, { color = 0xffffff, map = null, grow = 0, from = 0, to = 1, rows = 12, vrep = 1 } = {}) {
  const M = measure(ch), v = (bn) => ch.root.worldToLocal(ch.bones[bn].getWorldPosition(new THREE.Vector3())), b = Math.pow(ch.shape.build || 1, 0.75), fem = ch.sex === 'female' ? 0.88 : 1;
  const shY = v('upperarm_l').y, shX = Math.abs(v('upperarm_l').x - v('upperarm_r').x) / 2, neckY = v('neck_01').y, y0 = M.pel.y + 0.06, hipR = (Math.abs(M.tl.x - M.tr.x) * 0.5 + 0.1) * b;
  // [height, half-width, half-depth, forward]: deep enough front to back for the broad-backed bodies, centred near the spine
  const prof = [[y0, hipR, 0.17 * b, 0.015], [M.s1.y, 0.18 * b * fem, 0.17 * b, 0.015], [M.sp.y, 0.195 * b * fem, 0.185 * b, 0.015], [M.s3.y, 0.22 * b * fem, 0.215 * b, 0.0],
    [shY - 0.03, (shX + 0.045) * fem, 0.17 * b, -0.01], [shY + 0.03, (shX + 0.015) * fem, 0.135 * b, -0.01], [shY + 0.07, (shX * 0.6) * fem, 0.1 * b, -0.005], [neckY + 0.025, 0.08, 0.075, 0.0]];   // (the shoulders close to the body's own, not padded)
  const at = (y) => { let k = 0; while (k < prof.length - 2 && y > prof[k + 1][0]) k++; const A = prof[k], B = prof[k + 1], f = Math.max(0, Math.min(1, (y - A[0]) / (B[0] - A[0]))); return [A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f, A[3] + (B[3] - A[3]) * f]; };
  const top = neckY + 0.025, ya = y0 + (top - y0) * from, yb = y0 + (top - y0) * to;
  const hs = [M.pel.y, M.s1.y, M.sp.y, M.s3.y, neckY], SEG = 28, pos = [], uv = [], si = [], sw = [], idx = [];
  for (let r = 0; r <= rows; r++) {
    const y = ya + (yb - ya) * (r / rows), [rx, rz, fz] = at(y);
    let bi = 0; while (bi < 3 && y > hs[bi + 1]) bi++; const wf = Math.max(0, Math.min(1, (y - hs[bi]) / Math.max(0.01, hs[bi + 1] - hs[bi])));
    for (let q = 0; q <= SEG; q++) { const a = (q / SEG) * Math.PI * 2; pos.push(M.pel.x + Math.sin(a) * (rx + grow), y, M.pel.z + fz + Math.cos(a) * (rz + grow)); uv.push((q / SEG) * 2, (r / rows) * vrep); si.push(bi, Math.min(4, bi + 1), 0, 0); sw.push(1 - wf, wf, 0, 0); }
  }
  for (let r = 0; r < rows; r++) for (let q = 0; q < SEG; q++) { const i = r * (SEG + 1) + q, j = i + SEG + 1; idx.push(i, i + 1, j, i + 1, j + 1, j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  let m2 = null; if (map) { m2 = map.clone(); m2.needsUpdate = true; }
  return skinned(ch, g, toon(map ? 0xffffff : color, { map: m2, side: THREE.DoubleSide }), ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01']);
}
function costumeTop(ch, { color, map, grow = 0 }) { let m = null; if (map) { m = map.clone(); m.repeat.set(1, 0.8); } return torsoShell(ch, { color, map: m, rows: 14, vrep: 1, grow }); }
// armour (札甲, 明光鎧): a breastplate of small scales shaped to the body from the waist to under the arms, bound at its top
// and foot in a gilt or dark edge; a round mirror on the chest in its rim; a belt with a buckle; three scaled tassets
// hanging at the front and the sides
export function cuirass(ch, { color = 0x8a8e96, edge = 0xc8a050, mirror = true, tassets = 0.5, grow = 0.007 } = {}) {
  const sc = scaleTex(color, 0x1a1612).clone(); sc.repeat.set(9, 4); sc.needsUpdate = true;
  // (close over the clothes: a few millimetres out, not a hand's breadth)
  torsoShell(ch, { map: sc, grow, from: 0.04, to: 0.66, rows: 10 });
  torsoShell(ch, { color: edge, grow: grow + 0.004, from: 0.63, to: 0.67, rows: 1 }); torsoShell(ch, { color: edge, grow: grow + 0.004, from: 0.03, to: 0.07, rows: 1 });
  torsoShell(ch, { color: 0x2a1c12, grow: grow + 0.006, from: 0.11, to: 0.16, rows: 1 });   // (the belt)
  const b = Math.pow(ch.shape.build || 1, 0.75), g = new THREE.Group(), r = mirror ? 0.052 : 0.038;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.012, 22), toon(0xd8dce4, { emissive: 0x30343a })); m.rotation.x = Math.PI / 2; g.add(m);
  const rr = new THREE.Mesh(new THREE.TorusGeometry(r + 0.004, 0.01, 6, 22), toon(edge)); g.add(rr);
  ch.attach('spine_03', g, { u: -0.03, f: 0.211 * b + grow });
  const bk = new THREE.Group(), buckle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.015), toon(edge)); bk.add(buckle); ch.attach('spine_01', bk, { u: -0.02, f: 0.178 * b });
  // the tassets: a skirt of scales in three panels (the robe's four, the back one left off by the length of the coat)
  robe(ch, { len: tassets, color, trim: edge, map: scaleTex(color, 0x1a1612), flare: 1.12 });
}
// the crossed collar, right over left (右衽): the outer lapel from the left of the neck down to the right underarm, a
// white inner collar showing above it, the band round the back of the neck
function crossCollar(ch, trim, inner = 0xeee6d6) {
  const b = Math.pow(ch.shape.build || 1, 0.75), fem = ch.sex === 'female' ? 0.88 : 1, g = new THREE.Group();
  const band = (a, c, w, col, dz) => { const d = new THREE.Vector3().subVectors(c, a), o = new THREE.Mesh(new THREE.BoxGeometry(w, d.length(), 0.012), toon(col)); o.position.copy(a).addScaledVector(d, 0.5); o.position.z += dz; o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); o.castShadow = true; g.add(o); };
  const f = 0.16 * b, top = 0.235;
  band(new THREE.Vector3(0.035, top, f - 0.07), new THREE.Vector3(-0.05, top - 0.11, f + 0.005), 0.04, inner, 0);               // (the white inner collar, inside at the neck)
  band(new THREE.Vector3(-0.045, top, f - 0.07), new THREE.Vector3(0.0, top - 0.07, f - 0.005), 0.045, trim, 0.004);            // (the under-lapel's short edge, the left of the y)
  band(new THREE.Vector3(0.06, top + 0.005, f - 0.065), new THREE.Vector3(-0.16 * fem, top - 0.25, f + 0.012), 0.055, trim, 0.01);   // (the outer lapel, from the neck down to the right underarm)
  const back = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 5, 16, Math.PI), toon(trim)); back.position.set(0, top + 0.01, 0.0); back.rotation.set(-Math.PI / 2 + 0.25, 0, Math.PI); g.add(back);
  ch.attach('spine_03', g, { u: 0, f: 0 });
}
// under: worn under armour (its body drawn in a little, so the plates over it sit close yet show)
export function costume(ch, { len = 0.8, color = 0x3a4a6a, trim = 0x1a1a22, map = null, cuff = 'arrow', belt = null, flare = 1.25, inner = 0xeee6d6, pants = 0x22202a, boot = 'boot', bootColor = 0x1a1816, plate = 0x6e727a, under = false } = {}) {
  ch.wear('body', []); ch.wear('arms', []); ch.wear('legs', []); ch.wear('feet', []);   // (the outfit's shirt, sleeves, trousers and boots off: the costume is the whole of it)
  trousers(ch, { color: pants }); boots(ch, { kind: boot, color: bootColor, plate });
  costumeTop(ch, { color, map, grow: under ? -0.022 : 0 }); armTube(ch, 'l', { color, map, cuff }); armTube(ch, 'r', { color, map, cuff });
  robe(ch, { len: Math.max(0.3, len), color, trim, map, flare: len < 0.45 ? 1.1 : flare });
  crossCollar(ch, trim, inner);
  waistband(ch, { color: belt == null ? trim : belt });
  if (cuff === 'arrow') bracers(ch, 0x2a2420, { rings: 1, ring: trim, long: 0.1 });
}

// ---------------------------------------------------------------- trousers and boots (the outfit's western ones taken off)
// a loft along stations, each a cross-section: centre, a sideways axis, half-width, height above and depth below the
// centre line; its own bone weights; returns the skinned mesh
function loft(ch, st, bones, mat, SEG = 16) {
  const pos = [], idx = [], si = [], sw = [], uv = [], up = new THREE.Vector3(0, 1, 0);
  st.forEach((S, r) => { for (let q = 0; q <= SEG; q++) { const a = (q / SEG) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    const p = S.c.clone().addScaledVector(S.u, c * S.w).addScaledVector(S.v || up, s > 0 ? s * S.h : s * S.d); pos.push(p.x, p.y, p.z); uv.push(q / SEG, r / (st.length - 1)); si.push(...S.i, 0, 0); sw.push(...S.k, 0, 0); } });
  for (let r = 0; r < st.length - 1; r++) for (let q = 0; q < SEG; q++) { const i = r * (SEG + 1) + q, j = i + SEG + 1; idx.push(i, j, i + 1, i + 1, j, j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  return skinned(ch, g, mat, bones);
}
const at = (ch, bn) => ch.root.worldToLocal(ch.bones[bn].getWorldPosition(new THREE.Vector3()));
// loose trousers, each leg from the hip to the ankle, gathered at the ankle into the boot
export function trousers(ch, { color = 0x22202a } = {}) {
  ch.body.skeleton.pose(); ch.root.updateMatrixWorld(true);
  const b = Math.pow(ch.shape.build || 1, 0.75), fem = 1, mat = toon(color, { side: THREE.DoubleSide }), pel = at(ch, 'pelvis'), Z = new THREE.Vector3(0, 0, 1);
  for (const s of ['l', 'r']) {
    const hip = at(ch, 'thigh_' + s), knee = at(ch, 'calf_' + s), ank = at(ch, 'foot_' + s), st = [];
    // [centre, the leg's direction there, half-width, front, back (the muscle is behind the bone), bones, weights]
    const up = hip.clone().sub(knee).normalize(), lo = knee.clone().sub(ank).normalize();
    const pts = [[hip.clone().addScaledVector(up, 0.08), up, 0.135, 0.125, 0.14, [0, 1], [0.6, 0.4]], [hip, up, 0.13, 0.12, 0.145, [0, 1], [0.2, 0.8]], [hip.clone().lerp(knee, 0.5), up, 0.115, 0.105, 0.13, [1, 2], [1, 0]],
      [knee.clone().addScaledVector(up, 0.05), up, 0.098, 0.095, 0.11, [1, 2], [0.85, 0.15]], [knee, lo, 0.1, 0.095, 0.13, [1, 2], [0.5, 0.5]], [knee.clone().lerp(ank, 0.4), lo, 0.094, 0.085, 0.155, [2, 0], [1, 0]],
      [knee.clone().lerp(ank, 0.7), lo, 0.08, 0.075, 0.12, [2, 0], [1, 0]], [ank.clone().addScaledVector(lo, 0.03), lo, 0.068, 0.068, 0.078, [2, 0], [1, 0]], [ank.clone().addScaledVector(lo, -0.015), lo, 0.064, 0.064, 0.072, [2, 0], [1, 0]]];
    for (const [c, d, w, f, bk, i, k] of pts) { const u = new THREE.Vector3().crossVectors(d, Z).normalize(), v = new THREE.Vector3().crossVectors(u, d).normalize();
      if (v.z < 0) v.negate(); st.push({ c, u, v, w: w * b * fem, h: f * b * fem, d: bk * b * fem, i, k }); }
    loft(ch, st, ['pelvis', 'thigh_' + s, 'calf_' + s], mat);
  }
}
// boots of black cloth on thick white soles, the toes turned up a little; tall to mid-calf, low (shoes), or with iron shin plates
export function boots(ch, { color = 0x1a1816, sole = 0xe8e0d0, kind = 'boot', plate = 0x6e727a } = {}) {
  ch.body.skeleton.pose(); ch.root.updateMatrixWorld(true);
  const b = Math.pow(ch.shape.build || 1, 0.4), fem = ch.sex === 'female' ? 0.88 : 1, bm = toon(color, { side: THREE.DoubleSide }), sm = toon(sole, { side: THREE.DoubleSide });
  for (const s of ['l', 'r']) {
    const knee = at(ch, 'calf_' + s), ank = at(ch, 'foot_' + s), ball = at(ch, 'ball_' + s), fwd = ball.clone().sub(ank).setY(0).normalize(), side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), fwd).normalize(), gy = 0.0;
    // the shaft round the lower leg, down to the ankle
    if (kind !== 'shoe') { const top = knee.clone().lerp(ank, kind === 'iron' ? 0.25 : 0.4), st = [];
      for (const [t, r] of [[0, 0.082], [0.5, 0.078], [1, 0.072]]) st.push({ c: top.clone().lerp(ank.clone().setY(ank.y + 0.02), t), u: new THREE.Vector3(1, 0, 0), v: new THREE.Vector3(0, 0, 1), w: r * b * fem, h: r * b * fem, d: r * b * fem, i: [0, 1], k: t < 0.9 ? [1, 0] : [0.6, 0.4] });
      loft(ch, st, ['calf_' + s, 'foot_' + s], bm);
      if (kind === 'iron') { const g = new THREE.Group(), p = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * b, 0.07 * b, knee.distanceTo(ank) * 0.62, 12, 1, true, -Math.PI * 0.45, Math.PI * 0.9), toon(plate, { side: THREE.DoubleSide })); p.castShadow = true; g.add(p);
        const kn = new THREE.Mesh(new THREE.SphereGeometry(0.05 * b, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), toon(plate)); kn.rotation.x = Math.PI / 2; kn.position.set(0, knee.distanceTo(ank) * 0.33, 0.04); g.add(kn);
        ch.attach('calf_' + s, g, { u: -knee.distanceTo(ank) * 0.45, f: 0.035 }); } }
    // the foot: heel to the turned-up toe over a white sole
    const heel = ank.clone().addScaledVector(fwd, -0.095).setY(gy), toe = ball.clone().addScaledVector(fwd, 0.115).setY(gy), foot = [], soleSt = [];
    const prof = [[0, 0.058, 0.12], [0.2, 0.066, 0.13], [0.5, 0.066, 0.085], [0.78, 0.06, 0.062], [0.93, 0.045, 0.045], [1, 0.03, 0.035]];
    for (const [t, w, h] of prof) { const c = heel.clone().lerp(toe, t); const lift = t > 0.85 ? (t - 0.85) * 0.12 : 0, i = t < 0.6 ? [0, 1] : [1, 0], k = t < 0.45 ? [1, 0] : t < 0.75 ? [0.5, 0.5] : [1, 0];
      foot.push({ c: c.clone().setY(gy + 0.022 + lift), u: side, w: w * fem, h: h * (kind === 'shoe' && t < 0.4 ? 0.75 : 1), d: 0.002, i, k });
      soleSt.push({ c: c.clone().setY(gy + 0.011 + lift * 0.6), u: side, w: (w + 0.006) * fem, h: 0.012, d: 0.011, i, k }); }
    loft(ch, foot, ['foot_' + s, 'ball_' + s], bm); loft(ch, soleSt, ['foot_' + s, 'ball_' + s], sm, 12);
  }
}
