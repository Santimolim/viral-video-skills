#!/usr/bin/env python3
"""Print technical metadata of one or more videos as JSON.
Usage: python inspect_video.py VIDEO [VIDEO...] [--out report.json]"""
import argparse, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from _common import summary

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("videos", nargs="+"); ap.add_argument("--out")
a = ap.parse_args()
res = []
for v in a.videos:
    if not Path(v).exists():
        print(f"WARN: missing {v}", file=sys.stderr); continue
    res.append(summary(v))
txt = json.dumps(res if len(res) != 1 else res[0], indent=2, ensure_ascii=False)
if a.out: Path(a.out).write_text(txt, encoding="utf-8")
print(txt)
