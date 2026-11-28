// The enemies. A human (outfit and weapon from the rig's parts, randomised looks) or a monster preset (rig/monsters.js).
// Stats are for level 1 and grow with the area's level (life x1.22, damage x1.15 a level). ai: melee (walk up and
// strike), ranged (keep away and shoot), hopper (jiangshi: slow hops, hard to stagger), flyer (darts in and out), boss.
// special: big moves every few seconds - charge, stomp, nova (a ring of shots), summon (calls `summon` minions).
export const ENEMIES = {
  bandit: { name: '沙匪', human: true, weapon: 'dao', life: 16, dmg: [2, 4], speed: 3.3, range: 1.7, attack: ['Sword_Regular_A', 'Sword_Regular_B'], ai: 'melee', xp: 12,
    looks: { body: ['Peasant_Body', 'Ranger_Body'], legs: ['Peasant_Legs', 'Ranger_Legs'], feet: ['Peasant_Feet', 'Ranger_Feet_Boots'], head: [null, 'Ranger_Head_Hood'], arms: ['Peasant_Arms'], hue: [0.06, 0.1, 0.02] } },
  bandit_spear: { name: '沙匪槍手', human: true, weapon: 'qiang', life: 20, dmg: [3, 5], speed: 3, range: 2.4, attack: ['Sword_Dash'], ai: 'melee', xp: 15,
    looks: { body: ['Ranger_Body'], legs: ['Ranger_Legs'], feet: ['Ranger_Feet_Boots'], head: ['Ranger_Head_Hood'], arms: ['Ranger_Arms'], hue: [0.0, 0.08] } },
  bandit_dart: { name: '沙匪鏢手', human: true, weapon: 'anqi', life: 12, dmg: [2, 4], speed: 3.2, range: 9, attack: ['OverhandThrow'], ai: 'ranged', proj: { speed: 15, fx: 'dart', color: 0xd0d8e0 }, xp: 15,
    looks: { body: ['Peasant_Body'], legs: ['Peasant_Legs'], feet: ['Peasant_Feet'], head: ['Ranger_Head_Hood'], arms: ['Peasant_Arms'], hue: [0.12, 0.3] } },
  shanxiao: { name: '山魈', monster: 'shanxiao', life: 10, dmg: [1, 3], speed: 4.4, range: 1.4, attack: ['Sword_Regular_B'], ai: 'melee', xp: 8 },
  jiangshi: { name: '殭屍', monster: 'jiangshi', life: 26, dmg: [3, 6], speed: 1.9, range: 1.5, attack: ['Zombie_Scratch'], ai: 'hopper', xp: 16, poise: 0.7 },
  fox: { name: '狐妖', monster: 'fox', life: 16, dmg: [3, 5], speed: 3.2, range: 9, attack: ['Spell_Simple_Shoot'], ai: 'ranged', proj: { speed: 10, fx: 'wind', color: 0xd8f0ff }, xp: 22 },
  bull: { name: '牛魔王', monster: 'bull', boss: true, life: 420, dmg: [9, 15], speed: 3, range: 2.8, attack: ['Sword_Heavy_Combo', 'Sword_Regular_A'], ai: 'boss', special: ['charge', 'stomp'], xp: 600, poise: 0.95 },
  wolf: { name: '狼妖', monster: 'wolf', life: 14, dmg: [2, 5], speed: 5.2, range: 1.4, attack: ['Zombie_Scratch'], ai: 'melee', xp: 14 },
  bat: { name: '蝠妖', monster: 'bat', life: 9, dmg: [2, 4], speed: 5.8, range: 1.3, attack: ['Punch_Jab'], ai: 'flyer', xp: 12 },
  bone: { name: '白骨精', monster: 'bone', life: 18, dmg: [3, 6], speed: 2.8, range: 9, attack: ['Spell_Simple_Shoot'], ai: 'ranged', proj: { speed: 13, fx: 'dart', color: 0xf0e8d0 }, xp: 24 },
  bonelet: { name: '小骷髏', monster: 'bonelet', life: 8, dmg: [2, 4], speed: 3.6, range: 1.6, attack: ['Sword_Regular_A'], ai: 'melee', xp: 6 },
  troll: { name: '山魅', monster: 'troll', life: 70, dmg: [7, 12], speed: 2.3, range: 2.2, attack: ['Melee_Hook'], ai: 'melee', special: ['stomp'], xp: 50, poise: 0.85 },
  blackwind: { name: '黑風寨嘍囉', human: true, weapon: 'dao', life: 22, dmg: [3, 6], speed: 3.4, range: 1.7, attack: ['Sword_Regular_A', 'Sword_Regular_B'], role: 'bandit', ai: 'melee', xp: 18,
    looks: { body: ['Ranger_Body'], legs: ['Ranger_Legs'], feet: ['Ranger_Feet_Boots'], head: ['Ranger_Head_Hood', null], arms: ['Ranger_Arms'], hue: [0.7], dark: true } },
  blackwind_dart: { name: '黑風寨鏢手', human: true, weapon: 'anqi', life: 16, dmg: [3, 5], speed: 3.2, range: 9, attack: ['OverhandThrow'], ai: 'ranged', proj: { speed: 16, fx: 'dart', color: 0xd0d8e0 }, xp: 20,
    looks: { body: ['Peasant_Body'], legs: ['Ranger_Legs'], feet: ['Ranger_Feet_Boots'], head: ['Ranger_Head_Hood'], arms: ['Ranger_Arms'], hue: [0.7], dark: true } },
  xuedao: { name: '血刀門刀客', human: true, weapon: 'dao', life: 28, dmg: [5, 9], speed: 3.7, range: 1.8, attack: ['Sword_Regular_C', 'Sword_Heavy_Combo'], role: 'fighter', ai: 'melee', xp: 28,
    looks: { body: ['Ranger_Body', 'Peasant_Body'], legs: ['Ranger_Legs'], feet: ['Ranger_Feet_Boots'], head: [null], arms: ['Peasant_Arms'], hue: [0.0, 0.01] } },
  batking: { name: '蝠王', monster: 'batking', boss: true, life: 520, dmg: [8, 13], speed: 4.6, range: 1.8, attack: ['Punch_Cross', 'Punch_Jab'], ai: 'flyer', special: ['charge', 'nova'], proj: { speed: 11, fx: 'wind', color: 0xc080ff }, xp: 700, poise: 0.95 },
  shiwang: { name: '屍王', monster: 'shiwang', boss: true, life: 820, dmg: [11, 18], speed: 2.6, range: 2, attack: ['Zombie_Scratch'], ai: 'hopper', special: ['stomp', 'summon'], summon: 'jiangshi', xp: 1000, poise: 0.95 },
  bailady: { name: '白骨夫人', monster: 'bailady', boss: true, life: 980, dmg: [12, 19], speed: 3, range: 10, attack: ['Spell_Simple_Shoot'], ai: 'ranged', proj: { speed: 14, fx: 'dart', color: 0xfff4e0 }, special: ['nova', 'summon'], summon: 'bonelet', xp: 1400, poise: 0.95 },
  heifeng: { name: '黑風寨主', human: true, boss: true, weapon: 'qiang', life: 1100, dmg: [13, 21], speed: 3.4, range: 2.6, attack: ['Sword_Dash', 'Sword_Heavy_Combo'], role: 'hero', ai: 'boss', special: ['charge', 'stomp'], xp: 1600, poise: 0.95, shape: { height: 1.22, build: 1.5, shoulders: 1.2 },
    looks: { body: ['Ranger_Body'], legs: ['Ranger_Legs'], feet: ['Ranger_Feet_Boots'], head: [null], arms: ['Ranger_Arms'], acc: ['Ranger_Acc_Pauldron'], hue: [0.7], dark: true } },
};
// champions: a random affix or two, a blue name, a coloured ring underfoot
export const AFFIXES = {
  strong: { name: '強壯', life: 2.2 }, fast: { name: '迅捷', speed: 1.45, aspd: 1.35 }, fury: { name: '狂暴', dmg: 1.6 },
  frost: { name: '冰寒', slow: 1.6, color: 0x80c8ff }, fire: { name: '烈焰', fire: 4, color: 0xff7030 }, stone: { name: '石膚', armor: 0.5 },
};
