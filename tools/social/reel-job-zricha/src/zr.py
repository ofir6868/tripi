"""The scenes of "מחר קמים לזריחה". python3 zr.py SHOT OUTDIR W H SPP t,t,t"""
from sky import *
from zt import suntime, hour, sun4, S4, OPEN, E2, SIT, SUN, A as TA, B as TB, C as TC, D as TD
import json as _js
_MO = _js.load(open(os.path.join(HERE, 'zmouth.json')))
def speak(s, t, k=1.):
    """jaw from the recorded line."""
    t0, E = _MO[s]; q = (t+.02-t0)*48; i = int(q) if q >= 0 else -9; o = k*(E[i]*(1-q+i)+E[min(len(E)-1, i+1)]*(q-i)) if 0 <= i < len(E) else 0.; w = .5+.5*math.sin(t*23); return {'jawOpen': .50*o, 'mouthUpperUpLeft': .2*o, 'mouthUpperUpRight': .2*o, 'mouthLowerDownLeft': .3*o, 'mouthLowerDownRight': .3*o, 'mouthFunnel': .35*o*w, 'mouthStretchLeft': .25*o*(1-w), 'mouthStretchRight': .25*o*(1-w)}
def boy(pack=True, low=False, burnt=False, **k):
    h = Human('hero', lashes='men', skin=('#bd835c', '#c3755f', '#c07b5f')[int(burnt)], stubble=.50, sub=0 if low else 1, **k); hair(h, 'curly', '#1a100b', 7000 if low else 26000); h.brows(thick=1.7, up=-.002); low or h.beard(n=16000, length=.0042, lo=.15); tee(h, '#66714f'); shorts(h, '#4a4230'); flipflops(h)
    if pack: backpack(h)
    return h
def headlamp(h, e=230, on=True):
    c = h.J[h.B['head']]; fr = h.eyec; o = tubeob('hb', [(.089*math.sin(a), c[1]+.018-.108*math.cos(a), fr[2]+.062) for a in np.linspace(0, 6.283, 20, endpoint=False)], .010, mat('band', '#b8322a', .7), closed=True); h.attach(o, 'head'); lm = bpy.data.materials.new('lampm'); lm.use_nodes = True; b = lm.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (.95, .97, 1, 1); b.inputs['Emission Strength'].default_value = 40 if on else 0; lp = meshob('lamp', ball(16, 10)[0]*(.022, .014, .018), ball(16, 10)[1], lm); lp.location = (0, c[1]-.105, fr[2]+.064); h.attach(lp, 'head')
    sp = bpy.data.lights.new('hsp', 'SPOT'); sp.energy = e if on else 0; sp.spot_size = R(58); sp.spot_blend = .8; sp.color = (.85, .93, 1); so = bpy.data.objects.new('hsp', sp); scene().collection.objects.link(so); so.location = (0, c[1]-.135, fr[2]+.064); so.rotation_euler = (R(-82), 0, 0); h.attach(so, 'head'); return sp, b.inputs['Emission Strength']
def sea(size=3000, z=-60, y=0, col='#0d2a33', rough=.24, sc_=.11):
    wt = mat('sea', col, rough, 0, spec=.8); N, L, b = nodes(wt); tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (sc_, sc_*2.6, 1); n = N.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; n.inputs['Scale'].default_value = 1.; n.inputs['Detail'].default_value = 9; n.inputs['Roughness'].default_value = .62; L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .7; bp.inputs['Distance'].default_value = 1.6; L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); q = quad('sea', size, size, (0, y, z), wt, (0, 0, 0)); return n
def rh(x, y):
    """summit: a rounded rock with grass, dropping off in front of them."""
    x, y = np.asarray(x, float), np.asarray(y, float); r = .10*np.sin(x*1.1+.6)+.07*np.sin(y*1.7+x*.8)+.035*np.sin(x*4.3+y*3.1)+.02*np.sin(x*9.1-y*7.7); e = -1.35+.35*np.sin(x*.9)+.22*np.sin(x*2.3+1); d = np.maximum(0, e-y); return r*np.clip((y+1.6)/1., .3, 1)-.55*d**1.7-.03*np.maximum(0, np.abs(x)-2.6)**2+.05*np.maximum(0, y-1)
def summit(seed=0):
    nx, ny = 220, 200; X = np.linspace(-9, 9, nx); Y = np.linspace(-9, 9, ny); x, y = np.meshgrid(X, Y); V = np.stack([x, y, rh(x, y)], -1).reshape(-1, 3); m = mat('rockg', '#5b5143', .9, 1., 7, detail=9, var=.7); meshob('rock', V, [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)], m)
    grass(26000, (-6, 6, -2.2, 6), rh, lambda a, b: np.sin(a*1.9+1)+np.sin(b*2.3+a)+.5*np.sin(a*5+b*3) > -.35, .15, '#6b7a3a', 1, .0032); grass(5000, (-6, 6, -2.0, 6), rh, lambda a, b: np.sin(a*1.9+1)+np.sin(b*2.3+a) > .5, .34, '#8a8a4a', 2, .0028)
    g = Geo(); r = random.Random(4); rk = mat('stone', '#6d6456', .92, 1., 14, detail=8, var=.7); bv, bf = ball(14, 9)
    for i in range(26): a, b = r.uniform(-4, 4), r.uniform(-1.5, 4.5); q = r.uniform(.05, .20); g.add(bv*np.array((q*r.uniform(.8, 1.4), q, q*r.uniform(.45, .8)))*(1+.12*np.sin(bv[:, :1]*7+i))+np.array((a, b, float(rh(a, b))+.02)), bf, rk)
    g.build('stones', smooth=True)
def isle(loc, w, h, seed, col='#33443a', d=.5, n=110):
    """a wooded island or a far range: a height field with broken ridges, never a smooth dome."""
    r = np.random.default_rng(seed); u = np.linspace(-1, 1, n*2); v = np.linspace(-1, 1, n//2); x, y = np.meshgrid(u, v); z = 0*x
    for i in range(5): c, s_, a, k = r.uniform(-.72, .72), r.uniform(.10, .34), r.uniform(.35, 1.), r.uniform(-.3, .3); z = np.maximum(z, a*np.clip(1-(np.abs(x-c)/s_/1.6)**r.uniform(1.2, 2.4), 0, 1)**.8*np.exp(-((y-k)/.55)**2))
    P = np.stack([x*9, y*5, 0*x], -1).reshape(-1, 3); q = (grid_noise(P, 1.3, seed)*.16+grid_noise(P, 3.6, seed+1)*.08+grid_noise(P, 9., seed+2)*.045+grid_noise(P, 22., seed+3)*.022).reshape(x.shape); z = z/z.max(); z = np.maximum(z, .16)*(1+q*1.3)+q*.30; z = z*np.clip((1-np.abs(x))/.12, 0, 1)**.6*np.clip((1-np.abs(y))/.3, 0, 1)-.02; V = np.stack([x*w, y*w*d, z*h], -1).reshape(-1, 3); m_ = len(u); o = meshob('isle', V, [(j*m_+i, j*m_+i+1, (j+1)*m_+i+1, (j+1)*m_+i) for j in range(len(v)-1) for i in range(m_-1)], mat('isle'+col, col, .95, 1., .25, detail=9, var=.7)); o.location = loc; return o
def bay():
    for i, (x, y, w, h) in enumerate(((-105, -300, 62, 74), (128, -330, 74, 92), (-190, -640, 120, 88), (210, -720, 140, 100), (52, -560, 34, 24), (-46, -780, 46, 30), (0, -1500, 620, 62))): isle((x, y, -61), w, h, i+11)
HERO4 = []
def z4(sc, cam):
    """the summit. seconds: 0 arrive and stand, the sun goes down behind them all, then it is dark and only his headlamp is on."""
    S = Sky(sc, disc=2.1, clouds=.75, seed=3.1); S.sun.visible_glossy = False; summit(); w = sea(); bay()
    P = dict(noa=(noa(False), -.52, -.35, 4), nb=(neighbor(False), -1.22, -.10, 12), big=(big(False), -1.84, .20, 16), tall=(tall(False), .40, -.50, -4), hero=(boy(True, burnt=2), 1.24, .12, -12))
    lamp, le = headlamp(P['hero'][0], 60); HERO4[:] = [P['hero'][0]]
    for k, (h, x, y, yw) in P.items(): h.root.location = (x, y, float(rh(x, y))+.045); h.root.rotation_euler = (0, 0, R(yw))
    fl = area((1.5, 7.5, 5.5), (0, 0, 1), 260, 5, (.62, .70, 1), 'fill')
    rims = [area((x, -4.6, 2.3), (x*.25, 0, 1.2), 0, 1.6, (1, .50, .20), 'rim') for x in (-3.6, 3.4)]; [setattr(q, 'visible_glossy', False) for q in rims]
    SAY = S4['say']+.05                                                        # "זאת שקיעה"
    def up(t):
        el = sun4(t); S.set(el, -1.2, k=1.8); w.inputs['W'].default_value = t*.35; fl.data.energy = 260*np.interp(el, (-6, 2), (.35, 1)); [setattr(q.data, 'energy', 420*float(np.interp(el, (-4, 1), (0, 1)))) for q in rims]; dk = float(np.interp(el, (-6, 1), (1, 0))); lamp.energy = 12+60*dk; tn = ease(SAY-.35, SAY, t)
        def L(k, t, *a, **q): return stance(P[k][0], t, *a, **q)
        h = P['noa'][0]; o, b, l = L('noa', t, 1, .1); a = ease(-.2, .45, t)*(1-ease(3.0, 3.6, t)); z = 1.38; h.pose(off=o, bone={**b, 'spine_03': (-6*a, 0, 0), 'head': (-10*a, 0, 40*ease(2.7, 3.1, t)), **h.hand('l', 8), **h.hand('r', 8)}, reach={**l, 'l': mixp(rest_arm(h, 'l', t), ((.40, -.08, z+.48), (.9, .5, 1.2)), a), 'r': mixp(rest_arm(h, 'r', t, .4), ((-.40, -.08, z+.46), (-.9, .5, 1.2)), a)})
        h = P['nb'][0]; o, b, l = L('nb', t, -1, .5); h.pose(off=o, bone={**b, 'head': (-4, 0, 46*ease(2.8, 3.2, t)), **h.hand('l', 50), **h.hand('r', 50)}, reach={**l, 'l': ((.235, .02, .98), (.8, .35, 1.1)), 'r': ((-.235, .02, .98), (-.8, .35, 1.1))})
        h = P['big'][0]; o, b, l = L('big', t, 1, .8); h.pose(off=o, bone={**b, 'head': (-3, 0, 40*ease(3.0, 3.5, t)), **h.hand('r', 30), **h.hand('l', 25)}, reach={**l, 'l': rest_arm(h, 'l', t), 'r': ((-.13, -.21, 1.62), (-.75, .1, 1.35))})
        h = P['tall'][0]; o, b, l = L('tall', t, -1, .3); h.pose(off=o, bone={**b, 'head': (-6, 0, 24*ease(2.75, 3.1, t)), **h.hand('l', 25), **h.hand('r', 25)}, reach={**l, 'l': rest_arm(h, 'l', t, .2), 'r': rest_arm(h, 'r', t, .7)})
        h = P['hero'][0]; o, b, l = L('hero', t, -1, .2); h.pose(off=o, bone={**b, 'head': (4*tn, 0, -48*tn*1), 'neck_01': (0, 0, -20*tn*1), **h.hand('l', 45), **h.hand('r', 45)}, reach={**l, **STRAPS})
        look(cam, (-.14, 9.2-.10*t, 2.15), (-.30, -4, 2.78), 45, (0, 0, 1.4), 8); out.setup(sc, 6, 2100)
    return up
def z6(sc, cam):
    """he says it: closer, still from behind them, his face in profile against the sunset, the lamp still on."""
    UP = z4(sc, cam); h = HERO4[0]; area((-.9, 1.2, 2.3), (1.2, .1, 1.6), 9, .5, (1, .74, .52), 'side')
    def up(t):
        UP(t); h.pose(face=mix(FED, speak('z6', t), blink(t, (2.56, 3.50)))); look(cam, (.80+.04*(t-2.5), 3.45-.10*(t-2.5), 1.66), (.93, .10, 1.66), 60, (1.24, .05, 1.6), 3.2); out.setup(sc, 1.5, 2100)
    return up
def show(h, on):
    """hide or show a whole person."""
    st = [h.root]
    while st: o = st.pop(); o.hide_render = not on; st += list(o.children)
def day(V, S, H):
    el, az = suntime(H) if not isinstance(H, tuple) else H; S.set(el, az, k=1.); n = float(np.interp(el, (-6, 3), (1, 0))); [setattr(o.data, 'energy', q*n*1.0) for o, q in zip(V.moon, (2600, 1800))]; return el, n
def morning(V):
    boxob('underdeck', (6.3, 3.3, .02), (0, -.75, V.z-.09), wood('#5a4028'), 0)
    """what the day needs: lighter earth and real hills behind the huts instead of the night's dark shapes."""
    N = bpy.data.materials['dirt'].node_tree
    for n in N.nodes:
        if n.type == 'VALTORGB' and n.color_ramp.elements[0].color[0] < .03: n.color_ramp.elements[0].color = lin('#5a4028'); n.color_ramp.elements[1].color = lin('#b08a5c')
        if n.type == 'VALTORGB' and n.color_ramp.elements[0].color[0] > .03 and n.color_ramp.elements[1].color[0] > .8: n.color_ramp.elements[0].color = (.45, .45, .45, 1)
    for o in scene().collection.objects:
        if o.name.startswith('karst'): o.hide_render = True
    isle((-34, 90, -2), 46, 40, 11, '#44583f'); isle((40, 100, -2), 50, 46, 12, '#44583f'); isle((4, 170, -2), 110, 46, 21, '#4a6350')
CAMW = ((.35, -9.6, 2.75), (.12, -1.4, 2.72), 33)
def loosepack(h, loc, rot_):
    """his backpack without him: the same bag on the ground."""
    k0 = set(bpy.data.objects); O = backpack(h); p = empty('packp'); c = h.J[h.B['spine_02']]
    for o in O:
        h.rigid = [q for q in h.rigid if q[0] is not o]; o.parent = p; o.location = tuple(np.array(o.location)-np.array((0, c[1]+.24, c[2]-.20)))
        if 'belt' in o.name: o.hide_render = True
    p.location = loc; p.rotation_euler = [R(a) for a in rot_]; return p, O
def recline(B, t, f, pz, up_=0., look_=0.):
    """on his back against the bag, an arm over his eyes; up_ 0..1 sits up and looks at whoever is talking."""
    br = .006*math.sin(2*math.pi*t*.3); q = up_; bn = {'pelvis': (-52+34*q, 0, 0), 'spine_02': (6+6*q, 0, 0), 'neck_01': (8-10*q, 0, 16*look_), 'head': (12-22*q, 0, 8+38*look_), **B.hand('l', 30), **B.hand('r', 25)}; lg = {'fl': ((.15, -.62, f), (.2, -.5, 1.3)), 'fr': ((-.14, -.92+.2*q, f), (-.2, -.7, 1.))}; B.pose(off=(0, .05, .15-pz), bone=bn, reach=lg); e = B.at('head', (0, -.115, .075)); s_ = B.at('upperarm_l'); m_ = 1-ease(0, .45, q)
    B.pose(reach={**lg, 'l': mixp((s_+np.array((.10, -.02, -.42)), s_+np.array((.5, .3, -.2))), (e+np.array((-.12, 0, .02)), s_+np.array((.42, .06, .10))), m_), 'r': ((-.05-.13*q, -.06-.22*q, .46+br), (-.6, .25, .45))})
def z1(sc, cam):
    """he waits. one locked frame, five in the morning to half past five in the evening."""
    V = Village(people=False); lan = lonely(V); morning(V); [setattr(b.o, 'hide_render', True) for b in V.S[1:]]; S = Sky(sc, disc=2.0, clouds=.6, seed=1.3); z = V.z; A = boy(True); lamp, le = headlamp(A, 90); B = boy(False); lb, _ = headlamp(B, 30, True); pk, PO = loosepack(B, (0, 0, 0), (0, 0, 0)); lm = bpy.data.materials['lanw'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']; fl = area((.6, -9.5, 5), (.3, -3, 1), 0, 4, (.75, .85, 1), 'fl1')
    dl = area((1.15, 2.0, z+1.5), (1.0, -2.6, z+.2), 0, .5, (1, .62, .28), 'doorl'); rl = point((1.05, 2.4, z+1.6), 0, (1, .60, .28), .15)
    def up(t):
        H = hour(t); el, n = day(V, S, H); lan.data.energy = 60*n; lm.default_value = 11*n+.05; lamp.energy = 90*n+2; le.default_value = 40; fl.data.energy = 150+790*(1-n)
        cr = max(ease(.12, .30, t)*(1-ease(2.02, 2.10, t)), ease(TB+.10, TB+.24, t)*(1-ease(TB+1.50, TB+1.57, t))); V.D[1].rotation_euler = (0, 0, R(38*cr)); dl.data.energy = (170*n+30*(1-n))*cr; rl.data.energy = (90*n+20*(1-n))*cr
        x, y = .95, -3.75; T = t
        if t < SIT:
            show(A, True); show(B, False); [setattr(o, 'hide_render', True) for o in PO]; c = t >= TA; A.root.location = (x, y, float(gz(x, y))+.022); A.root.rotation_euler = (0, 0, R(160 if not c else 35)); o, b, l = stance(A, T, -1 if c else 1, .2); r = STRAPS if not c else {'l': ((.235, .02, .98), (.8, .35, 1.1)), 'r': ((-.235, .02, .98), (-.8, .35, 1.1))}
            A.pose(off=o, bone={**b, 'head': (-4+(10 if c else 0), 0, -22*ease(1.7, 2.0, t)*(1-ease(2.2, 2.35, t))), **A.hand('l', 45), **A.hand('r', 45)}, reach={**l, **r})
        else:
            show(A, False); show(B, True); [setattr(o, 'hide_render', 'belt' in o.name) for o in PO]
            if t < TC:                                                       # on the step, chin in his hands
                tq = ease(TB+.12, TB+.34, t)*(1-ease(TC-.22, TC-.02, t)); sx, sy, sz = -.35, -3.14, .43; B.root.location = (sx, sy, 0); B.root.rotation_euler = (0, 0, R(14)); pz = B.J[B.B['pelvis']][2]; f = fz(B, 1); B.pose(off=(0, .02, sz+.09-pz), bone={'spine_01': (12, 0, 0), 'spine_02': (14, 0, 0), 'head': (4+3*wob(T, 1)-6*tq, 6*(1-tq), -46*tq), **B.hand('l', 50), **B.hand('r', 50)}, reach={'fl': ((.17, -.40, f+.03), (.2, -1.2, .9)), 'fr': ((-.17, -.44, f+.03), (-.2, -1.2, .9)), 'l': ((.07, -.36, .98), (.35, -.3, .55)), 'r': ((-.07, -.36, .98), (-.35, -.3, .55))}); pk.location = (.62, -3.35, .13); pk.rotation_euler = (R(-6), 0, R(20))
            else:                                                              # flat out against the bag
                B.root.location = (.62, -4.15, .03); B.root.rotation_euler = (0, 0, R(-62)); pz = B.J[B.B['pelvis']][2]; f = fz(B, 1); br = .006*math.sin(2*math.pi*t*.3); recline(B, t, f, pz); a = R(-62); pk.location = (.62-math.sin(a)*.50*1, -4.15+math.cos(a)*.50, .12); pk.rotation_euler = (R(-38), 0, a)
        look(cam, CAMW[0], CAMW[1], CAMW[2], (0, -3, 1.6), 9); out.setup(sc, 6, 190)
    return up
def run(h, t, f=1.45, step=.42, lean=13, arms=1.):
    """running on the spot; the caller carries the root at 4*step*f metres a second."""
    off, b, l = walk(h, t, f, step, lean, .3); s_ = math.sin(2*math.pi*t*f+.5); z = h.J[h.B['upperarm_l']][2]; x = h.J[h.B['upperarm_l']][0]; r = {}
    for sd, k, q in (('l', 1, s_), ('r', -1, -s_)): r[sd] = ((k*(x+.02-.06*max(0, -q)), -.24+.26*q, z-.30-.14*q), (k*(x+.30), .75, z-.35))
    return (off[0], off[1], off[2]-.02+.03*abs(s_)), {**b, **h.hand('l', 65), **h.hand('r', 65)}, {**l, **r}
def along(P, d):
    """point, heading (degrees) at distance d on a polyline of (x, y, z), corners eased."""
    P = np.array(P, float); L = np.linalg.norm(np.diff(P[:, :2], axis=0), axis=1); C_ = np.r_[0, np.cumsum(L)]; at_ = lambda q: np.array([np.interp(q, C_, P[:, i]) for i in range(3)]); g = np.mean([at_(d+e) for e in (-.25, -.12, 0, .12, .25)], 0); a, b = at_(d-.35), at_(d+.35); v = b-a; return g, math.degrees(math.atan2(v[0], -v[1])), C_[-1]
def z2(sc, cam):
    """half past five in the afternoon, the same frame: the door flies open and they come out fresh, he is still on the bag."""
    V = Village(people=False); lan = lonely(V); morning(V); lan.data.energy = 0; bpy.data.materials['lanw'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .05; [setattr(b.o, 'hide_render', True) for b in V.S[1:]]; S = Sky(sc, disc=2.0, clouds=.6, seed=1.3); z = V.z; day(V, S, E2); S.sun.data.energy *= .35; [setattr(o.data, 'energy', 0) for o in V.moon]; fl = area((.6, -9.5, 5), (.3, -3, 1), 620, 4, (1, .80, .84), 'fl1')
    B = boy(False, burnt=True); headlamp(B, 2, True); pk, PO = loosepack(B, (0, 0, 0), (0, 0, 0)); a = R(-62); pk.location = (.62-math.sin(a)*.50, -4.15+math.cos(a)*.50, .12); pk.rotation_euler = (R(-38), 0, a); B.root.location = (.62, -4.15, .03); B.root.rotation_euler = (0, 0, a)
    n = neighbor(False); Q = [(tall(False), .30), (noa(False), .62), (big(False), .95)]; st = [(1.25, 2.2, z), (1.2, .4, z), (.2, -1.2, z), (-.35, -2.35, z), (-.42, -3.30, .02), (-1.5, -4.35, 0), (-6.0, -5.2, 0)]; NP = [(1.25, 2.0, z), (1.22, .2, z), (1.02, -1.75, z)]; sp = 4*.42*1.45*1.15
    def up(t):
        V.D[1].rotation_euler = (0, 0, R(104*ease(.02, .22, t)-7*math.exp(-((t-.34)/.07)**2)))
        for h, t0 in Q:
            d = max(0, (t-t0)*sp+.2); (x, y, zz), yw, L_ = along(st, d); h.root.location = (x, y, zz+.022); h.root.rotation_euler = (0, 0, R(yw)); o, b, l = run(h, t+t0*1.7); up_ = ease(t0+.5, t0+.9, t) if h is Q[1][0] else 0; show(h, t >= t0-.05)
            if up_: hz = h.J[h.B['head']][2]; l.update(l=mixp(l['l'], ((.34, -.10, hz+.30), (.9, .4, 1.2)), up_), r=mixp(l['r'], ((-.34, -.10, hz+.28), (-.9, .4, 1.2)), up_))
            h.pose(off=o, bone=b, reach=l)
        T1 = 1.38; d = min(t, T1)*sp*(1.)+.35; (x, y, zz), yw, L_ = along(NP, min(d, 3.9)); k = ease(T1-.30, T1+.05, t); n.root.location = (x, y, zz+.022); n.root.rotation_euler = (0, 0, R(yw*(1-k)-14*k)); o, b, l = run(n, t); o2, b2, l2 = stance(n, t, 1, .6, amp=1.3); g = math.sin((t-1.2)*2*math.pi*1.7); arm = {'r': mixp(((-.26, -.40, 1.10+.07*g), (-.8, .4, .9)), ((-.235, .02, .98), (-.8, .35, 1.1)), ease(1.7, 1.95, t)), 'l': mixp(((.26, -.40, 1.12+.07*g), (.8, .4, .9)), ((.46, -.42+.05*g, 1.50+.03*g), (.8, .3, 1.0)), ease(1.7, 1.95, t))}
        bn = {}
        for q in set(b)|set(b2): u, v = b.get(q, (0, 0, 0)), b2.get(q, (0, 0, 0)); bn[q] = v if isinstance(v, np.ndarray) and k > .5 else u if isinstance(u, np.ndarray) else tuple(np.array(u)*(1-k)+np.array(v)*k) if not isinstance(v, np.ndarray) else u
        bn['spine_02'] = tuple(np.array(bn['spine_02'])+np.array((9*k, 0, 0))); bn['head'] = tuple(np.array(bn['head'])*(1-k)+np.array((6+4*g, 0, -8+34*ease(1.75, 2.0, t)))*k); bn.update({**n.hand('l', 14), **n.hand('r', 14)} if k > .5 else {}); r = {q: mixp(l[q], {**l2, **arm}[q], k) for q in l}; n.pose(off=tuple(np.array(o)*(1-k)+np.array(o2)*k), face=mix(sc_(SMILE, .4), {'browInnerUp': .4}, speak('z2', t)), bone=bn, reach=r)
        f = fz(B, 1); pz = B.J[B.B['pelvis']][2]; recline(B, t, f, pz, ease(.35, .8, t), ease(1.0, 1.35, t)); e = ease(.3, 2.6, t); look(cam, tuple(np.array(CAMW[0])+np.array((.10, .5, .0))*e), tuple(np.array(CAMW[1])+np.array((.10, 0, -.42))*e), CAMW[2]+1*e, (0, -3, 1.6), 9); out.setup(sc, 6, 190)
    return up
M7 = 16/24                                                               # one way of killing time
def z7(sc, cam):
    """he waits, stranger and stranger. five places, each its own frame: guitar, coffee, matkot against their door, a party for one, and on his head when they shout again."""
    V = Village(people=False); lan = lonely(V); morning(V); [setattr(b.o, 'hide_render', True) for b in V.S[1:]]; S = Sky(sc, disc=2.0, clouds=.6, seed=1.3); z = V.z; day(V, S, 5.0); lan.data.energy = 60; bpy.data.materials['lanw'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 11; bulb0 = V.S[0]
    h = boy(False); lamp, le = headlamp(h, 40, True); hz = h.J[h.B['head']][2]; top = float(h.P0[:, 2].max()); f = fz(h, 1); pz = h.J[h.B['pelvis']][2]
    def grp(o): q = [o]; [q.extend(c.children) for c in q]; return q
    gt = guitar(); gt.parent = h.root; G = grp(gt); mt = matka('#c8452e'); hold(h, 'hand_r', mt, (-.05, -.05, -.10), (150, 0, -30)); MT = grp(mt); bl = meshob('mball', ball(18, 10)[0]*.05, ball(18, 10)[1], mat('ballm', '#ffd23a', .5, emit=.35)); fj = empty('fin2'); g_f = Geo(); me_ = mat('alu', '#a8a49a', .35, metal=.9); [g_f.rod((0, 0, a_), (0, 0, b_), r1_, me_, 24, r2_) for a_, b_, r1_, r2_ in ((0, .085, .05, .042), (.085, .11, .042, .05))]; g_f.rod((.045, 0, .10), (.20, 0, .13), .007, mat('blk', '#111111', .5), 6); g_f.build('pot2', fj); FJ = grp(fj); sp = spoon(); hold(h, 'hand_r', sp, (-.02, -.05, -.05), (190, 0, 0)); [setattr(q, 'scale', (.55, .55, .55)) for q in sp.children]; SP = grp(sp); BL = [bl]; fj.scale = (1.35, 1.35, 1.35); [setattr(q, 'hide_render', False) for q in FJ]
    key = area((0, 0, 0), (0, 0, 1), 0, 1.2, (1, .8, .6), 'key7'); rim = area((0, 0, 0), (0, 0, 1), 0, .8, (.5, .7, 1), 'rim7'); pa = area((-3.4, -5.6, 2.8), (.1, -4.2, 1.2), 0, .7, (1, .12, .55), 'pa'); pb = area((3.4, -5.0, 2.6), (.1, -4.2, 1.2), 0, .7, (.10, .55, 1), 'pb'); pc_ = area((.2, -2.0, 4.2), (.1, -4.2, 1.2), 0, .6, (.35, 1, .35), 'pc'); dl = area((1.15, 2.0, z+1.5), (1.0, -2.6, z+.2), 0, .5, (1, .62, .28), 'doorl'); rl = point((1.05, 2.4, z+1.6), 0, (1, .60, .28), .15)
    def lit(o, loc, tgt, e, col): o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.data.energy = e; o.data.color = col
    def only(*g):
        for q in (G, MT, FJ, SP, BL): [setattr(o, 'hide_render', all(q is not k for k in g)) for o in q]
    def up(t):
        k = min(4, int(t/M7+1e-4)); u = t-k*M7; [setattr(o.data, 'energy', 0) for o in (key, rim, pa, pb, pc_, dl, rl)]; bulb0.on(1); V.D[1].rotation_euler = (0, 0, 0); V.f['p'].location = (0, 0, -80); h.root.rotation_euler = (0, 0, 0); lamp.energy = 40
        if k == 0:                                                             # the guitar, on their steps
            only(G); sx, sy, sz = -.35, -3.14, .43; h.root.location = (sx, sy, 0); h.root.rotation_euler = (0, 0, R(-10)); gt.location = (-.04, -.30, sz+.30); gt.rotation_euler = (R(-8), R(62), R(8)); g_ = math.sin(2*math.pi*u*6); bob = abs(math.sin(math.pi*u*3))
            h.pose(off=(0, .02, sz+.09-pz), face=SMILE, bone={'spine_01': (6, 0, 0), 'spine_02': (6+3*bob, 0, 0), 'head': (-2+9*bob, 6, 14), **h.hand('l', 45), **h.hand('r', 25)}, reach={'fl': ((.20, -.42, f+.03), (.3, -1.2, .9)), 'fr': ((-.17, -.46, f+.03+.05*bob), (-.2, -1.2, .9)), 'l': ((.40, -.37, sz+.53), (.85, .1, .35)), 'r': ((-.10, -.44, sz+.30+.07*g_), (-.75, .1, .75))})
            lit(key, (-2.6, -5.4, 2.6), (sx, sy, 1), 45, (1, .72, .45)); lit(rim, (1.4, -1.6, 2.7), (sx, sy, 1), 30, (1, .55, .25)); look(cam, (-1.9+.25*u, -6.3, 1.25), (-.33, -3.2, 1.10), 47, (-.35, -3.3, 1.1), 5)
        elif k == 1:                                                           # black coffee, a whole fire for one
            only(FJ); x, y = .15, -4.55; h.root.location = (x, y, .03); h.root.rotation_euler = (0, 0, R(28)); o, r = sit(h); a = R(28); fx, fy = x+math.sin(a)*.66, y-math.cos(a)*.66; V.f['p'].location = (fx, fy, .0); V.f['p'].scale = (.52, .52, .52); fj.location = (fx, fy, .27+.012*math.sin(t*19)); fj.rotation_euler = (R(5*math.sin(t*15)), 0, R(172)); q = 2*math.pi*u*2.4
            for i, o_ in enumerate(V.f['fl']): o_.scale = (1+.12*math.sin(9*t+i), 1, .8+.2*math.sin(13*t+i*2))
            V.f['l'].data.energy = 60*(1+.15*math.sin(31*t)); h.pose(off=o, face=FLAT, bone={'spine_02': (16, 0, 0), 'head': (12, 0, 4*math.sin(q)), **h.hand('r', 45), **h.hand('l', 30)}, reach={**r, 'r': ((-.25, -.47, .49+.012*math.sin(t*19)), (-.75, .0, .45)), 'l': ((.30, -.30, .30), (.8, .1, .3))})
            lit(rim, (-1.4, -2.9, 2.2), (x, y, .8), 40, (.5, .68, 1)); look(cam, (2.75-.3*u, -6.9, .85), (.27, -4.75, .78), 50, (x, y, .7), 5)
        elif k == 2:                                                           # matkot against the door they sleep behind
            only(MT, BL); x, y = 1.02, -1.35; h.root.location = (x, y, z+.022); h.root.rotation_euler = (0, 0, R(172)); o, b, l = stance(h, u, 1, .3, wide=.08); ph = (u/M7*2+.25) % 1; sw = math.exp(-(ph/.13)**2)+math.exp(-((ph-1)/.16)**2); w_ = ph*2 if ph < .5 else 2-ph*2; bl.location = (x+.50-.06*w_, y+.50+w_*(.86-y-.50), z+1.22+.32*math.sin(math.pi*w_)*(1 if ph < .5 else .8))
            h.pose(off=o, face={}, bone={**b, 'spine_02': (6, 0, -14+26*sw), **h.hand('r', 60), **h.hand('l', 20)}, reach={**l, 'r': ((-.47+.06*sw, -.30-.24*sw, 1.12+.14*sw), (-.9, .4, .9)), 'l': ((.38, -.22, 1.12), (.9, .3, .8))})
            lit(key, (-1.6, -4.6, 3.2), (x, y, z+1), 60, (1, .75, .5)); look(cam, (1.98-.2*u, -5.0, z+1.65), (1.20, -.4, z+1.05), 46, (x, y, z+1), 5)
        elif k == 3:                                                           # a party for one
            only(); h.root.location = (.1, -4.2, .03); h.root.rotation_euler = (0, 0, R(18*math.sin(t*4))); bt = int(u*6); dance(h, t, 1.5); c = bt % 3; [setattr(o.data, 'energy', e) for o, e in ((pa, 170 if c != 1 else 25), (pb, 170 if c != 0 else 25), (pc_, 130 if c == 1 else 20))]; bulb0.on(1.6 if bt % 2 else .5); lamp.energy = 160; look(cam, (.75-.5*u, -8.3, .55), (.08, -4.2, 1.32), 47, (.1, -4.2, 1.2), 4, roll=-6+12*u)
        else:                                                                  # on his head, and they shout from behind the door
            only(); u = t-4*M7; cr = ease(.17, .30, u)*(1-ease(1.50, 1.60, u)); sh = ease(.18, .30, u); fall = ease(1.36, 1.75, u); x, y = .06, -1.05; wb = math.sin(2*math.pi*u*(1.1+1.4*sh))*(4+7*sh*math.exp(-max(0, u-.3)*1.6)); tilt = wb-34*fall
            V.D[1].rotation_euler = (0, 0, R(38*cr)); dl.data.energy = 170*cr; rl.data.energy = 90*cr; h.root.rotation_euler = (R(180+2*math.sin(u*5)), R(tilt*.55), R(180)); h.root.location = Vector((x+.10*fall, y, z+.03))-h.root.rotation_euler.to_matrix()@Vector((0, 0, top)); s_ = math.sin(2*math.pi*u*1.7)
            h.pose(off=(0, 0, 0), face=mix(FLAT, blink(u, (.32, .9))), bone={'pelvis': (0, tilt*.35, 0), 'spine_01': (0, tilt*.25, 0), 'head': (-8, 0, -20*sh*(1-fall)), '=foot_l': (55, 0, 10), '=foot_r': (55, 0, -10), **h.hand('l', 8), **h.hand('r', 8)}, reach={'l': ((.34, -.20, top-.03), (.75, .05, top-.42)), 'r': ((-.34, -.20, top-.03), (-.75, .05, top-.42)), 'fl': ((.15+.05*s_, -.10-.16*sh*s_-.3*fall, f+.05), (.2, -2, .6)), 'fr': ((-.15+.03*s_, .02+.18*sh*s_+.1*fall, f+.10+.10*sh), (-.2, -2, .6))})
            lit(key, (-2.0, -5.0, 2.9), (x, y, z+.9), 85, (1, .74, .48)); look(cam, (.75, -6.1+.15*u, z+1.42), (.52, -.6, z+1.08), 45, (x, y, z+.8), 6)
        out.setup(sc, 4, 190)
    return up
SL = .34
def z3(sc, cam):
    """up the ridge in a line, against the low sun, the one who waited last."""
    S = Sky(sc, disc=2.1, clouds=.75, seed=3.1); S.sun.visible_glossy = False; w = sea(); bay(); S.set(SUN, 4, k=1.8); hf = lambda x, y: -SL*np.asarray(x, float)+.06*np.sin(np.asarray(x)*2.1)+.04*np.sin(np.asarray(x)*5.3+np.asarray(y)*3)-.35*np.maximum(0, -np.asarray(y, float)-1.0)**1.5; nx, ny = 300, 90; X = np.linspace(-14, 14, nx); Y = np.linspace(-6, 8, ny); x, y = np.meshgrid(X, Y); meshob('rock', np.stack([x, y, hf(x, y)], -1).reshape(-1, 3), [(j_*nx+i, j_*nx+i+1, (j_+1)*nx+i+1, (j_+1)*nx+i) for j_ in range(ny-1) for i in range(nx-1)], mat('rockg', '#5b5143', .9, 1., 7, detail=9, var=.7)); grass(30000, (-12, 12, -1.4, 5), hf, lambda a, b: np.sin(a*1.9+1)+np.sin(b*2.3+a)+.5*np.sin(a*5+b*3) > -.5, .17, '#6b7a3a', 1, .0034); fl = area((0, 8, 5), (0, 0, 1), 300, 5, (.62, .70, 1), 'fill'); rims = [area((x_, -4.6, 3.5), (x_*.3, 0, 1.2), 420, 1.6, (1, .50, .20), 'rim') for x_ in (-3.6, 3.4)]; [setattr(q, 'visible_glossy', False) for q in rims]
    P = [(neighbor(False), -1.50, 0.), (noa(False), -.72, .37), (tall(False), .14, .61), (big(False), 1.24, .12), (boy(True, burnt=True), 2.35, .83)]; headlamp(P[4][0], 10); v = 4*.42*1.45
    def up(t):
        for i, (h, x0, ph) in enumerate(P):
            x_ = x0+1.0-v*t*1.05; h.root.location = (x_, -.15*(i % 2), float(hf(x_, 0))+.03); h.root.rotation_euler = (0, 0, R(-90)); o, b, l = run(h, t+ph, lean=20 if i == 4 else 15)
            if i == 4: l.update({'l': STRAPS['l']}); b.update(h.hand('l', 45))
            if i == 0: hz = h.J[h.B['head']][2]; l['l'] = ((.20, -.42, hz+.22), (.8, .1, 1.1))
            a = math.degrees(math.atan(SL)); b['=foot_l'] = (b['=foot_l'][0]+a*.6, 0, b['=foot_l'][2]); b['=foot_r'] = (b['=foot_r'][0]+a*.6, 0, b['=foot_r'][2]); h.pose(off=o, bone=b, reach=l)
        c = .98-v*t*.92; look(cam, (c, 9.0, SL*-c+1.7), (c-.25, -4, SL*-c+2.55), 40, (c, 0, 1.4), 8); out.setup(sc, 6, 2100)
    return up
def phone():
    """the real trip screen in a phone (from s8 of the first Reel)."""
    p = empty('phone', (0, 0, 0)); p.scale = (.95, .95, .95); W_, H_ = .0745*4, .1610*4; r_ = .012*4
    def rr(w, hh, r, k=12): return [(sx*(w/2-r)+r*math.cos(a), sz*(hh/2-r)+r*math.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians(np.linspace(a0, a0+90, k))]
    O = rr(W_, H_, r_); m = len(O); bz, sd = mat('bez', '#050507', .12, coat=1.), mat('titan', '#8d8f94', .28, metal=1.); bo = meshob('body', [(x, y, z) for y in (-.016, .016) for x, z in O], [tuple(range(m)), tuple(range(m, 2*m))[::-1]]+[(i, m+i, m+(i+1) % m, (i+1) % m) for i in range(m)], sd, False, p); md = bo.modifiers.new('b', 'BEVEL'); md.width = .006; md.segments = 4; md.limit_method = 'ANGLE'
    O2 = rr(W_-.010, H_-.010, r_-.005); meshob('bz', [(x, -.0168, z) for x, z in O2], [tuple(range(m))], bz, False, p); w3, h3 = W_-.026, H_-.026; O3 = rr(w3, h3, r_-.012); ob = meshob('scr', [(x, -.0172, z) for x, z in O3], [tuple(range(m))], picmat('screen', os.path.join(HERE, 'screen.png'), 1.15, .25), False, p); uv = ob.data.uv_layers.new(name='uv')
    for li, lo in enumerate(ob.data.loops): x, _, z = ob.data.vertices[lo.vertex_index].co; uv.data[li].uv = (x/w3+.5, z/h3+.5)
    meshob('isl', [(x*.30+0, -.0176, z*.030+H_/2-.036) for x, z in rr(.25, 1, .12)], [tuple(range(m))], mat('isl', '#000000', .3), False, p); [boxob('btn', (.004, .010, l_), (s_*(W_/2+.001), 0, zz), sd, .0015, parent=p) for s_, l_, zz in ((1, .075, .10), (-1, .045, .14), (-1, .045, .08))]; return p
def z5(sc, cam):
    """the phone comes up in front of the dark summit, everyone still standing there."""
    UP = z4(sc, cam); p = phone(); a1 = area((-.9, 9.6, 3.3), (0, 8.1, 2.3), 10, .5, (1, .78, .55), 'pk'); a2 = area((1.2, 7.4, 3.0), (0, 8.1, 2.3), 26, .5, (.5, .7, 1), 'pr'); [setattr(a_, 'visible_glossy', True) for a_ in (a1, a2)]
    def up(t):
        UP(6.2+t*.3); q = 1-(1-min(1, t/.7))**3; c = np.array((-.14, 8.58, 2.35)); p.location = (-.14, 7.58, 2.22-.62*(1-q)+.006*wob(t, .5)); p.rotation_euler = (R(4*wob(t, .4)), 0, R(180-190*(1-q)+14*math.cos(2*math.pi*t*.36+.4))); k = ease(.7, 2.3, t); look(cam, tuple(c), (-.14, 7.58, 2.30+.056*k), 36.5+10.5*k, (-.14, 7.60, 2.3), 1.0); out.setup(sc, .5, 2100)
    return up
CAM0 = ((.30, -9.7, 2.55), (.06, -2.0, 1.86), 36)
def cup(col): g = Geo(); g.rod((0, 0, -.05), (0, 0, .06), .034, mat('cup'+col, col, .35, coat=.4), 14, .040); return g.build('cup', smooth=True)
def z0(sc, cam):
    """night. he stands on the porch steps with five fingers up, they sit round the fire with their backs to us and swear they will be up."""
    V = Village(people=False); lonely(V).data.energy = 26; bpy.data.objects['lan'].hide_render = True; [b.on(1) for b in V.S[:2]]; V.S[2].o.hide_render = True; [setattr(l.data, 'energy', 0) for l in V.S[2].lamps]; bpy.data.materials['inside'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.6; [setattr(l.data, 'energy', 30) for _, l in V.hill]; S = Sky(sc, disc=1., clouds=.5, seed=1.3); S.set(-14, 200); z = V.z; V.f['p'].location = (-.05, -4.35, 0); V.f['p'].scale = (.8, .8, .8)
    h = boy(False, loc=(.12, -2.25, z), yaw=2); h.root.location.z = z+.022; Q = [(neighbor(False), 1.16, -5.05, 158, 'r', '#d9d4c8'), (noa(False), .44, -5.75, 176, 'l', '#d8486a'), (tall(False), -.46, -5.60, 190, 'r', '#2f9a8c'), (big(False), -1.20, -4.80, 212, 'l', '#e8b23a')]; cs = []
    for q, x, y, yw, sd, c in Q: q.root.location = (x, y, float(gz(x, y))); q.root.rotation_euler = (0, 0, R(yw)); o = cup(c); hold(q, 'hand_'+sd, o, ((.03 if sd == 'l' else -.03), -.06, -.09), (0, 0, 0))
    area((-3.5, -8.5, 4.5), (0, -5, 1), 260, 1.2, (.44, .62, 1), 'mn0'); area((4, -8.0, 3.5), (.3, -5.2, .8), 90, 1.2, (.50, .66, 1), 'mn1'); k0 = area((.5, -4.6, 1.2), (.12, -2.25, 2.1), 34, .5, (1, .62, .30), 'k0'); k0.visible_glossy = False
    def up(t):
        u = t-OPEN; S1 = lambda f, p=0: math.sin(2*math.pi*(t*f+p)); k = 1+.16*S1(3.1)+.10*S1(5.3, .3); V.f['l'].data.energy = V.f['e']*k; k0.data.energy = 34*k
        for i, o in enumerate(V.f['fl']): o.scale = (1+.12*S1(4.1, i*.3), 1+.12*S1(3.3, i*.2), 1+.20*S1(3.7+i*.4, i*.37)); o.rotation_euler = (R(5*S1(2.3, i*.2)), R(6*S1(2.9, i*.31)), i+t*1.5)
        five = ease(-.35, -.08, u)*(1-ease(1.45, 1.75, u)); wag = ease(1.7, 1.95, u)*(1-ease(2.75, 3.0, u)); g = math.sin(2*math.pi*u*2.1); sg = ease(.35, .8, t)*(1-ease(1.3, 1.7, t)); o, b, l = stance(h, t, -1, .2); hz = h.J[h.B['head']][2]
        R_ = mixp(mixp(rest_arm(h, 'r', t, .4), ((-.36, -.24, hz+.10+.02*g), (-.8, .2, 1.05)), five), ((-.34, -.44, 1.52+.06*g), (-.85, .2, .95)), wag); L_ = mixp(rest_arm(h, 'l', t), ((.10, -.02, hz+.12), (.9, .15, 1.35)), sg)          # closing line: he scratches his head
        h.pose(off=o, face=speak('z0', t), bone={**b, 'spine_02': (b['spine_02'][0]+3*wag, b['spine_02'][1], b['spine_02'][2]), 'head': (3+6*sg+3*g*(five+wag)*.6, 5*sg, 10*S1(.45)*(1-sg)), **h.hand('l', 35), **(h.hand('r', 3, 0, 14) if five > .5 else h.hand('r', (8, 80, 80, 80), 50) if wag > .5 else h.hand('r', 30))}, reach={**l, 'l': L_, 'r': R_})
        ch = ease(2.62, 2.80, u)*(1-ease(3.55, 3.9, u))+.0
        for i, (q, x, y, yw, sd, c) in enumerate(Q):
            p = i*.23; o, r = sit(q); top = q.J[q.B['head']][2]-q.J[q.B['pelvis']][2]+.13; kk = 1 if sd == 'l' else -1; ot = 'r' if sd == 'l' else 'l'; cc = min(1, max(0, ch*1.0)); hop = .05*abs(math.sin(math.pi*(u-2.6)*2.6))*cc; idle = ((kk*.22, -.34, .50+.02*S1(.5, p)), (kk*.7, .1, .3)); hi = ((kk*(.24+.05*S1(1.6, p)), -.16, top+.30+hop), (kk*.8, .2, top+.2)); lo = ((-kk*.24, -.30, .34), (-kk*.7, .2, .3)); hi2 = ((-kk*.30, -.14, top+.18+hop), (-kk*.8, .2, top+.1)) if i % 2 else lo; dr = max(0, math.sin(2*math.pi*(t*.22+p*1.3)))**8*(1-cc); sip = ((kk*.05, -.17, top-.02), (kk*.6, .1, top-.35))
            q.pose(off=(o[0], o[1], o[2]+hop*.5), face=SMILE, bone={'spine_02': (9-8*cc, 4*S1(.31, p), 0), 'head': (-14+4*S1(.4, p)-6*cc, 5*S1(.37, p*2), 14*S1(.21, p*1.7)*(1-cc)), **q.hand(sd, 50, 30), **q.hand(ot, 12 if i % 2 and cc > .3 else 30)}, reach={**r, sd: mixp(mixp(idle, sip, dr), hi, cc), ot: mixp(lo, hi2, cc)})
        q = ease(.7, OPEN, t) if t < OPEN else 1-ease(OPEN+.35, OPEN+2.75, t); mx = lambda a, b: tuple(np.array(a)*(1-q)+np.array(b)*q); look(cam, tuple(np.array(mx(CAM0[0], (.24, -9.1, 2.50)))+np.array((.02*wob(t, .2), 0, .01*wob(t, .25, .3)))), mx(CAM0[1], (.10, -2.0, 1.98)), CAM0[2]+6*q, (.1, -2.6, 1.8), 6.3); out.setup(sc, 4, 60)
    return up
SHOTS = dict(z0=(z0, 6.), z1=(z1, 6.5), z2=(z2, 3.), z3=(z3, 1.3), z4=(z4, 6.), z6=(z6, 4.), z5=(z5, 2.6), z7=(z7, 4.6))
if __name__ == '__main__': SH.SHOTS.clear(); SH.SHOTS.update(SHOTS); SH.main()
