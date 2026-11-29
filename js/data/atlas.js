// The world map: about a hundred places on the map of China, joined by roads, the way the map of Tactics Ogre is.
// Each region (jianghu.js) has a town, the gates of the sects that live there, wild places around it (each with a small
// school of its own) and a cave or a tomb; roads run between neighbouring regions. A place's level is how many roads
// it is from 龍門. Everything is seeded, so the map is the same every game.
import { REGIONS, SECTS, rng, hash, smallSchools } from './jianghu.js?v=48';

const WILD = ['坡', '林', '谷', '嶺', '原', '灘', '峽', '崗', '溝', '渡', '集', '關', '寨', '口', '峰', '澤'];
const DUNGEON = { cave: ['洞', '窟', '岩洞', '地穴'], tomb: ['古墓', '地宮', '墓穴', '陵'] };
const CAVE_OF = { desert: 'cave', snow: 'cave', mountain: 'cave', forest: 'cave', plain: 'tomb', south: 'cave', water: 'tomb' };
const PLACE_WORDS = '黃沙 青石 白馬 黑松 紅葉 落雁 斷魂 飛雲 臥龍 伏虎 鳴鳳 金雞 銀杏 鐵索 野狐 孤峰 雙溪 三岔 七星 九曲 十里 百花 千佛 萬松 回龍 望鄉 聽雨 觀瀾 寒鴉 夕照'.split(' ');

export const NODES = {};
export const START = 'desert_road';
(() => {
  const R = rng(20260611), add = (n) => { NODES[n.id] = { links: [], ...n }; return NODES[n.id]; };
  const link = (a, b) => { if (a === b || NODES[a].links.includes(b)) return; NODES[a].links.push(b); NODES[b].links.push(a); };
  const byRegion = {};
  for (const [rid, Rg] of Object.entries(REGIONS)) {
    const list = (byRegion[rid] = []), town = add({ id: rid, kind: 'town', name: Rg.name, region: rid, biome: Rg.biome, lon: Rg.lon, lat: Rg.lat, sects: Rg.sects || [] });
    list.push(town.id); let ang = R() * 6.28; const ring = (r) => { ang += 2.39996 + (R() - 0.5) * 0.5; return [Rg.lon + Math.cos(ang) * r * 1.25, Rg.lat + Math.sin(ang) * r]; };   // (golden-angle spiral round the town)
    for (const s of Rg.sects || []) { const [lon, lat] = ring(0.9 + R() * 0.4); const S = SECTS[s]; add({ id: 's_' + s, kind: 'sect', name: S.name, region: rid, biome: Rg.biome, lon, lat, sect: s }); list.push('s_' + s); link(rid, 's_' + s); }
    const gangs = smallSchools(rid), used = new Set();
    for (let k = 0; k < 2 + (R() < 0.5 ? 1 : 0); k++) {
      const [lon, lat] = ring(1.4 + R() * 0.8); let nm; do nm = PLACE_WORDS[Math.floor(R() * PLACE_WORDS.length)] + WILD[Math.floor(R() * WILD.length)]; while (used.has(nm)); used.add(nm);
      const id = `${rid}_w${k}`; add({ id, kind: 'wild', name: nm, region: rid, biome: Rg.biome, lon, lat, gang: k % gangs.length }); list.push(id); link(k === 0 ? rid : `${rid}_w${k - 1}`, id); if (k > 0 && R() < 0.5) link(rid, id);
    }
    const ck = CAVE_OF[Rg.biome], [lon, lat] = ring(2.2), did = `${rid}_d`;
    add({ id: did, kind: ck, name: (Rg.place || Rg.name).slice(0, 2) + DUNGEON[ck][Math.floor(R() * 4)], region: rid, biome: Rg.biome, lon, lat });
    list.push(did); link(`${rid}_w${Math.floor(R() * 2)}`, did);
  }
  // roads between regions: from the closest pair of their places (the wild ones first; sects and dungeons are dead ends)
  for (const [rid, Rg] of Object.entries(REGIONS)) for (const n of Rg.links) if (rid < n) {
    let best = null, bd = 1e9;
    for (const a of byRegion[rid]) for (const b of byRegion[n]) { const A = NODES[a], B = NODES[b]; if (A.kind === 'sect' || B.kind === 'sect' || A.kind === 'cave' || B.kind === 'cave' || A.kind === 'tomb' || B.kind === 'tomb') continue; const d = Math.hypot(A.lon - B.lon, A.lat - B.lat) + (A.kind === 'town' ? 0.6 : 0) + (B.kind === 'town' ? 0.6 : 0); if (d < bd) { bd = d; best = [a, b]; } }
    link(...best);
  }
  // spread out places that landed on each other
  const ids = Object.keys(NODES);
  for (let it = 0; it < 40; it++) for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const A = NODES[ids[i]], B = NODES[ids[j]], dx = B.lon - A.lon, dy = B.lat - A.lat, d = Math.hypot(dx, dy) || 0.01; if (d > 1.0) continue;
    const push = (1.0 - d) / 2, ux = dx / d, uy = dy / d; if (A.kind !== 'town') { A.lon -= ux * push; A.lat -= uy * push; } if (B.kind !== 'town') { B.lon += ux * push; B.lat += uy * push; }
  }
  // levels: by the roads from 龍門
  const q = [START]; NODES[START].hops = 0;
  while (q.length) { const id = q.shift(); for (const n of NODES[id].links) if (NODES[n].hops == null) { NODES[n].hops = NODES[id].hops + 1; q.push(n); } }
  for (const N of Object.values(NODES)) N.level = Math.max(1, Math.round(1 + N.hops * 2.2) + (N.kind === 'cave' || N.kind === 'tomb' ? 2 : 0));
})();
export const KIND_NAME = { town: '城鎮', sect: '門派', wild: '野外', cave: '洞窟', tomb: '古墓' };
export const nodeLevel = (id) => NODES[id].level;
// the way between two places along the roads (fewest roads)
export function route(a, b, allowed = null) {
  const prev = { [a]: null }, q = [a];
  while (q.length) { const x = q.shift(); if (x === b) break; for (const n of NODES[x].links) if (!(n in prev) && (!allowed || allowed(n) || n === b)) { prev[n] = x; q.push(n); } }
  if (!(b in prev)) return null; const path = []; for (let x = b; x; x = prev[x]) path.unshift(x); return path;
}
