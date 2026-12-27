"""python scene.py -- OUTDIR W H SPP FRAMES   (FRAMES like range(0,597,2) or 10,40)"""
import bl_common as B, sys, math, time, random, os
from tl import *
ARG = B.args_after_dashes(); sc = B.reset(int(os.environ.get('THREADS', 4)))
from world import *
import numpy as np
from scipy.interpolate import PchipInterpolator as Pc
HILL2[0] = slopemat('#5fae78', '#86c98a', '#cdd3d6', .22, 0, .5)
# ---------------------------------------------------------------- build
W = coll('hill'); rnd = random.Random(11)
hm = slopemat('#3aa446', '#7cc845', '#b9774c'); yy = np.arange(-41, 13, .2); hill = grid('hill', np.arange(-18, 15.01, .2), yy, hm)
_h0 = height
def pit(X, Y): y1 = lv(1)[0]; return 16*np.exp(-(((X+9.6)/1.5)**2+((Y-y1-.4)/1.7)**2))
import world as _w
_w.height = lambda X, Y: _h0(X, Y)-pit(X, Y); hv = hill.data.vertices; co = np.empty(len(hv)*3); hv.foreach_get('co', co); co = co.reshape(-1, 3); co[:, 2] -= pit(co[:, 0], co[:, 1]); hv.foreach_set('co', co.ravel()); hill.data.update(); height = _w.height
SS = np.arange(0, S[-1], .25); ribbon(-1.45, 1.45, SS, mat('#e7b98a', .9, 0, var=.10, vscale=2.5, bump=.25, bscale=20, rim=0), .035)
for w0, w1 in ((-1.36, -1.26), (1.26, 1.36)): ribbon(w0, w1, SS, mat('#fff3dc', .8, 0, rim=0), .05)
for a in np.arange(1, S[-1]-1, 1.5): ribbon(-.06, .06, np.linspace(a, a+.75, 5), mat('#ffd23f', .8, 0, rim=0), .055)
for i in range(NL):                                    # kerb stones round the bends
    for k in range(19):
        f = (k+.5)/19
        if i == 1 and f < .30: continue
        s = s_arc(i, f); p, q = pt(s), pt(s+.05)-pt(s-.05); l = math.hypot(q[0], q[1]); sd = 1 if i % 2 == 0 else -1; n = (-q[1]/l*sd, q[0]/l*sd); a = math.atan2(q[1], q[0])
        ob_from(m_box(.50, .26, .30, .07), 'kb', mat('#e5291c' if k % 2 else '#fff6e4', .5, .4), None, (p[0]+n[0]*1.72, p[1]+n[1]*1.72, p[2]+.12), (0, math.atan2(-q[2], l)*1, a))
def free(x, y, r=.8):
    if any(abs(y-lv(i)[0]) < 1.6+r and abs(x) < XL+3.5 for i in range(NL)): return False
    if min(np.hypot(PATH[::3, 0]-x, PATH[::3, 1]-y)) < 1.8+r: return False
    if abs(x+9.9) < 2 and abs(y-lv(1)[0]) < 2: return False
    return True
STA = [(2.2, 0), (-6.2, 1), (0.9, 2), (.6, 3), (-.5, 4), (4.3, 5), (1.2, 5)]
def clear(x, y): return all(not (abs(x-a) < 2.6 and -1.7 < y-lv(l)[0] < 3.5) for a, l in STA)
nb = 0
while nb < 150:
    x, y = rnd.uniform(-10.5, 10.5), rnd.uniform(-38, 7)
    if not free(x, y, .25) or not clear(x, y): continue
    z = ground(x, y); k = rnd.random(); nb += 1
    if k < .50: bush(x, y, z-.1, rnd.uniform(.6, 1.05), nb, fl=rnd.choice([None, None, '#ff4f8a', '#ffd23f', '#ffffff']))
    elif k < .80: fern(x, y, z, rnd.uniform(.6, 1.0), nb)
    else: rock(x, y, z, rnd.uniform(.35, .7), nb)
PALMS = []
for x, y, h in ((-6.4, 2.6, 4.4), (6.9, 2.4, 3.8), (-1.8, 5.2, 4.2), (8.8, -2.6, 3.6), (4.9, 4.9, 3.4), (-8.9, 3.3, 3.8)): PALMS.append(palm(x, y, ground(x, y)-.1, h, rnd.uniform(.5, 1.1), rnd.uniform(0, 6), nb+int(h*10)+int(x)))
for l in range(1, NL):
    for x, dy, h in ((-6.8+(l % 2)*1.0 if l != 1 else -3.9, 2.5, 3.3), (6.6-(l % 2)*.9, 2.7, 3.0)):  # level 1: clear of the 'right!' sign
         PALMS.append(palm(x, lv(l)[0]+dy, ground(x, lv(l)[0]+dy)-.1, h, .6, rnd.uniform(0, 6), l*7+int(x)))
ob_from(m_grid(lambda u, v: ((u-.5)*900, -150+v*900, -34), 1, 1), 'sea', mat('#19a9c9', .22, .3, rim=0, var=.18, vscale=.03))
for x, y, w, h, s in ((-34, 190, 13, 33, 1), (30, 210, 15, 38, 2), (-4, 290, 14, 34, 3), (78, 260, 18, 40, 4), (-90, 280, 17, 38, 5), (-13, 150, 6, 17, 6), (11, 170, 5, 13, 7)): karst(x, y, -35, w, h, s)
for x, y, z, s, k in ((-26, 200, 14, 7, 1), (30, 220, 22, 8, 2), (2, 260, 40, 10, 3), (-70, 240, 34, 10, 4), (75, 230, 10, 7, 5)): cloud(x, y, z, s, k)
for l in range(NL):                                     # the cliff faces
    for k in range(46):
        x = -8.0+16*k/45+rnd.uniform(-.2, .2); y = lv(l)[0]-rnd.uniform(1.95, 2.75); d_ = min(np.hypot(PATH[::3, 0]-x, PATH[::3, 1]-y))
        if d_ < 1.85: continue
        z = ground(x, y); q = rnd.random()
        if q < .42: bush(x, y, z-.12, rnd.uniform(.40, .72), 300+k+40*l, fl=rnd.choice([None, '#ff4f8a', '#ffd23f', '#ffffff', None]))
        elif q < .62: fern(x, y, z-.05, rnd.uniform(.5, .8), 300+k)
        elif q < .74: rock(x, y, z, rnd.uniform(.25, .45), 300+k, '#c98a5c')
for x_, y_, k_ in ((-11.5, 2.6, 1), (-12.6, 3.4, 2), (-10.2, 3.0, 3), (-13.6, 2.5, 4), (-9.6, 4.6, 5)): bush(x_, y_, ground(x_, y_)-.1, .95, 700+k_, fl=[None, '#ffd23f', '#ff4f8a'][k_ % 3])
# stop 0: sign and dogs
y0, z0 = lv(0); post_sign('road.png', 1.9, 1.1, -3.4, y0+2.3, z0, 1.7, .1); post_sign('road2.png', 1.5, .87, 6.1, lv(4)[0]+2.4, lv(4)[1], 1.2, -.15)
def hut(x, y, z, yaw=0, col='#d9a566'):
    g = empty('hut'); g.location = (x, y, z); g.rotation_euler = (0, 0, yaw); w = mat(col, .8, 0, bump=.4, bscale=8, var=.15, vscale=4); th = straw()
    ob_from(m_box(2.6, 1.8, 1.9, .05), 'h', w, g, (0, 0, 1.35)); ob_from(m_box(.8, .06, 1.3, .03), 'h', mat('#6e3f1f', .8, 0), g, (.5, -.92, 1.05)); ob_from(m_box(.7, .06, .6, .03), 'h', mat('#ffe7a0', .5, 0, emit=.8), g, (-.65, -.92, 1.6)); [ob_from(m_cyl(.08, .08, .5, 12), 'h', w, g, (a*1.1, b*.7, .2)) for a in (-1, 1) for b in (-1, 1)]
    ob_from(m_cyl(2.15, .12, 1.35, 4, .06), 'h', th, g, (0, 0, 2.9), (0, 0, math.pi/4), (1, .8, 1)); return g
hut(2.9, y0+4.9, z0+.4, -.12)
DOGS = [dog('#d99a52', '#8a5426'), dog('#f4ede0', '#5a3a28', '#5a3a28'), dog('#5c4336', '#33231b'), dog('#e8b878', '#b77a3a'), dog('#26242a', '#17161a', '#c98a4a'), dog('#fff6e8', '#d99a52')]
# stop 1: "right!" sign where he goes left
y1, z1 = lv(1); post_sign('arrow.png', 2.3, 1.7, -6.25, y1+2.1, z1, 1.25, .10)
# stop 2: the bar
y2, z2 = lv(2); bx = .9; wd = mat('#b9793f', .7, .1, bump=.4, bscale=6, var=.2, vscale=4); th = straw()
for x in (-1.9, 1.9): ob_from(m_cyl(.09, .09, 3.5, 14), 'bar', wd, None, (bx+x, y2+2.0, z2+1.75)); ob_from(m_cyl(.09, .09, 3.5, 14), 'bar', wd, None, (bx+x, y2+3.3, z2+1.75))
ob_from(m_box(4.0, .5, .12, .04), 'bar', mat('#e9b26a', .3, .6), None, (bx, y2+2.35, z2+1.32)); [ob_from(m_cyl(.13, .13, 1.2, 12), 'bar', mat('#d8b25a' if k % 2 else '#c79a42', .7, .1), None, (bx-1.85+k*.265, y2+2.42, z2+.65)) for k in range(15)]
ob_from(m_grid(lambda u, v: ((u-.5)*5.0+bx, y2+1.5+v*2.6, z2+3.1+1.0*math.sin(v*math.pi)**.8+.05*math.sin(u*60)), 60, 12), 'roof', th); ob_from(m_box(3.6, .25, .08, .02), 'bar', wd, None, (bx, y2+3.4, z2+2.1))
for k in range(9): ob_from(m_cyl(.09, .09, .42, 14, .03), 'btl', mat(('#2fae6b', '#e5291c', '#ffb21e', '#3b7bff', '#b25aff')[k % 5], .1, 1, rim=.8), None, (bx-1.5+k*.37, y2+3.36, z2+2.35)); ob_from(m_cyl(.035, .03, .2, 10), 'btl', mat('#fff', .3, .5), None, (bx-1.5+k*.37, y2+3.36, z2+2.65))
NEON = ob_from(m_text('1+1', 1.75, .09, .03), 'neon', mat('#ff2f8e', .3, 0, emit=3.2, rim=0), None, (bx, y2+1.35, z2+3.95)); ob_from(m_box(3.4, .10, 1.7, .08), 'nb', mat('#2a1040', .5, .3), None, (bx, y2+1.55, z2+3.95))
STOOL = [(bx-.75, y2+1.45), (bx+.75, y2+1.45)]
for x, y in STOOL: ob_from(m_cyl(.36, .36, .10, 24, .03), 'st', mat('#e5291c', .4, .5), None, (x, y, z2+.72)); ob_from(m_cyl(.05, .16, .7, 14), 'st', mat('#8a5426', .6, .1), None, (x, y, z2+.35))
CUPS = []
for k in range(2): g = empty('cup'); ob_from(m_sphere(24, 16), 'c', mat('#7a4a22', .75, 0, bump=.6, bscale=12), g, sc=(.21, .21, .19)); ob_from(m_cyl(.15, .15, .03, 20), 'c', mat('#fff6e4', .5, .2), g, (0, 0, .165)); ob_from(m_tube([(.05, 0, .1), (.10, -.02, .45)], .022, 8, 'straw'), 'c', mat('#ff4f9a', .5, .3), g); ob_from(m_cyl(.20, .01, .11, 16), 'c', mat('#ffd23f', .6, 0), g, (-.08, -.03, .46), (.2, -.3, 0)); ob_from(m_cyl(.012, .012, .36, 6), 'c', wd, g, (-.06, -.02, .30), (0, -.15, 0)); CUPS.append(g)
for k in range(12): u = k/11; ob_from(m_sphere(12, 8), 'lt', mat(('#ffe27a', '#ff7ab0', '#7ae0ff', '#a8ff8a')[k % 4], .4, 0, emit=3.5, rim=0), None, (bx-2.3+u*4.6, y2+1.42, z2+2.95-.30*math.sin(math.pi*((u*3) % 1.0001))), sc=.07)
# stop 3: photo point
y3, z3 = lv(3); px = .6; fl = [mat(c, .6, .1, rim=.7) for c in ('#ff4f9a', '#ffffff', '#ffb3d1', '#ffd23f')]
ob_from(m_box(3.6, 1.9, .14, .05), 'dk', wd, None, (px, y3+2.45, z3+.07)); r3 = random.Random(3)
for k in range(64): a = 2*math.pi*k/64; X, Z = 16*math.sin(a)**3/16, (13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a))/16; ob_from(m_sphere(16, 10), 'fr', fl[r3.randrange(4)], None, (px+X*1.75+r3.uniform(-.05, .05), y3+3.0+r3.uniform(-.1, .1), z3+2.05+Z*1.7), sc=r3.uniform(.16, .24))
post_sign('photo.png', 1.7, .46, px+2.7, y3+2.5, z3, 1.1, -.12)
STICK = empty('stick'); ob_from(m_tube([(0, 0, 0), (0, -.55, .42)], .025, 8, 'stk'), 'k', mat('#23262f', .4, .4), STICK); ph_ = empty('ph', STICK); ph_.location = (0, -.60, .52); ph_.rotation_euler = (-.35, 0, 0); ob_from(m_box(.40, .05, .24, .03), 'k', mat('#15161c', .3, .6), ph_)
FL = ob_from(m_sphere(20, 14), 'flash', mat('#ffffff', .5, 0, emit=30, rim=0), None); fa = bpy.data.lights.new('fl', 'POINT'); fa.energy = 0; fa.shadow_soft_size = .3; FLO = link(bpy.data.objects.new('flo', fa))
POL = []
for k in range(46): g = empty('pol'); ob_from(m_box(.46, .02, .54, .01, 1), 'pl', mat('#ffffff', .6, .1, rim=0), g); ob_from(m_plane(.38, .38), 'pp', imgmat('pola%d.png' % (k % 4), rough=.4), g, (0, -.012, .04)); ob_from(m_plane(.38, .38), 'pp', mat('#c9cad6', .6), g, (0, .012, .04), (0, 0, math.pi)); POL.append(g)
# stop 4: elephant trousers
y4, z4 = lv(4); mx_ = -.5
for x in (-2.0, 2.0): ob_from(m_cyl(.07, .07, 3.1, 12), 'st', wd, None, (mx_+x, y4+2.7, z4+1.55))
ob_from(m_grid(lambda u, v: (mx_+(u-.5)*4.6, y4+1.7+v*1.7, z4+3.05+.55*v), 24, 2), 'aw', None).data.materials.append(mat('#7a1f6a', .8, 0)); 
for k in range(12): ob_from(m_grid(lambda u, v, k=k: (mx_-2.3+(k+u)*.3833, y4+1.68+v*1.7, z4+3.07+.55*v), 1, 2), 'aw', mat('#ffe27a' if k % 2 else '#c22a5b', .8, 0)); ob_from(m_sphere(16, 10), 'aw', mat('#ffe27a' if k % 2 else '#c22a5b', .8, 0), None, (mx_-2.3+(k+.5)*.3833, y4+1.69, z4+3.03), sc=(.19, .03, .16))
ob_from(m_plane(2.9, .62), 'ss', imgmat('stall.png', emit=.2), None, (mx_, y4+2.0, z4+3.95)); ob_from(m_box(3.0, .08, .72, .03), 'ss', mat('#ffe27a', .5, .2), None, (mx_, y4+2.05, z4+3.95)); PNT = []
for k in range(4): PNT.append(ob_from(pants_me(), 'pn', imgmat('pants%d.png' % k, rough=.85), None, (mx_-1.45+k*.97, y4+2.75, z4+2.25), sc=.80))
ob_from(m_tube([(mx_-2, y4+2.8, z4+2.66), (mx_, y4+2.8, z4+2.60), (mx_+2, y4+2.8, z4+2.66)], .02, 6), 'ln', mat('#fff6e4', .7, 0))
ELE = elephant(); TAG = {}
for k in ('p12', 'p11'): g = empty(k); ob_from(m_box(.86, .05, .70, .03), 't', mat('#ffffff', .5, .2, rim=0), g); ob_from(m_plane(.84, .68), 't', imgmat(k+'.png', emit=.15), g, (0, -.03, 0)); TAG[k] = g
# the one who never left the sofa (from the first Reel)
g = empty('sofa'); g.location = (4.4, lv(5)[0]+2.45, lv(5)[1]-60)  # parked out of sight: he read as a third passenger at 'two left'
g.rotation_euler = (0, 0, 0); g.rotation_euler = (0, 0, -.18); so = mat('#e2483a', .85, 0, bump=.3, bscale=14, rim=.4)
for a, l in (((1.7, .9, .42, .14), (0, 0, .38)), ((1.7, .32, 1.0, .14), (0, .38, .72)), ((.34, .95, .74, .14), (-.86, 0, .5)), ((.34, .95, .74, .14), (.86, 0, .5))): ob_from(m_box(*a), 'sf', so, g, l)
SOFA = ball('sofa', '#3f7f8f', '#2a1a40', brow='#2a1440'); SOFA.e0 = .9; SOFA.maskd = False; nc = mat('#3a2a8a', .8, 0, bump=.3); at(SOFA, m_tube([(0, .1, .80), (0, .15, 1.15), (.25, .15, 1.42), (.62, .1, 1.40), (.85, .05, 1.15)], .60, 18, 'ncap', lambda t: 1.08-.98*t), nc); at(SOFA, m_torus(.70, .11, 40, 10), mat('#ffffff', .9, 0, bump=.5), (0, .08, .70)); at(SOFA, m_sphere(16, 12), mat('#ffffff', .9, 0, bump=.5), (.88, .05, 1.08), sc=.14)
# stop 5: the bump
y5, z5 = lv(5); post_sign('bump.png', 1.5, .98, 1.3, y5+2.3, z5, 1.2, .1); bump = ob_from(m_cyl(.62, .62, 2.9, 40), 'bump', mat('#ffcf24', .5, .3), None, (-.6, y5, z5-.36), (math.pi/2, 0, 0)); [ob_from(m_cyl(.63, .63, .36, 40), 'bump', mat('#1c1c22', .6, .1), None, (-.6, y5-1.1+k*.72, z5-.355), (math.pi/2, 0, 0)) for k in range(4)]
CHICK = empty('chick'); ob_from(m_sphere(20, 14), 'c', mat('#fff6e4', .8, 0, bump=.4), CHICK, (0, 0, .28), sc=(.24, .19, .21)); ob_from(m_sphere(16, 12), 'c', mat('#fff6e4', .8, 0), CHICK, (.17, 0, .50), sc=.12); ob_from(m_cyl(.05, .0, .12, 10), 'c', mat('#ff9a1f', .5, 0), CHICK, (.32, 0, .49), (0, math.pi/2, 0)); ob_from(m_sphere(10, 8), 'c', mat('#e5291c', .6, 0), CHICK, (.17, 0, .63), sc=(.07, .025, .06)); [ob_from(m_sphere(8, 6), 'c', mat('#111', .3, .5, rim=0), CHICK, (.25, s*.075, .53), sc=.022) for s in (-1, 1)]; [ob_from(m_cyl(.014, .014, .14, 6), 'c', mat('#ff9a1f', .6, 0), CHICK, (0, s*.07, .06)) for s in (-1, 1)]
# ---------------------------------------------------------------- beach
BEACH = coll('beach'); BX = 400.
bg = lambda X, Y: np.where(Y > 5.5, -(Y-5.5)*.16, 0)+.06*np.sin(X*.9+Y*.5)+.05*np.sin(Y*1.7-X*.4)*(Y < 5)
sand = grid('sand', np.arange(-30, 30.1, .3), np.arange(-20, 16, .25), mat('#f5d59c', .95, 0, var=.07, vscale=1.2, bump=.5, bscale=9, rim=0), bg); sand.location.x = BX
wm = bpy.data.materials.new('water'); wm.use_nodes = True; N, L = wm.node_tree.nodes, wm.node_tree.links; b = N['Principled BSDF']; gm = N.new('ShaderNodeNewGeometry'); sx = N.new('ShaderNodeSeparateXYZ'); L.new(gm.outputs['Position'], sx.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 6; mr.inputs['From Max'].default_value = 60; L.new(sx.outputs['Y'], mr.inputs['Value']); cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*lin('#8df0dc'), 1); cr.color_ramp.elements[1].color = (*lin('#0f8fc0'), 1); e = cr.color_ramp.elements.new(.25); e.color = (*lin('#33cfd0'), 1); L.new(mr.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .16
WN = N.new('ShaderNodeTexNoise'); WN.noise_dimensions = '4D'; WN.inputs['Scale'].default_value = .9; WN.inputs['Detail'].default_value = 3; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.45, 1.3, 1); L.new(gm.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], WN.inputs['Vector']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .35; bp.inputs['Distance'].default_value = .3; L.new(WN.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
ob_from(m_grid(lambda u, v: (BX+(u-.5)*600, 4+v*600, -.12), 1, 1), 'water', wm)
FOAM = [ob_from(m_grid(lambda u, v, k=k: ((u-.5)*60, (v-.5)*(.5-.12*k)+.35*math.sin(u*31+k*2)+.2*math.sin(u*73+k), 0), 200, 2), 'foam', mat('#ffffff', .7, 0, emit=.15, rim=0), None, (BX, 6.6+k*2.2, -.07)) for k in range(3)]
for x, y, w, h, s in ((-15, 105, 6.5, 20, 11), (17, 125, 8, 27, 12), (38, 170, 12, 32, 13), (-42, 160, 11, 30, 14), (2, 210, 8, 19, 15), (-4, 120, 2.6, 8, 16)): karst(BX+x, y, -1, w, h, s)
for x, y, z, s, k in ((-20, 230, 42, 8, 21), (24, 240, 56, 9, 22), (50, 220, 34, 6, 23)): cloud(BX+x, y, z, s, k)
BP = [palm(BX-7.4, 4.5, 0, 6.4, 2.6, .25, 71), palm(BX+7.6, 3.6, 0, 5.8, 2.4, 2.9, 72), palm(BX-9.2, 1.5, 0, 5.0, 1.6, .1, 73)]
for x, y, s, k in ((-8, 3.4, 1.0, 1), (8.4, 2.6, 1.1, 2), (-9.5, .4, .8, 3), (9.6, .5, .9, 4)): fern(BX+x, y, 0, s*1.3, k+80)
for x, c1 in ((-5.4, '#e5291c'), (5.6, '#1259e8')):         # parasols
    g = empty('par'); g.location = (BX+x, 5.0, 0); g.rotation_euler = (0, .12 if x < 0 else -.12, 0); ob_from(m_cyl(.05, .05, 2.8, 10), 'p', mat('#ffffff', .5, .2), g, (0, 0, 1.4))
    for k in range(8): a0 = k*math.pi/4; ob_from(m_grid(lambda u, v, a0=a0: (1.7*math.sin(v*1.15)/math.sin(1.15)*math.cos(a0+u*math.pi/4), 1.7*math.sin(v*1.15)/math.sin(1.15)*math.sin(a0+u*math.pi/4), 2.8+.9*(math.cos(v*1.15)-1)), 6, 8), 'p', mat(c1 if k % 2 else '#fff6e4', .7, 0), g)
PHONE = empty('phone'); ob_from(m_box(2.62, .26, 5.5, .24, 6), 'ph', mat('#14151d', .25, .8), PHONE, (0, 0, 2.75)); SCR = []
def rr_plane(w, h, r, key):
    def f():
        P = []; [P.append((sx_*(w/2-r)+r*math.cos(a), sz*(h/2-r)+r*math.sin(a))) for sx_, sz, a0 in ((1, 1, 0), (-1, 1, math.pi/2), (-1, -1, math.pi), (1, -1, 1.5*math.pi)) for a in [a0+k*math.pi/16 for k in range(9)]]; me = bpy.data.meshes.new('rr'); me.from_pydata([(x, 0, z) for x, z in P], [], [list(range(len(P)))]); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.array([(P[l.vertex_index][0]/w+.5, P[l.vertex_index][1]/h+.5) for l in me.loops], 'f').ravel()); me.update(); return me
    return cached(('rr', key), f)
for k in range(2): SCR.append(ob_from(rr_plane(2.44, 5.28, .20, 'scr').copy(), 'scr', imgmat('phone%d.png' % k, emit=.95, rough=.15), PHONE, (0, -.134, 2.75)))
# ---------------------------------------------------------------- shared actors
ACT = coll('actors'); TT = tuktuk(); C = cast(); CAT = cat(); C['cat'] = CAT; MAP = empty('map'); MF = ob_from(m_grid(lambda u, v: ((u-.5)*1.25, .10*math.cos(u*math.pi*4)*.5, (v-.5)*.86), 24, 4, 'map'), 'mp', imgmat('map.png', rough=.8), MAP); MF.data.materials[0].use_backface_culling = False
CH = empty('chute'); ob_from(m_grid(lambda u, v: (1.5*math.sin((u-.5)*2.4), (v-.5)*1.5, .75*math.cos((u-.5)*2.4)+.06*math.cos(u*math.pi*8)), 32, 6), 'mc', imgmat('map.png', rough=.8), CH); [ob_from(m_tube([(a*1.35, b*.6, .25), (a*.25, 0, -1.25)], .014, 5, ('cord', a, b)), 'cd', mat('#fff6e4', .7, 0), CH) for a in (-1, 1) for b in (-1, 1)]
cl_ = bpy.data.lights.new('cab', 'POINT'); cl_.energy = 55; cl_.color = (1, .86, .66); cl_.shadow_soft_size = .5; CL = link(bpy.data.objects.new('cab', cl_), TT.b); CL.location = (.1, -.75, 2.62); CL2 = link(bpy.data.objects.new('cab2', cl_), TT.b); CL2.location = (.1, .75, 2.62)
BAN = empty('ban'); ob_from(m_box(4.1, .16, 1.32, .16, 5), 'bn', mat('#ffffff', .35, .5, rim=0, emit=.15), BAN); ob_from(m_plane(3.80, 1.165), 'bn', imgmat('banner.png', emit=.5), BAN, (0, -.085, 0))
TTL = empty('ttl'); ob_from(m_box(4.66, .14, 1.30, .14, 5), 'tl', mat('#ff9a4a', .35, .5, rim=0, emit=.2), TTL); ob_from(m_plane(4.46, 1.113), 'tl', imgmat('title.png', emit=1.0), TTL, (0, -.078, 0))
LNK = []
for k in range(7): g = empty('lnk'); ob_from(m_box(.62, .16, .62, .15, 5), 'lk', mat('#23c25e', .3, .7, emit=.25, rim=0), g); [ob_from(m_torus(.115, .036, 24, 8), 'lk', mat('#ffffff', .4, .3, emit=.4, rim=0), g, (sg*.075, -.10, sg*.075), (math.pi/2, .785, 0), (1.35, .8, 1)) for sg in (-1, 1)]; LNK.append(g)
WORN = wear_pants(C['moti'], 0); SM = mat('#fff3e0', .95, 0, rim=0); DUST = [ob_from(m_sphere(14, 10), 'du', mat('#efd3ae', .95, 0, rim=0), None) for _ in range(44)]; SMOKE = [ob_from(m_sphere(14, 10), 'smk', mat('#c9ccd4', .95, 0, rim=0), None) for _ in range(10)]; GRAIN = [ob_from(m_sphere(10, 8), 'gr', mat('#f0cf96' if k % 2 else '#e4bd7e', .95, 0, rim=0), None) for k in range(90)]; HEART = [ob_from(heart_me(), 'he', mat('#ff2f5e', .3, .7, rim=.6), None) for _ in range(12)]; STAR = ob_from(m_sphere(8, 6), 'star', mat('#fffbe0', .5, 0, emit=12, rim=0), None); LEAFP = [ob_from(LEAF(.6, .22, .3, 9), 'lp', mat('#3fae3f' if k % 2 else '#8ccc3a', .5, .2), None) for k in range(16)]
ZZ = [ob_from(m_text('Z', .5, .06, .02), 'z', mat('#ffffff', .4, .4, emit=.6, rim=0), None) for _ in range(3)]
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; bgd = N['Background']; tc = N.new('ShaderNodeTexCoord'); sx = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sx.inputs[0]); WR = N.new('ShaderNodeValToRGB'); L.new(sx.outputs['Z'], WR.inputs[0]); L.new(WR.outputs[0], bgd.inputs[0]); WR.color_ramp.elements.new(.18)
SUN = bpy.data.lights.new('sun', 'SUN'); SUN.angle = .045; SO = link(bpy.data.objects.new('sun', SUN)); sc.collection
cam = B.add_camera(sc, (0, 0, 0), (0, 0, 0), 60); HF = math.radians(22); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.angle = HF
vs = sc.view_settings; vs.view_transform = 'AgX'; vs.look = 'AgX - Medium High Contrast'
try: vs.view_transform = 'Khronos PBR Neutral'; vs.look = 'None'
except Exception as e: print(e)
[setattr(o, 'visible_shadow', False) for o in DUST+SMOKE+ZZ]
freeze()
# ---------------------------------------------------------------- motion
_ks = Pc([k[0] for k in SK]+[13.12, 13.6], [s_of(k[1], k[2]) for k in SK]+[s_arc(5, .42), s_arc(5, .8)])
def sp(t): return float(_ks(cl(t, -.2, 13.6)))
def smooth(f, t, w=.10, n=5): return sum(f(t+(k-n//2)*w) for k in range(n))/n
def tpos(t): return pt(sp(t))
def vel(t): return (tpos(t+.03)-tpos(t-.03))/.06
def heading(t): v = pt(sp(t)+.35)-pt(sp(t)-.35); return math.atan2(v[1], v[0]), math.atan2(v[2], math.hypot(v[0], v[1]))
def dip(t): return sum(-.16*spring(t, e+.02, 2.6, 5) for e in EX.values())
def nleft(t): return ([8]+[n for a, n in CNT if t >= a])[-1]
JUMP = lambda t, a, b, h: 4*h*((t-a)/(b-a))*(1-(t-a)/(b-a)) if a < t < b else 0
import functools
@functools.lru_cache(4096)
def ttM(t):
    """World matrix of the wheels' frame and of the sprung body."""
    if t < CUT:
        p = tpos(t); yaw, pit = heading(t); hop = JUMP(t, -.34, .30, 1.0)+JUMP(t, .62, .92, .22)+JUMP(t, 12.16, 12.74, 1.5)
        pp = -.10*math.cos((t+.34)/.64*math.pi) if t < .3 else 0; pp += -.34*math.cos(cl((t-12.16)/.58)*math.pi) if 12.16 < t < 12.74 else 0
        k = ein(t, 12.80, 13.1, 1.6); p = p+np.array([0, -7*k, 6.5*k]); pit = pit+.5*k
        a = smooth(lambda q: (heading(q+.05)[0]-heading(q-.05)[0]+math.pi) % (2*math.pi)-math.pi, t, .05)/.1*np.linalg.norm(vel(t)); roll = cl(a*.0032, -.20, .20); amp = .025
        R_ = Matrix.Translation((*p[:2], p[2]+hop)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(-pit-pp, 4, 'Y')
        z = -.16*nleft(t)/8+dip(t)-.16*spring(t, .30, 3, 5)-.10*spring(t, .92, 3, 6)-.22*spring(t, 12.74, 3, 5)
        body = Matrix.Translation((0, 0, z+amp*math.sin(t*43)*.6)) @ Matrix.Rotation(roll+.012*math.sin(t*31), 4, 'X') @ Matrix.Rotation(.02*math.sin(t*23)-.06*spring(t, .30, 3, 4), 4, 'Y'); return R_, body, hop
    b = t-CUT
    if t < 18.85:
        k = eout(b, .30, 1.05, 2.2); x = lerp(-9.5, -3.6, cl(b/.30)) if b < .30 else lerp(-3.6, -1.0, k); z = 7.5*(1-cl(b/.30)**2) if b < .3 else JUMP(b, .30, .52, .35); pit = -.42*(1-cl(b/.3)) if b < .3 else .0
        yaw = .30*math.sin(cl((b-.3)/.75)*math.pi) if b > .3 else 0; bz = -.05-.30*spring(b, .30, 2.8, 4)-.12*spring(b, .52, 3, 5); bz += sum(-.03*spring(t, v, 4, 7) for v in LAND.values())-.10*spring(t, LAND['omer'], 4, 5)
        return Matrix.Translation((BX+x, 1.6, z)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(-pit, 4, 'Y'), Matrix.Translation((0, 0, bz)) @ Matrix.Rotation(-.10*spring(b, .30, 2.4, 3.5)-.05*spring(b, 1.05, 2.5, 5), 4, 'Y'), z
    u = t-18.85; x = -1.0-.25*ss(u, .1, .5)+30*max(0, u-.55)**2*1.0; hop = lerp(0, 1.0, ss(u, .72, 1.05)); bz = -.16*ss(u, .1, .5)-.12*spring(u, .42, 3.4, 5)
    return Matrix.Translation((BX+x, 1.6, hop)) @ Matrix.Rotation(-.10*ss(u, .75, 1.05), 4, 'Y'), Matrix.Translation((0, 0, bz)) @ Matrix.Rotation(.02*math.sin(u*40)-.05*ss(u, .55, .7)*(1-ss(u, .8, 1.0)), 4, 'Y'), hop
def seat(n, t):
    A, b, _ = ttM(t); k = .028; P = Matrix(A) @ b @ Vector(SEAT[n])
    if n in ('nav', 'yoni', 'omer', 'ron', 'gal') and .04 < t < CUT-.05:           # loose ones lag behind the motion
        a = (np.array((ttM(t+.05)[0]).translation)-2*np.array(A.translation)+np.array((ttM(t-.05)[0]).translation))/.0025; q = cl(np.linalg.norm(a), 0, 60)/max(1e-6, np.linalg.norm(a)); a = a*q; P = P-Vector((a[0]*.0045, a[1]*.0045, 0))
    return P
def hop(p0, p1, t, a, b, h): k = cl((t-a)/(b-a)); return Vector(p0).lerp(Vector(p1), k)+Vector((0, 0, 4*h*k*(1-k)))
def squ(t, t0, a=.5, f=3.4, d=7): return -a*spring(t, t0, f, d)
def tt_heading(t): v = (ttM(t)[0]).to_3x3() @ Vector((1, 0, 0)); return v
def yaw_to(v, k=1.): return cl(math.atan2(v[0], -v[1]), -1.15*k, 1.15*k)
def vis(o, v): [hide(q, not v) for q in walk(o)]
PL = {k: Vector((BX+x, y, R)) for k, x, y in (('dana', -2.75, -2.9), ('nav', -1.75, -1.6), ('ron', -.55, -1.9), ('gal', .62, -2.4), ('noa', 1.35, -4.0), ('moti', .10, -4.3), ('omer', -1.45, -4.0))}
def ride(n, t, scale=1., **k):
    """On the tuk-tuk, holding on."""
    hd = tt_heading(t); p = seat(n, t); r = math.asin(cl(((ttM(t)[0] @ ttM(t)[1]).to_3x3() @ Vector((1, 0, 0))).z, -1, 1)); d = dict(yaw=yaw_to(hd)*.45, roll=-r*.9*(1 if hd.x > 0 else -1), pitch=0, sq=.05*math.sin(t*22+len(n))+(-.35*spring(t, .30, 3, 5) if t < 2 else 0)+(-.4*spring(t, 12.74, 3, 5) if t > 12 else 0)); d.update(k); put(C[n], p, t, scale, **d); return p
def pose(t):
    f0 = t < CUT; W.hide_render = not f0; BEACH.hide_render = f0; b = t-CUT; A, Bm, hp = ttM(t); TT.root.matrix_world = A; TT.b.matrix_basis = Bm
    dist = sp(t) if f0 else (A.translation.x*1.0); [setattr(w_, 'rotation_euler', (0, dist/r, 0)) for w_, r in TT.wh]
    if f0: TT.wh[0][0].rotation_euler.z = cl(smooth(lambda q: (heading(q+.1)[0]-heading(q)[0]+math.pi) % (2*math.pi)-math.pi, t)*1.2, -.5, .5)
    n = nleft(t); n = 'h%d' % n if LAND['nav'] <= t < 18.95 else n; [setattr(o, 'hide_render', k != n) for k, v in TT.num.items() for o in v]
    ch = [a for a, _ in CNT[1:]]; sw = sum(spring(t, a, 2.4, 4) for a in ch if t < a+1.5)*(1 if f0 else .8); fl_c = [a for a in ch if a < CUT]+[18.95]; flip = sum(ss(t, a-.10, a+.10)*2*math.pi for a in fl_c if t < a+.12) if any(abs(t-a) < .12 for a in fl_c) else 0
    TT.bd.rotation_euler = (.25*sw, .05*math.sin(t*19)+.10*sw, flip); TT.bd.scale = (1+.12*abs(sw),)*3
    hx = 1 if tt_heading(t).x > 0 else -1; blink = t*3 % 1 < .5
    # palms breathe
    for i, q in enumerate(PALMS+BP): q.rotation_euler = (.05*math.sin(t*2+i), .06*math.sin(t*2.6+i*1.7), 0)
    # ---- cat
    hd = tt_heading(t); cy = yaw_to(hd, .98)
    if f0: put(CAT, seat('cat', t), t, yaw=cy*.42, mouth='flat', hl=(-.45, -.75, -.25), hr=(.45, -.75, -.25), sq=.03*math.sin(t*22))
    else:
        k1 = pulse(b, .92, 1.04, 1.24, 1.34); k2 = ss(b, 1.24, 1.36)*(1-ss(t, 18.7, 18.85)); up = lerp(lerp(.60, -1.0, k1), .05, k2); put(CAT, seat('cat', t), t, yaw=up, pitch=.0+.25*k1*0, mouth='flat', sq=.03*math.sin(t*22)*(b < 1 or t > 18.9)+(.10*abs(math.sin((t-17.8)*9)) if 17.8 < t < 18.8 else 0), hl=(-.45, -.75, -.25), hr=(.45, -.75, -.25))
    # ---- riders
    scream = dict(mouth='yell', br=.9, ey=1.1, lid=0); wob = math.sin(t*20)
    hook = 1-ss(t, .28, .55)
    def crowd(n, seed, **k):
        if t < .42: return ride(n, t, **{**scream, 'hl': (-.55, -.2, .45), 'hr': (.55, -.2, .45), 'hrl': .4, 'hrr': -.4, 'noblink': True, **{a: v for a, v in k.items() if a in ('yaw',)}})
        return ride(n, t, **k)
    # dana
    ds = Vector((1.55, y0+2.15, z0+R)); dg = Vector((2.6, y0+2.1, z0))
    if t < EX['dana']:
        see = ss(t, 1.35, 1.5); crowd('dana', 1, yaw=lerp(.3, 1.0, see), pitch=-.1*see, mouth='yell' if t > 1.62 else 'o' if see > .5 else 'grin', ey=1+.28*see, br=see, lid=.1*(1-see), hl=(-.4-.05*see, -.5*see-.1, -.1+.35*see), hr=(.4+.05*see, -.5*see-.1, -.1+.35*see), gx=.2)
    elif f0:
        a, e = EX['dana'], EX['dana']+.42; p = hop(seat('dana', a), ds, t, a, e, 1.9); hug = ss(t, e+.02, e+.16); put(C['dana'], p+Vector((.38*hug, -.10*hug, .05*abs(math.sin(t*9))*hug)), t, yaw=lerp(1.0, .35, hug), roll=.25*hug*math.sin(t*7)*.6, sq=.25*pulse(t, a, a+.1, e-.1, e)+squ(t, e, .5), mouth='yell' if t < e+.35 else 'grin', lid=0, low=.30*hug, ey=1.08, br=.9, hl=(-.4, -.5, .1), hr=(lerp(.5, .95, hug), -.55, lerp(.4, .15, hug)), noblink=True)
    for i, q in enumerate(DOGS):
        if not f0: continue
        if i == 0: dogput(q, dg, t, yaw=lerp(-.35, -.75, ss(t, 2.4, 2.6)), s=1.05, hop=.12*abs(math.sin(t*11))*ss(t, 1.2, 1.4))
        else: a = 2.72+.13*i; T_ = [(0, 0, 0), (.75, y0+1.35, z0), (3.45, y0+1.75, z0), (.55, y0+2.6, z0), (1.45, y0+1.75, z0+1.02), (2.3, y0+1.15, z0)][i]; S_ = [(0, 0, 0), (-2.6, y0+3.2, z0), (6.2, y0+3.0, z0), (-1.5, y0+4.6, z0+.5), (1.5, y0+4.6, z0+.6), (4.6, y0+3.4, z0)][i]; k = cl((t-a)/.40); p = Vector(S_).lerp(Vector(T_), k); dogput(q, p, t, yaw=lerp(math.atan2(T_[0]-S_[0], -(T_[1]-S_[1])), [0, .5, -.7, .4, .1, -.3][i], ss(k, .8, 1)), s=[1, .85, .95, .8, .72, .7][i] if t > a-.02 else 0, hop=.9*4*k*(1-k) if i == 4 else .35*abs(math.sin(k*math.pi*2.5))*(k < 1)+(.09*abs(math.sin(t*10+i)) if k >= 1 else 0)); vis(q.g, t > a-.02)
    for i, q in enumerate(HEART):
        a = 2.62+.17*i; k = (t-a)/.95; on_ = 0 < k < 1 and f0; q.hide_render = not on_
        if on_: q.location = (1.9+.9*math.sin(i*2.4)+.18*math.sin(t*6+i), y0+1.5-.3*(i % 2), z0+1.25+1.9*k); s = .20*back(k, 0, .25)*(1-ss(k, .75, 1)); q.scale = (s, s, s); q.rotation_euler = (0, .25*math.sin(t*5+i), .5*math.sin(t*3+i))
    # navigator
    nv = C['nav']; e = EX['nav']; hold = Vector((-9.0, y1+.1, z1+2.6)); chute = False; mp = None
    if t < e:
        tk = ss(t, 4.15, 4.3); pt_ = tk*(1 if (t*4.4) % 1 < .6 else .55); p = crowd('nav', 2, yaw=lerp(.35, -.55, tk), mouth='yell' if tk > .5 and (t*6) % 1 < .62 else 'grin', ba=-.3, br=.3, gx=-.3*tk, hl=lerp(-.55, -1.02, pt_) and (lerp(-.5, -1.05, pt_), lerp(-.75, -.35, pt_), lerp(-.35, .15, pt_)), hr=(.42, -.85, -.42)); mp = (p, .30 if t > .42 else .30, .95)
        if t < .42: mp = (p, .5, .95)
    elif f0 and t < 6.0:
        a = e; k = eout(t, a, a+.48, 2); p0 = seat('nav', a); p = p0.lerp(hold, k); lk = ss(t, 5.50, 5.58); cam_ = ss(t, 5.70, 5.76); fall = max(0, t-5.86); p = p+Vector((0, 0, .05*math.sin(t*30)*(1-lk)-30*fall**2)); put(nv, p, t, yaw=lerp(-.9, .15, lk), pitch=lerp(0, .30, lk)*(1-cam_), mouth='yell' if t < 5.45 else 'smile' if cam_ < .5 else 'wavy' if t < 5.86 else 'yell', lid=.0 if cam_ else .25*lk, gz=-.7*lk*(1-cam_), br=.2+.8*cam_, ba=.9*cam_, ey=1+.25*cam_, sq=.35*ss(t, 5.86, 5.95)-.12*pulse(t, 5.76, 5.8, 5.84, 5.87), hl=(-.5, -.75, -.30) if t < 5.86 else (-.4, -.1, .95), hr=(.5, -.75, -.30) if t < 5.86 else (.4, -.1, .95), noblink=True); mp = (p, .30, .95) if t < 6 else None
    elif f0:
        fc = CAMF(t); j = (t-6.95)/1.15 if t < 9 else (t-11.5)/1.6; d_ = 3.6 if t < 9 else 4.4; sg = -1 if t < 9 else 1; p = Vector((fc[0]+sg*d_-sg*.6*j, fc[1]-1.5, fc[2]+5.6-6.5*j)) if (0 < j < 1.05) else Vector((0, 0, -200)); sway = .22*math.sin(t*3.2); put(nv, p, t, yaw=-sg*.5, roll=sway, mouth='grin', hl=(-.42, -.1, .92), hr=(.42, -.1, .92), low=.4); chute = (p, sway)
    # the pair
    for i, nme in enumerate(('ron', 'gal')):
        e = EX[nme]; q = C[nme]
        if t < e: see = ss(t, 6.12, 6.24); crowd(nme, 3, yaw=lerp(.4*hx, .75, see) if t > 6 else .4*hx, mouth='yell' if t > 6.3 else 'o' if see > .5 else ('grin' if i else 'teeth' if 3 < t < 5.9 else 'grin'), ey=1+.3*see, br=see, lid=.1*(1-see), hr=(.75, -.15, .1), hl=(-.35, -.55, -.2))
        elif f0:
            st = Vector((*STOOL[i], z2+.77+R)); p = hop(seat(nme, e), st, t, e, e+.44, 1.5); la = e+.44; ck = pulse(t, 7.12, 7.24, 7.34, 7.5); s_ = 1 if i == 0 else -1; hh = (s_*.70, -.45, .15+.15*ck) ; put(q, p+Vector((s_*.10*ck, 0, 0)), t, yaw=s_*lerp(.1, .45, ss(t, 7.0, 7.1)), roll=s_*.10*ck, sq=.25*pulse(t, e, e+.1, la-.1, la)+squ(t, la, .5), mouth='yell' if t < 7.0 else 'grin', low=.7*ss(t, 7, 7.2), lid=.15+.2*ss(t, 7, 7.2), br=.6, hr=hh if s_ > 0 else (.6, -.2, -.1), hl=hh if s_ < 0 else (-.6, -.2, -.1)); cu = CUPS[i]; vis(cu, t > la); cu.location = p+Vector((s_*.10*ck+s_*.70, -.52, .22+.15*ck)); cu.rotation_euler = (0, s_*.25*ck, 0); cu.scale = (back(t, la, la+.15),)*3
    if t < EX['ron']: [vis(c, False) for c in CUPS]
    NEON.scale = (1+.06*math.sin(t*12),)*3 if f0 else (1, 1, 1); NEON.hide_render = f0 and 5.6 < t < 6.1 and (t*13) % 1 < .35
    # noa
    e = EX['noa']; na = C['noa']; sp_ = Vector((px-.05, y3+2.2, z3+.14+R)); stick = None; fl_ = max([0]+[1-(t-a)/.09 for a in FLASH if 0 <= t-a < .09])
    if t < e: see = ss(t, 8.0, 8.12); crowd('noa', 5, yaw=.35*hx if see < .5 else -.2, mouth=('yell' if t > 8.15 else 'grin') if see > .5 else ('teeth' if 11 > t > 5 else 'grin'), ey=1+.18*see, br=.5*see, hl=(-.5, -.6, -.1), hr=(.55, -.5, .1+.5*see))
    elif f0:
        la = e+.38; p = hop(seat('noa', e), sp_, t, e, la, 1.9); m_ = sum(t >= a for a in FLASH); PS = [(.35, 0, 'grin', 0, 0), (-.5, .25, 'o', .3, 0), (.6, -.3, 'grin', 0, .9), (0, .3, 'smirk', .5, 0), (-.6, -.25, 'yell', 0, 0), (.4, .3, 'o', .95, 0), (-.2, -.3, 'grin', .1, 1), (.5, .1, 'smirk', .4, 0), (0, 0, 'grin', .2, .3)][min(m_, 8)]
        put(na, p, t, yaw=PS[0], roll=PS[1], mouth=PS[2] if t > la else 'grin', lid=PS[3], low=PS[4], br=.4, sq=.25*pulse(t, e, e+.1, la-.1, la)+squ(t, la, .5)+.10*fl_, hl=(-.72, -.25, .35 if m_ % 2 else -.1), hr=(.72, -.45, .30), hrl=.5 if m_ % 2 else 0, noblink=True); stick = p
    vis(STICK, stick is not None and t > e+.2); 
    if stick is not None: STICK.location = stick+Vector((.42, -.28, .17)); STICK.rotation_euler = (0, .15, .35)
    FL.hide_render = fl_ <= 0; fa.energy = 900*fl_
    if fl_ > 0 and stick is not None: FL.location = stick+Vector((.62, -.90, .72)); FL.scale = (.10+.12*fl_,)*3; FLO.location = FL.location
    for i, g in enumerate(POL):
        if f0:
            a = FLASH[0]+.05+i*.030; k = t-a; v = k > 0; vis(g, v)
            if v:
                r = random.Random(i*7+1); sd = -1 if i % 2 else 1; vx, vy, vz = sd*r.uniform(.75, 2.1), r.uniform(-1.0, .5), r.uniform(3.4, 5.6); g0 = 9.; h0 = 1.0; q = math.sqrt(vz*vz+2*g0*h0); tl_ = (vz+q)/g0; kk = min(k, tl_); lay = .02+.010*i; g.location = (px+.45*sd+vx*kk, y3+2.35+vy*kk, z3+.10+h0+vz*kk-g0/2*kk*kk+(lay if k >= tl_ else 0)); g.rotation_euler = (-(1.45 if k >= tl_ else kk*r.uniform(4, 9)), r.uniform(-.3, .3), r.uniform(-1, 1)+(0 if k >= tl_ else kk*3)); g.scale = (1.15,)*3
        else: vis(g, False)
    # moti and the elephant
    e = EX['moti']; mo = C['moti']; ms = Vector((mx_+1.22, y4+1.35, z4+R)); la = e+.38; es = Vector((mx_-1.15, y4+1.55, z4+.72)); tg = False; vis(WORN, False)
    if t < e: see = ss(t, 9.7, 9.82); crowd('moti', 6, yaw=.4*hx if see < .5 else .5, mouth='frown' if see > .5 else ('teeth' if t > 3 else 'grin'), ba=-.8*see, br=.2, lid=.2+.15*see, hl=(-.45, -.55, -.2), hr=(.5, -.5, -.1))
    elif f0:
        p = hop(seat('moti', e), ms, t, e, la, 1.9); sh = ss(t, 10.62, 10.74); ln_ = .5+.5*math.sin((t-10.7)*13) if t > 10.7 else 0; put(mo, p+Vector((-.16*sh*ln_, 0, 0)), t, yaw=lerp(.4, -.72, ss(t, la-.1, la+.05)), pitch=-.08*sh, mouth=('yell' if (10.12 < t < 10.80 or 10.90 < t < 11.35) and (t*6.3) % 1 < .62 else 'frown'), ba=-1., br=-.15+.6*(t < 10.6 and t > la), lid=.22, sq=.2*pulse(t, e, e+.1, la-.1, la)+squ(t, la, .5)+.05*sh*ln_, hl=(lerp(-.55, -.62, sh), -.55, lerp(-.1, .30, sh)), hr=(.62, -.35, -.05), noblink=True); tg = sh > .02; TAG['p11'].location = p+Vector((-.16*sh*ln_-.62, -.60, .62)); TAG['p11'].scale = (back(t, 10.62, 10.76)*.92,)*3; TAG['p11'].rotation_euler = (0, -.10+.12*ln_, 0)
    vis(TAG['p11'], tg); lz = .5-.5*math.sin((t-10.7)*13) if t > 10.7 else 0
    if f0: put(ELE, es+Vector((.10*lz, 0, 0)), t, 1.25, yaw=.28, mouth='flat', ms=.8, lid=.42, sq=.04*lz, hl=(-1.1, 0, -.4), hr=(1.0, -.3, -.5)); TAG['p12'].location = es+Vector((.90+.10*lz, -1.08, -.08+.10*lz)); TAG['p12'].rotation_euler = (0, .10-.10*lz, 0); put(SOFA, Vector((4.4, y5+2.15, z5+.59+R*.94)), t, yaw=-.35, mouth='flat', lid=.55, hl=(-.55, -.35, -.35), hr=(.55, -.5, -.30)); [setattr(q, 'rotation_euler', (0, .10*math.sin(t*4+i), 0)) for i, q in enumerate(PNT)]; CHICK.location = (4.4-2.2*cl((t-8.2)/1.5), y3-1.0+2.6*cl((t-8.3)/1.2), z3+.07*abs(math.sin(t*24))); CHICK.rotation_euler = (0, 0, 2.4)
    # omer
    e = EX['omer']; om = C['omer']; STAR.hide_render = True
    if t < e: sh = ss(t, 11.58, 11.70); crowd('omer', 7, yaw=.55*hx*(1-sh)+sh*.1, mouth='yell' if sh > .5 and (t*6.5) % 1 < .7 else ('yell' if sh > .5 else 'grin' if (t % 2.6) < 1.7 else 'yell'), br=.4+.6*sh, ba=-.5*sh, lid=0, hl=(-.55, -.45, -.15+.95*sh+.1*wob*sh), hr=(.55, -.45, -.15+.95*sh-.1*wob*sh), ms=1+.15*sh)
    elif f0:
        k = t-e; p0 = seat('omer', e); p = p0+Vector((2.4*k, -13.*k, 15*k-4*k*k)); put(om, p, t, yaw=.2, roll=k*9, mouth='yell', ms=1.15, br=1, ey=1.3, lid=0, hl=(-.95, -.2, .35), hr=(.95, -.2, .35), noblink=True)
    # sleeper
    yo = C['yoni']; [setattr(o, 'hide_render', True) for g in yo.eg for o in kids(g)]; [setattr(q, 'hide_render', True) for q in yo.brows]
    if f0:
        p = seat('yoni', t); up = JUMP(t, .02, .62, .75)+JUMP(t, 12.24, 12.92, 1.6); sl = .0; p = p+Vector((0, 0, up)); put(yo, p, t, yaw=.28*hx*.6, roll=.16*math.sin(t*2.1)+.6*(JUMP(t, 12.24, 12.92, 1)), sq=.05*math.sin(t*2.6*2)+squ(t, .62, .4)+squ(t, 12.92, .4), mouth='sleep', ms=1+.25*math.sin(t*5.2), hl=(-.62, -.35, -.45), hr=(.62, -.35, -.45)); yo.mask.location = (0, 0, 0); yo.mask.rotation_euler = (0, 0, 0)
    else:
        ml = back(b, 1.66, 1.84) if t < 18.6 else 1-ss(t, 18.6, 18.75); aw = ml > .15; p = seat('yoni', t)
        if aw: [setattr(o, 'hide_render', False) for g in yo.eg for o in kids(g)]; yo.maskd = False; [setattr(q, 'hide_render', False) for q in yo.brows]
        tk = 1.72 < b < 2.40; mth = ('o' if (t*7) % 1 < .5 else 'smile') if tk else 'sleep' if not aw else 'grin' if t > 16.2 else 'smile'; put(yo, p+Vector((0, 0, .18*abs(math.sin((t-17.85)*8.5)) if 17.85 < t < 18.6 else 0)), t, yaw=lerp(.2, lerp(-.45, .30, ss(b, 2.10, 2.25)), ml), roll=.10*math.sin(t*2), mouth=mth, lid=lerp(1, lerp(.42, .12, ss(t, 16.2, 16.4)), ml), low=.25*ml, br=.35*ml, ba=.4*ml, sq=squ(b, .32, .6)+.04*math.sin(t*5), hl=(-.62, -.35, -.45), hr=(lerp(.62, .55, ml), -.35, lerp(-.45, .75, ml)) if t < 16 else (.62, -.35, -.3)); yo.maskd = True; yo.mask.location = (0, .14*ml, .50*ml); yo.mask.rotation_euler = (-.55*ml, 0, 0)
    bb = .5+.5*math.sin(t*5.2-1.2); yo.bub.hide_render = not (f0 or b < 1.62); r_ = .10+.17*bb; yo.bub.scale = (r_,)*3; yo.bub.location = (.20, -1.02-r_*.8, -.16)
    for i, q in enumerate(ZZ):
        k = (t*.9+i/3) % 1; q.hide_render = not ((f0 and .9 < t < 12.1) or (not f0 and b < 1.6)); pz = C['yoni'].root.location; q.location = pz+Vector(((.35+.45*k)*-hx, -.3, .55+1.1*k)); s = (.35+.75*k)*(1-ss(k, .8, 1)); q.scale = (s,)*3; q.rotation_euler = (0, .3*math.sin(t*3+i), 0)
    # ---- beach arrivals
    vis(PHONE, not f0 and t > 15.78); PHONE.location = (BX+2.70, -1.3, -7.6+6.25*back(t, 15.80, 16.12, 1.2)); PHONE.rotation_euler = (-.04, .05+.03*spring(t, 16.12, 3, 5), -.16); ph = t > 16.26; SCR[0].hide_render = f0 or t < 15.78; SCR[1].hide_render = True; PHONE.scale = (1.26+.05*spring(t, 16.26, 5, 7),)*3
    bs = back(t, 16.20, 16.40, 2.2)*(1-ss(t, 18.70, 18.82)); vis(BAN, not f0 and bs > .02); BAN.scale = (max(bs, .01),)*3; BAN.location = (BX+2.55, -2.0, 6.02+.05*math.sin(t*3)); BAN.rotation_euler = (-.05, .05*spring(t, 16.4, 3, 4), -.10)
    bs = back(t, 16.42, 16.62, 1.8)*(1-ss(t, 18.70, 18.82)); vis(TTL, not f0 and bs > .02); TTL.scale = (max(bs*.94, .01),)*3; TTL.location = (BX+2.28, -2.15, 3.55+.04*math.sin(t*3+1)); TTL.rotation_euler = (-.04, .03*math.sin(t*2.2), -.08)
    for i, g in enumerate(LNK):
        k = (t-16.30-.035*i)/.55; v = not f0 and 0 < k < 1; vis(g, v)
        if v: e_ = [(-7.5, 3.5), (-6.5, 6.5), (-3.5, 8.5), (-8, .5), (3.4, 6.5), (3.6, 1.5), (0, 9)][i]; q = eout(k, 0, 1, 1.5); g.location = (BX+2.55+e_[0]*q, -2.2-.6*q, 3.6+e_[1]*q+1.2*math.sin(math.pi*k)); g.scale = (.55+.75*ss(k, 0, .3),)*3; g.rotation_euler = (.3*math.sin(k*9+i), k*5*(1 if i % 2 else -1)*.5, .3)
    if t > 18.85-.2: PHONE.location.z -= 8*ein(t, 18.75, 19.1, 2)
    if not f0:
        for n_, L_ in LAND.items():
            q = C[n_]; P = PL[n_]; bk = 18.72+.03*list(LAND).index(n_); inn = bk+.36
            if t < L_-.42 and not (n_ == 'nav' and t > 15.3): show(q, False); continue
            show(q, True); [setattr(o, 'hide_render', k != 'zz') for k in () for o in ()]
            ch_ = 17.95 < t < bk; dz = .55*abs(math.sin((t-17.95)*7.4+P.x)) if ch_ else 0; ex = dict(mouth='grin', low=.5, br=.4, lid=.05, hl=(-.6, -.2, .1), hr=(.6, -.2, .1))
            if t < L_:
                k = (t-(L_-.42))/.42; src = {'nav': (-1.5, 0, 9.5), 'ron': (-7, 1, 3), 'gal': (-7, 1, 4), 'noa': (6.5, 1.5, 3), 'moti': (6.5, 0, 2.5), 'dana': (-7, -1, 2), 'omer': (0, 0, 13)}[n_]; p = P+Vector(src)*(1-k)+Vector((0, 0, 0 if n_ in ('omer', 'nav') else 4*1.3*k*(1-k))); ex.update(mouth='yell', lid=0, br=.8, roll=(0 if n_ in ('nav',) else (1-k)*4), hl=(-.7, -.2, .6), hr=(.7, -.2, .6))
                if n_ == 'nav': k = cl((t-15.3)/(L_-15.3)); p = P+Vector((-1.6*(1-k), 0, 11*(1-k))); ex.update(mouth='grin', roll=.2*math.sin(t*3.5)); chute = (p, .2*math.sin(t*3.5))
            else:
                p = P+Vector((0, 0, dz)); ex['sq'] = squ(t, L_, .6)+(.12*(dz-.25) if ch_ else 0)
                if ch_: ex.update(mouth='yell' if (t*3+P.x) % 1 < .6 else 'grin', hl=(-.72, -.2, .65), hr=(.72, -.2, .65))
                if n_ == 'omer' and t < 17.98: ex.update(mouth='wavy', cross=.5, roll=.12*math.sin(t*14), br=.6, ba=.6, lid=.25); p.z -= .16*(1-ss(t, 17.85, 17.98))
                if n_ == 'dana': ex.update(low=.3)
                if n_ == 'nav' and t < 17.1: k = cl((t-L_)/.55); chute = (p+Vector((-.4*k, .8*k, -1.0*k)), .9*k)
            if t >= bk:
                p = hop(P, seat(n_, max(t, inn)) if t < inn else seat(n_, t), t, bk, inn, 1.6); w_ = 1-ss(t, inn+.3, inn+.6); ex.update(mouth='yell', lid=0, br=.9, ey=1.1, sq=squ(t, inn, .4), hl=(-.55, -.2, .45), hr=(.55, -.2, .45), hrl=.4, hrr=-.4, noblink=True)
            hdx = {'nav': .1, 'ron': .15, 'gal': .3, 'noa': .3, 'moti': .25, 'dana': .05, 'omer': .1}[n_]; put(q, p, t, yaw=hdx if t < bk else lerp(hdx, .52, ss(t, bk, inn)), **ex)
            if n_ == 'nav' and t >= 18.0: mp = (p, .30 if t < bk else .5, .95)
        vis(WORN, LAND['moti']-.42 < t < 18.72); [vis(c, False) for c in CUPS] if t > 18.72 else None
        for i, nme in enumerate(('ron', 'gal')):
            if t > LAND[nme] and t < 18.72: s_ = 1 if i == 0 else -1; cu = CUPS[i]; vis(cu, True); cu.location = Vector(C[nme].root.location)+Vector((s_*.42, -.42, .12+(.25 if t > 17.95 else 0))); cu.scale = (1,)*3; cu.rotation_euler = (0, 0, 0)
        for i, q in enumerate(DOGS):
            a = LAND['dana']-.30+.10*i; v = i < 4 and a < t; vis(q.g, v)
            if v: T_ = [(-3.6, -4.3), (-2.6, -5.0), (-3.75, -1.9), (2.5, -4.4)][i]; k = cl((t-a)/.45); go = ein(t, 18.75, 19.4, 2); p = Vector((BX-8+(T_[0]+8)*k+9*go, T_[1], 0)); dogput(q, p, t, yaw=lerp(1.4, .3*(1 if i % 2 else -.5), ss(k, .8, 1)) if go <= 0 else 1.4, s=[1, .85, .9, .75][i], hop=.3*abs(math.sin(k*math.pi*2.5))*(k < 1)+.16*abs(math.sin(t*11+i))*(k >= 1))
        for i, q in enumerate(FOAM): q.location.y = 6.6+i*2.3+.55*math.sin(t*1.3+i*1.2)
        WN.inputs['W'].default_value = t*.5; STAR.hide_render = True
    # map in his hands / parachute
    vis(MAP, mp is not None); vis(CH, bool(chute))
    if mp is not None: yw = nv.root.rotation_euler.z; o = Vector((math.sin(yw)*mp[2], -math.cos(yw)*mp[2], -mp[1])); MAP.location = mp[0]+o; MAP.rotation_euler = (-.55, .05*math.sin(t*25), yw); MAP.scale = (.80,)*3
    if chute: p, r_ = chute; CH.location = Vector(p)+Vector((math.sin(r_)*1.75, .1, math.cos(r_)*1.75)); CH.rotation_euler = (0, r_, 0)
    # ---- dust, smoke, sand, leaves
    for i, q in enumerate(DUST):
        T0 = math.floor(t/.07)*.07-i*.07; k = (t-T0)/.45; v = 0 <= k < 1 and i < 18*1 and (f0 and not (12.2 < T0 < 12.74) and T0 > .3 and T0 < 12.85 or (not f0 and (.34 < T0-CUT < 1.0 or 19.42 < T0))); q.hide_render = not v
        if v: M_ = ttM(T0)[0]; r = random.Random(int(round(T0/.07))); p = M_ @ Vector((-1.9, r.choice((-.9, .9)), .15)); q.location = p+Vector((r.uniform(-.2, .2), r.uniform(-.2, .2), .15+.7*k)); s = (.07+.20*k**.6)*(1-ss(k, .35, 1)); q.scale = (s,)*3
    for i, q in enumerate(SMOKE):
        T0 = math.floor(t/.12)*.12-i*.12; k = (t-T0)/.42; v = 0 <= k < 1 and T0 > 0 and (T0 < 12.1 or t > 18.9 and T0 > 18.9); q.hide_render = not v
        if v: p = (ttM(T0)[0] @ ttM(T0)[1]) @ Vector((-3.25, .75, .68)); q.location = p+Vector((0, 0, .9*k)); s = (.05+.13*k)*(1-ss(k, .4, .8)); q.scale = (s,)*3
    for i, q in enumerate(GRAIN):
        r = random.Random(i); ev = CUT+.30 if i < 60 and t < 16 else LAND['omer'] if t > LAND['omer'] else None; k = t-ev if ev else -1; v = 0 < k < .9 and not f0 and (i < 60 or ev != CUT+.30) and ev is not None; q.hide_render = not v
        if v: o = Vector((BX-3.4, 1.0, .05)) if ev < 16 else PL['omer']+Vector((0, 0, -.4)); a = r.uniform(0, 6.28); vv = r.uniform(1.5, 5.5); z = r.uniform(3, 7.5)*k-9*k*k; q.location = o+Vector((math.cos(a)*vv*k, math.sin(a)*vv*.6*k-1.2*k, max(z, .02))); s = r.uniform(.03, .085)*(1-ss(k, .6, .9)); q.scale = (s,)*3
    for i, q in enumerate(LEAFP):
        r = random.Random(i+50); k = t-5.10; v = 0 < k < .9; q.hide_render = not v
        if v: q.location = Vector((-7.8, y1+.2, z1+1))+Vector((r.uniform(-3, 2)*k, r.uniform(-2, 1)*k, r.uniform(2, 6)*k-5*k*k)); q.rotation_euler = (k*r.uniform(3, 9), k*r.uniform(3, 9), i)
    # ---- light and sky
    E_ = WR.color_ramp.elements
    if f0: q = [(0., '#bfe9ff'), (.10, '#7fd0ff'), (.6, '#2b93f0')]; SUN.color = (1, .90, .74); SUN.energy = 4.0; SO.rotation_euler = (.72, .10, -.50); bgd.inputs[1].default_value = .95
    else: q = [(0., '#fff0c0'), (.10, '#ffcfa8'), (.30, '#8fcff5')]; SUN.color = (1, .82, .60); SUN.energy = 4.0; SO.rotation_euler = (.80, .14, -.62); bgd.inputs[1].default_value = .95
    for el, (p_, c_) in zip(E_, q): el.position = p_; el.color = (*lin(c_), 1)
    camera(t)
CK = [(-.2, -9.4, 0, 3.5, 7.4), (.5, -7, 0, 3.6, 8.0), (1.3, -1.9, 0, 3.6, 8.3), (1.75, .6, 0, 3.4, 7.8), (2.3, 1.5, 0, 2.9, 7.0), (2.8, 1.95, 0, 2.15, 5.5), (3.3, 1.95, 0, 1.95, 5.1), (3.95, 1.9, 1, 3.5, 8.4), (4.5, -.7, 1, 4.1, 7.2), (4.95, -4.2, 1, 3.9, 7.6), (5.35, -7.7, 1, 3.7, 6.3), (5.84, -8.4, 1, 3.45, 5.2), (6.35, -2.9, 2, 3.4, 8.8), (6.75, .2, 2, 3.0, 7.4), (7.10, .9, 2, 3.05, 5.7), (7.42, .9, 2, 2.95, 5.35), (7.98, 1.9, 3, 3.4, 8.7), (8.35, .8, 3, 3.1, 7.8), (8.80, .55, 3, 2.3, 5.6), (9.45, .55, 3, 2.1, 5.0), (9.98, -1.7, 4, 3.3, 8.7), (10.42, -.6, 4, 2.6, 6.6), (10.75, -.05, 4, 3.35, 5.7), (11.18, -.05, 4, 3.25, 5.4), (11.62, 1.0, 5, 3.2, 7.2), (11.95, -1.4, 5, 3.2, 6.0), (12.18, -2.4, 5, 3.6, 7.0), (12.45, -2.6, 5, 4.9, 9.6), (12.85, -3.8, 5, 4.2, 10.0), (13.2, -4.8, 5.3, 4.2, 10.4)]
_ck = Pc([k[0] for k in CK], [k[1:] for k in CK])
def CAMF(t): x, l, zo, _ = _ck(t); tr = 1-ss(t, .9, 1.9); return (lerp(float(x), tpos(t)[0]+.4, tr), -l*D, -l*H+zo)
_cw = lambda t: _ck(t)[3]
cam.data.dof.use_dof = True
def look(F, Wd, pit, yaw, roll=0., foc=0., N_=.75): d = Wd/2/math.tan(HF/2); cam.data.dof.focus_distance = d+foc; cam.data.dof.aperture_fstop = N_; cam.matrix_world = Matrix.Translation(F) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(-pit, 4, 'X') @ Matrix.Translation((0, -d, 0)) @ Matrix.Rotation(math.pi/2, 4, 'X') @ Matrix.Rotation(roll, 4, 'Z')
def camera(t):
    if t < CUT:
        F = Vector(CAMF(t)); sh = .16*spring(t, .30, 7, 6)+.12*spring(t, 12.74, 7, 6); hold_ = 0; F.z += sh; w_ = float(_cw(t)); look(F, w_, math.radians(15), .05*math.sin(t*.9), .012*math.sin(t*1.3), (1.7*(1-ss(w_, 5.7, 7.4)) if t < 11.3 else -.4) if t > .5 else 0, .75)
    else:
        b = t-CUT; sh = .22*spring(b, .30, 7, 6)+.18*spring(t, LAND['omer'], 8, 6); u = ss(t, 18.68, 19.40); x = ttM(t)[0].translation.x+.4; F0 = Vector((x, 1.6, 3.5)); q = _bk(t); F = Vector((BX+q[0], 0, q[1]+sh)); F = F.lerp(F0, u); look(F, lerp(float(q[2]), 7.4, u), math.radians(lerp(7, 15, u)), .03*math.sin(t), 0., lerp(1.4, -1.6, ss(t, 15.7, 16.2)) if t < 18.7 else lerp(-1.6, 0, u), lerp(1.1, .75, u))
_bk = Pc([13.0, 13.45, 13.98, 14.18, 14.55, 14.72, 15.50, 15.78, 16.20, 17.4, 18.7, 20], [(-1.6, 4.4, 10.2), (-1.5, 4.2, 9.4), (-1.12, 3.45, 6.7), (-1.05, 3.4, 6.4), (-1.1, 3.4, 6.25), (-2.3, 4.45, 5.6), (-2.3, 4.55, 5.1), (-1.2, 4.6, 6.6), (.88, 4.75, 8.7), (.88, 4.75, 8.6), (.88, 4.7, 8.7), (.88, 4.7, 8.7)])
DYN = None
def snap(): return {o: (o.location.copy(), o.rotation_euler.copy(), o.scale.copy()) for o in DYN}
def frame(f, blur=True):
    global DYN
    t = f/FPS; d = .22/FPS; L_ = lambda q: min(max(q, 0), LEN-.0005)
    if DYN is None:
        A_, B_ = {}, {}; DYN = [o for o in bpy.data.objects if o.type in ('EMPTY', 'MESH', 'CAMERA')]; probe = [snap() for q in np.linspace(0, LEN-.01, 90) if (pose(story(q)) or True)]; DYN = [o for o in DYN if any(p[o] != probe[0][o] for p in probe[1:])]; print('moving objects', len(DYN), 'of', len(bpy.data.objects), flush=True)
    for o in DYN: o.animation_data_clear()
    if not blur: pose(story(t)); bpy.context.view_layer.update(); return
    ta, tb = L_(t-d), L_(t+d)
    if (story(ta) < CUT) != (story(tb) < CUT): ta = tb = t
    pose(story(ta)); a = snap(); pose(story(tb)); b = snap(); pose(story(t)); c = snap(); n = 0
    for o in DYN:
        A_, B_ = a[o], b[o]; m = (A_[0]-B_[0]).length
        turn = max(abs(math.remainder(p-q, 2*math.pi)) for p, q in zip(A_[1], B_[1]))
        if o.hide_render or (A_ == B_) or m > .8 or (turn > .30 and o is not TT.bd): continue
        eb = B_[1]; eb.make_compatible(A_[1]); an = o.animation_data_create(); act = bpy.data.actions.new('k'); an.action = act; n += 1
        for fr, v in ((0, A_), (2, B_)): o.location, o.rotation_euler, o.scale = v; o.keyframe_insert('location', frame=fr); o.keyframe_insert('rotation_euler', frame=fr); (A_[2] != B_[2]) and o.keyframe_insert('scale', frame=fr)
    sc.frame_set(1)
def main():
    out, w_, h_, spp, fr = ARG[0], int(ARG[1]), int(ARG[2]), int(ARG[3]), ARG[4]; fr = list(eval(fr)) if 'range' in fr else [int(x) for x in fr.split(',')]; B.set_res(sc, w_, h_, spp); os.makedirs(out, exist_ok=True); sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 2; sc.cycles.adaptive_threshold = .03; blur = os.environ.get('MBLUR', '1') == '1'; sc.render.use_motion_blur = blur; sc.render.motion_blur_shutter = 2.0; sc.render.motion_blur_position = 'CENTER'; bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
    for f in fr:
        p = '%s/f_%04d.png' % (out, f)
        if os.path.exists(p): continue
        frame(f, blur); B.render_png(sc, p)
if __name__ == '__main__': main()
