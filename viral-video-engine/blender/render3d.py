"""Run inside Blender:  blender -b -P render3d.py -- VIDEO_DIR OUT_DIR SCRIPTS_DIR [--shots id,id] [--pct 100] [--samples 32] [--still t]
VIDEO_DIR/shots3d.py must define SHOTS = {scene_id: build(V, T)}. Each shot is rendered as JPEG frames in OUT_DIR/<id>/.
T: scene timing (fps, n frames, t0 seconds) + T.f(anchor) -> local frame (1-based) + T.s(anchor) -> local seconds."""
import sys, os, json, math, time, importlib.util
argv = sys.argv[sys.argv.index("--") + 1:]
vd, outd, scripts = argv[0], argv[1], argv[2]
opt = {argv[i][2:]: argv[i + 1] for i in range(3, len(argv) - 1, 2) if argv[i].startswith("--")}
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, scripts)
import bpy, vve3d as V
from validate_storyboard import resolve

words = json.load(open(os.path.join(vd, "words.json"), encoding="utf-8"))
sb = json.load(open(os.path.join(vd, "storyboard.json"), encoding="utf-8"))
fps = sb["meta"].get("fps", 30); dur = words[-1]["e"] + float(sb["meta"].get("tail", 1.2))
starts, raw = {}, []
for s in sb["scenes"]:
    t = resolve(s["from"], words, dur, starts); starts[s["id"]] = t; raw.append(t)
win = {}
for i, s in enumerate(sb["scenes"]):
    t1 = resolve(s["to"], words, dur, starts) if s.get("to") is not None else (raw[i + 1] if i + 1 < len(raw) else dur)
    f0, f1 = round(raw[i] * fps), round(t1 * fps)
    win[s["id"]] = (f0, f1, s)

class Timing:
    def __init__(self, sid):
        self.id = sid; self.f0, self.f1, self.spec = win[sid]; self.fps = fps; self.n = self.f1 - self.f0
        self.t0 = self.f0 / fps; self.dur = self.n / fps; self.props = self.spec.get("props", {})
    def s(self, a):  # local seconds
        if isinstance(a, (int, float)) and not isinstance(a, bool): return float(a) if a >= 0 else self.dur + a
        return resolve(a, words, dur, starts) - self.t0
    def f(self, a):  # local frame, 1-based
        return 1 + round(self.s(a) * fps)

spec = importlib.util.spec_from_file_location("shots3d", os.path.join(vd, "shots3d.py")); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
ids = opt["shots"].split(",") if "shots" in opt else [s for s in mod.SHOTS if s in win]
def bake_static(sc):
    """Apply modifier stacks once (remesh/displace/bevel/subsurf...) unless a modifier is animated or the mesh is shared."""
    dg = bpy.context.evaluated_depsgraph_get(); n = 0
    for o in list(sc.objects):
        if o.type != "MESH" or not o.modifiers or o.data.users > 1: continue
        ad = o.animation_data
        if ad and ad.action and any("modifiers" in fc.data_path for fc in getattr(ad.action, "fcurves", [])): continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        o.modifiers.clear(); o.data = me; n += 1
    print(f"baked {n} modifier stacks", flush=True)

for sid in ids:
    T = Timing(sid); t = time.time()
    V.reset(); V.setup("CYCLES", samples=int(opt.get("samples", 32)), scale=int(opt.get("pct", 100)), fps=fps)
    sc = bpy.context.scene; sc.frame_start, sc.frame_end = 1, T.n
    mod.SHOTS[sid](V, T)
    bake_static(sc); sc.render.use_persistent_data = True   # CPU was the bottleneck (modifier stacks re-evaluated every frame)
    d = os.path.join(outd, sid); os.makedirs(d, exist_ok=True)
    sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 94
    if "still" in opt:
        for k, ts in enumerate(opt["still"].split(",")):
            fr = max(1, min(T.n, 1 + round(float(ts) * fps))); sc.frame_set(fr); sc.render.filepath = os.path.join(d, f"still_{fr:04d}.jpg")
            bpy.ops.render.render(write_still=True)
    else:
        if opt.get("resume", "0") != "1":
            for f in os.listdir(d):
                if f.startswith("f_"): os.remove(os.path.join(d, f))
        sc.render.use_overwrite = False   # with --resume 1, frames already on disk are skipped
        sc.render.filepath = os.path.join(d, "f_####"); bpy.ops.render.render(animation=True)
    print(f"SHOT {sid} frames={T.n} secs={time.time() - t:.1f}", flush=True)
