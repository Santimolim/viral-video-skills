"""VVE 3D — Blender scene helpers for the viral-video-engine skill (stylised-3D sets rendered per shot).
Import inside Blender: sys.path.insert(0, DIR); import vve3d as V."""
import bpy, math, mathutils

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    return sc

def setup(engine="CYCLES", w=1080, h=1920, fps=30, samples=48, scale=100, look="AgX - Medium High Contrast", exposure=0.0):
    sc = bpy.context.scene
    sc.render.engine = engine
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, scale
    sc.render.fps = fps
    sc.view_settings.view_transform = "AgX"
    try: sc.view_settings.look = look
    except TypeError: pass
    sc.view_settings.exposure = exposure
    if engine == "CYCLES":
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "OPTIX"; prefs.get_devices()
        for d in prefs.devices: d.use = d.type == "OPTIX"
        sc.cycles.device = "GPU"; sc.cycles.samples = samples
        sc.cycles.use_denoising = True; sc.cycles.denoiser = "OPTIX"
        sc.cycles.max_bounces = 6; sc.cycles.use_adaptive_sampling = True
    else:
        sc.eevee.taa_render_samples = samples
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"
    return sc

def mat(name, base=(0.8, 0.8, 0.8), rough=0.6, metal=0.0, emit=None, emit_strength=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = emit_strength
    return m

def link(m, a, b):
    m.node_tree.links.new(a, b)

def camera(loc=(0, -10, 0), look=(0, 0, 0), lens=50, name="Cam"):
    cd = bpy.data.cameras.new(name); cd.lens = lens; cd.sensor_fit = "VERTICAL"; cd.sensor_height = 36
    c = bpy.data.objects.new(name, cd); bpy.context.collection.objects.link(c)
    c.location = loc; aim(c, look); bpy.context.scene.camera = c
    return c

def aim(obj, target):
    d = mathutils.Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

def light(kind="SUN", loc=(0, 0, 10), energy=3.0, color=(1, 1, 1), look=(0, 0, 0), size=1.0, name=None):
    ld = bpy.data.lights.new(name or kind, kind); ld.energy = energy; ld.color = color
    if kind == "SUN": ld.angle = math.radians(size)
    elif kind == "AREA": ld.size = size
    else: ld.shadow_soft_size = size
    o = bpy.data.objects.new(name or kind, ld); bpy.context.collection.objects.link(o); o.location = loc; aim(o, look)
    return o

def star_world(top=(0.003, 0.005, 0.018), bottom=(0.012, 0.02, 0.06), density=1.0, milky=1.0, strength=1.0, tilt=(0.8, 0.05, 0.6)):
    """Night sky: gradient + two star layers (many faint, few bright) + coloured milky-way band with dust lanes.
    Lights the set only very weakly (ambient 0.12) so rim/key lights stay in control."""
    w = bpy.data.worlds.new("Night"); bpy.context.scene.world = w; w.use_nodes = True
    nt = w.node_tree; N = nt.nodes; L = nt.links.new; N.clear()
    class _M:  # reuse _math/_n on a world node tree
        node_tree = nt
    m = _M
    out = N.new("ShaderNodeOutputWorld"); bg = N.new("ShaderNodeBackground"); bg.name = "Background"; bg.inputs["Strength"].default_value = strength
    lp = N.new("ShaderNodeLightPath"); mixs = N.new("ShaderNodeMixShader"); amb = N.new("ShaderNodeBackground")
    amb.inputs["Color"].default_value = (*bottom, 1); amb.inputs["Strength"].default_value = 0.12
    tc = N.new("ShaderNodeTexCoord"); vec = tc.outputs["Generated"]
    sep = N.new("ShaderNodeSeparateXYZ"); L(vec, sep.inputs[0])
    grad = N.new("ShaderNodeValToRGB"); grad.color_ramp.elements[0].color = (*bottom, 1); grad.color_ramp.elements[1].color = (*top, 1); L(sep.outputs["Z"], grad.inputs[0])
    def stars(scale, keep, size, gain):
        v = N.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = scale; L(vec, v.inputs["Vector"])
        r = N.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = size; r.inputs["From Max"].default_value = 0.0; r.clamp = True; L(v.outputs["Distance"], r.inputs["Value"])
        sc = N.new("ShaderNodeSeparateColor"); L(v.outputs["Color"], sc.inputs[0])
        k = _math(m, "GREATER_THAN", sc.outputs[0], keep)
        br = _math(m, "MULTIPLY_ADD", sc.outputs[1], 0.8); br.node.inputs[2].default_value = 0.2
        return _math(m, "MULTIPLY", _math(m, "MULTIPLY", _math(m, "POWER", r.outputs[0], 1.6), k), _math(m, "MULTIPLY", br, gain))
    s_all = _math(m, "ADD", stars(520, 1 - 0.55 * density, 0.06, 5.0), stars(140, 1 - 0.12 * density, 0.05, 30.0))
    # milky way band
    dotn = N.new("ShaderNodeVectorMath"); dotn.operation = "DOT_PRODUCT"; dotn.inputs[1].default_value = tilt; L(vec, dotn.inputs[0])
    off = _math(m, "ABSOLUTE", _math(m, "SUBTRACT", dotn.outputs["Value"], 0.0))
    band = N.new("ShaderNodeMapRange"); band.inputs["From Min"].default_value = 0.0; band.inputs["From Max"].default_value = 0.3; band.inputs["To Min"].default_value = 1.0; band.inputs["To Max"].default_value = 0.0; band.clamp = True
    L(off, band.inputs["Value"])
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 11.0; nz.inputs["Detail"].default_value = 15; nz.inputs["Roughness"].default_value = 0.7; L(vec, nz.inputs["Vector"])
    dust = N.new("ShaderNodeTexNoise"); dust.inputs["Scale"].default_value = 16.0; dust.inputs["Detail"].default_value = 12; dust.inputs["Distortion"].default_value = 0.8; L(vec, dust.inputs["Vector"])
    dl = N.new("ShaderNodeMapRange"); dl.inputs["From Min"].default_value = 0.45; dl.inputs["From Max"].default_value = 0.62; dl.clamp = True; L(dust.outputs["Fac"], dl.inputs["Value"])
    glowv = _math(m, "MULTIPLY", _math(m, "MULTIPLY", _math(m, "POWER", band.outputs[0], 1.5), _math(m, "POWER", nz.outputs["Fac"], 2.2)), dl.outputs[0])
    hue = N.new("ShaderNodeValToRGB"); e = hue.color_ramp.elements
    e[0].position, e[0].color = 0.3, (0.25, 0.22, 0.55, 1); e[1].position, e[1].color = 0.7, (0.75, 0.55, 0.5, 1); L(nz.outputs["Color"], hue.inputs[0]) if False else L(dust.outputs["Fac"], hue.inputs[0])
    mw = N.new("ShaderNodeMixRGB"); mw.blend_type = "MULTIPLY"; mw.inputs["Fac"].default_value = 1; L(hue.outputs["Color"], mw.inputs["Color1"])
    gv = N.new("ShaderNodeCombineXYZ"); L(_math(m, "MULTIPLY", glowv, 0.4 * milky), gv.inputs[0]); L(_math(m, "MULTIPLY", glowv, 0.4 * milky), gv.inputs[1]); L(_math(m, "MULTIPLY", glowv, 0.4 * milky), gv.inputs[2])
    L(gv.outputs[0], mw.inputs["Color2"])
    add1 = N.new("ShaderNodeMixRGB"); add1.blend_type = "ADD"; add1.inputs["Fac"].default_value = 1; L(grad.outputs["Color"], add1.inputs["Color1"]); L(mw.outputs["Color"], add1.inputs["Color2"])
    # extra star density inside the band
    s_band = _math(m, "MULTIPLY", _math(m, "ADD", stars(900, 0.3, 0.07, 10.0), stars(1800, 0.2, 0.08, 4.0)), _math(m, "POWER", band.outputs[0], 1.5))
    sv = _math(m, "ADD", s_all, s_band)
    sw = N.new("ShaderNodeCombineXYZ"); L(sv, sw.inputs[0]); L(sv, sw.inputs[1]); L(sv, sw.inputs[2])
    add2 = N.new("ShaderNodeMixRGB"); add2.blend_type = "ADD"; add2.inputs["Fac"].default_value = 1; L(add1.outputs["Color"], add2.inputs["Color1"]); L(sw.outputs[0], add2.inputs["Color2"])
    L(add2.outputs["Color"], bg.inputs["Color"])
    L(lp.outputs["Is Camera Ray"], mixs.inputs["Fac"]); L(amb.outputs[0], mixs.inputs[1]); L(bg.outputs[0], mixs.inputs[2]); L(mixs.outputs[0], out.inputs["Surface"])
    return w

def bloom(size=7, threshold=0.8, mix=0.0, strength=1.0):
    """Compositor glare (fog glow) — the soft halo the refs put on every light source."""
    sc = bpy.context.scene; sc.use_nodes = True
    tree = sc.compositing_node_group if hasattr(sc, "compositing_node_group") else sc.node_tree
    if tree is None:
        tree = bpy.data.node_groups.new("Comp", "CompositorNodeTree"); sc.compositing_node_group = tree
    N = tree.nodes; N.clear(); L = tree.links
    rl = N.new("CompositorNodeRLayers")
    g = N.new("CompositorNodeGlare")
    for k, v in (("glare_type", "FOG_GLOW"), ("quality", "HIGH"), ("size", size), ("threshold", threshold), ("mix", mix)):
        try: setattr(g, k, v)
        except Exception: pass
    for nm, v in (("Type", "Fog Glow"), ("Threshold", threshold), ("Strength", strength), ("Size", size / 9.0)):
        if nm in g.inputs:
            try: g.inputs[nm].default_value = v
            except Exception: pass
    L.new(rl.outputs["Image"], g.inputs["Image"])
    try:
        o = N.new("CompositorNodeComposite")
    except RuntimeError:
        o = N.new("NodeGroupOutput"); tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    L.new(g.outputs["Image"], o.inputs[0])
    return tree

def render_still(path, frame=1):
    sc = bpy.context.scene; sc.frame_set(frame); sc.render.filepath = path
    bpy.ops.render.render(write_still=True)

def _n(m, kind, **inputs):
    nd = m.node_tree.nodes.new(kind)
    for k, v in inputs.items():
        if k.startswith("_"): setattr(nd, k[1:], v)
        else: nd.inputs[k].default_value = v
    return nd

def _math(m, op, a, b=None, clamp=False):
    nd = m.node_tree.nodes.new("ShaderNodeMath"); nd.operation = op; nd.use_clamp = clamp
    for i, x in enumerate((a, b)):
        if x is None: continue
        if isinstance(x, (int, float)): nd.inputs[i].default_value = x
        else: m.node_tree.links.new(x, nd.inputs[i])
    return nd.outputs[0]

def crater_field(m, vec, scale=8.0, radius=0.42, rim=0.25, seed=0.0):
    """Height socket of a crater field: per-voronoi-cell bowl (depth -1) with a raised rim, random size per cell."""
    v = _n(m, "ShaderNodeTexVoronoi", Scale=scale, Randomness=1.0); v.feature = "F1"
    if "W" in v.inputs: v.voronoi_dimensions = "4D"; v.inputs["W"].default_value = seed
    m.node_tree.links.new(vec, v.inputs["Vector"])
    sep = _n(m, "ShaderNodeSeparateColor"); m.node_tree.links.new(v.outputs["Color"], sep.inputs[0])
    r = _math(m, "MULTIPLY_ADD", sep.outputs[0], radius * 0.7) ; r.node.inputs[2].default_value = radius * 0.3   # per-cell radius
    keep = _math(m, "GREATER_THAN", sep.outputs[1], 0.35 if scale < 20 else 0.6)                                                           # ~65 % cells hold a crater
    x = _math(m, "DIVIDE", v.outputs["Distance"], r)                                                                 # 0 centre .. 1 rim
    bowl = _math(m, "SUBTRACT", _math(m, "POWER", _math(m, "MINIMUM", x, 1.0), 2.0), 1.0)                           # -1 .. 0
    ring = _math(m, "MULTIPLY", _math(m, "EXPONENT", _math(m, "MULTIPLY", _math(m, "POWER", _math(m, "SUBTRACT", x, 1.0), 2.0), -18.0)), rim)
    h = _math(m, "ADD", bowl, ring)
    return _math(m, "MULTIPLY", h, keep)

def moon_material(name="moon", dark=(0.27, 0.27, 0.28), light=(0.6, 0.58, 0.55), disp=0.022):
    m = bpy.data.materials.new(name); m.use_nodes = True
    try: m.displacement_method = "BOTH"
    except Exception: pass
    if hasattr(m, "cycles"):
        try: m.cycles.displacement_method = "BOTH"
        except Exception: pass
    N = m.node_tree.nodes; b = N["Principled BSDF"]; L = m.node_tree.links.new
    tc = N.new("ShaderNodeTexCoord"); vec = tc.outputs["Object"]
    h1 = crater_field(m, vec, 3.2, 0.42, 0.3, 0.1); h2 = crater_field(m, vec, 9.0, 0.38, 0.25, 0.7); h3 = crater_field(m, vec, 26.0, 0.35, 0.2, 1.3)
    h = _math(m, "ADD", _math(m, "ADD", _math(m, "MULTIPLY", h1, 1.0), _math(m, "MULTIPLY", h2, 0.45)), _math(m, "MULTIPLY", h3, 0.18))
    nz = _n(m, "ShaderNodeTexNoise", Scale=0.9, Detail=6.0, Roughness=0.5); L(vec, nz.inputs["Vector"])
    maria = _n(m, "ShaderNodeValToRGB"); e = maria.color_ramp.elements
    e[0].position, e[0].color = 0.44, (*dark, 1); e[1].position, e[1].color = 0.6, (*light, 1)
    # near side (-Y, faces Earth/camera) keeps the dark maria; far side (+Y) is almost all bright highlands, like the real Moon
    sepY = _n(m, "ShaderNodeSeparateXYZ"); L(vec, sepY.inputs[0])
    L(_math(m, "ADD", nz.outputs["Fac"], _math(m, "MULTIPLY", sepY.outputs["Y"], 0.22)), maria.inputs[0])
    fine = _n(m, "ShaderNodeTexNoise", Scale=60.0, Detail=6.0); L(vec, fine.inputs["Vector"])
    mixc = _n(m, "ShaderNodeMixRGB", Fac=0.18); mixc.blend_type = "OVERLAY"; L(maria.outputs["Color"], mixc.inputs["Color1"]); L(fine.outputs["Color"], mixc.inputs["Color2"])
    # crater floors slightly brighter ejecta rims
    rimc = _n(m, "ShaderNodeMixRGB"); rimc.blend_type = "ADD"; L(_math(m, "MULTIPLY", _math(m, "MAXIMUM", h2, 0.0), 0.5), rimc.inputs["Fac"])
    rimc.inputs["Color2"].default_value = (0.25, 0.24, 0.22, 1); L(mixc.outputs["Color"], rimc.inputs["Color1"])
    L(rimc.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.97
    dn = _n(m, "ShaderNodeDisplacement", Scale=disp, Midlevel=0.0); L(h, dn.inputs["Height"])
    L(dn.outputs["Displacement"], N["Material Output"].inputs["Displacement"])
    return m

TEX = __import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)), "tex")

def _img(m, path, non_color=False):
    nd = m.node_tree.nodes.new("ShaderNodeTexImage"); nd.image = bpy.data.images.load(path, check_existing=True)
    if non_color: nd.image.colorspace_settings.name = "Non-Color"
    return nd

def earth(radius=1.0, night=1.0, atmo=1.0, sun_dir=(-1, -0.6, 0.4), clouds=0.6, borders=0.0, name="Earth"):
    """Stylised Earth: day albedo, city lights on the night side, optional borders, cloud shell and blue atmosphere rim.
    Returns the parent empty (rotate it to spin the planet: z = longitude)."""
    import os
    bpy.ops.object.empty_add(location=(0, 0, 0)); root = bpy.context.object; root.name = name
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=128, ring_count=64); e = bpy.context.object; e.parent = root
    bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new(name + "_mat"); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links.new; b = N["Principled BSDF"]
    day = _img(m, os.path.join(TEX, "earth_day.png")); li = _img(m, os.path.join(TEX, "earth_lights.png"), True); land = _img(m, os.path.join(TEX, "land_mask.png"), True)
    hs = _n(m, "ShaderNodeHueSaturation", Saturation=1.3, Value=0.78); L(day.outputs["Color"], hs.inputs["Color"]); L(hs.outputs["Color"], b.inputs["Base Color"])
    rough = _n(m, "ShaderNodeMapRange", **{"To Min": 0.35, "To Max": 0.8}); L(land.outputs["Color"], rough.inputs["Value"]); L(rough.outputs[0], b.inputs["Roughness"])
    geo = N.new("ShaderNodeNewGeometry"); dot = _n(m, "ShaderNodeVectorMath"); dot.operation = "DOT_PRODUCT"; dot.inputs[1].default_value = sun_dir
    L(geo.outputs["Normal"], dot.inputs[0])
    nightmask = _n(m, "ShaderNodeMapRange", **{"From Min": 0.15, "From Max": -0.25}); L(dot.outputs["Value"], nightmask.inputs["Value"])
    lc = _n(m, "ShaderNodeMixRGB"); lc.blend_type = "MULTIPLY"; lc.inputs["Fac"].default_value = 1; lc.inputs["Color2"].default_value = (1.0, 0.72, 0.32, 1)
    L(li.outputs["Color"], lc.inputs["Color1"])
    es = _math(m, "MULTIPLY", nightmask.outputs[0], 6.0 * night)
    L(lc.outputs["Color"], b.inputs["Emission Color"]); L(es, b.inputs["Emission Strength"])
    if borders > 0:
        bo = _img(m, os.path.join(TEX, "borders.png"), True)
        mixb = _n(m, "ShaderNodeMixRGB"); L(_math(m, "MULTIPLY", bo.outputs["Color"], borders), mixb.inputs["Fac"]); L(hs.outputs["Color"], mixb.inputs["Color1"])
        mixb.inputs["Color2"].default_value = (0.95, 0.95, 0.9, 1); L(mixb.outputs["Color"], b.inputs["Base Color"])
    # atmosphere rim on the planet itself (fresnel → blue)
    lw = _n(m, "ShaderNodeLayerWeight", Blend=0.25); rim = _math(m, "POWER", lw.outputs["Facing"], 3.0)
    if "Coat Weight" in b.inputs:
        L(rim, b.inputs["Coat Weight"]); b.inputs["Coat Tint"].default_value = (0.4, 0.65, 1.0, 1)
    tco = N.new("ShaderNodeTexCoord"); sv = N.new("ShaderNodeVectorMath"); sv.operation = "SCALE"; sv.inputs["Scale"].default_value = 1.0 / radius
    L(tco.outputs["Object"], sv.inputs[0]); rn = _n(m, "ShaderNodeTexNoise", Scale=60.0, Detail=10.0, Roughness=0.65); L(sv.outputs[0], rn.inputs["Vector"])
    bump = _n(m, "ShaderNodeBump", Strength=0.35, Distance=0.02); L(_math(m, "MULTIPLY", rn.outputs["Fac"], land.outputs["Color"]), bump.inputs["Height"]); L(bump.outputs["Normal"], b.inputs["Normal"])
    e.data.materials.append(m)
    if clouds > 0:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=radius * 1.012, segments=128, ring_count=64); c = bpy.context.object; c.parent = root; bpy.ops.object.shade_smooth()
        cm = bpy.data.materials.new(name + "_clouds"); cm.use_nodes = True; cn = cm.node_tree.nodes; cl = cm.node_tree.links.new; cb = cn["Principled BSDF"]
        tc = cn.new("ShaderNodeTexCoord"); nz = _n(cm, "ShaderNodeTexNoise", Scale=4.0, Detail=12.0, Roughness=0.62, Distortion=0.6)
        sv = cn.new("ShaderNodeVectorMath"); sv.operation = "SCALE"; sv.inputs["Scale"].default_value = 1.0 / radius; cl(tc.outputs["Object"], sv.inputs[0]); cl(sv.outputs[0], nz.inputs["Vector"])
        ramp = cn.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].position = 0.55; ramp.color_ramp.elements[1].position = 0.78; cl(nz.outputs["Fac"], ramp.inputs[0])
        a = _math(cm, "MULTIPLY", ramp.outputs["Color"], clouds); cl(a, cb.inputs["Alpha"]); cb.inputs["Base Color"].default_value = (1, 1, 1, 1); cb.inputs["Roughness"].default_value = 0.9
        c.data.materials.append(cm); c.visible_shadow = True
    # outer atmosphere shell (thin glow)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius * 1.06, segments=96, ring_count=48); at = bpy.context.object; at.parent = root; bpy.ops.object.shade_smooth()
    am = bpy.data.materials.new(name + "_atmo"); am.use_nodes = True; an = am.node_tree.nodes; an.clear(); al = am.node_tree.links.new
    o = an.new("ShaderNodeOutputMaterial"); em = an.new("ShaderNodeEmission"); tr = an.new("ShaderNodeBsdfTransparent"); mx = an.new("ShaderNodeMixShader")
    lw2 = an.new("ShaderNodeLayerWeight"); lw2.inputs["Blend"].default_value = 0.5
    f = _math(am, "POWER", lw2.outputs["Facing"], 5.0); g = _math(am, "SUBTRACT", 1.0, _math(am, "POWER", lw2.outputs["Facing"], 40.0))
    fac = _math(am, "MULTIPLY", f, g)
    em.inputs["Color"].default_value = (0.25, 0.55, 1.0, 1); em.inputs["Strength"].default_value = 1.6
    al(fac, mx.inputs["Fac"]); al(tr.outputs[0], mx.inputs[1]); al(em.outputs[0], mx.inputs[2]); al(mx.outputs[0], o.inputs["Surface"])
    em.inputs["Strength"].default_value *= atmo
    at.data.materials.append(am); at.visible_shadow = False
    return root

def glow_disk(loc, size, color=(0.35, 0.5, 1.0), strength=1.4, power=2.2, facing=(math.pi / 2, 0, 0), name="glow"):
    bpy.ops.mesh.primitive_plane_add(size=size, location=loc, rotation=facing); p = bpy.context.object; p.name = name
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); l = m.node_tree.links.new
    o = n.new("ShaderNodeOutputMaterial"); em = n.new("ShaderNodeEmission"); tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeMixShader")
    tc = n.new("ShaderNodeTexCoord"); gr = n.new("ShaderNodeTexGradient"); gr.gradient_type = "SPHERICAL"
    sub = n.new("ShaderNodeVectorMath"); sub.operation = "SUBTRACT"; sub.inputs[1].default_value = (0.5, 0.5, 0)
    sc = n.new("ShaderNodeVectorMath"); sc.operation = "SCALE"; sc.inputs["Scale"].default_value = 2.0
    l(tc.outputs["UV"], sub.inputs[0]); l(sub.outputs[0], sc.inputs[0]); l(sc.outputs[0], gr.inputs["Vector"])
    pw = _math(m, "POWER", gr.outputs["Fac"], power)
    em.inputs["Color"].default_value = (*color, 1); em.inputs["Strength"].default_value = strength
    l(pw, mx.inputs["Fac"]); l(tr.outputs[0], mx.inputs[1]); l(em.outputs[0], mx.inputs[2]); l(mx.outputs[0], o.inputs["Surface"])
    p.data.materials.append(m); p.visible_shadow = False
    return p

# ------------------------------------------------------------------ animation helpers
def ease_keys(obj, path, keys, index=-1, interp="BEZIER", easing="AUTO"):
    """keys: [(frame, value)]; value scalar or tuple. Smooth (bezier auto-clamped) by default."""
    for fr, val in keys:
        if index >= 0: getattr(obj, path)[index] = val
        else: setattr(obj, path, val)
        obj.keyframe_insert(path, index=index, frame=fr)
    owner = obj if hasattr(obj, "animation_data") else obj.id_data   # node sockets animate on their node tree
    ad = owner.animation_data
    if ad and ad.action:
        for fc in _fcurves(ad.action):
            if fc.data_path == path or fc.data_path.endswith("." + path):
                for kp in fc.keyframe_points:
                    kp.interpolation = interp; kp.easing = easing; kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"

def _fcurves(action):
    if hasattr(action, "fcurves") and action.fcurves is not None and len(action.fcurves): return action.fcurves
    out = []
    for layer in getattr(action, "layers", []):
        for strip in layer.strips:
            for cb in strip.channelbags: out.extend(cb.fcurves)
    return out

def linear(obj):
    ad = obj.animation_data
    if ad and ad.action:
        for fc in _fcurves(ad.action):
            for kp in fc.keyframe_points: kp.interpolation = "LINEAR"

def rig_camera(lens=50, shift_y=0.0, dof=None, name="Cam"):
    """Camera that always looks at an empty target (animate cam.location and tgt.location)."""
    c = camera((0, -8, 0), (0, 0, 0), lens=lens, name=name); c.data.shift_y = shift_y
    bpy.ops.object.empty_add(location=(0, 0, 0)); tgt = bpy.context.object; tgt.name = name + "_tgt"
    con = c.constraints.new("TRACK_TO"); con.target = tgt; con.track_axis = "TRACK_NEGATIVE_Z"; con.up_axis = "UP_Y"
    if dof:
        c.data.dof.use_dof = True; c.data.dof.focus_object = tgt; c.data.dof.aperture_fstop = dof
    return c, tgt

def motion_blur(shutter=0.35):
    sc = bpy.context.scene; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = shutter

def light_only(lamp, objs):
    """Light linking (Cycles): `lamp` lights only `objs` and their children (keep hero key/rim lights off planets)."""
    col = bpy.data.collections.new(lamp.name + "_receivers")
    for o in objs:
        for x in [o] + list(o.children_recursive):
            if x.name not in col.objects: col.objects.link(x)
    lamp.light_linking.receiver_collection = col
    return col

def emissive(name, color, strength=3.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Emission Color"].default_value = (*color, 1); b.inputs["Emission Strength"].default_value = strength
    return m

def arc_tube(radius, thickness, a0, a1, color=(0.62, 0.72, 1.0), strength=4.0, z=0.0, tilt=(0, 0, 0), name="arc", segments=96):
    """Glowing circular arc (angles in radians) as a beveled curve; animate obj.data.bevel_factor_end for a sweep."""
    cd = bpy.data.curves.new(name, "CURVE"); cd.dimensions = "3D"; sp = cd.splines.new("POLY"); sp.points.add(segments)
    for i in range(segments + 1):
        a = a0 + (a1 - a0) * i / segments; sp.points[i].co = (math.cos(a) * radius, math.sin(a) * radius, z, 1)
    cd.bevel_depth = thickness; cd.bevel_resolution = 4; cd.use_fill_caps = True
    o = bpy.data.objects.new(name, cd); bpy.context.collection.objects.link(o); o.rotation_euler = tilt
    o.data.materials.append(emissive(name + "_m", color, strength)); o.visible_shadow = False
    return o

def dashed_ring(radius, thickness=0.012, dashes=60, duty=0.5, color=(0.62, 0.72, 1.0), strength=1.5, tilt=(0, 0, 0), name="ring"):
    bpy.ops.object.empty_add(); root = bpy.context.object; root.name = name; root.rotation_euler = tilt
    m = emissive(name + "_m", color, strength)
    for i in range(dashes):
        a0 = 2 * math.pi * i / dashes; o = arc_tube(radius, thickness, a0, a0 + 2 * math.pi / dashes * duty, color, strength, name=f"{name}{i}", segments=6)
        o.data.materials[0] = m; o.parent = root
    return root

def moon(radius=1.0, seed_rot=(0.3, 0.2, 0.5), marker=False, name="Moon", far=False):
    bpy.ops.object.empty_add(); root = bpy.context.object; root.name = name
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7, radius=radius); m = bpy.context.object; m.parent = root; bpy.ops.object.shade_smooth()
    m.data.materials.append(moon_material(name + "_mat", dark=(0.4, 0.39, 0.38) if far else (0.27, 0.27, 0.28))); m.rotation_euler = seed_rot
    if marker:  # gold "face" marker on the -Y side (the side that faces the camera/Earth when root rotation is 0)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=radius * 0.16, location=(0, -radius * 0.97, 0)); k = bpy.context.object; k.parent = root
        k.scale = (1, 0.35, 1); bpy.ops.object.shade_smooth(); k.data.materials.append(emissive(name + "_mk", (1.0, 0.72, 0.25), 6.0))
    return root

def satellite(scale=1.0, name="Sat"):
    bpy.ops.object.empty_add(); root = bpy.context.object; root.name = name; root.scale = (scale,) * 3
    gold = mat(name + "_foil", (0.85, 0.62, 0.22), rough=0.35, metal=1.0); alu = mat(name + "_alu", (0.75, 0.77, 0.8), rough=0.3, metal=1.0)
    panel = bpy.data.materials.new(name + "_panel"); panel.use_nodes = True; pn = panel.node_tree.nodes; pb = pn["Principled BSDF"]
    br = pn.new("ShaderNodeTexBrick"); br.inputs["Color1"].default_value = (0.05, 0.12, 0.45, 1); br.inputs["Color2"].default_value = (0.08, 0.18, 0.6, 1)
    br.inputs["Mortar"].default_value = (0.6, 0.65, 0.75, 1); br.inputs["Scale"].default_value = 9; br.inputs["Mortar Size"].default_value = 0.015
    ptc = pn.new("ShaderNodeTexCoord"); pmp = pn.new("ShaderNodeMapping"); pmp.inputs["Rotation"].default_value = (math.pi / 2, 0, 0); pmp.inputs["Scale"].default_value = (2.6, 1, 1)
    panel.node_tree.links.new(ptc.outputs["Object"], pmp.inputs["Vector"]); panel.node_tree.links.new(pmp.outputs["Vector"], br.inputs["Vector"])
    panel.node_tree.links.new(br.outputs["Color"], pb.inputs["Base Color"]); pb.inputs["Metallic"].default_value = 0.0; pb.inputs["Roughness"].default_value = 0.4; pb.inputs["Specular IOR Level"].default_value = 0.3
    bpy.ops.mesh.primitive_cube_add(size=1); b = bpy.context.object; b.scale = (0.5, 0.5, 0.65); b.parent = root; b.data.materials.append(gold)
    bev = b.modifiers.new("bev", "BEVEL"); bev.width = 0.04; bev.segments = 3
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(sx * 1.25, 0, 0)); p = bpy.context.object; p.scale = (1.6, 0.03, 0.62); p.parent = root; p.data.materials.append(panel)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=0.5, location=(sx * 0.42, 0, 0), rotation=(0, math.pi / 2, 0)); a = bpy.context.object; a.parent = root; a.data.materials.append(alu)
    bpy.ops.mesh.primitive_cone_add(radius1=0.32, radius2=0.04, depth=0.25, location=(0, 0, 0.5)); d = bpy.context.object; d.parent = root; d.data.materials.append(alu)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.05, location=(0, 0, 0.66)); g = bpy.context.object; g.parent = root; g.data.materials.append(emissive(name + "_led", (0.4, 0.85, 1.0), 20))
    return root


def hand(name="Hand", skin=(0.72, 0.45, 0.32), curl=0.45, sleeve=(0.03, 0.04, 0.09)):
    """Stylised hand, palm down, fingers along -Y, knuckles at origin, wrist toward +Y; ellipsoids fused by voxel remesh
    + Laplacian smoothing -> one organic surface. A sleeve covers the forearm (+Y, rising to +Z). Returns the root empty."""
    bpy.ops.object.empty_add(); root = bpy.context.object; root.name = name
    parts = []
    def ell(loc, sc, rot=(0, 0, 0)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, segments=32, ring_count=16, location=loc, rotation=rot); o = bpy.context.object; o.scale = sc; parts.append(o)
    ell((0, 0.45, 0.0), (0.5, 0.52, 0.17))                     # palm
    ell((0, 0.2, 0.02), (0.48, 0.25, 0.15))                    # knuckle pad
    ell((0, 0.95, 0.05), (0.36, 0.3, 0.17))                    # wrist
    for i, x in enumerate((-0.3, -0.1, 0.1, 0.3)):
        L = (0.5, 0.6, 0.57, 0.44)[i]; y, z, a = 0.15, 0.0, 0.0
        for k in range(3):
            seg = L / 3; a += curl * 0.6
            cy, cz = y - math.cos(a) * seg / 2, z - math.sin(a) * seg / 2
            ell((x, cy, cz), (0.088 - 0.008 * k, seg * 0.62, 0.08 - 0.007 * k), (-a, 0, 0))
            y, z = y - math.cos(a) * seg, z - math.sin(a) * seg
    ell((-0.48, 0.42, -0.06), (0.11, 0.26, 0.1), (0.3, 0, -0.75))  # thumb base
    ell((-0.62, 0.18, -0.13), (0.09, 0.17, 0.085), (0.6, 0, -0.5))   # thumb tip
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); h = bpy.context.object; h.name = name + "_skin"
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    r = h.modifiers.new("remesh", "REMESH"); r.mode = "VOXEL"; r.voxel_size = 0.02
    sm = h.modifiers.new("smooth", "LAPLACIANSMOOTH"); sm.iterations = 8; sm.lambda_factor = 0.6
    sub = h.modifiers.new("sub", "SUBSURF"); sub.levels = 1; sub.render_levels = 1
    bpy.ops.object.shade_smooth(); h.parent = root
    m = mat(name + "_m", skin, rough=0.5); b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Subsurface Weight"].default_value = 0.25; b.inputs["Subsurface Radius"].default_value = (1.0, 0.35, 0.2); b.inputs["Subsurface Scale"].default_value = 0.05
    h.data.materials.append(m)
    # sleeve: tapered cylinder from the wrist going up and back
    th = math.radians(35); dvec = (0, math.cos(th), math.sin(th)); w0 = (0, 1.02, 0.05); Lsl = 2.6
    bpy.ops.mesh.primitive_cone_add(radius1=0.36, radius2=0.46, depth=Lsl, vertices=48, location=(w0[0], w0[1] + dvec[1] * Lsl / 2, w0[2] + dvec[2] * Lsl / 2), rotation=(th - math.pi / 2, 0, 0))
    sl = bpy.context.object; sl.parent = root; sl.data.materials.append(mat(name + "_sleeve", sleeve, rough=0.85)); bpy.ops.object.shade_smooth()
    bv = sl.modifiers.new("b", "BEVEL"); bv.width = 0.06; bv.segments = 3
    return root


# ------------------------------------------------------------------ v1.1 builders: devices, signals, maps, clocks
def _empty(name, loc=(0, 0, 0)):
    bpy.ops.object.empty_add(location=loc); e = bpy.context.object; e.name = name; return e

def _add(obj, parent, material=None):
    obj.parent = parent
    if material is not None: obj.data.materials.append(material)
    return obj

def solid_copy(root, name):
    """Join every mesh under `root` into one object (for cheap linked copies: o.copy() shares the mesh)."""
    bpy.ops.object.select_all(action="DESELECT")
    kids = [c for c in root.children_recursive if c.type == "MESH"]
    for c in kids:
        c.select_set(True)
        for mod in list(c.modifiers):
            bpy.context.view_layer.objects.active = c; bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.context.view_layer.objects.active = kids[0]
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join()
    o = bpy.context.object; o.name = name
    bpy.data.objects.remove(root, do_unlink=True)
    return o

def screen_map_material(name="screen", dot=(0.5, 0.42), strength=1.6, aspect=2.05):
    """Night-mode map: navy blocks, grey streets, two warm avenues, a park, blue location dot with halo."""
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links.new; N.clear()
    out = N.new("ShaderNodeOutputMaterial"); em = N.new("ShaderNodeEmission"); em.inputs["Strength"].default_value = strength
    tc0 = N.new("ShaderNodeTexCoord"); asp = N.new("ShaderNodeVectorMath"); asp.operation = "MULTIPLY"; asp.inputs[1].default_value = (1.0, aspect, 1.0)
    L(tc0.outputs["UV"], asp.inputs[0])
    class _TC: outputs = {"UV": asp.outputs[0]}
    tc = _TC()
    def streets(scale, width, distort, rot):
        mp = N.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, rot); L(tc.outputs["UV"], mp.inputs["Vector"])
        acc = None
        for d in ("X", "Y"):
            w = N.new("ShaderNodeTexWave"); w.wave_type = "BANDS"; w.bands_direction = d; w.wave_profile = "TRI"
            w.inputs["Scale"].default_value = scale; w.inputs["Distortion"].default_value = distort; w.inputs["Detail Scale"].default_value = 0.6
            L(mp.outputs["Vector"], w.inputs["Vector"])
            s = _n(m, "ShaderNodeMapRange", **{"From Min": 1 - width, "From Max": 1 - width * 0.4}); L(w.outputs["Fac"], s.inputs["Value"])
            acc = s.outputs[0] if acc is None else _math(m, "MAXIMUM", acc, s.outputs[0])
        return acc
    minor = streets(7.0, 0.06, 0.8, 0.08); major = streets(1.1, 0.035, 0.5, 0.5)
    nz = _n(m, "ShaderNodeTexNoise", Scale=3.0, Detail=2.0); L(tc.outputs["UV"], nz.inputs["Vector"])
    park = _n(m, "ShaderNodeMapRange", **{"From Min": 0.62, "From Max": 0.64}); L(nz.outputs["Fac"], park.inputs["Value"])
    def mix(fac, a, b):
        x = N.new("ShaderNodeMixRGB"); L(fac, x.inputs["Fac"])
        for i, v in ((1, a), (2, b)):
            if isinstance(v, tuple): x.inputs[i].default_value = (*v, 1)
            else: L(v, x.inputs[i])
        return x.outputs["Color"]
    c = mix(park.outputs[0], (0.025, 0.05, 0.09), (0.03, 0.12, 0.08))
    c = mix(minor, c, (0.11, 0.14, 0.2)); c = mix(major, c, (0.75, 0.55, 0.22))
    dist = N.new("ShaderNodeVectorMath"); dist.operation = "DISTANCE"; dist.inputs[1].default_value = (dot[0], dot[1] * aspect, 0); L(tc.outputs["UV"], dist.inputs[0])
    halo = _n(m, "ShaderNodeMapRange", **{"From Min": 0.12, "From Max": 0.02}); L(dist.outputs["Value"], halo.inputs["Value"])
    core = _n(m, "ShaderNodeMapRange", **{"From Min": 0.035, "From Max": 0.03}); L(dist.outputs["Value"], core.inputs["Value"])
    ring = _n(m, "ShaderNodeMapRange", **{"From Min": 0.045, "From Max": 0.04}); L(dist.outputs["Value"], ring.inputs["Value"])
    c = mix(_math(m, "MULTIPLY", halo.outputs[0], 0.35), c, (0.2, 0.55, 1.0)); c = mix(ring.outputs[0], c, (1, 1, 1)); c = mix(core.outputs[0], c, (0.15, 0.5, 1.0))
    L(c, em.inputs["Color"]); L(em.outputs[0], out.inputs["Surface"])
    return m

def rounded_box(w, d, h, corner=0.1, edge=0.02, name="rbox"):
    """Box (x=w, y=d, z=h) with rounded vertical-in-XZ corners (edges along Y) and soft remaining edges."""
    import bmesh
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co.x *= w; v.co.y *= d; v.co.z *= h
    ys = [e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).normalized().y) > 0.99]
    bmesh.ops.bevel(bm, geom=ys, offset=corner, segments=12, profile=0.5, affect="EDGES")
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if edge > 0:
        bv = o.modifiers.new("soft", "BEVEL"); bv.width = edge; bv.segments = 4; bv.limit_method = "ANGLE"; bv.angle_limit = math.radians(50)
    for poly in me.polygons: poly.use_smooth = True
    o.modifiers.new("wn", "WEIGHTED_NORMAL")
    return o

def phone(name="Phone", w=0.76, h=1.56, d=0.085, body=(0.03, 0.035, 0.045), frame=(0.55, 0.57, 0.62), screen=None):
    """Modern phone standing in the XZ plane, screen facing -Y. Returns (root, screen_object)."""
    root = _empty(name)
    shell = mat(name + "_body", body, rough=0.25, metal=0.2)
    if "Coat Weight" in shell.node_tree.nodes["Principled BSDF"].inputs: shell.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 1.0
    _add(rounded_box(w, d, h, 0.11, 0.025, name + "_b"), root, shell)
    _add(rounded_box(w * 1.012, d * 0.55, h * 1.006, 0.115, 0.012, name + "_f"), root, mat(name + "_frame", frame, rough=0.22, metal=1.0))
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -d / 2 - 0.002, 0), rotation=(math.pi / 2, 0, 0)); s = _add(bpy.context.object, root, screen or screen_map_material(name + "_screen"))
    s.scale = (w - 0.07, h - 0.07, 1)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -d / 2 - 0.004, 0), rotation=(math.pi / 2, 0, 0)); g = _add(bpy.context.object, root)
    g.scale = (w - 0.02, h - 0.02, 1)
    gm = bpy.data.materials.new(name + "_glass"); gm.use_nodes = True; gb = gm.node_tree.nodes["Principled BSDF"]
    gb.inputs["Base Color"].default_value = (0, 0, 0, 1); gb.inputs["Roughness"].default_value = 0.05; gb.inputs["Alpha"].default_value = 0.08
    g.data.materials.append(gm); g.visible_shadow = False
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -d / 2 - 0.003, h / 2 - 0.09)); isl = _add(bpy.context.object, root, mat(name + "_isl", (0, 0, 0), rough=0.3))
    isl.scale = (0.2, 0.004, 0.05)
    return root, s

def glow_shell(radius, color=(0.35, 0.8, 1.0), strength=2.0, power=3.0, alpha=0.06, name="shell", segments=96):
    """Translucent bubble: bright fresnel rim, faint body (signal spheres, force fields)."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=segments, ring_count=segments // 2); o = bpy.context.object; o.name = name
    bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); l = m.node_tree.links.new
    out = n.new("ShaderNodeOutputMaterial"); em = n.new("ShaderNodeEmission"); tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeMixShader")
    lw = n.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = 0.5
    rim = _math(m, "POWER", _math(m, "SUBTRACT", 1.0, lw.outputs["Facing"]), 1.0)
    f = _math(m, "ADD", _math(m, "POWER", lw.outputs["Facing"], power), alpha)
    em.inputs["Color"].default_value = (*color, 1); em.inputs["Strength"].default_value = strength
    l(_math(m, "MINIMUM", f, 1.0), mx.inputs["Fac"]); l(tr.outputs[0], mx.inputs[1]); l(em.outputs[0], mx.inputs[2]); l(mx.outputs[0], out.inputs["Surface"])
    o.data.materials.append(m); o.visible_shadow = False
    return o, em.inputs["Strength"]

def wave_ring(radius=1.0, thickness=0.02, color=(0.35, 0.8, 1.0), strength=6.0, name="wave"):
    """Emissive torus; returns (object, strength socket) so the caller can key scale + fade."""
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=thickness, major_segments=128, minor_segments=12); o = bpy.context.object; o.name = name
    m = emissive(name, color, strength); o.data.materials.append(m); o.visible_shadow = False
    return o, m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]

def map_pin(name="Pin", color=(1.0, 0.72, 0.25), glow=1.5, scale=1.0):
    """Teardrop map pin standing on its tip at the origin (+Z up)."""
    root = _empty(name); root.scale = (scale,) * 3
    m = mat(name + "_m", color, rough=0.25, metal=0.1, emit=color, emit_strength=glow)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.34, location=(0, 0, 1.0), segments=48, ring_count=24); _add(bpy.context.object, root, m); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cone_add(radius1=0.3, radius2=0.0, depth=0.82, location=(0, 0, 0.5), rotation=(math.pi, 0, 0), vertices=48); _add(bpy.context.object, root, m); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.13, location=(0, -0.27, 1.02)); _add(bpy.context.object, root, emissive(name + "_eye", (1, 1, 1), 3.0))
    return root

def clock(name="Clock", radius=1.0, bezel=(0.85, 0.62, 0.22), face=(0.9, 0.88, 0.82), face_glow=0.25, hand=(0.05, 0.06, 0.08), second=(1.0, 0.3, 0.25)):
    """Wall clock facing -Y. Returns (root, {'h','m','s'} pivots); rotate a pivot about Y (positive = clockwise as seen by the camera)."""
    root = _empty(name); r = radius
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=0.12 * r, rotation=(math.pi / 2, 0, 0), vertices=96)
    _add(bpy.context.object, root, mat(name + "_face", face, rough=0.5, emit=face, emit_strength=face_glow)); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.09 * r, rotation=(math.pi / 2, 0, 0), major_segments=96, minor_segments=24)
    _add(bpy.context.object, root, mat(name + "_bezel", bezel, rough=0.25, metal=1.0)); bpy.ops.object.shade_smooth()
    tick = mat(name + "_tick", hand, rough=0.5)
    for i in range(12):
        a = i * math.pi / 6; big = i % 3 == 0
        bpy.ops.mesh.primitive_cube_add(size=1, location=(math.sin(a) * r * 0.8, -0.07 * r, math.cos(a) * r * 0.8), rotation=(0, a, 0))
        t = _add(bpy.context.object, root, tick); t.scale = (0.035 * r if big else 0.02 * r, 0.02 * r, 0.16 * r if big else 0.09 * r)
    piv = {}
    for k, ln, wd, dy, col in (("h", 0.48, 0.07, 0.08, hand), ("m", 0.72, 0.045, 0.1, hand), ("s", 0.8, 0.018, 0.12, second)):
        p = _empty(name + "_" + k, (0, -dy * r, 0)); p.parent = root
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -dy * r, ln * r * 0.42)); hb = _add(bpy.context.object, p, mat(name + "_" + k + "m", col, rough=0.4))
        hb.location = (0, 0, ln * r * 0.42); hb.scale = (wd * r, 0.015 * r, ln * r * 1.1)
        piv[k] = p
    bpy.ops.mesh.primitive_cylinder_add(radius=0.06 * r, depth=0.05 * r, location=(0, -0.13 * r, 0), rotation=(math.pi / 2, 0, 0)); _add(bpy.context.object, root, mat(name + "_cap", bezel, rough=0.25, metal=1.0))
    return root, piv

def city(n=12, block=1.0, street=0.42, seed=7, hmin=0.15, hmax=1.4, name="City"):
    """Night city grid centred on the origin: dark towers with warm lit windows on an asphalt ground. Returns root."""
    import random
    rnd = random.Random(seed); root = _empty(name); pitch = block + street; half = (n - 1) * pitch / 2
    bm = bpy.data.materials.new(name + "_bld"); bm.use_nodes = True; N = bm.node_tree.nodes; L = bm.node_tree.links.new; b = N["Principled BSDF"]
    geo = N.new("ShaderNodeNewGeometry"); oi = N.new("ShaderNodeObjectInfo")
    tint = N.new("ShaderNodeValToRGB"); tint.color_ramp.elements[0].color = (0.05, 0.06, 0.09, 1); tint.color_ramp.elements[1].color = (0.11, 0.12, 0.16, 1)
    L(oi.outputs["Random"], tint.inputs[0]); L(tint.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.6
    br = N.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 9.0; br.inputs["Mortar Size"].default_value = 0.05; br.inputs["Brick Width"].default_value = 0.35; br.inputs["Row Height"].default_value = 0.22
    br.inputs["Color1"].default_value = (1, 1, 1, 1); br.inputs["Color2"].default_value = (0, 0, 0, 1); br.inputs["Mortar"].default_value = (0, 0, 0, 1); br.offset = 0.0
    L(geo.outputs["Position"], br.inputs["Vector"])
    lit = _n(bm, "ShaderNodeMapRange", **{"From Min": 0.55, "From Max": 0.6}); L(br.outputs["Color"], lit.inputs["Value"])
    sx = N.new("ShaderNodeSeparateXYZ"); L(geo.outputs["Normal"], sx.inputs[0])
    side = _math(bm, "SUBTRACT", 1.0, _math(bm, "ABSOLUTE", sx.outputs["Z"]))
    wmask = _math(bm, "MULTIPLY", lit.outputs[0], side)
    L(_math(bm, "MULTIPLY", wmask, 2.2), b.inputs["Emission Strength"]); b.inputs["Emission Color"].default_value = (1.0, 0.72, 0.38, 1)
    for i in range(n):
        for j in range(n):
            x = -half + i * pitch; y = -half + j * pitch
            if rnd.random() < 0.12: continue
            for (dx, dy) in ((-0.25, -0.25), (0.25, -0.25), (-0.25, 0.25), (0.25, 0.25)):
                if rnd.random() < 0.2: continue
                hgt = hmin + (hmax - hmin) * rnd.random() ** 2.2
                bpy.ops.mesh.primitive_cube_add(size=1, location=(x + dx * block, y + dy * block, hgt / 2))
                o = _add(bpy.context.object, root, bm); o.scale = (block * 0.44, block * 0.44, hgt)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0)); g = _add(bpy.context.object, root)
    g.scale = (n * pitch * 1.6, n * pitch * 1.6, 1)
    gm = bpy.data.materials.new(name + "_ground"); gm.use_nodes = True; gN = gm.node_tree.nodes; gL = gm.node_tree.links.new; gb = gN["Principled BSDF"]
    gb.inputs["Base Color"].default_value = (0.015, 0.02, 0.03, 1); gb.inputs["Roughness"].default_value = 0.35
    # faint street-light grid along the streets
    gp = gN.new("ShaderNodeNewGeometry"); acc = None
    for axis in ("X", "Y"):
        s = gN.new("ShaderNodeSeparateXYZ"); gL(gp.outputs["Position"], s.inputs[0])
        v = _math(gm, "PINGPONG", _math(gm, "ADD", s.outputs[axis], half + pitch / 2), pitch / 2)
        ln = _n(gm, "ShaderNodeMapRange", **{"From Min": street * 0.05, "From Max": street * 0.01}); gL(v, ln.inputs["Value"])
        acc = ln.outputs[0] if acc is None else _math(gm, "MAXIMUM", acc, ln.outputs[0])
    gb.inputs["Emission Color"].default_value = (0.35, 0.55, 1.0, 1); gL(_math(gm, "MULTIPLY", acc, 0.15), gb.inputs["Emission Strength"])
    g.data.materials.append(gm)
    return root


# ------------------------------------------------------------------ v1.1 builders: sky, eclipse, people, relief maps, calendar
def sky_dome(radius=400, top=(0.05, 0.12, 0.32), horizon=(0.95, 0.55, 0.28), name="SkyDome"):
    """Gradient sky shell inside a star_world. Returns (dome, fade socket): key fade 1 -> 0 to dim the sky and reveal stars."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=64, ring_count=32); o = bpy.context.object; o.name = name
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); l = m.node_tree.links.new
    out = n.new("ShaderNodeOutputMaterial"); em = n.new("ShaderNodeEmission"); tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeMixShader")
    tc = n.new("ShaderNodeTexCoord"); sep = n.new("ShaderNodeSeparateXYZ"); l(tc.outputs["Object"], sep.inputs[0])
    h = _math(m, "DIVIDE", sep.outputs["Z"], radius)
    ramp = n.new("ShaderNodeValToRGB"); l(_math(m, "POWER", _math(m, "MAXIMUM", h, 0.0), 0.45), ramp.inputs[0])
    ramp.color_ramp.elements[0].color = (*horizon, 1); ramp.color_ramp.elements[1].color = (*top, 1); ramp.color_ramp.elements[1].position = 0.7
    l(ramp.outputs["Color"], em.inputs["Color"])
    fade = _n(m, "ShaderNodeValue"); fade.outputs[0].default_value = 1.0; fade.name = "fade"
    l(fade.outputs[0], mx.inputs["Fac"]); l(tr.outputs[0], mx.inputs[1]); l(em.outputs[0], mx.inputs[2]); l(mx.outputs[0], out.inputs["Surface"])
    em.inputs["Strength"].default_value = 1.0
    o.data.materials.append(m); o.visible_shadow = False
    for p in o.data.polygons: p.use_smooth = True
    return o, fade.outputs[0], em.inputs["Strength"]

def horizon_glow(radius=380, color=(1.0, 0.45, 0.15), height=0.08, strength=3.0, name="horizon"):
    """Thin 360-degree glowing band at the horizon (the sunset ring seen during totality). Returns strength socket."""
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=radius * height * 2, vertices=128, end_fill_type="NOTHING"); o = bpy.context.object; o.name = name
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); l = m.node_tree.links.new
    out = n.new("ShaderNodeOutputMaterial"); em = n.new("ShaderNodeEmission"); tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeMixShader")
    tc = n.new("ShaderNodeTexCoord"); sep = n.new("ShaderNodeSeparateXYZ"); l(tc.outputs["Generated"], sep.inputs[0])
    f = _math(m, "POWER", _math(m, "SUBTRACT", 1.0, sep.outputs["Z"]), 3.0)
    em.inputs["Color"].default_value = (*color, 1); em.inputs["Strength"].default_value = strength
    l(f, mx.inputs["Fac"]); l(tr.outputs[0], mx.inputs[1]); l(em.outputs[0], mx.inputs[2]); l(mx.outputs[0], out.inputs["Surface"])
    o.data.materials.append(m); o.visible_shadow = False
    return o, em.inputs["Strength"]

def corona(loc, size, facing, color=(0.85, 0.9, 1.0), strength=6.0, seed=3.0, name="corona"):
    """Billboard solar corona: radial streamers (noise on the polar angle) with a steep radial falloff. Returns (plane, strength socket)."""
    bpy.ops.mesh.primitive_plane_add(size=size, location=loc, rotation=facing); p = bpy.context.object; p.name = name
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); l = m.node_tree.links.new
    out = n.new("ShaderNodeOutputMaterial"); em = n.new("ShaderNodeEmission"); tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeAddShader")
    tc = n.new("ShaderNodeTexCoord"); sep = n.new("ShaderNodeSeparateXYZ"); l(tc.outputs["UV"], sep.inputs[0])
    x = _math(m, "SUBTRACT", sep.outputs["X"], 0.5); y = _math(m, "SUBTRACT", sep.outputs["Y"], 0.5)
    r = _math(m, "MULTIPLY", _math(m, "SQRT", _math(m, "ADD", _math(m, "MULTIPLY", x, x), _math(m, "MULTIPLY", y, y))), 2.0)  # 0 centre .. 1 edge
    ang = _math(m, "ARCTAN2", y, x)
    cmb = n.new("ShaderNodeCombineXYZ"); l(_math(m, "MULTIPLY", _math(m, "SINE", ang), 2.2), cmb.inputs["X"]); l(_math(m, "MULTIPLY", _math(m, "COSINE", ang), 2.2), cmb.inputs["Y"])
    l(_math(m, "ADD", _math(m, "MULTIPLY", r, 0.6), seed), cmb.inputs["Z"])
    nz = _n(m, "ShaderNodeTexNoise", Scale=3.0, Detail=6.0, Roughness=0.6); l(cmb.outputs[0], nz.inputs["Vector"])
    streak = _math(m, "POWER", nz.outputs["Fac"], 2.5)
    rr = _math(m, "MAXIMUM", _math(m, "SUBTRACT", r, 0.12), 0.0)          # disc radius ~0.12 of the plane half-size
    fall = _math(m, "POWER", _math(m, "SUBTRACT", 1.0, _math(m, "MINIMUM", _math(m, "DIVIDE", rr, 0.88), 1.0)), 9.0)
    inten = _math(m, "MULTIPLY", fall, _math(m, "ADD", 0.15, _math(m, "MULTIPLY", streak, 3.0)))
    l(inten, em.inputs["Strength"]); em.inputs["Color"].default_value = (*color, 1)
    gain = n.new("ShaderNodeMixShader"); gain.inputs["Fac"].default_value = 1.0
    l(tr.outputs[0], mx.inputs[0]); l(em.outputs[0], mx.inputs[1])
    l(tr.outputs[0], gain.inputs[1]); l(mx.outputs[0], gain.inputs[2]); l(gain.outputs[0], out.inputs["Surface"])
    p.data.materials.append(m); p.visible_shadow = False
    # overall brightness: scale the emission via a multiply node in front of Strength
    k = _n(m, "ShaderNodeValue"); k.outputs[0].default_value = strength
    l(_math(m, "MULTIPLY", inten, k.outputs[0]), em.inputs["Strength"])
    return p, k.outputs[0]

def person(name="Person", height=1.75, color=(0.01, 0.012, 0.018), pose=0.0, sit=False):
    """Featureless standing silhouette (capsule limbs fused by voxel remesh). pose>0 raises the head/arm as if looking up."""
    parts = []
    def cap(a, b, r):
        a = mathutils.Vector(a); b = mathutils.Vector(b); d = b - a
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d.length, location=(a + b) / 2, vertices=16)
        c = bpy.context.object; c.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); parts.append(c)
        for p in (a, b):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=p, segments=16, ring_count=8); parts.append(bpy.context.object)
    s = height / 1.75
    if sit:   # sitting on the ground, knees up, arms around the knees, head lowered
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, 0.08 * s, 0.5 * s), segments=24, ring_count=12); t = bpy.context.object
        t.scale = (0.2 * s, 0.13 * s, 0.3 * s); t.rotation_euler = (math.radians(-22), 0, 0); parts.append(t)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, 0.1 * s, 0.14 * s), segments=24, ring_count=12); hp = bpy.context.object
        hp.scale = (0.18 * s, 0.14 * s, 0.12 * s); parts.append(hp)
        cap((-0.18 * s, -0.02 * s, 0.7 * s), (0.18 * s, -0.02 * s, 0.7 * s), 0.07 * s)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, -0.16 * s, 0.82 * s), segments=24, ring_count=12); hd = bpy.context.object
        hd.scale = (0.095 * s, 0.11 * s, 0.12 * s); parts.append(hd)
        cap((0, -0.06 * s, 0.72 * s), (0, -0.13 * s, 0.78 * s), 0.05 * s)
        for sx in (-1, 1):
            cap((sx * 0.1 * s, 0.05 * s, 0.12 * s), (sx * 0.1 * s, -0.32 * s, 0.55 * s), 0.07 * s)     # thighs up
            cap((sx * 0.1 * s, -0.32 * s, 0.55 * s), (sx * 0.1 * s, -0.42 * s, 0.06 * s), 0.055 * s)  # shins down
            cap((sx * 0.19 * s, -0.02 * s, 0.68 * s), (sx * 0.16 * s, -0.36 * s, 0.5 * s), 0.048 * s)  # arms round knees
            cap((sx * 0.16 * s, -0.36 * s, 0.5 * s), (0.0, -0.42 * s, 0.46 * s), 0.042 * s)
        return _finish_person(parts, name, s, color)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, 0, 1.17 * s), segments=24, ring_count=12); t = bpy.context.object
    t.scale = (0.2 * s, 0.12 * s, 0.3 * s); parts.append(t)                                   # torso
    cap((-0.19 * s, 0, 1.38 * s), (0.19 * s, 0, 1.38 * s), 0.075 * s)                     # shoulders
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, 0, 0.92 * s), segments=24, ring_count=12); hp = bpy.context.object
    hp.scale = (0.18 * s, 0.11 * s, 0.13 * s); parts.append(hp)                              # hips
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, -0.03 * s * pose, 1.63 * s), segments=24, ring_count=12); hd = bpy.context.object
    hd.scale = (0.095 * s, 0.11 * s, 0.12 * s); parts.append(hd)                            # head
    cap((0, 0, 1.42 * s), (0, -0.02 * s * pose, 1.54 * s), 0.05 * s)                       # neck
    for sx in (-1, 1):
        cap((sx * 0.1 * s, 0, 0.9 * s), (sx * 0.12 * s, 0.01 * s, 0.48 * s), 0.07 * s)      # thighs
        cap((sx * 0.12 * s, 0.01 * s, 0.48 * s), (sx * 0.13 * s, 0, 0.06 * s), 0.055 * s)   # shins
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(sx * 0.13 * s, -0.05 * s, 0.035 * s), segments=12, ring_count=6); ft = bpy.context.object
        ft.scale = (0.05 * s, 0.11 * s, 0.035 * s); parts.append(ft)
        if pose > 0 and sx > 0:
            cap((0.21 * s, 0, 1.36 * s), (0.2 * s, -0.16 * s, 1.5 * s), 0.05 * s); cap((0.2 * s, -0.16 * s, 1.5 * s), (0.06 * s, -0.13 * s, 1.66 * s), 0.045 * s)
        else:
            cap((sx * 0.21 * s, 0, 1.36 * s), (sx * 0.25 * s, 0.01 * s, 1.07 * s), 0.05 * s); cap((sx * 0.25 * s, 0.01 * s, 1.07 * s), (sx * 0.24 * s, -0.02 * s, 0.8 * s), 0.043 * s)
    return _finish_person(parts, name, s, color)

def _finish_person(parts, name, s, color):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)   # origin at the feet (world origin)
    rm = o.modifiers.new("fuse", "REMESH"); rm.mode = "VOXEL"; rm.voxel_size = 0.014 * s
    sm = o.modifiers.new("smooth", "LAPLACIANSMOOTH"); sm.lambda_factor = 0.4; sm.iterations = 3
    o.data.materials.append(mat(name + "_m", color, rough=0.8))
    for p in o.data.polygons: p.use_smooth = True
    return o

def relief_map(texdir, name, width=10.0, height_scale=0.35, focus_color=(0.42, 0.27, 0.12), land_color=(0.06, 0.08, 0.07),
               sea=(0.005, 0.015, 0.045), res=520, path=None, path_width=0.035, name_obj="Map"):
    """Displaced relief map from region_textures.py output. Returns (obj, xyz(lon, lat, lift), ctl) where ctl has keyable
    sockets 'reveal' (0..1 path drawn) and 'shadow' (0..1 umbra position along the path) when `path` = ((lon,lat),(lon,lat))."""
    import os, json as _j
    info = _j.load(open(os.path.join(texdir, name + ".json")))
    hgt = width / info["aspect"]
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=res, y_subdivisions=round(res / info["aspect"]), size=1)
    o = bpy.context.object; o.name = name_obj; o.scale = (width, hgt, 1); bpy.ops.object.transform_apply(scale=True)
    himg = bpy.data.images.load(os.path.join(texdir, name + "_height.png")); himg.colorspace_settings.name = "Non-Color"
    tex = bpy.data.textures.new(name + "_h", "IMAGE"); tex.image = himg; tex.extension = "EXTEND"
    d = o.modifiers.new("relief", "DISPLACE"); d.texture = tex; d.texture_coords = "UV"; d.strength = height_scale; d.mid_level = 0.0
    for p in o.data.polygons: p.use_smooth = True
    m = bpy.data.materials.new(name_obj); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links.new; b = N["Principled BSDF"]
    land = _img(m, os.path.join(texdir, name + "_land.png"), True); foc = _img(m, os.path.join(texdir, name + "_focus.png"), True)
    bor = _img(m, os.path.join(texdir, name + "_borders.png"), True); hh = _img(m, os.path.join(texdir, name + "_height.png"), True)
    def mixc(fac, a, bb):
        x = N.new("ShaderNodeMixRGB"); L(fac, x.inputs["Fac"])
        for i, v in ((1, a), (2, bb)):
            if isinstance(v, tuple): x.inputs[i].default_value = (*v, 1)
            else: L(v, x.inputs[i])
        return x.outputs["Color"]
    alt = N.new("ShaderNodeValToRGB"); L(hh.outputs["Color"], alt.inputs[0])
    alt.color_ramp.elements[0].color = (*land_color, 1); alt.color_ramp.elements[1].color = (0.24, 0.24, 0.22, 1); alt.color_ramp.elements[1].position = 0.8
    landc = alt.outputs["Color"]
    focc = mixc(_math(m, "MULTIPLY", hh.outputs["Color"], 1.4), focus_color, (0.62, 0.42, 0.22))
    shal = mixc(_math(m, "POWER", hh.outputs["Color"], 0.3), sea, (0.03, 0.12, 0.2))
    c = mixc(land.outputs["Color"], shal, landc); c = mixc(foc.outputs["Color"], c, focc)
    tcE = N.new("ShaderNodeTexCoord"); sE = N.new("ShaderNodeSeparateXYZ"); L(tcE.outputs["UV"], sE.inputs[0])
    eu = _math(m, "MINIMUM", sE.outputs["X"], _math(m, "SUBTRACT", 1.0, sE.outputs["X"])); ev = _math(m, "MINIMUM", sE.outputs["Y"], _math(m, "SUBTRACT", 1.0, sE.outputs["Y"]))
    edg = _n(m, "ShaderNodeMapRange", **{"From Min": 0.0, "From Max": 0.12}); L(_math(m, "MINIMUM", eu, ev), edg.inputs["Value"])
    c = mixc(edg.outputs[0], (0.004, 0.008, 0.02), c)
    c = mixc(_math(m, "MULTIPLY", bor.outputs["Color"], 0.8), c, (0.9, 0.85, 0.75))
    L(c, b.inputs["Base Color"]); L(mixc(land.outputs["Color"], (0.25, 0.25, 0.25), (0.8, 0.8, 0.8)), b.inputs["Roughness"])
    ctl = {}
    if path:
        lo0, lo1, la0, la1 = info["lon0"], info["lon1"], info["lat0"], info["lat1"]
        uv = lambda lo, la: ((lo - lo0) / (lo1 - lo0), (la - la0) / (la1 - la0))
        A = uv(*path[0]); B = uv(*path[1])
        tc = N.new("ShaderNodeTexCoord"); sc = N.new("ShaderNodeVectorMath"); sc.operation = "MULTIPLY"; sc.inputs[1].default_value = (info["aspect"], 1, 0)
        L(tc.outputs["UV"], sc.inputs[0])
        Av = (A[0] * info["aspect"], A[1], 0); Bv = (B[0] * info["aspect"], B[1], 0)
        ab = mathutils.Vector(Bv) - mathutils.Vector(Av)
        pa = N.new("ShaderNodeVectorMath"); pa.operation = "SUBTRACT"; pa.inputs[1].default_value = Av; L(sc.outputs[0], pa.inputs[0])
        dt = N.new("ShaderNodeVectorMath"); dt.operation = "DOT_PRODUCT"; dt.inputs[1].default_value = tuple(ab / ab.length_squared); L(pa.outputs[0], dt.inputs[0])
        t = dt.outputs["Value"]
        tcl = _math(m, "MINIMUM", _math(m, "MAXIMUM", t, 0.0), 1.0)
        proj = N.new("ShaderNodeVectorMath"); proj.operation = "SCALE"; proj.inputs[0].default_value = tuple(ab); L(tcl, proj.inputs["Scale"])
        diff = N.new("ShaderNodeVectorMath"); diff.operation = "SUBTRACT"; L(pa.outputs[0], diff.inputs[0]); L(proj.outputs[0], diff.inputs[1])
        ln = N.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"; L(diff.outputs[0], ln.inputs[0]); dist = ln.outputs["Value"]
        rev = _n(m, "ShaderNodeValue"); rev.outputs[0].default_value = 0.0; ctl["reveal"] = rev.outputs[0]
        shw = _n(m, "ShaderNodeValue"); shw.outputs[0].default_value = -1.0; ctl["shadow"] = shw.outputs[0]
        shown = _math(m, "LESS_THAN", t, rev.outputs[0])
        def rng(val, a, bb):
            nd = _n(m, "ShaderNodeMapRange", **{"From Min": a, "From Max": bb}); L(val, nd.inputs["Value"]); return nd.outputs[0]
        band = _math(m, "MULTIPLY", rng(dist, path_width, path_width * 0.7), shown)
        edge = _math(m, "SUBTRACT", band, _math(m, "MULTIPLY", rng(dist, path_width * 0.82, path_width * 0.7), shown))
        centre = _math(m, "MULTIPLY", rng(dist, 0.004, 0.0015), shown)
        # umbra: soft dark ellipse moving along the path
        um = _math(m, "MULTIPLY", rng(_math(m, "ABSOLUTE", _math(m, "SUBTRACT", t, shw.outputs[0])), 0.09, 0.0), rng(dist, path_width * 1.6, 0.0))
        dark = N.new("ShaderNodeMixRGB"); dark.blend_type = "MULTIPLY"; L(_math(m, "MULTIPLY", um, 0.92), dark.inputs["Fac"]); L(c, dark.inputs["Color1"]); dark.inputs["Color2"].default_value = (0.02, 0.02, 0.05, 1)
        tint = mixc(_math(m, "MULTIPLY", band, 0.6), dark.outputs["Color"], (0.05, 0.04, 0.1))
        L(tint, b.inputs["Base Color"])
        glow = _math(m, "ADD", _math(m, "MULTIPLY", edge, 0.9), _math(m, "MULTIPLY", centre, 1.6))
        b.inputs["Emission Color"].default_value = (1.0, 0.5, 0.1, 1); L(glow, b.inputs["Emission Strength"])
    o.data.materials.append(m)
    bpy.ops.mesh.primitive_plane_add(size=width * 12, location=(0, 0, -0.002)); seaP = bpy.context.object; seaP.name = name_obj + "_sea"
    seaP.data.materials.append(mat(name_obj + "_seam", (0.004, 0.008, 0.02), rough=0.35))
    import array
    W, H = himg.size; buf = array.array("f", [0.0]) * (W * H * 4); himg.pixels.foreach_get(buf)
    def xyz(lon, lat, lift=0.0):
        u = (lon - info["lon0"]) / (info["lon1"] - info["lon0"]); v = (lat - info["lat0"]) / (info["lat1"] - info["lat0"])
        i = min(W - 1, max(0, int(u * (W - 1)))); j = min(H - 1, max(0, int(v * (H - 1))))
        return mathutils.Vector(((u - 0.5) * width, (v - 0.5) * hgt, buf[(j * W + i) * 4] * height_scale + lift))
    return o, xyz, ctl

def text_obj(body, size=1.0, color=(0.1, 0.1, 0.12), font=None, extrude=0.0, align="CENTER", name="txt"):
    import os
    cu = bpy.data.curves.new(name, "FONT"); cu.body = body; cu.size = size; cu.align_x = align; cu.align_y = "CENTER"; cu.extrude = extrude
    for f in [font, "C:/Windows/Fonts/ariblk.ttf", "C:/Windows/Fonts/arialbd.ttf", "/System/Library/Fonts/Supplemental/Arial Black.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]:
        if f and os.path.exists(f): cu.font = bpy.data.fonts.load(f, check_existing=True); break
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); o.data.materials.append(mat(name + "_m", color, rough=0.5))
    return o

def calendar_page(lines, header=(0.62, 0.04, 0.03), name="page", w=1.6, h=1.8):
    """One tear-off page facing -Y, hinged at its top edge (rotate root about X to flip). lines = [(text, size, z, color)]."""
    root = _empty(name, (0, 0, h / 2))
    bpy.ops.mesh.primitive_cube_add(size=1); pg = _add(bpy.context.object, root, mat(name + "_paper", (0.92, 0.9, 0.85), rough=0.7)); pg.scale = (w, 0.012, h); pg.location = (0, 0, -h / 2)
    bpy.ops.mesh.primitive_cube_add(size=1); hd = _add(bpy.context.object, root, mat(name + "_hdr", header, rough=0.5)); hd.scale = (w, 0.014, h * 0.22); hd.location = (0, -0.001, -h * 0.11)
    for txt, size, z, col in lines:
        t = text_obj(txt, size, col, name=name + "_t"); t.parent = root; t.rotation_euler = (math.pi / 2, 0, 0); t.location = (0, -0.012, -z)
    return root


# ------------------------------------------------------------------ v1.1 builders: golden-hour world, desert, plants, props
def golden_world(top=(0.05, 0.07, 0.12), mid=(0.55, 0.28, 0.12), horizon=(1.0, 0.62, 0.3), strength=1.0, sun_dir=(0, 1, 0.08), sun_size=0.04, sun_strength=30.0):
    """Sunset sky (world): gradient by elevation + a soft sun disk in `sun_dir`. Ambient comes from the sky itself."""
    w = bpy.context.scene.world or bpy.data.worlds.new("World"); bpy.context.scene.world = w; w.use_nodes = True
    n = w.node_tree.nodes; n.clear(); l = w.node_tree.links.new
    out = n.new("ShaderNodeOutputWorld"); bg = n.new("ShaderNodeBackground"); bg.name = "Background"; tc = n.new("ShaderNodeTexCoord")
    nrm = n.new("ShaderNodeVectorMath"); nrm.operation = "NORMALIZE"; l(tc.outputs["Generated"], nrm.inputs[0])
    sep = n.new("ShaderNodeSeparateXYZ"); l(nrm.outputs[0], sep.inputs[0])
    ramp = n.new("ShaderNodeValToRGB"); el = ramp.color_ramp.elements
    el[0].position = 0.0; el[0].color = (*horizon, 1); el[1].position = 0.55; el[1].color = (*top, 1)
    e2 = el.new(0.12); e2.color = (*mid, 1)
    mr = n.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = -0.02; mr.inputs["From Max"].default_value = 0.6; l(sep.outputs["Z"], mr.inputs["Value"])
    l(mr.outputs[0], ramp.inputs[0])
    d = mathutils.Vector(sun_dir).normalized()
    dot = n.new("ShaderNodeVectorMath"); dot.operation = "DOT_PRODUCT"; dot.inputs[1].default_value = tuple(d); l(nrm.outputs[0], dot.inputs[0])
    def wm(op, a, b):
        x = n.new("ShaderNodeMath"); x.operation = op
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: l(v, x.inputs[i])
        return x.outputs[0]
    disk = wm("GREATER_THAN", dot.outputs["Value"], math.cos(sun_size))
    halo = wm("POWER", wm("MAXIMUM", dot.outputs["Value"], 0.0), 400.0)
    glow = wm("ADD", wm("MULTIPLY", disk, sun_strength), wm("MULTIPLY", halo, 1.5))
    sunc = n.new("ShaderNodeMixRGB"); sunc.blend_type = "ADD"; sunc.inputs["Fac"].default_value = 1.0
    l(ramp.outputs["Color"], sunc.inputs["Color1"])
    sc = n.new("ShaderNodeMixRGB"); sc.inputs["Color1"].default_value = (0, 0, 0, 1); sc.inputs["Color2"].default_value = (1.0, 0.8, 0.5, 1); l(wm("MINIMUM", glow, 1.0), sc.inputs["Fac"])
    scale = n.new("ShaderNodeVectorMath"); scale.operation = "SCALE"; l(sc.outputs["Color"], scale.inputs[0]); l(wm("MAXIMUM", glow, 1.0), scale.inputs["Scale"])
    l(scale.outputs[0], sunc.inputs["Color2"])
    l(sunc.outputs["Color"], bg.inputs["Color"]); bg.inputs["Strength"].default_value = strength; l(bg.outputs[0], out.inputs["Surface"])
    return bg

def haze(loc, size, color=(1.0, 0.65, 0.35), strength=0.25, facing=(math.pi / 2, 0, 0), name="haze"):
    """Horizontal band of glowing haze (billboard) to separate depth layers."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=facing); p = bpy.context.object; p.name = name; p.scale = (size[0], size[1], 1)
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); l = m.node_tree.links.new
    out = n.new("ShaderNodeOutputMaterial"); em = n.new("ShaderNodeEmission"); tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeMixShader")
    tc = n.new("ShaderNodeTexCoord"); sep = n.new("ShaderNodeSeparateXYZ"); l(tc.outputs["UV"], sep.inputs[0])
    v = _math(m, "MULTIPLY", _math(m, "SINE", _math(m, "MULTIPLY", sep.outputs["Y"], math.pi)), _math(m, "SINE", _math(m, "MULTIPLY", sep.outputs["X"], math.pi)))
    em.inputs["Color"].default_value = (*color, 1); em.inputs["Strength"].default_value = strength
    l(_math(m, "POWER", v, 2.0), mx.inputs["Fac"]); l(tr.outputs[0], mx.inputs[1]); l(em.outputs[0], mx.inputs[2]); l(mx.outputs[0], out.inputs["Surface"])
    p.data.materials.append(m); p.visible_shadow = False
    return p

def sand_material(name="sand", color=(0.72, 0.42, 0.2)):
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links.new; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); wv = _n(m, "ShaderNodeTexWave", Scale=2.4, Distortion=9.0, **{"Detail Scale": 1.5}); L(tc.outputs["Object"], wv.inputs["Vector"])
    nz = _n(m, "ShaderNodeTexNoise", Scale=0.15, Detail=4.0); L(tc.outputs["Object"], nz.inputs["Vector"])
    col = N.new("ShaderNodeMixRGB"); L(nz.outputs["Fac"], col.inputs["Fac"]); col.inputs["Color1"].default_value = (*color, 1); col.inputs["Color2"].default_value = (color[0] * 0.75, color[1] * 0.7, color[2] * 0.65, 1)
    L(col.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.85
    bump = _n(m, "ShaderNodeBump", Strength=0.1, Distance=0.03); L(wv.outputs["Fac"], bump.inputs["Height"]); L(bump.outputs["Normal"], b.inputs["Normal"])
    if "Sheen Weight" in b.inputs: b.inputs["Sheen Weight"].default_value = 0.4; b.inputs["Sheen Tint"].default_value = (1.0, 0.8, 0.6, 1)
    return m

def dunes(size=400, height=6.0, scale=30.0, res=320, flat_r=8.0, flat_c=(0, 0), color=(0.72, 0.42, 0.2), name="dunes"):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=res, y_subdivisions=res, size=size); g = bpy.context.object; g.name = name
    tx = bpy.data.textures.new(name, "CLOUDS"); tx.noise_scale = scale; tx.noise_depth = 2; tx.noise_basis = "ORIGINAL_PERLIN"
    d = g.modifiers.new("dunes", "DISPLACE"); d.texture = tx; d.strength = height; d.mid_level = 0.5; d.texture_coords = "GLOBAL"
    vg = g.vertex_groups.new(name="far")
    for v in g.data.vertices:
        r = math.hypot(v.co.x - flat_c[0], v.co.y - flat_c[1]); x = max(0.0, min(1.0, (r - flat_r) / (flat_r * 3))); vg.add([v.index], x * x * (3 - 2 * x), "REPLACE")
    d.vertex_group = "far"
    g.data.materials.append(sand_material(name + "_m", color))
    for p in g.data.polygons: p.use_smooth = True
    return g

def _curve(points, bevel, name, mat_=None, taper=None):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = bevel; cu.bevel_resolution = 4; cu.use_fill_caps = True
    sp = cu.splines.new("NURBS"); sp.points.add(len(points) - 1)
    for i, p in enumerate(points): sp.points[i].co = (*p, 1)
    sp.order_u = min(4, len(points)); sp.use_endpoint_u = True; sp.resolution_u = 12; cu.resolution_u = 12
    if taper:
        for i, p in enumerate(sp.points): p.radius = taper(i / (len(points) - 1))
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
    if mat_: cu.materials.append(mat_)
    return o

def frond(length=3.2, droop=0.9, leaflets=34, leaf_len=0.75, leaf_w=0.05, color=(0.16, 0.24, 0.08), name="frond"):
    """Feather palm frond along +X from the origin, drooping in -Z. Single mesh (rib + leaflets)."""
    import bmesh
    bm = bmesh.new(); pts = []
    for i in range(41):
        t = i / 40; x = length * t; z = 0.35 * length * t - droop * length * t * t
        pts.append(mathutils.Vector((x, 0, z)))
    def tangent(i): return (pts[min(40, i + 1)] - pts[max(0, i - 1)]).normalized()
    # rib as a thin quad strip (top/bottom) for shading
    for i in range(40):
        a, b_ = pts[i], pts[i + 1]; w0 = 0.04 * (1 - i / 40) + 0.006; w1 = 0.04 * (1 - (i + 1) / 40) + 0.006
        vs = [bm.verts.new(a + mathutils.Vector((0, -w0, 0))), bm.verts.new(b_ + mathutils.Vector((0, -w1, 0))), bm.verts.new(b_ + mathutils.Vector((0, w1, 0))), bm.verts.new(a + mathutils.Vector((0, w0, 0)))]
        bm.faces.new(vs)
    for k in range(leaflets):
        t = 0.12 + 0.86 * k / leaflets; i = int(t * 40); base = pts[i]; tg = tangent(i)
        ln = leaf_len * (math.sin(math.pi * min(1.0, t * 1.05)) * 0.75 + 0.25)
        for side in (-1, 1):
            out = mathutils.Vector((tg.x * 0.55, side * 1.0, -0.35)).normalized()
            tip = base + out * ln + mathutils.Vector((0, 0, -0.15 * ln))
            nrm = tg.cross(out).normalized() * leaf_w
            mid = base + out * ln * 0.5 + mathutils.Vector((0, 0, -0.03 * ln))
            v = [bm.verts.new(base), bm.verts.new(mid + nrm), bm.verts.new(tip), bm.verts.new(mid - nrm)]
            bm.faces.new(v)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    m = bpy.data.materials.get("palm_leaf") or mat("palm_leaf", color, rough=0.55)
    if "Subsurface Weight" in m.node_tree.nodes["Principled BSDF"].inputs: m.node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = 0.0
    m.use_backface_culling = False; o.data.materials.append(m)
    sol = o.modifiers.new("thick", "SOLIDIFY"); sol.thickness = 0.008
    return o

def date_palm(height=7.0, lean=0.12, fronds=18, name="Palm", seed=2):
    """Date palm: ringed, slightly curved trunk + crown of drooping feather fronds. Origin at the trunk base. Returns root."""
    import random
    rnd = random.Random(seed); root = _empty(name)
    tm = bpy.data.materials.new(name + "_trunk"); tm.use_nodes = True; N = tm.node_tree.nodes; L = tm.node_tree.links.new; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); wv = _n(tm, "ShaderNodeTexWave", Scale=6.0, Distortion=2.0); wv.bands_direction = "Z"; L(tc.outputs["Object"], wv.inputs["Vector"])
    col = N.new("ShaderNodeValToRGB"); col.color_ramp.elements[0].color = (0.12, 0.08, 0.05, 1); col.color_ramp.elements[1].color = (0.38, 0.27, 0.17, 1); L(wv.outputs["Fac"], col.inputs[0])
    L(col.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.9
    bump = _n(tm, "ShaderNodeBump", Strength=0.8, Distance=0.05); L(wv.outputs["Fac"], bump.inputs["Height"]); L(bump.outputs["Normal"], b.inputs["Normal"])
    pts = [(lean * height * (i / 20) ** 2, 0, height * i / 20) for i in range(21)]
    tr = _curve(pts, 0.2, name + "_trunk", tm, taper=lambda t: 1.25 - 0.35 * t); tr.parent = root
    top = mathutils.Vector(pts[-1])
    for k in range(fronds):
        f = frond(length=2.6 + 1.0 * rnd.random(), droop=0.55 + 0.6 * rnd.random(), name=f"{name}_f{k}")
        f.parent = root; f.location = top
        f.rotation_euler = (0, -math.radians(rnd.uniform(-25, 35)), 2 * math.pi * k / fronds + rnd.uniform(-0.15, 0.15))
    for k in range(6):  # dead hanging fronds / fruit cluster hint
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.22, location=top + mathutils.Vector((0.25 * math.cos(k), 0.25 * math.sin(k), -0.35))); s = bpy.context.object
        s.scale = (1, 1, 1.6); s.parent = root; s.data.materials.append(mat(name + "_dates", (0.45, 0.2, 0.05), rough=0.5))
    return root

def sprout(height=0.5, leaves=2, color=(0.25, 0.55, 0.12), name="Sprout"):
    """Seedling: stem curve + blade leaves. Returns (root, stem) — key stem.data.bevel_factor_end 0->1 and root scale to grow."""
    root = _empty(name)
    gm = mat(name + "_m", color, rough=0.45)
    if "Subsurface Weight" in gm.node_tree.nodes["Principled BSDF"].inputs:
        gm.node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = 0.3
    pts = [(0.02 * math.sin(i / 3), 0, height * i / 12) for i in range(13)]
    st = _curve(pts, 0.018 * height / 0.5, name + "_stem", gm, taper=lambda t: 1.0 - 0.5 * t); st.parent = root
    st.data.bevel_factor_mapping_end = "SPLINE"
    for k in range(leaves):
        a = k * math.pi + 0.3
        lp = [(0, 0, height * 0.95)] + [(math.cos(a) * height * 0.5 * t, math.sin(a) * height * 0.5 * t, height * (0.95 + 0.25 * t - 0.45 * t * t)) for t in (0.25, 0.5, 0.75, 1.0)]
        lf = _curve(lp, 0.05 * height / 0.5, f"{name}_leaf{k}", gm, taper=lambda t: math.sin(math.pi * min(t * 1.1, 1.0)) + 0.05); lf.parent = root
        lf.data.bevel_mode = "ROUND"; lf.scale = (1, 1, 1)
        lf.data.extrude = 0.0
    return root, st

def mesa(radius=6.0, height=2.2, color=(0.62, 0.38, 0.2), name="Mesa", squash=0.45, res=220, seed=0.0):
    """Flat-topped rock plateau (height field): flat eroded top, steep cliffs, talus skirt. Origin at its base centre."""
    import bmesh
    from mathutils import noise
    size = radius * 3.2
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=res, y_subdivisions=res, size=size); o = bpy.context.object; o.name = name
    me = o.data
    for v in me.vertices:
        x, y = v.co.x, v.co.y
        q = mathutils.Vector((x / radius, y / (radius * squash), seed))
        r = math.hypot(x / radius, y / (radius * squash)) + 0.18 * noise.noise(q * 2.2) + 0.06 * noise.noise(q * 7.0)
        cliff = 1.0 / (1.0 + math.exp((r - 1.0) * 22.0))                   # steep wall at r = 1
        skirt = max(0.0, 1.0 - (r - 1.0) / 0.6) ** 2 * 0.22 if r > 1.0 else 0.22
        top = 0.04 * noise.noise(q * 5.0) + 0.02 * noise.noise(q * 17.0)
        v.co.z = height * (max(cliff, skirt * (1 - cliff) + cliff) + top * cliff)
    for p in me.polygons: p.use_smooth = True
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links.new; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); wv = _n(m, "ShaderNodeTexWave", Scale=1.2 / max(height, 0.5), Distortion=5.0); wv.bands_direction = "Z"; L(tc.outputs["Object"], wv.inputs["Vector"])
    geo = N.new("ShaderNodeNewGeometry"); sx = N.new("ShaderNodeSeparateXYZ"); L(geo.outputs["Normal"], sx.inputs[0])
    flat = _n(m, "ShaderNodeMapRange", **{"From Min": 0.75, "From Max": 0.95}); L(sx.outputs["Z"], flat.inputs["Value"])
    col = N.new("ShaderNodeMixRGB"); L(wv.outputs["Fac"], col.inputs["Fac"]); col.inputs["Color1"].default_value = (*color, 1); col.inputs["Color2"].default_value = (color[0] * 0.62, color[1] * 0.58, color[2] * 0.55, 1)
    col2 = N.new("ShaderNodeMixRGB"); L(flat.outputs[0], col2.inputs["Fac"]); L(col.outputs["Color"], col2.inputs["Color1"]); col2.inputs["Color2"].default_value = (color[0] * 1.08, color[1] * 1.0, color[2] * 0.85, 1)
    L(col2.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.92
    bump = _n(m, "ShaderNodeBump", Strength=0.7, Distance=0.1); L(wv.outputs["Fac"], bump.inputs["Height"]); L(bump.outputs["Normal"], b.inputs["Normal"])
    o.data.materials.append(m)
    return o

def wood_material(name="wood", c0=(0.09, 0.045, 0.02), c1=(0.3, 0.16, 0.07), scale=(1.0, 12.0, 1.0)):
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links.new; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = scale
    nz = _n(m, "ShaderNodeTexNoise", Scale=6.0, Detail=8.0, Distortion=1.5)
    ramp = N.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].color = (*c0, 1); ramp.color_ramp.elements[1].color = (*c1, 1)
    L(tc.outputs["Object"], mp.inputs["Vector"]); L(mp.outputs["Vector"], nz.inputs["Vector"]); L(nz.outputs["Fac"], ramp.inputs[0]); L(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.5
    bump = _n(m, "ShaderNodeBump", Strength=0.2, Distance=0.02); L(nz.outputs["Fac"], bump.inputs["Height"]); L(bump.outputs["Normal"], b.inputs["Normal"])
    return m

def cabinet(name="Cabinet", w=2.2, h=1.4, d=1.2, wood=None):
    """Wooden chest of drawers (front faces -Y) with one open-able middle drawer. Returns (root, drawer_root, inside_point)."""
    root = _empty(name); wm = wood or wood_material(name + "_wood")
    def box(sx, sy, sz, loc, parent, m_=wm):
        o = rounded_box(sx, sy, sz, 0.015, 0.01, name + "_b"); o.location = loc; o.parent = parent; o.data.materials.append(m_); return o
    t = 0.05
    box(w, d, t, (0, 0, h), root); box(w, d, t, (0, 0, 0.05), root); box(t, d, h, (-w / 2, 0, h / 2), root); box(t, d, h, (w / 2, 0, h / 2), root); box(w, t, h, (0, d / 2, h / 2), root)
    dh = (h - 0.1) / 3
    brass = mat(name + "_brass", (0.85, 0.6, 0.25), rough=0.3, metal=1.0)
    drawers = []
    for k in range(3):
        z = 0.08 + dh * (k + 0.5)
        dr = _empty(f"{name}_drawer{k}", (0, 0, z)); dr.parent = root
        box(w - 0.12, t, dh - 0.04, (0, -d / 2 + t / 2, 0), dr)                       # front
        box(w - 0.2, d - 0.1, t * 0.6, (0, 0, -dh / 2 + 0.06), dr)                    # floor
        box(t * 0.6, d - 0.1, dh * 0.6, (-(w - 0.2) / 2, 0, -dh / 2 + 0.06 + dh * 0.3), dr); box(t * 0.6, d - 0.1, dh * 0.6, ((w - 0.2) / 2, 0, -dh / 2 + 0.06 + dh * 0.3), dr)
        box(w - 0.2, t * 0.6, dh * 0.6, (0, -d / 2 + t + 0.01, -dh / 2 + 0.06 + dh * 0.3), dr)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.08, minor_radius=0.014, location=(0, -d / 2 - 0.04, 0.0), rotation=(math.pi / 2, 0, 0)); hd = _add(bpy.context.object, dr, brass)
        drawers.append(dr)
    mid = drawers[1]
    return root, mid, mathutils.Vector((0, 0, -dh / 2 + 0.06 + t * 0.3))

def pot(radius=0.35, height=0.45, color=(0.55, 0.25, 0.12), name="Pot"):
    """Terracotta pot with soil. Origin at the base; soil surface at z = height*0.9."""
    root = _empty(name)
    bpy.ops.mesh.primitive_cone_add(radius1=radius * 0.75, radius2=radius, depth=height, vertices=64, location=(0, 0, height / 2), end_fill_type="NOTHING")
    o = _add(bpy.context.object, root, mat(name + "_clay", color, rough=0.7)); sol = o.modifiers.new("th", "SOLIDIFY"); sol.thickness = 0.03
    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_torus_add(major_radius=radius * 1.02, minor_radius=0.03, location=(0, 0, height)); _add(bpy.context.object, root, mat(name + "_rim", color, rough=0.65))
    bpy.ops.mesh.primitive_cylinder_add(radius=radius * 0.97, depth=0.02, vertices=64, location=(0, 0, height * 0.9)); s = _add(bpy.context.object, root)
    sm = bpy.data.materials.new(name + "_soil"); sm.use_nodes = True; sb = sm.node_tree.nodes["Principled BSDF"]
    nz = sm.node_tree.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 60.0; nz.inputs["Detail"].default_value = 8.0
    rp = sm.node_tree.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].color = (0.03, 0.018, 0.01, 1); rp.color_ramp.elements[1].color = (0.12, 0.07, 0.04, 1)
    sm.node_tree.links.new(nz.outputs["Fac"], rp.inputs[0]); sm.node_tree.links.new(rp.outputs["Color"], sb.inputs["Base Color"]); sb.inputs["Roughness"].default_value = 1.0
    bp = sm.node_tree.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.6; sm.node_tree.links.new(nz.outputs["Fac"], bp.inputs["Height"]); sm.node_tree.links.new(bp.outputs["Normal"], sb.inputs["Normal"])
    s.data.materials.append(sm)
    return root

def dust(n=80, box=((-2, 2), (-1, 1), (0, 3)), color=(1.0, 0.8, 0.45), strength=3.0, size=0.012, seed=1, name="dust", lit=False):
    """Floating motes (pollen, dust). lit=True: non-emissive specks that only show inside light beams. Animate with drift_keys."""
    import random
    rnd = random.Random(seed); out = []
    m = mat(name, color, rough=0.3) if lit else emissive(name, color, strength)
    bpy.ops.mesh.primitive_ico_sphere_add(radius=size, subdivisions=1); src = bpy.context.object; src.data.materials.append(m); src.visible_shadow = False
    for i in range(n):
        o = src.copy(); bpy.context.collection.objects.link(o)
        o.location = (rnd.uniform(*box[0]), rnd.uniform(*box[1]), rnd.uniform(*box[2])); o.scale = (rnd.uniform(0.5, 1.6),) * 3; out.append(o)
    bpy.data.objects.remove(src, do_unlink=True)
    return out

def drift_keys(objs, frames, fps=30, speed=0.12, seed=3, step=6):
    import random
    rnd = random.Random(seed)
    for o in objs:
        p0 = o.location.copy(); ph = rnd.random() * 6.28; v = mathutils.Vector((rnd.uniform(-1, 1), rnd.uniform(-0.5, 0.5), rnd.uniform(0.2, 1))).normalized() * speed
        for fr in range(1, frames + 2, step):
            t = (fr - 1) / fps; o.location = p0 + v * t + mathutils.Vector((0.05 * math.sin(t * 1.7 + ph), 0.05 * math.cos(t * 1.3 + ph), 0)); o.keyframe_insert("location", frame=fr)


# ------------------------------------------------------------------ v1.1 builders: psychology / parable props
def blob(name, centers, radius=1.0, voxel=0.08, smooth=6, disp=0.25, scale=1.2, material=None):
    """Organic fused shape from spheres (clouds, foliage). centers = [(x, y, z, r)]."""
    parts = []
    for (x, y, z, r) in centers:
        bpy.ops.mesh.primitive_ico_sphere_add(radius=r * radius, location=(x, y, z), subdivisions=3); parts.append(bpy.context.object)
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name
    rm = o.modifiers.new("fuse", "REMESH"); rm.mode = "VOXEL"; rm.voxel_size = voxel
    tx = bpy.data.textures.new(name + "_t", "CLOUDS"); tx.noise_scale = scale; tx.noise_depth = 3
    d = o.modifiers.new("puff", "DISPLACE"); d.texture = tx; d.strength = disp; d.mid_level = 0.5
    sm = o.modifiers.new("smooth", "LAPLACIANSMOOTH"); sm.lambda_factor = 0.6; sm.iterations = smooth
    if material: o.data.materials.append(material)
    for p in o.data.polygons: p.use_smooth = True
    return o

def storm_cloud(name="Storm", size=1.0, color=(0.16, 0.16, 0.22), flash=(0.6, 0.5, 1.0), seed=0, inner=0.25):
    """Billowy storm cumulus: grey puffs, darker underside, silver fresnel edge, faint inner glow + lightning.
    Returns (cloud, flash_strength_socket). Give it a fill light (light_only) when it is backlit."""
    import random
    rnd = random.Random(seed)
    cs = [(rnd.uniform(-1.5, 1.5) * size, rnd.uniform(-0.45, 0.45) * size, 0.0, rnd.uniform(0.45, 0.7) * size) for _ in range(8)]
    cs += [(rnd.uniform(-1.0, 1.0) * size, rnd.uniform(-0.3, 0.3) * size, rnd.uniform(0.35, 0.75) * size, rnd.uniform(0.4, 0.62) * size) for _ in range(6)]
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links.new; b = N["Principled BSDF"]
    b.inputs["Roughness"].default_value = 1.0
    if "Sheen Weight" in b.inputs: b.inputs["Sheen Weight"].default_value = 0.3; b.inputs["Sheen Tint"].default_value = (0.8, 0.82, 1.0, 1)
    if "Subsurface Weight" in b.inputs: b.inputs["Subsurface Weight"].default_value = 0.3; b.inputs["Subsurface Radius"].default_value = (0.4, 0.4, 0.5)
    tc = N.new("ShaderNodeTexCoord"); sep = N.new("ShaderNodeSeparateXYZ"); L(tc.outputs["Object"], sep.inputs[0])
    under = _n(m, "ShaderNodeMapRange", **{"From Min": -0.4 * size, "From Max": 0.6 * size}); L(sep.outputs["Z"], under.inputs["Value"])
    mix = N.new("ShaderNodeMixRGB"); L(under.outputs[0], mix.inputs["Fac"])
    mix.inputs["Color1"].default_value = (color[0] * 0.15, color[1] * 0.15, color[2] * 0.2, 1); mix.inputs["Color2"].default_value = (*color, 1)
    nz = _n(m, "ShaderNodeTexNoise", Scale=2.5 / size, Detail=6.0); L(tc.outputs["Object"], nz.inputs["Vector"])
    ov = N.new("ShaderNodeMixRGB"); ov.blend_type = "OVERLAY"; ov.inputs["Fac"].default_value = 0.5; L(mix.outputs["Color"], ov.inputs["Color1"]); L(nz.outputs["Color"], ov.inputs["Color2"])
    L(ov.outputs["Color"], b.inputs["Base Color"])
    bump = _n(m, "ShaderNodeBump", Strength=0.35, Distance=0.05 * size); L(nz.outputs["Fac"], bump.inputs["Height"]); L(bump.outputs["Normal"], b.inputs["Normal"])
    lw = N.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = 0.35
    em_k = _n(m, "ShaderNodeValue"); em_k.outputs[0].default_value = 0.0
    glow = _math(m, "ADD", _math(m, "MULTIPLY", lw.outputs["Facing"], inner), _math(m, "MULTIPLY", _math(m, "POWER", nz.outputs["Fac"], 3.0), em_k.outputs[0]))
    L(glow, b.inputs["Emission Strength"]); b.inputs["Emission Color"].default_value = (*flash, 1)
    o = blob(name, cs, voxel=0.04 * size, disp=0.22 * size, scale=0.45 * size, smooth=8, material=m)
    o.scale = (1.0, 0.8, 0.75); bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(scale=True)
    return o, em_k.outputs[0]

def tree(name="Tree", height=3.2, canopy=(0.04, 0.07, 0.03), seed=4):
    import random
    rnd = random.Random(seed); root = _empty(name)
    bark = mat(name + "_bark", (0.06, 0.04, 0.03), rough=0.9)
    tr = _curve([(0, 0, 0), (0.1, 0, height * 0.35), (-0.05, 0, height * 0.7), (0.15, 0, height)], 0.09 * height / 3, name + "_trunk", bark, taper=lambda t: 1.3 - 0.7 * t); tr.parent = root
    cs = [(rnd.uniform(-1, 1) * height * 0.32, rnd.uniform(-1, 1) * height * 0.22, height * (0.95 + rnd.uniform(-0.12, 0.25)), height * rnd.uniform(0.2, 0.3)) for _ in range(9)]
    c = blob(name + "_canopy", cs, voxel=0.04 * height / 3, disp=0.3 * height / 3, scale=0.35 * height / 3, material=mat(name + "_leaves", canopy, rough=0.8)); c.parent = root
    return root

def brain(name="Brain", size=1.0, color=(0.82, 0.55, 0.5), glow=(1.0, 0.7, 0.3)):
    """Stylised brain: two folded hemispheres. Returns (root, glow_strength_socket, material)."""
    root = _empty(name)
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links.new; b = N["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = 0.45
    if "Subsurface Weight" in b.inputs: b.inputs["Subsurface Weight"].default_value = 0.25; b.inputs["Subsurface Radius"].default_value = (0.3, 0.1, 0.08)
    k = _n(m, "ShaderNodeValue"); k.outputs[0].default_value = 0.0
    b.inputs["Emission Color"].default_value = (*glow, 1); L(k.outputs[0], b.inputs["Emission Strength"])
    tcb = N.new("ShaderNodeTexCoord"); wv = _n(m, "ShaderNodeTexWave", Scale=1.6 / size, Distortion=9.0, Detail=2.0, **{"Detail Scale": 1.0})
    L(tcb.outputs["Object"], wv.inputs["Vector"]); folds = _n(m, "ShaderNodeMapRange", **{"From Min": 0.25, "From Max": 0.75}); L(wv.outputs["Fac"], folds.inputs["Value"])
    bump = _n(m, "ShaderNodeBump", Strength=0.9, Distance=0.03 * size); L(folds.outputs[0], bump.inputs["Height"]); L(bump.outputs["Normal"], b.inputs["Normal"])
    dk = N.new("ShaderNodeMixRGB"); dk.blend_type = "MULTIPLY"; L(_math(m, "SUBTRACT", 1.0, folds.outputs[0]), dk.inputs["Fac"]); dk.inputs["Color1"].default_value = (*color, 1)
    dk.inputs["Color2"].default_value = (0.7, 0.45, 0.45, 1); L(dk.outputs["Color"], b.inputs["Base Color"])
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=96, ring_count=48, location=(sx * 0.52 * size, 0, 0)); h = bpy.context.object; h.parent = root
        h.scale = (0.5 * size, 1.2 * size, 0.85 * size); bpy.ops.object.transform_apply(scale=True)
        tx = bpy.data.textures.new(name + "_gyri", "MARBLE"); tx.marble_type = "SHARPER"; tx.noise_scale = 0.09 * size; tx.turbulence = 14.0; tx.noise_depth = 4; tx.noise_basis_2 = "SIN"
        d = h.modifiers.new("gyri", "DISPLACE"); d.texture = tx; d.strength = 0.08 * size; d.mid_level = 0.5
        sub = h.modifiers.new("sub", "SUBSURF"); sub.levels = 1; sub.render_levels = 2
        h.data.materials.append(m)
        for p in h.data.polygons: p.use_smooth = True
    return root, k.outputs[0], m

def ghost_material(name="ghost", color=(0.55, 0.35, 1.0), body=(0.02, 0.01, 0.05)):
    """Dark translucent body with a glowing fresnel rim. Returns (material, fade_socket 0..1)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); l = m.node_tree.links.new
    out = n.new("ShaderNodeOutputMaterial"); dif = n.new("ShaderNodeBsdfPrincipled"); dif.inputs["Base Color"].default_value = (*body, 1); dif.inputs["Roughness"].default_value = 0.7
    em = n.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (*color, 1); em.inputs["Strength"].default_value = 3.0
    lw = n.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = 0.35
    rim = n.new("ShaderNodeMixShader"); l(lw.outputs["Facing"], rim.inputs["Fac"]); l(dif.outputs[0], rim.inputs[1]); l(em.outputs[0], rim.inputs[2])
    tr = n.new("ShaderNodeBsdfTransparent"); fade = n.new("ShaderNodeValue"); fade.outputs[0].default_value = 1.0
    mx = n.new("ShaderNodeMixShader"); l(fade.outputs[0], mx.inputs["Fac"]); l(tr.outputs[0], mx.inputs[1]); l(rim.outputs[0], mx.inputs[2]); l(mx.outputs[0], out.inputs["Surface"])
    return m, fade.outputs[0]

def screen_apps_material(name="apps", strength=2.0):
    """Lock-screen glow: violet-blue gradient + rows of rounded notification cards. Returns (material, strength socket)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); L = m.node_tree.links.new
    out = N.new("ShaderNodeOutputMaterial"); em = N.new("ShaderNodeEmission"); tc = N.new("ShaderNodeTexCoord"); sep = N.new("ShaderNodeSeparateXYZ"); L(tc.outputs["UV"], sep.inputs[0])
    g = N.new("ShaderNodeMixRGB"); L(sep.outputs["Y"], g.inputs["Fac"]); g.inputs["Color1"].default_value = (0.35, 0.12, 0.8, 1); g.inputs["Color2"].default_value = (0.08, 0.3, 0.9, 1)
    br = N.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 1.0; br.inputs["Brick Width"].default_value = 0.86; br.inputs["Row Height"].default_value = 0.11
    br.inputs["Mortar Size"].default_value = 0.035; br.offset = 0.0; br.squash_frequency = 1
    br.inputs["Color1"].default_value = (1, 1, 1, 1); br.inputs["Color2"].default_value = (1, 1, 1, 1); br.inputs["Mortar"].default_value = (0, 0, 0, 1)
    mp = N.new("ShaderNodeMapping"); mp.inputs["Location"].default_value = (0.07, 0.0, 0); L(tc.outputs["UV"], mp.inputs["Vector"]); L(mp.outputs["Vector"], br.inputs["Vector"])
    band = _n(m, "ShaderNodeMapRange", **{"From Min": 0.2, "From Max": 0.22}); L(sep.outputs["Y"], band.inputs["Value"])
    band2 = _n(m, "ShaderNodeMapRange", **{"From Min": 0.66, "From Max": 0.64}); L(sep.outputs["Y"], band2.inputs["Value"])
    cards = _math(m, "MULTIPLY", _math(m, "MULTIPLY", br.outputs["Fac"], band.outputs[0]), band2.outputs[0])
    c = N.new("ShaderNodeMixRGB"); L(_math(m, "MULTIPLY", cards, 0.55), c.inputs["Fac"]); L(g.outputs["Color"], c.inputs["Color1"]); c.inputs["Color2"].default_value = (1, 1, 1, 1)
    k = N.new("ShaderNodeValue"); k.outputs[0].default_value = strength
    L(c.outputs["Color"], em.inputs["Color"]); L(k.outputs[0], em.inputs["Strength"]); L(em.outputs[0], out.inputs["Surface"])
    return m, k.outputs[0]


def rim_glass_material(name="rimglass", color=(0.75, 0.82, 1.0), strength=2.0, power=3.0, alpha=0.03):
    """See-through material with a glowing silhouette rim (glass heads, holograms)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); l = m.node_tree.links.new
    out = n.new("ShaderNodeOutputMaterial"); em = n.new("ShaderNodeEmission"); tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeMixShader")
    lw = n.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = 0.5
    f = _math(m, "ADD", _math(m, "POWER", lw.outputs["Facing"], power), alpha)
    em.inputs["Color"].default_value = (*color, 1); em.inputs["Strength"].default_value = strength
    l(_math(m, "MINIMUM", f, 1.0), mx.inputs["Fac"]); l(tr.outputs[0], mx.inputs[1]); l(em.outputs[0], mx.inputs[2]); l(mx.outputs[0], out.inputs["Surface"])
    return m
