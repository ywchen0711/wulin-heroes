// What makes one person not look like the next: a build (lean, stocky, burly, old and bent, young), a face of its own
// (width, length, size: not everyone is handsome), hair of any style and colour with or without a beard, skin, clothes
// dyed slot by slot in colours that go together, and the small things people wear - a bamboo hat, a headband, a
// topknot, a scholar's cap, a mask, an eye patch, a cape, a sash, a gourd, a bundle, prayer beads, a hairpin.
// Every part is placed by where it goes on the body (rig.js attach), so it fits any build.
import * as THREE from 'three';
import { GRAD } from './rig.js?v=84';
import { robe, sleeves, bracers, collar, waistband, kasaya, costume } from './hanfu.js?v=58';

const toon = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD, ...o });
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };
const curve = (pts, r, m) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 12, r, 6), m);
const hsl = (h, s, l) => new THREE.Color().setHSL(h, s, l);

// ---------------------------------------------------------------- the things people wear (each a function of a colour)
export const GEAR = {
  // 髮帶: a band round the head, its two long ends falling down the back
  ribbon: (c) => { const g = new THREE.Group(), m = toon(c || 0xe8e4dc, { side: THREE.DoubleSide, emissive: new THREE.Color(c || 0xe8e4dc).multiplyScalar(0.35) }); const b = mesh(new THREE.TorusGeometry(0.106, 0.011, 6, 22), m); b.rotation.x = Math.PI / 2; g.add(b);
    for (const s of [-1, 1]) { const geo = new THREE.PlaneGeometry(0.04, 0.46, 1, 8), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) - 0.23; p.setY(i, y); p.setZ(i, -Math.pow(Math.max(0, -y), 1.3) * 0.3 - 0.02); p.setX(i, p.getX(i) + s * (-y) * 0.06); } geo.computeVertexNormals();
      const t = mesh(geo, m); t.position.set(0.026 * s, 0.0, -0.142); g.add(t); }
    const knot = mesh(new THREE.SphereGeometry(0.018, 8, 6), m); knot.position.set(0, 0, -0.118); g.add(knot); return g; },   // (tied behind, the ends outside the hair)
  // 抹額: a band low across the brow, a jade at its middle
  moe: (c) => { const g = new THREE.Group(), m = toon(c || 0x2a2a3a); const b = mesh(new THREE.TorusGeometry(0.111, 0.014, 6, 22), m); b.rotation.x = Math.PI / 2 + 0.12; g.add(b);
    const j = mesh(new THREE.SphereGeometry(0.018, 10, 8), toon(0x6ac8a0, { emissive: 0x0a3020 })); j.scale.set(1.3, 0.9, 0.6); j.position.set(0, -0.022, 0.112); g.add(j); return g; },
  // 玉冠: a small crown of white jade on the topknot, a long pin through it
  jadecrown: (c) => { const g = new THREE.Group(), m = toon(c || 0xe8ecdc); const b = mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.055, 12), m); g.add(b); const r = mesh(new THREE.TorusGeometry(0.04, 0.007, 4, 14), toon(0xc8a050)); r.rotation.x = Math.PI / 2; r.position.y = 0.024; g.add(r);
    const pin = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.19, 5), toon(0xd8c070)); pin.rotation.z = Math.PI / 2; pin.position.y = 0.005; g.add(pin); for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.01, 6, 5), toon(0x6ac8a0)); e.position.set(0.095 * s, 0.005, 0); g.add(e); } return g; },
  // 道冠: a lotus crown, its petals round a small cylinder, a pin through
  daoguan: (c) => { const g = new THREE.Group(), m = toon(c || 0xb89a5a); const b = mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.05, 10), m); g.add(b);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, p = mesh(new THREE.SphereGeometry(0.03, 8, 6), m); p.scale.set(0.6, 1.2, 0.35); p.position.set(Math.cos(a) * 0.034, 0.02, Math.sin(a) * 0.034); p.rotation.y = -a; p.rotation.z = 0.25; g.add(p); }
    const pin = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 5), toon(0x3a2a1a)); pin.rotation.x = Math.PI / 2; g.add(pin); return g; },
  // 綸巾: a soft cloth cap, two ties hanging at the back
  lunjin: (c) => { const g = new THREE.Group(), m = toon(c || 0x2a3448, { side: THREE.DoubleSide }); const cap = mesh(new THREE.SphereGeometry(0.114, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m); cap.scale.set(1, 0.85, 1.05); g.add(cap);
    const k = mesh(new THREE.BoxGeometry(0.1, 0.05, 0.08), m); k.position.set(0, 0.095, -0.02); g.add(k);
    for (const s of [-1, 1]) { const geo = new THREE.PlaneGeometry(0.045, 0.26, 1, 5), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) - 0.13; p.setY(i, y); p.setZ(i, -Math.pow(Math.max(0, -y), 1.5) * 0.2); } geo.computeVertexNormals(); const t = mesh(geo, m); t.position.set(0.03 * s, 0.0, -0.11); g.add(t); } return g; },
  // 帷帽: a bamboo hat with a gauze veil hung round it, open at the front
  weimao: (c) => { const g = GEAR.douli(c || 0x3a3028); const v = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.36, 24, 1, true, Math.PI * 0.3, Math.PI * 1.4), new THREE.MeshToonMaterial({ color: 0xe8e8f0, gradientMap: GRAD, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));
    v.position.y = -0.17; g.add(v); return g; },
  // 皮帽: a round fur cap with a thick rolled brim
  fur: (c) => { const g = new THREE.Group(); const cap = mesh(new THREE.SphereGeometry(0.115, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(c || 0x5a4030)); cap.scale.y = 0.95; g.add(cap);
    const brim = mesh(new THREE.TorusGeometry(0.112, 0.03, 6, 22), toon(0x8a7458)); brim.rotation.x = Math.PI / 2; g.add(brim); return g; },
  douli: (c) => { const g = new THREE.Group(), m = toon(c || 0xc8a868); const cone = mesh(new THREE.ConeGeometry(0.21, 0.1, 18, 1, true), m); cone.material.side = THREE.DoubleSide; cone.position.y = 0.06; g.add(cone); const tip = mesh(new THREE.SphereGeometry(0.02, 6, 5), m); tip.position.y = 0.1; g.add(tip); return g; },
  headband: (c) => { const g = new THREE.Group(), m = toon(c); const b = mesh(new THREE.TorusGeometry(0.105, 0.016, 6, 20), m); b.rotation.x = Math.PI / 2; g.add(b);
    for (const s of [-1, 1]) { const t = curve([[0.02 * s, 0, -0.1], [0.05 * s, -0.06, -0.15], [0.07 * s, -0.16, -0.17]], 0.012, m); g.add(t); } return g; },
  topknot: (c) => { const g = new THREE.Group(); const k = mesh(new THREE.SphereGeometry(0.05, 10, 8), toon(c || 0x1a1410)); k.scale.y = 1.1; g.add(k); const pin = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 5), toon(0xd8c070)); pin.rotation.z = Math.PI / 2; pin.position.y = 0.01; g.add(pin); return g; },
  crown: (c) => { const g = new THREE.Group(), m = toon(c || 0xd0a840); const b = mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.06, 10), m); g.add(b); const pin = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.15, 5), m); pin.rotation.x = Math.PI / 2; g.add(pin); return g; },
  scholar: (c) => { const g = new THREE.Group(), m = toon(c || 0x202028); const cap = mesh(new THREE.BoxGeometry(0.2, 0.09, 0.21), m); cap.position.y = 0.02; g.add(cap);
    for (const s of [-1, 1]) { const w = mesh(new THREE.BoxGeometry(0.16, 0.012, 0.035), m); w.position.set(0.14 * s, 0.0, -0.09); w.rotation.z = 0.2 * s; g.add(w); } return g; },
  mask: (c) => { const m = mesh(new THREE.CylinderGeometry(0.105, 0.1, 0.08, 14, 1, true, -1.3, 2.6), toon(c || 0x202020, { side: THREE.DoubleSide })); return m; },
  eyepatch: () => { const g = new THREE.Group(), m = toon(0x101010); const p = mesh(new THREE.CircleGeometry(0.022, 10), m); p.position.z = 0.002; g.add(p);
    const s = mesh(new THREE.TorusGeometry(0.105, 0.004, 4, 24, Math.PI * 1.2), m); s.rotation.set(Math.PI / 2, 0, -0.3); s.position.set(0, 0, -0.1); g.add(s); return g; },
  mustache: (c) => { const g = new THREE.Group(), m = toon(c); for (const s of [-1, 1]) g.add(curve([[0, 0, 0], [0.025 * s, -0.004, -0.004], [0.05 * s, -0.025, -0.012]], 0.007, m)); return g; },
  goatee: (c) => { const m = toon(c), g = new THREE.Group(); const b = mesh(new THREE.ConeGeometry(0.022, 0.08, 6), m); b.rotation.x = Math.PI; b.position.y = -0.04; g.add(b); return g; },
  longbeard: (c) => { const m = toon(c), g = new THREE.Group(); const b = mesh(new THREE.ConeGeometry(0.05, 0.2, 8), m); b.rotation.x = Math.PI + 0.25; b.position.set(0, -0.1, 0.02); b.scale.z = 0.5; g.add(b); return g; },
  cape: (c) => { const sh = new THREE.Shape(); sh.moveTo(-0.16, 0); sh.lineTo(0.16, 0); sh.quadraticCurveTo(0.22, -0.35, 0.24, -0.7); sh.lineTo(0.08, -0.66); sh.lineTo(0, -0.72); sh.lineTo(-0.08, -0.66); sh.lineTo(-0.24, -0.7); sh.quadraticCurveTo(-0.22, -0.35, -0.16, 0); const geo = new THREE.ShapeGeometry(sh, 6);
    const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.pow(Math.max(0, -p.getY(i)), 1.3) * 0.22 - p.getX(i) * p.getX(i) * 1.2); geo.computeVertexNormals();
    const g = new THREE.Group(), m = mesh(geo, toon(c, { side: THREE.DoubleSide })); m.rotation.x = -0.4; g.add(m); return g; },   // (tipped forward: the upper back leans, the cape should hang straight)
  sash: (c) => { const g = new THREE.Group(), m = toon(c); const b = mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 22), m); b.rotation.x = Math.PI / 2; b.scale.set(1, 0.8, 1); g.add(b);
    const k = curve([[0.08, 0, 0.13], [0.1, -0.1, 0.15], [0.09, -0.22, 0.14]], 0.018, m); g.add(k); return g; },
  gourd: () => { const g = new THREE.Group(), m = toon(0xc89040); const a = mesh(new THREE.SphereGeometry(0.07, 10, 8), m); g.add(a); const b = mesh(new THREE.SphereGeometry(0.045, 10, 8), m); b.position.y = 0.1; g.add(b);
    const cord = mesh(new THREE.TorusGeometry(0.03, 0.006, 4, 10), toon(0xa02020)); cord.position.y = 0.06; cord.rotation.x = Math.PI / 2; g.add(cord); return g; },
  bundle: (c) => { const b = mesh(new THREE.SphereGeometry(0.16, 10, 8), toon(c || 0x6a5a40)); b.scale.set(1.2, 0.9, 0.6); return b; },
  beads: () => { const g = new THREE.Group(), m = toon(0x5a2a14); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, s = mesh(new THREE.SphereGeometry(i === 9 ? 0.024 : 0.016, 6, 5), m); s.position.set(Math.cos(a) * 0.12, -Math.max(0, Math.sin(a)) * 0.12, Math.sin(a) * 0.1); g.add(s); } return g; },
  hairpin: (c) => { const g = new THREE.Group(); const pin = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.16, 5), toon(0xd8c070)); pin.rotation.z = 1.2; g.add(pin); const f = mesh(new THREE.SphereGeometry(0.025, 8, 6), toon(c || 0xe04060)); f.position.set(-0.06, 0.03, 0); g.add(f); return g; },
  futou: (c) => { const g = new THREE.Group(), m = toon(c || 0x14141a); const cap = mesh(new THREE.SphereGeometry(0.11, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m); cap.scale.set(1, 0.9, 1.05); g.add(cap);
    const top = mesh(new THREE.BoxGeometry(0.1, 0.08, 0.09), m); top.position.set(0, 0.08, -0.02); g.add(top); for (const s of [-1, 1]) { const w = mesh(new THREE.BoxGeometry(0.3, 0.008, 0.035), m); w.position.set(0.19 * s, 0.05, -0.07); g.add(w); } return g; },   // (幞頭: an official's black cap, its two long wings)
  helmet: (c) => { const g = new THREE.Group(), m = toon(c || 0x8a8e96); const dome = mesh(new THREE.SphereGeometry(0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m); dome.scale.y = 1.05; g.add(dome);
    const brim = mesh(new THREE.TorusGeometry(0.125, 0.012, 4, 22), toon(0xc8a050)); brim.rotation.x = Math.PI / 2; g.add(brim);
    const guard = mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.1, 18, 1, true, Math.PI * 0.35, Math.PI * 1.3), toon(c || 0x8a8e96, { side: THREE.DoubleSide })); guard.position.y = -0.05; g.add(guard);
    const spike = mesh(new THREE.ConeGeometry(0.012, 0.1, 6), toon(0xc8a050)); spike.position.y = 0.17; g.add(spike);
    const plume = mesh(new THREE.ConeGeometry(0.035, 0.12, 8), toon(0xb02020)); plume.position.y = 0.13; plume.rotation.x = Math.PI; g.add(plume); return g; },   // (鐵盔: a steel helmet, a gilt brim, a red plume)
  pendant: (c) => { const g = new THREE.Group(); const cord = mesh(new THREE.TorusGeometry(0.075, 0.004, 3, 18, Math.PI), toon(0xa02020)); cord.rotation.z = Math.PI; g.add(cord);
    const j = mesh(new THREE.TorusGeometry(0.022, 0.009, 6, 14), toon(c || 0x6ac8a0)); j.position.y = -0.085; g.add(j); return g; },
  hairtail: (c) => { const sh = new THREE.Shape(); sh.moveTo(-0.075, 0); sh.lineTo(0.075, 0); sh.quadraticCurveTo(0.08, -0.25, 0.04, -0.46); sh.lineTo(0, -0.5); sh.lineTo(-0.04, -0.46); sh.quadraticCurveTo(-0.08, -0.25, -0.075, 0);
    const geo = new THREE.ShapeGeometry(sh, 8), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.pow(-p.getY(i), 1.4) * 0.35 - p.getX(i) * p.getX(i) * 2.5); geo.computeVertexNormals();
    const g = new THREE.Group(), m = mesh(geo, toon(c || 0x141010, { side: THREE.DoubleSide })); g.add(m); return g; },   // (long hair falling down the back)
  scar: () => { const s = mesh(new THREE.BoxGeometry(0.006, 0.07, 0.004), toon(0x8a3a30)); s.rotation.z = 0.5; return s; },
};
// where each sits: [bone, place]
const AT = {
  douli: ['Head', { u: 0.2, f: 0.01 }], weimao: ['Head', { u: 0.2, f: 0.01 }], ribbon: ['Head', { u: 0.12, f: -0.005 }], moe: ['Head', { u: 0.135, f: 0.0 }], jadecrown: ['Head', { u: 0.235, f: -0.02 }], daoguan: ['Head', { u: 0.235, f: -0.02 }], lunjin: ['Head', { u: 0.14, f: -0.01 }], fur: ['Head', { u: 0.14, f: -0.01 }], hairtail: ['Head', { u: 0.09, f: -0.1 }], futou: ['Head', { u: 0.15, f: -0.01 }], helmet: ['Head', { u: 0.14, f: -0.01 }], pendant: ['neck_01', { u: -0.03, f: 0.1 }], headband: ['Head', { u: 0.13, f: 0.0 }], topknot: ['Head', { u: 0.23, f: -0.02 }], crown: ['Head', { u: 0.24, f: -0.02 }], scholar: ['Head', { u: 0.2, f: -0.01 }],
  mask: ['Head', { u: 0.02, f: 0.0 }], eyepatch: ['Head', { u: 0.1, f: 0.105, r: 0.035 }], mustache: ['Head', { u: 0.035, f: 0.115 }], goatee: ['Head', { u: -0.01, f: 0.105 }], longbeard: ['Head', { u: 0.0, f: 0.09 }],
  cape: ['spine_03', { u: 0.12, f: -0.15 }], sash: ['pelvis', { u: 0.08, f: 0.0 }], gourd: ['pelvis', { u: -0.02, f: 0.04, r: -0.2 }], bundle: ['spine_03', { u: 0.0, f: -0.2 }],
  beads: ['neck_01', { u: -0.02, f: 0.03 }], hairpin: ['Head', { u: 0.2, f: -0.08 }], scar: ['Head', { u: 0.07, f: 0.11, r: -0.05 }],
};

// ---------------------------------------------------------------- builds, hair, skin, colours
const BUILDS = {
  average: () => ({}),
  lean: (R) => ({ height: 1.02 + R() * 0.06, build: 0.72 + R() * 0.15, shoulders: 0.94, arms: 1.03, faceL: 1.05 + R() * 0.08 }),
  stocky: (R) => ({ height: 0.88 + R() * 0.06, build: 1.3 + R() * 0.3, shoulders: 1.08, legs: 0.92, faceW: 1.08 + R() * 0.1, head: 1.04 }),
  burly: (R) => ({ height: 1.08 + R() * 0.08, build: 1.5 + R() * 0.35, shoulders: 1.2 + R() * 0.12, arms: 1.06, faceW: 1.12 + R() * 0.1, head: 0.96 }),
  old: (R) => ({ height: 0.93 + R() * 0.05, build: 0.8 + R() * 0.15, hunch: 0.25 + R() * 0.2, faceL: 1.04 }),
  youth: (R) => ({ height: 0.9 + R() * 0.05, build: 0.82 + R() * 0.1, head: 1.06 + R() * 0.04, shoulders: 0.95 }),
};
const SKINS = ['#f2d0b0', '#e8bc98', '#d8a880', '#c89470', '#b47c58', '#946044'];
const HAIR_M = ['Hair_Long', 'Hair_Long', 'Hair_SimpleParted', 'Hair_SimpleParted', 'Hair_Buzzed'], HAIR_F = ['Hair_Long', 'Hair_Buns', 'Hair_SimpleParted', 'Hair_BuzzedFemale'];
const HAIR_DYES = { black: [2, 0, 1], brown: [1, 0.07, 0.45], auburn: [1, 0.03, 0.65], grey: [3, 0.6, 1], white: [3, 0, 1] };
export const HAIR_RGB = { black: 0x141010, brown: 0x4a3020, auburn: 0x5a2416, grey: 0x8a8884, white: 0xe0dcd4 };
// a colour scheme: the top in the main hue, the trousers darker or a neighbour, sleeves one or the other, now and then black
function scheme(R, hues, dark) {
  const h = hues[Math.floor(R() * hues.length)], alt = (h + (R() < 0.5 ? 0.5 : 0.08 * (R() < 0.5 ? -1 : 1)) + 1) % 1, sat = 0.45 + R() * 0.5;
  const top = dark || R() < 0.12 ? [2, 0, 1] : R() < 0.08 ? [3, 0.2 + R() * 0.5, 1] : [1, h, sat];
  const legs = R() < 0.35 ? [2, 0, 1] : R() < 0.5 ? [1, alt, sat * 0.7] : [1, h, sat * 0.6];
  return { body: top, legs, arms: R() < 0.5 ? top : legs, head: R() < 0.5 ? top : [1, alt, sat], feet: R() < 0.7 ? [2, 0, 1] : [1, 0.08, 0.4], acc: [1, h, sat * 0.8] };
}
// accessories by kind of person: which may come, how likely
const HATS = ['douli', 'weimao', 'headband', 'ribbon', 'moe', 'topknot', 'crown', 'jadecrown', 'daoguan', 'scholar', 'lunjin', 'futou', 'fur'];
const ROLE_GEAR = {
  bandit: [['fur', 0.25], ['headband', 0.3], ['moe', 0.15], ['mask', 0.25], ['eyepatch', 0.06], ['scar', 0.15], ['sash', 0.4], ['gourd', 0.08]],
  fighter: [['ribbon', 0.22], ['moe', 0.15], ['headband', 0.15], ['topknot', 0.4], ['douli', 0.06], ['sash', 0.5], ['cape', 0.12], ['scar', 0.08], ['bundle', 0.08]],
  monk: [['beads', 0.9], ['sash', 0.5]],
  scholar: [['lunjin', 0.35], ['scholar', 0.3], ['futou', 0.3], ['sash', 0.4]],
  hero: [['ribbon', 0.25], ['jadecrown', 0.22], ['crown', 0.2], ['topknot', 0.3], ['weimao', 0.05], ['douli', 0.05], ['daoguan', 0.06], ['cape', 0.4], ['sash', 0.6], ['gourd', 0.12], ['scar', 0.06]],
  townsfolk: [['douli', 0.12], ['lunjin', 0.12], ['headband', 0.15], ['fur', 0.06], ['sash', 0.3], ['bundle', 0.1], ['gourd', 0.1]],
};

// a whole person: o.looks (outfit lists and hues, as in enemies.js), o.weapon, o.role, o.sex is the Character's, o.seed
// makes them the same every time (a hero always looks like himself)
export async function dressAny(ch, o = {}, weaponDef) {
  const R = o.seed != null ? seeded(o.seed) : Math.random, pick = (a) => a[Math.floor(R() * a.length)], L = o.looks || {}, female = ch.sex === 'female', pre = female ? 'Female_' : 'Male_';
  ch.clearProps();
  // clothes (some in the garments' other colourways: a cream-and-brown ranger, a darker peasant)
  const alt = { ...(R() < 0.4 ? { MI_Ranger: 'T_Ranger_3_BaseColor' } : {}), ...(R() < 0.4 ? { MI_Peasant: 'T_Peasant_2_BaseColor' } : {}) };
  for (const slot of ['head', 'body', 'acc', 'arms', 'legs', 'feet']) {
    let f = L[slot] ? pick(L[slot]) : slot === 'head' || slot === 'acc' ? null : pick(slot === 'body' ? ['Peasant_Body', 'Ranger_Body'] : slot === 'legs' ? ['Peasant_Legs', 'Ranger_Legs'] : slot === 'arms' ? ['Peasant_Arms', 'Ranger_Arms', null] : ['Peasant_Feet', 'Ranger_Feet_Boots']);
    if (f && female) f = f.replace('Ranger_Feet_Boots', 'Ranger_Feet').replace('Acc_Pauldron', 'Acc_Pauldrons'); await ch.wear(slot, f ? [pre + f] : [], alt);
  }
  const sc = scheme(R, L.hue || [0.02, 0.08, 0.1, 0.33, 0.55, 0.6, 0.66, 0.9], L.dark); for (const [k, d] of Object.entries(ch.dyes)) if (sc[k]) d.value.set(...sc[k]);
  // build and face
  const age = o.age || (R() < 0.12 ? 'old' : R() < 0.15 ? 'youth' : 'adult');
  const bk = age === 'old' ? 'old' : age === 'youth' ? 'youth' : pick(female ? ['average', 'lean', 'lean', 'stocky'] : ['average', 'lean', 'stocky', 'burly', 'burly']);
  Object.assign(ch.shape, { height: 1, head: 1, faceW: 1, faceL: 1, shoulders: 1, arms: 1, legs: 1, build: 1, hunch: 0 }, BUILDS[bk](R));
  ch.shape.faceW *= 0.9 + R() * 0.24; ch.shape.faceL *= 0.9 + R() * 0.22; ch.shape.head *= 0.94 + R() * 0.12; ch.shape.height *= 0.97 + R() * 0.06;
  if (female) { ch.shape.build = Math.min(ch.shape.build, 1.3); ch.shape.shoulders = Math.min(ch.shape.shoulders, 1.05); }
  Object.assign(ch.shape, o.shape || {});
  // hair: style, colour (grey and white with age), a beard for some men
  const hc = age === 'old' ? pick(['grey', 'white', 'white']) : R() < 0.75 ? 'black' : pick(['brown', 'auburn', 'grey']);
  const style = o.bald || (o.role === 'monk' && R() < 0.85) ? null : o.hair !== undefined ? o.hair : pick(female ? HAIR_F : HAIR_M); await ch.setHair(style); ch.hairDye.value.set(...HAIR_DYES[hc]);
  const beard = !female && !o.noBeard && (age === 'old' ? R() < 0.8 : R() < 0.4);
  if (beard) { const b = pick(['full', 'mustache', 'goatee', 'both', 'long']); if (b === 'full') await ch.addHair('Hair_Beard');
    else for (const g of b === 'both' ? ['mustache', 'goatee'] : b === 'long' ? ['mustache', 'longbeard'] : [b]) wear(ch, g, HAIR_RGB[hc]); }
  ch.setSkin(o.skin || pick(age === 'youth' || female ? SKINS.slice(0, 4) : SKINS));
  // accessories (no hat over a hood; one hat at most)
  let hat = !!(ch.worn.head && ch.worn.head.length);   // (a hood counts as a hat)
  for (const [g, p] of ROLE_GEAR[o.role || 'fighter'] || []) { if (R() > p) continue; const isHat = HATS.includes(g); if (isHat && hat) continue; if (isHat) hat = true;
    if (['topknot', 'crown', 'jadecrown', 'daoguan', 'ribbon'].includes(g) && (style === 'Hair_Buns' || !style)) continue;   // (never a topknot on a shaved head)
    wear(ch, g, g === 'cape' || g === 'sash' || g === 'headband' || g === 'mask' ? hsl(sc.acc[1], 0.5, g === 'mask' ? 0.12 : 0.35).getHex() : g === 'topknot' ? HAIR_RGB[hc] : undefined); }
  if (female && !hat && R() < 0.5) wear(ch, 'hairpin', hsl(R(), 0.7, 0.55).getHex());
  // the costume (古裝) in place of the outfit's shirt: a long gown or a short martial jacket, sleeves narrow-cuffed for
  // fighters and loose for scholars; [chance of the long gown, its length, cuffs]
  const H = { hero: [0.8, 0.86, 'mid'], fighter: [0.35, 0.68, 'arrow'], bandit: [0.15, 0.6, 'arrow'], monk: [1, 0.92, 'mid'], scholar: [1, 0.95, 'wide'], townsfolk: [0.6, 0.75, 'mid'] }[o.role || 'fighter'] || [0.5, 0.75, 'arrow'];
  const top = sc.body, cloth = top[0] === 2 ? 0x1c1a20 : top[0] === 3 ? 0xb8b4ac : hsl(top[1], top[2] * 0.6, 0.34).getHex(), trim = R() < 0.25 ? 0xc8a050 : top[0] === 2 ? 0x8a2020 : hsl((top[1] + (R() < 0.5 ? 0.5 : 0)) % 1, 0.35, 0.16).getHex();
  const long = female || R() < H[0];
  const lg = sc.legs, pants = lg[0] === 2 ? 0x1c1a20 : lg[0] === 3 ? 0xb8b4ac : hsl(lg[1], lg[2] * 0.5, 0.22).getHex();
  costume(ch, { len: long ? (female ? Math.max(0.88, H[1]) : H[1] + (R() - 0.5) * 0.1) : 0.36, color: cloth, trim, cuff: female && H[2] === 'arrow' ? 'mid' : H[2], belt: R() < 0.5 ? trim : 0x1a1a22,
    pants, boot: o.role === 'scholar' || o.role === 'townsfolk' || female && R() < 0.5 ? 'shoe' : 'boot', bootColor: R() < 0.8 ? 0x1a1816 : 0x3a2a1c });
  if (o.role === 'monk' && R() < 0.8) kasaya(ch);
  // hair worn long down the back with the topknot or the crown (bald heads are left to the monks: a topknot on a shaved head reads as a samurai)
  if (style && o.role !== 'monk' && (female ? style === 'Hair_Long' : R() < 0.75)) wear(ch, 'hairtail', HAIR_RGB[hc]);
  if (o.weapon !== undefined && weaponDef) ch.setWeapon(weaponDef(o.weapon));
  return { build: bk, age, hair: style, hc, beard };
}
export function wear(ch, g, color) { const [bone, place] = AT[g]; return ch.attach(bone, GEAR[g](color), place); }
function seeded(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------------------------------------------------------------- the hero's own look (the 紙娃娃 panel edits it)
export const LOOK_SHAPE = [['height', '身高', 0.88, 1.15], ['build', '體格', 0.7, 1.8], ['shoulders', '肩寬', 0.9, 1.3], ['head', '頭', 0.9, 1.12], ['faceW', '臉寬', 0.85, 1.2], ['faceL', '臉長', 0.85, 1.2], ['arms', '手長', 0.92, 1.1], ['legs', '腿長', 0.9, 1.1], ['hunch', '駝背', 0, 0.4]];
export const LOOK_HAIR = { male: [['Hair_SimpleParted', '分髮'], ['Hair_Buzzed', '平頭'], ['Hair_Long', '長髮'], ['Hair_Buns', '髮髻'], [null, '光頭']], female: [['Hair_Buns', '盤髻'], ['Hair_Long', '長髮'], ['Hair_SimpleParted', '分髮'], ['Hair_BuzzedFemale', '短髮'], [null, '光頭']] };
export const LOOK_HC = [['black', '黑'], ['brown', '棕'], ['auburn', '赤褐'], ['grey', '灰'], ['white', '白']];
export const LOOK_BEARD = [['none', '無'], ['mustache', '八字鬍'], ['goatee', '山羊鬍'], ['both', '鬍子'], ['long', '長鬚'], ['full', '絡腮鬍']];
export const LOOK_SKINS = SKINS;
export const LOOK_GEAR = [['hat', '頭戴', [[null, '無'], ['ribbon', '髮帶'], ['moe', '抹額'], ['topknot', '髮髻'], ['crown', '金冠'], ['jadecrown', '玉冠'], ['daoguan', '道冠'], ['headband', '頭巾'], ['lunjin', '綸巾'], ['scholar', '方巾'], ['futou', '幞頭'], ['douli', '斗笠'], ['weimao', '帷帽'], ['fur', '皮帽']]],
  ['face', '臉', [[null, '無'], ['mask', '面巾'], ['eyepatch', '眼罩'], ['scar', '刀疤']]], ['back', '背', [[null, '無'], ['cape', '披風'], ['bundle', '包袱']]],
  ['waist', '腰', [[null, '無'], ['sash', '腰帶'], ['gourd', '酒葫蘆'], ['both', '兩樣']]], ['neck', '頸', [[null, '無'], ['beads', '佛珠']]], ['pin', '髮飾', [[null, '無'], ['hairpin', '髮簪']]],
  ['robe', '袍', [[null, '無'], ['short', '短袍'], ['long', '長袍'], ['floor', '及地長袍']]], ['sleeve', '袖', [[null, '窄袖'], ['wide', '寬袖']]], ['collar', '衣領', [[null, '無'], ['cross', '交領']]],
  ['belt', '腰封', [[null, '無'], ['band', '腰封'], ['jade', '腰封玉佩'], ['kasaya', '袈裟']]], ['wrist', '護腕', [[null, '無'], ['bracer', '護腕']]]];
export const LOOK_DEFAULT = { shape: {}, hc: 'black', beard: 'none', gear: {}, hue: 0.6 };
// put the look on: shape, hair colour, beard and the things worn (after the clothes and hair are on)
export async function applyLook(ch, look, { hooded = false, covers = new Set() } = {}) {   // (covers: what the equipment already shows)
  const L = { ...LOOK_DEFAULT, ...(look || {}) }; ch.clearProps();
  Object.assign(ch.shape, { height: 1, head: 1, faceW: 1, faceL: 1, shoulders: 1, arms: 1, legs: 1, build: 1, hunch: 0 }, L.shape);
  ch.hairDye.value.set(...HAIR_DYES[L.hc]); const hc = HAIR_RGB[L.hc], cloth = (l) => hsl(L.hue, 0.55, l).getHex();
  if (ch.sex !== 'female' && L.beard !== 'none') { if (L.beard === 'full') await ch.addHair('Hair_Beard'); else for (const g of L.beard === 'both' ? ['mustache', 'goatee'] : L.beard === 'long' ? ['mustache', 'longbeard'] : [L.beard]) wear(ch, g, hc); }
  const G = L.gear || {};
  if (G.hat && !hooded && !covers.has('hat')) wear(ch, G.hat, G.hat === 'topknot' ? hc : G.hat === 'douli' || G.hat === 'crown' || G.hat === 'futou' ? undefined : cloth(0.3));
  if (G.face) wear(ch, G.face, G.face === 'mask' ? cloth(0.15) : undefined);
  if (G.back && !covers.has('back')) wear(ch, G.back, cloth(0.32));
  if (G.waist) for (const g of G.waist === 'both' ? ['sash', 'gourd'] : [G.waist]) wear(ch, g, cloth(0.35));
  if (G.neck) wear(ch, G.neck); if (G.pin && !hooded) wear(ch, G.pin, hsl((L.hue + 0.5) % 1, 0.7, 0.55).getHex());
  // the Chinese clothes, in the look's colour with a dark trim
  const trim = hsl(L.hue, 0.35, 0.15).getHex();
  if (G.robe && !covers.has('robe')) robe(ch, { len: { short: 0.5, long: 0.8, floor: 0.95 }[G.robe], color: cloth(0.34), trim, top: true });
  if (G.sleeve && !covers.has('sleeve')) sleeves(ch, { color: cloth(0.34), trim }); if (G.collar && !covers.has('collar')) collar(ch, trim);
  if (G.belt === 'kasaya') kasaya(ch); else if (G.belt && !covers.has('belt')) waistband(ch, { color: trim, jade: G.belt === 'jade' }); if (G.wrist && !covers.has('wrist')) bracers(ch);
}
// a random look (the dice on the panel)
export function randomLook(sex) {
  const R = Math.random, pick = (a) => a[Math.floor(R() * a.length)], shape = {};
  for (const [k, , lo, hi] of LOOK_SHAPE) shape[k] = k === 'hunch' ? (R() < 0.15 ? R() * 0.3 : 0) : +(lo + (hi - lo) * (0.3 + R() * 0.4 + (R() < 0.3 ? (R() - 0.5) * 0.6 : 0))).toFixed(2);
  if (sex === 'female') { shape.build = Math.min(shape.build, 1.25); shape.shoulders = Math.min(shape.shoulders, 1.05); }
  const gear = {}; for (const [k, , opts] of LOOK_GEAR) if (R() < 0.4) gear[k] = pick(opts.slice(1))[0];
  return { shape, hc: R() < 0.7 ? 'black' : pick(LOOK_HC)[0], beard: sex === 'female' ? 'none' : pick(LOOK_BEARD)[0], gear, hue: +R().toFixed(2), hair: pick(LOOK_HAIR[sex])[0], skin: pick(SKINS) };
}
