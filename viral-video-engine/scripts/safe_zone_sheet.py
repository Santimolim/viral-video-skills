"""Contact sheets with the platform safe zone drawn on every frame (framing review).

    python safe_zone_sheet.py VIDEO.mp4|FRAMES_DIR OUT_DIR [--times 0.1,1.8,3.3] [--fps 2]

Safe zone on 1080x1920 (TikTok + Reels + Shorts UI): x 65-950, y 250-1480; right limit 910 below y 860.
Green = safe zone, red = stricter right limit beside the buttons, yellow band = captions (y 288-538).
A frames folder works with the names render_stills.mjs writes (f00045.jpg).
"""
import argparse, glob, os, re, subprocess, tempfile
from PIL import Image, ImageDraw

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("src"); ap.add_argument("out"); ap.add_argument("--times"); ap.add_argument("--fps", type=float, default=2)
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)
W, H, N, C = 380, 676, 12, 6
k = W / 1080

if os.path.isdir(a.src):
    frames = [(f"f{re.sub(r'[^0-9]', '', os.path.basename(p)) or '?'}", p) for p in sorted(glob.glob(os.path.join(a.src, "*.jpg")))]
else:
    tmp = tempfile.mkdtemp(prefix="safezone_")
    if a.times:
        frames = []
        for i, t in enumerate(float(x) for x in a.times.split(",")):
            p = os.path.join(tmp, f"{i:04d}.jpg")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.3f}", "-i", a.src, "-frames:v", "1", "-vf", f"scale={W}:{H}", p], check=True)
            if os.path.exists(p): frames.append((f"{t:.2f}s", p))
    else:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.src, "-vf", f"fps={a.fps},scale={W}:{H}", os.path.join(tmp, "%04d.jpg")], check=True)
        frames = [(f"~{i / a.fps:.1f}s", p) for i, p in enumerate(sorted(glob.glob(os.path.join(tmp, "*.jpg"))))]

for s in range(0, len(frames), N):
    part = frames[s:s + N]
    sheet = Image.new("RGB", (C * W, -(-len(part) // C) * H))
    for i, (name, p) in enumerate(part):
        im = Image.open(p).convert("RGB").resize((W, H)); d = ImageDraw.Draw(im)
        d.rectangle([65 * k, 250 * k, 950 * k, 1480 * k], outline=(0, 255, 120))
        d.line([910 * k, 860 * k, 910 * k, 1480 * k], fill=(255, 60, 60))
        for y in (288, 538): d.line([65 * k, y * k, 950 * k, y * k], fill=(255, 210, 60))
        d.text((6, H - 14), name, fill=(255, 255, 255)); sheet.paste(im, ((i % C) * W, (i // C) * H))
    o = os.path.join(a.out, f"safe_{s // N:02d}.jpg"); sheet.save(o, quality=88); print(o)
