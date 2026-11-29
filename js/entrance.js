// 劍客登場: a mysterious swordsman's arrival, after the manner of the Taiwanese puppet-theatre epics - a moonlit clifftop
// of bamboo, a lone pine and drifting mist; a beam of moonlight from the sky; a melancholy young swordsman in white,
// long hair down his back, his sword across it, one hand behind him, turning slowly as he comes down out of the night,
// ribbons streaming above him and plum petals falling; his verse brushed down the screen line by line; a ring of mist
// as he touches down; his lowered eyes, close; the sword drawn and one stroke of qi that cuts the bamboo; his name.
// (A film on the duel's machinery: the same timeline, shots and recording; its own stage and cast.)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Cinema } from './cinema.js?v=20';
import { Character } from './rig/rig.js?v=84';
import { dressAny, wear } from './rig/looks.js?v=86';
import { costume } from './rig/hanfu.js?v=58';
import { weaponDef, weaponStyle, build } from './rig/weapons.js?v=85';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (k) => k * k * (3 - 2 * k);
// a soft round glow (moon halo, mist, the beam's foot) drawn once
function glowTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}

export class Entrance extends Cinema {
  constructor(g) { super(g); this.music = 'xiake'; this.ribbons = []; this.petals = []; this.mists = []; }
  async build() {
    const g = this.g, G = this.group; g.scene.add(G);
    this.bg0 = g.scene.background; this.fog0 = g.scene.fog; g.scene.background = new THREE.Color(0x0b1224); g.scene.fog = new THREE.Fog(0x0b1224, 14, 48);
    // moonlight from behind and above (a rim of light round him), the sky's dim blue over all
    this.sun0 = { p: g.sun.position.clone(), i: g.sun.intensity, c: g.sun.color.clone() }; g.sun.position.set(-3, 16, -12); g.sun.target.position.set(0, 0, 0); g.sun.intensity = 1.6; g.sun.color.set(0xa8bcff);
    const sc = g.sun.shadow.camera; Object.assign(sc, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 }); sc.updateProjectionMatrix();
    this.hemi = g.hemi || g.scene.children.find((o) => o.isHemisphereLight); if (this.hemi) { this.hemi0 = { i: this.hemi.intensity, c: this.hemi.color.clone(), gc: this.hemi.groundColor.clone() }; this.hemi.intensity = 0.75; this.hemi.color.set(0x6a7cb8); this.hemi.groundColor.set(0x141420); }
    this.key = new THREE.PointLight(0xdfe8ff, 0, 9, 1.5); G.add(this.key);   // (the beam's light on him as he comes down)
    // the clifftop: rock under foot, falling away into mist
    const tl = new THREE.TextureLoader(), rock = tl.load('assets/battle/tex/rocky_ground.jpg'); rock.wrapS = rock.wrapT = THREE.RepeatWrapping; rock.repeat.set(6, 6); rock.colorSpace = THREE.SRGBColorSpace;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(9, 7, 3, 40, 1), [new THREE.MeshLambertMaterial({ color: 0x3a3a44 }), new THREE.MeshLambertMaterial({ map: rock, color: 0x9a9aa8 }), new THREE.MeshLambertMaterial({ color: 0x3a3a44 })]);
    top.position.y = -1.5; top.receiveShadow = true; G.add(top);
    // the moon, its halo, the stars
    const moon = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), new THREE.MeshBasicMaterial({ color: 0xf6efd8, fog: false })); moon.position.set(-4, 15, -42); G.add(moon); this.moon = moon;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(220,228,255,0.55)', 'rgba(120,140,220,0)'), fog: false, depthWrite: false, transparent: true })); halo.scale.set(26, 26, 1); halo.position.copy(moon.position).add(V(0, 0, -0.5)); G.add(halo);
    const sp = []; for (let i = 0; i < 500; i++) { const a = Math.random() * 6.28, e = 0.15 + Math.random() * 1.2, r = 60; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); G.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdde4ff, size: 0.18, fog: false })));
    // bamboo behind him, a lone pine leaning over the edge, rocks
    try {
      const M = await (await fetch('assets/battle/manifest.json')).json(), L = new GLTFLoader(), load = (k) => new Promise((res) => L.load('assets/battle/' + M.props[k].file, (gl) => res(gl.scene), undefined, () => res(null)));
      const [bamboo, pine, rk] = await Promise.all([load('bamboo'), load('pine_crooked'), load('rock_tall')]);
      const put = (src, x, z, s, ry = Math.random() * 6.28) => { if (!src) return; const o = src.clone(); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; for (const mt of [m.material].flat()) if ('metalness' in mt) { mt.metalness = 0; mt.roughness = 0.95; } } }); o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(s); G.add(o); return o; };
      for (let i = 0; i < 11; i++) put(bamboo, -6.5 + i * 0.9 + Math.sin(i * 2.1) * 0.4, -5.5 - Math.cos(i * 1.7) * 1.1, 1 + (i % 3) * 0.12);
      const p = put(pine, 6.4, -2.2, 2.6, 0.6); if (p) p.rotation.z = -0.18;
      for (const [x, z, s] of [[-7, 2, 1.4], [7.4, 3, 1.1], [-5, -3.6, 0.9]]) put(rk, x, z, s);
    } catch (e) { /* scenery only */ }
    // the bamboo his stroke will cut: green stalks, each in two
    this.stalks = []; const bm = new THREE.MeshLambertMaterial({ color: 0x5a8a3a }), nm = new THREE.MeshLambertMaterial({ color: 0x4a6a2a });
    for (let i = 0; i < 5; i++) { const x = 3.3 + i * 0.35, z = -1.6 - (i % 2) * 0.4, low = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 1.4, 8), bm), hi = new THREE.Group(), up = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 2.6, 8), bm);
      low.position.set(x, 0.7, z); low.castShadow = true; up.position.y = 1.3; up.castShadow = true; hi.add(up); for (let k = 0; k < 3; k++) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 8), nm); n.position.y = 0.5 + k * 0.8; hi.add(n); }
      hi.position.set(x, 1.4, z); G.add(low, hi); this.stalks.push(hi); }
    // the beam of moonlight down from the sky
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.2, 30, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xbcd0ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    beam.position.y = 15; G.add(beam); this.beam = beam;
    // mist low over the rock and below the edge
    const mt = glowTex('rgba(200,210,240,0.5)', 'rgba(200,210,240,0)');
    for (let i = 0; i < 26; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, transparent: true, depthWrite: false, opacity: 0.35 + Math.random() * 0.25 })); const a = Math.random() * 6.28, r = 5 + Math.random() * 9; m.position.set(Math.cos(a) * r, -0.6 + Math.random() * 1.4, Math.sin(a) * r); m.scale.setScalar(5 + Math.random() * 5); m.userData.v = (Math.random() - 0.5) * 0.25; G.add(m); this.mists.push(m); }
    // plum petals on the wind
    const pm = [0xf6dce4, 0xffffff, 0xf0c4d0].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
    for (let i = 0; i < 160; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.035, 5), pm[i % 3]); p.position.set((Math.random() - 0.5) * 22, Math.random() * 14, (Math.random() - 0.5) * 16); p.userData = { s: 0.5 + Math.random(), ph: Math.random() * 6.28 }; G.add(p); this.petals.push(p); }
    // the swordsman
    this.Y = await this.youth(); this.cast = [this.Y];
    this.overlay();
  }
  async youth() {
    const ch = new Character(this.g.lib, 'male');
    await dressAny(ch, { role: 'hero', seed: 2024, hair: 'Hair_Long', noBeard: true, age: 'youth', shape: { height: 1.05, build: 0.85, shoulders: 1.0, head: 0.97 } });
    ch.clearProps(); costume(ch, { len: 0.96, color: 0xeef0f6, trim: 0x5a6a92, cuff: 'wide', pants: 0xdfe2ea, belt: 0x5a6a92, boot: 'boot', bootColor: 0x2a2e3a, inner: 0xffffff });
    wear(ch, 'hairtail', 0x0e0c10); wear(ch, 'crown', 0xd8dce8);
    // his sword across his back, the hilt over the right shoulder
    this.style = weaponStyle({ id: 4096, base: 'jian4', rarity: 4, name: '冷月寒霜劍', level: 30 });
    const sw = build.jian(this.style); sw.rotation.z = Math.PI + 0.55; this.backSword = ch.attach('spine_03', sw, { u: 0.3, f: -0.17, r: 0.04 }); sw.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    ch.root.position.set(0, 14, 0); ch.root.rotation.y = 0; ch.posture = 'oneBehind'; ch.straight = 0.6; ch.play('Idle_Loop'); this.group.add(ch.root);
    // ribbons: two from the waist, a long shawl from the shoulders, pale blue and white
    this.ribbon(ch, 'pelvis', V(0.16, 0, 0.02), 1.7, 0.09, 0xb8c8ec); this.ribbon(ch, 'pelvis', V(-0.16, 0, 0.02), 1.5, 0.09, 0xb8c8ec);
    this.ribbon(ch, 'upperarm_r', V(0, 0, 0), 2.1, 0.13, 0xf4f6ff, 1.3); this.ribbon(ch, 'upperarm_l', V(0, 0, 0), 2.1, 0.13, 0xf4f6ff, 2.1);
    return ch;
  }
  // a ribbon: a strip from a point on the body, each joint following the one before it, streaming away from the way he
  // moves (upward as he comes down), lifted and waved by the wind
  ribbon(ch, bone, off, len, wid, color, ph = 0) {
    const N = 18, geo = new THREE.PlaneGeometry(wid, len, 1, N), m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
    m.frustumCulled = false; m.castShadow = true; this.group.add(m); const pts = Array.from({ length: N + 1 }, () => new THREE.Vector3());
    this.ribbons.push({ ch, bone, off, len, wid, m, pts, N, ph, init: false });
  }
  flowRibbons(dt) {
    const t = this.t;
    for (const R of this.ribbons) {
      const a = R.ch.bones[R.bone].localToWorld(R.off.clone()), seg = R.len / R.N, vel = this.vel || V(0, 0, 0);
      if (!R.init) { R.pts.forEach((p, i) => p.copy(a).add(V(0, -i * seg, 0))); R.init = true; }
      R.pts[0].copy(a);
      for (let i = 1; i <= R.N; i++) {
        const k = i / R.N, wind = V(0.5 + Math.sin(t * 1.3 + R.ph + k * 3) * 0.6, 0.1 + Math.sin(t * 2.1 + R.ph * 2 + k * 5) * 0.35, -0.6 + Math.cos(t * 1.7 + R.ph + k * 4) * 0.5);
        const pull = V(0, -0.55, 0).add(wind).add(V(0.5, 0, 0.2)).addScaledVector(vel, -0.14).normalize();   // (gravity, wind, and his own motion streaming it behind)
        const want = R.pts[i - 1].clone().addScaledVector(pull, seg); R.pts[i].lerp(want, Math.min(1, dt * 7 + 0.05));
        R.pts[i].sub(R.pts[i - 1]).setLength(seg).add(R.pts[i - 1]);   // (its length kept)
      }
      const pos = R.m.geometry.attributes.position, cam = this.g.camera.position;
      for (let i = 0; i <= R.N; i++) { const p = R.pts[i], d = (R.pts[Math.min(R.N, i + 1)].clone().sub(R.pts[Math.max(0, i - 1)])).normalize(), side = d.clone().cross(cam.clone().sub(p)).normalize().multiplyScalar(R.wid / 2 * (1 - i / R.N * 0.4));
        const row = R.N - i; pos.setXYZ(row * 2, p.x - side.x, p.y - side.y, p.z - side.z); pos.setXYZ(row * 2 + 1, p.x + side.x, p.y + side.y, p.z + side.z); }
      pos.needsUpdate = true; R.m.geometry.computeVertexNormals();
    }
  }
  tick(dt) {
    const Y = this.Y, p = Y.root.position;
    this.vel = this._last ? p.clone().sub(this._last).divideScalar(Math.max(1e-3, dt)) : V(0, 0, 0); this._last = p.clone();
    this.flowRibbons(dt);
    this.key.position.copy(p).add(V(0.6, 2.4, 1.6));
    for (const q of this.petals) { const u = q.userData; q.position.x += dt * (0.7 + Math.sin(this.t + u.ph) * 0.4) * u.s; q.position.y -= dt * 0.45 * u.s; q.position.z += Math.sin(this.t * 0.8 + u.ph) * dt * 0.3; q.rotation.x += dt * 2.4 * u.s; q.rotation.y += dt * 1.7;
      if (q.position.y < -0.5 || q.position.x > 12) q.position.set(-12 + Math.random() * 4, 4 + Math.random() * 10, (Math.random() - 0.5) * 16); }
    for (const m of this.mists) { m.position.x += m.userData.v * dt; }
    if (Y.onLook) Y.onLook();
  }
  poem(lines, t0, gap) {
    const box = document.createElement('div'); box.className = 'poem'; this.dom.querySelector('.titles').append(box);
    lines.forEach((ln, i) => this.at(t0 + i * gap, () => { const s = document.createElement('span'); s.textContent = ln; box.append(s); this.sound('chime', { vol: 0.25, rate: 0.8 + i * 0.06 }); }));
    return box;
  }
  script() {
    const Y = this.Y, fx = this.g.fx, at = (x, y, z) => () => Y.root.position.clone().add(V(x, y, z)), look = (y) => () => Y.root.position.clone().add(V(0, y, 0));
    // 0-3: the night sky, the moon; the beam comes down
    this.at(0.1, () => this.sound('gong', { vol: 0.35, rate: 0.85 }));
    this.tween(0.8, 3.2, (k) => { this.beam.material.opacity = 0.16 * k; this.key.intensity = 6 * k; });
    this.shot(0, 3.2, V(2, 4, 13), V(1.2, 2.6, 11), V(-3, 13, -30), V(0, 9, 0), 40);
    // 3-9.6: he comes down, turning slowly, one hand behind him; his verse line by line
    this.tween(3, 9.6, (k) => { const e = 1 - Math.pow(1 - k, 2.2); Y.root.position.y = 14 * (1 - e); Y.root.rotation.y = -Math.PI * 1.6 * (1 - e) + 0.35; });
    this.at(3.2, () => this.sound('shimmer', { vol: 0.5 }));
    const verse = this.poem(['孤月照寒鋒', '一劍落無聲', '誰問天涯客', '回首已忘情'], 3.6, 1.45);
    this.shot(3.2, 5.6, V(0.8, 0.6, 9), V(0.6, 1.2, 8.2), look(0.9), look(1.0), 40);
    this.shot(5.6, 7.8, () => { const k = (this.t - 5.6) / 2.2, a = 0.3 + k * 1.1; return Y.root.position.clone().add(V(Math.sin(a) * 3.6, 1.4 - k * 0.3, Math.cos(a) * 3.6)); }, null, look(1.25), null, 36);
    this.shot(7.8, 9.9, V(1.2, 0.25, 3.6), V(1.0, 0.3, 3.2), look(0.9), look(1.25), 44);
    // 9.6: he touches down: a ring of mist, the petals scattered, the beam fading
    this.at(9.55, () => { this.sound('miss', { vol: 0.8 }); this.sound('chime', { vol: 0.5, rate: 0.7 });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.9, 40), new THREE.MeshBasicMaterial({ color: 0xdde6ff, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.05, 0); this.group.add(ring);
      this.tween(this.t, this.t + 1.4, (k) => { ring.scale.setScalar(1 + k * 6); ring.material.opacity = 0.6 * (1 - k); if (k >= 1) this.group.remove(ring); });
      for (const q of this.petals) if (q.position.distanceTo(Y.root.position) < 4) q.position.add(q.position.clone().sub(Y.root.position).setY(0.3).normalize().multiplyScalar(0.6)); });
    this.tween(9.6, 11.5, (k) => { this.beam.material.opacity = 0.16 * (1 - k); this.key.intensity = 6 * (1 - k * 0.7); });
    this.at(10.8, () => verse.classList.add('out'));
    // 9.9-12.2: his face, close, the eyes lowered
    this.at(9.9, () => { Y.onLook = () => Y.aim('neck_01', V(0.12, 1, 0.42), 0.55); });
    this.shot(9.9, 12.2, at(0.55, 1.62, 1.25), at(0.42, 1.62, 0.95), look(1.56), look(1.58), 28);
    // 12.2-14.6: he draws, and one stroke of qi cuts the bamboo
    this.at(12.2, () => { Y.onLook = null; this.sound('draw', { vol: 0.9 }); this.backSword.parent && this.backSword.parent.remove(this.backSword); Y.setWeapon(weaponDef('jian', this.style)); Y.posture = null; Y.root.rotation.y = 0.9; Y.play('Sword_Regular_A', { once: true, speed: 0.8 }); });
    this.at(12.65, () => { this.sound('blade', { vol: 0.8 }); fx.ink(0, 0, 0.9, { r: 1.3, w: 0.55, tilt: 0.3, life: 0.7 });
      const o = fx.missile('crescent', 0xc8dcff, true), a = V(0.4, 1.3, 0.2), b = V(3.9, 1.4, -1.8); o.position.copy(a); o.lookAt(b); o.scale.setScalar(1.5); this.group.add(o);
      this.tween(this.t, this.t + 0.45, (k) => { o.position.lerpVectors(a, b, k); fx.fly(o, k); if (k >= 1 && o.parent) { this.group.remove(o); this.cut(); } }); });
    this.shot(12.2, 13.2, V(-1.8, 1.4, 3.2), V(-1.6, 1.45, 2.9), V(0.5, 1.2, 0), V(0.8, 1.25, -0.3), 38);
    this.shot(13.2, 14.6, V(1.0, 1.3, 2.6), V(1.3, 1.5, 2.4), V(3.8, 1.5, -1.8), V(3.8, 1.0, -1.8), 38);
    this.at(13.9, () => { Y.root.rotation.y = 0.15; Y.posture = 'oneBehind'; Y.play('Idle_Loop'); });
    // 14.6-20: he stands with the moon behind him; his name
    this.shot(14.6, 20.5, V(0.9, 0.45, 5.6), V(1.6, 0.7, 7.2), V(0.1, 1.55, 0), V(0, 1.8, 0), 38);
    this.at(15.4, () => { this.flash('#dfe8ff', 0.35); this.sound('gong', { vol: 0.5 }); const n = document.createElement('div'); n.className = 'namecard';
      n.innerHTML = '<div class="ttl">冷 月 孤 劍</div><div class="nm"><span>葉無聲</span><span class="seal">天涯劍客</span></div>'; this.dom.querySelector('.titles').append(n); });
    this.at(20.5, () => this.finish());
    this.end = 20.5;
  }
  // the qi meets the bamboo: the stalks' tops slide off and fall, leaves burst
  cut() {
    this.sound('blade', { vol: 0.7, rate: 1.3 }); this.sound('fall', { vol: 0.4 }); this.shake = 0.12;
    this.stalks.forEach((s, i) => { const dir = i % 2 ? 1 : -1, t0 = this.t + i * 0.05, x0 = s.position.x;
      this.tween(t0, t0 + 1.3, (k) => { const e = k * k; s.rotation.z = -dir * e * 1.45; s.rotation.x = e * 0.3; s.position.x = x0 + dir * e * 0.5; s.position.y = 1.4 - e * 1.25; }); });
    for (let i = 0; i < 30; i++) { const l = this.petals[i]; l.position.set(3.8 + (Math.random() - 0.5), 2 + Math.random() * 2, -1.8 + (Math.random() - 0.5)); }
    this.g.fx.spark(3.9, 1.4, -1.8, 0xe0ecff);
  }
  restore() {
    const g = this.g; g.sun.color.copy(this.sun0.c);
    if (this.hemi && this.hemi0) { this.hemi.intensity = this.hemi0.i; this.hemi.color.copy(this.hemi0.c); this.hemi.groundColor.copy(this.hemi0.gc); }
  }
}
