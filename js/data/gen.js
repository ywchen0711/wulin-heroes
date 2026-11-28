// The lands: each biome's ground, sky, props and monsters, and the monsters and bosses of caves and tombs. Used by
// fieldgen.js to make a place's battle map.

export const BIOMES = {
  desert: { colors: ['#c8a46a', '#b8915a', '#d4b47c', '#a8865a'], road: '#9c7a4c', sky: { bg: 0x3a2618, fog: 0x4a3220, sun: 0xffd8a0, sunI: 1.7, hemi: [0xffe8c8, 0x5a3a20, 0.9] },
    props: { rock: 1.1, boulder: 0.25, deadtree: 0.35, shrub: 1.4, bones: 0.25, stele: 0.05, ruin: 0.06 }, foes: ['bandit', 'bandit_spear', 'bandit_dart', 'shanxiao', 'jiangshi', 'fox', 'wolf', 'snake', 'spider', 'wildhorse'], cave: 'cave' },
  snow: { colors: ['#dfe6ec', '#cdd6de', '#eef2f5', '#b8c4ce'], road: '#9aa4ae', sky: { bg: 0x9aa8b8, fog: 0xb8c4d0, sun: 0xf0f4ff, sunI: 1.5, hemi: [0xf0f8ff, 0x6a7a8a, 1.0] },
    props: { pine: 0.7, rock: 0.8, boulder: 0.35, bones: 0.1, stele: 0.03 }, foes: ['wolf', 'wolf', 'troll', 'bone', 'bat', 'bonelet', 'yeti', 'yeti', 'wolf'], cave: 'cave', wall: 0x8a94a0 },
  mountain: { colors: ['#8a8470', '#7a745e', '#9a9480', '#6e6a58'], road: '#8a7a5a', sky: { bg: 0x2a3440, fog: 0x3a4650, sun: 0xfff0d0, sunI: 1.6, hemi: [0xe8f0ff, 0x3a4a2a, 0.9] },
    props: { rock: 1.1, boulder: 0.45, pine: 0.5, shrub: 0.9, stele: 0.04 }, foes: ['wolf', 'troll', 'shanxiao', 'blackwind', 'blackwind_dart', 'stag', 'yak', 'yaksha'], cave: 'cave' },
  forest: { colors: ['#6a8a4a', '#5a7a3e', '#7a9a58', '#4e6e38'], road: '#8a7a50', sky: { bg: 0x2a3a2a, fog: 0x3a4a3a, sun: 0xfff4d8, sunI: 1.5, hemi: [0xe8ffe0, 0x2a3a1a, 0.9] },
    props: { pine: 1.4, shrub: 1.6, rock: 0.5, deadtree: 0.15, ruin: 0.04 }, foes: ['wolf', 'fox', 'shanxiao', 'bat', 'troll', 'redfox', 'stag', 'spider', 'wolfman'], cave: 'cave', wall: 0x5a5a48 },
  plain: { colors: ['#a89a6a', '#988a5a', '#b8aa78', '#8a7e52'], road: '#7a6a4a', sky: { bg: 0x3a3428, fog: 0x4a4434, sun: 0xffe8c0, sunI: 1.6, hemi: [0xfff0d8, 0x4a3a24, 0.9] },
    props: { shrub: 1.3, rock: 0.6, ruin: 0.12, stele: 0.08, grave: 0.08, deadtree: 0.2, pine: 0.15 }, foes: ['blackwind', 'blackwind_dart', 'xuedao', 'bandit_spear', 'jiangshi', 'bone', 'wildhorse', 'yak', 'ghost'], cave: 'tomb' },
  south: { colors: ['#4e7a44', '#3e6a3a', '#5e8a50', '#36602f'], road: '#7a6440', sky: { bg: 0x1e2e22, fog: 0x2e4232, sun: 0xfff0c8, sunI: 1.5, hemi: [0xe0ffe0, 0x1a3a1a, 0.95] },
    props: { shrub: 2.0, pine: 0.9, rock: 0.4, shroom: 0.3, bones: 0.1 }, foes: ['fox', 'bat', 'troll', 'bone', 'jiangshi', 'wolf', 'snake', 'toad', 'spider', 'ghost'], cave: 'cave', wall: 0x4a5a40 },
  water: { colors: ['#7a9a6a', '#6a8a5c', '#8aaa78', '#5e7e52'], road: '#8a7e5e', sky: { bg: 0x2e3a40, fog: 0x4a5a60, sun: 0xfff4e0, sunI: 1.5, hemi: [0xe8f8ff, 0x2a3a2a, 0.95] },
    props: { shrub: 1.4, pine: 0.6, rock: 0.5, ruin: 0.08, stele: 0.06 }, foes: ['xuedao', 'blackwind', 'blackwind_dart', 'fox', 'shanxiao', 'toad', 'snake'], cave: 'tomb' },
};
export const CAVE_FOES = { cave: ['bat', 'bat', 'wolf', 'bone', 'troll', 'spider', 'imp', 'demon'], tomb: ['jiangshi', 'bone', 'bonelet', 'skullghost', 'ghost', 'bonelet', 'troll'] };
export const CAVE_BOSS = ['batking', 'shiwang', 'bailady', 'bull'];
const CAVE_NAMES = { cave: ['洞', '窟', '岩洞', '地穴'], tomb: ['古墓', '地宮', '墓穴', '陵'] };
