# A small SoundFont 2 player: reads a .sf2 (its recorded samples and the presets that map them across keys and
# velocities) and plays notes from it - the sample for the key, pitched by resampling, looped while held, shaped by
# its volume envelope, attenuation and pan - with pitch bends (slides) and vibrato. Enough for rendering music.
import struct, numpy as np
SR = 44100

class SF2:
    def __init__(s, path):
        b = open(path, 'rb').read(); s.chunks = {}
        def walk(off, end):
            while off < end:
                cid = b[off:off + 4]; size = struct.unpack('<I', b[off + 4:off + 8])[0]
                if cid in (b'RIFF', b'LIST'): walk(off + 12, off + 8 + size)
                else: s.chunks[cid.decode('latin1')] = (off + 8, size)
                off += 8 + size + (size & 1)
        walk(0, len(b))
        o, n = s.chunks['smpl']; s.smpl = np.frombuffer(b, np.int16, n // 2, o).astype(np.float32) / 32768
        def recs(name, fmt):
            o, n = s.chunks[name]; sz = struct.calcsize(fmt); return [struct.unpack(fmt, b[o + i * sz:o + (i + 1) * sz]) for i in range(n // sz)]
        s.phdr = recs('phdr', '<20sHHHIII'); s.pbag = recs('pbag', '<HH'); s.pgen = recs('pgen', '<Hh'); s.inst = recs('inst', '<20sH'); s.ibag = recs('ibag', '<HH'); s.igen = recs('igen', '<Hh')
        s.shdr = recs('shdr', '<20sIIIIIBbHH'); s.cache = {}
    @staticmethod
    def rng(v): return (v & 0xFF, (v >> 8) & 0xFF)   # (a key or velocity range: lo, hi in one 16-bit amount)
    def zones(s, bags, gens, a, z):
        out = []
        for i in range(a, z):
            g = {};
            for k in range(bags[i][0], bags[i + 1][0]): op, amt = gens[k]; g[op] = amt & 0xFFFF if op in (43, 44) else amt
            out.append(g)
        return out
    def preset(s, prog, bank=0):
        key = (bank, prog)
        if key in s.cache: return s.cache[key]
        idx = next(i for i, h in enumerate(s.phdr[:-1]) if h[1] == prog and h[2] == bank)
        pz = s.zones(s.pbag, s.pgen, s.phdr[idx][3], s.phdr[idx + 1][3]); pglob = pz[0] if pz and 41 not in pz[0] else {}
        regions = []
        for p in pz:
            if 41 not in p: continue
            pg = {**pglob, **p}; ii = p[41]; iz = s.zones(s.ibag, s.igen, s.inst[ii][1], s.inst[ii + 1][1]); iglob = iz[0] if iz and 53 not in iz[0] else {}
            for z in iz:
                if 53 not in z: continue
                g = {**iglob, **z}; kr = s.rng(g.get(43, 0x7F00)); vr = s.rng(g.get(44, 0x7F00)); pk = s.rng(pg.get(43, 0x7F00)); pv = s.rng(pg.get(44, 0x7F00))
                kr = (max(kr[0], pk[0]), min(kr[1], pk[1])); vr = (max(vr[0], pv[0]), min(vr[1], pv[1]))
                if kr[0] > kr[1] or vr[0] > vr[1]: continue
                add = lambda op, d=0: g.get(op, d) + pg.get(op, 0)   # (the preset's generators add to the instrument's)
                regions.append({'kr': kr, 'vr': vr, 'g': g, 'sh': s.shdr[g[53]], 'att': add(48), 'pan': add(17), 'coarse': add(51), 'fine': add(52),
                                'env': [add(33, -12000), add(34, -12000), add(35, -12000), add(36, -12000), add(37, 0), add(38, -12000)]})
        s.cache[key] = regions; return regions
    def note(s, prog, key, dur, vel=100, bank=0, bend=None, vib=0.0, vib_after=0.3, swell=False):
        regs = [r for r in s.preset(prog, bank) if r['kr'][0] <= key <= r['kr'][1] and r['vr'][0] <= vel <= r['vr'][1]]
        if not regs: return np.zeros((1, 2), np.float32)
        tc = lambda v: 2 ** (max(v, -12000) / 1200)
        out = None
        for r in regs:
            g, sh = r['g'], r['sh']; _, start, end, ls, le, rate, opitch, pcor, _, stype = sh
            start += g.get(0, 0) + 32768 * g.get(4, 0); end += g.get(1, 0) + 32768 * g.get(12, 0); ls += g.get(2, 0) + 32768 * g.get(45, 0); le += g.get(3, 0) + 32768 * g.get(50, 0)
            root = g.get(58, -1); root = opitch if root < 0 else root; scale = g.get(56, 100); mode = g.get(54, 0) & 3
            dl, at, ho, de, su, re = r['env']; rel = min(tc(re), 3.0); n = int(SR * (dur + rel)) + 1
            t = np.arange(n) / SR; cents = (key - root) * scale + r['coarse'] * 100 + r['fine'] + pcor
            if bend is not None: cents = cents + bend(t)   # (a slide: cents over time)
            if vib: cents = cents + vib * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - vib_after) / 0.3, 0, 1)
            step = 2 ** (cents / 1200) * rate / SR; pos = np.concatenate([[0], np.cumsum(step)[:-1]]) if np.ndim(step) else np.arange(n) * step
            data = s.smpl[start:end]; L = len(data)
            if mode in (1, 3) and le - ls > 8:
                a, z = ls - start, le - start; over = pos >= z; pos = np.where(over, a + np.mod(pos - a, z - a), pos)
            ok = pos < L - 1; i = np.minimum(pos.astype(np.int64), L - 2); f = pos - i; y = (data[i] * (1 - f) + data[i + 1] * f) * ok
            # the volume envelope: delay, attack, hold, decay to sustain; released at the note's end
            d0, a0, h0, e0 = tc(dl) if dl > -12000 else 0, tc(at), tc(ho) if ho > -12000 else 0, tc(de); sus = 10 ** (-max(0, su) / 200)
            env = np.where(t < d0, 0, np.where(t < d0 + a0, (t - d0) / max(a0, 1e-4), np.where(t < d0 + a0 + h0, 1, sus + (1 - sus) * np.exp(-(t - d0 - a0 - h0) / max(e0 / 4, 1e-3)))))
            if swell: env = env * np.clip(0.45 + 0.55 * t / max(0.4, dur * 0.5), 0, 1)
            rel_k = np.clip(1 - (t - dur) / max(rel, 0.02), 0, 1) ** 2; env = env * np.where(t > dur, rel_k, 1)
            amp = 10 ** (-(r['att'] * 0.4) / 200) * (vel / 127) ** 2
            pan = np.clip(r['pan'] / 500, -1, 1); lr = np.array([np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)], np.float32)
            y = (y * env * amp).astype(np.float32)[:, None] * lr[None, :]
            out = y if out is None else (out[:len(y)] + y[:len(out)] if len(out) != len(y) else out + y)
        return out
