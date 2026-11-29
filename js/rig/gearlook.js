// What you wear is what you see, and no two pieces alike: each piece of armour puts its own things on the body (a cloth
// robe and collar, a lamellar vest, a war skirt, a helmet, shoulder plates, bracers, wide sleeves, a cape, a jade
// pendant), and each item - from its own number, so the same piece always looks the same - has a style of its own: its
// colours, a pattern woven in (stripes, auspicious clouds, a meander border, flowers, dots, scales, tiger stripes), how
// long and full the robe, how many rows of plates and whether a chest mirror and studs, which crest on the helmet and
// what colour its plume, how many shoulder plates, how many bands on the bracers. Its name colours it too (赤焰 burns
// red, 寒冰 is ice-blue, 玄 and 幽 are dark, 龍 and 金 gilded with scales, 虎 striped, 鶴 and 雲 white among clouds).
// A set's pieces share one style; the trim tells the rarity (plain, blue, gold, and shining for uniques, sets and
// runewords). Enemies show the armour they carry (what a thief could take).
import * as THREE from 'three';
import { robe, sleeves, bracers, collar, waistband, vest, pibo, helmet, shine, scaleTex, costume, cuirass, overcoat, cape } from './hanfu.js?v=58';
import { wear } from './looks.js?v=86';

// by base: what it puts on, and what it is made of (cloth, silk, leather, steel, iron, black lacquer)
export const VIS = {
  body1: { mat: 'cloth', robe: 0.5, collar: true }, body2: { mat: 'leather', overcoat: true, robe: 0.6 }, body3: { mat: 'steel', vest: { rows: 7 }, robe: 0.55, short: true },
  body4: { mat: 'black', vest: { rows: 7, mirror: true }, robe: 0.72, pibo: true }, body5: { mat: 'cloth', robe: 0.85, collar: true }, body6: { mat: 'cloth', robe: 0.95, sleeves: true, collar: true, belt: true },
  body7: { mat: 'silk', robe: 0.9, collar: true, belt: 'jade' },
  head2: { mat: 'iron', hat: ['douli', 'weimao'] }, head3: { mat: 'cloth', hat: ['headband', 'ribbon', 'moe'] }, head4: { mat: 'black', hat: ['futou', 'lunjin'] }, head5: { mat: 'steel', hat: 'helmet', hides: true }, head6: { mat: 'gold', hat: ['crown', 'jadecrown', 'daoguan'] },
  acc1: { mat: 'leather', pibo: 'plain' }, acc2: { mat: 'steel', pibo: true }, acc3: { mat: 'cloth', cape: true },
  arms2: { mat: 'leather', bracer: true }, arms3: { mat: 'iron', bracer: true }, arms4: { mat: 'cloth', sleeves: true },
  legs1: { mat: 'cloth', pants: true }, legs2: { mat: 'leather', pants: true }, legs3: { mat: 'steel', robe: 0.55 }, feet1: { mat: 'cloth', boot: 'shoe' }, feet2: { mat: 'leather', boot: 'boot' }, feet3: { mat: 'iron', boot: 'iron' }, amulet: { pendant: true },
};
const TRIM = [null, 0x3a5aa0, 0xc8a050, 0xe8c060, 0x60c080, 0xc84030];
const hsl = (h, s, l) => new THREE.Color().setHSL(((h % 1) + 1) % 1, Math.min(1, s), Math.min(0.92, l)).getHex();
const rnd = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const hashStr = (t) => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 17);
// what a name says about a thing's look
const NAMED = [[/赤|焰|火|焚|烈|陽/, { h: 0.03, s: 0.75, l: 0.38, metal: 'bronze' }], [/寒|冰|霜|雪/, { h: 0.56, s: 0.35, l: 0.62, pat: 'clouds', metal: 'steel' }],
  [/毒|碧|青|蛇/, { h: 0.36, s: 0.55, l: 0.3 }], [/雷|紫|電|霆/, { h: 0.78, s: 0.5, l: 0.36 }], [/血|嗜|殘/, { h: 0.99, s: 0.7, l: 0.28 }],
  [/玄|幽|鬼|冥|影|夜|暗/, { h: 0.72, s: 0.22, l: 0.16, metal: 'black' }], [/金|龍|天|皇|帝/, { h: 0.12, s: 0.7, l: 0.45, pat: 'scales', metal: 'gilded' }],
  [/虎/, { h: 0.08, s: 0.75, l: 0.45, pat: 'tiger' }], [/鶴|仙|雲|白/, { h: 0.58, s: 0.08, l: 0.82, pat: 'clouds' }], [/風|疾/, { h: 0.45, s: 0.4, l: 0.45, pat: 'stripes' }]];
// patterns by rarity, all woven tone on tone (a shade off the cloth, never loud): plain for the common, a weave, then clouds or a meander hem
const PATS = [['plain'], ['plain', 'plain', 'weave'], ['clouds', 'meander', 'weave'], ['clouds', 'meander'], ['clouds'], ['meander', 'clouds']];
const METALS = { steel: 0x8a8e96, bronze: 0xa07840, iron: 0x4a4c52, black: 0x1e1c22, gilded: 0xc8a040 };
const PLUMES = [0xb02020, 0x1a1a1a, 0xe8e4d8, 0xd8a030, 0x3050a0];

// a piece's own style, the same every time it is put on
export function style(it, mat) {
  const R = rnd(it.set ? hashStr(it.set) : (it.id || 7) * 7 + hashStr(it.base)), N = (NAMED.find(([re]) => re.test(it.name || '')) || [])[1];
  const d = !it.set && it.dye && it.rarity >= 3 ? it.dye : null, metalMat = mat === 'steel' || mat === 'iron' || mat === 'black';
  let h = R(), s = 0.2 + R() * 0.2, l = 0.25 + R() * 0.13;   // (muted cloth, as the jianghu wears)
  if (mat === 'leather') { h = 0.05 + R() * 0.05; s = 0.45; l = 0.2 + R() * 0.1; }
  if (mat === 'silk') { s += 0.1; l += 0.03; }
  if (d) { h = d[1]; s = Math.min(0.7, d[2] * 0.6); l = 0.34; }
  if (N) { h = N.h; s = N.s; l = N.l; }
  const metalKey = (N && N.metal) || (mat === 'black' ? 'black' : mat === 'iron' ? (R() < 0.6 ? 'iron' : 'black') : ['steel', 'steel', 'bronze', 'iron', it.rarity >= 2 ? 'gilded' : 'steel'][Math.floor(R() * 5)]);
  const main = metalMat ? METALS[metalKey] : mat === 'gold' ? (it.rarity >= 3 ? 0xe0b848 : R() < 0.5 ? 0xc8a040 : 0x6ac8a0) : R() < 0.1 && !N && !d ? 0x22202a : hsl(h, s, l);
  const second = it.rarity >= 3 ? hsl(0.11, 0.45, Math.min(0.62, l + 0.18)) : hsl(h, s * 0.85, l < 0.3 ? l + 0.07 : l - 0.06);   // (tone on tone; a faint gold for the great pieces)
  const trim = TRIM[it.rarity] || (metalMat ? 0x2a2c30 : hsl(h, s * 0.8, l * 0.45));
  return { capeRoll: R(), hatRoll: R(), main, second, trim, metal: metalKey, pat: N && N.pat && N.pat !== 'tiger' && N.pat !== 'stripes' && it.rarity >= 2 ? N.pat : (() => { const P = PATS[Math.min(5, it.rarity || 0)]; return P[Math.floor(R() * P.length)]; })(),
    len: (R() - 0.5) * 0.14, flare: 1.15 + R() * 0.35, rows: 4 + Math.floor(R() * 5), mirror: R() < 0.35, studs: it.rarity >= 2 || R() < 0.3, alt: R() < 0.45,
    crest: R() < 0.6 ? 'spike' : 'plume', plume: R() < 0.7 ? 0xb02020 : PLUMES[Math.floor(R() * PLUMES.length)], layers: 2 + Math.floor(R() * 2),
    rings: 1 + Math.floor(R() * 3), wide: 0.13 + R() * 0.08, jade: [0x6ac8a0, 0xe8e4d8, 0xc84030, 0x50a060][Math.floor(R() * 4)] };
}
// a woven pattern for cloth, its hem band on top (a robe's v runs waist 0 to hem 1); made once per look
const PAT_CACHE = {};
export function pattern(st) {
  const key = [st.pat, st.main, st.second, st.trim].join('|'); if (PAT_CACHE[key]) return PAT_CACHE[key];
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), hex = (n) => '#' + n.toString(16).padStart(6, '0');
  x.fillStyle = hex(st.main); x.fillRect(0, 0, 256, 128);
  x.strokeStyle = x.fillStyle = hex(st.second); x.lineWidth = 2;
  if (st.pat === 'stripes') for (let i = 0; i < 256; i += 32) x.fillRect(i + 10, 0, 9, 128);
  else if (st.pat === 'clouds') for (let i = 0; i < 9; i++) { const cx = (i * 61) % 256 + 14, cy = 30 + ((i * 37) % 80); for (let r = 4; r < 15; r += 5) { x.beginPath(); x.arc(cx, cy, r, Math.PI * 0.2, Math.PI * 1.7); x.stroke(); } x.beginPath(); x.moveTo(cx + 14, cy); x.quadraticCurveTo(cx + 30, cy - 8, cx + 40, cy + 4); x.stroke(); }
  else if (st.pat === 'meander') { for (let i = 0; i < 256; i += 24) { const y = 24; x.beginPath(); x.moveTo(i, y + 18); x.lineTo(i, y); x.lineTo(i + 18, y); x.lineTo(i + 18, y + 12); x.lineTo(i + 6, y + 12); x.lineTo(i + 6, y + 6); x.lineTo(i + 12, y + 6); x.stroke(); } x.fillRect(0, 48, 256, 3); }
  else if (st.pat === 'flowers') for (let i = 0; i < 26; i++) { const cx = (i * 47) % 256, cy = 22 + ((i * 29) % 100); for (let k = 0; k < 5; k++) { const a = k * 1.2566; x.beginPath(); x.arc(cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, 3, 0, Math.PI * 2); x.fill(); } x.fillStyle = hex(st.trim); x.beginPath(); x.arc(cx, cy, 2, 0, 7); x.fill(); x.fillStyle = hex(st.second); }
  else if (st.pat === 'dots') for (let yy = 22; yy < 128; yy += 14) for (let xx = (yy / 14) % 2 * 7; xx < 256; xx += 14) { x.beginPath(); x.arc(xx, yy, 2, 0, 7); x.fill(); }
  else if (st.pat === 'scales') for (let yy = 20; yy < 140; yy += 10) for (let xx = (yy / 10) % 2 * 8; xx < 264; xx += 16) { x.beginPath(); x.arc(xx, yy, 8, 0, Math.PI); x.stroke(); }
  else if (st.pat === 'weave') { x.globalAlpha = 0.5; for (let yy = 20; yy < 128; yy += 4) x.fillRect(0, yy, 256, 1); for (let xx = 0; xx < 256; xx += 4) x.fillRect(xx, 20, 1, 108); x.globalAlpha = 1; }
  else if (st.pat === 'tiger') { x.strokeStyle = '#1a1210'; x.lineWidth = 6; for (let i = 0; i < 256; i += 22) { x.beginPath(); x.moveTo(i, 20); x.bezierCurveTo(i + 14, 50, i - 10, 80, i + 6, 128); x.stroke(); } }
  else { x.globalAlpha = 0.12; for (let yy = 0; yy < 128; yy += 3) x.fillRect(0, yy, 256, 1); x.globalAlpha = 1; }
  x.fillStyle = hex(st.trim); x.fillRect(0, 0, 256, 14); x.fillStyle = hex(st.second); x.fillRect(0, 15, 256, 2);   // (the hem band)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return (PAT_CACHE[key] = t);
}
// put on what the equipment shows; returns what it covers (so the 紙娃娃's own choices give way)
export function dressGear(ch, equip, { enemy = false, look = null } = {}) {
  const covers = new Set(); let skirt = false;
  // the costume under everything (the party's; enemies were dressed already): the body piece's gown, or a padded jacket
  // under armour, or with nothing on the body the 紙娃娃's own choice (a short martial jacket by default); the arms piece
  // decides the cuffs
  if (!enemy) {
    const body = equip.body, Vb = body && VIS[body.base], arms = equip.arms, Va = arms && VIS[arms.base], cuff = Va && Va.sleeves ? 'wide' : Va && Va.bracer ? 'arrow' : null;
    const legs = equip.legs, Vl = legs && VIS[legs.base], feet = equip.feet, Vf = feet && VIS[feet.base];
    const lower = { pants: Vl && Vl.pants ? style(legs, Vl.mat).main : 0x22202a, boot: Vf ? Vf.boot : 'boot', bootColor: Vf && Vf.mat === 'leather' ? style(feet, 'leather').main : 0x1a1816, plate: Vf && Vf.mat === 'iron' ? style(feet, 'iron').main : 0x6e727a };   // (the legs piece's trousers, the feet piece's boots)
    const lg = (look && look.gear) || {}, hue = look && look.hue != null ? look.hue : 0.6, lookCol = new THREE.Color().setHSL(hue, 0.4, 0.3).getHex(), lookTrim = new THREE.Color().setHSL(hue, 0.35, 0.14).getHex();
    if (Vb && (Vb.mat === 'cloth' || Vb.mat === 'silk')) { const st = style(body, Vb.mat); costume(ch, { ...lower, len: Vb.robe + st.len, color: st.main, trim: st.trim, map: pattern(st), cuff: cuff || (Vb.sleeves ? 'wide' : 'mid'), belt: Vb.belt ? st.trim : 0x1a1a22, flare: st.flare }); if (Vb.belt === 'jade') wear(ch, 'pendant', st.jade); if (body.rarity >= 3) shine(ch.props, st.trim, 0.4); skirt = true; }
    else costume(ch, { ...lower, under: !!(Vb && Vb.vest), ...(Vb && Vb.overcoat ? { len: 0.7, color: 0x2e3440, trim: 0x16181e, cuff: cuff || 'arrow' } : {}), len: Vb ? 0.32 : { short: 0.5, long: 0.8, floor: 0.95 }[lg.robe] || 0.86, color: Vb ? 0x2a2622 : lookCol, trim: Vb ? 0x1a1612 : lookTrim, cuff: cuff || (lg.sleeve === 'wide' ? 'wide' : Vb ? 'arrow' : 'mid') });   // (nothing on the body: a hero's long gown, as the other heroes wear)
    ['robe', 'sleeve', 'collar', 'belt', 'wrist'].forEach((k) => covers.add(k));
  }
  for (const slot of ['body', 'legs', 'head', 'acc', 'arms', 'amulet']) {
    const it = equip[slot], V = it && VIS[it.base]; if (!V) continue;
    const st = style(it, V.mat), cloth = V.mat === 'cloth' || V.mat === 'silk', n0 = ch.props.length;
    if (V.vest) { cuirass(ch, { color: st.main, edge: st.trim === 0x2a2c30 ? 0xc8a050 : st.trim, mirror: V.vest.mirror || st.mirror, grow: enemy ? 0.02 : 0.007, tassets: V.short ? 0.22 : Math.min(0.5, (V.robe || 0.5) * 0.8 + st.len * 0.4) }); skirt = true; covers.add('collar'); }
    if (!enemy && slot === 'body' && (V.mat === 'cloth' || V.mat === 'silk')) continue;   // (its gown is the costume, put on above)
    if (V.robe && !skirt && !(enemy && !V.vest && slot === 'body')) {
      robe(ch, { len: V.robe + st.len, flare: st.flare, color: V.vest || !cloth ? new THREE.Color(V.vest && V.mat === 'leather' ? st.main : st.main).multiplyScalar(V.vest ? 0.85 : 1).getHex() : st.main, trim: st.trim, map: cloth ? pattern(st) : V.vest || V.mat === 'steel' ? scaleTex(st.main, 0x1a1612) : null, top: cloth && slot === 'body' }); skirt = true; covers.add('robe'); }

    if (V.hat === 'helmet') { helmet(ch, { color: st.main, trim: st.trim === 0x2a2c30 ? 0xc8a050 : st.trim, crest: st.crest, plume: st.plume }); covers.add('hat'); }
    else if (V.hat && !enemy) { const h = Array.isArray(V.hat) ? V.hat[Math.floor(st.hatRoll * V.hat.length)] : V.hat;   // (each piece its own of the hats its kind can be)
      wear(ch, h, ['headband', 'ribbon', 'moe'].includes(h) ? st.second : h === 'futou' ? 0x14141a : h === 'lunjin' ? st.second : ['jadecrown', 'daoguan'].includes(h) ? undefined : st.main); covers.add('hat'); }
    if (V.overcoat) { overcoat(ch, { color: st.main, trim: st.trim === 0x2a2c30 ? 0x1a120c : st.trim, len: 0.62 + st.len * 0.5 }); skirt = true; }
    if (V.pibo) pibo(ch, { color: st.main, edge: st.trim === 0x2a2c30 ? 0xc8a050 : st.trim, layers: V.pibo === 'plain' ? 1 : Math.min(2, st.layers), beast: V.pibo !== 'plain' });
    // a long cape: the 披風 itself, and the finer gowns of rank (a 道袍 or 錦袍 of the higher grades, one in two); one cape at most
    if (!covers.has('back') && (V.cape || (slot === 'body' && (it.base === 'body6' || it.base === 'body7') && it.rarity >= 2 && st.capeRoll < 0.5 && !(equip.acc && VIS[equip.acc.base] && VIS[equip.acc.base].cape)))) { cape(ch, { color: V.cape ? st.main : st.second, lining: st.trim === 0x2a2c30 ? 0x6a1a18 : st.trim, len: 1.0 + st.len * 0.3, collar: V.cape && it.rarity >= 2 ? 0xd8d0c0 : null }); covers.add('back'); }
    if (V.bracer) { bracers(ch, st.main, { rings: st.rings, ring: st.trim === 0x2a2c30 ? 0x8a7040 : st.trim, long: 0.13 }); covers.add('wrist'); }
    if (V.pendant && !enemy) wear(ch, 'pendant', it.rarity >= 3 ? 0xe8c060 : st.jade);
    if (it.rarity >= 3) shine(ch.props.slice(n0), st.trim, 0.55);
  }
  return covers;
}
// what the equipment will cover, without putting it on (the 紙娃娃's choices give way to these)
export function gearCovers(equip) {
  const c = new Set(['robe', 'sleeve', 'collar', 'belt']);   // (the costume always: gearlook puts it on)
  for (const it of Object.values(equip || {})) { const V = it && VIS[it.base]; if (!V) continue;
    if (V.vest || V.collar) c.add('collar'); if (V.robe) c.add('robe'); if (V.sleeves) c.add('sleeve'); if (V.belt) c.add('belt'); if (V.hat) c.add('hat'); if (V.cape) c.add('back'); if (V.bracer) c.add('wrist'); }
  return c;
}
