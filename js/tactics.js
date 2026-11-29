// 戰場: a turn-based tactical battle in the manner of Tactics Ogre / FFT. A grid of tiles with heights in the land's
// colours; your party on one side, the foes on the other. Units act in order of speed: move (as far as their move,
// climbing no more than their jump), then attack, use a skill of their school, or drink; striking from behind or from
// above hits harder. Every school's skills are read as tactical ones (tac()). The enemies think for themselves, and so
// does your side when auto battle is on.
import * as THREE from 'three';
import { noise2, rng } from './world.js?v=65';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BIOMES } from './data/gen.js?v=57';
import { skillDef } from './data/classes.js?v=57';
import { ENEMIES } from './data/enemies.js?v=58';
import { POTIONS, BASES } from './data/items.js?v=58';
import { makeItem, totals } from './items.js?v=58';
import { makeEnemy, makeAlly } from './actors.js?v=66';
import { dressGear } from './rig/gearlook.js?v=27';
import { WEAPONS, weaponDef, weaponStyle } from './rig/weapons.js?v=59';
import { MOVES, BASIC, skillMove, ultimate, perform } from './moves.js?v=61';

const T = 1.5, HS = 0.5;                       // a tile's width, a height step (metres)
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// ---------------------------------------------------------------- the battlefield's art (assets/battle: CC0 textures and models)
// each land: two ground textures (blended by noise across the board), a cliff texture, which models stand in the way
const LANDS = {
  desert: { top: ['sand', 'sand_rocky'], side: 'sandstone_side', block: ['rock_tall', 'boulder', 'rock_sand', 'dead_tree', 'obelisk', 'pillar_broken'], decor: ['pebble', 'grass_small'] },
  snow: { top: ['snow', 'snow_patchy'], side: 'snow_rock_side', block: ['pine_tall', 'pine_round', 'dead_tree_snow', 'rock_tall', 'rock_cluster'], decor: ['pebble'] },
  mountain: { top: ['rocky_ground', 'grass_dry'], side: 'rock_side', block: ['pine_crooked', 'pine_tall', 'boulder', 'rock_tall', 'rock_cluster', 'dead_tree'], decor: ['grass_tuft', 'pebble', 'stump', 'bush'] },
  forest: { top: ['forest_floor', 'grass'], side: 'mossy_rock_side', block: ['broadleaf', 'oak', 'pine_round', 'tree_autumn', 'bamboo', 'rock_grassy', 'log_stack'], decor: ['bush', 'mushrooms', 'grass_tuft', 'flower_red', 'stump'] },
  plain: { top: ['grass_dry', 'loess'], side: 'earth_side', block: ['oak', 'tree_autumn', 'rock_survival', 'gravestone_round', 'tent_canvas', 'jar', 'stele'], decor: ['grass_tuft', 'grass_small', 'flower_yellow', 'bush', 'stump'] },
  south: { top: ['grass_lush', 'grass'], side: 'mossy_rock_side', block: ['bamboo', 'palm', 'broadleaf_flat', 'rock_grassy', 'lantern'], decor: ['bamboo_small', 'bush_detailed', 'flower_red', 'grass_tuft'] },
  water: { top: ['grass', 'sand'], side: 'mossy_rock_side', block: ['broadleaf', 'bamboo', 'rock_grassy', 'lantern', 'oak', 'jar'], decor: ['bush_large', 'flower_yellow', 'grass_tuft', 'bamboo_small'] },
  cave: { top: ['cave_floor', 'rocky_ground'], side: 'cave_rock_side', block: ['stalagmite', 'crystal_big', 'rock_tall', 'rock_cluster', 'boulder'], decor: ['crystal_cluster', 'mushrooms', 'pebble'] },
  tomb: { top: ['flagstone', 'cobblestone'], side: 'stone_brick_side', block: ['coffin', 'gravestone_roof', 'gravestone_round', 'pillar_square', 'altar', 'pillar_broken'], decor: ['urn', 'candle_lantern', 'debris', 'fire_basket'] },
  sect: { block: ['paifang', 'lantern', 'stele', 'pillar', 'rock_grassy'] },
};
// how big things stand (metres): the tallest a kind may be, the widest it may spread
// Chinese things made here (the kits have none): a memorial archway (牌坊) with upswept eaves, a red lantern on a pole,
// a stone stele on its base, wine jars under red cloth; [height, width] like the models'
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const PROC = {
  paifang: () => { const g = new THREE.Group(), red = lam(0x8a2018), dark = lam(0x2a2420), gold = lam(0xc8a040), tile = lam(0x3a4048);
    for (const s of [-1, 1]) { g.add(box(0.16, 2.3, 0.16, red, s * 0.9, 1.15, 0)); g.add(box(0.34, 0.25, 0.34, lam(0x8a8478), s * 0.9, 0.12, 0)); }
    g.add(box(2.1, 0.14, 0.18, red, 0, 1.75, 0), box(2.0, 0.1, 0.16, red, 0, 2.05, 0), box(0.9, 0.3, 0.05, dark, 0, 1.9, 0.07), box(0.96, 0.36, 0.03, gold, 0, 1.9, 0.05));
    const roof = box(2.6, 0.12, 0.6, tile, 0, 2.38, 0); g.add(roof, box(2.2, 0.1, 0.4, tile, 0, 2.48, 0), box(0.5, 0.14, 0.14, tile, 0, 2.58, 0));
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4, 4), tile); e.position.set(s * 1.32, 2.48, 0); e.rotation.z = -s * 1.0; e.castShadow = true; g.add(e); }   // (the eaves sweeping up at the ends)
    return { g, h: 2.7, w: 2.6 }; },
  lantern: () => { const g = new THREE.Group(), wood = lam(0x4a3020); g.add(box(0.08, 1.9, 0.08, wood, 0, 0.95, 0), box(0.5, 0.06, 0.06, wood, 0.22, 1.85, 0), box(0.3, 0.12, 0.3, lam(0x7a7468), 0, 0.06, 0));
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), lam(0xc02818, { emissive: 0x601008 })); l.scale.y = 1.25; l.position.set(0.42, 1.55, 0); l.castShadow = true; g.add(l);
    for (const y of [1.33, 1.77]) g.add(box(0.14, 0.04, 0.14, lam(0xc8a040), 0.42, y, 0));
    g.add(box(0.012, 0.18, 0.012, lam(0xd8a030), 0.42, 1.22, 0)); return { g, h: 1.9, w: 0.7 }; },
  stele: () => { const g = new THREE.Group(), st = lam(0x7a766c); g.add(box(0.7, 0.22, 0.45, lam(0x6a665c), 0, 0.11, 0), box(0.55, 1.2, 0.14, st, 0, 0.82, 0));
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.14, 16, 1, false, 0, Math.PI), st); top.rotation.set(Math.PI / 2, Math.PI / 2, 0); top.position.y = 1.42; top.rotation.z = Math.PI / 2; g.add(top);
    g.add(box(0.3, 0.8, 0.02, lam(0x5a564c), 0, 0.85, 0.075)); return { g, h: 1.55, w: 0.7 }; },
  jar: () => { const g = new THREE.Group(), pts = [[0.0, 0], [0.16, 0.02], [0.24, 0.18], [0.25, 0.32], [0.18, 0.5], [0.11, 0.56], [0.12, 0.6]].map(([r, y]) => new THREE.Vector2(r, y));
    for (const [x, z, s] of [[0, 0, 1], [0.42, 0.18, 0.85], [-0.3, 0.36, 0.75]]) { const j = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), lam(0x6a3a1c)); j.position.set(x, 0, z); j.scale.setScalar(s * 1.4); j.castShadow = true; g.add(j);
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xb02018)); c.position.set(x, 0.82 * s, z); c.scale.setScalar(s); g.add(c);
      g.add(box(0.14 * s, 0.16 * s, 0.01, lam(0xe8d8a0), x, 0.45 * s, z + 0.34 * s)); }
    return { g, h: 1.0, w: 1.0 }; },
};
const SIZE = { tree: [2.8, 2.2], rock: [1.1, 1.35], grave: [0.95, 1.3], structure: [1.7, 1.3], cave: [1.5, 1.3], camp: [1.1, 1.3], bush: [0.55, 0.9], decor: [0.4, 0.7] };
const ART = { manifest: null, tex: {}, models: {} }, gltf = new GLTFLoader(), texLoader = new THREE.TextureLoader();
async function manifest() { return ART.manifest || (ART.manifest = await (await fetch('assets/battle/manifest.json')).json()); }
function tex(name) { const M = ART.manifest.textures[name]; if (!M) return null; if (ART.tex[name]) return ART.tex[name]; const t = texLoader.load('assets/battle/' + M.file); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return (ART.tex[name] = t); }
// a model, loaded once; materials made matte, and Kenney's teal palette turned to leaves, bark and stone
const RECOLOUR = { leafsGreen: 0x5f8f3e, leafsDark: 0x416b2e, leafsFall: 0xc8862c, leafsFallDark: 0x9a5a20, woodBark: 0x6e4c2c, woodBarkDark: 0x4a3220, wood: 0x8a6a42, woodDark: 0x5a4028, stone: 0x8e887c, stoneDark: 0x6a645a, grass: 0x6e9a42, dirt: 0x8a6a42, dirtDark: 0x6a5032, snow: 0xf0f4f8, cactus: 0x5a8a40 };
async function model(name) {
  const M = ART.manifest.props[name]; if (!M) return null; if (ART.models[name]) return ART.models[name];
  return (ART.models[name] = new Promise((res) => gltf.load('assets/battle/' + M.file, (g) => { g.scene.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true;
    for (const m of [o.material].flat()) { if ('metalness' in m) { m.metalness = 0; m.roughness = 0.95; } const c = RECOLOUR[m.name]; if (c != null && !m.map) m.color.setHex(c); } }); res({ scene: g.scene, M }); }, undefined, () => res(null))));
}
// a material whose texture is laid by world position (so it flows across tiles); a top one blends two by noise
function groundMat(a, b, side = false) {
  const m = new THREE.MeshLambertMaterial({ map: a }); m.userData.b = b;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.mapB = { value: b || a };
    sh.vertexShader = 'varying vec3 vWp; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp4 = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp4 = instanceMatrix * wp4;
      #endif
      vWp = (modelMatrix * wp4).xyz; vWn = normalize(mat3(modelMatrix) * objectNormal);`);
    sh.fragmentShader = 'varying vec3 vWp; varying vec3 vWn; uniform sampler2D mapB;\nfloat hn(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hn(i), hn(i + vec2(1, 0)), f.x), mix(hn(i + vec2(0, 1)), hn(i + vec2(1, 1)), f.x), f.y); }\n' +
      sh.fragmentShader.replace('#include <map_fragment>', side ? `
        vec2 uvS = abs(vWn.x) > 0.5 ? vWp.zy : vWp.xy; vec4 tc = texture2D(map, uvS * 0.42); diffuseColor *= vec4(tc.rgb, 1.0);` : `
        vec2 uvT = vWp.xz * 0.36; float k = smoothstep(0.35, 0.65, vn(vWp.xz * 0.22)); vec4 ta = texture2D(map, uvT), tb = texture2D(mapB, uvT * 0.93 + 0.37);
        diffuseColor *= vec4(mix(ta.rgb, tb.rgb, k), 1.0);`);
  };
  m.customProgramCacheKey = () => (side ? 'gs' : 'gt');
  return m;
}

const RANGED_KINDS = new Set(['anqi', 'shan', 'gong']);
const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const man = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
// a unit's item stat (a hero's from its gear, skills and buffs; an enemy's from what it wears)
const stat = (u, k) => (u.hero ? u.hero.t[k] : u.t && u.t[k]) || 0;
// 妙手空空: who can pick pockets
const STEALERS = new Set(['anqi', 'yao']);
const STEAL = { id: 'steal', name: '妙手空空', icon: '盜', kind: 'steal', range: [1, 1], melee: true, mp: 4, cd: 1 };
const STATUS_NAME = { slow: '遲緩', stun: '定身', burn: '灼燒', poison: '中毒', bleed: '流血', weaken: '虛弱', curse: '詛咒', silence: '封穴' };
// an ink outline: the body again, a little larger, inside out, in dark ink (skinned, so it moves with it)
const INK = new THREE.MeshBasicMaterial({ color: 0x160d06, side: THREE.BackSide });
INK.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  transformed += normalize(objectNormal) * 0.014;'); };
function outline(root) { const made = []; root.traverse((m) => { if (!m.isSkinnedMesh || m.userData.ink || m.userData.isInk || m.userData.noInk) return; const o = new THREE.SkinnedMesh(m.geometry, INK); o.bind(m.skeleton, m.bindMatrix); o.frustumCulled = false; o.userData.isInk = true; m.userData.ink = o; m.parent.add(o); made.push([m, o]); }); return made; }

// ---------------------------------------------------------------- a school skill, read as a tactical one
export function tac(S, lvl) {
  const mult = S.dmg ? S.dmg[0] + S.dmg[1] * (Math.max(1, lvl) - 1) : 0, base = { id: S.id, name: S.name, icon: S.icon, mp: S.mana || 0, cd: Math.ceil((S.cd || 0) / 2.5), mult, elem: S.elem, clip: S.clip, color: S.color, S, lvl };
  const tiles = (m, lo = 1) => Math.max(lo, Math.round(m / 2.4));
  switch (S.type) {
    case 'proj': return S.ring ? { ...base, kind: 'area', range: [0, 0], radius: 2, self: true } : S.count >= 3 ? { ...base, kind: 'area', range: [1, tiles(S.range || 12)], radius: 1 } : { ...base, kind: 'single', range: [1, tiles(S.range || 12)], poison: S.poison };
    case 'line': return { ...base, kind: 'line', range: [1, 1], length: Math.max(2, Math.round((S.length || 4) / 1.5)) };
    case 'aoe': return { ...base, kind: 'area', range: [0, 0], radius: Math.max(1, Math.min(3, Math.round((S.radius || 3) / 2))), self: true };
    case 'cone': return { ...base, kind: 'line', range: [1, 1], length: 2, wide: true };
    case 'rain': return { ...base, kind: 'area', range: [1, tiles(S.range || 12)], radius: Math.max(1, Math.round((S.radius || 3) / 2.2)), mult: mult * Math.min(3, (S.ticks || 4) * 0.45) };
    case 'dash': return { ...base, kind: 'dash', range: [2, Math.max(2, Math.round((S.dist || 6) / 1.8))] };
    case 'blink': return { ...base, kind: 'blink', range: [1, 4] };
    case 'buff': return { ...base, kind: 'buff', range: [0, 0], turns: Math.max(2, Math.round((S.dur || 10) / 5)) };
    case 'heal': return { ...base, kind: 'heal', range: [0, 3], heal: S.heal ? S.heal[0] + S.heal[1] * (lvl - 1) : 0.3 };
    case 'summon': return { ...base, kind: 'summon', range: [1, 2], turns: Math.max(3, Math.round((S.dur || 20) / 5)) };
    default: return null;
  }
}
// an enemy's big moves, as tactical skills
const SPECIAL = {
  charge: { id: 'charge', name: '衝鋒', kind: 'dash', range: [2, 4], mult: 1.3, mp: 0, cd: 3 },
  stomp: { id: 'stomp', name: '震地', kind: 'area', range: [0, 0], radius: 1, mult: 1.4, mp: 0, cd: 3, self: true },
  nova: { id: 'nova', name: '環射', kind: 'area', range: [0, 0], radius: 3, mult: 0.75, mp: 0, cd: 4, self: true },
  summon: { id: 'summon', name: '召喚', kind: 'summon', range: [1, 2], mp: 0, cd: 5, turns: 6 },
};

// ---------------------------------------------------------------- one side's fighter on the board
class Unit {
  constructor(B, o) { Object.assign(this, o); this.B = B; this.alive = true; this.ct = Math.random() * 40; this.cds = {}; this.status = {}; this.face = this.team === 'ally' ? Math.PI / 2 : -Math.PI / 2; }
  get hpPct() { return this.hp / this.maxHp; }
  // what it can do: the plain attack, then its skills (a hero's school skills on its bar and learned, an enemy's big moves)
  actions() {
    const out = [this.basic];
    if (this.hero && STEALERS.has(this.hero.cls)) out.push(STEAL);
    if (this.status.silence) return out;   // (封穴: no skills)
    if (this.hero) for (const id of Object.keys(this.hero.skills || {})) { const S = skillDef(this.hero.cls, id), L = this.hero.lvl(id); if (!S || !L || S.type === 'passive') continue; const t = tac(S, L); if (t) out.push(t); }
    if (this.D) for (const k of this.D.special || []) out.push({ ...SPECIAL[k], boss: this.boss });
    return out;
  }
  ready(a) { return !(this.cds[a.id] > 0) && this.mp >= (a.mp || 0); }
}

export class Battle {
  constructor(g, o) { this.g = g; this.o = o; this.speed = o.speed || 1; this.auto = !!o.auto; this.group = new THREE.Group(); g.scene.add(this.group); this.units = []; this.tweens = []; this.log = []; this.loot = []; this.over = false; this.yaw = 0.78; this.zoom = 1.25; this.camT = new THREE.Vector3(); this.ready = false; }
  // ---------------------------------------------------------------- the board
  async build() {
    const o = this.o, B = BIOMES[o.biome] || BIOMES.plain, R = rng(o.seed), N = noise2(o.seed), inside = o.style === 'cave' || o.style === 'tomb';
    const W = (this.W = o.kind === 'sect' ? 13 : 15), H = (this.H = 11); this.inside = inside;
    this.tiles = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let h = Math.round(Math.pow(N(x * 0.22, y * 0.22), 1.3) * (o.kind === 'sect' ? 2 : 4.5)); const t = { x, y, h, block: false, water: false };
      const deploy = x <= 2 || x >= W - 3; if (deploy) t.h = Math.min(t.h, 2);
      if (!deploy && R() < (inside ? 0.12 : 0.1)) t.block = true;
      this.tiles.push(t);
    }
    if (o.biome === 'water' || o.biome === 'south') for (const t of this.tiles) if (t.h === 0 && t.x > 2 && t.x < W - 3 && N(t.x * 0.4 + 9, t.y * 0.4) > 0.55) { t.water = true; t.block = false; }
    // the two sides must be able to reach each other: carve a way if not
    const path = this.reach({ x: 1, y: Math.floor(H / 2) }, { move: 99, jump: 2 }, true);
    if (!path.has(this.tile(W - 2, Math.floor(H / 2)))) { let y = Math.floor(H / 2); for (let x = 0; x < W; x++) { const t = this.tile(x, y); t.block = false; t.water = false; t.h = Math.min(t.h, 2); } }
    // tiles: boxes from the ground up, textured with the land's ground on top and its cliff on the sides
    await manifest(); const L = LANDS[inside ? o.style : o.biome] || LANDS.plain, topA = tex(L.top[0]), topB = tex(L.top[1]), side = tex(L.side);
    const geo = new THREE.BoxGeometry(T * 0.995, 1, T * 0.995); geo.translate(0, 0.5, 0);
    const mTop = groundMat(topA, topB), mSide = groundMat(side, null, true), mats = [mSide, mSide, mTop, mSide, mSide, mSide];
    const im = (this.tileMesh = new THREE.InstancedMesh(geo, mats, this.tiles.length)), m4 = new THREE.Matrix4(), c = new THREE.Color();
    this.tiles.forEach((t, i) => { m4.compose(new THREE.Vector3(...this.xz(t)), new THREE.Quaternion(), new THREE.Vector3(1, 0.3 + t.h * HS, 1)); im.setMatrixAt(i, m4);
      c.setScalar(inside ? 0.62 + t.h * 0.06 : 0.86 + t.h * 0.04 + R() * 0.05); if (t.water) c.setRGB(0.3, 0.55, 0.75); im.setColorAt(i, c); });
    im.receiveShadow = true; im.castShadow = true; this.group.add(im);
    // what stands in the way: the land's own models; small things strewn about the open tiles
    const place = async (name, t, scaleK = 1, spread = 0) => { if (PROC[name]) { const { g: obj } = PROC[name](), [x, , z] = this.xz(t); obj.position.set(x, this.top(t), z); obj.rotation.y = Math.floor(R() * 4) * Math.PI / 2 + (R() - 0.5) * 0.3; obj.scale.setScalar(0.85 + R() * 0.2); this.group.add(obj); return; }
      const got = await model(name); if (!got) return; const { scene, M } = got, [[x0, y0, z0], [x1, y1, z1]] = M.bbox, h = y1 - y0, w = Math.max(x1 - x0, z1 - z0);
      const [maxH, maxW] = SIZE[M.kind] || [1.2, 1.2], k = Math.min(maxH / h, maxW / w) * scaleK * (0.85 + R() * 0.3), obj = scene.clone(); obj.scale.setScalar(k);
      const [x, , z] = this.xz(t); obj.position.set(x + (R() - 0.5) * spread - (x0 + x1) / 2 * k, this.top(t) - y0 * k, z + (R() - 0.5) * spread - (z0 + z1) / 2 * k); obj.rotation.y = R() * 6.28; this.group.add(obj); };
    const blockers = o.kind === 'sect' ? [...LANDS.sect.block, ...L.block.slice(0, 2)] : L.block, jobs = [];
    for (const t of this.tiles) if (t.block) jobs.push(place(blockers[Math.floor(R() * blockers.length)], t));
    for (const t of this.tiles) if (!t.block && !t.water && R() < 0.35) for (let n = 0, m = 1 + Math.floor(R() * 2); n < m; n++) jobs.push(place(L.decor[Math.floor(R() * L.decor.length)], t, 1, T * 0.8));
    await Promise.all(jobs);
    // a ground plane under it all (its land's texture, darker)
    const gm = groundMat(topA, topB); gm.color.setScalar(inside ? 0.25 : 0.55);
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(W * T + 40, H * T + 40).rotateX(-Math.PI / 2), gm); gp.position.y = -0.02; gp.receiveShadow = true; this.group.add(gp);
    this.marks = {}; for (const [k, col] of [['move', 0x4a90ff], ['atk', 0xff4a3a], ['aoe', 0xffb040], ['ally', 0x60e080]]) { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(T * 0.86, T * 0.86).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.42, depthWrite: false }), this.tiles.length); m.count = 0; m.renderOrder = 2; this.group.add(m); this.marks[k] = m; }
    this.cursor = new THREE.Mesh(new THREE.RingGeometry(T * 0.38, T * 0.48, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })); this.cursor.renderOrder = 3; this.group.add(this.cursor);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe080, transparent: true, depthWrite: false })); this.ring.renderOrder = 3; this.group.add(this.ring);
    // light and air
    const g = this.g, sky = inside ? { bg: 0x050403, fog: 0x0a0806, sun: 0x8090c0, sunI: 0.5, hemi: [0x8a7a6a, 0x201810, 0.8] } : B.sky;
    g.scene.background = new THREE.Color(sky.bg); g.scene.fog = new THREE.Fog(sky.fog, 30, 70); g.sun.color.set(sky.sun); g.sun.intensity = sky.sunI; g.hemi.color.set(sky.hemi[0]); g.hemi.groundColor.set(sky.hemi[1]); g.hemi.intensity = sky.hemi[2];
    g.torch.intensity = inside ? 18 : 0; g.sun.position.set(-12, 30, 10); g.sun.target.position.set(0, 0, 0);
    Object.assign(g.sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 }); g.sun.shadow.camera.updateProjectionMatrix();
    this.rim = new THREE.DirectionalLight(0xffe8c0, inside ? 0.6 : 0.9); this.rim.position.set(14, 8, -16); this.group.add(this.rim);
    this.camT = new THREE.Vector3(0, 0, 0);
    return this;
  }
  tile(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H ? this.tiles[y * this.W + x] : null; }
  xz(t) { return [(t.x - this.W / 2 + 0.5) * T, 0, (t.y - this.H / 2 + 0.5) * T]; }
  top(t) { return 0.3 + t.h * HS; }
  pos(t) { const [x, , z] = this.xz(t); return new THREE.Vector3(x, this.top(t), z); }
  unitAt(t) { return this.units.find((u) => u.alive && u.x === t.x && u.y === t.y); }
  // tiles a unit can walk to: BFS by steps, no higher a climb than its jump, through friends but not foes
  reach(u, stats = u, ignoreUnits = false) {
    const start = this.tile(u.x, u.y), prev = new Map([[start, null]]), q = [[start, 0]];
    while (q.length) { const [t, d] = q.shift(); if (d >= stats.move) continue;
      for (const [dx, dy] of DIRS) { const n = this.tile(t.x + dx, t.y + dy); if (!n || prev.has(n) || n.block || n.water) continue; if (!stats.fly && Math.abs(n.h - t.h) > stats.jump) continue;
        const o = ignoreUnits ? null : this.unitAt(n); if (o && o.team !== u.team) continue; prev.set(n, t); q.push([n, d + 1]); } }
    return prev;
  }
  // where it may stop: anywhere it can reach but a friend's tile
  dests(u, prev) { return [...prev.keys()].filter((t) => { const o = this.unitAt(t); return !o || o === u; }); }
  pathTo(prev, t) { const p = []; for (let x = t; x; x = prev.get(x)) p.unshift(x); return p; }
  // the tiles an action can be aimed at from a tile
  targets(u, a, from) {
    const out = [];
    for (const t of this.tiles) { const d = Math.abs(t.x - from.x) + Math.abs(t.y - from.y); if (d < a.range[0] || d > a.range[1]) continue;
      if (a.kind === 'line' || a.kind === 'dash') { if (t.x !== from.x && t.y !== from.y) continue; }
      if (a.melee && Math.abs(t.h - from.h) > 2) continue; out.push(t); }
    return out;
  }
  // the tiles an action aimed at a tile affects
  area(u, a, from, at) {
    if (a.kind === 'area') { const c = a.self ? from : at; return this.tiles.filter((t) => Math.abs(t.x - c.x) + Math.abs(t.y - c.y) <= a.radius); }
    if (a.kind === 'line') { const dx = Math.sign(at.x - from.x), dy = Math.sign(at.y - from.y), out = []; for (let k = 1; k <= a.length; k++) { const t = this.tile(from.x + dx * k, from.y + dy * k); if (!t || t.block) break; out.push(t); if (a.wide) for (const s of [-1, 1]) { const w = this.tile(t.x + dy * s, t.y + dx * s); if (w) out.push(w); } } return out; }
    if (a.kind === 'dash') { const dx = Math.sign(at.x - from.x), dy = Math.sign(at.y - from.y), out = []; for (let k = 1; k <= man(from, at); k++) out.push(this.tile(from.x + dx * k, from.y + dy * k)); return out.filter(Boolean); }
    return [at];
  }
  // ---------------------------------------------------------------- the fighters
  async setup() {
    const g = this.g, o = this.o, W = this.W, H = this.H, R = rng(o.seed + 7);
    const free = (xs) => { for (let t = 0; t < 200; t++) { const x = xs[Math.floor(R() * xs.length)], y = Math.floor(R() * H), tl = this.tile(x, y); if (!tl.block && !tl.water && !this.unitAt(tl)) return tl; } return null; };
    for (const P of o.party) {
      const t = free([0, 1, 2]); if (!t) continue; P.recalc();
      const kind = P.kind; this.add(new Unit(this, { team: 'ally', hero: P, name: P.name, ch: P.ch, x: t.x, y: t.y, hp: P.maxLife, maxHp: P.maxLife, mp: P.maxMana, maxMp: P.maxMana, level: P.level,
        spd: 8 + P.dex * 0.06 + (P.t.aspd || 0) * 0.04 + (P.t.spdT || 0), move: 4 + ((P.t.move || 0) >= 15 ? 1 : 0) + (P.t.moveT || 0), jump: 2, dex: P.dex, dodge: P.dodge || 0, crit: P.crit,
        basic: { id: 'basic', name: '攻擊', kind: 'single', range: RANGED_KINDS.has(kind) ? [2, 5] : kind === 'qiang' ? [1, 2] : [1, 1], melee: !RANGED_KINDS.has(kind), mult: 1, mp: 0, cd: 0 } }));
    }
    for (const f of o.foes) {
      const t = free([W - 1, W - 2, W - 3, W - 4]); if (!t) continue;
      const e = await makeEnemy(g, f.id, f.level, { champion: f.champion || 0, boss: !!f.boss, x: 0, z: 0 }); if (e.aura) { g.scene.remove(e.aura); }
      const D = e.D, ranged = D.ai === 'ranged', rng_ = ranged ? Math.max(2, Math.min(5, Math.round((D.range || 8) / 2))) : 1;
      this.add(new Unit(this, { team: 'enemy', D, E: e, name: e.name, ch: e.ch, x: t.x, y: t.y, hp: f.giant ? f.hp : Math.round(e.maxLife), maxHp: f.giant ? f.maxHp : Math.round(e.maxLife), giant: !!f.giant, mp: 0, maxMp: 0, level: f.level, boss: e.boss, legend: e.legend, heroIdx: e.hero, champion: e.champion, xp: e.xp,
        spd: 5 + D.speed * 0.9 * (e.aspd || 1), move: Math.max(3, Math.min(6, Math.round(D.speed))), jump: D.ai === 'hopper' ? 1 : 2, fly: D.ai === 'flyer', dex: 15 + f.level, dodge: 0, crit: 5, armor: e.armor || 0, dmg: e.dmg, fire: e.fireDmg || 0, slowOnHit: e.slowOnHit,
        basic: { id: 'basic', name: '攻擊', kind: 'single', range: [ranged ? 2 : 1, rng_], melee: !ranged, mult: 1, mp: 0, cd: 0, proj: D.proj } }));
      this.arm(this.units[this.units.length - 1], f);
    }
  }
  // an enemy's gear: people carry a weapon and a piece or two; some beasts carry a thing; the great ones, treasures
  arm(u, f) {
    const D = u.D, rare = f.giant || u.legend != null, n = D.human ? 1 + (Math.random() < 0.5 ? 1 : 0) + (f.boss ? 1 : 0) + (f.champion ? 1 : 0) : rare ? 3 : (Math.random() < 0.25 ? 1 : 0) + (f.boss ? 1 : 0);
    u.gear = []; const lv = Math.max(1, u.level);
    for (let k = 0; k < n; k++) {
      const slot = k === 0 && D.human ? 'weapon' : ['body', 'head', 'arms', 'legs', 'feet', 'ring', 'amulet', 'acc'][Math.floor(Math.random() * 8)];
      const bases = Object.keys(BASES).filter((b) => BASES[b].slot === slot && BASES[b].lvl <= lv + 1 && (slot !== 'weapon' || !D.weapon || BASES[b].kind === D.weapon || (D.weapon === 'daopai' && BASES[b].kind === 'dao') || (D.weapon === 'none' && BASES[b].kind === 'fist')));
      if (!bases.length) continue; const r = Math.random();
      const rarity = rare ? (r < 0.4 ? 3 : r < 0.6 ? 4 : 2) : f.boss ? (r < 0.25 ? 3 : 2) : f.champion ? (r < 0.5 ? 2 : 1) : r < 0.12 ? 2 : r < 0.55 ? 1 : 0;
      u.gear.push(makeItem(lv, { rarity, base: bases[Math.floor(Math.random() * bases.length)] }));
    }
    if (D.human && !u.ch.isBeast) { const eq = {}; for (const it of u.gear) if (!eq[it.slot]) eq[it.slot] = it; dressGear(u.ch, eq, { enemy: true }); if (eq.weapon && D.weapon && D.weapon !== 'none') u.ch.setWeapon(weaponDef(D.weapon, weaponStyle(eq.weapon))); }   // (the armour and the weapon it carries, on it: worth stealing?)
    u.base0 = { maxHp: u.maxHp, dmg: [...u.dmg], armor: u.armor || 0, crit: u.crit, dodge: u.dodge, fire: u.fire || 0, spd: u.spd }; this.wear(u);
  }
  // what it wears added up: more life, harder blows, armour, and the gear's own properties (stat())
  wear(u) {
    const b = u.base0, t = (u.t = totals(u.gear)), ratio = u.hp / u.maxHp;
    if (!u.giant) { u.maxHp = Math.round((b.maxHp + (t.life || 0)) * (1 + (t.lifePct || 0) / 100)); u.hp = Math.max(1, Math.round(u.maxHp * ratio)); }
    const k = 1 + (t.dmgPct || 0) / 100, w = u.gear.find((i) => i.dmg); u.dmg = [b.dmg[0] * k + (w ? w.dmg[0] * 0.5 : 0), b.dmg[1] * k + (w ? w.dmg[1] * 0.5 : 0)];
    u.armor = Math.min(0.75, b.armor + (t.def || 0) / 400 + (t.dr || 0) / 100); u.crit = b.crit + (t.crit || 0); u.dodge = b.dodge + (t.dodge || 0); u.fire = b.fire + (t.fire || 0) + (t.frostDmg || 0); u.spd = b.spd + (t.spdT || 0);
  }
  add(u) {
    u.id = this.units.length; this.units.push(u); const ch = u.ch; this.group.add(ch.root); u.ink = outline(ch.root);
    u.disc = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: u.team === 'ally' ? 0x3a8aff : 0xff3a2a, transparent: true, opacity: 0.75, depthWrite: false })); u.disc.renderOrder = 2; this.group.add(u.disc); ch.root.position.copy(this.pos(this.tile(u.x, u.y))); ch.root.rotation.y = u.face;
    u.stance = u.hero ? (WEAPONS[u.hero.kind] || WEAPONS.none).stance : u.E ? u.E.stance : 'Idle_Loop'; this.style(u); ch.play(u.stance); u.basePose = ch.onPose;
    u.tag = el('div', 'utag ' + u.team, `<b>${u.name}</b><i><s></s></i><i class="mp"><s></s></i>`); $('bui').append(u.tag);
    if (u.legend != null || u.boss || u.heroIdx != null) u.tag.classList.add('big');
  }
  // ---------------------------------------------------------------- the battle, turn by turn
  async run() {
    this.ready = true; this.ui(); await sleep(400);
    while (!this.over) {
      const u = this.next(); await this.turn(u); this.check();
      // a stalemate (no one hurt for forty turns: a foe no one can reach): an auto battle withdraws rather than go on for ever
      this.turns = (this.turns || 0) + 1; if (!this.over && this.auto && this.turns - (this.hurtAt || 0) > 40) { this.say('僵持不下，撤出戰場'); this.over = true; this.won = false; this.fled = true; }
    }
  }
  next() { const live = this.units.filter((u) => u.alive); for (;;) { const r = live.filter((u) => u.ct >= 100); if (r.length) { r.sort((a, b) => b.ct - a.ct); return r[0]; } for (const u of live) u.ct += u.spd * (u.status.slow ? 0.6 : 1); } }
  order(n = 10) { const sim = this.units.filter((u) => u.alive).map((u) => ({ u, ct: u.ct })), out = []; let guard = 0;
    while (out.length < n && guard++ < 2000) { const r = sim.filter((s) => s.ct >= 100).sort((a, b) => b.ct - a.ct); if (r.length) { out.push(r[0].u); r[0].ct -= 100; continue; } for (const s of sim) s.ct += s.u.spd; } return out; }
  check() {
    const a = this.units.some((u) => u.alive && u.team === 'ally'), e = this.units.some((u) => u.alive && u.team === 'enemy');
    if (!a || !e) { this.over = true; this.won = a; }
  }
  async turn(u) {
    this.active = u; u.moved = false; u.acted = false; this.focus(u);
    // what is on it: poison and burning hurt, a freeze or stun loses the turn, buffs run down
    for (const k of ['poison', 'burn', 'bleed']) { const s = u.status[k]; if (s && u.alive) { this.hurt(u, s.dmg, null, { dot: k, label: STATUS_NAME[k] }); if (--s.turns <= 0) delete u.status[k]; } }
    for (const k of ['weaken', 'curse', 'silence']) if (u.status[k] && --u.status[k] <= 0) delete u.status[k];
    for (const k of Object.keys(u.cds)) u.cds[k]--;
    if (u.buffs) { u.buffs = u.buffs.filter((b) => --b.turns > 0); }
    if (u.status.slow && --u.status.slow <= 0) delete u.status.slow;
    if (u.left != null && --u.left <= 0) { this.kill(u, null, true); }
    if (!u.alive) { u.ct -= 100; return; }
    if (u.status.stun) { delete u.status.stun; this.say(`${u.name} 無法行動`); await sleep(500 / this.speed); u.ct -= 100; return; }
    this.refreshUI();
    if (u.team === 'enemy' || this.auto || u.summoned) await this.think(u); else await this.player(u);
    u.ct -= u.moved && u.acted ? 100 : u.moved || u.acted ? 80 : 60;   // (waiting gets the next turn sooner)
    this.clearMarks();
  }
  // ---------------------------------------------------------------- your turn: the menu, then choose where
  player(u) {
    return new Promise((done) => {
      this.endTurn = () => { this.menuEl.innerHTML = ''; this.mode = null; done(); };
      this.menu(u);
    });
  }
  menu(u) {
    const m = this.menuEl; m.innerHTML = ''; this.mode = 'menu'; this.clearMarks(); if (this.over || this.auto) { if (this.auto && this.endTurn) { const f = this.endTurn; this.endTurn = null; this.think(u).then(() => f()); } return; }
    const btn = (t, fn, on = true, tip = '') => { const b = el('button', 'act', t); b.disabled = !on; b.title = tip; b.onclick = fn; m.append(b); };
    btn('移動', () => this.chooseMove(u), !u.moved);
    for (const a of u.actions()) btn(`${a.icon ? a.icon + ' ' : ''}${a.name}${a.mp ? `<small>${a.mp}</small>` : ''}${u.cds[a.id] > 0 ? `<small>冷 ${u.cds[a.id]}</small>` : ''}`, () => this.chooseTarget(u, a), !u.acted && u.ready(a), describeAct(a));
    const hp = this.g.leader.belt.find((b) => b && b.kind === 'hp' && b.n > 0), mp = this.g.leader.belt.find((b) => b && b.kind === 'mp' && b.n > 0);
    btn('紅 金創藥', () => this.chooseItem(u, 'hp'), !u.acted && !!hp); btn('藍 回氣丹', () => this.chooseItem(u, 'mp'), !u.acted && !!mp);
    btn('待機', () => this.endTurn && this.endTurn());
    if (!u.moved) this.showMarks('move', this.dests(u, this.reach(u)));
  }
  chooseMove(u) {
    const prev = this.reach(u), ok = this.dests(u, prev); this.mode = 'move'; this.clearMarks(); this.showMarks('move', ok);
    this.onPick = async (t) => { if (!ok.includes(t)) return; this.onPick = null; await this.walk(u, this.pathTo(prev, t)); u.moved = true; this.after(u); };
  }
  chooseTarget(u, a) {
    const from = this.tile(u.x, u.y), ts = a.kind === 'buff' || (a.kind === 'area' && a.self) ? [from] : this.targets(u, a, from).filter((t) => (a.kind === 'blink' || a.kind === 'summon' ? !t.block && !t.water && !this.unitAt(t) : a.kind === 'dash' ? this.dashOk(u, from, t) : true));
    this.mode = 'target'; this.clearMarks(); this.showMarks(a.kind === 'heal' ? 'ally' : 'atk', ts); this.aiming = { u, a, ts, from };
    this.onPick = async (t) => { if (!ts.includes(t)) return; this.onPick = null; this.aiming = null; await this.act(u, a, t); u.acted = true; this.after(u); };
  }
  chooseItem(u, kind) {
    const ts = this.units.filter((o) => o.alive && o.team === u.team && man(o, u) <= 1).map((o) => this.tile(o.x, o.y));
    this.mode = 'target'; this.clearMarks(); this.showMarks('ally', ts);
    this.onPick = async (t) => { if (!ts.includes(t)) return; this.onPick = null; this.drink(u, this.unitAt(t), kind); u.acted = true; this.after(u); };
  }
  after(u) { this.refreshUI(); if (this.over) { this.endTurn && this.endTurn(); return; } if (u.moved && u.acted) { this.endTurn && this.endTurn(); return; } this.menu(u); }
  back() { if (this.mode === 'move' || this.mode === 'target') { this.onPick = null; this.aiming = null; this.menu(this.active); } }
  // ---------------------------------------------------------------- doing things
  async walk(u, path) {
    const ch = u.ch; ch.play(u.walk || (u.E ? u.E.walkClip || 'Walk_Loop' : 'Jog_Fwd_Loop'), { speed: u.walk && u.walk.startsWith('WK_') ? 1.15 : 1.3 });
    for (let i = 1; i < path.length; i++) { const a = this.pos(path[i - 1]), b = this.pos(path[i]); this.faceTo(u, path[i]); await this.tween(0.22, (k) => { ch.root.position.lerpVectors(a, b, k); ch.root.position.y += Math.sin(k * Math.PI) * (Math.abs(path[i].h - path[i - 1].h) * 0.35 + 0.05); }); }
    const t = path[path.length - 1]; u.x = t.x; u.y = t.y; ch.play(u.stance);
  }
  dashOk(u, from, t) { for (const s of this.area(u, { kind: 'dash' }, from, t)) if (s.block || s.water || (!u.fly && Math.abs(s.h - from.h) > 3)) return false; const o = this.unitAt(t); return !o; }
  // the move a unit makes for an action: its weapon's plain attacks, its skill's move, a 絕招, a beast's own blows
  moveFor(u, a) {
    const pick = (l) => l[Math.floor(Math.random() * l.length)];
    if (u.hero) { const k = u.hero.kind; if (a.id === 'basic') return { steps: MOVES[pick(BASIC[k] || BASIC.none)] }; const big = a.S && a.S.req >= 12; return { steps: big ? ultimate(a, k) : skillMove(a, k), big }; }
    if (MOVES[a.id]) return { steps: MOVES[a.id] };   // (a beast's big moves: stomp, charge, roar...)
    if (u.ch.isBeast) { const T_ = u.ch.dur('attack'); return { steps: a.id === 'charge' ? MOVES.charge : [{ clip: 'Attack', time: Math.max(0.5, Math.min(1.4, T_)), hit: 0.55, dust: u.ch.S.h > 1.6 }] }; }   // (a beast bites, kicks, butts or claws with its own clip)
    if (a.id === 'nova') return { steps: u.D && u.D.human ? (u.D.ai === 'ranged' ? MOVES.spinThrow : MOVES.whirlwind) : MOVES.roar }; if (a.kind === 'summon') return { steps: u.D && u.D.human ? MOVES.beastCall : MOVES.summonCall };
    const BY = { Sword_Regular_A: 'slashA', Sword_Regular_B: 'slashB', Sword_Regular_C: 'slashC', Sword_Heavy_Combo: 'heavyChop', Sword_Dash: 'spearDash', Zombie_Scratch: 'zombie', Punch_Jab: 'jab', Punch_Cross: 'cross', Melee_Hook: 'hook', OverhandThrow: 'throw', Spell_Simple_Shoot: 'spellShot' };
    const clips = (u.D && u.D.attack) || ['Punch_Jab'], m0 = BY[pick(clips)], m = m0 === 'jab' || m0 === 'cross' ? pick(['jab', 'cross', 'mcStepPunch', 'mcFrontKick', 'mcLungePunch', 'mcCombo', 'mcSideKick']) : m0;   // (bandits fight with real punches and kicks too)
    return { steps: m ? MOVES[m] : [{ clip: pick(clips), speed: 1, hit: 0.5 }] };
  }
  async act(u, a, at) {
    const from = this.tile(u.x, u.y); this.faceTo(u, at); u.mp -= a.mp || 0; if (a.cd) u.cds[a.id] = a.cd;
    const { steps, big } = this.moveFor(u, a);
    if (a.id !== 'basic') { this.say(`${u.name}：${a.name}${big ? '！' : ''}`); this.title(a.name, big, u.team); }
    // a 絕招: a war drum, the camera swings low to the side between the two and closes in, time slows, a flash on the last
    // blow; any other skill, a little closer
    const zoom0 = this.zoom, yaw0 = this.yaw, sfx = this.g.sfx;
    if (big) { this.zoom = Math.min(this.zoom, 0.5); this.yaw = u.face + (Math.random() < 0.5 ? 1 : -1) * Math.PI * 0.4; this.camLow = 1; const p = this.pos(at), q = this.pos(this.tile(u.x, u.y)); this.camGoal = q.lerp(p, 0.35); this.flash(0.25, 0xfff0c0); sfx && sfx.drum(); }
    else if (a.id !== 'basic') { this.zoom = this.zoom * 0.88; this.focus(u); }
    if (a.kind === 'heal' || a.kind === 'buff') sfx && sfx.chime(a.kind === 'buff');
    const slow = (big ? 0.62 : 1) * (u.tempo || 1), back = () => { this.zoom = zoom0; if (big) { this.yaw = yaw0; this.camLow = 0; } };
    if (a.kind === 'buff') { await perform(this, u, steps, () => this.fx('ring', from, a.color || 0xffe080), { slow }); const mods = {}; for (const [k, v] of Object.entries(a.S.mods)) mods[k] = Array.isArray(v) ? v[0] + v[1] * (a.lvl - 1) : v; (u.buffs = u.buffs || []).push({ name: a.name, mods, turns: a.turns });
      if (mods.shield) u.hp = Math.min(u.maxHp * 1.5, u.hp + mods.shield); this.zoom = zoom0; u.ch.play(u.stance); return; }
    if (a.kind === 'heal') { const o = this.unitAt(at) || u; await perform(this, u, steps, () => { const n = Math.round(o.maxHp * a.heal); o.hp = Math.min(o.maxHp, o.hp + n); this.num(o, '+' + n, 'heal'); this.fx('ring', at, 0x80ff90); }, { slow }); back(); u.ch.play(u.stance); return; }
    if (a.kind === 'steal') { const o = this.unitAt(at); await perform(this, u, MOVES.flick, () => { if (!o || o.team === u.team) return; const ch = Math.max(10, Math.min(90, 35 + (u.dex - o.level * 2) * 0.8 + stat(u, 'stealHit')));
        if (Math.random() * 100 < ch) this.pilfer(u, o, true); else { this.num(o, '失手', 'miss'); this.say(`${u.name} 失手了`); } }); u.ch.play(u.stance); return; }
    if (a.kind === 'blink') { this.fx('smoke', from); u.x = at.x; u.y = at.y; u.ch.root.position.copy(this.pos(at)); this.fx('smoke', at); await sleep(300 / this.speed); return; }
    if (a.kind === 'summon') { await perform(this, u, steps, () => {}, { slow }); await this.summon(u, a, at); back(); u.ch.play(u.stance); return; }
    if (a.kind === 'dash') { const path = [from, ...this.area(u, a, from, at)]; u.ch.play(u.hero && (u.hero.kind === 'none' || u.hero.kind === 'fist') ? 'Slide_Start' : u.hero && u.hero.kind === 'daopai' ? 'Shield_Dash' : 'Sword_Dash', { once: true }); u.spinning = true;
      for (let i = 1; i < path.length; i++) { const p0 = this.pos(path[i - 1]), p1 = this.pos(path[i]); await this.tween(0.08, (k) => u.ch.root.position.lerpVectors(p0, p1, k)); }
      u.x = at.x; u.y = at.y; u.spinning = false; const hit = DIRS.map(([dx, dy]) => this.tile(at.x + dx, at.y + dy)).filter(Boolean);
      const foes = [...path.slice(1, -1), ...hit].map((t) => this.unitAt(t)).filter((o) => o && o.team !== u.team);
      await perform(this, u, MOVES[u.hero ? (BASIC[u.hero.kind] || BASIC.none)[0] : 'charge'], (i, n) => { for (const o of foes) if (o.alive) this.strike(u, o, a, null, 1 / n, i === n - 1); });
      this.zoom = zoom0; u.ch.play(u.stance); return; }
    // blows, shots, areas: who is in it, each one's damage reckoned once, landed blow by blow as the move plays
    const tiles = this.area(u, a, from, at), ranged = a.range && a.range[1] > 1 && !(a.kind === 'area' && a.self), color = (a.proj && a.proj.color) || a.color || 0xd0d8e0;
    const foes = tiles.map((t) => this.unitAt(t)).filter((o) => o && o.alive && o.team !== u.team), rolls = new Map(foes.map((o) => [o, this.calc(u, o, a)]));
    await perform(this, u, steps, (i, n, last) => {
      if (ranged && a.kind === 'single') this.missile(u, from, at, color, big, a.id === 'basic' ? 1 : (a.S && a.S.count) || 1, a.S);
      else if (a.kind === 'line' && i === 0) this.wave(u, from, tiles.length ? tiles[tiles.length - 1] : at, color, big, a.S);
      else if (a.kind === 'area' && !a.self && a.range && a.range[1] > 1) this.rain(u, tiles, color, big, n, a.S, from, i);
      else if (a.kind === 'area' && a.self && i === 0) this.burst(u, from, a, big);
      if ((a.kind === 'area' || a.kind === 'line') && i === n - 1) this.fx('ring', a.self ? from : at, a.color || 0xffb060, a.radius || 1);
      for (const o of foes) if (o.alive) this.strike(u, o, a, rolls.get(o), 1 / n, i === n - 1, i === 0);
      if (foes.length && i === n - 1) { this.freeze = big ? 0.16 : 0.05; this.shake(big ? 0.45 : 0.12); if (big) this.flash(0.35, 0xffffff); }   // (only the last blow stops time and shakes the view)
    }, { slow });
    back(); if (u.alive) u.ch.play(u.stance);
  }
  // damage: the weapon's (or the beast's) roll times the skill, more from above and from behind, less for defence
  calc(u, o, a) {
    const r = u.hero ? u.hero.roll(a.mult || 1) : { d: (u.dmg[0] + Math.random() * (u.dmg[1] - u.dmg[0])) * (a.mult || 1) + (u.fire || 0), crit: Math.random() * 100 < u.crit };
    let d = r.d * (r.crit && !u.hero ? 1.6 : 1), fu = this.tile(u.x, u.y), fo = this.tile(o.x, o.y);
    d *= 1 + Math.max(-0.3, Math.min(0.3, (fu.h - fo.h) * 0.08));
    const dx = u.x - o.x, dy = u.y - o.y, l = Math.hypot(dx, dy) || 1, dot = (Math.sin(o.face) * dx + Math.cos(o.face) * dy) / l, side = dot < -0.5 ? 'back' : dot < 0.5 ? 'side' : 'front';
    d *= side === 'back' ? 1.35 : side === 'side' ? 1.15 : 1;
    const bm = (k) => (o.buffs || []).reduce((s, b) => s + (b.mods[k] || 0), 0);
    const pierce = 1 - Math.min(0.9, stat(u, 'pierce') / 100);
    if (o.hero) d *= 100 / (100 + (o.hero.def + bm('def')) * pierce) * (1 - Math.min(0.7, ((o.hero.dr || 0) + bm('dr')) / 100)); else d *= 1 - (o.armor || 0) * pierce;
    if (o.hp / o.maxHp < 0.3) d *= 1 + stat(u, 'execute') / 100; if (o.status.curse) d *= 1.2; if (u.status.weaken) d *= 0.75;
    d *= 1 + (u.buffs || []).reduce((s, b) => s + (b.mods.dmgPct || 0), 0) / 100;
    const hit = Math.max(25, Math.min(99, 92 + (u.dex - o.dex) * 0.3 - (o.dodge || 0) - bm('dodge') + (side === 'back' ? 15 : 0) - (a.kind === 'area' ? -8 : 0)));
    return { d: Math.max(1, Math.round(d + stat(u, 'trueDmg'))), crit: r.crit, side, hit };
  }
  strike(u, o, a, c = null, frac = 1, final = true, first = true) {
    c = c || this.calc(u, o, a); if (c.missed == null) c.missed = Math.random() * 100 > c.hit;
    const sfx = this.g.sfx, wk = u.hero ? u.hero.kind : 'beast';
    if (c.missed) { if (first) { sfx && sfx.miss(); this.num(o, '閃', 'miss'); if (o.alive) { const k = o.hero ? o.hero.kind : o.D && o.D.human ? 'human' : 'beast', light = ['anqi', 'jian', 'shan', 'none', 'fist', 'human'].includes(k), r = Math.random();   // (a light body flips clear: a backflip, an aerial, a cartwheel; others roll)
        const clip = light && r < 0.6 ? ['MC_BackFlip', 'MC_SideFlip', 'MC_Cartwheel'][Math.floor(r / 0.2)] : 'Roll'; o.ch.play(clip, { once: true, speed: clip === 'Roll' ? 1.6 : 1.35 }).then(() => o.alive && o.ch.play(o.stance)); } } return; }
    sfx && sfx.hit(wk, c.crit && final); this.hurt(o, Math.max(1, Math.round(c.d * frac)), u, { crit: c.crit && final, side: first ? c.side : null });
    if (!o.alive || !final) return;
    const el_ = a.elem || (u.slowOnHit ? 'frost' : null);
    if (el_ === 'frost') o.status.slow = 2; if (el_ === 'freeze' || el_ === 'stun' || (a.S && a.S.stun)) { if (Math.random() < 0.5) o.status.stun = 1; }
    if (el_ === 'fire' || (u.hero && u.hero.t.burnPct)) o.status.burn = { dmg: Math.max(1, Math.round(c.d * 0.2)), turns: 2 };
    if (a.poison || el_ === 'poison') o.status.poison = { dmg: Math.max(1, Math.round(c.d * 0.25)), turns: 3 };
    const L = stat(u, 'leech'); if (L) { const n = Math.round(c.d * L / 100); if (n) u.hp = Math.min(u.maxHp, u.hp + n); }
    this.procs(u, o, a, c);
    if (u.hero) u.hero.practise(a.id === 'basic' ? 1 : 2);
  }
  // what the attacker's gear does when a blow lands, and what the defender's does back
  procs(u, o, a, c) {
    const roll = (k) => Math.random() * 100 < stat(u, k), tag = (t) => this.num(o, t, 'proc');
    if (roll('bleed')) { o.status.bleed = { dmg: Math.max(1, Math.round(c.d * 0.3)), turns: 3 }; tag('流血'); }
    if (roll('poisonHit')) { o.status.poison = { dmg: Math.max(1, Math.round(c.d * 0.25 * (1 + stat(u, 'poisonPct') / 100))), turns: 3 }; tag('中毒'); }
    if (roll('burnHit')) { o.status.burn = { dmg: Math.max(1, Math.round(c.d * 0.25 * (1 + stat(u, 'burnPct') / 100))), turns: 2 }; tag('點燃'); }
    if (roll('paralyze')) { o.status.stun = 1; tag('麻痺'); }
    if (roll('freezeHit')) { o.status.stun = 1; o.status.slow = 2; tag('冰凍'); }
    if (roll('weaken')) { o.status.weaken = 3; tag('虛弱'); } if (roll('curse')) { o.status.curse = 3; tag('詛咒'); } if (roll('silence')) { o.status.silence = 3; tag('封穴'); }
    const ML = stat(u, 'manaLeech'); if (ML && u.maxMp) u.mp = Math.min(u.maxMp, u.mp + c.d * ML / 100);
    if (roll('crush') && o.alive) this.hurt(o, Math.max(1, Math.round(o.hp * (o.boss || o.giant || o.legend != null ? 0.03 : 0.1))), u, { label: '壓碎' });
    if (roll('double') && o.alive) this.hurt(o, Math.max(1, Math.round(c.d * 0.6)), u, { label: '連擊' });
    const CL = stat(u, 'cleave'); if (CL) for (const [dx, dy] of DIRS) { const t = this.tile(o.x + dx, o.y + dy), n = t && this.unitAt(t); if (n && n.alive && n.team !== u.team && n !== u) this.hurt(n, Math.max(1, Math.round(c.d * CL / 100)), u, { label: '波及' }); }
    if (roll('knock') && o.alive) this.knock(u, o, c);
    if (roll('stealHit') && o.team !== u.team) this.pilfer(u, o, false);
    // the defender's turn to hurt back: thorns, a counter
    if (o.alive && u.alive && man(u, o) <= 1) { const th = stat(o, 'thorns'); if (th) this.hurt(u, th, o, { label: '反傷' });
      if (u.alive && Math.random() * 100 < stat(o, 'riposte')) { const c2 = this.calc(o, u, o.basic); this.num(o, '反擊', 'proc'); o.ch.play((o.E && o.E.D && o.D.attack[0]) || 'Punch_Jab', { once: true, speed: 1.6 }).then(() => o.alive && o.ch.play(o.stance)); this.hurt(u, Math.max(1, Math.round(c2.d * 0.7)), o); } }
  }
  // knocked back a tile (more hurt if something stands behind)
  knock(u, o, c) {
    const dx = Math.sign(o.x - u.x), dy = Math.sign(o.y - u.y), t = this.tile(o.x + (Math.abs(dx) >= Math.abs(dy) ? dx : 0), o.y + (Math.abs(dy) > Math.abs(dx) ? dy : 0)), from = this.tile(o.x, o.y);
    if (!t || t.block || t.water || this.unitAt(t) || Math.abs(t.h - from.h) > 2) { this.hurt(o, Math.max(1, Math.round(c.d * 0.1)), u, { label: '撞擊' }); return; }
    const a = this.pos(from), b = this.pos(t); o.x = t.x; o.y = t.y; this.num(o, '擊退', 'proc'); this.tween(0.18, (k) => o.ch.root.position.lerpVectors(a, b, k));
  }
  // theft: now and then a thing off its back, else some silver (into the battle's spoils)
  pilfer(u, o, deliberate) {
    if (o.gear && o.gear.length && Math.random() < (deliberate ? 0.6 : 0.2)) { const it = o.gear.splice(Math.floor(Math.random() * o.gear.length), 1)[0]; this.wear(o); this.loot.push({ item: it, stolen: true });
      this.num(o, '偷', 'proc'); this.say(`${u.name} 從 ${o.name} 身上偷走了「${it.name}」！`); return true; }
    const n = Math.round((5 + o.level * 4) * (deliberate ? 2 : 1) * (0.6 + Math.random() * 0.8)); this.loot.push({ gold: n, stolen: true }); this.num(o, `偷 ${n} 兩`, 'gold'); return true;
  }
  hurt(o, n, src, opts = {}) {
    this.hurtAt = this.turns || 0;
    o.hp -= n; if (o.giant) { const G = this.g.giant; G.hp = Math.max(0, Math.round(o.hp)); this.giantDealt = (this.giantDealt || 0) + n; }   // (the giant's wounds stay)
    this.num(o, (opts.label ? opts.label + ' ' : '') + (opts.crit ? '會心 ' : '') + n + (opts.side === 'back' ? ' 背' : ''), opts.dot ? 'dot' : o.team === 'ally' ? 'hurt' : opts.crit ? 'crit' : 'hit');
    if (o.hp <= 0) this.kill(o, src); else if (!opts.dot && n > o.maxHp * 0.1) o.ch.play('Hit_Chest', { once: true, speed: 1.4 }).then(() => o.alive && o.ch.play(o.stance));
  }
  kill(o, src, quiet = false) {
    o.hp = 0; o.alive = false; o.ch.play('Death01', { once: true }); if (!quiet && this.g.sfx) this.g.sfx.fall(); o.tag.remove(); if (quiet) { this.group.remove(o.ch.root); return; }
    if (o.team === 'enemy') { // experience: most to the one who struck, some to the rest
      const allies = this.units.filter((x) => x.alive && x.hero); for (const x of allies) { const share = x === src ? 1 : 0.35; x.hero.gainXp(Math.round(o.xp * share * (1 + (x.hero.t.xpPct || 0) / 100) * Math.max(0.2, 1 - Math.max(0, x.hero.level - o.level - 3) * 0.15))); }
      for (const it of o.gear || []) if (Math.random() < 0.3) this.loot.push({ item: it });
      if (src && src.alive && stat(src, 'killHeal')) { const n = Math.round(src.maxHp * stat(src, 'killHeal') / 100); src.hp = Math.min(src.maxHp, src.hp + n); this.num(src, '嗜殺 +' + n, 'heal'); }
      this.g.foeDown(o); }
    else this.say(`${o.name} 倒下了`);
  }
  drink(u, o, kind) {
    const L = this.g.leader, b = L.belt.find((x) => x && x.kind === kind && x.n > 0); if (!b || !o) return; b.n--;
    if (kind === 'hp') { const n = Math.round(o.maxHp * POTIONS.hp.heal); o.hp = Math.min(o.maxHp, o.hp + n); this.num(o, '+' + n, 'heal'); } else { o.mp = Math.min(o.maxMp, o.mp + o.maxMp * POTIONS.mp.mana); this.num(o, '內力', 'heal'); }
    this.fx('ring', this.tile(o.x, o.y), kind === 'hp' ? 0xff5040 : 0x4080ff);
  }
  async summon(u, a, at) {
    const n = u.hero ? Math.max(1, Math.floor(a.S.count[0] + a.S.count[1] * (a.lvl - 1))) : 2;
    const spots = this.tiles.filter((t) => man(t, at) <= 2 && !t.block && !t.water && !this.unitAt(t)).slice(0, n);
    for (const t of spots) {
      if (u.hero) { const al = await makeAlly(this.g, a.S.kind, a.lvl, 0, 0); this.g.scene.remove(al.ring);
        this.add(new Unit(this, { team: u.team, summoned: true, name: al.name, ch: al.ch, x: t.x, y: t.y, hp: Math.round(al.maxLife), maxHp: Math.round(al.maxLife), mp: 0, maxMp: 0, level: u.level, spd: 7, move: 4, jump: 2, dex: 15, crit: 5, armor: 0,
          dmg: [al.D.dmg[0] * al.dmgK, al.D.dmg[1] * al.dmgK], left: a.turns, basic: { id: 'basic', name: '攻擊', kind: 'single', range: al.D.range > 4 ? [2, 4] : [1, 1], melee: al.D.range <= 4, mult: 1, mp: 0, cd: 0 } })); }
      else { const id = u.D.summon || 'bonelet', e = await makeEnemy(this.g, id, Math.max(1, u.level - 2), { x: 0, z: 0 }); const D = e.D;
        this.add(new Unit(this, { team: u.team, summoned: true, D, E: e, name: e.name, ch: e.ch, x: t.x, y: t.y, hp: Math.round(e.maxLife), maxHp: Math.round(e.maxLife), mp: 0, maxMp: 0, level: e.level, xp: e.xp * 0.3, spd: 5 + D.speed, move: 4, jump: 2, dex: 12, crit: 5, armor: e.armor || 0, dmg: e.dmg,
          basic: { id: 'basic', name: '攻擊', kind: 'single', range: D.ai === 'ranged' ? [2, 4] : [1, 1], melee: D.ai !== 'ranged', mult: 1, mp: 0, cd: 0 } })); }
      this.fx('smoke', t);
    }
  }
  // ---------------------------------------------------------------- thinking (the enemy, and your side on auto)
  async think(u) {
    await sleep(250 / this.speed);
    const foes = this.units.filter((o) => o.alive && o.team !== u.team), friends = this.units.filter((o) => o.alive && o.team === u.team);
    if (!foes.length) return;
    // low on life with a potion: drink
    if (u.hero && u.hpPct < 0.35 && this.g.leader.belt.some((b) => b && b.kind === 'hp' && b.n > 0)) { this.drink(u, u, 'hp'); u.acted = true; }
    const reach = this.reach(u), acts = u.acted ? [] : u.actions().filter((a) => u.ready(a));
    let best = null;
    for (const t of this.dests(u, reach)) {
      const from = t;
      for (const a of acts) {
        const ts = a.kind === 'buff' || (a.kind === 'area' && a.self) ? [from] : this.targets(u, a, from);
        for (const at of ts) {
          let v = 0;
          if (a.kind === 'buff') v = (u.buffs || []).some((b) => b.name === a.name) ? 0 : foes.some((o) => man(o, from) <= 4) ? 12 : 0;
          else if (a.kind === 'heal') { const o = this.unitAt(at); v = o && o.team === u.team && o.hpPct < 0.6 ? (1 - o.hpPct) * 40 : 0; }
          else if (a.kind === 'summon') v = at.block || at.water || this.unitAt(at) || friends.length > 8 ? 0 : 14;
          else if (a.kind === 'blink') v = 0;
          else if (a.kind === 'steal') { const o = this.unitAt(at); v = o && o.team !== u.team ? (o.gear && o.gear.length ? 9 : 3) : 0; }
          else if (a.kind === 'dash' && !this.dashOk(u, from, at)) v = 0;
          else for (const tt of this.area(u, a, from, at)) { const o = this.unitAt(tt); if (!o || o === u) continue; const save = [u.x, u.y]; u.x = from.x; u.y = from.y; const c = this.calc(u, o, a); u.x = save[0]; u.y = save[1];
            const e = Math.min(o.hp, c.d) * c.hit / 100; v += o.team !== u.team ? e + (c.d >= o.hp ? 25 : 0) + (o.legend != null || o.boss ? 5 : 0) : -e * 1.5; }
          v -= (a.mp || 0) * 0.2; if (a.id !== 'basic' && v > 0) v += 2;
          const danger = foes.filter((o) => man(o, from) <= (o.move || 4) + 1).length * (u.hpPct < 0.4 ? 3 : 0.5);
          if (v > 0 && (!best || v - danger > best.score)) best = { score: v - danger, t: from, a, at };
        }
      }
    }
    if (best) { if (best.t !== this.tile(u.x, u.y)) { await this.walk(u, this.pathTo(reach, best.t)); u.moved = true; } await this.act(u, best.a, best.at); u.acted = true; return; }
    if (u.moved) return;
    // nothing in reach: close in on the nearest foe (ranged ones keep a little distance)
    const near = foes.reduce((a, o) => (man(o, u) < man(a, u) ? o : a), foes[0]), want = u.basic.range[1] > 1 ? u.basic.range[1] : 1;
    let tb = null, td = 1e9; for (const t of this.dests(u, reach)) { const d = Math.abs(man(t, near) - want) + (t.h * -0.1); if (d < td) { td = d; tb = t; } }
    if (tb && tb !== this.tile(u.x, u.y)) { await this.walk(u, this.pathTo(reach, tb)); u.moved = true; this.faceTo(u, near); }
  }
  // ---------------------------------------------------------------- look and feel
  shake(t) { this.shakeT = Math.max(this.shakeT || 0, t); }
  flash(t, color) { let f = document.getElementById('bflash'); if (!f) { f = el('div'); f.id = 'bflash'; $('bui').append(f); } f.style.background = '#' + color.toString(16).padStart(6, '0'); f.style.transition = 'none'; f.style.opacity = 0.55; requestAnimationFrame(() => { f.style.transition = `opacity ${t}s`; f.style.opacity = 0; }); }
  faceTo(u, t) { u.face = Math.atan2((t.x - u.x), (t.y - u.y)); }
  tween(sec, fn) { return new Promise((res) => this.tweens.push({ t: 0, d: sec / this.speed, fn, res })); }
  shot(from, to, color) { const g = this.g, o = g.fx.bolt('dart', color), a = this.pos(from), b = this.pos(to); a.y += 1.2; b.y += 1.1; this.group.add(o); o.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    return this.tween(Math.max(0.12, a.distanceTo(b) / 22), (k) => o.position.lerpVectors(a, b, k)).then(() => this.group.remove(o)); }
  // what flies, by school: the sword's own blade (seven of them, gathered in the air, for a 絕招 - 萬劍歸宗), darts spinning
  // three at a time, a palm of qi from the fist schools, blade-qi from the sabre, a gust from the fan; a beast's bolt
  school(u) { if (u.hero) return u.hero.kind; return u.D && u.D.human ? (u.D.ai === 'ranged' ? 'anqi' : 'dao') : 'beast'; }
  flyKind(k) { return { jian: 'crescent', anqi: 'dart', none: 'qi', fist: 'qi', dao: 'crescent', daopai: 'crescent', qiang: 'crescent', shan: 'wind', gong: 'dart' }[k] || 'orb'; }
  // what a skill throws: its own (sword-qi crescents, fireballs, darts, palms, gusts); the flying sword only for the
  // sword schools' greatest (萬劍歸宗 and the 絕招)
  missile(u, from, to, color, big, count = 1, S = null, arc = 0) {
    const g = this.g, k = this.school(u), a = this.pos(from), b = this.pos(to); a.y += 1.25; b.y += 1.1;
    let kind = S ? ({ crescent: 'crescent', fireball: 'fire', dart: 'dart', palm: 'qi', wind: 'wind' }[S.fx] || this.flyKind(k)) : this.flyKind(k);
    if (k === 'jian' && (big || (S && (S.ring || S.id === 'wanjian')))) kind = 'sword'; if (S && S.elem === 'fire' && kind !== 'dart') kind = 'fire';
    if (kind === 'qi' && color === 0xd0d8e0) color = 0x9fe0ff;
    const n = kind === 'sword' && big ? 7 : kind === 'dart' ? (big ? 5 : count) : 1, side = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize();
    for (let j = 0; j < n; j++) {
      const o = g.fx.missile(kind, color, big), s = a.clone(), wait = kind === 'sword' && big ? 0.3 + j * 0.07 : j * 0.06;
      if (n > 1) s.addScaledVector(side, (j - (n - 1) / 2) * (kind === 'sword' ? 0.7 : 0.25)).add(new THREE.Vector3(0, kind === 'sword' ? 1.4 + Math.sin(j / (n - 1) * Math.PI) * 0.8 : 0, 0));
      o.position.copy(s); o.lookAt(b); this.group.add(o); if (kind === 'sword' && big) o.scale.setScalar(0.01);
      const d = s.distanceTo(b), T_ = Math.max(0.14, d / (kind === 'qi' ? 14 : 24));
      const prev = new THREE.Vector3();
      this.tween(wait, (q) => { if (kind === 'sword' && big) o.scale.setScalar(Math.max(0.01, q)); })
        .then(() => { g.sfx && g.sfx.swish(k === 'anqi' ? 'anqi' : k); return this.tween(T_, (q) => { prev.copy(o.position); o.position.lerpVectors(s, b, q); if (arc) { o.position.y += Math.sin(q * Math.PI) * arc; if (q > 0.02) o.lookAt(o.position.clone().multiplyScalar(2).sub(prev)); } g.fx.fly(o, q); }); })
        .then(() => { this.group.remove(o); g.fx.impact(b.x, b.y, b.z, kind, color, big); });
    }
  }
  // along a line: blade-qi skimming the ground, a rolling wave of qi, a volley of darts
  wave(u, from, to, color, big, S = null) {
    const k = this.school(u), kind = this.flyKind(k);
    if (kind === 'dart') return this.missile(u, from, to, color, big, 4, S);
    if (S && S.elem === 'freeze') { const b = this.pos(to), a0 = this.pos(from); for (let i = 1; i <= 4; i++) { const p = a0.clone().lerp(b, i / 4); setTimeout(() => this.g.fx.spikes(p.x, p.z, 0xc8ecff, { n: 4, r: 0.5, h: 1 }), i * 80); } return; }
    const g = this.g, a = this.pos(from), b = this.pos(to); a.y += 0.8; b.y += 0.8;
    const o = g.fx.missile(kind === 'qi' ? 'qi' : 'crescent', kind === 'qi' ? 0x9fe0ff : color, true); o.position.copy(a); o.lookAt(b); o.scale.setScalar(1.4); this.group.add(o); g.sfx && g.sfx.swish(k);
    this.tween(Math.max(0.25, a.distanceTo(b) / 16), (q) => { o.position.lerpVectors(a, b, q); g.fx.fly(o, q); if (Math.random() < 0.4) g.fx.dust(o.position.x, o.position.z, 0xd8c8a0, 1, 0.5); })
      .then(() => { this.group.remove(o); g.fx.impact(b.x, b.y, b.z, 'qi', color, big); });
  }
  // over an area: a rain of swords, sabres or darts, the giant palm of the fist schools (如來神掌), a beast's fire
  rain(u, tiles, color, big, n, S = null, from = null, i = 0) {
    const fx = this.g.fx, k = this.school(u), mid = tiles[Math.floor(tiles.length / 2)] || tiles[0]; if (!mid) return; const c = this.pos(mid), col = color === 0xd0d8e0 ? 0xeef4ff : color;
    const some = (m) => [...tiles].sort(() => Math.random() - 0.5).slice(0, m), spots = (list) => list.map((t) => { const p = this.pos(t); return { x: p.x + (Math.random() - 0.5) * 0.5, z: p.z + (Math.random() - 0.5) * 0.5 }; });
    const how = S && S.type === 'proj' ? 'volley' : S && S.fall ? S.fall : { jian: 'sword', dao: 'blade', daopai: 'blade', qiang: 'spikes', anqi: 'needle', gong: 'needle', none: 'palm', fist: 'palm', shan: 'whirl' }[k] || (u.D && u.D.proj && u.D.proj.fx === 'fireball' ? 'fire' : 'spikes');
    if (how === 'volley' || how === 'needle') { if (from) for (const t of some(how === 'needle' ? 3 : Math.max(2, Math.ceil(((S && S.count) || 3) / n)))) this.missile(u, from, t, color, false, 1, S, 1.2 + Math.random()); return; }
    if (how === 'sword') { if (i === 0) fx.swordRing(c.x, c.z, col, big ? 12 : 8, spots(tiles)); return; }
    if (how === 'fire') { for (const p of spots(some(big ? 3 : 2))) fx.meteor(p.x, p.z, col === 0xeef4ff ? 0xff6020 : col, big); return; }
    if (how === 'cloud') { if (i === 0) fx.cloud(c.x, c.z, col === 0xeef4ff ? 0x70d050 : col, 1.8); return; }
    if (how === 'blade') { if (i === 0) fx.cleave(c.x, c.z, u.face, col); return; }
    if (how === 'spikes') { if (i === 0) fx.spikes(c.x, c.z, S && S.elem === 'fire' ? 0xff8040 : 0xb8a888, { n: 9, r: 1.6, h: 1.4 }); return; }
    if (how === 'whirl') { if (i === 0) fx.tornado(c.x, c.z, col); return; }
    const kind = how;
    const pick = kind === 'palm' ? [tiles[Math.floor(tiles.length / 2)]] : [...tiles].sort(() => Math.random() - 0.5).slice(0, Math.max(2, Math.ceil(tiles.length / n) + (big ? 2 : 0)));
    pick.forEach((t, j) => { if (!t) return; const p = this.pos(t); setTimeout(() => this.g.fx.fall(p.x + (Math.random() - 0.5) * 0.6, p.z + (Math.random() - 0.5) * 0.6, kind, kind === 'palm' ? 0xffd890 : color === 0xd0d8e0 ? 0xeef4ff : color, kind === 'palm' ? (big ? 2 : 1.4) : 1), j * 70); });
  }
  // a skill all round the one doing it: ice bursting up, a ring of flame, a whirlwind; ink and dust for the rest
  burst(u, from, a, big) {
    const fx = this.g.fx, p = this.pos(from), S = a.S || {}, r = Math.max(1, a.radius || 1) * T * 0.8;
    if (a.elem === 'freeze' || a.elem === 'frost' || S.elem === 'freeze') fx.spikes(p.x, p.z, 0xc8ecff, { n: 12, r, h: 1.5 });
    else if (a.elem === 'fire' || S.elem === 'fire') fx.flames(p.x, p.z, a.color || 0xff6020, { n: 10, r });
    else if (S.id === 'longjuan' || S.knock) fx.tornado(p.x, p.z, a.color || 0xffe0a0, 3.2);
    else if (S.ring || S.id === 'wanjian') fx.swordRing(p.x, p.z, 0xd8e8ff, 10, null);
    else if (a.id === 'stomp') { fx.spikes(p.x, p.z, 0x9a8a70, { n: 8, r, h: 0.9 }); }
  }
  fx(kind, t, color = 0xffe080, r = 1) { const p = this.pos(t); if (kind === 'ring') this.g.fx.ring(p.x, p.z, Math.max(1, r) * T * 0.8, color, 0.5); else this.g.fx.smoke(p.x, p.z, 0.8); }
  num(o, text, cls) { const p = o.ch.root.position.clone(); p.y += 2.2; const s = p.project(this.g.camera); this.g.ui.num((s.x + 1) / 2 * innerWidth + (Math.random() - 0.5) * 16, (1 - s.y) / 2 * innerHeight, text, cls); }
  say(t) { this.g.say(t); }
  focus(u) { this.camGoal = this.pos(this.tile(u.x, u.y)); }
  // each person's own way of standing, walking and moving (from the name, so it stays theirs): the bare-handed in a guard,
  // a karate stance or tai chi calm; a heavy tread for the big, an old man's hobble for the bent, a
  // stealthy creep for dart throwers, an angry stride or a jaunty step for the rest; some quicker, some more deliberate
  style(u) {
    const human = u.hero || (u.D && u.D.human); if (!human || u.ch.isBeast) return;
    const h = [...(u.name || '')].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7), r = (k) => ((h >>> (k * 3)) % 1000) / 1000, k = u.hero ? u.hero.kind : u.D.weapon || 'none', S = u.ch.shape || {};
    // (each their own stance, from those that suit the weapon)
    const STANCES = { none: ['ST_Guard', 'ST_Karate', 'ST_TaiChi', 'Idle_Loop'], fist: ['ST_Guard', 'ST_Karate', 'ST_TaiChi'], anqi: ['ST_Guard', 'ST_Karate', 'Idle_Loop', 'ST_TaiChi'],
      jian: ['Sword_Idle', 'Idle_Loop', 'ST_TaiChi', 'Sword_Idle'], dao: ['Sword_Idle', 'Idle_Loop', 'Sword_Idle', 'ST_Karate'], qiang: ['Sword_Idle', 'Idle_Loop'], shan: ['Idle_Loop', 'ST_TaiChi', 'Spell_Simple_Idle_Loop'], daopai: ['Idle_Shield_Loop'], gong: ['Pistol_Idle_Loop'] };
    const pool = STANCES[k]; if (pool) u.stance = pool[Math.floor(r(0) * pool.length)];
    u.walk = (S.build || 1) > 1.35 ? 'WK_Heavy' : (S.hunch || 0) > 0.25 ? 'WK_Hobble' : k === 'anqi' && r(1) < 0.6 ? 'WK_Stealth' : ['WK_Anger', 'WK_Jaunty', 'Jog_Fwd_Loop', 'Walk_Loop'][Math.floor(r(1) * 4)];
    u.tempo = 0.88 + r(2) * 0.24;
  }
  // a skill's name, written large with a brush as it is done (a 絕招's down the side, with a red seal)
  title(name, big, team) {
    const t = el('div', 'mvTitle' + (big ? ' big' : '') + (team === 'enemy' ? ' foe' : ''), big ? `<span class="tx">${name}</span><span class="seal">絕招</span>` : `<span class="tx">${name}</span>`);
    $('bui').append(t); setTimeout(() => t.classList.add('out'), big ? 1700 : 1000); setTimeout(() => t.remove(), big ? 2400 : 1600);
  }
  clearMarks() { for (const m of Object.values(this.marks)) m.count = 0; }
  showMarks(k, tiles) { const m = this.marks[k], m4 = new THREE.Matrix4(); tiles.forEach((t, i) => { const p = this.pos(t); p.y += 0.02; m4.makeTranslation(p.x, p.y, p.z); m.setMatrixAt(i, m4); }); m.count = tiles.length; m.instanceMatrix.needsUpdate = true; }
  update(dt) {
    const g = this.g; if (this.freeze > 0) { this.freeze -= dt; dt = 0; }   // (a blow's moment of stillness)
    const sdt = dt * this.speed; this.shakeT = Math.max(0, (this.shakeT || 0) - dt);
    for (const tw of [...this.tweens]) { tw.t += dt; const k = Math.min(1, tw.t / tw.d); tw.fn(k); if (k >= 1) { this.tweens.splice(this.tweens.indexOf(tw), 1); tw.res(); } }
    for (const u of this.units) { if (u.disc) { u.disc.visible = u.alive; u.disc.position.copy(u.ch.root.position); u.disc.position.y += 0.03; } u.ch.update(sdt, g.time); if (!u.spinning) { let d = u.face - u.ch.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); u.ch.root.rotation.y += d * Math.min(1, dt * 12 * this.speed); } }
    g.fx.update(sdt);
    // the camera: round the board, easing to the one acting
    if (this.camGoal) this.camT.lerp(this.camGoal, 1 - Math.pow(0.02, dt)); this.yawNow = this.yawNow == null ? this.yaw : this.yawNow + (this.yaw - this.yawNow) * Math.min(1, dt * 6);
    this.lowNow = (this.lowNow || 0) + ((this.camLow || 0) - (this.lowNow || 0)) * Math.min(1, dt * 4);   // (a 絕招's camera, down low)
    const k = 15 * this.zoom; g.camera.position.set(this.camT.x + Math.sin(this.yawNow) * k, (12 * this.zoom + 2) * (1 - 0.5 * this.lowNow), this.camT.z + Math.cos(this.yawNow) * k); if (this.shakeT > 0) g.camera.position.add(new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(this.shakeT * 0.8)); g.camera.lookAt(this.camT.x, 0.8, this.camT.z); g.camera.updateMatrixWorld();
    if (this.inside && this.active) { const p = this.active.ch.root.position; g.torch.position.set(p.x, 4, p.z); }
    // the ring under the one acting; tags over everyone; the cursor
    if (this.active && this.active.alive) { this.ring.visible = true; this.ring.position.copy(this.active.ch.root.position); this.ring.position.y += 0.03; } else this.ring.visible = false;
    for (const u of this.units) if (u.alive) { const p = u.ch.root.position.clone(); p.y += 2.25 * (u.ch.shape.height || 1); const s = p.project(g.camera); u.tag.style.left = (s.x + 1) / 2 * innerWidth + 'px'; u.tag.style.top = (1 - s.y) / 2 * innerHeight + 'px';
      u.tag.children[1].firstChild.style.width = Math.max(0, u.hpPct * 100) + '%'; if (u.maxMp) u.tag.children[2].firstChild.style.width = (u.mp / u.maxMp * 100) + '%'; else u.tag.children[2].style.display = 'none'; }
    this.hoverTile();
  }
  // which tile the mouse is over (a unit near the mouse counts as its tile)
  hoverTile() {
    const g = this.g; if (g.mx == null) return; let best = null, bd = 34;
    for (const u of this.units) if (u.alive) { const p = u.ch.root.position.clone(); p.y += 1; const s = p.project(g.camera), d = Math.hypot((s.x + 1) / 2 * innerWidth - g.mx, (1 - s.y) / 2 * innerHeight - g.my); if (d < bd) { bd = d; best = this.tile(u.x, u.y); } }
    if (!best) { const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(g.mx / innerWidth * 2 - 1, -(g.my / innerHeight) * 2 + 1), g.camera); const h = ray.intersectObject(this.tileMesh)[0]; if (h) best = this.tiles[h.instanceId]; }
    this.hover = best; if (!best) { this.cursor.visible = false; return; } this.cursor.visible = true; const p = this.pos(best); this.cursor.position.set(p.x, p.y + 0.04, p.z);
    if (this.aiming && this.aiming.ts.includes(best)) this.showMarks('aoe', this.area(this.aiming.u, this.aiming.a, this.aiming.from, best)); else if (this.aiming) this.marks.aoe.count = 0;
    const o = this.unitAt(best); this.info(o);
  }
  click() { if (this.hover && this.onPick) this.onPick(this.hover); }
  // ---------------------------------------------------------------- the battle's own interface
  ui() {
    const b = $('bui'); b.hidden = false; b.querySelectorAll('.bpanel').forEach((x) => x.remove());
    const top = el('div', 'bpanel btop'), order = el('div', 'border'), info = el('div', 'binfo'), menu = el('div', 'bmenu'), side = el('div', 'bside');
    top.append(order); b.append(top, info, menu, side); this.orderEl = order; this.infoEl = info; this.menuEl = menu; menu.classList.add('bpanel'); info.classList.add('bpanel'); side.classList.add('bpanel');
    const sb = (t, fn, tip) => { const x = el('button', 'sbtn', t); x.title = tip; x.onclick = fn; side.append(x); return x; };
    this.autoBtn = sb('自動戰鬥', () => { this.auto = !this.auto; this.autoBtn.classList.toggle('on', this.auto); if (this.auto && this.mode && this.active && this.active.team === 'ally') this.menu(this.active); }, '我方也交給 AI（A）'); this.autoBtn.classList.toggle('on', this.auto);
    this.spdBtn = sb('速度 ×' + this.speed, () => { this.speed = this.speed >= 4 ? 1 : this.speed * 2; this.spdBtn.textContent = '速度 ×' + this.speed; }, '戰鬥速度（S）');
    sb('⟲', () => (this.yaw += Math.PI / 2), '視角左轉（[）'); sb('⟳', () => (this.yaw -= Math.PI / 2), '視角右轉（]）');
    sb('撤退', () => { if (confirm('撤退回大地圖？這一戰的戰利品會失去。')) { this.over = true; this.won = false; this.fled = true; this.endTurn && this.endTurn(); } }, '離開戰場');
  }
  refreshUI() {
    if (!this.orderEl) return; this.orderEl.innerHTML = '';
    for (const u of this.order(10)) { const d = el('div', 'oc ' + u.team + (u === this.active ? ' now' : ''), u.name.replace(/^【傳說】|^精英/, '').slice(0, 4)); this.orderEl.append(d); }
    this.info(this.active);
  }
  info(o) {
    if (!this.infoEl) return; o = o || this.active; if (!o) return;
    const st = Object.keys(o.status).map((k) => STATUS_NAME[k]).concat((o.buffs || []).map((b) => b.name)).filter(Boolean), gear = (o.hero ? Object.values(o.hero.equip).filter(Boolean) : o.gear || []);
    this.infoEl.innerHTML = `<b class="${o.team}">${o.name}</b>　${o.level} 級<br>生命 ${Math.max(0, Math.round(o.hp))} / ${o.maxHp}${o.maxMp ? `　內力 ${Math.round(o.mp)} / ${o.maxMp}` : ''}<br>移動 ${o.move}　跳躍 ${o.fly ? '飛' : o.jump}　速度 ${Math.round(o.spd)}${st.length ? '<br><span class="cr">' + st.join('、') + '</span>' : ''}${!o.hero && gear.length ? '<br>身上：' + gear.map((i) => `<span class="c${i.rarity}">${i.name}</span>`).join('、') : ''}`;
  }
  dispose() { this.g.scene.remove(this.group); for (const u of this.units) { u.tag.remove(); for (const [m, o] of u.ink || []) { o.parent && o.parent.remove(o); delete m.userData.ink; } } $('bui').hidden = true; $('bui').querySelectorAll('.bpanel').forEach((x) => x.remove()); this.g.torch.intensity = 0; }
}
// a line for an action's button tooltip
function describeAct(a) {
  if (a.kind === 'steal') return '偷取身旁敵人的銀兩，或直接偷下一件裝備（身法越高越容易）・內力 4';
  const k = { single: '單體', area: a.self ? '自身周圍' : '範圍', line: '直線', dash: '衝刺', blink: '瞬移', buff: '增益', heal: '治療', summon: '召喚' }[a.kind] || '';
  return `${k}${a.range && a.range[1] ? `・射程 ${a.range[0]}–${a.range[1]}` : ''}${a.radius ? `・半徑 ${a.radius}` : ''}${a.length ? `・長 ${a.length}` : ''}${a.mult ? `・威力 ${Math.round(a.mult * 100)}%` : ''}${a.mp ? `・內力 ${a.mp}` : ''}${a.cd ? `・冷卻 ${a.cd} 回合` : ''}`;
}
