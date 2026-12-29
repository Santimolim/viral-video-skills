"""Rules over framing.json (written by framing_probe.mjs): who is cut, what sits under the app UI or the captions.

    python framing_lint.py framing.json OUT_DIR [--starts 0,5.2,...] [--video final.mp4]

BLOCKER = a viewer sees it as a mistake. NIT = worth a look. Exit code 1 when there is a BLOCKER.
It checks geometry only: a clean report still needs eyes (tangents, clutter, bad poses, empty pictures).
"""
import argparse, collections, json, os, subprocess, sys

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("data"); ap.add_argument("out"); ap.add_argument("--starts", default=""); ap.add_argument("--video")
a = ap.parse_args()
D = json.load(open(a.data, encoding="utf-8")); fps = D["fps"]; os.makedirs(a.out, exist_ok=True)
starts = [float(x) for x in a.starts.split(",") if x]
X0, X1, X1B, YB, Y0, Y1, C0, C1 = 65, 950, 910, 860, 250, 1480, 288, 538

area = lambda b: max(0, b[2] - b[0]) * max(0, b[3] - b[1])
inter = lambda p, q: area([max(p[0], q[0]), max(p[1], q[1]), min(p[2], q[2]), min(p[3], q[3])])


def outside(b, tol=8):
    r = []
    if b[0] < X0 - tol: r.append(f"left by {X0 - b[0]} px")
    lim = X1B if b[3] > YB else X1
    if b[2] > lim + tol: r.append(f"right by {b[2] - lim} px")
    if b[1] < Y0 - tol: r.append(f"top by {Y0 - b[1]} px")
    if b[3] > Y1 + tol: r.append(f"bottom by {b[3] - Y1} px")
    return r


hits = collections.OrderedDict()   # (shot, setup, level, who, rule) -> [frames, worst text, worst value]


def add(sh, su, lvl, who, rule, f, text, val):
    k = (sh, su["k"], lvl, who, rule)
    h = hits.setdefault(k, [[], text, -1])
    h[0].append(f)
    if val > h[2]: h[1], h[2] = text, val


for sh in D["shots"]:
    prev = None
    for su in sh["setups"]:
        for fr in su["frames"]:
            f, P, H, C = fr["f"], fr["people"], fr["hud"], fr["cards"]
            big = max([p["face"][3] - p["face"][1] for p in P if not p["back"]], default=0)
            for p in P:
                b = p["face"]; h = b[3] - b[1]
                if h < 45 or b[2] < 0 or b[0] > 1080 or b[3] < 0 or b[1] > 1920: continue
                main = not p["back"] and h >= 0.7 * big
                vis = inter(b, [0, 0, 1080, 1920]) / max(1, area(b))
                if vis < 0.08: continue   # someone who belongs to another setup
                if vis < 0.97: add(sh["shot"], su, "BLOCKER" if main else "NIT", p["n"], "cut", f, f"head cut by the frame ({vis:.0%} visible)", 1 - vis)
                cap = inter(b, [X0, C0, X1, C1]) / max(1, area(b))
                if cap > 0.12: add(sh["shot"], su, "BLOCKER" if main and cap > 0.25 else "NIT", p["n"], "caption", f, f"head {cap:.0%} behind the captions", cap)
                lim = X1B if b[3] > YB else X1; off = 1 - inter(b, [X0, -9999, lim, 9999]) / max(1, area(b))
                if main and off > 0.12: add(sh["shot"], su, "BLOCKER" if off > 0.4 else "NIT", p["n"], "side", f, f"face {off:.0%} under the app buttons / edge", off)
                for q in H:
                    k = inter(b, q["box"]) / max(1, area(b))
                    if k > 0.12: add(sh["shot"], su, "BLOCKER" if main and k > 0.25 else "NIT", q["n"], "covers", f, f"covers {k:.0%} of {p['n']}'s face", k)
                # a prop over anybody's face is a mistake even when the person is small and far (a calendar over grandma, 2026-12-29);
                # neighbours overlapping in a crowd are normal, so there only the main faces block
                names = {q["n"] for q in P}
                for n, k in p.get("by", []):
                    if n not in names and k >= 0.1: add(sh["shot"], su, "BLOCKER" if k >= 0.2 else "NIT", p["n"], "hidden" + n, f, f"face {k:.0%} covered by {n}", k)
                    elif n in names and main and k > 0.15: add(sh["shot"], su, "BLOCKER" if k >= 0.4 else "NIT", p["n"], "hidden" + n, f, f"face {k:.0%} covered by {n}", k)
            for q in H + C:
                b = q["box"]; o = outside(b); hud = "z" not in q
                if o and (hud or (b[2] > 0 and b[0] < 1080 and b[3] > 0 and b[1] < 1920)):
                    add(sh["shot"], su, "BLOCKER" if hud else "NIT", q["n"], "safe", f, "outside the safe zone: " + ", ".join(o), len(o))
                cap = inter(b, [X0, C0, X1, C1]) / max(1, area(b))
                if cap > 0.05: add(sh["shot"], su, "BLOCKER" if hud else "NIT", q["n"], "caption", f, f"{cap:.0%} under the captions", cap)
            for i, q in enumerate(H):
                for r in H[i + 1:]:
                    k = inter(q["box"], r["box"]) / max(1, min(area(q["box"]), area(r["box"])))
                    if k > 0.15: add(sh["shot"], su, "BLOCKER", q["n"], "stack", f, f"overlaps {r['n']} by {k:.0%}", k)
        first = {q["n"] for q in su["frames"][0]["hud"]}
        if prev is not None:
            for n in sorted(prev & first): add(sh["shot"], su, "NIT", n, "leak", su["a"], "stays on screen through the cut: is it meant to?", 0)
        prev = {q["n"] for q in su["frames"][-1]["hud"]}

# overlays nobody has time to read (sampled every ~10 frames, so the span is an estimate)
for sh in D["shots"]:
    on = collections.OrderedDict()
    fr = [(f["f"], su, {q["n"] for q in f["hud"]}) for su in sh["setups"] for f in su["frames"]]
    for i, (f, su, names) in enumerate(fr):
        nxt = fr[i + 1][0] if i + 1 < len(fr) else sh["len"]
        for n in names: o = on.setdefault(n, [f, su, 0]); o[2] += nxt - f
    for n, (f, su, d) in on.items():
        if d / fps < 0.75: add(sh["shot"], su, "BLOCKER" if d / fps < 0.45 else "NIT", n, "short", f, f"on screen only about {d / fps:.1f} s: nobody can read it", 1)

rows, times = [], []
for (s, k, lvl, who, rule), (F, text, _) in hits.items():
    t = (starts[s - 1] if s - 1 < len(starts) else 0) + F[len(F) // 2] / fps
    times.append(round(t, 2)); rows.append((0 if lvl == "BLOCKER" else 1, s, k, f"| {lvl} | {s}{chr(97 + k)} | {t:.2f} s | {who} | {text} | {min(F)}–{max(F)} |"))
rows.sort(); nb = sum(r[0] == 0 for r in rows); nset = sum(len(s["setups"]) for s in D["shots"])
people = sum(len(f["people"]) for s in D["shots"] for u in s["setups"] for f in u["frames"])
md = [f"# Framing: {'FAIL' if nb else 'PASS'} · {nb} blockers, {len(rows) - nb} nits · {len(D['shots'])} shots, {nset} setups", ""]
if not people: md += ["**No tracked people were found**: use `Figure`/`person()` or `S.track(obj, name)`, otherwise this only checks HUD items.", ""]
md += ["| level | setup | time | item | problem | frames in shot |", "|---|---|---|---|---|---|"] + [r[3] for r in rows]
md += ["", "Geometry only. Then look at the sheets (`safe_zone_sheet.py`) and run `quality-control/agents/framing-inspector.md`."]
open(os.path.join(a.out, "framing.md"), "w", encoding="utf-8").write("\n".join(md)); print("\n".join(md[:60]))
if a.video and starts:   # first / middle / last frame of every setup, with the safe zone drawn
    T = [starts[s["shot"] - 1] + (x + 0.5) / fps for s in D["shots"] for u in s["setups"] for x in (u["a"], (u["a"] + u["e"]) // 2, max(u["a"], u["e"] - 1))]
    here = os.path.dirname(os.path.abspath(__file__))
    subprocess.run([sys.executable, "-P", os.path.join(here, "safe_zone_sheet.py"), a.video, a.out, "--times", ",".join(f"{t:.3f}" for t in T)])
sys.exit(1 if nb else 0)
