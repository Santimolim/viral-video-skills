#!/usr/bin/env python3
"""VIRAL VIDEO ENGINE — production CLI.

  python vve.py doctor                         inspect environment, print tech recommendation (JSON)
  python vve.py init-studio [--studio DIR]     copy the Remotion studio template and npm install
  python vve.py new SLUG --style 3d            scaffold src/videos/SLUG from a starter + register it
                                               (3d = three.js stage, the default look; nocturne|golden|stage|studio = SVG kit)
  python vve.py voice SLUG [--voice es-CO-GonzaloNeural --rate +6%]   narration.txt -> voice.mp3 + words.json
  python vve.py music SLUG [--mood warm|cosmic|stage|bright|none]     original procedural bed -> music.wav
  python vve.py sfx SLUG                       soft pops/whooshes on storyboard events + storyboard "sfx" (gavel, thump,
                                               crackle, horn, sparkle anchored to words) -> sfx.wav
  python vve.py music-edit SLUG                licensed/user song excerpts -> music.wav (music_edit.json: RMS-matched
                                               segments + brake / rewind / speedup / radio / drone effects)
  python vve.py beats SLUG                     low-end hits of public/SLUG/music.wav -> src/videos/SLUG/beats.json (alive layer)
  python vve.py mix SLUG                       voice + music (ducked) + sfx -> public/SLUG/mix.wav (-14 LUFS, TP -1)
  python vve.py validate SLUG                  storyboard checks (anchors, timing, text, safe areas)
  python vve.py stills SLUG 1.2,5,9.5 [--scale 0.5]   render stills + contact sheet for visual review
  python vve.py render SLUG [--crf 18]         render MP4, mux audio, run technical QA
  python vve.py render3d SLUG [--shots ids] [--pct 100] [--samples 32] [--still 1.0,2.5]   Blender 3D plates (shots3d.py) -> public/SLUG/shots/*.mp4
  python vve.py qa SLUG                        validate_render on the final MP4 (frames, audio, specs) + style match
  python vve.py style SLUG [--set fav|all|family --family F1]   compare the render with the reference reels (numbers +
                                               side-by-side sheet) -> out/SLUG/style_match/report.md
  python vve.py visor SLUG                     prepare the Visor viewer pass (hook frames, strips, timeline flags)
  python vve.py package SLUG                   zip editable source + MP4 + reports into out/SLUG/

Studio location: --studio, or $VVE_STUDIO, or ~/Videos/viral-video-engine/studio.
"""
import argparse, asyncio, json, os, re, shutil, subprocess, sys, unicodedata, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKILL = HERE.parent
TEMPLATE = SKILL / "assets" / "studio-template"
DEFAULT_STUDIO = Path(os.environ.get("VVE_STUDIO", Path.home() / "Videos" / "viral-video-engine" / "studio"))
NPX = "npx.cmd" if os.name == "nt" else "npx"
NPM = "npm.cmd" if os.name == "nt" else "npm"
PY = sys.executable


def die(msg):
    sys.exit(f"ERROR: {msg}")


def sh(cmd, cwd=None, check=True, env=None):
    print("  $", " ".join(map(str, cmd))[:220], flush=True)
    r = subprocess.run(cmd, cwd=cwd, env=env)
    if check and r.returncode != 0:
        die(f"command failed ({r.returncode}): {cmd[0]}")
    return r.returncode


def paths(studio, slug):
    vd = studio / "src" / "videos" / slug
    pub = studio / "public" / slug
    out = studio / "out" / slug
    return vd, pub, out


# ---------------------------------------------------------------- doctor
def cmd_doctor(a):
    def ver(cmd):
        try:
            r = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
            return (r.stdout or r.stderr).strip().splitlines()[0] if r.returncode == 0 else None
        except Exception:
            return None
    mods = {}
    for m in ["numpy", "PIL", "cv2", "soundfile", "librosa", "edge_tts", "faster_whisper"]:
        try:
            __import__(m); mods[m] = True
        except Exception:
            mods[m] = False
    net = False
    try:
        import urllib.request
        urllib.request.urlopen("https://registry.npmjs.org/-/ping", timeout=6); net = True
    except Exception:
        pass
    env = {"node": ver(["node", "-v"]), "npm": ver([NPM, "-v"]), "python": sys.version.split()[0], "ffmpeg": ver(["ffmpeg", "-version"]),
           "ffprobe": ver(["ffprobe", "-version"]), "blender": (ver([find_blender(), "--version"]) if find_blender() else None), "python_modules": mods, "network": net,
           "studio": str(a.studio), "studio_ready": (a.studio / "node_modules" / "remotion").exists(),
           "disk_free_gb": round(shutil.disk_usage(str(Path.home())).free / 1e9, 1)}
    rec = []
    if env["node"] and env["ffmpeg"]:
        rec.append("renderer: Remotion (React/SVG, frame-accurate captions) — primary")
    else:
        rec.append("renderer: Node/FFmpeg missing -> install them (docs/installation.md); a PIL renderer is NOT shipped (technology-selection.md §4)")
    rec.append("voice: edge-tts neural (word boundaries)" if mods["edge_tts"] and net else
               "voice: NO TTS available -> ask user for a recorded voice.wav, align with faster-whisper" if mods["faster_whisper"] else
               "voice: none -> silent captions-only render, report limitation")
    gpu = ver(["nvidia-smi", "--query-gpu=name,memory.total", "--format=csv,noheader"])
    env["gpu"] = gpu
    rec.append("sets: three.js stage inside Remotion (kit3d + `new SLUG --style 3d`) — default look (WebGL via ANGLE"
               + (", GPU " + gpu + ")" if gpu else ", CPU fallback is slow)"))
    if env["blender"]:
        rec.append("alt sets: Blender Cycles plates (component Plate + shots3d.py, vve.py render3d) for photoreal heroes only")
    rec.append("voice: user's own take (public/SLUG/voice_user.wav, e.g. ElevenLabs) is preferred; edge-tts is the placeholder")
    env["recommendation"] = rec
    missing = [k for k in ("node", "npm", "ffmpeg", "ffprobe") if not env[k]] + [k for k, v in mods.items() if not v]
    env["missing"] = missing
    print(json.dumps(env, indent=1))


# ---------------------------------------------------------------- init / new
def cmd_init(a):
    st = a.studio
    if (st / "package.json").exists():
        print(f"studio exists: {st}")
    else:
        shutil.copytree(TEMPLATE, st, ignore=shutil.ignore_patterns("node_modules", "out", "*.mp4"))
        print(f"copied template -> {st}")
    if not (st / "node_modules" / "remotion").exists():
        sh([NPM, "install", "--no-audit", "--no-fund"], cwd=st)
    write_registry(st)
    print("studio ready")


def write_registry(st):
    vids = sorted(p.name for p in (st / "src" / "videos").iterdir() if p.is_dir() and not p.name.startswith("_") and (p / "storyboard.json").exists())
    lines = ["// AUTO-GENERATED by scripts/vve.py (new/voice). Do not edit by hand.", "import type { Storyboard, Word } from \"../kit/types\";",
             "import type { ScenesMap } from \"../kit/Video\";"]
    for i, v in enumerate(vids):
        lines += [f"import sb{i} from \"./{v}/storyboard.json\";", f"import w{i} from \"./{v}/words.json\";", f"import {{ SCENES as sc{i} }} from \"./{v}/scenes\";"]
    lines.append("export const VIDEOS: { id: string; storyboard: Storyboard; words: Word[]; scenes: ScenesMap }[] = [")
    for i, v in enumerate(vids):
        lines.append(f"  {{ id: \"{comp_id(v)}\", storyboard: sb{i} as unknown as Storyboard, words: w{i} as Word[], scenes: sc{i} }},")
    lines.append("];")
    (st / "src" / "videos" / "registry.ts").write_text("\n".join(lines) + "\n", encoding="utf-8")


def comp_id(slug):
    return re.sub(r"[^A-Za-z0-9-]", "-", slug)


def cmd_new(a):
    st = a.studio
    vd, pub, out = paths(st, a.slug)
    if vd.exists() and not a.force:
        die(f"{vd} exists (use --force)")
    starter = st / "src" / "videos" / f"_starter-{a.style}"
    if not starter.exists():
        starter = TEMPLATE / "src" / "videos" / f"_starter-{a.style}"
    if not starter.exists():
        die(f"no starter for style '{a.style}' (3d|nocturne|golden|stage|studio)")
    shutil.copytree(starter, vd, dirs_exist_ok=True)
    sb = json.loads((vd / "storyboard.json").read_text(encoding="utf-8"))
    sb["meta"].update({"slug": a.slug, "title": a.title or a.slug, "style": a.style, "audio": f"{a.slug}/mix.wav"})
    (vd / "storyboard.json").write_text(json.dumps(sb, ensure_ascii=False, indent=1), encoding="utf-8")
    pub.mkdir(parents=True, exist_ok=True); out.mkdir(parents=True, exist_ok=True)
    write_registry(st)
    print(f"created {vd}\nnext: write {vd/'narration.txt'} then `vve.py voice {a.slug}`")


# ---------------------------------------------------------------- voice
def _norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9ñ]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))


def _spoken_len(part):
    n = _norm(part)
    return max(1, sum(4 if c.isdigit() else 1 for c in n))


def align_tokens(tokens, bounds):
    """Map TTS word boundaries onto display tokens (keeps the script's punctuation/case).
    Edge TTS may return ONE boundary for several words ("unos 27 días"), so boundaries are first split into parts with
    time shared by spoken length (digits weigh 4×), then matched 1:1 to script tokens with a small resync window."""
    toks = []
    for tok in tokens:
        if not _norm(tok):
            if toks: toks[-1] += tok
            continue
        toks.append(tok)
    parts = []
    for b in bounds:
        ps = [x for x in b["t"].split() if _norm(x)] or [b["t"]]
        L = [_spoken_len(x) for x in ps]; tot = sum(L); acc = b["s"]
        for x, l in zip(ps, L):
            d = (b["e"] - b["s"]) * l / tot
            parts.append({"n": _norm(x), "s": acc, "e": acc + d}); acc += d
    words, j = [], 0
    for tok in toks:
        key = _norm(tok)
        m = next((q for q in range(j, min(j + 4, len(parts))) if parts[q]["n"] == key), None)
        if m is None and j < len(parts):
            # spelled differently (e.g. "GPS" vs "G.P.S."): merge parts while they build the key, else take one
            q, acc = j, ""
            while q < len(parts) and len(acc) < len(key) and key.startswith(acc + parts[q]["n"]):
                acc += parts[q]["n"]; q += 1
            q = max(q, j + 1)
            words.append({"w": tok, "s": round(parts[j]["s"], 3), "e": round(parts[q - 1]["e"], 3)}); j = q; continue
        if m is None:
            s0 = words[-1]["e"] if words else 0.0
            words.append({"w": tok, "s": round(s0, 3), "e": round(s0 + 0.25, 3)}); continue
        words.append({"w": tok, "s": round(parts[m]["s"], 3), "e": round(parts[m]["e"], 3)}); j = m + 1
    return words


async def _tts(text, voice, rate, pitch, mp3):
    import edge_tts
    com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")
    bounds = []
    with open(mp3, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                s = ch["offset"] / 1e7; bounds.append({"t": ch["text"], "s": s, "e": s + ch["duration"] / 1e7})
    return bounds


def compress_pauses(wav, words, maxp):
    """Shorten inter-word silences longer than maxp (refs: 0.4–0.6 s breaths, Bible §15) and shift word times."""
    import numpy as np, soundfile as sf
    x, sr = sf.read(str(wav))
    keep, cursor, shift, out = [], 0, 0.0, []
    for i, w in enumerate(words):
        if i:
            gap = w["s"] - words[i - 1]["e"]
            if gap > maxp:
                cut = gap - maxp
                c0 = int((words[i - 1]["e"] + maxp * 0.45) * sr); c1 = c0 + int(cut * sr)
                keep.append(x[cursor:c0]); cursor = c1; shift += cut
        out.append({"w": w["w"], "s": round(w["s"] - shift, 3), "e": round(w["e"] - shift, 3)})
    keep.append(x[cursor:])
    y = np.concatenate(keep)
    # 5 ms crossfade-free splice is inaudible inside silence; trim leading silence to 0.05 s
    lead = max(0.0, out[0]["s"] - 0.05)
    y = y[int(lead * sr):]
    out = [{"w": w["w"], "s": round(w["s"] - lead, 3), "e": round(w["e"] - lead, 3)} for w in out]
    sf.write(str(wav), y, sr)
    print(f"pauses compressed: -{shift + lead:.2f} s")
    return out


def cmd_voice(a):
    st = a.studio
    vd, pub, out = paths(st, a.slug)
    src = vd / "narration.txt"
    if not src.exists():
        die(f"missing {src}")
    text = re.sub(r"\s+", " ", src.read_text(encoding="utf-8")).strip()
    pub.mkdir(parents=True, exist_ok=True)
    mp3 = pub / "voice.mp3"
    user_voice = pub / "voice_user.wav"
    if user_voice.exists():
        print("using recorded voice_user.wav (aligning with faster-whisper)")
        sh([PY, str(HERE / "transcribe_words.py"), str(user_voice), str(out / "whisper.json"), "--model", "small", "--lang", a.lang, "--prompt", text])
        wj = json.loads((out / "whisper.json").read_text(encoding="utf-8"))
        bounds = [{"t": w["w"], "s": w["s"], "e": w["e"]} for w in wj["words"]]
        shutil.copy(user_voice, pub / "voice.wav")
    else:
        bounds = asyncio.run(_tts(text, a.voice, a.rate, a.pitch, str(mp3)))
        if not bounds:
            die("TTS returned no word boundaries (edge-tts version?)")
        sh(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ar", "48000", "-ac", "1", str(pub / "voice.wav")])
    words = align_tokens(text.split(" "), bounds)
    if a.max_pause > 0:
        words = compress_pauses(pub / "voice.wav", words, a.max_pause)
    (vd / "words.json").write_text(json.dumps(words, ensure_ascii=False, indent=0), encoding="utf-8")
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(pub / "voice.wav")],
                               capture_output=True, text=True).stdout.strip())
    span = words[-1]["e"] - words[0]["s"]
    print(json.dumps({"words": len(words), "voice_duration": round(dur, 2), "words_per_s": round(len(words) / span, 2),
                      "first": words[0], "last": words[-1]}, ensure_ascii=False, indent=1))
    write_registry(st)


# ---------------------------------------------------------------- music / sfx / mix
def cmd_music(a):
    vd, pub, out = paths(a.studio, a.slug)
    sb = json.loads((vd / "storyboard.json").read_text(encoding="utf-8"))
    mood = a.mood or {"golden": "warm", "nocturne": "cosmic", "stage": "none", "studio": "bright"}.get(sb["meta"].get("style"), "warm")
    dur = voice_duration(pub) + float(sb["meta"].get("tail", 1.2))
    sh([PY, str(HERE / "audio_synth.py"), "music", str(pub / "music.wav"), "--dur", f"{dur:.2f}", "--mood", mood, "--seed", str(a.seed)])


def voice_duration(pub):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(pub / "voice.wav")], capture_output=True, text=True)
    if r.returncode != 0:
        die("voice.wav missing — run `vve.py voice` first")
    return float(r.stdout.strip())


def cmd_sfx(a):
    vd, pub, out = paths(a.studio, a.slug)
    ev = event_times(vd)
    out.mkdir(parents=True, exist_ok=True)
    (out / "events.json").write_text(json.dumps(ev, indent=1), encoding="utf-8")
    dur = voice_duration(pub) + 2
    sh([PY, str(HERE / "audio_synth.py"), "sfx", str(pub / "sfx.wav"), "--dur", f"{dur:.2f}", "--events", str(out / "events.json")])


def event_times(vd):
    """Collect pop/whoosh events from storyboard: scene cuts -> whoosh(soft), chip/card/pill entries -> pop."""
    sys.path.insert(0, str(HERE))
    from validate_storyboard import load_words, resolve
    sb = json.loads((vd / "storyboard.json").read_text(encoding="utf-8"))
    words = load_words(vd)
    dur = words[-1]["e"] + float(sb["meta"].get("tail", 1.2))
    ev, starts = [], {}
    for i, s in enumerate(sb["scenes"]):
        t0 = resolve(s["from"], words, dur, starts); starts[s["id"]] = t0
        if i > 0 and s.get("transition") != "none":
            ev.append({"t": round(t0, 3), "kind": "flash" if s.get("transition") == "flash" else "cut", "gain": s.get("cut_gain", 1.0)})
        for e in s.get("elements", []):
            if e["type"] in ("NumberChip", "Pill", "CardGrid", "Pin", "IconPop", "Plaque", "ChoiceList", "BigNumerals", "Brackets", "KeyRow"):
                ev.append({"t": round(resolve(e.get("in", s["from"]), words, dur, starts), 3), "kind": "pop", "type": e["type"]})
        # declared in-world events of 3D shots get a soft pop too (lights switching on, chips, pose changes)
        for x in s.get("events", []) or []:
            ev.append({"t": round(resolve(x, words, dur, starts) - 0.06, 3), "kind": "pop", "type": "event", "gain": 0.7})
    # explicit story SFX anchored to words: "sfx": [{"at": "w131", "kind": "gavel", "offset": -0.08, "gain": 1, "dur": 1.5}]
    for e in sb.get("sfx", []):
        t = resolve(e["at"], words, dur, starts) + float(e.get("offset", 0))
        ev.append({k: v for k, v in e.items() if k not in ("at", "offset")} | {"t": round(t, 3)})
    return sorted(ev, key=lambda x: x["t"])


def cmd_music_edit(a):
    """song-excerpt bed with brake / rewind / speed-up / radio / drone effects: src/videos/SLUG/music_edit.json -> music.wav"""
    vd, pub, out = paths(a.studio, a.slug)
    spec = vd / "music_edit.json"
    if not spec.exists(): die(f"{spec} missing (see scripts/music_edit.py docstring)")
    sh([PY, str(HERE / "music_edit.py"), str(spec), str(pub / "music.wav")])


def cmd_mix(a):
    vd, pub, out = paths(a.studio, a.slug)
    args = [PY, str(HERE / "audio_synth.py"), "mix", str(pub / "mix.wav"), "--voice", str(pub / "voice.wav")]
    if (pub / "music.wav").exists() and not a.no_music:
        args += ["--music", str(pub / "music.wav"), "--music-db", str(a.music_db)]
    if (pub / "sfx.wav").exists() and not a.no_sfx:
        args += ["--sfx", str(pub / "sfx.wav"), "--sfx-db", str(a.sfx_db)]
    sb = json.loads((vd / "storyboard.json").read_text(encoding="utf-8"))
    args += ["--tail", str(sb["meta"].get("tail", 1.2)), "--duck", str(sb["meta"].get("duck", 0.45))]
    sh(args)


# ---------------------------------------------------------------- validate / stills / render / qa / package
def cmd_beats(a):
    vd, pub, out = paths(a.studio, a.slug)
    src = pub / "music.wav"
    if not src.exists():
        die(f"{src} missing: run `vve.py music {a.slug}` or `music-edit` first")
    return sh([PY, str(HERE / "beats.py"), str(src), str(vd / "beats.json")])


def cmd_style(a):
    vd, pub, out = paths(a.studio, a.slug)
    final = out / f"{a.slug}.mp4"
    if not final.exists():
        die(f"{final} missing: render first")
    cmd = [PY, str(HERE / "style_match.py"), str(final), "--set", a.set, "--out", str(out / "style_match"), "--sheet"]
    if a.family: cmd += ["--family", a.family]
    return sh(cmd, check=False)


def cmd_visor(a):
    vd, pub, out = paths(a.studio, a.slug)
    final = out / f"{a.slug}.mp4"
    prep = SKILL.parent / "visor" / "scripts" / "visor_prep.py"
    if not prep.exists():
        die("visor skill not installed next to this skill")
    cmd = [PY, str(prep), str(final), "--out", str(out / "visor")]
    if (vd / "words.json").exists(): cmd += ["--words", str(vd / "words.json")]
    if (pub / "voice.wav").exists(): cmd += ["--voice", str(pub / "voice.wav")]
    if (vd / "narration.txt").exists(): cmd += ["--script", str(vd / "narration.txt")]
    return sh(cmd, check=False)


def own_world(st, vd):
    """every video needs its own people and places: flags what was left over from the starter or taken from another video"""
    W, starter = [], st / "src" / "videos" / "_starter-3d"
    if vd.name.startswith("_") or not (vd / "shots.ts").exists(): return W
    code = "\n".join(p.read_text(encoding="utf-8") for p in vd.glob("*.ts*"))
    for f, what in (("cast.ts", "the placeholder people of the starter: design the cast of THIS story"), ("world.md", "an empty world sheet: fill it first (creative/world-design.md)")):
        if (vd / f).exists() and (starter / f).exists() and (vd / f).read_bytes() == (starter / f).read_bytes(): W.append(f"{f} is still {what}")
    for m in sorted(set(re.findall(r"from \"\.\./([^./\"][^/\"]*)/", code)) - {"kit3d", "kit"}): W.append(f"imports from another video ({m}): copy the technique into kit3d, not its characters or sets")
    if re.search(r"\bstreet\(S", code): W.append("uses street(), a Colombian colonial street at night: keep it only if this story happens there; otherwise places.world + outdoor/room/things")
    mt, sb = re.search(r"makeTiming\([^\n]*?\[\s*\d[\d,\s]*\]\s*(?:,\s*[\d.]+\s*(?:,\s*([\d.]+))?)?\s*\)", code), vd / "storyboard.json"
    if mt and sb.exists():
        meta = json.loads(sb.read_text(encoding="utf-8")).get("meta", {}); have, want = float(mt.group(1) or 1.2), float(meta.get("tail", 1.2))
        if not meta.get("duration") and abs(have - want) > 0.02: W.append(f"makeTiming tail {have} s but storyboard meta.tail {want} s: the last shot gets the wrong length and the loop will not close. Pass it as the 4th argument of makeTiming")
    return W


def cmd_validate(a):
    vd, pub, out = paths(a.studio, a.slug)
    write_registry(a.studio)
    for w in own_world(a.studio, vd): print("WARNING:", w)
    return sh([PY, str(HERE / "validate_storyboard.py"), str(vd), "--out", str(out / "storyboard_report.json")], check=False)


def remotion_env(st):
    env = dict(os.environ)
    tmp = st / ".remotion-tmp"; tmp.mkdir(exist_ok=True)
    env["TEMP"] = env["TMP"] = env["TMPDIR"] = str(tmp)  # bundles are large and never auto-deleted (see troubleshooting)
    return env


def cmd_stills(a):
    st = a.studio
    vd, pub, out = paths(st, a.slug)
    write_registry(st)
    sd = out / "stills"; sd.mkdir(parents=True, exist_ok=True)
    for old in sd.glob("*.jpg"): old.unlink()
    sb = json.loads((vd / "storyboard.json").read_text(encoding="utf-8"))
    fps = sb["meta"].get("fps", 30)
    times = [float(x) for x in a.times.split(",") if x]
    sh(["node", str(HERE / "render_stills.mjs"), str(st), comp_id(a.slug), str(sd), ",".join(str(round(t * fps)) for t in times), str(a.scale)], cwd=st, env=remotion_env(st))
    sh([PY, str(HERE / "create_contact_sheet.py"), str(sd), str(out / "stills_sheet.jpg"), "--cols", str(min(6, len(times))), "--thumb", "300", "--max", "60"])
    print(f"review: {out / 'stills_sheet.jpg'}")


def cmd_framing(a):
    """Framing + safe zone: projects every person, tracked card and HUD item of every camera setup (no video needed)."""
    st = a.studio
    vd, pub, out = paths(st, a.slug)
    write_registry(st)
    od = out / "framing"; od.mkdir(parents=True, exist_ok=True)
    for old in od.glob("safe_*.jpg"): old.unlink()
    sb = json.loads((vd / "storyboard.json").read_text(encoding="utf-8")); fps = sb["meta"].get("fps", 30)
    words = json.loads((vd / "words.json").read_text(encoding="utf-8"))
    def start(v):
        if isinstance(v, str) and v.startswith("w"): return words[int(v[1:])]["s"] if words else int(v[1:]) * 0.35
        return float(v)
    starts = [round(start(s["from"]) * fps) / fps for s in sb["scenes"]]
    data = od / "framing.json"
    sh(["node", str(HERE / "framing_probe.mjs"), str(st), comp_id(a.slug), str(data), ",".join(str(round(t * fps) + 1) for t in starts)], cwd=st, env=remotion_env(st))
    final = out / f"{a.slug}.mp4"
    cmd = [PY, str(HERE / "framing_lint.py"), str(data), str(od), "--starts", ",".join(f"{t:.4f}" for t in starts)]
    if a.sheets and final.exists(): cmd += ["--video", str(final)]
    rc = sh(cmd, check=False)
    if rc: sys.exit(rc)


def cmd_render(a):
    st = a.studio
    vd, pub, out = paths(st, a.slug)
    out.mkdir(parents=True, exist_ok=True)
    if cmd_validate(a) != 0 and not a.force:
        die("storyboard validation failed (see report) — fix or pass --force")
    sh_ts, fr = vd / "shots.ts", out / "framing" / "framing.md"
    if sh_ts.exists() and not a.frames:
        if not fr.exists() or fr.stat().st_mtime < sh_ts.stat().st_mtime: print(f"WARNING: framing not checked since the last edit of shots.ts -> run `vve.py framing {a.slug}` (QC 3, item 18)")
        elif "FAIL" in fr.read_text(encoding="utf-8").splitlines()[0]: print(f"WARNING: {fr} still lists framing blockers")
    raw = out / "video_raw.mp4"
    cmd = [NPX, "remotion", "render", "src/index.ts", comp_id(a.slug), str(raw), "--codec", "h264", "--crf", str(a.crf), "--pixel-format", "yuv420p", "--log", "warn"]
    if a.scale != 1: cmd += ["--scale", str(a.scale)]
    if a.frames: cmd += ["--frames", a.frames]
    sh(cmd, cwd=st, env=remotion_env(st))
    final = out / f"{a.slug}.mp4"
    mix = pub / "mix.wav"
    if mix.exists():
        audio_in = ["-i", str(mix), "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "192k", "-shortest"]
    else:
        audio_in = ["-map", "0:v:0"]
    # Remotion's JPEG frames give full-range yuvj420p; platforms expect limited-range yuv420p BT.709.
    sh(["ffmpeg", "-v", "error", "-y", "-i", str(raw)] + audio_in + ["-vf", "scale=in_range=pc:out_range=tv,format=yuv420p",
        "-c:v", "libx264", "-preset", "medium", "-crf", str(max(14, a.crf - 2)), "-maxrate", "16M", "-bufsize", "32M", "-colorspace", "bt709", "-color_primaries", "bt709",
        "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", str(final)])
    print(f"rendered {final}")
    if not a.frames:
        cmd_qa(a)


def cmd_qa(a):
    vd, pub, out = paths(a.studio, a.slug)
    final = out / f"{a.slug}.mp4"
    sb = json.loads((vd / "storyboard.json").read_text(encoding="utf-8"))
    rc = sh([PY, str(HERE / "validate_render.py"), str(final), "--storyboard", str(vd), "--out", str(out / "qa"),
             "--width", str(sb["meta"].get("width", 1080)), "--height", str(sb["meta"].get("height", 1920)), "--fps", str(sb["meta"].get("fps", 30))], check=False)
    # informational: how close the render sits to the favourite references (never blocks)
    sh([PY, str(HERE / "style_match.py"), str(final), "--set", "fav", "--out", str(out / "style_match"), "--sheet"], check=False)
    return rc


def find_blender():
    exe = os.environ.get("VVE_BLENDER") or shutil.which("blender")
    if exe: return exe
    base = Path(os.environ.get("ProgramFiles", "C:/Program Files")) / "Blender Foundation"
    cands = sorted(base.glob("Blender */blender.exe"), key=lambda p: [int(x) for x in re.findall(r"\d+", p.parent.name)] or [0]) if base.exists() else []
    if cands: return str(cands[-1])
    for p in ["/Applications/Blender.app/Contents/MacOS/Blender", "/usr/bin/blender", "/snap/bin/blender"]:
        if Path(p).exists(): return p
    die("Blender not found: install Blender >= 4.2 or set VVE_BLENDER")


def cmd_render3d(a):
    """Render every scene defined in src/videos/SLUG/shots3d.py with Blender (Cycles GPU) and encode one clip per scene."""
    vd, pub, out = paths(a.studio, a.slug)
    if not (vd / "shots3d.py").exists(): die(f"{vd/'shots3d.py'} missing (see blender/README.md)")
    bl = SKILL / "blender"; tex = bl / "tex"
    if not (tex / "earth_day.png").exists():
        tex.mkdir(exist_ok=True); sh([PY, str(bl / "earth_textures.py"), str(a.studio), str(tex), "4096"])
    frames = out / "shots3d"; frames.mkdir(parents=True, exist_ok=True)
    args = [find_blender(), "-b", "-P", str(bl / "render3d.py"), "--", str(vd), str(frames), str(HERE), "--pct", str(a.pct), "--samples", str(a.samples)]
    if a.shots: args += ["--shots", a.shots]
    if a.still: args += ["--still", a.still]
    if getattr(a, "resume", False): args += ["--resume", "1"]
    sh(args)
    if a.still:
        sh([PY, str(bl / "sheet.py"), str(frames), str(out / "shots3d_sheet.jpg"), "4", "270"]); print(f"review: {out/'shots3d_sheet.jpg'}"); return
    (pub / "shots").mkdir(parents=True, exist_ok=True)
    for d in sorted(p for p in frames.iterdir() if p.is_dir()):
        if a.shots and d.name not in a.shots.split(","): continue
        if not list(d.glob("f_*.jpg")): continue
        sh(["ffmpeg", "-v", "error", "-y", "-framerate", "30", "-start_number", "1", "-i", str(d / "f_%04d.jpg"), "-c:v", "libx264", "-crf", "16", "-preset", "slow",
            "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", str(pub / "shots" / f"{d.name}.mp4")])
        for f in d.glob("f_*.jpg"): f.unlink()
        print(f"plate {d.name} -> {pub/'shots'/(d.name + '.mp4')}")


def cmd_package(a):
    st = a.studio
    vd, pub, out = paths(st, a.slug)
    z = out / f"{a.slug}_project.zip"
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
        for base, rel in [(vd, f"src/videos/{a.slug}"), (st / "src" / "kit", "src/kit"), (pub, f"public/{a.slug}")]:
            for f in base.rglob("*"):
                if f.is_file():
                    zf.write(f, f"{rel}/{f.relative_to(base).as_posix()}")
        for f in ["package.json", "tsconfig.json", "remotion.config.ts", "src/index.ts", "src/Root.tsx"]:
            zf.write(st / f, f)
        reg = f'import type {{ Storyboard, Word }} from "../kit/types";\nimport type {{ ScenesMap }} from "../kit/Video";\nimport sb from "./{a.slug}/storyboard.json";\nimport w from "./{a.slug}/words.json";\nimport {{ SCENES }} from "./{a.slug}/scenes";\nexport const VIDEOS: {{ id: string; storyboard: Storyboard; words: Word[]; scenes: ScenesMap }}[] = [{{ id: "{comp_id(a.slug)}", storyboard: sb as unknown as Storyboard, words: w as Word[], scenes: SCENES }}];\n'
        zf.writestr("src/videos/registry.ts", reg)
        zf.writestr("README.md", f"# {a.slug} — editable project\n\n```bash\nnpm install\nnpx remotion studio        # preview / edit\nnpx remotion render src/index.ts {comp_id(a.slug)} out.mp4 --codec h264 --crf 18\n```\n"
                    f"Audio is already mixed in public/{a.slug}/mix.wav. Edit timing/overlays in src/videos/{a.slug}/storyboard.json. The 3D sets are pre-rendered clips in public/{a.slug}/shots/ (source: src/videos/{a.slug}/shots3d.py; re-render with the viral-video-engine skill: vve.py render3d {a.slug}).\n")
        for f in out.glob("*.mp4"):
            if f.name != "video_raw.mp4":
                zf.write(f, f"render/{f.name}")
        for f in list(out.glob("*.json")) + list(out.glob("*.md")) + list((out / "qa").glob("*")):
            if f.is_file(): zf.write(f, f"reports/{f.relative_to(out).as_posix()}")
    print(f"packaged {z} ({z.stat().st_size/1e6:.1f} MB)")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--studio", type=Path, default=DEFAULT_STUDIO)
    sp = ap.add_subparsers(dest="cmd", required=True)
    sp.add_parser("doctor"); sp.add_parser("init-studio")
    p = sp.add_parser("new"); p.add_argument("slug"); p.add_argument("--style", default="3d"); p.add_argument("--title"); p.add_argument("--force", action="store_true")
    p = sp.add_parser("voice"); p.add_argument("slug"); p.add_argument("--voice", default="es-CO-GonzaloNeural"); p.add_argument("--rate", default="+6%")
    p.add_argument("--pitch", default="+0Hz"); p.add_argument("--lang", default="es")
    p.add_argument("--max-pause", type=float, default=0.55, help="compress silences longer than this (s); 0 = keep")
    p = sp.add_parser("music"); p.add_argument("slug"); p.add_argument("--mood"); p.add_argument("--seed", type=int, default=7)
    p = sp.add_parser("sfx"); p.add_argument("slug")
    p = sp.add_parser("music-edit"); p.add_argument("slug")
    p = sp.add_parser("mix"); p.add_argument("slug"); p.add_argument("--music-db", type=float, default=-22); p.add_argument("--sfx-db", type=float, default=-20)
    p.add_argument("--no-music", action="store_true"); p.add_argument("--no-sfx", action="store_true")
    p = sp.add_parser("beats"); p.add_argument("slug")
    p = sp.add_parser("style"); p.add_argument("slug"); p.add_argument("--set", default="fav", choices=["fav", "all", "family"]); p.add_argument("--family")
    p = sp.add_parser("visor"); p.add_argument("slug")
    p = sp.add_parser("validate"); p.add_argument("slug")
    p = sp.add_parser("stills"); p.add_argument("slug"); p.add_argument("times"); p.add_argument("--scale", type=float, default=0.5)
    p = sp.add_parser("framing"); p.add_argument("slug"); p.add_argument("--sheets", action="store_true", help="also draw the safe zone on the rendered mp4 (first/middle/last frame of every setup)")
    p = sp.add_parser("render"); p.add_argument("slug"); p.add_argument("--crf", type=int, default=18); p.add_argument("--scale", type=float, default=1)
    p.add_argument("--frames"); p.add_argument("--force", action="store_true")
    p = sp.add_parser("render3d"); p.add_argument("slug"); p.add_argument("--shots"); p.add_argument("--pct", type=int, default=100)
    p.add_argument("--samples", type=int, default=32); p.add_argument("--still"); p.add_argument("--resume", action="store_true")
    p = sp.add_parser("qa"); p.add_argument("slug")
    p = sp.add_parser("package"); p.add_argument("slug")
    a = ap.parse_args()
    a.studio = a.studio.expanduser().resolve()
    {"doctor": cmd_doctor, "init-studio": cmd_init, "new": cmd_new, "voice": cmd_voice, "music": cmd_music, "sfx": cmd_sfx, "music-edit": cmd_music_edit, "mix": cmd_mix,
     "validate": cmd_validate, "beats": cmd_beats, "style": cmd_style, "visor": cmd_visor, "stills": cmd_stills, "framing": cmd_framing, "render": cmd_render, "render3d": cmd_render3d, "qa": cmd_qa, "package": cmd_package}[a.cmd](a)


if __name__ == "__main__":
    main()
