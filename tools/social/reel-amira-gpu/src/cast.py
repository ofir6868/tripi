from sets import *
def beads(name, pts, r, cols, par):
    for i, p in enumerate(pts): ell(name, (r,)*3, mat('bead'+cols[i % len(cols)], cols[i % len(cols)], .35, coat=.5), par, p, nu=16, nv=10)
BC = ['#e8553a', '#f2b93f', '#2a8c93', '#f4ead5', '#8c3f7a']
def braid(p, root, L, col, r=.05, n=9, out=(0, 0), ang=0):
    """a plait hanging from the upper half of the head, wool, with beads at the end"""
    G = empty(p.n+'braid', root, p.up); m = mat(p.n+'hair', col, .85, sheen=.4, bump=.3); K = 60; P = []
    for k in range(3):
        for s in range(9):
            a0 = s*2*math.pi/9; pts = []
            for q in np.linspace(0, 1, K):
                f = q*n*math.pi; x = r*.75*math.sin(f+k*2*math.pi/3); y = r*.5*math.sin(2*(f+k*2*math.pi/3)); rr = r*.52*(1-.3*q)
                pts.append((x+rr*math.cos(a0)+out[0]*q, y+rr*math.sin(a0)*.8+out[1]*q, -L*q))
            P.append(pts)
    strands(p.n+'plait', P, r*.24, m, G, taper=.8); beads('bd', [(out[0], out[1], -L-.03-.075*i) for i in range(3)], .042, BC, G); G.rotation_euler = (0, ang, 0); return G
def straps(p, r, x0, w, m):
    """flat undershirt straps lying on the shoulders (an ellipsoid of radii r)"""
    for sx in (-1, 1):
        V = []; n, k = 26, 7
        for i in range(n):
            f = math.radians(5+215*i/(n-1))
            for j in range(k):
                u = 2*j/(k-1)-1; ww = w*(1+.35*(i/(n-1))**3); x = sx*x0+u*ww; g = math.sqrt(max(.02, 1-(x/r[0])**2)); h = 1.035+.045*(1-u**4); V.append((x, r[1]*g*h*math.cos(f), r[2]*g*(h+.06)*math.sin(f)))
        F = [(i*k+j, i*k+j+1, (i+1)*k+j+1, (i+1)*k+j) for i in range(n-1) for j in range(k-1)]
        o = mesh('strap', V, F, m, p.root, (0, 0, p.tz-.12)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .035; q.offset = 0; b = o.modifiers.new('b', 'SUBSURF'); b.levels = b.render_levels = 1
def dad(where):
    p = Puppet('dad', 3, w=.6, d=.52, hu=.5, hl=.36, e=.86, skin='#dc9a68', iris='#4a3420', eye=.165, eyex=.185, eyez=.24, brow='#3b322d', browt=.05, browl=.17, nose=(.145, .14, .12), nosec='#d2835a', nosez=.06, torso='#f1ede2', th=2.4, belly=.55, pants='#2d3b55', tw=.72, sleeve='#dc9a68', bags='#c4825a', weave=34, collar='#f1ede2')
    hy = p.d*.45
    # side hair and moustache
    p.hair_fuzz('#5a514b', n=26000, L=.10, rad=.0045, keep=lambda c: ((np.abs(c[:, 0]) > .40) & (c[:, 1]+hy > -.12) & (c[:, 2] > .10) & (c[:, 2] < .34)).astype(float)+((c[:, 1]+hy > .25) & (c[:, 2] < .34)).astype(float)+1e-9, down=.5)
    P = []; m = mat('stache', '#4a403a', .85, sheen=.3)
    for _ in range(1500):
        x = p.rng.uniform(-1, 1); sx = np.sign(x); X = x*.27; z0 = -.015+.03*(1-abs(x)); y0 = -p.d*math.sqrt(max(.05, 1-(X/p.w)**2))-hy-.005+.05*abs(x); q = p.rng.normal(0, .012, 3)
        P.append([(X*.8, y0+.02, z0+.045), (X+sx*.02+q[0], y0-.075+q[1], z0+.03+q[2]), (X+sx*.055+q[0]*2, y0-.09+q[1], z0-.035-.03*abs(x)+q[2])])
    strands('stache', P, .0085, m, p.up, taper=.5)
    # chest hair above the undershirt, bare shoulders: a skin yoke over the shirt
    ye = ell('yoke', (.60, .42, .22), p.mskin, p.root, (0, 0, p.tz-.12)); 
    if where != 'salon': P, Q = sample(ye, 420, p.rng, lambda c: ((c[:, 1] < -.2) & (np.abs(c[:, 0]) < .2) & (c[:, 2] > -.08)).astype(float)+1e-9); strands('chest', np.stack([P, P+Q*.022+p.rng.normal(0, .012, P.shape), P+Q*.032+p.rng.normal(0, .025, P.shape)], 1), .003, m, ye)
    if where == 'salon': straps(p, (.60, .42, .22), .34, .085, mat('dadcloth'))
    if where == 'andes':
        m = mat('poncho', '#fff', .97, bump=.7, weave=20, sheen=.5, img=T+'poncho.png'); V = []; uv = []; nu, nv = 90, 26
        for j in range(nv):
            q = j/(nv-1)
            for i in range(nu):
                a = 2*math.pi*i/nu; fr = -math.sin(a); R = .33+q*.72+.03*q*math.sin(a*9)+.02*q*math.sin(a*5+1); z = .10-.30*q**1.0-1.0*q**2.2
                op = max(0, 1-abs(((a-1.5*math.pi+math.pi) % (2*math.pi))-math.pi)/.42); z -= .42*op*(1-q)**2
                V.append((R*1.06*math.cos(a), R*.80*math.sin(a), z)); uv.append((i/nu*2 % 1, 1-(.05+q*.9)))
        o = mesh('ponch', V, grid(nu, nv), m, p.root, (0, 0, p.tz+.02), uv=uv); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .03
        P = []
        for i in range(0, 220):
            a = 2*math.pi*i/220; R = 1.05+.03*math.sin(a*9)+.02*math.sin(a*5+1); b = (R*1.06*math.cos(a), R*.80*math.sin(a), p.tz-1.18); P.append([b, (b[0]*1.01, b[1]*1.01, b[2]-.06), (b[0]*1.0, b[1]*1.0, b[2]-.13)])
        strands('pfr', P, .011, mat('fringe', '#e9dcc0', .95), p.root)
        for sx in (-1, 1): braid(p, (sx*.60, -hy-.03, .22), .52, '#5a514b', r=.062, n=6, out=(sx*.10, -.05))
        beads('neck', [(.33*math.sin(t), -.20-.24*math.cos(t), p.tz+.06-.16*math.cos(t)) for t in np.linspace(-1.35, 1.35, 15)], .036, BC, p.root)
    return p
def son(where):
    p = Puppet('son', 7, w=.53, d=.49, hu=.54, hl=.32, e=.88, skin='#e0a271', iris='#3a5a3c', eye=.17, eyex=.18, eyez=.27, brow='#2c1d16', browt=.032, browl=.15, nose=(.1, .11, .095), nosec='#d98f62', nosez=.08, torso='#2f7f86' if where != 'salon' else '#f1ede2', th=2.4 if where == 'salon' else 1.5, pants='#7a5a86' if where == 'salon' else None, tw=.6 if where != 'salon' else .66, sleeve='#e0a271' if where == 'salon' else None, weave=30, collar='#f0b93f' if where != 'salon' else '#f1ede2')
    hy = p.d*.45; p.curls('#33211a', n=520, R=.05, L=.17, zmin=.42)
    p.hair_fuzz('#33211a', n=9000, L=.03, rad=.0024, part='lo', keep=lambda c: ((c[:, 2] < -.05)).astype(float)+1e-9)
    for i, (x, y, a) in enumerate(((-.50, -.10, 1), (-.52, .05, 2), (.50, -.10, 1), (.52, .05, 2), (-.46, -.22, 1), (.46, -.22, 1))): braid(p, (x, y-hy, .30), .62-.05*(i % 3), '#33211a', r=.042, n=9, out=(np.sign(x)*.07, -.03))
    tube('band', [(.475*math.cos(t), .445*math.sin(t)-hy, .455+.03*math.sin(t)) for t in np.linspace(0, 2*math.pi, 13)[:-1]], .036, mat('bandm', '#d9562f', .95, bump=.5, weave=40, sheen=.4), p.up, cyc=True)
    if where == 'salon':
        ye = ell('syoke', (.55, .40, .22), p.mskin, p.root, (0, 0, p.tz-.12))
        straps(p, (.55, .40, .22), .32, .08, mat('soncloth'))
    else:
        bg = mat('pack', '#d9562f', .9, bump=.6, weave=24, sheen=.3); b2 = mat('pack2', '#2d3b55', .9, bump=.6, weave=24, sheen=.3); B = empty('bpack', (0, .55, -.1), p.root)
        box('bp', (1.12, .6, 1.7), bg, B, (0, 0, -.05), .2, 6); box('bplid', (1.16, .64, .36), b2, B, (0, 0, .92), .15, 6)
        o = tube('mat_', [(-.72, 0, 1.24), (.72, 0, 1.24)], .17, mat('smat', '#5f8f7c', .9, bump=.5), B)
        for x in (-.4, .4): tube('bst', [(x, -.02, 1.43), (x, -.33, 1.2), (x, -.34, .8)], .028, b2, B)
        for sx in (-1, 1): tube('shst', [(sx*.36, .30, p.tz+.0), (sx*.35, -.02, p.tz+.05), (sx*.36, -.34, p.tz-.12), (sx*.42, -.46, p.tz-.62)], .06, b2, p.root)
        for i, (x, z) in enumerate(((-.62, .3), (.63, .1))): cyl('mug', .1, .18, mat('tin', '#dfe6ea', .3, metal=.8), B, (x, -.1, z-.4))
    return p
def alpaca():
    p = Puppet('alp', 9, w=.30, d=.40, hu=.27, hl=.155, e=.92, skin='#efe3cc', iris='#1c1410', eye=.105, eyex=.215, eyez=.26, brow='#e6d6b8', browt=.01, browl=.02, nose=(.075, .05, .05), nosec='#8a6a5a', nosez=.10, torso='#efe3cc', tw=.40, th=1.9, ears=False, neck=.9, pupil=1.0)
    r = p.rng; m = mat('wool', '#f4ead6', .95, sheen=.6, bump=.4)
    def wool(par, pts, n, R, L, rad=.010):
        P = []
        for _ in range(n):
            c, nr = pts(r); nr = Vector(nr).normalized(); a = nr.orthogonal().normalized(); b = nr.cross(a); f = r.uniform(0, 6.28); u = np.linspace(0, 1, 14); l = L*r.uniform(.7, 1.3)
            P.append([np.array(Vector(c)+nr*(l*q)+(a*math.cos(f+13*q)+b*math.sin(f+13*q))*R*(.4+.6*q)) for q in u])
        strands('wool', P, rad, m, par, taper=.8)
    hy = p.d*.45
    tube('nkw', [(0, .12, -.4), (0, .06, .4), (0, .02, .98)], [.36, .25, .22], mat('wool'), p.root)
    def nk(r): z = r.uniform(-.9, 1.0); a = r.uniform(0, 6.28); R = .36-.10*(max(z, -.35)+.35)/1.35*1.3+(.08 if z < -.35 else 0); return (R*math.cos(a), .09+R*math.sin(a)-.05*z, z), (math.cos(a), math.sin(a), .1)
    wool(p.root, nk, 2300, .035, .10)
    def tp(r): a = r.uniform(0, 6.28); q = r.uniform(0, 1)**.5; return (.21*q*math.cos(a), .20*q*math.sin(a)-hy+.10, .22+.05*(1-q)), (.5*math.cos(a)*q, .5*math.sin(a)*q-.25, 1)
    wool(p.up, tp, 420, .04, .19)
    def ck(r): s = r.choice([-1, 1]); a = r.uniform(-.5, 1.2); z = r.uniform(-.02, .2); return (s*.29, .12+a*.12-hy, z), (s, .1, 0)
    wool(p.up, ck, 260, .03, .08)
    for sx in (-1, 1):
        e = ell('aear', (.055, .035, .17), mat('alpskin'), p.up, (sx*.17, -hy+.16, .40)); e.rotation_euler = (0, sx*.35, 0); fuzz(e, 1200, .03, .002, mat('alpfz'), r)
        beads('tas', [(sx*.255, -hy+.12, .30-.05*i) for i in range(2)], .034, BC[2:] if sx > 0 else BC, p.up)
    return p
