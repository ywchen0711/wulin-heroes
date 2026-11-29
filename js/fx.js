// Effects: projectiles' looks (a crescent of sword-qi, a dart, a gust from a fan), rings and arcs where a skill lands,
// dust trails, smoke, sparks where a blow strikes, rings under champions' feet. Each lives a set time and fades.
import * as THREE from 'three';
import { build } from './rig/weapons.js?v=79';

const add = (scene, o) => { scene.add(o); return o; };
export class FX {
  constructor(scene) { this.scene = scene; this.list = []; }
  spawn(o, life, step) { this.scene.add(o); this.list.push({ o, life, t: 0, step }); return o; }
  update(dt) {
    for (const f of this.list) { f.t += dt; const k = f.t / f.life; if (f.step) f.step(f.o, k, dt); }
    this.list = this.list.filter((f) => { if (f.t < f.life) return true; this.scene.remove(f.o); f.o.traverse?.((c) => { if (c.geometry) c.geometry.dispose(); }); return false; });
  }
  glow(c, op = 0.85) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); }
  // what a projectile looks like
  bolt(kind, color) {
    if (kind === 'crescent') { const m = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.09, 4, 18, Math.PI), this.glow(color)); m.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(m); m.rotation.z = Math.PI / 2; return g; }
    if (kind === 'dart') { const d = build.dart(); d.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(d); if (color && color !== 0xd0d8e0) { const tr = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), this.glow(color, 0.6)); g.add(tr); } return g; }
    if (kind === 'wind') { const m = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 5, 16, Math.PI * 1.4), this.glow(color, 0.7)); const g = new THREE.Group(); g.add(m); g.userData.spin = m; return g; }
    if (kind === 'fireball') { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), this.glow(color)); const g = new THREE.Group(); g.add(m); return g; }
    if (kind === 'palm') { const g = new THREE.Group(), m = this.glow(color, 0.75); const pad = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), m); g.add(pad);
      for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.42), m); f.position.set(-0.27 + i * 0.18, 0.5, 0); g.add(f); } const th = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.34), m); th.position.set(0.5, 0.05, 0); th.rotation.z = -0.8; g.add(th);
      g.children.forEach((c) => (c.position.z = 0)); const w = new THREE.Group(); g.position.y = -0.2; w.add(g); return w; }
    return new THREE.Group();
  }
  // 水墨: a dry brush's stroke as a texture (white, tinted by the material): streaks along it, ragged at the edges, the
  // tail thinning away - painted in as the blade passes, then fading
  inkTex() {
    if (this._ink) return this._ink; const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    for (let i = 0; i < 110; i++) { const y = 32 + (Math.random() - 0.5) * 56 * Math.sqrt(Math.random()), a0 = Math.random() * 60, len = 110 + Math.random() * 150;
      x.strokeStyle = `rgba(255,255,255,${0.12 + Math.random() * 0.4})`; x.lineWidth = 1 + Math.random() * 5; x.beginPath(); x.moveTo(a0, y); x.quadraticCurveTo(a0 + len / 2, y + (Math.random() - 0.5) * 5, Math.min(256, a0 + len), y + (Math.random() - 0.5) * 3); x.stroke(); }
    const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, 'rgba(0,0,0,0.85)'); g.addColorStop(0.85, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
    x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, 256, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (this._ink = t);
  }
  // a strip along an arc (radius r, width w, angle wide, centred ahead +z), or straight ahead (angle 0: from r to r + len)
  strip(r, w, angle, len = 0, seg = 28) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) { const k = i / seg, t = 0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.15 + k * 0.85)), hw = w * t / 2;
      if (angle) { const a = -angle / 2 + angle * k, s = Math.sin(a), c = Math.cos(a); pos.push(s * (r - hw), 0, c * (r - hw), s * (r + hw), 0, c * (r + hw)); }
      else { const z = r + len * k; pos.push(-hw, 0, z, hw, 0, z); }
      uv.push(k, 0, k, 1); if (i < seg) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  // a stroke: ink, with a faint pale edge of qi; tilted (a slanting cut), painted in over the first part of its life
  ink(x, z, face, { r = 1.3, w = 0.55, angle = Math.PI * 0.85, len = 0, y = 1.05, tilt = 0, life = 0.5, big = false } = {}) {
    const geo = this.strip(r, w, angle, len), n = geo.index.count, g = new THREE.Group();
    const ink = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.inkTex(), color: 0x0e1018, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
    const qi = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.inkTex(), color: big ? 0xffe6a0 : 0xd8e8ff, transparent: true, opacity: big ? 0.55 : 0.3, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    qi.scale.setScalar(0.96); qi.position.y = 0.01; g.add(ink, qi); g.position.set(x, y, z); g.rotation.set(0, face, 0); g.rotateZ(tilt); if (big) g.scale.setScalar(1.35);
    return this.spawn(g, life, (o, k) => { const d = Math.min(1, k / 0.3); geo.setDrawRange(0, Math.ceil(n * d / 6) * 6); const f = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55; ink.material.opacity = 0.85 * f; qi.material.opacity = (big ? 0.55 : 0.3) * f; o.scale.multiplyScalar(1.004); });
  }
  ring(x, z, r, color, life = 0.45, y = 0.15) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), this.glow(color)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z);
    return this.spawn(m, life, (o, k) => { o.scale.setScalar(0.3 + k * r); o.material.opacity = 0.9 * (1 - k); });
  }
  arc(x, z, face, r, angle, color, life = 0.35) {
    const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.35, r, 30, 1, -angle / 2, angle), this.glow(color, 0.7)); m.rotation.x = -Math.PI / 2;
    const g = new THREE.Group(); g.add(m); g.position.set(x, 0.6, z); g.rotation.y = face - Math.PI / 2;
    return this.spawn(g, life, (o, k) => { m.material.opacity = 0.75 * (1 - k); o.scale.setScalar(0.7 + k * 0.4); });
  }
  thrust(x, z, face, len, color) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.35, len, 6, 1, true), this.glow(color, 0.6)); m.rotation.x = Math.PI / 2; m.position.z = len / 2;
    const g = new THREE.Group(); g.add(m); g.position.set(x, 1.1, z); g.rotation.y = face;
    return this.spawn(g, 0.25, (o, k) => { m.material.opacity = 0.6 * (1 - k); o.scale.set(1 - k * 0.5, 1 - k * 0.5, 0.6 + k * 0.5); });
  }
  dust(x, z, color = 0xc8a878, n = 6, size = 0.5) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(size * (0.6 + Math.random() * 0.6), 6, 5), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false }));
      const a = Math.random() * 6.28, v = 0.6 + Math.random(); m.position.set(x, 0.3, z);
      this.spawn(m, 0.8 + Math.random() * 0.4, (o, k, dt) => { o.position.x += Math.cos(a) * v * dt; o.position.z += Math.sin(a) * v * dt; o.position.y += dt * 0.5; o.scale.setScalar(1 + k * 1.5); o.material.opacity = 0.5 * (1 - k); });
    }
  }
  smoke(x, z, r) { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, d = Math.random() * r; this.dust(x + Math.cos(a) * d, z + Math.sin(a) * d, 0x8a8a8a, 1, 0.9); } }
  spark(x, y, z, color = 0xffe0a0) {
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), this.glow(color)); m.position.set(x, y, z);
      const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).normalize(); m.lookAt(m.position.clone().add(d));
      this.spawn(m, 0.25, (o, k, dt) => { o.position.addScaledVector(d, dt * 7); o.material.opacity = 1 - k; });
    }
  }
  // something falling out of the sky onto a spot: a sword, a ball of fire, a needle, a giant palm, a puff of poison, a ghost
  fall(x, z, kind, color, size = 1) {
    let o;
    if (kind === 'sword' || kind === 'saber') { o = new THREE.Group(); const w = kind === 'sword' ? build.jian() : build.dao(); w.rotation.x = Math.PI; w.scale.setScalar(1.6); o.add(w);
      }
    else if (kind === 'needle' || kind === 'blade') { o = new THREE.Mesh(new THREE.ConeGeometry(kind === 'needle' ? 0.04 : kind === 'blade' ? 0.6 : 0.12, kind === 'needle' ? 0.8 : kind === 'blade' ? 3.4 : 1.6, 4), this.glow(color)); o.rotation.x = Math.PI; }
    else if (kind === 'palm') { o = this.bolt('palm', color); o.rotation.x = -Math.PI / 2; o.scale.setScalar(size * 2.4); }
    else if (kind === 'cloud') { this.dust(x, z, color, 5, 1.1); return; }
    else if (kind === 'spirit') { o = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), this.glow(color, 0.7)); o.scale.y = 1.8; }
    else { o = new THREE.Mesh(new THREE.SphereGeometry(0.4 * Math.max(1, size * 0.5), 10, 8), this.glow(color)); }
    const fromUp = kind !== 'spirit', y0 = fromUp ? 9 : -0.5, y1 = fromUp ? (kind === 'palm' ? 0.2 : 0.4) : 2.2;
    o.position.set(x, y0, z);
    this.spawn(o, 0.32, (m, k) => { m.position.y = y0 + (y1 - y0) * Math.min(1, k * 1.3); if (m.material) m.material.opacity = k > 0.8 ? (1 - k) * 4 : 0.85; });
    setTimeout(() => { this.spark(x, 0.4, z, color); if (kind === 'fire' || kind === 'palm' || kind === 'blade') this.dust(x, z, kind === 'fire' ? 0xff7030 : 0xd8c098, kind === 'fire' ? 3 : 8, 0.6); }, 260);
  }
  // things that fly at a target, by school: a flying sword (its blade's own model) with a pale streak, darts spinning on
  // their axis, a palm of qi growing as it goes and leaving ripples, a crescent of blade-qi, a gust from a fan, a fireball
  missile(kind, color, big = false) {
    const g = new THREE.Group(), add = (o) => (g.add(o), o);
    if (kind === 'sword' || kind === 'saber') { const w = add(kind === 'sword' ? build.jian() : build.dao()); w.rotation.x = Math.PI / 2; w.position.z = -0.4; w.scale.setScalar(big ? 1.5 : 1.25);
      const st = add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.01, 0.7, 6, 1, true), this.glow(big ? 0xffe6a0 : 0xd8e8ff, 0.3))); st.rotation.x = Math.PI / 2; st.position.z = -0.9; g.userData.kind = 'sword'; }
    else if (kind === 'dart') { const d = add(build.dart()); d.rotation.x = Math.PI / 2; d.scale.setScalar(1.3); const st = add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.005, 1.1, 5, 1, true), this.glow(0xffffff, 0.4))); st.rotation.x = Math.PI / 2; st.position.z = -0.7; g.userData.spin = d; }
    else if (kind === 'qi') { const core = add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), this.glow(0xffffff, 0.9))); const halo = add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), this.glow(color, 0.45)));
      const p = add(this.bolt('palm', color)); p.scale.setScalar(big ? 1.8 : 1.2); g.userData.grow = [core, halo, p]; g.userData.ripple = color; }
    else if (kind === 'crescent') { const m = add(new THREE.Mesh(new THREE.TorusGeometry(big ? 1.1 : 0.8, 0.08, 4, 20, Math.PI), this.glow(0xeef4ff, 0.8))); m.rotation.z = Math.PI / 2; m.rotation.y = Math.PI / 2;
      const m2 = add(new THREE.Mesh(new THREE.TorusGeometry(big ? 1.0 : 0.72, 0.16, 4, 20, Math.PI), new THREE.MeshBasicMaterial({ color: 0x0e1018, transparent: true, opacity: 0.55, depthWrite: false }))); m2.rotation.copy(m.rotation); }
    else if (kind === 'wind') { const m = add(new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 5, 16, Math.PI * 1.4), this.glow(color, 0.75))); m.rotation.x = Math.PI / 2; g.userData.spin = m; }
    else if (kind === 'fire') { add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), this.glow(0xfff0c0, 0.95))); add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), this.glow(color, 0.5))); g.userData.smoke = color; }
    else { add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), this.glow(color))); add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), this.glow(color, 0.35))); }
    return g;
  }
  // its flight, k from 0 to 1 (spin, growth, ripples left behind)
  fly(o, k, dt = 0.016) { const u = o.userData;
    if (u.spin) u.spin.rotation.z += 0.9;
    if (u.smoke && Math.random() < 0.7) this.puff(o.position.x, o.position.y, o.position.z, Math.random() < 0.5 ? u.smoke : 0x40342c, 0.35);
    if (u.grow) { const s = 0.6 + k * 0.9; u.grow.forEach((m) => m.scale.setScalar(s * (m.userData.base || (m.userData.base = m.scale.x)))); }
    if (u.ripple && (u.rt = (u.rt || 0) + dt) > 0.05) { u.rt = 0; const r = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.45, 28), this.glow(u.ripple, 0.6)); r.position.copy(o.position); r.quaternion.copy(o.quaternion); this.spawn(r, 0.35, (m, q) => { m.scale.setScalar(1 + q * 2.2); m.material.opacity = 0.6 * (1 - q); }); }
  }
  // a puff of smoke or flame in the air, swelling and rising as it fades
  puff(x, y, z, color, size = 0.4, life = 0.55) { const m = new THREE.Mesh(new THREE.SphereGeometry(size, 7, 5), this.glow(color, 0.55)); m.position.set(x, y, z);
    return this.spawn(m, life, (o, k) => { o.scale.setScalar(1 + k * 1.4); o.position.y += 0.012; o.material.opacity = 0.55 * (1 - k); }); }
  // a meteor of fire coming down at a slant, smoking, and the crater's flash
  meteor(x, z, color = 0xff6020, big = false) {
    const g = new THREE.Group(), a = Math.random() * Math.PI * 2, s = new THREE.Vector3(x + Math.cos(a) * 4, 7.5, z + Math.sin(a) * 4), e = new THREE.Vector3(x, 0.3, z);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(big ? 0.45 : 0.3, 10, 8), this.glow(0xfff0c0, 0.95)), new THREE.Mesh(new THREE.SphereGeometry(big ? 0.8 : 0.55, 10, 8), this.glow(color, 0.5)));
    this.spawn(g, 0.42, (o, k) => { o.position.lerpVectors(s, e, Math.min(1, k * 1.15)); if (Math.random() < 0.8) this.puff(o.position.x, o.position.y, o.position.z, Math.random() < 0.5 ? color : 0x3a302a, 0.3); });
    setTimeout(() => { this.ring(x, z, big ? 3 : 2, color, 0.5); this.spark(x, 0.4, z, 0xffe0a0); this.dust(x, z, 0x4a3a30, big ? 10 : 6, 0.7); for (let i = 0; i < 5; i++) this.puff(x + (Math.random() - 0.5), 0.5 + Math.random() * 0.6, z + (Math.random() - 0.5), color, 0.45, 0.7); }, 360);
  }
  // spikes bursting from the ground (ice, stone), a ring of them or a cluster, then sinking back
  spikes(x, z, color = 0xc8ecff, { n = 7, r = 1.0, h = 1.2 } = {}) {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = r * (0.4 + Math.random() * 0.7), hh = h * (0.6 + Math.random() * 0.7);
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.24 + Math.random() * 0.16, hh, 5), new THREE.MeshLambertMaterial({ color, transparent: true, emissive: color, emissiveIntensity: 0.25 }));
      m.rotation.set((Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6); m.castShadow = true; const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      this.spawn(m, 1.0, (o, k) => { const up = Math.min(1, k * 7), down = k > 0.7 ? (k - 0.7) / 0.3 : 0; o.position.set(px, -hh / 2 + hh * up * (1 - down) * 0.95, pz); o.material.opacity = 1 - down; }); }
    this.dust(x, z, 0xd8d0c0, 6, 0.6);
  }
  // pillars of flame round a spot, flickering up and dying down
  flames(x, z, color = 0xff6020, { n = 8, r = 1.6 } = {}) {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, m = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.8, 7, 1, true), this.glow(i % 2 ? color : 0xffc040, 0.7));
      this.spawn(m, 0.8, (o, k) => { const s = Math.sin(Math.min(1, k * 1.3) * Math.PI) * (0.85 + Math.random() * 0.3); o.scale.set(s, Math.max(0.01, s), s); o.position.set(px, 0.9 * s, pz); o.material.opacity = 0.7 * (1 - k * 0.6); });
      if (i % 2 === 0) setTimeout(() => this.puff(px, 1.4, pz, 0x3a302a, 0.35, 0.8), 200); }
  }
  // a whirlwind: rings spinning up round a column
  tornado(x, z, color = 0xe8f0e0, h = 3) {
    for (let i = 0; i < 7; i++) { const t = i / 6, m = new THREE.Mesh(new THREE.TorusGeometry(0.35 + t * 0.9, 0.05, 4, 22, Math.PI * 1.5), this.glow(color, 0.55)); m.rotation.x = Math.PI / 2;
      this.spawn(m, 1.0, (o, k) => { o.position.set(x, 0.2 + t * h * (0.6 + k * 0.4), z); o.rotation.z += 0.35 + t * 0.1; o.scale.setScalar(0.6 + k * 0.6); o.material.opacity = 0.55 * Math.sin(Math.min(1, k * 1.2) * Math.PI); }); }
    this.dust(x, z, 0xd8c8a0, 8, 0.8);
  }
  // a mist (poison, smoke) creeping low over the ground
  cloud(x, z, color = 0x70d050, r = 1.6) {
    for (let i = 0; i < 12; i++) { const a = Math.random() * Math.PI * 2, d = Math.random() * r, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, s = 0.5 + Math.random() * 0.5;
      const m = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), this.glow(i % 3 ? color : 0x2a3a20, 0.4)); m.scale.y = 0.55;
      this.spawn(m, 1.6 + Math.random() * 0.6, (o, k) => { o.position.set(px + Math.cos(a) * k * 0.6, 0.35 + k * 0.25, pz + Math.sin(a) * k * 0.6); o.scale.set(1 + k, 0.55 + k * 0.4, 1 + k); o.material.opacity = 0.4 * Math.sin(Math.min(1, k * 1.4) * Math.PI); }); }
  }
  // one great blade of qi cleaving down, and the ground split along it
  cleave(x, z, face, color = 0xeef4ff, dust = 1) {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.3, 4, 24, Math.PI * 0.7), this.glow(color, 0.95)); g.add(m); g.position.set(x, 0.2, z); const inkB = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.42, 4, 24, Math.PI * 0.7), new THREE.MeshBasicMaterial({ color: 0x0e1018, transparent: true, opacity: 0.5, depthWrite: false })); m.add(inkB); g.rotation.y = face + Math.PI / 2;
    this.spawn(g, 0.32, (o, k) => { m.rotation.z = Math.PI * 0.35 - k * Math.PI * 0.9; m.material.opacity = 0.85 * (1 - k * 0.5); });
    setTimeout(() => { this.ink(x - Math.sin(face) * 1.6, z - Math.cos(face) * 1.6, face, { r: 0, w: 0.5, angle: 0, len: 3.4, y: 0.06, life: 1.4, big: true }); this.dust(x, z, 0x8a7a60, Math.max(2, Math.round(12 * dust)), 0.8 * dust); this.spark(x, 0.3, z, 0xffffff); }, 230);
  }
  // swords gathering in a ring in the air over a spot, turning, then plunging one after another (a sword formation)
  swordRing(x, z, color = 0xd8e8ff, n = 8, spots = null) {
    const ring = new THREE.Group(); ring.position.set(x, 3.4, z); this.scene.add(ring); const sw = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, s = build.jian(); s.rotation.x = Math.PI; s.scale.setScalar(1.3); const h = new THREE.Group(); h.add(s); h.position.set(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5); ring.add(h); sw.push(h); }
    this.spawn(new THREE.Group(), 0.5, (o, k) => { ring.rotation.y += 0.08; ring.scale.setScalar(Math.min(1, k * 3)); });
    sw.forEach((h, i) => setTimeout(() => { const w = new THREE.Vector3(); h.getWorldPosition(w); ring.remove(h); this.scene.add(h); h.position.copy(w); const tgt = spots && spots[i % spots.length] || { x: x + (Math.random() - 0.5) * 2.4, z: z + (Math.random() - 0.5) * 2.4 };
      this.spawn(h, 0.5, (o, k) => { const q = Math.min(1, k * 3.2); o.position.set(w.x + (tgt.x - w.x) * q, w.y + (0.15 - w.y) * q * q, w.z + (tgt.z - w.z) * q); if (k > 0.75) o.scale.setScalar(Math.max(0.01, (1 - k) * 4)); });
      setTimeout(() => { this.spark(tgt.x, 0.3, tgt.z, color); this.dust(tgt.x, tgt.z, 0xc8b090, 3, 0.4); }, 160); }, 520 + i * 70));
    setTimeout(() => this.scene.remove(ring), 520 + n * 70 + 100);
  }
  // where it lands: sparks, a shock ring standing up, dust for qi
  impact(x, y, z, kind, color, big = false) {
    this.spark(x, y, z, kind === 'qi' ? 0xffffff : color);
    if (kind === 'qi' || big) { const r = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.6, 32), this.glow(color, 0.8)); r.position.set(x, y, z); r.lookAt(x, y + 10, z); this.spawn(r, 0.4, (m, q) => { m.scale.setScalar(1 + q * (big ? 5 : 3)); m.material.opacity = 0.8 * (1 - q); }); this.dust(x, z, 0xd8c8a0, big ? 9 : 5, 0.6); }
  }
  // a ring under a champion or boss, following it (returned so the owner can move it)
  aura(color, r = 0.9) { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.75, r, 32), this.glow(color, 0.55)); m.rotation.x = -Math.PI / 2; m.position.y = 0.06; return add(this.scene, m); }
  // a warning circle where a big blow is about to land
  warn(x, z, r, life, color = 0xff3020) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 36), this.glow(color, 0.25)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.07, z);
    return this.spawn(m, life, (o, k) => { o.material.opacity = 0.15 + 0.3 * k; });
  }
}
