"""The four shots that had faces close to the camera, staged again: wide or medium, the hero from the side or from behind. Same lengths, so the cut and the sound stay."""
from shots import *
import shots as SH
from steps import Steps
STRAPS = {'l': ((.150, -.225, 1.24), (.50, .25, .80)), 'r': ((-.150, -.225, 1.24), (-.50, .25, .80))}
mixp = lambda a, b, k: tuple(tuple(np.array(p)*(1-k)+np.array(q)*k) for p, q in zip(a, b))
def s0(sc, cam):
    """0..82/24 = closing line and a breath (he sighs, two more pats on the shoulder), then the opening line. From behind, on the porch, looking at all of them."""
    V = Village(low=False); P = V.P; z = V.z; h, n = P['hero'], P['nb']; x, y = .20, -2.02; h.root.location = (x, y, z+.022); h.root.rotation_euler = (0, 0, 0); n.root.rotation_euler = (0, 0, R(10))
    V.S[0].o.hide_render = True                                         # that string hangs right in front of this camera
    bu = [bush(i+7, r0=1.2) for i in range(2)]; pm = [palm(i+5, H=6.5) for i in range(2)]; r = random.Random(5)
    for o in bu+pm: o.location = (0, 0, -60)
    for i in range(34): a = r.uniform(-11, 11); b = r.uniform(-15, -9.2); inst(r.choice(bu), (a, b, .2), r.uniform(0, 360), r.uniform(1., 2.))
    for a, b in ((-5.2, -9.8), (-2.2, -12), (2.6, -11), (5.6, -9.4), (8, -13), (-8.4, -12)): inst(r.choice(pm), (a, b, 0), r.uniform(0, 360), r.uniform(.9, 1.2))
    area((-6, -9, 7), (x, y, 2), 260, 1.6, (.44, .62, 1), 'mn0'); area((1.6, -.1, 3.1), (x, y, 2.2), 13, .5, (1, .72, .46), 'bk0'); area((-2.6, -4.6, 1.6), (x, y, 2.0), 45, .6, (1, .55, .22), 'fr0'); [o_.__setattr__('visible_camera', False) for o_ in scene().collection.objects if o_.type == 'LIGHT']
    ph = boxob('phn', (.072, .009, .148), (0, 0, 0), mat('phb', '#0a0b0e', .15, coat=1), .004); hold(n, 'hand_r', ph, (-.02, -.05, -.09), (60, 0, -10)); T0 = 2.2
    def up(t):
        V.act(t+3.0); q = P['shir']; te = t if t < 2 else max(2., t-35/24); hop = abs(math.sin(math.pi*t*5/3)); q.root.location = (-.92, -3.30, .10*hop); q.root.rotation_euler = (0, 0, R(162)); sg = ease(2.45, 2.85, te)*(1-ease(3.1, 3.6, te)); dn = ease(3.05, 3.55, te)*(1-ease(4.5, 4.7, te))+.9*ease(2.45, 2.75, t)*(1-ease(3.1, 3.42, t)); sq = math.exp(-((t-.62)/.13)**2)+.8*math.exp(-((t-2.62)/.13)**2)+.6*math.exp(-((t-2.92)/.11)**2); sk = math.sin((te-2.3)*2*math.pi*1.25)*ease(2.3, 2.5, te)*(1-ease(3.3, 3.6, te))
        o, b, l = stance(h, t, -1, .1); h.pose(off=(o[0]+.05*sq, o[1], o[2]-.018*dn), face=FED, bone={**b, 'spine_02': (b['spine_02'][0]+4*dn-3*sg, b['spine_02'][1]+4*sq, b['spine_02'][2]), 'clavicle_l': (0, -9*sg+7*dn, 0), 'clavicle_r': (0, 9*sg-7*dn, 0), 'neck_01': (-4*sg+9*dn, 0, 0), 'head': (-5*sg+13*dn, 3*sq, 13*sk)}, reach={**l, 'l': rest_arm(h, 'l', t), 'r': rest_arm(h, 'r', t, .4)})
        w = math.sin(2*math.pi*t*5/6); b2 = abs(math.sin(math.pi*t*5/3)); n.root.location = (x+.62-.05*sq, y+.10, z+.022); o, b, l = stance(n, t, 1, .6, amp=1.6); n.pose(off=(o[0]+.03*w, o[1], o[2]-.03*b2), face=LAUGH, bone={**b, 'spine_02': (2, -4*sq+3*w, 0), 'head': (-4+5*b2, 5*w, -10), **n.hand('l', 10), **n.hand('r', 25)}, reach={**l, 'r': ((-.54-.04*sq, .10, 1.43), (-.7, .6, 1.1)), 'l': ((.42+.09*w, -.14, 1.80+.05*b2), (.9, .1, 1.1))})
        look(cam, (-.30+.02*wob(t, .2), .62, 2.92+.01*wob(t, .25, .3)), (.0, -3.6, 1.62), 29, (x, y, 2.2), 5.6); out.setup(sc, 2.5, 34)
    return up
def cloth_on(h, col, zc, half, up=0., thin=1., name='mask', out_=.004):
    """a strip of cloth right on the head: every point is cast out from the head axis to the skin (rest pose). up/thin: how the strap rises and narrows behind the temples."""
    from mathutils.bvhtree import BVHTree
    T = BVHTree.FromPolygons(h.P0.tolist(), h.z['F_body'].tolist()); hd = h.J[h.B['head']]; ax = np.array((0, h.eyec[1]+.085, 0)); n, m = 72, 10; V = []
    rr = np.zeros((m+1, n))
    for j in range(m+1):
        for i in range(n):
            a = 2*math.pi*i/n; w = abs((a+math.pi) % (2*math.pi)-math.pi); b = ease(R(58), R(100), w); z = zc+up*b+half*(2*j/m-1)*(1-b+thin*b); d = Vector((math.sin(a), -math.cos(a), 0)); q = T.ray_cast(Vector((ax[0], ax[1], z))+d*.3, -d); rr[j, i] = .3-q[3] if q[0] is not None else .08; V.append((d, z))
    rr = np.maximum(rr, (np.roll(rr, 1, 1)+np.roll(rr, -1, 1)+np.roll(rr, 2, 1)+np.roll(rr, -2, 1))/4)
    V = [(d.x*(rr.flat[k]+out_), ax[1]+d.y*(rr.flat[k]+out_), z) for k, (d, z) in enumerate(V)]
    o = meshob(name, V, [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(m) for i in range(n)], mat(name+col, col, .8, .3, 300, sheen=.3)); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .005; md.offset = 1; sm = o.modifiers.new('m', 'SUBSURF'); sm.levels = sm.render_levels = 1; h.attach(o, 'head'); return o
def s1(sc, cam):
    """middle seat, eleven hours: the whole row from above, two strangers asleep on him."""
    keep = {}; H0 = SH.Human
    class Hx(H0):
        def __init__(s, who, *a, **k): super().__init__(who, *a, **k); keep[who] = s
    import cast; cast.Human = SH.Human = Hx; UP = SH.s1(sc, cam); cast.Human = SH.Human = H0
    for who, col in (('big', '#2f6fb0'), ('aunt', '#d8486a')):
        h = keep[who]; cloth_on(h, col, h.eyec[2]+.002, .027, .022, .4, 'smask')
    for x in (-1.04, -.52, 0, .52, 1.04): g = planeseat(x, '#1b2740'); g.location = (x, -1.12, -.02)
    for o_ in list(scene().collection.objects):
        if o_.name.startswith(('ceil', 'bin')): o_.hide_render = True
        if o_.type == 'LIGHT' and o_.name.startswith('read'): o_.data.energy = 7
    quad('aisle', 6, 6, (0, 0, .0), mat('carpet', '#1a2233', .95, .5, 300), (0, 0, 0)); area((0, -2.6, 3.0), (0, 0, 1.2), 70, 1.4, (1, .86, .70), 'soft')
    def up(t): UP(t); q = .004*wob(t, 5.5)+.003*wob(t, 9, .4); look(cam, (.0+q, -2.75+.12*t, 3.05+q), (0, -.05, 1.12), 46, (0, -.05, 1.2), 3.2); out.setup(sc, .5, 12)
    return up
def s4(sc, cam):
    """the driver gets a bandana."""
    keep = []; import cast; H0 = cast.Human
    class Hx(H0):
        def __init__(s, who, *a, **k): super().__init__(who, *a, **k); keep.append((who, s))
    cast.Human = Hx; UP = SH.s4(sc, cam); cast.Human = H0; h = dict(keep)['slim']; cloth_on(h, '#b8322a', h.eyec[2]-.060, .043, .0, .8, 'band'); return UP
def s2(sc, cam):
    """night bus from outside, cheek on the glass."""
    UP = SH.s2(sc, cam); pn = mat('bus', '#1f4a5a', .35, 0, coat=.6); boxob('pan', (4, .50, .9), (0, -.16, .33), pn, .03); boxob('stripe', (4, .02, .05), (0, -.415, .60), mat('stripe', '#e8b23a', .4, coat=.5), .005)
    def up(t): UP(t); q = .010*wob(t, 4.3)+.006*wob(t, 9.1, .2); look(cam, (.55+q*.5, -2.75, 1.42+q), (.02, .1, 1.20), 45, (0, .2, 1.3), 2.8, roll=1.5*wob(t, 1.1)); out.setup(sc, .5, 12)
    return up
def s5(sc, cam):
    """on foot, two days: from behind, into the dark, only the headlamp ahead of him."""
    keep = []; import cast; H0 = cast.Human
    class Hx(H0):
        def __init__(s, who, *a, **k): super().__init__(who, *a, **k); keep.append(s)
    cast.Human = Hx; UP = SH.s5(sc, cam); cast.Human = H0; h = keep[0]
    for o_ in scene().collection.objects:
        if o_.type == 'LIGHT': n_ = o_.name.split('.')[0]; o_.data.energy *= {'hsp': 3.2, 'fl': .5, 'ky': .55, 'rm': 1.5}.get(n_, 1.)
    b_ = bpy.data.lights.new('beam', 'SPOT'); b_.energy = 5000; b_.spot_size = R(46); b_.spot_blend = .6; b_.color = (.86, .94, 1); b_.shadow_soft_size = .02; bo = bpy.data.objects.new('beam', b_); scene().collection.objects.link(bo)
    def up(t):
        UP(t); y = .75+4*.27*.85*t; h.root.location = (.03*math.sin(t*5), y, .04); h.root.rotation_euler = (0, 0, R(180))
        bo.location = (0, y+.35, 1.72); bo.rotation_euler = (Vector((.5*math.sin(t*4), y+7, 1.15))-bo.location).to_track_quat('-Z', 'Y').to_euler()
        look(cam, (.34+.015*wob(t, 1.7), -2.35+.45*t, 1.55+.012*wob(t, 2.1, .3)), (.0, 2.2, 1.12), 37, (0, y, 1.4), 2.8); out.setup(sc, .8, 26)
    return up
CAM6 = ((.22, -6.9, 2.12), (.22, -1.0, 1.98), 55)
# ---- the neighbour's way out of the door (seconds of s6). PH: idle clock, as the first version until the door, then stretched so that the last frame still meets s7
END6 = 128/24; PH = lambda t: t if t < 2.36 else 2.36+(t-2.36)*(4.5833-2.36)/(END6-2.36)
FALL = (4.55, 5.10); NMOVE = (2.55, 4.24); ARR = (3.65, 4.20); NW = (2.55, .35)
NPLAN = [('r', 2.55, 2.90, .26, 0), ('l', 2.90, 3.25, .52, 0), ('r', 3.25, 3.60, .78, 0), ('l', 3.60, 3.95, None, 0), ('r', 3.95, 4.24, None, 0)]
import json as _j
_M = {int(k): v for k, v in _j.load(open(os.path.join(HERE, 'mouth.json'))).items()}
TK = min(_M)/48+.35
def nb_talk(t):
    """jaw and lips from the recorded line (mouth.py), a hair ahead of the sound."""
    q = (t+.02)*48; a = int(math.floor(q)); f = q-a; (o0, w0), (o1, w1) = _M.get(a, (0, .5)), _M.get(a+1, (0, .5)); o, w = o0*(1-f)+o1*f, w0*(1-f)+w1*f; r = max(0, .5-w)*2*min(1, o*2); s_ = max(0, w-.5)*2*min(1, o*2)
    return {'jawOpen': .46*o, 'mouthUpperUpLeft': .20*o, 'mouthUpperUpRight': .20*o, 'mouthLowerDownLeft': .28*o, 'mouthLowerDownRight': .28*o, 'mouthStretchLeft': .3*s_, 'mouthStretchRight': .3*s_, 'mouthFunnel': .5*r, 'mouthPucker': .3*r}
def s6(sc, cam):
    """finally alone, in profile, the whole of him. then the next door opens behind his back. one take."""
    V = Village(people=False); z = V.z; lonely(V); hd = 1.25; h = hero(False, pack=True, loc=(-.40, -1.30, z), yaw=-78); n = neighbor(False, loc=(hd+.02, 1.30, z), yaw=-40)
    area((-5.5, -3.5, 4.5), (-.4, -1.3, 1.9), 300, 1.2, (.44, .62, 1), 'mn'); area((-1.2, -7.5, 4), (0, -1.3, 1.9), 60, 1., (.50, .66, 1), 'mf'); area((.9, .3, 3.0), (-.4, -1.3, 2.2), 26, .3, (1, .66, .34), 'lmp'); dl = area((hd, 1.9, z+1.9), (-.2, -2.0, z+.8), 0, .5, (1, .62, .28), 'doorl'); rl = point((hd-.2, 2.6, z+1.7), 0, (1, .60, .28), .15); nl = area((hd+.6, -2.3, z+2.1), (hd-.5, -.7, z+1.4), 0, .4, (1, .78, .56), 'nl')
    ph = boxob('phn', (.072, .009, .148), (0, 0, 0), mat('phb', '#0a0b0e', .15, coat=1), .004); quad('phs', .066, .140, (0, -.006, 0), picmat('lowbat', lowbat(), 2.2, .3), (90, 0, 0), ph); hold(n, 'hand_r', ph, (-.02, -.05, -.09), (60, 0, -10)); cb = tubeob('cab', [(0, 0, 0)]*5, .0035, mat('cabw', '#e8e8ea', .4)); cb.parent = n.root; l6 = stance(n, 4.6, 1, .6)[2]; NS = Steps(n, (hd+.11, 1.42, -6), (.65, -.75, -40), l6, l6, NPLAN, NMOVE, z, yaw=(3.2, 4.15))
    def up(t):
        p = PH(t); br = ease(.55, 1.15, t)*(1-ease(1.35, 2.0, t)); op = ease(.75, 1.35, t)*(1-ease(2.95, 3.6, t)); sh = ease(2.42, 2.54, t); fall = ease(*FALL, t); o, b, l = stance(h, p, -1, .2, amp=1-.8*sh)
        rl_, rr_ = ((.60, -.10, 1.22), (.9, .5, .7)), ((-.60, -.10, 1.22), (-.9, .5, .7)); L_, R_ = rest_arm(h, 'l', p), rest_arm(h, 'r', p, .4); a, c = (STRAPS['l'], STRAPS['r']) if t < 1.6 else (L_, R_)
        h.pose(off=(o[0], o[1], o[2]+.010*br-.030*fall), face=sc_(FED, fall), bone={**b, 'spine_02': (b['spine_02'][0]-5*op+7*fall, b['spine_02'][1], 0), 'spine_03': (-7*br-3*op+5*fall, 0, 0), 'clavicle_l': (0, -7*br-5*sh*(1-fall)+7*fall, 0), 'clavicle_r': (0, 7*br+5*sh*(1-fall)-7*fall, 0), 'neck_01': (-7*op+14*fall, 0, 0), 'head': (-13*op*(1-.6*sh)+17*fall, 0, 0), **h.hand('l', 12+20*fall), **h.hand('r', 12+20*fall)}, reach={**l, 'l': mixp(a, rl_, op), 'r': mixp(c, rr_, op)})
        d = ease(2.36, 2.75, t); d = d+.06*math.sin(min(1, max(0, (t-2.75)/.35))*math.pi)*(t > 2.75); V.D[1].rotation_euler = (0, 0, R(96*d)); g = ease(2.36, 2.6, t); dl.data.energy = 190*g; rl.data.energy = 90*g; nl.data.energy = 18*g
        (x_, y_, w_), l, fb, cw, dd, kv = NS(t); n.root.location = (x_, y_, z+.022); n.root.rotation_euler = (0, 0, R(w_)); ar = ease(*ARR, t); o, b, _ = stance(n, p, 1, .6, amp=1.3); bob = .012*math.cos(2*math.pi*(t-NW[0])/NW[1])*kv
        o = NS.sit((o[0]*ar+.040*cw*(1-ar)*kv+.030*(1-ar)*(1-kv), o[1]-.03*kv, o[2]+bob), l, fb); sw = max(-1, min(1, dd/.55))*(1-ar); lp_ = rest_arm(n, 'l', p, .3, .04+.02*(1-ar)); up_ = ease(3.0, 3.75, t); nod = math.sin((t-TK)*6)*ease(TK, TK+.2, t)*(1-ease(TK+1.2, TK+1.5, t))
        low = ((-.27, -.30+.10*sw, 1.12), (-.8, .5, .8)); hi = ((-.20, -.46, 1.36+.03*nod), (-.7, .1, .9))
        n.pose(off=o, face=mix(sc_(SMILE, .75), nb_talk(t)), bone={**b, 'pelvis': (b['pelvis'][0]+3*kv, b['pelvis'][1]*ar+4*cw*kv, 9*sw), 'spine_01': (b['spine_01'][0]+2*kv, b['spine_01'][1]*ar-3*cw*kv, -6*sw), 'spine_02': (10*ar+3*kv, -4*ar-2*cw*kv, -4*ar-8*sw), 'head': (-3-4*nod, -5*ar, -8*ar+8*sw), **n.hand('r', 50, 30), **n.hand('l', 30), **fb}, reach={**l, 'r': mixp(low, hi, up_), 'l': ((lp_[0][0], lp_[0][1]+.26*sw, lp_[0][2]+.05*abs(sw)), lp_[1])}); c_ = n.at('hand_r')+np.array((-.01, -.09, -.05))
        for i, p_ in enumerate(cb.data.splines[0].points): p_.co = (c_[0]+.02*math.sin(i*1.3+p*5)*(i > 0)+.012*i*math.sin(p*7), c_[1]+.01*i*math.cos(p*6), c_[2]-.11*i, 1)
        look(cam, CAM6[0], CAM6[1], CAM6[2]+1.2*(1-min(1, p/4.5)), (0, -1.2, 2.2), 5.6); out.setup(sc, 5.5, 34)
    return up
def s7(sc, cam):
    """the same frame, and then the camera goes up and the whole village is there."""
    V = Village(low=False); P = V.P; z = V.z; V.D[1].rotation_euler = (0, 0, R(96)); h, n = P['hero'], P['nb']; wm = bpy.data.materials['inside'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']; key = area((-5.5, -3.5, 4.5), (-.4, -1.3, 1.9), 300, 1.2, (.44, .62, 1), 'k7'); k2 = area((.9, .3, 3.0), (-.4, -1.3, 2.2), 26, .3, (1, .66, .34), 'r7'); dl = area((1.25, 1.9, z+1.9), (-.2, -2.0, z+.8), 190, .5, (1, .62, .28), 'd7'); mf = area((-1.2, -7.5, 4), (0, -1.3, 1.9), 60, 1., (.50, .66, 1), 'k7f'); nl = area((1.85, -2.3, z+2.1), (.75, -.7, z+1.4), 18, .4, (1, .78, .56), 'r7n'); lan = meshob('lan', ball(14, 8)[0]*(.07, .07, .10), ball(14, 8)[1], mat('lanw', '#ffae5a', 1., emit=11)); lan.location = (-.42, .72, z+1.95); lp = point((-.55, .45, z+1.95), 22, (1, .58, .26), .1, 'r7l'); [o_.__setattr__('visible_glossy', False) for o_ in scene().collection.objects if o_.name.startswith(('k7', 'r7', 'pt'))]
    ph = boxob('phn', (.072, .009, .148), (0, 0, 0), mat('phb', '#0a0b0e', .15, coat=1), .004); hold(n, 'hand_r', ph, (-.02, -.05, -.09), (60, 0, -10)); quad('phs', .066, .140, (0, -.006, 0), picmat('lowbat', lowbat(), 2.2, .3), (90, 0, 0), ph); cb = tubeob('cab', [(0, 0, 0)]*5, .0035, mat('cabw', '#e8e8ea', .4)); cb.parent = n.root; step = lambda t, a: 1. if t >= a+.09 else (.55 if t >= a+.045 else (.9 if t >= a else 0.)); e0 = V.f['e']; HS = Steps(h, (-.40, -1.30, -78), (-.40, -1.42, 0), stance(h, 0, -1, .2)[2], stance(h, 0, -1, .2)[2], [('l', .50, .78, .55, 0), ('r', .74, 1.02, None, 0), ('l', .98, 1.22, None, 0)], (.50, 1.15), z, high=.06); NS = Steps(n, (.65, -.75, -40), (.65, -1.20, -24), stance(n, 0, 1, .6)[2], stance(n, 0, 1, .6)[2], [('r', .46, .80, None, 0), ('l', .78, 1.12, None, 0)], (.46, 1.05), z, high=.07)
    def up(t):
        V.act(t); (x_, y_, w_), l, fb, cw, dd, kv = HS(t); tr = 1+w_/78; h.root.location = (x_, y_, z+.022); h.root.rotation_euler = (0, 0, R(w_)); lift = math.sin(math.pi*tr); o, b, _ = stance(h, t+4.6, -1, .2, amp=.2+.8*tr); q = 1-tr; o = HS.sit((o[0]+.03*cw, o[1], o[2]-.030*q), l, fb)
        h.pose(off=o, face=FED, bone={**b, **fb, 'spine_02': (b['spine_02'][0]+7*q, b['spine_02'][1], b['spine_02'][2]*tr), 'spine_03': (b['spine_03'][0]*tr+5*q, 0, 0), 'clavicle_l': (0, 7*q+4*tr, 0), 'clavicle_r': (0, -7*q-4*tr, 0), 'neck_01': (14*q, 0, 0), 'head': (17*q-3*tr, 0, 14*lift), **h.hand('l', 30), **h.hand('r', 30)}, reach={**l, 'l': rest_arm(h, 'l', t+4.6), 'r': rest_arm(h, 'r', t+4.6, .4)})
        (x_, y_, w_), l, fb, cw, dd, kv = NS(t); n.root.location = (x_, y_, z+.022); n.root.rotation_euler = (0, 0, R(w_)); w = math.sin(2*math.pi*t*1.5)*ease(.7, 1.0, t); m = ease(.55, 1.0, t); o, b, _ = stance(n, t+4.6, 1, .6, amp=1.3+.1*m); o = NS.sit((o[0]+.03*cw, o[1], o[2]), l, fb); n.pose(off=o, face=mix(sc_(SMILE, .75+.25*m), sc_({'jawOpen': .45, 'eyeSquintLeft': .4, 'eyeSquintRight': .4}, m)), bone={**b, **fb, 'spine_02': (10-9*m, -4*(1-m), -4*(1-m)), 'head': (-3, -5*(1-m)+4*w, -8*(1-m)), **n.hand('r', 50, 30), **n.hand('l', 30-22*m)}, reach={**l, 'r': mixp(((-.20, -.46, 1.36), (-.7, .1, .9)), ((-.22, -.34, 1.20), (-.7, .1, .9)), m), 'l': mixp(rest_arm(n, 'l', t+4.6, .3, .04), ((.40+.10*w, -.12, 1.86), (.9, .2, 1.1)), m)})
        c_ = n.at('hand_r')+np.array((-.01, -.09, -.05)); u_ = t+4.5833
        for i, p_ in enumerate(cb.data.splines[0].points): p_.co = (c_[0]+.02*math.sin(i*1.3+u_*5)*(i > 0)+.012*i*math.sin(u_*7), c_[1]+.01*i*math.cos(u_*6), c_[2]-.11*i, 1)
        P['shir'].root.location = (1.02, -2.75, -1.7*(1-ease(.50, .86, t))); V.S[0].on(step(t, .42)); V.S[1].on(step(t, .72)); V.S[2].on(step(t, 1.02)); V.room.data.energy = 90; V.f['l'].data.energy *= step(t, .55); [f.__setattr__('hide_render', t < .55) for f in V.f['fl']]; V.panl.data.energy = 16*step(t, .86); V.sl.data.energy = 26*step(t, 1.16); wm.default_value = 2.4*(step(t, 1.3) if t > 1.3 else .02); d = ease(.5, 1.6, t); key.data.energy = 300*(1-.9*d); dl.data.energy = 190*(1-.8*d); mf.data.energy = 60*(1-d); nl.data.energy = 18*(1-d); V.room.data.energy = 90-50*d
        for i, (_, q_) in enumerate(V.hill): q_.data.energy = 45*step(t, 1.3+.05*i)
        e = ease(.42, 3.0, t); e = .75*e+.25*(1-(1-min(1, max(0, (t-.42)/3.4)))**3)*(t > .42); e2 = e**1.1; A, B_ = np.array(CAM6[0]), np.array((.12, -11.2, 5.35)); c = A+(B_-A)*np.array((e, e, e2)); tg = np.array(CAM6[1])*(1-e)+np.array((.02, -1.9, 2.26))*e
        look(cam, c, tg, CAM6[2]*(1-e)+27*e, (-.2, -1.35, 2.2), 5.6+5*e); out.setup(sc, 5.5+.5*e, 34+11*e)
    return up
for k, f in dict(s0=s0, s1=s1, s2=s2, s4=s4, s5=s5, s6=s6, s7=s7).items(): SH.SHOTS[k] = (f, SH.SHOTS[k][1])
if __name__ == '__main__': SH.main()
