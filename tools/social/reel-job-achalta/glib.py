from sets import *
COL = dict(dad='#2f7fd0', slim='#8a5bd6', smile='#ff7a2f', beanie='#1fae8c')
def headset(p, col, R_=.66, band=.045, mic=-1, zc=0.):
    H = p.H; m = clay(col, .35, .06, .4, 0); dk = clay('#1b1e28', .5, .08, .1, 0)
    tube('hp', [((H.a+.06)*math.cos(a), .03, zc+R_*math.sin(a)) for a in np.linspace(0, math.pi, 13)], band, m, p.head)
    for sx in (-1, 1):
        sphere('cup', 1, (sx*(H.a+.05), .0, -.01), m, p.head, (.10, .17, .19)); sphere('pad', 1, (sx*(H.a-.0), -.01, -.01), dk, p.head, (.09, .185, .205))
    x = mic*(H.a+.07); tube('mic', [(x, -.08, -.12), (x*.98, -.32, -.30), (x*.74, H.y(.3, -.3)-.16, -.40), (mic*.21, H.y(.2, -.36)-.13, -.43)], .018, dk, p.head)
    sphere('micb', 1, (mic*.20, H.y(.2, -.36)-.13, -.43), dk, p.head, (.06, .05, .045))
def chair(p, col, base=True, ztop=2.98, w=.60):
    """Racing-style gaming chair in body coords of the sitter (seat top at z=.34)."""
    r = p.root; dk = clay('#23262f', .55, .14, .15, 0); m = clay(col, .45, .1, .2, 0)
    box('seat', (1.12, 1.02, .22), (0, -.10, .22), dk, r, .09); 
    for sx in (-1, 1): box('seatw', (.17, .98, .30), (sx*.53, -.12, .27), m, r, .08)
    # back: rounded slab, shoulder wings, head part
    v = [(-w*.92, .3), (-w*1.0, 1.0), (-w*1.12, 1.45), (-w*1.12, 1.85), (-w*.88, 2.15), (-w*.86, 2.65), (-w*.66, ztop), (w*.66, ztop), (w*.86, 2.65), (w*.88, 2.15), (w*1.12, 1.85), (w*1.12, 1.45), (w*1.0, 1.0), (w*.92, .3)]
    def slab(name, k, y, d, mat, dz=0):
        V = [(x*k, y, 1.6+(z-1.6)*(1-(1-k)*.45)+dz) for x, z in v]+[(x*k, y+d, 1.6+(z-1.6)*(1-(1-k)*.45)+dz) for x, z in v]; n = len(v)
        F_ = [tuple(range(n))[::-1], tuple(range(n, 2*n))]+[(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]
        o = mesh(name, V, F_, mat, r); md = o.modifiers.new('b', 'BEVEL'); md.width = .07; md.segments = 4; md.limit_method = 'ANGLE'; return o
    slab('back', 1.06, .50, .22, m); slab('backi', .84, .43, .2, dk)
    for sx in (-1, 1):
        box('armr', (.17, .62, .09), (sx*.70, -.12, .78), dk, r, .04); cyl('armp', .045, .5, (sx*.70, -.02, .5), dk, r)
    if base:
        cyl('post', .07, .5, (0, 0, -.1), clay('#aab2bd', .3, 0, 0, 0, metal=.8), r)
        for k in range(5): a = R(-90+72*k); tube('star', [(0, 0, -.26), (.55*math.cos(a), .55*math.sin(a), -.34)], .055, dk, r); sphere('wheel', .10, (.58*math.cos(a), .58*math.sin(a), -.38), m, r)
def pad(p, col, loc=(0, -.70, .92), tilt=-32):
    g = empty('pad', loc, p.body); g.rotation_euler = (R(tilt), 0, 0); m = clay('#f4f1ea', .35, .05, .4, 0); dk = clay('#23262f', .4, 0, .3, 0)
    sphere('pb', 1, (0, 0, 0), m, g, (.235, .10, .115))
    for sx in (-1, 1):
        sphere('pg', 1, (sx*.19, .0, -.07), m, g, (.085, .085, .15), (0, R(sx*-16), 0)); cyl('st', .038, .05, (sx*.085, -.10, -.02), dk, g, (R(90), 0, 0), .008, 20)
    for k, (dx, dz) in enumerate([(0, .04), (.04, 0), (-.04, 0), (0, -.04)]): sphere('bt', .019, (.165+dx, -.09, .035+dz), clay(col, .3, 0, .4, 0), g, seg=12, ring=8)
def sit(p, shorts, foot='bare', knee=.0, spread=1.):
    """Replace standing legs with seated ones; feet hang to the sand."""
    for o in list(p.body.children):
        if o.name.split('.')[0] in ('leg', 'shoe'): o.hide_render = True
    lp = clay(shorts, .8, .22, 0, 0, 7); w = p.P.get('bw', .5)
    for sx in (-1, 1):
        x = sx*w*.46*spread; tube('thigh', [(x*.8, -.05, .46), (x, -.40, .50), (x*1.05, -.72, .47)], .195, lp, p.body); tube('shin', [(x*1.05, -.66, .46), (x*1.05, -.84, .40), (x*1.05, -.86, .1), (x*1.05, -.84, -.22)], .10, p.sk, p.body)
        sphere('foot', 1, (x*1.08, -.95, -.27), p.sk, p.body, (.12, .22, .085))
        for i in range(5): sphere('toe', .042 if i else .055, (x*1.08+sx*(-.085+.043*i), -1.15+.012*i*i*.5, -.26), p.sk, p.body, seg=12, ring=8)
def hold(p, y=-.66, z=.92):
    for sx in (-1, 1): p.arm(sx, (sx*.235, y, z), (sx*(p.shw+.13), -.22, .86), -62)
def tee_trim(p, neck, sleeve=None):
    a = np.linspace(0, 6.28, 20)[:-1]; tube('coll', [(.215*math.cos(t), .20*math.sin(t)-.01, 1.545-.02*math.sin(-t)) for t in a], .035, clay(neck, .8, .1, 0, 0), p.body, closed=True)
def torso_front(p, x, z):
    w = p.P.get('bw', .5); Z = [.28, .45, .75, 1.1, 1.38, 1.52]; r = np.interp(z, Z, [w*k for k in (.6, .98, 1.04, .92, .74, .4)]); return -p.P.get('bd', .8)*r*math.sqrt(max(.02, 1-(x/r)**2))
def shell(p, x0, x1, z0, z1, mat, off=.03, th=.03, n=8):
    """Thin clay piece lying on the chest (pocket / flap / collar)."""
    g = np.linspace(0, 1, n+1); v = [(x0+(x1-x0)*a, torso_front(p, x0+(x1-x0)*a, z0+(z1-z0)*b)-off, z0+(z1-z0)*b) for b in g for a in g]; m = n+1
    o = mesh('shell', v, [(j*m+i, j*m+i+1, (j+1)*m+i+1, (j+1)*m+i) for j in range(n) for i in range(n)], mat, p.body); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = th; md.offset = 1; md = o.modifiers.new('b', 'BEVEL'); md.width = .012; md.segments = 2; md.limit_method = 'ANGLE'; return o
OLIVE, OLIVE2 = '#6d7446', '#565d36'
def uniform(p):
    """Plain olive work shirt: collar, placket, two pockets. No insignia at all."""
    d = clay(OLIVE2, .8, .2, 0, 0, 7); w = p.P.get('bw', .5)
    tube('plk', [(0, torso_front(p, 0, z)-.0, z) for z in np.linspace(1.42, .4, 12)], .022, d, p.body)
    for sx in (-1, 1):
        a, b = sorted((sx*w*.20, sx*w*.66)); shell(p, a, b, .98, 1.22, d, .012, .02); shell(p, a-.01, b+.01, 1.17, 1.26, clay(OLIVE, .8, .2, 0, 0, 7), .036, .025)
