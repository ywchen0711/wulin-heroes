// The 108 legendary monsters (傳說魔物): each a monster body from rig/monsters.js, grown big, in the colour of its
// element, with that element's big moves, a name of its own, a lair on the world map, and a unique only it drops.
// Seeded: the same 108 every game.
import { ENEMIES } from './enemies.js?v=39';
import { UNIQUES } from './items.js?v=39';
import { NODES } from './atlas.js?v=38';
import { rng } from './jianghu.js?v=39';

// body: [rig preset, the enemy it fights like, its titles, the lesser kind it calls up]
const BODIES = [
  ['wolfking', 'wolfking', ['嘯月狼', '蒼狼', '狼神'], 'wolf'], ['spider', 'spider', ['蛛后', '千絲魔', '蜘蛛精'], 'spider'], ['snake', 'snake', ['蛇母', '蛇王', '白蛇'], 'snake'],
  ['yeti', 'yeti', ['雪魔', '冰猿', '雪山王'], 'yeti'], ['dragon', 'dragon', ['孽龍', '惡蛟', '龍君'], 'imp'], ['whitehorse', 'whitehorse', ['天馬', '龍駒', '神駒'], 'wildhorse'],
  ['stag', 'stag', ['白鹿', '鹿王', '仙鹿'], 'stag'], ['demon', 'demon', ['魔君', '血魔', '赤魔王'], 'imp'], ['ghost', 'ghost', ['鬼王', '厲鬼', '幽靈'], 'skullghost'], ['yak', 'yak', ['犀魔', '蠻牛王', '鐵角'], 'yak'],
  ['wolf', 'wolf', ['狼王', '天狼', '狼神'], 'wolf'], ['bat', 'bat', ['蝠妖', '血蝠', '夜蝠'], 'bat'], ['bone', 'bone', ['骨魔', '骨仙', '白骨精'], 'bonelet'],
  ['troll', 'troll', ['山魅王', '巨魅', '山鬼'], 'shanxiao'], ['bull', 'bull', ['牛魔', '魔牛', '牛頭將軍'], 'bandit_spear'], ['fox', 'fox', ['狐仙', '妖狐', '九尾狐'], 'fox'],
  ['shanxiao', 'shanxiao', ['山魈王', '猿魔', '猴王'], 'shanxiao'], ['jiangshi', 'jiangshi', ['屍將', '屍魔', '殭屍王'], 'jiangshi'], ['batking', 'batking', ['蝠王', '翼魔', '夜叉'], 'bat'],
  ['shiwang', 'shiwang', ['屍王', '墓主', '冥將'], 'jiangshi'], ['bailady', 'bailady', ['骨后', '白骨娘娘', '骨仙姑'], 'bonelet'], ['bonelet', 'bonelet', ['骷髏將', '鬼兵統領', '骨將'], 'bonelet'],
];
// elements: prefixes, tint, the champion affix it carries, its moves, its shots
const ELEMENTS = [
  { names: ['赤焰', '烈陽', '焚天'], tint: '#ff6030', aura: 0xff6030, affix: 'fire', special: ['nova', 'stomp'], proj: { fx: 'fireball', color: 0xff6030, speed: 12 }, mods: { fire: 14, burnPct: 40 } },
  { names: ['玄冰', '寒霜', '霜牙'], tint: '#80c8ff', aura: 0x80c8ff, affix: 'frost', special: ['nova', 'charge'], proj: { fx: 'wind', color: 0xa0e0ff, speed: 12 }, mods: { frostDmg: 14, block: 6 } },
  { names: ['毒霧', '碧眼', '青鱗'], tint: '#60d060', aura: 0x60e060, affix: 'fury', special: ['nova', 'summon'], proj: { fx: 'dart', color: 0x80ff60, speed: 14 }, mods: { poisonPct: 50, leech: 5 } },
  { names: ['雷霆', '紫電', '奔雷'], tint: '#c080ff', aura: 0xc080ff, affix: 'fast', special: ['charge', 'nova'], proj: { fx: 'wind', color: 0xd0a0ff, speed: 16 }, mods: { crit: 10, aspd: 20 } },
  { names: ['九幽', '幽冥', '噬魂'], tint: '#504060', aura: 0x8060a0, affix: 'strong', special: ['summon', 'charge'], proj: { fx: 'wind', color: 0x8060c0, speed: 11 }, mods: { leech: 8, lifePct: 10 } },
  { names: ['血月', '赤眼', '嗜血'], tint: '#c02020', aura: 0xff2020, affix: 'fury', special: ['charge', 'stomp'], proj: { fx: 'dart', color: 0xff3030, speed: 14 }, mods: { dmgPct: 60, leech: 6 } },
  { names: ['金甲', '萬年', '不壞'], tint: '#d8b040', aura: 0xffd040, affix: 'stone', special: ['stomp', 'nova'], proj: { fx: 'dart', color: 0xffe080, speed: 12 }, mods: { defPct: 80, dr: 6 } },
  { names: ['千面', '鬼面', '無影'], tint: '#d8e4e4', aura: 0xe0ffff, affix: 'fast', special: ['summon', 'nova'], proj: { fx: 'wind', color: 0xe0ffff, speed: 15 }, mods: { dodge: 8, move: 15 } },
  { names: ['狂沙', '黃泉', '裂地'], tint: '#c8a060', aura: 0xd8b070, affix: 'strong', special: ['stomp', 'charge'], proj: { fx: 'dart', color: 0xe0c080, speed: 13 }, mods: { str: 15, vit: 15 } },
];
const PARTS_OF = { weapon: ['之牙', '之爪', '之角', '之骨'], amulet: ['之心', '之珠', '之眼'], ring: ['之環', '之鱗'], body: ['之皮', '之甲'], head: ['之冠', '之首'], acc: ['之翼', '之肩'] };
const BASES_OF = { weapon: ['jian3', 'dao2', 'qiang2', 'anqi2', 'shan2', 'fist2', 'jian4', 'dao3', 'qiang3', 'anqi3', 'shan3', 'fist3'], amulet: ['amulet'], ring: ['ring'], body: ['body3', 'body4'], head: ['head2'], acc: ['acc2'] };

export const LEGENDS = (() => {
  const R = rng(108018), out = [], used = new Set();
  // lairs: the wild places and dungeons, from the nearest to the furthest; the legends spread over them by strength
  const lairs = Object.values(NODES).filter((n) => n.kind !== 'town' && n.kind !== 'sect').sort((a, b) => a.level - b.level);
  for (let i = 0; i < 108; i++) {
    let B, E, name, t = 0;
    do { B = BODIES[Math.floor(R() * BODIES.length)]; E = ELEMENTS[Math.floor(R() * ELEMENTS.length)]; name = E.names[Math.floor(R() * 3)] + B[2][Math.floor(R() * 3)]; } while (used.has(name) && ++t < 200);
    used.add(name);
    const lair = lairs[Math.min(lairs.length - 1, Math.floor((i / 108) * lairs.length))], level = lair.level + 3, scale = 1.25 + R() * 0.5;
    // its own unique
    const slot = ['weapon', 'weapon', 'amulet', 'ring', 'body', 'head', 'acc'][Math.floor(R() * 7)], base = BASES_OF[slot][Math.floor(R() * BASES_OF[slot].length)];
    const uname = name + PARTS_OF[slot][Math.floor(R() * PARTS_OF[slot].length)], umods = { ...E.mods, ...(R() < 0.3 ? { allSkills: 1 } : { dmgPct: 30 + Math.round(level * 2) }), life: 20 + level * 3 };
    UNIQUES.push({ name: uname, base, mods: umods, legend: i });
    const D = ENEMIES[B[1]], id = 'legend_' + i;
    ENEMIES[id] = { ...D, name, boss: true, legend: i, life: Math.round(D.life * 6 + 500), dmg: [D.dmg[0] * 1.6 + 3, D.dmg[1] * 1.6 + 6], speed: D.speed * 1.05, xp: D.xp * 12 + 800, poise: 0.97,
      special: E.special, summon: B[3], proj: D.proj ? { ...D.proj, ...E.proj } : E.proj, tint: E.tint, aura: E.aura, scale, affixes: [E.affix] };
    out.push({ i, id, name, body: B[0], element: E.names[0], lair: lair.id, level, unique: uname, tint: E.tint });
  }
  return out;
})();
export const legendsAt = (node) => LEGENDS.filter((L) => L.lair === node);
