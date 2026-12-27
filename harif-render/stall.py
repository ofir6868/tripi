"""Family food stall on the same beach. Counter towards the camera, top at z=TOP; people stand behind it."""
from hut import *
TOP = .98; RED = '#cf160e'
def lerpc(a, b, q): a, b = lin(a), lin(b); return tuple(x+(y-x)*q for x, y in zip(a, b))
def chili(parent=None, L=.5, r=.055, col=RED, bend=.16, loc=(0, 0, 0), rot=(0, 0, 0)):
    """hangs down from its stem at the origin"""
    e = empty('chi', loc, parent); e.rotation_euler = [R(a) for a in rot]; P = [(bend*L*2.2*q*q, 0, -L*q) for q in np.linspace(0, 1, 8)]
    tube('chb', P, r, clay(col, .16, .05, .9, 0, 5), e, radii=[.72, 1.02, 1.06, 1., .86, .64, .36, .06]); g = clay('#4f9a3c', .5, .15, .2, 0); sphere('chc', 1, (0, 0, .004), g, e, (r*.86, r*.86, r*.55)); tube('chs', [(0, 0, 0), (-.02*L, 0, .10*L+r*.4), (-.10*L, 0, .16*L+r)], r*.24, g, e, radii=[1.2, .9, 1.1]); return e
def bowl(parent, loc, k=1., fill='#c8201a', col='#fff4dc', rim='#2f8fb5', kind='curry'):
    e = empty('bwl', loc, parent); e.scale = (k,)*3; c = clay(col, .25, .05, .6, 0); lathe('bw', smooth_prof([(.12, 0), (.15, .02), (.27, .10), (.345, .22), (.36, .27)]), c, e, 1.); a = np.linspace(0, 6.283, 34)[:-1]; tube('br', [(.358*math.cos(t), .358*math.sin(t), .272) for t in a], .022, clay(rim, .3, 0, .6, 0), e, closed=True); rn = random.Random(3)
    if kind == 'curry':
        cyl('cu', .345, .03, (0, 0, .262), clay(fill, .12, .35, .9, 0, 7), e, bevel=.012)
        for i in range(9): t = rn.uniform(0, 6.28); q = .25*math.sqrt(rn.random()); o = chili(e, .20, .030, [RED, '#ff5a1f', '#3f9a3a'][i % 3], .2, (q*math.cos(t), q*math.sin(t), .292), (90, 0, rn.uniform(0, 360)))
        for i in range(12): t = rn.uniform(0, 6.28); q = .30*math.sqrt(rn.random()); sphere('oil', 1, (q*math.cos(t), q*math.sin(t), .279), clay('#ff7a1f', .08, 0, 1., 0), e, (rn.uniform(.012, .03),)*2+(.006,), seg=10, ring=6)
    if kind == 'rice':
        sphere('ri', 1, (0, 0, .25), clay('#fffdf6', .8, .5, 0, 0, 22), e, (.31, .31, .17))
        for i in range(70): u = rn.uniform(0, 6.28); v = math.acos(rn.uniform(.1, 1)); sphere('rg', 1, (.31*math.sin(v)*math.cos(u), .31*math.sin(v)*math.sin(u), .25+.17*math.cos(v)), clay('#ffffff', .7, 0, 0, 0), e, (.026, .012, .012), (rn.random()*3, rn.random()*3, rn.random()*3), seg=8, ring=5)
    return e
def spoon(parent=None):
    e = empty('spn', (0, 0, 0), parent); m = clay('#cfd6dd', .18, 0, .3, 0, metal=.85); sphere('sb', 1, (0, 0, 0), m, e, (.075, .10, .030)); tube('sh', [(0, .08, .01), (0, .25, .045), (0, .55, .03)], .019, m, e, radii=[1, .8, 1.35]); return e
def oilcloth():
    def fn(d, im):
        d.rectangle((0, 0, 1200, 600), fill='#1f9a90')
        for i in range(13): d.rectangle((i*100, 0, i*100+49, 600), fill='#23a89d')
        r = random.Random(2)
        for j in range(3):
            for i in range(6):
                x, y = 100+i*200+(100 if j % 2 else 0), 110+j*190; c = ['#ffce3a', '#ff7f50', '#fff1d0'][(i+j) % 3]
                for k in range(6): a = 6.283*k/6; d.ellipse((x+34*math.cos(a)-24, y+34*math.sin(a)-24, x+34*math.cos(a)+24, y+34*math.sin(a)+24), fill=c)
                d.ellipse((x-16, y-16, x+16, y+16), fill='#e2643f')
    return tex('oilc', (1200, 600), fn)
def counter(w=3.3, x=0., d=1.0, y=-1.0):
    g = empty('ctr', (x, y, 0)); wd = clay('#a8663a', .5, .3, .25, 0, 3); box('top', (w, d, .10), (0, 0, TOP-.05), wd, g, .04); quad('cl', w-.08, .82, (0, -d/2+.015, TOP-.51), imgmat('oilm', oilcloth(), .02, .7, .15), (90, 0, 0), g); box('clb', (w-.08, d-.06, .80), (0, .02, TOP-.52), clay('#1f8f86', .8, .2), g, .03)
    n = 17
    for i in range(n): sphere('sc', 1, (-w/2+(i+.5)*w/n, -d/2-.012, TOP-.10), clay('#ff6b57' if i % 2 else '#fff1d0', .8, .3, 0, 0, 6), g, (w/n*.54, .03, .085), seg=14, ring=9)
    return g
def condiments(g, x, y=.10):
    e = empty('cnds', (x, y, TOP), g)
    for dx, dy, c, h, cc in ((-.13, .10, '#d9381e', .36, '#3f9a3a'), (.10, .16, '#7a3b1c', .32, '#e2643f'), (.02, -.10, '#f0b429', .24, '#c8371c')): cyl('btl', .072, h, (dx, dy, h/2), clay(c, .1, 0, .9, 0), e, bevel=.03); cyl('bnk', .034, .09, (dx, dy, h+.035), clay(cc, .4, 0, .4), e, bevel=.012)
    return e
def basket(g, x, y, n=16):
    e = empty('bsk', (x, y, TOP), g); lathe('bk', smooth_prof([(.20, 0), (.25, .05), (.30, .15)]), clay('#c99a4e', .85, 1., 0, 0, 24), e, 1.); r = random.Random(8)
    for i in range(n): chili(e, r.uniform(.26, .36), .040, [RED, RED, '#ff5a1f', '#3f9a3a'][i % 4], .16, (r.uniform(-.15, .15), r.uniform(-.13, .13), .15+.018*i*.6), (r.uniform(70, 105), 0, r.uniform(0, 360)))
    return e
def garland(x0, x1, y, z, n=11, seed=1, k=1.):
    """dried chilies on a string under the thatch"""
    r = random.Random(seed); P = [(x0+(x1-x0)*q, y, z-.28*math.sin(math.pi*q)) for q in np.linspace(0, 1, 9)]; tube('gst', P, .012, clay('#e9d9b0', .9)); 
    for i in range(n): q = (i+.5)/n; chili(None, r.uniform(.34, .46)*k, .046*k, [RED, '#b8120c', '#ff5a1f'][i % 3], r.uniform(-.16, .16), (x0+(x1-x0)*q, y-.02, z-.28*math.sin(math.pi*q)), (r.uniform(-8, 8), r.uniform(-14, 14), r.uniform(-60, 60)))
def pot(loc, k=1.):
    e = empty('pot', loc); e.scale = (k,)*3; m = clay('#c9ced6', .25, .05, .3, 0, metal=.7); lathe('pb', smooth_prof([(.36, 0), (.42, .05), (.43, .40), (.45, .46)]), m, e, 1.); cyl('ps', .41, .03, (0, 0, .42), clay('#c8201a', .15, .3, .8, 0, 7), e)
    for sx in (-1, 1): tube('ph', [(sx*.42, -.08, .34), (sx*.54, -.06, .36), (sx*.54, .06, .36), (sx*.42, .08, .34)], .025, m, e)
    return e
def bunch(parent, n=3, L=.5, r=.055):
    """a few chilies fanned out from one stem"""
    e = empty('bnc', (0, 0, 0), parent); [chili(e, L*(1-.10*abs(k)), r, [RED, '#b8120c', '#e0280f'][k % 3], .10*k, (.055*k, -.03*(k == 0), 0), (0, -24*k, 0)) for k in range(-(n//2), n//2+1)]; return e
def cauldron(parent):
    """grandma's big pot: wider than she is, bubbling red, chilies on top"""
    e = empty('cdr', (0, 0, 0), parent); m = clay('#3b4f8f', .25, .08, .6, 0, 4); lathe('cb', smooth_prof([(.46, 0), (.60, .06), (.70, .30), (.68, .56), (.72, .64)]), m, e, 1., 60); a = np.linspace(0, 6.283, 50)[:-1]; tube('crm', [(.715*math.cos(t), .715*math.sin(t), .64) for t in a], .035, clay('#fff1d0', .3, 0, .6, 0), e, closed=True); cyl('csp', .69, .04, (0, 0, .640), clay('#c4160c', .10, .4, 1., 0, 5, emit=.12), e, bevel=.015, seg=60)
    for sx in (-1, 1): tube('chd', [(sx*.67, -.10, .44), (sx*.86, -.09, .47), (sx*.86, .09, .47), (sx*.67, .10, .44)], .045, clay('#fff1d0', .3, 0, .6, 0), e)
    r = random.Random(6)
    for i in range(26): t = r.uniform(0, 6.283); q = .56*math.sqrt(r.random()); chili(e, r.uniform(.28, .40), .046, [RED, '#ee3210', '#3f9a3a', RED][i % 4], .18, (q*math.cos(t), q*math.sin(t), .672+.02*(i % 3)), (r.uniform(62, 98), 0, r.uniform(0, 360)))
    e['b'] = 1; bm = clay('#e0301a', .08, 0, 1., 0); s = [(sphere('bub', 1, (0, 0, 0), bm, e, (.01,)*3, seg=16, ring=10), r.uniform(0, 6.28), .5*math.sqrt(r.random()), r.random()) for _ in range(9)]; sm_ = steam_mat(); v = [(sphere('stm', 1, (0, 0, 0), sm_, e, (.01,)*3, seg=16, ring=10), (.80+.25*r.random())*(1 if k % 2 else -1), r.uniform(-.2, .5), k/20) for k in range(20)]; return e, s, v
def simmer(c, t):
    e, s, v = c
    for o, a, q, f in s: p = (t*1.5+f) % 1; g = .075*math.sin(math.pi*min(1, p*1.15)) if p < .87 else .001; o.location = (q*math.cos(a), q*math.sin(a), .662); o.scale = (g, g, g)
    for o, x, y, f in v: p = (t*.75+f) % 1; g = .13+.30*p; o.location = (x*(.55+.6*p)+.08*math.sin(p*5+f*9), y, .72+1.5*p); o.scale = (g*1.1, g, g); o.color = (1, 1, 1, .8*min(1, p*5)*(1-p)**1.2)
def fsign(loc, k=1., rz=0):
    def sg(d, im):
        d.rectangle((0, 0, 1000, 520), fill='#fff4dc'); d.rounded_rectangle((18, 18, 982, 502), 40, outline='#e2643f', width=14); rtl(d, (500, 180), 'מטבח משפחתי', 134, '#1c2440'); rtl(d, (500, 368), 'אין החזרים', 118, '#c8371c', 900)
    e = empty('sg', loc); e.rotation_euler = (0, 0, R(rz)); e.scale = (k,)*3; box('sb', (2.1, .09, 1.14), (0, 0, 0), clay('#8d5a34', .6, .3), e, .04); quad('st', 2.0, 1.04, (0, -.05, 0), imgmat('fsgm', tex('fsign', (1000, 520), sg), .25, .8), (90, 0, 0), e)
    for sx in (-1, 1): tube('rope', [(sx*.8, 0, .55), (sx*.8, 0, 1.6)], .016, clay('#c9a35c', .9), e)
    return e
def steam_mat():
    if 'steam' in _S_: return _S_['steam']
    m = bpy.data.materials.new('steam'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); tr = N.new('ShaderNodeBsdfTransparent'); em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (1, .93, .86, 1); em.inputs[1].default_value = .95; df = N.new('ShaderNodeBsdfDiffuse'); df.inputs[0].default_value = (1, .97, .94, 1); ad = N.new('ShaderNodeMixShader'); ad.inputs[0].default_value = .12; L.new(em.outputs[0], ad.inputs[1]); L.new(df.outputs[0], ad.inputs[2])
    g = N.new('ShaderNodeNewGeometry'); dt = N.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; L.new(g.outputs['Normal'], dt.inputs[0]); L.new(g.outputs['Incoming'], dt.inputs[1]); tc = N.new('ShaderNodeTexCoord'); ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 1.7; ns.inputs['Detail'].default_value = 3; oi = N.new('ShaderNodeObjectInfo'); av = N.new('ShaderNodeVectorMath'); L.new(tc.outputs['Object'], av.inputs[0]); L.new(oi.outputs['Location'], av.inputs[1]); L.new(av.outputs[0], ns.inputs['Vector'])
    pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(dt.outputs['Value'], ab.inputs[0]); L.new(ab.outputs[0], pw.inputs[0]); pw.inputs[1].default_value = 2.1; mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(pw.outputs[0], mu.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .30; mr.inputs[2].default_value = .62; mr.inputs[3].default_value = .22; mr.inputs[4].default_value = .62; L.new(ns.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], mu.inputs[1])
    mu2 = N.new('ShaderNodeMath'); mu2.operation = 'MULTIPLY'; L.new(mu.outputs[0], mu2.inputs[0]); L.new(oi.outputs['Alpha'], mu2.inputs[1]); mx = N.new('ShaderNodeMixShader'); L.new(mu2.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(ad.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], o.inputs[0]); _S_['steam'] = m; return m
_S_ = {}
# ---------------------------------------------------------------- what the curry does to a face
def heatable(p):
    for o in list(p.head.children)+[c for e in p.eye for c in e[3]]:
        n = o.name.split('.')[0]
        if n in ('ear', 'earin', 'nose', 'lid') and o.data.materials: m = o.data.materials[0].copy(); o.data.materials[0] = m
    p.hm = []
    for o in list(p.head.children)+[c for e in p.eye for c in e[3]]:
        n = o.name.split('.')[0]
        if n in ('ear', 'earin', 'nose', 'lid'): b = o.data.materials[0].node_tree.nodes['Principled BSDF']; p.hm.append((n, b, tuple(b.inputs['Base Color'].default_value)))
    p.heat = -1; p0 = p.paint
    def paint(fl):
        p0(fl)
        if p.heat <= 0: return
        n = len(p.vv); c = np.empty(n*4, np.float32); p.att.data.foreach_get('color', c); c = c.reshape(n, 4); z = p.vv[:, 2]; b = p.H.b; lv = -b*1.35+2.75*b*p.heat; m = np.clip((lv-z+.05*np.sin(p.vv[:, 0]*14))/.16, 0, 1)[:, None]; hot = np.array(lin('#c5130a')[:3]); top = np.array(lin('#ee3210')[:3]); q = np.clip((z+b)/(2*b), 0, 1)[:, None]; k = hot*(1-q)+top*q; c[:, :3] = c[:, :3]*(1-m*.93)+k*m*.93; p.att.data.foreach_set('color', c.ravel()); p.skull.data.update()
    p.paint = paint
def heat(p, h):
    if abs(h-p.heat) < .004: return
    p.heat = h; p.paint(max(0, p._fl)); hot = lin('#cf1c0e')
    for n, b, c0 in p.hm: th = dict(nose=.42, ear=.48, earin=.48, lid=.60)[n]; q = max(0, min(1, (h-th)/.14))*.92; b.inputs['Base Color'].default_value = tuple(a+(b_-a)*q for a, b_ in zip(c0, hot))
class Steam:
    """cotton puffs out of both ears"""
    def __init__(s, p, n=16):
        s.p = p; m = steam_mat(); s.o = {sx: [sphere('stm', 1, (0, 0, 0), m, p.head, (.001,)*3, seg=16, ring=10) for _ in range(n)] for sx in (-1, 1)}; s.n = n
    def set(s, t, on, rate=1.5, reach=.95, size=.15, off=1e9, right=1.):
        """on: when it starts. right<1: on that side it goes up instead, away from whoever stands there"""
        life = .62
        for sx, L in s.o.items():
            for k, o in enumerate(L):
                T = life; per = T/s.n; a = t-on-k*per
                if a < 0: o.hide_render = True; continue
                cy = math.floor(a/T); born = on+k*per+cy*T; q = (t-born)/T
                if born > off or q > 1: o.hide_render = True; continue
                o.hide_render = False; r = random.Random(k*7+int(cy)*31+(sx > 0)); e = 1-(1-q)**1.8; w = right if sx > 0 else 1.; d = reach*e*w; x = sx*(s.p.H.a*1.0+.03+d); z = -.02+(.34+.9*(1-w))*q**1.5+r.uniform(-.12, .12)*q; y = -.03+r.uniform(-.12, .10)*q+(1.5*(1-w))*q**.7; g = size*(.45+1.75*q); o.location = (x, y, z); o.scale = (g*1.15, g, g*.95); o.color = (1, 1, 1, min(1, 1.15*(1-q)**.8))
