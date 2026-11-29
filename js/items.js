// Items: making them (rarity, affixes, names, dye, sockets), runes and socketing them (and the runewords that makes),
// set pieces, what everything worn adds up to (sets counted), what things are worth, and how they read in a tooltip.
import { BASES, AFFIX, STATS, RARE_A, RARE_B, UNIQUES, POTIONS, SLOTS } from './data/items.js?v=60';
import { RUNES, RUNEWORDS, SETS, MAX_SOCKETS, SOCKET_KIND, RARITY_NAME } from './data/loot.js?v=58';
import { EXPLAIN, EFFECTS } from './data/effects.js?v=58';   // (the weapon properties: affixes, stats, help)
import './data/treasures.js?v=58';   // (a hundred uniques, fifty sets, a hundred runewords)

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const DYE_HUES = [0, 0.05, 0.1, 0.14, 0.33, 0.5, 0.6, 0.66, 0.78, 0.9];
let uid = 1;
export const maxSockets = (B) => Math.min(MAX_SOCKETS[B.slot] || 0, SOCKET_KIND[B.kind] || 9);

// a new item of a level. rarity: 0 white, 1 blue, 2 yellow, 3 unique, 4 set (null: rolled, better with find)
export function makeItem(level, { rarity = null, base = null, find = 0 } = {}) {
  if (rarity == null) { const r = Math.random() * 100 / (1 + find / 100); rarity = r < 1.5 ? 3 : r < 3.5 ? 4 : r < 11 ? 2 : r < 38 ? 1 : 0; }
  if (rarity === 3) { const u = UNIQUES.filter((x) => x.legend == null && BASES[x.base].lvl <= level + 4); if (u.length) return makeUnique(pick(u), level); rarity = 2; }
  if (rarity === 4) { const all = []; for (const [sid, S] of Object.entries(SETS)) S.pieces.forEach((p, k) => { if (BASES[p[0]].lvl <= level + 4) all.push([sid, k]); }); if (all.length) { const [sid, k] = pick(all); return makeSetPiece(sid, k, level); } rarity = 2; }
  const keys = Object.keys(BASES).filter((k) => BASES[k].lvl <= level + 1 && (rarity > 0 || !BASES[k].noplain));
  const bk = base || pick(keys), B = BASES[bk], it = { base: bk, rarity, mods: {}, level };
  const n = rarity === 1 ? ri(1, 2) : rarity === 2 ? ri(3, 5) : 0, pool = AFFIX.filter((a) => a.slots.includes(B.slot)), used = new Set(); let pre = null, suf = null;
  for (let i = 0; i < n && pool.length > used.size; i++) {
    let a; do a = pick(pool); while (used.has(a.id)); used.add(a.id);
    if (a.rare && Math.random() > a.rare) { used.delete(a.id); if (used.size >= pool.length - 1) break; i--; continue; }   // (some affixes seldom roll)
    const v = Math.round((a.r[0] + Math.random() * (a.r[1] - a.r[0])) * (a.flat ? 1 : 1 + level * 0.08));
    it.mods[a.stat] = (it.mods[a.stat] || 0) + v; if (a.pre && !pre) pre = a.name; else if (!a.pre && !suf) suf = a.name;
  }
  it.name = rarity === 2 ? pick(RARE_A) + pick(RARE_A) + pick(RARE_B[B.slot] || ['器']) : (pre ? pre + '的' : '') + B.name + (suf ? '·' + suf : '');
  if (rarity === 2) it.sub = B.name;
  // sockets: white things often (they are what runewords are made in), blue and yellow now and then
  const ms = maxSockets(B); if (ms && Math.random() < (rarity === 0 ? 0.35 : 0.08)) { it.sockets = rarity === 0 ? ri(1, ms) : 1; it.socketed = []; if (rarity === 0 && it.sockets >= 3) it.name = '精良的' + it.name; }
  if (B.look) it.dye = rarity === 0 ? (Math.random() < 0.5 ? [0, 0, 1] : [1, pick(DYE_HUES), 0.5]) : Math.random() < 0.15 ? [2, 0, 1] : [1, pick(DYE_HUES), 0.9 + rarity * 0.1];
  return finish(it);
}
export function makeUnique(U, level) { return finish({ base: U.base, rarity: 3, name: U.name, mods: { ...U.mods }, dye: U.dye, level, legend: U.legend }); }
export function makeSetPiece(sid, k, level) { const [base, name, mods] = SETS[sid].pieces[k]; return finish({ base, rarity: 4, name, mods: { ...mods }, set: sid, piece: k, level, dye: [1, 0.33, 0.8] }); }
function finish(it) {
  const B = BASES[it.base]; it.id = uid++; it.slot = B.slot; it.kind = B.kind; it.icon = B.icon; it.look = B.look;
  const k = (1 + (it.rarity >= 2 ? 0.15 : 0)) * (1 + Math.max(0, (it.level || 1) - B.lvl - 1) * 0.07);   // found deeper, made better
  if (B.dmg && !it.dmg) it.dmg = [Math.round(B.dmg[0] * k), Math.round(B.dmg[1] * k)];
  if (B.def && !it.def) it.def = Math.round(ri(B.def[0], B.def[1]) * k) + (it.rarity ? Math.min(it.rarity, 3) * 2 : 0);
  return it;
}
// a rune: the deeper, the rarer ones can drop
export function makeRune(level, k = null) {
  if (k == null) { const top = RUNES.filter((r) => r.lvl <= level + 2).length - 1; k = Math.max(0, Math.min(top, Math.floor(Math.pow(Math.random(), 1.8) * (top + 1)))); }
  const R = RUNES[k]; return { id: uid++, rune: R.id, k, name: R.name + '符', icon: R.icon, rarity: 6, level: R.lvl };
}
// a rune into a socket. Returns what happened: null (no room), 'ok', or the runeword made
export function socketInto(it, rune) {
  if (!it.sockets || it.socketed.length >= it.sockets) return null;
  it.socketed.push(rune.rune);
  if (it.rarity === 0 && it.socketed.length === it.sockets) {
    const names = it.socketed.map((id) => RUNES.find((r) => r.id === id).name).join('|');
    const W = RUNEWORDS.find((w) => w.slots.includes(it.slot) && w.runes.length === it.sockets && w.runes.join('|') === names);
    if (W) { it.rarity = 5; it.rw = W.name; it.name = `${W.name}・${BASES[it.base].name}`; it.mods = { ...W.mods }; return W; }
  }
  return 'ok';
}
export const potion = (kind) => ({ id: uid++, potion: kind, name: POTIONS[kind].name, icon: POTIONS[kind].icon, rarity: 0 });
export function value(it) {
  if (it.potion) return POTIONS[it.potion].value; if (it.rune) return Math.round(20 * Math.pow(1.35, it.k));
  return Math.round((10 + (it.level || 1) * 4) * (1 + Math.min(it.rarity, 3) * 1.5 + (it.rarity >= 4 ? 3 : 0) + Object.keys(it.mods || {}).length * 0.4) + (it.sockets || 0) * 15);
}

// everything worn added up: stats, damage, defence, runes in sockets, and set bonuses for the pieces worn together
export function totals(equip) {
  const t = { str: 0, dex: 0, vit: 0, ene: 0, life: 0, mana: 0, dmgPct: 0, fire: 0, leech: 0, aspd: 0, defPct: 0, move: 0, regen: 0, find: 0, def: 0 }, add = (m) => { for (const [k, v] of Object.entries(m)) t[k] = (t[k] || 0) + v; };
  const sets = {};
  for (const it of Object.values(equip)) if (it) {
    add(it.mods || {}); for (const id of it.socketed || []) { const R = RUNES.find((r) => r.id === id); add(it.slot === 'weapon' ? R.w : R.a); }
    if (it.set) sets[it.set] = (sets[it.set] || 0) + 1;
  }
  for (const [sid, n] of Object.entries(sets)) for (const [need, m] of Object.entries(SETS[sid].bonus)) if (n >= +need) add(m);
  for (const it of Object.values(equip)) if (it && it.def) t.def += it.def * (1 + (t.defPct || 0) / 100);
  t.def = Math.round(t.def); t.sets = sets; return t;
}
const SPECIAL = new Set(EFFECTS.map((e) => e[0]));
const mods = (m, explain = true) => Object.entries(m).map(([k, v]) => `<div class="af">${(STATS[k] || k).replace('{v}', v)}</div>${explain && SPECIAL.has(k) ? `<div class="ex">${EXPLAIN[k]}</div>` : ''}`).join('');
// the tooltip: name in its colour, kind, damage or defence, affixes, sockets and runes, the set and its bonuses, value
export function describe(it, { price = null, compare = null, equip = null } = {}) {
  if (it.potion) return `<div class="nm c0">${it.name}</div><div class="ty">${it.potion === 'tp' ? '按 T 使用：回到大地圖' : '放進腰帶，按 1–4 使用'}</div>${price != null ? `<div class="cg">${price} 兩</div>` : ''}`;
  if (it.rune) { const R = RUNES.find((r) => r.id === it.rune); return `<div class="nm c6">${it.name}</div><div class="ty">符文・第 ${R.k + 1} 號・需要等級 ${R.lvl}</div><div class="ty">鑲在兵器上：</div>${mods(R.w)}<div class="ty">鑲在護具上：</div>${mods(R.a)}<div class="hint">點一下，再點有孔的裝備鑲進去</div>${price != null ? `<div class="cg">${price} 兩</div>` : ''}`; }
  const B = BASES[it.base], rows = [`<div class="nm c${it.rarity}">${it.name}</div>`];
  if (it.sub) rows.push(`<div class="ty">${it.sub}</div>`);
  if (it.rarity >= 3) rows.push(`<div class="ty c${it.rarity}">${it.set ? SETS[it.set].name + '套裝' : RARITY_NAME[it.rarity]}</div>`);
  rows.push(`<div class="ty">${SLOTS[it.slot]}${it.kind ? '·' + B.name : ''}　需要等級 ${Math.max(1, B.lvl)}</div>`);
  if (it.dmg) rows.push(`<div>傷害 ${it.dmg[0]}–${it.dmg[1]}</div>`);
  if (it.def) rows.push(`<div>防禦 ${it.def}</div>`);
  rows.push(mods(it.mods || {}));
  if (it.sockets) { const got = (it.socketed || []).map((id) => RUNES.find((r) => r.id === id)); rows.push(`<div class="ty">鑲孔 ${got.length}/${it.sockets}${got.length ? '：' + got.map((r) => r.name).join('、') : ''}</div>`); for (const R of got) rows.push(mods(it.slot === 'weapon' ? R.w : R.a)); }
  if (it.set) { const S = SETS[it.set], worn = equip ? Object.values(equip).filter((x) => x && x.set === it.set).length : 0;
    rows.push(`<div class="ty c4">${S.name}套裝（穿了 ${worn}/${S.pieces.length} 件）：${S.pieces.map((p) => p[1]).join('、')}</div>`);
    for (const [need, m] of Object.entries(S.bonus)) rows.push(`<div class="${worn >= +need ? 'c4' : 'dim'}">${need} 件：${Object.entries(m).map(([k, v]) => (STATS[k] || k).replace('{v}', v)).join('，')}</div>`); }
  if (price != null) rows.push(`<div class="cg">${price} 兩</div>`);
  if (compare) rows.push(`<div class="hint">${compare}</div>`);
  return rows.join('');
}
// what drops when something dies (or a chest opens): gold, potions, runes, things
export function rollDrops(level, { boss = false, champion = false, find = 0, chest = 0, legend = false }) {
  const out = [];
  if (chest) { // a chest: gold, a potion, and one to five things, the boss's chest the better
    out.push({ gold: Math.round((10 + level * 8) * (0.7 + Math.random()) * chest) }); if (Math.random() < 0.6) out.push({ item: potion(Math.random() < 0.6 ? 'hp' : 'mp') });
    if (Math.random() < 0.15 * chest) out.push({ item: makeRune(level) });
    const n = chest === 2 ? 3 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) out.push({ item: makeItem(level + (chest === 2 ? 1 : 0), { rarity: chest === 2 && i === 0 ? (Math.random() < 0.4 ? 3 : 2) : null, find: find + (chest === 2 ? 60 : 20) }) });
    return out;
  }
  if (Math.random() < 0.55 || boss) out.push({ gold: Math.round((4 + level * 4) * (0.6 + Math.random()) * (legend ? 25 : boss ? 12 : champion ? 3 : 1)) });
  if (Math.random() < (boss ? 1 : 0.14)) out.push({ item: potion(Math.random() < 0.6 ? 'hp' : 'mp') });
  if (Math.random() < 0.025) out.push({ item: potion('tp') });
  if (Math.random() < (legend ? 0.9 : boss ? 0.4 : champion ? 0.08 : 0.025)) out.push({ item: makeRune(level + (legend ? 4 : 0)) });
  const n = legend ? 5 : boss ? 4 : champion ? (Math.random() < 0.7 ? 2 : 1) : Math.random() < 0.16 ? 1 : 0;
  for (let i = 0; i < n; i++) out.push({ item: makeItem(level, { rarity: (legend || boss) && i === 0 ? (Math.random() < 0.5 ? 3 : 4) : (legend || boss) && i === 1 ? 2 : champion && i === 0 ? Math.max(1, Math.random() < 0.3 ? 2 : 1) : null, find }) });
  return out;
}
