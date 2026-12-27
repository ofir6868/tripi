"""New characters for the next comedy Reels, on the clay rig of "ארזת לבד?"."""
from glib import *
from PIL import Image, ImageDraw
def seg(p, name, pts, r, m, radii=None): return tube(name, pts, r, m, p.body, radii=radii)
def curl_cap(p, col, n=170, r=.085, seed=1, hair=lambda x, y, z: (y > .10 and z > -.25) or (z > .33 and y > -.30) or (abs(x) > .38 and z > -.05 and y > -.12)): p.curls(hair, n, r, col, seed=seed)
def sunnies(p, tilt=-68, z=.625, y=-.10):
    bl = clay('#111318', .08, 0, 1., 0)
    for sx in (-1, 1): sphere('lens', 1, (sx*.17, y, z), bl, p.head, (.155, .05, .115), (R(tilt), 0, R(sx*-10))); tube('temple', [(sx*.32, y+.02, z), (sx*.48, .02, .48), (sx*.53, .12, .3)], .017, bl, p.head)
    tube('bridge', [(-.05, y-.06, z+.02), (0, y-.07, z+.04), (.05, y-.06, z+.02)], .018, bl, p.head)
def hero(loc, yaw, **o):
    """the traveller of "ארזת לבד?", without the neck pillow"""
    P = dict(skin='#e3aa82', nosecol='#d98f6c', head=(.5, .56, .48, .10), nose=(.105, .15, .12), nosez=-.055, hair='#3a251a', stubble=('#6b4a3a', .55),
        shirt='#e8432e', print=('/tmp/a/shirt.png', 1.22, (.02, .06)), pants='#c9b48a', bw=.56, bd=.86, eyer=.155, eyex=.185, eyez=.12, iris='#6d4a26', lidcol='#d89a74', browz=.335, browr=.043, browl=.14, mouthz=-.29, lipr=.016, lip='#b8745a'); P.update(o)
    p = Puppet('hero', loc, yaw, P); p.curls(lambda x, y, z: (y > .12 and z > -.12) or (z > .36 and y > .0) or (abs(x) > .42 and z > .08 and y > -.05), 95, .105, '#3a251a'); sunnies(p)
    if P.get('print'):
        red = clay('#d93a27', .8, .15, 0, 0, 7); tube('placket', [(0, torso_front(p, 0, z)+.004, z) for z in np.linspace(1.33, .33, 14)], .022, red, p.body)
        for z in (1.12, .88, .64, .42): cyl('btn', .036, .022, (0, torso_front(p, 0, z)-.028, z), clay('#fff6e6', .3, 0, .5, 0), p.body, (R(90), 0, 0), .006, 24)
        for sx in (-1, 1): tube('coll', [(sx*.03, torso_front(p, 0, 1.30)-.05, 1.28), (sx*.17, torso_front(p, .14, 1.42)-.05, 1.43), (sx*.25, -.05, 1.56), (sx*.13, .17, 1.60)], .062, red, p.body, radii=[.5, 1.2, 1.1, 1])
    return p
def mom(loc, yaw):
    p = Puppet('mom', loc, yaw, dict(skin='#e2ab84', nosecol='#d6946f', head=(.47, .53, .46, .09), nose=(.085, .13, .105), nosez=-.05, hair='#7a2f24', browcol='#5a2a20', shirt='#f3ead8', long=True, forearm='#2f9c95', sleeve='#2f9c95', pants='#2b3658', bw=.55, bd=.86,
        eyer=.135, eyex=.175, eyez=.09, iris='#4f6b3a', lash=1.1, lidcol='#c98a68', browz=.285, browr=.024, browl=.12, mouthz=-.27, lip='#c0392f', lipr=.023, blush=.45, scale=.97))
    H = p.H; hc = '#8a3526'
    # big blow-dried short hair: cap + soft locks
    p.cap(lambda x, y, z: z > .27-.05*abs(x) if y < -.14 else z > (-.34 if y > .02 else .22-(y+.14)*4.2), 1.09, hc, .06, .7, 7, .55, 150, 100)
    rn = random.Random(4); hm = clay(hc, .5, .55, 0, 0, 7)
    for i in range(46):
        a = rn.uniform(-.25, math.pi+.25); e = rn.uniform(-.15, 1.35); x, y, z = .50*math.cos(a)*math.cos(e), .10+.40*math.sin(a)*math.cos(e), .10+.46*math.sin(e)
        if y < -.12 and z < .32: continue
        sphere('lk', 1, (x, y, z), hm, p.head, (.13, .13, .11), (rn.uniform(-.5, .5), rn.uniform(-.5, .5), rn.uniform(-1, 1)))
    for i, (x, z, ro) in enumerate([(-.30, .30, 40), (-.17, .35, 25), (-.03, .375, 5), (.12, .36, -14), (.26, .315, -34)]): sphere('fr', 1, (x, H.y(min(abs(x), .33), min(z, .36))-.02, z), hm, p.head, (.115, .07, .075), (0, R(ro), 0))
    # reading glasses hanging on a bead chain, gold earrings
    gd = clay('#e2b23c', .22, 0, .4, 0, metal=.8)
    for sx in (-1, 1): sphere('ear', .045, (sx*H.a*1.04, -.03, -.20), gd, p.head)
    # open teal cardigan over a cream blouse
    t = clay('#2f9c95', .85, .35, 0, 0, 9); w = .55; Z = [.28, .45, .75, 1.1, 1.38, 1.52]; W = [w*k for k in (.6, .98, 1.04, .92, .74, .4)]
    v = []; f = []; nz, na = 22, 40
    for j in range(nz):
        z = .30+(1.50-.30)*j/(nz-1); r = np.interp(z, Z, W)*1.07
        for i in range(na): a = R(-62)+R(304)*i/(na-1); v.append((r*math.cos(a), .86*r*math.sin(a), z))
    for j in range(nz-1):
        for i in range(na-1): f.append((j*na+i, j*na+i+1, (j+1)*na+i+1, (j+1)*na+i))
    o = mesh('card', v, f, t, p.body); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .05; md.offset = 1
    for k in range(13): a = R(200+k*11.6); sphere('pearl', .036, (.27*math.cos(a), .30*math.sin(a)-.03, 1.45-.018*(6-abs(k-6))), clay('#ffffff', .15, 0, .8, 0), p.body, seg=14, ring=9)
    return p
def soldier(loc, yaw):
    p = Puppet('soldier', loc, yaw, dict(skin='#d29a70', nosecol='#c58660', head=(.455, .55, .48, .03), nose=(.08, .13, .105), nosez=-.05, hair='#1f1511', shirt='#ffb33c', bw=.47, eyer=.14, eyex=.175, eyez=.095, iris='#5a3a22', lidcol='#bd8059', browz=.295, browr=.036, browl=.125, mouthz=-.28, lip='#a8604a', pants='#2a7f9e', blush=.3))
    p.cap(lambda x, y, z: z > .355-.02*abs(x) if y < -.10 else z > (-.12 if y > .12 else .335-(y+.10)*2.1), 1.035, '#1f1511', .03, .8, 18, .75, 200, 140)
    rn = random.Random(8); hm = clay('#1f1511', .6, .5, 0, 0, 12)
    for i in range(44): a = rn.uniform(0, 6.28); q = rn.random()**.5; x, y = .34*q*math.cos(a), .36*q*math.sin(a)-.02; sphere('tw', rn.uniform(.055, .08), (x, y, .475-.18*q*q), hm, p.head, seg=12, ring=8)
    tee_trim(p, '#e89a22'); return p
def elephants():
    n = 700; im = Image.new('RGB', (n, n), '#20457c'); d = ImageDraw.Draw(im); C_ = '#fff1d0'
    def el(x, y, k, fl):
        X = lambda u: x+fl*u*k
        def E(a, b, c, e): d.ellipse((min(X(a), X(c)), y+b*k, max(X(a), X(c)), y+e*k), fill=C_)
        E(-60, -38, 45, 40); E(28, -58, 88, 4)
        for lx in (-48, -20, 6, 30): d.rounded_rectangle((min(X(lx-10), X(lx+10)), y+15*k, max(X(lx-10), X(lx+10)), y+66*k), 6*k, fill=C_)
        P = [(80, -28), (104, -10), (108, 18), (98, 40), (112, 46)]; d.line([(X(a), y+b*k) for a, b in P], fill=C_, width=int(17*k), joint='curve')
        d.ellipse((min(X(30), X(62)), y-50*k, max(X(30), X(62)), y-6*k), fill='#e8792f'); d.ellipse((X(70)-4*k, y-36*k, X(70)+4*k, y-28*k), fill='#20457c')
        d.line([(X(-58), y-8*k), (X(-76), y+20*k)], fill=C_, width=int(6*k))
    for i, (x, y, f) in enumerate([(170, 130, 1), (520, 300, -1), (170, 480, 1), (520, 645, -1), (520, -55, -1)]): el(x, y, 1.18, f)
    for y in (215, 395, 565, 40):
        for q in range(9): xx = q*n/9+20; d.polygon([(xx, y-11), (xx+11, y), (xx, y+11), (xx-11, y)], fill='#e8792f' if q % 2 else '#8fd0c4')
    p = '/tmp/a/eleph.png'; im.save(p); return p
def hide(p, *names):
    for o in list(p.body.children):
        if o.name.split('.')[0] in names: o.hide_render = True
def commander(loc, yaw):
    p = Puppet('cmd', loc, yaw, dict(skin='#cf8f66', nosecol='#d9694a', head=(.50, .58, .49, .02), nose=(.10, .16, .125), nosez=-.055, hair='#4a4340', browcol='#3a322e', shirt='#f7f5ee', sleeve='#cf8f66', forearm='#cf8f66', pants='#20457c', bw=.64, bd=.80, hz=2.10, eyer=.135, eyex=.18, eyez=.09,
        iris='#3f5a6a', lidcol='#bb7a55', browz=.29, browr=.052, browl=.15, mouthz=-.30, lip='#a2543f', stubble=('#5b4a42', .5), blush=.4))
    p.cap(lambda x, y, z: z > .37 if y < -.10 else z > (-.05 if y > .10 else .35-(y+.10)*2.0), 1.022, '#5a514c', .018, .5, 30, .85, 220, 150)
    # tank top straps are drawn by bare shoulders: skin yoke over the shirt
    sk = p.sk; Z = [.28, .45, .75, 1.1, 1.38, 1.52]; W = [.64*k for k in (.6, .98, 1.04, .92, .74, .4)]
    for sx in (-1, 1): sphere('sh', 1, (sx*.50, 0, 1.26), sk, p.body, (.20, .24, .22)); tube('strap', [(sx*.26, torso_front(p, .26, 1.20)-.012, 1.20), (sx*.27, -.22, 1.42), (sx*.26, 0, 1.545), (sx*.26, .3, 1.25)], .055, clay('#f7f5ee', .8, .25, 0, 0, 7), p.body)
    sphere('chest', 1, (0, -.20, 1.42), sk, p.body, (.235, .235, .15))
    # baggy elephant trousers
    hide(p, 'leg', 'shoe'); m = printed(elephants(), .62, (0, .1), .85)
    for sx in (-1, 1):
        o = lathe('bag', smooth_prof([(.10, -.30), (.17, -.24), (.29, -.02), (.33, .22), (.33, .45), (.27, .66)]), m, p.body, .95); o.location = (sx*.30, 0, 0)
        cyl('cuff', .125, .09, (sx*.30, 0, -.31), clay('#e8792f', .8, .2, 0, 0, 7), p.body, bevel=.03); tube('ank', [(sx*.30, 0, -.36), (sx*.30, 0, -.46)], .085, sk, p.body)
        sphere('foot', 1, (sx*.31, -.08, -.50), sk, p.body, (.12, .22, .085)); box('flop', (.27, .50, .05), (sx*.31, -.08, -.575), clay('#17191f', .7, .1), p.body, .02); tube('fl', [(sx*.31-.10, .02, -.50), (sx*.31, -.17, -.43), (sx*.31+.10, .02, -.50)], .02, clay('#e8453c', .5), p.body)
    lathe('waist', smooth_prof([(.10, .16), (.50, .24), (.70, .38), (.75, .56), (.74, .72)]), m, p.body, .87); a = np.linspace(0, 6.283, 40)[:-1]; tube('belt', [(.735*math.cos(t), .64*math.sin(t), .72) for t in a], .045, clay('#e8792f', .8, .2, 0, 0, 7), p.body, closed=True)
    arm0 = p.arm
    def arm(side, hand, elbow, hrot=0): sphere('elb', .1312, Vector((side*p.shw, 0, 1.3)).lerp(Vector(elbow), .95), sk, p.body); return arm0(side, hand, elbow, hrot)
    p.arm = arm
    # flower garland
    rn = random.Random(2); cs = ['#ff5fa0', '#fff3e0', '#ffc22e', '#ff7a3c', '#ff5fa0', '#fff3e0']
    for i in range(26):
        t = 6.283*i/26; x, y = .36*math.cos(t), .34*math.sin(t)-.04; z = 1.52-.30*max(0, -math.sin(t))**1.3+.03*math.sin(i*2.4); y -= .22*max(0, -math.sin(t)); g = empty('fl', (x, y, z), p.body); g.rotation_euler = (R(70)*max(0, -math.sin(t)), 0, rn.uniform(0, 6)); c = clay(cs[i % 6], .6, .2, 0, 0)
        for k in range(5): b = 6.283*k/5; sphere('pt', 1, (.055*math.cos(b), .055*math.sin(b), 0), c, g, (.052, .052, .03), seg=12, ring=8)
        sphere('ct', .028, (0, 0, .025), clay('#ffb300', .5, 0), g, seg=10, ring=7)
    return p
def planner(loc, yaw):
    p = Puppet('plan', loc, yaw, dict(skin='#e6b18c', nosecol='#da9872', head=(.45, .54, .465, .05), nose=(.062, .10, .09), nosez=-.05, hair='#4a2a1a', shirt='#19a7a0', bw=.45, eyer=.142, eyex=.175, eyez=.085, iris='#3c6a4a', lash=1.1, lidcol='#d0906a', browz=.275, browr=.028, browl=.12, mouthz=-.275, lip='#c4554a', lipr=.02, blush=.35, pants='#f0e6d2', scale=1.0))
    H = p.H; hc = '#4a2a1a'; hm = clay(hc, .5, .6, 0, 0, 6)
    p.cap(lambda x, y, z: z > .30-.10*abs(x)/.45 if y < -.05 else z > (-.30 if y > .1 else .28-(y+.05)*4.0), 1.045, hc, .035, .6, 7, .5, 160, 110)
    # high ponytail
    tube('pony', [(-.16, .36, .40), (-.42, .52, .52), (-.64, .56, .24), (-.66, .52, -.16)], .19, hm, p.head, radii=[.5, 1.05, 1., .3]); a = np.linspace(0, 6.283, 14)[:-1]; tube('band', [(-.24+.07*math.cos(t), .42+.09*math.cos(t), .45+.12*math.sin(t)) for t in a], .035, clay('#ff7a2f', .6), p.head, closed=True)
    # sun visor
    vm = clay('#ff7a2f', .55, .12, .2, 0); a = np.linspace(R(180), R(360), 24); v = []; f = []
    for r_, dz in ((1.05, 0), (1.32, -.03), (1.62, -.10)):
        for t in a: v.append((H.a*(1.07+(r_-1.05)*.25)*math.cos(t), H.d*r_*math.sin(t)*(1 if r_ < 1.1 else 1), .285+dz-.02*abs(math.cos(t))))
    n = len(a)
    for j in range(2):
        for i in range(n-1): f.append((j*n+i, j*n+i+1, (j+1)*n+i+1, (j+1)*n+i))
    o = mesh('visor', v, f, vm, p.head); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .03; md.offset = 0; md = o.modifiers.new('sub', 'SUBSURF'); md.levels = md.render_levels = 2
    a = np.linspace(0, 6.283, 30)[:-1]; tube('vb', [(H.a*1.07*math.cos(t), H.d*1.06*math.sin(t), .315) for t in a], .045, vm, p.head, closed=True)
    tee_trim(p, '#0f7f7a')
    # whistle on a cord
    tube('cord', [(-.19, -.10, 1.50), (-.15, -.32, 1.25), (0, -.47, 1.02)], .014, clay('#ffd23f', .5), p.body); tube('cord', [(.19, -.10, 1.50), (.15, -.32, 1.25), (0, -.47, 1.02)], .014, clay('#ffd23f', .5), p.body)
    return p
