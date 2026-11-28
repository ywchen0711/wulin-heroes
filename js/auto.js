// 自動練功、自動撿寶: the hero plays itself. Each moment it decides, in order: drink a potion if low; go back to town to
// sell and restock if the pack is full or the red potions are gone; fight the nearest enemy in range (skills by the
// situation: area skills on crowds, ranged skills at a distance, poison on the unpoisoned); pick up the loot the
// settings want; open chests; otherwise walk on to the next camp. When the place is cleared it goes back out to the
// world map and in again (grinding the same place), or, after a few times, walks on to a new place next to those been
// to, not too far above its level. When the pack is full or the red potions are gone it walks to the nearest town,
// sells, stores, restocks, and walks back. A click on the ground takes the hero back by hand.
import { POTIONS } from './data/items.js?v=3';
import { NODES, route } from './data/atlas.js?v=1';
import { potion } from './items.js?v=3';
import { RANGED } from './actors.js?v=10';
import { skillDef } from './data/classes.js?v=2';

export const AUTO_DEFAULT = { ver: 2, range: 80, travel: true, gap: 2, repeat: 3, hp: 45, mp: 25, skills: [true, true, true, true], avoidBoss: true, advance: true, stash: true,
  loot: { gold: true, potion: true, r0: true, r1: true, r2: true, r3: true }, sellFull: true, refill: true, sell: { r0: true, r1: true } };
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Auto {
  constructor(g) { this.g = g; this.on = false; this.clears = {}; this.wait = 0; this.set = structuredClone(AUTO_DEFAULT); this.think = 0; this.drinkT = 0; this.state = 'field'; this.stuck = { t: 0, x: 0, z: 0 }; this.skip = new Map(); this.chase = null; }
  load(s) { if (!s) return; this.set = { ...structuredClone(AUTO_DEFAULT), ...s, loot: { ...AUTO_DEFAULT.loot, ...(s.loot || {}) }, sell: { ...AUTO_DEFAULT.sell, ...(s.sell || {}) } };
    if (s.ver !== 2) { this.set.loot = { ...AUTO_DEFAULT.loot }; this.set.stash = true; this.set.ver = 2; } }   // (older saves: pick up everything)
  toggle(v = !this.on) {
    const g = this.g, P = g.player; this.on = !!(v && P && P.alive); this.state = 'field'; this.need = false;
    if (this.on) { if (NODES[P.node].kind !== 'town') this.home = P.node; if (g.mode === 'field') this.anchor = { x: P.p.x, z: P.p.z }; this.wait = 0.3; g.say('自動練功：開'); } else { g.say('自動練功：關'); }
    g.ui.autoState(this.on);
  }
  // ---------------------------------------------------------------- on the world map
  worldArrive() { this.wait = 0.8; }
  worldUpdate(dt) {
    const g = this.g, P = g.player, S = this.set; if (!this.on || g.trip || !P) return;
    if ((this.wait -= dt) > 0) return; this.wait = 0.5;
    const here = NODES[P.node], full = P.inv.indexOf(null) < 0, noRed = !P.belt.some((b) => b && b.kind === 'hp' && b.n > 0);
    if ((full && S.sellFull) || (noRed && S.refill)) this.need = true;
    if (this.need) {
      if (here.kind === 'town') { this.services(); this.need = false; this.wait = 1.2; return; }
      let best = null, bd = 1e9; for (const id of P.visited) if (NODES[id].kind === 'town') { const r = route(P.node, id, (n) => P.visited.includes(n)); if (r && r.length < bd) { bd = r.length; best = id; } }
      if (best) { g.say(`自動：回${NODES[best].name}補給`); g.travel(best); } else this.stop('附近沒有去過的城鎮'); return;
    }
    if (!this.home || here.kind === 'town') { // back to where it grinds (or the nearest place to grind)
      if (this.home && this.home !== P.node) { g.travel(this.home); return; }
      const n = here.links.find((x) => P.visited.includes(x) && NODES[x].kind !== 'town') || here.links[0]; this.home = n; g.travel(n); return;
    }
    if (this.home !== P.node) { g.travel(this.home); return; }
    // cleared here enough times: on to a new place next to those been to (not too strong), else in again
    if (S.travel && (this.clears[P.node] || 0) >= S.repeat) {
      let best = null, bd = 1e9; const been = new Set(P.visited);
      for (const id of P.visited) for (const n of NODES[id].links) if (!been.has(n) && NODES[n].level <= P.level + S.gap) { const r = route(P.node, n, (x) => been.has(x)); const sc = (r ? r.length : 99) + (NODES[n].kind === 'town' ? 3 : 0); if (sc < bd) { bd = sc; best = n; } }
      if (best) { this.home = NODES[best].kind === 'town' ? this.home : best; g.say(`自動：前往新地點${NODES[best].name}`); g.travel(best); if (NODES[best].kind === 'town') this.clears[P.node] = 0; return; }
    }
    g.enterNode();
  }
  // in a town: sell what the settings say, store the good things, buy potions and charms
  services() {
    const g = this.g, P = g.player, S = this.set;
    let sold = 0; P.inv.forEach((it, i) => { if (it && !it.potion && !it.rune && !it.sockets && it.rarity <= 1 && S.sell['r' + it.rarity]) { g.sell(i); sold++; } });
    const stored = S.stash ? g.stashRare() : 0;
    let bought = 0; for (let k = 0; k < 24 && P.gold >= POTIONS.hp.value && this.beltRoom('hp') && P.belt.filter((b) => b && b.kind === 'hp').reduce((s, b) => s + b.n, 0) < 12; k++) { g.buy(potion('hp'), POTIONS.hp.value); bought++; }
    for (let k = 0; k < 12 && P.gold >= POTIONS.mp.value && this.beltRoom('mp') && P.belt.filter((b) => b && b.kind === 'mp').reduce((s, b) => s + b.n, 0) < 6; k++) { g.buy(potion('mp'), POTIONS.mp.value); bought++; }
    if (P.inv.indexOf(null) < 0) { P.inv.forEach((it, i) => { if (it && !it.potion && it.rarity <= 2 && !it.rune) g.sell(i); }); }   // (still full: the yellow go too)
    g.say(`自動補給：賣出 ${sold} 件，存入 ${stored} 件，買了 ${bought} 瓶藥`);
  }
  // just arrived on a map (by an exit or a portal): start afresh where we stand
  arrive() { this.skip.clear(); this.chase = null; if (this.on && this.state === 'field') this.anchor = { x: this.g.player.p.x, z: this.g.player.p.z }; }
  stop(why) { if (!this.on) return; this.on = false; this.g.ui.autoState(false); if (why) this.g.say(why); }
  update(dt) {
    const g = this.g, P = g.player, S = this.set; if (!this.on || !P || !g.ready) return;
    if (!P.alive) return;   // (main gets it up again)
    this.drinkT -= dt; this.think -= dt;
    // potions first, whatever else is going on
    if (this.drinkT <= 0 && P.life < (P.maxLife * S.hp) / 100) { const i = P.belt.findIndex((b) => b && b.kind === 'hp' && b.n > 0); if (i >= 0) { g.usePotion(i); this.drinkT = 1.2; } }
    if (this.drinkT <= 0 && P.mana < (P.maxMana * S.mp) / 100) { const i = P.belt.findIndex((b) => b && b.kind === 'mp' && b.n > 0); if (i >= 0) { g.usePotion(i); this.drinkT = 1.2; } }
    if (this.think > 0) return; this.think = 0.2;
    // out to restock?
    const full = P.inv.indexOf(null) < 0, noRed = !P.belt.some((b) => b && b.kind === 'hp' && b.n > 0);
    if (((full && S.sellFull) || (noRed && S.refill)) && !this.fighting(6)) { this.need = true; g.leaveField(); return; }
    // anything chased too long without getting anywhere (out of reach behind rocks) is left alone a while
    for (const [k, t] of this.skip) if (g.time > t) this.skip.delete(k);
    const giveUp = (obj, life, limit) => { const c = this.chase; if (!c || c.obj !== obj) { this.chase = { obj, t: g.time, life }; return false; }
      if (life !== c.life) { c.life = life; c.t = g.time; return false; } if (g.time - c.t > limit) { this.skip.set(obj, g.time + 20); this.chase = null; P.order = null; return true; } return false; };
    // loot lying right here first, even in a fight (a step or two)
    const close = this.lootTarget(4); if (close && !giveUp(close, 0, 4)) { if (!(P.order && P.order.loot === close)) { g.walkUse(close, () => g.pickUp(close), 1.2); P.order.loot = close; } return; }
    // a chest close by
    const ch = this.chestTarget(this.set.range + 6); if (ch && !this.fighting(5) && !giveUp(ch, 0, 8)) { if (!(P.order && P.order.chest === ch)) { g.walkUse(ch, () => g.openChest(ch), 1.6); P.order.chest = ch; } return; }
    // fight
    const e = this.pick();
    if (e && !giveUp(e, e.life, 8)) return this.fight(e);
    // loot
    const it = this.lootTarget(); if (it && !giveUp(it, 0, 6)) { if (!(P.order && P.order.loot === it)) { g.walkUse(it, () => g.pickUp(it), 1.2); P.order.loot = it; } return; }
    // move on
    this.explore(dt);
  }
  fighting(r) { const P = this.g.player; return this.g.enemies.some((e) => e.alive && e.state === 'hunt' && near(e.p, P.p) < r); }
  // the nearest enemy worth fighting: in range of the anchor, or already coming at us
  pick() {
    const g = this.g, P = g.player, A = this.anchor || P.p, R = this.set.range; let best = null, bd = 1e9;
    for (const e of g.enemies) {
      if (!e.alive || !e.root.visible || this.skip.has(e)) continue; const d = near(e.p, P.p);
      if ((e.boss || e.hero != null) && this.set.avoidBoss && e.state !== 'hunt') continue;
      if (near(e.p, A) > R + 6 && !(e.state === 'hunt' && d < 10)) continue;
      const w = d - (e.state === 'hunt' ? 3 : 0); if (w < bd) { bd = w; best = e; }
    }
    return best;
  }
  fight(e) {
    const g = this.g, P = g.player, d = near(e.p, P.p), C = P.C;
    if (P.busy <= 0.05) {
      const crowd = g.enemies.filter((o) => o.alive && near(o.p, P.p) < 4).length;
      const crowdAt = (q, r) => g.enemies.filter((o) => o.alive && near(o.p, q.p) < r).length;
      for (let i = 0; i < P.bar.length; i++) {
        const id = P.bar[i], S = id && skillDef(P.cls, id); if (!S || S.type === 'passive' || !P.lvl(id) || this.set.skills[i] === false || (P.cds[S.id] || 0) > 0 || P.mana < S.mana + 2) continue;
        // only when the skill can reach it: in its range, with nothing in the way (else just walk up first)
        let use = false; const seen = g.world.clear(P.p.x, P.p.z, e.p.x, e.p.z);
        if (S.type === 'aoe' || S.type === 'cone') use = crowd >= 2 && d < (S.radius || 3) + 0.5;
        else if (S.type === 'line') use = d < S.length && seen;
        else if (S.type === 'proj') use = seen && d < S.range * 0.85 && (S.poison ? !e.poison : d > 3 || RANGED.has(P.kind) || crowd >= 2);
        else if (S.type === 'dash') use = seen && d > 5 && d < S.dist + 1 && !e.boss;
        else if (S.type === 'blink') use = P.life < P.maxLife * 0.35 && crowd >= 2;
        else if (S.type === 'buff') use = !P.buffs[S.id] && d < 9;
        else if (S.type === 'heal') use = P.life < P.maxLife * 0.55;
        else if (S.type === 'summon') use = !g.allies.some((a) => a.alive && a.skill === S.id) && d < 15;
        else if (S.type === 'rain') use = seen && d < S.range && (crowdAt(e, S.radius) >= 2 || e.champion || e.boss);
        if (use) { const tx = S.type === 'blink' ? P.p.x - (e.p.x - P.p.x) : e.p.x, tz = S.type === 'blink' ? P.p.z - (e.p.z - P.p.z) : e.p.z; if (P.cast(i, tx, tz)) return; }
      }
    }
    if (!(P.order && P.order.type === 'attack' && P.order.e === e)) { P.order = { type: 'attack', e }; P.path = null; }
  }
  wants(it) { const L = this.set.loot; if (it.gold) return L.gold; if (it.item.potion) return L.potion; return L['r' + it.item.rarity]; }
  lootTarget(within = null) {
    const g = this.g, P = g.player, full = P.inv.indexOf(null) < 0; let best = null, bd = within || this.set.range + 12;
    for (const it of g.items) { if (!this.wants(it) || this.skip.has(it)) continue; if (full && it.item && !it.item.potion) continue; if (it.item && it.item.potion && it.item.potion !== 'tp' && !this.beltRoom(it.item.potion) && full) continue;
      const d = near(it, P.p); if (d < bd && (!this.anchor || near(it, this.anchor) < this.set.range + 10)) { bd = d; best = it; } }
    return best;
  }
  chestTarget(r) { const g = this.g, P = g.player, A = this.anchor || P.p; let best = null, bd = 1e9;
    for (const c of g.world.chests) { if (c.opened || this.skip.has(c) || near(c, A) > r) continue; const d = near(c, P.p); if (d < bd) { bd = d; best = c; } } return best; }
  beltRoom(kind) { return this.g.player.belt.some((b) => !b || !b.n || (b.kind === kind && b.n < 6)); }
  // nothing to fight or pick up: the nearest camp not yet visited in range, else somewhere new in range
  explore(dt) {
    const g = this.g, P = g.player, A = this.anchor || P.p, R = this.set.range;
    const o = P.order; if (o && o.type === 'move' && o.explore) { // keep going, unless stuck
      this.stuck.t += 0.2; if (near(P.p, this.stuck) > 0.8) { this.stuck = { t: 0, x: P.p.x, z: P.p.z }; } if (this.stuck.t < 3) return; }
    this.stuck = { t: 0, x: P.p.x, z: P.p.z };
    let goal = null, bd = 1e9;
    for (const pk of g.world.packs) { if (pk.spawned || ((pk.boss || pk.hero != null || pk.legend != null) && this.set.avoidBoss) || near(pk, A) > R) continue; const d = near(pk, P.p); if (d < bd) { bd = d; goal = pk; } }
    if (!goal && this.set.advance) { // all clear here: on to the nearest camp left anywhere on the map
      for (const pk of g.world.packs) { if (pk.spawned || ((pk.boss || pk.hero != null || pk.legend != null) && this.set.avoidBoss)) continue; const d = near(pk, P.p); if (d < bd) { bd = d; goal = pk; } }
      if (!goal) { const c = this.chestTarget(1e9); if (c) goal = c; }   // chests left anywhere
      if (goal) { this.anchor = { x: goal.x, z: goal.z }; if (!goal.chest) g.say('這裡清完了，往下一處推進'); }
      else if (!g.enemies.some((e) => e.alive && !((e.boss || e.hero != null) && this.set.avoidBoss))) {   // all done here: out, and in again (or on)
        if (this.lootTarget(1e9)) return; const id = P.node; this.clears[id] = (this.clears[id] || 0) + 1; this.home = id; g.nodeCleared(); return;
      }
    }
    if (!goal) for (let t = 0; t < 20; t++) { const a = Math.random() * 6.28, r = Math.random() * R, x = A.x + Math.cos(a) * r, z = A.z + Math.sin(a) * r; if (g.world.walk(x, z) && !g.world.inTown[Math.floor(z) * g.world.W + Math.floor(x)]) { goal = { x, z }; break; } }
    if (goal) { P.order = { type: 'move', x: goal.x, z: goal.z, dirty: true, explore: true }; P.path = null; }
  }
}
