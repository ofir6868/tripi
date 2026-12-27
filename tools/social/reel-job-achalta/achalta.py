"""Shots of "אכלת?". python3 achalta.py CUT.json SHOT OUT W H SPP [all|i,i,..] [k/n]   (15 fps poses, mouth from the voice)"""
import sys, os, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); os.makedirs('/tmp/a', exist_ok=True)
import sets as _S
_tex = _S.tex
_S.tex = lambda name, size, fn: ('/tmp/a/%s.png' % name) if os.path.exists('/tmp/a/%s.png' % name) else _tex(name, size, fn)
import world2 as world; from cast4 import *; from world import em
from bpy_extras.object_utils import world_to_camera_view as wc
sm = lambda q: max(0., min(1., q))**2*(3-2*max(0., min(1., q)))
rm = lambda t, a, b: sm((t-a)/max(1e-6, b-a))
def ov(t, a, d=.35, k=2.2): q = max(0., min(1., (t-a)/d)); return 1-(1-q)**3*math.cos(q*math.pi*k*.5) if q > 0 else 0.
mix = lambda a, b, q: tuple(x+(y-x)*q for x, y in zip(a, b))
def lipm(l, base, teeth=.32, amp=.17, wmin=.075, wmax=.20):
    if l is None or l[0] <= .02: return dict(base)
    m = dict(base); m['open'] = max(.014, amp*l[0]); m['w'] = wmin+(wmax-wmin)*l[1]; m['teeth'] = teeth if l[1] > .3 else teeth*.4; m.pop('gap', None); return m
def schnitzel(parent, loc, r_, sd, rot=None):
    """flat and wide, pounded thin, with one even golden crumb"""
    key = 'schg'; m = bpy.data.materials.get(key)
    if not m:
        m = bpy.data.materials.new(key); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .62; b.inputs['Coat Weight'].default_value = .25; b.inputs['Coat Roughness'].default_value = .35; tc = N.new('ShaderNodeTexCoord')
        n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 5; n1.inputs['Detail'].default_value = 3; rp = N.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position = .32; rp.color_ramp.elements[0].color = lin('#d98a1e'); rp.color_ramp.elements[1].position = .68; rp.color_ramp.elements[1].color = lin('#f2b843'); L.new(tc.outputs['Object'], n1.inputs['Vector']); L.new(n1.outputs[0], rp.inputs[0]); L.new(rp.outputs[0], b.inputs['Base Color'])
        vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 34; bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; bp.inputs['Distance'].default_value = .02; bp.invert = True; L.new(tc.outputs['Object'], vo.inputs['Vector']); L.new(vo.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    r = random.Random(sd); n = 40; T = np.linspace(0, 6.2832, n+1)[:-1]; p1, p2, p3 = (r.uniform(0, 6) for _ in range(3)); rr = [1+.09*math.sin(2*t+p1)+.07*math.sin(3*t+p2)+.035*math.sin(7*t+p3)+r.uniform(-.012, .012) for t in T]; wv = lambda x, y: .022*math.sin(x*9+p1)+.018*math.sin(y*11+p2)
    v = [(0, 0, .026)]
    for q, zz in ((.35, .026), (.7, .025), (.94, .020), (1., .0), (.94, -.020), (.5, -.024)):
        for t, k in zip(T, rr): x, y = r_[0]*q*k*math.cos(t), r_[1]*q*k*math.sin(t); v.append((x, y, zz+wv(x, y)+r.uniform(-.003, .003)))
    f = [(0, 1+i, 1+(i+1) % n) for i in range(n)]+[(1+k*n+i, 1+(k+1)*n+i, 1+(k+1)*n+(i+1) % n, 1+k*n+(i+1) % n) for k in range(5) for i in range(n)]; f.append(tuple(1+5*n+i for i in range(n))[::-1])
    o = mesh('sch', v, f, m, parent); o.location = loc; o.rotation_euler = rot or (R(r.uniform(-14, 14)), R(r.uniform(-14, 14)), r.uniform(0, 6)); md = o.modifiers.new('sub', 'SUBSURF'); md.levels = md.render_levels = 2
    vc, fc = [], []                              # crumbs: hundreds of tiny flecks of the same gold, one mesh
    for i in range(520):
        t = r.uniform(0, 6.2832); q = r.random()**.5*1.0; k = np.interp(t, T, rr); x, y = r_[0]*q*k*math.cos(t), r_[1]*q*k*math.sin(t); z = wv(x, y)+(.027 if q < .95 else .008); a = r.uniform(.005, .0095); b0 = len(vc); w = r.uniform(0, 6)
        for dx, dy, dz in ((1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0), (0, 0, .9), (0, 0, -.9)): vc.append((x+a*(dx*math.cos(w)-dy*math.sin(w)), y+a*(dx*math.sin(w)+dy*math.cos(w)), z+a*dz))
        fc += [tuple(b0+u for u in g) for g in ((0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5))]
    mesh('crumb', vc, fc, m, o); return o
def lemon(parent, loc, rot, k=1.):
    e = empty('lm', loc, parent); e.rotation_euler = rot; e.scale = (k,)*3; n = 24; v = [(0, -.06, 0), (0, .06, 0)]; f = []
    ye = clay('#ffd61f', .35, .15, .4, .1, 30); pu = clay('#fff08a', .25, .2, .5, .2, 14); T = np.linspace(0, math.pi, n)
    o = lathe('lw', [(.001, -.03), (.135, -.03), (.15, 0), (.135, .03), (.001, .03)], ye, e, 1.0, 32); o.rotation_euler = (R(90), 0, 0); p = cyl('lp', .128, .066, (0, 0, 0), pu, e, (R(90), 0, 0), .004, 32)
    for i in range(8): a = 6.283*i/8; tube('ls', [(.02*math.cos(a), -.036, .02*math.sin(a)), (.12*math.cos(a), -.036, .12*math.sin(a))], .006, clay('#fffbe0', .5, 0, 0, 0), e)
    return e
def tub(m):
    bx = empty('bx', (.04, -.98, 1.02), m.body); bx.rotation_euler = (R(24), 0, R(-3)); cl = clay('#8fd6ff', .15, 0, .8, 0); box('tub', (1.06, .70, .06), (0, 0, -.16), cl, bx, .03)
    for sx in (-1, 1): box('tw', (.05, .70, .26), (sx*.53, 0, -.03), cl, bx, .02)
    for sy in (-1, 1): box('tw', (1.10, .05, .26), (0, sy*.35, -.03), cl, bx, .02)
    fl = clay('#dfe6ee', .22, .9, 0, 0, 16, metal=.95); r = random.Random(3); nx, ny = 26, 18; v = []   # kitchen foil, crumpled over the rim
    for jy in range(ny):
        for ix in range(nx): x, y = -.62+1.24*ix/(nx-1), -.43+.86*jy/(ny-1); d = max(abs(x)/.50, abs(y)/.33); v.append((x, y, (-.10 if d < .95 else .13-.09*max(0, d-1.12)/.2)+r.uniform(-.02, .02)))
    mesh('foil', v, [(q*nx+i, q*nx+i+1, (q+1)*nx+i+1, (q+1)*nx+i) for q in range(ny-1) for i in range(nx-1)], fl, bx, False)
    for i, (x, y, z, rx, ry, rz) in enumerate([(-.20, .06, .02, 14, -8, .2), (.22, .08, .03, 10, 10, 1.9), (.0, -.02, .09, 22, 2, .1), (-.26, -.08, .12, 30, -10, .5), (.24, -.08, .14, 30, 9, 2.8)]): schnitzel(bx, (x, y, z), (.30, .21), i, (R(rx), R(ry), rz))
    lemon(bx, (-.02, -.26, .20), (R(-12), R(10), R(12)), .95); lemon(bx, (.40, -.24, .19), (R(-10), R(-25), R(-24)), .85)
    return bx
SCR = {}; EXPO = 0.; K0 = lambda S: S['kind'] == 'call'
def handset(parent, screen=False):
    ph = empty('ph', (0, 0, 0), parent); box('phb', (.46, .05, .92), (0, 0, 0), clay('#15161c' if not screen else '#e8702f', .3, 0, .5, 0), ph, .05)
    if screen: SCR['o'] = quad('scr', .42, .86, (0, -.029, 0), clay('#0c0e1c', .25, 0, .4, 0, emit=.6), (90, 0, 0), ph)
    else:
        for x, z in ((-.13, .32), (.0, .32), (-.13, .19)): cyl('camr', .05, .03, (x, -.035, z), clay('#30333e', .15, 0, .8, 0), ph, (R(90), 0, 0), .008, 24)
    return ph
HP, HS = (-.13, -3.7, -.37), .79; HC = Vector((HP[0], HP[1], HP[2]+2.05*HS))
class Reel:
    def __init__(s, S, w, h, spp):
        s.S = S; s.k = S['name']; s.kind = S['kind']; s.sc = init(w, h, spp); s.cam = C.add_camera(s.sc, (0, -12, 3), (90, 0, 0)); s.sc.frame_set(1); s.sc.cycles.max_bounces = 4; s.sc.view_settings.exposure = .05; global EXPO; EXPO = 0. if K0(S) else -.32
        s.m = s.h = None; s.dance = []; rn = random.Random(5); K = s.kind
        if K == 'call':                          # her side of the call: only her face, a dark nothing behind it
            bg = s.sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.16, .13, .24, 1); bg.inputs[1].default_value = .7
            quad('wall', 30, 30, (0, 6, 2), clay('#2a2346', .9, 0, 0, 0)); s.m = mom((0, 0, 0), 0); s.m.arm(-1, (-.6, -.2, .7), (-.75, 0, 1.)); s.m.arm(1, (.6, -.2, .7), (.75, 0, 1.))
            area('key', (-1.6, -4.4, 3.6), (0, 0, 2.0), 250, 1.5, (1, .93, .84)); area('fill', (1.8, -3.8, 1.6), (0, 0, 1.9), 60, 1.6, (.74, .84, 1)); s.fl = area('party', (2.6, .9, 2.9), (0, 0, 2.1), 90, .9, (1, .3, .7)); return
        CAM = {'him': ((HC.x+.45, HC.y-3.62, HC.z-.10), (HC.x-.02, HC.y, HC.z+.10), 56), 'two': ((.10, -8.5, 1.75), (.10, 0, 1.30), 57), 'proof': ((.50, -4.6, 1.80), (.50, .1, 1.48), 52), 'feed': ((.30, HC.y-3.2, 1.25), (.20, HC.y, 1.10), 52), 'end': ((.10, -8.6, 1.75), (.10, 0, 2.06), 52)}[K]
        W = dict(him=dict(moon=(.155, .235), sgn=(.63, .185, 6.4, 1.52), boat=(.93, .5, 24, 1.0, 200), moonr=1.75), two=dict(moon=(.155, .19), sgn=(.64, .15, 14.2, 3.0), boat=(.02, .5, 27, 1.1, 195), moonr=1.9), proof=dict(moon=(.83, .11), sgn=(.275, .115, 11, 1.95), boat=(.93, .5, 25, 1., 200), moonr=1.6), feed=dict(moon=(.20, .20), sgn=(.66, .13, 9, 2.0), moonr=1.6), end=dict(moon=(.13, .40), boat=(.93, .5, 27, 1.1, 200), moonr=1.8))[K]
        world.build(s.sc, rn, *CAM, **W); s.fire = []
        for x, y, h_, k_ in dict(him=[(-1.9, 1.1, 1.75, .9), (1.75, .7, 1.6, .9)], two=[(-2.75, 3.6, 2.3, 1.1), (3.0, 3.8, 2.4, 1.1)], proof=[(-1.35, 3.2, 2.2, 1.), (2.7, 3.0, 2.1, 1.)], feed=[(-1.7, 1.4, 1.9, 1.)], end=[(-2.75, 3.4, 2.2, 1.1), (2.85, 3.6, 2.3, 1.1)])[K]: s.fire += world.torch(x, y, h_, k_)
        for x, y, c in dict(two=[(-1.75, -1.2, '#38d6c8'), (2.0, -.9, '#ff7a3c'), (-2.2, 1.4, '#ffd23f')], proof=[(-1.2, .2, '#38d6c8'), (1.9, 1.0, '#ffd23f')], end=[(-1.7, -.6, '#38d6c8'), (2.1, .2, '#ffd23f')]).get(K, []): world.bucket(x, y, c, 1.15)
        D = [('student', -2.35, 4.6, dict(shirt='#e8527a')), ('lady', -.95, 6.0, dict(shirt='#7a5bff')), ('student', .75, 5.6, dict(skin='#e0ae88', shirt='#28b8a0', hair='#7a4a28')), ('suit', 2.75, 4.9, dict(shirt='#ff8a3c', long=False, forearm='#e0ad8a', hair='#23201f'))]
        for i, (k, x, y, o) in enumerate(D):
            if K == 'him': x, y = ((-1.02, 1.0), None, None, (2.35, 1.5))[i] or (9, 9)
            if K == 'him' and x > 8: continue
            if K in ('two', 'end', 'proof') and k == 'lady': x, y = -2.1, 5.2
            if K in ('two', 'end', 'proof') and x == -2.35: x = -2.9
            if K in ('two', 'end') and x == .75: x, y = 2.05, 5.3
            if x == 2.75: x = 3.1
            q = extra(k, (x, y, 0), rn.uniform(-14, 14), o); q.x0 = x; s.dance.append(q)
        if K != 'proof':
            h = s.h = hero(HP, 9); h.root.scale = (HS,)*3; a = np.linspace(0, 6.283, 30)[:-1]
            tube('glow', [(.33*math.cos(t), .32*math.sin(t)-.03-.10*max(0, -math.sin(t)), 1.55-.10*max(0, -math.sin(t))) for t in a], .038, em('#39f0ff', 7.), h.body, closed=True)
            for sx, c in ((-1, '#39f0ff'), (1, '#ff4fb4')):
                for k in range(3): x = .24+.075*k; tube('paint', [(sx*x, h.H.y(x, -.075+.05*k)-.012, -.075+.05*k), (sx*(x+.02), h.H.y(x+.02, -.16+.05*k)-.012, -.17+.05*k)], .017, em(c, 2.4), h.head)
            s.ph = handset(h.body)
        if s.k == 's6': q = s.pop = extra('student', (.70, -2.75, -.9), -14, dict(skin='#c98d63', shirt='#ffd23f', hair='#2a1b14')); q.root.scale = (.80,)*3
        if K in ('two', 'proof'): s.m = mom((.82, .35, .05), -12); s.bx = tub(s.m); s.m.arm(-1, (-.60, -1.0, .93), (-.86, -.42, .84), -78); s.m.arm(1, (.66, -1.0, .93), (.88, -.42, .84), -78)
        if K == 'proof': s.mp = handset(s.m.body, True)
        if K == 'feed': s.m = mom((.66, -2.75, -.16), -10); s.m.root.scale = (.84,)*3; s.sn = schnitzel(s.m.body, (0, 0, 0), (.36, .25), 2, (0, 0, 0))
        if K == 'end': s.m = mom((1.02, .9, .0), -10); s.sn = schnitzel(s.h.head, (0, 0, 0), (.34, .24), 2, (0, 0, 0))
        fx = {'two': 0, 'proof': 0, 'feed': -2.2, 'end': -.6, 'him': -2.2}[K]
        area('key', (3.4, -4.6+fx, 4.6), (.6, .4+fx, 1.9), 520, 1.4, (1, .90, .76)); area('kh', (-4.0, -5.2+fx*.6, 2.6), (-.7, -1.6+fx*.8, 1.4), 210, 1.6, (1, .74, .66)); area('rimc', (-4.6, 3.2+fx, 3.6), (-.6, -.8+fx, 1.7), 620, 1.2, (.15, .72, 1)); area('rimm', (4.4, 3.6+fx, 3.8), (.6, .6+fx, 1.8), 620, 1.2, (1, .16, .62)); area('dance', (0, 3.4, 7.6), (0, 4.6, 0), 380, 3., (1, .78, .55)); area('dance2', (-3, 1.6, 4.6), (0, 5.0, 1.5), 260, 2., (1, .62, .42)); area('moonl', (-5, 14, 10), (0, 3, 0), 900, 3., (.55, .70, 1))
        if K == 'him': LIGHTS['dance'][2].location = (0, .6, 7.4); LIGHTS['dance2'][2].location = (-3, -.4, 4.6)
    def lip(s, i): L = s.S.get('lip') or []; return L[i] if 0 <= i < len(L) else None
    def party(s, t, still=False):
        for i, q in enumerate(s.fire): a = 1+.16*math.sin(t*23+i*2.1)+.08*math.sin(t*41+i); q.scale.z = a*q.scale.x*1.7; q.rotation_euler = (0, .12*math.sin(t*17+i//3*1.7), 0)
        for i, q in enumerate(s.dance):
            b = 0 if still else math.sin(t*2*math.pi*2.033+i*1.7); sx = (-1)**i; u = .10*b
            q.arm(sx, (sx*(.62+.06*b), -.25, 2.70+u), (sx*.78, -.05, 1.85+u*.5), 172); q.arm(-sx, (-sx*(.80-.08*b), -.30, 2.25-u), (-sx*.85, -.05, 1.60-u*.4), 160); q.root.location.x = q.x0+.05*b; q.root.location.z = .06*abs(b)
            q.pose(roll=(-1)**i*8+5*b, pitch=-4, lid=48, lidlow=-52, brow=.05, browbend=.08, mouth=dict(w=.17, curve=.05, open=.15+.03*b, teeth=.3)); q.body.rotation_euler = (0, R((-1)**i*7+4*b), 0)
    def phone(s, x=-.585, y=-.98, z=1.63, rz=-30, rx=8):
        s.ph.location = (x, y, z); s.ph.rotation_euler = (R(rx), 0, R(rz)); s.h.arm(-1, (x+.005, y+.18, z-.27), (-.90, -.20, .86), -160)
    def tears(s, t, n, seed=4, v=.20, r0=.042):
        rn = random.Random(seed); L = []
        for i in range(n):
            x = rn.uniform(-.43, .43); q = (t*v/.5*rn.uniform(.7, 1.3)+rn.random()) % 1; z = rn.uniform(.18, .40)-.42*q
            if abs(x) < .34 and z < .27: x = math.copysign(.37+.04*rn.random(), x)
            L.append((x, z, r0*rn.uniform(.7, 1.05)*min(1, q*6+.3)))
        return L
    def set(s, t, i):
        k = s.k; K = s.kind; E = s.S.get('ev', {}); D = s.S['dur']; l = s.lip(i) or (0, .5); tr = math.sin(i*2.1)*.5+math.sin(i*5.3)*.5; boil(i//2); getattr(s, K)(t, i, k, E, D, l, tr)
    # ---------------------------------------------------------------- her side of the call
    def call(s, t, i, k, E, D, l, tr):
        m = s.m; T = {'s1': 0, 's3': 3.3, 's5': 6.8, 's7': 9.2}[k]+t; c = [(1, .25, .65), (.2, .7, 1), (1, .7, .3), (.6, .3, 1)][int(T*2.033) % 4]; s.fl.data.color = c; s.fl.data.energy = 90 if k != 's7' or t < .04 else 30
        q = dict(lid=33, lidlow=-34, brow=.02, browbend=.06, browtilt=2); base = dict(w=.115, curve=.0); d, z, x = 2.75, 1.99, 0; roll = 0; mv = .012*math.sin(T*2.3)
        if k == 's1': u = 1-(1-min(1, t/.4))**3; q.update(lid=34, brow=.03+.03*l[0], pitch=-2+3*u, yaw=2, roll=-3, gaze=(0, 2)); d = 2.55-.25*u
        if k == 's3': u = ov(t, .02, .3); q.update(lid=33-15*u, lidlow=-34+8*u, brow=.0, brow2=.0+.075*u, yaw=-5, roll=4*u, pitch=3, gaze=(3, 0)); d = 2.42
        if k == 's5': u = ov(t, .02, .25); q.update(lid=24, lidlow=-30, brow=.06*u, browtilt=-2, yaw=3, roll=-5*u, pitch=-3*u, gaze=(-2, 0)); d = 2.22; base = dict(w=.11, curve=.012)
        if k == 's7': bl = .10 < t < .22; q.update(lid=-40 if bl else 17, lidlow=-24, brow=-.03, browbend=.03, browtilt=6, yaw=0, roll=0, pitch=4, gaze=(0, 1)); d = 2.033-.18*rm(t, 0, D); z = 1.90; base = dict(w=.105, curve=.004); mv *= .2
        m.pose(mouth=lipm(s.lip(i), base, .28, .155, .065, .15), dz=.012*l[0], **q); look(s.cam, (.08+mv*2, -d, z-.10+mv), (x+mv, 0, z-.06), 47, (0, -.42, 2.05), 3.2, roll=-3+2*mv*20 if k != 's7' else 0)
    # ---------------------------------------------------------------- his side
    def him(s, t, i, k, E, D, l, tr):
        h = s.h; s.party(t+{'s2': 0, 's4': 1.2, 's6': 2.3}[k]); L = []; d, lens = 2.75, 56; yaw, pit, roll = -16, 2, 0; g = (-14, 0); q = dict(lid=52, lidlow=-52, brow=.04, browtilt=-12); base = dict(w=.13, curve=.01); px = 0; amp, wmax = .16, .19; fl = .1; sh = (0, 0); ra = ((.62, -.2, .8), (.74, .0, 1.0))
        if k == 's2':                            # a fake sleepy whisper, eyes half shut; on "already asleep" one eye checks if it worked
            u = rm(t, 0, .25); b = E['b']; pk = rm(t, b+.55, b+.70); y = math.sin(max(0, min(1, (t-b+.28)/.26))*math.pi); q.update(lid=52-34*u+30*pk, lidlow=-52+26*u-18*pk, brow=.03+.02*pk+.05*y, browtilt=-8-10*pk); pit = 5*u; roll = 9*u-4*pk; amp = .11; wmax = .15; g = (-14, -4) if pk < .5 else (-20, 2); L = s.tears(t, 1+int(2*pk), 6); base = dict(w=.12, curve=.012) if y < .1 else dict(w=.08, open=.13*y, teeth=.1); d = 2.85-.25*rm(t, 0, D)
        if k == 's4':                            # caught. up to the sunglasses, round the party, back
            b = E['b']; u = ov(t, .0, .22); g = (0, 26) if t < .34 else (24, 6) if t < b-.12 else (-14, 0); q.update(lid=62, lidlow=-56, brow=.06+.03*u, browtilt=-18); pit = -5*rm(t, 0, .2)*(1-rm(t, b-.15, b)); yaw = -16+14*rm(t, .3, .45)*(1-rm(t, b-.14, b)); L = s.tears(t+.4, 4, 9); fl = .3; w = rm(t, b-.05, b+.15); base = dict(w=.17, curve=.035*w-.01, wob=.006*(1-w), wph=i); d = 2.6; r = rm(t, .02, .25)*(1-rm(t, b-.1, b+.1)); ra = (mix((.62, -.2, .8), (.50, -.40, 2.60), r), mix((.74, .0, 1.0), (.92, -.10, 1.75), r))
        if k == 's6':                            # a stranger pops up behind him; he blurts it out
            p = s.pop; u = ov(t, -.04, .3, 1.8); p.root.location.z = -1.25+.92*u; p.arm(-1, (-.75, -.3, 2.55+.1*math.sin(t*22)), (-.9, 0, 1.7), 170); p.arm(1, (.75, -.3, 2.6-.1*math.sin(t*22)), (.9, 0, 1.75), 170); p.pose(yaw=-12, roll=9*math.sin(t*12), gaze=(-6, -2), lid=66, lidlow=-60, brow=.08, mouth=dict(w=.20, curve=.04, open=.24, teeth=.32), dz=.03*math.sin(t*25))
            q.update(lid=70, lidlow=-64, brow=.085, browtilt=-26); L = s.tears(t+.9, 7, 12, .3); fl = .55; amp = .19; roll = -7*ov(t, 0, .25); yaw = -14; g = (24, 4) if t < .16 else (-14, 0); base = dict(w=.17, curve=-.02, open=.05, teeth=1, gap=True, wob=.006, wph=i); d = 2.75; sh = (.006*tr, 0)
        h.arm(1, *ra); s.phone(); h.pose(yaw=yaw, pitch=pit, roll=roll, gaze=g, mouth=lipm(s.lip(i), base, .32, amp, .08, wmax), flush=fl, dz=.02*l[0], shake=sh, **q); h.sweat(L)
        ox = .10 if k == 's6' else -.02; d += .82; look(s.cam, (HC.x+.45+ox, HC.y-d, HC.z-.10), (HC.x+ox, HC.y, HC.z+.10), lens, (HC.x, HC.y-.40, HC.z), 9)
    # ---------------------------------------------------------------- she is right there
    def two(s, t, i, k, E, D, l, tr):
        h, m = s.h, s.m; s.party(t, True); a, b = E['turn'], E['snap']; u = rm(t, .12, .55); tn = ov(t, a, .24, 1.7); sn = ov(t, b, .16, 1.8); sc_ = t >= b
        look(s.cam, mix((HC.x+.45, HC.y-2.7, HC.z-.15), (.10, -8.5, 1.75), u), mix((HC.x, HC.y, HC.z-.05), (.10, 0, 1.30), u), 56+1*u, None, 3.2+3.8*u); s.cam.data.dof.focus_distance = (Vector(mix((HC.x, HC.y-.4, HC.z), (.4, -1.4, 2.0), u))-s.cam.location).length
        s.ph.hide_viewport = False; e = 1-rm(t, b, b+.1)
        yaw = -8+92*tn*(1-sn)+4*sn; g = ((-10, 0) if t < .10 else (30, 2)) if t < b else (0, 0)
        if t < b: h.pose(yaw=yaw, pitch=1, roll=-3, gaze=g, lid=76, lidlow=-66, brow=.075, browtilt=-25, mouth=dict(w=.145, curve=-.02, open=.085, teeth=1, gap=True, wob=.004, wph=i), flush=.25); s.phone()
        else:
            j = math.sin(min(1, (t-b)/.30)*math.pi); h.pose(yaw=yaw, pitch=-9*sn, roll=4*tr, gaze=(0, 2), lid=84, lidlow=-74, brow=.10, browtilt=-30, mouth=lipm(s.lip(i), dict(w=.18, curve=-.04, open=.20, teeth=.3), .28, .40, .11, .24), flush=.6, dz=.10*j, squash=-.07*max(l[0], j*.6), shake=(.014*tr, .006*math.sin(i*3.7)))
            v = ov(t, b, .22, 1.8); h.arm(1, mix((.62, -.2, .8), (.74, -.42, 2.20), v), mix((.74, 0, 1.0), (.98, -.10, 1.55), v), 165); s.ph.location = (-.60-.55*(t-b), -.98, 1.63+1.1*(t-b)-4.2*(t-b)**2); s.ph.rotation_euler = (R(8+420*(t-b)), R(160*(t-b)), R(-30)); h.arm(-1, mix((-.58, -.80, 1.36), (-.76, -.42, 2.24), v), mix((-.90, -.20, .86), (-.98, -.10, 1.55), v), 165)
        h.sweat(s.tears(t, 6, 12, .25)); bl = 1.62 < t < 1.74
        m.pose(yaw=-14, pitch=4, roll=5-2*sn, gaze=(-9, -5), lid=-30 if bl else 33, lidlow=-30, brow=.035+.03*sn, browbend=.075, browtilt=-9, mouth=dict(w=.155, curve=.062))
    # ---------------------------------------------------------------- the link
    def proof(s, t, i, k, E, D, l, tr):
        m = s.m; s.party(t); u = 0.; z = rm(t, E['push'], E['push']+.55); u = rm(t, 0, .34)+.05*math.sin(math.pi*min(1, max(0, (t-.30)/.22))); H = np.array((-.98, -.30, .12))*(1-u)**2+np.array((-1.12, -.95, .75))*2*u*(1-u)+np.array((-.46, -1.02, 1.42))*u*u; m.arm(-1, H, mix((-.92, -.02, .72), (-.84, -.42, .98), min(1, u)), -150)
        s.mp.location = (H[0]+.02, H[1]-.16, H[2]+.34); s.mp.rotation_euler = (R(-7+50*(1-u)), R(-4+4*z-38*(1-u)), R(10-30*(1-u)))
        s.bx.location = (.30, -.95, 1.00-.10*u); m.pose(yaw=-6, pitch=-2, roll=-4-2*u, gaze=(4, -2), lid=30, lidlow=-32, brow=.03+.02*u, browbend=.07, mouth=lipm(s.lip(i), dict(w=.15, curve=.055), .28, .15, .07, .165), dz=.012*l[0])
        bpy.context.view_layer.update(); c = s.mp.matrix_world.translation; n = (s.mp.matrix_world.to_3x3() @ Vector((0, -1, 0))).normalized(); hd = Vector((.82, .35, 1.98))
        A = (Vector((.50, -4.6, 1.80)), Vector((.50, .1, 1.48))); B = (c+n*1.10+Vector((0, 0, .02)), Vector(c)+Vector((0, 0, .035))); q = z; p = A[0].lerp(B[0], q); g = A[1].lerp(B[1], q); look(s.cam, p, g, 52, None, 5+2*z); s.cam.data.dof.focus_distance = ((hd+Vector((0, -.4, 0))).lerp(c, max(z, .35*u))-s.cam.location).length; bpy.context.view_layer.update()
        s.quad = [[(v := wc(s.sc, s.cam, SCR['o'].matrix_world @ Vector(p_))).x, 1-v.y] for p_ in ((-.21, .43, 0), (.21, .43, 0), (.21, -.43, 0), (-.21, -.43, 0))] if u > .35 else None
    # ---------------------------------------------------------------- "did you eat?"
    def feed(s, t, i, k, E, D, l, tr):
        h, m = s.h, s.m; s.party(t); b = E['bite']; v = rm(t, .05, b-.12); w = ov(t, b-.10, .14, 1.4); op = rm(t, b-.22, b-.08)
        h.arm(-1, (-.55, -.45, .95), (-.80, -.05, 1.0)); h.arm(1, (.30, -.75, .80), (.74, -.1, .95)); s.ph.location = (0, 0, -9)
        h.pose(yaw=10, pitch=0-3*op, roll=3, gaze=(20, 2) if t < b-.25 else (12, -14), lid=62, lidlow=-58, brow=.07, browtilt=-20, mouth=dict(w=.10+.05*op, curve=-.03, open=.03+.20*op, teeth=.25), flush=.35, dz=-.02*w, shake=(-.02*w*(1-rm(t, b, b+.12)), 0)); h.sweat([(-.37, .2, .04), (.39, .05, .036)])
        # mouth of his, in her body space: the schnitzel travels there
        bpy.context.view_layer.update(); mo = s.m.body.matrix_world.inverted() @ (h.head.matrix_world @ Vector((.02, -.62, -.31))); st = Vector((-.15, -1.10, 1.05)); p = st.lerp(mo+Vector((.10, -.12, .02)), v).lerp(mo+Vector((.03, .02, 0)), w); s.sn.location = p; s.sn.rotation_euler = (R(74-20*v), R(-14), R(20)); m.arm(-1, p+Vector((.24, .02, -.04)), (-.50, -.62, .92), -60); m.arm(1, (.62, -.35, .78), (.80, -.05, 1.0))
        m.pose(yaw=-24, pitch=6, roll=9, gaze=(-14, -8), lid=44, lidlow=-40, brow=.05, browbend=.07, browtilt=-16, mouth=lipm(s.lip(i), dict(w=.13, curve=.05), .26, .15, .07, .15), dz=.012*l[0])
        look(s.cam, (.30, HC.y-3.2, 1.25), (.20, HC.y, 1.10), 52, (.10, HC.y-.35, 1.35), 6)
    # ---------------------------------------------------------------- he chews, she dances
    def end(s, t, i, k, E, D, l, tr):
        h, m = s.h, s.m; s.party(t); T = t*2*math.pi*2.033; b = math.sin(T); m.root.location.z = .10*abs(b); m.root.location.x = 1.02+.06*math.sin(T/2)
        m.arm(-1, (-.62+.1*b, -.35, 2.62+.12*b), (-.86, -.1, 1.72), 172); m.arm(1, (.62+.1*b, -.35, 2.62-.12*b), (.86, -.1, 1.72), 172); m.body.rotation_euler = (0, R(8*b), 0); br = m.body.rotation_euler.copy(); m.pose(yaw=10*math.sin(T/2), roll=9*b, gaze=(0, 0), lid=28, lidlow=-20, brow=.05, browbend=.09, mouth=dict(w=.17, curve=.05, open=.11, teeth=.35)); m.body.rotation_euler = br
        c = math.sin(t*2*math.pi*2.6); g = (-10, -2) if t < .5 else (26, 4) if t < 1.2 else (0, 0); n2 = s.S['ev']['text'][3]; dp = rm(t, n2, n2+.2); bl = 1.35 < t < 1.48 or n2+.02 < t < n2+.15 or n2+1.15 < t < n2+1.28
        h.arm(-1, (-.55, -.40, .92), (-.80, -.0, 1.0)); h.arm(1, (.55, -.40, .92), (.80, -.0, 1.0)); s.ph.location = (0, 0, -9); h.pose(yaw=-4+10*rm(t, .45, .6)*(1-rm(t, 1.2, 1.35)), pitch=2+1.5*c, roll=2*c, gaze=g, lid=-30 if bl else 40-16*dp, lidlow=-40+8*dp, brow=.03-.02*dp, browtilt=-14+12*dp, mouth=dict(w=.15, curve=.0, open=.10+.025*c, teeth=.2), flush=.3, squash=.012*c); h.sweat([(-.37, .2, .036)])
        s.sn.location = (.02, -.66, -.325-.012*c); s.sn.rotation_euler = (R(62+3*c), R(4*c), R(8))
        look(s.cam, (.10, -8.6+.55*t/D, 1.75), (.10, 0, 2.06-.03*t/D), 52, (.1, -2.6, 1.6), 6)
def go():
    cut, shot, out, w, h, spp = sys.argv[1], sys.argv[2], sys.argv[3], *map(int, sys.argv[4:7]); what = sys.argv[7] if len(sys.argv) > 7 else 'all'
    S = next(x for x in json.load(open(cut))['shots'] if x['name'] == shot); os.makedirs(out, exist_ok=True); X = Reel(S, w, h, spp); n = math.ceil(S['dur']*15-1e-6); fr = list(range(n)) if what == 'all' else [int(x) for x in what.split(',')]
    if len(sys.argv) > 8: a, b = map(int, sys.argv[8].split('/')); fr = fr[a::b]
    if os.environ.get('DEV', 'CPU') == 'GPU':
        pr = bpy.context.preferences.addons['cycles'].preferences
        for ty in ('OPTIX', 'CUDA'):
            try: pr.compute_device_type = ty; pr.get_devices(); on = [d for d in pr.devices if d.type == ty]
            except TypeError: continue
            if on:
                for d in pr.devices: d.use = d.type == ty
                X.sc.cycles.device = 'GPU'; break
    for i in fr:
        p = f'{out}/{shot}_{i:03d}.png'
        if os.path.exists(p): continue
        X.set(i/15, i); C.render_png(X.sc, p+'.tmp.png', EXPO); os.replace(p+'.tmp.png', p)
        if getattr(X, 'quad', None): json.dump(X.quad, open(p.replace('.png', '.json'), 'w'))
if __name__ == '__main__': go()
