import math, os
import numpy as np
from pup import *
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex')+'/'
rg = np.random.default_rng(11)
def light(kind, loc, tgt, size, e, col, name='l', spread=None):
    l = bpy.data.lights.new(name, kind); l.energy = e; l.color = col
    if kind == 'AREA':
        l.size = size
        if spread: l.spread = math.radians(spread)
    elif kind == 'SUN': l.angle = size
    else: l.shadow_soft_size = size
    o = bpy.data.objects.new(name, l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def world(col, s):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; n = w.node_tree.nodes['Background']; n.inputs[0].default_value = (*col, 1); n.inputs[1].default_value = s
def uvsphere(name, r, m, par, loc, nu=64, nv=32):
    ph = np.linspace(-math.pi/2, math.pi/2, nv); th = np.linspace(0, 2*math.pi, nu); V = []; uv = []
    for p in ph:
        for t in th: V.append((r*math.cos(p)*math.cos(t), r*math.cos(p)*math.sin(t), r*math.sin(p))); uv.append((t/(2*math.pi), p/math.pi+.5))
    return mesh(name, V, grid(nu, nv, False), m, par, loc, uv=uv)
def cyl(name, r, h, m, par=None, loc=(0, 0, 0), r2=None, nu=48, bev=.02, open_=False):
    r2 = r if r2 is None else r2; th = np.linspace(0, 2*math.pi, nu, endpoint=False); prof = [(r-bev, 0), (r, bev), (r2, h-bev), (r2-bev, h)]
    if open_: prof += [(r2-bev*2.2, h-bev), (r-bev*2.2, bev*2)]
    V = [(a*math.cos(t), a*math.sin(t), z) for a, z in prof for t in th]; F = grid(nu, len(prof)); F.append(tuple(range(nu))[::-1])
    F.append(tuple((len(prof)-1)*nu+i for i in range(nu))) ; return mesh(name, V, F, m, par, loc)
# ---------------------------------------------------------------- the living room
def salon(tv=None):
    """TV shows whatever image path is set by set_tv()"""
    R = empty('salon'); S = {'root': R}
    wl = mat('wall', '#6f9a94', .95, bump=.25, bscale=40, vary=.04); plane('wallp', 12, 9, wl, R, (0, 2.9, 1.5))
    for x in np.arange(-5, 5.1, .42): plane('stripe', .07, 9, mat('stripe', '#638d88', .95, bump=.25), R, (x, 2.892, 1.5))
    plane('floor', 12, 9, mat('floorm', '#c9b290', .6, bump=.15, vary=.06), R, (0, 0, -2.1), (0, 0, 0))
    box('skirt', (12, .06, .3), mat('skirtm', '#efe4cd', .7), R, (0, 2.86, -1.95))
    # sofa
    sm = mat('sofa', '#b5623c', .95, bump=.6, weave=16, sheen=.4, vary=.06)
    box('sback', (4.6, .55, 1.5), sm, R, (-.9, 2.35, -.55), .2, 6); box('sseat', (4.6, 1.0, .6), sm, R, (-.9, 1.9, -1.35), .16, 5)
    for x, c in ((-1.75, '#e9c46a'), (-.75, '#f0e2c6')): box('cush', (.8, .3, .75), mat('cu'+c, c, .95, bump=.5, weave=30, sheen=.4), R, (x, 1.95, -.05), .14, 6, (.25, .12, .12))
    # sideboard and TV on the right
    wd = mat('wood', '#8a5a34', .5, bump=.12, bscale=8, vary=.12); box('board', (2.3, .7, 1.15), wd, R, (1.75, 2.45, -1.5), .05)
    for x in (1.2, 2.3): box('drawer', (1.0, .05, .8), mat('wood2', '#9c6a40', .5, bump=.12, vary=.1), R, (x, 2.08, -1.5), .04); ell('knob', (.045,)*3, mat('brass', '#c9a24a', .3, metal=1), R, (x, 2.02, -1.5))
    tvb = mat('tvb', '#1b1c20', .4, coat=.3); box('tv', (1.72, .16, 2.02), tvb, R, (1.42, 2.3, .72), .06); box('tvs', (.6, .4, .08), tvb, R, (1.42, 2.35, -.5), .03)
    m = mat('tvscr', '#203040', .25, emit=1.0, img=tv or T+'photo.png', coat=.5); m.node_tree.nodes['Image Texture'].image.colorspace_settings.name = 'sRGB'
    S['tv'] = m.node_tree.nodes['Image Texture']; plane('tvp', 1.56, 1.86, m, R, (1.42, 2.214, .72))
    # wall things on the left
    for i, (x, z, w, h, t) in enumerate(((-1.42, 1.62, .62, .76, 'photo.png'), (-2.2, 1.35, .56, .4, 'diploma.png'))):
        box('frame', (w+.12, .07, h+.12), wd, R, (x, 2.86, z), .03, rot=(0, .03*(-1)**i, 0)); plane('pic', w, h, mat('pic'+t, '#fff', .6, img=T+t), R, (x, 2.818, z), (math.pi/2, 0.03*(-1)**i, 0))
    # lamp
    cyl('shade', .34, .42, mat('shade', '#f1d9a6', .9, emit=1.1, bump=.4, weave=40), R, (-.35, 2.62, 1.28), .22, open_=True); tube('lampst', [(-.35, 2.62, -.6), (-.35, 2.62, 1.3)], .025, mat('brass'), R)
    # plant
    cyl('pot', .2, .3, mat('pot', '#d98c5f', .9, bump=.3), R, (2.62, 2.35, -.92), .26)
    for i in range(16):
        a = rg.uniform(0, 6.28); l = rg.uniform(.4, .85); tube('leaf', [(2.62, 2.35, -.65), (2.62+math.cos(a)*l*.3, 2.35+math.sin(a)*l*.2, -.65+l*.7), (2.62+math.cos(a)*l*.6, 2.35+math.sin(a)*l*.35, -.65+l*.75)], [.02, .055, .004], mat('leaf', '#4f7f4a', .8, bump=.3, sheen=.3, vary=.15), R)
    world((.55, .62, .75), .42)
    light('AREA', (-3.4, -3.2, 3.2), (0, 0, .5), 1.8, 330, (1, .87, .70), 'key'); light('AREA', (3.6, -2.2, 1.6), (0, 0, .5), 1.6, 110, (.62, .78, 1), 'fill'); light('AREA', (1.5, 2.4, 3.4), (0, 0, .9), .9, 210, (1, .75, .5), 'rim'); light('POINT', (-.35, 2.3, 1.45), (0, 0, 0), .15, 26, (1, .75, .45), 'lamp')
    return S
def bin_(par, loc):
    B = empty('bin', loc, par); me = mat('steel', '#c6ccd0', .28, metal=1, bump=.05, bscale=6); cyl('binb', .43, 1.15, me, B, (0, 0, -1.15), .5, bev=.02, open_=True); cyl('bagr', .515, .1, mat('bag', '#23252a', .35, coat=.3, bump=.8, bscale=14), B, (0, 0, -.09), .52, bev=.02, open_=True)
    dk = mesh('bind', [(.47*math.cos(t), .47*math.sin(t), -.25) for t in np.linspace(0, 6.283, 40, endpoint=False)], [tuple(range(40))], mat('bag'), B); return B
def globe(par, loc=(0, 0, 0)):
    G = empty('globe', loc, par); uvsphere('gl', .4, mat('globem', '#fff', .75, img=T+'globe.png', bump=.25, bscale=70, sheen=.4), G, (0, 0, 0))
    a = [(.46*math.sin(t), 0, .46*math.cos(t)) for t in np.linspace(.15, math.pi-.1, 8)]; tube('merid', a, .022, mat('brass'), G); ell('gn', (.04, .04, .05), mat('brass'), G, (0, 0, .42)); return G
def suitcase(par, loc):
    S = empty('case', loc, par); br = mat('leather', '#7a4527', .55, bump=.35, bscale=26, vary=.1); st = mat('strap', '#d8b27a', .6, bump=.3); br_ = mat('brass')
    box('cb', (1.9, .95, .42), br, S, (0, 0, -.21), .06, 4); box('inn', (1.76, .8, .1), mat('lining', '#d9c7a4', .9, bump=.4, weave=40), S, (0, 0, -.04), .02)
    L = empty('lid', (0, .47, 0), S); box('cl', (1.9, .95, .3), br, L, (0, -.475, .15), .06, 4); box('cli', (1.76, .8, .02), mat('lining'), L, (0, -.475, .004), .005)
    for x in (-.55, .55): box('s1', (.11, .98, .02), st, L, (x, -.475, .305), .008); box('s2', (.11, .02, .28), st, L, (x, -.955, .16), .008); box('s3', (.11, .02, .4), st, S, (x, -.482, -.22), .008); box('bk', (.17, .04, .1), br_, S, (x, -.5, -.05), .015)
    tube('hd', [(-.2, -.49, -.18), (-.18, -.6, -.2), (.18, -.6, -.2), (.2, -.49, -.18)], .03, st, S)
    cl = [('#e8694a', (-.45, .1, .06)), ('#f2b93f', (.2, .05, .08)), ('#3f7f94', (.6, -.1, .05))]
    for c, p in cl: ell('cloth', (.36, .3, .13), mat('cl'+c, c, .95, bump=.6, weave=30, sheen=.4), S, p, e=.8)
    slv = tube('slv', [(.55, -.35, .02), (.62, -.55, .0), (.66, -.62, -.25)], [.1, .1, .08], mat('cl#e8694a'), S); return S, L
# ---------------------------------------------------------------- the Andes, in wool
def ridge(name, y, base, amp, col, seed, w=16, cap=None, fz=0, n=150, step=0, colb=None, d=1.6):
    r = np.random.default_rng(seed); xs = np.linspace(-w/2, w/2, n); h = np.zeros(n); f = .35
    for k in range(5): h += amp/(1.75**k)*np.sin(xs*f+r.uniform(0, 6.28)); f *= 1.95
    h = base+np.abs(h)*.9; V = []; K = 34
    for j, q in enumerate(np.linspace(0, 1, K)):
        z = (h+3)*(1-q)**(.8)-3; yy = y-d*q
        if step: z = z+.05*np.sin(q*step)
        V += [(x+.05*math.sin(x*3+q*8), yy+.12*math.sin(x*2.1+j*.4), zz) for x, zz in zip(xs, z)]
    F = grid(n, K, False); o = mesh(name, V, F, mat(name, col, .97, bump=.7, bscale=22, sheen=.6, vary=.13))
    rn = np.random.default_rng(seed+1)
    if fz: fuzz(o, fz, .075, .0045, mat(name+'f', colb or col, .95, sheen=.4), rn, K=3)
    if cap:
        top = np.array([h[np.clip(((x+w/2)/w*(n-1)).astype(int), 0, n-1)] for x in [np.array(V)[:, 0]]][0])
        def kp(c):
            i = np.clip(((c[:, 0]+w/2)/w*(n-1)).astype(int), 0, n-1); return ((c[:, 2] > h[i]-.55-.25*np.sin(c[:, 0]*7)) & (h[i] > base+cap)).astype(float)+1e-9
        fuzz(o, 60000, .10, .014, mat('snow', '#f7f4ec', .9, sheen=.5), rn, kp, K=3, lay=1.4)
    return o
def cloud(loc, s, seed):
    r = np.random.default_rng(seed); c = empty('cloud', loc); m = mat('cotton', '#ffffff', .95, sheen=.6, bump=.4, bscale=9)
    for i in range(9):
        o = ell('puff', tuple(s*r.uniform(.26, .5)*k for k in (1.2, .7, .8)), m, c, (s*r.uniform(-.95, .95), s*r.uniform(-.15, .15), s*r.uniform(-.1, .22)), nu=28, nv=14); fuzz(o, 5000, .05*s, .0035, m, r, K=3, lay=1.3)
    return c
def andes():
    S = {}; sky = mat('sky', '#79b9d6', .95, bump=.35, weave=5, vary=.05); plane('skyp', 30, 18, sky, None, (0, 11, 3))
    ridge('far', 9.5, 1.2, 1.9, '#8a86ab', 3, 20, cap=.7); ridge('mid', 7.2, .55, 1.15, '#5f8f7c', 8, 18, fz=26000, step=60, colb='#6fa388'); ridge('near', 5.0, -.35, .75, '#7fa05a', 21, 14, fz=42000, step=46, colb='#93b567')
    S['clouds'] = [cloud((-2.35, 8.3, 4.75), .9, 1), cloud((2.5, 8.6, 3.9), 1.25, 2), cloud((.2, 8.8, 2.55), .6, 3)]
    gm = mat('grass', '#8fae58', .97, bump=.5, sheen=.5, vary=.12); g = mesh('ground', [(-6, -3, -1.7), (6, -3, -1.7), (6, 5, -1.1), (-6, 5, -1.1)], [(0, 1, 2, 3)], gm); 
    fuzz(g, 26000, .12, .006, mat('grassf', '#a5c46c', .95), rg, K=3)
    # the stone wall with a blanket
    st = [mat('stone%d' % i, c, .97, bump=.8, bscale=16, sheen=.4, vary=.12) for i, c in enumerate(('#b9ab98', '#a3988a', '#c9bda8', '#8f8a84'))]
    for row in range(4):
        x = -3.2+(.2 if row % 2 else 0)
        while x < 3.2: w = rg.uniform(.4, .72); ell('rock', (w*.53, .3, .2), st[rg.integers(4)], None, (x+w/2, -.62+rg.uniform(-.04, .04), -1.65+row*.33), e=.72, nu=26, nv=14); x += w
    bm = mat('blanket', '#fff', .97, bump=.6, weave=22, sheen=.5, img=T+'blanket.png'); V = []; uv = []; nx, ny = 70, 40
    for j in range(ny):
        q = j/(ny-1)
        for i in range(nx):
            x = -1.05+2.1*i/(nx-1); a = q*2.0
            if a < .55: y, z = -.36-a*1.13, -.33
            else: y, z = -1.0-.02*math.sin(x*16)-.03*math.sin(x*7+1), -.33-(a-.55)*.72
            V.append((x+.02*math.sin(q*9), y, z+.02*math.sin(x*5)*(a < .55))); uv.append((i/(nx-1), 1-q))
    b = mesh('blk', V, grid(nx, ny, False), bm, uv=uv); so = b.modifiers.new('s', 'SOLIDIFY'); so.thickness = .035
    P = [[(x, -1.02, -1.36), (x+rg.uniform(-.02, .02), -1.03, -1.45), (x+rg.uniform(-.03, .03), -1.02, -1.55)] for x in np.linspace(-1.04, 1.04, 80)]; strands('fringe', P, .012, mat('fringe', '#e9dcc0', .95))
    world((.62, .78, 1), .75); light('SUN', (-3, -5, 6), (0, 0, 0), .06, 3.1, (1, .93, .80), 'sun'); light('AREA', (2.6, -3.6, 1.6), (0, 0, .4), 2, 90, (1, .86, .7), 'bounce'); light('AREA', (.6, 2.2, 2.8), (0, 0, .7), .8, 95, (1, .95, .85), 'rim')
    return S
