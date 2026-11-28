# Bake CMU mocap segments into clips for the Quaternius/UE-style rig (the UAL mannequin), T-pose to T-pose:
# each mapped bone takes the mocap bone's world rotation (relative to the ASF rest T-pose) on top of its own T-pose,
# after a small per-bone correction that lines its T-pose up with the mocap skeleton's. Fingers hold a grip or a fist.
# Output: assets/mocap.json, compact (shared fps, quaternions per bone, pelvis positions), built into AnimationClips by rig.js.
import json, struct, sys, os, numpy as np
from cmu import load, pose
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = HERE + '/raw'

# ---------------------------------------------------------------- quaternions (x, y, z, w) and matrices
def q2m(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def m2q(m):
    t = np.trace(m)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]: s = np.sqrt(1 + m[0, 0] - m[1, 1] - m[2, 2]) * 2; q = [s / 4, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s, (m[2, 1] - m[1, 2]) / s]
    elif m[1, 1] > m[2, 2]: s = np.sqrt(1 + m[1, 1] - m[0, 0] - m[2, 2]) * 2; q = [(m[0, 1] + m[1, 0]) / s, s / 4, (m[1, 2] + m[2, 1]) / s, (m[0, 2] - m[2, 0]) / s]
    else: s = np.sqrt(1 + m[2, 2] - m[0, 0] - m[1, 1]) * 2; q = [(m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, s / 4, (m[1, 0] - m[0, 1]) / s]
    q = np.array(q); return q / np.linalg.norm(q)
def between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = np.dot(a, b)
    if c < -0.9999: return -np.eye(3)
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + k + k @ k / (1 + c)
def roty(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])

# ---------------------------------------------------------------- the target rig (UAL mannequin)
def glb(path):
    b = open(path, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + L]); off = 20 + L; bl = struct.unpack('<I', b[off:off + 4])[0]; return g, b[off + 8:off + 8 + bl]
def acc(g, bin_, i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
    return np.frombuffer(bin_, np.float32, a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], n)
G1, BIN1 = glb('C:/WulinHeroes/models/UAL1.glb'); G2, BIN2 = glb('C:/WulinHeroes/models/UAL2.glb')
N = G1['nodes']; names = [n.get('name') for n in N]; par = {}
for i, n in enumerate(N):
    for c in n.get('children', []): par[c] = i
def frame0(g, bin_, clip):
    a = next(a for a in g['animations'] if a['name'] == clip); out = {}
    for ch in a['channels']:
        s = a['samplers'][ch['sampler']]; out[(g['nodes'][ch['target']['node']]['name'], ch['target']['path'])] = acc(g, bin_, s['output'])[0].astype(float)
    return out
TP = frame0(G1, BIN1, 'A_TPose'); GRIP = frame0(G1, BIN1, 'Sword_Idle'); FIST = frame0(G1, BIN1, 'Punch_Cross')
TRACKED = sorted({n for (n, p) in TP if p == 'rotation'})
local = {}   # T-pose local rotation and position of every node
for i, n in enumerate(N):
    nm = n.get('name'); r = TP.get((nm, 'rotation'), np.array(n.get('rotation', [0, 0, 0, 1]), float)); t = TP.get((nm, 'translation'), np.array(n.get('translation', [0, 0, 0]), float))
    local[i] = (q2m(r), t * (np.array(n['scale']) if 'scale' in n and False else 1))
W, WP = {}, {}
def world(i):
    if i in W: return
    R, t = local[i]
    if i in par: world(par[i]); W[i] = W[par[i]] @ R; WP[i] = WP[par[i]] + W[par[i]] @ t
    else: W[i] = R; WP[i] = t.copy()
for i in range(len(N)): world(i)
idx = {nm: i for i, nm in enumerate(names)}
def kid(nm):
    for c in N[idx[nm]].get('children', []):
        if names[c] and not names[c].startswith(('socket',)): return c
MAP = {'pelvis': 'root', 'spine_01': 'lowerback', 'spine_02': 'upperback', 'spine_03': 'thorax', 'neck_01': 'lowerneck', 'Head': 'head',
       'clavicle_l': 'lclavicle', 'upperarm_l': 'lhumerus', 'lowerarm_l': 'lradius', 'hand_l': 'lhand', 'clavicle_r': 'rclavicle', 'upperarm_r': 'rhumerus', 'lowerarm_r': 'rradius', 'hand_r': 'rhand',
       'thigh_l': 'lfemur', 'calf_l': 'ltibia', 'foot_l': 'lfoot', 'ball_l': 'ltoes', 'thigh_r': 'rfemur', 'calf_r': 'rtibia', 'foot_r': 'rfoot', 'ball_r': 'rtoes'}

def bake(spec):
    trial = spec['trial']; subj = str(int(trial.split('_')[0])); B, F = load(subj, trial, RAW)
    # the per-bone correction: the target's T-pose bone direction onto the mocap's rest direction
    A = {}
    for t, s in MAP.items():
        c = kid(t); d = B[s]['dir']
        A[t] = between(WP[c] - WP[idx[t]], d) if c is not None and np.linalg.norm(d) > 0 and t != 'pelvis' else np.eye(3)
    # hip height from the rest skeleton; the floor from the lowest foot in the trial
    R0, P0, E0 = pose(B, {}); legH = -min(E0['lfoot'][1], E0['ltoes'][1])
    a, z, step = spec['from'], spec['to'], 4
    if spec.get('cycle'):   # (a walk: one whole gait cycle, the end matching the start as closely as the motion allows)
        lo, hi = spec['cycle']; key = lambda i: np.concatenate([(lambda E, P: [E[k] - P['root'] for k in ('lfoot', 'rfoot', 'lhand', 'rhand', 'head')])(*pose(B, F[i])[2:0:-1])]).ravel()
        k0 = key(a); z = a + min(range(lo, hi + 1, 2), key=lambda t: np.linalg.norm(key(a + t) - k0))
    poses = [pose(B, F[i]) for i in range(a, z + 1, step)]
    floor = min(min(p[2]['lfoot'][1], p[2]['rfoot'][1], p[2]['ltoes'][1], p[2]['rtoes'][1]) for p in poses) - 0.02
    # facing: the pelvis' forward at the hit (or the frame given), turned to +z, plus any extra degrees
    ref = poses[min(len(poses) - 1, max(0, (spec.get('face_at', spec.get('hit', a)) - a) // step))][0]['root'] @ np.array([0, 0, 1.0])
    if spec.get('face') == 'strike':   # (the blow itself points at the target: pelvis to the fastest hand or foot at the hit)
        h = spec['hit']; P1, E1 = pose(B, F[h])[1:], None; _, Pa, Ea = pose(B, F[h]); _, Pb, Eb = pose(B, F[max(0, h - 4)])
        eff = max(['lhand', 'rhand', 'lfoot', 'rfoot'], key=lambda k: np.linalg.norm(Ea[k] - Eb[k])); ref = Ea[eff] - Pa['root']
    Q = roty(-np.arctan2(ref[0], ref[2]) + np.deg2rad(spec.get('turn', 0)))
    pel = idx['pelvis']; rootW = W[par[pel]]; rootP = WP[par[pel]]; wp0 = WP[pel]; k = wp0[1] / legH
    start = poses[0][1]['root']; n = len(poses); ret = spec.get('return', 0.3)
    hands = FIST if spec.get('hands') == 'fist' else {} if spec.get('hands') == 'open' else GRIP; mv = spec.get('move', 1)   # (open: the T-pose's flat hands)
    out = {t: [] for t in TRACKED}; pos = []
    for fi, (R, P, E) in enumerate(poses):
        Wf = {}
        def wr(i):
            if i in Wf: return Wf[i]
            nm = names[i]
            if nm in MAP: Wf[i] = Q @ R[MAP[nm]] @ A[nm] @ W[i]
            else:
                Lr = q2m(hands[(nm, 'rotation')]) if (nm, 'rotation') in hands and any(f in nm for f in ('thumb', 'index', 'middle', 'ring', 'pinky')) else local[i][0]
                Wf[i] = (wr(par[i]) if i in par else np.eye(3)) @ Lr
            return Wf[i]
        for t in TRACKED:
            i = idx[t]; Lq = m2q(np.linalg.inv(wr(par[i])) @ wr(i)) if i in par else m2q(wr(i)); out[t].append(Lq)
        # the pelvis: height from the floor (scaled to the rig), and the steps taken since the start, eased back home at the end
        d = Q @ (P['root'] - start); fade = min(1, (n - 1 - fi) / max(1, ret * (n - 1))) if ret else 1
        wpos = np.array([wp0[0] + d[0] * k * fade * mv, (P['root'][1] - floor) * k, wp0[2] + d[2] * k * fade * mv])
        pos.append(np.linalg.inv(rootW) @ (wpos - rootP))
    # a loop: the last part eased back into the first pose, so it runs round without a seam
    if spec.get('loop') or spec.get('cycle'):
        L = max(2, int(n * (0.12 if spec.get('cycle') else 0.25)))
        for t, qs in out.items():
            for j in range(L):
                i = n - L + j; w = (j + 1) / L; q0 = qs[0] if np.dot(qs[0], qs[i]) >= 0 else -qs[0]; q = qs[i] * (1 - w) + q0 * w; qs[i] = q / np.linalg.norm(q)
        for j in range(L): i = n - L + j; w = (j + 1) / L; pos[i] = pos[i] * (1 - w) + pos[0] * w
    # one hemisphere per track, then compact: a single key where the bone never moves
    res = {'name': spec['name'], 'fps': 120 / step, 'n': n, 'q': {}, 'p': np.round(np.array(pos).ravel(), 4).tolist()}
    for t, qs in out.items():
        qs = np.array(qs)
        for j in range(1, len(qs)):
            if np.dot(qs[j], qs[j - 1]) < 0: qs[j] = -qs[j]
        res['q'][t] = np.round(qs[:1] if np.ptp(qs, axis=0).max() < 1e-4 else qs, 4).ravel().tolist()
    return res

if __name__ == '__main__':
    specs = json.load(open(sys.argv[1], encoding='utf-8'))
    clips = [bake(s) for s in specs]
    json.dump({'source': 'CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), retargeted', 'clips': clips}, open(sys.argv[2], 'w'), separators=(',', ':'))
    print(len(clips), 'clips', os.path.getsize(sys.argv[2]) // 1024, 'KB')
