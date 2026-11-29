// 武林群英傳 - a tactical RPG (SLG) on a world map in the manner of Tactics Ogre, with Diablo II's loot. Two modes:
// the world map (walk the roads between places; towns' shops, smiths, storehouses and taverns; the sects; where the 108
// heroes and the 108 legendary monsters are) and battle (any place you have reached: a turn-based fight on a grid
// against what lives there, js/tactics.js). You lead a party of up to eight: beaten heroes may join, hirelings come
// from taverns. This file is the game: scene, input, the party, both modes, the shop, saving.
import * as THREE from 'three';
import { Library } from './rig/rig.js?v=84';
import { FX } from './fx.js?v=86';
import { Sfx } from './sfx.js?v=70';
import { UI } from './ui.js?v=97';
import { Player } from './actors.js?v=92';
import { Character } from './rig/rig.js?v=84';
import { CLASSES, skillDef, prereq } from './data/classes.js?v=83';
import { AFFIXES, ENEMIES } from './data/enemies.js?v=84';
import { POTIONS, BASES, UNIQUES } from './data/items.js?v=84';
import { makeItem, makeUnique, makeRune, potion, value, rollDrops, socketInto } from './items.js?v=84';
import { Auto } from './auto.js?v=95';
import { HEROES, SECTS, SURNAMES, MALE, FEMALE, heroName, title, gangFoes } from './data/jianghu.js?v=84';
import { NODES, START, route } from './data/atlas.js?v=83';
import { LEGENDS, legendsAt } from './data/legends.js?v=83';
import { BIOMES, CAVE_FOES, CAVE_BOSS } from './data/gen.js?v=83';
import { sectFoes } from './data/fieldgen.js?v=83';
import { randomLook } from './rig/looks.js?v=86';
import { WorldMap } from './worldmap.js?v=84';
import { Battle } from './tactics.js?v=86';
import { newGiant, PANGU_BACK } from './data/pangu.js?v=82';

const $ = (id) => document.getElementById(id);
const SAVE = 'wlhero_save', SLOTS = 6, slotKey = (i) => 'wlhero_slot_' + i;   // (several heroes, each in a slot; SAVE: the old single save)
export const INV = 200, STASH = 1000;   // pack and storehouse slots (shared by the party)
const PARTY_MAX = 8, LEGEND_BACK = 5 * 60000;
const SHARED = ['inv', 'stash', 'belt', 'gold', 'tp', 'rep', 'node', 'visited'];   // what the party holds in common (on the leader)
const CLASS_OF = { jian: 'jian', qiang: 'qiang', anqi: 'anqi', dao: 'dao', daopai: 'dao', none: 'quan', fist: 'quan', shan: 'yao' };
const nodeOfHero = (h) => (h.sect && NODES['s_' + h.sect] ? 's_' + h.sect : NODES[h.home] ? h.home : START);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

class Game {
  constructor() {
    this.AFFIXES = AFFIXES; this.touch = matchMedia('(pointer: coarse)').matches;
    const R = (this.renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true }));
    R.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); R.outputColorSpace = THREE.SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(36, 1, 0.5, 200);
    this.hemi = new THREE.HemisphereLight(0xffe8c8, 0x6a4a2a, 1.3); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffd8a0, 2.2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.scene.add(this.sun, this.sun.target);
    this.torch = new THREE.PointLight(0xffc080, 0, 18, 1.2); this.scene.add(this.torch);
    this.fx = new FX(this.scene); this.sfx = new Sfx(); this.ui = new UI(this); this.auto = new Auto(this); this.map = new WorldMap(this);
    this.timers = []; this.time = 0; this.mode = 'title'; this.party = [];
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  async boot() {
    this.lib = new Library('models/'); let n = 0; await this.lib.load(() => { $('loading').querySelector('p').textContent = `載入模型與動作… ${++n}/4`; });
    $('loading').hidden = true;
    try { const old = localStorage.getItem(SAVE); if (old && !localStorage.getItem(slotKey(0)) && JSON.parse(old).party) localStorage.setItem(slotKey(0), old); localStorage.removeItem(SAVE); } catch (e) {}
    // a slot chosen in game ("load"): straight into it
    const want = sessionStorage.getItem('wlhero_load'); sessionStorage.removeItem('wlhero_load');
    if (want != null && this.readSlot(+want)) { this.slot = +want; this.start(this.readSlot(+want)); }
    else this.ui.create(this.slots(), (s, i) => { this.slot = i; this.start(s); });
    this.input(); this.loop();
  }
  // ---------------------------------------------------------------- save slots
  readSlot(i) { try { const d = JSON.parse(localStorage.getItem(slotKey(i))); return d && d.party ? d : null; } catch (e) { return null; } }
  slots() { return Array.from({ length: SLOTS }, (_, i) => this.readSlot(i)); }
  saveTo(i) { this.slot = i; this.save(); this.say(`已存到存檔 ${i + 1}`); this.ui.render(); }
  loadSlot(i) { if (!this.readSlot(i)) return; sessionStorage.setItem('wlhero_load', i); location.reload(); }
  deleteSlot(i) { localStorage.removeItem(slotKey(i)); }
  // ---------------------------------------------------------------- the party
  async member(s) {
    const ch = new Character(this.lib, s.sex), P = new Player(this, ch, { alloc: { str: 0, dex: 0, vit: 0, ene: 0 }, points: 0, spoints: 0, skills: {}, bar: [null, null, null, null], equip: {}, prof: {}, tree: 2, ...s });
    if (this.leader) for (const k of SHARED) Object.defineProperty(P, k, { get: () => this.leader[k], set: (v) => (this.leader[k] = v), configurable: true });
    P.recalc(); await P.dress(); return P;
  }
  // a new companion: a school, a name, a face, the school's first skills, a level near the one given
  newcomer(level, cls = pick(Object.keys(CLASSES)), name = null, sex = Math.random() < 0.7 ? 'male' : 'female', extra = {}) {
    const C = CLASSES[cls], first = C.tree[0].skills[0].id, second = C.tree[1].skills[0].id, look = randomLook(sex);
    name = name || pick(SURNAMES.slice(0, 80)) + pick(sex === 'female' ? FEMALE : MALE) + (Math.random() < 0.5 ? pick(sex === 'female' ? FEMALE : MALE) : '');
    const s = { cls, name, sex, hair: C.look.hair === 'bald' && sex === 'male' ? null : look.hair, skin: look.skin, look: { ...look, hair: undefined, skin: undefined }, level: 1, xp: 0, alloc: { str: 0, dex: 0, vit: 0, ene: 0 }, points: 0, spoints: 0,
      skills: { [first]: 1, [second]: 1 }, bar: [first, second, null, null], equip: C.start ? { weapon: makeItem(Math.max(1, level - 1), { rarity: 0, base: C.start }) } : {}, prof: {}, tree: 2, ...extra };
    // levelled up to where it starts: points spent on its stats and its skills
    const stat = { jian: 'dex', qiang: 'str', anqi: 'dex', dao: 'vit', quan: 'str', yao: 'ene' }[cls];
    for (let L = 2; L <= level; L++) { s.level = L; s.alloc[stat] += 3; s.alloc.vit += 2; const ok = C.tree.flatMap((t) => t.skills).filter((S) => S.req <= L && (s.skills[S.id] || 0) < 10 && (!prereq(cls, S.id) || s.skills[prereq(cls, S.id)])); const S = pick(ok); s.skills[S.id] = (s.skills[S.id] || 0) + 1; }
    return s;
  }
  async join(s, why) {
    if (this.party.length >= PARTY_MAX) { this.say('隊伍已滿（八人）'); return null; }
    const P = await this.member(s); this.party.push(P); this.news(`${P.name}（${P.C.name}）${why || '加入了隊伍'}`); this.ui.render(); this.save(); return P;
  }
  // a hero who left the party (or could not join it) is back in the 江湖, a rival again
  unjoin(i) { if (i == null) return; const st = this.jh.heroes[i]; if (!st) return; st.joined = false; st.down = Date.now() + 8 * 60000; st.node = this.leader.node; }
  leave(P) { if (P === this.leader) return; this.unjoin(P.hero); for (const s of Object.keys(P.equip)) if (P.equip[s]) { const i = this.leader.inv.indexOf(null); if (i >= 0) this.leader.inv[i] = P.equip[s]; } this.party = this.party.filter((x) => x !== P); if (this.player === P) this.player = this.leader; this.say(`${P.name} 離開了隊伍`); this.ui.render(); this.save(); }
  select(P) { this.player = P; this.ui.buildSkills(); this.ui.render(); }
  // ---------------------------------------------------------------- a hero into the world
  async start(s) {
    $('title').hidden = true; $('loading').hidden = false; if (document.activeElement) document.activeElement.blur();
    const fresh = !!s.fresh; let save = s;
    if (fresh) { const C = CLASSES[s.cls], first = C.tree[0].skills[0].id;
      save = { party: [{ cls: s.cls, name: s.name, sex: s.sex, hair: C.look.hair === 'bald' && s.sex === 'male' ? null : s.hair, skin: '#e8bc98', level: 1, xp: 0, skills: { [first]: 1 }, bar: [first, null, null, null], spoints: 1, equip: C.start ? { weapon: makeItem(1, { rarity: 0, base: C.start }) } : {} }],
        gold: 120, inv: Array(INV).fill(null), stash: Array(STASH).fill(null), belt: [{ kind: 'hp', n: 6 }, { kind: 'hp', n: 4 }, { kind: 'mp', n: 4 }, { kind: 'mp', n: 2 }], tp: 0, node: START, visited: [START], rep: 0 }; }
    const L = save.party[0];
    this.leader = null; this.leader = await this.member({ ...L, inv: save.inv || Array(INV).fill(null), stash: save.stash || Array(STASH).fill(null), belt: save.belt || [{ kind: 'hp', n: 4 }, { kind: 'hp', n: 2 }, { kind: 'mp', n: 2 }, null], gold: save.gold || 0, tp: save.tp || 0, rep: save.rep || 0 });
    while (this.leader.inv.length < INV) this.leader.inv.push(null); while (this.leader.stash.length < STASH) this.leader.stash.push(null);
    this.party = [this.leader]; for (const m of save.party.slice(1)) this.party.push(await this.member(m));
    if (fresh) { // two friends from the road to start with
      for (const [cls, why] of [['dao', '一路同行'], ['anqi', '一路同行']].filter(([c]) => c !== s.cls).slice(0, 2)) await this.join(this.newcomer(1, cls), why); }
    this.player = this.leader;
    const P = this.leader; P.node = NODES[save.node] ? save.node : START; P.visited = (save.visited || [START]).filter((id) => NODES[id]);
    this.jh = save.jh && save.jh.heroes && save.jh.heroes.length === HEROES.length ? save.jh : { heroes: HEROES.reduce((a, h) => ((a[h.i] = { rep: h.rep, lv: h.level, down: 0, node: nodeOfHero(h) }), a), []), log: [] };
    this.lg = save.lg || { kills: {}, down: {}, seen: {} }; this.codex = save.codex || { u: {}, s: {}, r: {} }; this.giant = save.giant || newGiant(0); this.battleAuto = !!save.battleAuto; this.battleSpeed = save.battleSpeed || 1;
    this.auto.load(save.auto);
    this.ui.buildSkills(); $('hud').hidden = false;
    this.enterWorld();
    $('loading').hidden = true; this.save();
    if (fresh) { this.ui.open.R = 'party'; this.ui.render(); this.say('你的隊伍：在大地圖上選地點，雙擊前往，按 Enter 開戰'); }
  }
  // ---------------------------------------------------------------- the world map
  enterWorld() {
    if (this.battle) { this.battle.dispose(); this.battle = null; }
    this.mode = 'world'; const P = this.leader; this.inTown = NODES[P.node].kind === 'town';
    for (const m of this.party) { m.alive = true; m.buffs = {}; m.recalc(); m.life = m.maxLife; m.mana = m.maxMana; }   // (rested between battles)
    if (this.inTown) this.townStock(); this.map.show(true); this.ui.area(NODES[P.node].name, '大地圖'); this.save(); this.auto.worldArrive(); this.sfx.music(this.inTown ? 'town' : 'map');
  }
  townStock() { const L = this.leader.level; this.smithStock = Array.from({ length: 10 }, () => makeItem(Math.max(1, L + 1), { rarity: Math.random() < 0.5 ? 1 : Math.random() < 0.3 ? 2 : 0 }));
    const lv = Math.max(1, NODES[this.leader.node].level - 1); this.tavern = Array.from({ length: 3 }, () => this.newcomer(Math.max(1, Math.min(lv, this.leader.level + 1)))); }
  hireCost(s) { return 40 + s.level * s.level * 12; }
  async hire(i) { const s = this.tavern[i], c = this.hireCost(s); if (!s) return; if (this.leader.gold < c) { this.say('銀兩不夠'); return; } if (this.party.length >= PARTY_MAX) { this.say('隊伍已滿'); return; }
    this.leader.gold -= c; this.tavern.splice(i, 1); await this.join(s, `受雇加入（${c} 兩）`); }
  travel(to) {
    const P = this.leader; if (this.mode !== 'world' || to === P.node) return false;
    const path = route(P.node, to, (n) => P.visited.includes(n)); if (!path) { this.say('那裡還到不了：先走到它旁邊的地方'); return false; }
    this.trip = { path, i: 0, t: 0 }; return true;
  }
  arrive(id) {
    const P = this.leader, N = NODES[id]; P.node = id; this.inTown = N.kind === 'town';
    if (!P.visited.includes(id)) { P.visited.push(id); this.renown(2 + Math.round(N.level / 2), null); this.news(`你來到了${N.name}`); }
    if (this.inTown) this.townStock(); this.ui.area(N.name, '大地圖'); this.map.select(id); this.save(); this.sfx.music(this.inTown ? 'town' : 'map');
  }
  worldUpdate(dt) {
    const T = this.trip;
    if (T) { T.t += dt / 0.45; while (T.t >= 1 && this.trip) { T.t -= 1; T.i++; if (T.i >= T.path.length - 1) { this.trip = null; this.arrive(T.path[T.path.length - 1]); this.auto.worldArrive(); } } }
    this.auto.worldUpdate(dt); this.map.draw(); this.ui.refresh(); this.tick();
  }
  tick() { const G = this.giant; if (G && G.dead && Date.now() > G.next) { this.giant = newGiant(G.gen + 1, G.node); this.news(`盤古巨魔再現於${NODES[this.giant.node].name}！（${this.giant.level} 級）`); this.say('盤古巨魔再現！'); }
    if (this.time - (this.lastJh || 0) > 15) { this.lastJh = this.time; this.jianghuTick(); } if (this.time - (this.lastSave || 0) > 20) this.save(); }
  // ---------------------------------------------------------------- into battle: who stands against you here
  foes(id, { legend = null, hero = null, giant = false } = {}) {
    const N = NODES[id], L = N.level, B = BIOMES[N.biome], out = [], n = 3 + Math.min(4, Math.floor(this.party.length * 0.7 + Math.random() * 2)), add = (fid, lv = L, o = {}) => out.push({ id: fid, level: lv, ...o });
    if (giant) { const G = this.giant; add('pangu', G.level, { giant: true, boss: true, hp: G.hp, maxHp: G.maxHp }); add('troll', Math.max(1, G.level - 6)); add('troll', Math.max(1, G.level - 6)); return out; }
    if (legend != null) { const Lg = LEGENDS[legend]; add(Lg.id, Lg.level, { legend: true }); for (let k = 0; k < 3; k++) add(ENEMIES[Lg.id].summon || 'shanxiao', L); return out; }
    if (hero != null) { add(HEROES.find((h) => h.i === hero).id, Math.max(L, this.jh.heroes[hero].lv)); }
    if (N.kind === 'sect') { const k = sectFoes(N.sect); for (let i = 0; i < n; i++) add(pick([k, k, k + '_dart', i > 2 ? k + '_elder' : k])); if (Math.random() < 0.25) add(k + '_master', L + 3, { boss: true }); }
    else if (N.kind === 'cave' || N.kind === 'tomb') { const f = CAVE_FOES[N.kind]; for (let i = 0; i < n; i++) add(pick(f)); if (Math.random() < 0.25) add(pick(CAVE_BOSS), L + 2, { boss: true }); }
    else { const { ids, chief } = gangFoes(N.region), gid = ids[N.gang % ids.length]; for (let i = 0; i < n; i++) add(Math.random() < 0.5 ? gid : pick(B.foes)); if (Math.random() < 0.2) add(chief, L + 2, { boss: true }); }
    if (Math.random() < 0.3 && out.length) out[0].champion = 1;
    // now and then a legend of this place walks in, or a hero who is about
    const lg = legendsAt(id).filter((x) => !(this.lg.down[x.i] > Date.now())); if (legend == null && lg.length && Math.random() < 0.12) { const x = pick(lg); add(x.id, x.level, { legend: true }); }
    return out;
  }
  async enterNode(id = this.leader.node, opts = {}) {
    const N = NODES[id]; if (N.kind === 'town') { this.say('城鎮裡不能開戰'); return; } if (id !== this.leader.node || this.mode !== 'world') return;
    this.map.show(false); this.ui.close(); $('loading').hidden = false; this.mode = 'battle';
    const foes = this.foes(id, opts); for (const f of foes) if (f.legend) this.lg.seen[ENEMIES[f.id].legend] = 1;
    this.sfx.music(opts.giant ? 'giant' : foes.some((f) => f.legend != null || f.boss || f.hero != null || (ENEMIES[f.id] && ENEMIES[f.id].boss)) ? 'boss' : N.kind === 'cave' || N.kind === 'tomb' ? 'cave' : 'battle');   // (盤古 for the giant, 決戰 for the great ones, 幽冥 underground)
    const B = (this.battle = new Battle(this, { giant: !!opts.giant, node: id, kind: N.kind, biome: N.biome, style: N.kind === 'cave' || N.kind === 'tomb' ? N.kind : null, level: N.level, seed: (Math.random() * 1e9) | 0, party: this.party, foes, auto: this.battleAuto || this.auto.on, speed: this.auto.on ? Math.max(2, this.battleSpeed) : this.battleSpeed })); await B.build();
    await B.setup(); $('loading').hidden = true; $('hud').hidden = true; this.sfx.draw();
    this.ui.area(N.name, `${N.level} 級・${foes.length} 名敵人`); if (foes.some((f) => f.legend)) this.say('傳說魔物出現了！');
    await B.run();
    this.battleAuto = B.auto; this.battleSpeed = this.auto.on ? this.battleSpeed : B.speed;
    await this.battleDone(B);
  }
  // when a foe falls: renown for the great ones, the loot set aside for the end
  foeDown(o) {
    const B = this.battle; for (const d of rollDrops(o.level, { boss: o.boss, champion: o.champion, legend: o.legend != null, find: this.leader.t.find || 0 })) B.loot.push(d);
    if (o.giant) this.giantDown(o); else if (o.legend != null) this.legendDown(o); else if (o.heroIdx != null) this.heroDown(o); else if (o.boss) this.renown(Math.round(o.level * 6), o.name); else if (o.champion) this.renown(Math.max(1, Math.round(o.level / 3)), null);
  }
  async battleDone(B) {
    const won = B.won, loot = B.loot, P = this.leader; let gold = 0; const got = [], sold = []; this.sfx.sting(won); if (won && loot.some((d) => d.gold)) setTimeout(() => this.sfx.coins(), 1400);
    const luck = 1 + Math.max(0, ...this.party.map((m) => m.t.goldPct || 0)) / 100;
    // (what was stolen is kept, win or lose)
    for (const d of loot) { if (!won && !d.stolen) continue; if (d.gold) { gold += Math.round(d.gold * luck); continue; } const it = d.item;
      // (a potion with no room on the belt is sold, never carried: a pack full of potions stalled 自動練功)
      if (it.potion && it.potion !== 'tp') { if (!this.beltAdd(it.potion)) { gold += value(it); sold.push(it.name); } continue; } const i = P.inv.indexOf(null); if (i < 0) { gold += value(it); sold.push(it.name); continue; } P.inv[i] = it; got.push(it); this.found(it); }
    // against the giant: whatever the end, the wounds dealt count; experience and silver for them, no loss for falling
    const gf = B.o.giant, dealt = B.giantDealt || 0, G = this.giant;
    if (gf && dealt) { gold += Math.round(dealt * 0.15); for (const m of this.party) m.gainXp(Math.round(dealt * 0.35 / this.party.length * (1 + G.gen * 0.3))); }
    P.gold += gold;
    if (won && !gf) { this.auto.won(P.node); } else if (!B.fled && !won && !gf) { P.gold = Math.floor(P.gold * 0.9); }
    const giantRow = gf ? `<div class="row2"><span>對盤古巨魔造成</span><span class="cg">${dealt} 傷害</span></div><div class="row2"><span>盤古巨魔</span><span>${G.dead ? '已被磨死！' : `剩餘 ${G.hp} / ${G.maxHp}`}</span></div>` : '';
    const rows = gf && !won ? [B.fled ? '<h3>撤退</h3>' : '<h3>不敵</h3>', giantRow, dealt ? `<div class="row2"><span>銀兩</span><span class="cg">+${gold}</span></div>` : '', '<p>盤古巨魔的傷不會好，隨時可以再來把它磨死。</p>'] : won ? [`<h3>勝利</h3>`, giantRow, `<div class="row2"><span>銀兩</span><span class="cg">+${gold}</span></div>`, ...got.map((it) => `<div class="c${it.rarity}">${it.name}</div>`), sold.length ? `<div class="dim">行囊滿了，${sold.length} 件換成了銀兩</div>` : '']
      : [B.fled ? '<h3>撤退</h3>' : '<h3 class="red">全軍覆沒</h3>', B.fled ? '<p>你們退回了大地圖。</p>' : '<p>你們被抬回了最近的城鎮，銀兩少了一成。</p>'];
    if (this.recruitOffer) rows.push(`<p class="cg">${this.recruitOffer.name} 願意追隨你！</p>`);
    await this.ui.result(rows.join(''), this.auto.on ? 1500 : 0);
    if (this.recruitOffer) { const s = this.recruitOffer; this.recruitOffer = null; if (!(await this.join(s, '敗而心服，加入了隊伍'))) this.unjoin(s.hero); }
    $('hud').hidden = false;
    if (!won && !B.fled && !gf) { let best = START, bd = 1e9; for (const id of P.visited) if (NODES[id].kind === 'town') { const r = route(P.node, id); if (r && r.length < bd) { bd = r.length; best = id; } } P.node = best; this.auto.need = true; }
    this.enterWorld();
  }
  // ---------------------------------------------------------------- 江湖: renown, the 108 heroes, the 108 legends
  renown(n, what) {
    const P = this.leader, before = title(P.rep); P.rep += n;
    if (what) this.news(`你擊敗了${what}，名聲 +${n}`);
    if (title(P.rep) !== before) this.say(`江湖稱號：${title(P.rep)}`);
  }
  rank() { const r = this.leader.rep; return 1 + this.jh.heroes.filter((h) => !h.joined && h.rep > r).length; }   // (heroes in your party are not rivals)
  news(t) { this.jh && (this.jh.log.unshift(t), (this.jh.log.length = Math.min(this.jh.log.length, 40))); this.ui.news(t); }
  heroDown(o) {
    const h = HEROES.find((x) => x.i === o.heroIdx), st = this.jh.heroes[o.heroIdx], gain = Math.max(20, Math.round(st.rep * 0.12));
    st.rep = Math.max(0, st.rep - Math.round(gain * 0.6)); st.down = Date.now() + 8 * 60000;
    this.renown(gain, heroName(h)); this.battle.loot.push({ item: makeItem(o.level + 2, { rarity: Math.random() < 0.25 ? 3 : Math.random() < 0.4 ? 4 : 2 }) });
    // beaten fair and square, a hero may follow you
    if (!st.joined && this.party.length < PARTY_MAX && Math.random() < 0.4) { st.joined = true; st.down = 8.64e15;
      this.recruitOffer = this.newcomer(Math.max(1, st.lv - 2), CLASS_OF[h.weapon] || 'jian', `「${h.nick}」${h.name}`, h.female ? 'female' : 'male', { hero: h.i }); }
  }
  // the giant falls at last: the spoils of a long war, and the 江湖 hears of it
  giantDown(o) {
    const G = this.giant, B = this.battle; G.dead = true; G.hp = 0; G.next = Date.now() + PANGU_BACK;
    this.renown(Math.round(G.level * 60 * (1 + G.gen)), '盤古巨魔'); this.news(`${this.leader.name}一行人終於磨死了盤古巨魔！`);
    for (let k = 0; k < 3; k++) B.loot.push({ item: makeItem(G.level + 3, { rarity: 3 }) }); for (let k = 0; k < 2; k++) B.loot.push({ item: makeItem(G.level + 3, { rarity: 4 }) });
    for (let k = 0; k < 3; k++) B.loot.push({ item: makeRune(G.level + 8) }); B.loot.push({ gold: Math.round(G.maxHp * 0.3) });
  }
  legendDown(o) {
    const L = LEGENDS[o.legend]; this.lg.kills[L.i] = (this.lg.kills[L.i] || 0) + 1; this.lg.down[L.i] = Date.now() + LEGEND_BACK;
    this.renown(Math.round(L.level * 8), '傳說魔物「' + L.name + '」');
    if (Math.random() < 0.35 || this.lg.kills[L.i] === 1) { const U = UNIQUES.find((u) => u.legend === L.i); this.battle.loot.push({ item: makeUnique(U, L.level) }); }
  }
  jianghuTick() {
    const H = this.jh.heroes, now = Date.now();
    for (let k = 0; k < 6; k++) { const i = Math.floor(Math.random() * H.length), st = H[i]; if (st.down > now || st.joined) continue; st.rep += Math.round(st.lv * (0.3 + Math.random()) * 1.5); if (Math.random() < 0.02) st.lv++;
      if (Math.random() < 0.5) { const ls = NODES[st.node].links.filter((n) => NODES[n].kind !== 'town'); if (ls.length) st.node = ls[Math.floor(Math.random() * ls.length)]; } }
    if (Math.random() < 0.3) {
      const top = HEROES.filter((h) => H[h.i].down < now && !H[h.i].joined).sort((a, b) => H[b.i].rep - H[a.i].rep).slice(0, 40), h = top[Math.floor(Math.random() * top.length)]; if (!h) return;
      const N = NODES[H[h.i].node], gain = Math.round(H[h.i].lv * (6 + Math.random() * 8)); H[h.i].rep += gain;
      const L = legendsAt(N.id)[0], deeds = [`在${N.name}挑了一座山寨`, `在${N.name}一連擊敗七名好手`, `在${N.name}與人比武，三招取勝`, `護送鏢車經過${N.name}`, L ? `在${N.name}與傳說魔物「${L.name}」大戰一場` : `在${N.name}除掉了一頭大妖`];
      this.news(`${heroName(h)}${deeds[Math.floor(Math.random() * deeds.length)]}，名聲 +${gain}`);
    }
  }
  // ---------------------------------------------------------------- the loop
  loop() {
    const clock = new THREE.Clock();
    const frame = () => {
      const dt = Math.min(0.05, clock.getDelta()); this.time += dt;
      for (const t of this.timers) t.t -= dt; const due = this.timers.filter((t) => t.t <= 0); this.timers = this.timers.filter((t) => t.t > 0); for (const t of due) t.fn();
      requestAnimationFrame(frame);   // (first: a frame that throws must not stop the game)
      if (this.mode === 'world' && this.player) this.worldUpdate(dt);
      else if (this.mode === 'cinema' && this.cinema) { this.cinema.update(dt); if (this.cinema) this.renderer.render(this.scene, this.camera); }
      else if (this.mode === 'battle' && this.battle && this.battle.ready) { this.battle.update(dt); this.renderer.render(this.scene, this.camera); this.tick(); }
    };
    frame();
  }
  // ---------------------------------------------------------------- input
  input() {
    const cv = $('view');
    addEventListener('pointermove', (e) => { this.mx = e.clientX; this.my = e.clientY; });
    cv.addEventListener('pointerdown', (e) => { if (this.mode !== 'battle' || !this.battle) return; if (e.button === 2) this.battle.back(); else this.battle.click(); });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('wheel', (e) => { if (this.battle) this.battle.zoom = Math.max(0.55, Math.min(1.6, this.battle.zoom * (e.deltaY > 0 ? 1.08 : 0.93))); }, { passive: true });
    addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; if (e.code === 'Tab') e.preventDefault(); this.key(e.key.length === 1 ? e.key.toUpperCase() : e.key); });
  }
  key(k) {
    if (!this.player) return; const B = this.mode === 'battle' && this.battle;
    if (B) { if (k === 'A') B.autoBtn.click(); else if (k === 'S') B.spdBtn.click(); else if (k === '[') B.yaw += Math.PI / 2; else if (k === ']') B.yaw -= Math.PI / 2; else if (k === 'Escape') B.back(); return; }
    if (this.mode === 'cinema') { if (k === 'Escape' || k === ' ') this.cinema && this.cinema.finish(); return; }
    if (k === 'Y' && this.mode === 'world') { import('./cinema.js?v=20').then((m) => m.chooseFilm(this)); return; }   // (演武: the duel film)
    if (k === 'K') this.ui.toggle('tree', 'R');
    else if (k === 'I') this.ui.toggle('inv', 'L');
    else if (k === 'C') this.ui.toggle('char', 'R');
    else if (k === 'P') this.ui.toggle('party', 'R');
    else if (k === 'Z') this.auto.toggle();
    else if (k === 'O') this.ui.toggle('autoPane', 'R');
    else if (k === 'J') this.ui.toggle('jianghu', 'R');
    else if (k === 'B') this.ui.toggle('bestiary', 'R');
    else if (k === 'V') this.ui.toggle('look', 'L');
    else if (k === 'Enter') this.enterNode();
    else if (k === 'L') this.ui.toggle('saves', 'R');
    else if (k === 'H' || k === '?') this.ui.toggle('help', 'R');
    else if (k === 'M') this.say(this.sfx.toggle() ? '聲音：開' : '聲音：關');
    else if (k === 'N') this.say(this.sfx.toggleMusic() ? '配樂：開' : '配樂：關');
    else if (k === 'U') this.ui.toggle('sound', 'R');
    else if (k === 'G') this.ui.toggle('codex', 'R');
    else if (k === 'Escape' || k === ' ') this.ui.close();
  }
  say(t) { const m = $('msg'); m.textContent = t; m.style.opacity = 1; clearTimeout(this.sayT); this.sayT = setTimeout(() => (m.style.opacity = 0), 2200); }
  num() {}
  // ---------------------------------------------------------------- the pack, the belt, gear
  // a potion onto the belt: onto a stack of its kind, else an empty slot - but no kind takes more than its share of slots
  // (red three, blue two), so the belt never fills up with one kind and leaves nowhere for the other
  beltRoom(kind) { const P = this.leader, max = { hp: 3, mp: 2, tp: 1 }[kind] || 2; return P.belt.some((b) => b && b.kind === kind && b.n > 0 && b.n < 9) || (P.belt.filter((b) => b && b.n && b.kind === kind).length < max && P.belt.some((b) => !b || !b.n)); }
  beltAdd(kind) { const P = this.leader, max = { hp: 3, mp: 2, tp: 1 }[kind] || 2; let s = P.belt.find((b) => b && b.kind === kind && b.n < 9);
    if (!s && P.belt.filter((b) => b && b.n && b.kind === kind).length < max) { const i = P.belt.findIndex((b) => !b || !b.n); if (i >= 0) { s = P.belt[i] = { kind, n: 0 }; } }
    if (!s) return false; s.n++; return true; }
  // the belt: potions back into the pack, or sold (in a town)
  beltTake(i, all) { const P = this.leader, b = P.belt[i]; if (!b || !b.n) return; let n = all ? b.n : 1, moved = 0;
    while (n-- > 0) { const j = P.inv.indexOf(null); if (j < 0) { this.say('行囊滿了'); break; } P.inv[j] = potion(b.kind); b.n--; moved++; } if (moved) this.say(`取下 ${moved} 瓶`); this.ui.render(); this.ui.refresh(); this.save(); }
  beltSell(i, all) { const P = this.leader, b = P.belt[i]; if (!b || !b.n) return; if (!this.inTown || this.mode !== 'world') { this.say('要在城鎮裡才能賣'); return; }
    const n = all ? b.n : 1, g = POTIONS[b.kind].value * n; b.n -= n; P.gold += g; this.say(`賣出 ${n} 瓶，得 ${g} 兩`); this.ui.render(); this.ui.refresh(); this.save(); }
  // the pack in order: best first, then by kind of thing, potions and runes last
  sortInv(which = 'inv') { const P = this.leader, size = which === 'inv' ? INV : STASH, w = (it) => (it.potion ? -2 : it.rune ? -1 : it.rarity * 10) * 1000 + (it.level || 0);
    const order = ['weapon', 'body', 'head', 'acc', 'arms', 'legs', 'feet', 'amulet', 'ring']; const list = P[which].filter(Boolean).sort((a, b) => w(b) - w(a) || order.indexOf(a.slot) - order.indexOf(b.slot) || (a.rune && b.rune ? b.k - a.k : 0));
    P[which] = [...list, ...Array(size - list.length).fill(null)]; this.ui.render(); }
  // many at once (the filtered ones): into the storehouse, back to the pack, sold
  stashMany(idx) { let n = 0; for (const i of idx) if (this.leader.inv[i] && this.toStash(i)) n++; this.say(`存入 ${n} 件`); this.ui.render(); }
  fetchMany(idx) { const P = this.leader; let n = 0; for (const j of idx) { if (!P.stash[j]) continue; const i = P.inv.indexOf(null); if (i < 0) { this.say('行囊滿了'); break; } P.inv[i] = P.stash[j]; P.stash[j] = null; n++; } this.say(`取回 ${n} 件`); this.ui.render(); }
  sellMany(idx) { const P = this.leader; let n = 0, g = 0; for (const i of idx) { const it = P.inv[i]; if (!it || it.rarity >= 3 && !it.rune) continue; g += value(it); P.inv[i] = null; n++; } P.gold += g; this.say(`賣出 ${n} 件，得 ${g} 兩`); this.ui.render(); }
  // the 寶物譜: which uniques, set pieces and runewords have been had
  found(it) { if (!it || it.potion || it.rune) return; const C = this.codex; if (it.rarity === 3) C.u[it.name] = 1; if (it.set) (C.s[it.set] = C.s[it.set] || {})[it.piece] = 1; if (it.rw) C.r[it.rw] = 1; }
  beltPotion(i) { const P = this.leader, it = P.inv[i]; if (this.beltAdd(it.potion)) { P.inv[i] = null; this.ui.render(); } else this.say('腰帶滿了'); }
  usePotion() {}
  equip(i) {
    const P = this.player, it = P.inv[i]; if (!it || it.potion || it.rune) return; const B = BASES[it.base];
    if (B.lvl > P.level + 1) { this.say(`需要等級 ${B.lvl}`); return; }
    P.inv[i] = P.equip[it.slot] || null; P.equip[it.slot] = it; this.redress();
  }
  // 自動換裝: for each member, every piece in the pack is tried in its slot (the school's own weapon only); a swap that makes
  // the member stronger by enough is kept, until none does. Strength: damage per turn times how much it takes to fell them
  power(P) { const t = P.t, [a, b] = P.wdmg, stat = P[P.C.basic.stat] || 0, fx = ['bleed', 'paralyze', 'poisonHit', 'burnHit', 'freezeHit', 'crush', 'double', 'cleave', 'execute', 'pierce', 'curse', 'weaken', 'silence'].reduce((s, k) => s + (t[k] || 0), 0);
    const off = ((a + b) / 2 * (1 + stat * 0.012 + (t.dmgPct || 0) / 100) * (1 + P.crit / 100 * 0.8) + (t.fire || 0) * 0.6 + (t.frostDmg || 0) * 0.6 + (t.trueDmg || 0)) * P.aspd * (1 + fx / 300) * (1 + (t.leech || 0) / 200);
    const def = P.maxLife * (1 + P.def / (P.def + 60)) / (1 - P.dr / 100) * (1 + P.dodge / 100 + P.block / 200) * (1 + (t.spdT || 0) * 0.05) + P.maxMana * 0.15;
    return off * def; }
  autoEquip(quiet = false) { const L = this.leader, inv = L.inv, who = new Set(); let n = 0;
    for (const P of this.party || [L]) for (let pass = 0; pass < 12; pass++) {
      const life = P.life, mana = P.mana, base = this.power(P); let best = null, bv = base * 1.015;
      inv.forEach((it, i) => { if (!it || it.potion || it.rune || !it.slot || !BASES[it.base] || BASES[it.base].lvl > P.level + 1) return;
        if (it.slot === 'weapon' && (P.C.fists || it.kind !== P.C.weapon)) return;
        const old = P.equip[it.slot]; P.equip[it.slot] = it; P.recalc(); const v = this.power(P); P.equip[it.slot] = old; if (v > bv) { bv = v; best = i; } });
      P.recalc(); P.life = life; P.mana = mana; if (best == null) break;
      const it = inv[best]; inv[best] = P.equip[it.slot] || null; P.equip[it.slot] = it; P.recalc(); P.life = Math.min(life, P.maxLife); P.mana = Math.min(mana, P.maxMana); n++; who.add(P);
      if (!quiet) this.news(`${P.name} 換上了「${it.name}」`);
    }
    for (const P of who) P.dress && P.dress(); if (n) { this.ui.render(); this.save(); } return n; }
  unequip(s) { const P = this.player, i = P.inv.indexOf(null); if (i < 0) { this.say('行囊滿了'); return; } P.inv[i] = P.equip[s]; P.equip[s] = null; this.redress(); }
  async redress() { this.player.recalc(); this.ui.render(); await this.player.dress(); this.save(); }   // (after the gear changes)
  socket(runeIdx, target) {
    const P = this.player, rune = P.inv[runeIdx], it = target.equip ? P.equip[target.equip] : P.inv[target.inv]; if (!rune || !rune.rune || !it) return;
    if (P.level < rune.level) { this.say(`這個符文需要等級 ${rune.level}`); return; }
    const r = socketInto(it, rune); if (!r) { this.say('這件裝備沒有空的鑲孔'); return; }
    P.inv[runeIdx] = null; if (r !== 'ok') { this.found(it); this.say(`符文之語「${r.name}」！`); this.news(`你鑄成了符文之語「${r.name}」`); } else this.say(`鑲入了${rune.name}`);
    this.redress();
  }
  dropFromInv(i) { const P = this.leader; P.inv[i] = null; this.ui.render(); }
  sell(i) { const P = this.leader, it = P.inv[i]; if (!it) return; P.gold += value(it); P.inv[i] = null; this.ui.render(); }
  buy(it, price, unique) {
    const P = this.leader; if (P.gold < price) { this.say('銀兩不夠'); return; }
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
  useNpc(n) { if (n.role === 'shop' || n.role === 'smith') this.ui.shop(n); else if (n.role === 'stash') this.ui.stash(); else if (n.role === 'tavern') { this.ui.open.R = 'tavern'; this.ui.render(); } }
  toStash(i) { const P = this.leader, j = P.stash.indexOf(null); if (j < 0) { this.say('倉庫滿了'); return false; } P.stash[j] = P.inv[i]; P.inv[i] = null; this.ui.render(); return true; }
  fromStash(j) { const P = this.leader, i = P.inv.indexOf(null); if (i < 0) { this.say('行囊滿了'); return; } P.inv[i] = P.stash[j]; P.stash[j] = null; this.ui.render(); }
  stashRare() { const P = this.leader; let n = 0; P.inv.forEach((it, i) => { if (it && !it.potion && (it.rarity >= 2 || it.rune || it.sockets) && this.toStash(i)) n++; }); return n; }
  after(t, fn) { this.timers.push({ t, fn }); }
  died() {}
  bossDown() {}
  save() {
    const P = this.leader; if (!P) return; this.lastSave = this.time;
    const mem = (m) => ({ cls: m.cls, name: m.name, sex: m.sex, hair: m.hair, hairDye: m.hairDye, skin: m.skin, look: m.look, level: m.level, xp: m.xp, alloc: m.alloc, points: m.points, spoints: m.spoints, skills: m.skills, bar: m.bar, tree: 2, equip: m.equip, prof: m.prof, hero: m.hero });
    const s = { meta: { name: P.name, cls: P.cls, level: P.level, where: NODES[P.node] ? NODES[P.node].name : '', party: this.party.length, rep: P.rep, time: Date.now() }, party: this.party.map(mem), inv: P.inv, stash: P.stash, belt: P.belt, gold: P.gold, tp: P.tp, rep: P.rep, node: P.node, visited: P.visited, jh: this.jh, lg: this.lg, giant: this.giant, codex: this.codex, auto: this.auto.set, battleAuto: this.battleAuto, battleSpeed: this.battleSpeed };
    try { localStorage.setItem(slotKey(this.slot || 0), JSON.stringify(s)); } catch (e) { this.say('存檔失敗：瀏覽器空間不足'); }
  }
}

const game = new Game(); window.__game = game;
$('revive').onclick = () => game.revive && game.revive();
game.boot();
