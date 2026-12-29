#!/usr/bin/env python3
"""Measure a render against the reference reels (numbers, not adjectives).

    python style_match.py VIDEO.mp4 [--family F1] [--set fav|all|family] [--out DIR] [--sheet]
    python style_match.py --build-refs REFS_DIR        # (re)measure every R??.mp4 -> research/reference-metrics.json

Metrics (1080x1920 proxy at 108x192, sampled at 6 fps):
  luma_p5 / luma_p50 / luma_p95   exposure envelope (refs: dark, never pure black, hot highlights)
  black_pct                       % pixels with luma < 0.02 (refs keep a tinted floor)
  sat_med                         HSV saturation median of pixels with luma > 0.05
  colorful                        Hasler-Suesstrunk colourfulness (0-1 scale /100)
  warm                            mean (R-B) of lit pixels: >0 warm, <0 cool
  jumps_per_min                   big jumps per minute: hard cuts + whips/flashes/very fast moves (6 fps diff > 0.12)
  events_per_s                    visible state changes (local diff peaks; lights turning on, pops, moves)
  motion                          mean abs frame diff x100 (how much the picture moves)
  longest_still_s                 longest span without an event (the drop risk)
  caption_luma                    median luma of the caption band y 0.15-0.28 (white text needs < 0.5)
  lufs                            integrated loudness (ffmpeg ebur128)
Each metric is scored against the p10-p90 range of the chosen reference set: inside = 1, outside = falls off with
distance. The verdict lists what to change, in plain words. Writes report.md + match.json (+ sheet.jpg with --sheet:
our frames next to the favourite references).
"""
import argparse, json, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REF_JSON = os.path.join(HERE, "..", "research", "reference-metrics.json")
FAV = ["R16", "R17", "R18", "R19", "R20"]
W, H, FPS = 108, 192, 6

ADVICE = {
    "luma_p50": ("the picture is too dark overall: raise exposure / key light", "the picture is too bright: lower exposure, darker set, one light source"),
    "luma_p5": ("shadows crush to black: add a tinted floor (grade shadowTint) or fill", "shadows are washed out: deepen the blacks / more contrast"),
    "luma_p95": ("no hot highlights: add emissive lights, specular, bloom", "highlights clip too much: lower bloom / emissive k"),
    "black_pct": ("", "too much pure black: tint the darks, add bokeh/beams in voids"),
    "sat_med": ("colours are grey: raise grade saturation, coloured rims, saturated props", "over-saturated: pull saturation back"),
    "colorful": ("not colourful enough: more hue variety (warm key vs cool night, coloured lights)", "too many competing colours: keep the palette to 2-3 hues + one accent"),
    "warm": ("too cool / blue: add a warm key or warm practicals", "too warm / orange: add cool night fill"),
    "jumps_per_min": ("very few big jumps (fine only if the camera travels through one living set)", "too many big jumps (cuts, whips, flashes, very fast moves): revisit sets, calmer moves between cuts"),
    "events_per_s": ("too few visible changes: light something up, pop a gauge, move the camera on stressed words", "very busy: give big moments room"),
    "motion": ("the picture barely moves: camera creep, subject loops, music pulses", "motion is frantic: slow camera moves, fewer whips"),
    "longest_still_s": ("", "a long stretch without any visible change: add an in-world event there"),
    "caption_luma": ("", "the caption band is bright: add the top scrim / darker sky behind captions"),
    "lufs": ("too quiet: re-run mix (-14 LUFS)", "too loud: re-run mix (-14 LUFS)"),
}
ORDER = list(ADVICE)


def frames(path, fps=FPS):
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps={fps},scale={W}:{H}:flags=area,format=rgb24", "-f", "rawvideo", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32) / 255.0


def lufs(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-vn", "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True, errors="ignore")
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    return float(m[-1]) if m else None


def measure(path):
    a = frames(path)
    l = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    mx, mn = a.max(-1), a.min(-1)
    s = np.where(mx > 1e-3, (mx - mn) / np.maximum(mx, 1e-3), 0)
    lit = l > 0.05
    rg = a[..., 0] - a[..., 1]; yb = 0.5 * (a[..., 0] + a[..., 1]) - a[..., 2]
    col = [float(np.sqrt(rg[i].std() ** 2 + yb[i].std() ** 2) + 0.3 * np.sqrt(rg[i].mean() ** 2 + yb[i].mean() ** 2)) for i in range(len(a))]
    d = np.abs(np.diff(l, axis=0)).mean(axis=(1, 2)) if len(l) > 1 else np.zeros(1)
    cuts = int((d > 0.12).sum())
    # events: local peaks of the diff signal above an adaptive floor, >= 0.33 s apart, cuts included
    floor = max(0.006, float(np.median(d)) * 2.2)
    ev = []
    for i in range(1, len(d) - 1):
        if d[i] > floor and d[i] >= d[i - 1] and d[i] >= d[i + 1] and (not ev or i - ev[-1] >= 2):
            ev.append(i)
    dur = len(a) / FPS
    gaps = np.diff([0] + ev + [len(d)]) / FPS if len(d) else np.array([dur])
    band = l[:, int(0.15 * H):int(0.28 * H), int(0.1 * W):int(0.9 * W)]
    m = {
        "duration_s": round(dur, 2),
        "luma_p5": float(np.percentile(l, 5)), "luma_p50": float(np.median(l)), "luma_p95": float(np.percentile(l, 95)),
        "black_pct": float((l < 0.02).mean() * 100),
        "sat_med": float(np.median(s[lit])) if lit.any() else 0.0,
        "colorful": float(np.median(col)),
        "warm": float((a[..., 0] - a[..., 2])[lit].mean()) if lit.any() else 0.0,
        "jumps_per_min": cuts / max(dur, 1e-3) * 60,
        "events_per_s": len(ev) / max(dur, 1e-3),
        "motion": float(d.mean() * 100),
        "longest_still_s": float(gaps.max()) if len(gaps) else dur,
        "caption_luma": float(np.median(band)),
        "lufs": lufs(path),
    }
    return {k: (round(v, 4) if isinstance(v, float) else v) for k, v in m.items()}, a


def score(m, refs):
    out, tot = {}, []
    for k in ORDER:
        vals = [r[k] for r in refs if r.get(k) is not None]
        if m.get(k) is None or len(vals) < 2:
            continue
        lo, hi = np.percentile(vals, 10), np.percentile(vals, 90)
        if k == "lufs":  # delivery target, not a style choice
            lo, hi = -15.0, -13.0
        span = max(hi - lo, 1e-6, 0.15 * abs(np.median(vals)))
        v = m[k]
        if k in ("black_pct", "longest_still_s", "caption_luma"):  # one-sided: lower is never bad
            lo = -1e9
        if lo <= v <= hi:
            sc, side = 1.0, 0
        else:
            dist = (lo - v) if v < lo else (v - hi)
            sc, side = float(max(0.0, 1 - dist / span)), (-1 if v < lo else 1)
        out[k] = {"ours": v, "ref_p10": round(float(np.percentile(vals, 10)), 4), "ref_p50": round(float(np.median(vals)), 4), "ref_p90": round(float(hi), 4), "score": round(sc, 2), "side": side}
        tot.append(sc)
    return out, (round(100 * float(np.mean(tot)), 1) if tot else None)


def sheet(ours, path_out, refs_dir, n=6):
    from PIL import Image, ImageDraw
    tw, th = 216, 384
    idx = np.linspace(0.05, 0.95, n)
    rows = [("OURS", [Image.fromarray((ours[int(i * (len(ours) - 1))] * 255).astype(np.uint8)).resize((tw, th)) for i in idx])]
    for rid in FAV:
        p = os.path.join(refs_dir, f"{rid}.mp4")
        if not os.path.exists(p):
            continue
        fr = frames(p, fps=1)
        rows.append((rid, [Image.fromarray((fr[int(i * (len(fr) - 1))] * 255).astype(np.uint8)).resize((tw, th)) for i in idx]))
    img = Image.new("RGB", (60 + n * tw, len(rows) * th), (14, 14, 18))
    dr = ImageDraw.Draw(img)
    for r, (name, ims) in enumerate(rows):
        dr.text((6, r * th + 8), name, fill=(255, 210, 74))
        for c, im in enumerate(ims):
            img.paste(im, (60 + c * tw, r * th))
    img.save(path_out, quality=88)


def build_refs(refs_dir):
    data = {}
    for f in sorted(os.listdir(refs_dir)):
        if re.fullmatch(r"R\d\d\.mp4", f):
            print("measuring", f, flush=True)
            data[f[:3]] = measure(os.path.join(refs_dir, f))[0]
    fam = {}
    inv = os.path.join(HERE, "..", "research", "reference-inventory.json")
    if os.path.exists(inv):
        for r in json.load(open(inv, encoding="utf-8")):
            fam[r["id"]] = r.get("style_family")
    extra = {"R14": "F5", "R15": "F5", "R16": "F1", "R17": "F6", "R18": "F6", "R19": "F6", "R20": "F1"}
    for k, v in data.items():
        v["family"] = fam.get(k) or extra.get(k)
        v["favourite"] = k in FAV
    json.dump(data, open(REF_JSON, "w", encoding="utf-8"), indent=1)
    print("wrote", REF_JSON, len(data), "refs")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video", nargs="?")
    ap.add_argument("--build-refs", metavar="REFS_DIR")
    ap.add_argument("--set", default="fav", choices=["fav", "all", "family"])
    ap.add_argument("--family")
    ap.add_argument("--out")
    ap.add_argument("--sheet", action="store_true")
    ap.add_argument("--refs-dir", default=os.path.expanduser("~/Videos/viral-video-engine/refs_raw"))
    a = ap.parse_args()
    if a.build_refs:
        return build_refs(a.build_refs)
    if not a.video:
        ap.error("VIDEO required")
    refs = json.load(open(REF_JSON, encoding="utf-8"))
    if a.set == "fav":
        chosen = {k: v for k, v in refs.items() if v.get("favourite")}
    elif a.set == "family":
        if not a.family:
            ap.error("--set family needs --family F1..F6")
        chosen = {k: v for k, v in refs.items() if v.get("family") == a.family}
    else:
        chosen = refs
    m, fr = measure(a.video)
    res, total = score(m, list(chosen.values()))
    out = a.out or os.path.join(os.path.dirname(os.path.abspath(a.video)), "style_match")
    os.makedirs(out, exist_ok=True)
    fixes = []
    for k, r in res.items():
        if r["score"] < 1 and r["side"]:
            msg = ADVICE[k][0 if r["side"] < 0 else 1]
            if msg:
                fixes.append((r["score"], k, msg))
    fixes.sort()
    lines = [f"# Style match — {os.path.basename(a.video)}", "",
             f"Reference set: **{a.set}{' ' + a.family if a.family else ''}** ({', '.join(sorted(chosen))}) · match **{total} %**", "",
             "| metric | ours | refs p10 | p50 | p90 | score |", "|---|---|---|---|---|---|"]
    for k in ORDER:
        if k in res:
            r = res[k]
            lines.append(f"| {k} | {r['ours']} | {r['ref_p10']} | {r['ref_p50']} | {r['ref_p90']} | {'OK' if r['score'] == 1 else r['score']} |")
    lines += ["", "## What to change (worst first)"] + ([f"- **{k}** ({s}): {msg}" for s, k, msg in fixes] or ["- nothing: every metric sits inside the reference range"])
    open(os.path.join(out, "report.md"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
    json.dump({"video": os.path.basename(a.video), "set": a.set, "family": a.family, "match": total, "metrics": m, "scores": res}, open(os.path.join(out, "match.json"), "w", encoding="utf-8"), indent=1)
    if a.sheet:
        sheet(fr, os.path.join(out, "sheet.jpg"), a.refs_dir)
    print("\n".join(lines))


if __name__ == "__main__":
    sys.exit(main())
