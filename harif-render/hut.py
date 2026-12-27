"""Massage hut on the beach at golden hour. Deck z=0, bed along y with the head end towards the camera."""
from people import *
BED = .66; CURT = ()
def em(col, e): return clay(col, .5, 0, 0, 0, emit=e)
def build(s, rn):
    bg = s.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.62, .56, .72, 1); bg.inputs[1].default_value = .42; LIGHTS['world'] = (bg.inputs[1], .42, None)
    def sky(d, im):
        K = [(0, (22, 74, 150)), (.36, (62, 118, 186)), (.56, (190, 122, 160)), (.70, (255, 126, 92)), (.84, (255, 150, 52)), (1, (255, 196, 80))]
        for y in range(1200):
            q = y/1200
            for (a, c0), (b, c1) in zip(K, K[1:]):
                if a <= q <= b: k = (q-a)/(b-a); d.line((0, y, 1800, y), fill=tuple(int(u+(v-u)*k) for u, v in zip(c0, c1)))
        from PIL import ImageFilter
        g = Image.new('RGB', im.size, 0); gd = ImageDraw.Draw(g); gd.ellipse((860, 830, 1160, 1130), fill=(255, 170, 60)); g = g.filter(ImageFilter.GaussianBlur(120)); im.paste(Image.fromarray(np.clip(np.asarray(im).astype(int)+np.asarray(g).astype(int), 0, 255).astype(np.uint8))); d = ImageDraw.Draw(im)
        for x, y, r in ((300, 520, 60), (400, 500, 85), (505, 525, 62), (1430, 390, 50), (1510, 372, 74), (1600, 395, 52), (820, 640, 38), (890, 628, 54), (965, 642, 36)): d.ellipse((x-r*1.7, y-r*.42, x+r*1.7, y+r*.42), fill=(255, 176, 150))
        pass
    quad('sky', 66, 44, (0, 46, 19.4), imgmat('skys', tex('hsky', (1800, 1200), sky), .80, 1))
    o = cyl('sun', 2.5, .05, (6.0, 45.6, 6.4), em('#ffd98a', 5.5), None, (R(90), 0, 0), 0, 64)
    def sea(d, im):
        r = random.Random(4)
        for y in range(900):
            q = y/900; d.line((0, y, 1800, y), fill=(int(236-206*q), int(140-12*q), int(110+50*q)))
        for i in range(900):
            y = int(900*r.random()**1.4); q = y/900; x = 960+r.gauss(0, 60+260*q); w = 20+130*q*r.random(); d.line((x-w, y, x+w, y), fill=(255, 226, 160), width=int(2+7*q))
        for i in range(700): y = int(900*r.random()); q = y/900; x = r.uniform(0, 1800); w = 10+80*q*r.random(); d.line((x-w, y, x+w, y), fill=(int(210-150*q), int(150+20*q), int(150+36*q)), width=int(1+5*q))
    o = quad('sea', 66, 30, (0, 31.5, -.55), imgmat('seam', tex('hsea', (1800, 900), sea), .62, .35), (0, 0, 0))
    nx, ny = 50, 24; v = [(-16+32*i/(nx-1), 3.2+14*j/(ny-1), -.40-.10*(j/(ny-1))**2+.04*math.sin(i*.9+j*.6)) for j in range(ny) for i in range(nx)]
    mesh('sand', v, [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)], clay('#f2cf9d', .95, .5, 0, 0, 9))
    fo = clay('#fff6ea', .7, .4, 0, 0, 5, emit=.15); tube('foam', [(x, 16.4+.35*math.sin(x*.8), -.46) for x in np.linspace(-16, 16, 30)], .12, fo)
    # deck
    for i in range(-9, 10): box('pl', (.62, 9.6, .12), (i*.64, -1.4, -.06), clay(['#a8734a', '#b27c50', '#9d6a43'][i % 3], .6, .35, .1, 0, 3), None, .025)
    bm, bk = clay('#d8ae62', .45, .25, .3, 0, 3), clay('#a97c3c', .5, .2)
    def bamboo(a, b, r_):
        a, b = Vector(a), Vector(b); tube('bam', [a, a.lerp(b, .5), b], r_, bm); n = int((b-a).length/.62); q = (b-a).to_track_quat('Z', 'Y').to_euler()
        for k in range(1, n): c = cyl('node', r_*1.12, .05, a.lerp(b, k/n), bk, None, bevel=.015, seg=20); c.rotation_euler = q
    for x, y in ((-3.0, 3.0), (3.0, 3.0), (-3.1, -1.4), (3.1, -1.4)): bamboo((x, y, -.4), (x, y, 5.6), .13)
    bamboo((-3.7, 3.0, 5.0), (3.7, 3.0, 5.0), .11); bamboo((-3.7, 3.0, .85), (-3.0, 3.0, .85), .06)
    # thatch fringe
    r = random.Random(9); th = [clay(c, .95, .3, 0, 0, 6) for c in ('#c99a4e', '#b98640', '#d9b066')]
    for k in range(120): x = -3.9+7.8*k/119; L = r.uniform(.55, .95); tube('thx', [(x, 2.95, 5.85), (x+r.uniform(-.05, .05), 2.72, 5.55), (x+r.uniform(-.14, .14), 2.62, 5.6-L)], .055, th[k % 3], radii=[1, 1, .3])
    box('roof', (8.2, 4.4, .25), (0, .9, 6.05), th[1], None, .05, (R(-6), 0, 0))
    # white curtains tied at the back posts
    cm = clay('#fffaf0', .9, .15, 0, 0, 4, emit=.06)
    for sx in CURT:
        nz, na = 26, 40; v = []
        for j in range(nz):
            z = 5.0-4.9*j/(nz-1); k = min(1, abs(z-2.1)/2.2)**.8; w = .16+.62*k*(1 if z > 2.1 else .7)
            for i in range(na): u = i/(na-1); v.append((sx*(2.98-w*2*u*(1 if z > 2.1 else .85)), 2.80+.09*math.sin(u*30)*(.4+k)-.05, z))
        o = mesh('curt', v, [(j*na+i, (j+1)*na+i, (j+1)*na+i+1, j*na+i+1) for j in range(nz-1) for i in range(na-1)], cm); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .02
        a = np.linspace(0, 6.283, 16)[:-1]; tube('tieb', [(sx*2.84+.20*math.cos(t), 2.76+.13*math.sin(t), 2.1) for t in a], .045, clay('#ff6b57', .7, .2), closed=True)
    # paper lanterns
    for x, y, z, k, c in ((-1.75, 2.2, 4.35, .30, '#ffb45a'), (1.55, 2.3, 4.6, .36, '#ff8f6b'), (2.35, 1.6, 3.95, .24, '#ffd27a')):
        sphere('lan', k, (x, y, z), clay(c, .7, .1, 0, 0, emit=1.5), None, (1, 1, .86)); tube('lw', [(x, y, z+k*.8), (x, y, 5.6)], .010, bk)
        for q in (-.5, 0, .5): a = np.linspace(0, 6.283, 24)[:-1]; rr = k*math.sqrt(1-q*q)*1.01; tube('lr', [(x+rr*math.cos(t), y+rr*math.sin(t), z+q*k*.86) for t in a], .008, bk, closed=True)
    # palms
    def palm(x, y, H_, lean, sd):
        r = random.Random(sd); tr = clay('#8a6242', .85, .6, 0, 0, 6); P = [np.array((x+lean*q*q, y, -.5+H_*q)) for q in np.linspace(0, 1, 7)]; tube('trunk', P, .17, tr, radii=[1.4, 1.1, 1, .95, .9, .85, .8]); T = P[-1]
        for k in range(9):
            a = 6.283*k/9+r.uniform(-.2, .2); L = r.uniform(1.9, 2.5); gm = clay('#4a8f4d' if k % 2 else '#5fa354', .6, .2, 0, 0); pts = [T+np.array((L*q*math.cos(a), L*q*math.sin(a)*.8, .55*q*2-1.35*q*q)) for q in np.linspace(0, 1, 8)]; tube('fr', pts, .035, gm)
            for i in range(1, 8):
                for sd_ in (-1, 1): d_ = pts[i]-pts[i-1]; d_ /= np.linalg.norm(d_); n_ = np.cross(d_, (0, 0, 1)); l = .6*math.sin(math.pi*(.2+.75*i/7)); e = pts[i]+(d_*.6+n_*sd_*.75)*l+np.array((0, 0, -.14)); tube('lf', [pts[i], (pts[i]+e)/2+np.array((0, 0, .04)), e], .06, gm, radii=[1, 1.1, .2])
        for k in range(3): a = 2.1*k; sphere('coc', .16, T+np.array((.2*math.cos(a), .2*math.sin(a)-.1, -.2)), clay('#7a5230', .7, .4), seg=14, ring=9)
    palm(-4.6, 9.5, 6.2, 1.2, 1); palm(5.0, 11.0, 6.9, -1.3, 2)
def wall(s, X=-1.95):
    """the back room on the left: woven wall, a doorway with bead strings, the sign"""
    def wov(d, im):
        r = random.Random(6)
        for j in range(18):
            for i in range(18): c = r.choice(['#d9b06a', '#cfa35c', '#e2bd7c', '#c8994f']); x, y = i*50, j*50; h = (i+j) % 2; d.rectangle((x, y, x+50, y+50), fill='#8d6430'); d.rectangle((x+(0 if h else 5), y+(5 if h else 0), x+(50 if h else 45), y+(45 if h else 50)), fill=c)
    wm = imgmat('wov', tex('wov', (900, 900), wov), .03, .8, .4)
    Y = 2.35
    for x, w in ((X-1.16, .95), (X+1.05, .72)): quad('wl', w, 3.9, (x, Y, 1.95), wm)
    quad('wt', 2.83, .95, (X-.10, Y, 3.42), wm); box('in', (1.45, .1, 3.0), (X, Y+1.2, 1.5), clay('#8a5228', .9, .2), None, 0)
    fr = clay('#a97c3c', .5, .25, .2)
    for sx in (-1, 1): box('jam', (.10, .16, 3.0), (X+sx*.70, Y-.02, 1.5), fr, None, .03)
    box('lin', (1.56, .18, .12), (X, Y-.02, 3.0), fr, None, .03)
def sign(loc, k=1., rz=0):
    def sg(d, im):
        d.rectangle((0, 0, 1000, 520), fill='#fff4dc'); d.rounded_rectangle((18, 18, 982, 502), 40, outline='#e2643f', width=14); rtl(d, (500, 180), 'מסאז׳ משפחתי', 130, '#1c2440'); rtl(d, (500, 368), 'אין החזרים', 118, '#c8371c', 900)
    e = empty('sg', loc); e.rotation_euler = (0, 0, R(rz)); e.scale = (k,)*3; box('sb', (2.1, .09, 1.14), (0, 0, 0), clay('#8d5a34', .6, .3), e, .04); quad('st', 2.0, 1.04, (0, -.05, 0), imgmat('sgm', tex('hsign', (1000, 520), sg), .25, .8), (90, 0, 0), e)
    for sx in (-1, 1): tube('rope', [(sx*.8, 0, .55), (sx*.8, 0, 1.6)], .016, clay('#c9a35c', .9), e)
    return e
class Beads:
    """door strings that open like a curtain"""
    def __init__(s, x, y, z0, w, L, n=15, m=20):
        s.a = (x, y, z0, w, L, n, m); s.o = []; cs = [clay(c, .25, .05, .6, 0) for c in ('#ff6b57', '#ffc24a', '#2fa8a0', '#fff1d0')]
        for i in range(n): s.o.append([sphere('bd', .036, (0, 0, 0), cs[(i+j) % 4], None, (1, 1, 1.15), seg=10, ring=7) for j in range(m)])
        s.set(0, 0)
    def set(s, op, t):
        x, y, z0, w, L, n, m = s.a
        for i, row in enumerate(s.o):
            u = -1+2*i/(n-1); sg = 1 if u >= 0 else -1
            for j, o in enumerate(row): q = (j+.5)/m; U = u*(1-op*q**.6*.0)+op*sg*(1-abs(u))*min(1, q*1.9)*.92; o.location = (x+U*w/2, y-.10*op*q+.02*math.sin(i*2+j*.4+t*5)*q*(1+2*op), z0-L*q)
def bed():
    g = empty('bed'); wd = clay('#8d5a34', .55, .3, .15); box('bf', (1.75, 4.5, .20), (0, .05, .34), wd, g, .05)
    for sx in (-1, 1):
        for y in (-2.0, 2.0): box('bl', (.16, .16, .34), (sx*.74, y, .15), wd, g, .03)
    box('mat', (1.62, 4.35, .22), (0, .05, .53), clay('#fff6e6', .9, .35, 0, 0, 5), g, .09); box('sht', (1.68, 3.2, .05), (0, .75, .635), clay('#ff8a6b', .85, .35, 0, 0, 6), g, .02)
    for sx in (-1, 1): box('shd', (.03, 3.2, .34), (sx*.845, .75, .49), clay('#ff8a6b', .85, .35, 0, 0, 6), g, .012)
    r = cyl('rol', .15, 1.15, (0, -1.72, .72), clay('#fdfaf2', .95, .7, 0, 0, 14), g, (0, R(90), 0), .05); return g
def coconut(parent=None):
    e = empty('coco', (0, 0, 0), parent); g = clay('#6fae4e', .5, .4, .1, 0, 6); o = sphere('cc', 1, (0, 0, 0), g, e, (.25, .25, .24)); cyl('ct', .15, .06, (0, 0, .215), clay('#fff8e6', .4, .2), e, bevel=.02); cyl('ch', .085, .065, (0, 0, .218), clay('#cfe6e0', .1, 0, .8), e, bevel=.005)
    tube('straw', [(.03, 0, .20), (.02, -.02, .44), (-.01, -.10, .54), (-.03, -.20, .57)], .024, clay('#ff4f6a', .3, 0, .5), e); flower(e, (.15, -.12, .22), .75, '#ffffff', (-50, 0, 20), '#ffc22e'); return e
def table(loc):
    e = empty('tbl', loc); w = clay('#a8734a', .5, .3, .2); cyl('tt', .62, .08, (0, 0, .78), w, e, bevel=.03); 
    for k in range(3): a = 2.1*k+.5; tube('tl', [(.32*math.cos(a), .32*math.sin(a), .75), (.46*math.cos(a), .46*math.sin(a), 0)], .045, w, e)
    for x, y, c, h in ((-.26, .10, '#e0a030', .34), (-.05, .22, '#7fb58a', .28), (-.36, -.12, '#d9604a', .24)): cyl('btl', .075, h, (x, y, .82+h/2), clay(c, .1, 0, .8, 0), e, bevel=.03); cyl('bc', .04, .07, (x, y, .85+h), clay('#3a2a20', .5), e)
    for k, c in enumerate(('#fdfaf2', '#ff8a6b', '#fdfaf2')): cyl('tw', .095, .40, (.28+.0*k, -.06+(.10 if k == 1 else (-.10 if k == 0 else .30))*.0+(-.10, .10, .0)[k], .915+(0, 0, .165)[k]), clay(c, .95, .7, 0, 0, 14), e, (0, R(90), 0), .03)
    cyl('cnd', .07, .13, (-.05, -.30, .885), clay('#fff1d0', .5, .1, 0, .2), e, bevel=.02); sphere('flm', 1, (-.05, -.30, 1.0), em('#ffc04a', 14.), e, (.022, .022, .05)); return e
def lights(fx=0., fy=0.):
    area('key', (-3.6+fx, -5.4+fy, 4.2), (.0+fx, fy, 1.7), 560, 1.5, (1, .88, .72)); area('fill', (3.8+fx, -5.0+fy, 2.4), (fx, fy, 1.5), 150, 2.6, (.80, .82, 1)); area('sun', (3.6+fx, 3.8+fy, 3.4), (.0+fx, -.4+fy, 1.8), 900, .9, (1, .62, .30)); area('rim2', (-3.4+fx, 3.2+fy, 3.8), (fx, -.4+fy, 1.8), 330, 1.2, (1, .74, .66)); area('top', (0, 0, 5.4), (0, -.5, 0), 120, 3, (1, .92, .85))
