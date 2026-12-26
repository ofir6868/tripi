"""The village set. build(crowd=True) returns a dict of everything that moves or lights up."""
from cast import *
def gz(x, y):
    """ground height: flat square, hill rising behind the huts."""
    x, y = np.asarray(x, float), np.asarray(y, float); return .03*np.sin(x*1.3+y*.7)+.02*np.sin(x*3.1-y*2.2)+np.where(y > 2.2, (y-2.2)*.42, 0)+np.where(np.abs(x) > 4.2, (np.abs(x)-4.2)*.25, 0)*np.clip((y+9)/5, 0, 1)
def dirt():
    m = mat('dirt', '#4a3626', .9, 0); N, L, b = nodes(m); tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .55; n.inputs['Detail'].default_value = 3; L.new(tc.outputs['Object'], n.inputs['Vector']); f = N.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 9; f.inputs['Detail'].default_value = 8; L.new(tc.outputs['Object'], f.inputs['Vector'])
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .40; r.color_ramp.elements[1].position = .47; r.color_ramp.elements[0].color = (.04,)*3+(1,); r.color_ramp.elements[1].color = (.85,)*3+(1,); L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Roughness'])          # puddles
    c = N.new('ShaderNodeValToRGB'); c.color_ramp.elements[0].color = lin('#21160e'); c.color_ramp.elements[1].color = lin('#6b4d34'); L.new(f.outputs[0], c.inputs[0]); d = N.new('ShaderNodeMix'); d.data_type = 'RGBA'; d.blend_type = 'MULTIPLY'; d.inputs[0].default_value = .75; L.new(c.outputs[0], d.inputs[6]); L.new(r.outputs[0], d.inputs[7]); L.new(d.outputs[2], b.inputs['Base Color'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = .05; L.new(r.outputs[0], bp.inputs['Strength']); L.new(f.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); return m
def ground():
    nx, ny = 120, 130; X = np.linspace(-16, 16, nx); Y = np.linspace(-14, 24, ny); x, y = np.meshgrid(X, Y); V = np.stack([x, y, gz(x, y)], -1).reshape(-1, 3); return meshob('ground', V, [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)], dirt())
def porch(w=6.4, d=1.9, z=.85, steps=True, front=0., posts=None):
    """deck on stilts, wall behind it at y=+d/2, two doorways."""
    g = Geo(); pl = wood('#7a5a3c'); po = wood('#5a4028'); bam = mat('bam', '#9a8046', .5, .1, 30, var=.5)
    for i in range(int(d/.16)): g.box((w, .148, .04), (0, -d/2+.08+i*.16, z-.02+rn.uniform(-.004, .004)), pl, (0, 0, rn.uniform(-.25, .25)), .006)
    for x in (posts or np.linspace(-w/2+.15, w/2-.15, 5)):
        for y in (-d/2+.12, d/2-.1): g.rod((x, y, -.4), (x, y, z-.03), .06, po, 8)
        g.rod((x, -d/2+.10, z), (x, -d/2+.10, z+2.35), .045, bam, 10, knots=6)
    if front:                                                         # open deck in front of the roof
        for i in range(int(front/.16)): g.box((w-.6, .148, .04), (0, -d/2-.08-i*.16, z-.02+rn.uniform(-.004, .004)), pl, (0, 0, rn.uniform(-.25, .25)), .006)
        for x in np.linspace(-w/2+.45, w/2-.45, 4): g.rod((x, -d/2-front+.1, -.4), (x, -d/2-front+.1, z-.03), .06, po, 8)
    y0 = -d/2-front; g.box((w-(.6 if front else 0), .07, .16), (0, y0+.02, z-.12), po, bev=.01)
    if steps: [g.box((1.15, .30, .05), (-.35, y0-.12-.27*k, z-.22*(k+1)), pl, (0, 0, rn.uniform(-1, 1)), .008) for k in range(3)]; [g.box((.05, .95, .06), (-.35+sx*.5, y0-.42, z-.42), po, (-39, 0, 0)) for sx in (-1, 1)]
    return g
def rowhouse(parent, w=6.4, doors=(-1.05, 1.25), z=.85, front=1.5):
    g = porch(w, 1.9, z, front=front, posts=(-3.05, -1.75, 2.05, 3.05)); wv = weave('#b08a52'); bam = mat('bam', '#9a8046', .5, .1, 30, var=.5); dark = mat('dark', '#0b0806', 1.); H = 2.35; yw = .95; dw, dh = .86, 1.98; O = []; edges = [-w/2]
    for x in doors: edges += [x-dw/2, x+dw/2]
    edges.append(w/2)
    for a, b in zip(edges[::2], edges[1::2]): g.box((b-a, .05, H), ((a+b)/2, yw, z+H/2), wv)
    for x in doors: g.box((dw, .05, H-dh), (x, yw, z+dh+(H-dh)/2), wv); [g.rod((x+sx*dw/2, yw-.03, z), (x+sx*dw/2, yw-.03, z+dh), .035, bam, 8, knots=5) for sx in (-1, 1)]; g.rod((x-dw/2, yw-.03, z+dh), (x+dw/2, yw-.03, z+dh), .035, bam, 8, knots=3)
    for x in (-w/2, w/2): g.box((.05, 2.6, H), (x, yw+1.3, z+H/2), wv)
    g.box((w, .05, H), (0, yw+2.6, z+H/2), wv); g.box((w, 2.6, .04), (0, yw+1.3, z-.02), wood('#7a5a3c')); 
    for zz in (z+.05, z+H-.03): g.rod((-w/2-.1, yw-.05, zz), (w/2+.1, yw-.05, zz), .04, bam, 8, knots=12)
    g.build('house', parent); r = thatch(w, 3.4, 1.5, .5, 24000, 3); 
    for o in r: o.location = (0, 1.55, z+H-.02); o.parent = parent
    D = []
    for k, x in enumerate(doors):
        h = empty('hinge', (x+dw/2-.03, yw-.05, z), 0, parent); q = Geo(); q.box((dw-.07, .03, dh-.06), (-(dw-.07)/2, 0, dh/2), weave('#8f6a3a')); [q.rod((-e, -.02, .03), (-e, -.02, dh-.04), .024, bam, 8, knots=5) for e in (.03, dw-.10)]; [q.rod((-.03, -.02, zz), (-dw+.10, -.02, zz), .022, bam, 8, knots=2) for zz in (.05, dh*.55, dh-.06)]; q.rod((-dw+.17, -.045, .98), (-dw+.17, -.045, 1.12), .012, mat('iron', '#333333', .4, metal=.8), 6); q.build('door', h); D.append(h)
    return D
def smallhut(seed=0):
    p = empty('hutP'); g = porch(2.6, 1.0, .5, False); wv = weave('#a07c48'); w, d, H, z, yw = 2.6, 2.0, 1.9, .5, .5; g.box((.7, .05, H), (-.95, yw, z+H/2), wv); g.box((1.1, .05, H), (.75, yw, z+H/2), wv); g.box((.8, .05, .3), (-.2, yw, z+H-.15), wv); warm = mat('inside', '#ff9a48', 1., emit=2.4); g.box((.8, .02, 1.6), (-.2, yw+.35, z+.8), warm); g.box((.42, .03, .42), (.72, yw-.03, z+1.15), warm)
    for x in (-w/2, w/2): g.box((.05, d, H), (x, yw+d/2, z+H/2), wv)
    o = [g.build('hut')]; r = thatch(w, 3.4, 1.25, .35, 9000, seed, .008)
    for q in r: q.location = (0, .6, z+H-.05)
    return o+r
def pan(loc, r=.62):
    """shakshuka for the whole village."""
    p = empty('pan', loc); ir = mat('castiron', '#17181a', .45, .3, 60, metal=.6); n = 48; pr = [(0, 0), (r*.9, 0), (r, .10), (r*1.03, .105), (r*.97, .09), (r*.88, .02), (0, .02)]; V = [(a*math.cos(t), a*math.sin(t), z) for a, z in pr for t in np.linspace(0, 2*math.pi, n, endpoint=False)]; meshob('panm', V, [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(6) for i in range(n)], ir, parent=p); tubeob('hnd', [(r, 0, .09), (r+.2, 0, .11), (r+.52, 0, .14)], .024, ir).parent = p
    sa = mat('sauce', '#a8230c', .22, .9, 26, coat=.6, detail=6, var=.55); m_ = 40; x = np.linspace(0, r*.93, 16); V = [(a*math.cos(t), a*math.sin(t), .066+.007*math.sin(a*37+t*5)+.006*math.sin(t*11+a*19)) for a in x for t in np.linspace(0, 2*math.pi, m_, endpoint=False)]; meshob('sauce', V, [(j*m_+i, j*m_+(i+1) % m_, (j+1)*m_+(i+1) % m_, (j+1)*m_+i) for j in range(15) for i in range(m_)], sa, parent=p)
    wh, yo, gr = mat('white', '#f4efe4', .35, .4, 40, coat=.3, sss=.3), mat('yolk', '#f39a12', .18, coat=.8, sss=.3), mat('herb', '#3f7a2c', .6); bv, bf = ball(20, 10); r_ = random.Random(2)
    for i in range(9):
        a = i*2.39996; q = r*.80*math.sqrt((i+.5)/9); c = np.array((q*math.cos(a), q*math.sin(a), .072)); ph = r_.uniform(0, 6); V = np.array([(v[0]*.105*(1+.22*math.sin(3*math.atan2(v[1], v[0])+ph)), v[1]*.105*(1+.2*math.sin(2*math.atan2(v[1], v[0])+ph)), v[2]*.016) for v in bv])+c; meshob('egg', V, bf, wh, parent=p); meshob('yolk', bv*(.040, .040, .026)+c+(0, 0, .010), bf, yo, parent=p)
    g = Geo()
    for i in range(130): a = r_.uniform(0, 6.28); q = r*.9*math.sqrt(r_.random()); V, F = blade((q*math.cos(a), q*math.sin(a), .085), (math.cos(a*3), math.sin(a*3), .2), (0, 0, 1), .035, .010, .5, 2); g.add(V, F, gr)
    g.build('herbs', p); return p
def guitar():
    p = empty('guitar'); n = 60; O = []
    for i in range(n): t = 2*math.pi*i/n; z = math.cos(t); w = .175-.03*z-.045*math.exp(-((z-.12)/.33)**2); O.append((w*abs(math.sin(t))**.75*math.copysign(1, math.sin(t)), z*.24))
    V = [(x, y, z) for y in (-.045, .045) for x, z in O]; o = meshob('gb', V, [tuple(range(n)), tuple(range(n, 2*n))[::-1]]+[(i, n+i, n+(i+1) % n, (i+1) % n) for i in range(n)], mat('gwood', '#b5702c', .25, coat=.8, var=.4, scale=20), False, p); g = Geo(); dk = mat('gneck', '#2a170d', .35, coat=.3); g.box((.05, .025, .42), (0, -.045, .42), dk, bev=.004); g.box((.075, .02, .15), (0, -.04, .69), dk, bev=.004); g.box((.13, .012, .025), (0, -.052, -.12), dk); hv = [(.045*math.cos(a), -.0465, .06+.045*math.sin(a)) for a in np.linspace(0, 6.28, 24, endpoint=False)]; g.add(hv, [tuple(range(24))], mat('hole', '#050302', 1.)); [g.rod((x, -.062, -.12), (x, -.062, .64), .0012, mat('string', '#d8d0c0', .3, metal=.7), 4) for x in np.linspace(-.018, .018, 6)]; g.build('gd', p); return p
def matka(col='#c8452e'):
    p = empty('matka'); n = 40; V = [(.105*math.cos(t), y, .20+.115*math.sin(t)) for y in (-.006, .006) for t in np.linspace(0, 2*math.pi, n, endpoint=False)]; meshob('mb', V, [tuple(range(n)), tuple(range(n, 2*n))[::-1]]+[(i, n+i, n+(i+1) % n, (i+1) % n) for i in range(n)], mat('mat'+col, col, .5, coat=.3), False, p); boxob('mh', (.032, .024, .16), (0, 0, .03), wood('#caa06a'), .006, parent=p); return p
def fire(loc, k=1.):
    p = empty('fire', loc); g = Geo(); lg = wood('#3a2618'); st = mat('stone', '#6b6660', .95, .8, 12)
    for i in range(6): a = i*1.047; g.rod((.34*math.cos(a), .34*math.sin(a), .03), (.05*math.cos(a+.3), .05*math.sin(a+.3), .30), .035, lg, 7)
    bv, bf = ball(10, 6)
    for i in range(12): a = i*.5236; g.add(bv*(.10, .09, .075)*rn.uniform(.8, 1.2)+(.5*math.cos(a), .5*math.sin(a), .04), bf, st)
    g.build('logs', p); m = bpy.data.materials.new('flame'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); t = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sp.inputs[0]); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (1, .62, .18, 1); r.color_ramp.elements[1].color = (1, .10, .01, 1); r.color_ramp.elements[1].position = .75; L.new(sp.outputs[2], r.inputs[0]); L.new(r.outputs[0], e.inputs[0]); e.inputs[1].default_value = 2.6; lw = N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35; L.new(lw.outputs[1], mx.inputs[0]); L.new(e.outputs[0], mx.inputs[1]); L.new(t.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], o.inputs[0]); fl = []
    for i in range(5): a = i*1.2566; c = np.array((.10*math.cos(a), .10*math.sin(a), 0)) if i else np.zeros(3); hh = .42 if i else .72; bb, bbf = ball(14, 14); V = [(v[0]*.10*(1-.5*(v[2]*.5+.5))*(1.3 if i == 0 else 1)+.05*math.sin(v[2]*4+i), v[1]*.10*(1-.5*(v[2]*.5+.5))*(1.3 if i == 0 else 1), (v[2]*.5+.5)**1.15*hh+.10) for v in bb]; q = meshob('fl', np.array(V)+c, bbf, m, parent=p); q.visible_shadow = False; fl.append(q)
    l = point((0, 0, .55), 95*k, (1, .48, .16), .16, 'firel', p); return dict(p=p, fl=fl, l=l, e=72*k)
def finjan(loc):
    p = empty('fin', loc); g = Geo(); me = mat('alu', '#a8a49a', .35, metal=.9); n = 24
    for a, b, r1, r2 in ((0, .085, .05, .042), (.085, .11, .042, .05)): g.rod((0, 0, a), (0, 0, b), r1, me, n, r2)
    g.rod((.045, 0, .10), (.20, 0, .13), .007, mat('blk', '#111111', .5), 6); g.rod((.3, .1, 0), (.3, .1, .06), .028, mat('glass', '#5a2e18', .1, coat=1), 12, .032); g.rod((-.2, .18, 0), (-.2, .18, .06), .028, mat('glass', '#5a2e18', .1, coat=1), 12, .032); g.build('finj', p); return p

def spoon(): p = empty('spoon'); g = Geo(); w = wood('#c79a62'); g.rod((0, 0, -.05), (0, 0, .42), .011, w, 8); bv, bf = ball(12, 8); g.add(bv*(.035, .012, .05)+(0, 0, -.09), bf, w); g.build('sp', p); return p
def hold(h, bone, o, loc=(0, 0, 0), r=(0, 0, 0)):
    """object in the hand: placed relative to the hand joint in rest axes."""
    j = h.J[h.B[bone]]+np.array(loc); m = Matrix.Translation(j.tolist())@Euler([R(a) for a in r]).to_matrix().to_4x4(); h.attach(o, bone, m)
def stall():
    g = Geo(); w = wood('#8a6540'); bam = mat('bam', '#9a8046', .5, .1, 30, var=.5); g.box((2.1, .62, .05), (0, 0, .98), w, bev=.008); g.box((2.0, .05, .9), (0, -.24, .5), weave('#a07c48'))
    for x in (-1., 1.): [g.rod((x, y, 0), (x, y, 2.35), .035, bam, 8, knots=7) for y in (-.26, .26)]
    p = empty('stall'); g.build('st', p); c = mat('bowl', '#e9e2d2', .3, coat=.5); hu = mat('hummus', '#d8b987', .5, .5, 30); oi = mat('oil', '#c98a12', .08, coat=1.); n = 24
    for x in (-.7, -.25, .25, .7):
        pr = [(.06, 0), (.13, .05), (.125, .055), (0, .045)]; meshob('bw', [(a*math.cos(t)+x, a*math.sin(t)-.02, z+1.005) for a, z in pr for t in np.linspace(0, 6.283, n, endpoint=False)], [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for k in range(3) for i in range(n)], c, parent=p)
        meshob('hm', [(a*math.cos(t)+x, a*math.sin(t)-.02, z+1.005) for a, z in ((.118, .052), (.09, .066), (.05, .050), (0, .046)) for t in np.linspace(0, 6.283, n, endpoint=False)], [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for k in range(3) for i in range(n)], hu, parent=p); bv, bf = ball(12, 6); meshob('oi', bv*(.045, .045, .006)+(x, -.02, 1.056), bf, oi, parent=p)
    for i in range(5): bv, bf = ball(14, 8); meshob('pita', bv*(.095, .095, .018)+(.48+.012*i, .12, 1.02+.028*i), bf, mat('pita', '#d9b07a', .8, .5, 30, var=.5), parent=p)
    return p
class Village:
    def __init__(s, cam=None, people=True, low=True, seed=4):
        s.z = z = .85; ground(); s.H = empty('H'); s.D = rowhouse(s.H); hp = smallhut(1); s.hill = []
        for x, y, ya in ((-4.3, 5.4, 18), (4.3, 6.4, -20), (-.6, 8.6, 6), (-6.2, 11.5, 20), (5.6, 12.6, -14), (1.4, 14.2, -6), (-3, 18, 10)):
            e = empty('h', (x, y, float(gz(x, y))), ya); [inst(o, o.location.copy(), parent=e) for o in hp]; s.hill.append((e, point((x-.6*math.sin(R(ya)), y-1.0, float(gz(x, y))+1.9), 45, r=.1)))
        s.room = point((1.25, 2.2, 2.6), 40, (1, .60, .28), .1)
        for o in hp: o.location = (0, 0, -50)
        T = lambda x, y, zz: (x, y, zz)
        s.S = [Bulbs([(T(-3.3, .55, 3.05), T(3.3, .55, 3.05))], .12, .3, power=16), Bulbs([(T(-3.2, -1.9, 3.5), T(3.2, -1.9, 3.5)), (T(-3.2, -1.9, 3.5), T(-3.6, -6.4, 3.4)), (T(3.2, -1.9, 3.5), T(3.6, -6.4, 3.4))], .32, power=34), Bulbs([(T(-3.3, -3.6, 4.0), T(3.3, -3.2, 4.0)), (T(-3.6, -6.4, 4.5), T(3.6, -5.4, 4.5))], .2, power=34)]
        pol = Geo(); bam = mat('bam', '#9a8046', .5, .1, 30, var=.5); [pol.rod((x, y, 0), (x, y, 3.6 if y > -3 else 4.6), .045, bam, 10, knots=9) for x, y in ((-3.2, -1.9), (3.2, -1.9), (-3.6, -6.4), (3.6, -6.4))]; pol.build('poles')
        s.f = fire((-.55, -4.5, 0)); s.tp = (2.05, -3.55); x, y = s.tp; pan((x, y, .87)); boxob('tbl', (1.6, 1.15, .06), (x, y, .83), wood('#7a5a3c'), .01); [boxob('leg', (.07, .07, .82), (x+a, y+c, .41), wood('#5a4028'), .01) for a in (-.7, .7) for c in (-.48, .48)]; s.panl = point((x, y-.2, 2.1), 16, (1, .8, .55), .2)
        st = stall(); st.location = (-2.02, -3.0, 0); st.rotation_euler = (0, 0, R(10)); s.sign = signboard('חומוס כאן', 2.2, .66, (-2.0, -3.34, 2.56), 10, ink='#ffe9b8'); s.sl = area((-1.9, -4.3, 3.5), (-2.0, -3.3, 2.5), 26, .4, (1, .82, .55)); fj = finjan((.28, -4.72, .0))
        for i, (a, b, c) in enumerate(((-11, 40, 17), (9, 46, 23), (24, 60, 19), (-26, 58, 24))): karst((a, b, 0), (7, 8, 9, 10)[i], c, i)
        bn = [banana(i) for i in range(3)]; bu = [bush(i, r0=1.1) for i in range(3)]; pm = [palm(i, H=6+i) for i in range(2)]; r = random.Random(seed)
        for o in bn+bu+pm: o.location = (0, 0, -60)
        for a, b in ((-3.9, -.6), (3.9, -.4), (-4.3, -4.4), (4.4, -4.9), (-4.4, 3), (4.5, 3.4)): inst(r.choice(bn), (a, b, float(gz(a, b))), r.uniform(0, 360), r.uniform(.9, 1.3))
        for i in range(64): b = r.uniform(1, 21); a = r.choice((-1, 1))*r.uniform(3.8, 11) if b < 5 else r.uniform(-12, 12); inst(r.choice(bu), (a, b, float(gz(a, b))+.3), r.uniform(0, 360), r.uniform(.8, 1.7))
        for a, b in ((-5, 1.5), (5.4, 2.5), (-2.6, 9), (3.2, 10.5), (7.5, 9), (-8, 9), (-1, 17)): inst(r.choice(pm), (a, b, float(gz(a, b))), r.uniform(0, 360), r.uniform(.9, 1.2))
        gr = grass(9000, (-9, 9, -8, 6), gz, lambda a, b: (np.abs(a)+.4*np.sin(b*2) > 3.7) | (b > 2.4), .20, '#39552b'); s.moon = [area((-14, -6, 16), (0, 0, 2), 2600, 3, (.42, .60, 1), 'moon'), area((10, 16, 14), (0, 0, 2), 1800, 4, (.35, .55, 1), 'rim')]
        for o in s.moon+[s.sl]: o.visible_glossy = False
        s.P = {}
        if people: s.people(low)
    def people(s, low):
        z = s.z; P = s.P; P['hero'] = hero(low, pack=True, loc=(-.42, -1.45, z), yaw=0); P['nb'] = neighbor(low, loc=(.50, -1.40, z), yaw=-24)
        P['big'] = big(loc=(-1.75, -6.0, 0), yaw=82); hold(P['big'], 'hand_l', matka('#c8452e'), (.05, -.05, -.10), (150, 0, 30)); P['tall'] = tall(loc=(1.95, -5.75, 0), yaw=-84); hold(P['tall'], 'hand_r', matka('#2f7a9a'), (-.05, -.05, -.10), (150, 0, -30)); s.ball = meshob('ball', ball(14, 8)[0]*.034, ball(14, 8)[1], mat('ballm', '#1d6fd0', .5))
        P['slim'] = slim(loc=(-1.35, -3.95, 0), yaw=38); g = guitar(); g.parent = P['slim'].root; g.location = (.02, -.30, .40); g.rotation_euler = (R(-8), R(62), R(8))
        P['long'] = long(loc=(-.45, -3.55, 0), yaw=0); P['tall2'] = slim(shirt='#4a7a68', loc=(.42, -3.85, 0), yaw=-40, name='s2'); P['noa'] = noa(loc=(2.25, -2.72, 0), yaw=-8); s.sp = spoon(); hold(P['noa'], 'hand_r', s.sp, (-.04, -.07, -.05), (200, 0, 0))
        P['aunt'] = a = Human('aunt', skin='#d0a07c', sub=0, loc=(-2.08, -2.45, 0), yaw=6); hair(a, 'curly', '#7a3b22', 7000); a.brows(thick=.7); tee(a, '', fab=patterned('fl2', '#5a3f7a', ('#e8b0c0', '#f2d9a0', '#8fc0b0'), 4, 'flower')); shorts(a, '#2a2f3a', to=-.4)
        P['shir'] = shir(loc=(.95, -2.75, 0), yaw=168)
        for i, (k, fn) in enumerate((('w1', long), ('w2', tall), ('w3', slim), ('w4', noa), ('w5', big))):
            e, l = s.hill[i]; P[k] = fn(name=k, loc=(0, 0, 0)); P[k].root.parent = e; P[k].root.location = (-.55 if i % 2 else .35, -.15, .5)
        s.act(0)
    def act(s, t, calm=False):
        """everybody at time t (seconds). small loops, nobody frozen."""
        P = s.P; S = lambda f, p=0: math.sin(2*math.pi*(t*f+p)); C_ = lambda f, p=0: math.cos(2*math.pi*(t*f+p)); H = P['hero']
        if 'shir' not in P: return
        # beach bats: ball crosses every .5 s
        T_ = .5; q = (t/T_) % 2; go = q % 1; dr = 1 if q < 1 else -1; x = -1.15+2.5*go if dr > 0 else 1.35-2.5*go; s.ball.location = (x, -6.05+.05*S(.7), 1.28+.42*4*go*(1-go)*.8); hb = math.exp(-(min(q, 2-q)/.22)**2); ht = math.exp(-((q-1)/.22)**2)
        sw = lambda h: ((.50-.28*h), -.36-.22*h, 1.18+.20*h)
        a = sw(hb); P['big'].pose(off=(0, 0, -.06-.03*hb), face=SMILE, bone={'spine_01': (8, 0, -6+20*hb), 'head': (-4, 0, -8), **P['big'].hand('l', 62, 40)}, reach={'l': ((a[0], a[1], a[2]), (.9, .4, .9)), 'r': ((-.52, -.10, 1.10), (-.8, .5, 1.0)), 'fl': ((.30, .10, .08), (.4, -2, .6)), 'fr': ((-.30, -.18, .08), (-.4, -2, .6))})
        a = sw(ht); P['tall'].pose(off=(0, 0, -.08-.03*ht), face=LAUGH, bone={'spine_01': (8, 0, 6-20*ht), 'head': (-4, 0, 8), **P['tall'].hand('r', 62, 40)}, reach={'r': ((-a[0], a[1], a[2]+.06), (-.9, .4, .9)), 'l': ((.52, -.10, 1.15), (.8, .5, 1.0)), 'fl': ((.30, -.18, .08), (.4, -2, .6)), 'fr': ((-.30, .10, .08), (-.4, -2, .6))})
        h = P['slim']; o, r = sit(h); h.pose(off=o, face=SMILE, bone={'spine_02': (10, 0, 4*S(1)), 'head': (10, 5*S(1), 12), **h.hand('l', 55, 30), **h.hand('r', 40, 20)}, reach={**r, 'l': ((.42, -.34, .66), (.7, .1, .3)), 'r': ((-.10+.0*t, -.40, .36+.05*S(2)), (-.7, .1, .4))})
        h = P['long']; o, r = sit(h, cross=False); h.pose(off=o, face=LAUGH, bone={'spine_02': (12, 4*S(1), 0), 'head': (-6, 5*S(1, .1), 20)}, reach={**r, 'l': ((.20, -.42, .50), (.6, 0, .3)), 'r': ((-.20, -.44, .50), (-.6, 0, .3))})
        h = P['tall2']; o, r = sit(h); cl = .04+.13*abs(S(1)); h.pose(off=o, face=LAUGH, bone={'spine_02': (8, 5*S(1, .5), 0), 'head': (-4, 6*S(1, .5), 0)}, reach={**r, 'l': ((cl, -.42, .60), (.7, .1, .3)), 'r': ((-cl, -.42, .60), (-.7, .1, .3))})
        h = P['noa']; h.pose(face=SMILE, gaze=(0, -14), bone={'spine_02': (14, 0, 0), 'head': (16, 0, 6*S(.3)), **h.hand('r', 60, 40), **h.hand('l', 25)}, reach={'r': ((-.12+.10*C_(.8), -.62+.08*S(.8), 1.22), (-.8, .2, .9)), 'l': ((.32, -.18, .92), (.7, .3, 1.))})
        h = P['aunt']; h.pose(face=LAUGH, bone={'head': (0, 8*S(.5), 14), **h.hand('l', 10), **h.hand('r', 20)}, reach={'l': ((.34, -.30, 1.30+.03*S(2)), (.7, .2, .8)), 'r': ((-.25, -.40, 1.0), (-.6, .3, .9))})
        h = P['shir']; h.pose(face=LAUGH, bone={'head': (-14, 0, 0), 'spine_02': (-4, 0, 6*S(1.2)), **h.hand('l', 6), **h.hand('r', 6)}, reach={'l': ((.42+.12*S(1.6), -.10, 1.82), (.8, .2, 1.2)), 'r': ((-.42+.12*S(1.6), -.10, 1.82), (-.8, .2, 1.2))})
        for i, k in enumerate(('w1', 'w2', 'w3', 'w4', 'w5')):
            h = P[k]; top = h.J[h.B['head']][2]; h.pose(face=LAUGH, bone={'head': (0, 6*S(.6, i*.2), 0), **h.hand('r', 6)}, reach={'r': ((-.38+.15*S(1.3, i*.23), -.12, top+.12), (-.9, .2, 1.1)), 'l': ((.34, -.10, .95), (.7, .3, 1.))})
        k = 1+.16*S(3.1)+.10*S(5.3, .3); s.f['l'].data.energy = s.f['e']*k
        for i, o in enumerate(s.f['fl']): o.scale = (1+.12*S(4.1, i*.3), 1+.12*S(3.3, i*.2), 1+.20*S(3.7+i*.4, i*.37)); o.rotation_euler = (R(5*S(2.3, i*.2)), R(6*S(2.9, i*.31)), i+t*1.5)
