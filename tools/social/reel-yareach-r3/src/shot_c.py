"""Shot C: thin air, stars, the Earth's edge. t = 8.35..11.75 s. Earth radius = 1000 units, slabs in metres."""
from ylib import *
from shot_a import mat
T0, T1 = 7.3, 9.65
WP = [(7.35, 9.84), (8.0, 10.17), (9.35, 11.9), (9.75, 12.35)]
HERO = [(70, 'h7', 1.06)]; TS = {'h7': 7.80}
R = 1000.
def stars(sc, dens=1.):
    N, L = sc.world.node_tree.nodes, sc.world.node_tree.links; tc = N.new('ShaderNodeTexCoord'); out = N['Background'].inputs[0]; add = None
    for sc_, th, st in ((190, .16, 3.0), (95, .115, 7.0)):
        v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = sc_; L.new(tc.outputs['Generated'], v.inputs['Vector']); m = N.new('ShaderNodeMapRange'); m.inputs[1].default_value = th; m.inputs[2].default_value = 0; m.inputs[3].default_value = 0; m.inputs[4].default_value = 1; L.new(v.outputs['Distance'], m.inputs[0]); s = N.new('ShaderNodeSeparateColor'); L.new(v.outputs['Color'], s.inputs[0]); p = N.new('ShaderNodeMath'); p.operation = 'POWER'; L.new(s.outputs[0], p.inputs[0]); p.inputs[1].default_value = 9; q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; L.new(p.outputs[0], q.inputs[0]); L.new(m.outputs[0], q.inputs[1]); r = N.new('ShaderNodeMath'); r.operation = 'MULTIPLY'; L.new(q.outputs[0], r.inputs[0]); r.inputs[1].default_value = st*dens
        if add is None: add = r.outputs[0]
        else: k = N.new('ShaderNodeMath'); L.new(add, k.inputs[0]); L.new(r.outputs[0], k.inputs[1]); add = k.outputs[0]
    L.new(add, out); N['Background'].inputs[1].default_value = 1.
def earth(sc, r=R, rot=(0, 0, 0), light=1.):
    """day map + clouds + relief + sea shine, and a shell that glows like air at the limb. Children of one empty."""
    e = bpy.data.objects.new('Earth', None); sc.collection.objects.link(e)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=256, ring_count=128); o = bpy.context.active_object; bpy.ops.object.shade_smooth(); o.parent = e; o.rotation_euler = rot
    m, nt, N, L = C.new_mat('earth'); b = N['Principled BSDF']
    def im(f, nc=False): t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TEX}/{f}'); t.interpolation = 'Cubic'; nc and setattr(t.image.colorspace_settings, 'name', 'Non-Color'); return t
    d, w, bu, cl = im('2_no_clouds_4k.jpg'), im('water_4k.png', 1), im('elev_bump_4k.jpg', 1), im('fair_clouds_4k.png'); g = N.new('ShaderNodeHueSaturation'); g.inputs['Saturation'].default_value = 1.25; g.inputs['Value'].default_value = 1.25; L.new(d.outputs[0], g.inputs['Color'])
    sea = N.new('ShaderNodeMix'); sea.data_type = 'RGBA'; k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = .62; L.new(w.outputs[0], k.inputs[0]); L.new(k.outputs[0], sea.inputs[0]); L.new(g.outputs[0], sea.inputs[6]); sea.inputs[7].default_value = (.008, .085, .20, 1)
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; a = N.new('ShaderNodeMath'); a.operation = 'POWER'; a.inputs[1].default_value = .8; L.new(cl.outputs['Alpha'], a.inputs[0]); L.new(a.outputs[0], mx.inputs[0]); L.new(sea.outputs[2], mx.inputs[6]); mx.inputs[7].default_value = (.95, .95, .97, 1); L.new(mx.outputs[2], b.inputs['Base Color'])
    rg = N.new('ShaderNodeMath'); rg.operation = 'MULTIPLY_ADD'; L.new(w.outputs[0], rg.inputs[0]); rg.inputs[1].default_value = -.45; rg.inputs[2].default_value = .85; L.new(rg.outputs[0], b.inputs['Roughness']); b.inputs['Specular IOR Level'].default_value = .35
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; bp.inputs['Distance'].default_value = r*.004; ad = N.new('ShaderNodeMath'); L.new(bu.outputs[0], ad.inputs[0]); L.new(cl.outputs['Alpha'], ad.inputs[1]); L.new(ad.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); o.data.materials.append(m)
    # air: brightness from the height of the sight line above the ground
    rs = r*1.07; bpy.ops.mesh.primitive_uv_sphere_add(radius=rs, segments=256, ring_count=128); s = bpy.context.active_object; bpy.ops.object.shade_smooth(); s.parent = e; m, nt, N, L = C.new_mat('air'); N.remove(N['Principled BSDF']); ge = N.new('ShaderNodeNewGeometry')
    def vm(op, a, c): n = N.new('ShaderNodeVectorMath'); n.operation = op; L.new(a, n.inputs[0]); hasattr(c, 'links') and L.new(c, n.inputs[1]) or (not hasattr(c, 'links') and setattr(n.inputs[1], 'default_value', c)); return n
    def mt(op, a, c=0., d=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((a, c, d)):
            if v is None: continue
            if hasattr(v, 'links'): L.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[0]
    nv = vm('DOT_PRODUCT', ge.outputs['Normal'], ge.outputs['Incoming']).outputs['Value']; bb = mt('MULTIPLY', mt('SQRT', mt('SUBTRACT', 1., mt('MULTIPLY', nv, nv))), rs/r); h = mt('SUBTRACT', bb, 1.)                 # >0 above the ground
    out = mt('EXPONENT', mt('MULTIPLY', h, -95.)); inn = mt('POWER', mt('MAXIMUM', bb, 0.), 26.); isout = mt('GREATER_THAN', h, 0.); I = mt('ADD', mt('MULTIPLY', out, isout), mt('MULTIPLY', mt('MULTIPLY', inn, .55), mt('SUBTRACT', 1., isout)))
    sd = N.new('ShaderNodeCombineXYZ'); sd.name = 'SUN'; dn = vm('DOT_PRODUCT', ge.outputs['Normal'], sd.outputs[0]).outputs['Value']; day = mt('MINIMUM', mt('MAXIMUM', mt('MULTIPLY_ADD', dn, 2.2, .55), 0.), 1.); I = mt('MULTIPLY', I, day); front = mt('SUBTRACT', 1., ge.outputs['Backfacing']); I = mt('MULTIPLY', I, front)
    em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (.17, .45, 1., 1); L.new(mt('MULTIPLY', I, 2.4*light), em.inputs[1]); tr = N.new('ShaderNodeBsdfTransparent'); aa = N.new('ShaderNodeAddShader'); L.new(em.outputs[0], aa.inputs[0]); L.new(tr.outputs[0], aa.inputs[1]); L.new(aa.outputs[0], N['Material Output'].inputs[0]); s.data.materials.append(m); s.visible_shadow = False; s.visible_diffuse = False
    return e, o, sd
def globe_rot(lat, lon):
    """rotation that brings lat/lon (degrees) to the top of the sphere (+Z), north away from the camera (+Y)"""
    return (Matrix.Rotation(math.radians(lat-90)*-1, 3, 'X').inverted() @ Matrix.Rotation(math.radians(-lon-90), 3, 'Z')).to_euler()
def satellite(sc):
    """a small satellite: gold body, blue wings, dish"""
    g, w, p, d = mat('gold', (.95, .62, .18), .28, metal=1.), mat('swht', (.85, .85, .86), .4), mat('cells', (.02, .05, .22), .18, coat=.8), mat('frame', (.6, .6, .62), .35, metal=1.); e = bpy.data.objects.new('SAT', None); sc.collection.objects.link(e); O = [cubes('sb', [(0, 0, -.8, 1.3, 1.3, 1.8, 0)], g), cubes('sm', [(0, 0, 0, 9.6, .07, .07, 0)], d)]
    B = [(s*(1.9+i*1.32), 0, -.78, 1.22, .05, 1.6, 0) for s in (-1, 1) for i in range(3)]; O += [cubes('sp', B, p), cubes('sf', [(x, .03, z-.05, a+.1, .03, h+.1, 0) for x, _, z, a, _, h, _ in B], d)]
    bpy.ops.mesh.primitive_cone_add(radius1=.75, radius2=.05, depth=.35, location=(0, -.95, .2), rotation=(math.radians(-90), 0, 0), vertices=48); o = bpy.context.active_object; o.data.materials.append(w); bpy.ops.object.shade_smooth(); O.append(o)
    for o in O: o.parent = e
    return e
ZK = [(8.3, -30), (8.78, 20.2, 2.4), (9.72, 20.7, 1.), (10.15, 70.4, 2.6), (11.9, 71.0, 1.), (12.35, 170, 2.6)]
def cam_at(t):
    zf = lambda u: path(ZK, warp(u, WP)); pb = pull(zf, t); t = warp(t, WP)
    z = path(ZK, t); x = path([(8.3, 0), (8.78, -1.4), (9.72, -1.0, 1.), (10.15, 1.3), (11.9, .8, 1.), (12.35, 0)], t); y = path([(8.3, -12), (8.78, -12.2), (9.72, -11.2, 1.), (10.15, -14.4), (11.9, -13.2, 1.), (12.35, -13)], t)
    dz = path([(8.3, -1.), (8.78, -1.2), (9.72, -1.4), (10.15, -1.6), (11.9, -1.9), (12.35, 5)], t); r = path([(8.3, 5), (8.78, -1.5), (9.72, -.4, 1.), (9.95, 5), (10.15, 1.2), (11.9, .3, 1.), (12.35, -5)], t); sh = .035
    return (x+sh*fbm(t*1.3, 1), y-pb+sh*fbm(t*1.1, 2), z+.9+sh*fbm(t*1.2, 3)), (sh*fbm(t, 4), 0, z+dz+sh*fbm(t, 5)), r+.25*fbm(t*.9, 6)
def alt(t): return path([(8.3, .07), (8.78, .10), (9.72, .115, 1.), (10.15, .52, 2.4), (11.9, .60, 1.), (12.35, 1.6, 2.4)], t)
def build(W, H, spp, shutter=.5, light=False):
    sc = setup(W, H, spp, expo=0, shutter=shutter); stars(sc); s, d = sun(sc, 26, 118, 5.2, (1, .95, .88), .5)
    e, o, sd = earth(sc, rot=globe_rot(33, 31)); [setattr(sd.inputs[i], 'default_value', d[i]) for i in range(3)]
    import ylib
    for L_ in (ylib.DECK, ylib.FK, ylib.EX): L_[:] = [{'f17': 'x5', 's0': 'f22'}.get(k, k) for k in L_]
    tw_ = tower(-320, 260, HERO, seed=13, glow=.05, deck=(36, 45), shorts=('m10',)); print('KEYS', [(round(d['z']), d['key']) for d in tw_ if -40 < d['z'] < 60]); LV = prep(tw_, TS)
    fill = area(sc, (0, -14, 0), (0, 0, 0), 7, 2300, (1, .93, .84)); es = area(sc, (0, 6, -30), (0, 0, 0), 30, 9000, (.35, .6, 1.)); cam = camera(sc, 24, 5.6); sat = satellite(sc)
    def fr(t, f):
        p, tg, r = cam_at(t); aim(cam, f, p, tg, r, focus=max(4, -p[1]-.6), lens=24); q0 = (p[0]-5, p[1]-1.5, p[2]+3); key(fill, f, loc=q0, rot=(Vector((0, 0, tg[2]))-Vector(q0)).to_track_quat('-Z', 'Y').to_euler()); key(es, f, loc=(0, 10, tg[2]-26), rot=(math.radians(180+20), 0, 0)); tw = warp(t, WP); a = alt(tw); ey = path([(8.3, .10), (9.72, .12), (10.15, .95, 2.4), (11.9, 1.05, 1.), (12.35, 1.3)], tw); key(e, f, loc=(R*path([(9.72, 0), (10.15, -.22), (12.35, -.3)], tw), R*ey, tg[2]-R*(1+a))); slams(t, f, tw_, LV, TS, ('h7',)); u = t-7.85; key(sat, f, loc=(-14+17*u, 17, 75.5+1.2*u), rot=(.35+.10*u, .25*u, -.5+.22*u))
    animate(T0, T1, fr); return sc
if __name__ == '__main__':
    a = C.args_after_dashes(); O, W, H, SPP = a[0], int(a[1]), int(a[2]), int(a[3]); sc = build(W, H, SPP, shutter=float(os.environ.get('SHUTTER', '.5'))); render(sc, eval(a[4]), O, 'c')
