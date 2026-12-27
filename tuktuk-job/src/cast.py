"""Ball friends. Face looks at -Y in the ball's own space. Radius 1 unit = R."""
from kit import *
import random
R = .56
def on(x, z, k=1.): return (x, -math.sqrt(max(.0001, 1-x*x-z*z))*k, z)
def patch(outline, k, key):
    """A flat 2D shape (list of x,z) laid on the unit ball."""
    def f():
        cx = sum(p[0] for p in outline)/len(outline); cz = sum(p[1] for p in outline)/len(outline); n = len(outline); K = 7
        V = [on(cx, cz, k)]+[on(cx+(x-cx)*j/K, cz+(z-cz)*j/K, k) for j in range(1, K+1) for x, z in outline]; Q = [(0, 1+i, 1+(i+1) % n) for i in range(n)]+[(1+(j-1)*n+i, 1+j*n+i, 1+j*n+(i+1) % n, 1+(j-1)*n+(i+1) % n) for j in range(1, K) for i in range(n)]
        me = bpy.data.meshes.new('patch'); me.from_pydata(V, [], Q); me.polygons.foreach_set('use_smooth', [True]*len(Q)); me.update(); return me
    return cached(('patch', key), f)
def line(pts, r, key): return m_tube([on(x, z, 1.0) for x, z in pts], r, 8, ('ln', key))
def ell(cx, cz, a, b, n=36, top=1., bot=1.): return [(cx+a*math.cos(t), cz+b*math.sin(t)*(top if math.sin(t) > 0 else bot)) for t in [2*math.pi*i/n for i in range(n)]]
def dshape(cx, cz, a, h, n=20, up=.12): return [(cx-a+2*a*i/n, cz+up*h*(1-(2*i/n-1)**2)*-1) for i in range(n+1)]+[(cx+a*math.cos(t), cz-h*math.sin(t)**.8) for t in [math.pi*i/n for i in range(1, n)]]
def rrect(cx, cz, a, b, p=3.2, n=40): return [(cx+a*math.copysign(abs(math.cos(t))**(2/p), math.cos(t)), cz+b*math.copysign(abs(math.sin(t))**(2/p), math.sin(t))) for t in [2*math.pi*i/n for i in range(n)]]
DARK, TONGUE, TEETH = '#4a0d18', '#ff6f7d', '#fffaf0'
def mouths(par):
    M = {}; dk, tg, tt = mat(DARK, .5, .1, rim=0), mat(TONGUE, .4, .3), mat(TEETH, .3, .5, rim=0); ln = mat('#3a1420', .5, .1, rim=0); Z = -.30
    def grp(n): e = empty('mo_'+n, par); M[n] = e; return e
    def add(e, me, m): return ob_from(me, 'mo', m, e)
    e = grp('grin'); add(e, patch(dshape(0, Z+.10, .36, .36), 1.012, 'grin'), dk); add(e, patch(dshape(0, Z+.085, .31, .10, up=.4), 1.026, 'grt'), tt); add(e, patch(ell(0, Z-.17, .19, .085), 1.026, 'grtg'), tg)
    e = grp('yell'); add(e, patch(rrect(0, Z-.06, .33, .33), 1.012, 'yell'), dk); add(e, patch(rrect(0, Z+.18, .25, .055), 1.028, 'yt'), tt); add(e, patch(ell(0, Z-.24, .21, .12, top=1.1, bot=.75), 1.026, 'ytg'), tg)
    e = grp('o'); add(e, patch(ell(0, Z-.02, .15, .19), 1.012, 'o'), dk); add(e, patch(ell(0, Z-.13, .09, .06), 1.026, 'otg'), tg)
    e = grp('smile'); add(e, line([(-.27+.54*i/14, Z+.02+.13*(2*i/14-1)**2) for i in range(15)], .032, 'smile'), ln)
    e = grp('smirk'); add(e, line([(-.16+.40*i/14, Z-.02+.15*max(0, i/14-.3)**1.6) for i in range(15)], .032, 'smirk'), ln)
    e = grp('flat'); add(e, line([(-.16+.32*i/8, Z) for i in range(9)], .032, 'flat'), ln)
    e = grp('frown'); add(e, line([(-.2+.4*i/14, Z+.04-.12*(2*i/14-1)**2) for i in range(15)], .032, 'frown'), ln)
    e = grp('wavy'); add(e, line([(-.25+.5*i/24, Z+.045*math.sin(i/24*math.pi*5)) for i in range(25)], .030, 'wavy'), ln)
    e = grp('teeth'); add(e, patch(rrect(0, Z-.0, .31, .125), 1.012, 'tb'), dk); add(e, patch(rrect(0, Z, .285, .10), 1.024, 'tw'), tt); add(e, line([(-.28+.56*i/8, Z) for i in range(9)], .010, 'tl'), ln); [add(e, m_tube([on(x, Z-.09, 1.024), on(x, Z, 1.03), on(x, Z+.09, 1.024)], .008, 6, ('tv', x)), ln) for x in (-.17, -.06, .06, .17)]
    e = grp('sleep'); add(e, patch(ell(.03, Z, .085, .07), 1.012, 'sl'), dk)
    return M
class Ch: pass
def ball(name, col, iris='#5a3418', hands=True, brow='#33202a', eye=1., lashes=False):
    c = Ch(); c.name = name; c.root = empty(name); c.sq = empty(name+'_sq', c.root); c.col = col; body = mat(col, .46, .3, bump=.10, bscale=55, rim=.55)
    c.body = ob_from(m_sphere(56, 36), name+'_b', body, c.sq); lidm = mat(col, .46, .3, rim=.2)
    c.eyes = []; c.lids = []; c.low = []; c.brows = []; c.eg = []
    for s in (-1, 1):
        g = empty('eg', c.sq); g.location = (s*.275, -.70, .24); g.scale = (.33*eye, .31*eye, .40*eye); g.rotation_euler = (0, 0, s*.20)
        e = ob_from(m_sphere(36, 24), 'eye', eyemat(iris), g); hl = ob_from(m_sphere(16, 10), 'hl', mat('#ffffff', .2, 0, emit=1.6, rim=0), g, (.24, -.93, .36), sc=(.13, .05, .13))
        hl2 = ob_from(m_sphere(16, 10), 'hl', mat('#ffffff', .2, 0, emit=1.0, rim=0), g, (-.20, -.97, -.18), sc=(.06, .03, .06))
        u = ob_from(m_hemi(0), 'lid', lidm, g, sc=1.075); w = ob_from(m_hemi(0), 'low', lidm, g, sc=1.06)
        ob_from(m_tube([(1.07*math.sin(a), -1.07*math.cos(a), 0) for a in [math.pi*(.52*(2*k/20-1)) for k in range(21)]], .042, 8, 'lidline', lambda q: .35+.65*math.sin(math.pi*q)**.6), 'll', mat('#2a1420', .5, .1, rim=0), u)
        if lashes: [ob_from(m_tube([(s*x, -.98+abs(x)*.55, 0), (s*x*1.45, -1.25+abs(x)*.5, .16)], .055, 6, ('lash', s, x)), 'lash', mat('#2a1420', .5, 0, rim=0), u) for x in (.45, .72, .92)]
        b = ob_from(m_tube([((i/8-.5)*.36, -.02*math.sin(i/8*math.pi), .055*math.sin(i/8*math.pi)) for i in range(9)], .052, 10, 'brow', lambda t: .75+.25*math.sin(math.pi*t)), 'brow', mat(brow, .7, 0, rim=.1), c.sq)
        c.eyes.append(e); c.lids.append(u); c.low.append(w); c.brows.append(b); c.eg.append(g)
    c.mo = mouths(c.sq); c.hands = []
    if hands:
        hm = mat(col, .46, .3, rim=.5)
        for s in (-1, 1): h = empty('hand', c.root); ob_from(m_sphere(24, 16), 'palm', hm, h, sc=(.125, .10, .135)); ob_from(m_sphere(16, 10), 'thumb', hm, h, (-s*.10, -.02, .05), (0, -s*.7, 0), (.05, .05, .085)); c.hands.append(h)
    c.sq.scale = (R,)*3; c.look = Ch(); return c
# default expression
D = dict(yaw=0., pitch=0., roll=0., sq=0., gx=0., gz=0., lid=.12, low=0., br=0., ba=0., mouth='smile', ms=1., mw=1., hl=(-.62, -.12, -.10), hr=(.62, -.12, -.10), hrl=0., hrr=0., ey=1., cross=0.)
BLINK = {}
def put(c, loc, t, scale=1., **k):
    """Place a ball: loc = centre of the ball at rest. yaw>0 turns the face to +X (right of the picture)."""
    p = dict(D); p.update(k); c.root.location = loc; c.root.scale = (scale,)*3; c.root.rotation_mode = 'XYZ'
    c.root.rotation_euler = (-p['pitch'], p['roll'], p['yaw']); s = p['sq']; c.sq.scale = (R*(1-.5*s), R*(1-.5*s), R*(1+s)); c.sq.location = (0, 0, R*s*.9 if s < 0 else 0)
    ph = (hash(c.name) % 97)/97 if False else sum(map(ord, c.name)) % 97/97; bl = (t*.37+ph) % 1.; lid = max(p['lid'], 1-abs(bl-.02)/.02*.9) if abs(bl-.02) < .02 and not p.get('noblink') else p['lid']
    for i, sg in enumerate((-1, 1)):
        g = c.eg[i]; v = p['ey']; g.scale = (.33*c.e0*v, .31*c.e0*v, .40*c.e0*v); c.eyes[i].rotation_euler = (-(p['gz'])*.55, 0, p['gx']*.6-sg*p['cross'])
        c.lids[i].rotation_euler = (math.radians(-62+ (cl(lid)*102)) , 0, 0) if not c.maskd else (0, 0, 0); c.low[i].rotation_euler = (math.radians(180+58-cl(p['low'])*70), 0, 0)
        z = .66+p['br']*.16+(v-1)*.3; x = sg*.29; b = c.brows[i]; b.location = on(x, min(.93, z), 1.03) if x*x+z*z < .98 else (x, -.25, z); b.rotation_euler = (.35, sg*(p['ba']*.6)-sg*-.12, sg*.28)
    for n, e in c.mo.items():
        on_ = n == p['mouth']; [hide(o, not on_) for o in kids(e)]
        if on_: e.scale = (p['mw'], 1, 1); e.location = (0, 0, 0); q = p['ms']; e.scale = (p['mw'], 1, q); e.location = (0, 0, -.30*(1-q))
    if c.hands:
        c.hands[0].location, c.hands[1].location = p['hl'], p['hr']; c.hands[0].rotation_euler = (0, p['hrl'], 0); c.hands[1].rotation_euler = (0, p['hrr'], 0)
def show(c, v): [hide(o, not v) for o in walk(c.root)]
KIDS = {}
def kids(o): return KIDS.get(o.name, ()) if KIDS else o.children
def freeze():
    for o in bpy.data.objects:
        if o.parent: KIDS.setdefault(o.parent.name, []).append(o)
def walk(o):
    yield o
    for q in kids(o): yield from walk(q)
def hide(o, v):
    if o.hide_render != v: o.hide_render = v
def at(c, me, m, loc=(0, 0, 0), rot=(0, 0, 0), sc=(1, 1, 1)): return ob_from(me, 'acc', m, c.sq, loc, rot, sc)
def curls(c, pts, col, seed=1):
    rnd = random.Random(seed); h = mat(col, .75, .05, bump=.5, bscale=9, rim=.3)
    for x, y, z, s in pts: at(c, m_sphere(20, 14), h, (x, y, z), (rnd.random()*3, rnd.random()*3, 0), (s, s, s*.95))
def cast():
    C = {}
    def mk(k, *a, **kw): c = ball(k, *a, **kw); c.e0 = kw.get('eye', 1.); c.maskd = False; C[k] = c; return c
    # dana: loves dogs. curly bun + bandana
    c = mk('dana', '#ff5a72', '#6a3b16', brow='#5a2413', lashes=True); H = '#7a3416'
    curls(c, [(.0, .25, .86, .42), (-.42, .2, .74, .34), (.42, .2, .74, .34), (-.7, .28, .42, .32), (.7, .28, .42, .32), (0, .6, .62, .46), (-.45, .6, .5, .38), (.45, .6, .5, .38), (0, .30, 1.32, .33), (.17, .3, 1.47, .2), (-.18, .33, 1.45, .2)], H)
    at(c, m_torus(.80, .10, 48, 12), mat('#ffd23f', .7, 0, bump=.3), (0, .06, .60), (.32, 0, 0), (1, 1, 1.3)); [at(c, m_sphere(20, 12), mat('#ffd23f', .7, 0, bump=.3), (s*.16, -.60, .98), (0, s*.7, 0), (.17, .07, .10)) for s in (-1, 1)]
    # navigator: explorer hat
    c = mk('nav', '#2f7bff', '#2a1a12', brow='#2b1c14'); h = mat('#d9b56b', .8, 0, bump=.35, bscale=26, rim=.2)
    at(c, m_cyl(1.12, 1.18, .10, 56, .045), h, (0, .10, .62), (.14, 0, 0)); at(c, m_hemi(0), h, (0, .14, .62), (.14, 0, 0), (.76, .76, .66)); at(c, m_torus(.76, .055, 48, 10), mat('#8c2f1b', .7, 0), (0, .13, .72), (.14, 0, 0)); c.map = None
    # the two friends of 1+1: bucket hats
    for k, col, hc in (('ron', '#19c8b9', '#ff8a1f'), ('gal', '#9ad12b', '#ff4f9a')):
        c = mk(k, col, '#3a2412'); h = mat(hc, .8, 0, bump=.35, bscale=24, rim=.25); at(c, m_cyl(1.08, .74, .30, 48, .05), h, (0, .10, .66), (.12, 0, 0)); at(c, m_cyl(.76, .64, .46, 48, .10), h, (0, .15, .98), (.12, 0, 0)); at(c, m_torus(.76, .035, 48, 8), mat('#fff3d6', .7, 0), (0, .12, .83), (.12, 0, 0))
    # selfie: long lashes, heart glasses on the head, ponytail
    c = mk('noa', '#a45cff', '#1f7a57', brow='#2a1338', lashes=True); H = '#2b1236'; curls(c, [(0, .2, .72, .62), (-.45, .15, .62, .40), (.45, .15, .62, .40), (0, .55, .4, .62)], H)
    pt = mat(H, .5, .3, rim=.5); at(c, m_tube([(.1, .75, .95), (.35, .95, 1.15), (.62, 1.0, .95), (.78, .95, .50), (.70, .9, .10)], .22, 14, 'pony', lambda t: .55+.75*math.sin(math.pi*min(1, t*.9+.1))), pt); at(c, m_torus(.17, .06, 24, 8), mat('#ff4f9a', .5, .2), (.18, .82, 1.02), (0, .9, .5))
    ht = [(.16*(16*math.sin(a)**3)/16, .16*(13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a))/16) for a in [2*math.pi*i/40 for i in range(41)]]
    for s in (-1, 1): at(c, m_tube([(x*1.5, 0, z*1.5) for x, z in ht], .035, 8, 'heartrim'), mat('#ff2f7d', .3, .8), (s*.27, -.50, .98), (-.55, 0, 0)); at(c, m_sphere(20, 12), mat('#38102a', .1, 1, rim=0), (s*.27, -.485, .985), (-.55, 0, 0), (.17, .03, .16))
    at(c, m_tube([(-.06, 0, 0), (.06, 0, 0)], .03, 8, 'brdg'), mat('#ff2f7d', .3, .8), (0, -.51, 1.0))
    # bargainer: moustache, gold chain, fanny pack
    c = mk('moti', '#ff8f1f', '#2f1a0c', brow='#2a1710'); mu = mat('#2a1710', .7, 0, bump=.4, rim=.2)
    for s in (-1, 1): at(c, m_tube([(0, 0, 0), (s*.14, -.02, .03), (s*.27, .02, -.01), (s*.36, .08, .07)], .085, 10, ('mst', s), lambda t: 1.05-.75*t), mu, (0, -1.03, -.13))
    curls(c, [(-.55, .25, .76, .2), (-.3, .25, .88, .22), (0, .25, .93, .23), (.3, .25, .88, .22), (.55, .25, .76, .2)], '#2a1710', 3)
    at(c, m_torus(.93, .035, 64, 8), mat('#ffc93a', .2, .5, metal=1), (0, -.03, -.42), (.22, 0, 0)); at(c, m_sphere(20, 12), mat('#ffc93a', .2, .5, metal=1), (0, -.99, -.62), sc=(.09, .04, .09))
    # hold tight: big curls, red band
    c = mk('omer', '#f0312e', '#1c3f8a', brow='#1b1210'); rnd = random.Random(5); P = []
    for i in range(34):
        z = .30+.70*rnd.random(); a = rnd.uniform(-.35, math.pi+.35); q = math.sqrt(max(0, 1-z*z)); P.append((q*math.cos(a)*1.02, q*math.sin(a)*1.0+.05, z*1.06+.04, rnd.uniform(.22, .32)))
    curls(c, P, '#1b1210', 4); at(c, m_torus(.90, .085, 56, 10), mat('#ffffff', .7, 0, bump=.3, rim=0), (0, .0, .53), (.10, 0, 0), (1, 1, 1.25))
    # sleeper: eye mask, neck pillow
    c = mk('yoni', '#ffcf24', '#3b2410', brow='#6b4a10'); pl = mat('#6d4bd8', .85, 0, bump=.3, bscale=18, rim=.5)
    c.pil = at(c, m_torus(.86, .29, 56, 20, .82), pl, (0, .06, -.50), (.10, 0, -math.pi/2+math.pi*.18), (1, 1, .95))
    c.mask = empty('mask', c.sq); mk_ = mat('#23264f', .75, .05, bump=.2, rim=.4)
    ob_from(patch(rrect(0, .20, .70, .27, 2.6), 1.16, 'mask'), 'mk', mk_, c.mask); ob_from(patch(rrect(0, .20, .73, .30, 2.6), 1.14, 'mask2'), 'mk', mat('#ff9a4a', .75, 0), c.mask)
    ob_from(m_torus(1.0, .06, 56, 8), 'mk', mk_, c.mask, (0, 0, .2), sc=(1.0, 1.0, .9))
    for s in (-1, 1): ob_from(m_tube([on(s*.32+(i/8-.5)*.34, .20-.09*math.sin(i/8*math.pi), 1.185) for i in range(9)], .024, 8, ('cl', s)), 'mk', mat('#ffffff', .6, 0, rim=0), c.mask); [ob_from(m_tube([on(s*.32+x, .13-.02*(1-abs(x)*5), 1.185), on(s*.32+x*1.35, .05, 1.185)], .017, 6, ('ls', s, x)), 'mk', mat('#ffffff', .6, 0, rim=0), c.mask) for x in (-.09, 0, .09)]
    c.tuft = at(c, m_tube([(0, .1, .95), (.05, .1, 1.15), (.18, .08, 1.25)], .07, 8, 'tuft', lambda t: 1.1-.8*t), mat('#8a5a14', .7, 0)); c.maskd = True
    c.bub = ob_from(m_sphere(32, 20), 'bub', mat('#dff3ff', .05, 1, alpha=.32, rim=0), c.sq, (.22, -1.1, -.2), sc=.1)
    return C
def cat():
    """The driver. Never impressed."""
    c = ball('cat', '#8f949e', '#7fae3a', brow='#4b4f58'); c.e0 = 1.; c.maskd = False; f = mat('#8f949e', .8, .0, bump=.35, bscale=40, rim=.5); c.body.data = c.body.data; c.body.material_slots[0].link = 'OBJECT'; c.body.material_slots[0].material = f; dk = mat('#5b606b', .8, 0, bump=.3, rim=.3); pk = mat('#ff9fae', .6, 0); wh = mat('#f4f1ea', .8, 0, bump=.3, bscale=40, rim=.2)
    for s in (-1, 1):
        at(c, m_cyl(.34, .03, .55, 20, 0), f, (s*.52, .05, .95), (0, s*.38, 0), (1, .55, 1)); at(c, m_cyl(.21, .02, .38, 16, 0), pk, (s*.515, -.10, .93), (0, s*.38, 0), (1, .5, 1)); at(c, m_sphere(24, 16), wh, (s*.15, -.93, -.27), sc=(.20, .16, .15))
        for j in range(3): at(c, m_tube([(0, 0, 0), (s*.35, .03, .02*(1-j)+.02), (s*.62, .12, .10*(1-j)-.02)], .012, 5, ('wsk', s, j)), mat('#ffffff', .5, 0, rim=0), (s*.24, -1.02, -.25))
        at(c, m_box(.52, .10, .38, .05, 3), mat('#07080c', .06, 1, rim=0), (s*.31, -1.04, .22), (0, 0, s*.26), (1, 1, 1)); at(c, m_tube([(s*.56, -.96, .30), (s*1.0, -.1, .30)], .03, 6, ('arm', s)), mat('#d6a21f', .25, .5, metal=1))
    at(c, m_tube([(-.10, 0, 0), (.10, 0, 0)], .03, 8, 'brg'), mat('#d6a21f', .25, .5, metal=1), (0, -1.07, .30)); at(c, m_sphere(16, 10), pk, (0, -1.08, -.18), sc=(.085, .06, .06))
    for x in (-.22, 0, .22): at(c, m_tube([(x, -.30+abs(x)*.2, .98-abs(x)*.25), (x*1.1, .15, 1.03-abs(x)*.25), (x*1.1, .5, .88-abs(x)*.2)], .05, 8, ('str', x)), dk)
    [setattr(o, 'hide_render', True) for g in c.eg for o in g.children]; [setattr(b, 'hide_render', True) for b in c.brows]; c.sun = True; return c
