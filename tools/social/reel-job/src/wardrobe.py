"""Clothes, hair and gear for the cast."""
from human import *
def j(s, W, *b): return W[:, [s.B[k] for k in b]].sum(1)
def torso(s, W): return j(s, W, 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'pelvis')
def armt(s, P):
    """how far out along the upper arm: 0 shoulder, 1 elbow."""
    o = np.full(len(P), -1.)
    for d in 'lr': A, B = s.J[s.B['upperarm_'+d]], s.J[s.B['lowerarm_'+d]]; q = (P-A)@(B-A)/((B-A)@(B-A)); m = (np.sign(P[:, 0]) == np.sign(A[0])) & (np.abs(P[:, 0]) > abs(A[0])*1.02-.35*np.maximum(0, P[:, 2]-A[2]+.12)); o[m] = q[m]
    return o
def legt(s, P): a, b = s.J[s.B['calf_l']][2], s.J[s.B['thigh_l']][2]; return (P[:, 2]-a)/(b-a)          # 1 hip, 0 knee, <0 shin
def tee(s, col, long=.62, gap=.020, seed=0, fab=None, neck=.5):
    zb = s.J[s.B['thigh_l']][2]-.045; nk = s.J[s.B['neck_01']]
    def keep(P, W): d = np.hypot(P[:, 0], (P[:, 1]-nk[1]+.01)*1.05); return (P[:, 2] > zb) & ~((P[:, 2] > nk[2]-.075+.35*np.maximum(0, P[:, 1]-nk[1]+.03)) & (d < .098)) & (armt(s, P) < long) & (j(s, W, 'head') < .05)
    m = fab or mat('tee'+col, col, .9, .35, 700, sheen=.25, spec=.2, wr=.5)
    s.hide_body(lambda P: (P[:, 2] > zb+.05) & (P[:, 2] < nk[2]-.17) & (armt(s, P) < long-.22) & (np.abs(P[:, 0]) < .30))
    return s.cloth('tee', keep, m, gap=gap, smooth=15, hang=(s.J[s.B['spine_03']][2]+.05, .96), folds=.0075, ff=22, seed=seed, rib=.0035)
def tank(s, col, gap=.013, seed=0, crop=None, fab=None):
    zb = s.J[s.B['thigh_l']][2]-.02 if crop is None else s.J[s.B['spine_02']][2]+crop; nk = s.J[s.B['neck_01']]; sh = abs(s.J[s.B['upperarm_l']][0])
    def keep(P, W): d = np.hypot(P[:, 0], (P[:, 1]-nk[1]+.03)*.9); return (P[:, 2] > zb) & ~((P[:, 2] > nk[2]-.12+.30*np.maximum(0, P[:, 1]-nk[1]+.03)) & (d < .094)) & (np.abs(P[:, 0]) < sh*.93) & (j(s, W, 'upperarm_l', 'upperarm_r') < .55) & (j(s, W, 'head') < .05)
    m = fab or mat('tank'+col, col, .9, .35, 700, sheen=.25, spec=.2, wr=.5)
    return s.cloth('tank', keep, m, gap=gap, smooth=7, hang=(s.J[s.B['spine_03']][2]-.03, .85) if crop is None else None, folds=.006, ff=22, seed=seed, rib=.003)
def shorts(s, col, to=.28, gap=.022, seed=0, fab=None):
    zt = s.J[s.B['pelvis']][2]+.045
    keep = lambda P, W: (P[:, 2] < zt) & (legt(s, P) > to) & (j(s, W, 'hand_l', 'hand_r', 'lowerarm_l', 'lowerarm_r') < .05) & (np.abs(P[:, 0]) < .34)
    g = lambda V: gap*(.35+1.1*np.clip((zt-V[:, 2])/.25, 0, 1)); m = fab or mat('shorts'+col, col, .85, .3, 500, sheen=.15, spec=.25, wr=.45); return s.cloth('shorts', keep, m, gap=g, smooth=6, folds=.006, ff=24, seed=seed, rib=.0035)
def sherwal(s, col, seed=0, fab=None, wide=.085):
    """baggy elephant trousers, gathered at the ankle."""
    zt = s.J[s.B['pelvis']][2]+.05; za = s.J[s.B['foot_l']][2]+.05; zk = s.J[s.B['calf_l']][2]
    keep = lambda P, W: (P[:, 2] < zt) & (P[:, 2] > za) & (j(s, W, 'hand_l', 'hand_r', 'lowerarm_l', 'lowerarm_r') < .05) & (np.abs(P[:, 0]) < .34)
    def g(V): q = (V[:, 2]-za)/(zt-za); return .004+wide*np.clip(np.sin(np.pi*np.clip(q, 0, 1)**.75), 0, 1)**.8*(.55+.45*(q < .6))
    m = fab or mat('sher'+col, col, .9, .3, 500, sheen=.3, spec=.2, wr=.6, ws=(9, 9, 1.8)); return s.cloth('sherwal', keep, m, gap=g, smooth=7, folds=.013, ff=26, seed=seed, rib=.005)
def patterned(name, base, inks, scale=9., kind='eleph'):
    """printed cotton: rows of small motifs, drawn as a tile and box-mapped in the rest pose."""
    from PIL import Image, ImageDraw; k = (name,)
    if k in _m_:
        try: _m_[k].name; return _m_[k]
        except ReferenceError: pass
    p = f'/tmp/a/pat_{name}.png'; os.makedirs('/tmp/a', exist_ok=True); n = 512; im = Image.new('RGB', (n, n), base); d = ImageDraw.Draw(im); r = random.Random(name)
    if kind == 'eleph':
        for y in range(0, n, 128):
            d.rectangle((0, y, n, y+9), fill=inks[0]); d.rectangle((0, y+14, n, y+18), fill=inks[1])
            for x in range(0, n, 32): d.polygon([(x, y+30), (x+16, y+20), (x+32, y+30), (x+16, y+40)], fill=inks[1])
            for x in range(16, n, 128):                                                               # small elephant
                q = inks[0]; Y = y+48; d.ellipse((x+20, Y, x+84, Y+44), fill=q); d.ellipse((x+4, Y-2, x+38, Y+28), fill=q); d.line([(x+8, Y+14), (x, Y+34), (x+6, Y+48)], fill=q, width=8); [d.rectangle((x+a, Y+34, x+a+11, Y+62), fill=q) for a in (28, 44, 62)]; d.ellipse((x+22, Y+4, x+42, Y+26), fill=base); d.ellipse((x+25, Y+6, x+40, Y+23), fill=inks[1])
    elif kind == 'tie':
        import numpy as _n; yy, xx = _n.mgrid[0:n, 0:n]; q = _n.hypot(xx-n/2, yy-n/2); a = _n.arctan2(yy-n/2, xx-n/2); t = (q/42+a*1.0+.35*_n.sin(a*7+q/20)) % len(inks); A = _n.array([[int(c[i:i+2], 16) for i in (1, 3, 5)] for c in inks]); im = Image.fromarray(A[t.astype(int)].astype('uint8'))
    elif kind == 'stripe':
        for x in range(0, n, 64): d.rectangle((x, 0, x+22, n), fill=inks[0])
    elif kind == 'flower':
        for i in range(26):
            x, y, c, z = r.randrange(n), r.randrange(n), r.choice(inks), r.uniform(18, 34)
            for ox in (-n, 0, n):
                for oy in (-n, 0, n): [d.ellipse((x+ox+z*math.cos(a)-z*.55, y+oy+z*math.sin(a)-z*.55, x+ox+z*math.cos(a)+z*.55, y+oy+z*math.sin(a)+z*.55), fill=c) for a in np.arange(5)*1.2566]; d.ellipse((x+ox-z*.4, y+oy-z*.4, x+ox+z*.4, y+oy+z*.4), fill='#f6d36b')
    im.save(p); m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .9; b.inputs['Specular IOR Level'].default_value = .2; b.inputs['Sheen Weight'].default_value = .3
    at = N.new('ShaderNodeAttribute'); at.attribute_name = 'rest'; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale/2,)*3; mp.inputs['Location'].default_value = (.5, .5, .5-1.22*scale/2); L.new(at.outputs['Vector'], mp.inputs[0]); t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(p); t.projection = 'BOX'; t.projection_blend = .3; L.new(mp.outputs[0], t.inputs[0]); L.new(t.outputs[0], b.inputs['Base Color']); wrinkle(m, .6, (9, 9, 1.8)); _m_[k] = m; return m
_m_ = {}
# ---------------------------------------------------------------- hair
def hair(s, kind, col='#1a100b', n=26000, seed=1, front=.058):
    e = s.eyec; x_ = lambda X: np.abs(X[:, 0]); top = lambda X, a, b: X[:, 2]-(e[2]+a+.014*np.clip((x_(X)-.030)/.02, 0, 1)*np.clip((e[1]+.055-X[:, 1])/.03, 0, 1))+b*np.maximum(0, X[:, 1]-e[1]-.035); wob = lambda X: .005*grid_noise(X, 90, 4)+np.random.default_rng(7).normal(0, .0035, len(X))
    hi = lambda X: np.clip((X[:, 2]-e[2]-.045)/.055, 0, 1)                      # 0 sides, 1 crown
    def go(a, b, name='hair', extra=None, **k):
        X, M = s.scalp(n, lambda X, M: top(X, a, b)+wob(X) > 0, seed); r = np.random.default_rng(seed); L = k.pop('length')
        if isinstance(L, tuple): L = (L[0]+(L[1]-L[0])*hi(X)**1.3)*r.uniform(.7, 1.25, len(X))
        return s.strands(name, X, M, col, length=L, **k)
    if kind == 'buzz': return go(front, .62, length=(.004, .009), steps=4, comb=(0, -.2, .1), rad=.00010)
    if kind == 'curly': return go(front, .62, length=(.006, .052), steps=11, curl=1.35, cfreq=300, droop=.0, comb=(0, -.1, .55), rad=.00019)
    if kind == 'messy': return go(front, .62, length=(.030, .075), steps=9, curl=.55, cfreq=75, droop=.55, comb=(.35, -.25, .25), rad=.00011)
    if kind == 'afro': return go(front, .70, length=(.055, .075), steps=12, curl=1.6, cfreq=360, rad=.00012, lift=1.2)
    if kind == 'long': return go(front, .80, length=.36, steps=18, curl=.22, cfreq=30, droop=9., comb=(0, .5, .0), rad=.00011, rnd=.15, lift=.6)
    if kind == 'longcurly': return go(front, .80, length=.23, steps=22, curl=.9, cfreq=150, droop=4.5, comb=(0, .35, .15), rad=.00012, rnd=.2)
    if kind == 'bun':
        o = go(front, .80, length=.050, steps=7, curl=.1, comb=(0, .7, .4), rad=.00011, lift=.22); c = s.J[s.B['head']]+np.array((0, .075, .205)); r = np.random.default_rng(3); q = r.normal(size=(9000, 3)); q /= np.linalg.norm(q, axis=1, keepdims=True); s.strands('bun', c+q*.026, q, col, .034, 9, curl=1.3, cfreq=190, rad=.00012); return o
# ---------------------------------------------------------------- gear
def flipflops(s, col='#1c1c1e', strap='#c93b2b'):
    s.root.location.z += .022*s.root.scale[2]
    for d, sx in (('l', 1), ('r', -1)):
        P = s.P0[s.bu]; k = s.W[s.bu][:, [s.B['foot_'+d], s.B['ball_'+d]]].sum(1) > .8; Q = P[k]; Q = Q[Q[:, 2] < Q[:, 2].min()+.03]; from scipy.spatial import ConvexHull; h = ConvexHull(Q[:, :2]); O = Q[h.vertices, :2]; c = O.mean(0); O = c+(O-c)*1.07; n = len(O); V = [(x, y, z) for z in (-.022, -.002) for x, y in O]; F = [tuple(range(n))[::-1], tuple(range(n, 2*n))]+[(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]
        o = meshob('sole', V, F, mat('sole'+col, col, .8), smooth=False); md = o.modifiers.new('b', 'BEVEL'); md.width = .005; md.segments = 2; s.attach(o, 'foot_'+d, Matrix.Identity(4))
        ba = s.J[s.B['ball_'+d]]; t = np.array((ba[0]-sx*.012, Q[:, 1].min()+.055, .004))
        for e in (-1, 1): cu = tubeob('strap', [t, t+(e*.012, .02, .026), (ba[0]+e*.038, ba[1]+.035, .046), (ba[0]+e*.046, ba[1]+.075, .004)], .0045, mat('strap'+strap, strap, .5)); s.attach(cu, 'foot_'+d, Matrix.Identity(4))
def tubeob(name, pts, r, m, radii=None, closed=False):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True; cu.resolution_u = 8; sp = cu.splines.new('NURBS'); sp.points.add(len(pts)-1)
    for i, p in enumerate(pts): sp.points[i].co = (*map(float, p), 1); sp.points[i].radius = 1 if radii is None else radii[i]
    sp.use_cyclic_u = closed; sp.order_u = min(4, len(pts)); sp.use_endpoint_u = not closed; o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m); return o
def boxob(name, size, loc, m, bevel=.01, rot_=(0, 0, 0), parent=None, sub=0):
    x, y, z = np.array(size)/2; V = [(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)]; o = meshob(name, V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, smooth=bool(bevel), parent=parent); o.location = loc; o.rotation_euler = [R(a) for a in rot_]
    if bevel: md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 3
    if sub: md = o.modifiers.new('s', 'SUBSURF'); md.levels = md.render_levels = sub
    return o
def backpack(s, col='#3b4a3a', col2='#23282a', big=1.):
    """70 litres: main sack, lid, side pockets, rolled mat, straps over the shoulders."""
    c = s.J[s.B['spine_02']]; y0 = c[1]+.115; zb = c[2]-.20; m, k = mat('pack'+col, col, .8, .5, 300, spec=.3), mat('pack'+col2, col2, .7, .4, 300); O = []
    def soft(size, loc, mm, bev=.06): o = boxob('pack', size, loc, mm, bev); md = o.modifiers.new('sb', 'SUBSURF'); md.levels = md.render_levels = 2; O.append(o); return o
    H = .50*big; soft((.36, .25, H), (0, y0+.13, zb+H/2), m); soft((.38, .28, .13), (0, y0+.13, zb+H+.06), k, .05); soft((.24, .10, .30), (0, y0+.29, zb+.20), k, .04)
    for sx in (-1, 1): soft((.09, .16, .30), (sx*.215, y0+.12, zb+.17), k, .035)
    O.append(tubeob('mat', [(-.25, y0+.14, zb-.05), (0, y0+.14, zb-.055), (.25, y0+.14, zb-.05)], .062, mat('roll', '#5a7fa3', .9, .3, 200)))
    for sx in (-1, 1): O.append(tubeob('belt', [(sx*.09, y0+.02, zb+H-.02), (sx*.105, c[1]-.03, s.J[s.B['clavicle_l']][2]+.115), (sx*.112, c[1]-.185, s.J[s.B['clavicle_l']][2]+.005), (sx*.120, c[1]-.235, c[2]+.17), (sx*.145, c[1]-.225, c[2]+.05), (sx*.205, c[1]-.04, c[2]-.08), (sx*.15, y0+.03, zb+.06)], .014, k, radii=[1, 1.4, 1.5, 1.5, 1.2, .8, .7]))
    for o in O: s.attach(o, 'spine_03' if 'belt' in o.name else 'spine_02')
    return O
def necklace(s, col='#6b4a2b', r=.0035, drop=.06):
    n = s.J[s.B['neck_01']]; pts = [(.075*math.sin(a), n[1]-.012-.082*math.cos(a)*(1 if math.cos(a) < 0 else 1.12), n[2]+.012-drop*(.5+.5*math.cos(a))**1.5) for a in np.linspace(0, 2*math.pi, 24, endpoint=False)]; o = tubeob('neck', pts, r, mat('neck'+col, col, .6), closed=True); s.attach(o, 'spine_03'); return o
