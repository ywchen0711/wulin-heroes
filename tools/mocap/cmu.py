# CMU ASF/AMC reading: per frame, every bone's world rotation (relative to the ASF rest T-pose) and joint positions, in metres
import numpy as np, re

def rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def eul(x, y, z): return rz(z) @ ry(y) @ rx(x)
UNIT = 0.0254 / 0.45

def asf(path):
    t = open(path).read(); bones = {'root': {'dir': np.zeros(3), 'len': 0, 'C': np.eye(3), 'dof': ['tx', 'ty', 'tz', 'rx', 'ry', 'rz'], 'kids': []}}
    for blk in re.findall(r'begin(.*?)end', t.split(':bonedata')[1].split(':hierarchy')[0], re.S):
        d = {}
        for line in blk.strip().splitlines():
            w = line.split()
            if not w: continue
            if w[0] == 'name': d['name'] = w[1]
            elif w[0] == 'direction': d['dir'] = np.array(list(map(float, w[1:4])))
            elif w[0] == 'length': d['len'] = float(w[1]) * UNIT
            elif w[0] == 'axis': d['C'] = eul(*np.deg2rad(list(map(float, w[1:4]))))
            elif w[0] == 'dof': d['dof'] = w[1:]
        d.setdefault('dof', []); d['kids'] = []; bones[d['name']] = d
    hier = t.split(':hierarchy')[1].split('begin')[1].split('end')[0]
    for line in hier.strip().splitlines():
        w = line.split()
        for k in w[1:]: bones[w[0]]['kids'].append(k); bones[k]['parent'] = w[0]
    return bones

def amc(path, bones):
    frames, cur = [], None
    for line in open(path):
        if line[0] in '#:': continue
        w = line.split()
        if len(w) == 1 and w[0].isdigit(): cur = {}; frames.append(cur); continue
        if cur is not None and w: cur[w[0]] = list(map(float, w[1:]))
    return frames

def pose(bones, fr):
    # world rotation R (rest = identity) and start/end positions of each bone, for one frame
    R, P, E = {}, {}, {}
    def go(n, pR, pE):
        b = bones[n]; v = fr.get(n, []); ang = {'rx': 0, 'ry': 0, 'rz': 0}; pos = np.zeros(3)
        for k, x in zip(b['dof'], v):
            if k in ang: ang[k] = np.deg2rad(x)
            else: pos['xyz'.index(k[1])] = x * UNIT
        L = b['C'] @ eul(ang['rx'], ang['ry'], ang['rz']) @ b['C'].T
        Rw = pR @ L; start = pos if n == 'root' else pE
        R[n] = Rw; P[n] = start; E[n] = start + Rw @ (b['dir'] * b['len'])
        for k in b['kids']: go(k, Rw, E[n])
    go('root', np.eye(3), np.zeros(3)); return R, P, E

def load(subj, trial, base):
    b = asf(f'{base}/{subj}.asf'); f = amc(f'{base}/{trial}.amc', b); return b, f
