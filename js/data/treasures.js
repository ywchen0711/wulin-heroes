// 寶物譜: a hundred more uniques, fifty more sets and a hundred more runewords, made from a seed so they are the same
// every game. Each draws its affixes from a theme (blood, frost, thunder, poison, the thief, the iron wall...), so a
// piece reads as one thing; the strong ones need a higher level. Added to the lists in items.js and loot.js.
import { BASES, UNIQUES } from './items.js?v=39';
import { SETS, RUNEWORDS, RUNES } from './loot.js?v=37';

const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = rng(80808), pick = (a) => a[Math.floor(R() * a.length)], ri = (a, b) => a + Math.floor(R() * (b - a + 1));
// themes: what goes together. [stat, low, high] at tier 1; stronger tiers multiply
const THEMES = {
  blood: [['bleed', 15, 30], ['leech', 4, 8], ['execute', 25, 50], ['killHeal', 6, 14], ['dmgPct', 30, 70]],
  frost: [['frostDmg', 5, 14], ['freezeHit', 5, 10], ['curse', 8, 15], ['manaRegen', 1, 3], ['ene', 6, 14]],
  thunder: [['paralyze', 6, 12], ['crit', 6, 12], ['aspd', 10, 25], ['double', 8, 16], ['dex', 6, 14]],
  poison: [['poisonHit', 15, 30], ['poisonPct', 20, 50], ['weaken', 10, 18], ['dodge', 3, 7], ['dex', 5, 12]],
  fire: [['burnHit', 15, 30], ['fire', 6, 16], ['burnPct', 20, 50], ['cleave', 15, 30], ['str', 6, 12]],
  thief: [['stealHit', 10, 22], ['goldPct', 20, 50], ['find', 25, 60], ['dodge', 4, 8], ['spdT', 1, 3]],
  crusher: [['crush', 6, 14], ['knock', 10, 20], ['str', 8, 16], ['dmgPct', 40, 80], ['pierce', 15, 30]],
  wall: [['defPct', 40, 100], ['dr', 4, 9], ['block', 5, 10], ['thorns', 5, 15], ['riposte', 10, 20], ['life', 30, 80]],
  sage: [['allSkills', 1, 1], ['mpCost', 8, 18], ['manaRegen', 2, 4], ['xpPct', 6, 15], ['mana', 25, 60]],
  shadow: [['silence', 6, 12], ['trueDmg', 5, 14], ['crit', 6, 12], ['moveT', 1, 1], ['manaLeech', 3, 6]],
  life: [['lifePct', 6, 14], ['regen', 3, 7], ['vit', 8, 16], ['killHeal', 8, 15], ['life', 40, 90]],
};
const THEME_KEYS = Object.keys(THEMES);
// chances (per cent) grow slowly and stop here: a blow that stuns every time would end every fight
const PROC = { bleed: 35, poisonHit: 35, burnHit: 35, crush: 25, stealHit: 30, double: 30, knock: 30, weaken: 30, curse: 30, riposte: 30, paralyze: 20, freezeHit: 20, silence: 20, execute: 80, cleave: 50 };
const SLOT_BASES = { weapon: ['jian1', 'jian2', 'jian3', 'jian4', 'dao1', 'dao2', 'dao3', 'qiang1', 'qiang2', 'qiang3', 'anqi1', 'anqi2', 'anqi3', 'shan1', 'shan2', 'shan3', 'fist1', 'fist2', 'fist3'],
  body: ['body1', 'body2', 'body3', 'body4'], head: ['head1', 'head2'], acc: ['acc1', 'acc2'], arms: ['arms1', 'arms2', 'arms3'], legs: ['legs1', 'legs2', 'legs3'], feet: ['feet1', 'feet2', 'feet3'], amulet: ['amulet'], ring: ['ring'] };
const SLOTS_ORDER = ['weapon', 'weapon', 'weapon', 'body', 'head', 'acc', 'arms', 'legs', 'feet', 'amulet', 'ring'];
// a base for a slot near a level (the deeper the treasure, the better the base)
const baseFor = (slot, tier) => { const l = SLOT_BASES[slot].filter((b) => BASES[b]); return l[Math.min(l.length - 1, Math.floor((tier / 4) * l.length + R() * 1.5))]; };
// a theme's affixes: n of them, at a tier (0 weakest .. 3 strongest)
function themed(theme, n, tier, slot) {
  const pool = [...THEMES[theme]].sort(() => R() - 0.5), out = {}, k = 1 + tier * 0.45, kp = 1 + tier * 0.2;
  for (const [stat, lo, hi] of pool.slice(0, n)) { if (stat === 'allSkills' || stat === 'moveT') { out[stat] = 1; continue; }
    const proc = PROC[stat]; out[stat] = proc ? Math.min(proc, Math.round((lo + R() * (hi - lo)) * kp)) : Math.round((lo + R() * (hi - lo)) * k); }
  if (slot === 'weapon' && !out.dmgPct) out.dmgPct = Math.round((25 + R() * 35) * k);
  return out;
}

// ---------------------------------------------------------------- 100 uniques
const SWORDS = '青冥 赤霄 湛盧 魚腸 龍淵 泰阿 純鈞 干將 莫邪 承影 含光 宵練 巨闕 七星 碧血 秋水 斷水 驚鯢 滅魂 卻邪 真剛 懸翦 白虹 紫電 流光 鎮嶽 飲冰 落霞 天問 無塵'.split(' ');
const WORDS = '寒山 孤雲 斷崖 驚濤 長河 落日 殘月 飛雪 冷夜 狂沙 青蓮 烈陽 幽谷 雷音 天涯 浮生 歸塵 墨池 玄霜 碧落 鐵骨 金蟬 烏蠶 天蠶 赤炎 銀河 九霄 八荒 滄浪 蒼梧'.split(' ');
const NOUN = { weapon: { jian: '劍', dao: '刀', qiang: '槍', anqi: '針', shan: '扇', fist: '拳套' }, body: ['衣', '甲', '袍'], head: ['冠', '笠', '巾'], acc: ['肩', '翼'], arms: ['護腕', '臂甲'], legs: ['戰裙', '綁腿'], feet: ['靴', '履'], amulet: ['佩', '璧', '珠'], ring: ['戒', '環'] };
{ const used = new Set(UNIQUES.map((u) => u.name));
  for (let i = 0; i < 100; i++) {
    const slot = SLOTS_ORDER[i % SLOTS_ORDER.length], tier = Math.min(3, Math.floor(i / 25)), base = baseFor(slot, tier), B = BASES[base], theme = THEME_KEYS[(i * 7) % THEME_KEYS.length];
    let name, t = 0; do { name = slot === 'weapon' ? pick(SWORDS) + NOUN.weapon[B.kind] : pick(WORDS) + pick(NOUN[slot]); } while (used.has(name) && ++t < 50); if (used.has(name)) name += '・' + (i + 1); used.add(name);
    UNIQUES.push({ name, base, mods: themed(theme, 3 + (tier > 1 ? 1 : 0) + (R() < 0.3 ? 1 : 0), tier, slot), theme });
  }
}

// ---------------------------------------------------------------- 50 sets
const SET_NAMES = '青龍 白虎 朱雀 玄武 麒麟 鯤鵬 蒼狼 赤蛟 金蟬 碧蛇 寒梅 傲竹 幽蘭 秋菊 風雷 星斗 日月 乾坤 八荒 六合 天罡 地煞 歸雲 逐浪 驚鴻 臥龍 伏虎 鳴鳳 嘯月 踏雪 聽雨 觀潮 破軍 貪狼 七殺 天機 太白 熒惑 辰星 鎮星 紫薇 天樞 搖光 開陽 玉衡 天璇 天權 天璣 北斗 南斗'.split(' ');
const PIECE = { weapon: '兵', body: '衣', head: '冠', acc: '肩', arms: '腕', legs: '裳', feet: '履', amulet: '佩', ring: '戒' };
SET_NAMES.forEach((nm, i) => {
  const id = 'set' + i, n = 2 + (i % 4), tier = Math.min(3, Math.floor(i / 13)), theme = THEME_KEYS[(i * 5 + 3) % THEME_KEYS.length], theme2 = THEME_KEYS[(i * 3 + 1) % THEME_KEYS.length];
  const slots = ['weapon', 'body', 'head', 'acc', 'arms', 'legs', 'feet', 'amulet', 'ring'].sort(() => R() - 0.5).slice(0, n);
  const pieces = slots.map((slot) => { const base = baseFor(slot, tier); return [base, nm + PIECE[slot], themed(R() < 0.5 ? theme : theme2, 2, tier, slot)]; });
  const bonus = {}; for (let k = 2; k <= n; k++) bonus[k] = themed(k === n ? theme : theme2, k === n ? 3 : 1, tier + (k === n ? 1 : 0), 'x');
  SETS[id] = { name: nm, pieces, bonus, theme };
});

// ---------------------------------------------------------------- 100 runewords
const RW_NAMES = '斷魂 驚雷 寒霜 烈火 疾風 流星 落月 孤峰 長虹 碧海 飛瀑 怒濤 天罰 地動 山崩 海嘯 冰河 熔岩 暗夜 黎明 黃昏 子夜 鐵壁 銅牆 金身 玉骨 冰心 火眼 雷霆 風行 雨師 雲中 霧隱 雪舞 霜降 冬藏 春生 夏長 秋收 歸元 混沌 太虛 無極 兩儀 四象 八卦 九宮 十方 百煉 千錘 萬劍 一指 一氣 一線 回天 返照 涅槃 輪迴 因果 業火 慈悲 菩提 般若 金剛 羅漢 修羅 夜叉 判官 無常 閻羅 鬼哭 神嚎 龍吟 虎嘯 鶴唳 鳳鳴 麟趾 龜息 蛇行 狼顧 鷹揚 熊經 鹿奔 猿擊 燕返 蝶影 蜂刺 蠍尾 蛛網 蟾毒 蜈蚣 螳臂 蟬蛻 蠶絲 蟻聚 螢光 蝠翼 蛟騰 鯨吞'.split(' ');
{ const taken = new Set(RUNEWORDS.map((w) => w.slots[0] + ':' + w.runes.join('|'))), MAXS = { weapon: 4, body: 4, head: 2, acc: 2, legs: 2 }, slotsCycle = ['weapon', 'weapon', 'body', 'weapon', 'head', 'body', 'acc', 'legs'];
  RW_NAMES.slice(0, 100).forEach((nm, i) => {
    const slot = slotsCycle[i % slotsCycle.length], len = Math.max(2, Math.min(MAXS[slot], 2 + Math.floor(R() * (MAXS[slot] - 1)))), tier = Math.min(3, Math.floor(i / 25));
    let runes, key, t = 0; do { runes = Array.from({ length: len }, () => RUNES[Math.min(RUNES.length - 1, Math.floor(R() * (8 + tier * 5.5)))].name); key = slot + ':' + runes.join('|'); } while (taken.has(key) && ++t < 100);
    taken.add(key); const theme = THEME_KEYS[(i * 11 + 2) % THEME_KEYS.length];
    RUNEWORDS.push({ name: nm, runes, slots: [slot], mods: themed(theme, 3 + Math.floor(len / 2), tier + (len >= 4 ? 1 : 0), slot), theme });
  });
}
export const THEME_NAME = { blood: '血', frost: '寒', thunder: '雷', poison: '毒', fire: '火', thief: '盜', crusher: '碎', wall: '壁', sage: '賢', shadow: '影', life: '命' };
