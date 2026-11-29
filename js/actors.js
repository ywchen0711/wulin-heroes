// The living things: the player, the enemies (with their AI), the player's summoned allies and the townsfolk, each a
// rig Character with a body and a mind. Also the skills (what each type of skill does when cast) and taking damage.
import * as THREE from 'three';
import { Character } from './rig/rig.js?v=78';
import { weaponDef, weaponStyle, WEAPONS } from './rig/weapons.js?v=79';
import { becomeMonster, MONSTERS } from './rig/monsters.js?v=79';
import { makeBeast } from './rig/beasts.js?v=57';
import { dressAny, applyLook, wear, HAIR_RGB } from './rig/looks.js?v=80';
import { dressGear, gearCovers, VIS } from './rig/gearlook.js?v=47';
import { CLASSES, xpFor, skillDef, passiveMods } from './data/classes.js?v=77';
import { ENEMIES, AFFIXES } from './data/enemies.js?v=78';
import { profKind, profBonus } from './data/jianghu.js?v=78';
import { totals, rollDrops } from './items.js?v=78';

export const RANGED = new Set(['anqi', 'shan']);
const dur = (g, clip) => (g.lib.clips[clip] || g.lib.clips.Idle_Loop).duration;
const dist = (a, b) => Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z);
const at = (v, lvl) => (Array.isArray(v) ? v[0] + v[1] * (lvl - 1) : v);   // a skill number at a level

export class Actor {
  constructor(g, ch) { this.g = g; this.ch = ch; this.root = ch.root; this.p = ch.root.position; this.alive = true; this.face = 0; this.radius = 0.45; this.busy = 0; this.events = []; this.stun = 0; this.slowT = 0; this.poison = null; this.burn = null; this.animName = null; }
  anim(name, { once = false, speed = 1, force = false } = {}) { if (!force && !once && this.animName === name) return; this.animName = once ? null : name; this.ch.play(name, { once, speed, fade: 0.15 }); }
  lookAt(x, z) { this.face = Math.atan2(x - this.p.x, z - this.p.z); }
  after(t, fn) { this.events.push({ t, fn }); }
  // play a clip once as an action: busy (no moving) for most of it
  act(clip, speed = 1, hold = 0.85) { const d = dur(this.g, clip) / speed; this.anim(clip, { once: true, speed }); this.busy = d * hold; return d; }
  tick(dt) {
    for (const e of this.events) e.t -= dt; const due = this.events.filter((e) => e.t <= 0); this.events = this.events.filter((e) => e.t > 0); for (const e of due) if (this.alive) e.fn();
    this.busy -= dt; this.stun -= dt; this.slowT -= dt;
    // poison and burning: damage over time
    for (const k of ['poison', 'burn']) { const D = this[k]; if (!D || !this.alive) continue; D.t -= dt; D.acc += D.dps * dt; if (D.acc >= 1) { const n = Math.floor(D.acc); D.acc -= n; this.hurt(n, D.src, { dot: k }); } if (D.t <= 0) this[k] = null; }
    let d = this.face - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.root.rotation.y += d * Math.min(1, dt * 14);
  }
  // a step towards (x, z); true once there
  stepTo(x, z, speed, dt) {
    const dx = x - this.p.x, dz = z - this.p.z, d = Math.hypot(dx, dz); if (d < 0.1) return true;
    const s = Math.min(d, speed * dt); this.g.world.slide(this.p, (dx / d) * s, (dz / d) * s, 0.3); this.face = Math.atan2(dx, dz); return d <= s + 0.05;
  }
  // follow a path (list of points) at speed; true when its end is reached
  follow(speed, dt) { if (!this.path || !this.path.length) return true; const q = this.path[0]; if (this.stepTo(q.x, q.z, speed, dt)) this.path.shift(); return !this.path.length; }
  dot(kind, dps, t, src) { if (!this.alive || dps <= 0) return; const D = this[kind]; if (D && D.dps > dps && D.t > 0.5) return; this[kind] = { dps, t, acc: D ? D.acc : 0, src }; }
}

// ---------------------------------------------------------------- the player
export class Player extends Actor {
  constructor(g, ch, save) {
    super(g, ch); Object.assign(this, save); this.C = CLASSES[this.cls]; this.combo = 0; this.cds = {}; this.order = null; this.buffs = {}; this.shield = 0;
    this.recalc(); this.life = Math.min(save.life ?? this.maxLife, this.maxLife); this.mana = Math.min(save.mana ?? this.maxMana, this.maxMana); this.radius = 0.4;
  }
  // everything added up: the school's stats and points, the items, the passive skills, the buffs running
  recalc() {
    const C = this.C, items = totals(this.equip), all = Math.floor(items.allSkills || 0), eff = {}; for (const [k, v] of Object.entries(this.skills || {})) if (v) eff[k] = v + all;
    const pm = passiveMods(this.cls, eff), bm = {};
    for (const b of Object.values(this.buffs || {})) for (const [k, v] of Object.entries(b.mods)) bm[k] = (bm[k] || 0) + v;
    const t = (this.t = {}); for (const src of [items, pm, bm]) for (const [k, v] of Object.entries(src)) t[k] = (t[k] || 0) + v;
    this.prof = this.prof || {}; const w0 = this.equip.weapon; t.profPct = profBonus(this.prof[profKind(w0 ? w0.kind : 'none')]); t.dmgPct = (t.dmgPct || 0) + t.profPct;
    for (const k of ['str', 'dex', 'vit', 'ene']) this[k] = C.stats[k] + this.alloc[k] + (items[k] || 0);
    this.maxLife = Math.round((C.life + this.vit * 3 + (this.level - 1) * 4 + (items.life || 0)) * (1 + (t.lifePct || 0) / 100));
    this.maxMana = Math.round(C.mana + this.ene * 2 + (this.level - 1) * 1.5 + (t.mana || 0));
    this.def = Math.round((items.def + Math.floor(this.dex / 4) + (pm.def || 0) + (bm.def || 0)) * (1 + ((pm.defPct || 0) + (bm.defPct || 0)) / 100));
    this.speed = 5.4 * (1 + (t.move || 0) / 100); this.aspd = 1 + (t.aspd || 0) / 100;
    this.crit = 5 + this.dex * 0.12 + (t.crit || 0); this.dodge = Math.min(40, t.dodge || 0); this.block = Math.min(40, t.block || 0); this.dr = Math.min(80, t.dr || 0);
    const w = this.equip.weapon; this.kind = w ? w.kind : 'none';
    this.wdmg = w ? w.dmg : C.fists ? [Math.round(2 + this.level * 0.8), Math.round(5 + this.level * 1.4)] : [1, 3];
    this.life = Math.min(this.life ?? this.maxLife, this.maxLife); this.mana = Math.min(this.mana ?? this.maxMana, this.maxMana);
  }
  // a damage roll: weapon damage, the class's stat, the items and skills, sometimes a critical
  roll(mult = 1, stat = this.C.basic.stat) {
    const t = this.t, [a, b] = this.wdmg; let d = (a + Math.random() * (b - a)) * (1 + this[stat] * 0.012 + (t.dmgPct || 0) / 100) * mult + ((t.fire || 0) + (t.frostDmg || 0)) * mult * 0.6;
    const crit = Math.random() * 100 < this.crit; if (crit) d *= 1.8; return { d: Math.max(1, Math.round(d)), crit };
  }
  // the paper doll: the school's clothes, replaced by whatever is worn, dyed as the items are; the weapon in hand
  async dress() {
    const L = this.C.look, ch = this.ch, pre = this.sex === 'female' ? 'Female_' : 'Male_';
    const fix = (f) => (f && this.sex === 'female' ? f.replace('Ranger_Feet_Boots', 'Ranger_Feet').replace('Acc_Pauldron', 'Acc_Pauldrons') : f);
    for (const slot of ['head', 'body', 'acc', 'arms', 'legs', 'feet']) {
      const it = this.equip[slot], file = slot === 'acc' ? null : it ? it.look : L[slot];   // (no western pauldron: the shoulders are Chinese plates, or a cape)
      await ch.wear(slot, file ? [pre + fix(file)] : []);
      ch.dyes[slot].value.set(...((it && it.dye) || (L.dye && L.dye[slot]) || [0, 0, 1]));
    }
    const hd = this.equip.head, hidden = hd ? !!(hd.look || (VIS[hd.base] && VIS[hd.base].hides)) : !!L.head;   // (a hood or a helmet hides the hair; a band, a cap or a crown doesn't)
    await ch.setHair(hidden ? null : this.hair); ch.hairDye.value.set(...(this.hairDye || [2, 0, 1]));
    ch.setSkin(this.skin || null);
    // the 紙娃娃 (build, face, beard, things worn), then what the equipment shows over it
    await applyLook(ch, this.look, { hooded: !!(hd || L.head), covers: gearCovers(this.equip) }); dressGear(ch, this.equip, { look: this.look });
    if (!hidden && this.hair && /Long|Parted/.test(this.hair)) wear(ch, 'hairtail', HAIR_RGB[(this.look && this.look.hc) || 'black']);   // (long hair down the back)
    ch.setWeapon(weaponDef(this.kind === 'none' ? 'none' : this.kind, weaponStyle(this.equip.weapon)));   // (this very weapon's look)
    this.stance = (WEAPONS[this.kind] || WEAPONS.none).stance; this.animName = null;
  }
  get ranged() { return RANGED.has(this.kind); }
  basicRange() { return this.ranged ? 12 : this.kind === 'qiang' ? 2.6 : 1.9; }
  lvl(id) { const b = (this.skills && this.skills[id]) || 0; return b ? b + Math.floor((this.t && this.t.allSkills) || 0) : 0; }   // (items can add to every learned skill)
  update(dt) {
    this.tick(dt); if (!this.alive) return;
    const t = this.t;
    this.life = Math.min(this.maxLife, this.life + (0.2 + (t.regen || 0) + this.vit * 0.01) * dt * (this.g.inTown ? 6 : 1));
    this.mana = Math.min(this.maxMana, this.mana + (0.9 + this.ene * 0.06 + (t.manaRegen || 0)) * dt * (this.g.inTown ? 4 : 1));
    for (const k in this.cds) this.cds[k] -= dt;
    let ended = false; for (const [id, b] of Object.entries(this.buffs)) { b.t -= dt; if (b.t <= 0) { delete this.buffs[id]; ended = true; } }
    if (ended) { this.recalc(); if (!Object.values(this.buffs).some((b) => b.mods.shield)) this.shield = 0; }
    if (this.busy > 0 || this.stun > 0) return;
    const o = this.order; let moving = false;
    if (o) {
      if (o.type === 'move') { if (!this.path || o.dirty) { this.path = this.g.world.path(this.p.x, this.p.z, o.x, o.z) || []; o.dirty = false; } moving = !this.follow(this.speed, dt); if (!moving) this.order = null; }
      else if (o.type === 'attack') {
        const e = o.e; if (!e.alive) { this.order = null; }
        else {
          const d = dist(this, e) - e.radius, r = this.basicRange();
          if (d <= r && (!this.ranged || this.g.world.clear(this.p.x, this.p.z, e.p.x, e.p.z))) { this.lookAt(e.p.x, e.p.z); this.path = null; this.basic(e); if (o.once) this.order = null; }
          else { o.re = (o.re || 0) - dt; if (!this.path || o.re <= 0) { this.path = this.g.world.path(this.p.x, this.p.z, e.p.x, e.p.z) || []; o.re = 0.35; } this.follow(this.speed, dt); moving = true; }
        }
      } else { // walk up to something (an item, a person, a portal) and use it
        const T = o.at, d = Math.hypot(T.x - this.p.x, T.z - this.p.z);
        if (d <= (o.reach || 1.3)) { this.order = null; this.path = null; o.use(); }
        else { if (!this.path) this.path = this.g.world.path(this.p.x, this.p.z, T.x, T.z) || []; if (this.follow(this.speed, dt) && d > (o.reach || 1.3)) this.path = [{ x: T.x, z: T.z }]; moving = true; }
      }
    }
    if (this.busy <= 0) this.anim(moving ? 'Jog_Fwd_Loop' : this.stance, { speed: moving ? this.speed / 5.4 : 1 });
  }
  // the plain attack with whatever is in hand (or the fists, for the monks)
  // a blow with the weapon in hand: its proficiency rises (every so often the bonus is counted again)
  practise(n = 1) { const k = profKind(this.kind); this.prof[k] = (this.prof[k] || 0) + n; if (this.prof[k] % 20 < n) this.recalc(); }
  basic(e) {
    this.practise();
    const W = WEAPONS[this.kind] || WEAPONS.none, clip = W.attacks[this.combo++ % W.attacks.length], d = this.act(clip, this.aspd * 1.15, 0.8);
    this.after(d * 0.42, () => {
      if (this.ranged) this.g.shoot({ from: this, x: this.p.x, z: this.p.z, tx: e.p.x, tz: e.p.z, speed: 20, range: 13, radius: 0.5, team: 'player', fx: this.kind === 'shan' ? 'wind' : 'dart', color: this.kind === 'shan' ? 0xd8f0ff : 0xd0d8e0, dmg: () => this.roll(1, 'dex'), onHit: (t, r) => this.strike(t, r) });
      else if (e.alive && dist(this, e) - e.radius <= this.basicRange() + 0.6) { this.strike(e, this.roll()); this.g.fx.spark(e.p.x, 1.1, e.p.z); }
    });
  }
  // a blow landing: damage, and what the skill or the hero's passives carry with it
  strike(e, r, S = null, lvl = 1) {
    const o = { crit: r.crit, from: this }, t = this.t;
    if (S) { if (S.knock) o.knock = S.knock; if (S.stun) o.stun = S.stun;
      if (S.elem === 'frost') o.slow = 2.5; if (S.elem === 'freeze') o.stun = 1.4; if (S.elem === 'stun') o.stun = Math.max(o.stun || 0, 1.1); }
    if (t.frostDmg && Math.random() < 0.3) o.slow = Math.max(o.slow || 0, 1.5);
    e.hurt(r.d, this, o);
    if (!e.alive) return;
    if (S && (S.elem === 'fire' || S.burn)) e.dot('burn', r.d * 0.2 * (1 + (t.burnPct || 0) / 100), 3, this);
    else if (t.fire && Math.random() < 0.25) e.dot('burn', t.fire * 0.6 * (1 + (t.burnPct || 0) / 100), 2.5, this);
    if (S && S.poison) e.dot('poison', at(S.poison, lvl) * (1 + this.level * 0.15) * (1 + (t.poisonPct || 0) / 100), 4, this);
  }
  // a skill from the bar (slot 0-3) at a point: checks, the clip, then what the skill does a moment in
  cast(i, tx, tz) {
    const id = this.bar && this.bar[i], S = id && skillDef(this.cls, id), lvl = id ? this.lvl(id) : 0;
    if (!S || !lvl || S.type === 'passive' || !this.alive || this.busy > 0.05 || this.stun > 0) return false;
    if ((this.cds[S.id] || 0) > 0) return false;
    if (this.mana < S.mana) { this.g.say('內力不足'); return false; }
    this.mana -= S.mana; this.cds[S.id] = S.cd / (S.type === 'buff' || S.type === 'summon' ? 1 : this.aspd); this.order = null; this.path = null; this.lookAt(tx, tz);
    const mult = S.dmg ? S.dmg[0] + S.dmg[1] * (lvl - 1) : 0, d = this.act(S.clip, this.aspd * 1.2, ['dash', 'blink'].includes(S.type) ? 0.3 : ['buff', 'heal', 'summon'].includes(S.type) ? 0.5 : 0.7);
    castSkill(this.g, this, S, mult, lvl, tx, tz, d); if (S.dmg && S.dmg[0]) this.practise(2);
    return true;
  }
  addBuff(S, lvl) {
    const mods = {}; for (const [k, v] of Object.entries(S.mods)) mods[k] = at(v, lvl);
    this.buffs[S.id] = { t: S.dur, mods, name: S.name, icon: S.icon }; if (mods.shield) this.shield = Math.max(this.shield, mods.shield * (1 + this.level * 0.05));
    this.recalc();
  }
  hurt(n, src, opts = {}) {
    if (!this.alive || this.g.inTown) return;
    if (!opts.dot) {
      if (Math.random() * 100 < this.dodge) { this.g.num(this.p.x, 1.9, this.p.z, '閃', 'xp'); return; }
      if (Math.random() * 100 < this.block) { this.g.num(this.p.x, 1.9, this.p.z, '擋', 'gold'); if (src && src.hurt && this.t.thorns) src.hurt(this.t.thorns * 2, this, {}); return; }
    }
    const k = opts.dot ? 1 : 1 - this.def / (this.def + 40 + this.level * 6); n = Math.max(1, Math.round(n * k * (1 - this.dr / 100)));
    if (this.shield > 0) { const a = Math.min(this.shield, n); this.shield -= a; n -= a; if (!n) { this.g.num(this.p.x, 1.9, this.p.z, '罩', 'gold'); return; } }
    this.life -= n; this.g.num(this.p.x, 1.9, this.p.z, n, 'hurt');
    if (opts.slow) this.slowT = Math.max(this.slowT, opts.slow);
    if (opts.melee && src && src.alive && src.hurt) { if (this.t.thorns) src.hurt(this.t.thorns, this, {}); if (this.t.thornsFrost) src.slowT = Math.max(src.slowT, 2); }
    if (this.life <= 0) { this.life = 0; this.alive = false; this.act('Death01', 1, 9); this.g.died(); }
    else if (n > this.maxLife * 0.12 && this.busy <= 0) this.act('Hit_Chest', 1.4, 0.5);
  }
  gainXp(x) {
    this.xp += x; let up = false;
    while (this.xp >= xpFor(this.level)) { this.xp -= xpFor(this.level); this.level++; this.points += 5; this.spoints += this.level % 5 === 0 ? 2 : 1; up = true; }
    if (up) { this.recalc(); this.life = this.maxLife; this.mana = this.maxMana; this.g.say(`等級提升！第 ${this.level} 級`); this.g.fx.ring(this.p.x, this.p.z, 4, 0xffe080, 0.9); this.g.ui.refresh(); }
  }
}

// ---------------------------------------------------------------- skills
export function castSkill(g, pl, S, mult, lvl, tx, tz, d) {
  const quick = ['dash', 'blink', 'buff', 'heal', 'summon'].includes(S.type), delay = d * (quick ? 0.15 : 0.38), stat = pl.C.basic.stat;
  const enemies = () => g.enemies.filter((e) => e.alive);
  const hit = (e) => { const r = pl.roll(mult, stat); pl.strike(e, r, S, lvl); };
  pl.after(delay, () => {
    const x = pl.p.x, z = pl.p.z, face = pl.face, fx = Math.sin(face), fz = Math.cos(face);
    if (S.type === 'proj') {
      const n = S.count || 1;
      for (let k = 0; k < n; k++) { const a = S.ring ? face + (k / n) * Math.PI * 2 : face + (n > 1 ? (k / (n - 1) - 0.5) * S.spread * 2 : 0);
        g.shoot({ from: pl, x, z, tx: x + Math.sin(a) * 10, tz: z + Math.cos(a) * 10, speed: S.speed, range: S.range, radius: S.radius, pierce: S.pierce || 0, team: 'player', fx: S.fx, color: S.color,
          dmg: () => pl.roll(mult, stat), onHit: (t, r) => pl.strike(t, r, S, lvl) }); }
    } else if (S.type === 'aoe') {
      g.fx.ring(x, z, S.radius, S.color); g.fx.ring(x, z, S.radius * 0.7, S.color, 0.3, 1);
      for (const e of enemies()) if (dist(pl, e) < S.radius + e.radius) hit(e);
    } else if (S.type === 'cone') {
      g.fx.arc(x, z, face, S.radius, (S.angle * Math.PI) / 180, S.color);
      for (const e of enemies()) { const dx = e.p.x - x, dz = e.p.z - z, dd = Math.hypot(dx, dz); if (dd > S.radius + e.radius) continue; const ang = Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / (dd || 1))));
        if (ang * 2 <= (S.angle * Math.PI) / 180 || dd < 1) hit(e); }
    } else if (S.type === 'line') {
      g.fx.thrust(x, z, face, S.length, S.color);
      for (const e of enemies()) { const dx = e.p.x - x, dz = e.p.z - z, along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (along > -0.3 && along < S.length + e.radius && side < S.width / 2 + e.radius) hit(e); }
    } else if (S.type === 'dash') {   // rush along the ground (stopping at walls), hitting each thing passed once
      const seen = new Set(); let left = Math.min(S.dist, Math.hypot(tx - x, tz - z) + 0.5), t = 0;
      const step = () => { const s = Math.min(left, 0.6); left -= s; const moved = g.world.slide(pl.p, fx * s, fz * s, 0.3); g.fx.dust(pl.p.x, pl.p.z, S.elem === 'fire' ? 0xff8040 : 0xd8c098, 1, 0.35);
        for (const e of enemies()) if (!seen.has(e) && dist(pl, e) < S.radius + e.radius) { seen.add(e); hit(e); }
        if (left > 0 && moved && t++ < 30) pl.after(0.016, step); };
      step();
    } else if (S.type === 'blink') {
      g.fx.smoke(x, z, S.radius); for (const e of enemies()) if (dist(pl, e) < S.radius + 1) e.slowT = Math.max(e.slowT, S.slow);
      let k = Math.min(S.dist, Math.hypot(tx - x, tz - z)); let nx = x + fx * k, nz = z + fz * k;
      while (k > 0 && !g.world.walk(nx, nz)) { k -= 0.5; nx = x + fx * k; nz = z + fz * k; }
      pl.p.x = nx; pl.p.z = nz; g.fx.smoke(nx, nz, 1.2);
    } else if (S.type === 'rain') {   // a warning on the spot, then blows falling on it
      let px = tx, pz = tz; const dd = Math.hypot(px - x, pz - z); if (dd > S.range) { px = x + ((px - x) / dd) * S.range; pz = z + ((pz - z) / dd) * S.range; }
      g.fx.warn(px, pz, S.radius, 0.45, S.color);
      for (let k = 0; k < S.ticks; k++) pl.after(0.45 + k * S.every, () => {
        const a = Math.random() * 6.28, r = Math.random() * S.radius * 0.7; g.fx.fall(S.ticks === 1 ? px : px + Math.cos(a) * r, S.ticks === 1 ? pz : pz + Math.sin(a) * r, S.fall, S.color, S.ticks === 1 ? S.radius : 1);
        if (S.ticks === 1) { g.shake(0.5); g.fx.ring(px, pz, S.radius, S.color, 0.5); }
        for (const e of enemies()) if (Math.hypot(e.p.x - px, e.p.z - pz) < S.radius + e.radius) hit(e);
      });
    } else if (S.type === 'buff') {
      pl.addBuff(S, lvl); g.fx.ring(x, z, 2.2, S.color, 0.7); g.fx.ring(x, z, 1.4, S.color, 0.5, 1.2); g.say(`${S.name}！`);
      if (S.stunAround) for (const e of enemies()) if (dist(pl, e) < S.stunAround) e.stun = Math.max(e.stun, 1.5 * (e.boss ? 0.3 : 1));
    } else if (S.type === 'heal') {
      const h = Math.round(pl.maxLife * at(S.heal, lvl)); pl.life = Math.min(pl.maxLife, pl.life + h); g.num(x, 2, z, '+' + h, 'heal'); g.fx.ring(x, z, 2, S.color, 0.8);
    } else if (S.type === 'summon') {
      g.summon(S, lvl, tx, tz);
    }
  });
}

// ---------------------------------------------------------------- enemies
const LOOKHUE = [0.02, 0.06, 0.1, 0.55, 0.62];
// a person: build, face, hair, skin, clothes and the little things they wear, all varied (rig/looks.js)
const dressPerson = (ch, D) => dressAny(ch, { looks: D.looks, weapon: D.weapon, role: D.role || (D.ai === 'boss' || D.boss ? 'hero' : 'bandit'), seed: D.seed, bald: D.bald, age: D.age, shape: D.shape }, weaponDef);
export async function makeEnemy(g, id, level, { champion = 0, boss = false, x, z }) {
  const D = ENEMIES[id], M = D.monster ? MONSTERS[D.monster] : null, ch = D.beast ? await makeBeast(g.lib, D.beast) : new Character(g.lib, M ? M.sex : D.sex || (Math.random() < 0.85 ? 'male' : 'female'));
  if (D.beast) { if (D.tint) ch.setSkin(D.tint); if (D.scale) ch.shape.height *= D.scale; }   // (a real animal or monster: its own model)
  else if (M) { await becomeMonster(ch, D.monster, weaponDef); if (D.tint) ch.setSkin(D.tint); if (D.scale) ch.shape.height *= D.scale; }
  else await dressPerson(ch, D);
  const e = new Enemy(g, ch, id, level, { champion, boss });
  e.p.set(x, 0, z); e.home = { x, z }; e.face = Math.random() * 6.28; e.root.rotation.y = e.face;
  return e;
}
export class Enemy extends Actor {
  constructor(g, ch, id, level, { champion, boss }) {
    super(g, ch); const D = (this.D = ENEMIES[id]); this.id = id; this.level = level; this.boss = boss || !!D.boss; this.champion = champion;
    const lf = Math.pow(1 + 0.25 * (level - 1), 1.6), df = Math.pow(1 + 0.15 * (level - 1), 1.3);   // (gentle enough to go on to level 40 and beyond)
    this.maxLife = Math.round(D.life * lf); this.dmg = [D.dmg[0] * df, D.dmg[1] * df]; this.speedBase = D.speed; this.aspd = 1; this.armor = 0; this.slowOnHit = 0; this.fireDmg = 0; this.affixes = [];
    this.name = D.name; this.xp = Math.round(D.xp * Math.pow(1 + 0.2 * (level - 1), 1.7));
    if (champion) { const keys = Object.keys(AFFIXES); for (let i = 0; i < (Math.random() < 0.4 ? 2 : 1); i++) { const k = keys[Math.floor(Math.random() * keys.length)]; if (!this.affixes.includes(k)) this.affixes.push(k); }
      this.maxLife *= 2.5; this.xp *= 3; this.name = '精英' + D.name;
      ch.shape.height *= 1.12; this.aura = g.fx.aura(AFFIXES[this.affixes[0]].color || 0x6c8cff, 1.0); }
    if (D.affixes) this.affixes.push(...D.affixes.filter((k) => !this.affixes.includes(k)));   // (a legend carries its element's)
    for (const k of this.affixes) { const A = AFFIXES[k]; if (A.life) this.maxLife *= A.life; if (A.speed) this.speedBase *= A.speed; if (A.aspd) this.aspd *= A.aspd; if (A.dmg) { this.dmg[0] *= A.dmg; this.dmg[1] *= A.dmg; } if (A.slow) this.slowOnHit = A.slow; if (A.fire) this.fireDmg = A.fire * df; if (A.armor) this.armor = A.armor; }
    if (this.boss) { if (this.aura) g.scene.remove(this.aura); this.aura = g.fx.aura(D.aura || 0xc8963a, D.legend != null ? 2.2 : 1.6); this.radius = D.legend != null ? 1.1 : 0.9; }
    if (D.legend != null) { this.legend = D.legend; this.name = '【傳說】' + D.name; }
    if (D.hero != null) { this.hero = D.hero; this.maxLife *= 3; this.life = this.maxLife; this.aura = g.fx.aura(0xff4060, 1.2); this.radius = 0.5; }
    this.special = D.special ? 3 + Math.random() * 3 : 1e9; if (D.monster === 'troll') this.radius = 0.75;
    this.maxLife = Math.round(this.maxLife); this.life = this.maxLife; this.state = 'idle'; this.think = Math.random(); this.atkCd = 0;
    const M = D.monster ? MONSTERS[D.monster] : null; this.stance = D.beast ? 'Idle_Loop' : M ? M.stance : (WEAPONS[D.weapon] || WEAPONS.none).stance; this.walkClip = M ? M.walk : 'Walk_Loop'; this.runClip = M ? M.walk : 'Jog_Fwd_Loop';
    this.anim(this.stance);
  }
  get speed() { return this.speedBase * (this.slowT > 0 ? 0.5 : 1); }
  // who to go for: the hero, or a summoned ally that is nearer
  target() {
    const P = this.g.player; let best = P.alive ? P : null, bd = best ? dist(this, P) : 1e9;
    for (const a of this.g.allies) if (a.alive) { const d = dist(this, a) + 1.5; if (d < bd) { bd = d; best = a; } }
    return best;
  }
  update(dt) {
    this.tick(dt);
    if (this.aura) this.aura.position.set(this.p.x, 0.06, this.p.z);
    if (!this.alive) { this.deadT += dt; if (this.deadT > 6) this.p.y -= dt * 0.5; if (this.deadT > 9) this.g.removeEnemy(this); return; }
    this.atkCd -= dt; this.think -= dt;
    if (this.busy > 0 || this.stun > 0) { this.ch.walking = false; return; }
    const P = this.target() || this.g.player, d = P.alive ? dist(this, P) : 1e9, ai = this.D.ai;
    // waking: the hero or an ally near, or hurt; giving up: too far from home
    if (this.state === 'idle' && d < (this.boss ? 13 : 11) && !this.g.inTown) this.wake();
    if (this.state === 'hunt' && (Math.hypot(this.p.x - this.home.x, this.p.z - this.home.z) > 32 || !P.alive || (this.g.inTown && P === this.g.player))) { this.state = 'home'; this.path = null; }
    let moving = false, sp = this.speed;
    if (this.state === 'idle') { // drift about near home
      if (this.think <= 0) { this.think = 2 + Math.random() * 4; const a = Math.random() * 6.28, r = Math.random() * 4; this.wander = { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r }; }
      if (this.wander && this.g.world.walk(this.wander.x, this.wander.z)) { moving = !this.stepTo(this.wander.x, this.wander.z, sp * 0.35, dt); if (!moving) this.wander = null; }
      sp *= 0.35;
    } else if (this.state === 'home') { if (!this.path) this.path = this.g.world.path(this.p.x, this.p.z, this.home.x, this.home.z) || []; moving = !this.follow(sp, dt); if (!moving) { this.state = 'idle'; this.life = this.maxLife; } }
    else if (this.state === 'hunt') {
      const rng = this.D.range + P.radius + this.radius;
      if (this.special <= 0 && d < (this.boss ? 12 : 7) && P === this.g.player) { this.bossMove(P, d); return; }
      this.special -= dt;
      if (ai === 'ranged' && d < 4.5) { this.lookAt(P.p.x, P.p.z); const ax = this.p.x - (P.p.x - this.p.x), az = this.p.z - (P.p.z - this.p.z); moving = !this.stepTo(ax, az, sp, dt); this.face += Math.PI; }
      else if (d <= rng && (ai !== 'ranged' || this.g.world.clear(this.p.x, this.p.z, P.p.x, P.p.z))) { if (this.atkCd <= 0) this.attack(P); else this.lookAt(P.p.x, P.p.z); }
      else { this.re = (this.re || 0) - dt; if (!this.path || this.re <= 0) { this.path = this.g.world.path(this.p.x, this.p.z, P.p.x, P.p.z, 2500) || [{ x: P.p.x, z: P.p.z }]; this.re = 0.5 + Math.random() * 0.3; }
        if (ai === 'hopper') sp *= Math.max(0.15, Math.sin(this.g.time * 5 + this.home.x)) * 1.6;   // it moves in hops
        if (ai === 'flyer') sp *= 1 + 0.6 * Math.sin(this.g.time * 6 + this.home.z);   // in swoops
        moving = !this.follow(sp, dt); }
    }
    this.ch.walking = moving;
    if (this.busy <= 0) this.anim(moving ? (this.state === 'idle' ? this.walkClip : this.runClip) : this.stance, { speed: moving ? Math.max(0.6, sp / 3.2) : 1 });
  }
  wake() { if (this.state === 'hunt' || !this.alive) return; this.state = 'hunt'; this.path = null; for (const o of this.g.enemies) if (o !== this && o.alive && o.state === 'idle' && dist(this, o) < 8) o.wake(); }
  attack(P) {
    this.lookAt(P.p.x, P.p.z); const clip = this.D.attack[Math.floor(Math.random() * this.D.attack.length)], d = this.act(clip, this.aspd * 1.05, 0.9);
    this.atkCd = d + 0.5 + Math.random() * 0.6;
    this.after(d * 0.45, () => {
      if (this.D.proj && P === this.g.player) this.g.shoot({ from: this, x: this.p.x, z: this.p.z, tx: P.p.x, tz: P.p.z, speed: this.D.proj.speed, range: this.D.range + 3, radius: 0.5, team: 'enemy', fx: this.D.proj.fx, color: this.D.proj.color, dmg: () => ({ d: this.roll() }), slow: this.slowOnHit });
      else if (P.alive && dist(this, P) <= this.D.range + P.radius + this.radius + 0.5) { P.hurt(this.roll() + this.fireDmg, this, { slow: this.slowOnHit, melee: !this.D.proj }); this.g.fx.spark(P.p.x, 1.1, P.p.z, 0xff6040); }
    });
  }
  roll() { return Math.round(this.dmg[0] + Math.random() * (this.dmg[1] - this.dmg[0])); }
  // a big move, one of the enemy's specials: a charge, a stomp (a red circle, then the ground shakes), a ring of shots, minions called up
  bossMove(P, d) {
    const moves = this.D.special || ['charge', 'stomp']; let m = moves[Math.floor(Math.random() * moves.length)]; if (m === 'charge' && d <= 5) m = moves.find((x) => x !== 'charge') || 'stomp';
    this.special = (this.boss ? 5 : 7) + Math.random() * 3; this.lookAt(P.p.x, P.p.z); const g = this.g, x = this.p.x, z = this.p.z;
    if (m === 'charge') {
      const dd = this.act('Sword_Dash', 0.8, 1); const fx = Math.sin(this.face), fz = Math.cos(this.face); let left = Math.min(14, d + 2), hit = false;
      g.fx.warn(x + fx * left / 2, z + fz * left / 2, 1.6, 0.4, 0xff8020);
      const step = () => { const s = Math.min(left, 0.55); left -= s; const ok = g.world.slide(this.p, fx * s, fz * s, 0.5); g.fx.dust(this.p.x, this.p.z, 0xc8a878, 1, 0.6);
        if (!hit && P.alive && dist(this, P) < 1.8) { hit = true; P.hurt(this.roll() * 1.3, this); P.stun = 0.6; g.shake(0.5); }
        if (left > 0 && ok) this.after(0.016, step); };
      this.after(0.35, step); this.busy = dd * 0.8;
    } else if (m === 'stomp') {
      const r = this.boss ? 5 : 3.5; g.fx.warn(x, z, r, 1.0); this.act(this.boss ? 'Sword_Heavy_Combo' : 'Melee_Hook', 0.9, 1);
      this.after(1.0, () => { g.fx.ring(x, z, r + 0.5, 0xff8040, 0.6); g.fx.dust(x, z, 0xc8a878, 14, 0.8); g.shake(this.boss ? 0.7 : 0.35);
        for (const T of [P, ...g.allies]) if (T.alive && Math.hypot(T.p.x - x, T.p.z - z) < r + T.radius) T.hurt(this.roll() * (this.boss ? 1.5 : 1.2), this); });
    } else if (m === 'nova') {
      this.act(this.D.attack[0], 0.8, 1); const pr = this.D.proj || { fx: 'wind', color: 0xc080ff, speed: 11 };
      g.fx.warn(x, z, 2, 0.5, pr.color);
      this.after(0.55, () => { for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; g.shoot({ from: this, x, z, tx: x + Math.sin(a) * 10, tz: z + Math.cos(a) * 10, speed: pr.speed, range: 12, radius: 0.5, team: 'enemy', fx: pr.fx, color: pr.color, dmg: () => ({ d: Math.round(this.roll() * 0.7) }) }); } });
    } else if (m === 'summon') {
      this.act('Spell_Simple_Shoot', 0.9, 1); g.fx.ring(x, z, 3, 0xa0ff80, 0.8);
      this.after(0.6, () => { for (let k = 0; k < 3; k++) { const a = Math.random() * 6.28; g.spawnEnemy(this.D.summon, Math.max(1, this.level - 1), x + Math.cos(a) * 2.5, z + Math.sin(a) * 2.5); } });
    }
  }
  hurt(n, src, opts = {}) {
    if (!this.alive) return;
    n = Math.max(1, Math.round(n * (1 - this.armor)));
    this.life -= n; this.g.num(this.p.x, this.boss ? 3.2 : 2.1, this.p.z, n, opts.crit ? 'crit' : opts.dot ? (opts.dot === 'burn' ? 'hurt' : 'heal') : '');
    if (src && src.t && src.t.leech && !opts.dot) src.life = Math.min(src.maxLife, src.life + n * src.t.leech / 100);
    if (opts.stun) this.stun = Math.max(this.stun, opts.stun * (this.boss ? 0.3 : 1));
    if (opts.slow) this.slowT = Math.max(this.slowT, opts.slow);
    if (opts.knock && !this.boss && opts.from) { const dx = this.p.x - opts.from.p.x, dz = this.p.z - opts.from.p.z, l = Math.hypot(dx, dz) || 1; this.g.world.slide(this.p, (dx / l) * opts.knock, (dz / l) * opts.knock, 0.3); }
    this.wake(); if (src === this.g.player) this.g.hover(this);
    if (this.life <= 0) return this.die(src);
    if (!opts.dot && this.busy <= 0 && Math.random() > (this.D.poise || 0.3) && !this.boss) { this.act('Hit_Chest', 1.5, 0.6); }
  }
  die(src) {
    this.life = 0; this.alive = false; this.deadT = 0; this.act('Death01', 1, 99); this.ch.walking = false;
    if (this.aura) { this.g.scene.remove(this.aura); this.aura = null; }
    const P = this.g.player; P.gainXp(Math.round(this.xp * Math.max(0.2, 1 - Math.max(0, P.level - this.level - 3) * 0.15)));
    for (const dr of rollDrops(this.level, { boss: this.boss, champion: this.champion, legend: this.legend != null, find: P.t.find || 0 })) this.g.drop(dr, this.p.x, this.p.z);
    if (this.legend != null) this.g.legendDown(this);
    if (this.boss) this.g.bossDown(this);
    if (this.hero != null) this.g.heroDown(this); else if (this.legend != null) {} else if (this.boss) this.g.renown(Math.round(this.level * 6), this.name); else if (this.champion) this.g.renown(Math.max(1, Math.round(this.level / 3)), null);
    if (this.pack && --this.pack.left <= 0) this.pack.cleared = true;
  }
}

// ---------------------------------------------------------------- the player's summoned allies
const SHADOW = { name: '分身', life: 18, dmg: [3, 6], speed: 5, range: 9, attack: ['OverhandThrow'], proj: { speed: 20, fx: 'dart', color: 0xa080ff } };
export async function makeAlly(g, kind, lvl, x, z) {
  const P = g.player, D = kind === 'shadow' ? SHADOW : ENEMIES[kind], M = kind === 'shadow' ? null : MONSTERS[ENEMIES[kind].monster];
  const ch = D.beast ? await makeBeast(g.lib, D.beast) : new Character(g.lib, M ? M.sex : P.sex);
  if (D.beast) { /* its own model */ } else if (M) await becomeMonster(ch, ENEMIES[kind].monster, weaponDef);
  else { await dressPerson(ch, { body: ['Ranger_Body'], legs: ['Ranger_Legs'], feet: ['Ranger_Feet_Boots'], head: ['Ranger_Head_Hood'], arms: ['Ranger_Arms'], dark: true, hue: [0.75] }, 'anqi'); }
  if (kind === 'bull') ch.shape.height *= 0.85;
  const a = new Ally(g, ch, kind, D, lvl, M);
  a.p.set(x, 0, z); a.face = P.face; a.root.rotation.y = a.face; return a;
}
export class Ally extends Actor {
  constructor(g, ch, kind, D, lvl, M) {
    super(g, ch); const P = g.player, k = 1 + ((P.t.summonPct || 0) / 100);
    this.kind = kind; this.D = D; this.ally = true; this.name = D.name;
    this.maxLife = Math.round(D.life * (1 + P.level * 0.25) * (1 + lvl * 0.12) * k * (kind === 'bull' ? 0.25 : 1)); this.life = this.maxLife;
    this.dmgK = (1 + P.level * 0.15) * (1 + lvl * 0.1) * k; this.atkCd = 0; this.radius = kind === 'bull' ? 0.8 : 0.45;
    this.stance = M ? M.stance : 'Idle_Loop'; this.moveClip = M ? M.walk : 'Jog_Fwd_Loop'; this.anim(this.stance);
    this.ring = g.fx.aura(0x60e080, kind === 'bull' ? 1.2 : 0.7);
  }
  update(dt) {
    this.tick(dt); const g = this.g, P = g.player; this.ring.position.set(this.p.x, 0.06, this.p.z);
    if (!this.alive) return; this.left -= dt; this.atkCd -= dt;
    if (this.left <= 0 || !P.alive) return this.die();
    if (this.busy > 0 || this.stun > 0) { this.ch.walking = false; return; }
    // the nearest enemy near the master; else back to the master's side
    let e = null, bd = 13; for (const o of g.enemies) if (o.alive && dist(o, P) < 16) { const d = dist(o, this); if (d < bd) { bd = d; e = o; } }
    let moving = false; const sp = this.D.speed * (this.kind === 'jiangshi' ? 1.6 : 1.15);
    if (e) {
      const rng = this.D.range + e.radius + this.radius;
      if (bd <= rng && (!this.D.proj || g.world.clear(this.p.x, this.p.z, e.p.x, e.p.z))) { if (this.atkCd <= 0) this.attack(e); else this.lookAt(e.p.x, e.p.z); }
      else { this.re = (this.re || 0) - dt; if (!this.path || this.re <= 0) { this.path = g.world.path(this.p.x, this.p.z, e.p.x, e.p.z, 2000) || [{ x: e.p.x, z: e.p.z }]; this.re = 0.5; } moving = !this.follow(sp, dt); }
    } else if (dist(this, P) > 3.5) { this.re = (this.re || 0) - dt; if (!this.path || this.re <= 0) { this.path = g.world.path(this.p.x, this.p.z, P.p.x, P.p.z, 2000) || []; this.re = 0.6; } moving = !this.follow(Math.max(sp, P.speed * 1.05), dt); }
    this.ch.walking = moving; if (this.busy <= 0) this.anim(moving ? this.moveClip : this.stance);
  }
  attack(e) {
    const g = this.g, P = g.player; this.lookAt(e.p.x, e.p.z); const clip = this.D.attack[Math.floor(Math.random() * this.D.attack.length)], d = this.act(clip, 1.1, 0.9); this.atkCd = d + 0.3;
    const dmg = () => Math.round((this.D.dmg[0] + Math.random() * (this.D.dmg[1] - this.D.dmg[0])) * this.dmgK);
    const land = (t, n) => { t.hurt(n, this, {}); if (P.t.summonLeech) P.life = Math.min(P.maxLife, P.life + n * P.t.summonLeech / 100); };
    this.after(d * 0.45, () => {
      if (this.D.proj) g.shoot({ from: this, x: this.p.x, z: this.p.z, tx: e.p.x, tz: e.p.z, speed: this.D.proj.speed, range: this.D.range + 3, radius: 0.5, team: 'player', fx: this.D.proj.fx, color: this.D.proj.color, dmg: () => ({ d: dmg() }), onHit: (t, r) => land(t, r.d) });
      else if (e.alive && dist(this, e) <= this.D.range + e.radius + this.radius + 0.6) { land(e, dmg()); g.fx.spark(e.p.x, 1.1, e.p.z, 0x80ff80); }
    });
  }
  hurt(n, src, opts = {}) { if (!this.alive) return; this.life -= n; this.g.num(this.p.x, 2, this.p.z, n, 'xp'); if (opts.slow) this.slowT = Math.max(this.slowT, opts.slow); if (this.life <= 0) this.die(); }
  die() { if (!this.alive) return; this.alive = false; this.act('Death01', 1, 99); this.g.fx.smoke(this.p.x, this.p.z, 1); this.g.scene.remove(this.ring); this.g.after(2.5, () => this.g.removeAlly(this)); }
}

// ---------------------------------------------------------------- townsfolk
export async function makeNPC(g, def) {
  if (def.role === 'stash') { // a great iron-bound chest, not a person
    const root = new THREE.Group(), wood = new THREE.MeshToonMaterial({ color: 0x6a3a1a }), iron = new THREE.MeshToonMaterial({ color: 0x3a3a40 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 0.9), wood); box.position.y = 0.4; box.castShadow = true; root.add(box);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.5, 12, 1, false, 0, Math.PI), wood); lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; lid.position.y = 0.8; lid.castShadow = true; root.add(lid);
    for (const x of [-0.55, 0, 0.55]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.86, 0.94), iron); band.position.set(x, 0.43, 0); root.add(band); }
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.06), new THREE.MeshToonMaterial({ color: 0xd4a83a })); lock.position.set(0, 0.62, 0.47); root.add(lock);
    root.position.set(def.at[0], 0, def.at[1]); root.rotation.y = 0.6;
    const W = g.world.W; for (let dz = -1; dz <= 0; dz++) for (let dx = -1; dx <= 0; dx++) g.world.block[Math.floor(def.at[1] + dz) * W + Math.floor(def.at[0] + dx)] = 1;
    return { def, ch: null, root, p: root.position, name: def.name, role: 'stash', npc: true, radius: 0.8 };
  }
  const L = def.look, ch = new Character(g.lib, L.sex || 'male'), pre = L.sex === 'female' ? 'Female_' : 'Male_';
  for (const slot of ['body', 'arms', 'legs', 'feet']) await ch.wear(slot, L[slot] ? [pre + L[slot]] : slot === 'body' ? [] : [pre + (slot === 'arms' ? 'Peasant_Arms' : slot === 'legs' ? 'Peasant_Legs' : 'Peasant_Feet')]);
  for (const [k, v] of Object.entries(L.dye || {})) ch.dyes[k].value.set(...v);
  await ch.setHair(L.hair); ch.hairDye.value.set(2, 0, 1); ch.setSkin('#e8bc98');
  if (def.weapon) ch.setWeapon(weaponDef(def.weapon));
  const n = { def, ch, root: ch.root, p: ch.root.position, name: def.name, role: def.role, npc: true, radius: 0.5 };
  n.p.set(def.at[0], 0, def.at[1]); ch.play(def.role === 'talk' ? 'Idle_Talking_Loop' : 'Idle_Loop');
  return n;
}
