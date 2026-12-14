"""3D shots for "¿Por qué procrastinamos?" (render with `vve.py render3d procrastinacion`). F2 golden parable look."""
import math, bpy, mathutils

GOLD = (1.0, 0.72, 0.3); VIOLET = (0.6, 0.35, 1.0)
SUN = (-0.25, 1.0, 0.06)

def golden(V, sun=SUN, strength=0.85):
    V.golden_world(sun_dir=sun, strength=strength, horizon=(1.0, 0.58, 0.28), mid=(0.5, 0.24, 0.16), top=(0.04, 0.05, 0.11))
    V.bloom(size=8, threshold=0.8); V.motion_blur(0.35)
    s = V.light("SUN", tuple(mathutils.Vector(sun).normalized() * 50), energy=4.0, color=(1.0, 0.7, 0.42), size=1.5); V.aim(s, (0, 0, 0))
    return s

def hill_z(x, y, height=3.0, radius=14.0):
    from mathutils import noise
    r = math.hypot(x / radius, (y - 3) / (radius * 0.8))
    return height * math.exp(-r * r * 1.6) + 0.25 * noise.noise(mathutils.Vector((x, y, 0)) * 0.08) - 0.6 * min(1.0, r / 3) ** 2

def hill(V, height=3.0, radius=14.0):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=200, y_subdivisions=200, size=radius * 8); g = bpy.context.object; g.name = "hill"
    from mathutils import noise
    for v in g.data.vertices:
        r = math.hypot(v.co.x / radius, (v.co.y - 3) / (radius * 0.8))
        v.co.z = height * math.exp(-r * r * 1.6) + 0.25 * noise.noise(mathutils.Vector((v.co.x, v.co.y, 0)) * 0.08) - 0.6 * min(1.0, r / 3) ** 2
    for p in g.data.polygons: p.use_smooth = True
    m = bpy.data.materials.new("grass"); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links.new; b = N["Principled BSDF"]
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 40.0; nz.inputs["Detail"].default_value = 8.0
    rp = N.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].color = (0.04, 0.06, 0.025, 1); rp.color_ramp.elements[1].color = (0.14, 0.16, 0.06, 1)
    L(nz.outputs["Fac"], rp.inputs[0]); L(rp.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.85
    if "Sheen Weight" in b.inputs: b.inputs["Sheen Weight"].default_value = 0.8; b.inputs["Sheen Tint"].default_value = (1.0, 0.75, 0.4, 1)
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.4; L(nz.outputs["Fac"], bp.inputs["Height"]); L(bp.outputs["Normal"], b.inputs["Normal"])
    g.data.materials.append(m)
    return g, height

def hilltop(V, T, storm_at=None, storm_from_start=False, clear_at=None, gold_at=None, cam0=(1.0, -5.2, 4.0), cam1=(0.7, -4.4, 4.05)):
    sun = golden(V)
    g, H = hill(V)
    top = mathutils.Vector((0, 3.0, hill_z(0, 3.0)))
    p = V.person("Me", 1.75); p.location = top; p.rotation_euler = (0, 0, math.pi + 0.15)
    t = V.tree("Tree", 3.0); t.location = (-3.4, 7.5, hill_z(-3.4, 7.5) - 0.2)
    V.haze((0, 40, 1.0), (300, 10), strength=0.3)
    for k, (x, y, h) in enumerate(((-30, 70, 9), (25, 90, 12), (60, 120, 16))):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, y, -h * 0.3)); m = bpy.context.object; m.scale = (h * 2.6, h, h); m.data.materials.append(V.mat(f"far{k}", (0.12, 0.08, 0.08), rough=1.0))
    rim = V.light("AREA", (0, 8, H + 2.5), energy=600, color=(1.0, 0.65, 0.35), size=3, name="rim"); V.aim(rim, tuple(top + mathutils.Vector((0, 0, 1))))
    V.light_only(rim, [p, t])
    if storm_at is not None or storm_from_start:
        cl, fl = V.storm_cloud("Storm", 0.9, seed=3); cl.location = top + mathutils.Vector((0.2, 0.3, 3.1))
        cf = V.light("AREA", tuple(cl.location + mathutils.Vector((-1.5, -6.0, 2.5))), energy=220, color=(0.7, 0.72, 1.0), size=4, name="cloudfill")
        V.aim(cf, tuple(cl.location)); V.light_only(cf, [cl])
        ct = V.light("AREA", tuple(cl.location + mathutils.Vector((1.0, 3.0, 2.5))), energy=1400, color=(1.0, 0.6, 0.35), size=3, name="cloudtop")
        V.aim(ct, tuple(cl.location)); V.light_only(ct, [cl])
        fs = 1 if storm_from_start else T.f(storm_at)
        keys = [(1, (0.001,) * 3), (fs, (0.001,) * 3), (fs + 10, (1, 1, 1))] if not storm_from_start else [(1, (1, 1, 1))]
        if clear_at:
            fc = T.f(clear_at); keys += [(fc, (1, 1, 1)), (fc + 14, (0.001,) * 3)]
            V.ease_keys(cl, "location", [(1, tuple(cl.location)), (fc, tuple(cl.location)), (fc + 14, tuple(cl.location + mathutils.Vector((3.5, 1.0, 1.0))))])
        V.ease_keys(cl, "scale", keys)
        for fr in range(1, T.n + 2, 2):   # lightning flicker inside the cloud
            on = 1 if (fr >= fs and (fr * 7919) % 23 < 3 and (not clear_at or fr < T.f(clear_at))) else 0
            fl.default_value = 6.0 * on; fl.keyframe_insert("default_value", frame=fr)
        # the storm also dims the sun on the figure
        V.ease_keys(sun.data, "energy", [(1, 4.0 if not storm_from_start else 1.2), (fs, 4.0 if not storm_from_start else 1.2), (fs + 10, 1.2)] +
                    ([(T.f(clear_at), 1.2), (T.f(clear_at) + 14, 4.0)] if clear_at else []))
    if gold_at:
        fg = T.f(gold_at)
        V.ease_keys(rim.data, "energy", [(1, 600), (fg, 600), (fg + 12, 2200)])
        bg = bpy.context.scene.world.node_tree.nodes["Background"].inputs["Strength"]
        V.ease_keys(bg, "default_value", [(1, 0.6), (fg, 0.6), (fg + 16, 1.05)])
    cam, tgt = V.rig_camera(lens=40, shift_y=0.12); tgt.location = tuple(top + mathutils.Vector((0, 0, 1.5)))
    V.ease_keys(cam, "location", [(1, cam0), (T.n, cam1)])

def s01_hook(V, T): hilltop(V, T)
def s03_triggers(V, T): hilltop(V, T, storm_at="@ansiedad", cam0=(-1.0, -5.6, 3.9), cam1=(-0.6, -4.6, 4.0))
def s08_truco(V, T): hilltop(V, T, storm_from_start=True, clear_at=T.props.get("cloudOutAt", "@bajar"), gold_at=T.props.get("goldAt", "@amenaza"), cam0=(1.4, -5.6, 3.9), cam1=(0.6, -4.4, 4.0))
def s11_cta(V, T): hilltop(V, T, cam0=(0.95, -5.0, 4.0), cam1=(0.85, -4.7, 4.02))

# ---------------------------------------------------------------- glass head with a storm inside (s02)
def s02_mind(V, T):
    V.golden_world(sun_dir=(0.6, 1.0, 0.1), strength=0.35, horizon=(0.8, 0.45, 0.25), mid=(0.25, 0.12, 0.2), top=(0.02, 0.02, 0.06)); V.bloom(size=8, threshold=0.7); V.motion_blur(0.4)
    head = V.person("Head", 1.75 * 5.5); head.location = (0, 0, -6.2); head.rotation_euler = (0, 0, math.radians(-75))
    gm = V.rim_glass_material("glasshead", (0.8, 0.72, 1.0), strength=0.7, power=3.5, alpha=0.01)
    head.data.materials.clear(); head.data.materials.append(gm)
    centre = mathutils.Vector((0, 0.05, 2.95))
    cl, fl = V.storm_cloud("Inner", 0.17, color=(0.12, 0.05, 0.2), flash=VIOLET, seed=7); cl.location = centre
    fs = T.f(T.props.get("stormAt", "@emocion-0.15")); ff = T.f(T.props.get("fleeAt", "@huyendo"))
    V.ease_keys(cl, "scale", [(1, (0.6, 0.6, 0.6)), (fs, (0.75, 0.75, 0.75)), (fs + 8, (1.05, 1.05, 1.05))])
    for fr in range(1, T.n + 2, 2):
        on = 1 if ((fr * 7919) % 17 < (5 if fr >= fs else 2)) else 0
        fl.default_value = 10.0 * on + 1.5; fl.keyframe_insert("default_value", frame=fr)
    run = V.person("Runner", 0.55, color=GOLD); run.data.materials.clear(); run.data.materials.append(V.emissive("runner", GOLD, 4.0))
    run.rotation_euler = (0, math.radians(-12), math.radians(90))
    run.scale = (0.5, 0.5, 0.5)
    V.ease_keys(run, "location", [(1, (0.0, 0.0, 2.75)), (ff, (0.0, 0.0, 2.75)), (T.n, (1.9, -0.3, 2.4))], interp="LINEAR")
    V.light("AREA", (-3, -4, 4), energy=300, color=(1.0, 0.8, 0.6), size=3, name="key")
    V.light("AREA", (3, 3, 4), energy=600, color=(0.6, 0.45, 1.0), size=4, name="rim")
    cam, tgt = V.rig_camera(lens=45, shift_y=-0.05); tgt.location = (0.3, 0, 2.75)
    V.ease_keys(cam, "location", [(1, (0.3, -4.6, 3.0)), (T.n, (0.5, -3.9, 2.95))])

# ---------------------------------------------------------------- the phone on the desk (s04)
def s04_phone(V, T):
    bpy.context.scene.world = bpy.data.worlds.new("night"); w = bpy.context.scene.world; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.008, 0.008, 0.016, 1)
    V.bloom(size=8, threshold=0.7); V.motion_blur(0.4)
    bpy.ops.mesh.primitive_plane_add(size=20); desk = bpy.context.object; desk.data.materials.append(V.wood_material("desk", (0.05, 0.03, 0.02), (0.18, 0.1, 0.05)))
    scr_m, scr_k = V.screen_apps_material("lock", 0.0)
    ph, scr = V.phone("Phone", screen=scr_m); ph.rotation_euler = (math.radians(-90), 0, math.radians(18)); ph.location = (0.25, -0.1, 0.045)
    # the task: notebook + papers + pen, lit only by a cold monitor-ish light
    for k, (x, y, r) in enumerate(((-1.0, 0.4, -0.12), (-0.85, 0.3, 0.1))):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, 0.01 + 0.004 * k)); pp = bpy.context.object; pp.scale = (1.0, 1.35, 0.006); pp.rotation_euler = (0, 0, r)
        pp.data.materials.append(V.mat(f"paper{k}", (0.75, 0.74, 0.7), rough=0.8))
    bpy.ops.mesh.primitive_cylinder_add(radius=0.022, depth=0.9, location=(-0.5, -0.35, 0.03), rotation=(0, math.pi / 2, 0.4)); pen = bpy.context.object; pen.data.materials.append(V.mat("pen", (0.1, 0.12, 0.3), rough=0.3))
    fp = T.f(T.props.get("phoneAt", "@alivio#2"))
    V.ease_keys(scr_k, "default_value", [(1, 0.0), (max(1, fp - 1), 0.0), (fp + 3, 4.0), (fp + 12, 2.2)])
    glow = V.light("POINT", (0.35, -0.1, 0.4), energy=0.0, color=(0.45, 0.3, 1.0), size=0.3, name="phoneglow")
    V.ease_keys(glow.data, "energy", [(1, 0.0), (max(1, fp - 1), 0.0), (fp + 3, 35.0), (fp + 12, 22.0)])
    V.light("AREA", (-1.5, 1.5, 2.5), energy=40, color=(0.5, 0.6, 1.0), size=2, name="moon")
    hd = V.hand("Hand", skin=(0.72, 0.47, 0.34), curl=0.35); hd.scale = (0.3,) * 3; hd.rotation_euler = (math.radians(-15), 0, math.radians(-120))
    V.ease_keys(hd, "location", [(1, (1.9, 0.9, 0.3)), (fp + 4, (1.9, 0.9, 0.3)), (T.n, (0.95, 0.3, 0.25))])
    cam, tgt = V.rig_camera(lens=40, shift_y=0.0, dof=1.6); tgt.location = (0.0, 0.1, 0.05)
    V.ease_keys(cam, "location", [(1, (-0.1, -2.2, 3.3)), (T.n, (0.0, -1.9, 3.0))])

# ---------------------------------------------------------------- you and your future self on a rooftop (s05, s07)
def rooftop(V, T, future_at=None, give_at=None, arrive_at=None):
    V.golden_world(sun_dir=(-0.75, 1.0, 0.04), strength=0.7, horizon=(1.0, 0.5, 0.3), mid=(0.4, 0.18, 0.25), top=(0.03, 0.03, 0.09))
    V.bloom(size=8, threshold=0.75); V.motion_blur(0.35)
    city = V.city(n=18, block=1.0, street=0.5, seed=5, hmax=2.2); city.scale = (6, 6, 6); city.location = (0, 60, -14)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.5, -0.5)); roof = bpy.context.object; roof.scale = (9, 5, 1); roof.data.materials.append(V.mat("roof", (0.06, 0.05, 0.06), rough=0.7))
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -1.95, 0.15)); par = bpy.context.object; par.scale = (9, 0.12, 0.3); par.data.materials.append(V.mat("parapet", (0.08, 0.07, 0.08), rough=0.7))
    V.haze((0, 40, 0.0), (300, 14), strength=0.35, color=(1.0, 0.55, 0.35))
    me = V.person("Me", 1.75); me.location = (-0.75, 0.4, 0); me.rotation_euler = (0, 0, math.radians(-70))
    fu = V.person("Future", 1.78); fu.location = (0.75, 0.6, 0); fu.rotation_euler = (0, 0, math.radians(70))
    gm, fade = V.ghost_material("future", VIOLET); fu.data.materials.clear(); fu.data.materials.append(gm)
    rim = V.light("AREA", (0, 4, 2.5), energy=500, color=(1.0, 0.65, 0.35), size=4, name="rim"); V.aim(rim, (0, 0, 1)); V.light_only(rim, [me])
    V.light("AREA", (-2, -4, 2.5), energy=90, color=(0.6, 0.6, 1.0), size=3, name="fill")
    if future_at is not None:
        ff = 1 + round(future_at * T.fps) if isinstance(future_at, (int, float)) else T.f(future_at)
        if ff <= 1: fade.default_value = 1.0
        else: V.ease_keys(fade, "default_value", [(1, 0.0), (ff, 0.0), (ff + 14, 1.0)])
    if give_at:
        fg = T.f(give_at); fa = T.f(arrive_at)
        bx = V.rounded_box(0.22, 0.22, 0.22, 0.03, 0.01, "Task"); bx.data.materials.append(V.mat("task", (1.0, 0.7, 0.3), rough=0.3, emit=(1.0, 0.65, 0.25), emit_strength=3.0))
        a = mathutils.Vector((-0.45, 0.2, 1.15)); b = mathutils.Vector((0.45, 0.35, 1.15))
        keys = [(1, tuple(a)), (fg, tuple(a))]
        for i in range(1, 7):
            u = i / 6; fr = fg + round((fa - fg) * u); pnt = a.lerp(b, u) + mathutils.Vector((0, 0, 0.55 * math.sin(math.pi * u))); keys.append((fr, tuple(pnt)))
        keys.append((T.n, tuple(b)))
        V.ease_keys(bx, "location", keys)
        V.ease_keys(bx, "rotation_euler", [(1, (0, 0, 0)), (fg, (0, 0, 0)), (fa, (0.4, 0.2, 2.6))])
    cam, tgt = V.rig_camera(lens=35, shift_y=0.1); tgt.location = (0, 0.4, 1.35)
    V.ease_keys(cam, "location", [(1, (0.2, -5.0, 1.3)), (T.n, (0.1, -4.5, 1.25))])

def s05_future(V, T): rooftop(V, T, future_at=T.props.get("futureAt", "@futuro-0.2"))
def s07_handoff(V, T): rooftop(V, T, future_at=0, give_at=T.props.get("giveAt", "@dejas"), arrive_at=T.props.get("arriveAt", "@extrano"))

# ---------------------------------------------------------------- three brains (s06)
def s06_scan(V, T):
    bpy.context.scene.world = bpy.data.worlds.new("lab"); w = bpy.context.scene.world; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.01, 0.01, 0.025, 1)
    V.bloom(size=8, threshold=0.7); V.motion_blur(0.3)
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -0.95)); fl = bpy.context.object; fl.data.materials.append(V.mat("floor", (0.02, 0.02, 0.03), rough=0.25))
    ats = [T.props.get("at1", "@escaneres"), T.props.get("at2", "@diez"), T.props.get("at3", "@otra")]
    cols = [GOLD, VIOLET, VIOLET]; pos = [(0, 0.3, 1.25), (-0.95, 0, -0.35), (0.95, 0, -0.35)]
    socks = []
    for i in range(3):
        r, k, m = V.brain(f"B{i}", 0.48, color=(0.88, 0.62, 0.6), glow=cols[i]); r.location = pos[i]; a0 = math.radians(70 + 15 * i)
        V.ease_keys(r, "rotation_euler", [(1, (0, 0, a0)), (T.n, (0, 0, a0 + math.radians(18)))])
        fa = T.f(ats[i]); V.ease_keys(k, "default_value", [(1, 0.0), (fa, 0.0), (fa + 6, 1.2), (fa + 16, 0.45)])
        sp = V.light("SPOT", (pos[i][0], -1.5, pos[i][2] + 2.5), energy=0.0, color=cols[i], look=pos[i], size=0.2, name=f"spot{i}"); sp.data.spot_size = math.radians(30)
        V.ease_keys(sp.data, "energy", [(1, 0.0), (fa, 0.0), (fa + 6, 120.0)])
        socks.append(k)
    fe = T.f(T.props.get("eqAt", "@parece"))
    eqm = V.emissive("eq", VIOLET, 6.0)
    for dz in (0.09, -0.09):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -0.3, -0.35 + dz)); e = bpy.context.object; e.scale = (0.22, 0.04, 0.05); e.data.materials.append(eqm)
        V.ease_keys(e, "scale", [(1, (0, 0, 0)), (fe, (0, 0, 0)), (fe + 6, (0.22, 0.04, 0.05))])
    V.light("AREA", (0, -5, 3), energy=120, color=(0.7, 0.75, 1.0), size=6, name="fill")
    cam, tgt = V.rig_camera(lens=35, shift_y=0.0); tgt.location = (0, 0, 0.35)
    V.ease_keys(cam, "location", [(1, (0.0, -6.4, 1.0)), (T.n, (0.15, -5.9, 0.95))])

# ---------------------------------------------------------------- forgive yourself (s09)
def s09_forgive(V, T):
    sun = golden(V, sun=(0.3, 1.0, 0.05), strength=0.6)
    g, H = hill(V)
    top = mathutils.Vector((0, 3.0, hill_z(0, 3.0)))
    p = V.person("Me", 1.75, sit=True); p.location = top; p.rotation_euler = (0, 0, math.radians(200))
    V.haze((0, 40, 1.0), (300, 10), strength=0.3)
    fs = T.f(T.props.get("standAt", "@perdonate"))
    V.ease_keys(sun.data, "energy", [(1, 0.8), (fs, 0.8), (fs + 20, 5.0)])
    rim = V.light("AREA", (1, 8, H + 2), energy=150, color=(1.0, 0.65, 0.35), size=3, name="rim"); V.aim(rim, tuple(top)); V.light_only(rim, [p])
    V.ease_keys(rim.data, "energy", [(1, 150), (fs, 150), (fs + 16, 1600)])
    aura, st = V.glow_shell(1.0, GOLD, strength=0.0, power=2.0, alpha=0.0, name="aura"); aura.location = top + mathutils.Vector((0, -0.1, 0.5)); aura.scale = (0.8, 0.8, 0.8)
    V.ease_keys(st, "default_value", [(1, 0.0), (fs, 0.0), (fs + 16, 0.5)])
    bg = bpy.context.scene.world.node_tree.nodes["Background"].inputs["Strength"]
    V.ease_keys(bg, "default_value", [(1, 0.45), (fs, 0.45), (fs + 20, 1.0)])
    cam, tgt = V.rig_camera(lens=50, shift_y=0.08); tgt.location = tuple(top + mathutils.Vector((0, 0, 0.6)))
    V.ease_keys(cam, "location", [(1, (1.6, -4.2, 4.0)), (T.n, (1.1, -3.5, 3.85))])

# ---------------------------------------------------------------- the exam desk behind the bar chart (s10)
def s10_study(V, T):
    bpy.context.scene.world = bpy.data.worlds.new("room"); w = bpy.context.scene.world; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.01, 0.008, 0.01, 1)
    V.bloom(size=8, threshold=0.8); V.motion_blur(0.3)
    bpy.ops.mesh.primitive_plane_add(size=20); desk = bpy.context.object; desk.data.materials.append(V.wood_material("desk", (0.05, 0.03, 0.02), (0.2, 0.11, 0.05)))
    import random
    rnd = random.Random(2)
    for k in range(6):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(rnd.uniform(-1.2, 1.2), rnd.uniform(-0.8, 1.2), 0.005 + 0.003 * k)); pp = bpy.context.object
        pp.scale = (0.9, 1.25, 0.004); pp.rotation_euler = (0, 0, rnd.uniform(-0.5, 0.5)); pp.data.materials.append(V.mat(f"exam{k}", (0.5, 0.48, 0.44), rough=0.85))
    for k in range(4):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(-1.9, 1.2, 0.08 + 0.16 * k)); bk = bpy.context.object; bk.scale = (1.0, 1.4, 0.14); bk.rotation_euler = (0, 0, 0.1 * k - 0.15)
        bk.data.materials.append(V.mat(f"book{k}", [(0.35, 0.08, 0.06), (0.06, 0.15, 0.3), (0.3, 0.22, 0.05), (0.1, 0.2, 0.1)][k], rough=0.6))
    bpy.ops.mesh.primitive_cylinder_add(radius=0.018, depth=0.8, location=(0.5, -0.4, 0.03), rotation=(0, math.pi / 2, 0.7)); pen = bpy.context.object; pen.data.materials.append(V.mat("pencil", (0.9, 0.65, 0.1), rough=0.5))
    lamp = V.light("SPOT", (-1.4, 0.6, 2.2), energy=110, color=(1.0, 0.72, 0.42), look=(0.2, -0.1, 0), size=0.3, name="lamp"); lamp.data.spot_size = math.radians(70); lamp.data.spot_blend = 0.8
    cam, tgt = V.rig_camera(lens=40, shift_y=0.0, dof=0.9); tgt.location = (0.0, 0.0, 0.0)
    V.ease_keys(cam, "location", [(1, (0.6, -3.2, 1.8)), (T.n, (0.3, -2.8, 1.7))])

SHOTS = {"s01_hook": s01_hook, "s02_mind": s02_mind, "s03_triggers": s03_triggers, "s04_phone": s04_phone, "s05_future": s05_future,
         "s06_scan": s06_scan, "s07_handoff": s07_handoff, "s08_truco": s08_truco, "s09_forgive": s09_forgive, "s10_study": s10_study, "s11_cta": s11_cta}
