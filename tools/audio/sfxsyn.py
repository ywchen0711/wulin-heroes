# whooshes of blades, the war drum, the gong, a chime and a shimmer: rendered with music.py's instruments
import sys, numpy as np, wave, subprocess, os
sys.argv = ['x', 'out', 'none']; exec(open('music.py', encoding='utf-8').read().split('out_dir = sys.argv[1]')[0])
def save(name, x, sr=SR):
    x = x / max(1e-6, np.abs(x).max()) * 0.9; tmp = f'sfx/{name}.wav'; w = wave.open(tmp, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-ar', '32000', '-codec:a', 'libmp3lame', '-b:a', '64k', f'sfx/{name}.mp3'], check=True); os.remove(tmp)
def whoosh(dur, lo, hi, seed):
    global rng; rng = np.random.default_rng(seed); n = int(SR * dur); t = np.arange(n) / SR; x = rng.standard_normal(n); out = np.zeros(n); seg = 1024
    for i in range(0, n, seg // 2):   # (a band of noise sweeping up and back, louder in the middle of the swing)
        k = i / n; c = lo * (hi / lo) ** np.sin(np.pi * k); w = np.hanning(seg); s = x[i:i + seg]; s = np.pad(s, (0, seg - len(s)))
        F = np.fft.rfft(s * w); fr = np.fft.rfftfreq(seg, 1 / SR); F *= np.exp(-((np.log(fr + 1) - np.log(c)) ** 2) / 0.18); y = np.fft.irfft(F, seg); j = min(n, i + seg); out[i:j] += y[:j - i]
    return out * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
for k, (d, lo, hi) in enumerate([(0.28, 500, 3200), (0.32, 400, 2600), (0.24, 700, 4200)]): save(f'swish{k + 1}', whoosh(d, lo, hi, k + 3))
save('swishHeavy', whoosh(0.42, 220, 1500, 9)); save('swishFist', whoosh(0.18, 260, 1200, 11))
d = np.zeros(int(SR * 4)); a = drum('big', 0.8); d[:len(a)] += a; b = drum('big', 1.0); i = int(SR * 0.22); d[i:i + len(b)] += b[:len(d) - i]; save('wardrum', d[:int(SR * 1.8)])
save('gong', drum('gong', 1.0)[:int(SR * 4)])
c = np.zeros(int(SR * 1.8))
for k, m in enumerate([79, 86, 91]): p = pluck(mtof(m), 1.2, bright=0.9, pos=0.3, vel=0.6); i = int(SR * 0.08 * k); c[i:i + len(p)] += p[:len(c) - i]
save('chime', c)
sh = np.zeros(int(SR * 1.2))
for k, m in enumerate([84, 88, 91, 96]): p = pluck(mtof(m), 0.6, bright=1, pos=0.4, vel=0.4); i = int(SR * 0.05 * k); sh[i:i + len(p)] += p[:len(sh) - i]
save('shimmer', sh)
print('ok')
