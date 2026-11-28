# 武俠配樂: pieces written in jianpu on Chinese pentatonic modes and rendered offline with modelled instruments -
# guzheng and pipa (plucked strings: partials by pluck position, each dying at its own rate, a little inharmonic; slides
# and tremolo), dizi (breathy flute: vibrato, a buzzing membrane, grace notes), erhu (bowed: saw-like with a vocal
# formant, vibrato, portamento), drums (a big war drum, tanggu, a small drum, woodblock), a gong and cymbals - then a
# hall reverb, and the tail folded back to the start so each piece loops without a seam.
import numpy as np, wave, subprocess, os, sys
SR = 44100
rng = np.random.default_rng(7)

def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
# ---------------------------------------------------------------- instruments (mono arrays)
def pluck(f, dur, bright=0.6, pos=0.13, slide=0.0, ring=1.0, vel=1.0):
    n = int(SR * (dur + 1.6 * ring)); t = np.arange(n) / SR
    fc = f * (2 ** (slide * np.exp(-t / 0.07) / 12)) if slide else np.full(n, f)
    ph = 2 * np.pi * np.cumsum(fc) / SR; out = np.zeros(n); tau = 1.4 * ring * (220 / f) ** 0.35
    for k in range(1, 40):
        if k * f > 9000: break
        a = abs(np.sin(np.pi * k * pos)) / k ** (1.6 - bright * 0.6)
        out += a * np.sin(ph * k * np.sqrt(1 + 0.00015 * k * k)) * np.exp(-t * (1 + 0.55 * (k - 1)) / tau)
    nz = rng.standard_normal(n) * np.exp(-t / 0.004) * 0.25; out += np.diff(nz, prepend=0)
    damp = np.clip((dur + 0.08 - t) / 0.08, 0, 1) if ring < 1 else 1
    return out * vel * damp * 0.32
def tremolo(f, dur, rate=14, vel=0.8, bright=0.7):   # pipa 輪指: fast repeated plucks
    out = np.zeros(int(SR * (dur + 1.0))); k = 0
    for s in np.arange(0, dur, 1 / rate):
        p = pluck(f, 1 / rate, bright, pos=0.2, ring=0.25, vel=vel * (0.75 + 0.25 * np.sin(k * 1.7)) * (1 - 0.3 * s / max(dur, 0.01))); i = int(s * SR); out[i:i + len(p)] += p[:len(out) - i]; k += 1
    return out
def bandnoise(n, lo, hi):
    x = rng.standard_normal(n); F = np.fft.rfft(x); fr = np.fft.rfftfreq(n, 1 / SR); F[(fr < lo) | (fr > hi)] = 0; return np.fft.irfft(F, n)
def flute(f, dur, vel=0.8, grace=None, vib=0.006):
    n = int(SR * (dur + 0.25)); t = np.arange(n) / SR
    vibr = 1 + vib * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.22) / 0.3, 0, 1)
    fc = f * vibr
    if grace: gl = int(SR * 0.06); fc[:gl] = f * 2 ** (grace / 12)
    ph = 2 * np.pi * np.cumsum(fc) / SR; out = np.zeros(n)
    for k, a in enumerate([1, 0.42, 0.2, 0.11, 0.06, 0.03], 1): out += a * np.sin(k * ph)
    buzz = sum(0.012 * np.sin(k * ph) for k in range(6, 14)) * (1 + 0.5 * np.sin(2 * np.pi * 31 * t))   # (the dizi's membrane)
    env = np.minimum(1, t / 0.06) * np.clip((dur - t) / 0.12 + 1, 0, 1) * (0.85 + 0.15 * np.minimum(1, t / 0.5))
    breath = bandnoise(n, f * 0.8, f * 3.5) * 0.06
    return (out + buzz + breath) * env * vel * 0.22
def erhu(f, dur, vel=0.8, slide=-2.0):
    n = int(SR * (dur + 0.2)); t = np.arange(n) / SR
    fc = f * 2 ** ((slide * np.exp(-t / 0.09)) / 12) * (1 + 0.011 * np.sin(2 * np.pi * 6.2 * t) * np.clip((t - 0.15) / 0.3, 0, 1))
    ph = 2 * np.pi * np.cumsum(fc) / SR; out = np.zeros(n)
    for k in range(1, 26):
        if k * f > 8000: break
        form = 1 + 1.8 * np.exp(-((k * f - 1100) / 500) ** 2) + 0.8 * np.exp(-((k * f - 2600) / 700) ** 2)
        out += form / k * np.sin(k * ph)
    env = np.minimum(1, t / 0.09) * np.clip((dur - t) / 0.1 + 1, 0, 1)
    return (out + bandnoise(n, 1500, 6000) * 0.08) * env * vel * 0.13
def drum(kind, vel=1.0):
    if kind == 'gong':
        n = int(SR * 6); t = np.arange(n) / SR; out = np.zeros(n)
        for r, a, d in [(1, 1, 3.5), (1.52, 0.6, 2.5), (2.0, 0.4, 2.2), (2.42, 0.35, 1.8), (3.11, 0.25, 1.4), (3.9, 0.2, 1.1), (4.7, 0.12, 0.8)]:
            out += a * np.sin(2 * np.pi * 98 * r * t * (1 + 0.012 * (1 - np.exp(-t / 0.8)))) * np.exp(-t / d)
        return out * np.minimum(1, t / 0.01) * vel * 0.35
    if kind == 'cymbal':
        n = int(SR * 2.5); t = np.arange(n) / SR; return bandnoise(n, 3000, 14000) * np.exp(-t / 0.7) * vel * 0.28
    f0, f1, dec, nz, nzd = {'big': (78, 48, 0.7, 0.5, 0.03), 'tang': (190, 130, 0.32, 0.35, 0.02), 'small': (330, 260, 0.12, 0.6, 0.05), 'block': (1150, 1120, 0.045, 0.1, 0.005), 'rim': (700, 680, 0.03, 0.4, 0.01)}[kind]
    n = int(SR * (dec * 5)); t = np.arange(n) / SR; fc = f1 + (f0 - f1) * np.exp(-t / 0.04)
    body = np.sin(2 * np.pi * np.cumsum(fc) / SR) * np.exp(-t / dec)
    if kind == 'block': body += 0.5 * np.sin(2 * np.pi * 1850 * t) * np.exp(-t / 0.03)
    snap = bandnoise(n, 200 if kind == 'big' else 800, 6000) * np.exp(-t / nzd) * nz
    return (body + snap) * vel * (0.55 if kind == 'big' else 0.35)

# ---------------------------------------------------------------- notation: jianpu tokens  deg[' or ,]*[*beats]  0 = rest, ~deg slides up into it
class Song:
    def __init__(s, bpm, secs, key, mode):
        s.bpm, s.key = bpm, key; s.sp = 60 / bpm; s.L = int(SR * secs); s.buf = {}
        s.scale = {'gong': [0, 2, 4, 7, 9], 'yu': [-3, 0, 2, 4, 7], 'shang': [2, 4, 7, 9, 12]}[mode]
    def midi(s, tok):
        oct = tok.count("'") - tok.count(','); d = int(tok.strip("',~"))
        semis = {1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11}[d]; return s.key + semis + 12 * oct
    def add(s, name, sig, at, pan=0.0):
        i = int(at * SR);
        if i >= s.L + SR * 6: return
        b = s.buf.setdefault(name, [np.zeros(s.L + SR * 8), pan]); j = min(len(b[0]), i + len(sig)); b[0][i:j] += sig[:j - i]
    def line(s, name, seq, beat0, inst, pan=0.0, **kw):
        b = beat0
        for tok in seq.split():
            dur = 1.0
            if '*' in tok: tok, d = tok.split('*'); dur = float(d)
            if tok not in ('0', '-'):
                f = mtof(s.midi(tok)); slide = tok.startswith('~')
                sig = inst(f, dur * s.sp, slide=slide, **kw) if inst in (pluck_l, erhu_l, flute_l) else inst(f, dur * s.sp, **kw)
                s.add(name, sig, b * s.sp, pan)
            b += dur
        return b
    def hit(s, name, kind, beat, vel=1.0, pan=0.0): s.add(name, drum(kind, vel), beat * s.sp, pan)
    def render(s, out, gains, wet=0.22):
        n = s.L + SR * 8; L = np.zeros(n); R = np.zeros(n)
        for name, (x, pan) in s.buf.items():
            g = gains.get(name, 1.0); L += x * g * np.sqrt(0.5 - pan / 2); R += x * g * np.sqrt(0.5 + pan / 2)
        # hall reverb: decaying noise, a little different in each ear
        ir_n = int(SR * 2.6); ti = np.arange(ir_n) / SR
        for ch in (0, 1):
            ir = rng.standard_normal(ir_n) * np.exp(-ti / 0.55); ir[:int(SR * 0.018)] = 0; ir /= np.sqrt((ir ** 2).sum())
            X = L if ch == 0 else R; m = 1 << int(np.ceil(np.log2(n + ir_n)))
            y = np.fft.irfft(np.fft.rfft(X, m) * np.fft.rfft(ir, m), m)[:n]
            if ch == 0: L = X + wet * y
            else: R = X + wet * y
        # the loop: what rings past the end folds back onto the start
        for X in (L, R): X[:n - s.L] += X[s.L:n]
        st = np.stack([L[:s.L], R[:s.L]], 1); st /= max(1e-6, np.abs(st).max()) / 0.89
        tmp = out + '.wav'; w = wave.open(tmp, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes()); w.close()
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-codec:a', 'libmp3lame', '-b:a', '112k', out], check=True); os.remove(tmp)
        print(out, round(s.L / SR, 1), 's', os.path.getsize(out) // 1024, 'KB')

def pluck_l(f, d, slide=False, **kw): return pluck(f, d, slide=-2 if slide else 0, **kw)
def erhu_l(f, d, slide=False, **kw): return erhu(f, d, slide=-3 if slide else -0.6, **kw)
def flute_l(f, d, slide=False, **kw): return flute(f, d, grace=2 if slide else None, **kw)
def trem_l(f, d, **kw): return tremolo(f, d, **kw)
def zheng_gliss(song, beat, up=True, span=12, name='zheng', vel=0.5, low=-12):
    # a sweep of the open strings, the pentatonic up (or down) two octaves
    notes = [song.key + low + o * 12 + sd for o in range(3) for sd in song.scale][:span]; notes = notes if up else notes[::-1]
    for i, m in enumerate(notes): song.add(name, pluck(mtof(m), 0.6, bright=0.75, vel=vel * (0.6 + 0.4 * i / span)), beat * song.sp + i * 0.045, 0.2)
def arps(song, beat, bars, roots, name='zheng', vel=0.42, pat=(0, 2, 4, 5, 7, 5, 4, 2), low=-12, step=0.5, pan=0.25):
    # broken chords on the scale: from each bar's root, up the strings and back (in scale steps)
    sc = [song.key + low + o * 12 + sd for o in range(4) for sd in song.scale]
    for bi in range(bars):
        r = roots[bi % len(roots)]; base = sc.index(min(sc, key=lambda m: abs(m - (song.midi(r) - 12 + low + 12))))
        for k, o in enumerate(pat):
            m = sc[min(len(sc) - 1, base + o)]; song.add(name, pluck(mtof(m), step * song.sp, bright=0.55, vel=vel * (1.0 if k == 0 else 0.75)), (beat + bi * 4 + k * step) * song.sp, pan)

out_dir = sys.argv[1]
os.makedirs(out_dir, exist_ok=True)
which = sys.argv[2:] or ['jianghu', 'battle', 'boss', 'town', 'win', 'lose']

# ---------------------------------------------------------------- 江湖行 (the world map): guzheng, dizi, erhu, a slow drum
if 'jianghu' in which:
    S = Song(76, 32 * 4 * 60 / 76, 62, 'gong')   # D 宮調
    zheng_gliss(S, 0); arps(S, 0, 32, ['1', '6,', '2', '5,', '6,', '2', '5,', '1'])
    A = "5 6 1' 2'*2 1'*0.5 6*0.5 5 3*2 2 3 5 6 5*4 6 1' 2' 3'*2 2'*0.5 1'*0.5 6 5*2 3 5 2 3 1*4"
    B = "~3'*1.5 2'*0.5 1' 6 5*2 6 1' ~2'*1.5 3'*0.5 2' 1' 6*4 5 6 1' 6 5 3 2*2 3 5 6 1' 5*4"
    S.line('dizi', A, 8 * 4 / 1 * 0 + 32, flute_l, -0.2, vel=0.75); S.line('erhu', B, 64, erhu_l, 0.15, vel=0.7)
    S.line('dizi', A.replace("1*4", "1*2 0*2"), 96, flute_l, -0.2, vel=0.7); S.line('erhu', A.replace("'", "") , 96, erhu_l, 0.15, vel=0.35)
    for b in range(0, 128, 8): S.hit('drum', 'big', b, 0.55, 0); S.hit('drum', 'tang', b + 6, 0.25, 0.1)
    S.hit('gong', 'gong', 0, 0.5); S.hit('gong', 'gong', 64, 0.35); zheng_gliss(S, 124, up=False, vel=0.4)
    S.render(f'{out_dir}/jianghu.mp3', {'zheng': 1.0, 'dizi': 1.0, 'erhu': 1.0, 'drum': 0.8, 'gong': 0.6})

# ---------------------------------------------------------------- 刀光劍影 (battle): war drums, pipa tremolo, dizi cries, a driving bass
if 'battle' in which:
    S = Song(144, 40 * 4 * 60 / 144, 64, 'yu')   # E 羽調
    for bar in range(40):
        b = bar * 4
        for k, (kind, off, v) in enumerate([('big', 0, 1), ('tang', 1, 0.5), ('big', 1.5, 0.6), ('tang', 2, 0.6), ('big', 2.5, 0.7), ('tang', 3, 0.5), ('small', 3.5, 0.5)]):
            if bar % 8 == 7 and off >= 2: continue
            S.hit('drums', kind, b + off, v, (k % 3 - 1) * 0.2)
        for q in range(8): S.hit('drums', 'rim', b + q * 0.5 + 0.25, 0.18, 0.4)
        if bar % 8 == 7: [S.hit('drums', 'small', b + 2 + q * 0.25, 0.35 + q * 0.08, -0.2) for q in range(8)]
        if bar % 8 == 0: S.hit('cym', 'cymbal', b, 0.6, 0.3)
        S.line('bass', "6,, 6,, 3, 6,, 6,,*0.5 6,,*0.5 1, 2, 3,", b, pluck_l, -0.1, bright=0.3, vel=0.9)
    M1 = "6,*0.5 1*0.5 2*0.5 3*0.5 5*2 3*0.5 2*0.5 1 2*2 3 1 6,*2 6,*0.5 1*0.5 2 3*2 5 6 5 3*2 2 3 6,*4"
    M2 = "6*2 5 6 1'*2 6 5 3*2 5*0.5 3*0.5 2 3*4 6*2 1' 6 5 3 2 1 2*2 3 2 6,*4"
    for start, m, who in [(16, M1, 'pipa'), (48, M1, 'pipa'), (80, M2, 'pipa'), (112, M1, 'pipa')]:
        S.line(who, m, start, lambda f, d, **kw: tremolo(f, d, vel=0.75) if d > 0.45 * S.sp else pluck(f, d, bright=0.8, pos=0.2, vel=0.85), 0.25)
    S.line('dizi', "6'*3 5'*0.5 3'*0.5 6'*4 0*8 1''*2 6'*2 5'*4", 80, flute_l, -0.3, vel=0.8)
    S.line('dizi', "3'*2 5'*2 6'*4 0*8 6'*2 1''*2 6'*4", 112, flute_l, -0.3, vel=0.7)
    S.render(f'{out_dir}/battle.mp3', {'drums': 1.0, 'bass': 0.7, 'pipa': 1.0, 'dizi': 0.75, 'cym': 0.5}, wet=0.16)

# ---------------------------------------------------------------- 決戰 (bosses, legends, the giant): gongs, heavy drums, erhu and dizi wailing over a low tremolo
if 'boss' in which:
    S = Song(104, 32 * 4 * 60 / 104, 62, 'yu')   # D 羽調
    for bar in range(32):
        b = bar * 4
        if bar % 4 == 0: S.hit('gong', 'gong', b, 0.8)
        for off, v in [(0, 1), (0.75, 0.6), (1.5, 0.8), (3, 0.9)]: S.hit('drums', 'big', b + off, v)
        S.hit('drums', 'tang', b + 2, 0.6, 0.2); S.hit('drums', 'tang', b + 2.5, 0.45, 0.2)
        if bar >= 16: [S.hit('drums', 'small', b + q * 0.5, 0.3, -0.3) for q in range(8)]
        S.add('low', tremolo(mtof(S.midi("6,,")), 4 * S.sp, rate=12, vel=0.55, bright=0.3), b * S.sp, -0.15)
    W1 = "~6*3 5*0.5 3*0.5 6*4 ~1'*2 6 5 3*4 2*2 3 5 6*2 5 3 2*4 3*2 1 2 6,*4"
    W2 = "~6'*4 5'*2 3'*2 ~5'*3 3'*0.5 2'*0.5 1'*4 2'*2 1' 6 5*2 3 5 6*8"
    S.line('erhu', W1, 16, erhu_l, 0.2, vel=0.9); S.line('erhu', W2, 48, erhu_l, 0.2, vel=0.9)
    S.line('dizi', W1.replace('~', '').replace("6,", "6").replace("1'", "1''").replace(" 6*", " 6'*").replace(" 5 ", " 5' "), 80, flute_l, -0.25, vel=0.6)
    S.line('erhu', W2, 80, erhu_l, 0.2, vel=0.8); S.line('erhu2', W1, 112, erhu_l, -0.1, vel=0.7)
    S.render(f'{out_dir}/boss.mp3', {'gong': 0.75, 'drums': 0.95, 'low': 0.7, 'erhu': 1.0, 'erhu2': 0.7, 'dizi': 0.8})

# ---------------------------------------------------------------- 市井 (towns): woodblock, a bouncing guzheng tune, flute
if 'town' in which:
    S = Song(104, 24 * 4 * 60 / 104, 67, 'gong')   # G 宮調
    for bar in range(24):
        b = bar * 4
        for q in range(4): S.hit('perc', 'block', b + q, 0.5 if q % 2 == 0 else 0.3, 0.3)
        S.hit('perc', 'block', b + 3.5, 0.25, 0.3); S.line('bass', "1, 5, 1, 5,", b, pluck_l, -0.15, bright=0.3, vel=0.55) if bar % 2 == 0 else S.line('bass', "6,, 3, 5,, 2,", b, pluck_l, -0.15, bright=0.3, vel=0.55)
    T = "1'*0.5 2'*0.5 3' 2'*0.5 1'*0.5 6 5*0.5 6*0.5 1' 6*0.5 5*0.5 3 5*2 0 2*0.5 3*0.5 5 6*0.5 1'*0.5 6 5 3*0.5 2*0.5 1 2 3 1*2 0"
    S.line('zheng', T, 8, pluck_l, 0.2, bright=0.7, vel=0.8); S.line('zheng', T, 40, pluck_l, 0.2, bright=0.7, vel=0.8)
    S.line('dizi', T.replace("1'", "1''").replace("2'", "2''").replace("3'", "3''").replace(" 6", " 6'").replace(" 5", " 5'").replace(" 3 ", " 3' ").replace(" 2 ", " 2' ").replace(" 1 ", " 1' "), 72, flute_l, -0.2, vel=0.55)
    S.line('zheng', T, 72, pluck_l, 0.2, bright=0.6, vel=0.5)
    zheng_gliss(S, 0, vel=0.45)
    S.render(f'{out_dir}/town.mp3', {'perc': 0.6, 'bass': 0.7, 'zheng': 1.0, 'dizi': 0.9})

# ---------------------------------------------------------------- stings: a win (gong, rising sweep, the home note), a loss (erhu falling, a low gong)
if 'win' in which:
    S = Song(90, 5.5, 62, 'gong'); S.hit('g', 'gong', 0, 0.8); zheng_gliss(S, 0.2, span=14, vel=0.7)
    for k, m in enumerate(["1", "5", "1'", "3'"]): S.add('c', pluck(mtof(S.midi(m)), 2.5, bright=0.6, vel=0.7), 1.6 + k * 0.04)
    S.line('d', "5'*0.5 6'*0.5 1''*3", 2.5, flute_l, -0.2, vel=0.7); S.hit('dr', 'big', 2.5, 0.9)
    S.L = int(SR * 5.5); S.render(f'{out_dir}/win.mp3', {'g': 0.6, 'z': 1, 'c': 1, 'd': 0.8, 'dr': 0.7})
if 'lose' in which:
    S = Song(60, 6, 62, 'yu'); S.line('e', "~3'*1.5 2'*0.5 1' 6*1.5 5*0.5 3*1.5", 0, erhu_l, 0, vel=0.9); S.hit('g', 'gong', 4.2, 0.5)
    S.render(f'{out_dir}/lose.mp3', {'e': 1, 'g': 0.7})
