// 武林群英傳 - a Diablo II-style action RPG on a world map in the manner of Tactics Ogre. Two modes: the world map
// (walk the roads between places, towns' shops and storehouses, the sects, where the 108 heroes and the 108 legendary
// monsters are) and the field (any place you have reached, entered as a battle map made anew each time, to fight and
// grind). This file is the game: scene, camera, input, both modes, projectiles and drops, the shop, saving.
import * as THREE from 'three';
import { Library } from './rig/rig.js?v=3';
import { World } from './world.js?v=9';
import { FX } from './fx.js?v=5';
import { UI } from './ui.js?v=13';
import { Player, makeEnemy, makeAlly } from './actors.js?v=10';
import { Character } from './rig/rig.js?v=3';
import { CLASSES, skillDef, prereq } from './data/classes.js?v=2';
import { AFFIXES, ENEMIES } from './data/enemies.js?v=3';
import { POTIONS, BASES, UNIQUES } from './data/items.js?v=3';
import { makeItem, makeUnique, potion, value, rollDrops, socketInto } from './items.js?v=3';
import { Auto } from './auto.js?v=13';
import { HEROES, SECTS, heroName, title } from './data/jianghu.js?v=2';
import { NODES, START, route } from './data/atlas.js?v=1';
import { LEGENDS, legendsAt } from './data/legends.js?v=1';
import { genField } from './data/fieldgen.js?v=1';
import { WorldMap } from './worldmap.js?v=1';

const $ = (id) => document.getElementById(id);
const SAVE = 'wlhero_save';
export const INV = 60, STASH = 120;   // backpack and storehouse slots
const LEGEND_BACK = 5 * 60000;        // a beaten legend comes back after this long
const nodeOfHero = (h) => (h.sect && NODES['s_' + h.sect] ? 's_' + h.sect : NODES[h.home] ? h.home : START);

class Game {
  constructor() {
    this.AFFIXES = AFFIXES; this.touch = matchMedia('(pointer: coarse)').matches;
    const R = (this.renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true }));
    R.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); R.outputColorSpace = THREE.SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(38, 1, 0.5, 200); this.zoom = 0.78;
    this.hemi = new THREE.HemisphereLight(0xffe8c8, 0x6a4a2a, 1.3); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffd8a0, 2.2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 80 }); this.sun.shadow.bias = -0.0006; this.scene.add(this.sun, this.sun.target);
    this.torch = new THREE.PointLight(0xffc080, 0, 18, 1.2); this.scene.add(this.torch);
    this.fx = new FX(this.scene); this.ui = new UI(this); this.auto = new Auto(this); this.map = new WorldMap(this);
    this.enemies = []; this.npcs = []; this.items = []; this.shots = []; this.allies = []; this.timers = []; this.time = 0; this.shakeT = 0; this.mode = 'title';
    this.mouse = new THREE.Vector2(); this.ray = new THREE.Raycaster(); this.ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  async boot() {
    this.lib = new Library('models/'); let n = 0; await this.lib.load(() => { $('loading').querySelector('p').textContent = `載入模型與動作… ${++n}/4`; });
    $('loading').hidden = true;
    let saved = null; try { saved = JSON.parse(localStorage.getItem(SAVE)); } catch (e) {}
    this.ui.create(saved, (s) => this.start(s));
    this.input(); this.loop();
  }
  // ---------------------------------------------------------------- a hero into the world
  async start(s) {
    $('title').hidden = true; $('loading').hidden = false; if (document.activeElement) document.activeElement.blur();   // (the name box would keep the keys)
    const fresh = !!s.fresh;
    if (s.fresh) { const C = CLASSES[s.cls], first = C.tree[0].skills[0].id; s = { cls: s.cls, name: s.name, sex: s.sex, hair: C.look.hair === 'bald' && s.sex === 'male' ? null : s.hair, hairDye: [2, 0, 1], skin: '#e8bc98', level: 1, xp: 0, alloc: { str: 0, dex: 0, vit: 0, ene: 0 }, points: 0, spoints: 1, skills: { [first]: 1 }, bar: [first, null, null, null], tree: 2,
      gold: 60, inv: Array(INV).fill(null), stash: Array(STASH).fill(null), equip: C.start ? { weapon: makeItem(1, { rarity: 0, base: C.start }) } : {}, belt: [{ kind: 'hp', n: 4 }, { kind: 'hp', n: 3 }, { kind: 'mp', n: 3 }, { kind: 'mp', n: 2 }], tp: 2, node: START }; }
    s.bar = s.bar || [null, null, null, null]; while (s.bar.length < 4) s.bar.push(null);
    s.inv = s.inv || []; while (s.inv.length < INV) s.inv.push(null);
    s.stash = s.stash || []; while (s.stash.length < STASH) s.stash.push(null);
    s.node = NODES[s.node] ? s.node : START; s.visited = (s.visited || [START]).filter((id) => NODES[id]); s.rep = s.rep || 0; s.prof = s.prof || {};
    // the 108 heroes (renown, level, where they are, when last beaten), the legends beaten, the talk of the 江湖
    this.jh = s.jh && s.jh.heroes && s.jh.heroes.length === HEROES.length ? s.jh : { heroes: HEROES.reduce((a, h) => ((a[h.i] = { rep: h.rep, lv: h.level, down: 0, node: nodeOfHero(h) }), a), []), log: [] };
    this.lg = s.lg || { kills: {}, down: {}, seen: {} };
    this.auto.load(s.auto);
    const ch = new Character(this.lib, s.sex); this.player = new Player(this, ch, s); await this.player.dress(); this.scene.add(ch.root);
    this.ui.buildSkills(); $('hud').hidden = false;
    this.enterWorld();
    $('loading').hidden = true; this.save();
    if (fresh) { this.ui.open.L = 'look'; this.ui.render(); this.say('先打扮一下自己（V 隨時可以再改）'); }
  }
  // ---------------------------------------------------------------- the world map
  clearField() {
    this.ready = false;
    for (const e of this.enemies) { this.scene.remove(e.root); if (e.aura) this.scene.remove(e.aura); }
    for (const it of this.items) this.scene.remove(it.obj); for (const s of this.shots) this.scene.remove(s.obj); this.clearAllies();
    this.enemies = []; this.items = []; this.shots = []; this.timers = []; this.ui.clearLabels();
    if (this.world) { this.world.dispose(); this.world = null; }
  }
  enterWorld() {
    this.clearField(); this.mode = 'world'; this.inTown = NODES[this.player.node].kind === 'town';
    const P = this.player; P.alive = true; P.order = null; P.path = null; P.buffs = {}; P.recalc();
    if (this.inTown) this.townStock(); this.map.show(true); this.ui.area(NODES[P.node].name, '大地圖'); this.save(); this.auto.worldArrive();
  }
  townStock() { this.smithStock = Array.from({ length: 10 }, () => makeItem(Math.max(1, this.player.level + 1), { rarity: Math.random() < 0.5 ? 1 : Math.random() < 0.3 ? 2 : 0 })); }
  // walk the roads to a place: through places been to, the last step may be a new one
  travel(to) {
    const P = this.player; if (this.mode !== 'world' || to === P.node) return false;
    const path = route(P.node, to, (n) => P.visited.includes(n)); if (!path) { this.say('那裡還到不了：先走到它旁邊的地方'); return false; }
    this.trip = { path, i: 0, t: 0 }; return true;
  }
  arrive(id) {
    const P = this.player, N = NODES[id]; P.node = id; this.inTown = N.kind === 'town';
    if (!P.visited.includes(id)) { P.visited.push(id); this.renown(2 + Math.round(N.level / 2), null); this.news(`你來到了${N.name}`); }
    if (this.inTown) this.townStock(); this.ui.area(N.name, '大地圖'); this.save();
  }
  worldUpdate(dt) {
    const T = this.trip;
    if (T) { T.t += dt / 0.45; while (T.t >= 1 && this.trip) { T.t -= 1; T.i++; if (T.i >= T.path.length - 1) { this.trip = null; this.arrive(T.path[T.path.length - 1]); this.auto.worldArrive(); } } }
    this.auto.worldUpdate(dt); this.map.draw(); this.ui.refresh();
    if (this.time - (this.lastJh || 0) > 15) { this.lastJh = this.time; this.jianghuTick(); }
    if (this.time - (this.lastSave || 0) > 20) this.save();
  }
  // ---------------------------------------------------------------- into a place: its battle map, new each time
  async enterNode(id = this.player.node) {
    const N = NODES[id]; if (N.kind === 'town') { this.say('城鎮裡不能練功'); return; } if (id !== this.player.node) return;
    this.map.show(false); if (this.ui.open.R === 'node') this.ui.close('R'); $('loading').hidden = false; this.mode = 'field';
    await this.loadMap(genField(id, (Math.random() * 1e9) | 0));
    $('loading').hidden = true;
  }
  async loadMap(D, at = null) {
    this.clearField();
    const W = (this.world = new World(this.scene, D).build());
    this.scene.background = new THREE.Color(D.sky.bg); this.scene.fog = new THREE.Fog(D.sky.fog, D.sky.fogNear, D.sky.fogFar);
    this.sun.color.set(D.sky.sun); this.sun.intensity = D.sky.sunI; this.hemi.color.set(D.sky.hemi[0]); this.hemi.groundColor.set(D.sky.hemi[1]); this.hemi.intensity = D.sky.hemi[2];
    this.torch.intensity = D.style ? 14 : 0;
    this.heroesHere(W, D); this.legendsHere(W, D);
    const P = this.player; if (!at) at = D.start ? { x: D.start[0] + 3, z: D.start[1] } : { x: W.entrance.x + 3, z: W.entrance.z };
    if (!W.walk(at.x, at.z)) for (let r = 1; r < 8 && !W.walk(at.x, at.z); r++) for (let a = 0; a < 6.28; a += 0.5) if (W.walk(at.x + Math.cos(a) * r, at.z + Math.sin(a) * r)) { at = { x: at.x + Math.cos(a) * r, z: at.z + Math.sin(a) * r }; break; }
    P.p.set(at.x, 0, at.z); P.order = null; P.path = null; this.inTown = false;
    const here = legendsAt(D.node).filter((L) => !(this.lg.down[L.i] > Date.now()));
    this.ui.area(D.name, D.sub); this.say(here.length ? `${D.name}：這裡有傳說魔物「${here.map((L) => L.name).join('」「')}」` : D.name);
    this.exitLock = true; setTimeout(() => (this.exitLock = false), 1500);
    this.camT = P.p.clone(); this.ready = true; this.auto.arrive();
  }
  // packs come to life as the hero nears them (and stay)
  wakePacks() {
    const P = this.player;
    for (const pk of this.world.packs) {
      if (pk.spawned || Math.hypot(pk.x - P.p.x, pk.z - P.p.z) > 42) continue; pk.spawned = true; pk.left = pk.members.length;
      pk.members.forEach(async (id, i) => {
        const a = (i / pk.members.length) * 6.28, r = i === 0 ? 0 : 1.6 + Math.random();
        let x = pk.x + Math.cos(a) * r, z = pk.z + Math.sin(a) * r; if (!this.world.walk(x, z)) { x = pk.x; z = pk.z; }
        const W = this.world, e = await makeEnemy(this, id, pk.level, { champion: i === 0 ? pk.champion : 0, boss: pk.boss && i === 0, x, z });
        if (this.world === W && W.packs.includes(pk)) { e.pack = pk; this.scene.add(e.root); this.enemies.push(e); }
      });
    }
  }
  // a pack somewhere well away from where one comes in
  farSpot(W, min = 30) { const s = W.def.start ? { x: W.def.start[0], z: W.def.start[1] } : W.entrance;
    for (let t = 0; t < 300; t++) { const x = 6 + Math.random() * (W.W - 12), z = 6 + Math.random() * (W.H - 12); if (W.walk(x, z) && Math.hypot(x - s.x, z - s.z) > min) return { x, z }; } return null; }
  // ---------------------------------------------------------------- 江湖: renown, the 108 heroes, the 108 legends
  renown(n, what) {
    const P = this.player, before = title(P.rep); P.rep += n; if (this.mode === 'field') this.num(P.p.x, 2.6, P.p.z, `名聲 +${n}`, 'gold');
    if (what) this.news(`你擊敗了${what}，名聲 +${n}`);
    if (title(P.rep) !== before) this.say(`江湖稱號：${title(P.rep)}`);
  }
  rank() { const r = this.player.rep; return 1 + this.jh.heroes.filter((h) => h.rep > r).length; }
  news(t) { this.jh.log.unshift(t); this.jh.log.length = Math.min(this.jh.log.length, 40); this.ui.news(t); }
  heroesHere(W, D) {
    const now = Date.now(), here = HEROES.filter((h) => { const st = this.jh.heroes[h.i]; return st.node === D.node && st.down < now; }).slice(0, 2);
    for (const h of here) { const at = this.farSpot(W); if (at) W.packs.push({ ...at, level: Math.max(D.level, Math.min(D.level + 8, this.jh.heroes[h.i].lv)), zone: '江湖', members: [h.id], hero: h.i }); }
  }
  legendsHere(W, D) {
    for (const L of legendsAt(D.node)) { if (this.lg.down[L.i] > Date.now()) continue; const at = this.farSpot(W, 40); if (!at) continue;
      this.lg.seen[L.i] = 1; W.packs.push({ ...at, level: L.level, zone: '傳說', members: [L.id, ...Array(3).fill(ENEMIES_SUMMON(L))], legend: L.i }); }
  }
  heroDown(e) {
    const h = HEROES.find((x) => x.i === e.hero), st = this.jh.heroes[e.hero], gain = Math.max(20, Math.round(st.rep * 0.12));
    st.rep = Math.max(0, st.rep - Math.round(gain * 0.6)); st.down = Date.now() + 8 * 60000;
    this.renown(gain, heroName(h)); this.drop({ item: makeItem(e.level + 2, { rarity: Math.random() < 0.25 ? 3 : Math.random() < 0.4 ? 4 : 2 }) }, e.p.x, e.p.z);
    this.say(`${heroName(h)}：「好功夫！後會有期。」`);
  }
  legendDown(e) {
    const L = LEGENDS[e.legend]; this.lg.kills[L.i] = (this.lg.kills[L.i] || 0) + 1; this.lg.down[L.i] = Date.now() + LEGEND_BACK;
    this.renown(Math.round(L.level * 8), '傳說魔物「' + L.name + '」'); this.shake(1);
    if (Math.random() < 0.35 || this.lg.kills[L.i] === 1) { const U = UNIQUES.find((u) => u.legend === L.i); this.drop({ item: makeUnique(U, L.level) }, e.p.x, e.p.z); }
  }
  // the heroes are not idle: they wander from place to place, win renown, and the talk of it goes round
  jianghuTick() {
    const H = this.jh.heroes, now = Date.now();
    for (let k = 0; k < 6; k++) { const i = Math.floor(Math.random() * H.length), st = H[i]; if (st.down > now) continue; st.rep += Math.round(st.lv * (0.3 + Math.random()) * 1.5); if (Math.random() < 0.02) st.lv++;
      if (Math.random() < 0.5) { const ls = NODES[st.node].links.filter((n) => NODES[n].kind !== 'town'); if (ls.length) st.node = ls[Math.floor(Math.random() * ls.length)]; } }
    if (Math.random() < 0.3) {
      const top = HEROES.filter((h) => H[h.i].down < now).sort((a, b) => H[b.i].rep - H[a.i].rep).slice(0, 40), h = top[Math.floor(Math.random() * top.length)]; if (!h) return;
      const N = NODES[H[h.i].node], gain = Math.round(H[h.i].lv * (6 + Math.random() * 8)); H[h.i].rep += gain;
      const L = legendsAt(N.id)[0], deeds = [`在${N.name}挑了一座山寨`, `在${N.name}一連擊敗七名好手`, `在${N.name}與人比武，三招取勝`, `護送鏢車經過${N.name}`, L ? `在${N.name}與傳說魔物「${L.name}」大戰一場` : `在${N.name}除掉了一頭大妖`];
      this.news(`${heroName(h)}${deeds[Math.floor(Math.random() * deeds.length)]}，名聲 +${gain}`);
    }
  }
  async spawnEnemy(id, level, x, z) {
    if (!this.world || !this.world.walk(x, z)) return; const W = this.world, e = await makeEnemy(this, id, level, { x, z }); if (W !== this.world) return;
    this.scene.add(e.root); this.enemies.push(e); this.fx.smoke(x, z, 0.8); e.wake();
  }
  openChest(c, quiet = false) {
    if (!c || c.opened) return; c.opened = true; c.lid.rotation.x = -1.9; this.ui.unlabel('c' + c.x + c.z); if (quiet) return;
    for (const d of rollDrops(c.level, { chest: c.tier, find: this.player.t.find || 0 })) this.drop(d, c.x, c.z);
    this.fx.ring(c.x, c.z, 1.5, 0xffd060, 0.6); this.say(c.tier === 2 ? '打開了首領的寶箱！' : '打開了寶箱');
  }
  // ---------------------------------------------------------------- the loop
  loop() {
    const clock = new THREE.Clock();
    const frame = () => {
      const dt = Math.min(0.05, clock.getDelta()); this.time += dt;
      if (this.mode === 'world' && this.player) this.worldUpdate(dt);
      else if (this.player && this.world && this.ready) { this.update(dt); this.renderer.render(this.scene, this.camera); }
      requestAnimationFrame(frame);
    };
    frame();
  }
  update(dt) {
    const P = this.player, W = this.world;
    if (this.holding && this.time - (this.holdT || 0) > 0.15 && !this.hoverE) { this.holdT = this.time; this.moveToMouse(); }
    this.auto.update(dt); P.update(dt); P.ch.update(dt, this.time);
    if (!this.world) return;   // (the auto may have left for the world map)
    this.wakePacks();
    for (const e of this.enemies) { const d = Math.hypot(e.p.x - P.p.x, e.p.z - P.p.z), near = d < 48; e.root.visible = near; if (near || e.state === 'hunt') { e.update(dt); if (near) e.ch.update(dt, this.time); } }
    for (const a of [...this.allies]) { a.update(dt); a.ch.update(dt, this.time); }
    for (const t of this.timers) t.t -= dt; const due = this.timers.filter((t) => t.t <= 0); this.timers = this.timers.filter((t) => t.t > 0); for (const t of due) t.fn();
    if (!this.world) return;
    this.updateShots(dt); this.fx.update(dt);
    for (const it of [...this.items]) if (it.gold && Math.hypot(it.x - P.p.x, it.z - P.p.z) < 1.1) this.pickUp(it);
    for (const ex of W.exits) { if (ex.spin) ex.spin.rotation.z += dt; if (Math.hypot(ex.x - P.p.x, ex.z - P.p.z) < 1.4 && !this.exitLock && !this.auto.on) this.useExit(ex); }
    for (const c of W.chests) if (!c.opened && Math.hypot(c.x - P.p.x, c.z - P.p.z) < 1.7) this.openChest(c);
    if (this.torch.intensity) this.torch.position.set(P.p.x, 3.2, P.p.z);
    if (W.fire) W.fire.scale.y = 1 + Math.sin(this.time * 9) * 0.15;
    W.reveal(P.p.x, P.p.z, 13);
    this.camera.updateMatrixWorld();
    this.updateCamera(dt); this.updateHover(); this.updateLabels(); this.ui.refresh(); this.ui.automap();
    if (this.time - (this.lastJh || 0) > 15) { this.lastJh = this.time; this.jianghuTick(); }
    if (this.time - (this.lastSave || 0) > 20) this.save();
  }
  // a place cleared (by the auto): back out to the world map
  nodeCleared() { this.news(`清空了${NODES[this.player.node].name}`); this.enterWorld(); }
  updateCamera(dt) {
    const P = this.player; this.camT.lerp(P.p, 1 - Math.pow(0.0005, dt));
    const k = this.ui.open.L === 'look' ? 0.3 : this.zoom, sh = this.shakeT > 0 ? (Math.random() - 0.5) * this.shakeT * 0.6 : 0; this.shakeT = Math.max(0, this.shakeT - dt);
    this.camera.position.set(this.camT.x + 9 * k + sh, 17 * k, this.camT.z + 13 * k + sh); this.camera.lookAt(this.camT.x, 0.6, this.camT.z);
    this.sun.position.set(P.p.x - 14, 30, P.p.z + 8); this.sun.target.position.copy(P.p);
  }
  shake(t) { this.shakeT = Math.max(this.shakeT, t); }
  // ---------------------------------------------------------------- projectiles
  shoot(o) {
    const dx = o.tx - o.x, dz = o.tz - o.z, l = Math.hypot(dx, dz) || 1, obj = this.fx.bolt(o.fx, o.color);
    const s = { ...o, x: o.x + (dx / l) * 0.5, z: o.z + (dz / l) * 0.5, vx: (dx / l) * o.speed, vz: (dz / l) * o.speed, left: o.range, hit: new Set(), obj };
    obj.position.set(s.x, 1.2, s.z); obj.rotation.y = Math.atan2(dx, dz); this.scene.add(obj); this.shots.push(s);
  }
  updateShots(dt) {
    for (const s of this.shots) {
      const st = s.speed * dt; s.x += s.vx * dt; s.z += s.vz * dt; s.left -= st; s.obj.position.set(s.x, 1.2, s.z); if (s.obj.userData.spin) s.obj.userData.spin.rotation.z += dt * 12;
      if (!this.world.walk(s.x, s.z)) { s.left = 0; this.fx.spark(s.x, 1.2, s.z, s.color); continue; }
      const targets = s.team === 'player' ? this.enemies.filter((e) => e.alive) : this.player.alive ? [this.player] : [];
      for (const t of targets) {
        if (s.hit.has(t) || Math.hypot(t.p.x - s.x, t.p.z - s.z) > s.radius + t.radius) continue;
        s.hit.add(t); const r = s.dmg(); if (s.onHit) s.onHit(t, r); else t.hurt(r.d, s.from, { crit: r.crit, slow: s.slow }); this.fx.spark(s.x, 1.2, s.z, s.color);
        if ((s.pierce || 0) < s.hit.size) { s.left = 0; break; }
      }
    }
    this.shots = this.shots.filter((s) => { if (s.left > 0) return true; this.scene.remove(s.obj); return false; });
  }
  // ---------------------------------------------------------------- input
  input() {
    const cv = $('view');
    cv.addEventListener('pointermove', (e) => { this.mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); this.mx = e.clientX; this.my = e.clientY; });
    cv.addEventListener('pointerdown', (e) => {
      if (!this.player || !this.player.alive || this.mode !== 'field') return; this.mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); this.mx = e.clientX; this.my = e.clientY; this.updateHover();
      if (e.button === 2) { this.castAtMouse(this.ui.selSkill); return; }
      const h = this.hoverE;
      if (this.auto.on) this.auto.stop('已改為手動操作');
      if (h && h.exit) this.walkUse(h, () => this.useExit(h.exit), 1);
      else if (h && h.chest) this.walkUse(h, () => this.openChest(h.chest), 1.6);
      else if (h && h.alive) { this.player.order = { type: 'attack', e: h }; this.player.path = null; }
      else { this.holding = true; this.moveToMouse(); }
    });
    addEventListener('pointerup', () => { this.holding = false; });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('wheel', (e) => { this.zoom = Math.max(0.6, Math.min(1.5, this.zoom * (e.deltaY > 0 ? 1.08 : 0.93))); }, { passive: true });
    addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; if (e.code === 'Tab') e.preventDefault(); this.key(e.key.length === 1 ? e.key.toUpperCase() : e.key); });
  }
  key(k) {
    if (!this.player) return; const field = this.mode === 'field';
    if ('QWER'.includes(k) && k.length === 1) { if (field) this.castAtMouse('QWER'.indexOf(k)); }
    else if (k === 'K') this.ui.toggle('tree', 'R');
    else if (k >= '1' && k <= '4') { if (field) this.usePotion(+k - 1); }
    else if (k === 'I') this.ui.toggle('inv', 'L');
    else if (k === 'C') this.ui.toggle('char', 'R');
    else if (k === 'Tab') { if (field) $('automap').hidden = !$('automap').hidden; }
    else if (k === 'T' || k === 'M') { if (field) this.leaveField(); }
    else if (k === 'Z') this.auto.toggle();
    else if (k === 'O') this.ui.toggle('autoPane', 'R');
    else if (k === 'J') this.ui.toggle('jianghu', 'R');
    else if (k === 'B') this.ui.toggle('bestiary', 'R');
    else if (k === 'V') this.ui.toggle('look', 'L');
    else if (k === 'Enter') { if (!field) this.enterNode(); }
    else if (k === 'Escape' || k === ' ') { this.ui.close(); $('automap').hidden = true; }
  }
  mouseGround() { this.ray.setFromCamera(this.mouse, this.camera); const p = new THREE.Vector3(); return this.ray.ray.intersectPlane(this.ground, p) ? p : null; }
  moveToMouse() { const p = this.mouseGround(); if (!p) return; const P = this.player; if (P.order && P.order.type === 'move') { P.order.x = p.x; P.order.z = p.z; P.order.dirty = true; } else { P.order = { type: 'move', x: p.x, z: p.z, dirty: true }; } }
  walkUse(at, use, reach) { this.player.order = { type: 'use', at: { x: at.x, z: at.z }, use, reach }; this.player.path = null; }
  castAtMouse(i) { const h = this.hoverE && this.hoverE.alive ? this.hoverE.p : this.mouseGround(); if (h) this.player.cast(i, h.x, h.z); }
  castAtNearest(i) { let best = null, bd = 14; for (const e of this.enemies) if (e.alive) { const d = Math.hypot(e.p.x - this.player.p.x, e.p.z - this.player.p.z); if (d < bd) { bd = d; best = e; } }
    const P = this.player, t = best ? best.p : { x: P.p.x + Math.sin(P.face) * 5, z: P.p.z + Math.cos(P.face) * 5 }; P.cast(i, t.x, t.z); }
  updateHover() {
    if (!this.player || !this.world) return; let best = null, bd = 1e9; const v = new THREE.Vector3();
    const test = (x, y, z, rad, obj) => { v.set(x, y, z).project(this.camera); const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight, d = Math.hypot(sx - this.mx, sy - this.my); if (d < rad && d < bd) { bd = d; best = obj; } };
    for (const e of this.enemies) if (e.alive && e.root.visible) { test(e.p.x, e.boss ? 2 : 1.1, e.p.z, e.boss ? 80 : 44, e); test(e.p.x, e.boss ? 3.2 : 1.7, e.p.z, e.boss ? 80 : 34, e); }
    for (const ex of this.world.exits) test(ex.x, 1.6, ex.z, 60, { exit: ex, x: ex.x, z: ex.z, name: ex.name, npc: false });
    for (const c of this.world.chests) if (!c.opened) test(c.x, 0.5, c.z, 36, { chest: c, x: c.x, z: c.z, npc: false });
    this.hoverE = best; $('view').classList.toggle('hot', !!(best && best.alive));
    if (best && best.alive) this.hover(best); else if (!this.lockT || this.time > this.lockT) this.ui.target(null);
  }
  hover(e) { this.ui.target(e); this.lockT = this.time + 1.5; }
  // ---------------------------------------------------------------- labels and numbers over the world
  screen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; }
  num(x, y, z, text, cls) { if (this.mode !== 'field') return; const [sx, sy, sz] = this.screen(x, y, z); if (sz < 1) this.ui.num(sx + (Math.random() - 0.5) * 20, sy, text, cls); }
  updateLabels() {
    const P = this.player;
    for (const it of this.items) { const d = this.ui.label('i' + it.uid, it.gold ? `${it.gold} 兩` : it.item.name, it.gold ? 'cg' : 'c' + it.item.rarity, () => this.walkUse(it, () => this.pickUp(it), 1.2));
      const near = Math.hypot(it.x - P.p.x, it.z - P.p.z) < 22; d.hidden = !near; if (near) { const [sx, sy] = this.screen(it.x, 0.5, it.z); d.style.left = sx + 'px'; d.style.top = sy + 'px'; } }
    for (const c of this.world.chests) if (!c.opened) { const d = this.ui.label('c' + c.x + c.z, c.tier === 2 ? '首領寶箱' : '寶箱', 'c2'); const near = Math.hypot(c.x - P.p.x, c.z - P.p.z) < 18; d.hidden = !near; if (near) { const [sx, sy] = this.screen(c.x, 1.1, c.z); d.style.left = sx + 'px'; d.style.top = sy + 'px'; } }
    for (const ex of this.world.exits) { const d = this.ui.label('x' + ex.to, ex.name, 'portal npc'); const [sx, sy] = this.screen(ex.x, 3.4, ex.z); d.style.left = sx + 'px'; d.style.top = sy + 'px'; }
  }
  say(t) { const m = $('msg'); m.textContent = t; m.style.opacity = 1; clearTimeout(this.sayT); this.sayT = setTimeout(() => (m.style.opacity = 0), 2200); }
  // ---------------------------------------------------------------- drops and the inventory
  drop(d, x, z) {
    if (!this.world) return;
    const a = Math.random() * 6.28, r = 0.4 + Math.random() * 1.4; x += Math.cos(a) * r; z += Math.sin(a) * r; if (!this.world.walk(x, z)) { x -= Math.cos(a) * r; z -= Math.sin(a) * r; }
    let obj;
    if (d.gold) { obj = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 10), new THREE.MeshToonMaterial({ color: 0xe8c040 })); obj.position.set(x, 0.05, z); }
    else { const it = d.item, c = it.potion ? (it.potion === 'hp' ? 0xd03020 : it.potion === 'mp' ? 0x2040d0 : 0xe8d090) : [0xd8d4cc, 0x6c8cff, 0xf0d050, 0xc8963a, 0x40d040, 0xd0b080, 0xff9a40][it.rarity];
      obj = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.25), new THREE.MeshToonMaterial({ color: it.rune ? 0x8a4a20 : 0x7a5a3a })); b.position.y = 0.06; obj.add(b);
      const tall = it.rarity >= 2; const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, tall ? 3 : 1.2, 8, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); beam.position.y = tall ? 1.5 : 0.6; obj.add(beam);
      obj.position.set(x, 0, z); }
    this.scene.add(obj); this.items.push({ ...d, x, z, obj, uid: Math.random().toString(36).slice(2) });
    if (d.item && d.item.rarity >= 3 && d.item.rarity <= 4) this.say((d.item.rarity === 4 ? '套裝：' : '傳說之物：') + d.item.name); else if (d.item && d.item.rune) this.say('符文：' + d.item.name);
  }
  pickUp(it) {
    const P = this.player;
    if (it.gold) { P.gold += it.gold; this.num(it.x, 1, it.z, `+${it.gold} 兩`, 'gold'); }
    else if (it.item.potion === 'tp') P.tp++;
    else if (it.item.potion && this.beltAdd(it.item.potion)) {}
    else { const i = P.inv.indexOf(null); if (i < 0) { this.say('行囊滿了'); return; } P.inv[i] = it.item; }
    this.scene.remove(it.obj); this.ui.unlabel('i' + it.uid); this.items = this.items.filter((x) => x !== it); this.ui.render();
  }
  beltAdd(kind) { const P = this.player; let s = P.belt.find((b) => b && b.kind === kind && b.n < 6); if (!s) s = P.belt.find((b) => !b || !b.n); if (!s) return false; if (!s.n) { s.kind = kind; s.n = 0; } s.n++; return true; }
  beltPotion(i) { const P = this.player, it = P.inv[i]; if (this.beltAdd(it.potion)) { P.inv[i] = null; this.ui.render(); } else this.say('腰帶滿了'); }
  usePotion(i) {
    const P = this.player, b = P.belt[i]; if (!b || !b.n || !P.alive) return; b.n--;
    if (b.kind === 'hp') { const h = Math.round(P.maxLife * POTIONS.hp.heal); P.life = Math.min(P.maxLife, P.life + h); this.num(P.p.x, 2, P.p.z, '+' + h, 'heal'); }
    else { P.mana = Math.min(P.maxMana, P.mana + P.maxMana * POTIONS.mp.mana); }
    if (this.mode === 'field') this.fx.ring(P.p.x, P.p.z, 1.6, b.kind === 'hp' ? 0xff5040 : 0x4080ff, 0.5);
  }
  equip(i) {
    const P = this.player, it = P.inv[i]; if (!it || it.potion || it.rune) return; const B = BASES[it.base];
    if (B.lvl > P.level + 1) { this.say(`需要等級 ${B.lvl}`); return; }
    P.inv[i] = P.equip[it.slot] || null; P.equip[it.slot] = it; this.redress();
  }
  unequip(s) { const P = this.player, i = P.inv.indexOf(null); if (i < 0) { this.say('行囊滿了'); return; } P.inv[i] = P.equip[s]; P.equip[s] = null; this.redress(); }
  async redress() { this.player.recalc(); this.ui.render(); await this.player.dress(); this.save(); }   // (after the gear changes)
  // a rune (from the pack) into an item with a free socket (in the pack or worn)
  socket(runeIdx, target) {
    const P = this.player, rune = P.inv[runeIdx], it = target.equip ? P.equip[target.equip] : P.inv[target.inv]; if (!rune || !rune.rune || !it) return;
    if (P.level < rune.level) { this.say(`這個符文需要等級 ${rune.level}`); return; }
    const r = socketInto(it, rune); if (!r) { this.say('這件裝備沒有空的鑲孔'); return; }
    P.inv[runeIdx] = null; if (r !== 'ok') { this.say(`符文之語「${r.name}」！`); this.news(`你鑄成了符文之語「${r.name}」`); } else this.say(`鑲入了${rune.name}`);
    this.redress();
  }
  dropFromInv(i) { const P = this.player; const it = P.inv[i]; if (this.mode !== 'field') { this.say('在大地圖上不能丟東西'); return; } P.inv[i] = null; this.drop({ item: it }, P.p.x, P.p.z); this.ui.render(); }
  sell(i) { const P = this.player, it = P.inv[i]; if (!it) return; P.gold += value(it); P.inv[i] = null; this.ui.render(); }
  buy(it, price, unique) {
    const P = this.player; if (P.gold < price) { this.say('銀兩不夠'); return; }
    let item = it; if (it.potion) { item = potion(it.potion); if (it.potion === 'tp') { P.tp++; P.gold -= price; this.ui.render(); return; } if (this.beltAdd(it.potion)) { P.gold -= price; this.ui.render(); return; } }
    const i = P.inv.indexOf(null); if (i < 0) { this.say('行囊滿了'); return; } P.inv[i] = item; P.gold -= price; if (unique) this.smithStock = this.smithStock.filter((x) => x !== it); this.ui.render();
  }
  addStat(k) { const P = this.player; if (!P.points) return; P.points--; P.alloc[k]++; P.recalc(); this.ui.render(); }
  addSkill(id) {
    const P = this.player, S = skillDef(P.cls, id); if (!P.spoints || !S || P.level < S.req || (P.skills[id] || 0) >= 10) return;
    const pre = prereq(P.cls, id); if (pre && !P.skills[pre]) return;
    P.spoints--; P.skills[id] = (P.skills[id] || 0) + 1;
    if (P.skills[id] === 1 && S.type !== 'passive') { const i = P.bar.indexOf(null); if (i >= 0) P.bar[i] = id; }
    P.recalc(); this.ui.buildSkills(); this.ui.render(); this.save();
  }
  bindSkill(i, id) { const P = this.player, j = P.bar.indexOf(id); if (j >= 0) P.bar[j] = P.bar[i]; P.bar[i] = id; this.ui.buildSkills(); this.ui.render(); this.save(); }
  // ---------------------------------------------------------------- towns' services (on the world map)
  useNpc(n) { if (n.role === 'shop' || n.role === 'smith') this.ui.shop(n); else if (n.role === 'stash') this.ui.stash(); }
  toStash(i) { const P = this.player, j = P.stash.indexOf(null); if (j < 0) { this.say('倉庫滿了'); return false; } P.stash[j] = P.inv[i]; P.inv[i] = null; this.ui.render(); return true; }
  fromStash(j) { const P = this.player, i = P.inv.indexOf(null); if (i < 0) { this.say('行囊滿了'); return; } P.inv[i] = P.stash[j]; P.stash[j] = null; this.ui.render(); }
  stashRare() { const P = this.player; let n = 0; P.inv.forEach((it, i) => { if (it && !it.potion && (it.rarity >= 2 || it.rune || it.sockets) && this.toStash(i)) n++; }); return n; }
  // out of the field (T, the way back, death, the auto): to the world map, at the place
  leaveField() { if (this.mode === 'field') this.enterWorld(); }
  async useExit(ex) { if (this.exitLock) return; this.exitLock = true; setTimeout(() => (this.exitLock = false), 1500); if (ex.to === '@world') this.leaveField(); }
  bossDown(e) { this.say(`${e.name} 倒下了！`); this.shake(1); this.save(); }
  after(t, fn) { this.timers.push({ t, fn }); }
  async summon(S, lvl, tx, tz) {
    const P = this.player, n = Math.max(1, Math.floor(S.count[0] + S.count[1] * (lvl - 1)));
    for (const a of this.allies.filter((a) => a.skill === S.id)) a.die();
    this.fx.ring(P.p.x, P.p.z, 2.5, S.color, 0.8);
    for (let i = 0; i < n + Math.floor(P.t.summonCount || 0); i++) {
      const a = Math.random() * 6.28, x = P.p.x + Math.cos(a) * 1.8, z = P.p.z + Math.sin(a) * 1.8, ok = this.world.walk(x, z);
      const al = await makeAlly(this, S.kind, lvl, ok ? x : P.p.x, ok ? z : P.p.z); if (!this.world) return; al.skill = S.id; al.left = S.dur; this.scene.add(al.root); this.allies.push(al); this.fx.smoke(al.p.x, al.p.z, 0.8);
    }
  }
  removeAlly(a) { this.scene.remove(a.root); if (a.ring) this.scene.remove(a.ring); this.allies = this.allies.filter((x) => x !== a); }
  clearAllies() { for (const a of this.allies) { this.scene.remove(a.root); if (a.ring) this.scene.remove(a.ring); } this.allies = []; }
  removeEnemy(e) { this.scene.remove(e.root); this.enemies = this.enemies.filter((x) => x !== e); }
  died() {   // (with the auto on, it gets up by itself in the nearest town and carries on)
    this.say('你倒下了'); if (this.auto.on) { this.news('你倒下了，回城再戰'); this.auto.need = true; setTimeout(() => this.revive(), 3000); return; }
    setTimeout(() => { $('dead').hidden = false; }, 1800); }
  // back on your feet in the nearest town you have been to, a little poorer
  revive() {
    const P = this.player; $('dead').hidden = true; P.life = P.maxLife; P.mana = P.maxMana; P.gold = Math.floor(P.gold * 0.9); P.busy = 0; P.poison = null; P.shield = 0;
    let best = START, bd = 1e9; for (const id of P.visited) if (NODES[id].kind === 'town') { const r = route(P.node, id); if (r && r.length < bd) { bd = r.length; best = id; } }
    P.node = best; this.enterWorld(); P.life = P.maxLife;
  }
  save() {
    const P = this.player; if (!P) return; this.lastSave = this.time;
    const s = { cls: P.cls, name: P.name, sex: P.sex, hair: P.hair, hairDye: P.hairDye, skin: P.skin, level: P.level, xp: P.xp, alloc: P.alloc, points: P.points, spoints: P.spoints, skills: P.skills, bar: P.bar, tree: 2, gold: P.gold, inv: P.inv, equip: P.equip, belt: P.belt, tp: P.tp, stash: P.stash, look: P.look,
      node: P.node, visited: P.visited, rep: P.rep, prof: P.prof, jh: this.jh, lg: this.lg, life: P.life, mana: P.mana, auto: this.auto.set };
    try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch (e) {}
  }
}
// a legend's minions: what its body calls up
const ENEMIES_SUMMON = (L) => ENEMIES[L.id].summon || 'shanxiao';

const game = new Game(); window.__game = game;
$('revive').onclick = () => game.revive();
game.boot();
