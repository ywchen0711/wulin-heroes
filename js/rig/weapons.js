// Weapons as data. Each is built in one frame - the grip at the origin, the blade (or shaft) along +y, the flat of it
// facing +z - and the hand sockets turn that frame to fit whatever hand holds it (rig.js works the grip out from the
// finger bones). A new weapon is a builder and a line in WEAPONS: which socket, which stance and attacks, and what
// it throws or shoots, if anything.
import * as THREE from 'three';
import { GRAD } from './rig.js?v=70';

const toon = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD, ...o });
const M = { steel: toon(0xd8dde4), dark: toon(0x3a3438), gold: toon(0xd4a83a), red: toon(0xb02a1e), wood: toon(0x6a4024), lacq: toon(0x5a1a14), string: toon(0xeee8d8), white: toon(0xf2ece0), green: toon(0x3a6a3a) };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const group = (...a) => { const g = new THREE.Group(); a.forEach((o) => g.add(o)); return g; };
// a flat blade from an outline (points in x, y), a little thickness
const blade = (pts, depth = 0.008) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 }); g.translate(0, 0, -depth / 2); return g; };
// materials made once per colour (a weapon's style can ask for any); emissive for the glowing ones
const MAT = {}; const mat = (c, glow = 0) => MAT[c + '|' + glow] || (MAT[c + '|' + glow] = toon(c, glow ? { emissive: new THREE.Color(c).multiplyScalar(glow) } : {}));
const tassel = (len = 0.14, c = 0xb02a1e) => { const g = group(), m = mat(c); for (let i = 0; i < 7; i++) { const t = mesh(new THREE.CylinderGeometry(0.004, 0.002, len, 3), m, Math.sin(i * 2.4) * 0.012, -len / 2, Math.cos(i * 2.4) * 0.012); t.rotation.z = Math.sin(i) * 0.12; g.add(t); } return g; };
// a guard of a given shape: a bar, swept wings, a round disc, a cloud
const guardOf = (shape, m, y, w = 1) => {
  if (shape === 'wings') { const g = group(); for (const s of [-1, 1]) { const p = mesh(new THREE.BoxGeometry(0.06 * w, 0.016, 0.028), m, 0.035 * s * w, y + 0.008, 0); p.rotation.z = 0.35 * s; g.add(p); } g.add(mesh(new THREE.BoxGeometry(0.03, 0.03, 0.032), m, 0, y, 0)); return g; }
  if (shape === 'disc') return mesh(new THREE.CylinderGeometry(0.042 * w, 0.042 * w, 0.014, 14), m, 0, y, 0);
  if (shape === 'cloud') { const g = group(mesh(new THREE.BoxGeometry(0.05, 0.02, 0.03), m, 0, y, 0)); for (const s of [-1, 1]) g.add(mesh(new THREE.TorusGeometry(0.016, 0.006, 5, 10), m, 0.04 * s * w, y + 0.005, 0)); return g; }
  return mesh(new THREE.BoxGeometry(0.1 * w, 0.022, 0.03), m, 0, y, 0);
};
const DEF = { blade: 0xd8dde4, glow: 0, len: 1, wid: 1, fit: 0xd4a83a, grip: 0x5a1a14, tassel: 0xb02a1e, tlen: 0.14, guard: 'bar', tip: 'point', pommel: 'ball', curve: 1, rings: 0, head: 'leaf', shaft: 0x6a4024, paper: 0xf2ead6, ink: 0x2a2420, motif: 'hills', word: '', rib: 0x6a4024, spikes: false };

// ---------------------------------------------------------------- the builders (each takes a style: colours, sizes, shapes)
export const build = {
  jian(o = {}) {   // the straight double-edged sword
    const s = { ...DEF, ...o }, L = 0.66 * s.len, W = 0.018 * s.wid, bm = mat(s.blade, s.glow), fm = mat(s.fit, s.glow * 0.5);
    const tip = s.tip === 'spade' ? [[W * 1.3, L - 0.02], [0, L + 0.04], [-W * 1.3, L - 0.02]] : [[W * 0.9, L], [0, L + 0.06], [-W * 0.9, L]];
    const b = mesh(blade([[-W, 0], [W, 0], ...tip.slice(0, 1), ...tip.slice(1)]), bm, 0, 0.09, 0);
    const fuller = mesh(new THREE.BoxGeometry(W * 0.5, L * 0.7, 0.0105), mat(new THREE.Color(s.blade).multiplyScalar(0.7).getHex(), s.glow), 0, 0.09 + L * 0.4, 0);
    const guard = guardOf(s.guard, fm, 0.08), grip = mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.16, 8), mat(s.grip));
    const g = group(b, fuller, guard, grip);
    if (s.pommel === 'ring') g.add(mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 12), fm, 0, -0.1, 0)); else if (s.pommel === 'ball') g.add(mesh(new THREE.SphereGeometry(0.02, 8, 6), fm, 0, -0.09, 0));
    if (s.tlen > 0) { const t = tassel(s.tlen, s.tassel); t.position.y = -0.1; g.add(t); }
    return g;
  },
  dao(o = {}) {   // the broad single-edged sabre, curving to its tip; some with rings along the back (九環刀)
    const s = { ...DEF, ...o }, L = 0.62 * s.len, c = s.curve, w = s.wid, pts = [];
    for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push([(0.016 + Math.sin(k * Math.PI * 0.9) * 0.022 * c + k * 0.01) * w, k * L]); }
    pts.push([-0.004, L + 0.04]); for (let i = 10; i >= 0; i--) { const k = i / 10; pts.push([(-0.02 + k * k * 0.012 * c) * w, k * (L - 0.02)]); }
    const bm = mat(s.blade, s.glow), fm = mat(s.fit, s.glow * 0.5), b = mesh(blade(pts, 0.007), bm, 0, 0.085, 0);
    const g = group(b, s.guard === 'bar' ? mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.016, 12), mat(0x3a3438), 0, 0.078, 0) : guardOf(s.guard, fm, 0.078), mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.15, 8), mat(s.grip)), mesh(new THREE.TorusGeometry(0.025, 0.006, 6, 14), fm, 0, -0.1, 0));
    for (let i = 0; i < s.rings; i++) { const k = 0.15 + (i / Math.max(1, s.rings - 1)) * 0.6; g.add(mesh(new THREE.TorusGeometry(0.012, 0.003, 5, 10), fm, (-0.02 + k * k * 0.012 * c) * w - 0.01, 0.085 + k * (L - 0.02), 0)); }
    if (s.tlen > 0) { const t = tassel(s.tlen, s.tassel); t.position.y = -0.12; g.add(t); }
    return g;
  },
  qiang(o = {}) {   // the spear: a long shaft held a third of the way up, a head (leaf, long, wavy, hooked), a horsehair tassel
    const s = { ...DEF, ...o }, bm = mat(s.blade, s.glow), fm = mat(s.fit, s.glow * 0.5), H = 0.24 * s.len;
    const shape = s.head === 'long' ? [[-0.016, 0], [0.016, 0], [0.022, 0.1], [0, H * 1.35], [-0.022, 0.1]]
      : s.head === 'wavy' ? [[-0.02, 0], [0.02, 0], [0.03, 0.06], [0.014, 0.11], [0.03, 0.16], [0, H * 1.2], [-0.03, 0.16], [-0.014, 0.11], [-0.03, 0.06]]
      : [[-0.02, 0], [0.02, 0], [0.032 * s.wid, 0.08], [0, H], [-0.032 * s.wid, 0.08]];
    const g = group(mesh(new THREE.CylinderGeometry(0.016, 0.018, 2.1, 8), mat(s.shaft), 0, 0.35, 0), mesh(blade(shape, 0.01), bm, 0, 1.42, 0), mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.06, 8), fm, 0, 1.4, 0));
    if (s.head === 'hook') { const h = mesh(blade([[0, 0], [0.012, 0], [0.07, 0.05], [0.06, 0.07]], 0.008), bm, 0.015, 1.45, 0); g.add(h); }
    if (s.tlen > 0) { const t = tassel(s.tlen * 1.15, s.tassel); t.position.y = 1.4; t.scale.set(2.4, 1, 2.4); g.add(t); }
    const butt = mesh(new THREE.ConeGeometry(0.02, 0.06, 8), fm, 0, -0.72, 0); butt.rotation.x = Math.PI; g.add(butt);
    return g;
  },
  gong() {   // the recurve bow, held at its middle
    const pts = []; for (let i = 0; i <= 16; i++) { const k = i / 16 * 2 - 1, y = k * 0.62; pts.push(new THREE.Vector3(0, y, 0.12 * (1 - k * k) - 0.06 * Math.pow(Math.abs(k), 6) * 2)); }
    const limb = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.013, 6), M.lacq);
    const grip = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), M.dark, 0, 0, 0.12);
    const top = pts[pts.length - 1], bot = pts[0], len = top.distanceTo(bot);
    const str = mesh(new THREE.CylinderGeometry(0.003, 0.003, len, 3), M.string, 0, 0, bot.z);
    const g = group(limb, grip, str); g.position.z = -0.12; return g;
  },
  quiver() {   // on the back: a lacquered quiver of arrows
    const q = mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.5, 10, 1, true), M.lacq);
    for (let i = 0; i < 6; i++) { const a = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.62, 4), M.wood, Math.sin(i * 1.7) * 0.03, 0.1, Math.cos(i * 1.7) * 0.03); const f = mesh(new THREE.BoxGeometry(0.03, 0.08, 0.002), M.white, 0, 0.27, 0); a.add(f); q.add(a); }
    return q;
  },
  dart(o = {}) {   // a rope-dart head (biao): a point with a silk tail
    const s = { ...DEF, ...o }, p = mesh(new THREE.ConeGeometry(0.018 * s.wid, 0.12 * s.len, 6), mat(s.blade, s.glow), 0, 0.1, 0);
    const b = mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.06, 6), mat(s.fit === DEF.fit ? 0x3a3438 : s.fit), 0, 0.01, 0);
    const t = tassel(0.1, s.tassel); t.position.y = -0.02;
    return group(p, b, t);
  },
  pouch() { const p = mesh(new THREE.BoxGeometry(0.12, 0.1, 0.05), M.wood); for (let i = 0; i < 3; i++) { const d = build.dart(); d.scale.setScalar(0.8); d.position.set(-0.03 + i * 0.03, 0.06, 0); p.add(d); } return p; },
  shan(o = {}) {   // a folding fan: painted paper over ribs - hills, bamboo or plum blossom, and maybe its name in a brush hand
    const s = { ...DEF, ...o }, hex = (n) => '#' + n.toString(16).padStart(6, '0'), c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = hex(s.paper); x.fillRect(0, 0, 256, 128); x.strokeStyle = x.fillStyle = hex(s.ink); x.lineWidth = 3;
    if (s.motif === 'bamboo') for (let i = 0; i < 4; i++) { const bx = 40 + i * 30; x.fillRect(bx, 20 + i * 8, 5, 100); for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(bx + 14, 40 + k * 22 + i * 4, 14, 4, -0.5, 0, 7); x.fill(); } }
    else if (s.motif === 'plum') { x.lineWidth = 4; x.beginPath(); x.moveTo(10, 120); x.quadraticCurveTo(80, 70, 150, 50); x.quadraticCurveTo(190, 40, 230, 20); x.stroke(); x.fillStyle = '#d0405a'; for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(40 + k * 22, 98 - k * 8 + (k % 2) * 10, 6, 0, 7); x.fill(); } }
    else { x.beginPath(); x.moveTo(20, 110); x.quadraticCurveTo(70, 30, 120, 90); x.quadraticCurveTo(170, 20, 236, 105); x.stroke(); }
    if (s.word) { x.fillStyle = hex(s.ink); x.font = 'bold 34px "LXGW WenKai TC", KaiTi, serif'; x.textAlign = 'center'; x.fillText(s.word, 175, 72); }
    x.fillStyle = '#b02a1e'; x.fillRect(214, 84, 14, 14);   // (the seal)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const paper = mesh(new THREE.RingGeometry(0.12, 0.34, 24, 1, Math.PI * 0.12, Math.PI * 0.76), toon(0xffffff, { map: t, side: THREE.DoubleSide, emissive: s.glow ? new THREE.Color(s.blade).multiplyScalar(s.glow * 0.3) : 0 }));
    const g = group(paper); for (let i = 0; i < 9; i++) { const a = Math.PI * 0.12 + i / 8 * Math.PI * 0.76, r = mesh(new THREE.BoxGeometry(0.008, 0.34, 0.004), mat(s.rib)); r.position.set(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.002); r.rotation.z = a - Math.PI / 2; g.add(r); }
    g.rotation.z = 0; return g;
  },
  knuckle(o = {}) {   // a fist weapon: steel knuckle bands round the fingers, spiked on the better ones
    const s = { ...DEF, ...o }, m = mat(s.blade, s.glow), g = group();
    for (let i = 0; i < 4; i++) { const r = mesh(new THREE.TorusGeometry(0.016, 0.006, 5, 10), m, 0, 0.06 + i * 0.002, -0.03 + i * 0.02); r.rotation.y = Math.PI / 2; g.add(r);
      if (s.spikes) g.add(mesh(new THREE.ConeGeometry(0.006, 0.025, 5), mat(s.fit), 0.0, 0.085, -0.03 + i * 0.02)); }
    g.add(mesh(new THREE.BoxGeometry(0.02, 0.014, 0.08), m, 0, 0.05, 0)); return g;
  },
  tengpai() {   // a round rattan shield
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#b08a4a'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#7a5a2a'; x.lineWidth = 5; for (let r = 18; r < 128; r += 14) { x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); }
    x.fillStyle = '#b02a1e'; x.beginPath(); x.arc(128, 128, 36, 0, 7); x.fill(); x.fillStyle = '#d4a83a'; x.font = 'bold 44px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('虎', 128, 130);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 32), [toon(0x8a6a3a), toon(0xffffff, { map: t }), toon(0x6a4a2a)]); s.rotation.x = Math.PI / 2; s.position.z = 0.06;
    return group(s);
  },
};

// ---------------------------------------------------------------- the weapons: where each piece goes, and how it is used
// stance / attacks / heavy / block: clips from the animation library; shoot: what flies (arrow, dart, wind)
export const WEAPONS = {
  none: { name: '空手', stance: 'Idle_Loop', attacks: ['Punch_Jab', 'Punch_Cross'], heavy: 'Melee_Hook', block: 'Idle_Shield_Loop', parts: [] },
  jian: { name: '劍', stance: 'Sword_Idle', attacks: ['Sword_Regular_A', 'Sword_Regular_B', 'Sword_Regular_C'], heavy: 'Sword_Heavy_Combo', block: 'Sword_Block', parts: [['hand_r', 'jian']] },
  dao: { name: '刀', stance: 'Sword_Idle', attacks: ['Sword_Regular_B', 'Sword_Regular_A'], heavy: 'Sword_Heavy_Combo', block: 'Sword_Block', parts: [['hand_r', 'dao']] },
  daopai: { name: '刀＋藤牌', stance: 'Idle_Shield_Loop', attacks: ['Sword_Regular_A', 'Sword_Regular_C'], heavy: 'Shield_Dash', block: 'Shield_OneShot', parts: [['hand_r', 'dao'], ['hand_l', 'tengpai']] },
  qiang: { name: '槍', stance: 'Sword_Idle', attacks: ['Sword_Dash', 'Melee_Hook'], heavy: 'Sword_Heavy_Combo', block: 'Sword_Block', parts: [['hand_r', 'qiang']],
    // the spear is held low and level, pointing ahead, the left hand on the shaft
    pose(B, clip) { if (clip === 'Sword_Idle') { B.upperarm_l.rotateY(-0.5); B.lowerarm_l.rotateZ(0.6); } } },
  gong: { name: '弓', stance: 'Pistol_Idle_Loop', attacks: ['Pistol_Shoot'], heavy: 'Pistol_Shoot', block: 'Roll', aim: 'Pistol_Aim_Neutral', shoot: 'arrow', parts: [['hand_r', 'gong'], ['back', 'quiver']] },
  anqi: { name: '暗器', stance: 'Idle_Loop', attacks: ['OverhandThrow'], heavy: 'OverhandThrow', block: 'Roll', shoot: 'dart', parts: [['hand_r', 'dart'], ['hip', 'pouch']] },
  fist: { name: '拳套', stance: 'Idle_Loop', attacks: ['Punch_Jab', 'Punch_Cross'], heavy: 'Melee_Hook', block: 'Idle_Shield_Loop', parts: [['hand_r', 'knuckle'], ['hand_l', 'knuckle']] },
  shan: { name: '扇', stance: 'Spell_Simple_Idle_Loop', attacks: ['Spell_Simple_Shoot'], heavy: 'Spell_Simple_Shoot', block: 'Roll', shoot: 'wind', parts: [['hand_r', 'shan']] },
};
// where a piece that is not in a hand sits: on which bone, how far up / forward / right of it (rig.js attach)
const PLACE = {
  back: { bone: 'spine_03', u: 0.05, f: -0.17, tilt: -0.45 },
  hip: { bone: 'pelvis', u: -0.02, f: 0.02, r: 0.17 },
};
// style: the weapon's own look (weaponStyle), handed to each of its pieces' builders
export function weaponDef(id, style = null) {
  const w = WEAPONS[id]; if (!w) return null;
  return { ...w, id, build: () => w.parts.map(([sock, b]) => { const o = build[b](style && b !== 'pouch' && b !== 'quiver' && b !== 'tengpai' ? style : {}); const p = PLACE[sock]; if (p && p.tilt) o.rotation.z = p.tilt; return [sock, o, p]; }) };
}
// a weapon's own look, from the item (its number, so the same weapon always looks the same; its name; its rarity)
// (deep colours: the battle's light is strong, and a toon blade's colour washes out toward white)
const NAMED = [[/赤|焰|火|焚|烈|陽/, { blade: 0xc83a10, glow: 0.6, tassel: 0xe04010 }], [/寒|冰|霜|雪/, { blade: 0x5a9ad0, glow: 0.5, tassel: 0xe8f0ff, fit: 0x8aa0b8 }],
  [/毒|碧|青|蛇/, { blade: 0x2a7a3a, glow: 0.3, tassel: 0x2a7a3a }], [/雷|紫|電|霆/, { blade: 0x6a3ac0, glow: 0.6, tassel: 0x6a3ab0 }], [/血|嗜|殘/, { blade: 0x8a1010, glow: 0.35, tassel: 0x8a0a0a }],
  [/玄|幽|鬼|冥|影|夜|暗/, { blade: 0x141218, glow: 0, tassel: 0x1a1a1a, fit: 0x3a2a4a }], [/金|龍|天|皇|帝/, { fit: 0xc89020, guard: 'cloud', tassel: 0xd8a020, blade: 0xb8a070 }], [/虎/, { fit: 0xa85a10, tassel: 0xd07010 }]];
const pick = (R, a) => a[Math.floor(R() * a.length)];
export function weaponStyle(it) {
  if (!it) return null;
  let s = (it.id || 7) * 7919 + [...String(it.base)].reduce((h, c) => h * 31 + c.charCodeAt(0), 0); const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const lvl = it.level || 1, rare = it.rarity || 0;
  const st = { blade: pick(R, [0xd8dde4, 0xd8dde4, 0xc8ccd0, 0xe4e0d4, 0xb8c0c8]), len: 0.92 + R() * 0.16 + Math.min(0.15, lvl * 0.006), wid: 0.85 + R() * 0.35,
    fit: pick(R, rare >= 2 ? [0xd4a83a, 0xe0b848, 0x6ac8a0] : [0xd4a83a, 0x9a7a4a, 0xa8acb4, 0x3a3438]), grip: pick(R, [0x5a1a14, 0x1a1a22, 0x4a3020, 0x203a5a, 0xe8e0d0]),
    tassel: pick(R, [0xb02a1e, 0xb02a1e, 0x203a7a, 0xd8a030, 0xe8e4d8, 0x1a1a1a, 0x2a6a3a]), tlen: R() < 0.2 ? 0 : 0.1 + R() * 0.1, guard: pick(R, ['bar', 'wings', 'disc', 'cloud']),
    tip: R() < 0.3 ? 'spade' : 'point', pommel: pick(R, ['ball', 'ring', 'none']), curve: 0.6 + R() * 0.8, rings: /環/.test(it.name || '') ? 9 : R() < 0.15 ? 3 + Math.floor(R() * 4) : 0,
    head: pick(R, ['leaf', 'leaf', 'long', 'wavy', 'hook']), shaft: pick(R, [0x6a4024, 0x7a2a1a, 0x1e1c22, 0x8a6a3a]), paper: pick(R, [0xf2ead6, 0xf2ead6, 0xe8d8b0, 0x2a2a30, 0xd8e4ec]),
    motif: pick(R, ['hills', 'bamboo', 'plum']), word: R() < 0.6 ? [...(it.name || '')].filter((c) => /[\u4e00-\u9fff]/.test(c)).slice(0, 2).join('') : '', rib: pick(R, [0x6a4024, 0x1e1c22, 0xd8c8a0]),
    spikes: lvl >= 6 || rare >= 2, glow: rare >= 3 ? 0.35 : 0 };
  st.ink = st.paper === 0x2a2a30 ? 0xe8d8a0 : 0x2a2420;
  const N = (NAMED.find(([re]) => re.test(it.name || '')) || [])[1]; if (N) Object.assign(st, N, { glow: Math.max(N.glow || 0, st.glow) });
  if (rare >= 3 && !N) st.blade = pick(R, [0x8ab0e0, 0xd0a050, 0x60b090]);
  return st;
}
// a thing in flight: from where to where, over how long
export function projectile(kind) {
  if (kind === 'arrow') { const a = group(mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.7, 4), M.wood), mesh(new THREE.ConeGeometry(0.014, 0.06, 4), M.steel, 0, 0.38, 0), mesh(new THREE.BoxGeometry(0.04, 0.1, 0.002), M.white, 0, -0.3, 0)); return a; }
  if (kind === 'dart') return build.dart();
  const w = mesh(new THREE.TorusGeometry(0.18, 0.04, 6, 20, Math.PI * 1.3), new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.7 })); return w;
}
