"""3D shots for "La Luna sí gira" (render with `vve.py render3d t01-luna`). Each builder gets V (vve3d helpers) and T (scene timing)."""
import math, bpy

def night(V, glow=True):
    V.star_world(density=1.0, milky=0.6); V.bloom(size=8, threshold=0.65); V.motion_blur(0.4)

def spin_keys(obj, T, rate_fn, axis=2, step=1):
    """Integrate an angular rate (rad/s, function of local seconds) into per-frame keyframes."""
    a = 0.0
    for fr in range(1, T.n + 2, step):
        t = (fr - 1) / T.fps; obj.rotation_euler[axis] = a; obj.keyframe_insert("rotation_euler", index=axis, frame=fr)
        a += rate_fn(t) * step / T.fps

def smooth(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)

def hero(V, T, arrow_at, dist0, dist1, settle=0.6):
    night(V)
    mo = V.moon(1.0, marker=False); spin_keys(mo, T, lambda t: 0.35, step=3)
    V.light("SUN", (-8, -1.5, 2.5), energy=5.0, color=(1, 0.95, 0.88), size=2)
    V.light("AREA", (4, 5, 1.5), energy=1600, color=(0.45, 0.6, 1.0), size=4, name="rim")
    V.glow_disk((0, 1.8, 0), 5.4, strength=1.1)
    arc = V.arc_tube(1.55, 0.035, math.radians(200), math.radians(200 + 250), (0.62, 0.72, 1.0), 6.0, tilt=(math.radians(78), 0, math.radians(-8)), name="spinarc")
    arc.data.bevel_factor_mapping_end = "SPLINE"
    fa = T.f(arrow_at); V.ease_keys(arc.data, "bevel_factor_end", [(1, 0.0), (fa, 0.0), (fa + 27, 1.0)])
    cam, tgt = V.rig_camera(lens=50, shift_y=0.09)
    k = max(2, round(T.n * settle))
    V.ease_keys(cam, "location", [(1, (0, -dist0, 0)), (k, (0, -dist1, 0)), (T.n, (0, -dist1 * 1.02, 0))])

def s01_hook(V, T): hero(V, T, "w3", 6.0, 8.3)
def s09_cta(V, T): hero(V, T, "w82", 7.9, 8.6, settle=1.0)

def s02_face(V, T):
    night(V)
    earth = V.earth(3.0, sun_dir=(-0.7, -0.2, 0.7), clouds=0.5); earth.location = (0, -1.0, -3.4); earth.rotation_euler = (math.radians(-60), 0, math.radians(100))
    V.ease_keys(earth, "rotation_euler", [(1, (math.radians(-60), 0, math.radians(100))), (T.n, (math.radians(-60), 0, math.radians(104)))])
    mo = V.moon(0.7, marker=True, name="M")
    con = mo.constraints.new("TRACK_TO"); con.target = earth; con.track_axis = "TRACK_NEGATIVE_Y"; con.up_axis = "UP_Z"
    for fr in range(1, T.n + 2, 2):
        a = math.radians(90) + 0.18 * math.sin((fr - 1) / T.fps * 0.9 + 0.6); r = 5.2
        mo.location = (math.cos(a) * r, -1.0 + 0.6, -3.4 + math.sin(a) * r); mo.keyframe_insert("location", frame=fr)
    # dotted line of sight marker -> Earth, appears on eyeAt
    fe = T.f(T.props.get("eyeAt", "w9"))
    gold = V.emissive("sight", (1.0, 0.75, 0.3), 5.0)
    for i in range(7):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.035, location=(0, -0.86 - i * 0.22, 0)); d = bpy.context.object; d.parent = mo; d.data.materials.append(gold)
        V.ease_keys(d, "scale", [(1, (0, 0, 0)), (fe + i * 2, (0, 0, 0)), (fe + i * 2 + 6, (1, 1, 1))])
    V.light("SUN", (-6, -6, 6), energy=4.5, color=(1, 0.96, 0.9), size=1.5)
    V.light("AREA", (3, 4, 3), energy=600, color=(0.45, 0.6, 1.0), size=3, name="rim")
    cam, tgt = V.rig_camera(lens=50); tgt.location = (0, 0, 0.9)
    V.ease_keys(cam, "location", [(1, (0, -12.5, 0.9)), (round(T.n * 0.4), (0, -9.4, 0.9)), (T.n, (0, -9.0, 0.9))])

def orbit_lock(V, T, speed, d0, d1):
    night(V)
    R = 2.45
    earth = V.earth(0.75, sun_dir=(-0.8, -0.5, 0.3), clouds=0.4, atmo=0.8); spin_keys(earth, T, lambda t: 0.25, step=3)
    V.dashed_ring(R, 0.012, 72, 0.5, strength=1.2, name="orbit")
    mo = V.moon(0.42, marker=True, name="M")
    con = mo.constraints.new("TRACK_TO"); con.target = earth; con.track_axis = "TRACK_NEGATIVE_Y"; con.up_axis = "UP_Z"
    a0 = -math.pi / 2
    for fr in range(1, T.n + 2, 2):
        a = a0 + speed * (fr - 1) / T.fps; mo.location = (math.cos(a) * R, math.sin(a) * R, 0); mo.keyframe_insert("location", frame=fr)
    trail = V.arc_tube(R, 0.03, -1.3, -0.02, (1.0, 0.75, 0.35), 2.5, name="trail")
    for fr in range(1, T.n + 2, 2):
        trail.rotation_euler[2] = a0 + speed * (fr - 1) / T.fps; trail.keyframe_insert("rotation_euler", index=2, frame=fr)
    gold = V.emissive("sight", (1.0, 0.75, 0.3), 4.0)
    for i in range(9):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.03, location=(0, -0.55 - i * 0.135, 0)); d = bpy.context.object; d.parent = mo; d.data.materials.append(gold)
    V.light("SUN", (-6, -6, 5), energy=4.0, color=(1, 0.96, 0.9), size=1.5)
    V.light("AREA", (0, 6, 4), energy=500, color=(0.45, 0.6, 1.0), size=5, name="rim")
    cam, tgt = V.rig_camera(lens=35, shift_y=0.09)
    V.ease_keys(cam, "location", [(1, (0, -0.57 * d0, 0.82 * d0)), (T.n, (0, -0.57 * d1, 0.82 * d1))])

def s03_orbit(V, T): orbit_lock(V, T, 0.8, 10.8, 11.8)
def s07_lock(V, T): orbit_lock(V, T, 1.1, 9.8, 10.8)

def s04_fast(V, T):
    night(V); bpy.context.scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.0
    mo = V.moon(1.0, name="Young"); spin_keys(mo, T, lambda t: 5.0)
    V.light("SUN", (-8, -2, 2.5), energy=4.5, color=(1, 0.9, 0.85), size=2)
    V.light("AREA", (4, 5, 1.5), energy=1800, color=(0.7, 0.5, 1.0), size=4, name="rim")
    V.glow_disk((0, 1.8, 0), 6.0, color=(0.55, 0.4, 1.0), strength=1.2)
    for k, (r, tilt) in enumerate(((1.45, 72), (1.62, 80))):
        a = V.arc_tube(r, 0.014, 0, math.radians(140), (0.8, 0.66, 1.0), 3.0, tilt=(math.radians(tilt), 0, math.radians(-10 + 20 * k)), name=f"fast{k}")
        bpy.ops.object.empty_add(); piv = bpy.context.object; a.parent = piv; piv.rotation_euler = (math.radians(tilt), 0, 0); a.rotation_euler = (0, 0, 0)
        spin_keys(a, T, lambda t, k=k: 8.0 + 2 * k, step=1)
    cam, tgt = V.rig_camera(lens=50, shift_y=0.09)
    V.ease_keys(cam, "location", [(1, (0, -8.2, 0)), (T.n, (0, -7.5, 0))])

def s05_pull(V, T):
    night(V)
    earth = V.earth(2.1, sun_dir=(-0.3, -0.9, 0.3), clouds=0.4); earth.location = (-2.55, 0, 0); spin_keys(earth, T, lambda t: 0.15, step=3)
    mo = V.moon(0.68, name="M"); mo.location = (1.25, 0, 0)
    fs, fl = T.f(T.props.get("stretchAt", "w45")), T.f(T.props.get("slowAt", "w50"))
    V.ease_keys(mo, "scale", [(1, (1, 1, 1)), (fs, (1, 1, 1)), (fs + 24, (1.2, 0.94, 0.94))])
    ts = (fl - 1) / T.fps
    spin_keys(mo, T, lambda t: 2.4 - 2.1 * smooth((t - ts) / 1.6), step=1)
    streak = V.emissive("streak", (0.37, 0.78, 1.0), 6.0)
    for i in range(10):
        z = (i % 5 - 2) * 0.3 + (0.08 if i >= 5 else -0.08); ph = (i * 0.37) % 1
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.5, segments=16, ring_count=8); c = bpy.context.object; c.data.materials.append(streak); c.scale = (0.3, 0.012, 0.012)
        for fr in range(1, T.n + 2, 2):
            p = ((fr - 1) / T.fps * 0.7 + ph) % 1.0
            c.location = (0.6 - 1.3 * p, -0.4, z * (1 - 0.45 * p)); k = math.sin(math.pi * p); c.scale = (0.3 * k, 0.012 * k, 0.012 * k)
            c.keyframe_insert("location", frame=fr); c.keyframe_insert("scale", frame=fr)
        V.linear(c)
    V.light("SUN", (2, -6, 3), energy=4.0, color=(1, 0.96, 0.9), size=1.5)
    V.light("AREA", (5, 4, 2), energy=900, color=(0.45, 0.6, 1.0), size=4, name="rim")
    cam, tgt = V.rig_camera(lens=42, shift_y=0.09); tgt.location = (0.2, 0, 0)
    V.ease_keys(cam, "location", [(1, (-0.15, -8.8, 0)), (T.n, (0.2, -8.5, 0))])
    V.ease_keys(tgt, "location", [(1, (-0.15, 0, 0)), (T.n, (0.2, 0, 0))])

def s06_top(V, T):
    sc = bpy.context.scene; V.bloom(size=7, threshold=0.8); V.motion_blur(0.5)
    w = bpy.data.worlds.new("room"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.004, 0.006, 0.014, 1)
    # table
    bpy.ops.mesh.primitive_cylinder_add(radius=3.2, depth=0.15, location=(0, 0, -0.075)); tb = bpy.context.object
    tm = V.mat("wood", (0.16, 0.08, 0.04), rough=0.55); n = tm.node_tree.nodes
    tco = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.0, 14.0, 1.0); V.link(tm, tco.outputs["Object"], mp.inputs["Vector"])
    wv = n.new("ShaderNodeTexNoise"); wv.inputs["Scale"].default_value = 2.5; wv.inputs["Detail"].default_value = 8; wv.inputs["Distortion"].default_value = 0.6; V.link(tm, mp.outputs["Vector"], wv.inputs["Vector"])
    cr = n.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].color = (0.05, 0.022, 0.01, 1); cr.color_ramp.elements[1].color = (0.2, 0.1, 0.045, 1)
    V.link(tm, wv.outputs["Fac"], cr.inputs[0]); V.link(tm, cr.outputs["Color"], n["Principled BSDF"].inputs["Base Color"]); tb.data.materials.append(tm)
    # spinning top: lathe profile via screw modifier
    bpy.ops.object.empty_add(location=(0, 0, 0)); piv = bpy.context.object
    prof = [(0.0, 0.0), (0.06, 0.05), (0.55, 0.42), (0.62, 0.5), (0.6, 0.56), (0.18, 0.62), (0.07, 0.66), (0.06, 0.95), (0.075, 1.0), (0.0, 1.02)]
    me = bpy.data.meshes.new("topprof"); me.from_pydata([(x, 0, z) for x, z in prof], [(i, i + 1) for i in range(len(prof) - 1)], []); top = bpy.data.objects.new("Top", me); sc.collection.objects.link(top)
    scr = top.modifiers.new("lathe", "SCREW"); scr.steps = 96; scr.render_steps = 96; scr.use_smooth_shade = True
    top.modifiers.new("sub", "SUBSURF").levels = 2; top.parent = piv
    tmat = bpy.data.materials.new("topmat"); tmat.use_nodes = True; tn = tmat.node_tree.nodes; tb2 = tn["Principled BSDF"]
    tc = tn.new("ShaderNodeTexCoord"); gr = tn.new("ShaderNodeTexGradient"); gr.gradient_type = "RADIAL"; tmat.node_tree.links.new(tc.outputs["Object"], gr.inputs["Vector"])
    stripes = tn.new("ShaderNodeMath"); stripes.operation = "PINGPONG"; stripes.inputs[1].default_value = 0.125; tmat.node_tree.links.new(gr.outputs["Fac"], stripes.inputs[0])
    st = tn.new("ShaderNodeMath"); st.operation = "GREATER_THAN"; st.inputs[1].default_value = 0.0625; tmat.node_tree.links.new(stripes.outputs[0], st.inputs[0])
    mix = tn.new("ShaderNodeMixRGB"); mix.inputs["Color1"].default_value = (0.05, 0.18, 0.75, 1); mix.inputs["Color2"].default_value = (1.0, 0.72, 0.2, 1)
    tmat.node_tree.links.new(st.outputs[0], mix.inputs["Fac"]); tmat.node_tree.links.new(mix.outputs["Color"], tb2.inputs["Base Color"])
    tb2.inputs["Roughness"].default_value = 0.22; tb2.inputs["Coat Weight"].default_value = 0.8; top.data.materials.append(tmat)
    fh = T.f(T.props.get("handAt", "w55")); th = (fh - 1) / T.fps
    rate = lambda t: 16.0 - 12.0 * smooth((t - th - 0.6) / 0.9)
    spin_keys(top, T, rate)
    for fr in range(1, T.n + 2, 2):
        t = (fr - 1) / T.fps; wob = math.radians(3 + 9 * smooth((t - th - 0.6) / 1.2))
        piv.rotation_euler = (wob * math.sin(t * 3.0), wob * math.cos(t * 3.0), 0); piv.keyframe_insert("rotation_euler", frame=fr)
    # stylised hand (voxel-fused primitives), palm down above the top
    hd = V.hand("Hand", curl=0.42); hd.rotation_euler = (0, math.radians(-6), math.radians(-90))  # fingers point +X, seen in profile
    V.ease_keys(hd, "location", [(1, (-0.25, 0.0, 4.6)), (fh, (-0.25, 0.0, 4.6)), (fh + 21, (-0.25, 0.0, 1.27)), (T.n, (-0.25, 0.0, 1.24))])
    # warm lamp + cool rim
    sp = V.light("SPOT", (0.3, -0.6, 5.5), energy=700, color=(1.0, 0.8, 0.55), look=(0, 0.2, 0.4), size=0.3, name="lamp"); sp.data.spot_size = math.radians(38); sp.data.spot_blend = 0.6
    V.light("AREA", (-2.0, 3.5, 3.0), energy=900, color=(0.4, 0.55, 1.0), size=3, name="rim")
    cam, tgt = V.rig_camera(lens=50, shift_y=0.0, dof=2.8); tgt.location = (0, 0, 0.75)
    V.ease_keys(cam, "location", [(1, (0, -6.6, 3.3)), (T.n, (0, -6.1, 3.0))])

def s08_far(V, T):
    night(V)
    mo = V.moon(1.0, name="M")
    ft, fp = T.f(T.props.get("turnAt", "w67")), T.f(T.props.get("probeAt", "w71"))
    V.ease_keys(mo, "rotation_euler", [(1, (0, 0, 0)), (ft, (0, 0, 0.12)), (ft + 36, (0, 0, math.pi)), (T.n, (0, 0, math.pi + 0.15))])
    V.light("SUN", (-8, -2.5, 2.5), energy=5.0, color=(1, 0.95, 0.88), size=2)
    V.light("AREA", (4, 5, 1.5), energy=1400, color=(0.45, 0.6, 1.0), size=4, name="rim")
    V.glow_disk((0, 1.8, 0), 5.4, strength=0.9)
    sat = V.satellite(0.11, "Luna3"); sat.rotation_euler = (0.3, 0.4, 0.2)
    V.ease_keys(sat, "location", [(1, (-3.2, -1.5, 1.9)), (fp, (-3.2, -1.5, 1.9)), (min(T.n, fp + 72), (3.2, -1.5, 1.55))], interp="LINEAR")
    V.ease_keys(sat, "rotation_euler", [(fp, (0.3, 0.4, 0.2)), (min(T.n, fp + 72), (0.3, 0.4, 1.4))])
    cam, tgt = V.rig_camera(lens=50, shift_y=0.06)
    V.ease_keys(cam, "location", [(1, (0, -8.4, 0)), (T.n, (0, -7.8, 0))])

SHOTS = {"s01_hook": s01_hook, "s02_face": s02_face, "s03_orbit": s03_orbit, "s04_fast": s04_fast, "s05_pull": s05_pull,
         "s06_top": s06_top, "s07_lock": s07_lock, "s08_far": s08_far, "s09_cta": s09_cta}
