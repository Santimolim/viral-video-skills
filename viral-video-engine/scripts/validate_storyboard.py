#!/usr/bin/env python3
"""Validate a video folder (storyboard.json + words.json) BEFORE rendering.
Usage: python validate_storyboard.py src/videos/SLUG [--out report.json]
Exit code 1 when errors are found. Rules come from references/REFERENCE_STYLE_BIBLE.md (section numbers in messages)."""
import argparse, json, re, sys, unicodedata
from pathlib import Path

ELEMENT_TYPES = {"StrikeWord", "NumberChip", "Pill", "TechLabel", "Plaque", "KeyRow", "IconPop", "Pin", "Ruler", "Brackets", "CardGrid", "Bars",
                 "ChoiceList", "BigNumerals", "Glow", "Particles", "Paper", "Phone", "StormCloud", "BrainGlyph", "HeadProfile", "Figure", "Globe",
                 "Moon", "Orbit", "Satellite", "SignalRings", "Sprout"}
STYLES = {"3d", "nocturne", "golden", "stage", "studio"}
CAPTION_ZONE = (0.15, 0.285)
MAX_SHOT = {"3d": 12, "nocturne": 12, "golden": 12, "stage": 24, "studio": 26}
CTA_RE = re.compile(r"env[ií]a|m[aá]nd[aá]sel|comenta|s[ií]gueme|gu[aá]rd|comp[aá]rt|te leo|dime|elige|share|comment|follow|save", re.I)


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"\.$", "", re.sub(r"[^a-z0-9ñ.]", "", s))


def load_words(vd):
    return json.loads((Path(vd) / "words.json").read_text(encoding="utf-8"))


def resolve(a, words, dur, starts=None, fallback=0.0):
    """Python twin of kit/time.ts resolveAnchor."""
    starts = starts or {}
    if a is None:
        return fallback
    if isinstance(a, (int, float)):
        return float(a)
    s = str(a).strip(); off = 0.0
    m = re.match(r"^(.*?)([+-]\d*\.?\d+)$", s)
    if m and m.group(1):
        s, off = m.group(1), float(m.group(2))
    if s == "end":
        return dur + off
    if re.match(r"^\d*\.?\d+$", s):
        return float(s) + off
    wm = re.match(r"^w(\d+)(e?)$", s)
    if wm:
        w = words[min(int(wm.group(1)), len(words) - 1)]
        return (w["e"] if wm.group(2) else w["s"]) + off
    if s.startswith("@"):
        txt, _, nth = s[1:].partition("#")
        end = txt.endswith("^e"); key = norm(txt[:-2] if end else txt); c = 0
        for w in words:
            if norm(w["w"]) == key:
                c += 1
                if c == (int(nth) if nth else 1):
                    return (w["e"] if end else w["s"]) + off
        raise KeyError(f"anchor not found: {a}")
    if s in starts:
        return starts[s] + off
    raise KeyError(f"bad anchor: {a}")


def chunks(words, max_words=7, max_chars=32, pause=0.34):
    st = [0]; ln = ch = 0
    for i in range(1, len(words)):
        prev = words[i - 1]["w"]; ln += 1; ch += len(prev) + 1
        gap = words[i]["s"] - words[i - 1]["e"]
        hard = bool(re.search(r"[.?!:;…»\"]$", prev)); comma = prev.endswith(",")
        nxt = ch + len(words[i]["w"])
        glue = bool(re.match(r"^\d", prev)) and not hard and not comma and nxt <= max_chars + 6
        if hard or (comma and ln >= 3) or gap > pause or (not glue and (ln >= max_words or nxt > max_chars)):
            st.append(i); ln = ch = 0
    return st


def main():
    ap = argparse.ArgumentParser(description=__doc__); ap.add_argument("video_dir"); ap.add_argument("--out")
    a = ap.parse_args(); vd = Path(a.video_dir)
    E, W, I = [], [], []
    try:
        sb = json.loads((vd / "storyboard.json").read_text(encoding="utf-8"))
    except Exception as e:
        print(f"ERROR storyboard.json: {e}"); sys.exit(1)
    try:
        words = load_words(vd)
    except Exception as e:
        print(f"ERROR words.json: {e} (run vve.py voice)"); sys.exit(1)
    meta = sb.get("meta", {}); style = meta.get("style")
    if style not in STYLES: E.append(f"meta.style '{style}' not in {sorted(STYLES)}")
    if not words: E.append("words.json is empty")
    else:
        for i in range(1, len(words)):
            if words[i]["s"] < words[i - 1]["s"] - 1e-3: E.append(f"words not monotonic at {i}"); break
    if not (vd / "scenes.tsx").exists(): E.append("scenes.tsx missing")
    if E:
        print("\n".join("ERROR " + e for e in E)); sys.exit(1)

    dur = meta.get("duration") or words[-1]["e"] + float(meta.get("tail", 1.2))
    span = words[-1]["e"] - words[0]["s"]; wps = len(words) / span
    if words[0]["s"] > 0.35: W.append(f"narration starts at {words[0]['s']:.2f}s — hook must start on frame 0 (§16)")
    if not 2.3 <= wps <= 3.9: W.append(f"speech rate {wps:.2f} words/s outside 2.3–3.9 (§14/§15)")

    # scenes
    starts, sc = {}, []
    scf = vd / "scenes.tsx"; scmap = None
    if scf.exists():
        m_sc = re.search(r"export const SCENES\s*=\s*\{([^}]*)\}", scf.read_text(encoding="utf-8"))
        scmap = {x.strip().split(":")[0].strip() for x in m_sc.group(1).split(",") if x.strip()} if m_sc else set()
        if not m_sc: E.append("scenes.tsx has no `export const SCENES = { ... }`")
    for s in sb.get("scenes", []):
        try:
            t0 = resolve(s["from"], words, dur, starts)
        except KeyError as e:
            E.append(f"scene {s.get('id')}: {e}"); continue
        starts[s["id"]] = t0; sc.append((s, t0))
    if not sc: E.append("no scenes")
    else:
        if sc[0][1] > 0.001: E.append(f"first scene starts at {sc[0][1]:.2f}s — frame 0 must be a composed scene (§16)")
        for k, (s, t0) in enumerate(sc):
            t1 = resolve(s.get("to"), words, dur, starts) if s.get("to") is not None else (sc[k + 1][1] if k + 1 < len(sc) else dur)
            d = t1 - t0
            if d <= 0: E.append(f"scene {s['id']}: non-positive duration ({t0:.2f}→{t1:.2f})")
            elif d < 1.0: W.append(f"scene {s['id']}: {d:.2f}s is very short (<1 s)")
            elif d > MAX_SHOT.get(style, 12): W.append(f"scene {s['id']}: {d:.1f}s long for style {style} (§15) — add overlays/camera beats or split")
            if not s.get("component"): E.append(f"scene {s['id']}: missing component")
            elif scmap is not None and s["component"] != "Plate" and s["component"] not in scmap: E.append(f"scene {s['id']}: component {s['component']} not exported in scenes.tsx SCENES = {{...}}")
            for j, e in enumerate(s.get("elements", [])):
                if e.get("type") not in ELEMENT_TYPES: E.append(f"scene {s['id']} element {j}: unknown type {e.get('type')}")
                for key in ("in", "out"):
                    if key in e:
                        try:
                            tt = resolve(e[key], words, dur, starts)
                            if not (t0 - 0.05 <= tt <= t1 + 0.05): W.append(f"scene {s['id']} element {j} ({e['type']}) {key}={tt:.2f}s outside scene {t0:.2f}–{t1:.2f}")
                        except KeyError as ex:
                            E.append(f"scene {s['id']} element {j}: {ex}")
                p = e.get("props", {}) or {}
                for anc_key in ("highlightAt", "at"):
                    if anc_key in p:
                        try: resolve(p[anc_key], words, dur, starts)
                        except KeyError as ex: E.append(f"scene {s['id']} element {j}: props.{anc_key} {ex}")
                y = p.get("y")
                if (e.get("layer", "screen") == "screen") and isinstance(y, (int, float)):
                    if CAPTION_ZONE[0] <= y <= CAPTION_ZONE[1] + 0.01: E.append(f"scene {s['id']} element {j} ({e['type']}) y={y} inside caption zone {CAPTION_ZONE} (§4.1)")
                    elif y > 0.88: W.append(f"scene {s['id']} element {j} ({e['type']}) y={y} in bottom platform-UI zone (§4.7)")
                for txtk in ("text", "label", "value"):
                    if e.get("type") in ("Pill", "NumberChip", "Plaque", "Pin") and isinstance(p.get(txtk), str) and len(p[txtk]) > 28: W.append(f"scene {s['id']} element {j}: {txtk} '{p[txtk][:30]}…' too long for a pill/chip (>28 chars)")
        # event density (§15): cuts + element entrances + declared in-world events of 3D shots (scene "events": anchors of
        # light switches, pops, pose changes, camera moves that live in the shot code, e.g. ["w7", "@Viaja", "w30"])
        ev = [t for _, t in sc] + [resolve(e.get("in", s["from"]), words, dur, starts) for s, _ in sc for e in s.get("elements", [])]
        for s, _ in sc:
            for x in s.get("events", []) or []:
                try: ev.append(resolve(x, words, dur, starts))
                except KeyError as ex: E.append(f"scene {s['id']}: events {ex}")
        ev = sorted(set(round(x, 2) for x in ev)) + [dur]
        gaps = [(ev[i], ev[i + 1]) for i in range(len(ev) - 1) if ev[i + 1] - ev[i] > 4.0]
        for g in gaps: W.append(f"no visual event between {g[0]:.1f}s and {g[1]:.1f}s (>4 s) — Bible §15 wants one every ~1.5–2.5 s (declare in-world events of 3D shots in scene \"events\", or add one)")
        I.append(f"{len(sc)} scenes, mean shot {dur / len(sc):.1f}s, {sum(len(s.get('elements', [])) for s, _ in sc)} storyboard elements")
        if sc[-1][0].get("component") != sc[0][0].get("component") and not sc[-1][0].get("props", {}).get("loop"):
            W.append("ending does not return to the opening set (loop ending, §17) — set props.loop=true if intentionally different")

    # captions
    cap = sb.get("captions", {}) or {}
    st = chunks(words)
    hl_idx = []
    for h in cap.get("highlights", []):
        try:
            t = resolve(h, words, dur, starts); hl_idx.append(min(range(len(words)), key=lambda i: abs(words[i]["s"] - t)))
        except KeyError as ex:
            E.append(f"captions.highlights: {ex}")
    bounds = st + [len(words)]
    for k in range(len(st)):
        n = sum(1 for i in hl_idx if bounds[k] <= i < bounds[k + 1])
        if n > 1: W.append(f"caption chunk {k} ('{' '.join(w['w'] for w in words[bounds[k]:bounds[k+1]])}') has {n} highlights (max 1, §5)")
    if len(hl_idx) < max(2, len(st) // 5): W.append(f"only {len(hl_idx)} keyword highlights for {len(st)} chunks — refs mark a keyword in ~1 of 3 chunks (§5)")
    tail_txt = " ".join(w["w"] for w in words if w["s"] > words[-1]["e"] - 7)
    if not CTA_RE.search(tail_txt): W.append("no CTA verb in the last ~7 s (share/comment/follow, §17)")
    I.append(f"{len(words)} words, {wps:.2f} w/s, {len(st)} caption chunks, duration {dur:.2f}s")

    rep = {"errors": E, "warnings": W, "info": I, "duration": round(dur, 2), "wps": round(wps, 2), "chunks": len(st)}
    if a.out:
        Path(a.out).parent.mkdir(parents=True, exist_ok=True); Path(a.out).write_text(json.dumps(rep, indent=1, ensure_ascii=False), encoding="utf-8")
    for x in E: print("ERROR  ", x)
    for x in W: print("WARN   ", x)
    for x in I: print("INFO   ", x)
    print("RESULT ", "FAIL" if E else ("PASS with warnings" if W else "PASS"))
    sys.exit(1 if E else 0)


if __name__ == "__main__":
    main()
