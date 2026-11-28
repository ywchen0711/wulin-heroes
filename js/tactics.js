// 戰場: a turn-based tactical battle in the manner of Tactics Ogre / FFT. A grid of tiles with heights in the land's
// colours; your party on one side, the foes on the other. Units act in order of speed: move (as far as their move,
// climbing no more than their jump), then attack, use a skill of their school, or drink; striking from behind or from
// above hits harder. Every school's skills are read as tactical ones (tac()). The enemies think for themselves, and so
// does your side when auto battle is on.
import * as THREE from 'three';
import { PROPS, PROP_MAT, noise2, rng } from './world.js?v=10';
import { BIOMES } from './data/gen.js?v=2';
import { skillDef } from './data/classes.js?v=2';
import { ENEMIES } from './data/enemies.js?v=3';
import { POTIONS } from './data/items.js?v=3';
import { makeEnemy, makeAlly } from './actors.js?v=11';
import { WEAPONS } from './rig/weapons.js?v=4';

const T = 1.5, HS = 0.5;                       // a tile's width, a height step (metres)
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const RANGED_KINDS = new Set(['anqi', 'shan', 'gong']);
const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const man = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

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
    if (this.hero) for (const id of Object.keys(this.hero.skills || {})) { const S = skillDef(this.hero.cls, id), L = this.hero.lvl(id); if (!S || !L || S.type === 'passive') continue; const t = tac(S, L); if (t) out.push(t); }
    if (this.D) for (const k of this.D.special || []) out.push({ ...SPECIAL[k], boss: this.boss });
    return out;
  }
  ready(a) { return !(this.cds[a.id] > 0) && this.mp >= (a.mp || 0); }
}

export class Battle {
  constructor(g, o) { this.g = g; this.o = o; this.speed = o.speed || 1; this.auto = !!o.auto; this.group = new THREE.Group(); g.scene.add(this.group); this.units = []; this.tweens = []; this.log = []; this.loot = []; this.over = false; this.yaw = 0.78; this.zoom = 1.25; }
  // ---------------------------------------------------------------- the board
  build() {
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
    // tiles: boxes from the ground up, in the land's colours
    const cols = B.colors.map((c) => new THREE.Color(c)), geo = new THREE.BoxGeometry(T * 0.98, 1, T * 0.98); geo.translate(0, 0.5, 0);
    const im = (this.tileMesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff }), this.tiles.length)), m4 = new THREE.Matrix4(), c = new THREE.Color();
    this.tiles.forEach((t, i) => { m4.compose(new THREE.Vector3(...this.xz(t)), new THREE.Quaternion(), new THREE.Vector3(1, 0.3 + t.h * HS, 1)); im.setMatrixAt(i, m4);
      const nv = N(t.x * 0.35 + 50, t.y * 0.35), ci = Math.min(cols.length - 1.001, nv * cols.length); c.copy(t.water ? new THREE.Color(0x3a6a8a) : cols[Math.floor(ci)].clone().lerp(cols[Math.ceil(ci) % cols.length], ci % 1)).multiplyScalar(inside ? 0.55 + t.h * 0.06 : 0.82 + t.h * 0.06 + R() * 0.06); im.setColorAt(i, c); });
    im.receiveShadow = true; im.castShadow = true; this.group.add(im);
    // what blocks a tile: a prop of the land standing on it
    const kinds = inside ? (o.style === 'tomb' ? ['coffin', 'urn', 'stele'] : ['stalag', 'boulder']) : Object.keys(B.props).filter((k) => PROPS[k] && PROPS[k].r > 0 && k !== 'cliff');
    const byKind = {}; for (const t of this.tiles) if (t.block) (byKind[kinds[Math.floor(R() * kinds.length)] || 'rock'] = byKind[kinds[Math.floor(R() * kinds.length)] || 'rock'] || []).push(t);
    for (const [k, list] of Object.entries(byKind)) { const P = PROPS[k] || PROPS.rock, pm = new THREE.InstancedMesh(P.geo(), PROP_MAT, list.length); pm.castShadow = true;
      list.forEach((t, i) => { const [x, , z] = this.xz(t), s = Math.min(1.1, P.size[0] + R() * (P.size[1] - P.size[0])); m4.compose(new THREE.Vector3(x, this.top(t), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R() * 6.28, 0)), new THREE.Vector3(s, s, s)); pm.setMatrixAt(i, m4); }); this.group.add(pm); }
    // a ground plane under it all, and the marks for ranges and the cursor
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(W * T + 30, H * T + 30), new THREE.MeshLambertMaterial({ color: cols[0].clone().multiplyScalar(inside ? 0.25 : 0.6) })); gp.rotation.x = -Math.PI / 2; gp.position.y = -0.02; gp.receiveShadow = true; this.group.add(gp);
    this.marks = {}; for (const [k, col] of [['move', 0x4a90ff], ['atk', 0xff4a3a], ['aoe', 0xffb040], ['ally', 0x60e080]]) { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(T * 0.86, T * 0.86).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.42, depthWrite: false }), this.tiles.length); m.count = 0; m.renderOrder = 2; this.group.add(m); this.marks[k] = m; }
    this.cursor = new THREE.Mesh(new THREE.RingGeometry(T * 0.38, T * 0.48, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })); this.cursor.renderOrder = 3; this.group.add(this.cursor);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe080, transparent: true, depthWrite: false })); this.ring.renderOrder = 3; this.group.add(this.ring);
    // light and air
    const g = this.g, sky = inside ? { bg: 0x050403, fog: 0x0a0806, sun: 0x8090c0, sunI: 0.5, hemi: [0x8a7a6a, 0x201810, 0.8] } : B.sky;
    g.scene.background = new THREE.Color(sky.bg); g.scene.fog = new THREE.Fog(sky.fog, 30, 70); g.sun.color.set(sky.sun); g.sun.intensity = sky.sunI; g.hemi.color.set(sky.hemi[0]); g.hemi.groundColor.set(sky.hemi[1]); g.hemi.intensity = sky.hemi[2];
    g.torch.intensity = inside ? 18 : 0; g.sun.position.set(-12, 30, 10); g.sun.target.position.set(0, 0, 0);
    Object.assign(g.sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 }); g.sun.shadow.camera.updateProjectionMatrix();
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
        spd: 8 + P.dex * 0.06 + (P.t.aspd || 0) * 0.04, move: 4 + ((P.t.move || 0) >= 15 ? 1 : 0), jump: 2, dex: P.dex, dodge: P.dodge || 0, crit: P.crit,
        basic: { id: 'basic', name: '攻擊', kind: 'single', range: RANGED_KINDS.has(kind) ? [2, 5] : kind === 'qiang' ? [1, 2] : [1, 1], melee: !RANGED_KINDS.has(kind), mult: 1, mp: 0, cd: 0 } }));
    }
    for (const f of o.foes) {
      const t = free([W - 1, W - 2, W - 3, W - 4]); if (!t) continue;
      const e = await makeEnemy(g, f.id, f.level, { champion: f.champion || 0, boss: !!f.boss, x: 0, z: 0 }); if (e.aura) { g.scene.remove(e.aura); }
      const D = e.D, ranged = D.ai === 'ranged', rng_ = ranged ? Math.max(2, Math.min(5, Math.round((D.range || 8) / 2))) : 1;
      this.add(new Unit(this, { team: 'enemy', D, E: e, name: e.name, ch: e.ch, x: t.x, y: t.y, hp: Math.round(e.maxLife), maxHp: Math.round(e.maxLife), mp: 0, maxMp: 0, level: f.level, boss: e.boss, legend: e.legend, heroIdx: e.hero, champion: e.champion, xp: e.xp,
        spd: 5 + D.speed * 0.9 * (e.aspd || 1), move: Math.max(3, Math.min(6, Math.round(D.speed))), jump: D.ai === 'hopper' ? 1 : 2, fly: D.ai === 'flyer', dex: 15 + f.level, dodge: 0, crit: 5, armor: e.armor || 0, dmg: e.dmg, fire: e.fireDmg || 0, slowOnHit: e.slowOnHit,
        basic: { id: 'basic', name: '攻擊', kind: 'single', range: [ranged ? 2 : 1, rng_], melee: !ranged, mult: 1, mp: 0, cd: 0, proj: D.proj } }));
    }
  }
  add(u) {
    u.id = this.units.length; this.units.push(u); const ch = u.ch; this.group.add(ch.root); ch.root.position.copy(this.pos(this.tile(u.x, u.y))); ch.root.rotation.y = u.face;
    u.stance = u.hero ? (WEAPONS[u.hero.kind] || WEAPONS.none).stance : u.E ? u.E.stance : 'Idle_Loop'; ch.play(u.stance);
    u.tag = el('div', 'utag ' + u.team, `<b>${u.name}</b><i><s></s></i><i class="mp"><s></s></i>`); $('bui').append(u.tag);
    if (u.legend != null || u.boss || u.heroIdx != null) u.tag.classList.add('big');
  }
  // ---------------------------------------------------------------- the battle, turn by turn
  async run() {
    this.ui(); await sleep(400);
    while (!this.over) {
      const u = this.next(); await this.turn(u); this.check();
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
    for (const k of ['poison', 'burn']) { const s = u.status[k]; if (s) { this.hurt(u, s.dmg, null, { dot: k }); if (--s.turns <= 0) delete u.status[k]; } }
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
    const ch = u.ch; ch.play(u.E ? u.E.walkClip || 'Walk_Loop' : 'Jog_Fwd_Loop', { speed: 1.3 });
    for (let i = 1; i < path.length; i++) { const a = this.pos(path[i - 1]), b = this.pos(path[i]); this.faceTo(u, path[i]); await this.tween(0.22, (k) => { ch.root.position.lerpVectors(a, b, k); ch.root.position.y += Math.sin(k * Math.PI) * (Math.abs(path[i].h - path[i - 1].h) * 0.35 + 0.05); }); }
    const t = path[path.length - 1]; u.x = t.x; u.y = t.y; ch.play(u.stance);
  }
  dashOk(u, from, t) { for (const s of this.area(u, { kind: 'dash' }, from, t)) if (s.block || s.water || (!u.fly && Math.abs(s.h - from.h) > 3)) return false; const o = this.unitAt(t); return !o; }
  async act(u, a, at) {
    const from = this.tile(u.x, u.y); this.faceTo(u, at); u.mp -= a.mp || 0; if (a.cd) u.cds[a.id] = a.cd;
    const clip = a.clip || (u.hero ? (WEAPONS[u.hero.kind] || WEAPONS.none).attacks[0] : u.D.attack[0]);
    if (a.kind !== 'basic' && a.id !== 'basic') this.say(`${u.name}：${a.name}`);
    if (a.kind === 'buff') { u.ch.play(clip, { once: true }); await sleep(450 / this.speed); const mods = {}; for (const [k, v] of Object.entries(a.S.mods)) mods[k] = Array.isArray(v) ? v[0] + v[1] * (a.lvl - 1) : v; (u.buffs = u.buffs || []).push({ name: a.name, mods, turns: a.turns });
      if (mods.shield) u.hp = Math.min(u.maxHp * 1.5, u.hp + mods.shield); this.fx('ring', from, a.color || 0xffe080); await sleep(300 / this.speed); u.ch.play(u.stance); return; }
    if (a.kind === 'heal') { const o = this.unitAt(at) || u; u.ch.play(clip, { once: true }); await sleep(400 / this.speed); const n = Math.round(o.maxHp * a.heal); o.hp = Math.min(o.maxHp, o.hp + n); this.num(o, '+' + n, 'heal'); this.fx('ring', at, 0x80ff90); await sleep(300 / this.speed); u.ch.play(u.stance); return; }
    if (a.kind === 'blink') { this.fx('smoke', from); u.x = at.x; u.y = at.y; u.ch.root.position.copy(this.pos(at)); this.fx('smoke', at); await sleep(300 / this.speed); return; }
    if (a.kind === 'summon') { u.ch.play(clip, { once: true }); await sleep(400 / this.speed); await this.summon(u, a, at); u.ch.play(u.stance); return; }
    if (a.kind === 'dash') { const path = [from, ...this.area(u, a, from, at)]; u.ch.play('Sword_Dash', { once: true });
      for (let i = 1; i < path.length; i++) { const p0 = this.pos(path[i - 1]), p1 = this.pos(path[i]); await this.tween(0.08, (k) => u.ch.root.position.lerpVectors(p0, p1, k)); }
      u.x = at.x; u.y = at.y; const hit = DIRS.map(([dx, dy]) => this.tile(at.x + dx, at.y + dy)).filter(Boolean);
      for (const t of [...path.slice(1, -1), ...hit]) { const o = this.unitAt(t); if (o && o.team !== u.team) this.strike(u, o, a); } await sleep(350 / this.speed); u.ch.play(u.stance); return; }
    // a blow, a shot, an area: the clip, then the hits land
    u.ch.play(clip, { once: true, speed: 1.1 }); await sleep(380 / this.speed);
    const tiles = this.area(u, a, from, at), ranged = a.range && a.range[1] > 1 && !(a.kind === 'area' && a.self);
    if (ranged && a.kind === 'single') await this.shot(from, at, (a.proj && a.proj.color) || a.color || 0xd0d8e0);
    if (a.kind === 'area' || a.kind === 'line') this.fx('ring', a.self ? from : at, a.color || 0xffb060, a.radius || 1);
    for (const t of tiles) { const o = this.unitAt(t); if (o && o.team !== u.team) this.strike(u, o, a); }
    await sleep(420 / this.speed); if (u.alive) u.ch.play(u.stance);
  }
  // damage: the weapon's (or the beast's) roll times the skill, more from above and from behind, less for defence
  calc(u, o, a) {
    const r = u.hero ? u.hero.roll(a.mult || 1) : { d: (u.dmg[0] + Math.random() * (u.dmg[1] - u.dmg[0])) * (a.mult || 1) + (u.fire || 0), crit: Math.random() * 100 < u.crit };
    let d = r.d * (r.crit && !u.hero ? 1.6 : 1), fu = this.tile(u.x, u.y), fo = this.tile(o.x, o.y);
    d *= 1 + Math.max(-0.3, Math.min(0.3, (fu.h - fo.h) * 0.08));
    const dx = u.x - o.x, dy = u.y - o.y, l = Math.hypot(dx, dy) || 1, dot = (Math.sin(o.face) * dx + Math.cos(o.face) * dy) / l, side = dot < -0.5 ? 'back' : dot < 0.5 ? 'side' : 'front';
    d *= side === 'back' ? 1.35 : side === 'side' ? 1.15 : 1;
    const bm = (k) => (o.buffs || []).reduce((s, b) => s + (b.mods[k] || 0), 0);
    if (o.hero) d *= 100 / (100 + o.hero.def + bm('def')) * (1 - Math.min(0.7, ((o.hero.dr || 0) + bm('dr')) / 100)); else d *= 1 - (o.armor || 0);
    d *= 1 + (u.buffs || []).reduce((s, b) => s + (b.mods.dmgPct || 0), 0) / 100;
    const hit = Math.max(25, Math.min(99, 92 + (u.dex - o.dex) * 0.3 - (o.dodge || 0) - bm('dodge') + (side === 'back' ? 15 : 0) - (a.kind === 'area' ? -8 : 0)));
    return { d: Math.max(1, Math.round(d)), crit: r.crit, side, hit };
  }
  strike(u, o, a) {
    const c = this.calc(u, o, a); if (Math.random() * 100 > c.hit) { this.num(o, '閃', 'miss'); return; }
    this.hurt(o, c.d, u, { crit: c.crit, side: c.side });
    if (!o.alive) return;
    const el_ = a.elem || (u.slowOnHit ? 'frost' : null);
    if (el_ === 'frost') o.status.slow = 2; if (el_ === 'freeze' || el_ === 'stun' || (a.S && a.S.stun)) { if (Math.random() < 0.5) o.status.stun = 1; }
    if (el_ === 'fire' || (u.hero && u.hero.t.burnPct)) o.status.burn = { dmg: Math.max(1, Math.round(c.d * 0.2)), turns: 2 };
    if (a.poison || el_ === 'poison') o.status.poison = { dmg: Math.max(1, Math.round(c.d * 0.25)), turns: 3 };
    if (u.hero && u.hero.t.leech) { const n = Math.round(c.d * u.hero.t.leech / 100); if (n) { u.hp = Math.min(u.maxHp, u.hp + n); } }
    if (u.hero) u.hero.practise(a.id === 'basic' ? 1 : 2);
  }
  hurt(o, n, src, opts = {}) {
    o.hp -= n; this.num(o, (opts.crit ? '會心 ' : '') + n + (opts.side === 'back' ? ' 背' : ''), opts.dot ? 'dot' : o.team === 'ally' ? 'hurt' : opts.crit ? 'crit' : 'hit');
    if (o.hp <= 0) this.kill(o, src); else if (!opts.dot && n > o.maxHp * 0.1) o.ch.play('Hit_Chest', { once: true, speed: 1.4 }).then(() => o.alive && o.ch.play(o.stance));
  }
  kill(o, src, quiet = false) {
    o.hp = 0; o.alive = false; o.ch.play('Death01', { once: true }); o.tag.remove(); if (quiet) { this.group.remove(o.ch.root); return; }
    if (o.team === 'enemy') { // experience: most to the one who struck, some to the rest
      const allies = this.units.filter((x) => x.alive && x.hero); for (const x of allies) { const share = x === src ? 1 : 0.35; x.hero.gainXp(Math.round(o.xp * share * Math.max(0.2, 1 - Math.max(0, x.hero.level - o.level - 3) * 0.15))); }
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
  faceTo(u, t) { u.face = Math.atan2((t.x - u.x), (t.y - u.y)); }
  tween(sec, fn) { return new Promise((res) => this.tweens.push({ t: 0, d: sec / this.speed, fn, res })); }
  shot(from, to, color) { const g = this.g, o = g.fx.bolt('dart', color), a = this.pos(from), b = this.pos(to); a.y += 1.2; b.y += 1.1; this.group.add(o); o.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    return this.tween(Math.max(0.12, a.distanceTo(b) / 22), (k) => o.position.lerpVectors(a, b, k)).then(() => this.group.remove(o)); }
  fx(kind, t, color = 0xffe080, r = 1) { const p = this.pos(t); if (kind === 'ring') this.g.fx.ring(p.x, p.z, Math.max(1, r) * T * 0.8, color, 0.5); else this.g.fx.smoke(p.x, p.z, 0.8); }
  num(o, text, cls) { const p = o.ch.root.position.clone(); p.y += 2.2; const s = p.project(this.g.camera); this.g.ui.num((s.x + 1) / 2 * innerWidth + (Math.random() - 0.5) * 16, (1 - s.y) / 2 * innerHeight, text, cls); }
  say(t) { this.g.say(t); }
  focus(u) { this.camGoal = this.pos(this.tile(u.x, u.y)); }
  clearMarks() { for (const m of Object.values(this.marks)) m.count = 0; }
  showMarks(k, tiles) { const m = this.marks[k], m4 = new THREE.Matrix4(); tiles.forEach((t, i) => { const p = this.pos(t); p.y += 0.02; m4.makeTranslation(p.x, p.y, p.z); m.setMatrixAt(i, m4); }); m.count = tiles.length; m.instanceMatrix.needsUpdate = true; }
  update(dt) {
    const g = this.g, sdt = dt * this.speed;
    for (const tw of [...this.tweens]) { tw.t += dt; const k = Math.min(1, tw.t / tw.d); tw.fn(k); if (k >= 1) { this.tweens.splice(this.tweens.indexOf(tw), 1); tw.res(); } }
    for (const u of this.units) { u.ch.update(sdt, g.time); let d = u.face - u.ch.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); u.ch.root.rotation.y += d * Math.min(1, dt * 12 * this.speed); }
    g.fx.update(sdt);
    // the camera: round the board, easing to the one acting
    if (this.camGoal) this.camT.lerp(this.camGoal, 1 - Math.pow(0.02, dt)); this.yawNow = this.yawNow == null ? this.yaw : this.yawNow + (this.yaw - this.yawNow) * Math.min(1, dt * 6);
    const k = 15 * this.zoom; g.camera.position.set(this.camT.x + Math.sin(this.yawNow) * k, 12 * this.zoom + 2, this.camT.z + Math.cos(this.yawNow) * k); g.camera.lookAt(this.camT.x, 0.8, this.camT.z); g.camera.updateMatrixWorld();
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
    const st = Object.keys(o.status).map((k) => ({ slow: '遲緩', stun: '定身', burn: '灼燒', poison: '中毒' })[k]).concat((o.buffs || []).map((b) => b.name)).filter(Boolean);
    this.infoEl.innerHTML = `<b class="${o.team}">${o.name}</b>　${o.level} 級<br>生命 ${Math.max(0, Math.round(o.hp))} / ${o.maxHp}${o.maxMp ? `　內力 ${Math.round(o.mp)} / ${o.maxMp}` : ''}<br>移動 ${o.move}　跳躍 ${o.fly ? '飛' : o.jump}　速度 ${Math.round(o.spd)}${st.length ? '<br>' + st.join('、') : ''}`;
  }
  dispose() { this.g.scene.remove(this.group); for (const u of this.units) u.tag.remove(); $('bui').hidden = true; $('bui').querySelectorAll('.bpanel').forEach((x) => x.remove()); this.g.torch.intensity = 0; }
}
// a line for an action's button tooltip
function describeAct(a) {
  const k = { single: '單體', area: a.self ? '自身周圍' : '範圍', line: '直線', dash: '衝刺', blink: '瞬移', buff: '增益', heal: '治療', summon: '召喚' }[a.kind] || '';
  return `${k}${a.range && a.range[1] ? `・射程 ${a.range[0]}–${a.range[1]}` : ''}${a.radius ? `・半徑 ${a.radius}` : ''}${a.length ? `・長 ${a.length}` : ''}${a.mult ? `・威力 ${Math.round(a.mult * 100)}%` : ''}${a.mp ? `・內力 ${a.mp}` : ''}${a.cd ? `・冷卻 ${a.cd} 回合` : ''}`;
}
