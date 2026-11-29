// 盤古巨魔: a giant of stone and fury that wanders onto the world map at random. Its life is vast and never comes back:
// every fight against it wears it down a little, and the next fight starts where the last one left off, until it falls.
// Then, after a while, a stronger one rises somewhere else.
import { ENEMIES } from './enemies.js?v=60';
import { NODES, START } from './atlas.js?v=59';

export const PANGU_BACK = 20 * 60000;   // after one falls, the next rises this long after
// the giant of a generation: its level, its life, where it stands
export function newGiant(gen = 0, avoid = null) {
  const places = Object.values(NODES).filter((n) => n.kind !== 'town' && n.id !== avoid && n.id !== START);
  const N = places[Math.floor(Math.random() * places.length)], level = Math.min(60, N.level + 6 + gen * 4);
  const maxHp = Math.round((12000 + level * 1800) * (1 + gen * 0.5));
  return { node: N.id, level, hp: maxHp, maxHp, gen, dead: false, next: 0, dealt: 0 };
}
// it fights like the bull-king, but far bigger and in stone
ENEMIES.pangu = { ...ENEMIES.troll, name: '盤古巨魔', monster: 'troll', boss: true, giant: true, life: 1, dmg: [16, 26], speed: 2.6, range: 2.2, attack: ['Melee_Hook', 'Sword_Heavy_Combo'],
  special: ['stomp', 'nova', 'charge', 'summon'], summon: 'troll', poise: 1, xp: 0, tint: '#b09a70', aura: 0xffc040, scale: 2.3 };
