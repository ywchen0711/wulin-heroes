// A map, built from its data (data/maps/*.js): the ground, the road, the cliffs round the edge, scattered rocks and
// trees, the town with its inn, the camps and graveyards of each zone, the packs of enemies waiting there, the boss's
// lair and the exits. Also the walking grid (1 m cells) with A* paths, and what has been seen for the automap.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GRAD } from './rig/rig.js?v=35';

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// smooth value noise
export function noise2(seed) {
  const R = rng(seed), P = new Float32Array(512); for (let i = 0; i < 512; i++) P[i] = R();
  const h = (x, y) => P[((x * 73856093) ^ (y * 19349663)) & 511];
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v; };
}
const toon = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD, ...o });
// a geometry painted one colour (so several can be merged into one instanced mesh)
function painted(g, c) { g = g.toNonIndexed(); const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };

// ---------------------------------------------------------------- the things scattered on a map
// each: a geometry (merged, vertex-coloured), how big a footprint it blocks (cells radius, 0 = none), size range
export const PROPS = {
  rock: { r: 0.6, size: [0.6, 1.3], geo: () => painted(at(new THREE.DodecahedronGeometry(0.6, 0).scale(1, 0.6, 0.9), 0, 0.25, 0), 0x8a7a64) },
  boulder: { r: 1.8, size: [1.2, 2], geo: () => mergeGeometries([painted(at(new THREE.DodecahedronGeometry(1.4, 0).scale(1.1, 0.75, 1), 0, 0.7, 0), 0x7a6a56), painted(at(new THREE.DodecahedronGeometry(0.8, 0), 0.9, 0.4, 0.5), 0x8a7a64)]) },
  deadtree: { r: 0.5, size: [0.8, 1.4], geo: () => { const p = [painted(at(new THREE.CylinderGeometry(0.12, 0.22, 2.6, 6), 0, 1.3, 0), 0x5a4030)];
    for (let i = 0; i < 4; i++) p.push(painted(at(new THREE.CylinderGeometry(0.04, 0.09, 1.3, 5), Math.cos(i * 1.7) * 0.45, 2.2 + i * 0.12, Math.sin(i * 1.7) * 0.45, Math.sin(i) * 0.4, i * 1.7, 0.7 * (i % 2 ? 1 : -1)), 0x5a4030));
    for (let i = 0; i < 5; i++) p.push(painted(at(new THREE.IcosahedronGeometry(0.42, 0), Math.cos(i * 1.3) * 0.8, 2.7 + (i % 3) * 0.25, Math.sin(i * 1.3) * 0.8), i % 2 ? 0xc8a038 : 0xb08a2a));
    return mergeGeometries(p); } },
  shrub: { r: 0, size: [0.5, 1], geo: () => mergeGeometries([0, 1, 2].map((i) => painted(at(new THREE.IcosahedronGeometry(0.3, 0), Math.cos(i * 2.1) * 0.25, 0.2, Math.sin(i * 2.1) * 0.25), i ? 0x8a8a4a : 0x7a7a3a))) },
  bones: { r: 0, size: [0.7, 1.1], geo: () => mergeGeometries([painted(at(new THREE.SphereGeometry(0.16, 6, 5), 0, 0.12, 0), 0xe8e0cc), painted(at(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 4), 0.25, 0.04, 0.1, 0, 0, Math.PI / 2), 0xe0d8c4), painted(at(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 4), -0.2, 0.04, -0.1, 0, 1, Math.PI / 2), 0xe0d8c4)]) },
  stele: { r: 0.6, size: [0.9, 1.2], geo: () => mergeGeometries([painted(at(new THREE.BoxGeometry(0.8, 1.8, 0.25), 0, 1.0, 0), 0x8a8478), painted(at(new THREE.BoxGeometry(1.0, 0.25, 0.5), 0, 0.12, 0), 0x6a6458), painted(at(new THREE.BoxGeometry(0.9, 0.15, 0.32), 0, 1.98, 0), 0x6a6458)]) },
  ruin: { r: 0, wall: [4, 1], size: [1, 1], geo: () => mergeGeometries([painted(at(new THREE.BoxGeometry(4, 1.6, 0.8), 0, 0.8, 0), 0xa08a68), painted(at(new THREE.BoxGeometry(1.4, 0.8, 0.8), -1.2, 2.0, 0), 0x9a8462)]) },
  tent: { r: 1.6, size: [1, 1.2], geo: () => mergeGeometries([painted(at(new THREE.ConeGeometry(1.9, 2.4, 6), 0, 1.2, 0), 0x8a5a3a), painted(at(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 4), 0, 1.45, 0), 0x4a3020)]) },
  crate: { r: 0.6, size: [0.8, 1.1], geo: () => mergeGeometries([painted(at(new THREE.BoxGeometry(0.9, 0.9, 0.9), 0, 0.45, 0), 0x8a6a40), painted(at(new THREE.BoxGeometry(0.95, 0.1, 0.95), 0, 0.9, 0), 0x6a4a28)]) },
  grave: { r: 0.8, size: [0.9, 1.2], geo: () => mergeGeometries([painted(at(new THREE.SphereGeometry(0.9, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1.4), 0, 0, 0), 0x8a7050), painted(at(new THREE.BoxGeometry(0.5, 0.8, 0.12), 0, 0.5, -1.0), 0x7a7468)]) },
  pine: { r: 0.6, size: [0.9, 1.5], geo: () => mergeGeometries([painted(at(new THREE.CylinderGeometry(0.12, 0.18, 1.6, 6), 0, 0.8, 0), 0x4a3424), painted(at(new THREE.ConeGeometry(1.2, 1.8, 7), 0, 2.0, 0), 0x2e5a3a), painted(at(new THREE.ConeGeometry(0.9, 1.5, 7), 0, 2.8, 0), 0x386a42), painted(at(new THREE.ConeGeometry(0.55, 1.1, 7), 0, 3.5, 0), 0x42784a)]) },
  stalag: { r: 0.5, size: [0.7, 1.6], geo: () => mergeGeometries([painted(at(new THREE.ConeGeometry(0.45, 2.2, 6), 0, 1.1, 0), 0x5a5048), painted(at(new THREE.ConeGeometry(0.25, 1.2, 5), 0.4, 0.6, 0.2), 0x6a6058)]) },
  coffin: { r: 0.8, size: [0.9, 1.1], geo: () => mergeGeometries([painted(at(new THREE.BoxGeometry(0.9, 0.6, 2), 0, 0.3, 0), 0x3a2418), painted(at(new THREE.BoxGeometry(1, 0.12, 2.1), 0, 0.66, 0), 0x2a1810)]) },
  urn: { r: 0.4, size: [0.7, 1], geo: () => mergeGeometries([painted(at(new THREE.SphereGeometry(0.35, 8, 6).scale(1, 1.2, 1), 0, 0.42, 0), 0x6a5a48), painted(at(new THREE.CylinderGeometry(0.18, 0.22, 0.2, 8), 0, 0.85, 0), 0x5a4a38)]) },
  shroom: { r: 0, size: [0.6, 1.2], glow: true, geo: () => mergeGeometries([0, 1, 2].map((i) => painted(at(new THREE.SphereGeometry(0.14, 6, 5, 0, Math.PI * 2, 0, Math.PI / 2), Math.cos(i * 2.1) * 0.22, 0.14 + i * 0.05, Math.sin(i * 2.1) * 0.22), 0x60e0c0))) },
  cliff: { r: 2.4, size: [1.6, 2.6], geo: () => mergeGeometries([painted(at(new THREE.DodecahedronGeometry(2, 0).scale(1, 1.4, 1), 0, 1.4, 0), 0x6a5844), painted(at(new THREE.DodecahedronGeometry(1.4, 0).scale(1, 1.2, 1), 1.2, 0.8, 0.8), 0x7a6650)]) },
};
export const PROP_MAT = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: GRAD });
export const GLOW_MAT = new THREE.MeshBasicMaterial({ vertexColors: true });

export class World {
  constructor(scene, def) { this.scene = scene; this.def = def; this.group = new THREE.Group(); scene.add(this.group); }
  build() {
    if (this.def.style === 'cave' || this.def.style === 'tomb') return this.buildInterior();
    const D = this.def, [W, H] = D.size, R = rng(D.seed); this.W = W; this.H = H; this.R = R;
    this.block = new Uint8Array(W * H); this.seen = new Uint8Array(W * H); this.inTown = new Uint8Array(W * H);
    const N = noise2(D.seed), N2 = noise2(D.seed + 7);
    // the road: each cell's distance to it
    this.roadD = new Float32Array(W * H).fill(1e9);
    const segD = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz; let t = l ? ((px - a[0]) * dx + (pz - a[1]) * dz) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz); };
    const roads = [D.road, ...(D.branches || [])];   // the main road and the side roads (to caves and the like)
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { let d = 1e9; for (const rd of roads) for (let i = 0; i + 1 < rd.length; i++) d = Math.min(d, segD(x + 0.5, z + 0.5, rd[i], rd[i + 1])); this.roadD[z * W + x] = d; }
    const T = D.town || { at: D.start, radius: 0 };   // (a battle map has no town: its start is kept clear instead)
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (Math.hypot(x + 0.5 - T.at[0], z + 0.5 - T.at[1]) < T.radius) this.inTown[z * W + x] = 1;
    // the ground: noise-mixed colours, the road worn into it, the edge darker
    const geo = new THREE.PlaneGeometry(W, H, W, H); geo.rotateX(-Math.PI / 2); geo.translate(W / 2, 0, H / 2);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), C = D.ground.colors.map((c) => new THREE.Color(c)), road = new THREE.Color(D.ground.road), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), n = N(x * D.ground.noise, z * D.ground.noise), m = N2(x * 0.3, z * 0.3);
      const k = Math.min(C.length - 1.001, n * C.length); tmp.copy(C[Math.floor(k)]).lerp(C[Math.ceil(k) % C.length], k % 1);
      tmp.multiplyScalar(0.92 + m * 0.16);
      const ri = Math.min(W - 1, Math.floor(x)) + Math.min(H - 1, Math.floor(z)) * W, rd = this.roadD[ri] ?? 1e9;
      if (rd < D.roadWidth) tmp.lerp(road, Math.min(1, (D.roadWidth - rd) / 1.5) * 0.85);
      const edge = Math.min(x, z, W - x, H - z); if (edge < 10) tmp.multiplyScalar(0.6 + edge * 0.04);
      pos.setY(i, (m - 0.5) * 0.12 * Math.min(1, edge / 6));
      tmp.toArray(cols, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); ground.receiveShadow = true; this.group.add(ground); this.ground = ground;
    // cliffs all round: the edge cells blocked, big rocks along them
    const inst = {}; const put = (kind, x, z, s, ry) => (inst[kind] = inst[kind] || []).push([x, z, s, ry]);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const e = Math.min(x, z, W - 1 - x, H - 1 - z); if (e < 4 + N(x * 0.15, z * 0.15) * 4) this.block[z * W + x] = 1; }
    for (const e of D.exits || []) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) this.block[Math.floor(e.at[1] + dz) * W + Math.floor(e.at[0] + dx)] = 0;   // (an exit is always reachable)
    for (let i = 0; i < (W + H) * 2 / 2.6; i++) {
      const t = i * 2.6; let x, z; if (t < W) { x = t; z = 1.5; } else if (t < W + H) { x = W - 1.5; z = t - W; } else if (t < 2 * W + H) { x = t - W - H; z = H - 1.5; } else { x = 1.5; z = t - 2 * W - H; }
      put('cliff', x + (R() - 0.5) * 2, z + (R() - 0.5) * 2, 1 + R() * 0.8, R() * 6);
      put('cliff', x + (R() - 0.5) * 6 * (x < 5 ? 1 : x > W - 5 ? -1 : 0) + (x < 5 ? 3 : x > W - 5 ? -3 : 0), z + (z < 5 ? 3 : z > H - 5 ? -3 : 0), 0.7 + R() * 0.5, R() * 6);
    }
    // what may go where: not on the road, not in town, not in the lair, not on what is already there
    const B = D.boss; const free = (x, z, r = 1) => {
      if (x < 6 || z < 6 || x > W - 6 || z > H - 6) return false;
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const i = Math.floor(z + dz) * W + Math.floor(x + dx); if (this.block[i] || this.inTown[i] || this.roadD[i] < D.roadWidth + 0.5) return false; }
      if (B && Math.hypot(x - B.at[0], z - B.at[1]) < B.clear) return false;
      for (const e of D.exits || []) if (Math.hypot(x - e.at[0], z - e.at[1]) < 5) return false;
      return true;
    };
    const blockAround = (x, z, r) => { for (let dz = -Math.ceil(r); dz <= Math.ceil(r); dz++) for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) if (dx * dx + dz * dz <= r * r + 0.5) { const i = Math.floor(z + dz) * W + Math.floor(x + dx); if (i >= 0 && i < W * H) this.block[i] = 1; } };
    const scatter = (kind, count, ok = () => true) => {
      const P = PROPS[kind];
      for (let n = 0, tries = 0; n < count && tries < count * 20; tries++) {
        const x = 6 + R() * (W - 12), z = 6 + R() * (H - 12); if (!ok(x, z) || !free(x, z, Math.ceil(P.r))) continue;
        const s = P.size[0] + R() * (P.size[1] - P.size[0]), ry = P.wall ? (R() < 0.5 ? 0 : Math.PI / 2) : R() * 6.28;
        put(kind, x, z, s, ry); n++;
        if (P.wall) { const [a, b] = P.wall; for (let t = -a / 2; t <= a / 2; t += 0.5) for (let u = -b / 2; u <= b / 2; u += 0.5) { const wx = x + (ry ? u : t), wz = z + (ry ? t : u); this.block[Math.floor(wz) * W + Math.floor(wx)] = 1; } }
        else if (P.r) blockAround(x, z, P.r * s);
      }
    };
    // the zones' own things first (camps, graves), then the wild everywhere
    for (const Z of D.zones) for (const [kind, dens] of Object.entries(Z.props || {})) scatter(kind, Math.round(dens * Math.PI * Z.radius * Z.radius / 100), (x, z) => Math.hypot(x - Z.at[0], z - Z.at[1]) < Z.radius);
    for (const [kind, dens] of Object.entries(D.props)) scatter(kind, Math.round(dens * W * H / 100));
    if (D.town) this.town(inst, put); this.lair(); this.portals();
    // the instanced meshes
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const [kind, list] of Object.entries(inst)) {
      const im = new THREE.InstancedMesh(PROPS[kind].geo(), PROPS[kind].glow ? GLOW_MAT : PROP_MAT, list.length); im.castShadow = !['shrub', 'bones', 'shroom'].includes(kind); im.receiveShadow = true;
      list.forEach(([x, z, s, ry], i) => { e.set(0, ry, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s * (kind === 'rock' ? 0.8 + (i % 3) * 0.2 : 1), s)); im.setMatrixAt(i, m4); });
      this.group.add(im);
    }
    // the packs: in each zone, at free places away from the town
    this.packs = [];
    for (const Z of D.zones) for (let p = 0, tries = 0; p < Z.packs && tries < 300; tries++) {
      const a = R() * 6.28, r = Math.sqrt(R()) * Z.radius, x = Z.at[0] + Math.cos(a) * r, z = Z.at[1] + Math.sin(a) * r;
      if (!this.walk(x, z) || Math.hypot(x - T.at[0], z - T.at[1]) < T.radius + 10 || this.packs.some((k) => Math.hypot(k.x - x, k.z - z) < 7)) continue;
      const n = Z.size[0] + Math.floor(R() * (Z.size[1] - Z.size[0] + 1));
      this.packs.push({ x, z, level: Z.level, zone: Z.name, members: Array.from({ length: n }, () => Z.enemies[Math.floor(R() * Z.enemies.length)]), champion: R() < (D.champions || 0) ? 1 : 0 }); p++;
    }
    if (B) this.packs.push({ x: B.at[0], z: B.at[1], level: B.level, zone: '巢穴', members: [B.kind, ...B.guards], boss: true });
    this.zones = D.zones;
    // chests: one or two in each zone, one by the boss
    this.chests = [];
    for (const Z of D.zones) for (let k = 0, tries = 0; k < (Z.chests ?? 1) && tries < 200; tries++) { const a = R() * 6.28, r = Math.sqrt(R()) * Z.radius, x = Z.at[0] + Math.cos(a) * r, z = Z.at[1] + Math.sin(a) * r; if (free(x, z, 1)) { this.chest(x, z, 1, Z.level); k++; } }
    if (B) this.chest(B.at[0] + 3, B.at[1] - 3, 2, B.level);
    return this;
  }
  // ---------------------------------------------------------------- a cave or a tomb: walls all round, dark, torchlit
  buildInterior() {
    const D = this.def, [W, H] = D.size, R = rng(D.seed); this.W = W; this.H = H; this.R = R;
    this.block = new Uint8Array(W * H).fill(1); this.seen = new Uint8Array(W * H); this.inTown = new Uint8Array(W * H); this.roadD = new Float32Array(W * H).fill(1e9);
    const floor = new Uint8Array(W * H), idx = (x, z) => z * W + x, edge = (x, z) => x < 3 || z < 3 || x >= W - 3 || z >= H - 3;
    if (D.style === 'cave') { // cellular automata: noise settling into caverns
      let g = new Uint8Array(W * H); for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) g[idx(x, z)] = edge(x, z) || R() < 0.45 ? 1 : 0;
      for (let it = 0; it < 5; it++) { const n = new Uint8Array(W * H); for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { if (edge(x, z)) { n[idx(x, z)] = 1; continue; } let c = 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) c += g[idx(x + dx, z + dz)]; n[idx(x, z)] = c >= 5 ? 1 : 0; } g = n; }
      for (let i = 0; i < W * H; i++) floor[i] = g[i] ? 0 : 1;
    } else { // a tomb: halls joined by passages
      const rooms = [];
      for (let t = 0; t < 400 && rooms.length < (D.rooms || 12); t++) { const w = 8 + Math.floor(R() * 8), h = 8 + Math.floor(R() * 8), x = 4 + Math.floor(R() * (W - w - 8)), z = 4 + Math.floor(R() * (H - h - 8));
        if (rooms.some((r) => x < r.x + r.w + 4 && x + w + 4 > r.x && z < r.z + r.h + 4 && z + h + 4 > r.z)) continue; rooms.push({ x, z, w, h, cx: x + (w >> 1), cz: z + (h >> 1) }); }
      rooms.sort((a, b) => a.cx - b.cx); this.rooms = rooms;
      const carve = (x0, z0, x1, z1) => { for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (!edge(x, z)) floor[idx(x, z)] = 1; };
      for (const r of rooms) carve(r.x, r.z, r.x + r.w - 1, r.z + r.h - 1);
      for (let i = 1; i < rooms.length; i++) { const a = rooms[i - 1], b = rooms[i]; carve(a.cx - 1, a.cz - 1, b.cx + 1, a.cz + 1); carve(b.cx - 1, a.cz - 1, b.cx + 1, b.cz + 1); }
      for (let k = 0; k < 3; k++) { const a = rooms[Math.floor(R() * rooms.length)], b = rooms[Math.floor(R() * rooms.length)]; carve(a.cx - 1, a.cz - 1, b.cx + 1, a.cz + 1); carve(b.cx - 1, a.cz - 1, b.cx + 1, b.cz + 1); }
    }
    // keep the largest open region; the entrance at its west end, the boss as far as can be walked
    const reg = new Int32Array(W * H).fill(-1); let best = -1, bestN = 0;
    for (let i = 0; i < W * H; i++) if (floor[i] && reg[i] < 0) { const q = [i]; reg[i] = i; let n = 0; while (q.length) { const c = q.pop(); n++; const x = c % W, z = (c / W) | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = idx(x + dx, z + dz); if (floor[j] && reg[j] < 0) { reg[j] = i; q.push(j); } } } if (n > bestN) { bestN = n; best = i; } }
    for (let i = 0; i < W * H; i++) this.block[i] = reg[i] === best ? 0 : 1;
    let ent = -1; for (let x = 0; x < W && ent < 0; x++) { let bz = -1, bd = 1e9; for (let z = 0; z < H; z++) if (!this.block[idx(x, z)] && Math.abs(z - H / 2) < bd) { bd = Math.abs(z - H / 2); bz = z; } if (bz >= 0) ent = idx(x, bz); }
    const dist = new Int32Array(W * H).fill(-1), q = [ent]; dist[ent] = 0; let far = ent;
    for (let k = 0; k < q.length; k++) { const c = q[k], x = c % W, z = (c / W) | 0; if (dist[c] > dist[far]) far = c; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = idx(x + dx, z + dz); if (!this.block[j] && dist[j] < 0) { dist[j] = dist[c] + 1; q.push(j); } } }
    this.entrance = { x: (ent % W) + 0.5, z: ((ent / W) | 0) + 0.5 }; this.bossAt = { x: (far % W) + 0.5, z: ((far / W) | 0) + 0.5 }; const maxD = dist[far];
    const clearAt = (cx, cz, r) => { for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const x = Math.floor(cx + dx), z = Math.floor(cz + dz); if (dx * dx + dz * dz <= r * r && !edge(x, z)) this.block[idx(x, z)] = 0; } };
    clearAt(this.bossAt.x, this.bossAt.z, 5); clearAt(this.entrance.x, this.entrance.z, 2);
    // the floor and the walls (only those facing open ground), lit by torches and glowing things
    const C = D.ground.colors.map((c) => new THREE.Color(c)), N = noise2(D.seed), geo = new THREE.PlaneGeometry(W, H, W / 2, H / 2); geo.rotateX(-Math.PI / 2); geo.translate(W / 2, 0, H / 2);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const n = N(pos.getX(i) * 0.08, pos.getZ(i) * 0.08), k = Math.min(C.length - 1.001, n * C.length); tmp.copy(C[Math.floor(k)]).lerp(C[Math.ceil(k) % C.length], k % 1).toArray(cols, i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); const gm = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); gm.receiveShadow = true; this.group.add(gm);
    const walls = []; for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) { if (!this.block[idx(x, z)]) continue; let n = false; for (let dz = -1; dz <= 1 && !n; dz++) for (let dx = -1; dx <= 1; dx++) if (!this.block[idx(x + dx, z + dz)]) { n = true; break; } if (n) walls.push([x, z]); }
    const tomb = D.style === 'tomb', wg = tomb ? new THREE.BoxGeometry(1, 1.8, 1) : new THREE.DodecahedronGeometry(0.7, 0);   // (low walls: the camera looks over them)
    const wm = new THREE.InstancedMesh(wg, new THREE.MeshLambertMaterial({ color: 0xffffff }), walls.length), m4 = new THREE.Matrix4(), wc = new THREE.Color(D.wall || (tomb ? 0x7a7068 : 0x6a5a4a)), qq = new THREE.Quaternion(), ee = new THREE.Euler();
    walls.forEach(([x, z], i) => { const h = tomb ? 1 : 1.3 + R() * 1.1; ee.set(R() * 0.5, R() * 6.28, R() * 0.5); qq.setFromEuler(ee);
      m4.compose(new THREE.Vector3(x + 0.5 + (tomb ? 0 : (R() - 0.5) * 0.3), tomb ? 0.9 : h * 0.4, z + 0.5 + (tomb ? 0 : (R() - 0.5) * 0.3)), tomb ? new THREE.Quaternion() : qq, new THREE.Vector3(tomb ? 1 : 1.15, tomb ? 1 : h * 0.7, tomb ? 1 : 1.15)); wm.setMatrixAt(i, m4);
      wm.setColorAt(i, tmp.copy(wc).multiplyScalar(0.75 + R() * 0.45)); });
    wm.castShadow = true; wm.receiveShadow = true; this.group.add(wm);
    const inst = {}; const put = (kind, x, z, s, ry) => (inst[kind] = inst[kind] || []).push([x, z, s, ry]);
    const freeCell = (x, z, r = 1) => { for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (this.block[idx(Math.floor(x + dx), Math.floor(z + dz))]) return false; return Math.hypot(x - this.entrance.x, z - this.entrance.z) > 6 && Math.hypot(x - this.bossAt.x, z - this.bossAt.z) > 7; };
    for (const [kind, dens] of Object.entries(D.props || {})) for (let n = 0, t = 0, want = Math.round(dens * bestN / 100); n < want && t < want * 20; t++) { const x = 3 + R() * (W - 6), z = 3 + R() * (H - 6); if (!freeCell(x, z, Math.ceil(PROPS[kind].r) || 0)) continue;
      put(kind, x, z, PROPS[kind].size[0] + R() * (PROPS[kind].size[1] - PROPS[kind].size[0]), R() * 6.28); n++; if (PROPS[kind].r) this.block[idx(Math.floor(x), Math.floor(z))] = 1; }
    for (const [kind, list] of Object.entries(inst)) { const im = new THREE.InstancedMesh(PROPS[kind].geo(), PROPS[kind].glow ? GLOW_MAT : PROP_MAT, list.length); im.castShadow = !PROPS[kind].glow; list.forEach(([x, z, s2, ry], i) => { ee.set(0, ry, 0); qq.setFromEuler(ee); m4.compose(new THREE.Vector3(x, 0, z), qq, new THREE.Vector3(s2, s2, s2)); im.setMatrixAt(i, m4); }); this.group.add(im); }
    // torches on walls (a few real lights), more in a tomb
    const torchCells = walls.filter(() => R() < (tomb ? 0.03 : 0.012)).slice(0, tomb ? 14 : 8);
    for (const [x, z] of torchCells) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 6), new THREE.MeshBasicMaterial({ color: D.torch || 0xff8030 })); f.position.set(x + 0.5, 1.6, z + 0.5); this.group.add(f); const l = new THREE.PointLight(D.torch || 0xff8030, 5, 12, 1.4); l.position.set(x + 0.5, 2.3, z + 0.5); this.group.add(l); }
    // the packs, by how far in they are; the boss and his guards at the end
    this.packs = []; this.zones = [{ name: D.name, at: [this.entrance.x, this.entrance.z], radius: 9999, level: D.level }];
    for (const Bd of D.bands) for (let p = 0, t = 0; p < Bd.packs && t < 400; t++) {
      const c = Math.floor(R() * W * H); if (this.block[c] || dist[c] < 0) continue; const f = dist[c] / maxD; if (f < Bd.at[0] || f > Bd.at[1]) continue;
      const x = (c % W) + 0.5, z = ((c / W) | 0) + 0.5; if (!freeCell(x, z, 1) || this.packs.some((k) => Math.hypot(k.x - x, k.z - z) < 6)) continue;
      const n = Bd.size[0] + Math.floor(R() * (Bd.size[1] - Bd.size[0] + 1)); this.packs.push({ x, z, level: Bd.level, zone: D.name, members: Array.from({ length: n }, () => Bd.enemies[Math.floor(R() * Bd.enemies.length)]), champion: R() < (D.champions || 0.2) ? 1 : 0 }); p++;
    }
    if (D.boss) this.packs.push({ x: this.bossAt.x, z: this.bossAt.z, level: D.boss.level, zone: '深處', members: [D.boss.kind, ...D.boss.guards], boss: true });
    this.def = { ...D, boss: D.boss && { ...D.boss, at: [this.bossAt.x, this.bossAt.z], clear: 5 } };
    // chests in the far half, the boss's beside him
    this.chests = [];
    for (let k = 0, t = 0; k < (D.chests || 4) && t < 600; t++) { const c = Math.floor(R() * W * H); if (this.block[c] || dist[c] < maxD * 0.3) continue; const x = (c % W) + 0.5, z = ((c / W) | 0) + 0.5; if (!freeCell(x, z, 1)) continue; this.chest(x, z, 1, D.level); k++; }
    if (D.boss) { const a = R() * 6.28; this.chest(this.bossAt.x + Math.cos(a) * 3, this.bossAt.z + Math.sin(a) * 3, 2, D.boss.level); }
    // the way out, at the entrance
    let ins = ent; for (const c of q) if (dist[c] === 4) { ins = c; break; }   // a spot a few steps in, where one arrives
    this.def.exits = (D.exits || []).map((e) => e.at === 'entrance' ? { ...e, at: [this.entrance.x - 0.2, this.entrance.z], back: [(ins % W) + 0.5, ((ins / W) | 0) + 0.5] } : e);
    this.portals();
    return this;
  }
  // a treasure chest (tier 2: a boss's), blocking its cell; opened by main
  chest(x, z, tier, level) {
    const g = new THREE.Group(), wood = toon(tier === 2 ? 0x7a2a1a : 0x6a4424), trim = toon(tier === 2 ? 0xe8c040 : 0xa08850);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1, 0.55, 0.65), wood); box.position.y = 0.28; box.castShadow = true; g.add(box);
    const lid = new THREE.Group(), lm = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1, 10, 1, false, 0, Math.PI), wood); lm.rotation.z = Math.PI / 2; lm.rotation.y = Math.PI / 2; lid.add(lm); lid.position.set(0, 0.55, -0.32); lm.position.z = 0.32; g.add(lid);
    for (const xx of [-0.38, 0.38]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.6, 0.7), trim); b.position.set(xx, 0.3, 0); g.add(b); }
    if (tier === 2) { const l = new THREE.PointLight(0xffd060, 3, 6); l.position.y = 1.2; g.add(l); }
    g.position.set(x, 0, z); g.rotation.y = this.R() * 6.28; this.group.add(g); this.block[Math.floor(z) * this.W + Math.floor(x)] = 1;
    this.chests.push({ x, z, tier, level, obj: g, lid, opened: false, chest: true });
  }
  // the town: the inn (a walled building with a tiled roof and its sign), lanterns, a well, barrels; the NPCs are added by main
  town(inst, put) {
    const T = this.def.town, [cx, cz] = T.at, g = this.group, W = this.W;
    const inn = new THREE.Group(); inn.position.set(cx - 3, 0, cz - 9);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(11, 3.4, 6), toon(0xc8a878)); wall.position.y = 1.7; wall.castShadow = wall.receiveShadow = true; inn.add(wall);
    for (const x of [-5.3, 5.3]) for (const z of [-2.9, 2.9]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 0.45), toon(0x6a2a1a)); p.position.set(x, 1.8, z); inn.add(p); }
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 7.6, 2.6, 4, 1), toon(0x4a3a3a)); roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.62); roof.position.y = 4.6; roof.castShadow = true; inn.add(roof);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(9, 0.3, 0.5), toon(0x3a2a2a)); ridge.position.y = 5.8; inn.add(ridge);
    const door = new THREE.Mesh(new THREE.BoxGeometry(2, 2.4, 0.1), toon(0x5a2a14)); door.position.set(0, 1.2, 3.02); inn.add(door);
    const c = document.createElement('canvas'); c.width = 256; c.height = 72; const x = c.getContext('2d'); x.fillStyle = '#2a1408'; x.fillRect(0, 0, 256, 72); x.strokeStyle = '#c9a45a'; x.lineWidth = 4; x.strokeRect(4, 4, 248, 64);
    x.fillStyle = '#e8c870'; x.font = '900 46px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(T.sign || '龍門客棧', 128, 38);
    const st = new THREE.CanvasTexture(c); st.colorSpace = THREE.SRGBColorSpace; const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1), new THREE.MeshBasicMaterial({ map: st })); sign.position.set(0, 3.0, 3.06); inn.add(sign);
    g.add(inn);
    for (let z = -3; z <= 3; z++) for (let xx = -6; xx <= 6; xx++) this.block[Math.floor(cz - 9 + z) * W + Math.floor(cx - 3 + xx)] = 1;
    // lanterns round the yard, each a little light
    const lantern = (lx, lz) => { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 6), toon(0x3a2418)); pole.position.set(lx, 1.3, lz); g.add(pole);
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff5030 })); l.scale.y = 1.25; l.position.set(lx, 2.6, lz); g.add(l); this.block[Math.floor(lz) * W + Math.floor(lx)] = 1; };
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + 0.4; lantern(cx + Math.cos(a) * (T.radius - 2), cz + Math.sin(a) * (T.radius - 2)); }
    const light = new THREE.PointLight(0xff9050, 6, 22, 1.2); light.position.set(cx, 4, cz); g.add(light);
    // a well, barrels, a cart
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, 0.9, 12), toon(0x8a8478)); well.position.set(cx + 4, 0.45, cz + 1); well.castShadow = true; g.add(well);
    for (let z = -1; z <= 1; z++) for (let xx = -1; xx <= 1; xx++) this.block[Math.floor(cz + 1 + z) * W + Math.floor(cx + 4 + xx)] = 1;
    for (let i = 0; i < 5; i++) put('crate', cx - 9 + (i % 3) * 1.1, cz - 4 + Math.floor(i / 3) * 1.1, 0.9, i);
    for (let i = 0; i < 5; i++) { const bx = cx - 9 + (i % 3) * 1.1, bz = cz - 4 + Math.floor(i / 3) * 1.1; this.block[Math.floor(bz) * W + Math.floor(bx)] = 1; }
  }
  // the boss's lair: a ring of standing stones, skulls, a dark fire
  lair() {
    const B = this.def.boss; if (!B) return; const [x, z] = B.at, g = this.group;
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; const s = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.4 + (i % 3) * 0.6, 0.7), toon(0x5a5048)); s.position.set(x + Math.cos(a) * 9.5, 1.7, z + Math.sin(a) * 9.5); s.rotation.y = -a; s.castShadow = true; g.add(s);
      this.block[Math.floor(s.position.z) * this.W + Math.floor(s.position.x)] = 1; }
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.6, 7), new THREE.MeshBasicMaterial({ color: 0xff4a20, transparent: true, opacity: 0.85 })); fire.position.set(x, 0.8, z - 4); g.add(fire); this.fire = fire;
    const light = new THREE.PointLight(0xff4a20, 8, 18, 1.2); light.position.set(x, 2.5, z - 4); g.add(light);
  }
  portals() {
    this.exits = [];
    for (const e of this.def.exits || []) {
      const g = new THREE.Group(); g.position.set(e.at[0], 0, e.at[1]); let spin = null;
      if (e.kind === 'cave') { // a dark mouth in a heap of rocks
        for (let i = 0; i < 7; i++) { const a = Math.PI * (i / 6), r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + (i % 3) * 0.25, 0), toon(0x6a5a48)); r.position.set(Math.cos(a) * 2, Math.sin(a) * 2.2, -0.6); r.castShadow = true; g.add(r); }
        const hole = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x050302, side: THREE.DoubleSide })); hole.position.set(0, 0, -0.55); g.add(hole);
        g.rotation.y = e.face || 0;
      } else if (e.kind === 'tomb') { // a stone gate with a dark door
        const st = toon(0x8a8478); for (const x of [-1.6, 1.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.4, 0.7), st); p.position.set(x, 1.7, 0); p.castShadow = true; g.add(p); }
        const top = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.6, 1.1), st); top.position.y = 3.6; g.add(top); const door = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.2), new THREE.MeshBasicMaterial({ color: 0x050302 })); door.position.set(0, 1.6, -0.1); g.add(door);
        g.rotation.y = e.face || 0;
      } else if (e.kind === 'out') { // inside, the way out: a shaft of daylight
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 5, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); beam.position.y = 3; g.add(beam);
        const pl = new THREE.PointLight(0xfff0c0, 6, 12); pl.position.y = 3; g.add(pl);
      } else {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.14, 8, 30), new THREE.MeshBasicMaterial({ color: 0x6ab0ff })); ring.position.y = 1.6; ring.rotation.y = Math.PI / 2; g.add(ring); spin = ring;
        const disc = new THREE.Mesh(new THREE.CircleGeometry(1.3, 30), new THREE.MeshBasicMaterial({ color: 0x2a5aa0, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); disc.position.y = 1.6; disc.rotation.y = Math.PI / 2; g.add(disc);
        const pl = new THREE.PointLight(0x6ab0ff, 4, 10); pl.position.y = 1.6; g.add(pl);
      }
      this.group.add(g); this.exits.push({ ...e, obj: g, spin, x: e.at[0], z: e.at[1] });
    }
  }
  // ---------------------------------------------------------------- walking
  walk(x, z) { const cx = Math.floor(x), cz = Math.floor(z); return cx >= 0 && cz >= 0 && cx < this.W && cz < this.H && !this.block[cz * this.W + cx]; }
  // move a body of radius r by (dx, dz), sliding along what blocks it
  slide(p, dx, dz, r = 0.35) {
    const ok = (x, z) => this.walk(x - r, z - r) && this.walk(x + r, z - r) && this.walk(x - r, z + r) && this.walk(x + r, z + r);
    if (ok(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; return true; }
    if (ok(p.x + dx, p.z)) { p.x += dx; return true; }
    if (ok(p.x, p.z + dz)) { p.z += dz; return true; }
    return false;
  }
  // can one see (walk) straight from a to b
  clear(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d * 2); for (let i = 1; i < n; i++) { const t = i / n; if (!this.walk(ax + (bx - ax) * t, az + (bz - az) * t)) return false; } return true; }
  // A* on the grid (eight ways, no corner cutting), the path smoothed to the corners that matter
  path(ax, az, bx, bz, max = 1e9) {
    const W = this.W, H = this.H, s = Math.floor(az) * W + Math.floor(ax); let g = Math.floor(bz) * W + Math.floor(bx);
    if (this.clear(ax, az, bx, bz)) return [{ x: bx, z: bz }];
    if (this.block[g]) { // aim at the nearest open cell to the goal
      let best = -1, bd = 1e9; for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const i = g + dz * W + dx; if (i > 0 && i < W * H && !this.block[i] && dx * dx + dz * dz < bd) { bd = dx * dx + dz * dz; best = i; } }
      if (best < 0) return null; g = best; }
    const gx = g % W, gz = (g / W) | 0, cost = new Float32Array(W * H).fill(Infinity), from = new Int32Array(W * H).fill(-1), closed = new Uint8Array(W * H), heap = [[0, s]]; cost[s] = 0;
    const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    let n = 0, found = false;
    while (heap.length && n++ < max) {
      const [, i] = pop(); if (closed[i]) { n--; continue; } closed[i] = 1; if (i === g) { found = true; break; }   // (each cell expanded once)
      const x = i % W, z = (i / W) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue; const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
        const j = nz * W + nx; if (this.block[j]) continue; if (dx && dz && (this.block[z * W + nx] || this.block[nz * W + x])) continue;
        const c = cost[i] + (dx && dz ? 1.414 : 1); if (c < cost[j]) { cost[j] = c; from[j] = i; push(c + Math.hypot(nx - gx, nz - gz) * 1.8, j); }   // (weighted: far fewer cells searched; the smoothing below straightens it)
      }
    }
    if (!found) return null;
    const pts = []; for (let i = g; i !== s && i >= 0; i = from[i]) pts.push({ x: (i % W) + 0.5, z: ((i / W) | 0) + 0.5 }); pts.reverse();
    if (pts.length) { pts[pts.length - 1] = this.walk(bx, bz) ? { x: bx, z: bz } : pts[pts.length - 1]; }
    // keep only the corners: skip ahead while the way is clear
    const out = []; let cx = ax, cz = az, k = 0;
    while (k < pts.length) { let j = pts.length - 1; while (j > k && !this.clear(cx, cz, pts[j].x, pts[j].z)) j--; out.push(pts[j]); cx = pts[j].x; cz = pts[j].z; k = j + 1; }
    return out;
  }
  reveal(x, z, r = 14) {
    if (this.def.style === 'cave' || this.def.style === 'tomb') r = Math.min(r, 10); const W = this.W; for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dz * dz <= r * r) { const cx = Math.floor(x + dx), cz = Math.floor(z + dz); if (cx >= 0 && cz >= 0 && cx < W && cz < this.H) this.seen[cz * W + cx] = 1; } }
  dispose() { this.scene.remove(this.group); this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
}
