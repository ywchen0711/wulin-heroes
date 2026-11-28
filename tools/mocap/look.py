# contact sheets of a trial as stick figures (front-ish 3/4 view), with frame numbers and the speed of hands and feet,
# to find the techniques worth keeping.  usage: look.py trial [start end step]
import sys, numpy as np
from PIL import Image, ImageDraw
from cmu import load, pose
import os; base = os.path.dirname(os.path.abspath(__file__)) + '/raw'
trial = sys.argv[1]; subj = str(int(trial.split('_')[0]))
B, F = load(subj, trial, base)
n = len(F); a = int(sys.argv[2]) if len(sys.argv) > 2 else 0; z = int(sys.argv[3]) if len(sys.argv) > 3 else n; st = int(sys.argv[4]) if len(sys.argv) > 4 else max(1, (z - a) // 48)
ends = {k: [] for k in ['lhand', 'rhand', 'lfoot', 'rfoot']}
for f in F:
    _, _, E = pose(B, f)
    for k in ends: ends[k].append(E[k])
spd = {k: np.r_[0, np.linalg.norm(np.diff(np.array(v), axis=0), axis=1) * 120] for k, v in ends.items()}
# peaks of speed (strikes)
print(trial, 'frames', n, f'({n/120:.1f}s)')
for k, s in spd.items():
    pk = [i for i in range(5, n - 5) if s[i] > 3.2 and s[i] == max(s[max(0, i - 30):i + 30])]
    print(f'  {k:6s} peaks', ' '.join(f'{i}({s[i]:.1f})' for i in pk[:40]))
frames = list(range(a, min(z, n), st))
W, H, cols = 150, 190, 12; rows = (len(frames) + cols - 1) // cols
img = Image.new('RGB', (W * cols, H * rows), (250, 246, 236)); d = ImageDraw.Draw(img)
yaw = np.deg2rad(35)
for i, fi in enumerate(frames):
    R, P, E = pose(B, F[fi]); root = P['root'].copy()
    ox, oy = (i % cols) * W + W // 2, (i // cols) * H + H - 22
    def pr(p):
        q = p - root; x = q[0] * np.cos(yaw) - q[2] * np.sin(yaw); return ox + x * 70, oy - (p[1]) * 70
    for nme in B:
        if nme == 'root': continue
        c = (200, 40, 40) if nme.startswith('l') else (40, 60, 200) if nme.startswith('r') else (40, 40, 40)
        d.line([pr(P[nme]), pr(E[nme])], fill=c, width=3)
    d.text((ox - W // 2 + 4, oy + 6), str(fi), fill=(0, 0, 0))
img.save(f'{base}/../look_{trial}_{a}.png'); print('saved')
