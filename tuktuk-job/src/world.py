"""The hill with its switchback road, the stops on the way, the tuk-tuk and the beach."""
from kit import *; from cast import *; import random
XL, D, H, NL = 4.6, 6.2, 4.4, 6
def lv(i): return -i*D, -i*H                       # y, z of level i
# --- road centre line, by arc length
def _path():
    P = []; n = 60
    for i in range(NL):
        y, z = lv(i); d = 1 if i % 2 == 0 else -1
        x0 = -XL-9 if i == 0 else -XL*d if True else 0
        x0 = -XL-9 if i == 0 else -d*XL
        P += [(lerp(x0, d*XL, k/n), y, z) for k in range(n)]
        for k in range(n): a = math.pi*k/n; q = k/n; P.append((d*(XL+math.sin(a)*D/2), y-(1-math.cos(a))*D/2, z-H*(q*q*(3-2*q))))
    P.append((P[-1][0], P[-1][1]-.1, P[-1][2])); return np.array(P)
PATH = _path(); SEG = np.linalg.norm(np.diff(PATH, axis=0), axis=1); S = np.r_[0, np.cumsum(SEG)]
def s_of(level, x):
    """Arc length where the straight of this level passes x."""
    n = 60; i0 = level*120; Q = PATH[i0:i0+61, 0]; T = S[i0:i0+61]; return float(np.interp(x, Q, T) if Q[-1] > Q[0] else np.interp(-x, -Q, T))
def s_arc(level, f): i0 = level*120+60; return float(np.interp(f, [0, 1], [S[i0], S[min(i0+60, len(S)-1)]]))
def pt(s): return np.array([np.interp(s, S, PATH[:, k]) for k in range(3)])
def height(X, Y):
    """Ground height on the hill."""
    sh = X.shape; x, y = X.ravel(), Y.ravel(); zb = np.zeros_like(y); ys, zs = [], []
    for i in range(NL): yy, zz = lv(i); ys += [yy+3.4, yy-1.75]; zs += [zz, zz]
    ys = np.array(ys); zs = np.array(zs); o = np.argsort(ys); zb = np.interp(y, ys[o], zs[o]); top = y > 3.4; zb[top] = np.where(y[top] < 7, 1.6*np.sin((y[top]-3.4)/3.6*1.57), 1.6-(y[top]-7)*1.2)
    low = y < lv(NL-1)[0]-1.75; zb[low] = lv(NL-1)[1]-(lv(NL-1)[0]-1.75-y[low])*.9
    best = np.full_like(y, 1e9); zc = zb.copy()
    for a in range(0, len(PATH), 2):
        p = PATH[a]; d = np.hypot(x-p[0], y-p[1])-1.65; m = d < best; best[m] = d[m]; zc[m] = p[2]-.16
    for i in range(NL):
        yy, zz = lv(i); d = np.maximum(np.abs(x)-XL-1.4, np.maximum(yy-1.7-y, y-yy-3.3)); m = d < np.minimum(best, .6); best[m] = np.minimum(best, d)[m]; zc[m] = zz
    k = np.clip(best/1.1, 0, 1); k = k*k*(3-2*k); n = np.sin(x*1.7+y*.9)*np.cos(y*1.3-x*.6)*.35+np.sin(x*3.9-y*2.7)*.13; z = zc*(1-k)+(zb+n)*k
    e = np.clip(np.abs(x)-8.9, 0, None)*np.where((x < 0) & (y > -1.9), np.clip((-15-x)/3, 0, 1), 1); z = z-(e**1.4)*2.6*np.clip(best, 0, 1); return z.reshape(sh)
def ground(x, y): return float(height(np.array([[x]], float), np.array([[y]], float))[0, 0])
def grid(name, xs, ys, m, F=height):
    X, Y = np.meshgrid(xs, ys); Z = F(X, Y); n = len(xs); V = np.stack([X, Y, Z], -1).reshape(-1, 3); q = np.arange((len(ys)-1)*(n-1)); r = q//(n-1)*n+q % (n-1); Q = np.stack([r, r+1, r+n+1, r+n], -1)
    me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], Q.tolist()); me.polygons.foreach_set('use_smooth', [True]*len(Q)); me.update(); return ob_from(me, name, m)
def slopemat(grass, grass2, rock, sc_=1., bmp=.35, ct=1.):
    m = bpy.data.materials.new('hill'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; g = N.new('ShaderNodeNewGeometry'); sx = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], sx.inputs[0])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.1; n.inputs['Detail'].default_value = 5; L.new(g.outputs['Position'], n.inputs['Vector']); a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .35; L.new(n.outputs['Fac'], a.inputs[0]); L.new(sx.outputs['Z'], a.inputs[2])
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .72; r.color_ramp.elements[1].position = .86; L.new(a.outputs[0], r.inputs['Fac'])
    q = N.new('ShaderNodeValToRGB'); q.color_ramp.elements[0].position = .35; q.color_ramp.elements[1].position = .65; q.color_ramp.elements[0].color = (*lin(grass), 1); q.color_ramp.elements[1].color = (*lin(grass2), 1); L.new(n.outputs['Fac'], q.inputs['Fac'])
    c = lin(rock); w = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], w.inputs[0]); ln_ = N.new('ShaderNodeTexNoise'); ln_.inputs['Scale'].default_value = .35*sc_; ln_.inputs['Detail'].default_value = 2; L.new(g.outputs['Position'], ln_.inputs['Vector'])
    ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .55*sc_; L.new(w.outputs['Z'], ad.inputs[0]); m2 = N.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; m2.inputs[1].default_value = 1.6; L.new(ln_.outputs['Fac'], m2.inputs[0]); L.new(m2.outputs[0], ad.inputs[2]); fr = N.new('ShaderNodeMath'); fr.operation = 'FRACT'; L.new(ad.outputs[0], fr.inputs[0])
    rk = N.new('ShaderNodeValToRGB'); el = rk.color_ramp.elements; bands = [(0, 1.0), (.17, 1.0), (.20, 1.22), (.40, 1.22), (.43, .80), (.52, .80), (.55, 1.08), (.76, 1.08), (.79, .70), (.86, .70), (.89, 1.0)]; el[0].position = 0; el[1].position = 1
    for q_ in (0, 1): el[q_].color = (*c, 1)
    for p_, v_ in bands[1:]: e_ = el.new(p_); e_.color = (*[min(1, x*(1+(v_-1)*ct)) for x in c], 1)
    L.new(fr.outputs[0], rk.inputs['Fac'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(r.outputs['Color'], mx.inputs['Factor']); L.new(rk.outputs['Color'], mx.inputs['A']); L.new(q.outputs['Color'], mx.inputs['B']); L.new(mx.outputs['Result'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .85
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bmp; bp.inputs['Distance'].default_value = .10; f = N.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 7; f.inputs['Detail'].default_value = 4; L.new(g.outputs['Position'], f.inputs['Vector']); L.new(f.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal']); return m
def ribbon(w0, w1, ss_, m, lift=.03):
    """Strip along the road between side offsets w0..w1."""
    V = []; 
    for s in ss_: p = pt(s); q = pt(min(s+.05, S[-1]))-pt(max(s-.05, 0)); l = math.hypot(q[0], q[1]); nx, ny = -q[1]/l, q[0]/l; V += [(p[0]+nx*w0, p[1]+ny*w0, p[2]+lift), (p[0]+nx*w1, p[1]+ny*w1, p[2]+lift)]
    Q = [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(len(ss_)-1)]; me = bpy.data.meshes.new('rib'); me.from_pydata(V, [], Q); me.polygons.foreach_set('use_smooth', [True]*len(Q)); me.update(); return ob_from(me, 'rib', m)
LEAF = lambda L_, W, dr, k: cached(('leaf', L_, W, dr, k), lambda: m_grid(lambda u, v: (L_*v*(1-.12*dr*v), (u-.5)*W*math.sin(math.pi*(v*.94+.05))**.7*(1-.35*v), .55*L_*v*(1-v)*.9-dr*L_*v*v*.55-abs(u-.5)*W*.45), 6, 10, 'leaf', False))
def palm(x, y, z, h=4., lean=.8, a=0., seed=0, par=None):
    r = random.Random(seed); g = empty('palm', par); g.location = (x, y, z); P = [(lean*math.cos(a)*(k/9)**1.7, lean*math.sin(a)*(k/9)**1.7, h*k/9) for k in range(10)]
    ob_from(m_tube(P, .17, 12, None, lambda t: 1.25-.55*t+.07*(int(t*22) % 2)), 'tr', mat('#a9743f', .85, 0, bump=.4, bscale=6, var=.18, vscale=5), g); t = empty('crown', g); t.location = P[-1]
    for k in range(10): ob_from(LEAF(2.1, .62, 1., 0) if k % 2 else LEAF(1.8, .56, .55, 1), 'lf', mat('#2f9e3f' if k % 3 else '#5fc043', .5, .25, rim=.5), t, (0, 0, .02*k), (0, r.uniform(-.12, .12), k*2*math.pi/10+r.uniform(-.15, .15)))
    for k in range(3): ob_from(m_sphere(20, 14), 'co', mat('#7a4a22', .7, .1), t, (.2*math.cos(k*2.1), .2*math.sin(k*2.1), -.12), sc=.17)
    return t
def bush(x, y, z, s=1., seed=0, col=('#2f9b45', '#54b848'), fl=None):
    r = random.Random(seed); m0, m1 = mat(col[0], .8, 0, bump=.9, bscale=5, rim=.5), mat(col[1], .8, 0, bump=.9, bscale=5, rim=.5); g = empty('bush'); g.location = (x, y, z)
    for k in range(6): a = k*1.05+r.random(); q = 0 if k == 0 else .52; ob_from(m_sphere(22, 14), 'bs', m0 if k % 2 else m1, g, (s*q*math.cos(a), s*q*.8*math.sin(a), s*(.42 if k == 0 else .22)), (r.random()*3,)*3, (s*(.55 if k == 0 else r.uniform(.33, .45)),)*3)
    if fl:
        for k in range(7): a, b = r.uniform(3.4, 6.1), r.uniform(.2, 1.1); ob_from(m_sphere(12, 8), 'fl', mat(fl, .5, .2, rim=.6), g, (s*.72*math.cos(a)*math.cos(b), s*.66*math.sin(a)*math.cos(b), s*(.35+.55*math.sin(b))), sc=s*.085)
    return g
def fern(x, y, z, s=1., seed=0):
    r = random.Random(seed); g = empty('fern'); g.location = (x, y, z); g.scale = (s,)*3
    for k in range(9): ob_from(LEAF(1.25, .5, .75, 2), 'lf', mat('#3fae3f' if k % 2 else '#8ccc3a', .45, .35, rim=.5), g, (0, 0, .03), (0, r.uniform(-.75, -.15), k*.7+r.uniform(-.2, .2)))
    return g
def rock(x, y, z, s=1., seed=0, col='#b98a63'):
    def f():
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1); r = np.random.default_rng(seed % 5); a = r.normal(size=(5, 3))
        for v in bm.verts: n = sum(math.sin(float(np.dot(a[k], v.co))*2.2+k) for k in range(5)); v.co *= 1+.10*n
        return fin(bm, 'rock')
    return ob_from(cached(('rock', seed % 5), f), 'rock', mat(col, .85, 0, bump=.5, bscale=4, rim=.15, var=.12, vscale=1.5), None, (x, y, z), (seed, seed*2, seed*3), (s, s*.85, s*.75))
def cloud(x, y, z, s=1., seed=0):
    r = random.Random(seed); g = empty('cloud'); g.location = (x, y, z)
    for k in range(8): q = (k-3.5)/3.5; ob_from(m_sphere(24, 16), 'cl', mat('#ffffff', .95, 0, rim=0, emit=.25), g, (q*2.2*s, r.uniform(-.3, .3)*s, r.uniform(-.1, .25)*s), sc=(s*(.95-.5*abs(q)+r.uniform(0, .2)),)*3)
    return g
def karst(x, y, z, w, h, seed):
    r = np.random.default_rng(seed); ph = r.uniform(0, 6, 8)
    def F(u, v): a = u*2*math.pi; q = (1-v**5)**.42 if v < 1 else 0; k = 1+.16*math.sin(3*a+ph[0])+.10*math.sin(5*a+ph[1]+v*3)+.07*math.sin(9*a+ph[2]-v*6)+.10*math.sin(v*9+ph[3]+a); return (w*q*k*math.cos(a)*(1-.12*math.sin(v*5)), w*.8*q*k*math.sin(a), h*v)
    o = ob_from(m_grid(F, 48, 28, 'karst', False), 'karst', HILL2[0], None, (x, y, z))
    for k in range(9): a = r.uniform(0, 6.28); q = r.uniform(0, .7); ob_from(m_sphere(18, 12), 'kb', mat('#3c9a4f', .85, 0, bump=.9, bscale=4, rim=.4), None, (x+w*q*math.cos(a), y+w*.8*q*math.sin(a), z+h*(1-.25*q)), sc=(w*.38, w*.36, w*.26))
    return o
HILL2 = [None]
def post_sign(tex, w, h, x, y, z, ph=1.5, yaw=0., tilt=0., pc='#c8ccd4'):
    g = empty('sign'); g.location = (x, y, z); g.rotation_euler = (0, tilt, yaw); ob_from(m_cyl(.06, .06, ph+h*.5, 16), 'p', mat(pc, .35, .3, metal=.6), g, (0, .05, (ph+h*.5)/2)); ob_from(m_box(w+.10, .07, h+.10, .035), 'b', mat('#e9edf2', .4, .3, rim=0), g, (0, 0, ph+h/2)); ob_from(m_plane(w, h), 'f', imgmat(tex), g, (0, -.04, ph+h/2)); return g
def heart_me():
    def f():
        P = [(16*math.sin(a)**3/16, (13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a))/16+.12) for a in [2*math.pi*i/56 for i in range(56)]]; n = len(P); V = []; Q = []; K_ = 7
        R_ = [math.pi/2*(k/K_) for k in range(-K_, K_+1)]
        for a in R_[1:-1]: V += [(x*math.cos(a)**.8, .42*math.sin(a), z*math.cos(a)**.8) for x, z in P]
        m = len(R_)-2; Q = [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for k in range(m-1) for i in range(n)]; V += [(0, -.42, 0), (0, .42, 0)]; Q += [((i+1) % n, i, m*n) for i in range(n)]+[((m-1)*n+i, (m-1)*n+(i+1) % n, m*n+1) for i in range(n)]
        me = bpy.data.meshes.new('heart'); me.from_pydata(V, [], Q); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return fin(bm, 'heart')
    return cached('heart', f)
def dog(col, ear, spot=None):
    g = empty('dog'); f = mat(col, .8, 0, bump=.4, bscale=14, rim=.45); e = mat(ear, .8, 0, bump=.4, bscale=14, rim=.4); bk = mat('#15100e', .25, .8, rim=0); q = Ch(); q.g = g
    ob_from(m_sphere(28, 18), 'b', f, g, (0, .12, .36), (-.5, 0, 0), (.27, .30, .36)); q.h = empty('dh', g); q.h.location = (0, -.08, .78); ob_from(m_sphere(28, 18), 'h', f, q.h, sc=(.30, .27, .27)); ob_from(m_sphere(20, 14), 'sn', mat('#fff3dd', .8, 0, bump=.3, bscale=14), q.h, (0, -.24, -.07), sc=(.15, .15, .11)); ob_from(m_sphere(14, 10), 'n', bk, q.h, (0, -.385, -.03), sc=(.055, .04, .04))
    for s in (-1, 1):
        ob_from(m_sphere(16, 12), 'ey', bk, q.h, (s*.115, -.235, .06), sc=.043); ob_from(m_sphere(8, 6), 'gl', mat('#ffffff', .3, 0, emit=1.5, rim=0), q.h, (s*.115+.015, -.272, .078), sc=.013); ob_from(m_sphere(18, 12), 'ea', e, q.h, (s*.27, .0, .06), (0, s*.35, 0), (.075, .12, .20)); ob_from(m_sphere(16, 12), 'pw', f, g, (s*.13, -.16, .07), sc=(.08, .12, .07))
    ob_from(m_sphere(14, 10), 'tg', mat('#ff7d8b', .4, .3), q.h, (0, -.30, -.18), (.3, 0, 0), (.055, .025, .10)); q.t = empty('dt', g); q.t.location = (0, .38, .30); ob_from(m_tube([(0, 0, 0), (0, .16, .10), (0, .20, .28)], .055, 8, 'dtail', lambda t: 1.1-.5*t), 't', e, q.t)
    if spot: ob_from(m_sphere(16, 12), 'sp', mat(spot, .8, 0, bump=.4, bscale=14), q.h, (.11, -.14, .10), sc=(.15, .15, .15))
    ob_from(m_torus(.21, .032, 24, 8), 'cl', mat('#e0301e', .5, .3), g, (0, -.02, .58), (-.3, 0, 0)); return q
def dogput(q, loc, t, yaw=0., s=1., tilt=0., hop=0.): q.g.location = (loc[0], loc[1], loc[2]+hop); q.g.scale = (s,)*3; q.g.rotation_euler = (0, 0, yaw); q.t.rotation_euler = (0, 0, .75*math.sin(t*26)); q.h.rotation_euler = (tilt, .16*math.sin(t*7+loc[0]), 0)
def elephant():
    c = ball('ele', '#8fa3bd', '#3a2a1a', brow='#54637a', hands=False); c.e0 = .72; c.maskd = False; f = mat('#8fa3bd', .7, .05, bump=.3, bscale=12, rim=.4); pk = mat('#e7a7b5', .7, 0)
    for s in (-1, 1): at(c, m_sphere(28, 18), f, (s*1.12, .15, .18), (0, 0, s*-.35), (.66, .10, .70)); at(c, m_sphere(28, 18), pk, (s*1.11, .07, .16), (0, 0, s*-.35), (.50, .09, .54)); at(c, m_tube([(s*.36, -.9, -.45), (s*.42, -1.15, -.55), (s*.44, -1.32, -.42)], .07, 10, ('tusk', s), lambda t: 1.1-.7*t), mat('#fff6e0', .3, .6, rim=0))
    at(c, m_tube([(0, -.92, -.08), (0, -1.25, -.22), (.05, -1.42, -.55), (.18, -1.5, -.85), (.42, -1.55, -.98), (.66, -1.55, -.82), (.74, -1.55, -.58)], .20, 14, 'trunk', lambda t: 1.1-.45*t), f); at(c, m_hemi(0), mat('#7a1f6a', .7, 0, bump=.3), (0, .05, .74), sc=(.52, .52, .34)); at(c, m_torus(.52, .05, 40, 8), mat('#ffe27a', .4, .4), (0, .05, .75)); at(c, m_sphere(12, 8), mat('#ffe27a', .4, .4), (0, .05, 1.10), sc=.09); return c
def pants_me():
    P = [(-.42, .5), (.42, .5), (.47, .2), (.56, -.62), (.12, -.62), (0, -.02), (-.12, -.62), (-.56, -.62), (-.47, .2)]
    def f():
        bm = bmesh.new(); f_ = bm.faces.new([bm.verts.new((x, 0, z)) for x, z in P]); r = bmesh.ops.extrude_face_region(bm, geom=[f_]); bmesh.ops.translate(bm, vec=(0, .10, 0), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.03, segments=2, affect='EDGES'); u = bm.loops.layers.uv.new('UVMap')
        for fc in bm.faces:
            for l in fc.loops: l[u].uv = (l.vert.co.x*.8+.5, l.vert.co.z*.8+.5)
        return fin(bm, 'pants', True, 40)
    return cached('pants', f)
def wear_pants(c, k):
    """Elephant trousers pulled up almost to the eyes."""
    g = empty('worn', c.sq); m = imgmat('pants%d.png' % k, rough=.85)
    def F(u, v): a = u*2*math.pi; z = -.99+v*.90; r = math.sqrt(max(0, 1-z*z))*1.05+.02; return (r*math.sin(a), -r*math.cos(a), z)
    o = ob_from(m_grid(F, 48, 14, 'worn'), 'w', m, g); o.data.uv_layers[0].data.foreach_set('uv', (np.array([x.uv[:] for x in o.data.uv_layers[0].data])*np.array([3, .75])).ravel().astype('f')); ob_from(m_torus(1.045, .05, 56, 10), 'wb', mat('#ffe27a', .7, 0, bump=.3), g, (0, 0, -.09), sc=(1, 1, 1)); 
    for s in (-1, 1): ob_from(m_tube([(s*.05, -1.09, -.10), (s*.10, -1.16, -.25), (s*.07, -1.17, -.42)], .035, 8, ('bow', s)), 'wb', mat('#ffe27a', .7, 0), g)
    return g
def tuktuk():
    q = Ch(); q.root = empty('tt'); q.b = b = empty('ttb', q.root); blu, yel, red, wht = mat('#1259e8', .28, .8), mat('#ffc01e', .28, .8), mat('#e5291c', .28, .8), mat('#fff6e4', .4, .5, rim=0); chrome = mat('#dfe5ee', .12, .5, metal=1); tyre = mat('#1b1b20', .75, 0, rim=.2); dark = mat('#20242f', .6, .1)
    A = lambda me, m, loc, rot=(0, 0, 0), sc=(1, 1, 1), p=b: ob_from(me, 'tt', m, p, loc, rot, sc)
    A(m_box(4.75, 1.9, .30, .12), blu, (-.25, 0, .66)); A(m_box(4.4, 1.7, .10, .04), dark, (-.3, 0, .84)); A(m_box(.95, 1.5, 1.02, .30, 5), blu, (2.0, 0, 1.12)); A(m_box(.50, 1.54, .14, .06), yel, (2.1, 0, 1.12)); A(m_box(.14, 1.9, 1.15, .06), blu, (-2.62, 0, 1.22))
    for s in (-1, 1):
        A(m_box(3.1, .12, .56, .06), yel, (-1.10, s*.93, 1.03)); A(m_box(3.0, .05, .10, .02), red, (-1.10, s*.995, 1.10)); A(m_box(3.0, .05, .05, .02), wht, (-1.10, s*.995, .98)); A(m_tube([(1.75, s*.70, 1.55), (1.62, s*.80, 2.2), (1.55, s*.88, 2.90)], .055, 10, ('wp', s)), chrome, (0, 0, 0))
        for x in (-2.55, .93): A(m_cyl(.05, .05, 1.75, 14), chrome, (x, s*.90, 2.06))
        A(m_box(4.75, .10, .16, .04), red, (-.42, s*1.10, 2.93))
        for k in range(16): A(m_sphere(16, 10), wht if k % 2 else red, (-2.64+k*.295, s*1.12, 2.84), sc=(.145, .035, .145))
        for k in range(8): A(m_sphere(12, 8), mat(('#ffe27a', '#ff7ab0', '#7ae0ff', '#a8ff8a')[k % 4], .4, 0, emit=3, rim=0), (-2.5+k*.60, s*1.17, 3.03), sc=.055)
        A(m_cyl(.05, .05, .5, 12), chrome, (1.55, s*.35, 1.72), (s*.9, 0, 0)); A(m_sphere(14, 10), dark, (1.52, s*.56, 1.86), sc=(.07, .12, .07)); A(m_cyl(.10, .10, .05, 20, .01), mat('#ff3b2a', .2, .8, emit=1.2, rim=0), (-2.71, s*.72, 1.05), (0, math.pi/2, 0))
        A(m_box(1.15, .18, .16, .07), blu, (-1.72, s*1.02, .98-.02))
    A(m_box(4.85, 2.16, .15, .06), yel, (-.42, 0, 2.965)); A(m_box(4.3, .5, .05, .02), red, (-.42, 0, 3.03)); A(m_box(.35, 1.5, .5, .1), red, (-2.35, 0, 1.15)); A(m_cyl(.23, .19, .16, 28, .03), chrome, (2.50, 0, 1.28), (0, math.pi/2, 0)); A(m_sphere(20, 14), mat('#fff3c0', .1, 1, emit=2.2, rim=0), (2.56, 0, 1.28), sc=(.07, .18, .18)); A(m_box(.55, 1.4, .10, .04), dark, (-2.95, 0, .62)); A(m_tube([(-1.6, .6, .5), (-2.6, .72, .45), (-3.15, .75, .62)], .075, 10, 'exh'), chrome, (0, 0, 0))
    gl = mat('#ff9a1f', .6, 0, rim=.6); [A(m_sphere(12, 8), gl if k % 3 else wht, (2.40+.10*math.sin(k/13*math.pi), -.62+k*1.24/13, 1.60-.32*math.sin(k/13*math.pi)), sc=.075) for k in range(14)]
    A(m_plane(.62, .22), imgmat('plate.png'), (-2.70, 0, 1.45), (0, 0, -math.pi/2))
    q.wh = []
    for x, y, r in ((2.05, 0, .46), (-1.72, .95, .48), (-1.72, -.95, .48)):
        w = empty('whl', q.root); w.location = (x, y, r); ob_from(m_torus(r-.13, .14, 40, 14), 'ty', tyre, w, (0, 0, 0), (math.pi/2, 0, 0)); ob_from(m_cyl(r-.17, r-.17, .16, 28, .03), 'hb', chrome, w, (0, 0, 0), (math.pi/2, 0, 0)); [ob_from(m_box(.07, .19, (r-.17)*1.8, .02), 'sp', red, w, (0, 0, 0), (0, k*math.pi/3, 0)) for k in range(3)]; q.wh.append((w, r))
    A(m_box(.95, .50, .12, .05), blu, (2.05, 0, .98-.0))
    # counter board on springs
    q.sg = empty('sg', b); q.sg.location = (-.18, 0, 3.05); [ob_from(m_tube([(s*.45+.05*math.cos(k*.9), .05*math.sin(k*.9), k*.014) for k in range(22)], .016, 6, ('spr', s)), 'spr', chrome, q.sg) for s in (-1, 1)]
    q.bd = empty('bd', q.sg); q.bd.location = (0, 0, .28); ob_from(m_box(1.86, .15, 1.14, .07), 'bd', red, q.bd, (0, 0, .57)); q.num = {}
    for n in list(range(9))+['h%d' % k for k in range(2, 9)]:
        e = empty('n', q.bd); q.num[n] = [ob_from(m_plane(1.74, 1.02), 'nf', imgmat(('%s.png' if isinstance(n, str) else 'n%d.png') % n, emit=.25), e, (0, -.078, .57)), ob_from(m_plane(1.74, 1.02), 'nf', imgmat(('%s.png' if isinstance(n, str) else 'n%d.png') % n, emit=.25), e, (0, .078, .57), (0, 0, math.pi))]
    for k in range(18): u = k/18*2*(1.78+1.06); p = (u-.89, .02) if u < 1.78 else (.89, u-1.78+.02) if u < 2.84 else (.89-(u-2.84), 1.12) if u < 4.62 else (-.89, 1.12-(u-4.62)); [ob_from(m_sphere(10, 8), 'lb', mat('#ffe9a0', .3, 0, emit=2.6, rim=0), q.bd, (p[0], s*.085, p[1]), sc=.045) for s in (-1, 1)]
    return q
# where everybody sits: x forward, y left, z up (ball centre)
SEAT = dict(cat=(1.42, 0, 1.60), noa=(.32, 0, 1.62), moti=(-.82, 0, 1.60), dana=(-1.95, 0, 1.62), nav=(1.42, 0, 3.60), yoni=(-1.82, 0, 3.60), ron=(-3.22, 0, 1.28), gal=(-3.05, 0, 2.38), omer=(2.42, 0, 2.18))

def vine(x, y, z, L_, seed):
    r = random.Random(seed); g = empty('vine'); g.location = (x, y, z); m0, m1 = mat('#3fae3f', .6, .2, rim=.6), mat('#7fd04a', .6, .2, rim=.6); fl = r.choice([None, '#ff4f8a', '#ffd23f', None])
    ob_from(m_tube([(0, 0, 0), (.04, -.10, -L_*.3), (-.03, -.12, -L_*.65), (.03, -.08, -L_)], .03, 6, ('vn', round(L_, 1))), 'v', m0, g)
    for k in range(int(L_*5)): q = (k+.5)/int(L_*5); ob_from(m_sphere(12, 8), 'v', m1 if k % 3 == 0 else m0, g, (.13*(-1)**k, -.13, -L_*q), (0, .6*(-1)**k, 0), (.15*(1.1-.5*q), .05, .10*(1.1-.5*q)))
    if fl: [ob_from(m_sphere(12, 8), 'v', mat(fl, .5, .2, rim=.6), g, (r.uniform(-.1, .1), -.2, -L_*r.uniform(.1, .95)), sc=.07) for _ in range(3)]
    return g

def straw():
    if 'straw' in _S: return _S['straw']
    m = bpy.data.materials.new('straw'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; g = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (9, 1.2, 1.2); L.new(g.outputs['Position'], mp.inputs[0]); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 3; L.new(mp.outputs[0], n.inputs['Vector'])
    r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = .34, .66; e[0].color = (*lin('#a8742c'), 1); e[1].color = (*lin('#f3cf78'), 1); L.new(n.outputs['Fac'], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .9; bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; bp.inputs['Distance'].default_value = .06; L.new(n.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal']); _S['straw'] = m; return m
_S = {}
