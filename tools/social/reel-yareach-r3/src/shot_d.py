"""Shot D: the Moon. t = 11.7..18.0 s. Metres."""
from ylib import *
from shot_a import mat, chair
from shot_c import earth, stars, globe_rot
T0, T1 = 9.55, 15.8
LAND, DOT, CARD, RA, RB, YANK = 10.0, 10.62, 13.25, 14.25, 14.75, 15.4
WP = [(9.55, 11.86), (9.88, 12.42), (10.7, 13.3), (11.25, 14.05), (13.0, 15.45), (13.3, 15.80), (14.05, 16.8), (14.3, 17.05), (15.36, 17.8), (15.8, 18.42)]
def crater(H, X, Y, cx, cy, r, d):
    q = np.hypot(X-cx, Y-cy)/r; m = q < 2.6; q = q[m]; H[m] += np.where(q < 1, d*(q**2-1)*1.0+d*.28, d*.28*np.exp(-(q-1)*3.2)); return H
def ground(sc):
    rng = np.random.default_rng(12); parts = []
    def grid(n, S, cy, hole=None, seed=0, lvl=1.):
        x = np.linspace(-S/2, S/2, n); X, Y = np.meshgrid(x, x+cy); H = np.zeros_like(X); return X, Y, H
    C_ = [(rng.uniform(-150, 150), rng.uniform(-30, 420), rng.pareto(1.9)*2.2+1.) for _ in range(900)]; C_ = [(x, y, min(r, 34)) for x, y, r in C_ if math.hypot(x, y) > min(r, 34)*2.1+7]
    C_ += [(-16, 24, 9), (21, 34, 13), (4, 66, 17), (-9.5, 3.5, 2.2), (9.5, 5, 2.8), (7.5, -5.2, 1.3), (-6.7, -6.3, 1.0)]
    small = [(rng.uniform(-22, 22), rng.uniform(-16, 26), rng.pareto(2.2)*.16+.12) for _ in range(700)]
    def surf(X, Y, fine):
        H = np.zeros_like(X)
        for k, (f, a) in enumerate(((.011, 5.), (.03, 1.6), (.09, .35), (.4, .07), (1.7, .022))): 
            ph = rng2.uniform(0, 6.28, 12); th = rng2.uniform(0, 6.28, 12); 
            for p, t in zip(ph, th): H += a/6*np.sin(2*math.pi*f*rng2.uniform(.6, 1.5)*(X*math.cos(t)+Y*math.sin(t))+p)
        dist = np.hypot(X, Y); H *= np.clip((dist-6)/30, .08, 1); H += 26*np.clip((Y-150)/220, 0, 1)**2*(1+.35*np.sin(X*.021+1)+.25*np.sin(X*.05))
        for x, y, r in C_: crater(H, X, Y, x, y, r, r*.22)
        if fine:
            for x, y, r in small: math.hypot(x, y) > 3.2+r and crater(H, X, Y, x, y, r, r*.24)
        return H
    m, nt, N, L = C.new_mat('regolith'); b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .95; b.inputs['Specular IOR Level'].default_value = .1; tc = N.new('ShaderNodeTexCoord')
    a = N.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = .12; a.inputs['Detail'].default_value = 10; L.new(tc.outputs['Object'], a.inputs['Vector']); r = N.new('ShaderNodeValToRGB'); L.new(a.outputs[0], r.inputs[0]); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[0].color = (.20, .195, .19, 1); r.color_ramp.elements[1].position = .7; r.color_ramp.elements[1].color = (.40, .39, .375, 1); L.new(r.outputs[0], b.inputs['Base Color'])
    prev = None
    for sc_, st, di in ((3., .5, .10), (22., .55, .02), (110., .4, .004)): n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc_; n.inputs['Detail'].default_value = 7; L.new(tc.outputs['Object'], n.inputs['Vector']); p = N.new('ShaderNodeBump'); p.inputs['Strength'].default_value = st; p.inputs['Distance'].default_value = di; L.new(n.outputs[0], p.inputs['Height']); prev and L.new(prev.outputs[0], p.inputs['Normal']); prev = p
    L.new(prev.outputs[0], b.inputs['Normal'])
    for n, S, cy, fine, name in ((1050, 64, -3, True, 'near'), (900, 640, 260, False, 'far')):
        rng2 = np.random.default_rng(3); X, Y, _ = grid(n, S, cy); Z = surf(X, Y, fine)
        if name == 'far': Z -= .35*np.clip(1-np.maximum(np.abs(X)/32, np.abs(Y+3)/32), 0, .15)/.15*6
        i = np.arange(n*n).reshape(n, n); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); merged(name, np.stack([X, Y, Z], -1), F, m, smooth=True)
    return m
def bez(P, u):
    a, b, c, d = map(np.array, P); return (1-u)**3*a+3*(1-u)**2*u*b+3*(1-u)*u*u*c+u**3*d
EP = Vector((-52, 330, 262)); ER = 40.
def chain_pts(z0):
    """points from the ground up along the kite tail to the Earth: arc-length spaced"""
    P = [(0, 0, z0), (3, 6, 46), (74, 120, 118), tuple(EP)]; U = np.linspace(0, 1, 6000); Q = np.array([bez(P, u) for u in U]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; return Q, s
def cam_at(t):
    g_ = t; t = warp(t, WP)
    p = path([(11.6, (5, -13, 30)), (12.30, (2.2, -12.6, 2.4), 2.6), (13.3, (1.5, -12.0, 2.2), 1.), (14.05, (1.7, -23.0, 2.6), 1.8), (15.45, (.9, -24.4, 2.5), 1.), (15.80, (-.6, -14.6, 3.2), 2.), (16.8, (-.4, -14.0, 3.1), 1.), (17.05, (-.3, -15.2, 3.2), 1.6), (17.80, (-.1, -14.9, 3.1), 1.), (18.15, (-4, 26, 24), 2.2), (18.42, (-39, 246, 196), 1.8)], t)
    g = path([(11.6, (0, 0, 40)), (12.30, (0, 0, 4.4), 2.6), (13.3, (0, 0, 4.4), 1.), (14.05, (0, 0, 10.5), 1.8), (15.45, (0, 0, 10.8), 1.), (15.80, (0, 0, 4.1), 2.), (16.8, (0, 0, 4.0), 1.), (17.05, (0, 0, 3.4), 1.6), (17.80, (0, 0, 3.4), 1.), (18.1, (-22, 140, 108), 1.8), (18.45, (-52, 330, 262), 1.2)], t); r = path([(11.6, 7), (12.3, -1.4), (13.2, -.5, 1.), (15.45, .4), (15.82, 1.0), (17.8, .2, 1.), (18.4, 9)], t); sh = .03
    for h, a in ((LAND, .34), (CARD, .42), (RA, .12), (RB, .14)):
        if g_ > h: p = (p[0]+a*.4*math.exp(-9*(g_-h))*math.sin(55*(g_-h)), p[1], p[2]+a*math.exp(-9*(g_-h))*math.sin(48*(g_-h)))
    return tuple(a+sh*fbm(t*1.2, i) for i, a in enumerate(p)), tuple(a+sh*fbm(t, i+5) for i, a in enumerate(g)), r+.2*fbm(t, 9)
def dust(sc, hits, m, n=260):
    """grains thrown up at every landing: no air, so they fly in clean arcs. Lunar gravity, a little faster for rhythm"""
    rng = np.random.default_rng(5); bpy.ops.mesh.primitive_ico_sphere_add(radius=1, subdivisions=1); g = bpy.context.active_object; g.data.materials.append(m); G = []
    for (x, y, w, th, k) in hits:
        for i in range(int(n*k)):
            a = rng.uniform(0, 2*math.pi); v = rng.gamma(2.2, 1.15)*k**.3; el = math.radians(rng.uniform(16, 58)); s = rng.lognormal(-3.6, .55); o = bpy.data.objects.new('g', g.data); sc.collection.objects.link(o); o.scale = (s, s*rng.uniform(.6, 1), s*rng.uniform(.5, 1)); o.rotation_euler = tuple(rng.uniform(0, 3, 3)); G.append((o, np.array([x+math.cos(a)*w*.5*rng.uniform(.6, 1), y+math.sin(a)*.6, .02]), np.array([math.cos(a)*v*math.cos(el), math.sin(a)*v*math.cos(el)*.8-.3, v*math.sin(el)]), th))
    g.hide_render = True; return G
def build(W, H, spp, shutter=.5, light=False):
    sc = setup(W, H, spp, expo=.1, shutter=shutter); stars(sc, .7); s, d = sun(sc, 15, 246, 7.2, (1, .95, .87), .5); m = ground(sc)
    e, o, sd = earth(sc, r=ER, rot=(0, 0, 0)); [setattr(sd.inputs[i], 'default_value', d[i]) for i in range(3)]
    v = (Vector((0, -13, 2))-EP).normalized(); e.rotation_euler = (v.to_track_quat('Z', 'Y').to_matrix() @ Matrix.Rotation(math.radians(180-8), 3, 'Z')).to_euler(); o.rotation_euler = globe_rot(26, 28); e.location = EP
    ch = chair(); c = bpy.data.objects.new('chair', ch); sc.collection.objects.link(c); c.location = (4.7, 3.6, .0); c.rotation_euler = (0, 0, math.radians(-38)); c.scale = (1.5,)*3
    k = bpy.data.objects.new('cool', None); sc.collection.objects.link(k); k.location = (7.1, 4.6, 0); k.rotation_euler = (0, 0, .5); O = [cubes('c1', [(0, 0, -.05, 1.7, 1.05, 1.0, 0)], mat('cblue', (.02, .16, .50), .35, coat=.3)), cubes('c2', [(0, 0, .95, 1.78, 1.12, .24, 0)], mat('cwhite', (.86, .86, .84), .35, coat=.3))]
    for o_ in O: o_.parent = k; md = o_.modifiers.new('b', 'BEVEL'); md.width = .07; md.segments = 3
    h8 = slab('h8', .06, 1.0); zh = h8['h']/2-.12; dots = [slab(k, .08, 1.15) for k in ('dots', 'dots1', 'dots2')]; card = slab('card', .10, 1.12); ra, rb = slab('r1', .08, .42), slab('r2', .08, .460)
    Q, S = chain_pts(h8['h']+.0); rnd = random.Random(21); fd = feed(rnd); dk_ = list(DECK[45:]); T = []; q = 0.
    while q < S[-1]-ER*.8:
        k = dk_.pop(0) if dk_ else next(fd); g = 1.25*(1+min(q/120, 2.6)); b = slab(k, .06, g); T.append((b, q+b['h']/2, rnd.gauss(0, 3), rnd.uniform(-.3, .3)+(-.8 if MJ[k]['mine'] else .8)*(0 if MJ[k]['sys'] else 1), g)); q += b['h']+.07*g
    print('chain', len(T)); L_ = S[-1]
    def at(s): i = min(np.searchsorted(S, s), len(Q)-1); return Q[max(i, 0)]
    area(sc, (-7, -13, 8), (0, 0, 3), 7, 620, (1, .93, .85)); area(sc, (-14, 30, 26), (0, 0, 4), 16, 5200, (.30, .55, 1.)); cam = camera(sc, 24, 14)
    D = dust(sc, [(0, 0, 7, LAND, 1.), (-.2, -4.6, 5.5, CARD, 1.1), (-1.35, -7.5, 3.4, RA, .14), (1.45, -8.2, 3, RB, .14)], m, 170 if light else 300)

    def drop(o, t, th, home, z0, lean=0., yaw=0., kick=.12):
        q = (t-th)/.17+1
        if q < 0: loc, rot = (home[0], home[1]-50, -60), (lean, 0, yaw)
        elif q < 1: k = q**1.6; loc, rot = (home[0], home[1], lerp(z0, home[2], k)), (lean+.5*(1-k), .25*(1-k), yaw+.3*(1-k))
        else: v = t-th; b = math.exp(-7*v)*math.sin(20*v); loc, rot = (home[0], home[1], home[2]+max(0, .16*math.exp(-6*v)*math.sin(15*v))), (lean+kick*b, .03*b, yaw+.05*b)
        return loc, rot
    def fr(t, f):
        p, tg, r = cam_at(t); tw = warp(t, WP); cam.data.shift_y = path([(10.75, .0), (11.35, .055), (13.12, .055), (13.62, -.042), (15.9, -.042)], t); cam.data.keyframe_insert('shift_y', frame=f); fo = path([(12.3, 12), (15.45, 18), (15.8, 10.), (18, 10.)], tw); aim(cam, f, p, tg, r, focus=fo, lens=path([(11.6, 20), (12.3, 23), (14.05, 21.5), (15.45, 21.5), (15.82, 23.5), (17.8, 23.5), (18.4, 20)], tw))
        yk = max(0, t-YANK); pull = 0 if yk <= 0 else (yk/.36)**2.4*L_*.95; grow = clamp((t-(LAND-.62))/.60)
        for b, s, yaw, x, g in T:
            front = L_*(1-grow**1.5); sh = (front if grow < 1 else 0)+pull; ss_ = s+sh; w = at(ss_); vis = ss_ < L_-ER*.7
            wob = .5*math.exp(-6*(t-LAND))*math.sin(20*(t-LAND)-s*.5)*math.exp(-s/22) if t > LAND else 0
            gg = g if not (sh > 0) else 1.25*(1+min(ss_/120, 2.6)); key(b, f, loc=(w[0]+(x+wob)*gg/1.25, w[1], w[2]), rot=(0, 0, math.radians(yaw+2.5*math.sin(s*.05+t*1.3))), scl=gg if vis else .001)
        def fly(loc, rot, dl):                                                      # everything on the ground follows the chain up
            y = max(0, yk-dl); k = min(1.4, (y/.42)**2.4); return ((lerp(loc[0], 0, min(k*1.5, 1)), lerp(loc[1], 0, min(k*1.5, 1)), loc[2]+k*60), (rot[0]+k, rot[1], rot[2]+k*2)) if y > 0 else (loc, rot)
        l, ro = drop(h8, t, LAND, (0, 0, zh), 62); l, ro = fly(l, ro, .0); key(h8, f, loc=l, rot=ro)
        l, ro = drop(card, t, CARD, (-.2, -4.6, card['h']/2-.1), 30, lean=math.radians(-4)); l, ro = fly(l, ro, .10); key(card, f, loc=l, rot=ro)
        l, ro = drop(ra, t, RA, (-1.24, -8.3, ra['h']/2-.05), 26, lean=math.radians(-13), yaw=.10); l, ro = fly(l, ro, .06); key(ra, f, loc=l, rot=ro)
        l, ro = drop(rb, t, RB, (1.12, -8.6, rb['h']/2-.05), 26, lean=math.radians(-13), yaw=-.12); l, ro = fly(l, ro, .03); key(rb, f, loc=l, rot=ro)
        a = spring(t-DOT, 3., 11.)*(1-clamp((t-DOT-.66)/.06)); ph = int((t-DOT)*FPS/5) % 3
        for i, dd in enumerate(dots): key(dd, f, loc=(1.7, -3.6, .66), rot=(math.radians(-10), 0, -.10), scl=1.15*max(a, .001) if i == ph and t > DOT else .001)
        for o_, x0, v0, th in D:
            u = t-th; q_ = x0+v0*u*1.5+np.array([0, 0, -.5*4.6*(u*1.5)**2]) if u > 0 else np.array([x0[0], x0[1], -3.]); 
            if q_[2] < -.05 and u > 0: q_[2] = -.05
            key(o_, f, loc=tuple(q_))
    animate(T0, T1, fr)
    for b in [x[0] for x in T]+dots:                                              # no smear when a slab is switched on or off
        pass
    return sc
if __name__ == '__main__':
    a = C.args_after_dashes(); O, W, H, SPP = a[0], int(a[1]), int(a[2]), int(a[3]); sc = build(W, H, SPP, shutter=float(os.environ.get('SHUTTER', '.5'))); render(sc, eval(a[4]), O, 'd')
