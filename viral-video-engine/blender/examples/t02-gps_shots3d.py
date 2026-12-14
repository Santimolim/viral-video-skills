"""3D shots for "Cómo funciona el GPS" (render with `vve.py render3d t02-gps`). Builders get V (vve3d) and T (scene timing)."""
import math, bpy, mathutils

CYAN = (0.35, 0.8, 1.0); GOLD = (1.0, 0.72, 0.3); RED = (1.0, 0.28, 0.22)

def night(V, milky=0.5):
    V.star_world(density=1.0, milky=milky); V.bloom(size=8, threshold=0.7); V.motion_blur(0.4)

def spin(obj, T, rate, axis=2, step=2, a0=0.0):
    for fr in range(1, T.n + 2, step):
        obj.rotation_euler[axis] = a0 + rate * (fr - 1) / T.fps; obj.keyframe_insert("rotation_euler", index=axis, frame=fr)
    V_linear(obj)

def V_linear(obj):
    ad = obj.animation_data
    if ad and ad.action:
        import vve3d
        for fc in vve3d._fcurves(ad.action):
            for kp in fc.keyframe_points: kp.interpolation = "LINEAR"

def pop(V, obj, fr, dur=7, s=1.0):
    V.ease_keys(obj, "scale", [(1, (0, 0, 0)), (max(1, fr), (0, 0, 0)), (fr + dur, (s * 1.12,) * 3), (fr + dur + 5, (s,) * 3)])

def pulse_rings(V, T, center, rot, start, every, life, r0, r1, n=None, color=CYAN, strength=7.0, travel=(0, 0, 0)):
    """Emit expanding fading rings from `center` (signals)."""
    k = 0; fr = start
    while fr < T.n and (n is None or k < n):
        o, st = V.wave_ring(1.0, 0.012, color, strength, name=f"wave{k}"); o.rotation_euler = rot
        e = fr + life
        V.ease_keys(o, "scale", [(1, (r0,) * 3), (fr, (r0,) * 3), (e, (r1,) * 3)], easing="EASE_OUT")
        V.ease_keys(o, "location", [(1, center), (fr, center), (e, tuple(c + t for c, t in zip(center, travel)))])
        V.ease_keys(st, "default_value", [(1, 0.0), (fr - 1, 0.0), (fr, strength), (e, 0.0)])
        fr += every; k += 1

def mini_sat(V, name, scale):
    return V.solid_copy(V.satellite(1.0, name=name + "_src"), name), scale

# ---------------------------------------------------------------- phone under the sky (s01, s02, s09)
def phone_sky(V, T, listen_at=None, d0=4.4, d1=5.0):
    night(V, milky=0.9)
    ph, scr = V.phone("Phone"); ph.rotation_euler = (math.radians(-14), math.radians(-6), math.radians(26))
    V.ease_keys(ph, "rotation_euler", [(1, (math.radians(-14), math.radians(-6), math.radians(26))), (T.n, (math.radians(-10), math.radians(-3), math.radians(14)))])
    V.glow_disk((0, 1.6, 0.2), 4.2, color=(0.25, 0.45, 1.0), strength=0.9)
    V.light("AREA", (-2.5, -3, 2.5), energy=260, color=(1, 0.9, 0.8), size=2.5, name="key")
    V.light("AREA", (2.2, 2.4, 1.8), energy=380, color=(0.4, 0.6, 1.0), size=2.5, name="rim")
    V.light("AREA", (0, -2, -2.5), energy=40, color=(0.3, 0.45, 1.0), size=3, name="fill")
    # far satellite drifting across the top of the sky
    sat = V.solid_copy(V.satellite(1.0, name="SkySat_src"), "SkySat"); sat.scale = (0.12,) * 3
    V.ease_keys(sat, "location", [(1, (-1.6, 3.5, 2.3)), (T.n, (-0.9, 3.5, 2.45))]); V_linear(sat)
    sat.rotation_euler = (0.4, 0.3, 0.6)
    if listen_at:
        fl = T.f(listen_at)
        pulse_rings(V, T, (0, -0.1, 1.05), (math.radians(90) - 0.35, 0, 0), max(1, fl - 6), 8, 18, 0.42, 0.2, color=CYAN, strength=2.5, travel=(0, 0.05, -0.35))
    cam, tgt = V.rig_camera(lens=50, shift_y=0.07); tgt.location = (0, 0, 0.25)
    V.ease_keys(cam, "location", [(1, (0.35, -d0, 0.75)), (round(T.n * 0.5), (0.1, -d1 * 0.98, 0.65)), (T.n, (0.0, -d1, 0.62))])

def s01_hook(V, T): phone_sky(V, T, None, 3.6, 4.6)
def s02_listen(V, T): phone_sky(V, T, T.props.get("listenAt", "w8"), 4.6, 4.3)
def s09_cta(V, T): phone_sky(V, T, "w82", 4.8, 4.4)

# ---------------------------------------------------------------- 30 satellites on 6 planes (s03)
def constellation(V, T, R, earth_r, sats_scale, speed, planes=6, per=5):
    import vve3d
    src = V.solid_copy(V.satellite(1.0, name="Gsrc"), "Gsat"); src.scale = (sats_scale,) * 3; src.location = (0, 0, -999)
    led = V.emissive("satglow", (0.6, 0.9, 1.0), 6.0)
    sats = []
    for p in range(planes):
        raan = p * 2 * math.pi / planes; inc = math.radians(55)
        V.dashed_ring(R, 0.006 * R / 4, 90, 0.45, color=(0.45, 0.6, 1.0), strength=0.8, tilt=(inc, 0, raan), name=f"plane{p}")
        rot = mathutils.Euler((inc, 0, raan)).to_matrix()
        for k in range(per):
            o = src.copy(); bpy.context.collection.objects.link(o); o.name = f"G{p}_{k}"
            bpy.ops.mesh.primitive_uv_sphere_add(radius=sats_scale * 0.45); g = bpy.context.object; g.data.materials.append(led); g.visible_shadow = False
            u0 = k * 2 * math.pi / per + p * 0.5
            for fr in range(1, T.n + 2, 3):
                u = u0 + speed * (fr - 1) / T.fps
                pos = rot @ mathutils.Vector((R * math.cos(u), R * math.sin(u), 0))
                o.location = pos; o.keyframe_insert("location", frame=fr); g.location = pos; g.keyframe_insert("location", frame=fr)
            o.rotation_euler = (u0, 0.4, raan)
            sats.append(o)
    return sats

def s03_shell(V, T):
    night(V, milky=0.6)
    er = 1.0; R = er * (20200 + 6371) / 6371
    earth = V.earth(er, sun_dir=(-0.8, -0.5, 0.4), clouds=0.5); spin(earth, T, 0.12, a0=math.radians(80))
    sats = constellation(V, T, R, er, 0.09, 0.05)
    V.light("SUN", (-6, -5, 4), energy=4.0, color=(1, 0.96, 0.9), size=1.5)
    # altitude marker on "20.200 km": gold line from the surface to one satellite
    fa = T.f(T.props.get("altAt", "w16"))
    gold = V.emissive("alt", GOLD, 6.0)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.022, depth=1.0, vertices=16); line = bpy.context.object; line.data.materials.append(gold)
    import mathutils as mu
    d = mu.Vector((-0.45, -0.5, -0.74)).normalized()
    line.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    bpy.ops.object.empty_add(); piv = bpy.context.object; piv.location = d * er; piv.rotation_euler = line.rotation_euler
    line.parent = piv; line.location = (0, 0, 0.5); line.rotation_euler = (0, 0, 0)
    L = R - er
    V.ease_keys(piv, "scale", [(1, (1, 1, 0.001)), (fa, (1, 1, 0.001)), (fa + 14, (1, 1, L))], easing="EASE_OUT")
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=d * R); tip = bpy.context.object; tip.data.materials.append(gold); pop(V, tip, fa + 12, 6)
    cam, tgt = V.rig_camera(lens=40, shift_y=0.06)
    V.ease_keys(cam, "location", [(1, (0, -9.5, 2.9)), (T.n, (1.0, -14.0, 4.3))])

# ---------------------------------------------------------------- one satellite broadcasting (s04)
def s04_broadcast(V, T):
    night(V, milky=0.4)
    earth = V.earth(14.0, sun_dir=(-0.9, 0.15, 0.4), clouds=0.6); earth.location = (0, 6.0, -18.6); earth.rotation_euler = (math.radians(-30), 0, math.radians(60))
    spin(earth, T, 0.015, a0=math.radians(60))
    sat = V.satellite(0.72, name="Hero"); sat.rotation_euler = (math.radians(180 + 20), 0, math.radians(-25))
    V.ease_keys(sat, "rotation_euler", [(1, (math.radians(200), 0, math.radians(-25))), (T.n, (math.radians(196), math.radians(6), math.radians(-10)))])
    V.ease_keys(sat, "location", [(1, (0, 0, 0.0)), (T.n, (0, 0, 0.08))])
    V.light("SUN", (-9, 1.5, 4), energy=5.0, color=(1, 0.95, 0.85), size=1.0)
    V.light_only(V.light("AREA", (-2, -3, 1.5), energy=220, color=(1, 0.92, 0.82), size=2, name="key"), [sat])
    V.light_only(V.light("AREA", (3, 4, 1), energy=900, color=(0.4, 0.6, 1.0), size=4, name="rim"), [sat])
    V.glow_disk((0, 2.5, 0.2), 6.0, color=(0.25, 0.45, 1.0), strength=0.8)
    pulse_rings(V, T, (0, 0, -0.55), (0, 0, 0), 4, 11, 34, 0.25, 3.2, strength=6.0, travel=(0, 0.6, -3.0))
    # time + position "packets" streaming down
    cam, tgt = V.rig_camera(lens=45, shift_y=0.04); tgt.location = (0, 0, -0.6)
    V.ease_keys(cam, "location", [(1, (-2.0, -9.0, 1.6)), (round(T.n * 0.5), (-1.0, -8.0, 1.2)), (T.n, (-0.2, -7.6, 1.0))])

# ---------------------------------------------------------------- time of flight (s05)
def s05_flight(V, T):
    night(V, milky=0.5)
    er = 7.0
    earth = V.earth(er, sun_dir=(-0.88, 0.22, 0.33), clouds=0.45, borders=0.4); earth.location = (0, 1.0, -er - 1.6)
    earth.rotation_euler = (math.radians(-35), 0, math.radians(95))
    rx = mathutils.Vector((-0.9, -0.2, 0)); rx.z = math.sqrt(er ** 2 - rx.x ** 2 - (rx.y - 1.0) ** 2) - er - 1.6
    pin = V.map_pin("Rx", GOLD, 1.5, 0.28); pin.location = rx
    pulse_rings(V, T, tuple(rx + mathutils.Vector((0, 0, 0.02))), (0, 0, 0), 2, 20, 30, 0.1, 0.9, strength=4.0, color=GOLD)
    sat = V.satellite(0.42, name="S"); sat.location = (1.25, 0.4, 2.25); sat.rotation_euler = (math.radians(150), 0.3, 0.4)
    V.ease_keys(sat, "location", [(1, (1.25, 0.4, 2.25)), (T.n, (1.15, 0.4, 2.3))])
    sp = mathutils.Vector((1.25, 0.4, 1.95)); tgt_p = rx + mathutils.Vector((0, 0, 0.12))
    fs = T.f(T.props.get("sendAt", "w33")); fd = T.f(T.props.get("distAt", "w44"))
    # beam: faint dashed guide that becomes a solid gold measured distance on distAt
    seg = (tgt_p - sp); n = 22
    cyan = V.emissive("beam", CYAN, 3.0); gold = V.emissive("dist", GOLD, 6.0)
    for i in range(n):
        p = sp + seg * ((i + 0.5) / n)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.022, location=p); d = bpy.context.object; d.data.materials.append(cyan); d.visible_shadow = False
        pop(V, d, fs + 2 + round(i * 18 / n), 4)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.016, depth=1.0, vertices=16); ln = bpy.context.object; ln.data.materials.append(gold)
    bpy.ops.object.empty_add(); piv = bpy.context.object; piv.location = sp; q = seg.normalized().to_track_quat("Z", "Y").to_euler(); piv.rotation_euler = q
    ln.parent = piv; ln.location = (0, 0, 0.5)
    V.ease_keys(piv, "scale", [(1, (1, 1, 0.001)), (fd, (1, 1, 0.001)), (fd + 12, (1, 1, seg.length))], easing="EASE_OUT")
    # the signal itself: bright packet travelling sat -> phone
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.06); pk = bpy.context.object; pk.data.materials.append(V.emissive("pk", (0.7, 0.95, 1.0), 25.0))
    V.ease_keys(pk, "location", [(1, tuple(sp)), (fs, tuple(sp)), (fs + 20, tuple(tgt_p))], interp="LINEAR")
    V.ease_keys(pk, "scale", [(1, (0, 0, 0)), (fs, (1, 1, 1)), (fs + 20, (1, 1, 1)), (fs + 22, (0, 0, 0))], interp="LINEAR")
    V.light("SUN", (-8, 2, 3), energy=4.5, color=(1, 0.95, 0.88), size=1.2)
    V.light_only(V.light("AREA", (2, 3, 4), energy=500, color=(0.4, 0.6, 1.0), size=4, name="rim"), [sat, pin])
    cam, tgt = V.rig_camera(lens=40, shift_y=0.0); tgt.location = (0.15, 0.2, 0.75)
    V.ease_keys(cam, "location", [(1, (0.6, -7.6, 1.6)), (T.n, (-0.2, -7.0, 1.8))])

# ---------------------------------------------------------------- trilateration (s06)
def s06_fix(V, T):
    night(V, milky=0.4)
    er = 9.0
    earth = V.earth(er, sun_dir=(-0.3, -0.5, 0.8), clouds=0.35, borders=0.5); earth.location = (0, 0, -er)
    earth.rotation_euler = (math.radians(-40), 0, math.radians(100))
    P = mathutils.Vector((0, 0, 0.01))
    sats = [(-2.2, 1.0, 3.1), (2.4, 0.6, 2.7), (-0.4, 2.4, 3.6), (1.0, -1.4, 3.3)]
    cols = [(0.35, 0.8, 1.0), (0.55, 0.65, 1.0), (0.35, 1.0, 0.8), (0.75, 0.6, 1.0)]
    ats = T.props.get("at", ["w49", "w50", "w51", "w53"])
    for i, (sp, col) in enumerate(zip(sats, cols)):
        sp = mathutils.Vector(sp)
        s = V.satellite(0.16, name=f"S{i}"); s.location = sp; s.rotation_euler = (math.radians(150), 0.2 * i, 0.5 * i)
        sh, st = V.glow_shell(1.0, col, strength=1.1, power=7.0, alpha=0.0, name=f"shell{i}"); sh.location = sp
        f = T.f(ats[i]) if i < len(ats) else T.f(ats[-1]) + 6
        r = (sp - P).length
        V.ease_keys(sh, "scale", [(1, (0.001,) * 3), (f, (0.001,) * 3), (f + 16, (r,) * 3)], easing="EASE_OUT")
    ff = T.f(T.props.get("fixAt", "w57"))
    pin = V.map_pin("You", GOLD, 2.5, 0.32); pin.location = P; pop(V, pin, ff, 7, 0.32)
    pulse_rings(V, T, (0, 0, 0.02), (0, 0, 0), ff, 12, 26, 0.1, 1.1, strength=5.0, color=GOLD)
    V.light("SUN", (-6, -5, 6), energy=3.5, color=(1, 0.95, 0.88), size=1.2)
    cam, tgt = V.rig_camera(lens=35, shift_y=0.05); tgt.location = (0, 0.4, 1.3)
    V.ease_keys(cam, "location", [(1, (0.4, -10.5, 4.2)), (ff, (0.2, -9.3, 3.8)), (T.n, (0.0, -6.8, 2.6))])
    V.ease_keys(tgt, "location", [(1, (0, 0.4, 1.3)), (ff, (0, 0.4, 1.1)), (T.n, (0, 0.1, 0.4))])

# ---------------------------------------------------------------- satellite clock runs fast (s07)
def s07_clocks(V, T):
    night(V, milky=0.5)
    er = 8.0
    earth = V.earth(er, sun_dir=(-0.9, 0.1, 0.4), clouds=0.5); earth.location = (0.5, 3.0, -er - 3.3); earth.rotation_euler = (math.radians(-30), 0, math.radians(80))
    fa = T.f(T.props.get("aheadAt", "w64"))
    def hands(piv, rate, boost_from=None, boost=1.0):
        for k, mult in (("s", 1.0), ("m", 1 / 12), ("h", 1 / 144)):
            p = piv[k]; a = 0.0
            for fr in range(1, T.n + 2, 2):
                p.rotation_euler[1] = a; p.keyframe_insert("rotation_euler", index=1, frame=fr)
                r = rate * (boost if boost_from and fr >= boost_from else 1.0)
                a += r * mult * 2 / T.fps
            V_linear(p)
    sc, sp = V.clock("SatClock", 0.62, bezel=GOLD, face_glow=0.35); sc.location = (-0.75, 0, 1.05); sc.rotation_euler = (0, 0, math.radians(12))
    hands(sp, 2.2, fa, 3.2)
    s = V.satellite(0.2, name="tag"); s.location = (-0.75, 0.3, 1.88); s.rotation_euler = (math.radians(100), 0, 0.3)
    halo, st = V.glow_shell(0.72, GOLD, strength=1.4, power=3.0, alpha=0.0, name="ahead"); halo.location = sc.location
    V.ease_keys(st, "default_value", [(1, 0.0), (fa, 0.0), (fa + 8, 1.8)])
    ec, ep = V.clock("EarthClock", 0.5, bezel=(0.72, 0.75, 0.8), face_glow=0.25); ec.location = (0.45, 0.4, -1.05); ec.rotation_euler = (0, 0, math.radians(-10))
    hands(ep, 2.2)
    V.light("SUN", (-8, 1, 3.5), energy=3.5, color=(1, 0.95, 0.88), size=1.2)
    V.light_only(V.light("AREA", (-2.5, -4, 3), energy=420, color=(1, 0.92, 0.82), size=3, name="key"), [sc, ec, s])
    V.light_only(V.light("AREA", (2.5, 3, 2), energy=500, color=(0.4, 0.6, 1.0), size=4, name="rim"), [sc, ec, s])
    cam, tgt = V.rig_camera(lens=45, shift_y=0.09); tgt.location = (0, 0, 0.2)
    V.ease_keys(cam, "location", [(1, (0.6, -7.2, 0.6)), (T.n, (-0.1, -6.3, 0.5))])

# ---------------------------------------------------------------- uncorrected map drift (s08)
def s08_drift(V, T):
    V.star_world(density=0.5, milky=0.0, strength=0.6); V.bloom(size=8, threshold=0.75); V.motion_blur(0.4)
    V.city(n=14, block=1.0, street=0.45, seed=11)
    pitch = 1.45
    true_p = mathutils.Vector((-0.5 * pitch + 0.0, -1.5 * pitch, 0)) + mathutils.Vector((pitch / 2, 0, 0))
    tp = V.map_pin("True", GOLD, 2.0, 0.85); tp.location = true_p
    fd = T.f(T.props.get("driftAt", "w76"))
    path = [true_p, true_p + mathutils.Vector((0, 2 * pitch, 0)), true_p + mathutils.Vector((3 * pitch, 2 * pitch, 0)), true_p + mathutils.Vector((3 * pitch, 5 * pitch, 0))]
    rp = V.map_pin("Drift", RED, 2.2, 0.85); rp.location = true_p
    seglen = [(path[i + 1] - path[i]).length for i in range(3)]; tot = sum(seglen)
    span = max(10, T.n - fd - 6)
    red = V.emissive("trail", RED, 5.0)
    def at(u):
        d = u * tot
        for i in range(3):
            if d <= seglen[i] or i == 2: return path[i] + (path[i + 1] - path[i]) * min(1.0, d / seglen[i])
            d -= seglen[i]
    for fr in range(1, T.n + 2, 2):
        u = 0.0 if fr < fd else min(1.0, ((fr - fd) / span) ** 1.3)
        rp.location = at(u); rp.keyframe_insert("location", frame=fr)
    for i in range(40):
        u = (i + 1) / 41; p = at(u)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=(p.x, p.y, 0.05)); d = bpy.context.object; d.data.materials.append(red); d.visible_shadow = False
        fr = fd + round(span * u ** (1 / 1.3))
        pop(V, d, fr, 3)
    V.light("AREA", (-4, -6, 7), energy=900, color=(0.55, 0.65, 1.0), size=6, name="moonlight")
    V.light("POINT", (true_p.x, true_p.y, 1.2), energy=40, color=GOLD, size=0.3, name="pinlight")
    cam, tgt = V.rig_camera(lens=35, shift_y=0.04, dof=4.0); tgt.location = true_p + mathutils.Vector((1.5, 2.6, 0))
    V.ease_keys(cam, "location", [(1, (true_p.x - 1.0, true_p.y - 4.6, 11.5)), (T.n, (true_p.x - 0.2, true_p.y - 3.6, 10.4))])
    V.ease_keys(tgt, "location", [(1, tuple(true_p + mathutils.Vector((1.0, 2.0, 0)))), (T.n, tuple(true_p + mathutils.Vector((2.0, 3.6, 0))))])

SHOTS = {"s01_hook": s01_hook, "s02_listen": s02_listen, "s03_shell": s03_shell, "s04_broadcast": s04_broadcast, "s05_flight": s05_flight,
         "s06_fix": s06_fix, "s07_clocks": s07_clocks, "s08_drift": s08_drift, "s09_cta": s09_cta}
