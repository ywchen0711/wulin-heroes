// 音效: every sound is made on the spot with WebAudio (no sound files): the swish of a blade, the thud of a fist, steel on
// steel, darts whistling, a war drum for the greatest skills, a chime for healing. M turns it off and on (remembered).
export class Sfx {
  constructor() {
    this.on = (() => { try { return localStorage.getItem('wlhero_mute') !== '1'; } catch { return true; } })();
    this.ctx = null; this.last = {};
    const wake = () => this.wake(); addEventListener('pointerdown', wake); addEventListener('keydown', wake);   // (a browser lets sound start only after a click or a key)
  }
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; const c = (this.ctx = new C());
      const comp = c.createDynamicsCompressor(); comp.connect(c.destination); this.out = c.createGain(); this.out.gain.value = 0.55; this.out.connect(comp);
      const n = c.sampleRate, b = (this.noiseBuf = c.createBuffer(1, n, n)), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    } catch { this.ctx = null; }
  }
  toggle() { this.on = !this.on; try { localStorage.setItem('wlhero_mute', this.on ? '0' : '1'); } catch { /* private window */ } return this.on; }
  ok(tag, gap = 0.03) { if (!this.on || !this.ctx || this.ctx.state !== 'running') return false; const t = this.ctx.currentTime; if (tag && t - (this.last[tag] || -1) < gap) return false; if (tag) this.last[tag] = t; return true; }
  env(g, t, vol, attack, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  // filtered noise, its filter swept from f0 to f1
  noise(dur, { type = 'bandpass', f0 = 1000, f1 = f0, q = 1, vol = 0.4, attack = 0.005, at = 0 } = {}) {
    const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    this.env(g, t, vol, attack, dur); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  tone(freq, dur, { type = 'sine', f1 = freq, vol = 0.3, attack = 0.004, at = 0 } = {}) {
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); this.env(g, t, vol, attack, dur); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + 0.05);
  }
  // a blow cutting the air: a blade's is high and quick, a spear's or a sabre's heavier, a fist's short and low
  swish(kind = 'none') {
    if (!this.ok('swish', 0.06)) return;
    if (kind === 'anqi') { this.tone(1700, 0.14, { f1: 2900, vol: 0.06, type: 'triangle' }); this.noise(0.12, { f0: 4000, f1: 6000, q: 4, vol: 0.08 }); return; }
    const heavy = kind === 'dao' || kind === 'qiang' || kind === 'daopai', fist = kind === 'none' || kind === 'fist' || kind === 'beast';
    if (fist) this.noise(0.12, { f0: 350, f1: 1100, q: 1.2, vol: 0.18, attack: 0.02 });
    else this.noise(heavy ? 0.26 : 0.18, { f0: heavy ? 500 : 900, f1: heavy ? 2200 : 4200, q: 2.5, vol: 0.28, attack: 0.03 });
  }
  // a blow landing: a dull thud for fists and claws, a cut for blades; a crit rings out (steel) or cracks (bone)
  hit(kind = 'none', crit = false) {
    if (!this.ok('hit')) return;
    const blade = ['jian', 'dao', 'daopai', 'qiang', 'shan', 'anqi'].includes(kind);
    this.tone(blade ? 120 : 95, crit ? 0.24 : 0.16, { f1: 45, vol: crit ? 0.5 : 0.35 }); this.noise(0.09, { type: 'lowpass', f0: blade ? 3000 : 900, f1: 300, vol: crit ? 0.4 : 0.28 });
    if (blade) this.noise(0.07, { type: 'highpass', f0: 3500, f1: 2000, vol: 0.12 });
    if (crit) blade ? this.clang(0.16) : this.noise(0.05, { type: 'bandpass', f0: 1800, f1: 900, q: 3, vol: 0.3, at: 0.01 });
  }
  clang(vol = 0.2) { if (!this.on || !this.ctx) return; for (const [f, d] of [[1240, 0.55], [1870, 0.42], [2650, 0.33], [3790, 0.22]]) this.tone(f, d, { type: 'triangle', vol: vol * (0.5 + Math.random() * 0.5), attack: 0.002 }); }
  miss() { if (this.ok('miss', 0.08)) this.noise(0.22, { f0: 600, f1: 2400, q: 0.8, vol: 0.12, attack: 0.04 }); }
  // the war drum before a 絕招: two strokes, the second the heavier
  drum() { if (!this.ok('drum', 0.4)) return; for (const [at, v] of [[0, 0.5], [0.2, 0.8]]) { this.tone(150, 0.6, { f1: 52, vol: v, at, attack: 0.003 }); this.noise(0.25, { type: 'lowpass', f0: 700, f1: 120, vol: v * 0.5, at }); } }
  chime(low = false) { if (!this.ok('chime', 0.3)) return; const b = low ? 523 : 784; [1, 1.5, 2].forEach((m, i) => this.tone(b * m, 0.9, { vol: 0.09, at: i * 0.09, attack: 0.01 })); }
  fall() { if (this.ok('fall', 0.1)) { this.tone(80, 0.4, { f1: 38, vol: 0.4 }); this.noise(0.3, { type: 'lowpass', f0: 500, f1: 80, vol: 0.25, at: 0.05 }); } }
}
