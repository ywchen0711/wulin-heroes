// Weapon and armour properties beyond plain numbers: what they do when a blow lands (bleeding, paralysis, poison,
// crushing blows, theft, true damage...) or when one is taken (counters, thorns). Each is an affix that can roll on
// magic and rare items, a stat items add up (items.js totals), and a line of help. The battle (tactics.js) makes
// them happen.
import { AFFIX, STATS } from './items.js?v=53';

// [stat, affix name, prefix?, slots, roll range, label, what it does]
export const EFFECTS = [
  ['bleed', '放血', true, ['weapon'], [8, 20], '流血機率 {v}%', '擊中時令目標流血三回合，每回合失去這一擊三成的生命。'],
  ['paralyze', '麻痺', true, ['weapon'], [4, 10], '麻痺機率 {v}%', '擊中時令目標麻痺，失去下一回合。'],
  ['poisonHit', '淬毒', true, ['weapon', 'arms'], [8, 20], '中毒機率 {v}%', '擊中時令目標中毒三回合。'],
  ['burnHit', '點燃', true, ['weapon'], [8, 20], '點燃機率 {v}%', '擊中時令目標灼燒兩回合。'],
  ['freezeHit', '凍結', true, ['weapon'], [4, 10], '冰凍機率 {v}%', '擊中時冰封目標：失去下一回合，之後遲緩。'],
  ['crush', '壓碎', true, ['weapon'], [4, 12], '壓碎打擊 {v}%', '機率額外造成目標「當前生命」一成的傷害（首領與巨魔只受百分之三）。'],
  ['stealHit', '妙手', false, ['weapon', 'arms', 'ring'], [5, 15], '偷取機率 {v}%', '擊中時偷走銀兩，有時直接從對方身上偷下一件裝備。'],
  ['manaLeech', '吸內', false, ['weapon', 'ring'], [2, 6], '吸取內力 {v}%', '造成的傷害有一部分化為自己的內力。'],
  ['trueDmg', '真實', true, ['weapon', 'ring', 'amulet'], [3, 10], '真實傷害 +{v}', '無視防禦與減傷、一定打中的額外傷害。'],
  ['pierce', '破甲', true, ['weapon'], [10, 30], '無視防禦 {v}%', '攻擊時當作目標的防禦少了這麼多。'],
  ['execute', '斬殺', true, ['weapon'], [20, 50], '對殘血目標傷害 +{v}%', '目標生命不到三成時，傷害大增。'],
  ['cleave', '橫掃', true, ['weapon'], [15, 35], '波及鄰近 {v}%', '擊中時，目標身旁的敵人也受到這一擊的一部分傷害。'],
  ['double', '連擊', true, ['weapon', 'arms'], [5, 15], '連擊機率 {v}%', '機率緊接著再出一擊（六成威力）。'],
  ['knock', '擊退', true, ['weapon'], [8, 20], '擊退機率 {v}%', '把目標打退一格；身後是障礙或懸崖的話多受一成傷害。'],
  ['weaken', '虛弱', true, ['weapon', 'amulet'], [8, 18], '虛弱機率 {v}%', '目標兩回合內造成的傷害減少兩成五。'],
  ['curse', '詛咒', true, ['weapon', 'amulet', 'head'], [8, 18], '詛咒機率 {v}%', '目標兩回合內受到的傷害增加兩成。'],
  ['silence', '封穴', true, ['weapon'], [5, 12], '封穴機率 {v}%', '點住穴道：目標兩回合內不能施展武學，只能普通攻擊。'],
  ['killHeal', '嗜殺', false, ['weapon', 'ring', 'amulet'], [5, 15], '擊殺回復生命 {v}%', '打倒敵人時，回復這麼多的生命上限。'],
  ['riposte', '還招', false, ['body', 'acc', 'arms', 'weapon'], [8, 20], '反擊機率 {v}%', '被近身攻擊後，機率立刻還手一擊。'],
  ['thorns', '荊棘', false, ['body', 'acc', 'arms', 'legs'], [3, 12], '反傷 {v}', '近身攻擊你的敵人受到這麼多傷害。'],
  ['xpPct', '悟性', false, ['amulet', 'head', 'ring'], [5, 15], '經驗 +{v}%', '獲得的經驗增加。'],
  ['goldPct', '財運', false, ['amulet', 'ring', 'feet'], [10, 30], '銀兩 +{v}%', '戰鬥獲得的銀兩增加（全隊取最高）。'],
  ['dr', '金鐘', false, ['body', 'acc', 'amulet'], [3, 8], '減傷 {v}%', '受到的傷害減少（最多七成）。'],
  ['mpCost', '省力', false, ['amulet', 'head', 'weapon'], [5, 15], '內力消耗 -{v}%', '施展武學消耗的內力減少。'],
  ['spdT', '輕身', false, ['feet', 'legs'], [1, 3], '行動速度 +{v}', '在戰場上更快輪到行動。'],
  ['moveT', '神行', false, ['feet'], [1, 1], '移動格數 +{v}', '在戰場上多走一格。'],
];
export const EXPLAIN = {};
for (const [stat, name, pre, slots, r, label, help] of EFFECTS) {
  STATS[stat] = label; EXPLAIN[stat] = help;
  AFFIX.push({ id: 'fx_' + stat, name, pre, slots, stat, r, flat: true, rare: stat === 'moveT' ? 0.3 : stat === 'paralyze' || stat === 'freezeHit' || stat === 'silence' ? 0.6 : undefined });
}
// the plain stats, for the help
Object.assign(EXPLAIN, { dmgPct: '傷害按比例提高。', fire: '每一擊附加的火焰傷害。', frostDmg: '每一擊附加的寒冰傷害。', leech: '造成的傷害有一部分化為自己的生命。', aspd: '戰場上行動稍快，普通攻擊更利落。',
  defPct: '裝備防禦按比例提高。', def: '防禦：越高，受到的傷害越少。', life: '生命上限。', lifePct: '生命上限按比例提高。', mana: '內力上限。', str: '力量：刀、槍、拳的傷害。', dex: '身法：劍、暗器的傷害、命中與會心。',
  vit: '根骨：生命。', ene: '內力修為：內力。', crit: '會心一擊的機率（傷害約一點八倍）。', dodge: '閃開攻擊的機率。', block: '格擋的機率。', allSkills: '所有學過的武學提高重數。', find: '找到好東西的機率。',
  poisonPct: '毒的傷害提高。', burnPct: '灼燒的傷害提高。', summonPct: '召喚物更強。', manaRegen: '內力恢復更快。', regen: '生命恢復。', move: '移動更快（大地圖上）。' });
