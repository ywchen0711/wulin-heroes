// The interface: orbs, belt, skills and experience along the bottom; the inventory and paper doll, the character and
// skills sheet, the shop and the smith, a person's words; tooltips, item labels on the ground, damage numbers, the
// automap; and the screen where a new hero is made.
import * as THREE from 'three';
import { CLASSES, STAT, xpFor, skillDef, prereq, MAX_SKILL } from './data/classes.js?v=83';
import { SLOTS, POTIONS } from './data/items.js?v=84';
import { describe, value, makeItem, potion } from './items.js?v=84';
import { EFFECTS, EXPLAIN } from './data/effects.js?v=82';
import { THEME_NAME } from './data/treasures.js?v=82';
import { UNIQUES, BASES, STATS } from './data/items.js?v=84';
import { SECTS, REGIONS, CHINA, HEROES, heroName, title, smallSchools, PROF_NAMES, profBonus, profTier } from './data/jianghu.js?v=84';
import { NODES, KIND_NAME, route } from './data/atlas.js?v=83';
import { LEGENDS, legendsAt } from './data/legends.js?v=83';
import { RUNEWORDS, SETS } from './data/loot.js?v=82';
import { LOOK_SHAPE, LOOK_HAIR, LOOK_HC, LOOK_BEARD, LOOK_SKINS, LOOK_GEAR, LOOK_DEFAULT, randomLook } from './rig/looks.js?v=86';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
// a save slot in one line: who, which school, what level, where, when
function slotLine(s, i, short = false) { const m = s.meta || { name: s.party[0].name, cls: s.party[0].cls, level: s.party[0].level, where: '', party: s.party.length };
  const t = m.time ? new Date(m.time).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  return `${short ? '' : `存檔 ${i + 1}：`}${m.name}（${CLASSES[m.cls] ? CLASSES[m.cls].name : ''}　${m.level} 級）${m.where ? '・' + m.where : ''}・隊伍 ${m.party} 人${t ? '・' + t : ''}`; }
const QBG = ['', '#3050c0', '#c0a030', '#a06020', '#30a030', '#a08860', '#c06020'];   // (a cell's corner, by rarity)
const EQ_ORDER = ['head', 'amulet', 'acc', 'weapon', 'body', 'arms', 'ring', 'legs', 'feet'];

export class UI {
  constructor(g) {
    this.g = g; this.open = { L: null, R: null }; this.labels = new Map(); this.selSkill = 0;
    for (const b of document.querySelectorAll('#sys button')) b.onclick = () => g.key(b.dataset.k);
    $('belt').innerHTML = ''; for (let i = 0; i < 4; i++) { const s = el('div', 'slot', `<span class="k">${i + 1}</span><span class="i"></span><span class="n"></span>`); s.onclick = (e) => { e.stopPropagation(); this.beltMenu(i, s); }; s.onmouseenter = () => this.tip('<div class="hint">點一下：取下放回行囊，或在城鎮賣掉</div>'); s.onmouseleave = () => this.untip(); $('belt').append(s); }
    addEventListener('pointerdown', (e) => { const m = $('beltmenu'); if (m && !m.contains(e.target)) m.remove(); });
    this.tipEl = $('tip');
    addEventListener('mousemove', (e) => { this.mx = e.clientX; this.my = e.clientY; if (!this.tipEl.hidden) this.placeTip(); });
  }
  // ---------------------------------------------------------------- the bottom bar
  buildSkills() {
    const P = this.g.player, box = $('skills'); box.innerHTML = '';
    P.bar.forEach((id, i) => { const S = id && skillDef(P.cls, id), s = el('div', 'slot skill', `<span class="k">${'QWER'[i]}</span>${S ? S.icon : ''}<div class="cd"></div>`);
      s.onclick = () => { this.selSkill = i; if (!S) { this.toggle('tree', 'R'); return; } if (this.g.touch) this.g.castAtNearest(i); this.refresh(); };
      s.onmouseenter = () => this.tip(S ? this.skillTip(S, P.lvl(S.id), `按 ${'QWER'[i]} 施展，或選中後按右鍵`) : `<div class="hint">空格：按 K 打開武學樹，把武學放進來</div>`); s.onmouseleave = () => this.untip();
      box.append(s); });
    this.refresh();
  }
  refresh() {
    const g = this.g, P = g.player; if (!P) return;
    document.querySelector('.orb.life .fill').style.height = (100 * P.life / P.maxLife) + '%'; document.querySelector('.orb.life span').textContent = `${Math.ceil(P.life)} / ${P.maxLife}`;
    document.querySelector('.orb.mana .fill').style.height = (100 * P.mana / P.maxMana) + '%'; document.querySelector('.orb.mana span').textContent = `${Math.floor(P.mana)} / ${P.maxMana}`;
    $('xp').firstChild.style.width = (100 * P.xp / xpFor(P.level)) + '%'; $('xp').title = `第 ${P.level} 級　經驗 ${P.xp} / ${xpFor(P.level)}`;
    [...$('belt').children].forEach((s, i) => { const b = P.belt[i]; s.querySelector('.i').textContent = b && b.n ? POTIONS[b.kind].icon : ''; s.querySelector('.n').textContent = b && b.n ? b.n : ''; s.querySelector('.i').style.color = b && b.kind === 'hp' ? '#ff6050' : '#6090ff'; });
    [...$('skills').children].forEach((s, i) => { const id = P.bar[i], S = id && skillDef(P.cls, id); s.classList.toggle('sel', i === this.selSkill); if (!S) return; s.classList.toggle('nomana', P.mana < S.mana); s.querySelector('.cd').style.height = (100 * Math.max(0, (P.cds[S.id] || 0) / (S.cd / ((S.type === 'buff' || S.type === 'summon') ? 1 : P.aspd)))) + '%'; });
  }
  area(name, sub) { $('area').innerHTML = `${name}<small>${sub || ''}</small>`; }
  // ---------------------------------------------------------------- panels
  toggle(which, side) { if (this.open[side] === which) return this.close(side); this.open[side] = which; this.render(); }
  close(side) { if (side) { this.open[side] = null; } else this.open = { L: null, R: null }; this.render(); this.untip(); }
  render() {
    for (const side of ['L', 'R']) { const box = $('panel' + side), w = this.open[side]; box.hidden = !w; if (!w) continue; box.innerHTML = ''; const x = el('button', 'close', '×'); x.onclick = () => this.close(side); box.append(x); this[w](box); }
  }
  inv(box) {
    const P = this.g.player; box.append(el('h3', null, '行囊'));
    const eq = el('div', 'equip');
    for (const s of EQ_ORDER) { const it = P.equip[s], c = el('div', 'eq', it ? `<b class="c${it.rarity}">${it.icon}</b>${it.name}` : `${SLOTS[s]}`);
      c.onclick = () => { if (this.socketing != null) { if (it) this.g.socket(this.socketing, { equip: s }); this.socketing = null; this.render(); return; } if (it) { this.g.unequip(s); } }; this.hoverItem(c, it, () => (it ? (this.socketing != null ? '點一下鑲入符文' : '點一下卸下') : '')); eq.append(c); }
    box.append(eq);
    const shown = this.filterBar(box, 'inv', P.inv), grid = el('div', 'grid bag');
    for (const i of shown) { const it = P.inv[i], c = el('div', 'cell', it ? `<span class="c${it.rarity}">${it.icon}</span>` : '');
      if (it) { c.prepend(el('div', 'q', '')); c.firstChild.style.background = QBG[it.rarity] || ''; if (this.socketing === i) c.classList.add('sel'); if (this.socketing != null && it.sockets > (it.socketed || []).length) c.classList.add('canSock'); }
      c.onclick = (e) => { if (!it) return;
        if (this.socketing != null && this.open.R !== 'shopPane' && this.open.R !== 'stashPane') { if (i !== this.socketing) this.g.socket(this.socketing, { inv: i }); this.socketing = null; this.render(); return; }
        if (it.rune && this.open.R !== 'shopPane' && this.open.R !== 'stashPane' && !e.shiftKey) { this.socketing = i; this.render(); this.g.say('再點一件有孔的裝備（行囊或身上），把符文鑲進去'); return; } if (this.open.R === 'shopPane') this.g.sell(i); else if (this.open.R === 'stashPane') this.g.toStash(i); else if (e.shiftKey) this.g.dropFromInv(i); else if (it.potion) this.g.beltPotion(i); else this.g.equip(i); };
      c.oncontextmenu = (e) => { e.preventDefault(); if (it && this.open.R === 'shopPane') this.g.sell(i); };
      this.hoverItem(c, it, () => (this.open.R === 'shopPane' ? `點一下賣出：${value(it)} 兩` : this.open.R === 'stashPane' ? '點一下存進倉庫' : it && it.potion ? '點一下放進腰帶' : '點一下裝備．Shift＋點一下丟棄'), true); grid.append(c); }
    box.append(grid); const foot = el('div', 'gold', `行囊 ${P.inv.filter(Boolean).length} / ${P.inv.length}　銀兩 ${P.gold}　`); const so = el('button', 'tg', '整理'); so.onclick = () => this.g.sortInv('inv'); foot.append(so); const ae = el('button', 'tg', '一鍵換裝'); ae.title = '全隊從行囊裡換上更強的裝備'; ae.onclick = () => { const n = this.g.autoEquip(); this.g.say(n ? `換上 ${n} 件` : '身上已經是最好的了'); this.render(); }; foot.append(ae); box.append(foot);
    // the filtered ones all at once: into the storehouse, or sold (never the gold, set or runeword ones)
    const picked = shown.filter((i) => P.inv[i]), act = el('div', 'toggles');
    if (this.open.R === 'stashPane' && picked.length) { const b = el('button', 'tg', `存入篩選出的 ${picked.length} 件`); b.onclick = () => this.g.stashMany(picked); act.append(b); }
    if (this.open.R === 'shopPane') { const sel = picked.filter((i) => P.inv[i].rarity < 3 || P.inv[i].rune); if (sel.length) { const b = el('button', 'tg', `賣出篩選出的 ${sel.length} 件（傳說、套裝、符文之語除外）`); b.onclick = () => { if (confirm(`賣出 ${sel.length} 件？`)) this.g.sellMany(sel); }; act.append(b); } }
    if (act.children.length) box.append(act);
  }
  char(box) {
    const P = this.g.player; box.append(el('h3', null, P.name));
    box.append(el('div', 'row2', `<span>${P.C.name}</span><span>第 ${P.level} 級</span>`));
    box.append(el('div', 'row2', `<span>經驗</span><span>${P.xp} / ${xpFor(P.level)}</span>`));
    box.append(el('div', 'row2', `<span>可分配點數</span><span class="cg">${P.points}</span>`));
    for (const k of ['str', 'dex', 'vit', 'ene']) { const r = el('div', 'stat', `<span>${STAT[k]}</span><span>${P[k]}</span>`); const b = el('button', null, '＋'); b.disabled = !P.points; b.onclick = () => this.g.addStat(k); r.append(b); box.append(r); }
    const [a, b] = P.wdmg, m = 1 + P[P.C.basic.stat] * 0.012 + P.t.dmgPct / 100;
    for (const [k, v] of [['傷害', `${Math.round(a * m)}–${Math.round(b * m)}${P.t.fire ? ` ＋火 ${P.t.fire}` : ''}`], ['防禦', P.def], ['生命', `${Math.ceil(P.life)} / ${P.maxLife}`], ['內力', `${Math.floor(P.mana)} / ${P.maxMana}`],
      ['攻擊速度', `+${P.t.aspd}%`], ['移動速度', `+${P.t.move}%`], ['吸血', `${P.t.leech}%`], ['尋寶', `+${P.t.find}%`]]) box.append(el('div', 'row2', `<span>${k}</span><span>${v}</span>`));
    for (const [k, v] of [['會心', `${Math.round(P.crit)}%`], ['閃避', `${Math.round(P.dodge)}%`], ['格擋', `${Math.round(P.block)}%`], ['減傷', `${Math.round(P.dr)}%`]]) box.append(el('div', 'row2', `<span>${k}</span><span>${v}</span>`));
    const buffs = Object.values(P.buffs); if (buffs.length) box.append(el('div', 'row2', `<span>運功中</span><span class="cg">${buffs.map((b) => `${b.name} ${Math.ceil(b.t)}秒`).join('、')}</span>`));
    const sp = EFFECTS.filter(([k]) => P.t[k]); if (sp.length) { box.append(el('h4', null, '兵器與護具特性')); const w = el('div', 'props'); for (const [k] of sp) { const r = el('span', 'prop', (STATS[k] || k).replace('{v}', Math.round(P.t[k]))); r.title = EXPLAIN[k]; w.append(r); } box.append(w); }
    box.append(el('h3', null, '江湖')); box.append(el('div', 'row2', `<span>名聲</span><span class="cg">${P.rep}　${title(P.rep)}</span>`)); box.append(el('div', 'row2', `<span>江湖榜</span><span>第 ${this.g.rank()} 名（共 ${HEROES.length + 1} 人）</span>`));
    box.append(el('h4', null, '兵器熟練（每出一招就長進，沒有上限）'));
    for (const [k, n] of Object.entries(PROF_NAMES)) { const v = (P.prof || {})[k] || 0; box.append(el('div', 'row2', `<span>${n}　${profTier(v)}</span><span>${v.toLocaleString()}　<b class="cg">傷害 +${profBonus(v)}%</b></span>`)); }
    box.append(el('h3', null, '武學')); box.append(el('div', 'row2', `<span>${P.C.name}．掌門 ${P.C.leader}</span><span>可用武學點數 <b class="cg">${P.spoints}</b></span>`));
    const tb = el('button', 'btn', '打開武學樹（K）'); tb.onclick = () => { this.open.R = 'tree'; this.render(); }; box.append(tb);
    const lb = el('button', 'btn', '紙娃娃・外觀（V）'); lb.onclick = () => { this.open.L = 'look'; this.render(); }; box.append(lb);
  }
  // ---------------------------------------------------------------- 紙娃娃: the hero's own look, changed as you watch
  // ---------------------------------------------------------------- 聲音: the music's and the sounds' volumes, each on or off, what is playing
  sound(box) {
    const s = this.g.sfx; box.append(el('h3', null, '聲音與配樂'));
    const row = (label, val, on, set, flip) => { const r = el('div', 'slider vol', `<span>${label}</span>`), inp = el('input'), num = el('b', 'cg', Math.round(val * 100) + '');
      Object.assign(inp, { type: 'range', min: 0, max: 100, step: 1, value: Math.round(val * 100) }); inp.oninput = () => { set(+inp.value / 100); num.textContent = inp.value; };
      const t = el('button', 'tg' + (on ? ' on' : ''), on ? '開' : '關'); t.onclick = () => { flip(); this.render(); }; r.append(inp, num, t); box.append(r); };
    row('配樂', s.musicVol, s.musicOn && s.on, (v) => s.setVolume('music', v), () => { if (!s.on) s.toggle(); else s.toggleMusic(); });
    row('音效', s.sfxVol, s.on, (v) => { s.setVolume('sfx', v); s.hit('jian'); }, () => s.toggle());
    box.append(el('div', 'hint', `正在播放：${s.nowPlaying || '（點一下畫面開始播放）'}`));
    box.append(el('h4', null, '曲目'));
    box.append(el('div', 'hint', '大地圖：江湖行、山水、俠客行（輪流）．城鎮：市井、茶樓．戰鬥：刀光劍影、風雲．山洞與古墓：幽冥．首領、傳說魔物、高手：決戰．盤古巨魔：盤古。<br>M 開關全部聲音，N 開關配樂，U 打開這裡。'));
  }
  look(box) {
    const g = this.g, P = g.player, old = P.look || {};
    const L = (P.look = { ...LOOK_DEFAULT, ...old, shape: { ...(old.shape || {}) }, gear: { ...(old.gear || {}) } });
    box.append(el('h3', null, '紙娃娃・外觀'));
    const redo = async () => { await P.dress(); g.save(); this.render(); };
    const btns = (title, opts, cur, set) => { box.append(el('h4', null, title)); const r = el('div', 'toggles');
      for (const [v, t] of opts) { const b = el('button', 'tg' + (v === cur ? ' on' : ''), t); b.onclick = () => { set(v); redo(); }; r.append(b); } box.append(r); };
    const top = el('div', 'toggles'), dice = el('button', 'tg', '🎲 隨機'), reset = el('button', 'tg', '還原');
    dice.onclick = () => { const r = randomLook(P.sex); P.hair = r.hair; P.skin = r.skin; delete r.hair; delete r.skin; P.look = r; redo(); };
    reset.onclick = () => { P.look = structuredClone(LOOK_DEFAULT); redo(); }; top.append(dice, reset); box.append(top);
    box.append(el('h4', null, '身形與臉'));
    for (const [k, name, lo, hi] of LOOK_SHAPE) { const r = el('div', 'slider', `<span>${name}</span>`), inp = el('input'); Object.assign(inp, { type: 'range', min: lo, max: hi, step: 0.01, value: L.shape[k] ?? (k === 'hunch' ? 0 : 1) });
      inp.oninput = () => { L.shape[k] = +inp.value; P.ch.shape[k] = +inp.value; }; inp.onchange = () => g.save(); r.append(inp); box.append(r); }
    btns('髮型', LOOK_HAIR[P.sex], P.hair ?? null, (v) => (P.hair = v));
    btns('髮色', LOOK_HC, L.hc, (v) => (L.hc = v));
    if (P.sex !== 'female') btns('鬍子', LOOK_BEARD, L.beard, (v) => (L.beard = v));
    box.append(el('h4', null, '膚色')); const sk = el('div', 'toggles');
    for (const c of LOOK_SKINS) { const b = el('button', 'tg swatch' + (P.skin === c ? ' on' : '')); b.style.background = c; b.onclick = () => { P.skin = c; redo(); }; sk.append(b); } box.append(sk);
    for (const [k, title, opts] of LOOK_GEAR) { if (k === 'pin' && P.sex !== 'female') continue; btns(title, opts, L.gear[k] ?? null, (v) => (L.gear[k] = v)); }
    const r = el('div', 'slider', '<span>飾品顏色</span>'), hue = el('input'); Object.assign(hue, { type: 'range', min: 0, max: 1, step: 0.01, value: L.hue }); hue.style.background = 'linear-gradient(90deg,#f33,#ff3,#3f3,#3ff,#33f,#f3f,#f33)';
    hue.onchange = () => { L.hue = +hue.value; redo(); }; r.append(hue); box.append(r);
    box.append(el('p', 'row2', '<span>穿上的裝備會蓋在外觀上（戴了帽子就看不到頭飾與髮簪）。開著這個面板時，鏡頭會拉近你的角色。</span>'));
  }
  // ---------------------------------------------------------------- 江湖: the map of China, the 江湖榜, the sects
  jianghu(box) {
    const g = this.g, P = g.player, tab = this.jhTab || 'rank'; box.append(el('h3', null, '江湖'));
    const tabs = el('div', 'toggles'); for (const [k, t] of [['rank', '江湖榜'], ['sects', '門派'], ['news', '江湖傳聞'], ['lore', '符文之語與套裝']]) { const b = el('button', 'tg' + (k === tab ? ' on' : ''), t); b.onclick = () => { this.jhTab = k; this.render(); }; tabs.append(b); } box.append(tabs);
    if (tab === 'rank') {
      const joined = HEROES.filter((h) => g.jh.heroes[h.i].joined);
      const list = HEROES.filter((h) => !g.jh.heroes[h.i].joined).map((h) => ({ name: heroName(h), sect: h.sect ? SECTS[h.sect].name : '散人', lv: g.jh.heroes[h.i].lv, rep: g.jh.heroes[h.i].rep, down: g.jh.heroes[h.i].down > Date.now() }));
      const ME = g.leader; list.push({ name: ME.name, sect: ME.C.name, lv: ME.level, rep: ME.rep, me: true }); list.sort((a, b) => b.rep - a.rep);   // (the board's "you" is the party's leader)
      box.append(el('div', 'row2', `<span>你的名聲 <b class="cg">${ME.rep}</b>（${title(ME.rep)}）</span><span>第 ${g.rank()} 名（共 ${list.length} 人）</span>`));
      if (joined.length) box.append(el('div', 'row2', `<span>已加入你的隊伍（不再上榜）</span><span class="cg">${joined.map(heroName).join('、')}</span>`));
      const t = el('div', 'ranks'); list.forEach((r, k) => t.append(el('div', 'rk' + (r.me ? ' me' : ''), `<span>${k + 1}</span><span>${r.name}${r.down ? '<i>（負傷）</i>' : ''}</span><span>${r.sect}</span><span>${r.lv} 級</span><span>${r.rep}</span>`))); box.append(t);
      setTimeout(() => { const me = t.querySelector('.me'); if (me) me.scrollIntoView({ block: 'center' }); }, 0);
    } else if (tab === 'sects') {
      for (const [rank, head] of [['major', '十六大派'], ['minor', '八小派']]) { box.append(el('h4', null, head));
        for (const S of Object.values(SECTS).filter((x) => x.rank === rank)) box.append(el('div', 'row2', `<span>${S.name}　<i>${S.art}</i></span><span>${REGIONS[S.region].name}．掌門 ${S.leader}</span>`)); }
      box.append(el('h4', null, '各地小門小派'));
      for (const [id, R] of Object.entries(REGIONS)) box.append(el('div', 'row2', `<span>${R.name}</span><span>${smallSchools(id).map((x) => x.name).join('、')}</span>`));
    } else if (tab === 'lore') {
      box.append(el('h4', null, '符文之語（白色有孔裝備，孔數剛好，依序鑲入）'));
      for (const W of RUNEWORDS) box.append(el('div', 'row2', `<span class="c5">${W.name}</span><span>${W.runes.join(' + ')}（${W.slots.map((x) => SLOTS[x]).join('、')}・${W.runes.length} 孔）</span>`));
      box.append(el('h4', null, '套裝'));
      for (const S of Object.values(SETS)) box.append(el('div', 'row2', `<span class="c4">${S.name}</span><span>${S.pieces.map((x) => x[1]).join('、')}</span>`));
    } else {
      box.append(el('p', 'row2', '<span>江湖上一百零八位有名的高手，也在各地闖蕩、累積名聲。在野外遇到他們（紅色光環），打贏了可以奪下他們一部分的名聲。</span>'));
      for (const t of g.jh.log.slice(0, 30)) box.append(el('div', 'row2', `<span>${t}</span>`));
    }
  }
  // ---------------------------------------------------------------- a place on the world map: what is there, and what to do
  node(box) {
    const g = this.g, P = g.leader, id = g.map.sel || P.node, N = NODES[id], here = id === P.node && !g.trip, now = Date.now();
    box.append(el('h3', null, N.name)); box.append(el('div', 'row2', `<span>${KIND_NAME[N.kind]}・${REGIONS[N.region].name}</span><span>等級 ${N.level}</span>`));
    const btn = (t, fn, on = true) => { const b = el('button', 'btn wide', t); b.disabled = !on; b.onclick = fn; box.append(b); return b; };
    if (!here) { const r = route(P.node, id, (n) => P.visited.includes(n)); btn(r ? `前往（${r.length - 1} 段路）` : '到不了：先走到它旁邊的地方', () => g.travel(id), !!r && !g.trip); }
    else if (N.kind !== 'town') { btn('開戰（Enter）', () => g.enterNode());
      if (g.giant && !g.giant.dead && g.giant.node === id) btn(`挑戰盤古巨魔（${g.giant.level} 級・剩 ${g.giant.hp.toLocaleString()} / ${g.giant.maxHp.toLocaleString()}）`, () => g.enterNode(id, { giant: true }));
      for (const l of legendsAt(id)) if (!(g.lg.down[l.i] > now)) btn(`挑戰傳說魔物「${g.lg.seen[l.i] ? l.name : '？？？'}」（${l.level} 級）`, () => g.enterNode(id, { legend: l.i }));
      for (const h of HEROES.filter((h) => g.jh.heroes[h.i].node === id && g.jh.heroes[h.i].down < now && !g.jh.heroes[h.i].joined).slice(0, 3)) btn(`挑戰 ${heroName(h)}（${g.jh.heroes[h.i].lv} 級）`, () => g.enterNode(id, { hero: h.i })); }
    if (N.kind === 'town') { box.append(el('h4', null, '城中'));
      if (here) { btn('雜貨鋪（藥、回城符）', () => g.useNpc({ role: 'shop', name: N.name + '雜貨鋪' })); btn('鐵匠（兵器、護具）', () => g.useNpc({ role: 'smith', name: N.name + '鐵匠鋪' })); btn('倉庫', () => g.useNpc({ role: 'stash' })); btn('酒館（招募同伴）', () => g.useNpc({ role: 'tavern' })); }
      else box.append(el('p', 'row2', '<span>到了城裡才能買賣、存東西。</span>'));
      if (N.sects.length) box.append(el('div', 'row2', `<span>門派</span><span>${N.sects.map((s) => SECTS[s].name).join('、')}</span>`)); }
    if (N.kind === 'sect') { const S = SECTS[N.sect]; box.append(el('div', 'row2', `<span>${S.rank === 'major' ? '十六大派' : '八小派'}</span><span>掌門 ${S.leader}</span>`)); box.append(el('div', 'row2', `<span>武功</span><span>${S.art}</span>`));
      box.append(el('p', 'row2', `<span>在這裡開戰，是跟${S.name}的弟子、長老切磋，有時掌門${S.leader}也會出手。</span>`)); }
    if (N.kind === 'wild') { const gs = smallSchools(N.region); box.append(el('div', 'row2', `<span>小門派</span><span>${gs[N.gang % gs.length].name}</span>`)); }
    if (g.giant && g.giant.node === id) { const G = g.giant; box.append(el('h4', null, '盤古巨魔')); box.append(el('div', 'row2', G.dead ? `<span>已被磨死</span><span>${Math.ceil((G.next - now) / 60000)} 分後別處再現</span>` : `<span>${G.level} 級・生命不會恢復</span><span class="cg">${G.hp.toLocaleString()} / ${G.maxHp.toLocaleString()}</span>`));
      if (!G.dead) { const bar = el('div', 'gbar'); bar.innerHTML = `<s style="width:${(G.hp / G.maxHp) * 100}%"></s>`; box.append(bar); } }
    const L = legendsAt(id); if (L.length) { box.append(el('h4', null, '傳說魔物'));
      for (const l of L) box.append(el('div', 'row2', `<span style="color:${l.tint}">${g.lg.seen[l.i] ? l.name : '？？？'}</span><span>${g.lg.down[l.i] > now ? `已擊退（${Math.ceil((g.lg.down[l.i] - now) / 60000)} 分後再現）` : `等級 ${l.level}`}${g.lg.kills[l.i] ? `・擊敗 ${g.lg.kills[l.i]} 次` : ''}</span>`)); }
    const hs = HEROES.filter((h) => g.jh.heroes[h.i].node === id && g.jh.heroes[h.i].down < now && !g.jh.heroes[h.i].joined); if (hs.length) { box.append(el('h4', null, '在此的高手'));
      for (const h of hs) box.append(el('div', 'row2', `<span>${heroName(h)}</span><span>${h.sect ? SECTS[h.sect].name : '散人'}・${g.jh.heroes[h.i].lv} 級</span>`)); }
    box.append(el('p', 'row2', '<span>大地圖：拖曳移動、滾輪縮放、雙擊地點前往，到了按 Enter 開戰。紅點：傳說魔物．藍點：高手．P：隊伍．B：傳說魔物圖鑑．J：江湖榜．Z：自動練功。</span>'));
  }
  // ---------------------------------------------------------------- filters for the pack and the storehouse
  // a bar of filters (kind, rarity, sockets, words); returns the slots to show: every slot when nothing is filtered (the
  // pack keeps its empty cells), else just the matching things
  filterBar(box, key, arr, compact = false) {
    const F = (this.filters = this.filters || {})[key] = (this.filters[key] || { cat: 'all', r: -1, sock: false, q: '' });
    const bar = el('div', 'fbar'), set = (k, v) => { F[k] = v; this.render(); };
    const chips = (list, k) => { const w = el('div', 'chips'); for (const [v, t] of list) { const b = el('button', 'chip' + (F[k] === v ? ' on' : ''), t); b.onclick = () => set(k, v); w.append(b); } return w; };
    bar.append(chips([['all', '全部'], ['weapon', '兵器'], ['armor', '護具'], ['jewel', '飾品'], ['rune', '符文'], ['potion', '藥品']], 'cat'));
    const rw = chips([[-1, '各色'], [0, '白'], [1, '藍'], [2, '黃'], [3, '傳說'], [4, '套裝'], [5, '符文之語']], 'r'); [...rw.children].forEach((b, k) => k && b.classList.add('c' + (k - 1))); bar.append(rw);
    const sk = el('button', 'chip' + (F.sock ? ' on' : ''), '有孔'); sk.onclick = () => set('sock', !F.sock); rw.append(sk);
    const q = el('input', 'fsearch'); q.placeholder = '搜尋名稱或詞綴（如：流血、劍）'; q.value = F.q;
    q.oninput = () => { F.q = q.value; clearTimeout(this.fqT); this.fqT = setTimeout(() => { this.render(); const s2 = document.querySelector(`.fsearch[data-k="${key}"]`); if (s2) { s2.focus(); s2.setSelectionRange(s2.value.length, s2.value.length); } }, 250); };
    q.dataset.k = key; bar.append(q); box.append(bar);
    const ARMOR = ['body', 'head', 'acc', 'arms', 'legs', 'feet'];
    const text = (it) => it.name + (it.sub || '') + Object.entries(it.mods || {}).map(([k, v]) => (STATS[k] || k).replace('{v}', v)).join('');
    const ok = (it) => (F.cat === 'all' || (F.cat === 'weapon' && it.slot === 'weapon') || (F.cat === 'armor' && ARMOR.includes(it.slot)) || (F.cat === 'jewel' && (it.slot === 'amulet' || it.slot === 'ring')) || (F.cat === 'rune' && it.rune) || (F.cat === 'potion' && it.potion))
      && (F.r < 0 || it.rarity === F.r) && (!F.sock || (it.sockets && (it.socketed || []).length < it.sockets)) && (!F.q.trim() || text(it).includes(F.q.trim()));
    const plain = F.cat === 'all' && F.r < 0 && !F.sock && !F.q.trim(), idx = [];
    arr.forEach((it, i) => { if (plain ? !compact || it : it && ok(it)) idx.push(i); });
    if (!plain) bar.append(el('span', 'fcount', `符合 ${idx.length} 件`));
    return idx;
  }
  // ---------------------------------------------------------------- the belt's little menu
  beltMenu(i, at) {
    const g = this.g, b = g.leader.belt[i]; let m = $('beltmenu'); if (m) m.remove(); if (!b || !b.n) { g.say('這格是空的'); return; }
    m = el('div'); m.id = 'beltmenu'; const r = at.getBoundingClientRect(); m.style.left = r.left + 'px'; m.style.bottom = innerHeight - r.top + 6 + 'px';
    const name = { hp: '金創藥', mp: '回氣丹', tp: '回城符' }[b.kind] || b.kind; m.append(el('div', 'ty', `${name} × ${b.n}`));
    for (const [t, fn] of [['取下一瓶', () => g.beltTake(i, false)], ['全部取下', () => g.beltTake(i, true)], [`賣出一瓶（${POTIONS[b.kind].value} 兩）`, () => g.beltSell(i, false)], ['全部賣出', () => g.beltSell(i, true)]]) {
      const x = el('button', 'tg', t); x.onclick = () => { fn(); m.remove(); }; m.append(x); }
    document.body.append(m);
  }
  // ---------------------------------------------------------------- 說明 (H)
  help(box) {
    const tab = this.helpTab || 'basic'; box.append(el('h3', null, '說明'));
    const tabs = el('div', 'toggles'); for (const [k, t] of [['basic', '操作'], ['world', '大地圖'], ['battle', '戰鬥'], ['props', '詞綴特性'], ['loot', '寶物'], ['more', '其他']]) { const b = el('button', 'tg' + (k === tab ? ' on' : ''), t); b.onclick = () => { this.helpTab = k; this.render(); }; tabs.append(b); } box.append(tabs);
    const P = (h) => box.append(el('div', 'helptext', h));
    if (tab === 'basic') P(`<b>按鍵</b><br>P 隊伍．I 行囊與裝備．C 屬性．K 武學樹．V 外觀（紙娃娃）．U 聲音與配樂．Y 演武（打鬥動畫，Esc 略過）<br>J 江湖榜．B 傳說魔物圖鑑．G 寶物譜．L 存檔．H 說明．O 自動練功設定．Z 自動練功．Esc 關閉面板
      <br><br><b>隊伍</b><br>最多八人。點隊伍裡的一個人選中他，I、C、K、V 都是對選中的人。行囊、銀兩、腰帶是全隊共用的。
      <br><br><b>腰帶</b><br>腰帶上的藥在戰鬥中可以給自己或身旁的同伴喝。點腰帶的格子：取下放回行囊，或在城鎮賣掉。`);
    if (tab === 'world') P(`<b>移動</b><br>拖曳看地圖、滾輪縮放。雙擊地點：走過去（只能走到去過的地方旁邊）。
      <br><br><b>練功</b><br>到了按 Enter 或點「開戰」，每次都是新的戰場，敵人依地點而定。城鎮不能開戰，但有雜貨鋪、鐵匠、倉庫、酒館。
      <br><br><b>地圖標記</b><br>紅點：傳說魔物．藍點：高手．大「巨」字：盤古巨魔（它的傷不會好，可以一次次去磨）。
      <br><br><b>自動練功</b><br>在地點上按 Z：自動開戰、自動戰鬥，打贏幾次後往新地點推進，背包滿或沒藥時自己回城補給。`);
    if (tab === 'battle') P(`<b>回合</b><br>依速度輪流行動（上方是接下來的順序）。輪到你時：移動一次、行動一次（攻擊、武學、喝藥），或待機（待機較快輪到下一回）。右鍵返回。
      <br><br><b>位置</b><br>側面攻擊傷害 +15%，背後 +35% 且更容易打中；站得比對方高，傷害也更高（每一層 +8%）。
      <br><br><b>狀態</b><br>遲緩：較慢輪到．定身／麻痺／冰凍：失去一回合．灼燒、中毒、流血：每回合扣血．虛弱：造成傷害 −25%．詛咒：受到傷害 +20%．封穴：不能用武學。
      <br><br><b>自動戰鬥</b><br>按 A 讓 AI 接手我方，S 切換速度，[ ] 轉視角，滾輪縮放。
      <br><br><b>敵人的裝備</b><br>敵人也穿戴裝備，裝備會影響他們的屬性與特性。選中敵人可以看到他身上有什麼；打倒時有機率掉落，也可以用偷的。
      <br><br><b>偷取</b><br>幽冥教與馭妖宗會「妙手空空」：偷身旁敵人的銀兩，或直接偷下一件裝備（身法越高越容易）。帶「偷取機率」詞綴的兵器，打中時也會偷。偷到的東西就算戰敗也留著。`);
    if (tab === 'props') { P('<b>兵器與護具的特性詞綴</b>（出現在藍色、黃色、傳說、套裝、符文之語上）'); const t = el('div', 'helplist'); for (const [k, , , slots, r, label] of EFFECTS) t.append(el('div', 'row2', `<span class="c1">${label.replace('{v}', r[0] + '–' + r[1])}</span><span>${EXPLAIN[k]}</span>`)); box.append(t);
      P('<br><b>基本屬性</b>'); const u = el('div', 'helplist'); for (const k of ['dmgPct', 'crit', 'dodge', 'block', 'def', 'leech', 'allSkills', 'find']) u.append(el('div', 'row2', `<span>${(STATS[k] || k).replace('{v}', 'N')}</span><span>${EXPLAIN[k] || ''}</span>`)); box.append(u); }
    if (tab === 'loot') P(`<b>稀有度</b><br><span class="c0">白色</span>：普通，常有鑲孔．<span class="c1">藍色</span>：1–2 個詞綴．<span class="c2">黃色</span>：3–5 個詞綴．<span class="c3">金色</span>：傳說，固定詞綴．<span class="c4">綠色</span>：套裝，穿越多件加成越多．<span class="c5">符文之語</span>：白色有孔裝備依序鑲入對的符文鑄成．<span class="c6">橘色</span>：符文。
      <br><br><b>符文</b><br>點行囊裡的符文，再點有空孔的裝備就鑲進去。同一顆符文鑲在兵器與護具上效果不同。等級不夠不能鑲。
      <br><br><b>符文之語</b><br>只能用白色（普通）裝備，孔數要剛好等於符文數，依順序鑲入。所有配方都在寶物譜（G）裡。
      <br><br><b>寶物譜</b><br>G：所有傳說、套裝、符文之語的清單，可以搜尋；拿到過的會標出來。`);
    if (tab === 'battle') P(`<b>招式與音效</b><br>拳腳與太極的動作取自真人動作捕捉。施展武學時招式名會以書法寫出，絕招鏡頭會拉近並慢動作。按 <b>M</b> 開關全部聲音，<b>N</b> 只開關配樂。配樂是為本遊戲作的武俠曲：大地圖〈江湖行〉、城鎮〈市井〉、戰鬥〈刀光劍影〉、首領與傳說魔物〈決戰〉。`);
    if (tab === 'more') P(`<b>自動換裝</b><br>自動練功時，撿到更強的裝備會替全隊自動換上（可在自動設定裡關掉）。行囊下方的「一鍵換裝」也能隨時使用。`);
    if (tab === 'more') P(`<b>名聲與江湖榜</b><br>擊敗首領、高手、傳說魔物、到新地點都會增加名聲。江湖榜上有一百零八位高手和你競爭；打敗的高手有時會加入你的隊伍。
      <br><br><b>傳說魔物</b><br>一百零八種，各有巢穴（地圖紅點）、屬性與大招，打倒後五分鐘再現，必定掉好東西，第一次打倒必掉它的專屬傳說。
      <br><br><b>盤古巨魔</b><br>血量極多而且不會恢復，造成的傷害會保留到下一次；打輸也不扣銀兩。磨死它有大量寶物，之後更強的會在別處出現。
      <br><br><b>兵器熟練</b><br>每出一招，那種兵器的熟練度就提高，沒有上限；傷害加成是熟練度的平方根（％）。
      <br><br><b>存檔</b><br>六個存檔欄位，遊戲會隨時自動存到目前的欄位；L 可以存到別格或讀取別格。`);
  }
  // ---------------------------------------------------------------- 寶物譜 (G): every unique, set and runeword, searchable; what has been had
  codex(box) {
    const g = this.g, C = g.codex, tab = this.codexTab || 'u', q = (this.codexQ || '').trim(); box.append(el('h3', null, '寶物譜'));
    const nU = UNIQUES.length, hU = UNIQUES.filter((u) => C.u[u.name]).length, nS = Object.keys(SETS).length, hS = Object.keys(C.s).length, nR = RUNEWORDS.length, hR = RUNEWORDS.filter((w) => C.r[w.name]).length;
    const tabs = el('div', 'toggles'); for (const [k, t] of [['u', `傳說 ${hU}/${nU}`], ['s', `套裝 ${hS}/${nS}`], ['r', `符文之語 ${hR}/${nR}`]]) { const b = el('button', 'tg' + (k === tab ? ' on' : ''), t); b.onclick = () => { this.codexTab = k; this.render(); }; tabs.append(b); } box.append(tabs);
    const search = el('input', 'search'); search.placeholder = '搜尋名稱或效果（例如：流血、劍、偷取）'; search.value = q; search.oninput = () => { this.codexQ = search.value; clearTimeout(this.cqT); this.cqT = setTimeout(() => { this.render(); const s2 = document.querySelector('#panelR .search'); if (s2) { s2.focus(); s2.setSelectionRange(s2.value.length, s2.value.length); } }, 250); }; box.append(search);
    const line = (m) => Object.entries(m).map(([k, v]) => (STATS[k] || k).replace('{v}', v)).join('，');
    const ok = (text) => !q || text.includes(q);
    const list = el('div', 'codex');
    if (tab === 'u') for (const u of UNIQUES) { const B = BASES[u.base], t = `${u.name} ${B.name} ${line(u.mods)}`; if (!ok(t)) continue;
      list.append(el('div', 'cx' + (C.u[u.name] ? ' got' : ''), `<b class="c3">${u.name}</b><i>${B.name}・${SLOTS[B.slot]}・${B.lvl} 級${u.legend != null ? '・傳說魔物專屬' : ''}${u.theme ? '・' + THEME_NAME[u.theme] : ''}</i><span>${line(u.mods)}</span>`)); }
    if (tab === 's') for (const [id, S] of Object.entries(SETS)) { const t = `${S.name} ${S.pieces.map((p) => p[1] + line(p[2])).join(' ')} ${Object.values(S.bonus).map(line).join(' ')}`; if (!ok(t)) continue; const got = C.s[id] || {};
      list.append(el('div', 'cx' + (Object.keys(got).length ? ' got' : ''), `<b class="c4">${S.name}套裝</b><i>${S.pieces.length} 件</i><span>${S.pieces.map((p, k) => `<em class="${got[k] ? 'c4' : 'dim'}">${p[1]}</em>（${BASES[p[0]].name}：${line(p[2])}）`).join('<br>')}</span><span class="bonus">${Object.entries(S.bonus).map(([n, m]) => `${n} 件：${line(m)}`).join('<br>')}</span>`)); }
    if (tab === 'r') for (const W of RUNEWORDS) { const t = `${W.name} ${W.runes.join('')} ${line(W.mods)} ${W.slots.map((x) => SLOTS[x]).join('')}`; if (!ok(t)) continue;
      list.append(el('div', 'cx' + (C.r[W.name] ? ' got' : ''), `<b class="c5">${W.name}</b><i>${W.slots.map((x) => SLOTS[x]).join('、')}・白色 ${W.runes.length} 孔：${W.runes.map((r) => `<em class="c6">${r}</em>`).join(' + ')}</i><span>${line(W.mods)}</span>`)); }
    if (!list.children.length) list.append(el('p', 'dim', '找不到。'));
    box.append(list); box.append(el('p', 'row2', '<span>亮起來的是你拿到過的。符文之語：白色裝備、孔數剛好、依序鑲入。</span>'));
  }
  // ---------------------------------------------------------------- save slots (L)
  saves(box) {
    const g = this.g; box.append(el('h3', null, '存檔'));
    g.slots().forEach((s, i) => { const r = el('div', 'member' + (i === g.slot ? ' on' : ''), `<b>存檔 ${i + 1}${i === g.slot ? '（目前）' : ''}</b><span>${s ? slotLine(s, i, true) : '空'}</span>`);
      const row = el('div', 'toggles');
      const sv = el('button', 'tg', '存到這裡'); sv.onclick = () => { if (s && i !== g.slot && !confirm(`覆蓋存檔 ${i + 1}（${(s.meta || s.party[0]).name}）？`)) return; g.saveTo(i); }; row.append(sv);
      if (s && i !== g.slot) { const ld = el('button', 'tg', '讀取'); ld.onclick = () => { if (confirm(`讀取存檔 ${i + 1}？目前的進度會先自動存好。`)) { g.save(); g.loadSlot(i); } }; row.append(ld); }
      r.append(row); box.append(r); });
    box.append(el('p', 'row2', '<span>遊戲會隨時自動存到目前的存檔。換一格存，就從那格繼續自動存。</span>'));
  }
  // ---------------------------------------------------------------- the party: who is in it; choose one to dress, equip and train
  party(box) {
    const g = this.g; box.append(el('h3', null, `隊伍（${g.party.length} / 8）`));
    for (const P of g.party) { P.recalc(); const r = el('div', 'member' + (P === g.player ? ' on' : ''), `<b>${P.name}</b><span>${P.C.name}・${P.level} 級${P === g.leader ? '・隊長' : ''}</span><span>生命 ${P.maxLife}　內力 ${P.maxMana}　${P.wdmg ? `攻 ${P.wdmg[0]}–${P.wdmg[1]}` : ''}　防 ${P.def}</span>${P.points || P.spoints ? `<span class="cg">可分配：屬性 ${P.points}　武學 ${P.spoints}</span>` : ''}`);
      r.onclick = () => g.select(P); box.append(r);
      if (P !== g.leader && P === g.player) { const b = el('button', 'btn', `讓 ${P.name} 離隊`); b.onclick = () => { if (confirm(`讓 ${P.name} 離開隊伍？身上的裝備會放回行囊。`)) g.leave(P); }; box.append(b); } }
    box.append(el('p', 'row2', '<span>點一位同伴選中他，再用 I（裝備）、C（屬性）、K（武學）、V（外觀）調整。行囊、銀兩、腰帶裡的藥是全隊共用的。打敗的高手有時願意追隨你，城鎮的酒館可以雇人。</span>'));
  }
  tavern(box) {
    const g = this.g; box.append(el('h3', null, '酒館'));
    if (!g.tavern || !g.tavern.length) box.append(el('p', 'row2', '<span>今天沒有人想找事做。</span>'));
    (g.tavern || []).forEach((s, i) => { const C = CLASSES[s.cls], c = g.hireCost(s); const r = el('div', 'member', `<b>${s.name}</b><span>${C.name}・${s.level} 級・${s.sex === 'female' ? '女' : '男'}</span><span>${Object.keys(s.skills).map((id) => skillDef(s.cls, id).name).join('、')}</span>`);
      const b = el('button', 'btn', `雇用（${c} 兩）`); b.disabled = g.leader.gold < c || g.party.length >= 8; b.onclick = () => g.hire(i); r.append(b); box.append(r); });
    box.append(el('div', 'row2', `<span>銀兩</span><span class="cg">${g.leader.gold} 兩</span>`));
  }
  result(html, autoMs = 0) {
    return new Promise((done) => { let d = $('result'); if (!d) { d = el('div'); d.id = 'result'; document.getElementById('ui').append(d); }
      d.innerHTML = `<div class="rbox">${html}<button class="btn wide">繼續</button></div>`; d.hidden = false; const fin = () => { d.hidden = true; done(); };
      d.querySelector('button').onclick = fin; if (autoMs) setTimeout(() => !d.hidden && fin(), autoMs); });
  }
  // ---------------------------------------------------------------- the book of the 108 legends
  bestiary(box) {
    const g = this.g, now = Date.now(), seen = LEGENDS.filter((l) => g.lg.seen[l.i]).length, beat = LEGENDS.filter((l) => g.lg.kills[l.i]).length;
    box.append(el('h3', null, '傳說魔物圖鑑')); box.append(el('div', 'row2', `<span>見過 ${seen} / 108</span><span>擊敗 ${beat} / 108</span>`));
    const grid = el('div', 'beasts');
    for (const l of LEGENDS) { const s = g.lg.seen[l.i], k = g.lg.kills[l.i];
      const c = el('div', 'beast' + (k ? ' won' : s ? ' seen' : ''), `<b style="color:${s ? l.tint : '#555'}">${s ? l.name : '？？？'}</b><span>${NODES[l.lair].name}・${l.level} 級</span><span class="c3">${k ? l.unique : ''}</span>`);
      c.title = s ? `${l.name}：${l.element}之力。棲息於${NODES[l.lair].name}${k ? `。已擊敗 ${k} 次` : ''}${g.lg.down[l.i] > now ? '（暫時擊退）' : ''}` : '還沒見過'; c.onclick = () => { g.map.select(l.lair); };
      grid.append(c); }
    box.append(grid);
  }
  // a line of news from the 江湖, at the top left for a while
  news(t) { let n = $('news'); if (!n) { n = el('div'); n.id = 'news'; document.body.append(n); } const d = el('div', null, t); n.prepend(d); while (n.children.length > 4) n.lastChild.remove(); setTimeout(() => d.remove(), 9000); }
  skillTip(S, lv, hint = '') {
    const n = Math.max(1, lv), rows = [`<div class="nm cg">${S.name}　${lv ? `第 ${lv} 重` : '未習得'}</div>`, `<div class="ty">${S.desc}</div>`];
    if (S.type === 'passive') rows.push(`<div class="af">${Object.entries(S.mods).map(([k, v]) => `${{ manaRegen: '內力回復', frostDmg: '寒冰傷害', move: '移動速度%', dodge: '閃避%', fire: '火焰傷害', burnPct: '灼燒%', lifePct: '生命%', defPct: '防禦%', poisonPct: '毒性%', dmgPct: '傷害%', crit: '會心%', thorns: '反傷', block: '格擋%', leech: '吸血%', aspd: '攻速%', regen: '生命回復', mana: '內力', summonPct: '召喚物強度%', summonLeech: '召喚吸血%', summonCount: '召喚數' }[k] || k} +${+(v * n).toFixed(1)}`).join('、')}</div>`);
    else { rows.push(`<div>內力 ${S.mana}　冷卻 ${S.cd} 秒</div>`); if (S.dmg && S.dmg[0]) rows.push(`<div>威力 ${Math.round((S.dmg[0] + S.dmg[1] * (n - 1)) * 100)}%（每重 +${Math.round(S.dmg[1] * 100)}%）</div>`);
      if (S.type === 'buff') rows.push(`<div class="af">持續 ${S.dur} 秒：${Object.entries(S.mods).map(([k, v]) => `${{ def: '防禦', thornsFrost: '凍緩攻擊者', crit: '會心%', dmgPct: '傷害%', aspd: '攻速%', dr: '減傷%', shield: '護體', defPct: '防禦%', summonPct: '召喚物強度%' }[k] || k} ${Array.isArray(v) ? Math.round(v[0] + v[1] * (n - 1)) : v}`).join('、')}</div>`);
      if (S.type === 'summon') rows.push(`<div class="af">召喚 ${Math.floor(S.count[0] + S.count[1] * (n - 1))} 隻，持續 ${S.dur} 秒</div>`);
      if (S.type === 'heal') rows.push(`<div class="af">回復 ${Math.round((S.heal[0] + S.heal[1] * (n - 1)) * 100)}% 生命</div>`); }
    rows.push(`<div class="hint">需要等級 ${S.req}${prereq(this.g.player.cls, S.id) ? `．需要先學「${skillDef(this.g.player.cls, prereq(this.g.player.cls, S.id)).name}」` : ''}${hint ? '<br>' + hint : ''}</div>`);
    return rows.join('');
  }
  tree(box) {
    const g = this.g, P = g.player, C = P.C; box.append(el('h3', null, `${C.name}武學`));
    box.append(el('div', 'row2', `<span>掌門 ${C.leader}</span><span>武學點數 <b class="cg">${P.spoints}</b></span>`));
    const cols = el('div', 'tree');
    for (const br of C.tree) {
      const col = el('div', 'branch', `<div class="bname">${br.name}</div>`);
      for (const S of br.skills) {
        const lv = P.lvl(S.id), pre = prereq(P.cls, S.id), open = P.level >= S.req && (!pre || P.lvl(pre) > 0), can = open && P.spoints > 0 && lv < MAX_SKILL;
        const t = el('div', 'tnode' + (lv ? ' got' : open ? '' : ' locked') + (S.type === 'passive' ? ' pass' : ''), `<div class="ti">${S.icon}</div><div class="tn">${S.name}</div><div class="tl">${lv}/${MAX_SKILL}</div>`);
        if (!open) t.append(el('div', 'treq', `${S.req}級`));
        t.onmouseenter = () => this.tip(this.skillTip(S, lv, can ? '點「＋」學一重' : lv && S.type !== 'passive' ? '點 Q W E R 放上技能欄' : '')); t.onmouseleave = () => this.untip();
        const btns = el('div', 'tbtns');
        if (can) { const b = el('button', 'plus', '＋'); b.onclick = (e) => { e.stopPropagation(); g.addSkill(S.id); this.tip(this.skillTip(S, P.lvl(S.id))); }; btns.append(b); }
        if (lv && S.type !== 'passive') for (let i = 0; i < 4; i++) { const b = el('button', 'key' + (P.bar[i] === S.id ? ' on' : ''), 'QWER'[i]); b.onclick = (e) => { e.stopPropagation(); g.bindSkill(i, S.id); }; btns.append(b); }
        t.append(btns); col.append(t);
      }
      cols.append(col);
    }
    box.append(cols);
    box.append(el('p', 'row2', '<span>每升一級得一點武學點數（每五級兩點）。學了的武學點 Q W E R 放上技能欄；被動武學學了就一直有效。</span>'));
  }
  shopPane(box) {
    const g = this.g, P = g.player, npc = this.shopNpc; box.append(el('h3', null, npc.name));
    const list = el('div', 'grid shoplist'); list.style.gridTemplateColumns = 'repeat(4, 1fr)';
    const goods = npc.role === 'shop' ? ['hp', 'mp', 'tp'].map((k) => ({ it: potion(k), price: POTIONS[k].value })) : g.smithStock.map((it) => ({ it, price: value(it) * 3 }));
    for (const { it, price } of goods) { const c = el('div', 'cell', `<span class="c${it.rarity}">${it.icon}</span><span>${price} 兩</span>`); c.onclick = () => g.buy(it, price, npc.role !== 'shop'); this.hoverItem(c, it, () => `點一下買下：${price} 兩`, false, price); list.append(c); }
    box.append(list);
    box.append(el('p', 'row2', `<span>點行囊裡的東西就能賣掉</span><span class="cg">${P.gold} 兩</span>`));
  }
  talkPane(box) {
    const n = this.talkNpc; box.append(el('h3', null, n.name)); const lines = n.def.lines || ['……'];
    const p = el('p', null, lines[this.talkI % lines.length]); p.style.lineHeight = '2'; p.style.color = '#d8ccb4'; box.append(p);
    const b = el('button', 'btn', '再聊聊'); b.onclick = () => { this.talkI++; this.render(); }; box.append(b);
  }
  stashPane(box) {
    const g = this.g, P = g.player; box.append(el('h3', null, '倉庫'));
    const shown = this.filterBar(box, 'stash', P.stash, true), grid = el('div', 'grid stash bag');   // (the storehouse shows only what is in it)
    for (const j of shown) { const it = P.stash[j], c = el('div', 'cell', `<span class="c${it.rarity}">${it.icon}</span>`);
      c.prepend(el('div', 'q', '')); c.firstChild.style.background = QBG[it.rarity] || ''; c.onclick = () => g.fromStash(j); this.hoverItem(c, it, () => '點一下取回行囊', true); grid.append(c); }
    if (!shown.length) grid.append(el('p', 'dim', '（沒有符合的東西）')); box.append(grid);
    const row = el('div', 'toggles'); if (shown.length) { const b = el('button', 'tg', `取回篩選出的 ${shown.length} 件`); b.onclick = () => g.fetchMany(shown); row.append(b); } const so = el('button', 'tg', '整理倉庫'); so.onclick = () => g.sortInv('stash'); row.append(so); box.append(row);
    const b = el('button', 'btn', '把稀有、傳說、套裝、符文和有孔的裝備全部存入'); b.onclick = () => { const n = g.stashRare(); g.say(`存入 ${n} 件`); }; box.append(b);
    box.append(el('div', 'gold', `倉庫 ${P.stash.filter(Boolean).length} / ${P.stash.length}．點行囊裡的東西就能存進來`));
  }
  stash() { this.open.R = 'stashPane'; this.open.L = 'inv'; this.render(); }
  shop(npc) { this.shopNpc = npc; this.open.R = 'shopPane'; this.open.L = 'inv'; this.render(); }
  talk(npc) { this.talkNpc = npc; this.talkI = 0; this.open.R = 'talkPane'; this.render(); }
  // the auto-play settings: on/off, range, potions, skills, what to pick up, the trip home
  autoPane(box) {
    const A = this.g.auto, S = A.set, P = this.g.player; box.append(el('h3', null, '自動練功'));
    const go = el('button', 'bigbtn' + (A.on ? ' on' : ''), A.on ? '停止自動練功（Z）' : '開始自動練功（Z）'); go.onclick = () => { A.toggle(); this.render(); }; box.append(go);
    const row = (title, opts, cur, set) => { box.append(el('h4', null, title)); const r = el('div', 'toggles'); for (const [v, t] of opts) { const b = el('button', 'tg' + (v === cur ? ' on' : ''), t); b.onclick = () => { set(v); this.g.save(); this.render(); }; r.append(b); } box.append(r); };
    const flags = (title, list) => { box.append(el('h4', null, title)); const r = el('div', 'toggles'); for (const [get, setv, t] of list) { const b = el('button', 'tg' + (get() ? ' on' : ''), t); b.onclick = () => { setv(!get()); this.g.save(); this.render(); }; r.append(b); } box.append(r); };
    row('練功範圍（從開始的地方算起）', [[15, '小'], [28, '中'], [45, '大'], [80, '整張地圖']], S.range, (v) => (S.range = v));
    row('練功方式', [[0, '一直練同一個地點'], [2, '清 2 次就往前推進'], [3, '清 3 次'], [5, '清 5 次']], S.travel ? S.repeat : 0, (v) => { S.travel = v > 0; if (v) S.repeat = v; });
    row('往前推進時，新地點最多高出自己', [[1, '1 級'], [2, '2 級'], [4, '4 級'], [8, '8 級']], S.gap, (v) => (S.gap = v));
    row('生命低於多少喝金創藥', [[30, '30%'], [45, '45%'], [60, '60%'], [75, '75%']], S.hp, (v) => (S.hp = v));
    row('內力低於多少喝回氣丹', [[0, '不喝'], [25, '25%'], [40, '40%'], [60, '60%']], S.mp, (v) => (S.mp = v));
    flags('使用技能欄上的武學', P.bar.map((id, i) => [() => S.skills[i] !== false, (v) => (S.skills[i] = v), `${'QWER'[i]}　${id ? skillDef(P.cls, id).name : '（空）'}`]));
    flags('撿哪些東西', [['gold', '銀兩'], ['potion', '藥品'], ['r0', '白色'], ['r1', '藍色'], ['r2', '黃色'], ['r3', '金色']].map(([k, t]) => [() => S.loot[k], (v) => (S.loot[k] = v), t]));
    flags('裝備', [[() => S.equip, (v) => (S.equip = v), '撿到更好的就自動換上（全隊）']]);
    S.junk = S.junk || { r0: true, r1: false, r2: false };
    flags('撿到就賣（換裝後，不必回城）', [[() => S.junk.r0, (v) => (S.junk.r0 = v), '白色'], [() => S.junk.r1, (v) => (S.junk.r1 = v), '藍色'], [() => S.junk.r2, (v) => (S.junk.r2 = v), '黃色'], [() => S.keepSock, (v) => (S.keepSock = v), '有孔的留著']]);
    flags('回城補給', [[() => S.stash, (v) => (S.stash = v), '黃金裝備存倉庫'], [() => S.sellFull, (v) => (S.sellFull = v), '背包滿了就回城'], [() => S.refill, (v) => (S.refill = v), '紅藥用完就回城'], [() => S.sell.r0, (v) => (S.sell.r0 = v), '賣白色'], [() => S.sell.r1, (v) => (S.sell.r1 = v), '賣藍色'], [() => S.avoidBoss, (v) => (S.avoidBoss = v), '避開首領與高手'], [() => S.advance, (v) => (S.advance = v), '清完往前推進']]);
    box.append(el('p', 'row2', '<span>在大地圖上選一個地點按 Z：自動進去練功，清完就出來再進去；背包滿了或紅藥用完，會自己走到最近的城鎮賣裝、存寶、補藥，再走回來。倒下了也會自己回城再戰。稀有以上、符文和有孔的裝備不會賣。手動點地面就會停止自動。</span>'));
  }
  autoState(on) { document.getElementById('autobtn').classList.toggle('on', on); document.getElementById('autotag').hidden = !on; if (this.open.R === 'autoPane') this.render(); }
  // ---------------------------------------------------------------- tooltips
  hoverItem(elem, it, hint, compare = false, price = null) {
    if (!it) return;
    elem.onmouseenter = () => { const P = this.g.player, worn = compare && !it.potion && !it.rune && P.equip[it.slot]; const here = describe(it, { compare: hint(), price, equip: P.equip });
      this.tip(worn && worn !== it ? `<div class="cmp2"><div>${here}</div><div class="worn"><div class="ty">${P.name}身上的：</div>${describe(worn, { equip: P.equip })}</div></div>` : here); };
    elem.onmouseleave = () => this.untip();
  }
  tip(html) { this.tipEl.innerHTML = html; this.tipEl.hidden = false; this.placeTip(); }
  untip() { this.tipEl.hidden = true; }
  placeTip() { const t = this.tipEl, w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.min(innerWidth - w - 8, Math.max(8, this.mx - w / 2)) + 'px'; t.style.top = Math.max(8, this.my - h - 16) + 'px'; }
  // ---------------------------------------------------------------- things over the world
  num(sx, sy, text, cls) { const d = el('div', 'num ' + (cls || ''), text); d.style.left = sx + 'px'; d.style.top = sy + 'px'; $('nums').append(d); setTimeout(() => d.remove(), 900); }
  // labels: item names on the ground (click to pick up), townsfolk, portals
  label(key, text, cls, onclick) {
    let d = this.labels.get(key); if (!d) { d = el('div', 'label ' + (cls || ''), text); if (onclick) d.onmousedown = (e) => { e.stopPropagation(); e.preventDefault(); onclick(); }; $('labels').append(d); this.labels.set(key, d); }
    return d;
  }
  unlabel(key) { const d = this.labels.get(key); if (d) { d.remove(); this.labels.delete(key); } }
  clearLabels() { for (const d of this.labels.values()) d.remove(); this.labels.clear(); }
  target(e) {
    const t = $('target'); if (!e) { t.hidden = true; return; } t.hidden = false;
    t.querySelector('.tname').innerHTML = `<span class="${e.boss ? 'c3' : e.champion ? 'c1' : 'c0'}">${e.name}</span>`;
    t.querySelector('.tbar b').style.width = (e.npc ? 100 : 100 * Math.max(0, e.life) / e.maxLife) + '%'; t.querySelector('.tbar').hidden = !!e.npc;
    t.querySelector('.taff').textContent = e.affixes && e.affixes.length ? e.affixes.map((k) => this.g.AFFIXES[k].name).join('・') : e.npc ? (e.role === 'shop' ? '買賣藥品與符' : e.role === 'smith' ? '兵器與護具' : '') : '';
  }
  // ---------------------------------------------------------------- the automap (Tab)
  automap() {
    const c = $('automap'), g = this.g, W = g.world.W, H = g.world.H; if (c.hidden) return;
    c.width = innerWidth; c.height = innerHeight; const x = c.getContext('2d'), s = Math.min(innerWidth / W, innerHeight / H) * 0.8, ox = (innerWidth - W * s) / 2, oy = (innerHeight - H * s) / 2;
    const sw = g.world.seen, bl = g.world.block;
    for (let z = 0; z < H; z++) for (let xx = 0; xx < W; xx++) { const i = z * W + xx; if (!sw[i]) continue; x.fillStyle = bl[i] ? 'rgba(140,110,70,.75)' : g.world.roadD[i] < g.world.def.roadWidth ? 'rgba(200,170,110,.3)' : 'rgba(80,60,40,.25)'; x.fillRect(ox + xx * s, oy + z * s, s + 0.5, s + 0.5); }
    const T = g.world.def.town; x.font = '14px serif'; if (T) { x.fillStyle = '#e8c870'; x.fillText(T.sign || '龍門客棧', ox + T.at[0] * s - 24, oy + T.at[1] * s); }
    for (const c of g.world.chests) if (!c.opened && sw[Math.floor(c.z) * W + Math.floor(c.x)]) { x.fillStyle = c.tier === 2 ? '#ffd040' : '#d0a050'; x.fillRect(ox + c.x * s - 3, oy + c.z * s - 3, 6, 6); }
    for (const e of g.world.exits) if (sw[Math.floor(e.z) * W + Math.floor(e.x)]) { x.fillStyle = '#6ab0ff'; x.fillText(e.name, ox + e.x * s - 20, oy + e.z * s); }
    x.fillStyle = '#ff5040'; x.beginPath(); x.arc(ox + g.player.p.x * s, oy + g.player.p.z * s, 4, 0, 7); x.fill();
  }
  // ---------------------------------------------------------------- making a hero
  create(slots, onStart) {
    const box = $('create'); box.innerHTML = ''; let cls = 'jian', sex = 'male', hair = 'Hair_SimpleParted';
    // the save slots: continue one, delete one, or choose an empty one for a new hero
    let target = slots.findIndex((s) => !s); if (target < 0) target = 0;
    const list = el('div', 'slots'); box.append(list);
    const draw = () => { list.innerHTML = ''; slots.forEach((s, i) => {
      const r = el('div', 'slot-row' + (i === target ? ' on' : ''));
      if (s) { const b = el('button', 'cont', slotLine(s, i)); b.onclick = () => onStart(s, i); const x = el('button', 'del', '刪除'); x.onclick = () => { if (confirm(`刪除存檔 ${i + 1}（${(s.meta || s.party[0]).name}）？無法復原。`)) { this.g.deleteSlot(i); slots[i] = null; target = i; draw(); } }; r.append(b, x); }
      else { const b = el('button', 'empty', `存檔 ${i + 1}：空${i === target ? '　← 新角色存在這裡' : ''}`); b.onclick = () => { target = i; draw(); }; r.append(b); }
      list.append(r); }); };
    draw(); box.append(el('p', null, '— 創造新的角色 —'));
    const row = el('div', 'classes');
    for (const [k, C] of Object.entries(CLASSES)) { const d = el('div', 'cls' + (k === cls ? ' on' : ''), `<b>${C.icon}　${C.name}</b><i>掌門 ${C.leader}</i>${C.desc}<br><br>${C.tree.map((t) => t.name).join('・')}`); d.onclick = () => { cls = k; [...row.children].forEach((x) => x.classList.toggle('on', x === d)); }; row.append(d); }
    box.append(row);
    const opts = el('div', 'opts'); for (const [v, t] of [['male', '男'], ['female', '女']]) { const b = el('button', v === sex ? 'on' : '', t); b.onclick = () => { sex = v; hair = v === 'female' ? 'Hair_Buns' : 'Hair_SimpleParted'; [...opts.children].forEach((x) => x.classList.toggle('on', x === b)); }; opts.append(b); }
    box.append(opts);
    const name = el('input'); name.placeholder = '名號'; name.maxLength = 8; name.value = ['無名', '寒江', '孤鴻', '青衫', '燕雲'][Math.floor(Math.random() * 5)]; box.append(name);
    const go = el('button', null, '踏入江湖'); go.onclick = () => { if (slots[target] && !confirm(`存檔 ${target + 1} 已有角色，要覆蓋嗎？`)) return; onStart({ fresh: true, cls, sex, hair, name: name.value.trim() || '無名' }, target); }; box.append(go);
    box.append(el('p', null, '大地圖：雙擊地點前往，到了按 Enter 開戰．拖曳、滾輪看地圖<br>戰場：選指令再點格子；右鍵返回．A 自動戰鬥．S 速度．[ ] 轉視角<br>P 隊伍．I 行囊．C 屬性．K 武學．V 外觀．J 江湖榜．B 傳說魔物圖鑑．Z 自動練功．O 自動設定'));
    box.append(el('p', 'credits', '地圖圖示：Delapouite、Lorc（game-icons.net，CC BY 3.0，重新上色）．地形資料：Mapzen Terrain Tiles（SRTM、GMTED2010、ETOPO1）．河流海岸：Natural Earth．人物模型與動作：Quaternius（CC0）．戰場材質：ambientCG、Poly Haven（CC0）．戰場模型：Kenney、Quaternius（CC0）；石燈籠 "Japanese Stone Lamp" by Flopsi（CC BY 3.0）'));
  }
}
