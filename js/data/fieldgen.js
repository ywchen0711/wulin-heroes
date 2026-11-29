// A place on the world map made into a battle map, new every time you go in (a fresh seed), at the place's level:
// wild ground (monsters of the land and the local small school, its chief at the far end), a sect's grounds (sparring
// with its disciples, an elder and the master), or a cave or a tomb (deeper is harder, a monster boss in the depths).
// The way back to the world map is where you come in.
import { NODES } from './atlas.js?v=41';
import { REGIONS, SECTS, gangFoes, humanFoe } from './jianghu.js?v=42';
import { BIOMES, CAVE_FOES, CAVE_BOSS } from './gen.js?v=41';
import { ENEMIES } from './enemies.js?v=42';

const OUT = { to: '@world', name: '回大地圖', kind: 'out' };
// a sect's people as enemies: disciples (some with darts), an elder, the master
export function sectFoes(sid) {
  const S = SECTS[sid], key = 'sect_' + sid; if (ENEMIES[key]) return key;
  const monk = sid === 'shaolin' || sid === 'qianfo', role = monk ? 'monk' : 'fighter', nun = /師太/.test(S.leader);
  const extra = { bald: monk, sex: nun ? 'female' : undefined };
  ENEMIES[key] = humanFoe({ name: S.name + '弟子', weapon: S.weapon, hue: S.hue, role, life: 24, dmg: [3, 6], extra });
  ENEMIES[key + '_dart'] = humanFoe({ name: S.name + '暗器手', weapon: 'anqi', hue: S.hue, role, life: 18, dmg: [3, 5], extra });
  ENEMIES[key + '_elder'] = humanFoe({ name: S.name + '長老', weapon: S.weapon, hue: S.hue, role, life: 90, dmg: [7, 12], xp: 90, extra: { ...extra, age: 'old', special: ['charge'] } });
  ENEMIES[key + '_master'] = humanFoe({ name: `${S.name}掌門・${S.leader}`, weapon: S.weapon, hue: S.hue, role: monk ? 'monk' : 'hero', life: 1100, dmg: [13, 21], xp: 1500,
    extra: { ...extra, boss: true, ai: 'boss', special: ['charge', 'stomp', 'nova'], poise: 0.97, age: 'old', shape: { height: 1.08 } } });
  return key;
}
export function genField(id, seed) {
  const N = NODES[id], B = BIOMES[N.biome], L = N.level, R = mulberry(seed);
  if (N.kind === 'cave' || N.kind === 'tomb') {
    const foes = CAVE_FOES[N.kind], pick = () => foes[Math.floor(R() * foes.length)];
    return { id, name: N.name, sub: `${REGIONS[N.region].name}・${N.kind === 'cave' ? '洞窟' : '古墓'}`, level: L, seed, style: N.kind, rooms: 12 + Math.floor(R() * 4), node: id, region: N.region,
      size: [100 + Math.floor(R() * 30), 74 + Math.floor(R() * 16)],
      ground: { colors: N.kind === 'cave' ? ['#3a3028', '#2e2620', '#46382c', '#342a22'] : ['#4a4640', '#403c36', '#54504a', '#3a3630'] }, wall: B.wall || (N.kind === 'cave' ? 0x6a5846 : 0x7a7468), torch: [0xff8a40, 0x60ffa0, 0xa080ff, 0xff6040][Math.floor(R() * 4)],
      sky: { bg: 0x050403, fog: 0x0a0806, fogNear: 14, fogFar: 40, sun: 0x8090c0, sunI: 0.25, hemi: [0x8a7a6a, 0x201810, 0.55] },
      props: N.kind === 'cave' ? { stalag: 0.9, rock: 0.5, bones: 0.5, shroom: 0.6 } : { coffin: 0.5, urn: 0.6, bones: 0.6, stele: 0.08 },
      bands: [{ at: [0.06, 0.5], level: L, packs: 8, size: [3, 5], enemies: [pick(), pick(), pick()] }, { at: [0.45, 0.95], level: L + 2, packs: 8, size: [3, 6], enemies: [pick(), pick(), pick(), pick()] }],
      champions: 0.28, chests: 4, boss: { kind: CAVE_BOSS[Math.floor(R() * CAVE_BOSS.length)], level: L + 3, guards: [pick(), pick(), pick()] }, exits: [{ ...OUT, at: 'entrance' }] };
  }
  // open ground: you come in on the west, the boss waits in the east
  const W = N.kind === 'sect' ? 130 : 150, H = N.kind === 'sect' ? 96 : 110, start = [14, Math.round(H / 2)], boss = [W - 22, Math.round(H * (0.3 + R() * 0.4))];
  const mid = [Math.round(W / 2 + (R() - 0.5) * 30), Math.round(H / 2 + (R() - 0.5) * 30)];
  let zones, bossDef, props = { ...B.props };
  if (N.kind === 'sect') {
    const k = sectFoes(N.sect), S = SECTS[N.sect];
    zones = Array.from({ length: 4 }, (_, i) => ({ name: S.name + ['山門', '演武場', '藏經閣', '後山'][i], at: [Math.round(36 + i * (W - 70) / 3), Math.round(20 + R() * (H - 40))], radius: 15, level: L + Math.floor(i / 2), packs: 5, size: [3, 5], enemies: i >= 2 ? [k, k, k + '_dart', k + '_elder'] : [k, k, k + '_dart'], chests: 1 }));
    bossDef = { kind: k + '_master', at: boss, level: L + 4, guards: [k + '_elder', k, k], clear: 11 }; props = { ...props, stele: 0.2, ruin: 0.15, deadtree: 0 };
  } else {
    const { ids, chief } = gangFoes(N.region), g = ids[N.gang % ids.length], foe = () => B.foes[Math.floor(R() * B.foes.length)];
    zones = Array.from({ length: 4 }, (_, i) => ({ name: N.name, at: [Math.round(38 + i * (W - 70) / 3), Math.round(20 + R() * (H - 40))], radius: 18, level: L + Math.floor(i / 2), packs: 6, size: [3, 5], enemies: i % 2 ? [g, g, foe()] : [foe(), foe(), foe()], chests: 1 }));
    bossDef = { kind: R() < 0.5 ? chief : CAVE_BOSS[Math.floor(R() * CAVE_BOSS.length)], at: boss, level: L + 3, guards: [g, g, foe()], clear: 11 };
  }
  return { id, name: N.name, sub: N.kind === 'sect' ? `${REGIONS[N.region].name}・切磋` : REGIONS[N.region].name, level: L, seed: seed % 100000, size: [W, H], node: id, region: N.region, start,
    ground: { colors: B.colors, road: B.road, noise: 0.045 }, sky: { ...B.sky, fogNear: 30, fogFar: 72 }, road: [start, mid, boss], roadWidth: N.kind === 'sect' ? 6 : 4, props,
    zones, champions: 0.22, boss: bossDef, exits: [{ ...OUT, at: [start[0] - 6, start[1]], back: start }] };
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
