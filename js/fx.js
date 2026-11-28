// Effects: projectiles' looks (a crescent of sword-qi, a dart, a gust from a fan), rings and arcs where a skill lands,
// dust trails, smoke, sparks where a blow strikes, rings under champions' feet. Each lives a set time and fades.
import * as THREE from 'three';
import { build } from './rig/weapons.js?v=10';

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
    if (kind === 'sword' || kind === 'needle' || kind === 'blade') { o = new THREE.Mesh(new THREE.ConeGeometry(kind === 'needle' ? 0.04 : kind === 'blade' ? 0.6 : 0.12, kind === 'needle' ? 0.8 : kind === 'blade' ? 3.4 : 1.6, 4), this.glow(color)); o.rotation.x = Math.PI; }
    else if (kind === 'palm') { o = this.bolt('palm', color); o.rotation.x = -Math.PI / 2; o.scale.setScalar(size * 2.4); }
    else if (kind === 'cloud') { this.dust(x, z, color, 5, 1.1); return; }
    else if (kind === 'spirit') { o = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), this.glow(color, 0.7)); o.scale.y = 1.8; }
    else { o = new THREE.Mesh(new THREE.SphereGeometry(0.4 * Math.max(1, size * 0.5), 10, 8), this.glow(color)); }
    const fromUp = kind !== 'spirit', y0 = fromUp ? 9 : -0.5, y1 = fromUp ? (kind === 'palm' ? 0.2 : 0.4) : 2.2;
    o.position.set(x, y0, z);
    this.spawn(o, 0.32, (m, k) => { m.position.y = y0 + (y1 - y0) * Math.min(1, k * 1.3); if (m.material) m.material.opacity = k > 0.8 ? (1 - k) * 4 : 0.85; });
    setTimeout(() => { this.spark(x, 0.4, z, color); if (kind === 'fire' || kind === 'palm' || kind === 'blade') this.dust(x, z, kind === 'fire' ? 0xff7030 : 0xd8c098, kind === 'fire' ? 3 : 8, 0.6); }, 260);
  }
  // a ring under a champion or boss, following it (returned so the owner can move it)
  aura(color, r = 0.9) { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.75, r, 32), this.glow(color, 0.55)); m.rotation.x = -Math.PI / 2; m.position.y = 0.06; return add(this.scene, m); }
  // a warning circle where a big blow is about to land
  warn(x, z, r, life, color = 0xff3020) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 36), this.glow(color, 0.25)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.07, z);
    return this.spawn(m, life, (o, k) => { o.material.opacity = 0.15 + 0.3 * k; });
  }
}
