// The world map screen: China, the roads, every place (town, sect, wild ground, cave, tomb) with its level; which
// legendary monsters and heroes are where; your banner, walking the roads. Drag to look about, the wheel to zoom,
// click a place to see it (and go there, or into it).
import { NODES, KIND_NAME } from './data/atlas.js?v=41';
import { SECTS, HEROES, heroName } from './data/jianghu.js?v=42';
import { legendsAt } from './data/legends.js?v=41';

const $ = (id) => document.getElementById(id);
// the art: the painted map and the place icons (open-source: see assets/LICENSES.md)
// greyed copies of the icons for places not yet been to, made once (a canvas filter every frame is far too slow)
const GREY = {};
function grey(k) { const img = ART[k]; if (!img.complete || !img.naturalWidth) return null; if (GREY[k]) return GREY[k];
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.filter = 'grayscale(.7)'; x.drawImage(img, 0, 0, 96, 96); return (GREY[k] = c); }
const ART = Object.fromEntries(['map', 'town', 'sect', 'wild', 'cave', 'tomb', 'banner'].map((k) => { const i = new Image(); i.src = k === 'map' ? 'assets/worldmap.jpg' : `assets/icons/${k}.svg`; return [k, i]; }));

export class WorldMap {
  constructor(g) {
    this.g = g; this.cv = $('atlas'); this.k = 1.6; this.ox = 0; this.oy = 0; this.sel = null; this.hover = null;
    const c = this.cv; let drag = null;
    c.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, ox: this.ox, oy: this.oy, moved: false }; });
    addEventListener('pointermove', (e) => { this.mx = e.clientX; this.my = e.clientY; if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; this.ox = drag.ox + dx; this.oy = drag.oy + dy; });
    addEventListener('pointerup', () => { if (drag && !drag.moved && this.hover) this.select(this.hover); drag = null; });
    c.addEventListener('wheel', (e) => { const k0 = this.k; this.k = Math.max(0.7, Math.min(3, this.k * (e.deltaY > 0 ? 0.9 : 1.1))); const f = this.k / k0; this.ox = e.clientX - (e.clientX - this.ox) * f; this.oy = e.clientY - (e.clientY - this.oy) * f; }, { passive: true });
    c.addEventListener('dblclick', () => { if (this.hover) { if (this.hover === g.player.node) g.enterNode(); else g.travel(this.hover); } });
  }
  // map units from lon/lat; screen from map units
  // the painted map (assets/worldmap.jpg) is plate carrée, lon 70-138, lat 15-56: screen pixels per degree is base * k
  base() { return Math.min(innerWidth / 62, innerHeight / 38); }
  sx(lon) { return this.ox + (lon - 70) * this.base() * this.k; }
  sy(lat) { return this.oy + (56 - lat) * this.base() * this.k; }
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
    x.fillStyle = '#d8ccb0'; x.fillRect(0, 0, c.width, c.height);
    if (ART.map.complete && ART.map.naturalWidth) x.drawImage(ART.map, this.sx(70), this.sy(56), this.sx(138) - this.sx(70), this.sy(15) - this.sy(56));
    const been = new Set(P.visited), near = new Set(); for (const id of been) for (const n of NODES[id].links) near.add(n);
    const known = (id) => been.has(id) || near.has(id);
    // roads
    for (const [id, N] of Object.entries(NODES)) for (const n of N.links) if (id < n) { const both = been.has(id) && been.has(n), seen = known(id) && known(n);
      x.beginPath(); x.moveTo(this.sx(N.lon), this.sy(N.lat)); x.lineTo(this.sx(NODES[n].lon), this.sy(NODES[n].lat)); x.setLineDash(both ? [] : [5, 5]); x.strokeStyle = both ? 'rgba(120,40,20,.85)' : seen ? 'rgba(90,60,30,.55)' : 'rgba(90,60,30,.18)'; x.lineWidth = both ? 2.6 : 1.4; x.stroke(); }
    x.setLineDash([]);
    // places
    const now = Date.now(), r = 9 * Math.min(1.4, this.k * 0.9); let hover = null, hd = 1e9;
    for (const [id, N] of Object.entries(NODES)) {
      const px = this.sx(N.lon), py = this.sy(N.lat), kn = known(id), b = been.has(id), d = Math.hypot(px - this.mx, py - this.my); if (d < r + 4 && d < hd) { hd = d; hover = id; }
      const s = r * (N.kind === 'town' ? 3 : 2.5), img = ART[N.kind];
      if (id === this.sel) { x.fillStyle = 'rgba(255,240,180,.55)'; x.beginPath(); x.arc(px, py, s * 0.62, 0, 7); x.fill(); }
      x.globalAlpha = b ? 1 : kn ? 0.75 : 0.28; const pic = b ? img : grey(N.kind); if (pic) x.drawImage(pic, px - s / 2, py - s / 2, s, s);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      if (kn) { const ink = (t, tx, ty, f, col) => { x.font = f; x.lineWidth = 3; x.strokeStyle = 'rgba(245,234,208,.9)'; x.strokeText(t, tx, ty); x.fillStyle = col; x.fillText(t, tx, ty); };
        ink(N.name, px, py + s * 0.62, `bold ${Math.round(r * 1.1)}px serif`, b ? '#2a1408' : '#5a4a36'); ink(`${N.level}`, px + s * 0.5, py - s * 0.38, `bold ${Math.round(r * 0.95)}px serif`, '#8a2010'); }
      // legends here (a red mark), heroes here (blue)
      const L = legendsAt(id).filter((l) => !(g.lg.down[l.i] > now)); if (L.length && kn) { x.fillStyle = '#ff3030'; x.beginPath(); x.arc(px - r * 1.2, py - r * 1.1, r * 0.45, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `bold ${Math.round(r * 0.7)}px sans-serif`; x.fillText(L.length, px - r * 1.2, py - r * 1.05); }
      const H = g.jh.heroes.filter((h) => h.node === id && h.down < now && !h.joined).length; if (H && kn) { x.fillStyle = '#4a90ff'; x.beginPath(); x.arc(px + r * 1.2, py + r * 1.1, r * 0.42, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `bold ${Math.round(r * 0.7)}px sans-serif`; x.fillText(H, px + r * 1.2, py + r * 1.15); }
      x.globalAlpha = 1;
    }
    // 盤古巨魔: a great mark where it stands, its life beneath
    const G = g.giant; if (G && !G.dead) { const N = NODES[G.node], gx = this.sx(N.lon), gy = this.sy(N.lat), R2 = r * 1.9, pulse = 1 + Math.sin(g.time * 3) * 0.08;
      x.globalAlpha = 0.9; x.fillStyle = 'rgba(200,60,20,.35)'; x.beginPath(); x.arc(gx, gy, R2 * 1.6 * pulse, 0, 7); x.fill(); x.globalAlpha = 1;
      x.fillStyle = '#5a1a08'; x.strokeStyle = '#ffc040'; x.lineWidth = 2.5; x.beginPath(); x.arc(gx, gy - R2 * 1.4, R2 * 0.75, 0, 7); x.fill(); x.stroke();
      x.fillStyle = '#ffd060'; x.font = `bold ${Math.round(R2 * 0.95)}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('巨', gx, gy - R2 * 1.38);
      const bw = R2 * 2.4; x.fillStyle = '#300'; x.fillRect(gx - bw / 2, gy - R2 * 0.45, bw, 5); x.fillStyle = '#ff7030'; x.fillRect(gx - bw / 2, gy - R2 * 0.45, bw * G.hp / G.maxHp, 5); }
    this.hover = hover; c.style.cursor = hover ? 'pointer' : 'grab';
    // the banner
    const [tl, tt] = this.token(), bx = this.sx(tl), by = this.sy(tt), bs = r * 3.4;
    if (ART.banner.complete && ART.banner.naturalWidth) x.drawImage(ART.banner, bx - bs * 0.15, by - bs * 1.05, bs, bs);
    // what is under the mouse
    if (hover && known(hover)) { const N = NODES[hover], L = legendsAt(hover), lines = [`${N.name}（${KIND_NAME[N.kind]}・等級 ${N.level}）`];
      if (N.kind === 'sect') lines.push(`${SECTS[N.sect].name}・掌門 ${SECTS[N.sect].leader}`); else if (N.kind === 'town' && N.sects.length) lines.push('門派：' + N.sects.map((s) => SECTS[s].name).join('、'));
      if (g.giant && !g.giant.dead && g.giant.node === hover) lines.push(`盤古巨魔（${g.giant.level} 級）：剩 ${g.giant.hp.toLocaleString()} / ${g.giant.maxHp.toLocaleString()}`);
      if (L.length) lines.push('傳說魔物：' + L.map((l) => (g.lg.seen[l.i] ? l.name : '？？？') + (g.lg.down[l.i] > now ? '（已擊退）' : '')).join('、'));
      const hs = HEROES.filter((h) => g.jh.heroes[h.i].node === hover && g.jh.heroes[h.i].down < now && !g.jh.heroes[h.i].joined); if (hs.length) lines.push('在此的高手：' + hs.slice(0, 4).map(heroName).join('、') + (hs.length > 4 ? '…' : ''));
      lines.push(hover === P.node ? (N.kind === 'town' ? '你在這裡' : '雙擊或按 Enter 進去練功') : '雙擊前往');
      x.font = '14px serif'; const w = Math.max(...lines.map((l) => x.measureText(l).width)) + 20, hx = Math.min(this.mx + 16, innerWidth - w - 8), hy = this.my + 16;
      x.fillStyle = 'rgba(10,6,3,.92)'; x.fillRect(hx, hy, w, lines.length * 20 + 12); x.strokeStyle = '#7a5a30'; x.strokeRect(hx, hy, w, lines.length * 20 + 12);
      x.textAlign = 'left'; lines.forEach((l, i) => { x.fillStyle = i === 0 ? '#f0d890' : '#d8c8a8'; x.fillText(l, hx + 10, hy + 18 + i * 20); }); }
  }
}
