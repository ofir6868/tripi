"""Restaurant things: plates, steaks, a lobster, a cake, glasses, candles, the room."""
from human import *
from people import *
COL = lambda: bpy.context.scene.collection
def lathe(name, prof, m, loc=(0, 0, 0), seg=64, parent=None, sub=0):
    v, f = [], []; n = len(prof)
    for r, z in prof:
        for i in range(seg): a = 2*math.pi*i/seg; v.append((r*math.cos(a), r*math.sin(a), z))
    for j in range(n-1):
        for i in range(seg): f.append((j*seg+i, j*seg+(i+1) % seg, (j+1)*seg+(i+1) % seg, (j+1)*seg+i))
    f.append(tuple(range(seg))[::-1]); f.append(tuple(range((n-1)*seg, n*seg))); o = mesh(name, v, f, m, parent=parent); o.location = loc
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o
def ball(r, loc, m, scale=(1, 1, 1), rot_=(0, 0, 0), parent=None, seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=seg, ring_count=seg//2); o = bpy.context.active_object; bpy.ops.object.shade_smooth(); o.data.materials.append(m); o.parent = parent; o.location = loc; o.scale = scale; o.rotation_euler = rot_; return o
def tube(pts, r, m, radii=None, parent=None, res=4):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True; s = c.splines.new('NURBS'); s.points.add(len(pts)-1)
    for i, p in enumerate(pts): s.points[i].co = (*map(float, p), 1); s.points[i].radius = 1 if radii is None else radii[i]
    s.use_endpoint_u = True; s.order_u = min(4, len(pts)); o = bpy.data.objects.new('t', c); COL().objects.link(o); c.materials.append(m); o.parent = parent; return o
def boxm(size, loc, m, bevel=.004, rot_=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.active_object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; bpy.ops.object.shade_smooth()
    o.data.materials.append(m); o.parent = parent; o.location = loc; o.rotation_euler = rot_; return o
def empty(loc=(0, 0, 0), rot_=(0, 0, 0), parent=None): o = bpy.data.objects.new('e', None); COL().objects.link(o); o.location = loc; o.rotation_euler = rot_; o.parent = parent; return o
def inst(src, loc, rot_=(0, 0, 0), scale=1., parent=None):
    """linked copy of an object tree"""
    def cp(o, par):
        c = o.copy(); COL().objects.link(c); c.parent = par; [cp(k, c) for k in o.children]; return c
    c = cp(src, parent); c.location = loc; c.rotation_euler = rot_; c.scale = (scale,)*3; return c
M_ = {}
def ramp(N, L, src, stops):
    r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for x, (p, c) in zip(e, stops): x.position = p; x.color = (*lin(c), 1)
    L.new(src, r.inputs[0]); return r.outputs[0]
def noise(N, L, scale, detail=5, vec=None, rough=.55, dist=0):
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist; tc = N.new('ShaderNodeTexCoord'); L.new(vec or tc.outputs['Object'], n.inputs['Vector']); return n.outputs['Fac']
def M(k):
    if k in M_: return M_[k]
    if k == 'steak':
        m, nt, b = mat(k, '#5a2c18', .42, Coat_Weight=.28, Coat_Roughness=.25, Specular_IOR_Level=.6); N, L = nt.nodes, nt.links; base = ramp(N, L, noise(N, L, 55, 7), [(.30, '#2a130b'), (.5, '#6d3a20'), (.68, '#9a5a30')])
        w = N.new('ShaderNodeTexWave'); w.bands_direction = 'DIAGONAL'; w.inputs['Scale'].default_value = 16; w.inputs['Distortion'].default_value = 1.2; w.inputs['Detail'].default_value = 3; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 0); L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], w.inputs['Vector']); g = ramp(N, L, w.outputs['Fac'], [(.66, '#000000'), (.80, '#ffffff')])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(g, mx.inputs['Factor']); L.new(base, mx.inputs['A']); mx.inputs['B'].default_value = (*lin('#160a07'), 1); L.new(mx.outputs['Result'], b.inputs['Base Color']); noise_bump(nt, b, 130, .7, .0022, 6); noise_bump(nt, b, 38, .5, .004, 4)
    elif k == 'fat': m, nt, b = mat(k, '#d9ab68', .3, Subsurface_Weight=.4, Subsurface_Scale=.004, Coat_Weight=.4); N, L = nt.nodes, nt.links; L.new(ramp(N, L, noise(N, L, 70), [(.35, '#8a4d22'), (.55, '#dca75e'), (.7, '#f0d49a')]), b.inputs['Base Color']); noise_bump(nt, b, 90, .5, .002)
    elif k == 'bone': m, nt, b = mat(k, '#e6d3b0', .5); N, L = nt.nodes, nt.links; L.new(ramp(N, L, noise(N, L, 30), [(.35, '#9c7347'), (.55, '#e6d3b0')]), b.inputs['Base Color']); noise_bump(nt, b, 60, .4, .002)
    elif k == 'shell': m, nt, b = mat(k, '#c92f14', .26, Coat_Weight=.8, Coat_Roughness=.12, Subsurface_Weight=.06, Subsurface_Scale=.004); N, L = nt.nodes, nt.links; L.new(ramp(N, L, noise(N, L, 34, 8), [(.32, '#7e1208'), (.5, '#cc2f12'), (.7, '#f0662e')]), b.inputs['Base Color']); noise_bump(nt, b, 260, .5, .0012, 3); noise_bump(nt, b, 60, .35, .002)
    elif k == 'plate': m = mat(k, '#e9e4da', .16, Coat_Weight=.6, Coat_Roughness=.05)[0]
    elif k == 'slate': m, nt, b = mat(k, '#2a2c30', .5); noise_bump(nt, b, 40, .4, .002)
    elif k in ('table', 'board', 'chair'):
        cs = dict(table=('#2c160b', '#5e331a', '#7d4a28'), board=('#4a2a14', '#8a5630', '#a9713f'), chair=('#1b0f09', '#33200f', '#452b17'))[k]; m, nt, b = mat(k, cs[1], .34 if k == 'table' else .5, Coat_Weight=.35 if k == 'table' else 0, Coat_Roughness=.16); N, L = nt.nodes, nt.links; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (9, .8, 9); L.new(tc.outputs['Object'], mp.inputs[0]); L.new(ramp(N, L, noise(N, L, 3.2, 9, mp.outputs[0], .62, .6), [(.3, cs[0]), (.52, cs[1]), (.72, cs[2])]), b.inputs['Base Color'])
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 14; n.inputs['Detail'].default_value = 6; L.new(mp.outputs[0], n.inputs['Vector']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .25; bp.inputs['Distance'].default_value = .003; L.new(n.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    elif k in ('glass', 'water', 'bulb'):                                     # thin glass: clear, with a fresnel shine. No refraction, so no black glasses
        m = bpy.data.materials.new(k); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; N.remove(N['Principled BSDF']); t = N.new('ShaderNodeBsdfTransparent'); g = N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .03; fr = N.new('ShaderNodeLayerWeight'); fr.inputs['Blend'].default_value = .22 if k == 'glass' else .12; mx = N.new('ShaderNodeMixShader'); t.inputs[0].default_value = (.93, .95, .95, 1) if k == 'glass' else (.80, .87, .88, 1)
        ge = N.new('ShaderNodeNewGeometry'); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; iv = N.new('ShaderNodeMath'); iv.operation = 'SUBTRACT'; iv.inputs[0].default_value = 1; L.new(ge.outputs['Backfacing'], iv.inputs[1]); L.new(iv.outputs[0], mu.inputs[0]); L.new(fr.outputs['Fresnel'], mu.inputs[1]); L.new(mu.outputs[0], mx.inputs[0]); L.new(t.outputs[0], mx.inputs[1]); L.new(g.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], [x for x in N if x.type == 'OUTPUT_MATERIAL'][0].inputs[0])
    elif k == 'wine': m = mat(k, '#8c0f2a', .05, Transmission_Weight=.85, IOR=1.1)[0]
    elif k == 'bottle': m = mat(k, '#0c1a0e', .06, Transmission_Weight=.35, IOR=1.5, Coat_Weight=.8)[0]
    elif k == 'label': m = mat(k, '#d8c9a8', .7)[0]
    elif k == 'steel': m = mat(k, '#c9c9cc', .2, Metallic=1.)[0]
    elif k == 'black': m = mat(k, '#0c0c0e', .35, Coat_Weight=.4)[0]
    elif k == 'leaf': m, nt, b = mat(k, '#5f9a35', .35, Subsurface_Weight=.25, Subsurface_Scale=.004, Coat_Weight=.35); N, L = nt.nodes, nt.links; L.new(ramp(N, L, noise(N, L, 26, 5), [(.32, '#2f661c'), (.52, '#6aa63a'), (.72, '#b9d67a')]), b.inputs['Base Color']); noise_bump(nt, b, 90, .5, .002)
    elif k == 'tomato': m = mat(k, '#c92a17', .12, Subsurface_Weight=.25, Subsurface_Scale=.006, Coat_Weight=.8)[0]
    elif k == 'cuc': m = mat(k, '#cfe0a0', .25, Subsurface_Weight=.4, Subsurface_Scale=.005, Coat_Weight=.4)[0]
    elif k == 'peel': m = mat(k, '#2c5a22', .3, Coat_Weight=.4)[0]
    elif k == 'fry': m, nt, b = mat(k, '#e0a53a', .4, Subsurface_Weight=.25, Subsurface_Scale=.004); noise_bump(nt, b, 200, .4, .001)
    elif k == 'choc': m, nt, b = mat(k, '#2a120a', .22, Coat_Weight=.7, Coat_Roughness=.12); noise_bump(nt, b, 14, .3, .004)
    elif k == 'sponge': m, nt, b = mat(k, '#4a2413', .85); noise_bump(nt, b, 180, 1., .003)
    elif k == 'cream': m, nt, b = mat(k, '#f6ead6', .35, Subsurface_Weight=.4, Subsurface_Scale=.008); noise_bump(nt, b, 60, .15, .002)
    elif k == 'cherry': m = mat(k, '#8c0a16', .08, Coat_Weight=1., Subsurface_Weight=.15, Subsurface_Scale=.004)[0]
    elif k == 'wax': m = mat(k, '#f3e3c2', .4, Subsurface_Weight=.6, Subsurface_Scale=.03)[0]
    elif k == 'paper': m = mat(k, '#f4efe4', .8)[0]
    elif k.startswith('E'):                                                    # emitters: E<hex>:<strength>
        c, st = k[1:].split(':'); m, nt, b = mat(k, c, 1); b.inputs['Emission Color'].default_value = (*lin(c), 1); b.inputs['Emission Strength'].default_value = float(st)
    else: m = mat(k, k, .6)[0]
    M_[k] = m; return m
def voxel(objs, size, m, smooth_=8, disp=0, scale=.03):
    """melts several shapes into one skin"""
    bpy.ops.object.select_all(action='DESELECT'); dg = None
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join(); o = bpy.context.active_object; r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = size; r.use_smooth_shade = True; bpy.ops.object.modifier_apply(modifier='r')
    if smooth_: q = o.modifiers.new('q', 'SMOOTH'); q.iterations = smooth_; q.factor = .5; bpy.ops.object.modifier_apply(modifier='q')
    o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', [0]*len(o.data.polygons)); o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons)); return o
def steak(seed=0, a=.105, b_=.072, t=.030, bone=False):
    rs = np.random.RandomState(seed); g = empty(); n = 72; ph = rs.rand(4)*6.28; V, Q = [], []; prof = [(.02, -.5), (.72, -.5), (.93, -.40), (1., -.12), (1.0, .14), (.94, .40), (.74, .5), (.45, .53), (.2, .525), (.02, .525)]
    for r, z in prof:
        for i in range(n):
            th = 2*math.pi*i/n; e = 1+.10*math.sin(th+ph[0])+.07*math.sin(2*th+ph[1])+.035*math.sin(3*th+ph[2]); k = 1/((abs(math.cos(th))**2.5+abs(math.sin(th))**2.5)**(1/2.5)); V.append((a*r*e*k*math.cos(th), b_*r*e*k*math.sin(th), t*z*(1+.10*math.sin(th*2+ph[3]))+.004*r*math.sin(th*3+ph[1])*(z > 0)))
    Q.append(tuple(range((len(prof)-1)*n, len(prof)*n)))
    for j in range(len(prof)-1):
        for i in range(n): Q.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    o = mesh('steak', V, Q, M('steak'), parent=g); s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1
    arc = [(a*1.02*(1+.10*math.sin(th+ph[0])+.07*math.sin(2*th+ph[1])+.035*math.sin(3*th+ph[2]))*math.cos(th)/((abs(math.cos(th))**2.5+abs(math.sin(th))**2.5)**.4), b_*1.02*(1+.10*math.sin(th+ph[0])+.07*math.sin(2*th+ph[1])+.035*math.sin(3*th+ph[2]))*math.sin(th)/((abs(math.cos(th))**2.5+abs(math.sin(th))**2.5)**.4), 0) for th in np.linspace(.5, 2.7, 16)]
    tube(arc, t*.36, M('fat'), radii=[.3]+[1]*14+[.3], parent=g)
    if bone:                                                                   # tomahawk: the long rib
        x0 = -a*.86; tube([(x0+.05, .0, 0), (x0-.02, .005, .002), (x0-.10, .012, .010), (x0-.19, .010, .022), (x0-.255, .0, .030)], .0125, M('bone'), radii=[1.2, 1.05, .8, .85, 1.25], parent=g); ball(.0165, (x0-.258, 0, .030), M('bone'), (1.0, 1.15, .8), parent=g)
    return g
def fries(n=22, seed=1, r=.045):
    rs = np.random.RandomState(seed); g = empty()
    for i in range(n): boxm((.0085, .0085, rs.uniform(.05, .08)), (rs.randn()*r*.5, rs.randn()*r*.5, .008+.022*rs.rand()), M('fry'), .0015, (R(rs.uniform(65, 100)), 0, rs.rand()*6.28), g)
    return g
def leaf(seed, L_=.075, W=.05):
    rs = np.random.RandomState(seed); nu, nv = 22, 14; V, Q = [], []; p = rs.rand(6)*6.28
    for i in range(nu+1):
        u = i/nu
        for j in range(nv+1):
            v = 2*j/nv-1; w = W*math.sin(math.pi*min(1, u*.93+.05))**.7; ru = abs(v)**2*.011*math.sin(u*26+p[0]+v*3)+.004*math.sin(v*9+p[1]); V.append((v*w*(1+.06*math.sin(u*20+p[2])), L_*(u-.5)*2, .022*math.sin(math.pi*u)*(1 if seed % 2 else .4)+abs(v)**1.6*.020+ru))
    for i in range(nu):
        for j in range(nv): a = i*(nv+1)+j; Q.append((a, a+1, a+nv+2, a+nv+1))
    o = mesh('leaf', V, Q, M('leaf')); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .0008; s = o.modifiers.new('u', 'SUBSURF'); s.levels = s.render_levels = 1; return o
def plate(r=.135, k='plate'): return lathe('plate', [(.001, .004), (r*.55, .004), (r*.62, .006), (r*.70, .011), (r*.97, .021), (r, .0225), (r*.995, .019), (r*.7, .006), (r*.6, .0), (.001, .0)], M(k), seg=96)
def half_salad():
    """the saddest plate in the restaurant: exactly half of it is empty"""
    g = empty(); p = plate(.125); p.parent = g; rs = np.random.RandomState(3)
    for i in range(6): l = leaf(i, rs.uniform(.026, .034), rs.uniform(.022, .030)); l.parent = g; l.location = (-.034+.020*rs.randn(), .036*rs.uniform(-1, 1), .013+.006*i); l.rotation_euler = (rs.randn()*.35, rs.randn()*.35, rs.rand()*6.28)
    for x, y, s in ((-.052, -.030, .013), (-.018, .012, .012)): ball(s, (x, y, .040), M('tomato'), parent=g)
    for i, (x, y) in enumerate(((-.025, -.040), (-.060, .012), (-.040, .046))):
        c = empty((x, y, .034), (R(14+10*i), R(-12), i), g); lathe('c', [(.001, 0), (.0165, 0), (.0165, .003), (.001, .003)], M('cuc'), parent=c); lathe('c2', [(.0164, -.0002), (.0180, -.0002), (.0180, .0032), (.0164, .0032)], M('peel'), parent=c)
    return g
def steak_plate(seed=1):
    g = empty(); p = plate(.165, 'slate'); p.parent = g; s = steak(seed, .118, .078, .034); s.parent = g; s.location = (.0, .018, .028); s.rotation_euler = (0, 0, .5+seed*.9); f = fries(20, seed); f.parent = g; f.location = (.04, -.078, .014); return g
def wineglass(fill=.45, wine='wine'):
    g = empty(); P = [(.034, .0), (.034, .002), (.010, .005), (.0042, .012), (.0038, .070), (.0060, .083), (.030, .104), (.041, .135), (.041, .160), (.034, .205)]; q = [(r-.0012, z) for r, z in P[5:]][::-1]; lathe('wg', P+q+[(.001, .0850)], M('glass'), parent=g, seg=48)
    if fill: z1 = .092+.085*fill; pr = [(np.interp(z, [.0865, .104, .135, .160, .205], [.006, .0286, .0396, .0396, .0326])+.0002, z) for z in np.linspace(.0866, z1, 9)]; lathe('w', [(.001, .0862)]+pr+[(.001, z1)], M(wine), parent=g, seg=48)
    return g
def tumbler(liquid='water', fill=.75, h=.105, r=.034):
    g = empty(); lathe('tg', [(.001, 0), (r*.88, 0), (r*.9, .002), (r, h), (r-.0016, h), (r*.9-.0014, .008), (.001, .008)], M('glass'), parent=g, seg=48); lathe('l', [(.001, .0082), (r*.9-.0012, .0082), (np.interp(fill, [0, 1], [r*.9, r])-.0014, h*fill), (.001, h*fill)], M(liquid), parent=g, seg=48); return g
def bottle(): g = empty(); lathe('b', [(.001, 0), (.036, 0), (.0375, .004), (.0375, .185), (.034, .205), (.016, .238), (.0142, .250), (.0142, .300), (.0155, .301), (.0155, .310), (.001, .310)], M('bottle'), parent=g, seg=48); lathe('lb', [(.0379, .06), (.0379, .15)], M('label'), parent=g, seg=48); return g
def candle(power=1.2, seed=0):
    g = empty(); lathe('cg', [(.001, 0), (.034, 0), (.036, .07), (.034, .07), (.032, .006), (.001, .006)], M('glass'), parent=g, seg=40); lathe('cw', [(.001, .006), (.0315, .006), (.0315, .040), (.001, .038)], M('wax'), parent=g, seg=40); f = ball(.0055, (0, 0, .054), M('E#ffb14a:60'), (1, 1, 2.3), parent=g, seg=12)
    l = bpy.data.lights.new('cl', 'POINT'); l.energy = power; l.color = (1, .62, .28); l.shadow_soft_size = .014; o = bpy.data.objects.new('cl', l); COL().objects.link(o); o.parent = g; o.location = (0, 0, .085); g['flame'] = f.name; g['light'] = o.name; return g
def fork():
    g = empty(); m = M('steel'); tube([(0, .1, .0), (0, .04, .002), (0, -.02, .004), (0, -.045, .001)], .0032, m, [1.2, 1, .8, 1.1], g)
    for i in range(4): x = (i-1.5)*.0052; tube([(x*.4, -.043, .001), (x, -.055, -.003), (x, -.075, -.002), (x, -.095, .003)], .0014, m, [1.3, 1.1, 1, .5], g)
    return g
def knife(): g = empty(); boxm((.012, .10, .012), (0, .05, 0), M('chair'), .004, parent=g); boxm((.0016, .11, .017), (0, -.055, 0), M('steel'), .0006, parent=g); return g
def lobster():
    """whole red lobster, about 34 cm, lies along y with its head to -y"""
    m = M('shell'); g = empty(); P = []; b = lambda r, l, s, ro=(0, 0, 0): P.append(ball(r, l, m, s, ro))
    b(.036, (0, -.045, .030), (.95, 1.75, .92)); b(.026, (0, -.105, .030), (.8, 1.3, .8)); b(.008, (0, -.145, .038), (.7, 2.2, .6))
    body = voxel(P, .0022, m, 3); body.parent = g
    for i in range(6): k = 1-.085*i; ball(.0305*k, (0, .025+.0265*i, .028-.0012*i), m, (1.05, .62, .92), (R(-16), 0, 0), g, 32); [ball(.010*k, (sx*.031*k, .030+.0265*i, .013), m, (.45, .8, 1.3), (0, R(sx*-25), 0), g, 14) for sx in (-1, 1)]
    for a in (-52, -26, 0, 26, 52): t = R(a); ball(.018, (.034*math.sin(t), .186+.026*math.cos(t), .014), m, (.62, 1.55, .20), (R(6), 0, -t), g, 20)
    for sx in (-1, 1):
        tube([(sx*.020, -.085, .024), (sx*.055, -.105, .034), (sx*.075, -.150, .036), (sx*.066, -.185, .034)], .0085, m, [1, .8, 1, 1.15], g); P = []; q = 1.12 if sx > 0 else .95; c = np.array([sx*.062, -.228, .032])
        P += [ball(.030*q, c, m, (.88, 1.35, .60), (0, 0, R(sx*8))), ball(.016*q, c+(sx*.010, -.046*q, 0), m, (.75, 2.0, .62), (0, 0, R(sx*-12))), ball(.011*q, c+(sx*-.022*q, -.034*q, .002), m, (.75, 2.3, .7), (0, 0, R(sx*-26)))]
        cl = voxel(P, .0020, m, 4); cl.parent = g
        for i in range(4): y = -.075+.026*i; tube([(sx*.028, y, .020), (sx*.066, y-.006+.008*i, .040), (sx*.098, y+.004+.012*i, .018), (sx*.112, y+.010+.014*i, .002)], .0040, m, [1.1, .9, .7, .35], g)
        tube([(sx*.008, -.135, .036), (sx*.030, -.20, .075), (sx*.075, -.24, .11), (sx*.150, -.20, .125)], .0019, m, [1.4, 1, .7, .3], g); tube([(sx*.012, -.128, .040), (sx*.016, -.140, .050)], .0030, m, parent=g); ball(.0052, (sx*.017, -.143, .052), M('black'), parent=g, seg=14)
    return g
def cake():
    g = empty(); r = .078; z = 0
    st = lathe('stand', [(.001, 0), (.055, 0), (.055, .004), (.012, .012), (.010, .055), (.10, .064), (.102, .070), (.001, .070)], M('steel'), parent=g, seg=64); z = .070
    for i in range(3): lathe('s', [(.001, z), (r, z), (r+.001, z+.010), (r, z+.021), (.001, z+.021)], M('sponge'), parent=g, seg=64); z += .021; (lathe('cr', [(.001, z), (r+.002, z), (r+.0045, z+.004), (r+.002, z+.008), (.001, z+.008)], M('cream'), parent=g, seg=64), ) if i < 2 else None; z += .008 if i < 2 else 0
    n = 96; V, Q = [], []; rs = np.random.RandomState(2); dr = np.interp(np.arange(n), np.arange(0, n+1, 6), np.r_[rs.uniform(.008, .046, 16), 0][list(range(16))+[0]]); prof = [(.0, .010, 0), (.7, .0105, 0), (.94, .009, 0), (1.03, .003, 0), (1.05, -.004, 0), (1.045, -.5, 1), (1.02, -1., 1), (1.0, -1., 1)]
    for k, dz, d in prof:
        for i in range(n): th = 2*math.pi*i/n; V.append((r*k*math.cos(th), r*k*math.sin(th), z+(dz if not d else -.004+dz*dr[i])))
    for j in range(len(prof)-1):
        for i in range(n): Q.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    o = mesh('ganache', V, Q, M('choc'), parent=g); s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1
    for i in range(8): a = 2*math.pi*i/8; c = empty((r*.74*math.cos(a), r*.74*math.sin(a), z+.010), parent=g); lathe('sw', [(.012, 0), (.013, .004), (.0095, .009), (.0100, .011), (.0055, .016), (.0015, .021)], M('cream'), parent=c, seg=20); ball(.0082, (0, 0, .024), M('cherry'), parent=c, seg=18)
    g['top'] = z+.010; return g
def sparkler(h=.10): g = empty(); tube([(0, 0, 0), (0, 0, h)], .0011, M('steel'), parent=g); b = ball(.0045, (0, 0, h), M('E#fff0c8:260'), parent=g, seg=10); return g
def bill():
    """the little tray with the bill"""
    g = empty(); boxm((.115, .20, .010), (0, 0, .006), M('black'), .004, parent=g); p = boxm((.080, .165, .0010), (.004, -.006, .0128), M('paper'), 0, (0, 0, R(5)), g)
    for i in range(9): boxm((.052 if i % 3 else .034, .0035, .0004), (.003, .060-.0135*i, .0136), M('#55504a'), 0, (0, 0, R(5)), g)
    boxm((.054, .0085, .0004), (.010, -.066, .0136), M('#1c1a18'), 0, (0, 0, R(5)), g); return g
