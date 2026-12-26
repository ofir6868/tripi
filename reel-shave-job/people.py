"""The six friends. Invented people, not drawn after anybody."""
from human import *
def comb_curly(h, down=.12, out=.9):
    c = h.ec+np.array([0, .09, .045]); return lambda p, n: norm(p-c)*out+np.array([0, -.10, -down])
def brows(h, m, k=1., count=1300, thin=1., arch=.0045, lift=0.):
    ed, ec = h.ed, h.ec; rs = np.random.RandomState(1)
    def mask(V):
        x = np.abs(V[:, 0]); t = (x-ed*.19)/(ed*.66); mid = ec[2]+.0190+.0022*np.clip(t, 0, .7)+lift+arch*np.sin(np.clip(t, 0, 1)*2.5)-.005*np.clip(t-.6, 0, 1); w = (.0050-.0036*np.clip(t, 0, 1)**1.3)*thin
        return ((t > 0) & (t < 1) & (V[:, 1] < ec[1]+.02))*np.exp(-((V[:, 2]-mid)/w)**4)*smooth(0, .22, t)
    comb = lambda p, n: norm(np.stack([np.sign(p[:, 0]), np.zeros(len(p)), .9-1.5*np.clip((np.abs(p[:, 0])-ed*.2)/(ed*.45), 0, 1)], 1))*1.3
    h.strands_fine(count, lambda p: np.full(len(p), .0072*k), comb, mask, m, radius=.00006, seed=5, jitter=.12, lift=.22)
def beard(h, m, count, ln, radius=.00007, clump=.2, jitter=.3, segs=4):
    h.strands_fine(count, lambda p: np.full(len(p), ln)*(.55+.6*smooth(h.mouthc[2]+.01, h.mouthc[2]-.03, p[:, 2])), lambda p, n: norm(np.stack([p[:, 0]*1.5, np.full(len(p), -.25), np.full(len(p), -1.)], 1))*1.1, h._beard, m, radius=radius, segs=segs, seed=9, jitter=jitter)
def comb_long(h, part=.0, back=.45):
    """parted at the top; every strand runs down along the skull, a little to the back, then hangs"""
    e, t = h.ec, h.top
    def f(p, n):
        sx = np.where(p[:, 0] >= part, 1., -1.); up = smooth(e[2]+.045, t-.010, p[:, 2]); lo = smooth(e[2]-.03, e[2]-.09, p[:, 2])
        fr = smooth(e[1]+.075, e[1]+.005, p[:, 1])*(1-lo); v = np.stack([sx*(.9*up+1.5*fr), back*(1-lo)*(1-.3*up)-.05*lo+1.1*fr, -1.05+.75*fr], 1); on = 1-lo; vn = (v*n).sum(1); v = v-n*(np.minimum(vn, 0)*on+np.maximum(vn, 0)*.9*on)[:, None]; return norm(v)*1.3
    return f
def comb_bun(h):
    b = np.array([0, h.ec[1]+.175, h.top-.030]); return lambda p, n: norm(b-p)*1.4
def comb_short(h): return lambda p, n: norm(np.stack([p[:, 0]*3, np.full(len(p), -.5), np.full(len(p), .1)], 1))*.6
W0 = dict(male=1, ideal=.5, head=1.06)
def bun(h, m, at, r=.034, n=2600):
    rs = np.random.RandomState(4); X = []
    for i in range(n):
        a = norm(rs.randn(3)); b = norm(np.cross(a, norm(rs.randn(3)*.6+np.array([0, 1, .4])))); th = np.linspace(0, 2.6, 10)+rs.rand()*6; X.append(np.array(at)+r*(1+.05*rs.randn())*(np.cos(th)[:, None]*a+np.sin(th)[:, None]*b)*np.array([1, .85, .95]))
    X = np.array(X); hc = bpy.data.hair_curves.new('bun'); hc.add_curves([10]*n); hc.attributes['position'].data.foreach_set('vector', (X-h.headC).astype(np.float32).ravel()); ra = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', np.full(n*10, .00025, np.float32)); o = bpy.data.objects.new('bun', hc); bpy.context.scene.collection.objects.link(o); hc.materials.append(m); o.parent = h.head
    core = mat('buncore', '#1a100c', .8)[0]; bpy.ops.mesh.primitive_uv_sphere_add(radius=r*.93); c = bpy.context.active_object; c.data.materials.append(core); c.scale = (1, .85, .95); c.location = np.array(at)-h.headC; c.parent = h.head
def yotam():
    h = Human('yotam', dict(W0, muscle=.42, weight=.40, race=(.75, .25, 0), head=1.09), {'nose/nose-hump-incr': .35, 'nose/nose-scale-horiz-decr': .25, 'eyes/eye-scale-incr': 1.0, 'cheek/cheek-bones-incr': .3, 'mouth/mouth-scale-horiz-incr': .35, 'head/head-oval': .5, 'neck/neck-scale-horiz-decr': .2}, dict(skin='#cf9a76', iris='#402817', stubble=.36, irisa=31, flush=.2, hairline=.060))
    h.garment('#d9a441', sleeve=.62); m = hair_mat('yh', .88, .45, .3); L = lambda p: .058+.020*smooth(h.ec[2]+.05, h.top, p[:, 2])-.028*smooth(h.ec[2]+.03, h.ec[2]-.03, p[:, 2])
    h.strands(14000, L, comb_curly(h), h._scalp, m, radius=.00011, segs=14, clump=.85, nclump=420, curl=.0075, curlf=42, lift=.5, jitter=.2, grav=.35, seed=3)
    brows(h, m, 1.15, 1500, 1.1); beard(h, m, 9000, .0058, .00008); return h
def omer():
    h = Human('omer', dict(W0, muscle=.72, weight=.62, race=(1, 0, 0), head=1.07), {'head/head-square': .55, 'chin/chin-width-incr': .4, 'nose/nose-scale-horiz-incr': .35, 'eyes/eye-scale-incr': .5, 'neck/neck-scale-horiz-incr': .3}, dict(skin='#c98d68', iris='#3f2a1a', stubble=.55, flush=.22, hairline=.062, scalp=.86))
    h.garment('#23262b', sleeve=.6); m = hair_mat('oh', 1., .3, .4)
    h.strands(9000, lambda p: np.full(len(p), .007)+.006*smooth(h.ec[2]+.06, h.top, p[:, 2]), comb_short(h), h._scalp, m, radius=.00008, segs=4, clump=.15, lift=.9, jitter=.25, grav=0, seed=4)
    brows(h, m, 1.2, 1700, 1.35, .003); beard(h, m, 22000, .011, .00012); return h
def itay():
    h = Human('itay', dict(W0, muscle=.5, weight=.36, race=(1, 0, 0), head=1.07), {'head/head-rectangular': .5, 'nose/nose-scale-vert-incr': .4, 'eyes/eye-scale-incr': .5, 'chin/chin-height-incr': .3}, dict(skin='#d6a27f', iris='#5b6b4a', stubble=.34, flush=.24, hairline=.066, scalp=.8, scalpcol='#3a2415'))
    h.garment('#e8e0cf', sleeve=.72, neck=-.012, v=.075); m = hair_mat('ih', .72, .5, .3); at = (0, h.ec[1]+.178, h.top-.022)
    h.strands(12000, lambda p: np.linalg.norm(p-np.array(at), axis=1)*1.02, comb_bun(h), h._scalp, m, radius=.00010, segs=9, clump=.35, nclump=700, lift=.12, jitter=.06, grav=0, seed=6, taper=.8); bun(h, m, at)
    brows(h, m, 1.0, 1200, 1.); beard(h, hair_mat('ihb', .82, .5, .3), 20000, .011, .00010); return h
def roni():
    h = Human('roni', dict(W0, male=.0, muscle=.45, weight=.42, race=(.9, .1, 0), head=1.08), {'eyes/eye-scale-incr': .6, 'mouth/mouth-scale-horiz-incr': .2, 'head/head-oval': .5, 'chin/chin-width-decr': .2}, dict(skin='#d9a583', iris='#4c6a5a', lash=.5, lip='#b4574e', lipk=.8, flush=.28, hairline=.052, scalp=.97, scalpcol='#3a2114', eyek=1.))
    h.garment('#b5473a', kind='tight', ease=.008, sleeve=.36, neck=.006, tilt=27); m = hair_mat('rh', .66, .55, .3)
    h.strands(15000, lambda p: .27+.05*smooth(h.ec[2], h.top, p[:, 2]), comb_long(h, .014), h._scalp, m, radius=.00011, segs=20, clump=.6, nclump=260, curl=.0055, curlf=13, lift=.10, jitter=.04, grav=.0, seed=7, keepout=.007)
    brows(h, m, .9, 900, .75, .006, .001); return h
def maya():
    h = Human('maya', dict(W0, male=.0, muscle=.45, weight=.5, race=(.45, .55, 0), head=1.08), {'eyes/eye-scale-incr': .6, 'head/head-round': .35, 'mouth/mouth-lowerlip-volume-incr': .3, 'nose/nose-scale-horiz-decr': .3}, dict(skin='#a8704c', iris='#35210f', lash=.5, lip='#8e4038', lipk=.8, flush=.2, hairline=.058, scalp=.9))
    h.garment('#2f6f73', kind='tight', ease=.008, sleeve=.36, neck=.006, tilt=27); m = hair_mat('mh', .97, .25, .3); at = (0, h.ec[1]+.15, h.top+.018)
    h.strands(12000, lambda p: np.linalg.norm(p-np.array(at), axis=1)*1.02, lambda p, n: norm(np.array(at)-p)*1.4, h._scalp, m, radius=.00010, segs=9, clump=.3, nclump=700, lift=.12, jitter=.06, grav=0, seed=8, taper=.8); bun(h, m, at, .040, 3200)
    brows(h, m, .9, 1000, .85, .006, .001); g = mat('gold', '#d8a03a', .22, Metallic=1.)[0]
    for sx in (-1, 1): bpy.ops.mesh.primitive_torus_add(major_radius=.021, minor_radius=.0014, major_segments=48, minor_segments=10); o = bpy.context.active_object; o.data.materials.append(g); bpy.ops.object.shade_smooth(); o.parent = h.head; V = h.V[h.bi][h.headw[h.bi] > .5]; X_ = V[:, 0]*sx; e = V[X_ > X_.max()*.90]; lob = e[np.argmin(e[:, 2])]; o.location = Vector(lob-h.headC)+Vector((sx*.002, 0, -.020)); o.rotation_euler = (0, R(90), R(sx*14))
    return h
def shaked():
    h = Human('shaked', dict(W0, muscle=.55, weight=.45, race=(.85, .15, 0), head=1.07), {'head/head-triangular': .3, 'nose/nose-point-up': .3, 'eyes/eye-scale-incr': .6, 'cheek/cheek-bones-incr': .3, 'mouth/mouth-scale-horiz-incr': .2}, dict(skin='#ba7f5b', iris='#3c2616', stubble=.22, flush=.2, hairline=.057))
    h.garment('#7a8f6a', sleeve=.62, neck=-.005); m = hair_mat('sh', .8, .4, .3)
    h.strands(12000, lambda p: .030+.050*smooth(h.ec[2]+.05, h.top, p[:, 2]), lambda p, n: norm(np.stack([.75+p[:, 0]*2, np.full(len(p), -.15), .55-.9*smooth(h.top-.03, h.ec[2]+.02, p[:, 2])], 1)), h._scalp, m, radius=.0001, segs=8, clump=.6, nclump=420, curl=.0025, curlf=14, lift=.45, jitter=.12, grav=.3, seed=11)
    brows(h, m, 1.05, 1300, 1.05); beard(h, m, 2600, .004); return h
ALL = dict(yotam=yotam, omer=omer, itay=itay, roni=roni, maya=maya, shaked=shaked)
PANTS = dict(yotam='#3d4a5c', omer='#5b5344', itay='#6d6a5e', roni='#34445c', maya='#22252c', shaked='#4a4f5a')
def make(k): h = ALL[k](); h.pants(PANTS[k]); h.finish(); return h
