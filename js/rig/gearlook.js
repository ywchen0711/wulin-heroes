// What you wear is what you see: each piece of armour puts its own things on the body - a cloth robe and collar, a
// leather or steel lamellar vest, a war skirt, a helmet with a red plume, shoulder plates, bracers, wide sleeves, a
// cape, a jade pendant - in colours of its own (from the item, so the same piece always looks the same; a unique's or
// a set's from its dye), with a trim that tells how rare it is: plain, blue, gold, and for uniques, sets and runewords
// a trim that shines. Enemies show the armour they carry (what a thief could take).
import * as THREE from 'three';
import { robe, sleeves, bracers, collar, waistband, vest, pibo, shine } from './hanfu.js?v=8';
import { wear } from './looks.js?v=36';

// by base: what it puts on, and what it is made of (cloth, silk, leather, steel, iron, black lacquer)
export const VIS = {
  body1: { mat: 'cloth', robe: 0.5, collar: true }, body2: { mat: 'leather', vest: { rows: 5 }, robe: 0.45 }, body3: { mat: 'steel', vest: { rows: 7 }, robe: 0.55 },
  body4: { mat: 'black', vest: { rows: 7, mirror: true }, robe: 0.72 }, body5: { mat: 'cloth', robe: 0.85, collar: true }, body6: { mat: 'cloth', robe: 0.95, sleeves: true, collar: true, belt: true },
  body7: { mat: 'silk', robe: 0.9, collar: true, belt: 'jade' },
  head2: { mat: 'iron', hat: 'douli' }, head3: { mat: 'cloth', hat: 'headband' }, head4: { mat: 'black', hat: 'futou' }, head5: { mat: 'steel', hat: 'helmet', hides: true }, head6: { mat: 'gold', hat: 'crown' },
  acc2: { mat: 'steel', pibo: true }, acc3: { mat: 'cloth', cape: true },
  arms2: { mat: 'leather', bracer: true }, arms3: { mat: 'iron', bracer: true }, arms4: { mat: 'cloth', sleeves: true },
  legs3: { mat: 'steel', robe: 0.55 }, amulet: { pendant: true },
};
const TRIM = [null, 0x3a5aa0, 0xc8a050, 0xe8c060, 0x60c080, 0xc84030];
const hsl = (h, s, l) => new THREE.Color().setHSL(h, s, l).getHex();
const rnd = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
// an item's own colour: from its dye if it has one, else from its id within its material's range
function colour(it, mat) {
  const d = it.dye; if (d && (it.rarity >= 3 || mat === 'cloth' || mat === 'silk')) return d[0] === 2 ? 0x1c1a20 : d[0] === 3 ? 0xb8b4ac : hsl(d[1], Math.min(0.7, d[2] * 0.6), mat === 'steel' || mat === 'iron' ? 0.4 : 0.34);
  const R = rnd(it.id || 7);
  if (mat === 'cloth') return R() < 0.15 ? 0x22202a : hsl([0.62, 0.08, 0.33, 0.98, 0.55, 0.1, 0.75][Math.floor(R() * 7)], 0.3 + R() * 0.2, 0.27 + R() * 0.12);
  if (mat === 'silk') return hsl([0.0, 0.62, 0.12, 0.78, 0.45][Math.floor(R() * 5)], 0.55, 0.36);
  if (mat === 'leather') return hsl(0.06 + R() * 0.03, 0.45, 0.2 + R() * 0.1);
  if (mat === 'steel') return R() < 0.5 ? 0x8a8e96 : 0x6e727a;
  if (mat === 'iron') return 0x4a4c52; if (mat === 'gold') return 0xd0a840; return 0x1e1c22;
}
// put on what the equipment shows; returns what it covers (so the 紙娃娃's own choices give way)
export function dressGear(ch, equip, { enemy = false } = {}) {
  const covers = new Set(); let skirt = false;
  const order = ['body', 'legs', 'head', 'acc', 'arms', 'amulet'];
  for (const slot of order) {
    const it = equip[slot], V = it && VIS[it.base]; if (!V) continue;
    const main = colour(it, V.mat), trim = TRIM[it.rarity] || (V.mat === 'steel' || V.mat === 'iron' ? 0x2a2c30 : new THREE.Color(main).multiplyScalar(0.45).getHex()), n0 = ch.props.length;
    if (V.vest) { vest(ch, { color: main, edge: trim, rows: V.vest.rows, mirror: V.vest.mirror, rim: trim }); covers.add('collar'); }
    if (V.robe && !skirt && !(enemy && !V.vest && slot === 'body')) { robe(ch, { len: V.robe, color: V.vest || V.mat === 'steel' ? new THREE.Color(main).multiplyScalar(V.vest ? 0.85 : 1).getHex() : main, trim }); skirt = true; covers.add('robe'); }
    if (!enemy) { if (V.collar) { collar(ch, trim); covers.add('collar'); } if (V.sleeves) { sleeves(ch, { color: main, trim }); covers.add('sleeve'); } if (V.belt) { waistband(ch, { color: trim, jade: V.belt === 'jade' }); covers.add('belt'); } }
    if (V.hat && !enemy) { wear(ch, V.hat, V.hat === 'headband' ? main : V.hat === 'futou' ? 0x14141a : main); covers.add('hat'); }
    if (V.pibo) pibo(ch, { color: main, edge: trim });
    if (V.cape && !enemy) { wear(ch, 'cape', main); covers.add('back'); }
    if (V.bracer) { bracers(ch, main); covers.add('wrist'); }
    if (V.pendant && !enemy) wear(ch, 'pendant', it.rarity >= 3 ? 0xe8c060 : 0x6ac8a0);
    if (it.rarity >= 3) shine(ch.props.slice(n0), trim, 0.55);
  }
  return covers;
}
// what the equipment will cover, without putting it on (the 紙娃娃's choices give way to these)
export function gearCovers(equip) {
  const c = new Set();
  for (const it of Object.values(equip || {})) { const V = it && VIS[it.base]; if (!V) continue;
    if (V.vest || V.collar) c.add('collar'); if (V.robe) c.add('robe'); if (V.sleeves) c.add('sleeve'); if (V.belt) c.add('belt'); if (V.hat) c.add('hat'); if (V.cape) c.add('back'); if (V.bracer) c.add('wrist'); }
  return c;
}
