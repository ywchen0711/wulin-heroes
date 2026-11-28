// The world map screen: China, the roads, every place (town, sect, wild ground, cave, tomb) with its level; which
// legendary monsters and heroes are where; your banner, walking the roads. Drag to look about, the wheel to zoom,
// click a place to see it (and go there, or into it).
import { NODES, KIND_NAME } from './data/atlas.js?v=1';
import { CHINA, SECTS, HEROES, heroName } from './data/jianghu.js?v=2';
import { legendsAt } from './data/legends.js?v=1';

const $ = (id) => document.getElementById(id);
const ICON = { town: '城', sect: '派', wild: '野', cave: '洞', tomb: '墓' };
const COLOR = { town: '#e8c870', sect: '#e07050', wild: '#a8c080', cave: '#b090d0', tomb: '#90a8b8' };

export class WorldMap {
  constructor(g) {
    this.g = g; this.cv = $('atlas'); this.k = 1.25; this.ox = 0; this.oy = 0; this.sel = null; this.hover = null;
    const c = this.cv; let drag = null;
    c.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, ox: this.ox, oy: this.oy, moved: false }; });
    addEventListener('pointermove', (e) => { this.mx = e.clientX; this.my = e.clientY; if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; this.ox = drag.ox + dx; this.oy = drag.oy + dy; });
    addEventListener('pointerup', () => { if (drag && !drag.moved && this.hover) this.select(this.hover); drag = null; });
    c.addEventListener('wheel', (e) => { const k0 = this.k; this.k = Math.max(0.7, Math.min(3, this.k * (e.deltaY > 0 ? 0.9 : 1.1))); const f = this.k / k0; this.ox = e.clientX - (e.clientX - this.ox) * f; this.oy = e.clientY - (e.clientY - this.oy) * f; }, { passive: true });
    c.addEventListener('dblclick', () => { if (this.hover) { if (this.hover === g.player.node) g.enterNode(); else g.travel(this.hover); } });
  }
  // map units from lon/lat; screen from map units
  base() { return Math.min(innerWidth / 62, innerHeight / 40); }
  sx(lon) { return this.ox + (lon - 73) * this.base() * this.k; }
  sy(lat) { return this.oy + (54.5 - lat) * this.base() * this.k * 1.12; }
  show(on) {
    this.cv.hidden = !on; $('view').style.visibility = on ? 'hidden' : 'visible'; if (!on) return;
    const N = NODES[this.g.player.node]; this.cv.width = innerWidth; this.cv.height = innerHeight;
    this.ox = 0; this.oy = 0; this.ox = innerWidth * 0.42 - this.sx(N.lon); this.oy = innerHeight * 0.45 - this.sy(N.lat); this.select(this.g.player.node);
  }
  select(id) { this.sel = id; this.g.ui.open.R = 'node'; this.g.ui.render(); }
  // where the banner is: at a place, or along the road between two
  token() { const g = this.g, T = g.trip; if (!T) { const N = NODES[g.player.node]; return [N.lon, N.lat]; }
    const a = NODES[T.path[T.i]], b = NODES[T.path[Math.min(T.i + 1, T.path.length - 1)]]; return [a.lon + (b.lon - a.lon) * T.t, a.lat + (b.lat - a.lat) * T.t]; }
  draw() {
    const c = this.cv, x = c.getContext('2d'), g = this.g, P = g.player; if (c.hidden) return;
    if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; }
    const grd = x.createRadialGradient(innerWidth / 2, innerHeight / 2, 50, innerWidth / 2, innerHeight / 2, innerWidth * 0.8); grd.addColorStop(0, '#2a1e12'); grd.addColorStop(1, '#0e0a06'); x.fillStyle = grd; x.fillRect(0, 0, c.width, c.height);
    x.beginPath(); CHINA.forEach(([lo, la], i) => (i ? x.lineTo(this.sx(lo), this.sy(la)) : x.moveTo(this.sx(lo), this.sy(la)))); x.closePath();
    x.fillStyle = '#4a3a24'; x.fill(); x.strokeStyle = '#a07c48'; x.lineWidth = 2; x.stroke();
    const been = new Set(P.visited), near = new Set(); for (const id of been) for (const n of NODES[id].links) near.add(n);
    const known = (id) => been.has(id) || near.has(id);
    // roads
    for (const [id, N] of Object.entries(NODES)) for (const n of N.links) if (id < n) { const both = been.has(id) && been.has(n), seen = known(id) && known(n);
      x.beginPath(); x.moveTo(this.sx(N.lon), this.sy(N.lat)); x.lineTo(this.sx(NODES[n].lon), this.sy(NODES[n].lat)); x.setLineDash(both ? [] : [4, 5]); x.strokeStyle = both ? '#d8b070' : seen ? 'rgba(216,176,112,.45)' : 'rgba(160,130,90,.15)'; x.lineWidth = both ? 2.2 : 1.2; x.stroke(); }
    x.setLineDash([]);
    // places
    const now = Date.now(), r = 9 * Math.min(1.4, this.k * 0.9); let hover = null, hd = 1e9;
    for (const [id, N] of Object.entries(NODES)) {
      const px = this.sx(N.lon), py = this.sy(N.lat), kn = known(id), b = been.has(id), d = Math.hypot(px - this.mx, py - this.my); if (d < r + 4 && d < hd) { hd = d; hover = id; }
      x.globalAlpha = kn ? 1 : 0.35; x.beginPath(); if (N.kind === 'town') x.rect(px - r, py - r, r * 2, r * 2); else x.arc(px, py, r, 0, 7);
      x.fillStyle = b ? COLOR[N.kind] : kn ? '#6a5a40' : '#3a3024'; x.fill(); x.lineWidth = id === this.sel ? 3 : 1.2; x.strokeStyle = id === this.sel ? '#fff' : '#120c06'; x.stroke();
      x.fillStyle = b ? '#1a1008' : '#d8c8a8'; x.font = `bold ${Math.round(r * 1.15)}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ICON[N.kind], px, py + 1);
      if (kn) { x.font = `${Math.round(r * 1.05)}px serif`; x.fillStyle = b ? '#f0e0c0' : '#a89878'; x.fillText(`${N.name}`, px, py + r * 2); x.fillStyle = '#c8a860'; x.font = `${Math.round(r * 0.9)}px serif`; x.fillText(`${N.level}`, px + r * 1.5, py - r * 0.9); }
      // legends here (a red mark), heroes here (blue)
      const L = legendsAt(id).filter((l) => !(g.lg.down[l.i] > now)); if (L.length && kn) { x.fillStyle = '#ff3030'; x.beginPath(); x.arc(px - r * 1.2, py - r * 1.1, r * 0.45, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `bold ${Math.round(r * 0.7)}px sans-serif`; x.fillText(L.length, px - r * 1.2, py - r * 1.05); }
      const H = g.jh.heroes.filter((h) => h.node === id && h.down < now).length; if (H && kn) { x.fillStyle = '#4a90ff'; x.beginPath(); x.arc(px + r * 1.2, py + r * 1.1, r * 0.42, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `bold ${Math.round(r * 0.7)}px sans-serif`; x.fillText(H, px + r * 1.2, py + r * 1.15); }
      x.globalAlpha = 1;
    }
    this.hover = hover; c.style.cursor = hover ? 'pointer' : 'grab';
    // the banner
    const [tl, tt] = this.token(), bx = this.sx(tl), by = this.sy(tt);
    x.strokeStyle = '#2a1a0a'; x.lineWidth = 2; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx, by - 28); x.stroke();
    x.fillStyle = '#d02a1a'; x.beginPath(); x.moveTo(bx, by - 28); x.lineTo(bx + 18, by - 22); x.lineTo(bx, by - 15); x.fill(); x.fillStyle = '#ffe0a0'; x.font = 'bold 10px serif'; x.fillText(P.name[0], bx + 6, by - 22);
    // what is under the mouse
    if (hover && known(hover)) { const N = NODES[hover], L = legendsAt(hover), lines = [`${N.name}（${KIND_NAME[N.kind]}・等級 ${N.level}）`];
      if (N.kind === 'sect') lines.push(`${SECTS[N.sect].name}・掌門 ${SECTS[N.sect].leader}`); else if (N.kind === 'town' && N.sects.length) lines.push('門派：' + N.sects.map((s) => SECTS[s].name).join('、'));
      if (L.length) lines.push('傳說魔物：' + L.map((l) => (g.lg.seen[l.i] ? l.name : '？？？') + (g.lg.down[l.i] > now ? '（已擊退）' : '')).join('、'));
      const hs = HEROES.filter((h) => g.jh.heroes[h.i].node === hover && g.jh.heroes[h.i].down < now); if (hs.length) lines.push('在此的高手：' + hs.slice(0, 4).map(heroName).join('、') + (hs.length > 4 ? '…' : ''));
      lines.push(hover === P.node ? (N.kind === 'town' ? '你在這裡' : '雙擊或按 Enter 進去練功') : '雙擊前往');
      x.font = '14px serif'; const w = Math.max(...lines.map((l) => x.measureText(l).width)) + 20, hx = Math.min(this.mx + 16, innerWidth - w - 8), hy = this.my + 16;
      x.fillStyle = 'rgba(10,6,3,.92)'; x.fillRect(hx, hy, w, lines.length * 20 + 12); x.strokeStyle = '#7a5a30'; x.strokeRect(hx, hy, w, lines.length * 20 + 12);
      x.textAlign = 'left'; lines.forEach((l, i) => { x.fillStyle = i === 0 ? '#f0d890' : '#d8c8a8'; x.fillText(l, hx + 10, hy + 18 + i * 20); }); }
  }
}
