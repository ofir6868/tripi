"""The people of the village. low=True: cheaper hair and mesh for people far from the camera."""
from world import *
def hero(low=False, pack=False, **k):
    h = Human('hero', lashes='men', skin='#bd835c', stubble=.50, sub=0 if low else 1, **k); hair(h, 'curly', '#1a100b', 7000 if low else 26000); h.brows(thick=1.7, up=-.002); low or h.beard(n=16000, length=.0042, lo=.15); tee(h, '#66714f'); shorts(h, '#a8936d'); necklace(h); flipflops(h)
    if pack: backpack(h)
    return h
def neighbor(low=False, **k):
    n = Human('neighbor', lashes='men', skin='#c98f68', stubble=.42, sub=0 if low else 1, **k); hair(n, 'messy', '#2a180f', 7000 if low else 24000); n.brows(thick=1.8, up=.001); low or n.beard(n=16000, length=.008, lo=.15); tank(n, '#d9d4c8'); sherwal(n, '', fab=patterned('el1', '#27406b', ('#f0e6d2', '#d98a3c'))); flipflops(n, '#23324a', '#e8e2d4'); return n
def tall(low=True, **k):
    t = Human('tall', lashes='men', skin='#6f4229', sub=0 if low else 1, **k); hair(t, 'afro', '#0f0a08', 7000 if low else 26000); t.brows(col='#0d0806'); tee(t, '', fab=patterned('tie1', '#ffffff', ('#7a3fa0', '#e8b23a', '#2f9a8c', '#e0567a'), 4, 'tie')); shorts(t, '#22262e'); flipflops(t); return t
def big(low=True, **k):
    b = Human('big', lashes='men', skin='#cf9a76', stubble=.7, sub=0 if low else 1, **k); hair(b, 'buzz', n=5000 if low else 20000); b.brows(thick=1.5); b.beard(n=5000 if low else 14000, length=.016, lo=.2); tank(b, '#1f2329'); shorts(b, '', fab=patterned('fl1', '#1f6f78', ('#f28a6a', '#f4e3c1', '#e0567a'), 4, 'flower')); flipflops(b); return b
def slim(low=True, shirt='#b8452f', **k):
    b = Human('slim', lashes='men', skin='#d8a886', stubble=.25, sub=0 if low else 1, **k); hair(b, 'messy', '#5a3a22', 6000 if low else 24000); b.brows(col='#3a2416'); tank(b, shirt); shorts(b, '#3d4a5c'); flipflops(b); return b
def noa(low=True, top='#d9684f', pat=('el2', '#7a2f3a', ('#f3e3c6', '#e0a13c')), **k):
    a = Human('noa', lashes=True, skin='#c08a62', sub=0 if low else 1, **k); hair(a, 'longcurly', '#2b1710', 7000 if low else 24000); a.brows(thick=.7); tank(a, top); sherwal(a, '', fab=patterned(*pat)); flipflops(a); return a
def shir(low=True, shirt='#e0b657', **k):
    c = Human('shir', lashes=True, skin='#7d4e33', sub=0 if low else 1, **k); hair(c, 'bun', '#120b08', 7000 if low else 24000); c.brows(thick=.7); tee(c, shirt); shorts(c, '#35506b'); flipflops(c); return c
def long(low=True, **k):
    c = Human('noa', lashes=True, skin='#dcb08e', sub=0 if low else 1, **{'name': 'long', **k}); hair(c, 'long', '#6b4526', 7000 if low else 24000); c.brows(col='#4a2f1b', thick=.7); tank(c, '#ece6d8'); shorts(c, '#4a5b46'); flipflops(c); return c
SMILE = {'mouthSmileLeft': .8, 'mouthSmileRight': .8, 'cheekSquintLeft': .5, 'cheekSquintRight': .5}; LAUGH = dict(SMILE, jawOpen=.45, eyeSquintLeft=.4, eyeSquintRight=.4); FLAT = {'eyeBlinkLeft': .22, 'eyeBlinkRight': .22, 'mouthFrownLeft': .25, 'mouthFrownRight': .25, 'mouthPressLeft': .3, 'mouthPressRight': .3}
def sit(h, yaw=0, spread=.26, ground=0., cross=True):
    """on the ground, knees up or crossed: returns pelvis offset and leg reach for pose()."""
    z = h.J[h.B['pelvis']][2]; off = (0, .05, -z+.13+ground)
    if cross: return off, {'fl': ((-.10, -.36, .09+ground), (.75, -.45, .30+ground)), 'fr': ((.12, -.30, .10+ground), (-.75, -.45, .30+ground))}
    return off, {'fl': ((.18, -.48, .08+ground), (.22, -.30, 1.2)), 'fr': ((-.18, -.52, .08+ground), (-.22, -.30, 1.2))}
# ---------------------------------------------------------------- acting
def ease(a, b, t): q = min(1., max(0., (t-a)/(b-a))); return q*q*(3-2*q)
def wob(t, f=1., p=0.): return .6*math.sin(2*math.pi*(t*f+p))+.4*math.sin(2*math.pi*(t*f*1.73+p*2.1))
def fz(h, sx): return h.J[h.B['foot_l' if sx > 0 else 'foot_r']][2]
def stance(h, t, side=1, seed=0., lean=0., wide=0., turn=0., amp=1.):
    """weight on one leg, hips and shoulders tilted against each other, always slightly moving. returns (off, bones, legs)."""
    s = side; w = amp*wob(t, .23, seed); b = amp*math.sin(2*math.pi*(t*.27+seed)); f = fz(h, 1); off = (.045*s+.012*w, -.01+.006*w, -.022-.004*b)
    bones = {'pelvis': (1, 5*s+1.2*w, turn*.4), 'spine_01': (2+lean*.4, -5*s, turn*.2), 'spine_02': (1+lean*.4+1.2*b, -4*s-1.0*w, turn*.2), 'spine_03': (-2+1.4*b, -1*s, turn*.2), 'clavicle_l': (0, 3+1.2*b, 0), 'clavicle_r': (0, -3-1.2*b, 0), '=foot_l': (0, 0, 14), '=foot_r': (0, 0, -14)}
    a = h.J[h.B['foot_l']][0]; st, fr = (('fl', 'fr') if s > 0 else ('fr', 'fl')); legs = {st: ((s*(a*.42+wide), .035, f), (s*(a*.5+wide), -2, .6)), fr: ((-s*(a*.78+wide), -.15, f), (-s*(a*1.3+wide), -2, .55))}
    return off, bones, legs
def rest_arm(h, side, t=0, seed=0., out=0., fwd=0.):
    """arm hanging loose, elbow a little bent."""
    x = 1 if side == 'l' else -1; j = h.J[h.B['upperarm_l']]; L = np.linalg.norm(h.J[h.B['lowerarm_l']]-h.J[h.B['upperarm_l']])+np.linalg.norm(h.J[h.B['hand_l']]-h.J[h.B['lowerarm_l']]); return ((x*(j[0]+.055+out+.008*wob(t, .3, seed)), -.075-fwd+.012*wob(t, .37, seed+.3), j[2]-L*.965), (x*(j[0]+.5), .55, j[2]-.4))
VIS = dict(A=(.40, 0, 0, 0), E=(.24, .35, 0, 0), I=(.13, .55, 0, 0), O=(.24, 0, .55, 0), U=(.12, 0, .75, 0), M=(0, 0, 0, .55), s=(.08, .3, 0, 0))
def talk(t, seq, t0, dur, k=1.):
    """mouth for a line: seq of A E I O U M s, spread over dur."""
    n = len(seq); o = np.zeros(4)
    for i, c in enumerate(seq): o = np.maximum(o, np.array(VIS[c])*math.exp(-((t-t0-(i+.5)*dur/n)/(dur/n*.62))**2))
    o *= k; return {'jawOpen': o[0], 'mouthStretchLeft': o[1]*.5, 'mouthStretchRight': o[1]*.5, 'mouthUpperUpLeft': o[0]*.45, 'mouthUpperUpRight': o[0]*.45, 'mouthLowerDownLeft': o[1]*.35+o[0]*.3, 'mouthLowerDownRight': o[1]*.35+o[0]*.3, 'mouthFunnel': o[2], 'mouthPucker': o[2]*.35, 'mouthPressLeft': o[3], 'mouthPressRight': o[3]}
def mix(*F):
    """add expressions, clamp."""
    o = {}
    for f in F:
        for k, v in f.items(): o[k] = o.get(k, 0)+v
    return {k: min(1.05, max(0, v)) for k, v in o.items()}
def sc_(f, k): return {a: b*k for a, b in f.items()}
def blink(t, times, d=.16): k = max([0]+[max(0, 1-abs(t-x)/(d/2))**.6 for x in times]); return {'eyeBlinkLeft': k, 'eyeBlinkRight': k}
