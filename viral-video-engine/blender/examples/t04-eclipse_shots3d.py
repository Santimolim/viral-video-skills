"""3D shots for "Eclipse total en España, 12 ago 2026" (render with `vve.py render3d t04-eclipse`)."""
import math, os, bpy, mathutils
from bpy_extras.object_utils import world_to_camera_view

HERE = os.path.dirname(os.path.abspath(__file__)); TEX = os.path.join(HERE, "tex3d")
GOLD = (1.0, 0.72, 0.3)

def sstep(a, b, x):
    x = max(0.0, min(1.0, (x - a) / (b - a))); return x * x * (3 - 2 * x)

def ground(V, size=600):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=300, y_subdivisions=300, size=size); g = bpy.context.object; g.name = "ground"
    tx = bpy.data.textures.new("hills", "CLOUDS"); tx.noise_scale = 18.0; tx.noise_depth = 4
    d = g.modifiers.new("hills", "DISPLACE"); d.texture = tx; d.strength = 7.0; d.mid_level = 0.55; d.texture_coords = "GLOBAL"
    # keep the near ground flat where the people stand: weight by distance (vertex group)
    vg = g.vertex_groups.new(name="far")
    for v in g.data.vertices:
        r = math.hypot(v.co.x, v.co.y - 10); vg.add([v.index], sstep(14, 60, r), "REPLACE")
    d.vertex_group = "far"
    m = V.mat("ground", (0.03, 0.032, 0.035), rough=0.42); g.data.materials.append(m)
    for p in g.data.polygons: p.use_smooth = True
    return g

def ridge(V, y, height, color, seed, name):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=400, y_subdivisions=4, size=1); r = bpy.context.object; r.name = name
    r.scale = (900, 30, 1); bpy.ops.object.transform_apply(scale=True); r.location = (0, y, -2)
    tx = bpy.data.textures.new(name, "CLOUDS"); tx.noise_scale = 40.0 + seed; tx.noise_depth = 3
    d = r.modifiers.new("ridge", "DISPLACE"); d.texture = tx; d.strength = height; d.mid_level = 0.2; d.texture_coords = "GLOBAL"; d.direction = "Z"
    r.data.materials.append(V.mat(name, color, rough=1.0))
    return r

def eclipse(V, T, p0, total_at, elev=11.0, lens=30, cam=(0.0, -2.0, 0.8), people=3, close=False, az=0.0, push=0.06, ck=2.2, aim_dz=-6.0):
    V.star_world(density=1.3, milky=0.5, strength=1.0); V.bloom(size=9, threshold=0.75); V.motion_blur(0.3)
    sky, fade, sky_str = V.sky_dome(420, top=(0.02, 0.05, 0.16), horizon=(0.85, 0.42, 0.2))
    hz, hz_str = V.horizon_glow(400, color=(1.0, 0.42, 0.12), height=0.05, strength=0.0)
    sd = mathutils.Vector((math.sin(math.radians(az)) * math.cos(math.radians(elev)), math.cos(math.radians(az)) * math.cos(math.radians(elev)), math.sin(math.radians(elev))))
    D = 300.0; ang = math.radians(2.0); rs = D * math.tan(ang)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=rs, location=sd * D, segments=64, ring_count=32); sun = bpy.context.object
    sun.data.materials.append(V.emissive("sun", (1.0, 0.86, 0.6), 60.0)); sun.visible_shadow = False
    Dm = 260.0; rm = Dm * math.tan(ang * 1.03)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=rm, location=sd * Dm, segments=64, ring_count=32); moon = bpy.context.object
    moon.data.materials.append(V.mat("newmoon", (0.0, 0.0, 0.0), rough=1.0)); moon.visible_shadow = False
    side = sd.cross(mathutils.Vector((0, 0, 1))).normalized(); up = side.cross(sd).normalized()
    slide = (side * 0.8 + up * 0.35).normalized()
    look = mathutils.Euler((math.pi / 2 + math.radians(elev), 0, -math.radians(az)))  # plane facing the camera
    co, co_k = V.corona(sd * (D - 8), 2 * rs / 0.12 * (D - 8) / D, look, strength=0.0)
    # prominences: tiny red-pink flames on the limb
    proms = []
    for k, a in enumerate((0.4, 2.1, 3.9, 5.2)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=rm * 0.07, location=sd * (Dm + 1) + (side * math.cos(a) + up * math.sin(a)) * rm * 0.99); pr = bpy.context.object
        pr.scale = (1, 1, 1); pr.data.materials.append(V.emissive(f"prom{k}", (1.0, 0.25, 0.35), 0.0)); proms.append(pr)
    sunlamp = V.light("SUN", tuple(sd * 50), energy=4.0, color=(1.0, 0.7, 0.45), size=2.0); V.aim(sunlamp, (0, 0, 0))
    skyfill = V.light("SUN", (0, 0, 50), energy=0.3, color=(0.4, 0.5, 1.0), size=20, name="skyfill")
    if not close:
        ground(V)
        ridge(V, 140, 22, (0.03, 0.04, 0.07), 0, "ridgeA"); ridge(V, 260, 40, (0.05, 0.06, 0.11), 13, "ridgeB")
        for i in range(people):
            x = -0.7 + 1.35 * i; y = 3.4 + 0.6 * (i % 2)          # the sun stays visible in the gap between the first two
            pp = V.person(f"P{i}", 1.62 + 0.14 * ((i * 7) % 3) / 2, pose=1.0 if i == 1 else 0.0); pp.location = (x, y, 0); pp.rotation_euler = (0, 0, math.pi + math.radians(-8 + 9 * i))
    ft = T.f(total_at) if total_at else 10 ** 6
    prom_mats = [pr.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"] for pr in proms]
    for fr in range(1, T.n + 2, 2):
        p = p0 + (1.0 - p0) * min(1.0, (fr - 1) / max(1, ft - 1)) if ft < 10 ** 6 else p0
        if ft < 10 ** 6 and fr >= ft: p = 1.0
        off = (1.0 - p) * 2.06 * rm
        moon.location = sd * Dm + slide * off; moon.keyframe_insert("location", frame=fr)
        tot = 1.0 if p >= 0.999 else 0.0
        dark = sstep(0.8, 1.0, p)
        sunlamp.data.energy = 4.0 * (1 - dark) + 0.02; sunlamp.data.keyframe_insert("energy", frame=fr)
        fade.default_value = 1.0 - 0.9 * dark; fade.keyframe_insert("default_value", frame=fr)
        sky_str.default_value = 1.0 - 0.55 * dark; sky_str.keyframe_insert("default_value", frame=fr)
        hz_str.default_value = 3.0 * dark; hz_str.keyframe_insert("default_value", frame=fr)
        co_k.default_value = ck * tot; co_k.keyframe_insert("default_value", frame=fr)
        for s in prom_mats: s.default_value = 18.0 * tot; s.keyframe_insert("default_value", frame=fr)
        sun.hide_render = tot > 0.5; sun.keyframe_insert("hide_render", frame=fr)
    c, tgt = V.rig_camera(lens=lens, shift_y=0.0)
    if close:
        c.location = (0, 0, 0); tgt.location = tuple(sd * 100)
        V.ease_keys(c.data, "lens", [(1, lens), (T.n, lens * 1.12)])
    else:
        aimp = sd * 100 + mathutils.Vector((0, 0, aim_dz))
        c.location = cam; tgt.location = tuple(aimp)
        V.ease_keys(c, "location", [(1, cam), (T.n, (cam[0] + 0.15, cam[1] + push * 10, cam[2] + 0.05))])
    return sd

def s01_hook(V, T): eclipse(V, T, 0.9, T.props.get("totalAt", "w8"))
def s02_night(V, T): eclipse(V, T, 0.97, T.props.get("totalAt", "w6"), lens=26, cam=(0.6, -3.0, 0.75), people=3, push=0.08)
def s04_1905(V, T): eclipse(V, T, 1.0, None, elev=16, lens=32, cam=(-0.8, -1.0, 0.8), people=2, az=-6, push=0.05)   # sepia via Plate filter
def s06_total(V, T): eclipse(V, T, 1.0, None, lens=95, close=True, ck=0.9)
def s07_low(V, T): eclipse(V, T, 1.0, None, elev=4.5, lens=24, cam=(0.0, -1.5, 0.6), people=3, push=0.1, aim_dz=6.0)
def s09_cta(V, T): eclipse(V, T, 1.0, None, lens=30, cam=(0.0, -2.0, 0.8), people=3)

# ---------------------------------------------------------------- relief map of Iberia
PATH = ((-9.8, 44.75), (4.6, 39.0))
CITIES = {"oviedo": (-5.85, 43.36), "burgos": (-3.70, 42.34), "palma": (2.65, 39.57)}

def iberia(V, T, path=True):
    V.star_world(density=0.6, milky=0.0, strength=0.5); V.bloom(size=8, threshold=0.8); V.motion_blur(0.3)
    m, xyz, ctl = V.relief_map(TEX, "iberia", width=10.0, height_scale=0.32, path=PATH if path else None, path_width=0.055, res=560)
    V.light("SUN", (-10, -6, 7), energy=3.2, color=(1.0, 0.82, 0.62), size=3)
    V.light("SUN", (8, 10, 4), energy=0.6, color=(0.4, 0.55, 1.0), size=10, name="rim")
    return xyz, ctl

def s03_first(V, T):
    xyz, ctl = iberia(V, T, path=False)
    c, tgt = V.rig_camera(lens=32, shift_y=0.0)
    tgt.location = tuple(xyz(-3.7, 40.2))
    V.ease_keys(c, "location", [(1, (-0.6, -7.4, 8.6)), (T.n, (-0.3, -5.2, 5.6))])

def s05_path(V, T):
    xyz, ctl = iberia(V, T, path=True)
    f0 = T.f(T.props.get("shadowAt", "w32")); f1 = T.f(T.props.get("shadowTo", "w44"))
    V.ease_keys(ctl["shadow"], "default_value", [(1, -0.15), (f0, -0.1), (f1, 1.1)], interp="LINEAR")
    V.ease_keys(ctl["reveal"], "default_value", [(1, 0.0), (f0, 0.0), (f1, 1.15)], interp="LINEAR")
    c, tgt = V.rig_camera(lens=30, shift_y=0.0)
    tgt.location = tuple(xyz(-1.4, 40.6))
    V.ease_keys(c, "location", [(1, (-1.4, -8.4, 9.6)), (T.n, (-0.8, -7.8, 8.8))])
    labels = {}
    for pin in T.props.get("pins", []):
        lo, la = CITIES[pin["p"]]; fa = T.f(pin["at"])
        pn = V.map_pin("pin_" + pin["p"], GOLD, 2.0, 0.3); pn.location = tuple(xyz(lo, la, 0.0))
        V.ease_keys(pn, "scale", [(1, (0, 0, 0)), (fa, (0, 0, 0)), (fa + 6, (0.36,) * 3), (fa + 10, (0.3,) * 3)])
        labels[pin["p"]] = (pn, fa)
    sc = bpy.context.scene
    for k, (pn, fa) in labels.items():
        sc.frame_set(min(T.n, fa + 10)); bpy.context.view_layer.update()
        top = pn.matrix_world.translation + mathutils.Vector((0, 0, 0.4))
        v = world_to_camera_view(sc, sc.camera, top)
        print(f"LABEL {k} x={v.x:.3f} y={1 - v.y:.3f}", flush=True)

# ---------------------------------------------------------------- desk calendar flip
def s08_next(V, T):
    V.star_world(density=0.2, milky=0.0, strength=0.25); V.bloom(size=8, threshold=0.8); V.motion_blur(0.4)
    bpy.ops.mesh.primitive_plane_add(size=30); desk = bpy.context.object
    wm = bpy.data.materials.new("wood"); wm.use_nodes = True; N = wm.node_tree.nodes; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.0, 12.0, 1.0)
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 6.0; nz.inputs["Detail"].default_value = 8.0; nz.inputs["Distortion"].default_value = 1.5
    ramp = N.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].color = (0.09, 0.045, 0.02, 1); ramp.color_ramp.elements[1].color = (0.28, 0.15, 0.07, 1)
    wm.node_tree.links.new(tc.outputs["Object"], mp.inputs["Vector"]); wm.node_tree.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    wm.node_tree.links.new(nz.outputs["Fac"], ramp.inputs[0]); wm.node_tree.links.new(ramp.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.45
    desk.data.materials.append(wm)
    # stand: tilted board with binder rings
    bpy.ops.object.empty_add(location=(0, 0, 0)); stand = bpy.context.object; stand.rotation_euler = (math.radians(-12), 0, 0)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.03, 1.0)); bd = bpy.context.object; bd.scale = (1.75, 0.04, 2.0); bd.parent = stand
    bd.data.materials.append(V.mat("board", (0.05, 0.05, 0.06), rough=0.4))
    W_ = (0.95, 0.95, 0.95); INK = (0.08, 0.08, 0.1); RED = (0.82, 0.15, 0.12)
    back = V.calendar_page([("AGOSTO", 0.24, 0.2, W_), ("2", 1.0, 0.98, INK), ("2027", 0.3, 1.6, RED)], name="p2027")
    back.parent = stand; back.location = (0, -0.03, 1.95)
    front = V.calendar_page([("AGOSTO", 0.24, 0.2, W_), ("12", 1.0, 0.98, INK), ("2026", 0.3, 1.6, INK)], name="p2026")
    front.parent = stand; front.location = (0, -0.06, 1.95)
    for x in (-0.45, 0.45):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.09, minor_radius=0.018, location=(x, -0.06, 1.95), rotation=(0, math.pi / 2, 0)); r = bpy.context.object; r.parent = stand
        r.data.materials.append(V.mat("ring", (0.8, 0.8, 0.82), rough=0.2, metal=1.0))
    ff = T.f(T.props.get("flipAt", "w72"))
    V.ease_keys(front, "rotation_euler", [(1, (0, 0, 0)), (ff, (0, 0, 0)), (ff + 14, (math.radians(-205), 0, 0)), (ff + 26, (math.radians(-250), 0, math.radians(15)))])
    # tear-off: the page leaves the frame upwards instead of resting behind the caption band
    V.ease_keys(front, "location", [(1, (0, -0.06, 1.95)), (ff + 8, (0, -0.06, 1.95)), (ff + 26, (0.6, 1.5, 5.5))])
    # a little eclipse glasses prop? keep it clean: warm lamp + cool rim
    V.light("AREA", (-2.2, -2.8, 3.2), energy=420, color=(1.0, 0.85, 0.65), size=2.0, name="key")
    V.light("AREA", (2.5, 2.0, 2.5), energy=300, color=(0.55, 0.45, 1.0), size=3.0, name="rim")
    V.glow_disk((0, 1.4, 1.3), 6.0, color=(0.45, 0.3, 0.9), strength=0.5)
    c, tgt = V.rig_camera(lens=50, shift_y=0.0, dof=3.5); tgt.location = (0, -0.2, 1.05)
    V.ease_keys(c, "location", [(1, (0.9, -5.4, 1.6)), (T.n, (0.3, -4.6, 1.4))])

SHOTS = {"s01_hook": s01_hook, "s02_night": s02_night, "s03_first": s03_first, "s04_1905": s04_1905, "s05_path": s05_path,
         "s06_total": s06_total, "s07_low": s07_low, "s08_next": s08_next, "s09_cta": s09_cta}
