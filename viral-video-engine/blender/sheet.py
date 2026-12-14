"""Contact sheet of shot stills: python sheet.py SHOTS_DIR OUT.jpg [cols] [w]"""
import sys, os, glob
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 5; w = int(sys.argv[4]) if len(sys.argv) > 4 else 270; h = w * 16 // 9
fs = sorted(glob.glob(os.path.join(d, "*", "still_*.jpg"))); rows = (len(fs) + cols - 1) // cols
S = Image.new("RGB", (cols * w, rows * (h + 20)), (20, 20, 20)); dr = ImageDraw.Draw(S)
for i, f in enumerate(fs):
    x, y = (i % cols) * w, (i // cols) * (h + 20); S.paste(Image.open(f).convert("RGB").resize((w, h)), (x, y + 20))
    dr.text((x + 4, y + 4), os.path.basename(os.path.dirname(f)) + " " + os.path.basename(f)[6:10], fill=(255, 220, 0))
S.save(out, quality=90); print(out)
