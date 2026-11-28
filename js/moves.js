// 招式: how a blow looks. The animation library has a score of attack clips; a move strings them together (combos),
// carries the body with them (a lunge, a leap and slam, a spin, a step back) and lays poses over them where the library
// has nothing (kicks, palms, two-handed spear thrusts, a fan's sweep): bones are turned toward directions in the body's
// own terms (rig.js aim), so a pose fits any build. Each weapon has several plain attacks, each kind of skill a move of
// its own, and a school's greatest skills (level 12 and up) are shown as 絕招: closer, slower, more blows, a flash.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// poses over the clip: bone -> direction to point it (body space: +z ahead, +y up, +x the body's left)
export const POSES = {
  kickFront: { thigh_r: V(0, 0.15, 1), calf_r: V(0, 0.25, 1), spine_02: V(0, 1, -0.25) },
  kickRound: { thigh_r: V(0.55, 0.45, 0.8), calf_r: V(0.7, 0.45, 0.6), spine_02: V(-0.25, 1, -0.1) },
  kickHigh: { thigh_r: V(0, 0.75, 0.75), calf_r: V(0, 0.95, 0.35), spine_02: V(0, 1, -0.35) },
  palm: { upperarm_r: V(-0.12, 0.05, 1), lowerarm_r: V(-0.05, 0.1, 1), upperarm_l: V(0.12, 0.05, 1), lowerarm_l: V(0.05, 0.1, 1), spine_02: V(0, 1, 0.2) },
  thrust: { upperarm_r: V(-0.05, -0.05, 1), lowerarm_r: V(0, 0, 1), upperarm_l: V(-0.1, -0.15, 1), lowerarm_l: V(-0.2, -0.05, 1), spine_02: V(0, 1, 0.25) },
  overhead: { upperarm_r: V(0, 1, 0.15), lowerarm_r: V(0, 1, -0.2), upperarm_l: V(0, 1, 0.2), lowerarm_l: V(0, 0.9, -0.1), spine_02: V(0, 1, -0.2) },
  armsOut: { upperarm_r: V(-1, 0.15, 0), lowerarm_r: V(-1, 0.15, 0), upperarm_l: V(1, 0.15, 0), lowerarm_l: V(1, 0.15, 0) },
  powerUp: { upperarm_r: V(-0.6, -0.7, 0.25), lowerarm_r: V(-0.3, -0.9, 0.3), upperarm_l: V(0.6, -0.7, 0.25), lowerarm_l: V(0.3, -0.9, 0.3), spine_02: V(0, 1, -0.15), Head: V(0, 1, -0.3) },
  pray: { upperarm_r: V(-0.25, -0.2, 1), lowerarm_r: V(0.2, 0.55, 0.8), upperarm_l: V(0.25, -0.2, 1), lowerarm_l: V(-0.2, 0.55, 0.8) },
  sweepR: { upperarm_r: V(-1, 0.2, 0.4), lowerarm_r: V(-0.8, 0.3, 0.5) },   // (the fan or blade held out to the right...)
  sweepL: { upperarm_r: V(0.6, 0.25, 0.8), lowerarm_r: V(0.9, 0.3, 0.4) },  // (...swept across to the left)
  crouch: { thigh_r: V(0, -0.6, 0.8), calf_r: V(0, -1, -0.2), thigh_l: V(0, -0.6, 0.8), calf_l: V(0, -1, -0.2), spine_02: V(0, 1, 0.4) },
};
// a step: a clip (at a speed), for so long, maybe a pose laid over it (rising to full then falling away), the body carried
// (fwd metres, up metres in an arc, spin turns), and hit: when, as a fraction of the step, a blow lands
const S = (clip, o = {}) => ({ clip, speed: 1, ...o });
export const MOVES = {
  // swords and sabres
  slashA: [S('Sword_Regular_A', { hit: 0.45, fwd: 0.3 })], slashB: [S('Sword_Regular_B', { hit: 0.45, fwd: 0.3 })], slashC: [S('Sword_Regular_C', { hit: 0.5, fwd: 0.4 })],
  swordAttack: [S('Sword_Attack', { hit: 0.5, fwd: 0.2 })],
  stab: [S('Sword_Regular_C', { pose: 'thrust', hit: 0.5, fwd: 0.6, speed: 1.15 })],
  chop: [S('TreeChopping_Loop', { time: 0.9, hit: 0.55, fwd: 0.3, speed: 1.3 })],
  heavyChop: [S('Sword_Heavy_Combo', { hit: 0.6, fwd: 0.5 })],
  hookSlash: [S('Melee_Hook', { hit: 0.5, fwd: 0.3 })],
  // spears
  spearThrust: [S('Sword_Regular_C', { pose: 'thrust', hit: 0.5, fwd: 0.8, speed: 1.1 })],
  spearDash: [S('Sword_Dash', { pose: 'thrust', hit: 0.55, fwd: 1.0 })],
  spearSweep: [S('Sword_Regular_B', { pose: 'armsOut', spin: 1, hit: 0.6, time: 0.8 })],
  // darts and fans
  throw: [S('OverhandThrow', { hit: 0.55 })], flick: [S('Pistol_Shoot', { hit: 0.4, speed: 1.2 })], tossBoth: [S('Spell_Simple_Shoot', { hit: 0.45, speed: 1.1 })],
  fanWave: [S('Spell_Simple_Shoot', { hit: 0.45 })],
  fanSweep: [S('Idle_Loop', { pose: 'sweepR', time: 0.25 }), S('Idle_Loop', { pose: 'sweepL', time: 0.35, hit: 0.5, spin: 0.15 })],
  // fists and feet
  jab: [S('Punch_Jab', { hit: 0.4, fwd: 0.2, speed: 1.2 })], cross: [S('Punch_Cross', { hit: 0.45, fwd: 0.3 })], hook: [S('Melee_Hook', { hit: 0.5, fwd: 0.2 })],
  frontKick: [S('Idle_Loop', { pose: 'kickFront', time: 0.55, hit: 0.5, fwd: 0.3 })],
  roundKick: [S('Idle_Loop', { pose: 'kickRound', time: 0.65, hit: 0.55, spin: 0.35 })],
  palm: [S('Spell_Simple_Shoot', { pose: 'palm', hit: 0.45, fwd: 0.5 })],
  zombie: [S('Zombie_Scratch', { hit: 0.5, fwd: 0.2 })],
  // shield
  shieldBash: [S('Shield_OneShot', { hit: 0.5, fwd: 0.5 })],
  // skills: area, line, rain, buff, heal, summon, the big shots
  whirlwind: [S('Sword_Heavy_Combo', { pose: 'armsOut', spin: 2, hit: [0.35, 0.7], time: 1.0 })],
  spinThrow: [S('OverhandThrow', { pose: 'armsOut', spin: 1, hit: 0.6, time: 0.8 })],
  legSweep: [S('Idle_Loop', { pose: 'crouch', time: 0.2 }), S('Idle_Loop', { pose: 'kickRound', spin: 1, time: 0.6, hit: 0.5 })],
  slam: [S('NinjaJump_Start', { up: 1.4, time: 0.45, speed: 1.3 }), S('Melee_Hook', { hit: 0.35, time: 0.55 })],
  lunge: [S('Sword_Dash', { pose: 'thrust', fwd: 1.4, hit: 0.5, back: true })],
  leapRain: [S('NinjaJump_Start', { up: 2.4, time: 0.5 }), S('NinjaJump_Idle_Loop', { up: 2.4, hold: true, time: 0.6, hit: [0.2, 0.5, 0.8] }), S('NinjaJump_Land', { time: 0.45 })],
  swordQi: [S('Sword_Regular_B', { hit: 0.45, fwd: 0.4 })],
  palmBlast: [S('Idle_Loop', { pose: 'crouch', time: 0.25 }), S('Spell_Simple_Shoot', { pose: 'palm', hit: 0.4, fwd: 0.3 })],
  spellShot: [S('Spell_Simple_Enter', { time: 0.3 }), S('Spell_Simple_Shoot', { hit: 0.4 })],
  powerUp: [S('Idle_Loop', { pose: 'powerUp', time: 0.9, hit: 0.6 })],
  pray: [S('Idle_Loop', { pose: 'pray', time: 0.8, hit: 0.6 })],
  summonCall: [S('Spell_Simple_Enter', { time: 0.3 }), S('Spell_Simple_Shoot', { pose: 'powerUp', hit: 0.5, time: 0.6 })],
  drink: [S('Consume', { hit: 0.6 })],
  stomp: [S('NinjaJump_Start', { up: 0.8, time: 0.35 }), S('Melee_Hook', { hit: 0.3, time: 0.5 })],
  charge: [S('Sword_Dash', { fwd: 0, hit: 0.5 })],
  roar: [S('Spell_Simple_Shoot', { pose: 'armsOut', spin: 0.5, hit: 0.5, time: 0.8 })],
};
// plain attacks by weapon (a different one each time)
export const BASIC = {
  jian: ['slashA', 'slashB', 'slashC', 'stab', 'swordAttack'], dao: ['slashB', 'chop', 'heavyChop', 'hookSlash'], daopai: ['shieldBash', 'slashA', 'slashC'],
  qiang: ['spearThrust', 'spearDash', 'spearSweep'], anqi: ['throw', 'flick', 'tossBoth'], shan: ['fanWave', 'fanSweep'], gong: ['flick'],
  none: ['jab', 'cross', 'hook', 'frontKick', 'roundKick', 'palm'], fist: ['jab', 'cross', 'hook', 'frontKick', 'roundKick', 'palm'],
};
// a skill's move, by what it does and what it is done with; 絕招 for the greatest
export function skillMove(a, kind) {
  const melee = !['anqi', 'shan', 'gong'].includes(kind), fist = kind === 'none' || kind === 'fist', spear = kind === 'qiang';
  let m;
  switch (a.kind) {
    case 'area': m = a.self ? (fist ? (a.radius >= 2 ? 'slam' : 'legSweep') : spear ? 'spearSweep' : melee ? 'whirlwind' : 'spinThrow') : (melee && !fist ? 'leapRain' : fist ? 'palmBlast' : 'spellShot'); break;
    case 'line': m = fist ? 'palmBlast' : 'lunge'; break;
    case 'single': m = fist ? (Math.random() < 0.5 ? 'palmBlast' : 'kickHighShot') : spear ? 'spearThrust' : kind === 'anqi' ? 'throw' : kind === 'shan' ? 'fanSweep' : 'swordQi'; break;
    case 'buff': m = 'powerUp'; break; case 'heal': m = 'pray'; break; case 'summon': m = 'summonCall'; break;
    default: m = 'swordQi';
  }
  if (m === 'kickHighShot') return [S('Idle_Loop', { pose: 'kickHigh', time: 0.6, hit: 0.5, fwd: 0.3 })];
  return MOVES[m];
}
// the greatest skills: three blows of the weapon, then the skill's own move, slower and closer
export function ultimate(a, kind) {
  const list = BASIC[kind] || BASIC.none, pick = () => MOVES[list[Math.floor(Math.random() * list.length)]];
  return [...pick().map((s) => ({ ...s, speed: (s.speed || 1) * 1.4, hit: undefined })), ...pick().map((s) => ({ ...s, speed: (s.speed || 1) * 1.4, hit: undefined })), ...skillMove(a, kind).map((s) => ({ ...s, big: true }))];
}

// ---------------------------------------------------------------- playing a move
// u: the unit (its ch, its face); B: the battle (for tweens and speed); onHit(i, n): called as each blow lands
export async function perform(B, u, steps, onHit, { slow = 1 } = {}) {
  const ch = u.ch, root = ch.root, home = root.position.clone(), face = u.face, fwd = V(Math.sin(face), 0, Math.cos(face));
  const hits = steps.flatMap((s, i) => (s.hit == null ? [] : (Array.isArray(s.hit) ? s.hit : [s.hit]).map((h) => [i, h])));
  if (!hits.length) hits.push([steps.length - 1, 0.5]);
  let done = 0, carried = 0, height = 0, spun = 0; const n = hits.length;
  u.spinning = true;
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i], clip = B.g.lib.clips[s.clip], loop = /_Loop$/.test(s.clip), T = s.time || (clip ? clip.duration / (s.speed || 1) : 0.6);
    const rate = s.time && clip && !loop ? clip.duration / s.time : s.speed || 1;   // (a step given a time plays its clip to fit it)
    if (!s.hold || i === 0 || steps[i - 1].clip !== s.clip) ch.play(s.clip, { once: !loop, speed: rate * slow, fade: 0.08 });
    const P = s.pose && POSES[s.pose], c0 = carried, h0 = height, sp0 = spun, mine = hits.filter(([k]) => k === i).map(([, h]) => h).sort();
    ch.onPose = P ? (bones) => { const k = poseK; for (const [bn, d] of Object.entries(P)) ch.aim(bn, d, k); } : u.basePose || null;
    let poseK = 0, fired = 0;
    await B.tween(T / slow, (k) => {
      poseK = P ? Math.min(1, k * 3, (1 - k) * 2.5 + 0.2) : 0;
      if (s.fwd) carried = c0 + s.fwd * Math.min(1, k * 1.6) * (s.back ? Math.max(0, 1 - Math.max(0, k - 0.6) * 2.5) : 1);
      if (s.up != null) height = s.hold ? s.up : i > 0 && steps[i - 1].up && !s.up ? h0 * (1 - k) : h0 + (s.up - h0) * Math.sin(Math.min(1, k) * Math.PI / 2);
      else if (h0 > 0) height = h0 * (1 - k);
      if (s.spin) { spun = sp0 + s.spin * Math.PI * 2 * k; root.rotation.y = face + spun; }
      root.position.copy(home).addScaledVector(fwd, carried); root.position.y = home.y + height;
      while (fired < mine.length && k >= mine[fired]) { fired++; done++; onHit && onHit(done - 1, n, s.big); }
    });
  }
  while (done < n) { done++; onHit && onHit(done - 1, n, false); }
  // back to where it stood, facing its way
  const from = root.position.clone(); await B.tween(0.15, (k) => root.position.lerpVectors(from, home, k));
  root.rotation.y = face; u.spinning = false; ch.onPose = u.basePose || null;
}
