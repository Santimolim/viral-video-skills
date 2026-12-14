"""High-res regional map textures from Natural Earth (world-atlas, public domain) for 3D relief-map shots.
Usage: python region_textures.py STUDIO OUT_DIR NAME lon0 lon1 lat0 lat1 [focus_iso_numeric] [W]
Writes OUT_DIR/NAME_{land,focus,borders,height}.png (equirectangular crop, aspect corrected by cos(mid-lat))
and NAME.json with the bbox so shots can convert lon/lat -> plane coordinates (see vve3d.relief_map)."""
import json, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, __import__("os").path.dirname(__file__))
from earth_textures import decode, fbm

def main():
    st, out, name = sys.argv[1], sys.argv[2], sys.argv[3]
    lon0, lon1, lat0, lat1 = map(float, sys.argv[4:8])
    focus = sys.argv[8] if len(sys.argv) > 8 else None
    W = int(sys.argv[9]) if len(sys.argv) > 9 else 2400
    asp = (lon1 - lon0) * math.cos(math.radians((lat0 + lat1) / 2)) / (lat1 - lat0); H = round(W / asp)
    def P(lo, la): return ((lo - lon0) / (lon1 - lon0) * W, (lat1 - la) / (lat1 - lat0) * H)
    def draw(polys, line=None):
        im = Image.new("L", (W, H), 0); d = ImageDraw.Draw(im)
        for poly in polys:
            for k, r in enumerate(poly):
                pts = [P(lo, la) for lo, la in r]
                if line: d.line(pts + [pts[0]], fill=255, width=line)
                elif len(pts) > 2: d.polygon(pts, fill=255 if k == 0 else 0)
        return im
    topo = json.load(open(f"{st}/node_modules/world-atlas/countries-50m.json", encoding="utf-8"))
    land = decode(json.load(open(f"{st}/node_modules/world-atlas/land-50m.json", encoding="utf-8")), "land")
    countries = decode(topo, "countries")
    m = draw(land); m.save(f"{out}/{name}_land.png")
    draw(countries, line=max(2, W // 900)).save(f"{out}/{name}_borders.png")
    if focus:
        geos = [g for g in topo["objects"]["countries"]["geometries"] if str(g.get("id")) == focus]
        t2 = dict(topo); t2["objects"] = {"f": {"type": "GeometryCollection", "geometries": geos}}
        draw(decode(t2, "f")).save(f"{out}/{name}_focus.png")
    # relief: soft coast ramp x fractal mountains (original, not real elevation data)
    a = np.asarray(m.filter(ImageFilter.GaussianBlur(W / 120)), np.float32) / 255
    n = fbm(W, H, 7, octaves=7, base=6); ridge = 1 - np.abs(fbm(W, H, 11, octaves=6, base=5) * 2 - 1)
    h = np.clip(a * (0.25 + 0.55 * n + 0.45 * ridge ** 3), 0, 1) * (np.asarray(m, np.float32) / 255 * 0.85 + 0.15)
    yy, xx = np.mgrid[0:H, 0:W]; e = np.minimum(np.minimum(xx / W, 1 - xx / W), np.minimum(yy / H, 1 - yy / H))
    h *= np.clip(e / 0.08, 0, 1) ** 1.5                     # relief sinks to sea level at the tile border
    Image.fromarray((h * 65535).astype(np.uint16)).save(f"{out}/{name}_height.png")
    json.dump({"lon0": lon0, "lon1": lon1, "lat0": lat0, "lat1": lat1, "aspect": asp, "W": W, "H": H}, open(f"{out}/{name}.json", "w"))
    print(f"{name}: {W}x{H}")

if __name__ == "__main__":
    main()
