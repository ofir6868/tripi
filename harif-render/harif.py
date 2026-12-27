"""Shots of "חריף או לא חריף?". python3 harif.py CUT.json SHOT OUT W H SPP [all|i,i,..] [k/n]   (15 fps poses, mouth from the voice)"""
import sys, os, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); os.makedirs('/tmp/a', exist_ok=True)
from stall import *
import chazak as Z
from chazak import sm, rm, ov, mix, bump, bez, lipm, tears, handset, SCR, wc
import people
def gur_beach(loc, yaw=0):
    """the friend without the towel: bucket hat, sunglasses"""
    p = gur(loc, yaw)
    for o in list(p.head.children):
        if o.name.split('.')[0] in ('tur', 'turt', 'turk', 'cuc'):
            for c in list(o.children): bpy.data.objects.remove(c)
            bpy.data.objects.remove(o)
    H = p.H; hm = clay('#ffd23f', .85, .35, 0, 0, 8); a = np.linspace(0, 6.283, 40)[:-1]
    prof = [(.70, .20), (.60, .30), (.505, .37), (.49, .52), (.45, .64), (.30, .70), (.05, .715)]; v = []; f = []; n = 44
    P = smooth_prof(prof, 5)
    for r, z in P:
        for i in range(n): t = 6.283*i/n; v.append((r*math.cos(t), r*1.10*math.sin(t)+.02, z-.05*(r > .5)*abs(math.cos(t))*(r-.5)*4))
    for j in range(len(P)-1):
        for i in range(n): f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    o = mesh('hat', v, f, hm, p.head); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .035; md.offset = 1; tube('hb', [(.512*math.cos(t), .563*math.sin(t)+.02, .40) for t in a], .030, clay('#e2643f', .8, .2), p.head, closed=True)
    hr = clay('#c8602a', .85, .5, 0, 0, 9); r = random.Random(4)
    for k in range(26): t = R(-20+220*k/25); sphere('tft', r.uniform(.06, .085), (H.a*1.0*math.cos(t), H.d*.98*math.sin(t)+.04, .17+r.uniform(-.05, .05)), hr, p.head, seg=12, ring=8)
    g = empty('sun', (0, 0, 0), p.head); bl = clay('#101828', .05, 0, 1., 0); fr = clay('#2fb0a8', .3, 0, .6, 0)
    for sx in (-1, 1): sphere('ln', 1, (sx*.185, -.635, .085), bl, g, (.158, .040, .128), (0, 0, R(sx*9))); tube('lf', [(sx*.185+.165*math.cos(t), -.635+.022*math.cos(t)*sx, .085+.135*math.sin(t)) for t in a], .024, fr, g, closed=True); tube('tm', [(sx*.345, -.61, .10), (sx*.47, -.30, .10), (sx*.485, 0, .05)], .018, fr, g)
    tube('br', [(-.04, -.655, .10), (0, -.665, .12), (.04, -.655, .10)], .020, fr, g); p.sun = g; p.cuc = []; return p
class Lounge2:
    def __init__(s, loc, yaw):
        people.gur, keep = gur_beach, people.gur; Z.gur = gur_beach; L = Z.Lounge.__new__(Z.Lounge); L.p = None
        s.p = p = gur_beach(loc, yaw); sit(p, '#f0bd9a'); r = p.root; wd = clay('#8d5a34', .5, .3, .2); cs = clay('#fff1d0', .9, .35, 0, 0, 6); tl = clay('#ff8a5c', .9, .35, 0, 0, 6)
        for o in list(p.body.children):
            if o.name.startswith('thigh'): o.data.materials.clear(); o.data.materials.append(printed(*p.P['print']))
        b = empty('bk', (0, .10, .30), r); b.rotation_euler = (R(-17), 0, 0); box('cb', (1.25, .22, 2.35), (0, .55, 1.05), cs, b, .10); box('cw', (1.42, .12, 2.55), (0, .70, 1.05), wd, b, .05); box('cs', (1.25, 1.2, .22), (0, -.10, .16), cs, r, .09); box('cf', (1.42, 1.3, .12), (0, -.10, .02), wd, r, .04)
        for sx in (-1, 1): box('ar', (.13, 1.1, .09), (sx*.70, -.12, .74), wd, r, .035); box('ap', (.10, .10, .75), (sx*.70, -.62, .38), wd, r, .02)
        s.co = coconut(p.body); s.co.rotation_euler = (0, 0, R(180)); s.st = empty('strw', (0, 0, 0), p.body); s.st.rotation_euler = (0, 0, R(180))
        for o in list(s.co.children):
            if o.name.startswith('straw'): o.parent = s.st
    def hold(s, up=1., jolt=0., gone=0.):
        """gone: 0..1, the coconut leaves to his right (screen left) and the straw stays between his lips"""
        c = mix((.40, -.78, .95), (-.03, -.74, 1.215), up); s.st.location = (c[0], c[1], c[2]+jolt); g = gone; s.co.location = (c[0]-2.6*g, c[1]-.35*g, c[2]+jolt-.02-.10*math.sin(math.pi*min(1, g))); s.p.arm(1, (c[0]+.20, c[1]+.02, c[2]-.02+jolt), (.72, -.20, .92), 30)
    def glasses(s, u=0.): g = s.p.sun; g.location = (0, -.03*u, .235*u); g.rotation_euler = (R(-6*u), 0, 0)
class Reel:
    def __init__(s, S, w, h, spp):
        s.S = S; s.k = S['name']; s.kind = K = S['kind']; s.sc = init(w, h, spp); s.cam = C.add_camera(s.sc, (0, -12, 3), (90, 0, 0)); s.sc.frame_set(1); s.sc.cycles.max_bounces = 4; s.sc.view_settings.exposure = .05; build(s.sc, random.Random(5)); s.quad = None; s.t = s.r = s.g = s.o = None
        TK = ('guy', 'taste', 'ask', 'wide', 'freeze', 'yell', 'end'); X = s.X = {'end': -.44, 'taste': -.10, 'ask': -.22}.get(K, 0.)
        if K in TK:
            s.ct = counter(); s.t = tomer((X, 0, .02)); heatable(s.t); heat(s.t, 0); s.st = Steam(s.t); hide(s.t, 'leg', 'shoe'); basket(s.ct, 1.28, .05); condiments(s.ct, -1.28)
            if K in ('guy', 'taste', 'ask', 'wide', 'freeze', 'yell'): s.b = bowl(None, (X+.02, -1.02, TOP), 1.12)
            if K == 'end': s.b = bowl(None, (X-.02, -1.04, TOP), 1.10, kind='rice')
            s.sp = spoon()
        if K not in ('gur', 'wide'): garland(-2.0, 2.0, 2.3, 4.55, 15, 3)
        if K in ('wide', 'savta'): wall(s.sc, -1.62 if K == 'wide' else -1.95)
        if K == 'rosa': s.r = rosa((0, -.7, 0), 3); lights(0, -.7); s.c1 = bunch(None, 3, .50, .058); s.b = bowl(None, (0, 0, 0), .62, kind='rice'); s.pt = pot((1.35, 1.6, .55), 1.1)
        if K == 'guy': s.r = rosa((.98, .95, .42), -8); lights(0, -.4)
        if K in ('taste', 'ask'): s.r = rosa((.86, .42, .50), 0); lights(.2, -.3)
        if K in ('yell', 'freeze'): lights(0, -.3)
        if K == 'yell': s.o = rosa((.62, .30, .62), 0, True); s.gc = cauldron(s.o.body)
        if K == 'gur':
            s.g = Lounge2((0, 0, .45), 0); lights(0, -.4)
            if s.k == 's6': pr = printed(ele('eleT', '#1f8f8a', '#fff1d0', '#ffb02e'), .62, (0, .1)); sk = clay('#d9975f', .5, .22, sss=.2); s.tw = (tube('tsl', [(0, 0, 0)]*3, .15, pr), tube('tfo', [(0, 0, 0)]*3, .095, sk), empty('thd')); sphere('tp', 1, (0, 0, 0), sk, s.tw[2], (.13, .10, .12)); [tube('tfi', [(.06, -.05, (i-1.5)*.055), (.15, -.11, (i-1.5)*.06), (.24, -.08, (i-1.5)*.055)], .036, sk, s.tw[2]) for i in range(4)]
        if K == 'wide': s.r = rosa((.92, .30, .50), 0); s.g = Lounge2((1.92, 1.05, .45), -18); s.co = coconut(s.t.body); [bpy.data.objects.remove(o) for o in list(s.co.children) if o.name.startswith('straw')]; lights(.3, -.4); s.sg = fsign((-.42, 2.0, 3.98), .92); [setattr(o_, 'hide_render', True) for o_ in bpy.data.objects if (o_.name.split('.')[0] == 'lan' and o_.location.x < 1) or o_.name.split('.')[0] == 'lr' or o_.name.split('.')[0] == 'lw']
        if K == 'savta': s.o = rosa((-1.95, 3.0, 0), 0, True); s.gc = cauldron(s.o.body); s.bd = Beads(-1.95, 2.26, 2.93, 1.30, 2.72); lights(-1.95, 1.6); LIGHTS['sun'][0].energy = 260; area('in', (-1.95, 3.3, 2.4), (-1.95, 2.6, 1.0), 60, .6, (1, .80, .55)); area('low', (-2.3, .5, .25), (-1.95, 1.7, 1.2), 26, .5, (1, .62, .35))
        if K == 'end': s.r = rosa((-1.12, .30, .66), 14); s.o = rosa((.62, .55, 1.80), -10, True); s.ch = chili(None, .40, .052); s.ph = handset((.66, -1.95, 1.56), (-7, 0, -8), .94); lights(0, -.6)
    def lip(s, i, key='lip'): L = s.S.get(key) or []; return L[i] if 0 <= i < len(L) else None
    def set(s, t, i): E = s.S.get('ev', {}); D = s.S['dur']; l = s.lip(i) or (0, .5); tr = math.sin(i*2.1)*.5+math.sin(i*5.3)*.5; boil(i//2); getattr(s, s.kind)(t, i, s.k, E, D, l, tr)
    def put_spoon(s, loc, rot): s.sp.location = loc; s.sp.rotation_euler = [R(a) for a in rot]
    def rest(s, k='table'):
        """hands on the counter, spoon lying by the bowl"""
        p = s.t; x = s.X
        for sd in (-1, 1): p.arm(sd, (sd*.56, -.86, TOP+.10), (sd*.88, -.30, 1.02), 60)
        s.put_spoon((x+.62, -1.22, TOP+.03), (0, 0, 200))
    # ---------------------------------------------------------------- the question: a chili in one hand, plain rice in the other
    def rosa(s, t, i, k, E, D, l, tr):
        r = s.r; a = E['alt']; u = rm(t, a-.10, a+.08); up = lambda q: .10*q
        hc = (-.40, -.62, 1.24+.14*(1-u)-.06*u); hr = (.36, -.64, 1.14+.15*u); r.arm(-1, hc, (-.72, -.26, .92), 150); r.arm(1, hr, (.74, -.24, .84), 60); bangles(r, -1); bangles(r, 1); s.c1.parent = r.body; s.c1.location = (hc[0]-.01, hc[1]-.11, hc[2]+.02); s.c1.rotation_euler = (R(-6), R(10+8*math.sin(t*7)*(1-u)), R(0)); s.c1.rotation_euler = (R(4), R(180+8*math.sin(t*7)*(1-u)), 0); s.b.parent = r.body; s.b.location = (hr[0], hr[1]-.16, hr[2]+.05)
        tl = rm(t, .1, D); r.pose(yaw=-7+13*u, pitch=3-2*l[0], roll=-5+10*u, gaze=(0, 0), lid=62, lidlow=-26, brow=.03+.03*l[0]+.03*bump(t, .1, .3), browbend=.075, browtilt=-7, mouth=lipm(s.lip(i), dict(w=.155, curve=.065), .30, .155, .08, .17), dz=.012*l[0], flush=.12)
        d = 3.30-.24*tl; look(s.cam, (.04, -.7-d, 1.88), (.0, -.7, 1.79), 52, (0, -1.15, 1.6), 3.4, roll=-1.5)
    # ---------------------------------------------------------------- him, sure of himself
    def guy(s, t, i, k, E, D, l, tr):
        p, r = s.t, s.r; b = E['b']; n = rm(t, b-.1, b+.1); s.rest(); p.arm(1, (.42, -.84, TOP+.22+.03*n), (.86, -.34, TOP+.10), 80); p.arm(-1, (-.20, -.88, TOP+.12), (-.84, -.34, 1.02), 70); s.put_spoon((.50, -1.02, TOP+.34), (-70, 20, 0))
        p.pose(yaw=9-13*n, pitch=1+3*n-2*l[0], roll=-4+7*n, gaze=(6, 0) if t < b-.05 else (-3, 0), lid=27+6*l[0], lidlow=-33, brow=.0, brow2=.045+.03*n, browtilt=7, browbend=.045, mouth=lipm(s.lip(i), dict(w=.15, curve=.034, skew=.045), .30, .155, .08, .185), dz=.012*l[0], breathe=.03*n)
        r.arm(-1, (-.26, -.66, 1.02), (-.70, -.25, .85), 60); r.arm(1, (.26, -.66, 1.02), (.70, -.25, .85), 60); bangles(r, -1); bangles(r, 1); r.pose(yaw=-14, roll=5, gaze=(-8, -4), lid=62, lidlow=-24, brow=.04, browbend=.075, mouth=dict(w=.15, curve=.065))
        look(s.cam, (.22-.10*rm(t, 0, D), -4.55+.18*rm(t, 0, D), 2.26), (.06, 0, 2.14), 50, (0, -.55, 2.0), 2.8, roll=1.5)
    # ---------------------------------------------------------------- the friend
    def gur(s, t, i, k, E, D, l, tr):
        g, p = s.g, s.g.p
        if k == 's3':
            g.hold(0); g.glasses(0); p.arm(-1, (-.62, -.60, .84), (-.86, -.12, .92), 20)
            p.pose(lean=-9, yaw=6, pitch=5, roll=-7+4*rm(t, .1, D), gaze=(0, 0), lid=20, lidlow=-20, brow=.03, browbend=.07, browtilt=-5, mouth=lipm(s.lip(i), dict(w=.13, curve=.04), .25, .12, .07, .16)); look(s.cam, (-.10, -3.95, 2.52), (0, -.1, 2.46), 46, (0, -.7, 2.4), 3.2); return
        # s6: a teal arm comes in and takes the coconut; the straw stays
        gr = E['grab']; go = rm(t, gr+.04, gr+.30)**1.4; jn = math.exp(-max(0, t-gr)*7)*math.sin((t-gr)*40) if t >= gr else 0; pk = rm(t, E['peek'], E['peek']+.16); g.hold(1., 0, go); g.glasses(pk)
        if go > 0: g.p.arm(1, (.17+.0*go, -.72, 1.195+.02*jn), (.72, -.20, .92), 30)
        cw = Vector(s.g.p.root.matrix_world.translation) if 0 else Vector((0, 0, .45)); a0 = rm(t, gr-.26, gr); hx = -2.4+2.02*a0-2.6*go; hz = 1.62+.10*(1-a0); s.tw[2].location = (hx+.0, -.98, hz); s.tw[2].rotation_euler = (0, R(4), 0)
        set_tube(s.tw[1], [(hx-1.0, -.90, hz-.16), (hx-.5, -.94, hz-.06), (hx-.05, -.98, hz)]); set_tube(s.tw[0], [(hx-2.4, -.8, hz-.5), (hx-1.4, -.86, hz-.24), (hx-.72, -.92, hz-.10)], radii=[1.1, 1.1, 1.15])
        p.arm(-1, (-.62, -.60, .84), (-.86, -.12, .92), 20); gz = (0, 0) if t < gr+.30 else mix((0, 0), (-4, -30), rm(t, E['peek']+.10, E['peek']+.22))
        p.pose(lean=-9, yaw=-5*go*(1-pk)+2*pk, pitch=6+4*pk, roll=-3, gaze=gz, lid=62, lidlow=-42, brow=.015+.10*pk, brow2=.015+.13*pk, browbend=.06, mouth=dict(w=.052, open=.055, curve=0, teeth=0), dz=.010*jn, squash=.010*(.5+.5*math.sin(t*9))*(1-go)); look(s.cam, (-.10, -4.10, 2.08), (-.05, -.1, 2.02), 46, (0, -.7, 2.3), 3.2, roll=.5*jn)
    # ---------------------------------------------------------------- he tastes it
    def taste(s, t, i, k, E, D, l, tr):
        p, r = s.t, s.r; h = E['hit']; e = t-h; q = 1-rm(t, .16, .42); x = s.X
        hb = mix((.52, -.92, TOP+.12), (.10, -1.00, 1.66), q); p.arm(1, hb, mix((.90, -.32, 1.0), (.74, -.62, 1.20), q), 60+40*q)
        s.put_spoon((x+hb[0]+(-.06 if q > .5 else 0), hb[1]-.12+.06*q, hb[2]+.10+.03*q), mix((0, 0, 200), (0, 20, 215), q)) if q > .02 else s.put_spoon((x+.62, -1.22, TOP+.03), (0, 0, 200))
        p.arm(-1, (-.56, -.86, TOP+.10), (-.88, -.30, 1.02), 60)
        if e < 0:
            ht = .04+.40*rm(t, E['warm'], h)**1.5; heat(p, ht); ch = .5+.5*math.sin(t*20) if t < E['say'] else 0; s.st.set(t, 1e9)
            p.pose(yaw=-7+5*math.sin(t*2.6), pitch=2, roll=4-6*rm(t, E['say'], h), gaze=(10, 6) if t < E['b'] else (0, 0), lid=22+5*l[0]+16*rm(t, h-.18, h), lidlow=-30, brow=0, brow2=.045, browtilt=7, mouth=lipm(s.lip(i), dict(w=.13+.02*ch, curve=.02, skew=.03), .30, .145, .08, .18), dz=.012*l[0]-.006*ch)
        else:
            heat(p, min(1.02, .44+.60*rm(e, 0, .22))); s.st.set(t, h+.03, size=.17, reach=1.0, right=.35); j = math.exp(-e*5)
            [p.arm(sd, (sd*(.60+.02*tr), -.90, TOP+.12), (sd*.90, -.36, 1.12+.05*j), 60) for sd in (-1, 1)]; s.put_spoon((x+.62, -1.22, TOP+.03), (0, 0, 200))
            p.pose(yaw=0, pitch=-8*j, roll=3*tr*j, gaze=(0, 0), lid=88, lidlow=-78, brow=.11, browtilt=-22, browbend=.07, mouth=lipm(s.lip(i), dict(w=.15, curve=-.02, open=.05, teeth=1, gap=True, wob=.004, wph=i), .32, .34, .12, .22) if e < .55 else dict(w=.15, curve=-.02, open=.05, teeth=1, gap=True, wob=.004, wph=i), dz=.10*bump(t, h, .24), shake=(.022*tr*(.35+j), 0), squash=-.10*bump(t, h, .2)+.05*bump(t, h+.18, .2)); p.sweat(tears(e, 5, 6, .30))
        u = rm(e, .30, .55) if e > 0 else 0; r.arm(-1, (-.24, -.66, 1.06), (-.70, -.25, .88), 60); r.arm(1, (.24, -.66, 1.06), (.70, -.25, .88), 60); bangles(r, -1); bangles(r, 1); r.pose(yaw=-22, pitch=3, roll=6+3*math.sin(t*2), gaze=(-10, 0), lid=62+10*u, lidlow=-24, brow=.04+.03*u, browbend=.08, mouth=dict(w=.15, curve=.066))
        z = rm(t, h-.02, h+.35); sh = math.exp(-e*9)*math.sin(e*60)*.05 if e >= 0 else 0; look(s.cam, (.30-.16*z, -6.05+.75*z-.25*rm(t, 0, h), 2.14+sh), (.26-.22*z, 0, 1.98+.06*z+sh), 50+2*rm(t, 0, h), (0, -.55, 2.0), 3.4, roll=sh*24)
    # ---------------------------------------------------------------- "spicy?"  "no way!"
    def ask(s, t, i, k, E, D, l, tr):
        p, r = s.t, s.r; a = E['ans']; L2 = s.lip(i, 'lip2'); heat(p, 1.02); s.st.set(t+5, 0, rate=1, reach=.55+.35*l[0], size=.11+.07*min(1, l[0]*1.5), right=.3); [p.arm(sd, (sd*.60, -.90, TOP+.12), (sd*.90, -.36, 1.08), 60) for sd in (-1, 1)]; s.put_spoon((s.X+.62, -1.22, TOP+.03), (0, 0, 200)); u = ov(t, 0., .34, 1.5); v = rm(t, a-.10, a+.02)
        r.root.location = (.86-.10*u, .42-.22*u, .50+.03*u); r.arm(-1, (-.30, -.80, 1.14), (-.72, -.32, .96), 60); r.arm(1, (.22, -.72, 1.10), (.70, -.28, .92), 60); bangles(r, -1); bangles(r, 1); r.pose(lean=5*u, yaw=-34*u, pitch=2, roll=9*u, gaze=(-12, 2), lid=62, lidlow=-28, brow=.06, browbend=.09, browtilt=-14, mouth=lipm(L2, dict(w=.15, curve=.066), .28, .15, .07, .16), dz=.01*(L2 or (0,))[0])
        p.pose(yaw=-3+9*(1-v), pitch=-2, roll=2.5*tr*(.4+.6*v), gaze=(20*(1-v), 2), lid=82, lidlow=-72, brow=.10, browtilt=-26, mouth=lipm(s.lip(i), dict(w=.16, curve=.03, open=.055, teeth=1, gap=True, wob=.005, wph=i), 1., .10, .13, .20), dz=.006*tr, shake=(.008*tr, 0)); p.sweat(tears(t+.5, 7, 6, .30))
        z = rm(t, a-.10, a+.12); look(s.cam, mix((.22, -6.0, 2.22), (.02, -5.0, 2.22), z), mix((.24, 0, 2.06), (-.06, 0, 2.10), z), 51+1*z, (0, -.55, 2.0), 3.2)
    # ---------------------------------------------------------------- what the curry made of him
    def wide(s, t, i, k, E, D, l, tr):
        p, r, g = s.t, s.r, s.g; c = E['call']; dr = 1-rm(t, E['down'], E['down']+.16); heat(p, 1.02-.10*dr); s.st.set(t+5, 0, reach=.6+.2*(1-dr), size=.13, right=.35); am = rm(t, E['mom'], E['mom']+.14)
        hc = mix((-.42, -1.02, TOP+.30), (-.05, -.88, 2.50), dr); p.arm(-1, (hc[0]-.22, hc[1], hc[2]), mix((-.90, -.34, 1.06), (-.86, -.46, 1.62), dr), 90); p.arm(1, mix((.56, -.90, TOP+.12), (.22, -.88, 2.48), dr), mix((.90, -.34, 1.06), (.86, -.46, 1.60), dr), 90); s.co.location = (hc[0], hc[1]-.02, hc[2]); s.co.rotation_euler = (R(-20*dr), R(150*dr), 0); s.co.scale = (.9,)*3; s.put_spoon((s.X+.62, -1.22, TOP+.03), (0, 0, 200))
        p.pose(pitch=-26*dr, roll=2*tr*.5, gaze=mix((0, 0), (26, 4), am), lid=62+26*am-30*dr, lidlow=-54-20*am+20*dr, brow=.06+.05*am, browtilt=-26, mouth=dict(w=.12, curve=.0, open=.13, teeth=.2) if dr > .5 else dict(w=.15, curve=-.045, open=.05+.07*am, teeth=1 if am < .5 else .4, gap=am < .5, wob=.005, wph=i)); p.sweat(tears(t, 6, 6, .3))
        cl = sum(bump(t, q-.09, .18) for q in E['clap']); tn = rm(t, c-.22, c-.04); wd = .30-.22*cl; r.arm(-1, mix((-wd, -.66, 1.14+.05*cl), (-.52, -.42, 1.62), tn), mix((-.70, -.25, .95), (-.86, -.08, 1.12), tn), 70+70*tn); r.arm(1, mix((wd, -.66, 1.12-.05*cl), (.50, -.30, .86), tn), mix((.70, -.25, .95), (.84, .05, 1.0), tn), 70-20*tn); bangles(r, -1); bangles(r, 1)
        r.pose(yaw=-20-46*tn, pitch=6*(1-tn)-10*tn*l[0], gaze=(-10, -4) if tn < .5 else (-6, 4), lid=62, lidlow=-24, brow=.04+.04*l[0]*tn, browbend=.08, mouth=lipm(s.lip(i), dict(w=.155, curve=.065), .30, .15+.12*tn, .08, .18), dz=.02*l[0]*tn)
        g.hold(1, 0, 0); g.co.location = (0, 0, -30); g.glasses(1); g.p.arm(1, (.17, -.72, 1.19), (.72, -.20, .92), 30); g.p.arm(-1, (-.62, -.60, .84), (-.86, -.12, .92), 20); g.p.pose(lean=-9, yaw=-20, pitch=6, roll=-4, gaze=(-16, 0), lid=60, lidlow=-40, brow=.08, mouth=dict(w=.052, open=.055, teeth=0))
        q = rm(t, 0, D); look(s.cam, (.40, -11.2+.35*q, 2.55), (.42, -.2, 2.22), 70+2*q, (0, -.4, 2.0), 4.)
    # ---------------------------------------------------------------- her mother, and what she carries
    def carry(s, o, t):
        b = .02*math.sin(t*2*math.pi*3); o.arm(-1, (-.84, -.86, .80+b), (-.80, -.30, .86), 80); o.arm(1, (.84, -.86, .80+b), (.80, -.30, .86), 80); bangles(o, -1); bangles(o, 1); s.gc[0].location = (0, -.98, .32+b); simmer(s.gc, t)
    def savta(s, t, i, k, E, D, l, tr):
        o = s.o; a = rm(t, 0, E['at']); st = math.sin(t*2*math.pi*3.0)*(1-rm(t, E['at']-.15, E['at'])); op = rm(t, .0, .30); s.bd.set(op, t); o.root.location = (-1.95, 2.95-1.30*a, .035*abs(st)); o.root.rotation_euler = (0, R(5*st), 0); s.carry(o, t)
        o.pose(yaw=2, pitch=2-2*l[0], roll=4*rm(t, E['at'], D)-8*rm(t, E['nk'], E['nk']+.25), gaze=(0, 0), lid=58, lidlow=-52, brow=.01+.03*l[0]+.04*bump(t, E['nk'], .4), browbend=.05, browtilt=8, mouth=lipm(s.lip(i), dict(w=.14, curve=.05), .18, .14, .08, .16), dz=.012*l[0]); y = o.root.location.y
        z = rm(t, 0, E['at']+.1); e = rm(t, E['at'], D); look(s.cam, (-1.90, -2.15+.75*z+.18*e, 1.20-.02*z), (-1.95, 1.7, 1.10-.02*z), 50, (-1.95, y-.35, 1.2), 3.)
    def freeze(s, t, i, k, E, D, l, tr):
        p = s.t; heat(p, .92); s.st.set(t+5, 0, reach=.5, size=.10); s.rest(); q = ov(t, .06, .16); p.pose(yaw=12*q, pitch=-2*q, gaze=(26*q, 4*q), lid=70+18*q, lidlow=-62-16*q, brow=.06+.05*q, browtilt=-24, mouth=dict(w=.13, curve=-.04, open=.03+.05*q, teeth=.5)); p.sweat(tears(t+.3, 6, 6)); look(s.cam, (.06, -4.35+.2*rm(t, 0, D), 2.15), (0, 0, 2.05), 50, (0, -.55, 2.0), 3.)
    def yell(s, t, i, k, E, D, l, tr):
        p, o = s.t, s.o; heat(p, 1.02); s.st.set(t+5, 0, reach=.95, size=.17, right=.4); v = ov(t, .0, .30, 1.4); o.root.location = (.80, .10, .72*v-.3*(1-v)); s.carry(o, t); o.pose(yaw=-14, roll=6+3*math.sin(t*5), pitch=4, gaze=(-10, -2), lid=60, lidlow=-52, brow=.03, browbend=.06, mouth=dict(w=.14, curve=.055))
        w = math.sin(t*19); p.arm(-1, (-.62-.06*w, -.78, 1.66+.10*w), (-.92, -.30, 1.10), 150); p.arm(1, (.56+.06*w, -.86, 1.42-.10*w), (.90, -.30, 1.04), 150); s.put_spoon((.62, -1.22, TOP+.03), (0, 0, 200))
        p.pose(yaw=-6+9*math.sin(t*17), pitch=-4, roll=4*tr-5, gaze=(14, 3), lid=86, lidlow=-76, brow=.105, browtilt=-28, mouth=lipm(s.lip(i), dict(w=.17, curve=-.045, open=.08, teeth=.5), .30, .34, .10, .22), dz=.03*l[0], shake=(.012*tr-.05, 0), squash=-.05*l[0]); p.sweat(tears(t+.8, 9, 12, .32)); look(s.cam, (.16, -4.95+.2*rm(t, 0, D), 2.20), (.10, 0, 2.07), 50, (0, -.55, 2.0), 3.2, roll=2.*math.sin(i*1.9))
    # ---------------------------------------------------------------- he picks how spicy
    def end(s, t, i, k, E, D, l, tr):
        p, r, o = s.t, s.r, s.o; a = E['tap']; bpy.context.view_layer.update(); tgt = s.ph.matrix_world @ Vector((.0, -.10, E.get('row', -.06))); u = rm(t, a-.42, a-.05)*(1-rm(t, a+.22, a+.60)); pr = bump(t, a-.06, .16); X = s.X; c = E['drop']; rf = rm(t, a+.10, a+.75); ey = rm(t, c+.10, c+.20)
        g0 = Vector((.56, -.86, TOP+.10)); g1 = Vector(tgt)-Vector((X, 0, .02))+Vector((-.10, -.16+.08*pr, -.13)); h = Vector(bez(tuple(g0), (.70, -1.6, 1.25), tuple(g1), u)); p.arm(1, tuple(h), mix((.88, -.30, 1.02), (.86, -.95, 1.02), u), 60*(1-u)+165*u); p.arm(-1, (-.56, -.86, TOP+.10), (-.88, -.30, 1.02), 60); s.put_spoon((X-.50, -1.34, TOP+.03), (0, 0, 120))
        heat(p, 1.02*(1-rf)); s.st.set(t+5, 0, reach=.75, size=.14, off=5+a+.05, right=.5); n = (24, -4) if t < a+.35 else mix((2, 0), (6, -34), ey)
        p.pose(yaw=20-15*rf, pitch=3-3*rf+5*ey, roll=4-7*rf, gaze=n, lid=66-36*rf+58*ey, lidlow=-56+28*rf-46*ey, brow=.05-.02*rf+.04*ey, browbend=.06, browtilt=-22+14*rf-12*ey, mouth=dict(w=.12+.03*rf-.03*ey, curve=-.03+.09*rf-.10*ey, open=.0)); p.sweat(tears(.6, 3, 6) if rf < .4 else [])
        j = int((t-a)*15+.01); SCR['tx'].image = SCR['im']['n' if t < a-.02 else 'p' if j < 2 else 't%d' % min(4, j-1)]; b = math.sin(t*2.4); r.arm(-1, (-.36, -.62, 1.02), (-.70, -.2, .9), 40); r.arm(1, (.30, -.62, 1.02), (.70, -.2, .9), 40); bangles(r, -1); bangles(r, 1); r.pose(yaw=10, roll=4+2*b, gaze=(14, -6) if t < a+.3 else (2, 0), lid=62, lidlow=-24, brow=.04, browbend=.08, mouth=dict(w=.155, curve=.068))
        # granny reaches over and lets one more chili fall on the plain rice
        w = rm(t, c-.45, c-.08)*(1-rm(t, c+.18, c+.50)); hd = mix((.30, -.62, 1.02), (.62, -1.36, 1.46), w); r.arm(1, hd, mix((.70, -.2, .9), (.86, -.66, 1.22), w), 60); bangles(r, 1); f = max(0, t-c); bpy.context.view_layer.update(); W0 = r.body.matrix_world @ Vector(hd); zz = W0.z-.10-4.9*f*f; zb = TOP+.60; dn = zz <= zb and t > c
        if w < .05 and t < c: s.ch.location = (0, 0, -20)
        elif dn: s.ch.location = (X+.17, -1.17, zb); s.ch.rotation_euler = (R(82), 0, R(78))
        else: s.ch.location = mix((W0.x, W0.y-.08, zz), (X-.04, -1.12, zz), min(1, f*5)); s.ch.rotation_euler = (0, R(10), 0)
        if os.environ.get('DBG'): print('CH', i, round(t, 2), tuple(s.ch.location), dn, W0)
        o.arm(-1, (-.30, -.62, 1.02), (-.70, -.28, .84), 60); o.arm(1, (.30, -.66, 1.0), (.70, -.28, .84), 60); bangles(o, -1); bangles(o, 1); o.pose(yaw=-6, roll=-4-2*b, pitch=6, gaze=(-8, -14), lid=54, lidlow=-48, brow=.0+.05*ey, browtilt=8, mouth=dict(w=.12+.02*w, curve=.03+.05*rm(t, c-.4, c)))
        look(s.cam, (.08, -9.0+.45*(t/D), 2.35), (.08, -.3, 2.72), 58, (0, -1.0, 1.9), 4.0); bpy.context.view_layer.update(); s.quad = [[(v := wc(s.sc, s.cam, s.ph.matrix_world @ Vector(q))).x, 1-v.y] for q in SCR['q']]; s.footbox = None
if __name__ == '__main__': Z.Reel = Reel; Z.go()
