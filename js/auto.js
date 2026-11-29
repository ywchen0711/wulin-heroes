// 自動練功: the party plays itself on the world map. It goes into the place it grinds and fights (the battle's own AI, js/tactics.js,
// takes the party's side too), comes out, and goes in again; after a set number of wins it walks on to a new place next to
// those been to, not too far above its level. When the pack is full or the red potions are gone it walks to the nearest
// town, sells, stores, restocks, and walks back.
import { POTIONS } from './data/items.js?v=61';
import { NODES, route } from './data/atlas.js?v=60';
import { potion, value } from './items.js?v=61';

export const AUTO_DEFAULT = { ver: 2, range: 80, travel: true, gap: 2, repeat: 3, hp: 45, mp: 25, skills: [true, true, true, true], avoidBoss: true, advance: true, stash: true,
  loot: { gold: true, potion: true, r0: true, r1: true, r2: true, r3: true }, sellFull: true, refill: true, equip: true, sell: { r0: true, r1: true }, junk: { r0: true, r1: false, r2: false }, keepSock: true };

export class Auto {
  constructor(g) { this.g = g; this.on = false; this.clears = {}; this.wait = 0; this.set = structuredClone(AUTO_DEFAULT); this.think = 0; this.drinkT = 0; this.state = 'field'; this.stuck = { t: 0, x: 0, z: 0 }; this.skip = new Map(); this.chase = null; }
  load(s) { if (!s) return; this.set = { ...structuredClone(AUTO_DEFAULT), ...s, loot: { ...AUTO_DEFAULT.loot, ...(s.loot || {}) }, sell: { ...AUTO_DEFAULT.sell, ...(s.sell || {}) }, junk: { ...AUTO_DEFAULT.junk, ...(s.junk || {}) } };
    if (s.ver !== 2) { this.set.loot = { ...AUTO_DEFAULT.loot }; this.set.stash = true; this.set.ver = 2; } }   // (older saves: pick up everything)
  toggle(v = !this.on) {
    const g = this.g, P = g.leader; this.on = !!(v && P && P.alive); this.state = 'field'; this.need = false;
    if (this.on) { if (NODES[P.node].kind !== 'town') this.home = P.node; this.wait = 0.3; g.say('自動練功：開'); } else { g.say('自動練功：關'); }
    g.ui.autoState(this.on);
  }
  // ---------------------------------------------------------------- on the world map
  worldArrive() { this.wait = 0.8; }
  won(id) { this.clears[id] = (this.clears[id] || 0) + 1; this.home = id; this.skipRed = false; if (this.set.equip) this.g.autoEquip(); this.junk(); }   // (better things picked up are worn at once, the rest that is junk sold)
  // what is junk by the settings (white, blue, yellow; never runes, uniques, sets, runewords, nor anything with sockets if kept)
  isJunk(it) { const J = this.set.junk || {}; return it && !it.potion && !it.rune && it.rarity <= 2 && J['r' + it.rarity] && !(this.set.keepSock && it.sockets); }
  junk() { if (!this.on) return; const g = this.g, P = g.leader; let n = 0, gold = 0;
    P.inv.forEach((it, i) => { if (this.isJunk(it)) { gold += value(it); P.inv[i] = null; n++; } });
    if (n) { P.gold += gold; g.news(`自動練功：賣掉 ${n} 件不要的東西，得 ${gold} 兩`); g.sfx && g.sfx.coins(); } }
  worldUpdate(dt) {
    const g = this.g, P = g.leader, S = this.set; if (!this.on || g.trip || !P) return;
    if ((this.wait -= dt) > 0) return; this.wait = 0.5;
    const here = NODES[P.node], full = P.inv.indexOf(null) < 0, noRed = !P.belt.some((b) => b && b.kind === 'hp' && b.n > 0);
    if (!full) this.skipFull = false;
    if ((full && S.sellFull && !this.skipFull) || (noRed && S.refill && !this.skipRed)) this.need = true;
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
    const g = this.g, P = g.leader, S = this.set;
    if (S.equip) g.autoEquip();   // (wear the best before selling the rest)
    let sold = 0; P.inv.forEach((it, i) => { if (it && !it.potion && !it.rune && !it.sockets && it.rarity <= 1 && S.sell['r' + it.rarity]) { g.sell(i); sold++; } });
    const stored = S.stash ? g.stashRare() : 0;
    // room on the belt for red: blue beyond one slot is sold off, red in the pack goes onto the belt first
    const mpSlots = P.belt.map((b, i) => (b && b.n && b.kind === 'mp' ? i : -1)).filter((i) => i >= 0);
    if (!this.beltRoom('hp')) for (const i of mpSlots.slice(1)) g.beltSell(i, true);
    P.inv.forEach((it, i) => { if (it && it.potion === 'hp' && g.beltAdd('hp')) P.inv[i] = null; });
    P.inv.forEach((it, i) => { if (it && it.potion && it.potion !== 'tp') g.sell(i); });   // (potions that will not go on the belt are sold: never a pack full of them)
    let bought = 0; for (let k = 0; k < 24 && P.gold >= POTIONS.hp.value && this.beltRoom('hp') && P.belt.filter((b) => b && b.kind === 'hp').reduce((s, b) => s + b.n, 0) < 12; k++) { g.buy(potion('hp'), POTIONS.hp.value); bought++; }
    for (let k = 0; k < 12 && P.gold >= POTIONS.mp.value && this.beltRoom('mp') && P.belt.filter((b) => b && b.kind === 'mp').reduce((s, b) => s + b.n, 0) < 6; k++) { g.buy(potion('mp'), POTIONS.mp.value); bought++; }
    if (P.inv.indexOf(null) < 0) { P.inv.forEach((it, i) => { if (it && !it.potion && it.rarity <= 2 && !it.rune) g.sell(i); }); }   // (still full: the yellow go too)
    if (P.inv.indexOf(null) < 0) { this.skipFull = true; g.news('自動練功：行囊裡全是要留的好東西、倉庫也滿了，先繼續練功（請整理行囊或倉庫）'); }   // (else it would walk back and forth to town for ever)
    g.say(`自動補給：賣出 ${sold} 件，存入 ${stored} 件，買了 ${bought} 瓶藥`);
    // still no red (no silver for it): carry on without, and don't come back for it until after the next fight
    if (!P.belt.some((b) => b && b.kind === 'hp' && b.n > 0)) { this.skipRed = true; g.news('自動練功：買不起金創藥，先不補了'); }
  }
  stop(why) { if (!this.on) return; this.on = false; this.g.ui.autoState(false); if (why) this.g.say(why); }
  beltRoom(kind) { return this.g.beltRoom(kind); }   // (the belt's own rule: a stack with room, or a free slot within the kind's share)
}
