// The schools (流派) of the Longmen wulin a hero can join, after the sects of 龍門江湖志: each has its leader, its
// weapon, how its plain attack works, its starting stats and clothes, and a skill tree of three branches of four
// skills. A skill needs a character level (req) and, after the first in its branch, a point in the one before it.
// Skill types (actors.js castSkill runs them):
//   proj   a projectile (count / spread fan them out; ring: all round); pierce; elem rides on its hits
//   aoe    around you        cone   in front (angle)      line   a thrust ahead (length, width)
//   dash   you rush to a point, hitting what you pass      blink  you vanish and reappear
//   rain   blows fall on a spot after a warning (ticks, every, radius)
//   buff   for dur seconds: mods (each [at level 1, per level]); shield absorbs damage; dr cuts it
//   heal   restores heal [fraction of life at level 1, per level]
//   summon calls kind (a monster preset, or 'shadow') x count for dur seconds
//   passive  always on: mods per level
// dmg: [times weapon damage at level 1, per level]. elem: frost (slows), freeze (stops), fire (burns), poison, stun.
const P = (stat, per) => ({ [stat]: per });
export const CLASSES = {
  jian: {
    name: '寒江閣', weapon: 'jian', start: 'jian1', leader: '柳寒煙', icon: '劍',
    desc: '寒江閣主柳寒煙，一劍寒江。劍氣縱橫，冰心入骨，身法如踏雪無痕。',
    stats: { str: 20, dex: 22, vit: 20, ene: 15 }, life: 50, mana: 25,
    basic: { stat: 'str' },
    look: { body: 'Peasant_Body', arms: 'Peasant_Arms', legs: 'Peasant_Legs', feet: 'Peasant_Feet', dye: { body: [1, 0.55, 0.6], legs: [3, 0, 1] } },
    tree: [
      { name: '寒江劍法', skills: [
        { id: 'jianqi', name: '劍氣', icon: '氣', type: 'proj', req: 1, dmg: [1.2, 0.18], mana: 4, cd: 0.35, clip: 'Sword_Regular_B', speed: 17, range: 13, radius: 0.7, pierce: 2, fx: 'crescent', color: 0x9fe8ff, desc: '揮劍放出一道劍氣，可貫穿兩個敵人。' },
        { id: 'sandie', name: '寒江三疊', icon: '疊', type: 'line', req: 3, dmg: [2.1, 0.3], mana: 6, cd: 0.8, clip: 'Sword_Regular_C', length: 4.5, width: 1.4, fx: 'thrust', color: 0xb8f0ff, elem: 'frost', desc: '三劍疊成一劍，直刺前方，寒氣使敵遲緩。' },
        { id: 'luoxue', name: '落雪劍陣', icon: '陣', type: 'rain', req: 6, dmg: [0.9, 0.14], mana: 12, cd: 3, clip: 'Spell_Simple_Shoot', range: 12, radius: 3, ticks: 6, every: 0.22, fall: 'sword', color: 0xcff4ff, elem: 'frost', desc: '指向一處，飛劍如雪落下，連刺六次。' },
        { id: 'wanjian', name: '萬劍歸宗', icon: '萬', type: 'proj', req: 12, dmg: [1.5, 0.22], mana: 20, cd: 5, clip: 'Sword_Heavy_Combo', ring: true, count: 18, speed: 15, range: 11, radius: 0.7, pierce: 3, fx: 'crescent', color: 0xe0faff, desc: '十八道劍氣自身周圍四面八方射出。' },
      ] },
      { name: '冰心訣', skills: [
        { id: 'bingxin', name: '冰心', icon: '冰', type: 'passive', req: 1, mods: { manaRegen: 0.3, frostDmg: 2 }, desc: '心如寒冰：內力回復更快，攻擊附帶寒冰傷害。' },
        { id: 'hanshuang', name: '寒霜護體', icon: '霜', type: 'buff', req: 3, mana: 10, cd: 12, clip: 'Spell_Simple_Shoot', dur: 20, mods: { def: [15, 6], thornsFrost: [1, 0] }, color: 0xa0e0ff, desc: '寒霜罩體，防禦大增，近身攻擊你的敵人會被凍緩。' },
        { id: 'ningbing', name: '凝冰劍', icon: '凝', type: 'proj', req: 6, dmg: [1.6, 0.25], mana: 9, cd: 1.2, clip: 'Sword_Regular_A', speed: 14, range: 12, radius: 0.9, fx: 'crescent', color: 0x80c8ff, elem: 'freeze', desc: '凝寒成劍，中者冰封片刻，動彈不得。' },
        { id: 'bingfeng', name: '冰封千里', icon: '封', type: 'aoe', req: 12, dmg: [2.2, 0.3], mana: 22, cd: 8, clip: 'Sword_Heavy_Combo', radius: 6, fx: 'ring', color: 0xb0e8ff, elem: 'freeze', desc: '寒氣自身爆開，方圓之內盡數冰封。' },
      ] },
      { name: '踏雪身法', skills: [
        { id: 'qinggong', name: '輕功', icon: '輕', type: 'dash', req: 1, dmg: [0.8, 0.12], mana: 6, cd: 2.2, clip: 'Sword_Dash', dist: 7.5, radius: 1.4, fx: 'trail', color: 0xffffff, desc: '踏風而行，瞬間掠至前方，沿途敵人皆受傷。' },
        { id: 'xuanfeng', name: '旋風劍', icon: '旋', type: 'aoe', req: 3, dmg: [1.7, 0.22], mana: 9, cd: 1.4, clip: 'Sword_Heavy_Combo', radius: 3.4, fx: 'ring', color: 0xffe0a0, desc: '旋身連斬，傷及身旁所有敵人。' },
        { id: 'taxue', name: '踏雪無痕', icon: '踏', type: 'passive', req: 6, mods: { move: 3, dodge: 2 }, desc: '身輕如燕：移動更快，更容易閃開攻擊。' },
        { id: 'guanghan', name: '一劍光寒', icon: '光', type: 'buff', req: 12, mana: 15, cd: 25, clip: 'Sword_Block', dur: 12, mods: { crit: [15, 2], dmgPct: [30, 6] }, color: 0xffffff, desc: '凝神一劍：一段時間內會心一擊大增。' },
      ] },
    ],
  },
  qiang: {
    name: '暴龍崖', weapon: 'qiang', start: 'qiang1', leader: '冷笑天', icon: '槍',
    desc: '暴龍崖主冷笑天，一桿長槍挑遍西北。槍出如龍，炎勁焚天，霸體不倒。',
    stats: { str: 26, dex: 18, vit: 24, ene: 10 }, life: 60, mana: 18,
    basic: { stat: 'str' },
    look: { body: 'Ranger_Body', arms: 'Ranger_Arms', legs: 'Ranger_Legs', feet: 'Ranger_Feet_Boots', dye: { body: [1, 0.02, 0.8], legs: [2, 0, 1] } },
    tree: [
      { name: '暴龍槍法', skills: [
        { id: 'tuci', name: '突刺', icon: '刺', type: 'line', req: 1, dmg: [1.6, 0.2], mana: 4, cd: 0.5, clip: 'Sword_Dash', length: 5, width: 1.2, fx: 'thrust', color: 0xffd8a0, desc: '直刺而出，前方一線的敵人都會被貫穿。' },
        { id: 'hengsao', name: '橫掃千軍', icon: '掃', type: 'cone', req: 3, dmg: [1.5, 0.2], mana: 8, cd: 1.2, clip: 'Sword_Heavy_Combo', radius: 3.6, angle: 140, fx: 'arc', color: 0xffc070, knock: 2.5, desc: '大槍橫掃，擊退前方扇形範圍的敵人。' },
        { id: 'longjuan', name: '龍捲槍', icon: '捲', type: 'aoe', req: 6, dmg: [2, 0.28], mana: 12, cd: 2.5, clip: 'Sword_Heavy_Combo', radius: 4.2, fx: 'ring', color: 0xffb060, knock: 2, desc: '舞槍成龍捲，四周敵人盡被捲飛。' },
        { id: 'chuhai', name: '暴龍出海', icon: '龍', type: 'dash', req: 12, dmg: [3, 0.4], mana: 18, cd: 6, clip: 'Sword_Dash', dist: 11, radius: 2, fx: 'trail', color: 0xff7030, elem: 'fire', stun: 1, desc: '人槍合一化作火龍，貫穿一路，中者燃燒。' },
      ] },
      { name: '龍炎', skills: [
        { id: 'yanlong', name: '炎龍勁', icon: '炎', type: 'passive', req: 1, mods: { fire: 1.5, burnPct: 6 }, desc: '槍上帶炎：攻擊附加火焰傷害，灼燒更烈。' },
        { id: 'huolong', name: '火龍槍', icon: '火', type: 'proj', req: 3, dmg: [1.4, 0.2], mana: 7, cd: 0.9, clip: 'Sword_Regular_A', speed: 13, range: 12, radius: 0.9, fx: 'fireball', color: 0xff6a20, elem: 'fire', desc: '槍尖擲出一團火龍，中者燃燒。' },
        { id: 'yanquan', name: '烈焰槍圈', icon: '焰', type: 'aoe', req: 6, dmg: [1.6, 0.24], mana: 13, cd: 3, clip: 'Sword_Heavy_Combo', radius: 4, fx: 'ring', color: 0xff5a10, elem: 'fire', desc: '槍舞成火圈，燒灼身旁的敵人。' },
        { id: 'fentian', name: '焚天', icon: '焚', type: 'rain', req: 12, dmg: [1.1, 0.16], mana: 22, cd: 6, clip: 'Spell_Simple_Shoot', range: 12, radius: 3.6, ticks: 8, every: 0.25, fall: 'fire', color: 0xff6020, elem: 'fire', desc: '天火降下，一處化作火海。' },
      ] },
      { name: '霸體', skills: [
        { id: 'chongfeng', name: '衝鋒', icon: '衝', type: 'dash', req: 1, dmg: [1.3, 0.18], mana: 7, cd: 2.5, clip: 'Sword_Dash', dist: 9, radius: 1.6, stun: 1.2, fx: 'trail', color: 0xffa060, desc: '挺槍衝鋒，撞上的敵人短暫暈眩。' },
        { id: 'tiegu', name: '鐵骨', icon: '骨', type: 'passive', req: 3, mods: { lifePct: 4, defPct: 6 }, desc: '鐵打的筋骨：生命與防禦提高。' },
        { id: 'zhanhou', name: '戰吼', icon: '吼', type: 'buff', req: 6, mana: 10, cd: 18, clip: 'Idle_Shield_Break', dur: 15, mods: { dmgPct: [25, 6], aspd: [10, 2] }, stunAround: 4, color: 0xffd060, desc: '一聲暴喝，震暈身旁的敵人，自身攻勢大增。' },
        { id: 'budong', name: '不動如山', icon: '山', type: 'buff', req: 12, mana: 16, cd: 30, clip: 'Sword_Block', dur: 10, mods: { dr: [35, 3] }, color: 0xd8b070, desc: '站樁如山：一段時間內所受傷害大減。' },
      ] },
    ],
  },
  anqi: {
    name: '幽冥教', weapon: 'anqi', start: 'anqi1', leader: '屠千秋', icon: '鏢',
    desc: '幽冥教主屠千秋，袖裡藏針，掌中有毒。暗器、毒功、鬼影，殺人於無形。',
    stats: { str: 15, dex: 28, vit: 18, ene: 20 }, life: 44, mana: 32,
    basic: { stat: 'dex' },
    look: { body: 'Ranger_Body', arms: 'Ranger_Arms', legs: 'Ranger_Legs', feet: 'Ranger_Feet_Boots', head: 'Ranger_Head_Hood', dye: { body: [2, 0, 1], legs: [2, 0, 1], head: [2, 0, 1] } },
    tree: [
      { name: '暗器', skills: [
        { id: 'feibiao', name: '天女散花', icon: '散', type: 'proj', req: 1, dmg: [0.85, 0.12], mana: 6, cd: 0.6, clip: 'OverhandThrow', count: 5, spread: 0.55, speed: 20, range: 12, radius: 0.5, fx: 'dart', color: 0xd0d8e0, desc: '一手撒出五枚飛鏢，呈扇形飛散。' },
        { id: 'tougu', name: '透骨釘', icon: '釘', type: 'proj', req: 3, dmg: [1.8, 0.26], mana: 6, cd: 0.7, clip: 'OverhandThrow', speed: 26, range: 15, radius: 0.5, pierce: 5, fx: 'dart', color: 0xffffff, desc: '一枚釘子穿透一整排敵人。' },
        { id: 'baoyu', name: '暴雨梨花', icon: '雨', type: 'rain', req: 6, dmg: [0.7, 0.11], mana: 13, cd: 3, clip: 'OverhandThrow', range: 12, radius: 3.2, ticks: 8, every: 0.15, fall: 'needle', color: 0xe0e8f0, desc: '機括一響，銀針如暴雨灑落一處。' },
        { id: 'yanwang', name: '閻王帖', icon: '帖', type: 'proj', req: 12, dmg: [5, 0.7], mana: 20, cd: 8, clip: 'OverhandThrow', speed: 22, range: 14, radius: 0.7, fx: 'dart', color: 0xff3020, desc: '閻王要你三更死：一張帖子，一擊重創。' },
      ] },
      { name: '毒功', skills: [
        { id: 'dubiao', name: '毒鏢', icon: '毒', type: 'proj', req: 1, dmg: [0.6, 0.1], mana: 5, cd: 0.8, clip: 'OverhandThrow', speed: 18, range: 13, radius: 0.5, elem: 'poison', poison: [2.2, 0.35], fx: 'dart', color: 0x80ff60, desc: '淬毒的飛鏢，中者持續失血。' },
        { id: 'wudu', name: '五毒掌', icon: '掌', type: 'cone', req: 3, dmg: [1.2, 0.18], mana: 7, cd: 1.1, clip: 'Punch_Cross', radius: 2.8, angle: 100, fx: 'arc', color: 0x70e050, elem: 'poison', poison: [3, 0.45], desc: '一掌拍出五毒，前方的敵人全數中毒。' },
        { id: 'duwu', name: '毒霧', icon: '霧', type: 'rain', req: 6, dmg: [0.3, 0.05], mana: 12, cd: 4, clip: 'OverhandThrow', range: 11, radius: 3.6, ticks: 6, every: 0.5, fall: 'cloud', color: 0x60c040, elem: 'poison', poison: [2.5, 0.4], desc: '擲出毒丸，一處瀰漫毒霧。' },
        { id: 'wanduu', name: '萬毒噬心', icon: '噬', type: 'passive', req: 12, mods: { poisonPct: 12 }, desc: '萬毒歸心：所有毒性傷害大增。' },
      ] },
      { name: '鬼影', skills: [
        { id: 'yandun', name: '煙遁', icon: '遁', type: 'blink', req: 1, dmg: [0, 0], mana: 8, cd: 3, clip: 'Roll', dist: 9, slow: 2.5, radius: 3, fx: 'smoke', color: 0xa0a0a0, desc: '擲下煙丸遁走，原地煙霧使敵人遲緩。' },
        { id: 'guiying', name: '鬼影步', icon: '影', type: 'passive', req: 3, mods: { dodge: 3, move: 2 }, desc: '形如鬼魅：更容易閃避，腳步更快。' },
        { id: 'fenshen', name: '分身', icon: '分', type: 'summon', req: 6, mana: 16, cd: 15, clip: 'Roll', kind: 'shadow', count: [1, 0.25], dur: 20, color: 0x404050, desc: '幻化出黑衣分身，替你出手。' },
        { id: 'guizhua', name: '幽冥鬼爪', icon: '爪', type: 'dash', req: 12, dmg: [2.6, 0.36], mana: 14, cd: 4, clip: 'Punch_Jab', dist: 8, radius: 1.8, fx: 'trail', color: 0x8040c0, elem: 'poison', poison: [4, 0.5], desc: '化作黑影一抓而過，沿途敵人中毒重傷。' },
      ] },
    ],
  },
  dao: {
    name: '龍門刀莊', weapon: 'dao', start: 'dao1', leader: '奕叡', icon: '刀',
    desc: '龍門刀莊少主奕叡，一把刀守著龍門。刀法剛猛，刀盾難破，刀意越戰越狂。',
    stats: { str: 25, dex: 20, vit: 23, ene: 12 }, life: 56, mana: 20,
    basic: { stat: 'str' },
    look: { body: 'Ranger_Body', arms: 'Peasant_Arms', legs: 'Peasant_Legs', feet: 'Ranger_Feet_Boots', dye: { body: [1, 0.62, 0.7], legs: [2, 0, 1] } },
    tree: [
      { name: '龍門刀法', skills: [
        { id: 'pishan', name: '劈山刀', icon: '劈', type: 'cone', req: 1, dmg: [1.8, 0.24], mana: 5, cd: 0.7, clip: 'Sword_Heavy_Combo', radius: 2.8, angle: 100, fx: 'arc', color: 0xffe0b0, desc: '一刀劈下，前方扇形範圍皆受重創。' },
        { id: 'daoqi', name: '刀氣縱橫', icon: '縱', type: 'proj', req: 3, dmg: [1.3, 0.2], mana: 7, cd: 0.9, clip: 'Sword_Regular_B', count: 3, spread: 0.3, speed: 15, range: 11, radius: 0.9, pierce: 2, fx: 'crescent', color: 0xffd090, desc: '三道刀氣縱橫而出。' },
        { id: 'lianhuan', name: '連環刀', icon: '環', type: 'aoe', req: 6, dmg: [2.2, 0.3], mana: 11, cd: 2, clip: 'Sword_Heavy_Combo', radius: 3.6, fx: 'ring', color: 0xffc070, desc: '刀刀相連，斬向身邊所有的敵人。' },
        { id: 'longmenzhan', name: '龍門斬', icon: '斬', type: 'rain', req: 12, dmg: [4.5, 0.6], mana: 20, cd: 7, clip: 'Sword_Heavy_Combo', range: 7, radius: 3.4, ticks: 1, every: 0.1, fall: 'blade', color: 0xffe080, elem: 'stun', desc: '躍起一刀斬落，大地龜裂，敵人暈眩。' },
      ] },
      { name: '刀盾', skills: [
        { id: 'dunji', name: '盾擊', icon: '盾', type: 'cone', req: 1, dmg: [0.9, 0.12], mana: 5, cd: 2, clip: 'Shield_OneShot', radius: 2.4, angle: 90, fx: 'arc', color: 0xd8c090, elem: 'stun', knock: 1.5, desc: '舉牌猛撞，前方敵人暈眩。' },
        { id: 'tengpai', name: '藤牌陣', icon: '藤', type: 'buff', req: 3, mana: 10, cd: 16, clip: 'Idle_Shield_Loop', dur: 15, mods: { shield: [40, 18], defPct: [30, 5] }, color: 0xc8a060, desc: '藤牌護身，擋下一定的傷害，防禦提高。' },
        { id: 'fanji', name: '反擊', icon: '反', type: 'passive', req: 6, mods: { thorns: 6, block: 2 }, desc: '格擋後反擊：有機會擋下攻擊，攻擊你的人會受傷。' },
        { id: 'tiebi', name: '鐵壁', icon: '壁', type: 'buff', req: 12, mana: 18, cd: 30, clip: 'Shield_OneShot', dur: 10, mods: { shield: [200, 50], dr: [20, 2] }, color: 0xe0c070, desc: '固若鐵壁：擋下大量傷害。' },
      ] },
      { name: '刀莊心法', skills: [
        { id: 'daoyi', name: '刀意', icon: '意', type: 'passive', req: 1, mods: { dmgPct: 6, crit: 1 }, desc: '刀隨意走：傷害與會心提高。' },
        { id: 'kuangdao', name: '狂刀', icon: '狂', type: 'buff', req: 3, mana: 9, cd: 14, clip: 'Sword_Regular_C', dur: 12, mods: { aspd: [25, 4], dmgPct: [15, 4] }, color: 0xff8040, desc: '刀勢狂亂：攻擊速度與傷害大增。' },
        { id: 'shixue', name: '嗜血', icon: '血', type: 'passive', req: 6, mods: { leech: 1.2 }, desc: '刀刀見血：攻擊吸取生命。' },
        { id: 'tianxia', name: '天下第一刀', icon: '天', type: 'passive', req: 12, mods: { dmgPct: 10, crit: 2, aspd: 3 }, desc: '刀道至極：全面提升刀法威力。' },
      ] },
    ],
  },
  quan: {
    name: '千佛寺', weapon: 'none', start: null, leader: '苦禪', icon: '拳', fists: true,
    desc: '千佛寺方丈苦禪，一雙鐵拳度化眾生。羅漢拳剛，金鐘罩不壞，禪心能療傷伏魔。',
    stats: { str: 24, dex: 20, vit: 26, ene: 14 }, life: 62, mana: 22,
    basic: { stat: 'str' },
    look: { body: 'Peasant_Body', arms: 'Peasant_Arms', legs: 'Peasant_Legs', feet: 'Peasant_Feet', dye: { body: [1, 0.1, 0.85], legs: [1, 0.08, 0.6] }, hair: 'bald' },
    tree: [
      { name: '羅漢拳', skills: [
        { id: 'luohan', name: '羅漢拳', icon: '羅', type: 'cone', req: 1, dmg: [1.5, 0.2], mana: 3, cd: 0.45, clip: 'Punch_Cross', radius: 2.2, angle: 90, fx: 'arc', color: 0xffe0a0, desc: '連環重拳，打向面前的敵人。' },
        { id: 'jingang', name: '大力金剛掌', icon: '剛', type: 'proj', req: 3, dmg: [1.6, 0.24], mana: 7, cd: 0.9, clip: 'Punch_Jab', speed: 14, range: 11, radius: 1, pierce: 3, fx: 'palm', color: 0xffd040, knock: 1.5, desc: '掌風化作金色掌印，推開一路的敵人。' },
        { id: 'xiangmo', name: '降魔杵', icon: '降', type: 'aoe', req: 6, dmg: [2, 0.28], mana: 12, cd: 2.5, clip: 'Melee_Hook', radius: 3.8, fx: 'ring', color: 0xffc040, elem: 'stun', desc: '雙拳如杵砸地，震暈四周的妖魔。' },
        { id: 'rulai', name: '如來神掌', icon: '佛', type: 'rain', req: 12, dmg: [5, 0.7], mana: 24, cd: 8, clip: 'Spell_Simple_Shoot', range: 12, radius: 4.2, ticks: 1, every: 0.1, fall: 'palm', color: 0xffd040, elem: 'stun', desc: '天降巨掌，萬佛朝宗。' },
      ] },
      { name: '金鐘罩', skills: [
        { id: 'jinzhong', name: '金鐘罩', icon: '鐘', type: 'buff', req: 1, mana: 9, cd: 14, clip: 'Idle_Shield_Break', dur: 15, mods: { shield: [35, 15] }, color: 0xffd040, desc: '金鐘罩體，擋下一定的傷害。' },
        { id: 'tiebu', name: '鐵布衫', icon: '衫', type: 'passive', req: 3, mods: { defPct: 8, lifePct: 3 }, desc: '橫練功夫：防禦與生命提高。' },
        { id: 'yijin', name: '易筋經', icon: '易', type: 'passive', req: 6, mods: { regen: 0.6, lifePct: 3 }, desc: '洗髓易筋：持續回復生命。' },
        { id: 'buhuai', name: '不壞金身', icon: '金', type: 'buff', req: 12, mana: 20, cd: 35, clip: 'Idle_Shield_Break', dur: 8, mods: { dr: [55, 3] }, color: 0xffe060, desc: '金身不壞：一段時間內幾乎刀槍不入。' },
      ] },
      { name: '禪心', skills: [
        { id: 'shizi', name: '獅子吼', icon: '吼', type: 'cone', req: 1, dmg: [0.5, 0.08], mana: 6, cd: 3, clip: 'Idle_Shield_Break', radius: 5, angle: 120, fx: 'arc', color: 0xffffff, elem: 'stun', knock: 3, desc: '佛門獅子吼，震退並震暈前方的敵人。' },
        { id: 'liaoshang', name: '療傷', icon: '療', type: 'heal', req: 3, mana: 12, cd: 8, clip: 'Consume', heal: [0.25, 0.03], color: 0x80ff80, desc: '運功療傷，回復生命。' },
        { id: 'nianhua', name: '拈花指', icon: '指', type: 'proj', req: 6, dmg: [2.2, 0.3], mana: 8, cd: 0.8, clip: 'Punch_Jab', speed: 24, range: 14, radius: 0.5, pierce: 4, fx: 'palm', color: 0xffe0f0, desc: '拈花一指，指力穿透數人。' },
        { id: 'chanding', name: '禪定', icon: '禪', type: 'passive', req: 12, mods: { manaRegen: 0.6, mana: 6, lifePct: 2 }, desc: '入定如山：內力與生命上限提高，回復更快。' },
      ] },
    ],
  },
  yao: {
    name: '馭妖宗', weapon: 'shan', start: 'shan1', leader: '墨無涯', icon: '扇',
    desc: '馭妖宗主墨無涯，一把摺扇號令群妖。召來山魈、狐妖、殭屍，乃至牛魔為己所用。',
    stats: { str: 15, dex: 18, vit: 20, ene: 30 }, life: 42, mana: 38,
    basic: { stat: 'dex' },
    look: { body: 'Peasant_Body', arms: 'Peasant_Arms', legs: 'Peasant_Legs', feet: 'Peasant_Feet', dye: { body: [1, 0.78, 0.6], legs: [2, 0, 1] } },
    tree: [
      { name: '召妖', skills: [
        { id: 'zhshanxiao', name: '召喚山魈', icon: '魈', type: 'summon', req: 1, mana: 10, cd: 4, clip: 'Spell_Simple_Shoot', kind: 'shanxiao', count: [2, 0.34], dur: 60, color: 0x80c060, desc: '召來山魈為你作戰，等級越高召得越多。' },
        { id: 'zhfox', name: '召喚狐妖', icon: '狐', type: 'summon', req: 3, mana: 14, cd: 6, clip: 'Spell_Simple_Shoot', kind: 'fox', count: [1, 0.2], dur: 60, color: 0xfff0e0, desc: '召來狐妖，在遠處施放妖風。' },
        { id: 'zhjiangshi', name: '召喚殭屍', icon: '屍', type: 'summon', req: 6, mana: 16, cd: 8, clip: 'Spell_Simple_Shoot', kind: 'jiangshi', count: [2, 0.2], dur: 60, color: 0xa0c0b0, desc: '喚起殭屍替你擋刀，皮糙肉厚。' },
        { id: 'zhbull', name: '召喚牛魔', icon: '牛', type: 'summon', req: 12, mana: 30, cd: 30, clip: 'Spell_Simple_Shoot', kind: 'bull', count: [1, 0], dur: 45, color: 0xff7040, desc: '以馭妖令召來牛魔，橫衝直撞。' },
      ] },
      { name: '妖術', skills: [
        { id: 'huhuo', name: '狐火', icon: '火', type: 'proj', req: 1, dmg: [1.1, 0.16], mana: 5, cd: 0.5, clip: 'Spell_Simple_Shoot', count: 2, spread: 0.18, speed: 15, range: 12, radius: 0.7, fx: 'fireball', color: 0x80c0ff, elem: 'fire', desc: '揮扇放出兩團藍色狐火。' },
        { id: 'yaofeng', name: '妖風', icon: '風', type: 'cone', req: 3, dmg: [1, 0.15], mana: 8, cd: 2, clip: 'Spell_Simple_Shoot', radius: 4.5, angle: 110, fx: 'arc', color: 0xd8f0ff, knock: 3.5, elem: 'frost', desc: '一扇颳起妖風，吹飛前方敵人。' },
        { id: 'shehun', name: '攝魂', icon: '魂', type: 'aoe', req: 6, dmg: [1.4, 0.2], mana: 12, cd: 4, clip: 'Spell_Simple_Shoot', radius: 5, fx: 'ring', color: 0xc080ff, elem: 'frost', desc: '攝人魂魄：四周敵人受傷且遲緩。' },
        { id: 'baigui', name: '百鬼夜行', icon: '鬼', type: 'rain', req: 12, dmg: [1.2, 0.18], mana: 24, cd: 7, clip: 'Spell_Simple_Shoot', range: 12, radius: 4, ticks: 8, every: 0.25, fall: 'spirit', color: 0xb080ff, desc: '百鬼自地底湧出，撕咬一處的敵人。' },
      ] },
      { name: '御妖', skills: [
        { id: 'yaoli', name: '妖力', icon: '妖', type: 'passive', req: 1, mods: { summonPct: 12 }, desc: '妖力灌注：召喚物的生命與傷害提高。' },
        { id: 'yuyao', name: '馭妖令', icon: '令', type: 'buff', req: 3, mana: 10, cd: 20, clip: 'Spell_Simple_Shoot', dur: 20, mods: { summonPct: [40, 8] }, color: 0xffd060, desc: '舉令號令群妖：召喚物一段時間內更強。' },
        { id: 'tongming', name: '同命', icon: '命', type: 'passive', req: 6, mods: { lifePct: 4, summonLeech: 2 }, desc: '與妖同命：召喚物造成傷害時你會回血。' },
        { id: 'wanyao', name: '萬妖朝宗', icon: '萬', type: 'passive', req: 12, mods: { summonPct: 15, summonCount: 0.2 }, desc: '群妖臣服：召喚物更強、更多。' },
      ] },
    ],
  },
};
export const STAT = { str: '力量', dex: '身法', vit: '根骨', ene: '內力' };
export const xpFor = (lvl) => Math.round(80 * Math.pow(lvl, 1.6));
export const MAX_SKILL = 10;
// every skill of a school, by id
export const skillsOf = (cls) => CLASSES[cls].tree.flatMap((b) => b.skills);
export const skillDef = (cls, id) => skillsOf(cls).find((s) => s.id === id);
// the skill before this one in its branch (needed first), if any
export const prereq = (cls, id) => { for (const b of CLASSES[cls].tree) { const i = b.skills.findIndex((s) => s.id === id); if (i > 0) return b.skills[i - 1].id; } return null; };
// what passive skills add, at their levels
export function passiveMods(cls, skills) {
  const out = {}; for (const s of skillsOf(cls)) if (s.type === 'passive' && skills[s.id]) for (const [k, v] of Object.entries(s.mods)) out[k] = (out[k] || 0) + v * skills[s.id];
  return out;
}
