// Beyond white, blue, yellow and gold: sockets and the runes that go in them (符文), the right runes in the right order
// in a white item with just that many sockets making a runeword (符文之語), and sets (套裝) whose pieces add more the
// more of them are worn. Rarity numbers: 0 white, 1 blue, 2 yellow, 3 unique, 4 set, 5 runeword, 6 a rune itself.
export const RARITY_NAME = ['普通', '魔法', '稀有', '傳說', '套裝', '符文之語', '符文'];
export const RARITY_COLOR = ['#d8d4cc', '#6c8cff', '#f0d050', '#c8963a', '#40d040', '#d0b080', '#ff9a40'];
// how many sockets a slot may have
export const MAX_SOCKETS = { weapon: 4, body: 4, head: 2, acc: 2, arms: 1, legs: 2, feet: 1, amulet: 0, ring: 0 };
export const SOCKET_KIND = { anqi: 2, shan: 3, fist: 2 };   // (some weapons hold fewer)

// the 24 runes, weakest first: what each gives in a weapon (w) and in armour (a)
export const RUNES = [
  ['金', { dmgPct: 12 }, { def: 8 }], ['木', { leech: 2 }, { regen: 1 }], ['水', { manaRegen: 1 }, { mana: 15 }], ['火', { fire: 4 }, { life: 15 }],
  ['土', { str: 4 }, { defPct: 15 }], ['風', { aspd: 8 }, { move: 6 }], ['雷', { crit: 4 }, { dodge: 2 }], ['冰', { frostDmg: 4 }, { block: 3 }],
  ['山', { dmgPct: 22 }, { vit: 6 }], ['澤', { poisonPct: 15 }, { manaRegen: 2 }], ['日', { fire: 9 }, { lifePct: 5 }], ['月', { frostDmg: 8 }, { ene: 6 }],
  ['星', { crit: 7 }, { find: 20 }], ['辰', { aspd: 14 }, { dex: 7 }], ['龍', { dmgPct: 35 }, { life: 45 }], ['虎', { str: 10 }, { def: 40 }],
  ['鳳', { burnPct: 30 }, { regen: 4 }], ['龜', { leech: 5 }, { dr: 4 }], ['麟', { dex: 10 }, { vit: 12 }], ['乾', { dmgPct: 50 }, { defPct: 50 }],
  ['坤', { leech: 7 }, { lifePct: 10 }], ['離', { fire: 18 }, { block: 6 }], ['坎', { frostDmg: 16 }, { dr: 6 }], ['太極', { allSkills: 1 }, { allSkills: 1 }],
].map(([name, w, a], k) => ({ id: 'r' + k, k, name, w, a, lvl: Math.max(1, Math.round(1 + k * 1.25)), icon: name[0] }));
export const RUNE = Object.fromEntries(RUNES.map((r) => [r.name, r]));

// runewords: runes by name in order, the slots they can be made in, what they give
export const RUNEWORDS = [
  { name: '天雷', runes: ['乾', '雷'], slots: ['weapon'], mods: { dmgPct: 60, crit: 8, aspd: 15 } },
  { name: '寒江', runes: ['水', '冰', '月'], slots: ['weapon'], mods: { frostDmg: 15, allSkills: 1, dmgPct: 80 } },
  { name: '焚天', runes: ['火', '日', '離'], slots: ['weapon'], mods: { fire: 25, burnPct: 60, dmgPct: 70 } },
  { name: '龍吟', runes: ['龍', '風', '金', '辰'], slots: ['weapon'], mods: { allSkills: 2, dmgPct: 150, aspd: 25, leech: 6 } },
  { name: '鐵壁', runes: ['土', '山'], slots: ['body'], mods: { defPct: 80, life: 60, block: 8 } },
  { name: '玄武', runes: ['龜', '坎', '土'], slots: ['body'], mods: { defPct: 150, dr: 10, lifePct: 15 } },
  { name: '鳳翼', runes: ['鳳', '風', '木'], slots: ['body'], mods: { dodge: 10, move: 20, regen: 6 } },
  { name: '太極', runes: ['太極', '乾', '坤'], slots: ['body'], mods: { allSkills: 2, dr: 12, manaRegen: 4 } },
  { name: '明目', runes: ['星', '月'], slots: ['head'], mods: { find: 60, crit: 5 } },
  { name: '靈台', runes: ['辰', '澤'], slots: ['head'], mods: { manaRegen: 4, mana: 60 } },
  { name: '虎威', runes: ['虎', '金'], slots: ['acc'], mods: { str: 15, dmgPct: 30 } },
  { name: '麟甲', runes: ['麟', '山'], slots: ['legs'], mods: { vit: 15, def: 60 } },
];

// sets: the pieces (on bases), and what 2, 3, ... pieces worn add
export const SETS = {
  youxia: { name: '江湖遊俠', pieces: [['body1', '遊俠布衣', { vit: 4 }], ['legs1', '遊俠布褲', { dex: 4 }], ['feet1', '遊俠布鞋', { move: 8 }]], bonus: { 2: { life: 25 }, 3: { regen: 3, find: 25 } } },
  hanjiang: { name: '寒江', pieces: [['jian2', '寒江劍', { frostDmg: 5 }], ['head1', '寒江笠', { ene: 6 }], ['body2', '寒江衣', { def: 15 }], ['feet2', '寒江履', { move: 10 }]], bonus: { 2: { frostDmg: 6 }, 3: { dmgPct: 40 }, 4: { allSkills: 1, crit: 10 } } },
  baolong: { name: '暴龍', pieces: [['qiang2', '暴龍槍', { dmgPct: 30 }], ['body3', '暴龍甲', { str: 8 }], ['acc1', '暴龍肩', { def: 20 }], ['legs2', '暴龍褲', { vit: 8 }]], bonus: { 2: { fire: 8 }, 3: { aspd: 20 }, 4: { allSkills: 1, burnPct: 60 } } },
  youming: { name: '幽冥', pieces: [['anqi2', '幽冥鏢', { poisonPct: 25 }], ['arms2', '幽冥腕', { dex: 8 }], ['legs2', '幽冥褲', { dodge: 4 }], ['ring', '幽冥戒', { crit: 5 }]], bonus: { 2: { poisonPct: 30 }, 3: { leech: 6 }, 4: { allSkills: 1, dex: 20 } } },
  jingang: { name: '金剛', pieces: [['fist2', '金剛拳', { dmgPct: 30 }], ['body2', '金剛衣', { defPct: 40 }], ['amulet', '金剛佩', { lifePct: 6 }], ['feet1', '金剛鞋', { block: 4 }]], bonus: { 2: { dr: 6 }, 3: { regen: 5 }, 4: { allSkills: 1, lifePct: 15 } } },
  daozhuang: { name: '刀莊', pieces: [['dao2', '刀莊寶刀', { dmgPct: 35 }], ['acc2', '刀莊肩甲', { block: 5 }], ['arms3', '刀莊護臂', { str: 8 }], ['body3', '刀莊戰甲', { def: 30 }]], bonus: { 2: { block: 8 }, 3: { leech: 5 }, 4: { allSkills: 1, defPct: 80 } } },
  yuyao: { name: '馭妖', pieces: [['shan2', '馭妖扇', { summonPct: 25 }], ['head2', '馭妖冠', { ene: 10 }], ['amulet', '馭妖佩', { mana: 30 }], ['ring', '馭妖戒', { manaRegen: 2 }]], bonus: { 2: { summonPct: 40 }, 3: { manaRegen: 4 }, 4: { allSkills: 2 } } },
  tianxia: { name: '天下第一', pieces: [['jian4', '天下劍', { dmgPct: 60 }], ['body4', '天下甲', { defPct: 60 }], ['head2', '天下冠', { allSkills: 1 }], ['acc2', '天下肩', { str: 12 }], ['legs3', '天下裙', { vit: 12 }]],
    bonus: { 2: { crit: 8 }, 3: { lifePct: 15 }, 4: { aspd: 20 }, 5: { allSkills: 2, dmgPct: 100 } } },
};
