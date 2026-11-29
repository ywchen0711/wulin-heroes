# 武俠配樂, played by real sampled instruments: the pieces are written in jianpu on pentatonic modes, arranged for koto
# (as the guzheng), shamisen (as the pipa), shakuhachi and flute (xiao and dizi), fiddle (as the erhu: slides and
# vibrato), harp glissandi, a string section and a choir that swell, contrabass and cello, taiko, timpani, toms,
# woodblocks and cymbals - the recorded samples of a General MIDI sound font (GeneralUser GS), played by sf2.py, then a
# hall reverb, and the tail folded back to the start so each loops without a seam.
import subprocess, os, sys, wave, numpy as np
from sf2 import SF2, SR
HERE = os.path.dirname(os.path.abspath(__file__)); SF = SF2(HERE + '/sf/GeneralUser.sf2'); rnd = np.random.default_rng(11)
# (no Japanese instruments: the xiao is a pan flute, the pipa's tremolo a zither's, the drums timpani - the sound font's shakuhachi, shamisen and taiko made it sound Japanese)
P = {'koto': 107, 'shamisen': 107, 'shaku': 75, 'flute': 73, 'pan': 75, 'fiddle': 110, 'violin': 40, 'strings': 48, 'slow': 49, 'trem': 44, 'pizz': 45, 'choir': 52,
     'harp': 46, 'bass': 43, 'cello': 42, 'taiko': 47, 'timp': 47, 'tom': 117, 'brass': 61, 'horn': 60, 'trombone': 57}
DR = {'kick': 35, 'kick2': 36, 'snare': 38, 'rim': 37, 'crash': 49, 'china': 52, 'splash': 55, 'hiwood': 76, 'lowood': 77, 'tomL': 41, 'tomM': 45, 'tomH': 48, 'ride': 51}

class Song:
    def __init__(s, bpm, bars, key, mode):
        s.bpm, s.bars, s.key = bpm, bars, key; s.sp = 60 / bpm; s.scale = {'gong': [0, 2, 4, 7, 9], 'yu': [-3, 0, 2, 4, 7]}[mode]; s.tracks = {}; s.notes = []
    def track(s, name, prog=None, pan=64, rev=60, vol=100): s.tracks.setdefault(name, (prog, pan, vol)); return name
    def note(s, name, midi, beat, dur, vel=90, slide=0, vib=False, swell=False):
        s.notes.append((name, midi, beat, dur, int(max(1, min(127, vel + rnd.integers(-6, 7)))), slide, vib, swell))
    def hit(s, drum, beat, vel=90): s.track('drums', None, vol=105); s.notes.append(('drums', DR[drum], beat, 0.5, int(max(1, min(127, vel + rnd.integers(-5, 6)))), 0, False, False))
    def midi(s, tok):
        o = tok.count("'") - tok.count(','); d = int(tok.strip("',~")); return s.key + {1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11}[d] + 12 * o
    def line(s, name, seq, beat, vel=90, octave=0, trem=0, **kw):
        for tok in seq.split():
            dur = 1.0
            if '*' in tok: tok, d = tok.split('*'); dur = float(d)
            if tok not in ('0', '-'):
                m = s.midi(tok) + 12 * octave
                if trem and dur >= 1: [s.note(name, m, beat + k / trem, 1 / trem, vel - (k % 2) * 12) for k in range(int(dur * trem))]   # (pipa 輪指)
                else: s.note(name, m, beat, dur, vel, slide=-2 if tok.startswith('~') else kw.get('slide', 0), vib=kw.get('vib', False), swell=kw.get('swell', False))
            beat += dur
        return beat
    def sc(s, low=-24): return [s.key + low + o * 12 + d for o in range(5) for d in s.scale]
    def near(s, m, arr): return min(range(len(arr)), key=lambda i: abs(arr[i] - m))
    def gliss(s, name, beat, up=True, n=14, low=-12, step=0.09, vel=70):
        a = s.sc(low)[5:5 + n]; a = a if up else a[::-1]
        for i, m in enumerate(a): s.note(name, m, beat + i * step, 1.2, vel - 10 + int(20 * i / n))
    def arps(s, name, beat, bars, roots, pat=(0, 2, 4, 5, 7, 5, 4, 2), step=0.5, vel=62, low=-12):
        a = s.sc(-24)
        for bi in range(bars):
            r = s.near(s.midi(roots[bi % len(roots)]) + low, a)
            for k, o in enumerate(pat): s.note(name, a[min(len(a) - 1, r + o)], beat + bi * 4 + k * step, step * 1.6, vel + (10 if k == 0 else 0))
    def pad(s, name, beat, bars, roots, vel=58, low=-12, chord=(0, 3, 5)):
        a = s.sc(-24)
        for bi in range(bars):
            r = s.near(s.midi(roots[bi % len(roots)]) + low, a)
            for o in chord: s.note(name, a[r + o], beat + bi * 4, 4, vel, swell=(o == 0))
    def render(s, out, loop=True):
        L = int(SR * s.bars * 4 * s.sp); n = L + SR * 8; mix = np.zeros((n, 2), np.float32)
        for name, midi, beat, dur, vel, slide, vib, swell in s.notes:
            prog, pan, vol = s.tracks[name]; drums = prog is None
            bend = (lambda t, sl=slide: sl * 100 * np.exp(-t / 0.09)) if slide else None
            x = SF.note(0 if drums else prog, midi, dur * s.sp, vel, bank=128 if drums else 0, bend=bend, vib=18 if vib else 0, swell=swell)
            pn = (pan - 64) / 64; g = (vol / 127) ** 2; x = x * np.array([g * np.sqrt((1 - pn) / 2) * 1.414, g * np.sqrt((1 + pn) / 2) * 1.414], np.float32)
            i = int(beat * s.sp * SR)
            if i >= n: continue
            j = min(n, i + len(x)); mix[i:j] += x[:j - i]
        # a hall: early reflections and a long decaying tail, a little different in each ear
        ir_n = int(SR * 2.8); t = np.arange(ir_n) / SR; rg = np.random.default_rng(5); out_m = np.zeros_like(mix)
        for c in (0, 1):
            ir = rg.standard_normal(ir_n) * np.exp(-t / 0.62); ir[:int(SR * 0.022)] = 0
            for d, a in [(0.011, 0.5), (0.019, 0.35), (0.027, 0.3), (0.041, 0.22)]: ir[int(SR * (d + 0.004 * c))] += a * 8
            ir /= np.sqrt((ir ** 2).sum()); m = 1 << int(np.ceil(np.log2(n + ir_n)))
            out_m[:, c] = mix[:, c] + 0.28 * np.fft.irfft(np.fft.rfft(mix[:, c], m) * np.fft.rfft(ir, m), m)[:n]
        x = out_m
        if loop: x = x[:L].copy(); x[:n - L] += out_m[L:n]
        else: x = x[:int(SR * (s.bars * 4 * s.sp + 3))]
        x /= max(1e-6, np.abs(x).max()) / 0.9; wav = out + '.wav'
        w = wave.open(wav, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '128k', out], check=True); os.remove(wav)
        print(out, round(len(x) / SR, 1), 's', os.path.getsize(out) // 1024, 'KB', flush=True)

od = sys.argv[1]; os.makedirs(od, exist_ok=True); which = sys.argv[2:] or ['jianghu', 'battle', 'boss', 'town', 'win', 'lose', 'shanshui', 'xiake', 'chalou', 'fengyun', 'youming', 'pangu']

if 'jianghu' in which:   # 江湖行: harp and koto, strings breathing underneath, the shakuhachi's tune, the fiddle's answer
    S = Song(76, 32, 62, 'gong')
    for n, p, pan, vol in [('harp', 'harp', 60, 90), ('koto', 'koto', 78, 100), ('pad', 'slow', 64, 80), ('bass', 'bass', 56, 85), ('shaku', 'shaku', 50, 110), ('fiddle', 'fiddle', 80, 100), ('flute', 'flute', 44, 95), ('taiko', 'taiko', 64, 80)]: S.track(n, P[p], pan, vol=vol)
    R = ['1', '6,', '2', '5,', '6,', '2', '5,', '1']
    S.gliss('harp', 0); S.arps('koto', 0, 32, R, vel=58); S.pad('pad', 4, 31, R, vel=50)
    for b in range(32): S.note('bass', S.midi(R[b % 8]) - 24, b * 4, 4, 70)
    A = "5 6 1' 2'*2 1'*0.5 6*0.5 5 3*2 2 3 5 6 5*4 6 1' 2' 3'*2 2'*0.5 1'*0.5 6 5*2 3 5 2 3 1*4"
    B = "~3'*1.5 2'*0.5 1' 6 5*2 6 1' ~2'*1.5 3'*0.5 2' 1' 6*4 5 6 1' 6 5 3 2*2 3 5 6 1' 5*4"
    S.line('shaku', A, 32, 92, vib=True); S.line('fiddle', B, 64, 88, vib=True); S.line('flute', A, 96, 80, octave=1, vib=True); S.line('fiddle', A, 96, 70, vib=True)
    for b in range(0, 128, 8): S.note('taiko', 45, b, 1, 70); S.note('taiko', 45, b + 6, 1, 45)
    S.gliss('harp', 124, up=False, vel=60); S.render(f'{od}/jianghu.mp3')

if 'battle' in which:   # 刀光劍影: drums driving, shamisen tremolo, strings stabbing, cello ostinato, flute crying out
    S = Song(144, 40, 64, 'yu')
    for n, p, pan, vol in [('taiko', 'taiko', 64, 110), ('sham', 'shamisen', 76, 110), ('str', 'strings', 54, 85), ('cello', 'cello', 60, 95), ('flute', 'flute', 40, 90), ('choir', 'choir', 64, 60)]: S.track(n, P[p], pan, vol=vol)
    for bar in range(40):
        b = bar * 4
        for off, v in [(0, 115), (1.5, 85), (2.5, 95)]: S.note('taiko', 40, b + off, 0.5, v)
        S.note('taiko', 47, b + 1, 0.5, 70); S.note('taiko', 47, b + 3, 0.5, 75)
        for q in range(8): S.hit('rim' if q % 2 else 'hiwood', b + q * 0.5, 45 if q % 2 else 55)
        if bar % 8 == 7: [S.hit('tomH' if q < 4 else 'tomM' if q < 6 else 'tomL', b + 2 + q * 0.25, 70 + q * 6) for q in range(8)]
        if bar % 8 == 0: S.hit('china', b, 100)
        S.line('cello', "6,, 6,, 3, 6,, 6,,*0.5 6,,*0.5 1, 2, 3,", b, 92)
        for k in range(4): S.note('str', S.midi(["6,", "3", "6", "3"][k]), b + k + 0.5, 0.35, 70)
    M1 = "6,*0.5 1*0.5 2*0.5 3*0.5 5*2 3*0.5 2*0.5 1 2*2 3 1 6,*2 6,*0.5 1*0.5 2 3*2 5 6 5 3*2 2 3 6,*4"
    M2 = "6*2 5 6 1'*2 6 5 3*2 5*0.5 3*0.5 2 3*4 6*2 1' 6 5 3 2 1 2*2 3 2 6,*4"
    for st, m in [(16, M1), (48, M1), (80, M2), (112, M1)]: S.line('sham', m, st, 95, octave=1, trem=8)
    S.line('flute', "6'*3 5'*0.5 3'*0.5 6'*4 0*8 1''*2 6'*2 5'*4", 80, 92, vib=True); S.line('flute', "3'*2 5'*2 6'*4 0*8 6'*2 1''*2 6'*4", 112, 85, vib=True)
    S.pad('choir', 80, 16, ['6,', '6,', '3', '6,'], vel=52); S.render(f'{od}/battle.mp3')

if 'boss' in which:   # 決戰: timpani and taiko, low strings trembling, a choir, the fiddle's lament with the shakuhachi
    S = Song(104, 32, 62, 'yu')
    for n, p, pan, vol in [('timp', 'timp', 64, 110), ('taiko', 'taiko', 58, 110), ('trem', 'trem', 50, 85), ('choir', 'choir', 64, 80), ('fiddle', 'fiddle', 80, 110), ('shaku', 'shaku', 46, 100), ('bass', 'bass', 60, 90)]: S.track(n, P[p], pan, vol=vol)
    for bar in range(32):
        b = bar * 4
        if bar % 4 == 0: S.hit('china', b, 110)
        for off, v in [(0, 120), (0.75, 80), (1.5, 100), (3, 110)]: S.note('taiko', 38, b + off, 0.5, v)
        S.note('timp', S.midi('6,,'), b, 1, 100); S.note('timp', S.midi('3,'), b + 2, 1, 85)
        if bar >= 16: [S.hit('snare', b + q * 0.5, 50) for q in range(8)]
        S.note('trem', S.midi('6,'), b, 4, 72, swell=True); S.note('bass', S.midi('6,,'), b, 4, 80)
    S.pad('choir', 16, 16, ['6,', '6,', '3,', '5,'], vel=60); S.pad('choir', 64, 16, ['6,', '1', '3,', '6,'], vel=66)
    W1 = "~6*3 5*0.5 3*0.5 6*4 ~1'*2 6 5 3*4 2*2 3 5 6*2 5 3 2*4 3*2 1 2 6,*4"
    W2 = "~6'*4 5'*2 3'*2 ~5'*3 3'*0.5 2'*0.5 1'*4 2'*2 1' 6 5*2 3 5 6*8"
    S.line('fiddle', W1, 16, 100, vib=True); S.line('fiddle', W2, 48, 100, vib=True); S.line('shaku', W1.replace('~', ''), 80, 92, octave=1, vib=True); S.line('fiddle', W2, 80, 92, vib=True)
    S.render(f'{od}/boss.mp3')

if 'town' in which:   # 市井: woodblocks, the koto's bouncing tune, pizzicato, the flute
    S = Song(104, 24, 67, 'gong')
    for n, p, pan, vol in [('koto', 'koto', 70, 110), ('pizz', 'pizz', 54, 90), ('flute', 'flute', 44, 95), ('harp', 'harp', 64, 80)]: S.track(n, P[p], pan, vol=vol)
    for bar in range(24):
        b = bar * 4
        for q in range(4): S.hit('hiwood' if q % 2 == 0 else 'lowood', b + q, 70 if q % 2 == 0 else 55)
        S.hit('hiwood', b + 3.5, 45)
        S.line('pizz', "1, 5, 1, 5," if bar % 2 == 0 else "6,, 3, 5,, 2,", b, 80)
    T = "1'*0.5 2'*0.5 3' 2'*0.5 1'*0.5 6 5*0.5 6*0.5 1' 6*0.5 5*0.5 3 5*2 0 2*0.5 3*0.5 5 6*0.5 1'*0.5 6 5 3*0.5 2*0.5 1 2 3 1*2 0"
    S.gliss('harp', 0, vel=60); S.line('koto', T, 8, 92); S.line('koto', T, 40, 92); S.line('flute', T, 72, 84, octave=1, vib=True); S.line('koto', T, 72, 70)
    S.render(f'{od}/town.mp3')

if 'win' in which:
    S = Song(90, 3, 62, 'gong'); [S.track(n, P[p], 64) for n, p in [('harp', 'harp'), ('koto', 'koto'), ('flute', 'flute'), ('taiko', 'taiko'), ('str', 'strings')]]
    S.hit('china', 0, 100); S.gliss('harp', 0.2, n=14, vel=80); S.note('taiko', 40, 2.5, 1, 110)
    for m in ["1", "5", "1'", "3'"]: S.note('koto', S.midi(m), 2.5, 4, 90); S.note('str', S.midi(m) - 12, 2.5, 5, 80)
    S.line('flute', "5'*0.5 6'*0.5 1''*4", 2.5, 95, vib=True); S.render(f'{od}/win.mp3', loop=False)
if 'lose' in which:
    S = Song(60, 2, 62, 'yu'); S.track('fiddle', P['fiddle'], 64); S.track('str', P['slow'], 64)
    S.line('fiddle', "~3'*1.5 2'*0.5 1' 6*1.5 5*0.5 3*2", 0, 95, vib=True); S.note('str', S.midi('6,,'), 0, 6, 70, swell=True); S.hit('china', 4, 70); S.render(f'{od}/lose.mp3', loop=False)

if 'shanshui' in which:   # 山水 (the map, tranquil): the koto falling slowly, strings low, the shakuhachi singing long notes
    S = Song(64, 24, 65, 'gong')   # F 宮調
    for n, p, pan, vol in [('koto', 'koto', 76, 95), ('pad', 'slow', 64, 70), ('bass', 'bass', 58, 75), ('shaku', 'shaku', 48, 110), ('harp', 'harp', 70, 75)]: S.track(n, P[p], pan, vol=vol)
    R = ['1', '1', '6,', '6,', '2', '2', '5,', '5,']
    S.arps('koto', 0, 24, R, pat=(0, 2, 4, 7, 9, 7), step=0.666, vel=52); S.pad('pad', 0, 24, R, vel=46)
    for b in range(24): S.note('bass', S.midi(R[b % 8]) - 24, b * 4, 4, 62)
    M = "3*2 5 6 1'*3 6 5*2 3 2 1*4 2*2 3 5 6*3 1' 6*2 5 3 2*4 ~3*3 2 1*2 6, 1 2*3 3 5*4 6*2 5 3 2*2 3 2 1*8"
    S.line('shaku', M, 16, 88, vib=True); S.line('shaku', M, 56, 78, vib=True); S.gliss('harp', 0, vel=55); S.gliss('harp', 48, vel=50)
    S.render(f'{od}/shanshui.mp3')

if 'xiake' in which:   # 俠客行 (the map, heroic): a march on the drums, strings striding, the fiddle with the flute an octave up
    S = Song(96, 24, 62, 'gong')
    for n, p, pan, vol in [('taiko', 'taiko', 64, 95), ('str', 'strings', 56, 90), ('cello', 'cello', 62, 90), ('fiddle', 'fiddle', 78, 110), ('flute', 'flute', 44, 90), ('koto', 'koto', 70, 85), ('horn', 'horn', 60, 75)]: S.track(n, P[p], pan, vol=vol)
    R = ['1', '5,', '6,', '3,', '4,', '1', '2', '5,']
    for bar in range(24):
        b = bar * 4; S.note('taiko', 41, b, 0.5, 100); S.note('taiko', 41, b + 2, 0.5, 80); S.note('taiko', 45, b + 3.5, 0.5, 60); S.hit('snare', b + 1, 45); S.hit('snare', b + 3, 50)
        r = S.midi(R[bar % 8]); S.note('cello', r - 12, b, 2, 80); S.note('cello', r - 12, b + 2, 2, 75)
        for k in range(4): S.note('str', r + [0, 7, 12, 7][k], b + k, 0.9, 62)
    T = "1 2 3 5*2 6 5 3 2*2 1 2 3*4 5 6 1' 6 5 3 2 3 5*4 6 5 3 5 6*2 1' 6 5 3 2 1 2*4 3 5 2 3 1*2 2 3 5*4 6 1' 2'*2 1'*4"
    S.line('fiddle', T, 16, 95, vib=True); S.line('flute', T, 16, 80, octave=1); S.arps('koto', 0, 4, R, vel=60); S.pad('horn', 32, 8, R, vel=55)
    S.render(f'{od}/xiake.mp3')

if 'chalou' in which:   # 茶樓 (towns, a teahouse): the koto's tune, the flute answering, a woodblock keeping time
    S = Song(84, 16, 69, 'gong')   # A 宮調
    for n, p, pan, vol in [('koto', 'koto', 70, 105), ('flute', 'flute', 46, 90), ('pizz', 'pizz', 58, 80), ('harp', 'harp', 64, 70)]: S.track(n, P[p], pan, vol=vol)
    for bar in range(16):
        b = bar * 4; S.hit('hiwood', b, 55); S.hit('lowood', b + 2, 45); S.line('pizz', "1, 5, 6, 5," if bar % 2 == 0 else "4, 1 2 5,", b, 70)
    T = "3 5 6*0.5 5*0.5 3 2*2 1 2 3*0.5 5*0.5 3 2*0.5 1*0.5 6,*2 0 1 2 3 5 6 5 3*0.5 2*0.5 1*4"
    U = "5' 6' 5'*0.5 3'*0.5 2' 1'*2 2'*2 3'*2 5'*2 6'*0.5 5'*0.5 3' 2'*4 1'*4"
    S.line('koto', T, 4, 88); S.line('flute', U, 20, 80, vib=True); S.line('koto', T, 36, 82); S.line('flute', U, 52, 70, octave=1, vib=True)
    S.gliss('harp', 0, vel=55); S.render(f'{od}/chalou.mp3')

if 'fengyun' in which:   # 風雲 (battle): strings churning in sixteenths, timpani and taiko, the shamisen's tremolo, the choir striking
    S = Song(132, 32, 67, 'yu')   # G 羽調 (on E)
    for n, p, pan, vol in [('str', 'strings', 54, 85), ('timp', 'timp', 64, 105), ('taiko', 'taiko', 64, 105), ('sham', 'shamisen', 76, 105), ('choir', 'choir', 64, 70), ('cello', 'cello', 60, 95), ('shaku', 'shaku', 44, 90)]: S.track(n, P[p], pan, vol=vol)
    for bar in range(32):
        b = bar * 4; seq = ["6,", "1", "3", "1"] if bar % 4 < 2 else ["5,", "1", "2", "1"]
        for q in range(16): S.note('str', S.midi(seq[q % 4]), b + q * 0.25, 0.22, 60 + (12 if q % 4 == 0 else 0))
        S.note('timp', S.midi('6,,'), b, 1, 105); S.note('timp', S.midi('3,'), b + 2.5, 1, 85); S.note('taiko', 38, b + 1, 0.5, 90); S.note('taiko', 38, b + 3, 0.5, 95)
        S.note('cello', S.midi('6,') - 12, b, 4, 75)
        if bar % 4 == 3:
            for m in ["6,", "3", "6"]: S.note('choir', S.midi(m), b + 3, 1, 80)
        if bar % 8 == 0: S.hit('crash', b, 95)
    M = "6*2 1'*2 6 5 3*2 5*2 6*2 3*4 2*2 3 5 6*2 5 3 2*2 1 2 6,*4"
    S.line('sham', M, 16, 95, trem=8); S.line('sham', M, 48, 95, trem=8, octave=1); S.line('shaku', M, 80, 88, octave=1, vib=True); S.line('sham', M, 80, 80, trem=8)
    S.render(f'{od}/fengyun.mp3')

if 'youming' in which:   # 幽冥 (caves and tombs): low strings swelling out of the dark, a few high koto notes, a distant shakuhachi, timpani far off
    S = Song(60, 16, 60, 'yu')   # C 羽調 (on A)
    for n, p, pan, vol in [('pad', 'slow', 64, 80), ('trem', 'trem', 54, 60), ('koto', 'koto', 80, 80), ('shaku', 'shaku', 40, 85), ('timp', 'timp', 64, 85), ('choir', 'choir', 64, 50)]: S.track(n, P[p], pan, vol=vol)
    high = ["6'", "1''", "3''", "2''", "5'"]
    for bar in range(16):
        b = bar * 4; S.note('pad', S.midi('6,,'), b, 4, 60, swell=True); S.note('pad', S.midi('3,'), b, 4, 50, swell=True)
        if bar % 2 == 1: S.note('trem', S.midi('6,'), b + 2, 2, 50, swell=True)
        if bar % 4 == 0: S.note('timp', S.midi('6,,'), b, 2, 70); S.hit('china', b + 2, 35)
        for k in range(2): S.note('koto', S.midi(high[(bar * 2 + k * 3) % 5]), b + 1 + k * 1.5, 1, 45)
    S.line('shaku', "~6*4 5*2 3*2 ~6*6 0*2 1'*3 6*1 5*4 3*4 0*4 ~6*8", 16, 70, vib=True); S.pad('choir', 40, 8, ['6,', '3,'], vel=40)
    S.render(f'{od}/youming.mp3')

if 'pangu' in which:   # 盤古 (the giant): timpani and taiko pounding, brass and a full choir, the fiddle and shakuhachi over it
    S = Song(84, 24, 62, 'yu')
    for n, p, pan, vol in [('timp', 'timp', 64, 115), ('taiko', 'taiko', 64, 110), ('brass', 'brass', 56, 85), ('trombone', 'trombone', 70, 85), ('choir', 'choir', 64, 90), ('fiddle', 'fiddle', 78, 105), ('shaku', 'shaku', 46, 95), ('bass', 'bass', 60, 95)]: S.track(n, P[p], pan, vol=vol)
    R = ['6,', '6,', '4,', '5,', '6,', '1', '5,', '3,']
    for bar in range(24):
        b = bar * 4; r = S.midi(R[bar % 8])
        for off, v in [(0, 125), (1, 90), (1.5, 100), (2, 115), (3, 95), (3.5, 105)]: S.note('taiko', 38, b + off, 0.5, v)
        S.note('timp', r - 12, b, 2, 115); S.note('timp', r - 12, b + 2, 2, 100); S.note('bass', r - 24, b, 4, 90)
        if bar % 4 == 0: S.hit('china', b, 115)
        S.note('trombone', r - 12, b, 3, 80); S.note('brass', r, b + 2, 2, 70)
    S.pad('choir', 0, 24, R, vel=72)
    W = "~6*4 1'*2 6*2 5*3 3 6*4 ~1'*3 2' 3'*4 2'*2 1' 6 5*4 6*2 5 3 2*2 3 5 6*8"
    S.line('fiddle', W, 16, 100, vib=True); S.line('shaku', W, 48, 92, octave=1, vib=True); S.line('fiddle', W, 48, 85, vib=True)
    S.render(f'{od}/pangu.mp3')
