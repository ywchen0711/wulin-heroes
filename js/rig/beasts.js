// Real animals and monsters (Quaternius' animated models, CC0): each its own skeleton and its own animations. A Beast
// answers the same calls a Character does (play by the library's clip names, update, root, shape, setSkin), each name
// turned into the nearest of its own clips: an idle for a stance, a walk or a flight for walking, a bite, a kick or a
// headbutt for any blow, its own hit, leap and death. Sized to a height in metres, stood on the ground (or hovering).
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// file (models/beasts/*.glb), height in metres, how high it hovers (flyers)
export const BEASTS = {
  wolf: { file: 'wolf', h: 1.0 }, fox: { file: 'fox', h: 0.8 }, stag: { file: 'stag', h: 2.1 }, deer: { file: 'deer', h: 1.6 },
  horse: { file: 'horse', h: 1.9 }, whitehorse: { file: 'horsew', h: 1.9 }, bull: { file: 'bull', h: 1.7 },
  spider: { file: 'spider', h: 1.0 }, snake: { file: 'snake', h: 1.4 }, frog: { file: 'frog', h: 1.3 },
  dragon: { file: 'dragon', h: 2.8, fly: 0.5 }, ghost: { file: 'ghost', h: 1.9, fly: 0.35 }, skull: { file: 'ghostskull', h: 1.9, fly: 0.35 },
  imp: { file: 'demon', h: 1.6, fly: 0.45 }, demon: { file: 'demon2', h: 2.1 }, yeti: { file: 'yeti', h: 2.3 }, ogre: { file: 'orc', h: 2.2 },
};
// what a library clip's name asks for
const want = (n) => /Death/.test(n) ? 'death' : /Hit|Knockback/.test(n) ? 'hit' : /Jump|Roll|Flip|Cartwheel/.test(n) ? 'jump'
  : /Walk|Jog|Sprint|Run|Swim_Fwd|Crouch_Fwd/.test(n) ? 'walk' : /Idle|Sitting|Rail|Stance/.test(n) ? 'idle' : 'attack';
// the beast's own clips for each, best first
const OWN = { idle: [/^(flying_|snake_|spider_)?idle$/i, /idle/i], walk: [/^(snake_|spider_)?walk$/i, /fast_flying/i, /walk/i, /run|gallop$/i, /idle/i],
  attack: [/attack|headbutt|bite|punch|weapon|kick/i], hit: [/hitreact|hit_?re|hit/i, /idle/i], death: [/death/i], jump: [/gallop_jump|^jump$|_jump$|jump/i, /hit/i] };

export async function makeBeast(lib, id) {
  const S = BEASTS[id], g = await lib.gltf('beasts/' + S.file + '.glb');
  return new Beast(g, S);
}
export class Beast {
  constructor(g, S) {
    this.isBeast = true; this.S = S; this.bones = {}; this.shape = { height: 1 }; this.onPose = null;
    this.root = new THREE.Group(); this.model = new THREE.Group(); this.root.add(this.model);
    const scene = SkeletonUtils.clone(g.scene); this.model.add(scene); this.mats = [];
    scene.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false; o.userData.noInk = true;   // (the battle's ink outline is sized for the human rig's units)
      o.material = [o.material].flat().map((m) => { const c = m.clone(); if ('metalness' in c) { c.metalness = 0; c.roughness = 0.9; } this.mats.push([c, c.color.clone()]); return c; });
      if (o.material.length === 1) o.material = o.material[0]; });
    // its clips by their own names (the part after any "Armature|"), the first of each name
    this.clips = {}; for (const c of g.animations) { const n = c.name.split('|').pop(); if (!this.clips[n]) this.clips[n] = c; }
    const names = Object.keys(this.clips); this.pick = {};
    for (const [k, list] of Object.entries(OWN)) { for (const re of list) { const hit = names.filter((n) => re.test(n)); if (hit.length) { this.pick[k] = hit; break; } } }
    if (S.fly) this.pick.walk = names.filter((n) => /fast_flying/i.test(n)).concat(this.pick.walk || []).slice(0, 1);
    this.mixer = new THREE.AnimationMixer(scene); this.cur = null;
    // its size: the standing pose measured, scaled to its height, its feet on the ground (or hovering), centred
    const c0 = this.clips[(this.pick.idle || names)[0]]; if (c0) { this.mixer.clipAction(c0).play(); this.mixer.update(0); }
    scene.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(scene, true), sz = box.getSize(new THREE.Vector3()), k = S.h / Math.max(0.01, sz.y);
    scene.scale.multiplyScalar(k); scene.position.set(-(box.min.x + sz.x / 2) * k, -box.min.y * k, -(box.min.z + sz.z / 2) * k); this.base = S.fly || 0; this.model.position.y = this.base;
    this.mixer.stopAllAction();
  }
  dur(kind) { const c = this.clips[(this.pick[kind] || [])[0]]; return c ? c.duration : 0.8; }
  play(name, { once = false, fade = 0.2, speed = 1 } = {}) {
    const kind = want(name), list = this.pick[kind] || this.pick.idle || Object.keys(this.clips), n = list[Math.floor(Math.random() * list.length)], c = this.clips[n];
    if (!c) return Promise.resolve();
    const loop = !once && (kind === 'idle' || kind === 'walk'), a = this.mixer.clipAction(c);
    a.reset(); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = !loop; a.timeScale = speed; a.fadeIn(fade).play();
    if (loop) { this.tempo = this.tempo || 0.88 + Math.random() * 0.24; a.time = Math.random() * c.duration; a.timeScale = speed * this.tempo; }
    if (this.cur && this.cur !== a) this.cur.fadeOut(fade); this.cur = a; this.curName = name;
    return new Promise((res) => setTimeout(res, (c.duration / speed) * 1000 - fade * 500));
  }
  update(dt, t = 0) {
    this.mixer.update(dt); this.root.scale.setScalar(this.shape.height);
    if (this.S.fly) this.model.position.y = this.base + Math.sin(t * 2.2) * 0.1;
    if (this.onPose) this.onPose(this.bones, t);
  }
  aim() {}   // (a beast's poses are its own clips)
  // a legend's colour: everything tinted toward it
  setSkin(c) { const k = c == null ? null : new THREE.Color(c); for (const [m, base] of this.mats) { m.color.copy(base); if (k) m.color.lerp(k, 0.45); } }
}
