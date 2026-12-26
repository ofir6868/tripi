"""Shot E: the beach. t = 18.35..22.3 s. Units: the phone is 3.2 wide (about 41 units = 1 metre)."""
from ylib import *
from shot_a import mat, phone_mesh_ui, sky, obj
from tl import TOK
T0, T1 = 15.65, 19.55
IN, NEW = 16.0, 18.5
WP = [(15.65, 18.5), (16.0, 19.0), (18.5, 21.3), (19.5, 22.4)]
def sand():
    m, nt, N, L = C.new_mat('sandE'); b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .9; b.inputs['Specular IOR Level'].default_value = .2; tc = N.new('ShaderNodeTexCoord'); g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], s.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 52; mr.inputs[2].default_value = 66; L.new(s.outputs[1], mr.inputs[0])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 9; n.inputs['Detail'].default_value = 12; n.inputs['Roughness'].default_value = .75; L.new(tc.outputs['Object'], n.inputs['Vector']); r = N.new('ShaderNodeValToRGB'); L.new(n.outputs[0], r.inputs[0]); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[0].color = (.55, .38, .22, 1); r.color_ramp.elements[1].position = .65; r.color_ramp.elements[1].color = (.86, .70, .48, 1); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(mr.outputs[0], mx.inputs[0]); L.new(r.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.34, .24, .15, 1); L.new(mx.outputs[2], b.inputs['Base Color']); rr = N.new('ShaderNodeMapRange'); rr.inputs[3].default_value = .9; rr.inputs[4].default_value = .25; L.new(mr.outputs[0], rr.inputs[0]); L.new(rr.outputs[0], b.inputs['Roughness'])
    prev = None
    for sc_, st, di in ((.35, .5, .5), (2.2, .5, .12), (26, .7, .02)): q = N.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = sc_; q.inputs['Detail'].default_value = 6; L.new(tc.outputs['Object'], q.inputs['Vector']); p = N.new('ShaderNodeBump'); p.inputs['Strength'].default_value = st; p.inputs['Distance'].default_value = di; L.new(q.outputs[0], p.inputs['Height']); prev and L.new(prev.outputs[0], p.inputs['Normal']); prev = p
    L.new(prev.outputs[0], b.inputs['Normal']); return m
def sea_mat():
    m, nt, N, L = C.new_mat('seaE'); b = N['Principled BSDF']; g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], s.inputs[0]); tc = N.new('ShaderNodeTexCoord'); w = N.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = .035; w.inputs['Detail'].default_value = 4; L.new(tc.outputs['Object'], w.inputs['Vector'])
    def mth(op, a, c): n = N.new('ShaderNodeMath'); n.operation = op; [L.new(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', v) for i, v in enumerate((a, c))]; return n.outputs[0]
    y = mth('ADD', s.outputs[1], mth('MULTIPLY', mth('SUBTRACT', w.outputs[0], .5), 34)); mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 58; mr.inputs[2].default_value = 520; L.new(y, mr.inputs[0]); r = N.new('ShaderNodeValToRGB'); L.new(mr.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].color = (.42, .74, .66, 1); e[1].color = (.004, .085, .23, 1); x = e.new(.10); x.color = (.06, .52, .54, 1); x = e.new(.38); x.color = (.012, .26, .42, 1)
    fo = N.new('ShaderNodeTexNoise'); fo.inputs['Scale'].default_value = .22; fo.inputs['Detail'].default_value = 8; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.35, 1, 1); L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], fo.inputs['Vector']); foam = None
    for c, wd, th in ((62., 3.2, .40), (76., 2.0, .53), (97, 2.0, .57)): q = mth('MULTIPLY', mth('LESS_THAN', mth('ABSOLUTE', mth('SUBTRACT', y, c), 0), wd), mth('GREATER_THAN', fo.outputs[0], th)); foam = q if foam is None else mth('MAXIMUM', foam, q)
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(foam, mx.inputs[0]); L.new(r.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.93, .96, .96, 1); L.new(mx.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .12; L.new(mth('ADD', mth('MULTIPLY', foam, .7), .12), b.inputs['Roughness'])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .11; n.inputs['Detail'].default_value = 7; mp2 = N.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (.5, 1.2, 1); mp2.name = 'DRIFT'; L.new(tc.outputs['Object'], mp2.inputs[0]); L.new(mp2.outputs[0], n.inputs['Vector']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .45; bp.inputs['Distance'].default_value = 3.; L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); return m
def flipflop(col, strap, left):
    """one flip-flop lying at the origin, toe towards +Y, 10.4 long"""
    n = 48; s = -1 if left else 1; pts = []
    for i in range(n): a = 2*math.pi*i/n; y = 5.2*math.sin(a); u = (y+5.2)/10.4; w = 1.55+.62*math.sin(math.pi*clamp(u*.95+.12))**1.4*(.6+.75*u); x = w*math.cos(a)*(1 if abs(math.cos(a)) > .999 else 1); x = math.copysign(min(abs(x)*1.18, w), x); x += s*.35*math.sin(math.pi*u)*(-1 if x*s < 0 else .2); pts.append((x, y))
    def ex(p, z0, z1, bev, m):
        cu = bpy.data.curves.new('ff', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; sp = cu.splines.new('POLY'); sp.points.add(len(p)-1); [setattr(k, 'co', (*q, 0, 1)) for k, q in zip(sp.points, p)]; sp.use_cyclic_u = True; cu.extrude = (z1-z0)/2-bev; cu.bevel_depth = bev; cu.bevel_resolution = 3; cu.materials.append(m); o = bpy.data.objects.new('ff', cu); bpy.context.scene.collection.objects.link(o); o.location.z = (z0+z1)/2; return o
    obs = [ex([(x*.93, y*.96) for x, y in pts], .02, .62, .12, mat('sole', tuple(c*.45 for c in col), .6)), ex([(x*.93, y*.96) for x, y in pts], .5, .86, .10, mat('top', col, .75))]
    ms = mat('strap', strap, .35, coat=.2)
    for sd in (-1, 1):
        cu = bpy.data.curves.new('st', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('BEZIER'); sp.bezier_points.add(1); a, b = sp.bezier_points; a.co = (0, 2.7, .85); a.handle_right = (sd*.3, 2.5, 2.2); a.handle_left = (0, 2.7, .4); b.co = (sd*1.75, -1.7, .75); b.handle_left = (sd*1.75, -.2, 2.3); b.handle_right = (sd*1.75, -2.2, .4); cu.bevel_depth = .24; cu.bevel_resolution = 4; cu.use_fill_caps = True; cu.materials.append(ms); o = bpy.data.objects.new('st', cu); bpy.context.scene.collection.objects.link(o); obs.append(o)
    dg = bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update(); ms_ = []
    for o in obs: me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(o.matrix_world); q = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(q); ms_.append(q); bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in ms_]; bpy.context.view_layer.objects.active = ms_[0]; bpy.ops.object.join(); o = bpy.context.active_object; me = o.data; me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(40)); bpy.data.objects.remove(o); return me
def village(rnd):
    W_, B_, K_ = mat('vw', (.86, .85, .82), .8), mat('vb', (.02, .17, .56), .35, coat=.3), mat('rock', (.42, .29, .20), .9); V, D = [], []
    n = 150; x = np.linspace(-900, 1500, n*2); y = np.linspace(1050, 1900, n); X, Y = np.meshgrid(x, y); hill = lambda X, Y: 135*np.exp(-((X+260)/330)**2-((Y-1480)/300)**2)+120*np.exp(-((X-420)/420)**2-((Y-1600)/260)**2)-14
    rk = np.random.default_rng(2); Z = hill(X, Y); 
    for f, a in ((.012, 14), (.03, 6), (.08, 2.6)): 
        for _ in range(5): t = rk.uniform(0, 6.28); Z += a/2.5*np.sin(f*(X*math.cos(t)+Y*math.sin(t))+rk.uniform(0, 6))*np.clip((Z+14)/60, 0, 1)
    i = np.arange(X.size).reshape(X.shape); merged('hill', np.stack([X, Y, Z], -1), np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4), K_, True)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=32, ring_count=16); dm = bpy.context.active_object; dm.data.materials.append(B_); bpy.ops.object.shade_smooth()
    for _ in range(430):
        xx, yy = rnd.gauss(-250, 170), rnd.uniform(1200, 1470); z = float(hill(xx, yy)); 
        if z < 14: continue
        w, d, h = rnd.uniform(22, 44), rnd.uniform(22, 40), rnd.uniform(18, 34); V.append((xx, yy, z-14, w, d, h+14, rnd.uniform(-.25, .25)))
        if rnd.random() < .09: o = obj('dome', dm.data, (xx, yy-1, z+h)); o.scale = (min(w, d)*.44,)*3
    bpy.data.objects.remove(dm); cubes('houses', V, W_)
def cam_at(t):
    g_ = t; t = warp(t, WP)
    p = path([(18.3, (0, -13, 9)), (19.0, (.6, -10.4, 6.6), 2.4), (21.5, (-.4, -9.6, 6.1), 1.), (22.4, (0, -9.4, 6.0), 1.5)], t); g = path([(18.3, (0, 34, 42)), (18.62, (0, 20, 22), 1.6), (19.02, (0, 4, 2.7), 2.), (21.5, (0, 4, 2.9), 1.), (22.4, (0, 3, 3.0), 1.5)], t); r = path([(18.3, -9), (19.0, 1.4), (21.7, -.6, 1.), (22.4, 0)], t); sh = .03
    if g_ > IN: a = .22; p = (p[0], p[1], p[2]+a*math.exp(-9*(g_-IN))*math.sin(46*(g_-IN)))
    return tuple(a+sh*fbm(t*1.2, i) for i, a in enumerate(p)), tuple(a+sh*fbm(t, i+5) for i, a in enumerate(g)), r+.2*fbm(t, 9)
def build(W, H, spp, shutter=.5, light=False):
    rnd = random.Random(4); sc = setup(W, H, spp, expo=-.1, look='AgX - High Contrast', shutter=shutter); sky(sc, el=38, az=-150, strength=.10); s, d = sun(sc, 38, 236, 7.4, (1, .90, .74), .55)
    n = 260; x = np.linspace(-130, 130, n); y = np.linspace(-30, 90, n); X, Y = np.meshgrid(x, y); Z = .55*np.sin(X*.11+.6*np.sin(Y*.07))*np.sin(Y*.13+1.)*.7-np.clip(Y-44, 0, None)*.16; Z *= np.clip((np.hypot(X, Y)-4)/14, .05, 1); i = np.arange(n*n).reshape(n, n); merged('sand', np.stack([X, Y, Z], -1), np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4), sand(), True)
    cubes('sea', [(0, 8000, -2.9, 40000, 16000, .3, 0)], sea_mat()); village(rnd); haze_ = (.55, .72, .88)
    for k in ('vw', 'vb', 'rock'): haze(bpy.data.materials[k], haze_, 5200)
    tilt = math.radians(38); body, scr = phone_mesh_ui((3.2, 6.7, .30), TEX+'/app.png', 1.15, (0, 0, 0)); ph = bpy.data.objects.new('PH', None); sc.collection.objects.link(ph); [setattr(o, 'parent', ph) for o in (body, scr)]
    st = mat('wood', (.48, .27, .12), .55, coat=.2); bpy.ops.mesh.primitive_cylinder_add(radius=3.9, depth=.55, vertices=64, location=(.5, 4.3, 2.3), rotation=(math.radians(64), 0, 0)); o = bpy.context.active_object; md = o.modifiers.new('b', 'BEVEL'); md.width = .12; md.segments = 3; o.data.materials.append(st); bpy.ops.object.shade_smooth(); bpy.ops.mesh.primitive_cylinder_add(radius=3.55, depth=.6, vertices=64, location=(.5, 4.3, 2.3), rotation=(math.radians(64), 0, 0)); o = bpy.context.active_object; o.data.materials.append(mat('paint', (.86, .13, .05), .45, coat=.3)); bpy.ops.object.shade_smooth()      # matka racket holding the phone up
    hb = cubes('handle', [(0, 0, 3.5, .95, .62, 4.4, 0)], st); hb.location = (.5, 4.3, 2.3); hb.rotation_euler = Euler((math.radians(-26), 0, 0)).to_matrix().to_4x4().to_euler(); hb.rotation_euler = (Matrix.Rotation(math.radians(-26), 3, 'X') @ Matrix.Rotation(math.radians(48), 3, 'Y')).to_euler(); md = hb.modifiers.new('b', 'BEVEL'); md.width = .22; md.segments = 4; bpy.ops.mesh.primitive_uv_sphere_add(radius=.8, segments=48, ring_count=24, location=(4.3, .6, .95)); ball = bpy.context.active_object; ball.data.materials.append(mat('ball', (.02, .02, .025), .4, coat=.3)); bpy.ops.object.shade_smooth()
    cols = [((.95, .30, .06), (.98, .95, .9)), ((.03, .35, .62), (.95, .95, .95)), ((.95, .72, .08), (.1, .1, .12)), ((.05, .50, .36), (.95, .9, .8)), ((.82, .10, .30), (.98, .96, .92)), ((.9, .88, .82), (.05, .2, .5)), ((.08, .08, .1), (.95, .35, .1)), ((.30, .16, .55), (.9, .9, .92))]
    spot = [(-7.2, 9, 24), (8.6, 10.5, -30), (-13.5, 21, 8), (2.6, 21, -14), (15, 24, 22), (-5.5, 32, -20), (8.5, 34, 10), (-18, 36, 34)]
    for (cx, cy, a), (c1, c2) in zip(spot, cols):
        for l in (0, 1):
            me = flipflop(c1, c2, l); q = math.radians(a+rnd.uniform(-22, 22)); ox = (-2.6 if l else 2.6); o = obj('ff', me, (cx+ox*math.cos(q)+rnd.uniform(-.6, .6), cy+ox*math.sin(q)+rnd.uniform(-1.4, 1.4), .0), q); o.rotation_euler = (rnd.uniform(-.06, .06), rnd.uniform(-.08, .08), q)
            if (cx, l) in ((8.6, 1), (-5.5, 0)): o.rotation_euler[1] = math.pi*.94; o.location.z = 1.5
    # a striped towel under the phone, a slice of watermelon, two sails
    n_ = 60; X, Y = np.meshgrid(np.linspace(-7.5, 7.5, n_), np.linspace(-9, 6.5, n_)); Z = .16+(.10*np.sin(X*.9+Y*.35)*np.sin(Y*.6)+.05*np.sin(X*2.3-Y))*np.clip((np.maximum(np.abs(X)-2.0, np.abs(Y+1.5)-3.6))/1.6, 0, 1); i = np.arange(n_*n_).reshape(n_, n_); m, nt, N, L = C.new_mat('towel'); b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .95; tc = N.new('ShaderNodeTexCoord'); w = N.new('ShaderNodeTexWave'); w.bands_direction = 'X'; w.inputs['Scale'].default_value = .16; L.new(tc.outputs['Object'], w.inputs['Vector']); r = N.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; L.new(w.outputs[0], r.inputs[0]); q = r.color_ramp.elements; q[0].color = (.92, .90, .84, 1); q[1].position = .5; q[1].color = (.03, .28, .52, 1); L.new(r.outputs[0], b.inputs['Base Color']); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 60; bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .6; bp.inputs['Distance'].default_value = .05; L.new(tc.outputs['Object'], nz.inputs['Vector']); L.new(nz.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); tw = merged('towel', np.stack([X, Y, Z], -1), np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4), m, True); tw.rotation_euler = (0, 0, math.radians(-7)); md = tw.modifiers.new('s', 'SOLIDIFY'); md.thickness = .12
    sail = mat('sail', (.95, .94, .90), .7); [cubes(f'b{k}', [(x, y, -2, 26, 8, 6, .2)], sail) and merged(f's{k}', [(x-11, y, 6), (x+12, y, 6), (x+2, y, 46)], [(0, 1, 2)], sail) for k, (x, y) in enumerate(((255, 900), (110, 1010)))]
    # umbrella pole and shade
    um = mat('umA', (.93, .30, .08), .8); uw = mat('umB', (.95, .92, .85), .8); V, F, mi = [(-44, 66, 41)], [], []
    for i in range(33): a = 2*math.pi*i/32; V.append((-44+26*math.cos(a), 66+26*math.sin(a), 31))
    me = bpy.data.meshes.new('um'); me.from_pydata(V, [], [(0, i+1, i+2) for i in range(32)]); o = bpy.data.objects.new('um', me); sc.collection.objects.link(o); me.materials.append(um); me.materials.append(uw); [setattr(p, 'material_index', (p.index//4) % 2) for p in me.polygons]; cubes('pole', [(-44, 66, 0, .9, .9, 41, 0)], uw)
    fill = area(sc, (-3, -14, 9), (0, 0, 2), 8, 900, (1, .9, .78)); cam = camera(sc, 22, 5.6)
    fd = feed(random.Random(31)); S = [(slab(next(fd), .05, 1.), i*2.9, rnd.gauss(0, 6)) for i in range(46)]; new = slab('end', .10, 1.)
    P0 = Vector((0, .3, 2.2)); up = Vector((0, math.sin(tilt)*-1, math.cos(tilt)))
    BK = [(TOK-.42, (15.5, -3.2, 5.2)), (TOK, (3.2, 3.75, 3.7), 1.1), (TOK+.5, (4.75, .85, .95), 2.6), (TOK+.75, (4.4, .65, .95), .55), (TOK+.875, (4.32, .61, .95), .12), (TOK+1.0, (4.3, .6, .95), .0)]
    def ball_at(t):                                                                 # a matkot ball: tok on the racket, two hops, rest
        if t <= BK[0][0]: return (40, -20, 5)
        for (a, p, *_), (b, q, h) in zip(BK, BK[1:]):
            if t <= b: k = (t-a)/(b-a); return (lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)+4*h*k*(1-k))
        return BK[-1][1]
    def fr(t, f):
        key(ball, f, loc=ball_at(t), rot=(-9*min(t, TOK+1), 0, 0))
        p, g, r = cam_at(t); aim(cam, f, p, g, r, focus=(Vector(p)-Vector((0, 0, 2.2))).length, lens=22); v = t-IN; hop = .5*abs(math.sin(9*v))*math.exp(-5*v) if v > 0 else 0; sq = .10*math.exp(-9*v)*math.sin(38*v) if v > 0 else 0; sq += .022*math.exp(-9*(t-TOK))*math.sin(44*(t-TOK)) if t > TOK else 0
        key(ph, f, loc=(0, 0, 2.05+hop), rot=(tilt+sq, .02+sq*.6, .03))
        tot = 46*2.9; go = clamp((t-15.62)/(IN-15.62))**1.25*(tot+6)
        for b, s_, yw in S:
            u = s_-go+4
            if u <= 0: key(b, f, loc=(0, .3, 1.9), scl=.001); continue
            k = clamp(u/9); sc_ = .42+.95*clamp(u/40); w = P0+up*min(u, 6)*.55+Vector((3.5*math.sin(u*.05)*clamp(u/30), max(0, u-3)*.62, max(0, u-3)*.92)); key(b, f, loc=tuple(w), rot=(0, 0, math.radians(yw)), scl=sc_*eout(k, 1.5))
        n = t-NEW; k = spring(n, 2.6, 11.) if n > 0 else 0; z = ein(clamp((t-19.30)/.20), 1.8); key(new, f, loc=(0, -.8-6.7*z, 5.6+1.2*k-.7*z), rot=(math.radians(-14), 0, .05*(1-z)), scl=max(.001, .62*k+.35*z))
    animate(T0, T1, fr); return sc
if __name__ == '__main__':
    a = C.args_after_dashes(); O, W, H, SPP = a[0], int(a[1]), int(a[2]), int(a[3]); sc = build(W, H, SPP, shutter=float(os.environ.get('SHUTTER', '.5'))); render(sc, eval(a[4]), O, 'e')
