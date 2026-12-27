"""Shots of "חזק או חלש?". python3 chazak.py CUT.json SHOT OUT W H SPP [all|i,i,..] [k/n]   (15 fps poses, mouth from the voice)"""
import sys, os, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); os.makedirs('/tmp/a', exist_ok=True)
from hut import *
from bpy_extras.object_utils import world_to_camera_view as wc
sm = lambda q: max(0., min(1., q))**2*(3-2*max(0., min(1., q)))
rm = lambda t, a, b: sm((t-a)/max(1e-6, b-a))
def ov(t, a, d=.35, k=2.2): q = max(0., min(1., (t-a)/d)); return 1-(1-q)**3*math.cos(q*math.pi*k*.5) if q > 0 else 0.
mix = lambda a, b, q: tuple(x+(y-x)*q for x, y in zip(a, b))
bump = lambda t, a, d: math.sin(math.pi*max(0, min(1, (t-a)/d)))
bez = lambda a, b, c, u: mix(mix(a, b, u), mix(b, c, u), u)
def lipm(l, base, teeth=.32, amp=.17, wmin=.075, wmax=.20):
    if l is None or l[0] <= .02: return dict(base)
    m = dict(base); m['open'] = max(.014, amp*l[0]); m['w'] = wmin+(wmax-wmin)*l[1]; m['teeth'] = teeth if l[1] > .3 else teeth*.4; m.pop('gap', None); return m
RZ = BED+.42; HZ = RZ+.20
class Lying:
    """Tomer on his belly, face to the camera; legs that end up beside his ears"""
    def __init__(s, x=0.):
        s.x = x; s.p = p = tomer((x, 0, RZ)); p.hz = 0; s.neck = empty('neck', (0, .20, 2.0), p.body); s.neck.rotation_euler = (R(-90), 0, 0); p.head.parent = s.neck
        hide(p, 'leg', 'shoe'); pr = printed(*p.P['print']); s.legs = {}
        for sd in (-1, 1): s.legs[sd] = (tube('lg', [(0, 0, 0)]*4, .185, pr), tube('an', [(0, 0, 0)]*3, .082, p.sk), Foot(sd, p.skin))
        cu = clay('#ffb02e', .8, .2, 0, 0, 7); s.cuf = {sd: tube('cuf', [(0, 0, 0)]*3, .125, cu) for sd in (-1, 1)}
    B = lambda s, x, y, z: (x, z-RZ, -y)
    def arms(s, k='chin', q=0.):
        p = s.p
        for sd in (-1, 1):
            if k == 'chin': h, e = (sd*.24, -2.16, .79), (sd*.86, -1.80, .80)
            if k == 'grip': h, e = (sd*.50, -2.22, .80), (sd*.92, -1.72, .86)      # holding on to the edge
            if k == 'knot': h, e = (sd*.86, -1.72, 1.50), (sd*1.02, -1.30, .92)
            p.arm(sd, s.B(*h), s.B(*e), 60)
    def leg(s, sd, u, wig=0., curl=0., dx=0., end=None):
        x = s.x; hip = (x+sd*.25, -.34, RZ+.02); K = bez((x+sd*.28, .5, RZ-.10), (x+sd*.55, -.2, RZ+1.6), (x+sd*(.92+dx), -.95, RZ+.62), u); A = bez((x+sd*.28, 1.30, BED+.14), (x+sd*.50, .3, RZ+2.6), end or (x+sd*(.71+dx), -1.98, HZ+.02), min(u, 1.12)); K, A, hip = Vector(K), Vector(A), Vector(hip)
        lg, an, ft = s.legs[sd]; M = K.lerp(A, .66); set_tube(lg, [hip, hip.lerp(K, .55)+Vector((sd*.05*u, 0, .22*u)), K, K.lerp(A, .5)+Vector((sd*.10*u, .02, .06*u)), M], radii=[1.15, 1.08, 1., .92, .86]); set_tube(an, [M.lerp(K, .2), M, A+Vector((0, .05, -.06))], radii=[1, 1, .95]); d = (A-M).normalized(); set_tube(s.cuf[sd], [M-d*.05, M, M+d*.05])
        v = min(1, u); ft.set(A, (-90*(1-v)-4, sd*8*v, sd*-6*v), wig, curl)
def shades(p, L): p.sweat(L)
class Lounge:
    """the friend in his chair, towel turban, coconut"""
    def __init__(s, loc, yaw):
        s.p = p = gur(loc, yaw); sit(p, '#f0bd9a'); r = p.root; wd = clay('#8d5a34', .5, .3, .2); cs = clay('#fff1d0', .9, .35, 0, 0, 6); tl = clay('#1f8f8a', .9, .35, 0, 0, 6)
        for o in list(p.body.children):
            if o.name.startswith('thigh'): o.data.materials.clear(); o.data.materials.append(printed(*p.P['print']))
        b = empty('bk', (0, .10, .30), r); b.rotation_euler = (R(-17), 0, 0); box('cb', (1.25, .22, 2.35), (0, .55, 1.05), cs, b, .10); box('cw', (1.42, .12, 2.55), (0, .70, 1.05), wd, b, .05); box('cs', (1.25, 1.2, .22), (0, -.10, .16), cs, r, .09); box('cf', (1.42, 1.3, .12), (0, -.10, .02), wd, r, .04); sphere('pil', 1, (0, .42, 1.95), tl, b, (.50, .17, .27))
        for sx in (-1, 1): box('ar', (.13, 1.1, .09), (sx*.70, -.12, .74), wd, r, .035); box('ap', (.10, .10, .75), (sx*.70, -.62, .38), wd, r, .02)
        for sx in (-1, 1):
            for y in (-.65, .45): box('cl', (.12, .12, .45), (sx*.6, y, -.22), wd, r, .02)
        s.co = coconut(p.body); s.co.rotation_euler = (0, 0, R(180)); s.c0 = [Vector(c.location) for c in p.cuc]
    def hold(s, up=1., jolt=0.):
        c = mix((.40, -.78, .95), (-.03, -.74, 1.215), up); s.co.location = (c[0], c[1], c[2]+jolt); s.p.arm(1, (c[0]+.20, c[1]+.02, c[2]-.02+jolt), (.72, -.20, .92), 30)
    def cuc(s, u=0.):
        p = s.p; e = p.cuc[0]; e.location = s.c0[0]+Vector((-.13*u, -.12*u, .20*u)); e.rotation_euler = (R(-4+35*u), R(-20*u), R(-9))
SCR = {}
def handset(loc, rot, k=1.):
    e = empty('ph', loc); e.rotation_euler = [R(a) for a in rot]; e.scale = (k,)*3; W_, H_ = .98, 2.0
    def slab(W_, H_, D_, r, m, bev, y=0):
        c = bpy.data.curves.new('sl', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = D_/2-bev; c.bevel_depth = bev; c.bevel_resolution = 5; q = c.splines.new('POLY'); P = []; w_, h_ = W_-2*bev, H_-2*bev
        for cx, cy, a0 in ((w_/2-r, h_/2-r, 0), (-w_/2+r, h_/2-r, 90), (-w_/2+r, -h_/2+r, 180), (w_/2-r, -h_/2+r, 270)):
            for i in range(13): a = R(a0+i*7.5); P.append((cx+r*math.cos(a), cy+r*math.sin(a)))
        q.points.add(len(P)-1); q.use_cyclic_u = True
        for a, b in zip(q.points, P): a.co = (*b, 0, 1)
        o = bpy.data.objects.new('sl', c); sc().collection.objects.link(o); c.materials.append(m); o.parent = e; o.rotation_euler = (R(90), 0, 0); o.location = (0, y, 0); return o
    slab(W_, H_, .13, .15, clay('#ff7a2f', .3, 0, .5, 0), .03); slab(W_*.955, H_*.978, .10, .13, clay('#0b0d18', .1, 0, .8, 0, emit=.0), .01, -.022); SCR['o'] = e; m = bpy.data.materials.new('scr'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; bs = N['Principled BSDF']; tx = N.new('ShaderNodeTexImage'); SCR['im'] = {q: bpy.data.images.load('/tmp/a/ui_%s.png' % q) for q in ('n', 'p', 't1', 't2', 't3', 't4')}; tx.image = SCR['im']['n']; tx.interpolation = 'Cubic'; tx.extension = 'EXTEND'; SCR['tx'] = tx
    L.new(tx.outputs[0], bs.inputs['Emission Color']); L.new(tx.outputs[1], bs.inputs['Alpha']); bs.inputs['Emission Strength'].default_value = 1.25; bs.inputs['Base Color'].default_value = (0, 0, 0, 1); bs.inputs['Roughness'].default_value = .25; bs.inputs['Specular IOR Level'].default_value = .15; quad('scr', W_*.925, H_*.952, (0, -.0775, 0), m, (90, 0, 0), e)
    SCR['q'] = [(x*W_*.93/2, -.075, z*H_*.962/2) for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))]; return e
def tears(t, n, seed=4, v=.20, r0=.042):
    rn = random.Random(seed); L = []
    for i in range(n):
        x = rn.uniform(-.42, .42); q = (t*v/.5*rn.uniform(.7, 1.3)+rn.random()) % 1; z = rn.uniform(.16, .32)-.40*q
        if abs(x) < .33 and z < .25: x = math.copysign(.365+.04*rn.random(), x)
        L.append((x, z, r0*rn.uniform(.7, 1.05)*min(1, q*6+.3)))
    return L
class Reel:
    def __init__(s, S, w, h, spp):
        s.S = S; s.k = S['name']; s.kind = K = S['kind']; s.sc = init(w, h, spp); s.cam = C.add_camera(s.sc, (0, -12, 3), (90, 0, 0)); s.sc.frame_set(1); s.sc.cycles.max_bounces = 4; s.sc.view_settings.exposure = .05; rn = random.Random(5); build(s.sc, rn); s.quad = None
        s.t = s.r = s.g = s.o = None
        if K in ('guy', 'crack', 'wide', 'yell', 'end'): bed(); s.t = Lying(-.40 if K == 'end' else 0)
        if K in ('wide', 'savta'): wall(s.sc, -1.50 if K == 'wide' else -1.95)
        if K == 'rosa': s.r = rosa((0, -.7, 0), 3); lights(0, -.7)
        if K == 'guy': s.r = rosa((.86, 1.0, .36), -8); lights(0, -1.8)
        if K in ('crack', 'yell'): s.r = rosa((0, -.78, RZ+.41), 0); lights(0, -1.6)
        if s.k == 's10': s.o = rosa((.40, -.62, .95), 0, True)
        if K == 'gur': s.g = Lounge((0, 0, .45), 0); lights(0, -.4)
        if K == 'wide':
            for o_ in [o_ for o_ in bpy.data.objects if o_.name.split('.')[0] in ('lan', 'lr', 'lw') and (o_.name.split('.')[0] == 'lan' and o_.location.x < 0)]: o_.hide_render = True
            s.r = rosa((0, -.78, RZ+.41), 0); s.g = Lounge((1.62, 1.0, .45), -16); lights(.4, -.8); s.sg = sign((-.98, 2.10, 3.98), .80); table((-1.62, .35, 0))
        if K == 'savta': s.o = rosa((-1.95, 3.0, 0), 0, True); s.bd = Beads(-1.95, 2.26, 2.93, 1.30, 2.72); lights(-1.95, 1.6); LIGHTS['sun'][0].energy = 260; area('in', (-1.95, 3.3, 2.4), (-1.95, 2.6, 1.0), 60, .6, (1, .45, .55)); area('low', (-2.3, .5, .25), (-1.95, 1.7, 1.2), 26, .5, (1, .62, .35))
        if K == 'end': s.r = rosa((-.78, -.45, RZ+.36), 10); s.o = rosa((.10, -.62, RZ+.40), -8, True); s.ph = handset((.66, -2.46, 1.42), (-7, 0, -8), 1.08); lights(0, -1.8)
        if K in ('crack', 'wide', 'yell', 'end', 'guy'): s.tb = None
    def lip(s, i, key='lip'): L = s.S.get(key) or []; return L[i] if 0 <= i < len(L) else None
    def set(s, t, i): E = s.S.get('ev', {}); D = s.S['dur']; l = s.lip(i) or (0, .5); tr = math.sin(i*2.1)*.5+math.sin(i*5.3)*.5; boil(i//2); getattr(s, s.kind)(t, i, s.k, E, D, l, tr)
    # ---------------------------------------------------------------- the question
    def knuckles(s, r, t, cr, y=-.70, z=1.20, k=1.):
        """fingers laced; every crack is a small wring"""
        w = sum(bump(t, c-.10, .22) for c in cr); a = .035*w
        r.arm(-1, (-.085+.02*w, y-.03*w, z+a), (-.66, -.28, .92-.05*w), 78); r.arm(1, (.085-.02*w, y-.05*w, z-.01-a), (.66, -.28, .92+.03*w), 78); bangles(r, -1); bangles(r, 1); return w
    def rosa(s, t, i, k, E, D, l, tr):
        r = s.r; w = s.knuckles(r, t, E['cr'], z=1.26); u = 1-(1-min(1, t/.4))**3; tl = rm(t, .1, D)
        r.pose(yaw=-3+4*tl, pitch=3-2*l[0], roll=5*math.sin(t*2.6)+2, gaze=(0, 0), lid=36, lidlow=-24, brow=.03+.03*l[0], browbend=.075, browtilt=-7, mouth=lipm(s.lip(i), dict(w=.155, curve=.065), .30, .155, .08, .17), dz=.012*l[0], flush=.12, squash=-.015*w)
        d = 2.96-.30*tl; look(s.cam, (.06, -.7-d, 1.63), (.0, -.7, 1.62-.03*tl), 52, (0, -1.10, 1.70), 3.2, roll=-1.5)
    # ---------------------------------------------------------------- him, sure of himself
    def guy(s, t, i, k, E, D, l, tr):
        T, p, r = s.t, s.t.p, s.r; T.arms('chin'); [T.leg(sd, 0) for sd in (-1, 1)]; b = E['b']; n = rm(t, b-.1, b+.1); wk = bump(t, E['wink'], .30)
        p.pose(lean=90, yaw=10-16*n, pitch=2+3*n-2*l[0], roll=-5+9*n, gaze=(8, 3) if t < b-.05 else (-3, 0), lid=27+6*l[0], lidlow=-33, brow=.0, brow2=.045+.02*n, browtilt=7, browbend=.045, mouth=lipm(s.lip(i), dict(w=.15, curve=.032, skew=.045), .30, .155, .08, .185), dz=.012*l[0])
        if wk > .25: p.eye[1][3][0].rotation_euler = Euler((R(40*wk), 0, 0), 'XYZ'); p.eye[1][3][1].rotation_euler = Euler((R(30), 0, 0), 'XYZ')
        r.arm(-1, (-.10, -.62, 1.10), (-.62, -.25, .85), 60); r.arm(1, (.10, -.64, 1.08), (.62, -.25, .85), 60); bangles(r, -1); bangles(r, 1); r.pose(yaw=-10, roll=5, gaze=(-8, -8), lid=34, lidlow=-24, brow=.04, browbend=.075, mouth=dict(w=.15, curve=.065))
        look(s.cam, (.28-.10*rm(t, 0, D), -5.05+.18*rm(t, 0, D), 1.30), (.02, -2, HZ-.07), 52, (0, -2.45, HZ), 2.6, roll=1.5)
    # ---------------------------------------------------------------- the friend
    def gur(s, t, i, k, E, D, l, tr):
        g, p = s.g, s.g.p
        if k == 's3':
            g.hold(0); g.cuc(0); p.arm(-1, (-.62, -.60, .84), (-.86, -.12, .92), 20); y = rm(t, 0, .3)
            p.pose(lean=-9, yaw=6, pitch=5, roll=-7+4*rm(t, .1, D), gaze=(0, 0), lid=-60, lidlow=-20, brow=.02, browbend=.07, browtilt=-5, mouth=lipm(s.lip(i), dict(w=.13, curve=.04), .25, .12, .07, .16)); look(s.cam, (-.10, -3.75, 2.30), (0, -.1, 2.24), 46, (0, -.7, 2.4), 3.2); return
        C_ = E['cr']; j = sum(bump(t, c, .16) for c in C_); jn = sum(math.exp(-(t-c)*9)*math.sin((t-c)*46) for c in C_ if t >= c); up = 1.; pk = rm(t, E['peek'], E['peek']+.14)*(1-rm(t, E['back'], E['back']+.16)); g.hold(up, .012*jn); g.cuc(pk); q = s.p_ = p
        rch = rm(t, E['peek']-.22, E['peek'])*(1-rm(t, E['back']+.16, E['back']+.40)); c = Vector(p.cuc[0].location); hb = Vector((c.x-.16, c.y-.04, 2.05+c.z-.05)); p.arm(-1, mix((-.62, -.60, .84), tuple(hb), rch), mix((-.86, -.12, .92), (-.92, -.30, 1.42), rch), mix((20,), (170,), rch)[0])
        suck = .5+.5*math.sin(t*9); p.pose(lean=-9, yaw=0, pitch=6, roll=-3, gaze=(-26, -5) if pk > .3 else (0, 0), lid=-60+100*pk, lidlow=-20-22*pk, brow=.015, brow2=.015, browbend=.06, mouth=dict(w=.052, open=.055, curve=0, teeth=0), dz=.008*jn, squash=.012*suck)
        s.g.co.location.z += 0; look(s.cam, (-.10+.004*jn, -3.95, 2.12+.010*jn), (0, -.1, 2.06), 46, (0, -.7, 2.3), 3.2, roll=.5*jn)
    # ---------------------------------------------------------------- the crack
    def crack(s, t, i, k, E, D, l, tr):
        T, p, r = s.t, s.t.p, s.r; h = E.get('hit', -1); base = Vector((0, -.78, RZ+.41)); L2 = s.lip(i, 'lip2')
        if k == 's4':
            T.leg(1, 0); u = 0 if t < h else ov(t, h, .40, 2.4); T.leg(-1, u, (.5*math.sin(t*30)*math.exp(-(t-h)*5)+.75*math.sin((t-h)*24)*rm(t, h+.60, h+.66)*(1-rm(t, h+.98, h+1.08))) if t > h else 0, .1); T.arms('chin' if t < h else 'grip')
            st = math.sin(t*2*math.pi*1.9); w = 1-rm(t, h-.92, h-.80); cr = rm(t, h-.84, h-.66)*(1-rm(t, h-.62, h-.56)); q0 = max(0, min(1, (t-h+.60)/.24)); q1 = max(0, min(1, (t-h+.14)/.14)); up = (1-(1-q0)**2+.05*math.sin(q0*math.pi)+.04*math.sin((t-h)*9)*q0*(1-q1))*(1-q1**2) if t < h else 0; ld = math.exp(-(t-h)*8) if t >= h else 0
            r.root.location = base+Vector((.03*st*w, 0, .035*abs(st)*w-.05*cr+.60*up-.10*ld)); r.root.scale = (.82*(1+.05*cr+.10*ld-.04*up), .82*(1+.05*cr+.10*ld-.04*up), .82*(1-.10*cr-.17*ld+.07*up)); r.root.rotation_euler = (0, R(5*st*w), 0)
            a = up; hz = .92+.95*min(1, a)-.10*ld; hx = .42+.26*min(1, a); [r.arm(sd, (sd*hx, -.55, hz), (sd*.72, -.15, .95+.4*min(1, a)), 120 if a > .5 else 40) for sd in (-1, 1)]; bangles(r, -1); bangles(r, 1)
            r.pose(pitch=10*w, roll=-3*st*w, gaze=(0, -16) if t < h+.15 else (-6, -14), lid=30 if t < h-.3 else 40, lidlow=-24, brow=.03+.05*up, browbend=.075, mouth=dict(w=.155, curve=.065) if up < .3 else dict(w=.12, curve=.02, open=.10, teeth=.3))
            dn = ld*.09
            if t < h: q = rm(t, h-.5, h-.3); p.pose(lean=90, yaw=-6+4*math.sin(t*3), pitch=2, roll=4, gaze=(10, 16) if t < .9 else (0, 2), lid=22+5*l[0], lidlow=-30, brow=0, brow2=.04, browtilt=7, mouth=lipm(s.lip(i), dict(w=.15, curve=.012, skew=.03), .30, .145, .08, .18), dz=.012*l[0]-.012*abs(st)*w)
            else:
                e = t-h; fr = e > .22; gz = (0, 0) if e < .42 else mix((0, 0), (-30, 4), rm(e, .42, .54))
                p.pose(lean=90, yaw=0-8*rm(e, .42, .6), pitch=-7*math.exp(-e*7), roll=3*tr*math.exp(-e*4), gaze=gz, lid=86, lidlow=-76, brow=.10, browtilt=-20, browbend=.07, mouth=lipm(s.lip(i), dict(w=.15, curve=-.02, open=.05, teeth=1, gap=True, wob=.004, wph=i), .32, .34, .12, .22) if e < .55 else dict(w=.15, curve=-.02, open=.05, teeth=1, gap=True, wob=.004, wph=i), flush=min(.8, e*4), dz=-dn+.05*bump(t, h, .22), shake=(.02*tr*math.exp(-e*5), 0), squash=.10*ld)
                p.sweat(tears(e, 3, 6))
            z = rm(t, h+.05, h+.5); sh = math.exp(-(t-h)*9)*math.sin((t-h)*60)*.045 if t >= h else 0
            look(s.cam, (.14-.10*z, -8.0+.75*z, 1.80+.18*up+sh), (-.10*z, -1.2, 1.72+.18*up-.10*z+sh), 50+3*rm(t, 0, h)+4*z, (0, -2.2, 1.6), 3.2, roll=sh*30); return
        # s5: she bends down to him, honey in her voice; what is left of his voice answers
        T.leg(1, 0); a = E['ans']; T.leg(-1, 1, .35*math.sin(t*9), .3); T.arms('grip'); u = ov(t, 0., .34, 1.5); r.root.location = base+Vector((0, .10, -.42*u)); r.root.scale = (.82,)*3; r.arm(-1, (-.36, -.95, 1.02), (-.74, -.40, 1.0), 40); r.arm(1, (.36, -.95, 1.02), (.74, -.40, 1.0), 40); bangles(r, -1); bangles(r, 1)
        r.pose(lean=12+20*u, pitch=-14*u+4, roll=8*u, yaw=-4, gaze=(3, -20), lid=38, lidlow=-26, brow=.05, browbend=.08, browtilt=-12, mouth=lipm(L2, dict(w=.15, curve=.065), .28, .14, .07, .16)); v = rm(t, a-.12, a+.02)
        p.pose(lean=90, yaw=-3, pitch=-3*u, roll=2.5*tr*(.4+.6*v), gaze=(0, 26-26*v), lid=80, lidlow=-70, brow=.09, browtilt=-26, mouth=lipm(s.lip(i), dict(w=.16, curve=.03, open=.055, teeth=1, gap=True, wob=.005, wph=i), 1., .10, .13, .20), flush=.75, dz=.006*tr, shake=(.006*tr, 0)); p.sweat(tears(t+.5, 5, 6)+[(-.24, -.06-.16*rm(t, a, a+.6), .05)])
        z = rm(t, a-.10, a+.12); look(s.cam, mix((.10, -7.1, 1.85), (.06, -6.3, 1.62), z), mix((0, -1.6, 1.66), (0, -2, 1.42), z), 60+5*z, (0, -2.5, HZ), 3.0)
    # ---------------------------------------------------------------- what she made of him
    def wide(s, t, i, k, E, D, l, tr):
        T, p, r, g = s.t, s.t.p, s.r, s.g; [T.leg(sd, 1, .5*math.sin(t*7+sd), .2) for sd in (-1, 1)]; T.arms('knot'); c = E['call']; cl = sum(bump(t, q-.09, .18) for q in E['clap']); tn = rm(t, c-.22, c-.04)
        r.root.location = Vector((0, -.78, RZ+.41)); wd = .30-.22*cl; r.arm(-1, mix((-wd, -.66, 1.14+.05*cl), (-.52, -.42, 1.62), tn), mix((-.70, -.25, .95), (-.86, -.08, 1.12), tn), 70+70*tn); r.arm(1, mix((wd, -.66, 1.12-.05*cl), (.50, -.30, .86), tn), mix((.70, -.25, .95), (.84, .05, 1.0), tn), 70-20*tn); bangles(r, -1); bangles(r, 1)
        r.pose(yaw=-62*tn, pitch=(8)*(1-tn)-10*tn*l[0], roll=0, gaze=(0, -14) if tn < .5 else (-6, 4), lid=36, lidlow=-24, brow=.04+.04*l[0]*tn, browbend=.08, mouth=lipm(s.lip(i), dict(w=.155, curve=.065), .30, .15+.12*tn, .08, .18), dz=.02*l[0]*tn)
        am = rm(t, E['mom'], E['mom']+.12); p.pose(lean=90, pitch=4, roll=2*tr*.5, gaze=mix((0, 0), (-26, 8), am), lid=60+26*am, lidlow=-54-20*am, brow=.05+.05*am, browtilt=-26, mouth=dict(w=.15, curve=-.045, open=.05+.06*am, teeth=1 if am < .5 else .4, gap=am < .5, wob=.005, wph=i), flush=.7); p.sweat(tears(t, 6, 6))
        g.hold(1); g.cuc(0); g.p.arm(-1, (-.62, -.60, .84), (-.86, -.12, .92), 20); g.p.pose(lean=-9, yaw=0, pitch=6, roll=-4, lid=-60, brow=.015, mouth=dict(w=.052, open=.055, teeth=0))
        q = rm(t, 0, D); look(s.cam, (.30, -13.2+.5*q, 2.55), (.28, -.4, 2.02), 71+2*q, (0, -1.4, 1.8), 4.)
    # ---------------------------------------------------------------- her mother
    def savta(s, t, i, k, E, D, l, tr):
        o = s.o; a = rm(t, 0, E['at']); st = math.sin(t*2*math.pi*3.0)*(1-rm(t, E['at']-.15, E['at'])); op = rm(t, .0, .30); s.bd.set(op, t); o.root.location = (-1.95, 2.95-1.30*a, .035*abs(st)); o.root.rotation_euler = (0, R(5*st), 0); s.knuckles(o, t, E['cr'], y=-.78, z=1.20)
        o.pose(yaw=2, pitch=2-2*l[0], roll=4*rm(t, E['at'], D)+14*ov(t, E['nk']-.03, .14, 1.4)-9*rm(t, E['nk']+.22, E['nk']+.40), gaze=(0, 0), lid=58, lidlow=-52, brow=.01+.03*l[0], browbend=.05, browtilt=8, mouth=lipm(s.lip(i), dict(w=.14, curve=.05), .18, .14, .08, .16), dz=.012*l[0]); y = o.root.location.y
        z = rm(t, 0, E['at']+.1); e = rm(t, E['at'], D); look(s.cam, (-1.90, -1.60+.95*z+.18*e, 1.05-.12*z), (-1.95, 1.7, 1.10+.05*z), 50, (-1.95, y-.35, 1.2), 3.)
    # ---------------------------------------------------------------- weak, weak, weak
    def yell(s, t, i, k, E, D, l, tr):
        T, p, r = s.t, s.t.p, s.r; r.root.location = (0, 3, -9); w = 1 if k == 's10' else 0
        if w: o = s.o; v = ov(t, .0, .30, 1.4); o.root.location = (.42, -.50, .40+.56*v); s.knuckles(o, t, [], y=-.78, z=1.2); o.pose(yaw=-14, roll=6+3*math.sin(t*5), pitch=8, gaze=(-10, -14), lid=60, lidlow=-52, brow=.03, browbend=.06, mouth=dict(w=.14, curve=.055))
        [T.leg(sd, 1, (.9*math.sin(t*26+sd) if w else .1), .8 if w else .5, dx=-.03) for sd in (-1, 1)]; T.arms('grip')
        if not w:                                # "mum?!"
            q = ov(t, .06, .16); p.pose(lean=90, yaw=-10*q, pitch=-4*q, gaze=(-28*q, 6*q), lid=70+18*q, lidlow=-62-16*q, brow=.06+.05*q, browtilt=-24, mouth=dict(w=.13, curve=-.04, open=.03+.05*q, teeth=.5), flush=.6); p.sweat(tears(t+.3, 6, 6))
        else: p.pose(lean=90, yaw=7*math.sin(t*17), pitch=-4, roll=4*tr, gaze=(-14, 5), lid=86, lidlow=-76, brow=.105, browtilt=-28, mouth=lipm(s.lip(i), dict(w=.17, curve=-.045, open=.08, teeth=.5), .30, .34, .10, .22), flush=.85, dz=.03*l[0], shake=(.012*tr, 0), squash=-.05*l[0]); p.sweat(tears(t+.8, 9, 12, .32))
        look(s.cam, (.06, -5.55+.22*rm(t, 0, D), 1.36), (0, -2, HZ-.07), 50, (0, -2.45, HZ), 3.0, roll=2.*math.sin(i*1.9) if w else 0)
    # ---------------------------------------------------------------- he picks the pace
    def end(s, t, i, k, E, D, l, tr):
        T, p, r, o = s.t, s.t.p, s.r, s.o; a = E['tap']; bpy.context.view_layer.update(); M = s.ph.matrix_world; tgt = M @ Vector((.20, -.10, E.get('row', -.06))); u = rm(t, a-.42, a-.05)*(1-rm(t, a+.22, a+.60)); pr = bump(t, a-.06, .16)
        T.leg(-1, 1, .5*math.sin(t*(5 if t > a else 3)), .1); T.leg(1, 1, .3*math.sin(t*3+1), .1); T.arms('grip'); g0 = Vector((T.x+.50, -2.30, .80)); g1 = Vector(tgt)+Vector((-.13, -.20+.08*pr, -.13)); mid = Vector((T.x+.45, -3.05, .92)); h = Vector(bez(tuple(g0), tuple(mid), tuple(g1), u)); el = Vector(mix((T.x+.92, -1.72, .86), (T.x+.44, -2.98, .82), u)); p.arm(1, (h.x-T.x, h.z-RZ, -h.y), (el.x-T.x, el.z-RZ, -el.y), 60); s.eb = getattr(s, 'eb', None) or sphere('elb', .122, (0, 0, 0), printed(*p.P['print'])); s.eb.location = Vector((T.x+p.shw, -1.3, RZ)).lerp(el, .94); hd = p.arms[1][2]; hd.rotation_euler = (R(60*(1-u)+165*u), 0, 0)
        rf = rm(t, a+.10, a+.55); ey = rm(t, E['cr2'][0]+.02, E['cr2'][0]+.10); n = (24, -8) if t < a+.35 else mix((2, 0), (-16, 12), ey); p.pose(lean=90, yaw=20-14*rf, pitch=6-3*rf, roll=5-9*rf, gaze=n, lid=62-34*rf+56*ey, lidlow=-54+26*rf-46*ey, brow=.05-.02*rf, browbend=.06, browtilt=-22+12*rf, mouth=dict(w=.12+.03*rf, curve=-.03+.085*rf-.085*ey, open=.0), flush=.45*(1-rf)+.1); p.sweat(tears(.6, 3, 6) if rf < .4 else [])
        j = int((t-a)*15+.01); SCR['tx'].image = SCR['im']['n' if t < a-.02 else 'p' if j < 2 else 't%d' % min(4, j-1)]
        b = math.sin(t*2.4); r.arm(-1, (-.36, -.62, .92), (-.70, -.2, .9), 40); r.arm(1, (.36, -.62, .92), (.70, -.2, .9), 40); bangles(r, -1); bangles(r, 1); r.pose(yaw=8, roll=4+2*b, gaze=(14, -14) if t < a+.3 else (2, 0), lid=36, lidlow=-24, brow=.04, browbend=.08, mouth=dict(w=.155, curve=.068))
        s.knuckles(o, t, E['cr2'], y=-.78, z=1.16); o.pose(yaw=2, roll=-4-2*b, gaze=(8, -16) if t < a+.45 else (0, 0), lid=54, lidlow=-48, brow=.0, browtilt=8+8*rf, mouth=dict(w=.12, curve=-.03*rf*(1-rm(t, E['cr2'][0]-.2, E['cr2'][0]))+.03*(1-rf)+.05*rm(t, E['cr2'][0]-.2, E['cr2'][0])))
        look(s.cam, (.08, -9.85+.50*(t/D), 2.20), (.10, -1.4, 2.42), 58, (0, -2.6, 1.4), 4.0); bpy.context.view_layer.update()
        s.quad = [[(v := wc(s.sc, s.cam, s.ph.matrix_world @ Vector(q))).x, 1-v.y] for q in SCR['q']]
        # what covers the glass: the foot
        s.footbox = None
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
        if i >= n: continue
        p = f'{out}/{shot}_{i:03d}.png'
        if os.path.exists(p): continue
        X.set(i/15, i); C.render_png(X.sc, p+'.tmp.png', X.sc.view_settings.exposure); os.replace(p+'.tmp.png', p)
        if X.quad: json.dump(dict(q=X.quad, f=X.footbox), open(p.replace('.png', '.json'), 'w'))
if __name__ == '__main__': go()
