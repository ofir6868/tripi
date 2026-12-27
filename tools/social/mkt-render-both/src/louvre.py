"""python louvre.py OUTDIR W H SPP FRAMES(a-b,.. | all | track) : one continuous take in front of the Louvre. PNG frames; `track` writes where the glass, the card and the sign are."""
import sys; from mk import *; from tl_louvre import T
out, w, h, spp, what = sys.argv[1], *map(int, sys.argv[2:5]), sys.argv[5]; os.makedirs(out, exist_ok=True)
s = init(w, h, spp, int(os.environ.get('THR', 4))); N = round(T['N']*FPS); A = []
rng = np.random.default_rng(4)
cam = C.add_camera(s, (0, -9.6, 2.5), (90, 0, 0), 50); tgt = empty('tgt'); cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 2.2
con = cam.constraints.new('TRACK_TO'); con.target = tgt; con.track_axis = 'TRACK_NEGATIVE_Z'; con.up_axis = 'UP_Y'; foc = empty('foc'); cam.data.dof.focus_object = foc; A += [cam, tgt, foc]
bg = s.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.50, .70, 1, 1); bg.inputs[1].default_value = .50
# ================= Paris, morning
def sky(d, im):
    for y in range(1000): q = (y/1000)**1.15; d.line((0, y, 1400, y), fill=(int(38+205*q**1.35), int(118+112*q**1.2), int(214+26*q)))
quad('sky', 150, 107, (0, 90, 22), imgmat('skyl', tex('lsky', (1400, 1000), sky), 1.15, 1))
def pave(d, im):
    a = np.full((2048, 2048, 3), (214, 196, 168), np.float32); r = np.random.default_rng(2); y = 0
    while y < 2048:
        x = -int(r.integers(0, 120)); hh = 64
        while x < 2048: ww = int(r.integers(90, 150)); c = np.array((226, 208, 180))*r.uniform(.86, 1.04)+r.normal(0, 3, 3); a[y+3:y+hh-2, max(0, x+3):max(0, x+ww-2)] = c; x += ww
        y += hh
    im.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
gm = bpy.data.materials.new('pave'); gm.use_nodes = True; N_, L_ = gm.node_tree.nodes, gm.node_tree.links; b_ = N_['Principled BSDF']; ti = N_.new('ShaderNodeTexImage'); ti.image = bpy.data.images.load(tex('pave', (2048, 2048), pave)); tc = N_.new('ShaderNodeTexCoord'); mp = N_.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.115, .115, 1); L_.new(tc.outputs['Object'], mp.inputs[0]); L_.new(mp.outputs[0], ti.inputs[0]); L_.new(ti.outputs[0], b_.inputs['Base Color']); b_.inputs['Roughness'].default_value = .38; b_.inputs['Coat Weight'].default_value = .25; b_.inputs['Coat Roughness'].default_value = .12
bp = N_.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .25; bp.inputs['Distance'].default_value = .02; L_.new(ti.outputs[0], bp.inputs['Height']); L_.new(bp.outputs[0], b_.inputs['Normal'])
quad('ground', 160, 130, (0, 45, 0), gm, None, (0, 0, 0))
stn, stn2, rf, gl, tr = clay('#ecd5aa', .85, .35, 0, 0, 3), clay('#f6e6c6', .8, .3, 0, 0, 3), clay('#6d7fa8', .6, .2, .2), clay('#2f4468', .12, 0, .8, 0), clay('#fff3da', .7, .2, 0, 0)
def dup(o, loc, rz=0.):
    q = bpy.data.objects.new(o.name, o.data); rig.sc().collection.objects.link(q); q.location = loc; q.rotation_euler = o.rotation_euler; q.rotation_euler.z += R(rz)
    for m in o.modifiers: m2 = q.modifiers.new(m.name, m.type); m2.width = m.width; m2.segments = m.segments
    return q
# the palace: two long wings of bays, each with an arched window, a tall one, a cornice and a dormer
first = {}
def part(k, mk, loc):
    if k not in first: first[k] = mk(loc)
    else: dup(first[k], loc)
for sx in (-1, 1):
    for i in range(9):
        x = sx*(9.2+i*2.7); y = 47-i*2.6
        part('bay', lambda l: box('bay', (2.72, 3, 6.6), l, stn, None, .05), (x, y, 3.3)); part('cor', lambda l: box('cor', (2.9, 3.3, .28), l, stn2, None, .06), (x, y, 6.7)); part('mid', lambda l: box('mid', (2.8, 3.15, .18), l, stn2, None, .04), (x, y, 3.55)); part('roof', lambda l: box('roof', (2.72, 2.4, 2.1), l, rf, None, .35), (x, y+.1, 7.8))
        part('pil', lambda l: box('pil', (.26, .3, 6.4), l, stn2, None, .04), (x-1.35, y-1.55, 3.2)); part('w1', lambda l: box('w1', (1.15, .12, 1.9), l, gl, None, .03), (x, y-1.50, 1.45)); part('w1a', lambda l: cyl('w1a', .575, .12, l, gl, None, (R(90), 0, 0), .01), (x, y-1.50, 2.4)); part('w2', lambda l: box('w2', (1.05, .12, 1.7), l, gl, None, .03), (x, y-1.50, 5.0)); part('w2t', lambda l: box('w2t', (1.45, .22, .16), l, tr, None, .03), (x, y-1.55, 6.02)); part('sill', lambda l: box('sill', (1.4, .25, .1), l, tr, None, .02), (x, y-1.55, 4.1))
        part('dor', lambda l: box('dor', (.9, .7, 1.1), l, stn2, None, .06), (x, y-1.0, 7.6)); part('dorw', lambda l: box('dorw', (.5, .08, .7), l, gl, None, .03), (x, y-1.36, 7.55))
# the pyramid: every pane is its own glass, a hair out of line, so each catches another piece of the sky
PY, HB, HP = 34., 14.5, 17.6; ap = Vector((0, PY, HP)); P0, P1 = Vector((-HB, PY-HB, 0)), Vector((HB, PY-HB, 0)); nn = 15; br = clay('#f4f8ff', .3, 0, .4, 0, emit=.05)
panes = [clay(c, .05, 0, 1., 0, metal=.55, emit=.06) for c in ('#8cc4e6', '#a2d3ee', '#7db8de', '#b6dff3', '#94cbea')]
def onf(i, j): return P0+(P1-P0)*((i+j*.5)/nn)+(ap-(P0+P1)/2)*(j/nn)
OW, OH_ = 1.72, 3.62
def cut(P, f):                                                                     # the part of a polygon where f >= 0
    o = []
    for a, b in zip(P, P[1:]+P[:1]):
        u, v = f(a), f(b)
        if u >= 0: o.append(a)
        if (u >= 0) != (v >= 0): o.append(a.lerp(b, u/(u-v)))
    return o if len(o) > 2 else None
def around(P):                                                                     # the glass goes round the way in
    if min(p.z for p in P) >= OH_ or min(p.x for p in P) >= OW or max(p.x for p in P) <= -OW: return [P]
    mid = cut(P, lambda p: p.x+OW); mid = mid and cut(mid, lambda p: OW-p.x); return [q for q in (cut(P, lambda p: p.x-OW), cut(P, lambda p: -OW-p.x), mid and cut(mid, lambda p: p.z-OH_)) if q]
for j in range(nn):
    for i in range(nn-j):
        for tri in ([onf(i, j), onf(i+1, j), onf(i, j+1)],)+(([onf(i+1, j), onf(i+1, j+1), onf(i, j+1)],) if i < nn-j-1 else ()):
            c = sum(tri, Vector())/3; tilt = [Vector((0, rng.normal(0, .035), 0)) for _ in tri]; mt = panes[rng.integers(5)]
            for P_ in around([c+(p-c)*.97+q for p, q in zip(tri, tilt)]): mesh('pane', P_, [tuple(range(len(P_)))], mt, None, False)
for i in range(nn+1):
    for a, b in ((onf(i, 0), onf(0, i)), (onf(i, 0), onf(i, nn-i)), (onf(0, i), onf(nn-i, i))):
        if (a-b).length < .1: continue
        L_ = [a.lerp(b, q/400) for q in range(401)]; on = [not (abs(p.x) < OW and p.z < OH_) for p in L_]; q0 = None
        for q in range(402):
            ok = q < 401 and on[q]
            if ok and q0 is None: q0 = q
            if not ok and q0 is not None:
                if q-1 > q0: tube('bar', [L_[q0]+Vector((0, -.08, 0)), L_[q-1]+Vector((0, -.08, 0))], .055, br, bez=False)
                q0 = None
side = clay('#79b3d8', .1, 0, 1., 0, metal=.4); mesh('pside', [P0+Vector((0, .02, 0)), P0+Vector((0, 2*HB, 0)), ap, P1+Vector((0, .02, 0)), P1+Vector((0, 2*HB, 0))], [(0, 2, 1), (3, 4, 2)], side, None, False)
for sx in (-1, 1): box('ej', (.42, 2.4, 3.5), (sx*1.65, PY-HB-.5, 1.75), stn2, None, .06)
box('el', (3.72, 2.4, .46), (0, PY-HB-.5, 3.70), stn2, None, .06); box('ef', (9, 4.6, .06), (0, PY-HB+2.3, .0), clay('#ffe2ae', .35, 0, .3, 0, emit=.45), None, 0)
def hall(d, im):                                                                   # a lit hall behind it: warm wall, an arch, a stair of light
    y, x = np.mgrid[0:600, 0:900].astype(np.float32); g = np.clip(1-np.hypot((x-450)/520, (y-250)/430), 0, 1)[..., None]; a = np.array((236, 168, 84))*(1-g)+np.array((255, 238, 196))*g; im.paste(Image.fromarray(a.astype(np.uint8)))
    for x0 in (120, 450, 780): d.rounded_rectangle((x0-95, 130, x0+95, 700), 95, fill=(255, 244, 214)); d.rounded_rectangle((x0-78, 148, x0+78, 700), 78, fill=(250, 214, 150))
quad('ei', 9, 4.0, (0, PY-HB+4.4, 1.9), imgmat('hall', tex('hall', (900, 600), hall), 1.05, 1)); box('ec', (3.4, 3.9, .1), (0, PY-HB+2.4, 3.72), clay('#f0c98a', .8, 0, 0, 0, emit=.4), None, 0)
for sx in (-1, 1): box('rim', (9.5, 5, .35), (sx*9.6, 13.5, .175), stn2, None, .08); box('pool', (8.7, 4.2, .1), (sx*9.6, 13.5, .33), clay('#4d9cc8', .03, 0, 1., 0, metal=.3), None, 0)
cm = clay('#ffffff', .95, .2, 0, 0, 2., emit=.30); CL = [cloud(*a, None, cm) for a in ((-14.5, 70, 21.5, 2.7), (14.0, 74, 23.0, 2.9), (31, 80, 30, 3.2), (16.5, 66, 13.5, 2.4), (-18, 68, 12.5, 2.4))]; CX = [c.location.x for c in CL]; A += CL
# ================= the doors
DY = 3.2; DW, DH = 1.86, 5.35; dg, dg2, gold = clay('#0f6a5f', .30, .05, .7, 0, 9.), clay('#0b5148', .34, .05, .6, 0, 9.), clay('#f0b757', .22, 0, .4, 0, metal=.92)
for sx in (-1, 1): box('jamb', (.52, .8, DH+.35), (sx*(DW+.26), DY+.05, (DH+.35)/2), stn2, None, .06); box('jb', (.70, .95, .5), (sx*(DW+.26), DY+.05, .25), stn2, None, .06); box('jc', (.68, .95, .22), (sx*(DW+.26), DY+.05, DH+.24), stn2, None, .05)
box('lint', (2*DW+1.30, .92, .78), (0, DY+.05, DH+.72), stn2, None, .06); box('corn', (2*DW+1.72, 1.15, .20), (0, DY+.05, DH+1.20), stn2, None, .06); box('corn2', (2*DW+1.50, 1.02, .12), (0, DY+.05, DH+1.05), stn2, None, .04)
txt3d('MUSÉE DU LOUVRE', .36, (0, DY-.43, DH+.70), gold, None, .03, .004, font='Frank700latin.ttf'); box('step', (2*DW+1.9, 2.0, .10), (0, DY-.4, .05), stn2, None, .04)
LV = []
for sx in (-1, 1):
    e = empty('leaf', (sx*DW, DY, .12)); LV.append(e); q = empty('lf', (-sx*DW/2, 0, 0), e)
    box('lb', (DW-.02, .18, DH-.10), (0, 0, (DH-.1)/2), dg, q, .03)
    for z0, z1 in ((.25, 1.55), (1.80, 3.55), (3.80, DH-.38)):
        zc, zh = (z0+z1)/2, z1-z0
        for fy in (-1, 1): box('pn', (DW-.62, .08, zh-.16), (0, fy*.10, zc), dg2, q, .035); box('pn2', (DW-.92, .08, zh-.46), (0, fy*.135, zc), dg, q, .035)
        for z in (z0, z1): box('mz', (DW-.40, .06, .055), (0, -.115, z), gold, q, .02)
        for x in (-1, 1): box('mx', (.055, .06, zh), (x*(DW/2-.20), -.115, zc), gold, q, .02)
    cyl('hp', .15, .05, (-sx*(DW/2-.27), -.12, 2.66), gold, q, (R(90), 0, 0), .015); bpy.ops.mesh.primitive_torus_add(major_radius=.17, minor_radius=.032, major_segments=40, minor_segments=14); o = bpy.context.active_object; bpy.ops.object.shade_smooth(); o.data.materials.append(gold); o.parent = q; o.location = (-sx*(DW/2-.27), -.17, 2.50); o.rotation_euler = (R(90), 0, 0)
    box('astr', (.09, .07, DH-.10), (-sx*(DW/2-.03), -.10, (DH-.1)/2), gold if sx > 0 else dg, q, .02)
A += LV
# light that waits behind them
glow = quad('glow', 3.9, 5.4, (0, DY+7.5, 2.7), imgmat('gl', tex('glow', (8, 8), lambda d, im: None, bg=(255, 236, 196)), 0., 1)); glow.location.z = -20
# ================= the sign: enamel on a chain
SG = empty('sign', (0, DY-.34, 4.95)); SW, SH = 2.5, 1.42
def sg(d, im):
    W_, H_ = im.size; d.rounded_rectangle((6, 6, W_-7, H_-7), 112, fill='#d42c25'); d.rounded_rectangle((34, 34, W_-35, H_-35), 88, outline='#ffffff', width=16); d.text((W_/2, H_*.455), 'סגור', font=F(470), fill='#ffffff', anchor='mm', direction='rtl'); d.text((W_/2, H_*.835), 'F E R M É', font=F(92, 700), fill='#ffe3dd', anchor='mm')
red = clay('#cf2a24', .16, 0, 1., 0); slab('sgb', SW+.08, SH+.08, .10, .24, clay('#fff6ea', .25, 0, .8, 0), SG, .03, (0, .01, -1.55)); slab('sgr', SW, SH, .12, .2, red, SG, .02, (0, 0, -1.55)); quad('sgt', SW, SH, (0, -.0635, -1.55), imgmat('sgt', tex('sign', (1500, 852), sg, 'RGBA', (212, 44, 37, 0)), 0, .16, True, 1.), SG)
for sx in (-1, 1):
    a, b = Vector((0, 0, 0)), Vector((sx*.95, 0, -.84))
    for i in range(11): q = (i+.5)/11; o = sphere('ln', .5, a.lerp(b, q), gold, SG, (.055, .030, .10)); o.rotation_euler = (0, math.atan2(-(b-a).x, -(b-a).z)+math.pi, 0) if i % 2 else (0, math.atan2(-(b-a).x, -(b-a).z)+math.pi, R(80))
cyl('nail', .075, .22, (0, .02, .02), gold, SG, (R(90), 0, 0), .02); A.append(SG)
# ================= the suitcase that came all this way
SC = empty('case'); SB = empty('cb', (0, 0, 0), SC); cs, cs2, dk = clay('#ff7f2e', .28, .03, .8, 0, 12.), clay('#e4641a', .3, .03, .7, 0, 12.), clay('#23263a', .35, 0, .5, 0); K = Vector((0, 0, 1.13))
slab('cbod', 1.36, 1.84, .74, .24, cs, SB, .15, K)
for x in np.linspace(-.44, .44, 5): [box('rib', (.075, .06, 1.44), (x, fy*.37, 1.13), cs2, SB, .028) for fy in (-1, 1)]
slab('seam', 1.40, 1.88, .07, .26, dk, SB, .02, K)
for x in (-.5, .5):
    for y in (-.24, .24): cyl('whl', .11, .09, (x, y, .11), dk, SB, (0, R(90), 0), .03); box('fork', (.15, .15, .12), (x, y, .20), dk, SB, .03)
HD = empty('hd', (0, .12, 2.0), SB); chrome = metal('#dfe4ee', .15)
for x in (-.30, .30): cyl('rod', .035, 1.1, (x, 0, -.35), chrome, HD, bevel=.005)
slab('grip', .78, .15, .16, .07, dk, HD, .05, (0, 0, .22)); slab('hgr', .46, .10, .10, .05, dk, SB, .04, (0, -.02, 2.09))
def stk(d, im): d.ellipse((8, 8, 503, 503), fill='#f6f5fb'); im.paste(LG, (76, 76), LG)
LG = Image.open(HERE+'/icon.png').convert('RGBA').resize((360, 360), Image.LANCZOS); m_ = Image.new('L', (360, 360)); ImageDraw.Draw(m_).ellipse((2, 2, 357, 357), fill=255); LG.putalpha(m_)
quad('stk', .50, .50, (.30, -.405, 1.52), imgmat('stk', tex('stk', (512, 512), stk, 'RGBA', (0, 0, 0, 0)), 0, .35, True), SB, (90, 0, 0))
TG = empty('tag', (-.23, -.12, 2.05), SB); slab('tg', .30, .46, .03, .06, clay('#17968a', .4, 0, .4, 0), TG, .01, (0, -.37, -.26)); A += [SC, SB, HD, TG]
# ================= the calendar
CA = empty('cal'); CWd, CHt = 2.9, 3.35; slab('cbk', CWd+.16, CHt+.30, .16, .20, clay('#0f6a5f', .3, .04, .6, 0), CA, .05, (0, .12, -.02)); slab('cstack', CWd, CHt-.02, .11, .07, clay('#f3ede0', .8, .1, 0, 0), CA, .01, (0, .075, -.10))
box('chead', (CWd+.10, .26, .52), (0, 0, CHt/2-.02), clay('#d42c25', .25, .02, .8, 0), CA, .09)
for x in (-.9, -.3, .3, .9): bpy.ops.mesh.primitive_torus_add(major_radius=.15, minor_radius=.036, major_segments=32, minor_segments=12); o = bpy.context.active_object; bpy.ops.object.shade_smooth(); o.data.materials.append(chrome); o.parent = CA; o.location = (x, -.02, CHt/2+.24); o.rotation_euler = (0, R(90), 0)
def page(n):
    def f(d, im):
        W_, H_ = im.size; d.rectangle((0, 0, W_, H_), fill='#fffdf7'); fo = F(210, 800); d.text((W_/2, 215), f'{n} במרץ', font=fo, fill='#8d90a6', anchor='mm', direction='rtl'); d.line((100, 372, W_-100, 372), fill='#e9e2d2', width=6); d.text((W_/2, 625), 'שלישי', font=F(410), fill='#1b2033', anchor='mm', direction='rtl')
    return f
def stamp(d, im):
    W_, H_ = im.size; l = Image.new('L', im.size, 0); q = ImageDraw.Draw(l); q.rounded_rectangle((20, 20, W_-21, H_-21), 70, outline=255, width=30); q.rounded_rectangle((66, 66, W_-67, H_-67), 40, outline=255, width=9); q.text((W_/2, H_*.47), 'סגור', font=F(400), fill=255, anchor='mm', direction='rtl')
    a = np.asarray(l, np.float32); r = np.random.default_rng(1); n = np.asarray(Image.fromarray(r.integers(0, 255, (H_//7, W_//7)).astype(np.uint8)).resize((W_, H_), Image.BICUBIC), np.float32); a *= np.clip((n-36)/46, .30, 1); im.paste(Image.merge('RGBA', [Image.new('L', im.size, v) for v in (200, 28, 30)]+[Image.fromarray(a.astype(np.uint8))]))
stm = imgmat('stamp', tex('stamp', (1100, 520), stamp, 'RGBA', (200, 28, 30, 0)), 0, .55, True); PGS = []; BD = []
for i, n in enumerate((9, 16, 23, 30)):
    hg = empty('hinge', (0, -.045+.012*i, CHt/2-.12), CA); pg = quad('page', CWd-.04, CHt-.16, (0, 0, -(CHt-.16)/2), imgmat('pg%d' % n, tex('page%d' % n, (1240, 1440), page(n)), 0, .7), hg, (90, 0, 0), 23); md = pg.modifiers.new('bend', 'SIMPLE_DEFORM'); md.deform_method = 'BEND'; md.deform_axis = 'X'; md.angle = 0; so = pg.modifiers.new('so', 'SOLIDIFY'); so.thickness = .008
    st = quad('stm', 2.45, 1.16, (0, -.012, -2.42), stm, hg, (90, -8, 0)); PGS.append((hg, pg, st)); BD.append((md, 'angle')); A += [hg, st]
A.append(CA)
SEG = 16; MK = []; ink = clay('#d41f1f', .55, 0, 0, 0)
def onr(q): u = R(62)-2*math.pi*1.09*q; return Vector((1.36*(1+.045*q)*math.cos(u), 0, .60*(1-.10*q)*math.sin(u)+.03*math.sin(9*q)))
def thick(q): return (.030+.011*math.sin(8*q+1))*min(1, .35+q*9)*(1 if q < .9 else 1-.8*(q-.9)/.1)
for i in range(SEG):
    v, f = [], []
    for j in range(9):
        q = (i+j*1.03/8)/SEG; q = min(1, q); d_ = (onr(q+.004)-onr(q-.004)).normalized(); n_ = Vector((-d_.z, 0, d_.x))*thick(q); v += [onr(q)+n_, onr(q)-n_]
        if j: f.append((2*j-2, 2*j-1, 2*j+1, 2*j))
    MK.append(mesh('mk', v, f, ink, PGS[0][0], False)); MK[-1].location = (0, -.010-.0004*i, -1.355)
A += MK
# ================= the phone and what comes out of it
PN = phone(); CDW, CDH = 2.56, 2.56*T.get('cardasp', .578); CD = empty('card'); slab('cds', CDW, CDH, .09, .16, clay('#15182c', .22, 0, .7, 0), CD, .03); slab('cde', CDW+.07, CDH+.07, .06, .19, clay('#ff8f45', .3, 0, .6, 0, emit=.25), CD, .02, (0, .03, 0)); CP = empty('chip'); CPW, CPH = 1.30, .47; slab('cps', CPW, CPH, .10, CPH/2, clay('#33211f', .25, 0, .7, 0), CP, .04); slab('cpe', CPW+.08, CPH+.08, .07, CPH/2+.04, clay('#ff8f45', .3, 0, .6, 0, emit=.4), CP, .03, (0, .03, 0))
OC = empty('ochip'); OCW, OCH = 1.98, .46; slab('ocs', OCW, OCH, .10, OCH/2, clay('#123a36', .25, 0, .7, 0), OC, .04); slab('oce', OCW+.08, OCH+.08, .07, OCH/2+.04, clay('#4fd6b8', .3, 0, .6, 0, emit=.4), OC, .03, (0, .03, 0)); A += [PN, CD, CP, OC]
sun((52, 0, -34), 2.6, 2.0); area('key', (-4.5, -8, 6.5), (0, 0, 2.2), 420, 2.2, (1, .93, .82)); area('rim', (4.6, 1.8, 5.5), (0, -1, 2), 330, 1.4, (1, .84, .62)); area('fill', (4, -8, 1.5), (0, 0, 2), 170, 4, (.8, .9, 1)).visible_glossy = False; GL_ = area('in', (0, DY+3.2, 4.2), (0, DY-3, .5), 0., 3.0, (1, .86, .6))
E_ = T['N']
def pose(t):
    # --- the doors: they are closing when the film starts, and again when it ends
    if t < T['slam']+.6: k = ph(t, -.35, T['slam']+.35); a = 108*(1-ein(k)) if t < T['slam'] else abs(ring(t, T['slam'], 3.2, 4.5, 9))
    else: a = sum(-abs(ring(t, b_, 4.5, 5, 9)) for b_ in (T['bump2'], T['bump3']))
    k = ph(t, T['doors'], 1.0); a = max(a, 112*eback(k, .9)) if t < E_-1 else 108*(1-ein(ph(t, E_-.35, T['slam']+.35)))
    LV[0].rotation_euler = (0, 0, R(a)); LV[1].rotation_euler = (0, 0, R(-a))
    # --- the sign
    u = t-T['sign']; z = 4.95; sw = 0.; y_ = DY-.34
    if u < 0: z = 14.
    elif u < .24: z = lerp(11.5, 4.95, ein(u/.24)); sw = 5
    else: sw = 15*math.cos(2*math.pi*.86*(u-.24))*math.exp(-(u-.24)*.42); z = 4.95+.10*abs(math.sin(26*(u-.24)))*math.exp(-(u-.24)*9)
    v = t-T['doors']+.10
    if v > 0: z = 4.95+2.2*v-11*v*v; sw += 60*v; y_ -= .9*v
    if v > 1.4: z = 14.; sw = 0.
    SG.location = (0, y_, z); SG.rotation_euler = (R(-1.5*math.sin(6*u)*math.exp(-max(0, u)*1.2)) if u > 0 else 0, R(sw), 0)
    # --- the suitcase
    b = T['bump']; f0 = -1.05; stop = DY-1.02; y = 0; tilt = 0; hop = 0; sq = 0; hd = 0; yaw = 0; x = .62
    if t < b: y = lerp(-1.9, stop, ph(t, -.75, b+.75)); tilt = -9*ph(t, -.8, .8); hd = .42
    else:
        q = t-b; y = stop-1.05*eout(ph(t, b, .55)); tilt = 24*math.exp(-q*3.2)*math.cos(2*math.pi*1.35*q)-0; hop = .34*max(0, math.sin(math.pi*ph(t, b, .34))); hd = .42*(1-eio(ph(t, b+2.3, .5))); yaw = 10*eio(ph(t, b, .5)); sq = ring(t, b+.34, -.06, 3.2, 7)
        for b2, amp in ((T['bump2'], 1.), (T['bump3'], .8)):               # backs off, runs at the doors again. and again
            w = ph(t, b2-.42, .22); j = ph(t, b2-.20, .20); yaw *= 1-eio(w)*(1-eio(ph(t, b2+.1, .4)))
            if t < b2: y += -.62*amp*eio(w)*(1-ein(j))+1.05*ein(j) if t > b2-.42 else 0; tilt += (13*eio(w)*(1-j)-15*j)*amp if t > b2-.42 else 0
            else: q = t-b2; y += 1.05*(1-eout(ph(t, b2, .42))); tilt += amp*17*math.exp(-q*4.2)*math.cos(2*math.pi*1.5*q); hop += .20*amp*max(0, math.sin(math.pi*ph(t, b2, .26))); sq += ring(t, b2+.26, -.05, 3.4, 8)
        q = t-T['sign']-.24
        if q > 0: hop += .55*max(0, math.sin(math.pi*ph(t, T['sign']+.26, .36))); y -= .35*eout(ph(t, T['sign']+.26, .36)); tilt += 15*math.sin(math.pi*ph(t, T['sign']+.26, .5)); sq += ring(t, T['sign']+.62, -.09, 3.2, 6)
    if t > T['doors']:
        r = T['roll']; j = ph(t, r-.42, .42); hop = .42*math.sin(math.pi*j); hd = .42*eback(ph(t, r-.5, .35)); yaw = 10*(1-eio(j)); tilt = 0; sq = .09*math.sin(math.pi*ph(t, r-.55, .16))+ring(t, r, -.07, 3.4, 8)
        g = ph(t, r+.02, 1.32); y = lerp(stop-1.40, PY-HB+1.5, .30*g*g+.70*g); tilt = -12*math.sin(math.pi*min(1, g*2)) if g < .5 else 0; hop += .10*abs(math.sin(14*(t-r)))*(1-g)*(j >= 1); x = lerp(.62, 0, eio(ph(t, r, .5)))+2.9*ein(ph(t, r+1.24, .42)); y += 1.6*ph(t, r+1.24, .42); yaw += -58*eio(ph(t, r+1.16, .30))
        if t > r+1.70: y = lerp(-1.9, stop, ph(t, E_-.75, b+.75)) if t > E_-.78 else -14.; y = lerp(-9.0, -1.9, ph(t, E_-1.75, 1.0)) if E_-1.78 < t <= E_-.75 else y; tilt = -9; hd = .42; x = .62; yaw = 0; hop = sq = 0
    SC.location = (x, y, 0); SC.rotation_euler = (0, 0, R(yaw)); SB.location = (0, 0, max(0, hop)); SB.rotation_euler = (R(tilt), 0, 0); SB.scale = (1+sq*.5, 1+sq*.5, 1-sq); HD.location = (0, .12, 1.60+hd); TG.rotation_euler = (R(10*math.sin(7*t)*math.exp(-((t-b) % 5)*1.0)), R(16*math.sin(5.2*t)*math.exp(-((t-b) % 7)*.8)), 0)
    # --- the calendar
    c = T['cal']; k = ph(t, c, .42); z = lerp(8.4, 2.22, eback(k, 1.1)); rx = -10*(1-eio(k)); ry = ring(t, c+.25, 3.0, 1.7, 3.5); q = ein(ph(t, T['calout'], .36)); z += 6.8*q; ry += 14*q
    kick = sum(math.exp(-(t-a)*13)*math.sin(min(1, (t-a)/.03)*math.pi/2) for a in [T['stamp0']]+[a+.13 for a in T['flips']] if t >= a)
    CA.location = (0, -1.45+.30*kick, z-.05*kick+.02*math.sin(1.9*t)); CA.rotation_euler = (R(rx+3.2*kick), R(ry+.8*math.sin(1.3*t)), R(-7+3.4*math.sin(.9*t))); CA.scale = (.93,)*3
    if t < c-.05 or t > T['calout']+.5: CA.location.z = 12.
    hit = [T['stamp0']]+[a+.13 for a in T['flips']]
    for i, (hg, pg, st) in enumerate(PGS):
        a = T['flips'][i] if i < 3 else 1e9; u = t-a; fl = 0; dz = dy = dx = 0
        if u > 0: g = min(1, u/.62); fl = -205*eout(g); dz = 5.6*u*u*1.7; dy = -2.0*u; dx = (-1)**i*1.9*u
        hg.location = (dx, -.045+.012*i+dy, CHt/2-.12+dz) if u < 1.0 else (0, -60, 0); hg.rotation_euler = (R(fl), 0, R((-1)**i*46*max(0, u))); BD[i][0].angle = R(-78*math.sin(math.pi*min(1, max(0, u)/.62)))
        q = ph(t, hit[i]-.10, .10); st.scale = (lerp(1.9, 1, ein(q)),)*3 if q > 0 else (.0001,)*3; st.location = (0, lerp(-1.6, -.012, ein(q)), -2.42)
    for i, o in enumerate(MK): o.scale = (1,)*3 if T['ring']+.30*i/SEG <= t < T['calout']+1 else (.0001,)*3
    # --- the phone: never still
    p = T['phin']; k = ph(t, p, 1.0); kk = eout(k); z = lerp(-4.2, 2.16, eback(k, .7)); rz = lerp(-34, 0, kk); ry = lerp(-250, 0, eout(ph(t, p, 1.25)))
    pp = kf(t, [(p, (0, 0, 0, 0)), (T['scroll'], (0, .0, 0, 7)), (T['pop']+.1, (0, .15, 0, -9)), (T['grab'], (0, .1, 0, 6)), (T['wed']+.2, (0, .0, 0, -5)), (T['phout'], (0, 0, 0, 5))])
    q = ph(t, T['phout'], .55); z -= 7.6*ein(q); ry += 70*ein(q)
    PN.location = (pp[0], -1.35-1.35*(1-eio(ph(t, p+.42, .55)))+pp[1], z+.035*math.sin(2.1*t)); PN.rotation_euler = (R(-4+2.2*math.sin(1.7*t)), R(rz+1.6*math.sin(1.25*t)), R(ry+pp[3]+2.0*math.sin(1.45*t+.5)))
    if t < p-.03 or t > T['phout']+.7: PN.location.z = -9.
    # --- the card leaves the glass, is carried to Wednesday, and comes back open
    M = Matrix.LocRotScale(PN.location, PN.rotation_euler, None); hm = lambda px, py: M @ Vector(((px/1170-.5)*SCRW, GLASS_Y-.03, (.5-py/2532)*SCRH))
    home, chipz = hm(*T.get('cardpx', (540, 1870))), hm(*T.get('wedpx', (806, 1290))); fl_ = lambda f: Vector((.03*math.sin(1.6*t), -2.45+.05*math.sin(1.3*t), 1.72+.04*math.sin(2.2*t)))
    k1 = eback(ph(t, T['pop'], .45), 1.3); k2 = eio(ph(t, T['grab']+.12, T['drop']-T['grab']-.12)); k3 = eback(ph(t, T['back'], .42), 1.2); k4 = eio(ph(t, T['phout']-.28, .30)); f_ = fl_(0); up = Vector((0, 0, 0))
    s0 = .663; sc_ = .0001; L0 = Vector((0, -60, 0)); rot = (0, 0, 0); pr = [math.degrees(v) for v in PN.rotation_euler]; tr_ = (2.5*math.sin(1.9*t), 2.4+1.2*math.sin(1.5*t), 5*math.sin(1.15*t))
    if t >= T['pop'] and t < T['drop']+.02: g = 1-.055*math.sin(math.pi*ph(t, T['grab']-.03, .2)); L0 = home.lerp(f_, k1).lerp(chipz+Vector((0, -.25, 0)), k2)+Vector((0, -.5, .55))*math.sin(math.pi*k2); sc_ = lerp(lerp(s0, 1, k1)*g, .10, k2); rot = [lerp(a, b, k1) for a, b in zip(pr, tr_)]
    elif t >= T['back'] and k4 < 1: L0 = chipz.lerp(f_, k3).lerp(home, k4); sc_ = lerp(lerp(.10, 1, k3), s0, k4); rot = [lerp(a, b, k3*(1-k4)) for a, b in zip(pr, tr_)]
    CD.location = L0; CD.scale = (max(.0001, sc_),)*3; CD.rotation_euler = [R(v) for v in rot]
    Mc = Matrix.LocRotScale(CD.location, CD.rotation_euler, CD.scale)
    k = eback(ph(t, T['chip'], .36), 1.9)*(1-ein(ph(t, T['grab']+.02, .16))); a0 = Mc @ Vector((.40*CDW, -.06, -.36*CDH)); a1 = Mc @ Vector((.50, -.40, -.92)); CP.location = a0.lerp(a1, min(1.15, k)) if k > .01 else (0, -60, 0); CP.scale = (max(.0001, lerp(.28, 1.12+.05*math.sin(5.5*t), k)),)*3 if k > .01 else (.0001,)*3; CP.rotation_euler = (R(rot[0]), R(rot[1]-7+2.5*math.sin(3*t)), R(rot[2]))
    k = eback(ph(t, T['openchip'], .36), 1.9)*(1-ein(ph(t, T['phout']-.34, .2))); a1 = Mc @ Vector((.20, -.40, -.94)); CO = a0.lerp(a1, min(1.15, k)); OC.location = CO if k > .01 else (0, -60, 0); OC.scale = (max(.0001, lerp(.28, 1.08+.03*math.sin(4*t), k)),)*3 if k > .01 else (.0001,)*3; OC.rotation_euler = (R(rot[0]), R(rot[1]-5+2*math.sin(2.6*t)), R(rot[2]))
    # --- light from inside
    GL_.data.energy = 1200*eio(ph(t, T['doors']+.1, .7))*(1-eio(ph(t, E_-.7, .6))) if t > T['doors'] else 2600*(1-ph(t, 0, .25))*0
    for c_, x0, vx in zip(CL, CX, (.35, -.25, .3, .28, -.3)): c_.location.x = x0+vx*(t-E_*(t > E_-3))*(1 if t <= E_-3 else 1) if False else x0+1.2*vx*math.sin(2*math.pi*t/E_)
    # --- the eye
    slam = sum(a*math.exp(-(t-b_)*9)*math.sin(48*(t-b_)) for a, b_ in ((.10, T['slam']), (.045, T['sign']+.24), (.03, T['stamp0']), (.03, T['bump2']), (.03, T['bump3'])) if t >= b_)
    cp = kf(t, [(0, (0, -13.4, 2.9)), (T['slam'], (0, -13.2, 2.9)), (T['sign']+.1, (0, -12.7, 2.9)), (T['cal']-.2, (.05, -11.6, 2.95)), (T['cal']+.45, (.05, -9.5, 2.6)), (T['calout'], (.12, -9.3, 2.5)), (T['pop'], (-.12, -9.5, 2.5)), (T['phout'], (.08, -9.35, 2.5)), (T['roll']+.95, (0, -11.8, 2.9)), (E_-.6, (0, -13.6, 2.9)), (E_, (0, -13.4, 2.9)), (E_+.3, (0, -13.2, 2.9))])
    tp = kf(t, [(0, (0, 0, 4.05)), (T['sign']+.1, (0, 0, 4.0)), (T['cal']-.2, (0, 0, 3.75)), (T['cal']+.45, (0, 0, 2.62)), (T['phout']-.1, (0, 0, 2.55)), (T['doors']+.7, (0, 0, 4.05)), (E_, (0, 0, 4.05))])
    cam.location = (cp[0]+.02*math.sin(1.1*t)*math.sin(math.pi*t/E_), cp[1], cp[2]+slam); tgt.location = (tp[0]+slam*.5, tp[1], tp[2]+slam*.6)
    fy = kf(t, [(0, DY-.3), (T['cal']-.02, DY-.3), (T['cal']+.35, -1.5), (T['pop'], -1.6), (T['pop']+.4, -2.2), (T['phout'], -2.0), (T['doors']+.6, DY-.3), (E_, DY-.3)]); foc.location = (0, fy, 2.5)
bake(A, pose, N, BD+[(GL_.data, 'energy')])
TH = dict(screen=(PN, scr_corners()), card=(CD, rect(CDW, CDH, -.047)), chip=(CP, rect(CPW, CPH, -.052)), ochip=(OC, rect(OCW, OCH, -.052)))
if what == 'track': track(s, cam, TH, N, 8, out+'/track_louvre.json'); sys.exit()
fr = range(N) if what == 'all' else [int(v) for p in what.split(',') for v in (range(int(p.split('-')[0]), int(p.split('-')[1])) if '-' in p else [p])]
for f in fr:
    p = f'{out}/l_{f:04d}.png'
    if os.path.exists(p): continue
    s.frame_set(f); C.render_png(s, p, .05)
