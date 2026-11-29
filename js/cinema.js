// 演武: a duel on the summit, choreographed and shot like a film - two masters in a stone courtyard among bamboo and
// pines, a white-robed swordsman and a black-robed sabre fighter; their blows, parries, flips and greatest skills from
// the game's own moves, effects and sounds; the camera cutting between wide shots, close-ups, over-the-shoulder and low
// orbits, slowing time on the great blows, stopping it for an instant on a clash, shaking on the heavy ones; names of
// the skills brushed on the screen, black bars top and bottom. A timeline of events and shots on "story time": slow
// motion is story time running slow. It plays live (play()), or a frame at a time for recording (step(), capture).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Character } from './rig/rig.js?v=84';
import { dressAny, wear } from './rig/looks.js?v=86';
import { costume } from './rig/hanfu.js?v=58';
import { weaponDef, weaponStyle, build } from './rig/weapons.js?v=85';
import { PROC } from './tactics.js?v=86';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (k) => k * k * (3 - 2 * k);
const lerpV = (a, b, k) => a.clone().lerp(b, k);

export class Cinema {
  constructor(g) { this.g = g; this.group = new THREE.Group(); this.events = []; this.tweens = []; this.shots = []; this.t = 0; this.real = 0; this.speed = 1; this.freeze = 0; this.shake = 0; this.log = []; this.capture = false; this.done = false; }
  // ---------------------------------------------------------------- the stage
  async build() {
    const g = this.g, G = this.group; g.scene.add(G);
    this.bg0 = g.scene.background; this.fog0 = g.scene.fog; g.scene.background = new THREE.Color(0xcfc4ae); g.scene.fog = new THREE.Fog(0xcfc4ae, 16, 46);
    const tl = new THREE.TextureLoader(), stone = tl.load('assets/battle/tex/flagstone.jpg'); stone.wrapS = stone.wrapT = THREE.RepeatWrapping; stone.repeat.set(14, 14); stone.colorSpace = THREE.SRGBColorSpace;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: stone, color: 0xd8d0c0 })); ground.receiveShadow = true; G.add(ground);
    // the courtyard's edge: a low stone wall, the archway behind, lanterns, bamboo and pines beyond
    const wallM = new THREE.MeshLambertMaterial({ color: 0x8a8274 });
    for (const [x, z, w, d] of [[0, -9, 26, 0.5], [-13, 0, 0.5, 18], [13, 0, 0.5, 18]]) { const wl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.7, d), wallM); wl.position.set(x, 0.35, z); wl.castShadow = wl.receiveShadow = true; G.add(wl); }
    const place = (o, x, z, ry = 0, s = 1) => { o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(s); G.add(o); };
    place(this.gate(), 0, -7.6, 0, 1);
    for (const [x, z] of [[-5, -6], [5, -6], [-9, 2], [9, 2]]) place(PROC.lantern().g, x, z, x < 0 ? 0 : Math.PI, 1.1);
    place(PROC.stele().g, -8, -6.5, 0.3, 1); place(PROC.jar().g, 8.5, -6, -0.4, 1);
    try {
      const M = await (await fetch('assets/battle/manifest.json')).json(), L = new GLTFLoader(), load = (k) => new Promise((res) => L.load('assets/battle/' + M.props[k].file, (gl) => res(gl.scene), undefined, () => res(null)));
      const [bamboo, pine, rock] = await Promise.all([load('bamboo'), load('pine_crooked'), load('rock_tall')]);
      const put = (src, x, z, s) => { if (!src) return; const o = src.clone(); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; for (const mt of [m.material].flat()) if ('metalness' in mt) { mt.metalness = 0; mt.roughness = 0.95; } } }); place(o, x, z, Math.random() * 6.28, s); };
      for (let i = 0; i < 16; i++) put(bamboo, -14 + i * 1.9 + Math.sin(i * 3) * 0.6, -11.5 - Math.cos(i * 2) * 1.2, 0.9 + (i % 3) * 0.12);
      for (const [x, z] of [[-15, -4], [15, -3], [-16, 5], [16, 6], [-11, -12], [11, -12.5]]) put(pine, x, z, 2.4);
      for (const [x, z] of [[-10, 6], [10.5, -2], [-12, -8]]) put(rock, x, z, 1.6);
    } catch (e) { /* the props are scenery: the duel goes on without them */ }
    // light: a low warm sun for long shadows
    this.sun0 = { p: g.sun.position.clone(), i: g.sun.intensity }; g.sun.position.set(-9, 13, 7); g.sun.target.position.set(0, 0, 0); g.sun.intensity = 2.4;
    const sc = g.sun.shadow.camera; Object.assign(sc, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 }); sc.updateProjectionMatrix();
    // leaves on the wind
    this.leaves = []; const lm = new THREE.MeshLambertMaterial({ color: 0xb8742a, side: THREE.DoubleSide });
    for (let i = 0; i < 70; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.05), lm); l.position.set((Math.random() - 0.5) * 30, Math.random() * 6, (Math.random() - 0.5) * 20); l.userData.s = 0.6 + Math.random(); G.add(l); this.leaves.push(l); }
    // the two masters
    this.A = await this.master({ sex: 'male', seed: 811, color: 0xe6e2d8, trim: 0x2a3a5a, pants: 0xd0ccc2, cuff: 'mid', len: 0.92, weapon: 'jian', item: { id: 77, base: 'jian4', rarity: 3, name: '寒冰劍', level: 20 }, hat: 'crown', x: -5, face: Math.PI / 2 });
    this.B = await this.master({ sex: 'male', seed: 433, color: 0x1c1a1e, trim: 0x8a1a18, pants: 0x161416, cuff: 'arrow', len: 0.72, weapon: 'dao', item: { id: 91, base: 'dao3', rarity: 3, name: '血影刀', level: 20 }, hat: 'headband', hatColor: 0x9a1a18, x: 5, face: -Math.PI / 2, build: 1.35 });
    this.overlay();
  }
  // 牌坊: three bays on four red pillars on stone plinths, the middle one higher, each under its own tiled roof with the
  // ridge's ends swept up; a plaque in the middle reading 華山
  gate() {
    const g = new THREE.Group(), L = (c) => new THREE.MeshLambertMaterial({ color: c }), red = L(0x8a2018), tile = L(0x2e3438), stone = L(0x8a8478), gold = L(0xc8a040);
    const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; };
    for (const x of [-2.6, -1.1, 1.1, 2.6]) { const hgt = Math.abs(x) > 2 ? 3.0 : 4.0; box(0.26, hgt, 0.26, red, x, hgt / 2, 0); box(0.5, 0.5, 0.6, stone, x, 0.25, 0); }
    const roof = (x, y, w) => { box(w, 0.16, 0.34, red, x, y - 0.3, 0); box(w + 0.1, 0.12, 0.3, red, x, y - 0.6, 0); box(w + 0.7, 0.14, 1.0, tile, x, y, 0); box(w + 0.3, 0.14, 0.7, tile, x, y + 0.13, 0); box(w + 0.1, 0.16, 0.18, tile, x, y + 0.27, 0);
      for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 4), tile); e.position.set(x + sd * (w / 2 + 0.38), y + 0.12, 0); e.rotation.z = -sd * 1.05; e.castShadow = true; g.add(e);
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 4), tile); c.position.set(x + sd * (w / 2 + 0.05), y + 0.45, 0); c.rotation.z = -sd * 0.5; g.add(c); } };
    roof(0, 4.35, 2.5); roof(-1.85, 3.35, 1.3); roof(1.85, 3.35, 1.3);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 112; const x = cv.getContext('2d'); x.fillStyle = '#1e1a18'; x.fillRect(0, 0, 256, 112); x.strokeStyle = '#c8a040'; x.lineWidth = 8; x.strokeRect(6, 6, 244, 100);
    x.fillStyle = '#e0c060'; x.font = 'bold 66px "LXGW WenKai TC", "KaiTi", "DFKai-SB", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('華 山', 128, 60);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.57), new THREE.MeshBasicMaterial({ map: tx })); pl.position.set(0, 3.55, 0.15); g.add(pl);
    box(1.4, 0.66, 0.08, gold, 0, 3.55, 0.09);
    return g;
  }
  // 萬劍歸宗 on the film's own clock: swords gather in a turning ring over him, point down, and fall one after another
  swordRain(t0, ch, n = 14) {
    const ring = new THREE.Group(), sw = [], col = 0xd8ecff; this.group.add(ring);
    for (let i = 0; i < n; i++) { const s = build.jian(); s.rotation.x = Math.PI; s.scale.setScalar(1.4); s.traverse((m) => { if (m.isMesh) m.material = new THREE.MeshBasicMaterial({ color: i % 2 ? 0xe8f4ff : 0xb8dcff, transparent: true, opacity: 0.95 }); }); const h = new THREE.Group(); h.add(s); h.scale.setScalar(0.01); ring.add(h); sw.push(h); }
    let c0;
    this.tween(t0, t0 + 0.7, (k) => { if (!c0) c0 = ch.root.position.clone(); ring.position.set(c0.x, 3.6, c0.z); sw.forEach((h, i) => { if (h.userData.fell) return; const a = (i / n) * Math.PI * 2 + k * 2.4, r = 2.2 - k * 0.8; h.position.set(Math.cos(a) * r, Math.sin(i * 1.7) * 0.25 * k, Math.sin(a) * r); h.scale.setScalar(Math.max(0.01, Math.min(1, k * 2.5))); }); });
    sw.forEach((h, i) => { const ta = t0 + 0.8 + i * 0.07; let w, tgt;
      this.tween(ta, ta + 0.22, (k) => { if (!w) { w = new THREE.Vector3(); h.getWorldPosition(w); h.userData.fell = true; ring.remove(h); this.group.add(h); h.scale.setScalar(1); tgt = ch.root.position.clone().add(V(Math.cos(i * 2.4) * 0.45, 0.25, Math.sin(i * 2.4) * 0.45)); }
        h.position.lerpVectors(w, tgt, k * k); if (k >= 1 && !h.userData.hit) { h.userData.hit = true; this.g.fx.spark(tgt.x, 0.6, tgt.z, col); if (i % 3 === 0) this.g.fx.dust(tgt.x, tgt.z, 0xc8b090, 3, 0.08); this.later(0.5, () => this.group.remove(h)); } }); });
  }
  async master(o) {
    const ch = new Character(this.g.lib, o.sex); await dressAny(ch, { role: 'hero', seed: o.seed, hair: 'Hair_Long', noBeard: o.weapon === 'jian', age: 'adult', shape: o.build ? { build: o.build, height: 1.06 } : { height: 1.04, build: 0.95 } });
    ch.clearProps(); costume(ch, { len: o.len, color: o.color, trim: o.trim, cuff: o.cuff, pants: o.pants, belt: o.trim, boot: 'boot' });
    wear(ch, 'hairtail', 0x141010); wear(ch, o.hat, o.hatColor); ch.setWeapon(weaponDef(o.weapon, weaponStyle(o.item)));
    ch.root.position.set(o.x, 0, 0); ch.root.rotation.y = o.face; this.group.add(ch.root); ch.posture = o.weapon === 'jian' ? 'oneBehind' : 'upright'; ch.straight = 0.55; ch.play('Idle_Loop'); ch.kind = o.weapon;
    return ch;
  }
  overlay() {
    const d = (this.dom = document.createElement('div')); d.id = 'cinema'; document.body.append(d);
    d.innerHTML = '<div class="flash"></div><div class="bar top"></div><div class="bar bot"></div><div class="titles"></div><button class="skip">略過 ›</button>';
    d.querySelector('.skip').onclick = () => this.finish(); if (this.capture) d.classList.add('rec');
  }
  // ---------------------------------------------------------------- the score
  at(t, fn) { this.events.push({ t, fn }); }
  tween(t0, t1, fn) { this.tweens.push({ t0, t1, fn }); }
  shot(t0, t1, from, to, look0, look1 = look0, fov = 34) { this.shots.push({ t0, t1, from, to, look0, look1, fov }); }   // (each a point or a function of the moment)
  title(text, big, foe = false, life = 1.8) { const el = document.createElement('div'); el.className = 'mvTitle' + (big ? ' big' : '') + (foe ? ' foe' : ''); el.innerHTML = big ? `<span class="tx">${text}</span><span class="seal">絕招</span>` : `<span class="tx">${text}</span>`;
    this.dom.querySelector('.titles').append(el); this.later(life, () => el.classList.add('out')); this.later(life + 0.7, () => el.remove()); }
  later(s, fn) { this.events.push({ t: this.t + s, fn }); }
  sound(name, opts = {}) { if (this.capture) this.log.push({ t: this.real, name, vol: opts.vol || 1, rate: opts.rate || 1 }); else this.g.sfx.play(name, opts); }
  flash(c = '#fff', a = 0.7) { const f = this.dom.querySelector('.flash'); f.style.background = c; f.style.opacity = a; this.later(0.05, () => { f.style.transition = 'opacity 0.5s'; f.style.opacity = 0; }); this.later(0.6, () => (f.style.transition = '')); }
  clash(p, big = false) { const fx = this.g.fx; fx.spark(p.x, p.y, p.z, 0xfff0c0); fx.spark(p.x, p.y + 0.1, p.z, 0xffffff); this.sound('clash', { vol: big ? 0.9 : 0.7 }); this.freeze = big ? 0.12 : 0.06; this.shake = big ? 0.35 : 0.12; }
  pos(ch) { return ch.root.position; }
  move(ch, t0, t1, to, { up = 0, face } = {}) { let from; this.tween(t0, t1, (k) => { if (!from) from = ch.root.position.clone(); const p = lerpV(from, to, ease(k)); p.y = (to.y || 0) * ease(k) + up * Math.sin(k * Math.PI); ch.root.position.copy(p); if (face != null) ch.root.rotation.y = face; }); }
  play(ch, clip, t, o = {}) { this.at(t, () => { ch.play(clip, { once: o.once !== false && !/_Loop$|^ST_/.test(clip), speed: o.speed || 1 }); }); }
  script() {
    const A = this.A, B = this.B, fx = this.g.fx, mid = (y = 1.25) => V((A.root.position.x + B.root.position.x) / 2, y, (A.root.position.z + B.root.position.z) / 2), face = (a, b) => Math.atan2(b.root.position.x - a.root.position.x, b.root.position.z - a.root.position.z);
    const look = (ch, y = 1.5) => () => ch.root.position.clone().setY(y), rel = (ch, x, y, z) => () => ch.root.position.clone().add(V(x, y, z));
    // 0-3.2: the summit, the two of them far apart
    this.at(0.2, () => { this.title('華山之巔', false, false, 2.4); this.sound('gong', { vol: 0.5 }); });
    this.shot(0, 3.2, V(2, 8, 16), V(0, 3.2, 10), V(0, 1, 0), V(0, 1.2, 0), 40);
    // 3.2-5.2: each of them, close
    this.shot(3.2, 4.2, rel(A, 1.7, 1.75, 1.4), rel(A, 1.3, 1.7, 1.1), look(A, 1.65), look(A, 1.65), 28);
    this.shot(4.2, 5.2, rel(B, -1.7, 1.75, 1.4), rel(B, -1.3, 1.7, 1.1), look(B, 1.7), look(B, 1.7), 28);
    this.at(4.4, () => this.sound('draw', { vol: 0.7 }));
    // 5.2-6.3: they run at each other
    this.at(5.2, () => { A.posture = null; B.posture = null; A.play('Sprint_Loop', { speed: 1.2 }); B.play('Sprint_Loop', { speed: 1.2 }); });
    this.move(A, 5.2, 6.3, V(-1.1, 0, 0)); this.move(B, 5.2, 6.3, V(1.1, 0, 0));
    this.shot(5.2, 6.3, V(0, 1.2, 8.5), V(0, 1.3, 5.2), V(0, 1, 0), V(0, 1.1, 0), 36);
    // 6.3-8.2: blade on blade
    this.play(A, 'Sword_Regular_A', 6.3, { speed: 1.3 }); this.play(B, 'Sword_Block', 6.32);
    this.at(6.55, () => { this.clash(mid()); fx.ink(A.root.position.x, A.root.position.z, Math.PI / 2, { r: 1.2, w: 0.5, tilt: 0.5 }); this.sound('blade', { vol: 0.6 }); });
    this.play(B, 'Sword_Heavy_Combo', 7.0, { speed: 1.25 }); this.play(A, 'Sword_Block', 7.05);
    this.at(7.3, () => { this.clash(mid(1.4)); fx.ink(B.root.position.x, B.root.position.z, -Math.PI / 2, { r: 1.25, w: 0.55, tilt: -0.6 }); });
    this.at(7.75, () => { this.clash(mid(1.1), true); fx.ink(B.root.position.x, B.root.position.z, -Math.PI / 2, { r: 1.3, w: 0.6, tilt: 0.7 }); });
    this.shot(6.3, 7.2, rel(A, -2.7, 2.0, 2.3), rel(A, -2.5, 1.9, 2.1), look(B, 1.25), look(B, 1.25), 34);
    this.shot(7.2, 8.2, rel(B, 2.7, 2.0, 2.3), rel(B, 2.4, 1.85, 2.5), look(A, 1.25), look(A, 1.25), 34);
    // 8.2-9.4: a thrust; he flips away
    this.play(A, 'Sword_Regular_C', 8.2, { speed: 1.2 }); this.at(8.42, () => { fx.ink(A.root.position.x, A.root.position.z, Math.PI / 2, { r: 0.4, w: 0.35, angle: 0, len: 2.4, y: 1.15 }); this.sound('blade'); });
    this.play(B, 'MC_BackFlip', 8.35, { speed: 1.25 }); this.move(B, 8.35, 9.25, V(3.2, 0, 0)); this.at(9.2, () => fx.dust(3.2, 0, 0xc8b090, 3, 0.2));
    this.shot(8.2, 9.4, V(0.6, 1.4, 6.2), V(1.4, 1.5, 6.6), mid(1.1), () => mid(1.2), 38);
    // 9.4-10.8: the tornado kick; a roll away
    this.play(B, 'MC_Tornado', 9.4, { speed: 1.1 }); this.move(B, 9.45, 10.1, V(0.6, 0, 0)); this.at(9.9, () => { this.sound('air', { vol: 0.8 }); fx.dust(1, 0, 0xc8b090, 4, 0.24); });
    this.play(A, 'Roll', 9.85, { speed: 1.3 }); this.move(A, 9.85, 10.55, V(-3.2, 0, 0)); this.at(10.6, () => { A.play('Sword_Idle'); B.play('Sword_Idle'); });
    this.shot(9.4, 10.8, rel(B, -3.0, 0.6, 3.4), rel(B, -2.6, 0.7, 3.8), look(B, 1.2), look(B, 1.0), 40);
    // 10.8-12: the sword's qi; the sabre cuts it from the air
    this.play(A, 'Sword_Regular_B', 10.8, { speed: 1.2 });
    this.at(11.05, () => { this.sound('blade'); const o = fx.missile('crescent', 0xbfe4ff, true), a = A.root.position.clone().setY(1.25), b = B.root.position.clone().setY(1.2).add(V(-0.5, 0, 0)); o.position.copy(a); o.lookAt(b); o.scale.setScalar(1.3); this.group.add(o);
      this.tween(this.t, this.t + 0.5, (k) => { o.position.lerpVectors(a, b, k); fx.fly(o, k); if (k >= 1 && o.parent) { this.group.remove(o); fx.spark(b.x, b.y, b.z, 0xffffff); fx.spark(b.x, b.y + 0.15, b.z, 0xbfe4ff); } }); });
    this.play(B, 'Sword_Heavy_Combo', 11.3, { speed: 1.4 }); this.at(11.2, () => (this.speed = 0.35)); this.at(11.62, () => { this.clash(B.root.position.clone().add(V(-0.6, 1.2, 0)), true); this.speed = 1; });
    this.shot(10.8, 12, V(-1.6, 1.3, 6.4), V(-1.2, 1.4, 6.0), V(-1.5, 1.15, 0), V(-1.2, 1.2, 0), 38);
    // 12-14.4: 血刀斬 - he leaps, slow, and cleaves the ground where the swordsman stood; the swordsman flips aside
    // (a real jump: crouch and spring, upright in the air, the sabre brought down as he lands)
    this.at(12, () => { this.title('血刀斬', true, true, 1.3); this.sound('wardrum', { vol: 0.9 }); B.play('Jump_Start', { once: true, speed: 1.4 }); });
    this.at(12.3, () => { B.play('Jump_Loop', { fade: 0.1 }); this.sound('air', { vol: 0.6 }); }); this.move(B, 12.3, 13.2, V(-2.5, 0, 0), { up: 1.1 }); this.at(12.6, () => (this.speed = 0.35));
    this.at(12.95, () => B.play('Sword_Regular_B', { once: true, speed: 1.5, fade: 0.08 }));
    this.play(A, 'MC_SideFlip', 12.75, { speed: 1.2 }); this.move(A, 12.75, 13.4, V(-3.2, 0, 2.4));
    this.at(13.2, () => { this.speed = 1; fx.cleave(-3.2, 0, -Math.PI / 2, 0xff6a5a, 0.35); this.shake = 0.5; this.freeze = 0.1; this.sound('punchBig', { vol: 1 }); this.flash('#ff4030', 0.25); fx.dust(-3, 0, 0x9a8a70, 7, 0.36); });
    this.shot(12, 13.9, V(-0.6, 0.45, 7.2), V(-1.2, 0.5, 6.6), V(0, 2.0, 0), V(-2.2, 1.0, 0.6), 42);
    this.at(13.9, () => { A.root.rotation.y = face(A, B); A.play('Sword_Idle'); B.root.rotation.y = face(B, A); B.play('Sword_Idle'); });
    const front = (d, s, y) => () => { const a = A.root.position, f = B.root.position.clone().sub(a).setY(0).normalize(), sd = V(f.z, 0, -f.x); return a.clone().addScaledVector(f, d).addScaledVector(sd, s).setY(y); };
    this.shot(13.9, 14.6, front(2.8, 1.0, 1.55), front(2.4, 0.85, 1.6), look(A, 1.4), look(A, 1.45), 30);
    // 14.6-16.6: 萬劍歸宗 - swords gather over him, turn, and fall; he is thrown down
    this.at(14.6, () => { this.title('萬劍歸宗', true, false, 1.6); this.sound('wardrum', { vol: 0.9 }); A.play('Sword_Heavy_Combo', { once: true, speed: 0.6 }); });
    this.swordRain(14.85, B); this.at(14.95, () => this.sound('chime', { vol: 0.6 }));
    this.at(15.5, () => (this.speed = 0.45));
    for (let k = 0; k < 7; k++) this.at(15.7 + k * 0.14, () => { this.sound('blade', { vol: 0.5, rate: 1.2 }); this.shake = 0.12; });
    this.at(15.85, () => { B.play('Death01', { once: true, speed: 0.8 }); this.flash('#ffffff', 0.45); this.freeze = 0.1; this.sound('punchBig', { vol: 0.8 }); });
    this.at(16.6, () => { this.speed = 1; this.sound('fall', { vol: 1 }); fx.dust(B.root.position.x, B.root.position.z, 0x9a8a70, 4, 0.3); });
    this.move(B, 15.9, 16.6, V(-2.2, 0, -2.2));   // (thrown back, away from him)
    this.shot(14.6, 15.6, () => { const k = (this.t - 14.6), a = 0.5 + k * 0.6; return B.root.position.clone().add(V(Math.sin(a) * 5.2, 0.5, Math.cos(a) * 5.2)); }, null, () => B.root.position.clone().setY(2.6), null, 46);
    this.shot(15.6, 16.9, () => { const k = (this.t - 15.6) / 1.3, a = 1.1 + k * 0.7; return V(-2.4, 0, -1.1).add(V(Math.sin(a) * 4.6, 1.3 + k * 0.5, Math.cos(a) * 4.6)); }, null, look(B, 1.0), look(B, 0.6), 40);
    // 16.7-19.5: he stands, one hand behind him, as the courtyard falls away
    this.at(16.8, () => { A.root.rotation.y = 0.5; A.posture = 'oneBehind'; A.play('Idle_Loop'); });
    this.shot(16.9, 19.5, rel(A, 1.2, 1.6, 2.4), rel(A, 4.5, 4.5, 9), look(A, 1.5), look(A, 1.0), 34);
    this.at(17.6, () => this.title('武林群英傳', false, false, 2.2));
    this.at(19.5, () => this.finish());
    this.end = 19.5;
  }
  // ---------------------------------------------------------------- time
  update(dtReal) {
    if (this.done) return; this.real += dtReal;
    let dt = dtReal * this.speed; if (this.freeze > 0) { this.freeze -= dtReal; dt = 0; }
    this.t += dt; const g = this.g;
    const due = this.events.filter((e) => e.t <= this.t); this.events = this.events.filter((e) => e.t > this.t); due.sort((a, b) => a.t - b.t).forEach((e) => e.fn());
    for (const tw of this.tweens) { if (this.t < tw.t0) continue; const k = Math.min(1, (this.t - tw.t0) / Math.max(1e-3, tw.t1 - tw.t0)); if (tw.k === 1) continue; tw.fn(k); tw.k = k; }
    for (const ch of this.cast || [this.A, this.B]) ch.update(dt, this.t); g.fx.update(dt); this.tick && this.tick(dt);
    for (const l of this.leaves || []) { l.position.x += dt * 1.6 * l.userData.s; l.position.y -= dt * 0.35 * l.userData.s; l.rotation.x += dt * 3 * l.userData.s; l.rotation.z += dt * 2; if (l.position.y < 0 || l.position.x > 15) { l.position.set(-15, 2 + Math.random() * 5, (Math.random() - 0.5) * 20); } }
    // the camera: the shot of the moment, eased from its start to its end
    const S = this.shots.find((s) => this.t >= s.t0 && this.t < s.t1) || this.shots.reduce((b, s) => (s.t0 <= this.t && (!b || s.t0 >= b.t0) ? s : b), null) || this.shots[0],   // (between shots: the last one begun, held)
      k = ease(Math.min(1, (this.t - S.t0) / (S.t1 - S.t0)));
    const val = (v) => (typeof v === 'function' ? v() : v);
    const from = val(S.from), to = S.to ? val(S.to) : from; const cp = lerpV(from, to, k), lp = lerpV(val(S.look0), val(S.look1 || S.look0), k);
    if (this.shake > 0) { cp.add(V((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake)); this.shake = Math.max(0, this.shake - dtReal * 1.6); }
    g.camera.position.copy(cp); g.camera.lookAt(lp); if (g.camera.fov !== S.fov) { g.camera.fov = S.fov; g.camera.updateProjectionMatrix(); }
  }
  step(dt = 1 / 30, draw = true) { this.update(dt); if (draw && !this.done) this.g.renderer.render(this.g.scene, this.g.camera); }
  finish() {
    if (this.done) return; this.done = true; const g = this.g;
    g.scene.remove(this.group); this.dom && this.dom.remove(); g.scene.background = this.bg0; g.scene.fog = this.fog0; g.sun.position.copy(this.sun0.p); g.sun.intensity = this.sun0.i; g.camera.fov = 36; g.camera.updateProjectionMatrix(); this.restore && this.restore();
    this.onEnd && this.onEnd();
  }
}
// start a film from the game: the map put away, its music, back to the map at the end ('duel', or 'entrance' - the
// mysterious swordsman's arrival, in its own module)
export async function playFilm(g, kind = 'duel', { capture = false } = {}) {
  const K = kind === 'entrance' ? (await import('./entrance.js?v=17')).Entrance : kind === 'story' ? (await import('./story.js?v=15')).Story : Cinema;
  const C = new K(g); C.capture = capture; g.cinema = C; const was = g.mode;
  g.map.show(false); g.ui.close(); document.getElementById('hud').hidden = true; await C.build(); C.script();
  if (!capture) { if (C.music) g.sfx.track(C.music); else g.sfx.music('boss'); }
  C.onEnd = () => { g.cinema = null; g.mode = was; document.getElementById('hud').hidden = false; if (was === 'world') { g.map.show(true); g.sfx.music(g.inTown ? 'town' : 'map'); } };
  g.mode = 'cinema'; return C;
}
export const playDuel = (g, o) => playFilm(g, 'duel', o);
// 演武: which film
export function chooseFilm(g) {
  if (document.getElementById('filmPick')) return; const d = document.createElement('div'); d.id = 'filmPick';
  d.innerHTML = '<h3>演武</h3><button data-f="duel">華山論劍<small>白衣劍客對血影刀客</small></button><button data-f="entrance">劍客登場<small>月夜孤劍，從天而降</small></button><button data-f="story">第一回　劍落無聲<small>布袋戲風短劇（約兩分鐘）</small></button><button data-f="">取消</button>';
  d.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; d.remove(); if (b.dataset.f) playFilm(g, b.dataset.f); }; document.body.append(d);
}
