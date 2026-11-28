#!/usr/bin/env python3
"""Build assets/worldmap.jpg: the painted background of the 武林群英傳 world map.

Projection: plate carree (linear lon/lat), lon 70E-138E, lat 15N-56N,
40 px per degree -> 2720 x 1640 px.   x = (lon - 70) * 40,  y = (56 - lat) * 40

Data (downloaded once into a cache directory outside the repo):
  * Elevation: AWS Open Data "Terrain Tiles" (Mapzen), Terrarium PNG encoding, zoom 6
    https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png
  * Coastlines, land, countries, lakes, rivers: Natural Earth 1:10m (public domain)
    https://github.com/nvkelso/natural-earth-vector/tree/master/geojson

Needs only numpy and Pillow.  Usage:
  python tools/build_worldmap.py [--cache DIR] [--out assets/worldmap.jpg] [--debug-cities]
"""
import argparse
import json
import math
import os
import sys
import urllib.request

import numpy as np
from PIL import Image, ImageDraw

LON0, LON1, LAT0, LAT1 = 70.0, 138.0, 15.0, 56.0
PPD = 40
W, H = int((LON1 - LON0) * PPD), int((LAT1 - LAT0) * PPD)  # 2720 x 1640
SS = 2  # supersampling for vector layers

ZOOM = 6
TERRARIUM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/{}.geojson'
NE_FILES = ['ne_10m_land', 'ne_10m_admin_0_countries', 'ne_10m_lakes',
            'ne_10m_rivers_lake_centerlines']
CHINA_A3 = {'CHN', 'TWN', 'HKG', 'MAC'}

rng = np.random.default_rng(20261127)


# ----------------------------------------------------------------------------- utils
def fetch(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return path
    os.makedirs(os.path.dirname(path), exist_ok=True)
    print('download', url)
    req = urllib.request.Request(url, headers={'User-Agent': 'WulinHeroes-mapbuilder'})
    with urllib.request.urlopen(req, timeout=120) as r:
        data = r.read()
    with open(path + '.part', 'wb') as f:
        f.write(data)
    os.replace(path + '.part', path)
    return path


def box_blur(a, r, axis):
    if r < 1:
        return a
    n = a.shape[axis]
    pad = [(0, 0)] * a.ndim
    pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad, mode='edge'), axis=axis, dtype=np.float64)
    hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
    lo = np.take(c, np.arange(0, n), axis=axis)
    return ((hi - lo) / (2 * r + 1)).astype(np.float32)


def blur(a, sigma):
    """Approximate gaussian blur (three box passes per axis)."""
    if sigma <= 0:
        return a.astype(np.float32)
    r = max(1, int(round(math.sqrt(12 * sigma * sigma / 3 + 1) / 2)))
    out = a.astype(np.float32)
    for _ in range(3):
        out = box_blur(out, r, 0)
        out = box_blur(out, r, 1)
    return out


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    t = np.asarray(t, np.float32)
    if t.ndim == 2:
        t = t[..., None]
    return a + (b - a) * t


def col(*rgb):
    return np.array(rgb, np.float32) / 255.0


def noise(scale, octaves=4, persist=0.5):
    """Value noise in [-1, 1] at output size, feature size ~scale px."""
    total = np.zeros((H, W), np.float32)
    amp, norm, s = 1.0, 0.0, float(scale)
    for _ in range(octaves):
        gw, gh = max(2, int(W / s) + 2), max(2, int(H / s) + 2)
        g = rng.random((gh, gw)).astype(np.float32)
        im = Image.fromarray(g).resize((int(gw * s), int(gh * s)), Image.BICUBIC)
        total += amp * np.asarray(im, np.float32)[:H, :W]
        norm += amp
        amp *= persist
        s /= 2
        if s < 1:
            break
    total /= norm
    return (total - total.mean()) / (total.std() + 1e-6) * 0.5


def to_px(lon, lat, ss=1):
    return ((lon - LON0) * PPD * ss, (LAT1 - lat) * PPD * ss)


# ----------------------------------------------------------------------------- vectors
def load_geojson(cache, name):
    path = fetch(NE.format(name), os.path.join(cache, 'ne', name + '.geojson'))
    with open(path, encoding='utf-8') as f:
        return json.load(f)['features']


def polygons(geom):
    if not geom:
        return []
    if geom['type'] == 'Polygon':
        return [geom['coordinates']]
    if geom['type'] == 'MultiPolygon':
        return geom['coordinates']
    return []


def lines(geom):
    if not geom:
        return []
    if geom['type'] == 'LineString':
        return [geom['coordinates']]
    if geom['type'] == 'MultiLineString':
        return geom['coordinates']
    return []


def in_view(coords, margin=2):
    xs = [p[0] for p in coords]
    ys = [p[1] for p in coords]
    return not (max(xs) < LON0 - margin or min(xs) > LON1 + margin or
                max(ys) < LAT0 - margin or min(ys) > LAT1 + margin)


def poly_mask(features, ss=SS, keep=lambda f: True):
    im = Image.new('L', (W * ss, H * ss), 0)
    dr = ImageDraw.Draw(im)
    for f in features:
        if not keep(f):
            continue
        for poly in polygons(f['geometry']):
            if not poly or not in_view(poly[0]):
                continue
            dr.polygon([to_px(x, y, ss) for x, y, *_ in poly[0]], fill=255)
            for hole in poly[1:]:
                if len(hole) > 2:
                    dr.polygon([to_px(x, y, ss) for x, y, *_ in hole], fill=0)
    return np.asarray(im.resize((W, H), Image.BOX), np.float32) / 255.0


# ----------------------------------------------------------------------------- elevation
def merc_px(lon, lat, z):
    n = 256 * 2 ** z
    x = (lon + 180.0) / 360.0 * n
    lat_r = np.radians(lat)
    y = (1.0 - np.arcsinh(np.tan(lat_r)) / math.pi) / 2.0 * n
    return x, y


def load_elevation(cache):
    x0, y0 = merc_px(LON0, LAT1, ZOOM)
    x1, y1 = merc_px(LON1, LAT0, ZOOM)
    tx0, ty0 = int(x0 // 256), int(y0 // 256)
    tx1, ty1 = int(x1 // 256), int(y1 // 256)
    mos = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256), np.float32)
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            p = fetch(TERRARIUM.format(z=ZOOM, x=tx, y=ty),
                      os.path.join(cache, 'terrarium', str(ZOOM), f'{tx}_{ty}.png'))
            a = np.asarray(Image.open(p).convert('RGB'), np.float32)
            h = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
            mos[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = h
    # reproject: output pixel centre -> lon/lat -> mercator pixel -> bilinear sample
    lon = LON0 + (np.arange(W) + 0.5) / PPD
    lat = LAT1 - (np.arange(H) + 0.5) / PPD
    mx, _ = merc_px(lon, 0.0, ZOOM)
    _, my = merc_px(0.0, lat, ZOOM)
    fx = mx - tx0 * 256 - 0.5
    fy = my - ty0 * 256 - 0.5
    ix = np.clip(np.floor(fx).astype(int), 0, mos.shape[1] - 2)
    iy = np.clip(np.floor(fy).astype(int), 0, mos.shape[0] - 2)
    wx = (fx - ix)[None, :]
    wy = (fy - iy)[:, None]
    IY, IX = iy[:, None], ix[None, :]
    e = (mos[IY, IX] * (1 - wx) * (1 - wy) + mos[IY, IX + 1] * wx * (1 - wy) +
         mos[IY + 1, IX] * (1 - wx) * wy + mos[IY + 1, IX + 1] * wx * wy)
    return e.astype(np.float32)


def hillshade(elev, exaggeration, az_deg=315.0, alt_deg=40.0):
    lat = LAT1 - (np.arange(H) + 0.5) / PPD
    dx = (111320.0 / PPD) * np.cos(np.radians(lat))[:, None]
    dy = 111320.0 / PPD
    z = elev * exaggeration
    gy, gx = np.gradient(z)
    sx = gx / dx
    sy = -gy / dy  # image y runs south
    az, alt = math.radians(az_deg), math.radians(alt_deg)
    lx, ly, lz = math.sin(az) * math.cos(alt), math.cos(az) * math.cos(alt), math.sin(alt)
    nx, ny, nz = -sx, -sy, np.ones_like(sx)
    nrm = np.sqrt(nx * nx + ny * ny + 1)
    return np.clip((nx * lx + ny * ly + nz * lz) / nrm, 0, 1).astype(np.float32)


# ----------------------------------------------------------------------------- rendering
def draw_lines(feats, width_of, ss=SS):
    """Return antialiased stroke mask (0..1) of the given line features."""
    im = Image.new('L', (W * ss, H * ss), 0)
    dr = ImageDraw.Draw(im)
    for f in feats:
        wpx = width_of(f)
        if not wpx:
            continue
        w = max(1, int(round(wpx * ss)))
        for ln in lines(f['geometry']):
            if len(ln) < 2 or not in_view(ln):
                continue
            pts = [to_px(x, y, ss) for x, y, *_ in ln]
            dr.line(pts, fill=255, width=w, joint='curve')
            if w > 2:
                r = w / 2
                for px, py in (pts[0], pts[-1]):
                    dr.ellipse([px - r, py - r, px + r, py + r], fill=255)
    return np.asarray(im.resize((W, H), Image.BOX), np.float32) / 255.0


def isoline(field, level, width):
    gy, gx = np.gradient(field)
    g = np.sqrt(gx * gx + gy * gy) + 1e-6
    d = np.abs(field - level) / g  # approx pixel distance to the contour
    return np.clip(1.0 - d / width, 0, 1)


def wave_marks(sea_open, step=46):
    """Sparse little ink wave crests (old-map style) over open sea."""
    im = Image.new('L', (W * SS, H * SS), 0)
    dr = ImageDraw.Draw(im)
    for gy in range(step // 2, H, step):
        for gx in range(step // 2, W, step):
            jx = gx + int(rng.integers(-step // 3, step // 3 + 1))
            jy = gy + int(rng.integers(-step // 3, step // 3 + 1))
            if not (0 <= jx < W and 0 <= jy < H) or sea_open[jy, jx] < 0.99:
                continue
            if rng.random() < 0.35:
                continue
            r = rng.uniform(4.0, 6.5) * SS
            cx, cy = jx * SS, jy * SS
            for k in (-1, 1):  # two small arcs side by side, like ﹏
                bx = cx + k * r * 0.95
                dr.arc([bx - r, cy - r, bx + r, cy + r], 200, 340, fill=255, width=max(1, SS))
    return np.asarray(im.resize((W, H), Image.BOX), np.float32) / 255.0


def build(cache, out, debug_cities=False):
    print('elevation...')
    elev = load_elevation(cache)

    print('vectors...')
    land_f = load_geojson(cache, 'ne_10m_land')
    countries = load_geojson(cache, 'ne_10m_admin_0_countries')
    lakes_f = load_geojson(cache, 'ne_10m_lakes')
    rivers_f = load_geojson(cache, 'ne_10m_rivers_lake_centerlines')

    land = poly_mask(land_f)
    china = poly_mask(countries, keep=lambda f: f['properties'].get('ADM0_A3') in CHINA_A3)
    lakes = poly_mask(lakes_f, keep=lambda f: (f['properties'].get('scalerank') or 0) <= 8)
    water_in_land = np.clip(lakes, 0, 1)

    lon = (LON0 + (np.arange(W) + 0.5) / PPD)[None, :].repeat(H, 0)
    lat = (LAT1 - (np.arange(H) + 0.5) / PPD)[:, None].repeat(W, 1)

    # ------------------------------------------------ terrain colour
    e_land = np.maximum(elev, 0)
    e_s = blur(e_land, 1.2)
    paper = col(234, 219, 182)

    # climate fields (hand-tuned, smooth)
    south = smoothstep(35.5, 31.0, lat)                    # humid south of Qinling-Huai
    west = smoothstep(108.0, 100.0, lon) * smoothstep(34.0, 37.5, lat)
    gobi = np.exp(-(((lon - 106.0) / 7.5) ** 2 + ((lat - 42.5) / 2.6) ** 2))
    taklim = np.exp(-(((lon - 83.5) / 6.0) ** 2 + ((lat - 39.0) / 1.9) ** 2))
    junggar = np.exp(-(((lon - 86.0) / 3.5) ** 2 + ((lat - 45.3) / 1.2) ** 2))
    arid = np.clip(np.maximum(west, gobi * 1.1) * smoothstep(2600, 1400, e_s), 0, 1)
    arid = np.maximum(arid, 0.6 * smoothstep(64, 74, lon) * smoothstep(38, 42, lat))
    core_desert = np.clip(np.maximum(taklim * 1.25, gobi * 0.55) + junggar * 0.7, 0, 1) \
        * smoothstep(2000, 1100, e_s)
    northeast = smoothstep(117.0, 123.0, lon) * smoothstep(39.5, 43.0, lat)
    siberia = smoothstep(49.0, 52.0, lat) * smoothstep(95, 110, lon)
    tropic = smoothstep(26.0, 20.0, lat)

    loess = col(214, 190, 138)
    olive = col(184, 176, 122)
    green = col(160, 170, 112)
    green_hi = col(128, 146, 98)
    sand = col(228, 200, 142)
    ochre = col(214, 166, 98)
    grey = col(192, 184, 164)
    snow = col(244, 242, 236)

    c = mix(loess[None, None, :], olive, smoothstep(300, 1400, e_s) * (1 - south))
    c = mix(c, mix(green, green_hi, smoothstep(300, 1800, e_s)), np.clip(south, 0, 1))
    c = mix(c, col(150, 165, 104), tropic * 0.6)
    c = mix(c, col(146, 160, 102), northeast * 0.85)
    c = mix(c, col(168, 166, 120), siberia * 0.6)
    c = mix(c, sand, arid)
    c = mix(c, ochre, core_desert * 0.8)
    # cool upland greys, then snow on the highest ground
    hi = smoothstep(3000, 4400, e_s)
    c = mix(c, grey, hi * 0.85)
    c = mix(c, snow, smoothstep(5000, 6000, e_s) * 0.85)
    # soften toward paper so it reads as painted wash, not satellite
    c = mix(c, paper, 0.30)
    # gentle painterly mottling of the wash
    mott = noise(140, octaves=3)
    c = c * (1 + 0.045 * mott[..., None])

    # ------------------------------------------------ hillshade
    hs = hillshade(blur(elev, 1.0), exaggeration=3.0)
    base = math.sin(math.radians(40))  # shade of a flat surface
    rel = hs / base  # 1 on flats, <1 shadow, >1 lit
    shade = np.clip(1 + (rel - 1) * 0.6, 0.45, 1.25)
    relief = smoothstep(150, 900, e_s) * 0.5 + 0.5  # flatter lowlands less textured
    shade = 1 + (shade - 1) * relief
    land_rgb = c * shade[..., None]

    # ------------------------------------------------ sea
    depth = blur(np.clip(-elev, 0, 6000), 6.0)
    sea_c = mix(col(200, 210, 200)[None, None, :], col(168, 184, 182), smoothstep(150, 3500, depth))
    sea_c = mix(sea_c, paper, 0.25)
    sea_c = sea_c * (1 + 0.012 * mott[..., None])
    # coastal ripple lines from a blurred land field
    lf = blur(land, 5.0)
    ripples = np.zeros((H, W), np.float32)
    for lev, wdt, a in ((0.30, 0.9, 0.55), (0.12, 0.8, 0.40), (0.04, 0.7, 0.28)):
        ripples = np.maximum(ripples, isoline(lf, lev, wdt) * a)
    lf2 = blur(land, 14.0)
    ripples = np.maximum(ripples, isoline(lf2, 0.03, 0.7) * 0.2)
    ripples *= (1 - land)
    sea_open = (blur(land, 22.0) < 0.004).astype(np.float32)
    waves = wave_marks(sea_open) * 0.32
    ink_sea = col(70, 92, 104)

    rgb = mix(sea_c, land_rgb, land)
    rgb = mix(rgb, ink_sea, np.maximum(ripples, waves))

    # ------------------------------------------------ lakes (before the neighbour fade)
    lake_c = col(150, 178, 186)
    ink_w = col(48, 82, 112)
    rgb = mix(rgb, lake_c, water_in_land * land)
    lake_edge = np.clip(blur(lakes, 0.8) * (1 - lakes) * 4, 0, 1) * land
    rgb = mix(rgb, ink_w, lake_edge * 0.6)

    # ------------------------------------------------ neighbours fade
    china_soft = blur(china, 1.0)
    other = land * (1 - china_soft)
    gray = rgb.mean(axis=2, keepdims=True)
    faded = mix(rgb, gray, 0.6)
    faded = mix(faded, col(230, 221, 197), 0.5)
    rgb = mix(rgb, faded, other)

    # ------------------------------------------------ rivers

    def river_w(f):
        p = f['properties']
        sr = p.get('scalerank') or 10
        nm = (p.get('name_en') or '') + '|' + (p.get('name') or '')
        if any(k in nm for k in ('Yangtze', 'Chang Jiang', 'Jinsha', 'Huang', 'Yellow')):
            return 3.4 if sr <= 3 else 2.6
        return {1: 2.6, 2: 2.4, 3: 2.2, 4: 2.0, 5: 1.8, 6: 1.6, 7: 1.3, 8: 1.05}.get(int(sr), 0)
    rivers = draw_lines(rivers_f, river_w)
    rivers = np.clip(rivers * 1.15, 0, 1) * smoothstep(0.3, 0.8, land)
    rv_alpha = rivers * (0.85 * china_soft + 0.45 * (1 - china_soft))
    rgb = mix(rgb, ink_w, rv_alpha)

    # ------------------------------------------------ coast + China border ink
    ink = col(58, 42, 30)
    coast = np.clip(isoline(blur(land, 0.7), 0.5, 0.9), 0, 1)
    rgb = mix(rgb, ink, coast * 0.55)
    cb = blur(china, 1.0)
    border = np.clip(isoline(cb, 0.5, 1.7) + 0.35 * isoline(blur(china, 2.5), 0.5, 3.5), 0, 1)
    border_glow = isoline(blur(china, 4.0), 0.5, 5.0) * china  # soft inner wash band
    rgb = mix(rgb, col(150, 70, 50), border_glow * 0.18)
    rgb = mix(rgb, ink, border * 0.85)

    # ------------------------------------------------ paper texture + vignette
    fibre = noise(3, octaves=2) * 0.5 + noise(18, octaves=3) * 0.5
    blotch = noise(420, octaves=3)
    blotch = blotch * (0.35 + 0.65 * land)  # keep the sea calmer than the land
    rgb = rgb * (1 + 0.035 * fibre[..., None] + 0.04 * blotch[..., None])
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    vx = (xx - W / 2) / (W / 2)
    vy = (yy - H / 2) / (H / 2)
    vig = np.clip(1 - 0.16 * smoothstep(0.55, 1.45, np.sqrt(vx * vx * 0.9 + vy * vy * 1.1)), 0, 1)
    rgb = rgb * vig[..., None]
    rgb = mix(rgb, col(120, 88, 52), (1 - vig) * 0.6)

    img = Image.fromarray((np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB')
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    img.save(out, 'JPEG', quality=85, optimize=True, progressive=True)
    print('wrote', out, os.path.getsize(out), 'bytes', img.size)

    if debug_cities:
        dbg = img.copy()
        dr = ImageDraw.Draw(dbg)
        for name, lo, la in (('Beijing', 116.4, 39.9), ('Chengdu', 104.1, 30.7),
                             ('Hangzhou', 120.2, 30.3), ('Dunhuang', 94.7, 40.1),
                             ('Guangzhou', 113.3, 23.1), ('Shanghai', 121.47, 31.23),
                             ('Wuhan', 114.3, 30.6), ('Lhasa', 91.1, 29.65),
                             ('Taipei', 121.5, 25.03), ("Xi'an", 108.94, 34.34)):
            x, y = to_px(lo, la)
            dr.ellipse([x - 5, y - 5, x + 5, y + 5], outline=(220, 0, 0), width=2)
            dr.text((x + 7, y - 7), name, fill=(200, 0, 0))
        p = os.path.splitext(out)[0] + '_cities_debug.jpg'
        dbg.save(p, quality=85)
        print('wrote', p)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--cache', default=os.path.join(os.path.expanduser('~'), '.cache', 'wulinheroes-map'),
                    help='download cache directory (outside the repo)')
    here = os.path.dirname(os.path.abspath(__file__))
    ap.add_argument('--out', default=os.path.join(here, '..', 'assets', 'worldmap.jpg'))
    ap.add_argument('--debug-cities', action='store_true',
                    help='also write a copy with reference cities marked (for registration checks)')
    a = ap.parse_args()
    build(a.cache, a.out, a.debug_cities)


if __name__ == '__main__':
    sys.exit(main())
