"""3D shots for "La semilla de 2.000 años" (render with `vve.py render3d t05-semilla`). Golden-hour F2 look."""
import math, bpy, mathutils
from bpy_extras.object_utils import world_to_camera_view

GOLD = (1.0, 0.72, 0.3)
SUN = (0.42, 1.0, 0.075)          # low sun behind the subject, slightly right (backlight + rim)

def golden(V, sun=SUN, strength=0.9, bloom=0.8):
    V.golden_world(sun_dir=sun, strength=strength); V.bloom(size=8, threshold=bloom); V.motion_blur(0.35)
    s = V.light("SUN", tuple(mathutils.Vector(sun).normalized() * 50), energy=4.5, color=(1.0, 0.72, 0.42), size=1.5); V.aim(s, (0, 0, 0))
    return s

def proj(pt):
    sc = bpy.context.scene; bpy.context.view_layer.update(); v = world_to_camera_view(sc, sc.camera, mathutils.Vector(pt)); return round(v.x, 3), round(1 - v.y, 3)

# ---------------------------------------------------------------- the palm in the desert (s01, s07, s09)
def palm_scene(V, T, pollen=False, measure_at=None, cam0=(2.6, -15.5, 1.3), cam1=(1.6, -13.6, 1.5), lens=35):
    golden(V)
    V.dunes(size=500, height=7.0, scale=28.0, flat_r=12.0)
    palm = V.date_palm(7.2, lean=0.1, fronds=18)
    for k, (x, y, h) in enumerate(((-9, 26, 5.5), (12, 34, 6.5), (-22, 60, 6.0))):
        p = V.date_palm(h, lean=-0.08 * (k - 1), fronds=12, name=f"bg{k}", seed=10 + k); p.location = (x, y, -0.2)
    ms = V.mesa(14, 4.5, name="farMesa"); ms.location = (-60, 170, -1)
    V.haze((0, 90, 2.5), (420, 14), strength=0.35)
    V.haze((0, 30, 1.0), (200, 6), strength=0.12, name="hazeNear")
    V.light("AREA", (-4, -6, 3), energy=180, color=(0.55, 0.65, 1.0), size=6, name="skyfill")
    if pollen:
        motes = V.dust(160, box=((-3.5, 3.5), (-2.5, 2.5), (4.0, 8.5)), color=(1.0, 0.72, 0.3), strength=3.0, size=0.016)
        V.drift_keys(motes, T.n, T.fps, speed=0.18)
    if measure_at:
        fm = T.f(measure_at); g = V.emissive("ruler", GOLD, 5.0)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.035, depth=1.0, location=(0, 0, 0.5)); r = bpy.context.object; r.data.materials.append(g)
        piv = V._empty("rulerPiv", (2.6, -1.0, 0)); r.parent = piv
        V.ease_keys(piv, "scale", [(1, (1, 1, 0.001)), (fm, (1, 1, 0.001)), (fm + 20, (1, 1, 7.6))], easing="EASE_OUT")
        for z, at in ((0.0, fm), (7.6, fm + 20)):
            bpy.ops.mesh.primitive_cylinder_add(radius=0.025, depth=0.5, location=(2.6, -1.0, z), rotation=(0, math.pi / 2, 0)); c = bpy.context.object; c.data.materials.append(g)
            V.ease_keys(c, "scale", [(1, (0, 0, 0)), (at, (0, 0, 0)), (at + 4, (1, 1, 1))])
    cam, tgt = V.rig_camera(lens=lens, shift_y=0.1); tgt.location = (0.4, 0, 4.6)
    V.ease_keys(cam, "location", [(1, cam0), (T.n, cam1)])

def s01_hook(V, T): palm_scene(V, T)
def s07_today(V, T): palm_scene(V, T, pollen=True, measure_at=T.props.get("measureAt", "w47"), cam0=(-2.0, -14.5, 1.0), cam1=(-1.2, -12.8, 1.3))
def s09_cta(V, T): palm_scene(V, T, cam0=(2.2, -14.8, 1.35), cam1=(1.8, -14.0, 1.45))

# ---------------------------------------------------------------- Masada (s02)
def s02_masada(V, T):
    golden(V, sun=(-0.6, 1.0, 0.09))
    V.dunes(size=900, height=10.0, scale=60.0, flat_r=30.0, name="desert")
    ms = V.mesa(16, 6.0, res=260); ms.location = (0, 0, -0.5)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(10, 140, 0.3)); sea = bpy.context.object; sea.scale = (600, 40, 1)
    sea.data.materials.append(V.mat("deadsea", (0.05, 0.12, 0.16), rough=0.08))
    for k, (x, y, s) in enumerate(((-70, 230, 18), (60, 260, 22), (140, 240, 15))):
        r = V.mesa(s, s * 0.45, color=(0.45, 0.3, 0.22), name=f"hills{k}", res=90, seed=k + 1.0); r.location = (x, y, -2)
    V.haze((0, 120, 4), (900, 30), strength=0.4); V.haze((0, 40, 2), (400, 10), strength=0.15, name="hz2")
    cam, tgt = V.rig_camera(lens=40, shift_y=0.0); tgt.location = (0, 0, 3.5)
    V.ease_keys(cam, "location", [(1, (-22, -70, 34)), (T.n, (-16, -60, 28))])
    bpy.context.scene.frame_set(T.f("w13")); print("PIN masada at w13", proj((0, 0, 5.8)), flush=True)

# ---------------------------------------------------------------- the drawer (s03, s08)
def drawer_scene(V, T, open_at, sprout_at=None, dusty=True):
    bpy.context.scene.world = bpy.data.worlds.new("room"); w = bpy.context.scene.world; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.012, 0.01, 0.012, 1); w.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.0
    V.bloom(size=8, threshold=0.8); V.motion_blur(0.35)
    bpy.ops.mesh.primitive_plane_add(size=30); fl = bpy.context.object; fl.data.materials.append(V.wood_material("floor", (0.05, 0.03, 0.02), (0.16, 0.09, 0.05), (1, 8, 1)))
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 1.4, 0), rotation=(math.pi / 2, 0, 0)); wall = bpy.context.object; wall.data.materials.append(V.mat("wall", (0.18, 0.13, 0.1), rough=0.95))
    cab, dr, inside = V.cabinet(w=2.2, h=1.5, d=1.2)
    # envelope + seed resting in the drawer
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.1, 0.05, inside.z + 0.012)); env = bpy.context.object; env.scale = (0.55, 0.38, 0.012); env.parent = dr
    env.rotation_euler = (0, 0, 0.18); env.data.materials.append(V.mat("paper", (0.78, 0.68, 0.5), rough=0.8))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.045, location=(0.12, 0.02, inside.z + 0.06)); seed = bpy.context.object; seed.scale = (1.0, 0.62, 0.55); seed.parent = dr
    seed.data.materials.append(V.mat("seed", (0.32, 0.18, 0.08), rough=0.45))
    fo = T.f(open_at) if open_at is not None else 1
    V.ease_keys(dr, "location", [(1, tuple(dr.location)), (fo, tuple(dr.location)), (fo + 18, (dr.location.x, dr.location.y - 0.7, dr.location.z))], easing="EASE_OUT")
    # warm window beam
    sp = V.light("SPOT", (-2.5, -2.0, 3.6), energy=900, color=(1.0, 0.72, 0.42), look=(0.1, -0.7, 0.75), size=0.1, name="beam"); sp.data.spot_size = math.radians(30); sp.data.spot_blend = 0.5
    V.light_only(V.light("AREA", (2.2, -2.5, 2.0), energy=60, color=(0.5, 0.6, 1.0), size=2.0, name="fill"), [cab, fl, wall])
    motes = V.dust(260 if dusty else 120, box=((-2.2, 0.8), (-2.0, 0.2), (0.8, 3.2)), color=(1.0, 0.9, 0.75), size=0.006, lit=True)
    V.drift_keys(motes, T.n, T.fps, speed=0.05)
    if sprout_at:
        s_root, stem = V.sprout(0.45); s_root.parent = dr; s_root.location = (0.12, 0.02, inside.z + 0.06)
        fs = T.f(sprout_at)
        V.ease_keys(s_root, "scale", [(1, (0.001,) * 3), (fs, (0.001,) * 3), (fs + 24, (1, 1, 1))], easing="EASE_OUT")
        V.glow_disk((0.12, 0.3, inside.z + 0.35), 1.4, color=(1.0, 0.75, 0.35), strength=0.0, name="sproutglow")
        gs = bpy.data.objects["sproutglow"]; gs.parent = dr
        st = gs.data.materials[0].node_tree.nodes["Emission"].inputs["Strength"]
        V.ease_keys(st, "default_value", [(1, 0.0), (fs, 0.0), (fs + 18, 1.2)])
    cam, tgt = V.rig_camera(lens=40, shift_y=0.0, dof=2.8); tgt.location = (0.05, -0.75, 0.75)
    V.ease_keys(cam, "location", [(1, (0.9, -4.6, 2.9)), (T.n, (0.6, -3.9, 2.6))])

def s03_drawer(V, T): drawer_scene(V, T, T.props.get("openAt", "w29"))
def s08_back(V, T): drawer_scene(V, T, T.props.get("openAt", "w58"), T.props.get("sproutAt", "w64"), dusty=False)

# ---------------------------------------------------------------- planting (s04, s05, s06)
def planting(V, T, close=False, grow_at=None, grown=0.35, researcher=True):
    bpy.context.scene.world = bpy.data.worlds.new("lab"); w = bpy.context.scene.world; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.02, 0.018, 0.02, 1)
    V.bloom(size=8, threshold=0.8); V.motion_blur(0.35)
    bpy.ops.mesh.primitive_plane_add(size=20); bench = bpy.context.object; bench.data.materials.append(V.wood_material("bench", (0.06, 0.04, 0.03), (0.2, 0.12, 0.07), (1, 10, 1)))
    pt = V.pot(0.35, 0.45)
    # bokeh lab/window lights behind
    for k, (x, z, c) in enumerate(((-1.8, 1.6, (1.0, 0.7, 0.4)), (-0.6, 2.2, (1.0, 0.8, 0.55)), (1.2, 1.4, (0.6, 0.75, 1.0)), (2.4, 2.4, (1.0, 0.7, 0.45)), (0.4, 3.0, (1.0, 0.85, 0.6)))):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.12, location=(x * 1.5, 6.5 + k, z)); b = bpy.context.object; b.data.materials.append(V.emissive(f"bk{k}", c, 12.0))
    V.light("AREA", (-2.2, 1.5, 2.6), energy=500, color=(1.0, 0.72, 0.42), size=2.5, name="window")
    V.light("AREA", (1.8, -2.2, 2.2), energy=140, color=(0.65, 0.75, 1.0), size=2.5, name="fill")
    soil_z = 0.45 * 0.9 + 0.012
    s_root, stem = V.sprout(0.5); s_root.location = (0, 0, soil_z)
    if grow_at is not None:
        fg = T.f(grow_at) if not isinstance(grow_at, (int, float)) else 1 + round(grow_at * T.fps)
        g1 = grown; g0 = 0.001 if fg > 1 else grown * 0.8
        V.ease_keys(s_root, "scale", [(1, (g0,) * 3), (fg, (g0,) * 3), (min(T.n, fg + 30), (g1,) * 3), (T.n, (g1 * 1.08,) * 3)], easing="EASE_OUT")
    else:
        s_root.scale = (0.001,) * 3
    if researcher:
        hd = V.hand("Researcher", skin=(0.75, 0.5, 0.36), curl=0.55, sleeve=(0.85, 0.86, 0.88))
        hd.scale = (0.32,) * 3
        hd.rotation_euler = (math.radians(-60), 0, math.radians(-115))
        fd = T.f("w36"); fp = T.f("w37")
        V.ease_keys(hd, "location", [(1, (1.4, -0.4, 1.9)), (fd, (0.55, -0.15, 1.05)), (fp, (0.42, -0.1, 0.82)), (T.n, (0.6, -0.15, 1.1))])
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.03, location=(0, 0, 0)); seed = bpy.context.object; seed.scale = (1.0, 0.62, 0.55); seed.data.materials.append(V.mat("seed", (0.32, 0.18, 0.08), rough=0.45))
        V.ease_keys(seed, "location", [(1, (1.15, -0.4, 1.62)), (fd, (0.3, -0.15, 0.82)), (fp, (0.05, -0.02, 0.6)), (fp + 8, (0.0, 0.0, soil_z))])
    cam, tgt = V.rig_camera(lens=50 if not close else 70, shift_y=0.0, dof=0.3 if not close else 1.4)
    if close:
        tgt.location = (0, 0, soil_z + 0.12)
        V.ease_keys(cam, "location", [(1, (0.25, -1.9, 0.95)), (T.n, (0.15, -1.6, 0.85))])
    else:
        tgt.location = (0.15, 0, 0.75)
        V.ease_keys(cam, "location", [(1, (0.6, -4.4, 1.7)), (T.n, (0.35, -3.9, 1.55))])

def s04_plant(V, T): planting(V, T)
def s05_sprout(V, T): planting(V, T, close=True, grow_at=T.props.get("growAt", "w42"), grown=T.props.get("grown", 0.35), researcher=False)
def s06_name(V, T): planting(V, T, close=True, grow_at=0.0, grown=T.props.get("grown", 0.55), researcher=False)

SHOTS = {"s01_hook": s01_hook, "s02_masada": s02_masada, "s03_drawer": s03_drawer, "s04_plant": s04_plant, "s05_sprout": s05_sprout,
         "s06_name": s06_name, "s07_today": s07_today, "s08_back": s08_back, "s09_cta": s09_cta}
