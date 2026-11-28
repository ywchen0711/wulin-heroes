// Item bases, affixes and uniques. A base: its slot, level, damage or defence, value, and for armour the garment it
// shows on the body (the paper doll: what you wear is what you see). Affixes roll on blue (1-2) and yellow (3-4)
// items; a unique is a fixed set of them with its own name. Add bases, affixes or uniques here and they drop.
export const SLOTS = { weapon: '兵器', head: '頭', body: '身', acc: '肩', arms: '手', legs: '腿', feet: '足', amulet: '頸', ring: '指' };
export const BASES = {
  jian1: { name: '鐵劍', slot: 'weapon', kind: 'jian', dmg: [3, 7], lvl: 1, icon: '劍' }, jian2: { name: '青鋼劍', slot: 'weapon', kind: 'jian', dmg: [6, 12], lvl: 5, icon: '劍' }, jian3: { name: '龍泉劍', slot: 'weapon', kind: 'jian', dmg: [10, 19], lvl: 10, icon: '劍' },
  dao1: { name: '環首刀', slot: 'weapon', kind: 'dao', dmg: [4, 8], lvl: 1, icon: '刀' }, dao2: { name: '鬼頭刀', slot: 'weapon', kind: 'dao', dmg: [7, 14], lvl: 6, icon: '刀' },
  qiang1: { name: '白蠟槍', slot: 'weapon', kind: 'qiang', dmg: [4, 9], lvl: 1, icon: '槍' }, qiang2: { name: '梨花槍', slot: 'weapon', kind: 'qiang', dmg: [8, 15], lvl: 6, icon: '槍' },
  anqi1: { name: '柳葉鏢', slot: 'weapon', kind: 'anqi', dmg: [2, 6], lvl: 1, icon: '鏢' }, anqi2: { name: '透骨釘', slot: 'weapon', kind: 'anqi', dmg: [5, 11], lvl: 6, icon: '鏢' },
  shan1: { name: '鐵骨扇', slot: 'weapon', kind: 'shan', dmg: [3, 8], lvl: 1, icon: '扇' }, shan2: { name: '玄鐵扇', slot: 'weapon', kind: 'shan', dmg: [6, 13], lvl: 6, icon: '扇' }, shan3: { name: '紫竹扇', slot: 'weapon', kind: 'shan', dmg: [10, 19], lvl: 11, icon: '扇' },
  jian4: { name: '寒鐵劍', slot: 'weapon', kind: 'jian', dmg: [15, 27], lvl: 14, icon: '劍' }, dao3: { name: '斬馬刀', slot: 'weapon', kind: 'dao', dmg: [12, 23], lvl: 10, icon: '刀' },
  qiang3: { name: '虎頭槍', slot: 'weapon', kind: 'qiang', dmg: [12, 24], lvl: 10, icon: '槍' }, anqi3: { name: '喪門釘', slot: 'weapon', kind: 'anqi', dmg: [9, 18], lvl: 10, icon: '釘' },
  fist1: { name: '鐵拳套', slot: 'weapon', kind: 'fist', dmg: [3, 7], lvl: 1, icon: '拳' }, fist2: { name: '金剛指虎', slot: 'weapon', kind: 'fist', dmg: [7, 14], lvl: 6, icon: '拳' }, fist3: { name: '佛光拳套', slot: 'weapon', kind: 'fist', dmg: [12, 22], lvl: 11, icon: '拳' },
  body1: { name: '粗布衣', slot: 'body', def: [3, 6], lvl: 1, look: 'Peasant_Body', icon: '衣' }, body2: { name: '皮甲', slot: 'body', def: [8, 14], lvl: 4, look: 'Ranger_Body', icon: '甲' },
  body3: { name: '鎖子甲', slot: 'body', def: [15, 24], lvl: 9, look: 'Ranger_Body', icon: '甲' }, body4: { name: '玄武甲', slot: 'body', def: [24, 36], lvl: 14, look: 'Ranger_Body', icon: '甲' },
  body5: { name: '長衫', slot: 'body', def: [3, 7], lvl: 2, look: 'Peasant_Body', icon: '衫' }, body6: { name: '道袍', slot: 'body', def: [6, 12], lvl: 6, look: 'Peasant_Body', icon: '袍' },
  body7: { name: '錦袍', slot: 'body', def: [14, 24], lvl: 12, look: 'Peasant_Body', icon: '袍' },
  head1: { name: '斗篷帽', slot: 'head', def: [2, 4], lvl: 1, look: 'Ranger_Head_Hood', icon: '帽' }, head2: { name: '鐵笠', slot: 'head', def: [6, 11], lvl: 8, icon: '笠' },
  head3: { name: '頭巾', slot: 'head', def: [1, 3], lvl: 1, icon: '巾' }, head4: { name: '幞頭', slot: 'head', def: [3, 6], lvl: 5, icon: '幞' }, head5: { name: '鐵盔', slot: 'head', def: [9, 15], lvl: 10, icon: '盔' },
  head6: { name: '束髮金冠', slot: 'head', def: [6, 11], lvl: 13, icon: '冠' },
  acc1: { name: '護肩', slot: 'acc', def: [3, 6], lvl: 3, look: 'Ranger_Acc_Pauldron', icon: '肩' }, acc2: { name: '虎紋護肩', slot: 'acc', def: [8, 14], lvl: 9, look: 'Ranger_Acc_Pauldron', icon: '肩' }, acc3: { name: '披風', slot: 'acc', def: [2, 5], lvl: 4, icon: '披' },
  arms1: { name: '布袖', slot: 'arms', def: [1, 3], lvl: 1, look: 'Peasant_Arms', icon: '袖' }, arms2: { name: '皮護腕', slot: 'arms', def: [3, 6], lvl: 3, look: 'Ranger_Arms', icon: '腕' }, arms3: { name: '鐵護臂', slot: 'arms', def: [7, 12], lvl: 9, look: 'Ranger_Arms', icon: '臂' }, arms4: { name: '廣袖', slot: 'arms', def: [2, 5], lvl: 5, look: 'Peasant_Arms', icon: '袖' },
  legs1: { name: '布褲', slot: 'legs', def: [2, 4], lvl: 1, look: 'Peasant_Legs', icon: '褲' }, legs2: { name: '皮褲', slot: 'legs', def: [4, 8], lvl: 4, look: 'Ranger_Legs', icon: '褲' }, legs3: { name: '戰裙', slot: 'legs', def: [9, 15], lvl: 9, look: 'Ranger_Legs', icon: '裙' },
  feet1: { name: '布鞋', slot: 'feet', def: [1, 3], lvl: 1, look: 'Peasant_Feet', icon: '鞋' }, feet2: { name: '長靴', slot: 'feet', def: [3, 6], lvl: 4, look: 'Ranger_Feet_Boots', icon: '靴' }, feet3: { name: '鐵靴', slot: 'feet', def: [7, 12], lvl: 9, look: 'Ranger_Feet_Boots', icon: '靴' },
  amulet: { name: '玉佩', slot: 'amulet', lvl: 3, icon: '玉', noplain: true }, ring: { name: '戒指', slot: 'ring', lvl: 2, icon: '戒', noplain: true },
};
export const POTIONS = { hp: { name: '金創藥', icon: '紅', heal: 0.45, value: 25 }, mp: { name: '回氣丹', icon: '藍', mana: 0.5, value: 25 }, tp: { name: '回城符', icon: '符', value: 50 } };
// affixes: [stat, min, max per item level step], where they can roll, prefix or suffix name
export const AFFIX = [
  { id: 'edmg', name: '鋒利', pre: true, slots: ['weapon'], stat: 'dmgPct', r: [15, 40] },
  { id: 'fire', name: '赤焰', pre: true, slots: ['weapon'], stat: 'fire', r: [2, 6] },
  { id: 'leech', name: '飲血', pre: true, slots: ['weapon', 'ring', 'amulet'], stat: 'leech', r: [3, 7] },
  { id: 'aspd', name: '迅捷', pre: true, slots: ['weapon', 'arms'], stat: 'aspd', r: [10, 20] },
  { id: 'edef', name: '堅固', pre: true, slots: ['body', 'head', 'acc', 'arms', 'legs', 'feet'], stat: 'defPct', r: [20, 50] },
  { id: 'life', name: '之命', slots: ['body', 'head', 'acc', 'legs', 'amulet', 'ring', 'feet'], stat: 'life', r: [8, 24] },
  { id: 'mana', name: '之氣', slots: ['head', 'amulet', 'ring', 'weapon'], stat: 'mana', r: [6, 18] },
  { id: 'str', name: '猛虎', slots: ['weapon', 'arms', 'ring', 'amulet', 'body'], stat: 'str', r: [2, 6] },
  { id: 'dex', name: '靈猴', slots: ['weapon', 'feet', 'ring', 'amulet', 'arms'], stat: 'dex', r: [2, 6] },
  { id: 'vit', name: '蠻牛', slots: ['body', 'legs', 'ring', 'amulet', 'acc'], stat: 'vit', r: [2, 6] },
  { id: 'ene', name: '仙鶴', slots: ['head', 'amulet', 'ring'], stat: 'ene', r: [2, 6] },
  { id: 'move', name: '疾風', slots: ['feet'], stat: 'move', r: [10, 20] },
  { id: 'regen', name: '回春', slots: ['amulet', 'ring', 'body'], stat: 'regen', r: [1, 3] },
  { id: 'find', name: '尋寶', slots: ['amulet', 'ring', 'head'], stat: 'find', r: [10, 30] },
  { id: 'allsk', name: '宗師', pre: true, slots: ['amulet', 'weapon', 'head'], stat: 'allSkills', r: [1, 1], flat: true, rare: 0.25 },
  { id: 'crit', name: '致命', pre: true, slots: ['weapon', 'ring', 'amulet', 'arms'], stat: 'crit', r: [3, 7] },
  { id: 'dodge', name: '飄逸', pre: true, slots: ['feet', 'body', 'acc', 'legs'], stat: 'dodge', r: [2, 4], flat: true },
  { id: 'block', name: '銅牆', pre: true, slots: ['body', 'acc', 'arms'], stat: 'block', r: [2, 5], flat: true },
  { id: 'mreg', name: '靜心', slots: ['amulet', 'ring', 'head', 'body'], stat: 'manaRegen', r: [1, 3], flat: true },
  { id: 'summ', name: '馭妖', slots: ['amulet', 'head', 'weapon'], stat: 'summonPct', r: [10, 25] },
  { id: 'pois', name: '劇毒', pre: true, slots: ['weapon', 'ring', 'arms'], stat: 'poisonPct', r: [8, 20] },
  { id: 'burn', name: '焚燒', pre: true, slots: ['weapon', 'ring', 'amulet'], stat: 'burnPct', r: [8, 20] },
  { id: 'frost', name: '寒冰', pre: true, slots: ['weapon'], stat: 'frostDmg', r: [2, 6] },
  { id: 'lifep', name: '長生', slots: ['body', 'amulet', 'legs'], stat: 'lifePct', r: [3, 8], flat: true },
];
export const STATS = { dmgPct: '傷害 +{v}%', fire: '附加火焰傷害 +{v}', leech: '吸取生命 {v}%', aspd: '攻擊速度 +{v}%', defPct: '防禦 +{v}%', life: '生命 +{v}', mana: '內力 +{v}',
  str: '力量 +{v}', dex: '身法 +{v}', vit: '根骨 +{v}', ene: '內力上限 +{v}'.replace('上限', ''), move: '移動速度 +{v}%', regen: '每秒回復生命 {v}', find: '尋寶機率 +{v}%', def: '防禦 +{v}', dmg: '傷害 +{v}',
  allSkills: '所有武學 +{v} 重', crit: '會心 +{v}%', dodge: '閃避 +{v}%', block: '格擋 +{v}%', manaRegen: '每秒回復內力 {v}', summonPct: '召喚物強度 +{v}%', poisonPct: '毒性傷害 +{v}%',
  burnPct: '灼燒傷害 +{v}%', frostDmg: '附加寒冰傷害 +{v}', lifePct: '生命 +{v}%' };
STATS.ene = '內力修為 +{v}';
// yellow item names: two random syllables and a word for the kind of thing
export const RARE_A = ['血', '影', '寒', '狂', '玄', '幽', '赤', '霜', '雷', '鬼', '天', '孤', '殘', '斷', '風', '龍'];
export const RARE_B = { weapon: ['鋒', '刃', '牙', '嘯', '鳴'], body: ['甲', '衣', '袍'], head: ['冠', '帽', '巾'], acc: ['肩', '翼'], arms: ['腕', '爪'], legs: ['褲', '裳'], feet: ['履', '靴'], amulet: ['佩', '璧'], ring: ['戒', '環'] };
export const UNIQUES = [
  { name: '龍門劍', base: 'jian2', mods: { dmgPct: 60, str: 8, leech: 6, fire: 5 }, dye: [1, 0.12, 1] },
  { name: '霸王槍', base: 'qiang2', mods: { dmgPct: 70, vit: 10, aspd: 15 } },
  { name: '暴雨梨花', base: 'anqi2', mods: { dmgPct: 55, dex: 10, aspd: 20 } },
  { name: '金縷衣', base: 'body2', mods: { defPct: 80, life: 40, regen: 3 }, dye: [1, 0.13, 1] },
  { name: '踏雪無痕', base: 'feet2', mods: { move: 30, dex: 8, defPct: 40 }, dye: [3, 0, 1] },
  { name: '牛魔角', base: 'head1', mods: { life: 50, str: 10, defPct: 60 }, dye: [1, 0.02, 1] },
  { name: '和氏璧', base: 'amulet', mods: { life: 30, mana: 30, find: 40, ene: 8 } },
  { name: '寒江雪', base: 'jian3', mods: { allSkills: 1, frostDmg: 8, manaRegen: 2, dmgPct: 50 }, dye: [3, 0, 1] },
  { name: '冷月槍', base: 'qiang3', mods: { fire: 9, burnPct: 40, aspd: 15, dmgPct: 60 } },
  { name: '屠千秋的袖箭', base: 'anqi3', mods: { allSkills: 1, poisonPct: 45, dex: 12, crit: 8 } },
  { name: '奕叡的龍門刀', base: 'dao3', mods: { dmgPct: 80, leech: 8, block: 6, str: 10 } },
  { name: '苦禪的佛珠', base: 'amulet', mods: { allSkills: 1, lifePct: 10, regen: 4, defPct: 30 } },
  { name: '墨無涯的馭妖扇', base: 'shan3', mods: { allSkills: 1, summonPct: 50, ene: 12, manaRegen: 2 } },
  { name: '金剛不壞', base: 'fist2', mods: { crit: 10, str: 12, aspd: 20, dmgPct: 60 } },
  { name: '蝠王之翼', base: 'acc2', mods: { dodge: 8, move: 20, dex: 8 }, dye: [1, 0.78, 0.7] },
  { name: '屍王冠', base: 'head2', mods: { life: 70, lifePct: 8, defPct: 60 }, dye: [1, 0.12, 1] },
  { name: '白骨手鐲', base: 'ring', mods: { manaRegen: 3, ene: 10, poisonPct: 20, mana: 25 } },
  { name: '黑風寨主的戰裙', base: 'legs3', mods: { vit: 12, block: 6, defPct: 70 }, dye: [2, 0, 1] },
  { name: '血刀', base: 'dao2', mods: { leech: 10, dmgPct: 55, crit: 6 }, dye: [1, 0, 1] },
];
