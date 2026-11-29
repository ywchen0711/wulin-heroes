// 音效與配樂: nothing synthesised. Sounds are recordings - swords swung and clashing (StarNinjas' and artisticdude's
// CC0 packs), air whooshes, cloth, chainmail, coins, blades drawn, punches and falls (Kenney's CC0 packs) - and the war
// drum, the cymbal and the koto chime played from a sound font's recorded instruments; several takes of each, a little
// higher or lower each time, so no two blows sound alike. The music: wuxia pieces composed for the game and played by
// sampled koto, flute, pan flute, fiddle, harp, strings, choir, brass and timpani (no Japanese instruments) (tools/audio/music3.py):
// 江湖行 on the map, 市井 in towns, 刀光劍影 in battle, 決戰 against the great ones, crossfading, with stings for a win or
// a loss. M turns all sound off and on, N the music alone (both remembered).
const SOUNDS = { blade: ['blade1', 'blade2', 'blade3', 'blade4', 'blade5', 'blade6', 'blade7'], air: ['air1', 'air2', 'air3'], clash: ['clash1', 'clash2', 'clash3', 'clash4', 'clash5', 'clash6'],
  punch: ['punch1', 'punch2', 'punch3', 'punch4'], punchBig: ['punchBig'], fall: ['fall1', 'fall2'], miss: ['cloth1', 'cloth2'], mail: ['mail1'], draw: ['draw1', 'draw2', 'draw3'],
  wardrum: ['wardrum'], gong: ['gong'], chime: ['chime'], shimmer: ['shimmer'], coins: ['coins'], win: ['../music/win'], lose: ['../music/lose'] };
// the pieces, and which may play where (a scene plays its pieces one after another, starting with any of them)
export const TRACKS = { jianghu: '江湖行', shanshui: '山水', xiake: '俠客行', town: '市井', chalou: '茶樓', battle: '刀光劍影', fengyun: '風雲', boss: '決戰', youming: '幽冥', pangu: '盤古' };
const SCENES = { map: ['jianghu', 'shanshui', 'xiake'], town: ['town', 'chalou'], battle: ['battle', 'fengyun'], cave: ['youming'], boss: ['boss'], giant: ['pangu'] };
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

export class Sfx {
  constructor() {
    this.on = store('wlhero_mute') !== '1'; this.musicOn = store('wlhero_music') !== '0'; this.musicVol = +(store('wlhero_mvol') ?? 0.8); this.sfxVol = +(store('wlhero_svol') ?? 0.8); this.ctx = null; this.last = {}; this.bufs = {}; this.want = null; this.cur = null;
    const wake = () => this.wake(); addEventListener('pointerdown', wake); addEventListener('keydown', wake);   // (a browser lets sound start only after a click or a key)
  }
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); if (this.want && !this.cur) this.music(this.want); return; }
    try { const C = window.AudioContext || window.webkitAudioContext; const c = (this.ctx = new C()); const comp = c.createDynamicsCompressor(); comp.connect(c.destination); this.out = c.createGain(); this.out.gain.value = this.sfxVol; this.out.connect(comp); }
    catch { this.ctx = null; return; }
    for (const list of Object.values(SOUNDS)) for (const f of list) this.load(f);
    if (this.want) this.music(this.want);
  }
  load(f) { if (this.bufs[f] !== undefined) return; this.bufs[f] = null;
    fetch('assets/sfx/' + f + '.mp3').then((r) => r.arrayBuffer()).then((a) => this.ctx.decodeAudioData(a)).then((b) => { this.bufs[f] = b; }).catch(() => {}); }
  toggle() { this.on = !this.on; store('wlhero_mute', this.on ? '0' : '1'); this.applyMusic(); return this.on; }
  toggleMusic() { this.musicOn = !this.musicOn; store('wlhero_music', this.musicOn ? '1' : '0'); this.applyMusic(); return this.musicOn; }
  ok(tag, gap = 0.03) { if (!this.on || !this.ctx || this.ctx.state !== 'running') return false; const t = this.ctx.currentTime; if (tag && t - (this.last[tag] || -1) < gap) return false; if (tag) this.last[tag] = t; return true; }
  // one take of a sound, a little higher or lower, at a volume, panned
  play(name, { vol = 1, rate = 1, vary = 0.08, at = 0, pan = 0 } = {}) {
    const list = SOUNDS[name]; if (!list || !this.ctx) return; const b = this.bufs[list[Math.floor(Math.random() * list.length)]]; if (!b) return;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary); g.gain.value = vol;
    let node = g; if (c.createStereoPanner && pan) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; } node.connect(this.out); s.connect(g); s.start(c.currentTime + at);
  }
  // a blow cutting the air: a blade's whoosh, a heavier one for sabres and spears, a short one for fists; darts whistle
  swish(kind = 'none') {
    if (!this.ok('swish', 0.06)) return;
    if (kind === 'anqi') return this.play('air', { vol: 0.35, rate: 1.5 });
    const heavy = kind === 'dao' || kind === 'qiang' || kind === 'daopai', fist = kind === 'none' || kind === 'fist' || kind === 'beast';
    if (fist) this.play('air', { vol: 0.5, rate: kind === 'beast' ? 0.8 : 1 }); else this.play('blade', { vol: 0.55, rate: heavy ? 0.85 : 1 });
  }
  // a blow landing: a blade cuts, a fist or a claw thuds; a crit rings steel or lands heavy
  hit(kind = 'none', crit = false) {
    if (!this.ok('hit')) return;
    const blade = ['jian', 'dao', 'daopai', 'qiang', 'shan', 'anqi'].includes(kind);
    // (one sound a blow: a blade lands as a dull strike, a crit rings out as steel on steel; a fist or a claw thuds)
    if (blade) this.play(crit ? 'clash' : 'punch', { vol: crit ? 0.55 : 0.5, rate: crit ? 1 : 1.15 });
    else this.play(crit ? 'punchBig' : 'punch', { vol: crit ? 0.8 : 0.6, rate: kind === 'beast' ? 0.8 : 1 });
  }
  clang() { if (this.ok('clang', 0.05)) this.play('clash', { vol: 0.55 }); }
  miss() { if (this.ok('miss', 0.08)) this.play('miss', { vol: 0.5, rate: 1.2 }); }
  draw() { if (this.ok('draw', 0.5)) this.play('draw', { vol: 0.45 }); }
  drum() { if (this.ok('drum', 0.4)) { this.play('wardrum', { vol: 0.85, vary: 0.02 }); this.play('gong', { vol: 0.3, at: 0.3, vary: 0 }); } }
  chime(low = false) { if (this.ok('chime', 0.3)) this.play(low ? 'shimmer' : 'chime', { vol: 0.5, rate: low ? 0.8 : 1, vary: 0.02 }); }
  fall() { if (this.ok('fall', 0.1)) this.play('fall', { vol: 0.8 }); }
  coins() { if (this.ok('coins', 0.2)) this.play('coins', { vol: 0.5 }); }
  // ---------------------------------------------------------------- music
  // a scene's music: the same scene keeps playing; a new one crossfades in, from any of its pieces; when a piece ends
  // the next of the scene's follows (a scene of one piece loops it)
  music(scene) {
    this.want = scene; if (!this.ctx) return; if (this.scene === scene && this.cur) return;
    const list = SCENES[scene] || [scene]; this.scene = scene; this.track(list[Math.floor(Math.random() * list.length)]);
  }
  track(name) {
    const a = new Audio('assets/music/' + name + '.mp3'), list = SCENES[this.scene] || [name]; a.volume = 0; a.name = name; a.loop = list.length < 2;
    a.onended = () => { if (this.cur === a) { const i = list.indexOf(name); this.track(list[(i + 1) % list.length]); } };
    const old = this.cur; this.cur = a; this.fade(old, 0, 1.4, () => old && old.pause());
    if (this.on && this.musicOn) { a.play().catch(() => {}); this.fade(a, this.level(name), 1.6); }
    this.onTrack && this.onTrack(name);
  }
  get nowPlaying() { return this.cur ? TRACKS[this.cur.name] : ''; }
  level(name) { return (name === 'battle' || name === 'fengyun' || name === 'boss' || name === 'pangu' ? 0.5 : 0.42) * this.musicVol; }
  // the two volumes (0 to 1), remembered
  setVolume(kind, v) { v = Math.max(0, Math.min(1, v));
    if (kind === 'music') { this.musicVol = v; store('wlhero_mvol', v); if (this.cur && this.on && this.musicOn) { clearInterval(this.cur._f); this.cur.volume = this.level(this.cur.name); } }
    else { this.sfxVol = v; store('wlhero_svol', v); if (this.out) this.out.gain.value = v; } }
  fade(a, to, secs, done) { if (!a) { done && done(); return; } const from = a.volume, t0 = performance.now(); clearInterval(a._f);
    a._f = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / (secs * 1000)); a.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k >= 1) { clearInterval(a._f); done && done(); } }, 50); }
  applyMusic() { const a = this.cur; if (!a) return; if (this.on && this.musicOn) { a.play().catch(() => {}); this.fade(a, this.level(a.name), 0.8); } else this.fade(a, 0, 0.5, () => a.pause()); }
  // a win or a loss: the music dips while the sting plays
  sting(won) { if (!this.ok('sting', 1)) return; const a = this.cur; if (a && this.musicOn) { this.fade(a, 0.08 * this.musicVol, 0.3); setTimeout(() => this.applyMusic(), 4500); } this.play(won ? 'win' : 'lose', { vol: 0.8, vary: 0 }); }
}
