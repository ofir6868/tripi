"""Shot A: the roof in Tel Aviv at dusk, and the climb over the city. t = 0..5.75 s"""
from ylib import *
import random
HERO = [(2.75, 'h1', 1.0), (8.5, 'x1', 1.2), (13.5, 'x2', 1.15), (19.0, 'x3', 1.15), (25.0, 'x4', 1.15), (37.0, 'a1', 1.22), (40.2, 'a2', 1.22), (42.6, 'a3', 1.18), (80, 'h2', 1.05), (150, 'h3', 1.0)]
SLAM = {'x1': -.16, 'x2': .05, 'x3': .30, 'x4': .55, 'a1': 1.30, 'a2': 1.55, 'a3': 1.80, 'h2': 2.30, 'h3': 3.30}
T0, T1 = 0., 4.9
WP = [(0, .55), (.92, 1.45), (1.52, 2.28), (2.1, 2.98), (2.5, 3.5), (3.1, 4.02), (3.5, 4.52), (4.65, 5.42), (5.1, 5.95)]
SKY = float(os.environ.get('SKY', '2.1'))
SEAC = eval(os.environ.get('SEAC', '(.66, .46, .56)'))
HZ = (.16, .115, .175)
def wall_mat():
    m, nt, N, L = C.new_mat('wall'); b = N['Principled BSDF']; g = N.new('ShaderNodeNewGeometry'); at = N.new('ShaderNodeAttribute'); at.attribute_name = 'rnd'
    def mth(op, a, c=None, d=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((a, c, d)):
            if v is None: continue
            if hasattr(v, 'links'): L.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[0]
    sp = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], sp.inputs[0]); sn = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['True Normal'], sn.inputs[0])
    c = N.new('ShaderNodeVectorMath'); c.operation = 'CROSS_PRODUCT'; L.new(g.outputs['True Normal'], c.inputs[0]); c.inputs[1].default_value = (0, 0, 1); dt = N.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; L.new(c.outputs[0], dt.inputs[0]); L.new(g.outputs['Position'], dt.inputs[1])
    u = mth('MULTIPLY', dt.outputs['Value'], 1/2.6); v = mth('MULTIPLY', mth('ADD', sp.outputs[2], 18.), 1/3.1); fu, fv = mth('FRACT', u), mth('FRACT', v)
    inw = mth('MULTIPLY', mth('MULTIPLY', mth('GREATER_THAN', fu, .2), mth('LESS_THAN', fu, .8)), mth('MULTIPLY', mth('GREATER_THAN', fv, .3), mth('LESS_THAN', fv, .82))); side = mth('LESS_THAN', mth('ABSOLUTE', sn.outputs[2]), .5); win = mth('MULTIPLY', inw, side)
    cb = N.new('ShaderNodeCombineXYZ'); L.new(mth('FLOOR', u), cb.inputs[0]); L.new(mth('FLOOR', v), cb.inputs[1]); L.new(mth('MULTIPLY', at.outputs['Fac'], 91.), cb.inputs[2]); wn = N.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '3D'; L.new(cb.outputs[0], wn.inputs['Vector'])
    lit = mth('MULTIPLY', win, mth('LESS_THAN', wn.outputs['Value'], .27)); r = N.new('ShaderNodeValToRGB'); L.new(wn.outputs['Color'], r.inputs[0]); e = r.color_ramp.elements; e[0].color = (1., .46, .14, 1); e[1].color = (1., .82, .55, 1); x = e.new(.8); x.color = (1, .66, .3, 1); x = e.new(.93); x.color = (.55, .75, 1, 1)
    w = N.new('ShaderNodeValToRGB'); L.new(at.outputs['Fac'], w.inputs[0]); e = w.color_ramp.elements; e[0].color = (.62, .55, .47, 1); e[1].color = (.78, .73, .66, 1); x = e.new(.5); x.color = (.5, .46, .42, 1)
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .35; nz.inputs['Detail'].default_value = 6; L.new(g.outputs['Position'], nz.inputs['Vector']); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .5; L.new(w.outputs[0], mx.inputs[6]); L.new(nz.outputs['Color'], mx.inputs[7])
    m2 = N.new('ShaderNodeMix'); m2.data_type = 'RGBA'; L.new(win, m2.inputs[0]); L.new(mx.outputs[2], m2.inputs[6]); m2.inputs[7].default_value = (.02, .03, .05, 1); L.new(m2.outputs[2], b.inputs['Base Color'])
    L.new(mth('SUBTRACT', .85, mth('MULTIPLY', win, .7)), b.inputs['Roughness']); L.new(r.outputs[0], b.inputs['Emission Color']); L.new(mth('MULTIPLY', lit, 2.6), b.inputs['Emission Strength']); return m
def ground_mat():
    m, nt, N, L = C.new_mat('ground'); b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (.035, .037, .045, 1); b.inputs['Roughness'].default_value = .7; return m
def roof_floor():
    m, nt, N, L = C.new_mat('floor'); b = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord'); a = N.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = .9; a.inputs['Detail'].default_value = 9; a.inputs['Roughness'].default_value = .65; L.new(tc.outputs['Object'], a.inputs['Vector'])
    r = N.new('ShaderNodeValToRGB'); L.new(a.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].position = .32; e[0].color = (.10, .09, .085, 1); e[1].position = .62; e[1].color = (.52, .49, .45, 1); x = e.new(.45); x.color = (.33, .30, .28, 1); L.new(r.outputs[0], b.inputs['Base Color'])
    r2 = N.new('ShaderNodeValToRGB'); L.new(a.outputs[0], r2.inputs[0]); r2.color_ramp.elements[0].position = .36; r2.color_ramp.elements[0].color = (.12,)*3+(1,); r2.color_ramp.elements[1].position = .5; r2.color_ramp.elements[1].color = (.6,)*3+(1,); L.new(r2.outputs[0], b.inputs['Roughness'])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 14; n2.inputs['Detail'].default_value = 8; L.new(tc.outputs['Object'], n2.inputs['Vector']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .25; bp.inputs['Distance'].default_value = .05; L.new(n2.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); return m
def obj(name, me, loc, yaw=0, s=1):
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (0, 0, yaw); o.scale = (s,)*3; return o
def dud():
    """solar water heater: white tank, tilted dark collector, steel stand. One joined mesh."""
    W_, G_, S_ = mat('tank', (.82, .82, .80), .35, coat=.3), mat('panel', (.01, .015, .03), .08, coat=1.), mat('steel', (.45, .46, .48), .35, metal=1.); obs = []
    bpy.ops.mesh.primitive_cylinder_add(radius=.33, depth=1.5, location=(0, .55, 1.75), rotation=(0, math.radians(90), 0), vertices=40); o = bpy.context.active_object; md = o.modifiers.new('b', 'BEVEL'); md.width = .07; md.segments = 3; md.limit_method = 'ANGLE'; o.data.materials.append(W_); obs.append(o)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -.45, .82), rotation=(math.radians(42), 0, 0)); o = bpy.context.active_object; o.scale = (1.15, 1.95, .09); o.data.materials.append(G_); obs.append(o)
    for x in (-.55, .55):
        for y, h in ((.55, 1.45), (-1.05, .3)): bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, h/2)); o = bpy.context.active_object; o.scale = (.045, .045, h); o.data.materials.append(S_); obs.append(o)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, .1, .06)); o = bpy.context.active_object; o.scale = (1.2, 2.2, .05); o.data.materials.append(S_); obs.append(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.active_object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.data.set_sharp_from_angle(angle=math.radians(30)); o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons)); me = o.data; bpy.data.objects.remove(o); return me
def city(rnd):
    B, R, D = [], [], []; lamps, cars = [], []; P = 34.; yaw = math.radians(12); cy, sy = math.cos(yaw), math.sin(yaw)
    def wo(x, y): return x*cy-y*sy, x*sy+y*cy
    for i in range(-46, 47):
        for j in range(-7, 23):
            for a in range(2):
                for b in range(1):
                    x = (i+.5)*P*.72+(a-.5)*1.0; y = (j+.5)*P+(a-.5)*15.5; X, Y = wo(x, y)
                    if (X**2+(Y)**2) < 21**2 or Y > 690 or math.hypot(X, Y) > 1500: continue
                    if rnd.random() < .06: continue
                    fl = rnd.choice([3, 4, 4, 4, 5, 5, 6]); far = math.hypot(X, Y) > 260
                    if far and rnd.random() < .035: fl = rnd.randint(14, 34)
                    h = fl*3.1+1.0; sx, sy_ = rnd.uniform(13, 18), rnd.uniform(11, 13.5); B.append((X, Y, -18, sx, sy_, h, yaw+math.pi/2*0)); R.append(rnd.random())
                    if fl < 8:                                                       # parapet, stair box, heaters
                        for (dx, dy, w, d) in ((0, sy_/2-.1, sx, .2), (0, -sy_/2+.1, sx, .2), (sx/2-.1, 0, .2, sy_), (-sx/2+.1, 0, .2, sy_)): q = wo(dx, dy); B.append((X+q[0], Y+q[1], -18+h, w, d, .9, yaw)); R.append(R[-1] if False else .3)
                        q = wo(rnd.uniform(-3, 3), rnd.uniform(-2, 2)); B.append((X+q[0], Y+q[1], -18+h, 3.4, 4.2, 2.6, yaw)); R.append(rnd.random())
                        if math.hypot(X, Y) < 480:
                            for _ in range(rnd.randint(2, 5)): q = wo(rnd.uniform(-sx/2+1.5, sx/2-1.5), rnd.uniform(-sy_/2+1.5, sy_/2-1.5)); D.append((X+q[0], Y+q[1], -18+h, yaw+math.radians(rnd.uniform(-6, 6))))
    for j in range(-7, 23):
        for k in range(-75, 76):
            q = wo(k*15., j*P); 
            if q[1] < 690: lamps.append((q[0], q[1], -11.2))
            for lane in (-2.6, 2.6):
                if rnd.random() < (.75 if j % 5 == 0 else .14): q = wo(k*15.+rnd.uniform(-6, 6), j*P+lane); q[1] < 690 and cars.append((q[0], q[1], -17.2, lane > 0))
    for i in range(-46, 47, 4):
        for k in range(-7*2, 23*2):
            q = wo(i*P*.72, k*P/2); q[1] < 690 and lamps.append((q[0], q[1], -11.2))
    cubes('city', B, wall_mat(), dict(rnd=R)); d = dud(); [obj('dud', d, (x, y, z), a) for x, y, z, a in D]
    e = mat('lamp', (1, .62, .28), emit=130, ecol=(1, .55, .22)); cubes('lamps', [(x-.3, y-.3, z, .6, .6, .22, 0) for x, y, z in lamps], e)
    cubes('head', [(x, y, z, 1.5, .5, .4, yaw) for x, y, z, s in cars if s], mat('head', emit=90, ecol=(1, .93, .8))); cubes('tail', [(x, y, z, 1.5, .5, .4, yaw) for x, y, z, s in cars if not s], mat('tail', emit=60, ecol=(1, .05, .02)))
    G = ground_mat(); cubes('ground', [(0, -400, -18.2, 6000, 2220, .2, 0)], G); sand = mat('sand', (.32, .25, .17), .9); cubes('beach', [(0, 735, -18.2, 6000, 60, .25, 0)], sand)
    s, nt, N, L = C.new_mat('sea'); b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (.008, .02, .04, 1); b.inputs['Roughness'].default_value = .18; nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .05; nz.inputs['Detail'].default_value = 6; tc = N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'], nz.inputs['Vector']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = 4; L.new(nz.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    cubes('sea', [(0, 60765, -18.4, 240000, 120000, .2, 0)], s)
def phone_mesh_ui(size, tex, glow, loc, rot=(0, 0, 0)):
    """a lying phone: body + screen picture. size = (w, l, t)"""
    w, l, t = size; r = w*.13; pts = []; n = 12
    for cx, cy, a0 in ((w/2-r, l/2-r, 0), (-w/2+r, l/2-r, 90), (-w/2+r, -l/2+r, 180), (w/2-r, -l/2+r, 270)):
        for i in range(n+1): a = math.radians(a0+90*i/n); pts.append((cx+r*math.cos(a), cy+r*math.sin(a)))
    def plate(k, dz, thick, m, bev):
        cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; sp = cu.splines.new('POLY'); sp.points.add(len(pts)-1)
        for p, q in zip(sp.points, pts): p.co = (q[0]*k, q[1]*(1-(1-k)*w/l), 0, 1)
        sp.use_cyclic_u = True; cu.extrude = thick; cu.bevel_depth = bev; cu.bevel_resolution = 4; o = bpy.data.objects.new('p', cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m); o.location = Vector(loc)+Euler(rot).to_matrix() @ Vector((0, 0, dz)); o.rotation_euler = rot; return o
    body = plate(1., t/2, t/2-.06*w/4, mat('phbody', (.03, .035, .06), .25, metal=.9, coat=.5), .06*w/4)
    m, nt, N, L = C.new_mat('screen'); b = N['Principled BSDF']; im = N.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(tex); im.extension = 'EXTEND'; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (.5, .5, 0); mp.inputs['Scale'].default_value = (1/(w*.94), 1/(l-.06*w), 1); L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], im.inputs[0]); L.new(im.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = glow; b.inputs['Base Color'].default_value = (.01, .01, .012, 1); b.inputs['Roughness'].default_value = .08
    scr = plate(.94, t+.004*w, .001, m, 0); return body, scr
def roof(rnd):
    f = roof_floor(); W_ = mat('whitewash', (.72, .69, .64), .8); cubes('roof', [(0, 1, -1.2, 26, 24, 1.2, 0)], f)
    cubes('par', [(0, 12.9, 0, 26, .25, 1.05, 0), (12.9, 1, 0, .25, 24, 1.05, 0), (-12.9, 1, 0, .25, 24, 1.05, 0)], W_); cubes('under', [(0, 1, -18, 25.6, 23.6, 17, 0)], mat('u', (.5, .47, .43), .8))
    d = dud(); [obj('d', d, (x, y, 0), a, 1.25) for x, y, a in ((-9.6, 7.5, .1), (-7.0, 8.8, .02), (8.2, 8.9, -.06), (10.2, 6.2, -.15), (-10.6, 1.5, .4))]
    st = mat('st', (.5, .5, .52), .4, metal=1.); P = []
    for x, y, h in ((6.0, 10.6, 5.2), (-4.4, 11.0, 4.0)):                              # antennas
        P.append((x, y, 0, .06, .06, h, 0)); 
        for k in range(6): P.append((x, y, h-.25-k*.32, 1.5-k*.14, .035, .035, .35))
    cubes('ant', P, st)
    # string of lights between poles
    pol = [(-11.5, -4.5), (-11.5, 9.5), (0, 12.2), (11.5, 9.5), (11.5, -4.5)]; cubes('poles', [(x, y, 0, .09, .09, 4.4, 0) for x, y in pol], st); L_, bul = [], mat('bulb', emit=26, ecol=(1, .62, .26)); wire = mat('wire', (.02, .02, .02), .6); Q = []
    for (x0, y0), (x1, y1) in zip(pol, pol[1:]):
        n = 11
        for i in range(1, n): u = i/n; L_.append((lerp(x0, x1, u), lerp(y0, y1, u), 4.35-1.1*4*u*(1-u)*.8))
        c = [(lerp(x0, x1, i/30), lerp(y0, y1, i/30), 4.4-1.1*4*(i/30)*(1-i/30)*.8) for i in range(31)]; cu = bpy.data.curves.new('w', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY'); sp.points.add(30); [setattr(p, 'co', (*q, 1)) for p, q in zip(sp.points, c)]; cu.bevel_depth = .015; cu.materials.append(wire); bpy.context.scene.collection.objects.link(bpy.data.objects.new('w', cu))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.085, segments=12, ring_count=8); s = bpy.context.active_object; s.data.materials.append(bul); [obj('b', s.data, p) for p in L_]; bpy.data.objects.remove(s)
    # plastic chairs (Keter kind) around the phone
    ch = chair(); [obj('ch', ch, (x, y, 0), a, 1.15) for x, y, a in ((-5.4, 2.0, -1.1), (5.6, 1.2, 1.2), (6.6, 3.6, 1.6), (-6.4, 4.4, -1.5))]
def chair():
    m = mat('plastic', (.86, .86, .84), .32, coat=.25); cu = []; B = [(0, 0, .42, .5, .5, .035, 0), (0, .25, .45, .5, .035, .05, 0), (0, .27, .84, .5, .035, .07, 0)]
    for x in (-.2, -.1, 0, .1, .2): B.append((x, .26, .45, .055, .03, .42, 0))
    for x in (-.24, .24):
        for y in (-.22, .24): B.append((x, y, 0, .05, .05, .42 if y < 0 else .9, 0))
        B.append((x*1.08, .02, .64, .055, .52, .035, 0)); B.append((x*1.08, -.22, .42, .045, .05, .23, 0))
    o = cubes('chair', B, m); md = o.modifiers.new('b', 'BEVEL'); md.width = .012; md.segments = 3; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); return me
def sky(sc, el=-1.2, az=0., alt=0., strength=1., tint=None):
    w = sc.world; N, L = w.node_tree.nodes, w.node_tree.links; s = N.new('ShaderNodeTexSky'); s.sky_type = 'MULTIPLE_SCATTERING'; s.sun_elevation = math.radians(el); s.sun_rotation = math.radians(az); s.sun_disc = False; s.altitude = alt; s.air_density = 1.; s.aerosol_density = 1.6; L.new(s.outputs[0], N['Background'].inputs[0]); N['Background'].inputs[1].default_value = strength; return s
def low_sky(sc, z0=.030):
    """the strip right on the horizon takes the pink just above it, instead of the model's blue line"""
    N, L = sc.world.node_tree.nodes, sc.world.node_tree.links; s = [n for n in N if n.type == 'TEX_SKY'][0]
    if not len(s.inputs) or 'Vector' not in s.inputs: print('NO SKY VECTOR', [i.name for i in s.inputs]); return
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); mx = N.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; mx.inputs[1].default_value = z0; cb = N.new('ShaderNodeCombineXYZ')
    L.new(tc.outputs['Generated'], sp.inputs[0]); L.new(sp.outputs[2], mx.inputs[0]); L.new(sp.outputs[0], cb.inputs[0]); L.new(sp.outputs[1], cb.inputs[1]); L.new(mx.outputs[0], cb.inputs[2]); L.new(cb.outputs[0], s.inputs['Vector'])
def moon(loc, r, strength):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=64, ring_count=32, location=loc, rotation=(math.radians(8), 0, math.radians(-95))); o = bpy.context.active_object; m, nt, N, L = C.new_mat('moonfar'); im = N.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(TEX+'/moon.jpg'); e = N.new('ShaderNodeEmission'); L.new(im.outputs[0], e.inputs[0]); e.inputs[1].default_value = strength; L.new(e.outputs[0], N['Material Output'].inputs[0]); o.data.materials.append(m); bpy.ops.object.shade_smooth(); o.visible_diffuse = o.visible_glossy = False; return o
ZK = [(0, 1.0), (1.45, 1.35, 1.3), (2.28, 41.3, 2.6), (2.98, 42.2, 1.), (3.50, 80.1, 2.8), (4.02, 80.6, 1.), (4.56, 150.1, 2.8), (5.42, 150.8, 1.), (5.95, 330, 2.4)]
def cam_at(t):
    zf = lambda u: path(ZK, warp(u, WP)); pb = pull(zf, t); g_t = t; t = warp(t, WP)
    """position, target, roll"""
    z = path(ZK, t)
    x = path([(0, -2.2), (1.45, -1.6, 1.3), (2.28, 1.7, 2.), (2.98, 1.25, 1.), (3.5, -1.5, 2.), (4.02, -1.1, 1.), (4.56, 1.3), (5.42, .7, 1.), (5.95, 0)], t)
    y = path([(0, -15.6), (1.45, -14.2, 1.3), (2.28, -13.0, 2.), (2.98, -12.4, 1.), (3.5, -11.6, 2.), (4.02, -10.9, 1.), (4.56, -12.3), (5.42, -11.3, 1.), (5.95, -12)], t)
    tz = path([(0, 12.6), (1.45, 11.6, 1.3), (2.28, 40.6, 2.6), (2.98, 41.6, 1.), (3.50, 79.2, 2.8), (4.02, 79.8, 1.), (4.56, 149, 2.8), (5.42, 149.9, 1.), (5.95, 334, 2.4)], t)
    r = path([(0, 0), (1.45, 0), (1.9, -5, 1.5), (2.28, 1.2), (2.98, .4), (3.25, 5, 1.5), (3.5, -1.2), (4.02, -.4), (4.3, -5, 1.5), (4.56, 1.), (5.42, .3), (5.95, 4)], t)
    y -= 3.4*max(0., 1-g_t/.95); sh = .035; return (x+sh*fbm(t*1.3, 1), y-pb+sh*fbm(t*1.1, 2), z+sh*fbm(t*1.2, 3)), (0+sh*fbm(t, 4), 0, tz+sh*fbm(t, 5)), r+.25*fbm(t*.9, 6)
def build(W, H, spp, shutter=.5, light=False):
    rnd = random.Random(7); sc = setup(W, H, spp, expo=.2, shutter=shutter); sky(sc, el=-3.6, az=-6, strength=SKY); low_sky(sc)
    sun(sc, 7, 188, .55, (.42, .5, 1.), 12)                                        # soft blue from behind the camera
    if not light:
        city(rnd)
        for n in ('wall', 'ground', 'beach', 'sand', 'sea', 'panel', 'tank'):
            if n in bpy.data.materials: [haze(bpy.data.materials[n], *h) for h in (((.035, .045, .16), 1500, .9), (SEAC, 11000, 1.)) ] if n == 'sea' else haze(bpy.data.materials[n], HZ, 1300, .97)
    roof(rnd); phone_mesh_ui((4.6, 9.2, .32), TEX+'/chat.png', 2.2, (0, -1.9, 0)); tw_ = tower(.36, 420, HERO, seed=5, glow=.32, deck=(0, 27), shorts=('f18', 'm9', 'm0', 'm7', 'm3', 'm4', 'm5', 'm1', 'm2', 'm8')); moon((8300, 12500, 10400), 1500, 2.0)
    area(sc, (-9, -14, 9), (0, 0, 6), 5, 700, (1, .66, .36)); area(sc, (9, 6, 14), (0, 0, 10), 4, 900, (.42, .55, 1.))
    H_ = {d['key']: d for d in tw_ if d['hero']}; LV = prep(tw_, SLAM)
    # a lamp that travels with the camera, so that every message is readable at night
    lo = area(sc, (0, -14, 0), (0, 0, 0), 6, 900, (1, .78, .55)); cam = camera(sc, 24, 5.6); r_ = random.Random(6); wisps(sc, [(r_.uniform(-7, 7), r_.uniform(-9, 9), z, r_.uniform(5, 9)) for z in np.linspace(205, 330, 14)], (.75, .50, .52), .75); hd, tl_ = bpy.data.objects.get('head'), bpy.data.objects.get('tail'); q_ = math.radians(12)
    def fr(t, f):
        p, tg, r = cam_at(t); aim(cam, f, p, tg, r, focus=max(4, -p[1]-.6), lens=path([(0, 16.5), (1.45, 17.5, 1.), (2.28, 25), (6, 26)], t)); key(lo, f, loc=(p[0]-4, p[1]-1, p[2]+4), rot=(Vector((0, 0, tg[2]))-Vector((p[0]-4, p[1]-1, p[2]+4))).to_track_quat('-Z', 'Y').to_euler())
        slams(t, f, tw_, LV, SLAM)
        if hd: key(hd, f, loc=(math.cos(q_)*9*t, math.sin(q_)*9*t, 0)); key(tl_, f, loc=(-math.cos(q_)*9*t, -math.sin(q_)*9*t, 0))
        hb = H_['h1']; pop = spring(t+.5, 2.2, 6); key(hb['o'], f, loc=(0, 0, hb['z']+.03*math.sin(t*5)))
    animate(T0, T1, fr); return sc
if __name__ == '__main__':
    a = C.args_after_dashes(); O, W, H, SPP = a[0], int(a[1]), int(a[2]), int(a[3]); fs = eval(a[4]); sc = build(W, H, SPP, shutter=float(os.environ.get('SHUTTER', '.5'))); render(sc, fs, O, 'a')
