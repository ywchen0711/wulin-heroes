// 劇集: an episode told the puppet-theatre way - a script of lines and actions on the film machinery. Each line
// shows its speaker's name and words in the bar at the foot of the screen (the narrator's subtitles), the speaker
// nodding and gesturing as a puppet does, the camera on the speaker over the listener's shoulder; the time of each line
// from its length. Sets change with a blackout. First episode, 第一回 劍落無聲: a scholar of the righteous path scolds
// two young dragons for their recklessness and learns a third, 冷笑天, has gone after his enemy 拜火炎君; on 焚天崖 the
// young dragon is beaten down, and as the killing blow comes the mysterious swordsman 葉無聲 descends.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Entrance } from './entrance.js?v=15';
import { Character } from './rig/rig.js?v=82';
import { dressAny, wear } from './rig/looks.js?v=84';
import { costume } from './rig/hanfu.js?v=56';
import { weaponDef, weaponStyle } from './rig/weapons.js?v=83';
import { PROC } from './tactics.js?v=84';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });

export class Story extends Entrance {
  constructor(g) { super(g); this.music = 'shanshui'; this.cur = 0; }
  // ---------------------------------------------------------------- the sets and the cast
  async build() {
    await super.build();   // (the moonlit clifftop, the swordsman, the overlay)
    const g = this.g, G = this.group, Yr = this.Y.root;
    this.nightG = new THREE.Group(); for (const o of [...G.children]) if (o !== Yr) this.nightG.add(o); G.add(this.nightG);
    this.stalks.forEach((s) => (s.visible = false)); this.nightG.children.forEach((o) => { if (o.geometry && o.geometry.type === 'CylinderGeometry' && o.position.y === 0.7) o.visible = false; });
    // the day set: a scholar's courtyard - flagstones, a low wall, the gate, lanterns, bamboo and pines
    const D = (this.dayG = new THREE.Group()); G.add(D);
    const tl = new THREE.TextureLoader(), stone = tl.load('assets/battle/tex/flagstone.jpg'); stone.wrapS = stone.wrapT = THREE.RepeatWrapping; stone.repeat.set(14, 14); stone.colorSpace = THREE.SRGBColorSpace;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), L(0xd8d0c0, { map: stone })); ground.receiveShadow = true; D.add(ground);
    for (const [x, z, w, d] of [[0, -8, 24, 0.5], [-12, 0, 0.5, 16], [12, 0, 0.5, 16]]) { const wl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.7, d), L(0x8a8274)); wl.position.set(x, 0.35, z); wl.castShadow = wl.receiveShadow = true; D.add(wl); }
    const put = (o, x, z, ry = 0, s = 1) => { o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(s); D.add(o); return o; };
    put(this.gate(), 0, -6.8); { const wl = new THREE.Mesh(new THREE.BoxGeometry(24, 0.7, 0.5), L(0x8a8274)); wl.position.set(0, 0.35, 8); wl.castShadow = true; D.add(wl); }
    for (const [x, z] of [[-3, 7.2], [3, 7.2]]) put(PROC.lantern().g, x, z, x < 0 ? 0 : Math.PI, 1.1); put(PROC.jar().g, -5.5, 7, 0.4); for (const [x, z] of [[-4.5, -5], [4.5, -5], [-7, 2.5], [7, 2.5]]) put(PROC.lantern().g, x, z, x < 0 ? 0 : Math.PI, 1.1);
    put(PROC.stele().g, -7, -5.6, 0.3); put(PROC.jar().g, 7.5, -5.2, -0.4);
    try {
      const M = await (await fetch('assets/battle/manifest.json')).json(), GL = new GLTFLoader(), load = (k) => new Promise((res) => GL.load('assets/battle/' + M.props[k].file, (gl) => res(gl.scene), undefined, () => res(null)));
      const [bamboo, pine] = await Promise.all([load('bamboo'), load('pine_crooked')]);
      const prop = (src, x, z, s) => { if (!src) return; const o = src.clone(); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; for (const mt of [m.material].flat()) if ('metalness' in mt) { mt.metalness = 0; mt.roughness = 0.95; } } }); put(o, x, z, Math.random() * 6.28, s); };
      for (let i = 0; i < 14; i++) prop(bamboo, -12 + i * 1.8 + Math.sin(i * 3) * 0.5, -10.5 - Math.cos(i * 2) * 1.1, 0.9 + (i % 3) * 0.12);
      for (const [x, z] of [[-14, -3], [14, -2], [-10, -11], [10, -11.5], [-8, 10.5], [7, 11]]) prop(pine, x, z, 2.4);
      for (let i = 0; i < 12; i++) prop(bamboo, -10 + i * 1.8 + Math.sin(i * 2) * 0.5, 10 + Math.cos(i * 3) * 1.0, 0.9 + (i % 3) * 0.12);
    } catch (e) { /* scenery */ }
    // the lights of each set (the night's were set by the clifftop)
    const h = this.hemi;
    this.LIGHT = {
      day: { bg: 0xcfc4ae, fog: [0xcfc4ae, 16, 46], sun: [V(-9, 13, 7), 2.4, 0xffd8a0], hemi: [1.3, 0xffe8c8, 0x6a4a2a] },
      fire: { bg: 0x160a12, fog: [0x160a12, 12, 42], sun: [V(-3, 16, -12), 1.1, 0xffa080], hemi: [0.85, 0x8a5068, 0x201010] },
    };
    // the cast
    const old = { id: 7, base: 'shan2', rarity: 3, name: '春秋扇', level: 30 };
    this.E = await this.actor({ name: '雲問天', seed: 31, age: 'old', color: 0x3a5a6a, trim: 0xd8d0b8, pants: 0x2a3a44, cuff: 'wide', len: 0.96, hat: 'scholar', hairC: 0xe0dcd4, weapon: 'shan', item: old, beard: 0xe0dcd4, scrolls: true, at: V(0, 0, -1), face: 0, posture: 'oneBehind' });
    this.Q = await this.actor({ name: '青鱗', seed: 52, age: 'youth', color: 0x2a6a5a, trim: 0x183a32, pants: 0x1a2a26, cuff: 'arrow', len: 0.62, horns: 0x8ab8a8, hairC: 0x1a3a34, at: V(-0.95, 0, 1.7), face: Math.PI + 0.2 });
    this.C = await this.actor({ name: '赤鱗', seed: 77, age: 'youth', color: 0x8a2a1a, trim: 0x3a120a, pants: 0x2a1410, cuff: 'arrow', len: 0.62, horns: 0xd8a070, hairC: 0x3a1410, at: V(0.95, 0, 1.7), face: Math.PI - 0.2 });
    this.D = await this.actor({ name: '冷笑天', seed: 913, age: 'adult', color: 0x1a1a22, trim: 0x9a1a1a, pants: 0x121216, cuff: 'arrow', len: 0.7, horns: 0xe8e0d0, hairC: 0x0e0c10, weapon: 'dao', item: { id: 66, base: 'dao3', rarity: 3, name: '狂龍刀', level: 25 }, hat: 'headband', hatC: 0x9a1a1a, shape: { build: 1.1, height: 1.04 }, at: V(-2.6, 0, 0.5), face: Math.PI / 2 });
    this.F = await this.actor({ name: '拜火炎君', seed: 666, age: 'adult', color: 0x5a0e0e, trim: 0xd8a020, pants: 0x2a0808, cuff: 'wide', len: 0.94, hat: 'crown', hatC: 0xd8a020, hairC: 0x2a0a0a, shape: { build: 1.45, height: 1.08 }, at: V(2.6, 0, -0.3), face: -Math.PI / 2 });
    this.fireLight = new THREE.PointLight(0xff5020, 0, 7, 1.6); G.add(this.fireLight);
    this.Y.label = '葉無聲';
    this.cast = [this.Y, this.E, this.Q, this.C, this.D, this.F];
    const s = document.createElement('div'); s.className = 'sub'; this.dom.append(s); this.subEl = s;
    // the voices: each line spoken (made by tools/voice from this script), with its length
    try { this.VO = await (await fetch('assets/voice/ep1/index.json')).json(); } catch (e) { this.VO = {}; }
    if (!this.capture) { this.audio = {}; for (const v of Object.values(this.VO)) { const a = new Audio('assets/voice/ep1/' + v.file); a.preload = 'auto'; this.audio[v.file] = a; } }
  }
  async actor(o) {
    const ch = new Character(this.g.lib, o.sex || 'male');
    await dressAny(ch, { role: 'hero', seed: o.seed, hair: o.hair || 'Hair_Long', noBeard: !o.beard, age: o.age || 'adult', shape: o.shape || { height: 1.02 } });
    ch.clearProps(); costume(ch, { len: o.len, color: o.color, trim: o.trim, cuff: o.cuff, pants: o.pants, belt: o.trim, boot: 'boot' });
    wear(ch, 'hairtail', o.hairC || 0x141010); if (o.hat) wear(ch, o.hat, o.hatC);
    if (o.beard) { wear(ch, 'mustache', o.beard); wear(ch, 'longbeard', o.beard); }
    if (o.weapon) ch.setWeapon(weaponDef(o.weapon, weaponStyle(o.item)));
    if (o.horns) this.horns(ch, o.horns); if (o.scrolls) this.scrolls(ch);
    ch.root.position.copy(o.at); ch.root.rotation.y = o.face || 0; ch.posture = o.posture || 'upright'; ch.straight = 0.5; ch.play('Idle_Loop'); ch.label = o.name; this.group.add(ch.root);
    return ch;
  }
  // a dragon's horns: two, swept back from the brow
  horns(ch, color) {
    const g = new THREE.Group(), m = L(color);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.17, 6), m); h.position.set(s * 0.055, 0.05, 0); h.rotation.set(-0.85, 0, -s * 0.35); h.castShadow = true; g.add(h);
      const b = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.08, 5), m); b.position.set(s * 0.075, 0.035, -0.03); b.rotation.set(-0.5, 0, -s * 0.9); g.add(b); }
    ch.attach('Head', g, { u: 0.13, f: 0.05 });
  }
  // two scrolls crossed on the back, rolled on dark rods
  scrolls(ch) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) { const r = new THREE.Group(), paper = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 12), L(0xe8dcc0)); r.add(paper);
      for (const y of [-0.27, 0.27]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 8), L(0x3a2418)); cap.position.y = y; r.add(cap); }
      const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 12), L(0x8a2a1a)); r.add(tie); r.rotation.z = s * 0.55; r.position.x = s * 0.02; r.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.add(r); }
    ch.attach('spine_03', g, { u: 0.06, f: -0.2 });
  }
  setSet(kind) {
    const g = this.g, P = kind === 'day' ? this.LIGHT.day : this.LIGHT.fire;
    this.dayG.visible = kind === 'day'; this.nightG.visible = kind !== 'day';
    g.scene.background = new THREE.Color(P.bg); g.scene.fog = new THREE.Fog(...P.fog); g.sun.position.copy(P.sun[0]); g.sun.intensity = P.sun[1]; g.sun.color.set(P.sun[2]);
    if (this.hemi) { this.hemi.intensity = P.hemi[0]; this.hemi.color.set(P.hemi[1]); this.hemi.groundColor.set(P.hemi[2]); }
    const here = kind === 'day' ? [this.E, this.Q, this.C] : [this.D, this.F, this.Y]; for (const ch of this.cast) ch.root.visible = here.includes(ch);
    this.embers = kind !== 'day'; if (this.petalMats0 == null) this.petalMats0 = this.petals.map((p) => p.material);
    this.petals.forEach((p, i) => { p.material = this.embers ? (this.emberM = this.emberM || new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.9, side: THREE.DoubleSide })) : this.petalMats0[i]; p.visible = this.embers; });
  }
  // ---------------------------------------------------------------- the script's words
  vd(who, text) { const v = this.VO && this.VO[who + '|' + text]; return v ? v.dur : 0; }
  // a voice at a moment: in the game over the music (the music drawn down under it); when recording, noted for the mix
  speak(t, who, text) {
    const v = this.VO && this.VO[who + '|' + text]; if (!v) return 0;
    this.at(t, () => { if (this.capture) { this.log.push({ t: this.real, voice: 'voice/ep1/' + v.file, dur: v.dur }); return; }
      const S = this.g.sfx, a = this.audio[v.file]; if (!a || !S.on) return; a.currentTime = 0; a.volume = Math.min(1, S.sfxVol * 1.15); a.play().catch(() => {});
      const m = S.cur; if (m) { const v0 = m.volume; m.volume = v0 * 0.4; clearTimeout(this._duck); this._duck = setTimeout(() => { if (S.cur === m) m.volume = v0; }, v.dur * 1000 + 200); } });
    return v.dur;
  }
  musicAt(t, name) { this.at(t, () => { if (this.capture) this.log.push({ t: this.real, music: name }); else this.g.sfx.track(name); }); }
  // a line: the speaker's name and words at the foot of the screen; the speaker gestures and nods; the camera on them
  say(ch, text, o = {}) {
    const vo = this.vd(ch.label, text), dur = Math.max(o.dur || Math.max(1.7, 1.0 + [...text].length * 0.17), vo ? vo + 0.45 : 0), t0 = this.cur; if (vo) this.speak(t0 + 0.05, ch.label, text);
    this.at(t0, () => { this.subEl.innerHTML = `<b>${ch.label}</b>${text}`; this.subEl.classList.add('on'); ch.talking = true; if (o.anim !== null) ch.play(o.anim || 'Idle_Talking_Loop', { once: !!o.once }); if (o.fx) o.fx(); });
    this.at(t0 + dur, () => { this.subEl.classList.remove('on'); ch.talking = false; if (o.after !== null) ch.play(o.after || 'Idle_Loop'); });
    if (o.shot !== null) this.lineShot(t0, t0 + dur + (o.gap ?? 0.3), ch, o.to, o.shot || 'ots');
    this.cur = t0 + dur + (o.gap ?? 0.3); return t0;
  }
  head(ch) { const p = new THREE.Vector3(); ch.bones.Head.getWorldPosition(p); return p.add(V(0, 0.06, 0)); }
  // the camera for a line: 'ots' over the listener's shoulder onto the speaker, 'close' the speaker alone, 'two' both side on
  lineShot(t0, t1, ch, to, kind) {
    const dir = () => { const p = ch.root.position; return to ? to.root.position.clone().sub(p).setY(0).normalize() : V(Math.sin(ch.root.rotation.y), 0, Math.cos(ch.root.rotation.y)); };
    const side = () => { const d = dir(); return V(d.z, 0, -d.x); }, hy = () => this.head(ch).y + 0.1;
    if (kind === 'ots' && to) this.shot(t0, t1, () => to.root.position.clone().addScaledVector(dir(), 0.7).addScaledVector(side(), 0.55).setY(Math.max(1.0, hy())), () => to.root.position.clone().addScaledVector(dir(), 0.5).addScaledVector(side(), 0.5).setY(Math.max(1.0, hy())), () => this.head(ch), null, 32);
    else if (kind === 'two' && to) this.shot(t0, t1, () => ch.root.position.clone().lerp(to.root.position, 0.5).addScaledVector(side(), 4.2).setY(1.45), () => ch.root.position.clone().lerp(to.root.position, 0.5).addScaledVector(side(), 3.8).setY(1.45), () => ch.root.position.clone().lerp(to.root.position, 0.5).setY(1.25), null, 36);
    else this.shot(t0, t1, () => ch.root.position.clone().addScaledVector(dir(), 2.0).addScaledVector(side(), 0.6).setY(hy()), () => ch.root.position.clone().addScaledVector(dir(), 1.6).addScaledVector(side(), 0.5).setY(hy()), () => this.head(ch), null, 30);
  }
  card(t, html, cls, life) { this.at(t, () => { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; this.dom.querySelector('.titles').append(el); this.later(life, () => el.classList.add('out')); this.later(life + 1.2, () => el.remove()); }); }
  blackout(t, mid) { this.at(t, () => { const f = this.dom.querySelector('.flash'); f.style.transition = 'opacity 0.5s'; f.style.background = '#000'; f.style.opacity = 1; });
    this.at(t + 0.6, mid); this.at(t + 0.75, () => { const f = this.dom.querySelector('.flash'); f.style.opacity = 0; }); this.at(t + 1.4, () => (this.dom.querySelector('.flash').style.transition = '')); }
  fireball(from, to, t0, dur, onHit, big = 1) {
    const fx = this.g.fx, o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.SphereGeometry(0.22 * big, 12, 10), fx.glow(0xfff0c0, 0.95)), new THREE.Mesh(new THREE.SphereGeometry(0.42 * big, 12, 10), fx.glow(0xff5a18, 0.55)));
    this.at(t0, () => { o.position.copy(from); this.group.add(o); this.ball = o; });
    this.tween(t0, t0 + dur, (k) => { if (!o.parent) return; o.position.lerpVectors(from, to, k); o.rotation.y += 0.3; if (Math.random() < 0.6) fx.puff(o.position.x, o.position.y, o.position.z, 0xff6a20, 0.18 * big, 0.4); if (k >= 1) { this.group.remove(o); onHit && onHit(); } });
    return o;
  }
  burst(p, big = false) { const fx = this.g.fx; fx.flames(p.x, p.z, 0xff5a18, { n: big ? 10 : 6, r: big ? 0.9 : 0.5 }); fx.spark(p.x, p.y, p.z, 0xffd080); for (let i = 0; i < 5; i++) fx.puff(p.x + (Math.random() - 0.5) * 0.6, p.y + (Math.random() - 0.5) * 0.4, p.z + (Math.random() - 0.5) * 0.6, 0xff7a30, 0.3, 0.6); this.sound('punchBig', { vol: big ? 1 : 0.7 }); this.shake = big ? 0.4 : 0.2; }
  move2(ch, t0, t1, to, face) { this.move(ch, t0, t1, to, { face }); }
  // ---------------------------------------------------------------- the episode
  script() {
    const E = this.E, Q = this.Q, C = this.C, D = this.D, F = this.F, Y = this.Y, fx = this.g.fx;
    const bow = (ch, k = 0.5) => (ch.onLook = () => ch.aim('neck_01', V(0, 1, 0.45), k));
    // ---- 0: the title
    this.at(0, () => this.setSet('day')); this.musicAt(0, 'shanshui');
    const ttl = '武林群英傳。第一回，劍落無聲。', o1 = Math.max(4.6, 0.6 + this.vd('旁白', ttl) + 0.4); this.speak(0.6, '旁白', ttl);
    this.card(0.3, '<div class="t1">武林群英傳</div><div class="t2">第一回　劍落無聲</div>', 'epcard', o1 - 1.4);
    this.shot(0, o1, V(2.6, 6.5, 7.6), V(1.4, 3.0, 6.4), V(0, 1, -2), V(0, 1.3, -1), 40);
    this.at(0.5, () => { bow(Q, 0.55); bow(C, 0.45); });
    // ---- 4.6: 雲問天, his verse and his name
    const ev = '兩卷春秋藏天地，一襟風月看江湖。', ed = Math.max(3.2, this.vd('雲問天', ev)), o2 = o1 + ed + 2.2;
    this.shot(o1, o2, V(0, 2.1, 4.2), V(0, 1.85, 2.4), V(0, 1.4, -1), V(0, 1.55, -1), 34);
    this.speak(o1 + 0.3, '雲問天', ev); this.at(o1 + 0.3, () => { E.talking = true; }); this.at(o1 + 0.3 + ed, () => { E.talking = false; });
    const pv = this.poem(['兩卷春秋藏天地', '一襟風月看江湖'], o1 + 0.3, ed / 2); this.at(o2 - 0.8, () => pv.classList.add('out'));
    this.card(o1 + ed * 0.55, '<div class="ttl">雙 卷 書 生</div><div class="nm"><span>雲問天</span><span class="seal">儒門</span></div>', 'namecard', ed * 0.45 + 1.6);
    this.cur = o2 + 0.2;
    // ---- the scolding
    this.say(E, '青鱗、赤鱗。你二人仗著龍族血脈，四處挑釁生事，可知錯？', { to: Q });
    this.say(Q, '師叔……是那些人先出言不遜……', { to: E, after: 'Idle_Loop' });
    this.say(E, '住口！', { to: Q, shot: 'close', anim: 'Idle_No_Loop', dur: 1.3, fx: () => { this.shake = 0.15; this.sound('gong', { vol: 0.3, rate: 1.2 }); } });
    this.say(E, '強者不以力服人。行事魯莽，只會替龍族招來禍端。', { to: C, anim: 'Idle_No_Loop' });
    this.say(C, '是……弟子知錯。', { to: E, anim: null, after: null, fx: () => bow(C, 0.7) });
    this.say(Q, '弟子……知錯。', { to: E, anim: null, after: null, shot: 'two', fx: () => bow(Q, 0.7) });
    this.say(E, '嗯？笑天呢？為何不見他人？', { to: Q, shot: 'close' });
    this.at(this.cur, () => { Q.onLook = null; C.onLook = null; });
    this.say(Q, '他、他說……要去焚天崖找拜火炎君，替族人報仇……', { to: E });
    const tShock = this.say(E, '什麼！', { to: Q, shot: 'close', dur: 1.2, anim: null, fx: () => { this.shake = 0.3; this.sound('gong', { vol: 0.6 }); this.flash('#ffffff', 0.25); } });
    this.shot(tShock, tShock + 1.5, () => this.head(E).add(V(0, 0.05, 2.4)), () => this.head(E).add(V(0, 0.03, 1.2)), () => this.head(E), null, 28);
    this.say(E, '拜火炎君功力深不可測，笑天此去，九死一生！', { to: C, shot: 'close' });
    this.say(E, '你二人留下。老夫立刻趕去！', { to: Q, shot: 'two' });
    // ---- blackout: 焚天崖
    const tB = this.cur; this.blackout(tB, () => { this.setSet('fire'); D.play('Sword_Idle'); F.posture = 'upright'; F.play('Idle_Loop'); this.fireLight.position.copy(F.root.position).add(V(0, 1.6, 0.4)); this.fireLight.intensity = 5; });
    this.musicAt(tB + 0.6, 'fengyun');
    this.cur = tB + 0.8;
    this.at(this.cur, () => this.title('焚天崖', false, false, 2.2)); this.speak(this.cur + 0.3, '旁白', '焚天崖。');
    this.shot(this.cur, this.cur + 3.4, V(0, 5, 11), V(0, 2.2, 7.5), V(0, 1, 0), V(0, 1.2, 0), 38);
    this.at(this.cur + 0.8, () => { const r = (this.auraRing = fx.aura(0xff4010, 1.1)); r.position.set(F.root.position.x, 0.06, F.root.position.z); this.group.add(r); });
    this.cur += 3.4;
    // ---- the challenge
    this.say(D, '拜火炎君！還我族人性命來！', { to: F, anim: 'Sword_Idle' , after: 'Sword_Idle' });
    this.say(F, '哈哈哈……區區龍族小輩，也敢來送死？', { to: D });
    this.say(D, '看刀！', { to: F, shot: 'close', dur: 1.1, anim: 'Sword_Idle', after: null });
    // ---- the fight
    let t = this.cur;
    this.at(t, () => { D.play('Sprint_Loop', { speed: 1.2 }); this.sound('air', { vol: 0.6 }); }); this.move(D, t, t + 0.8, V(1.2, 0, 0.1));
    this.shot(t, t + 0.8, V(-1, 1.2, 6), V(0, 1.3, 5.2), () => D.root.position.clone().setY(1.2), null, 38);
    this.at(t + 0.8, () => { D.play('Sword_Regular_A', { once: true, speed: 1.3 }); F.play('Punch_Cross', { once: true, speed: 1.2 }); });
    this.at(t + 1.05, () => { this.clash(V(1.9, 1.3, 0)); fx.ink(1.2, 0.1, Math.PI / 2, { r: 1.2, w: 0.5, tilt: 0.5 }); });
    this.at(t + 1.6, () => { D.play('Sword_Heavy_Combo', { once: true, speed: 1.3 }); });
    this.at(t + 1.9, () => { this.clash(V(1.9, 1.4, 0)); F.play('Punch_Jab', { once: true }); });
    this.at(t + 2.3, () => this.clash(V(1.9, 1.1, 0), true));
    this.shot(t + 0.8, t + 2.5, V(1.6, 1.5, 3.6), V(2.0, 1.6, 3.2), V(1.9, 1.3, 0), null, 36);
    // the fire palm
    this.at(t + 2.6, () => { F.play('Punch_Cross', { once: true, speed: 1.1 }); this.sound('air'); });
    this.at(t + 2.85, () => { this.burst(V(1.4, 1.3, 0.1)); D.play('Hit_Knockback', { once: true }); this.speed = 0.4; this.flash('#ff6020', 0.3); });
    this.move(D, t + 2.9, t + 3.6, V(-2.4, 0, 0.5)); this.at(t + 3.3, () => (this.speed = 1));
    this.at(t + 3.7, () => { D.play('Crouch_Idle_Loop'); this.sound('fall', { vol: 0.8 }); fx.dust(-2.4, 0.5, 0x6a5a5a, 3, 0.2); });
    this.shot(t + 2.5, t + 4.2, V(-0.2, 0.7, 5), V(-0.8, 0.8, 4.6), V(0.2, 1.1, 0), V(-1.6, 0.8, 0.4), 40);
    this.cur = t + 4.3;
    this.say(D, '可……可惡……', { to: F, anim: null, after: null, shot: 'close' });
    this.say(F, '不自量力。就讓你嚐嚐——', { to: D, shot: 'close' });
    // ---- 焚天烈焰: the fire gathers over his hands; it is thrown, slow
    t = this.cur;
    this.at(t, () => { this.title('焚天烈焰', true, true, 1.8); this.sound('wardrum', { vol: 0.9 }); F.play('Spell_Simple_Enter', { once: true }); this.fireLight.intensity = 9; });
    const orb = new THREE.Group(); orb.add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10), fx.glow(0xfff0c0, 0.95)), new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), fx.glow(0xff4a10, 0.5)));
    this.at(t + 0.3, () => { F.play('Spell_Simple_Idle_Loop'); orb.position.copy(F.root.position).add(V(-0.3, 2.3, 0)); orb.scale.setScalar(0.1); this.group.add(orb); });
    this.tween(t + 0.3, t + 2.0, (k) => { orb.scale.setScalar(0.1 + k * 1.6); orb.rotation.y += 0.2; if (Math.random() < 0.5) fx.puff(orb.position.x + (Math.random() - 0.5), orb.position.y + (Math.random() - 0.5), orb.position.z, 0xff6a20, 0.2, 0.5); });
    this.shot(t, t + 2.0, () => F.root.position.clone().add(V(-2.8, 0.35, 1.8)), () => F.root.position.clone().add(V(-2.4, 0.4, 1.4)), () => F.root.position.clone().setY(2.0), null, 44);
    this.at(t + 2.0, () => { F.play('Spell_Simple_Shoot', { once: true }); this.sound('air', { vol: 0.9, rate: 0.7 }); this.speed = 0.3; });
    const oFrom = () => F.root.position.clone().add(V(-0.3, 2.3, 0));
    this.tween(t + 2.1, t + 3.1, (k) => { const a = oFrom(), b = D.root.position.clone().setY(0.9); orb.position.lerpVectors(a, b, k * 0.55); if (Math.random() < 0.7) fx.puff(orb.position.x, orb.position.y, orb.position.z, 0xff6a20, 0.25, 0.5); });
    this.shot(t + 2.0, t + 3.1, () => D.root.position.clone().add(V(-1.4, 0.5, 2.4)), null, () => orb.position.clone(), null, 42);
    // ---- the sword's qi out of the sky cuts it apart
    this.at(t + 3.0, () => { this.sound('blade', { vol: 1 }); const q = fx.missile('crescent', 0xc8dcff, true), a = orb.position.clone().add(V(0.4, 6, 0)), b = orb.position.clone(); q.position.copy(a); q.lookAt(b); q.scale.setScalar(2); this.group.add(q);
      this.tween(this.t, this.t + 0.25, (k) => { q.position.lerpVectors(a, b, k); fx.fly(q, k); if (k >= 1 && q.parent) { this.group.remove(q); this.group.remove(orb); this.burst(b, true); this.flash('#e8f0ff', 0.6); this.speed = 1; } }); });
    this.cur = t + 3.6;
    this.say(F, '誰！', { to: D, shot: 'close', dur: 1.0, anim: null, fx: () => F.play('Idle_Loop') });
    // ---- 葉無聲 comes down in the moonlight between them
    t = this.cur; const land = V(-1.0, 0, 0.35), yvt = '孤月照寒鋒，一劍落無聲。誰問天涯客，回首已忘情。', yd = this.vd('葉無聲', yvt) || 4.2, Sd = Math.max(1, (yd + 1.0) / 5.0), T = (x) => t + x * Sd;
    this.at(t, () => { Y.root.position.set(land.x, 12, land.z); Y.root.rotation.y = Math.PI / 2; this.sound('shimmer', { vol: 0.6 }); });
    this.musicAt(t, 'xiake');
    this.tween(t, T(1.2), (k) => { this.beam.position.set(land.x, 15, land.z); this.beam.material.opacity = 0.16 * k; this.key.intensity = 6 * k; });
    this.tween(T(0.6), T(5.6), (k) => { const e = 1 - Math.pow(1 - k, 2.2); Y.root.position.y = 12 * (1 - e); Y.root.rotation.y = Math.PI / 2 - Math.PI * 1.4 * (1 - e); });
    const yv = this.poem(['孤月照寒鋒', '一劍落無聲', '誰問天涯客', '回首已忘情'], T(0.9), yd / 4); this.speak(T(0.9), '葉無聲', yvt); this.at(T(6.4), () => yv.classList.add('out'));
    this.shot(t, T(2.4), V(-0.4, 0.5, 6.5), V(-0.6, 0.9, 6), () => Y.root.position.clone().setY(Math.max(1.2, Y.root.position.y + 0.9)), null, 42);
    this.shot(T(2.4), T(4.4), () => { const k = (this.t - T(2.4)) / (2 * Sd), a = 0.2 + k; return Y.root.position.clone().add(V(Math.sin(a) * 3.4, 1.3, Math.cos(a) * 3.4)); }, null, () => Y.root.position.clone().add(V(0, 1.2, 0)), null, 36);
    this.shot(T(4.4), T(6.0), () => land.clone().add(V(0.9, 0.25, 3.2)), () => land.clone().add(V(0.8, 0.3, 2.8)), () => Y.root.position.clone().add(V(0, 1.0, 0)), null, 44);
    this.at(T(5.6), () => { this.sound('miss', { vol: 0.8 }); const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.9, 40), new THREE.MeshBasicMaterial({ color: 0xdde6ff, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(land.x, 0.05, land.z); this.group.add(ring);
      this.tween(this.t, this.t + 1.4, (k) => { ring.scale.setScalar(1 + k * 6); ring.material.opacity = 0.6 * (1 - k); if (k >= 1) this.group.remove(ring); }); });
    this.tween(T(5.8), T(7.5), (k) => { this.beam.material.opacity = 0.16 * (1 - k); this.key.intensity = 6 * (1 - k * 0.6); });
    this.card(T(6.2), '<div class="ttl">冷 月 孤 劍</div><div class="nm"><span>葉無聲</span><span class="seal">天涯劍客</span></div>', 'namecard', 3.0);
    this.shot(T(6.0), T(9.6), () => land.clone().add(V(-1.6, 0.5, 4.2)), () => land.clone().add(V(-1.2, 0.7, 5.2)), () => land.clone().add(V(0.6, 1.4, 0)), null, 38);
    this.cur = T(9.8);
    this.say(F, '哪來的狂徒，也敢管本君的閒事？', { to: Y });
    this.say(Y, '此人，你殺不得。', { to: F, anim: null, after: null, shot: 'close' });
    this.say(F, '找死！', { to: Y, shot: 'close', dur: 1.1 });
    // ---- one stroke: the fireball cut through and the stroke runs on into him
    t = this.cur;
    this.at(t, () => { F.play('Spell_Simple_Shoot', { once: true }); });
    this.fireball(F.root.position.clone().add(V(-0.4, 1.5, 0)), V(-0.2, 1.4, 0.3), t + 0.25, 0.7, null, 1.4);
    this.at(t + 0.35, () => { this.sound('draw', { vol: 0.9 }); this.backSword.parent && this.backSword.parent.remove(this.backSword); Y.setWeapon(weaponDef('jian', this.style)); Y.posture = null; Y.root.rotation.y = Math.PI / 2; Y.play('Sword_Regular_A', { once: true, speed: 1.0 }); });
    this.at(t + 0.75, () => { this.speed = 0.35; this.sound('blade', { vol: 1 }); fx.ink(land.x, land.z, Math.PI / 2, { r: 1.4, w: 0.6, tilt: 0.4, life: 0.8 });
      const q = fx.missile('crescent', 0xc8dcff, true), a = land.clone().add(V(0.5, 1.3, 0)), b = F.root.position.clone().setY(1.4); q.position.copy(a); q.lookAt(b); q.scale.setScalar(1.8); this.group.add(q);
      this.tween(this.t, this.t + 0.5, (k) => { q.position.lerpVectors(a, b, k); fx.fly(q, k); if (this.ball && this.ball.parent && q.position.distanceTo(this.ball.position) < 0.6) { this.group.remove(this.ball); this.burst(this.ball.position.clone()); }
        if (k >= 1 && q.parent) { this.group.remove(q); this.clash(b, true); this.flash('#dfe8ff', 0.5); F.play('Hit_Chest', { once: true, speed: 0.8 }); this.speed = 1; } }); });
    this.move(F, t + 1.3, t + 2.0, V(3.6, 0, -0.45)); this.tween(t + 1.3, t + 2.0, () => this.auraRing && this.auraRing.position.set(F.root.position.x, 0.06, F.root.position.z));
    this.shot(t, t + 2.4, V(1.4, 1.1, 4.8), V(1.8, 1.2, 4.4), V(0.8, 1.3, 0), V(2.2, 1.2, -0.2), 40);
    this.cur = t + 2.5; this.at(this.cur, () => F.play('Idle_Loop'));
    this.say(F, '好劍法……今日暫且記下，後會有期！', { to: Y });
    // he is gone in fire
    t = this.cur; this.at(t, () => { const p = F.root.position; fx.flames(p.x, p.z, 0xff5a18, { n: 12, r: 0.8 }); this.sound('punchBig', { vol: 0.6, rate: 0.8 }); this.flash('#ff6020', 0.25); this.fireLight.intensity = 0; });
    this.at(t + 0.35, () => { F.root.visible = false; this.auraRing && this.auraRing.parent && this.auraRing.parent.remove(this.auraRing); }); this.shot(t, t + 1.4, () => F.root.position.clone().add(V(-3, 1.3, 2.5)), null, () => F.root.position.clone().setY(1.2), null, 38);
    this.cur = t + 1.5;
    // ---- the young dragon and the swordsman
    this.at(this.cur, () => { Y.root.rotation.y = -Math.PI / 2 + 0.3; Y.play('Idle_Loop'); Y.posture = 'oneBehind'; });
    this.say(D, '你……為何救我？', { to: Y, anim: null, after: null });
    this.say(Y, '……', { to: D, anim: null, after: null, shot: 'close', dur: 1.8 });
    this.at(this.cur, () => { Y.root.rotation.y = Math.PI / 2 + 0.6; });
    this.say(Y, '回去吧。', { to: D, anim: null, after: null, shot: 'two' });
    t = this.cur;
    this.shot(t, t + 7, () => land.clone().add(V(1.0, 1.2, 4)), () => land.clone().add(V(3, 4.5, 11)), () => land.clone().add(V(0, 1.2, 0)), () => land.clone().add(V(0, 0.8, 0)), 36);
    const cl = '欲知後事如何，請看下回分解。', cd = Math.max(4, this.vd('旁白', cl) + 1); this.speak(t + 1.3, '旁白', cl);
    this.card(t + 1.2, '<div class="t2">欲知後事如何　請看下回分解</div>', 'epcard', cd);
    this.at(t + cd + 2.4, () => this.finish());
    this.end = t + cd + 2.4;
  }
  tick(dt) {
    super.tick(dt);
    const t = this.t;
    for (const ch of this.cast) { if (ch !== this.Y && ch.onLook && ch.root.visible) ch.onLook(); if (ch.talking) ch.aim('neck_01', V(Math.sin(t * 6.3) * 0.06, 1, 0.08 + Math.sin(t * 4.7) * 0.07), 0.5); }   // (a puppet nods as it speaks)
    if (this.embers) for (const p of this.petals) { p.position.y += dt * 1.0 * p.userData.s; if (p.position.y > 9) p.position.y = -0.3; }
    if (this.fireLight.intensity > 0) this.fireLight.intensity *= 0.97 + Math.random() * 0.06, this.fireLight.intensity = Math.max(3, Math.min(10, this.fireLight.intensity));
  }
}
