"""Clay puppets that can act (bpy, Cycles). Head = analytic surface, so eyes/brows/mouth/sweat sit exactly on it.
Face params per frame: gaze(yaw,pitch deg) lid lidlow brow browtilt mouth(w,curve,open,teeth,dz,wob) flush, head yaw/pitch/roll."""
import bpy, math, random
import numpy as np
from mathutils import Vector, Matrix, Euler
R = math.radians
def sc(): return bpy.context.scene
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(((x+.055)/1.055)**2.4 if x > .04045 else x/12.92 for x in c)+(1.,)
_m = {}; BOIL = []; SSS = False
def clay(col, rough=.5, bump=.25, coat=0., sss=.12, scale=5., emit=0., metal=0., attr=False):
    k = (col, rough, bump, coat, sss, scale, emit, metal, attr)
    if k in _m: return _m[k]
    m = bpy.data.materials.new('clay'+col); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
    b = N['Principled BSDF']; b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Metallic'].default_value = metal
    if sss and SSS: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.08, .03, .02)
    if emit: b.inputs['Emission Color'].default_value = lin(col); b.inputs['Emission Strength'].default_value = emit
    if attr:                                     # vertex paint: stubble / blush, plus a flush amount
        a = N.new('ShaderNodeAttribute'); a.attribute_name = 'paint'
        L.new(a.outputs['Color'], b.inputs['Base Color'])
    if bump:
        tc = N.new('ShaderNodeTexCoord'); n1 = N.new('ShaderNodeTexNoise'); n1.noise_dimensions = '4D'
        n1.inputs['Scale'].default_value = scale; n1.inputs['Detail'].default_value = 5; n1.inputs['Roughness'].default_value = .55
        L.new(tc.outputs['Object'], n1.inputs['Vector']); BOIL.append(n1)
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .05
        L.new(n1.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    _m[k] = m; return m
def printed(path, tile, off=(0, 0), rough=.8):
    k = ('print', path, off)
    if k in _m: return _m[k]
    m = clay('#ffffff', rough, .22, 0, 0, 7.013); nt = m.node_tree; N, L = nt.nodes, nt.links; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1/tile,)*3; mp.inputs['Location'].default_value = (.5+off[0], .5, off[1]); L.new(tc.outputs['Object'], mp.inputs[0])
    t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); t.projection = 'BOX'; t.projection_blend = .25; L.new(mp.outputs[0], t.inputs[0]); L.new(t.outputs[0], N['Principled BSDF'].inputs['Base Color']); _m[k] = m; return m
def boil(step):
    for n in BOIL: n.inputs['W'].default_value = step*.035
def link(me, name, mat, parent=None, smooth=True):
    if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    o = bpy.data.objects.new(name, me); sc().collection.objects.link(o)
    if mat: me.materials.append(mat)
    o.parent = parent; return o
def mesh(name, v, f, mat, parent=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, p)) for p in v], [], [list(map(int, q)) for q in f]); me.update()
    return link(me, name, mat, parent, smooth)
def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); sc().collection.objects.link(o); o.location = loc; o.parent = parent; return o
_sph = {}
def _unit(seg, ring):
    if (seg, ring) not in _sph:
        v = [(0, 0, 1)]+[(math.sin(math.pi*j/ring)*math.cos(2*math.pi*i/seg), math.sin(math.pi*j/ring)*math.sin(2*math.pi*i/seg), math.cos(math.pi*j/ring)) for j in range(1, ring) for i in range(seg)]+[(0, 0, -1)]
        q = lambda j, i: 1+(j-1)*seg+i % seg; L = len(v)-1
        f = [(0, q(1, i), q(1, i+1)) for i in range(seg)]+[(q(j, i), q(j+1, i), q(j+1, i+1), q(j, i+1)) for j in range(1, ring-1) for i in range(seg)]+[(q(ring-1, i), L, q(ring-1, i+1)) for i in range(seg)]
        _sph[(seg, ring)] = (np.array(v), f)
    return _sph[(seg, ring)]
def sphere(name, r, loc, mat, parent=None, scale=(1, 1, 1), rot=(0, 0, 0), seg=28, ring=16):
    v, f = _unit(seg, ring); me = bpy.data.meshes.new(name); me.from_pydata((v*r).tolist(), [], f); me.update(); o = link(me, name, mat, parent)   # data API: no ops, builds in ms
    o.location = loc; o.scale = scale; o.rotation_euler = rot; return o
def box(name, size, loc, mat, parent=None, bevel=.03, rot=(0, 0, 0), seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.active_object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        md = o.modifiers.new('b', 'BEVEL'); md.width = min(bevel, min(size)*.49); md.segments = seg; bpy.ops.object.shade_smooth()
    o.data.materials.append(mat); o.parent = parent; o.location = loc; o.rotation_euler = rot; return o
def cyl(name, r, d, loc, mat, parent=None, rot=(0, 0, 0), bevel=.01, seg=40):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=d); o = bpy.context.active_object; o.name = name
    if bevel: md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 3; md.limit_method = 'ANGLE'
    bpy.ops.object.shade_smooth(); o.data.materials.append(mat); o.parent = parent; o.location = loc; o.rotation_euler = rot; return o
def tube(name, pts, r, mat, parent=None, radii=None, closed=False, bez=True):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.use_fill_caps = True
    cu.resolution_u = 8
    o = bpy.data.objects.new(name, cu); sc().collection.objects.link(o); cu.materials.append(mat); o.parent = parent
    set_tube(o, pts, radii, closed, bez); return o
def set_tube(o, pts, radii=None, closed=False, bez=True):
    cu = o.data; cu.splines.clear(); s = cu.splines.new('NURBS' if bez else 'POLY'); s.points.add(len(pts)-1)
    for i, p in enumerate(pts): s.points[i].co = (*map(float, p), 1); s.points[i].radius = radii[i] if radii is not None else 1
    s.use_cyclic_u = closed
    if bez: s.order_u = min(4, len(pts)); s.use_endpoint_u = not closed
def lathe(name, prof, mat, parent=None, sy=.8, n=40):
    """prof: list of (r,z). Elliptic section."""
    v, f = [], []
    for r, z in prof:
        for i in range(n): a = 2*math.pi*i/n; v.append((r*math.cos(a), r*sy*math.sin(a), z))
    for j in range(len(prof)-1):
        for i in range(n): f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    f.append(tuple(range(n))[::-1]); f.append(tuple(range((len(prof)-1)*n, len(prof)*n)))
    return mesh(name, v, f, mat, parent)
def smooth_prof(pts, k=6):
    from scipy.interpolate import PchipInterpolator
    p = np.array(pts, float); t = np.arange(len(p)); q = np.linspace(0, len(p)-1, (len(p)-1)*k+1)
    return np.stack([PchipInterpolator(t, p[:, i])(q) for i in (0, 1)], 1).tolist()

class Head:
    E = .86
    def __init__(s, a, b, d, jaw): s.a, s.b, s.d, s.k = a, b, d, jaw
    def pt(s, u, v, w, g=1.):
        e = s.E; q = lambda c: math.copysign(abs(c)**e, c)
        W = q(w); return (g*s.a*(1-s.k*W)*q(u), g*s.d*q(v), g*s.b*W)
    def y(s, x, z, g=1.):
        e = 1/s.E; W = max(-.999, min(.999, z/(g*s.b))); w = abs(W)**e
        u = min(.999, abs(x)/(g*s.a*(1-s.k*W)))**e
        return -g*s.d*max(0., 1-w*w-u*u)**(.5*s.E)
    def grid(s, g=1., nu=64, nv=44):
        v = []; f = []
        for j in range(nv+1):
            th = math.pi*j/nv
            for i in range(nu):
                ph = 2*math.pi*i/nu; v.append((math.sin(th)*math.cos(ph), math.sin(th)*math.sin(ph), math.cos(th)))
        for j in range(nv):
            for i in range(nu): f.append((j*nu+i, (j+1)*nu+i, (j+1)*nu+(i+1) % nu, j*nu+(i+1) % nu))
        return v, f

class Puppet:
    def __init__(s, name, loc, yaw, P):
        s.P = P; s.root = empty(name, loc); s.root.rotation_euler = (0, 0, R(yaw)); s.yaw = yaw; s.name = name
        s.scale = P.get('scale', 1.); s.root.scale = (s.scale,)*3
        s.body = empty('body', (0, 0, 0), s.root)
        s.H = Head(*P.get('head', (.5, .56, .48, .1)))
        hz = P.get('hz', 2.05); s.hz = hz
        s.head = empty('head', (0, 0, hz), s.body)
        s.skin = P['skin']; s.sk = clay(s.skin, .5, .22, sss=.2)
        s._head(); s._eyes(); s._brow(); s._mouthinit()
        s.drops = []; s._torso(); s.arms = {}
        s.pose()
    # ---------------------------------------------------------------- build
    def _head(s):
        H, P = s.H, s.P; v0, f = H.grid(); v = [H.pt(*p) for p in v0]
        o = mesh('skull', v, f, clay(s.skin, .5, .22, sss=.2, attr=True), s.head); s.skull = o
        s.vv = np.array(v); s.att = o.data.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT'); s.paint(0)
        nr = P.get('nose', (.1, .13, .1)); nz = P.get('nosez', -.06)
        s.nose = sphere('nose', 1, (0, H.y(0, nz)-nr[1]*.35, nz), clay(P.get('nosecol', s.skin), .45, .15, sss=.2), s.head, nr)
        for sx in (-1, 1):
            e = sphere('ear', 1, (sx*H.a*.99, .03, -.02), s.sk, s.head, (.065, .1, .14), (0, R(sx*12), R(sx*-18)))
            sphere('earin', 1, (sx*(H.a*.99+.035), -.02, -.02), clay(P.get('nosecol', s.skin), .5, .1, sss=.2), s.head, (.04, .055, .085), (0, R(sx*12), R(sx*-18)))
    def paint(s, flush):
        base = np.array(lin(s.skin)[:3]); x, y, z = s.vv.T; c = np.tile(base, (len(x), 1)); H = s.H
        st = s.P.get('stubble')
        if st:
            m = np.clip((-.02-z-.10*np.exp(-((np.abs(x)-.0)/.12)**2)*0 + .25*np.clip(np.abs(x)-.3, 0, 1)*3)/.12, 0, 1)*np.clip((.25-y)/.15, 0, 1)
            c = c*(1-m[:, None]*st[1])+np.array(lin(st[0])[:3])*m[:, None]*st[1]
        ch = np.exp(-(((np.abs(x)-.27)/.1)**2+((z+.1)/.08)**2))*(y < 0)*(s.P.get('blush', .25)+.4*flush)
        ch = np.maximum(ch, flush*.55*np.clip(.6+z*.8, 0, 1)); red = np.array(lin('#e0442e')[:3])
        c = c*(1-ch[:, None])+red*ch[:, None]
        s.att.data.foreach_set('color', np.concatenate([c, np.ones((len(x), 1))], 1).ravel().astype(np.float32)); s.skull.data.update()
        s._fl = flush
    def _eyes(s):
        P = s.P; r = P.get('eyer', .145); ex, ez = P.get('eyex', .185), P.get('eyez', .1); s.eye = []; s.r = r
        white, iris, pup = clay('#f7f4ec', .12, 0, .8, 0), clay(P.get('iris', '#5a3a22'), .15, 0, .8, 0), clay('#0b0a0c', .08, 0, 1., 0)
        for sx in (-1, 1):
            c = empty('eyec', (sx*ex, s.H.y(ex, ez)+r*P.get('sunk', .42), ez), s.head)
            seg, ring = 40, 44; v, f, mi = [], [], []
            for j in range(ring+1):
                th = math.pi*j/ring
                for i in range(seg): ph = 2*math.pi*i/seg; v.append((r*math.sin(th)*math.cos(ph), -r*math.cos(th), r*math.sin(th)*math.sin(ph)))
            pa, ia = P.get('pupil', 15), P.get('irisa', 29)
            for j in range(ring):
                d = 180*(j+.5)/ring
                for i in range(seg): f.append((j*seg+i, j*seg+(i+1) % seg, (j+1)*seg+(i+1) % seg, (j+1)*seg+i)); mi.append(2 if d < pa else 1 if d < ia else 0)
            o = mesh('ball', v, f, white, c); o.data.materials.append(iris); o.data.materials.append(pup); o.data.polygons.foreach_set('material_index', mi)
            gl = sphere('glint', r*.12, (-r*.33, -r*.93, r*.36), clay('#ffffff', .3, 0, 0, 0, emit=3.), c, seg=12, ring=8)
            lids = []
            for up in (1, -1):
                v, f = [], []; n2, m2 = 40, 14; rr = r*1.09
                for j in range(m2+1):
                    th = math.pi/2*j/m2
                    for i in range(n2): ph = 2*math.pi*i/n2; v.append((rr*math.sin(th)*math.cos(ph), rr*math.sin(th)*math.sin(ph), up*rr*math.cos(th)))
                for j in range(m2):
                    for i in range(n2):
                        q = (j*n2+i, j*n2+(i+1) % n2, (j+1)*n2+(i+1) % n2, (j+1)*n2+i); f.append(q if up < 0 else q[::-1])
                l = mesh('lid', v, f, clay(P.get('lidcol', s.skin), .5, .12, sss=.2), c); md = l.modifiers.new('s', 'SOLIDIFY'); md.thickness = r*.13; md.offset = 1
                lids.append(l)
                if up == 1 and P.get('lash'):
                    pts = [(rr*1.1*math.cos(a), -rr*1.1*math.sin(a), 0) for a in np.linspace(.12, math.pi-.12, 12)]
                    tube('lash', pts, .013*P['lash'], clay('#17110f', .5, 0, 0, 0), l)
            s.eye.append((sx, c, o, lids, gl))
    def _brow(s):
        P = s.P; s.brow = [(sx, tube('brow', [(0, 0, 0)]*4, P.get('browr', .035), clay(P.get('browcol', P.get('hair', '#2a1b14')), .7, .4, 0, 0, 14), s.head)) for sx in (-1, 1)]
    def _mouthinit(s):
        s.mo = {}
        lipc = s.P.get('lip', '#9c4a3c')
        s.mo['lip'] = tube('lip', [(0, 0, 0)]*4, s.P.get('lipr', .017), clay(lipc, .45, .1, 0, .1), s.head)
        for k, c in (('in', '#3a0f12'), ('teeth', '#fbf8ef'), ('tongue', '#d0605a')):
            me = bpy.data.meshes.new(k); s.mo[k] = link(me, k, clay(c, .3 if k == 'teeth' else .5, 0, .3 if k == 'teeth' else 0, 0), s.head, False)
        s.mo['gap'] = tube('gap', [(0, 0, 0)]*4, .005, clay('#8a7a72', .6, 0, 0, 0), s.head)
    def _torso(s):
        P = s.P; c = printed(*P['print']) if P.get('print') else clay(P['shirt'], .75, .3, 0, .05, 7)
        w = P.get('bw', .5); s.torso = lathe('torso', smooth_prof([(w*.6, .28), (w*.98, .45), (w*1.04, .75), (w*.92, 1.1), (w*.74, 1.38), (w*.4, 1.52), (w*.2, 1.57)]), c, s.body, P.get('bd', .8))
        lathe('neck', [(.17, 1.42), (.16, 1.75)], s.sk, s.body, 1.)
        lp = clay(P.get('pants', '#3a4152'), .8, .25, 0, 0, 7)
        for sx in (-1, 1):
            tube('leg', [(sx*w*.42, 0, .5), (sx*w*.44, 0, .3), (sx*w*.45, 0, .1)], .17, lp, s.body)
            sphere('shoe', 1, (sx*w*.47, -.07, .07), clay(P.get('shoe', '#e9e4da'), .5, .2), s.body, (.14, .23, .1))
        s.shw = w*.8
    shd = None
    def arm(s, side, hand, elbow=None, hrot=0):
        """hand/elbow in body coords. side: -1 / 1 (puppet's own x)."""
        s.shd = s.shd or {}; P = s.P; sh = Vector((side*s.shw, 0, 1.3)); h = Vector(hand)
        e = Vector(elbow) if elbow else (sh+h)/2+Vector((side*.16, .05, -.12))
        pts = [sh+Vector((-side*.1, 0, .03)), sh, e, h.lerp(e, .25), h]
        if side not in s.arms:
            sl = tube('sleeve', pts[:3], .125, printed(*P['print']) if P.get('print') else clay(P.get('sleeve', P['shirt']), .75, .3, 0, .05, 7), s.body); fo = tube('fore', pts, .08, clay(P.get('forearm', s.skin), .5, .2, sss=.15), s.body)
            hd = empty('hand', h, s.body); sphere('palm', 1, (0, 0, 0), s.sk, hd, (.105, .085, .115))
            for i in range(4): tube('fing', [((i-1.5)*.05, 0, -.05), ((i-1.5)*.055, -.03, -.13), ((i-1.5)*.05, -.06, -.17)], .03, s.sk, hd)
            tube('thumb', [(-side*.07, 0, 0), (-side*.13, -.03, -.05), (-side*.13, -.05, -.1)], .033, s.sk, hd)
            s.arms[side] = (sl, fo, hd)
        sl, fo, hd = s.arms[side]; long = P.get('long')
        if long: set_tube(sl, pts, radii=[1, 1.05, 1., .85, .8])
        else:                                        # the arm is one cubic curve; the sleeve is the first part of that same curve, so the arm leaves through its opening
            a0, a1, a2, a3 = sh, e, h.lerp(e, .3), h; u = min(.46, .34/max(.2, ((e-sh).length+(h-e).length)*.8)+.06); b0, b1, b2 = a0.lerp(a1, u), a1.lerp(a2, u), a2.lerp(a3, u); c0, c1 = b0.lerp(b1, u), b1.lerp(b2, u); d0 = c0.lerp(c1, u); set_tube(sl, [a0, b0, c0, d0], radii=[1.02, 1.05, 1.03, 1.10])
            if side not in s.shd: s.shd[side] = (sphere('shd', .128, sh, sl.data.materials[0], s.body), tube('hem', [(0, 0, 0)]*3, .125*1.17, sl.data.materials[0], s.body))
            q = (c1-c0).normalized(); set_tube(s.shd[side][1], [d0-q*.045, d0-q*.02, d0+q*.004])
        set_tube(fo, [sh, e, h.lerp(e, .3), h], radii=[1, 1, .95, .8])
        hd.location = h; hd.rotation_euler = (R(hrot), 0, 0); return hd
    # ---------------------------------------------------------------- hair & props
    def cap(s, cond, g, col, thick=.03, bump=.5, scale=9, rough=.6, nu=96, nv=64):
        v0, f = s.H.grid(nu=nu, nv=nv); v = [s.H.pt(*p, g) for p in v0]; keep = [q for q in f if all(cond(*v[i]) for i in q)]
        used = sorted({i for q in keep for i in q}); mp = {i: k for k, i in enumerate(used)}
        o = mesh('cap', [v[i] for i in used], [[mp[i] for i in q] for q in keep], clay(col, rough, bump, 0, 0, scale), s.head)
        md = o.modifiers.new('sol', 'SOLIDIFY'); md.thickness = thick; md.offset = 1
        md = o.modifiers.new('sub', 'SUBSURF'); md.levels = md.render_levels = 1; return o
    def curls(s, cond, n, r, col, g=1.03, seed=1, jit=.25):
        rn = random.Random(seed); m = clay(col, .65, .5, 0, 0, 16); k = 0; i = 0
        while k < n and i < n*40:
            i += 1; z = 1-2*((i*.754877) % 1); ph = 2*math.pi*((i*.569840) % 1); q = math.sqrt(1-z*z)
            p = s.H.pt(q*math.cos(ph), q*math.sin(ph), z, g)
            if not cond(*p): continue
            rr = r*(1+rn.uniform(-jit, jit)); sphere('curl', rr, p, m, s.head, (1, 1, .9), seg=14, ring=9); k += 1
    # ---------------------------------------------------------------- acting
    def pose(s, yaw=0, pitch=0, roll=0, gaze=(0, 0), lid=45, lidlow=-50, lidtilt=0, brow=0, browtilt=0, browbend=.05, mouth=None, flush=0,
             squash=0, lean=0, dz=0, breathe=0, glint=True, shake=(0, 0), brow2=None):
        s.head.rotation_euler = Euler((R(pitch), R(roll), R(yaw)), 'XYZ'); s.head.location = (shake[0], 0, s.hz+dz+shake[1])
        s.head.scale = (1+squash*.5, 1+squash*.5, 1-squash); s.body.rotation_euler = (R(lean), 0, 0); s.torso.scale = (1+breathe*.5, 1+breathe, 1+breathe*.4)
        if abs(flush-s._fl) > .02: s.paint(flush)
        gz = gaze if isinstance(gaze[0], (tuple, list)) else (gaze, gaze)
        for (sx, c, ball, (lu, ll), gl), g in zip(s.eye, gz):
            ball.rotation_euler = Euler((R(g[1]), 0, R(g[0])), 'XYZ')
            c.rotation_euler = (0, 0, 0)
            lu.rotation_euler = Euler((R(-lid), R(sx*lidtilt), 0), 'XYZ'); ll.rotation_euler = Euler((R(-lidlow), 0, 0), 'XYZ')
            gl.hide_render = not glint
        P = s.P; bx = P.get('browx', .19); bl = P.get('browl', .13)
        for i, (sx, o) in enumerate(s.brow):
            bz = P.get('browz', .33)+(brow if brow2 is None or i == 0 else brow2); pts = []
            for q in np.linspace(-1, 1, 6):
                x = bx+q*bl; z = bz+browbend*(1-q*q)+q*math.tan(R(browtilt))*bl; pts.append((sx*x, s.H.y(x, z)-.022, z))
            set_tube(o, pts, radii=[.55, 1, 1.1, 1.05, .9, .4])
        s.set_mouth(**(mouth or {}))
    def set_mouth(s, w=.13, curve=0., open=0., teeth=0., dz=0., dx=0., wob=0., wph=0., skew=0., round=.55, gap=False):
        z0 = s.P.get('mouthz', -.27)+dz; H = s.H; n = 25; S = np.linspace(-1, 1, n)
        mid = lambda q: z0+curve*(q*q-.4)+skew*q+wob*math.sin(q*9+wph)
        top = [(dx+q*w, mid(q)+open*.28*(1-q*q)**round) for q in S]; bot = [(dx+q*w, mid(q)-open*.72*(1-q*q)**round) for q in S]
        Y = lambda x, z, o: H.y(abs(x), z)-o
        if open > .012:
            ring = [(x, Y(x, z, .012), z) for x, z in top[::2]]+[(x, Y(x, z, .012), z) for x, z in bot[::-2][1:-1]]; set_tube(s.mo['lip'], ring, closed=True, bez=False)
        else: set_tube(s.mo['lip'], [(x, Y(x, z, .012), z) for x, z in top[::2]], radii=[.7]+[1]*(len(top[::2])-2)+[.7], bez=False)
        def fill(k, lo, hi, off):
            me = s.mo[k].data; me.clear_geometry()
            if open <= .012 or hi-lo < .02: return
            m = 7; v = []; f = []
            for j in range(m):
                q = lo+(hi-lo)*j/(m-1)
                for (x, a), (_, b) in zip(top, bot): z = a+(b-a)*q; v.append((x, Y(x, z, off), z))
            for j in range(m-1):
                for i in range(n-1): f.append((j*n+i, j*n+i+1, (j+1)*n+i+1, (j+1)*n+i))
            me.from_pydata(v, [], f); me.polygons.foreach_set('use_smooth', [True]*len(f)); me.update()
        fill('in', 0, 1, .003); fill('teeth', 0, teeth, .007); fill('tongue', .68, 1, .006) if teeth < .6 and open > .07 else s.mo['tongue'].data.clear_geometry()
        g = s.mo['gap']; g.hide_render = not gap
        if gap: set_tube(g, [(x, Y(x, (a+b)/2, .009), (a+b)/2) for (x, a), (_, b) in zip(top[2:-2:2], bot[2:-2:2])], bez=False)
    def sweat(s, L):
        """L: list of (x,z,size) on the face; teardrop beads."""
        m = clay('#a9dcf5', .05, 0, 1., 0)
        while len(s.drops) < len(L):
            v, f = [], []; n, k = 14, 12
            for j in range(k+1):
                th = math.pi*j/k; rr = math.sin(th)*(1-.45*(math.cos(th)*.5+.5)); z = math.cos(th)*(1.35 if math.cos(th) > 0 else 1)
                for i in range(n): a = 2*math.pi*i/n; v.append((rr*math.cos(a), rr*math.sin(a)*.8, z))
            for j in range(k):
                for i in range(n): f.append((j*n+i, (j+1)*n+i, (j+1)*n+(i+1) % n, j*n+(i+1) % n))
            s.drops.append(mesh('drop', v, f, m, s.head))
        for o, d in zip(s.drops, L+[None]*(len(s.drops)-len(L))):
            o.hide_render = d is None
            if d is None: continue
            x, z, r = d[:3]; y = d[3] if len(d) > 3 else s.H.y(abs(x), z)-r*.35
            o.location = (x, y, z); o.scale = (r, r, r)
