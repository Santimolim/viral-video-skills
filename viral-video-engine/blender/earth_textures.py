"""Build original equirectangular Earth textures from Natural Earth (public domain, via world-atlas):
land mask, stylised day albedo, night city lights, country borders. Usage: python earth_textures.py STUDIO_DIR OUT_DIR [W]"""
import json, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

def decode(topo, obj):
    sx, sy = topo["transform"]["scale"]; tx, ty = topo["transform"]["translate"]
    arcs = []
    for a in topo["arcs"]:
        x = y = 0; pts = []
        for dx, dy in a:
            x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)
    def ring(idx):
        out = []
        for i in idx:
            p = arcs[i] if i >= 0 else arcs[~i][::-1]
            out.extend(p if not out else p[1:])
        return out
    polys = []
    geoms = topo["objects"][obj]["geometries"] if topo["objects"][obj]["type"] == "GeometryCollection" else [topo["objects"][obj]]
    for g in geoms:
        if g["type"] == "Polygon": polys.append([ring(r) for r in g["arcs"]])
        elif g["type"] == "MultiPolygon": polys.extend([[ring(r) for r in p] for p in g["arcs"]])
    return polys

def px(W, H, lon, lat): return ((lon + 180) / 360 * W, (90 - lat) / 180 * H)

def draw_polys(polys, W, H, line=None):
    im = Image.new("L", (W, H), 0); d = ImageDraw.Draw(im)
    for poly in polys:
        for k, r in enumerate(poly):
            pts = [px(W, H, lo, la) for lo, la in r]
            # split rings crossing the antimeridian (avoid horizontal smears)
            seg = [pts[0]]
            for p in pts[1:]:
                if abs(p[0] - seg[-1][0]) > W / 2:
                    if line is None and len(seg) > 2: d.polygon(seg, fill=255 if k == 0 else 0)
                    elif line and len(seg) > 1: d.line(seg, fill=255, width=line)
                    seg = [p]
                else: seg.append(p)
            if line is None and len(seg) > 2: d.polygon(seg, fill=255 if k == 0 else 0)
            elif line and len(seg) > 1: d.line(seg, fill=255, width=line)
    return im

def fbm(W, H, seed, octaves=6, base=4):
    rs = np.random.default_rng(seed); acc = np.zeros((H, W), np.float32); amp = 1.0; tot = 0
    for o in range(octaves):
        n = base * 2 ** o; g = rs.random((n // 2 + 1, n + 1)).astype(np.float32)
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
        acc += amp * np.asarray(im, np.float32) / 255; tot += amp; amp *= 0.55
    return acc / tot

def main():
    st, out = sys.argv[1], sys.argv[2]; W = int(sys.argv[3]) if len(sys.argv) > 3 else 4096; H = W // 2
    land = decode(json.load(open(f"{st}/node_modules/world-atlas/land-50m.json")), "land")
    countries = decode(json.load(open(f"{st}/node_modules/world-atlas/countries-50m.json")), "countries")
    mask = draw_polys(land, W, H); mask.save(f"{out}/land_mask.png")
    m = np.asarray(mask, np.float32) / 255
    borders = draw_polys(countries, W, H, line=max(1, W // 2048)); borders = Image.fromarray((np.asarray(borders, np.float32) * m).astype(np.uint8)); borders.save(f"{out}/borders.png")
    lat = np.linspace(90, -90, H)[:, None] * np.ones((1, W))
    n1 = fbm(W, H, 1); n2 = fbm(W, H, 2, base=8)
    # stylised biomes by latitude + noise: ice / taiga / green / savanna / desert
    a = np.abs(lat) + (n1 - 0.5) * 18
    green = np.array([0.20, 0.40, 0.18]); dry = np.array([0.62, 0.52, 0.32]); taiga = np.array([0.17, 0.30, 0.20]); ice = np.array([0.92, 0.94, 0.97])
    desert = np.clip(1 - np.abs(a - 24) / 9, 0, 1)[..., None] * (n2[..., None] > 0.45)
    col = green * np.ones((H, W, 1))
    col = col * (1 - desert) + dry * desert
    col = np.where((a > 48)[..., None], taiga, col)
    col = np.where((a > 66)[..., None], ice, col)
    col *= (0.82 + 0.36 * n2[..., None])
    coast = np.asarray(mask.filter(ImageFilter.GaussianBlur(W / 512)), np.float32) / 255
    ocean_deep = np.array([0.02, 0.07, 0.20]); ocean_shallow = np.array([0.05, 0.25, 0.42])
    sh = np.clip((coast - 0.02) * 3, 0, 1)[..., None]
    oc = ocean_deep * (1 - sh) + ocean_shallow * sh
    albedo = col * m[..., None] + oc * (1 - m[..., None])
    Image.fromarray((np.clip(albedo, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(f"{out}/earth_day.png")
    # night lights: speckles on land, denser near cities and coasts
    rs = np.random.default_rng(7); lights = np.zeros((H, W), np.float32)
    cities = [(-99.1, 19.4), (-74, 40.7), (-118.2, 34), (-87.6, 41.9), (-46.6, -23.5), (-58.4, -34.6), (-74.1, 4.7), (-77, -12), (-70.6, -33.4), (-43.2, -22.9), (-79.4, 43.7), (-123.1, 49.3), (-95.4, 29.8), (-80.2, 25.8), (-66.9, 10.5), (-0.1, 51.5), (2.35, 48.85), (-3.7, 40.4), (13.4, 52.5), (12.5, 41.9), (37.6, 55.7), (28.9, 41), (31.2, 30), (3.4, 6.5), (36.8, -1.3), (28, -26.2), (55.3, 25.2), (51.4, 35.7), (72.8, 19), (77.2, 28.6), (88.4, 22.6), (90.4, 23.8), (100.5, 13.7), (106.8, -6.2), (121, 14.6), (114.2, 22.3), (121.5, 31.2), (116.4, 39.9), (126.9, 37.5), (139.7, 35.7), (135.5, 34.7), (151.2, -33.9), (144.9, -37.8), (-2.2, 53.5), (4.9, 52.4), (9.2, 45.5), (-9.1, 38.7), (2.2, 41.4), (-5.98, 37.4), (-0.4, 39.5), (8.7, 50.1), (16.4, 48.2), (21, 52.2), (30.5, 50.4)]
    dens = np.zeros((H, W), np.float32)
    yy, xx = np.mgrid[0:H, 0:W]
    for lo, la in cities:
        cx, cy = px(W, H, lo, la); r = W / 90
        x0, x1, y0, y1 = int(max(0, cx - 3 * r)), int(min(W, cx + 3 * r)), int(max(0, cy - 3 * r)), int(min(H, cy + 3 * r))
        dens[y0:y1, x0:x1] += np.exp(-(((xx[y0:y1, x0:x1] - cx) ** 2 + (yy[y0:y1, x0:x1] - cy) ** 2) / (2 * r * r)))
    temperate = np.clip(1 - np.abs(np.abs(lat) - 35) / 30, 0, 1)
    prob = m * (0.003 + 0.02 * temperate * n2 ** 2 + 0.35 * np.clip(dens, 0, 1) ** 1.5 + 0.03 * np.clip((coast - 0.5) * 4, 0, 1)) * (np.abs(lat) < 70)
    lights = (rs.random((H, W)) < prob).astype(np.float32) * (0.4 + 0.6 * rs.random((H, W)))
    li = Image.fromarray((lights * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    li = Image.fromarray(np.clip(np.asarray(li, np.float32) * 1.6 + np.asarray(li.filter(ImageFilter.GaussianBlur(W / 1024)), np.float32) * 1.2, 0, 255).astype(np.uint8))
    li.save(f"{out}/earth_lights.png")
    print("ok", W, H)

if __name__ == "__main__":
    main()
