"""python3 shots.py SHOT OUTDIR W H SPP t,t,t   (times inside the shot). Every shot = a set-up plus update(t)."""
import sys, os, time
from village import *
import out
def device(sc):
    if os.environ.get('DEV') != 'GPU': return
    pr = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try: pr.compute_device_type = kind
        except TypeError: continue
        pr.refresh_devices()
        if any(d.type == kind for d in pr.devices): [setattr(d, 'use', d.type == kind) for d in pr.devices]; sc.cycles.device = 'GPU'; sc.cycles.denoising_use_gpu = True; print('GPU', kind, flush=True); return
    raise SystemExit('NO GPU')
FED = {'eyeBlinkLeft': .17, 'eyeBlinkRight': .17, 'browDownLeft': .35, 'browDownRight': .35, 'mouthPressLeft': .35, 'mouthPressRight': .35, 'mouthFrownLeft': .3, 'mouthFrownRight': .3}
def dance(h, t, f=1.1, p=0., hands='up'):
    """after-army party dancing: bounce, shoulders, hands in the air."""
    b = abs(math.sin(math.pi*(t*f*2+p))); w = math.sin(2*math.pi*(t*f+p)); z = h.J[h.B['head']][2]; f0 = fz(h, 1); a = h.J[h.B['foot_l']][0]
    r = {'fl': ((a+.05, 0, f0+.03*max(0, w)), (a+.2, -2, .6)), 'fr': ((-a-.05, -.03, f0+.03*max(0, -w)), (-a-.2, -2, .6))}
    if hands == 'up': r.update(l=((.30+.10*w, -.16, z+.20+.06*b), (.8, .1, 1.2)), r=((-.30+.10*w, -.16, z+.16+.06*b), (-.8, .1, 1.2)))
    elif hands == 'one': r.update(l=((.24+.10*w, -.24, z+.18+.06*b), (.8, .1, 1.2)), r=rest_arm(h, 'r', t, .2, .06, .12))
    h.pose(off=(.05*w, 0, -.05-.05*b), bone={'pelvis': (0, 6*w, 0), 'spine_01': (3, -5*w, 0), 'spine_02': (3, -5*w, 6*w), 'head': (-6+5*b, 8*w, 0), '=foot_l': (0, 0, 12), '=foot_r': (0, 0, -12), **h.hand('l', 12), **h.hand('r', 12)}, reach=r)
# ================================================================ s0: he has had enough (the end of the loop runs into the opening)
def s0(sc, cam):
    """0..2.2 = closing part, 2.2..4.2 = opening line."""
    V = Village(people=False); x, y = .0, -5.0; h = hero(False, loc=(x, y, 0), yaw=0); B = big(False, loc=(-.47, y+.24, 0), yaw=13); T = tall(False, loc=(.45, y+.32, 0), yaw=-11); S_ = shir(False, loc=(.16, y+1.5, 0), yaw=0); L = noa(False, loc=(-.95, y+1.7, 0), yaw=10); K = slim(True, loc=(1.0, y+1.9, 0), yaw=-14)
    area((-1.3, y-1.9, 2.4), (x, y+.1, 1.62), 62, .5, (1, .76, .54), 'key'); area((1.6, y+1.0, 2.4), (x, y, 1.6), 55, .5, (.40, .62, 1), 'rimc'); area((.5, y-1.6, 1.3), (x, y, 1.6), 4, .8, (1, .8, .65), 'fill'); point((0, y+2.0, 2.9), 16, r=.3)
    V.f['p'].location = (1.6, y+1.6, 0); [b.on(.45) for b in V.S]; area((-2.4, y+1.2, 2.6), (-.5, y+1.6, 1.4), 95, .4, (1, .18, .62), 'party1'); area((2.4, y+2.2, 2.6), (.6, y+1.8, 1.4), 150, .4, (.15, .55, 1), 'party2')
    e = h.eyec; c0 = (x+.02, y-2.15, 1.66); T0 = 2.2; LINE = 'AIOAAOMIIAEIM'
    def up(t):
        u = t-T0; o, b, l = stance(h, t, -1, .1); sh = 5.5*math.exp(-((t-.62)/.10)**2)+2.5*math.exp(-((t-.95)/.12)**2)                     # the shove from behind
        sigh = ease(1.05, 1.5, t)*(1-ease(1.6, 2.1, t)); f = mix(FED, blink(t, (.66, 3.95)), sc_({'eyeBlinkLeft': .75, 'eyeBlinkRight': .75, 'browInnerUp': .4, 'cheekPuff': .5, 'mouthFunnel': .3}, sigh), sc_({'browInnerUp': .5, 'browDownLeft': -.3, 'browDownRight': -.3}, ease(2.2, 2.5, t)*(1-ease(3.9, 4.2, t))), talk(t, LINE, T0+.12, 1.45, .85))
        yaw = -16*(1-ease(1.9, 2.3, t))+0; yaw = yaw if t < 4.0 else -16*ease(4.0, 4.2, t)*.0
        h.pose(off=o, reach={**l, 'l': rest_arm(h, 'l', t), 'r': rest_arm(h, 'r', t, .4)}, face=f, gaze=((yaw*-.3)+(0 if t > 1.9 else 4), -3 if sigh < .3 else -12), bone={**b, 'spine_03': (sh, 0, 0), 'neck_01': (sh*.6+5*sigh, 0, yaw*.4), 'head': (-sh*.5+7*sigh+1.5*math.sin(u*7)*(0 < u < 1.6), 2*wob(t, .3), yaw*.6), **h.hand('l', 25), **h.hand('r', 25)})
        bt = 5/3; w = math.sin(2*math.pi*(t*bt/2)); b2 = abs(math.sin(math.pi*t*bt)); hug = math.exp(-((t-.62)/.12)**2)                                    # they sing on the beat, he is in the middle
        LINE2 = 'AOAAEAOAAEAOAAE'; sing = mix(sc_(SMILE, .9), {'eyeSquintLeft': .6, 'eyeSquintRight': .6, 'browInnerUp': .5, 'jawOpen': .12+.42*b2})
        o_, b_, l_ = stance(B, t, 1, .4); z = B.J[B.B['head']][2]; B.pose(off=(o_[0]+.03*w+.03*hug, o_[1], o_[2]-.03*b2), face=sing, bone={**b_, 'spine_02': (3, 3*w+4*hug, 0), 'head': (-10+6*b2, 6*w, 8), **B.hand('l', 25), **B.hand('r', 15)}, reach={**l_, 'l': ((.55, .03, 1.40), (.6, .5, 1.0)), 'r': ((-.34+.08*w, -.20, z+.16+.05*b2), (-.9, .1, 1.2))})
        o_, b_, l_ = stance(T, t, -1, .8); z = T.J[T.B['head']][2]; T.pose(off=(o_[0]+.03*w, o_[1], o_[2]-.05-.03*b2), face=sing, bone={**b_, 'spine_02': (4, 3*w-3, 0), 'head': (-4+6*b2, 6*w-6, -8), **T.hand('r', 25), **T.hand('l', 15)}, reach={**l_, 'r': ((-.50, .0, 1.42), (-.6, .5, 1.0)), 'l': ((.34+.08*w, -.20, z+.12+.05*b2), (.9, .1, 1.2))})
        for q, p_ in ((S_, .0), (L, .5), (K, .25)): dance(q, t, bt/2, p_); q.pose(face=LAUGH)
        look(cam, (c0[0]+.01*wob(t, .2), c0[1], c0[2]+.006*wob(t, .25, .3)), (x+.0, y, 1.71), 46.5, (x, y-.06, e[2]), 2.2)
        out.setup(sc, .5, 26)
    return up
# ================================================================ the way there
def chair(h, t, seat=.47, seed=0.):
    z = h.J[h.B['pelvis']][2]; f = fz(h, 1); return (0, .02, seat+.09-z), {'fl': ((.13, -.46, f), (.16, -1.2, .9)), 'fr': ((-.13, -.46, f), (-.16, -1.2, .9))}
def planeseat(x, col='#27375a', parent=None):
    m = mat('seat'+col, col, .8, .4, 500, sheen=.3); k = mat('head', '#c8ccd2', .85, .3, 500); g = empty('seat', (x, 0, 0)); boxob('b', (.47, .13, .78), (0, .20, .84), m, .05, (-8, 0, 0), g, 1); boxob('q', (.47, .48, .13), (0, -.06, .43), m, .05, parent=g, sub=1); boxob('hr', (.40, .05, .24), (0, .155, 1.20), k, .02, (-8, 0, 0), g); boxob('arm', (.05, .40, .05), (.255, -.02, .66), mat('arm', '#1a1d24', .5), .015, parent=g); return g
def s1(sc, cam):
    """middle seat, eleven hours."""
    [planeseat(x) for x in (-1.04, -.52, 0, .52, 1.04)]; [planeseat(x, '#22304e').__setattr__('location', (x, .85, 0)) for x in (-1.04, -.52, 0, .52, 1.04)]; wl = mat('cabin', '#b9bec6', .5, 0); boxob('ceil', (5, 4, .1), (0, 1, 2.12), wl, .02); boxob('bin', (5, .5, .4), (0, 1.1, 1.95), wl, .1); boxob('back', (5, .1, 3), (0, 2.6, 1), mat('cab2', '#39404d', .7), 0)
    for x in (-.9, 0, .9): boxob('sg', (.10, .02, .05), (x, .84, 1.86), mat('seatbelt', '#ffb24a', .5, emit=5), .005)
    h = hero(False, loc=(0, 0, 0)); B = big(False, loc=(-.52, 0, 0), yaw=4); A = Human('aunt', skin='#d0a07c', lashes=True, loc=(.52, 0, 0), yaw=-6); hair(A, 'curly', '#7a3b22', 20000); A.brows(thick=.7); tee(A, '', fab=patterned('fl2', '#5a3f7a', ('#e8b0c0', '#f2d9a0', '#8fc0b0'), 4, 'flower')); shorts(A, '#2a2f3a', to=-.4)
    area((.1, -.7, 2.0), (0, -.1, 1.2), 16, .10, (1, .86, .66), 'read'); area((2.2, -1.4, 1.7), (0, 0, 1.1), 42, .5, (.35, .52, 1), 'night'); area((-1.6, 1.2, 1.9), (0, .2, 1.2), 22, .4, (.9, .5, .8), 'cab')
    def up(t):
        q = .004*wob(t, 5.5)+.003*wob(t, 9, .4)
        o, l = chair(h, t); h.pose(off=(o[0], o[1], o[2]+q), face=mix(FED, sc_({'eyeWideLeft': .7, 'eyeWideRight': .7, 'eyeBlinkLeft': -.3, 'eyeBlinkRight': -.3}, 1), blink(t, (.42,))), gaze=(0, 0), bone={'clavicle_l': (0, -9, 0), 'clavicle_r': (0, 9, 0), 'spine_02': (4, 0, 0), 'head': (4, 0, 0)}, reach={**l, 'l': ((.11, -.36, .60), (.3, .4, .5)), 'r': ((-.11, -.36, .60), (-.3, .4, .5))})
        br = 1.5*math.sin(2*math.pi*t*.5); o, l = chair(B, t); B.pose(off=(o[0]+.02, o[1], o[2]+q), face={'eyeBlinkLeft': 1, 'eyeBlinkRight': 1, 'jawOpen': .32+.05*br/1.5, 'mouthFunnel': .1}, bone={'spine_01': (0, 5, 0), 'spine_02': (3+br, 8, 0), 'spine_03': (0, 6, 0), 'neck_01': (4, 14, 0), 'head': (4, 20+br, -8)}, reach={**l, 'l': ((.12, -.30, .66), (.5, .3, .5)), 'r': ((-.16, -.28, .66), (-.5, .3, .5))})
        o, l = chair(A, t); A.pose(off=(o[0]-.02, o[1], o[2]+q), face={'eyeBlinkLeft': 1, 'eyeBlinkRight': 1, 'jawOpen': .16, 'mouthSmileLeft': .3, 'mouthSmileRight': .3}, bone={'spine_01': (0, -6, 0), 'spine_02': (2-br, -9, 0), 'spine_03': (0, -7, 0), 'neck_01': (4, -14, 0), 'head': (4, -20-br, 8)}, reach={**l, 'l': ((.14, -.30, .62), (.5, .3, .5)), 'r': ((-.12, -.32, .62), (-.5, .3, .5))})
        look(cam, (.0+q, -1.80+.10*t, 1.36+q), (0, 0, 1.24), 50, (0, -.05, 1.2), 2.8); out.setup(sc, .5, 12)
    return up
def s2(sc, cam):
    """night bus, cheek on the glass."""
    pn = mat('bus', '#1f4a5a', .35, 0, coat=.6); tr = mat('trim', '#0e1114', .5); W_, H_ = 1.05, .92; zc = 1.28
    for a in ((4, .06, .9, 0, zc-H_/2-.45), (4, .06, .7, 0, zc+H_/2+.35)): boxob('pan', (a[0], a[1], a[2]), (a[3], 0, a[4]), pn, .01)
    for x in (-1.22, 1.22): boxob('pan', (1.4, .06, H_), (x, 0, zc), pn, .01)
    boxob('stripe', (4, .065, .05), (0, 0, zc-H_/2-.16), mat('stripe', '#e8b23a', .4, coat=.5), .005); [boxob('fr', s_, p_, tr, .02) for s_, p_ in (((W_+.1, .09, .06), (0, 0, zc-H_/2)), ((W_+.1, .09, .06), (0, 0, zc+H_/2)), ((.06, .09, H_), (-W_/2, 0, zc)), ((.06, .09, H_), (W_/2, 0, zc)))]
    boxob('in', (6, .1, 4), (0, 2.4, 1), mat('busin', '#241a33', .8), 0); [boxob('led', (4, .03, .03), (0, 2.3, z), mat('led%s' % c, c, .5, emit=9), .005) for z, c in ((1.95, '#b04aff'), (1.0, '#ff4a9a'))]; [planeseat(x, '#5a2f3a').__setattr__('location', (x, 1.0, 0)) for x in (-.6, .1, .8)]
    cur = mat('curtain', '#a8323a', .9, .3, 300, sheen=.5); V = [(x+W_/2-.24, .13+.025*math.sin(x*95), z) for z in np.linspace(zc-H_/2, zc+H_/2, 12) for x in np.linspace(0, .22, 40)]; meshob('cur', V, [(j_*40+i, j_*40+i+1, (j_+1)*40+i+1, (j_+1)*40+i) for j_ in range(11) for i in range(39)], cur)
    gl = bpy.data.materials.new('drop'); gl.use_nodes = True; b = gl.node_tree.nodes['Principled BSDF']; b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = .02; b.inputs['IOR'].default_value = 1.33; r = random.Random(3); g = Geo(); bv, bf = ball(8, 6)
    for i in range(420): q = r.uniform(.002, .0065)*(1.7 if r.random() < .1 else 1); g.add(bv*(q, q*.45, q*r.uniform(1, 1.7))+(r.uniform(-W_/2, W_/2), -.012, zc+r.uniform(-H_/2, H_/2)), bf, gl)
    dr = g.build('drops', smooth=True); dr.visible_shadow = False
    h = hero(False, loc=(-.06, .33, 0), yaw=58); N_ = [point((0, 0, 0), 0, c, .3) for c in ((1, .25, .5), (.2, .8, 1), (1, .65, .2))]; area((.6, 1.6, 1.8), (0, .3, 1.3), 26, .4, (.7, .35, 1), 'inl'); area((-.4, -2.2, 2.4), (0, .2, 1.3), 10, .6, (.45, .6, 1), 'moonb')
    def up(t):
        q = .010*wob(t, 4.3)+.006*wob(t, 9.1, .2); o, l = chair(h, t); hit = math.exp(-((t-.45)/.05)**2)
        h.pose(off=(o[0], o[1], o[2]+q*.6), face={'eyeBlinkLeft': 1, 'eyeBlinkRight': 1, 'jawOpen': .30, 'mouthLeft': .5, 'cheekPuff': .2, 'browInnerUp': .2}, bone={'spine_01': (0, -4, 0), 'spine_02': (0, -5, 0), 'neck_01': (-2, -9+3*hit, 0), 'head': (-4, -13+7*hit+60*q, -22)}, reach={**l, 'l': ((.10, -.26, .60), (.5, .3, .6)), 'r': ((-.02, -.28, .60), (-.4, .4, .6))})
        for i, p in enumerate(N_): u = ((t*1.25+i*.36) % 1.08)/1.08; p.location = (3.2-6.4*u, -1.7, 2.0-.3*i); p.data.energy = 150*math.sin(math.pi*u)**2
        look(cam, (.25+q*.5, -1.75, 1.36+q), (.0, .2, 1.27), 48, (0, .2, 1.3), 2.4, roll=1.5*wob(t, 1.1)); out.setup(sc, .5, 12)
    return up
def s3(sc, cam):
    """long-tail boat between the rocks, moon on the water."""
    wt = mat('water', '#0a1a22', .06, 0, spec=.8); N, L, b = nodes(wt); tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, .45, 1); n = N.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; n.inputs['Scale'].default_value = 1.5; n.inputs['Detail'].default_value = 5; L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .6; bp.inputs['Distance'].default_value = .10; L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    quad('water', 260, 260, (0, 90, 0), wt, (0, 0, 0)); [karst((x, y, -1), w, z, i+3) for i, (x, y, w, z) in enumerate(((-15, 46, 8, 24), (13, 58, 9, 34), (-3, 88, 10, 30), (30, 80, 13, 40), (-36, 84, 14, 38), (-7.5, 26, 2.4, 8)))]
    bu = [bush(i, r0=1.2) for i in range(2)]; r = random.Random(8); [o_.__setattr__('location', (0, 0, -90)) for o_ in bu]; [inst(r.choice(bu), (x+r.uniform(-w, w)*.55, y-w*.45, z*r.uniform(.35, .97)), r.uniform(0, 360), r.uniform(.8, 2.2)) for x, y, w, z in ((-15, 46, 8, 24), (13, 58, 9, 34), (-7.5, 26, 2.4, 8)) for _ in range(12)]
    mo = meshob('moon', ball(32, 20)[0]*7.5, ball(32, 20)[1], mat('moonm', '#fff1d0', 1., emit=5.5)); mo.location = (-13, 190, 74)
    B = empty('boat', (0, 9, 0)); n_, m_ = 30, 9; V = []
    for i in range(n_+1): u = i/n_*2-1; w = .62*(1-abs(u)**2.6)+.03; up_ = .55*max(0, u-.35)**1.6*2.6+.25*max(0, -u-.5)**1.5; V += [(u*3.6, w*math.sin(a), up_+.42-.50*math.cos(a)*(1-abs(u)**3)) for a in np.linspace(-math.pi/2, math.pi/2, m_)]
    hu = meshob('hull', V, [(i*m_+j_, (i+1)*m_+j_, (i+1)*m_+j_+1, i*m_+j_+1) for i in range(n_) for j_ in range(m_-1)], wood('#6b3f24'), parent=B); md = hu.modifiers.new('s', 'SOLIDIFY'); md.thickness = .05; tubeob('prow', [(3.3, 0, .9), (3.9, 0, 1.5), (4.1, 0, 2.1)], .05, wood('#6b3f24')).parent = B
    for k, c in enumerate(('#e0457a', '#f2c230', '#3fb0a0')): tubeob('rib', [(3.72+.02*k, .06, 1.35-.03*k), (3.70, .10+.03*k, 1.05), (3.66-.03*k, .08, .80-.05*k)], .035, mat('rib'+c, c, .8)).parent = B
    [boxob('seat', (.30, 1.0, .04), (x, 0, .46), wood('#8a6a44'), .01, parent=B) for x in (-1.2, .2, 1.5)]; lamp = point((3.2, 0, 1.55), 60, (1, .6, .28), .08, parent=B); lb = meshob('lan', ball(12, 8)[0]*.09, ball(12, 8)[1], mat('lanm', '#ffb45e', 1., emit=22), parent=B); lb.location = (3.2, 0, 1.45)
    h = hero(False, pack=True, loc=(.95, 0, .10), yaw=40); h.root.parent = B; hk = area((3.6, -2.2, 2.6), (.95, 0, 1.4), 70, .4, (1, .66, .36), 'hk'); hk.parent = B; s_ = slim(True, shirt='#33424a', loc=(-1.75, 0, .22), yaw=78); s_.root.parent = B
    c = s_.J[s_.B['head']]; g = Geo(); bvn = 28; g.add([(0, 0, .17)]+[(.27*math.cos(a), .27*math.sin(a), 0) for a in np.linspace(0, 6.283, bvn, endpoint=False)], [(0, 1+i, 1+(i+1) % bvn) for i in range(bvn)], mat('hat', '#c9a867', .8, .6, 60)); q = g.build('hat'); q.location = (0, c[1]-.01, c[2]+.175); s_.attach(q, 'head')
    area((-40, 120, 80), (0, 9, 0), 60000, 14, (.62, .74, 1), 'moonk'); area((-6, 1, 5), (0, 7.6, 1), 520, 2, (.40, .58, 1), 'fillb')
    def up(t):
        n.inputs['W'].default_value = t*.5; B.location = (-.9+1.0*t, 7.6, .02*math.sin(t*2.6)); B.rotation_euler = (R(1.2*math.sin(t*2.1)), R(1.0*math.sin(t*2.6+1)), R(4))
        o, b_, l = stance(h, t, 1, .3); h.pose(off=o, face=FED, bone={**b_, 'head': (2, 0, 6)}, reach={**l, 'l': ((.150, -.225, 1.24), (.50, .25, .80)), 'r': ((-.150, -.225, 1.24), (-.50, .25, .80))})
        s_.pose(bone={'spine_02': (6, 0, 0)}, reach={'r': ((-.30, .30, .95), (-.6, .5, 1)), 'l': rest_arm(s_, 'l', t)}, off=(0, 0, 0))
        look(cam, (.6, -3.2, 1.7), (.35, 9, 3.3), 36, (0, 9, 1), 32); out.setup(sc, 4, 130)
    return up
def s4(sc, cam):
    """motorbike in the mud, holding on."""
    gr = meshob('gr', [(x, y, .05*math.sin(x*2.1+y)+.04*math.sin(y*3.3)+.22*max(0, abs(x)-1.3)) for y in np.linspace(-3, 30, 160) for x in np.linspace(-7, 7, 60)], [(j_*60+i, j_*60+i+1, (j_+1)*60+i+1, (j_+1)*60+i) for j_ in range(159) for i in range(59)], dirt()); M = empty('moto', (0, 0, 0)); bk, rd, st = mat('tyre', '#101010', .85, .8, 40), mat('mred', '#a81f1a', .3, coat=.8), mat('steel', '#9a9ea4', .3, metal=.9); n, k = 40, 10
    for y in (-.62, .62): V = [((.05*math.cos(b)), y+(.29+.05*math.sin(b))*math.cos(a), .33+(.29+.05*math.sin(b))*math.sin(a)) for a in np.linspace(0, 6.283, n, endpoint=False) for b in np.linspace(0, 6.283, k, endpoint=False)]; meshob('tyre', V, [(i*k+j_, i*k+(j_+1) % k, ((i+1) % n)*k+(j_+1) % k, ((i+1) % n)*k+j_) for i in range(n) for j_ in range(k)], bk, parent=M)
    g = Geo(); [g.rod((x, -.62, .33), (x*1.1, -.38, .98), .022, st, 8) for x in (-.09, .09)]; g.rod((-.36, -.30, 1.04), (.36, -.30, 1.04), .015, st, 8); [g.rod((s_*.36, -.30, 1.04), (s_*.25, -.30, 1.04), .022, bk, 8) for s_ in (-1, 1)]; [g.rod((s_*.28, -.32, 1.05), (s_*.33, -.36, 1.26), .007, bk, 6) for s_ in (-1, 1)]; g.build('fork', M); boxob('fair', (.26, .16, .34), (0, -.46, .86), rd, .06, (-20, 0, 0), M, 1); boxob('tank', (.26, .55, .20), (0, -.02, .74), rd, .06, parent=M, sub=1); boxob('saddle', (.26, .78, .10), (0, .40, .80), bk, .04, parent=M, sub=1); boxob('eng', (.28, .40, .30), (0, .0, .46), st, .04, parent=M); boxob('fend', (.13, .34, .03), (0, -.64, .72), rd, .012, (10, 0, 0), M); [meshob('mir', ball(12, 8)[0]*(.06, .012, .045), ball(12, 8)[1], st, parent=M).__setattr__('location', (s_*.34, -.37, 1.29)) for s_ in (-1, 1)]
    hl = meshob('hl', ball(20, 12)[0]*(.085, .03, .085), ball(20, 12)[1], mat('hlm', '#fff0cf', 1., emit=55), parent=M); hl.location = (0, -.56, .92); sp = bpy.data.lights.new('sp', 'SPOT'); sp.energy = 420; sp.spot_size = R(62); sp.spot_blend = .7; sp.color = (1, .88, .66); so = bpy.data.objects.new('sp', sp); scene().collection.objects.link(so); so.parent = M; so.location = (0, -.62, .93); so.rotation_euler = (R(80), 0, 0)
    d = slim(False, shirt='#2f4a3a', loc=(0, .16, 0)); d.root.parent = M; c = d.J[d.B['head']]; hb, hf = ball(28, 18); he = meshob('helmet', [(v[0]*.135, v[1]*.155, v[2]*.150 if v[2] > -.35 else -.052) for v in hb], hf, mat('helm', '#e6e2d8', .25, coat=.9)); he.location = (0, c[1]+.005, c[2]+.098); d.attach(he, 'head')
    h = hero(False, pack=True, loc=(0, .62, 0)); h.root.parent = M; bn = [banana(i) for i in range(3)]; bu = [bush(i, r0=1.2) for i in range(3)]; r = random.Random(3); G = [(inst(r.choice(bu+bn), (r.choice((-1, 1))*r.uniform(1.7, 5.0), y, .1), r.uniform(0, 360), r.uniform(.9, 1.7)), y) for y in np.linspace(0, 24, 74)]
    for o in bn+bu: o.location = (0, 0, -60)
    mud = mat('mud', '#4a3420', .7); mb = [meshob('md', ball(8, 6)[0]*np.array((1, r.uniform(.5, 1), r.uniform(.6, 1.6)))*r.uniform(.004, .015), ball(8, 6)[1], mud) for _ in range(70)]; mv = [(r.choice((-1, 1))*r.uniform(.5, 1.7), r.uniform(-1.8, .4), r.uniform(1.6, 3.6), r.random()) for _ in mb]
    area((-3, 3.5, 4), (0, .4, 1.2), 210, .8, (.42, .62, 1), 'rm1'); area((3, 2.6, 3.2), (0, .4, 1.2), 160, .6, (.5, .7, 1), 'rm2'); area((-1.4, -2.6, 1.7), (0, .3, 1.3), 24, .8, (1, .8, .6), 'fl'); area((1.5, -.9, 2.2), (.2, .6, 1.7), 40, .4, (1, .86, .66), 'hk')
    def up(t):
        q = .030*wob(t, 3.9)+.018*wob(t, 7.7, .3); ro = 5*wob(t, 1.7, .1); M.location = (.06*wob(t, 1.3), 0, abs(q)); M.rotation_euler = (R(80*q), R(ro), R(4*wob(t, 1.1, .2))); z = d.J[d.B['pelvis']][2]; f = fz(d, 1)
        d.pose(off=(0, .02, .93-z), face={'eyeSquintLeft': .6, 'eyeSquintRight': .6, 'mouthSmileLeft': .5, 'mouthSmileRight': .5}, bone={'spine_01': (8, 0, 0), 'spine_02': (8, -ro*.5, 0), 'head': (-12, -ro*.5, 0), **d.hand('l', 60), **d.hand('r', 60)}, reach={'l': ((.31, -.46, 1.05), (.8, .2, 1.)), 'r': ((-.31, -.46, 1.05), (-.8, .2, 1.)), 'fl': ((.17, -.18, .36), (.5, -1.5, .9)), 'fr': ((-.17, -.18, .36), (-.5, -1.5, .9))})
        z = h.J[h.B['pelvis']][2]; lg = 12*wob(t, 3.9, -.12); h.pose(off=(.02*wob(t, 2), .03, .97-z+abs(q)*1.2), face={'jawOpen': .62, 'eyeWideLeft': 1, 'eyeWideRight': 1, 'browInnerUp': 1, 'mouthStretchLeft': .7, 'mouthStretchRight': .7}, gaze=(0, -4), bone={'spine_01': (4, 0, 0), 'spine_01': (4, 12, 0), 'spine_02': (4+lg*.4, 14+ro, 0), 'neck_01': (0, 4, 0), 'head': (-6-lg*.5, -12+ro, 6), **h.hand('l', 55), **h.hand('r', 55)}, reach={'l': ((.19, -.48, 1.12), (.6, .0, 1.0)), 'r': ((-.19, -.48, 1.12), (-.6, .0, 1.0)), 'fl': ((.20, -.20, .34), (.6, -1.4, .9)), 'fr': ((-.20, -.20, .34), (-.6, -1.4, .9))})
        for o, y in G: o.location.y = (y+t*5.5) % 24-.4
        for o, (vx, vy, vz, ph) in zip(mb, mv): u = ((t+ph*.6) % .6); o.location = (vx*u*1.1+.06*vx, -.62+vy*u, .25+vz*u-4.9*u*u)
        look(cam, (1.25+.02*wob(t, 4, .5), -2.75, 1.0+.02*wob(t, 5)), (.12, .1, 1.24), 35, (0, .4, 1.5), 3.2, roll=4*wob(t, 1.4)); out.setup(sc, 1.5, 24)
    return up
def walk(h, t, f=.9, step=.30, lean=9, tired=1.):
    """walking on the spot; the caller moves the root forward by 4*step*f metres a second."""
    f0 = fz(h, 1); a = h.J[h.B['foot_l']][0]*.55; r = {}; ang = {}
    for s_, k, n in ((1, 'fl', 'l'), (-1, 'fr', 'r')):
        p = (t*f+(0 if s_ > 0 else .5)) % 1
        if p < .5: y = -step+4*step*p; zz = 0; an = -14*(1-p/.12) if p < .12 else 22*max(0, (p-.36)/.14)
        else: q = (p-.5)*2; y = step-2*step*(q*q*(3-2*q)); zz = .13*math.sin(math.pi*q); an = 22+(-36)*q if q < 1 else -14
        r[k] = ((s_*a, y, f0+zz), (s_*a*1.3, -2, .7)); ang['=foot_'+n] = (-an, 0, 8*s_)
    s = math.sin(2*math.pi*t*f); c2 = math.cos(4*math.pi*t*f); off = (.03*math.cos(2*math.pi*(t*f-.25)), 0, -.055+.018*c2*-1); return off, {'pelvis': (lean*.3, 3*s, 6*s), 'spine_01': (lean*.4, -2*s, -4*s), 'spine_02': (lean*.4, -2*s, -6*s), 'spine_03': (0, 0, -3*s), 'neck_01': (-lean*.3, 0, 2*s), 'head': (-lean*.4+3*tired*c2, 2*s, 3*s), **ang}, r
def s5(sc, cam):
    """on foot, two days, headlamp and leaves."""
    gz_ = lambda x, y: .06*np.sin(x*1.7+y)+.05*np.sin(y*2.3)+.35*np.maximum(0, np.abs(x)-.9)*.5; X = np.linspace(-7, 7, 60); Y = np.linspace(-4, 26, 130); x, y = np.meshgrid(X, Y); meshob('gr', np.stack([x, y, gz_(x, y)], -1).reshape(-1, 3), [(j_*60+i, j_*60+i+1, (j_+1)*60+i+1, (j_+1)*60+i) for j_ in range(129) for i in range(59)], dirt())
    h = hero(False, pack=True); c = h.J[h.B['head']]; fr = h.eyec; bd = mat('band', '#1b1d22', .7); o = tubeob('hb', [(.089*math.sin(a), c[1]+.018-.108*math.cos(a), fr[2]+.062) for a in np.linspace(0, 6.283, 20, endpoint=False)], .010, bd, closed=True); h.attach(o, 'head'); lp = meshob('lamp', ball(16, 10)[0]*(.022, .014, .018), ball(16, 10)[1], mat('lampm', '#f4f8ff', 1., emit=30)); lp.location = (0, c[1]-.105, fr[2]+.064); h.attach(lp, 'head')
    sp = bpy.data.lights.new('hsp', 'SPOT'); sp.energy = 230; sp.spot_size = R(50); sp.spot_blend = .8; sp.color = (.85, .93, 1); so = bpy.data.objects.new('hsp', sp); scene().collection.objects.link(so); so.location = (0, c[1]-.135, fr[2]+.064); so.rotation_euler = (R(78), 0, 0); h.attach(so, 'head')
    bn = [banana(i, L_=1.9, w=.27) for i in range(3)]; bu = [bush(i, r0=1.1) for i in range(3)]; pm = [palm(i, H=7) for i in range(2)]; r = random.Random(12)
    for i in range(46): y = r.uniform(.4, 20); x = r.choice((-1, 1))*r.uniform(1.5, 5); inst(r.choice(bn+bu), (x, y, float(gz_(x, y))), r.uniform(0, 360), r.uniform(.8, 1.6))
    for i in range(16): y = r.uniform(4, 22); x = r.choice((-1, 1))*r.uniform(1.6, 6); inst(r.choice(pm), (x, y, 0), r.uniform(0, 360), r.uniform(.9, 1.5))
    for q in bn+bu+pm: q.location = (0, 0, -60)
    lv = Geo()
    for a, y0 in ((60, -.3), (118, -.2), (95, .5)):
        for k in range(7): V, F = blade((rn.uniform(-1.4, 1.4), y0+rn.uniform(-.3, .3), 3.0), (rn.uniform(-.3, .3), 0, -1), (0, 1, 0), rn.uniform(.6, 1.1), .09, .1, 5); lv.add(V, F, leafmat('#2f6b34'))
    lv.build('hang'); area((-3, 7, 8), (0, 1.5, 1.2), 900, 1.0, (.45, .66, 1), 'shaft'); area((-1.7, -.8, 2.2), (0, 1., 1.4), 90, .4, (.8, .9, 1), 'ky'); area((3.5, 3.5, 5), (0, 1, 1.2), 300, .8, (.40, .75, .75), 'rm'); area((.6, -2.6, 1.0), (0, .6, 1.3), 9, .8, (1, .8, .6), 'fl')
    def up(t):
        f = .85; o_, b, l = walk(h, t+.1, f, .27, 14); y = 2.15-4*.27*f*t; h.root.location = (.03*math.sin(t*5), y, .04); wp = ease(.35, .6, t)*(1-ease(.95, 1.15, t))
        h.pose(off=o_, face=mix({'jawOpen': .20, 'browInnerUp': .7, 'eyeSquintLeft': .4, 'eyeSquintRight': .4, 'mouthFrownLeft': .5, 'mouthFrownRight': .5}, blink(t, (.5,))), gaze=(0, -6), bone={**b, **h.hand('l', 45), **h.hand('r', 45)}, reach={**l, 'l': ((.150, -.225, 1.24), (.50, .25, .80)), 'r': ((-.150, -.225, 1.24), (-.50, .25, .80))})
        look(cam, (.10+.015*wob(t, 1.7), -1.75, 1.18+.012*wob(t, 2.1, .3)), (0, 1.5, 1.33), 40, (0, y-.1, 1.5), 2.2); out.setup(sc, .8, 26)
    return up
# ================================================================ the end of the world
def lonely(V):
    """the same place before anyone is seen: no lights, no food, no sign."""
    [b.on(0) for b in V.S]; V.f['p'].location = (0, 0, -80); [l.data.__setattr__('energy', 0) for l in (V.room, V.panl, V.sl)]; [l.data.__setattr__('energy', 0) for _, l in V.hill]; bpy.data.materials['inside'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
    for o in list(scene().collection.objects):
        if o.name.startswith(('board', 'sgq', 'st', 'hm', 'bw', 'oi', 'pita', 'pan', 'egg', 'yolk', 'sauce', 'herb', 'tbl', 'leg', 'hnd', 'finj', 'poles')) and o.type != 'EMPTY': o.hide_render = True
    lan = meshob('lan', ball(14, 8)[0]*(.07, .07, .10), ball(14, 8)[1], mat('lanw', '#ffae5a', 1., emit=11)); lan.location = (-.42, .72, V.z+1.95); return point((-.55, .45, V.z+1.95), 22, (1, .58, .26), .1)
def s9(sc, cam):
    """one lamp in the fog. the same frame that later turns out to be full."""
    V = Village(people=False); L_ = lonely(V); L_.data.energy = 60; z = V.z; V.S[1].o.hide_render = V.S[2].o.hide_render = True; h = hero(False, pack=True, loc=(-.02, -1.2, z), yaw=150)
    def up(t):
        o, b, l = stance(h, t, 1, .2); h.pose(off=o, face={}, bone={**b, 'head': (-6, 0, -30+60*ease(.2, 1.2, t))}, reach={**l, 'l': ((.150, -.225, 1.24), (.50, .25, .80)), 'r': ((-.150, -.225, 1.24), (-.50, .25, .80))})
        look(cam, (.12, -11.2+.22*t, 5.35-.05*t), (.02, -1.9, 2.26), 27, (-.1, -1.2, 2), 11); out.setup(sc, 6, 45)
    return up
def lowbat():
    def fn(d, im): d.rectangle((0, 0, 330, 700), fill='#07080c'); d.rounded_rectangle((85, 290, 235, 370), 16, outline='#f2f2f5', width=8); d.rectangle((240, 315, 250, 345), fill='#f2f2f5'); d.rounded_rectangle((97, 302, 117, 358), 6, fill='#ff3b30'); d.text((165, 430), '1%', font=fnt(60, 700), fill='#ff3b30', anchor='mm')
    return pic('lowbat', (330, 700), fn)
def s6(sc, cam):
    """finally alone. then the next door opens. one take, 4.6 s."""
    V = Village(people=False); z = V.z; lonely(V)
    hd = 1.25; h = hero(False, pack=True, loc=(-.02, -.55, z), yaw=6); n = neighbor(False, loc=(hd+.02, 1.30, z), yaw=-16)
    area((-4.5, -6.5, 6), (-.2, -.6, 1.9), 330, 1.6, (.44, .62, 1), 'mn'); area((4.5, -2.0, 5), (0, -.6, 1.9), 170, .8, (.42, .62, 1), 'mr'); area((-.9, -2.6, 2.8), (0, -.55, 2.5), 80, .5, (.82, .88, 1), 'fc'); dl = area((hd, 1.9, z+1.9), (.2, -2.2, z+.6), 0, .5, (1, .62, .28), 'doorl'); rl = point((hd-.2, 2.6, z+1.7), 0, (1, .60, .28), .15); nl = area((hd-1.3, -1.9, z+1.9), (hd-.1, .4, z+1.55), 0, .4, (1, .78, .56), 'nl')
    ph = boxob('phn', (.072, .009, .148), (0, 0, 0), mat('phb', '#0a0b0e', .15, coat=1), .004); sc_q = quad('phs', .066, .140, (0, -.006, 0), picmat('lowbat', lowbat(), 2.2, .3), (90, 0, 0), ph); hold(n, 'hand_r', ph, (-.02, -.05, -.09), (60, 0, -10)); cb = tubeob('cab', [(0, 0, 0)]*5, .0035, mat('cabw', '#e8e8ea', .4)); cb.parent = n.root
    L2 = 'AIEOAAE'
    def up(t):
        br = ease(.35, 1.0, t)*(1-ease(1.25, 1.95, t)); re = ease(1.0, 1.5, t)*(1-ease(2.42, 2.52, t)); sh = ease(2.42, 2.56, t); tn = ease(3.55, 4.05, t); o, b, l = stance(h, t, -1, .2); f = mix(sc_(mix(blink(0, (0,)), {'mouthSmileLeft': .45, 'mouthSmileRight': .45, 'browInnerUp': .35}), max(re, br*.8)), talk(t, 'OOO', 1.30, .75, .6), sc_({'eyeWideLeft': .55, 'eyeWideRight': .55, 'mouthPressLeft': .3, 'mouthPressRight': .3}, sh*(1-tn)), sc_(FED, tn), {'eyeBlinkLeft': .1, 'eyeBlinkRight': .1})
        h.pose(off=(o[0], o[1], o[2]+.006*br), face=f, gaze=((22*ease(2.6, 2.7, t)*(1-ease(3.5, 3.7, t))+16*tn*(1-ease(4.15, 4.3, t))), -2), bone={**b, 'spine_03': (-6*br+5*re, 0, 0), 'clavicle_l': (0, -7*br+5*re, 0), 'clavicle_r': (0, 7*br-5*re, 0), 'neck_01': (-5*br, 0, 12*tn), 'head': (-8*br-3*re+3*sh, 0, 36*tn*(1-.55*ease(4.15, 4.45, t))), **h.hand('l', 45), **h.hand('r', 45)}, reach={**l, 'l': ((.150, -.225, 1.24), (.50, .25, .80)), 'r': ((-.150, -.225, 1.24), (-.50, .25, .80))})
        d = ease(2.36, 2.75, t); d = d+.06*math.sin(min(1, max(0, (t-2.75)/.35))*math.pi)*(t > 2.75); V.D[1].rotation_euler = (0, 0, R(96*d)); g = ease(2.36, 2.6, t); dl.data.energy = 120*g; rl.data.energy = 60*g; nl.data.energy = 20*g
        k = ease(2.62, 3.05, t); n.root.location = (hd+.34-.93*k, 1.42-1.40*k, z+.022); o, b, l = stance(n, t, 1, .6, amp=1.3); n.pose(off=o, face=mix(sc_(SMILE, .75), {'browInnerUp': .7, 'browOuterUpLeft': .4, 'browOuterUpRight': .4}, talk(t, L2, 3.02, 1.15, .95), blink(t, (3.0, 4.3))), gaze=(-18, 0), bone={**b, 'spine_02': (8*k, -4*k, -6), 'head': (-5-4*math.sin((t-3)*6)*(3 < t < 4.2), -3*k, -17), **n.hand('r', 50, 30), **n.hand('l', 30)}, reach={**l, 'r': ((-.24, -.36, 1.45+.03*math.sin((t-3)*9)*(3 < t < 4.2)), (-.7, .1, .9)), 'l': rest_arm(n, 'l', t, .3, .04)}); c_ = n.at('hand_r')+np.array((-.01, -.09, -.05))
        for i, p_ in enumerate(cb.data.splines[0].points): p_.co = (c_[0]+.02*math.sin(i*1.3+t*5)*(i > 0)+.012*i*math.sin(t*7), c_[1]+.01*i*math.cos(t*6), c_[2]-.11*i, 1)
        if t < 2.895: look(cam, (.16+.03*t, -4.5+.12*t, 2.50), (.03, -.5, 2.41), 98, (0, -.62, 2.5), 2.6)
        else: look(cam, (.44, -4.45+.10*t, 2.46), (.28, -.3, 2.38), 72, (.2, -.45, 2.5), 4); out.setup(sc, 3.6, 30)
        out.setup(sc, 3.6, 30)
    return up
def s7(sc, cam):
    """the camera goes up and the whole village is there."""
    V = Village(low=False); P = V.P; z = V.z; V.D[1].rotation_euler = (0, 0, R(96)); h, n = P['hero'], P['nb']; wm = bpy.data.materials['inside'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']; key = area((-1.9, -3.0, 3.0), (-.4, -1.45, 2.4), 30, .5, (1, .74, .48), 'k7'); area((1.6, -.2, 3.0), (-.3, -1.45, 2.3), 40, .4, (.42, .62, 1), 'r7'); [o_.__setattr__('visible_glossy', False) for o_ in scene().collection.objects if o_.name.startswith(('k7', 'r7', 'pt'))]
    ph = boxob('phn', (.072, .009, .148), (0, 0, 0), mat('phb', '#0a0b0e', .15, coat=1), .004); hold(n, 'hand_l', ph, (.02, -.05, -.09), (60, 0, 10)); step = lambda t, a: 1. if t >= a+.09 else (.55 if t >= a+.045 else (.9 if t >= a else 0.))
    def up(t):
        V.act(t); o, b, l = stance(h, t, -1, .5); h.pose(off=o, face=mix(FED, blink(t, (.30, 2.3))), gaze=(-3, -3-7*ease(.4, 2.5, t)), bone={**b, 'head': (1-5*ease(.4, 2.5, t), 0, -4), **h.hand('l', 25), **h.hand('r', 25)}, reach={**l, 'l': rest_arm(h, 'l', t, .1), 'r': rest_arm(h, 'r', t, .5)})
        o, b, l = stance(n, t, 1, .7, amp=1.6); w = math.sin(2*math.pi*t*1.5)*ease(.7, 1.0, t); n.pose(off=o, face=mix(LAUGH, blink(t, (1.1,))), gaze=(-10*(1-ease(.5, .8, t)), 0), bone={**b, 'head': (0, 6, -22*(1-ease(.4, .8, t))+4*w), **n.hand('l', 50, 30), **n.hand('r', 8)}, reach={**l, 'l': ((.22, -.34, 1.22), (.7, .1, .9)), 'r': ((-.40+.10*w, -.12, 1.30+.55*ease(.6, 1.0, t)), (-.9, .2, 1.1))})
        V.S[0].on(step(t, .42)); V.S[1].on(step(t, .72)); V.S[2].on(step(t, 1.02)); V.room.data.energy = 40; V.f['l'].data.energy *= .25+.75*step(t, .55); V.panl.data.energy = 16*step(t, .86); V.sl.data.energy = 26*step(t, 1.16); wm.default_value = 2.4*(step(t, 1.3) if t > 1.3 else .02); key.data.energy = 30-16*ease(.6, 1.6, t)
        for i, (_, q) in enumerate(V.hill): q.data.energy = 45*step(t, 1.3+.05*i)
        e = ease(.38, 3.0, t); e = .75*e+.25*(1-(1-min(1, max(0, (t-.38)/3.4)))**3); e2 = e**1.25; A, B_ = np.array((-.12, -2.75, 2.62)), np.array((.12, -11.2, 5.35)); c = A+(B_-A)*np.array((e, e, e2)); tg = np.array((-.34, -1.45, 2.50))*(1-e)+np.array((.02, -1.9, 2.26))*e
        look(cam, c, tg, 44-17*e, (-.42, -1.55, 2.5), 2.2+9*e); out.setup(sc, 3+3*e, 32+13*e)
    return up
def s8(sc, cam):
    """a real trip screen, turning in front of the village."""
    V = Village(low=True); V.D[1].rotation_euler = (0, 0, R(96)); P = V.P; h, n = P['hero'], P['nb']; p = empty('phone', (0, 0, 0)); p.scale = (.95, .95, .95); W_, H_ = .0745*4, .1610*4; r_ = .012*4
    def rr(w, hh, r, k=12): return [(sx*(w/2-r)+r*math.cos(a), sz*(hh/2-r)+r*math.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians(np.linspace(a0, a0+90, k))]
    O = rr(W_, H_, r_); m = len(O); bz, sd = mat('bez', '#050507', .12, coat=1.), mat('titan', '#8d8f94', .28, metal=1.); bo = meshob('body', [(x, y, z) for y in (-.016, .016) for x, z in O], [tuple(range(m)), tuple(range(m, 2*m))[::-1]]+[(i, m+i, m+(i+1) % m, (i+1) % m) for i in range(m)], sd, False, p); md = bo.modifiers.new('b', 'BEVEL'); md.width = .006; md.segments = 4; md.limit_method = 'ANGLE'
    O2 = rr(W_-.010, H_-.010, r_-.005); meshob('bz', [(x, -.0168, z) for x, z in O2], [tuple(range(m))], bz, False, p); w3, h3 = W_-.026, H_-.026; O3 = rr(w3, h3, r_-.012); ob = meshob('scr', [(x, -.0172, z) for x, z in O3], [tuple(range(m))], picmat('screen', os.path.join(HERE, 'screen.png'), 1.15, .25), False, p); uv = ob.data.uv_layers.new(name='uv')
    for li, lo in enumerate(ob.data.loops): x, _, z = ob.data.vertices[lo.vertex_index].co; uv.data[li].uv = (x/w3+.5, z/h3+.5)
    meshob('isl', [(x*.30+0, -.0176, z*.030+H_/2-.036) for x, z in rr(.25, 1, .12)], [tuple(range(m))], mat('isl', '#000000', .3), False, p); [boxob('btn', (.004, .010, l_), (s_*(W_/2+.001), 0, zz), sd, .0015, parent=p) for s_, l_, zz in ((1, .075, .10), (-1, .045, .14), (-1, .045, .08))]
    c0 = np.array((.0, -8.6, 2.35)); area((-1.2, -9.4, 3.4), (0, -7.6, 2.2), 14, .5, (1, .78, .55), 'pk'); area((1.4, -7.0, 3.0), (0, -7.6, 2.2), 30, .5, (.5, .7, 1), 'pr')
    def up(t):
        V.act(t+4.2); o, b, l = stance(h, t, -1, .5); h.pose(off=o, face=FED, bone=b, reach={**l, 'l': rest_arm(h, 'l', t, .1), 'r': rest_arm(h, 'r', t, .5)}); o, b, l = stance(n, t, 1, .7); n.pose(off=o, face=LAUGH, bone=b, reach={**l, 'l': ((.22, -.34, 1.22), (.7, .1, .9)), 'r': rest_arm(n, 'r', t)})
        q = 1-(1-min(1, t/.75))**3; p.location = (.0, -7.6, 2.220-.62*(1-q)+.006*wob(t, .5)); p.rotation_euler = (R(4*wob(t, .4)), 0, R(-190*(1-q)+16*math.cos(2*math.pi*t*.36+.4)))
        look(cam, c0, (0, -7.6, 2.30), 36.5, (0, -7.62, 2.3), 1.0); out.setup(sc, .5, 40)
    return up
SHOTS = dict(s0=(s0, 4.2), s1=(s1, .9), s2=(s2, .9), s3=(s3, 1.05), s4=(s4, .9), s5=(s5, 1.15), s6=(s6, 4.6), s7=(s7, 4.2), s8=(s8, 2.5), s9=(s9, 1.3))
def main():
    shot, d, w, h, spp, ts = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), [float(q) for q in sys.argv[6].split(',')]; os.makedirs(d, exist_ok=True); t0 = time.time()
    sc, cam = init(w, h, spp); device(sc); up = SHOTS[shot][0](sc, cam); print('SET', shot, '%.1fs' % (time.time()-t0), flush=True)
    for t in ts:
        p = f'{d}/{shot}_{round(t*24):03d}'
        if os.path.exists(p+'.png'): continue
        up(t); out.render(sc, p)
if __name__ == '__main__': main()
