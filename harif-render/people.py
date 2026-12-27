"""The four people of "חזק או חלש?", on the clay rig of "ארזת לבד?"."""
import sets as _S, os
_tex = _S.tex
_S.tex = lambda name, size, fn: ('/tmp/a/%s.png' % name) if os.path.exists('/tmp/a/%s.png' % name) else _tex(name, size, fn)
from cast4 import *
from sets import *
tex = _S.tex
def ele(name, bg, body, saddle):
    p = '/tmp/a/%s.png' % name
    if os.path.exists(p): return p
    a = np.array(Image.open(elephants()).convert('RGB')).astype(int); h = lambda c: np.array([int(c[i:i+2], 16) for i in (1, 3, 5)]); o = a.copy()
    for old, new in (('#20457c', bg), ('#fff1d0', body), ('#e8792f', saddle), ('#8fd0c4', saddle)): o[(np.abs(a-h(old)).sum(-1) < 12)] = h(new)
    Image.fromarray(o.astype(np.uint8)).save(p); return p
def wrinkles(p, L, col, r=.008):
    for P in L:
        for sx in (-1, 1): tube('wr', [(sx*x, p.H.y(abs(x), z)-.002, z) for x, z in P], r, clay(col, .55, .1), p.head, radii=[.4]+[1]*(len(P)-2)+[.4])
def necklace(p, col, n=15, r=.034, z0=1.50, drop=.10, mat=None):
    for k in range(n): a = R(195+k*150/(n-1)); sphere('bead', r, (.25*math.cos(a), .29*math.sin(a)-.03, z0-drop*max(0, -math.sin(a))**2), mat or clay(col, .3, .1, .5, 0), p.body, seg=12, ring=8)
def tomer(loc, yaw=0):
    """24, just out of the army, man bun, loose elephant pyjamas, very sure of himself"""
    p = Puppet('tomer', loc, yaw, dict(skin='#d9975f', nosecol='#cf8350', head=(.475, .55, .49, .03), nose=(.085, .15, .115), nosez=-.05, hair='#3b2417', browcol='#2c1a10', stubble=('#5a4436', .30), print=(ele('eleT', '#1f8f8a', '#fff1d0', '#ffb02e'), .62, (0, .1)), shirt='#1f8f8a',
        bw=.53, bd=.80, eyer=.142, eyex=.18, eyez=.10, iris='#3d6b4a', lidcol='#c67f4c', browz=.305, browr=.045, browl=.145, mouthz=-.29, lip='#a9604a', lipr=.018, blush=.25))
    H = p.H; hc = '#2a1b14'; hm = clay(hc, .92, .12, 0, 0, 5)
    line = lambda x, y, z: z > .415-.13*abs(x)/.45 if y < -.10 else z > (.02 if y > .10 else .30-(y+.10)*1.4)
    up = lambda x, y, z: line(x, y, z-.02); p.cap(up, 1.0, hc, .042, .1, 5, .92, 170, 120)
    rn = random.Random(7); tones = [clay(c, .9, .08, 0, 0, 5) for c in ('#2a1b14', '#35231a', '#22150f', '#3d2a1f')]; top = Vector((0, .24, 1)).normalized()      # combed back, lock by lock, into the bun
    for k in range(52):
        az = R(-174+348*k/51+rn.uniform(-1.5, 1.5)); lo = None
        for j in range(5, 100):
            th = R(j); d = Vector((math.sin(th)*math.sin(az), -math.sin(th)*math.cos(az), math.cos(th)))
            if not line(*H.pt(*d, 1.05)): break
            lo = d
        if lo is None: continue
        L = [lo.lerp(top, q).normalized() for q in (-.045, .0, .07, .18, .32, .48, .64, .80, .97)]; tube('lock', [H.pt(*d, g) for g, d in zip((.985, 1.012, 1.045, 1.075, 1.088, 1.092, 1.09, 1.088, 1.085), L)], .040, tones[k % 4], p.head, radii=[.12, .5, .85, 1.02, 1, .92, .76, .55, .36])
    p.cap(lambda x, y, z: (y > -.02 and -.22 < z < .12), 1.012, '#5a4030', .012, .3, 30, .95, 150, 110)       # shaved sides
    bz = .755; sphere('bun', 1, (0, .12, bz), hm, p.head, (.118, .118, .098))
    for k in range(13):                          # a round knot: locks swept over it from the tie to the crown, a few ends left loose
        f = 6.283*k/13; tube('knot', [((.128*math.sin(t)+.004)*math.cos(f+.9*t), .12+(.128*math.sin(t)+.004)*math.sin(f+.9*t), bz-.106*math.cos(t)) for t in np.linspace(.5, 3.0, 8)], .036, tones[k % 4], p.head, radii=[.7, .95, 1, 1, 1, .85, .6, .3])
    for x, y, h in ((.05, -.01, .10), (-.06, .03, .085), (.0, .06, .12)): tube('tuft', [(x*.3, .12+y*.4, bz+.07), (x*.9, .12+y, bz+.10+h*.35), (x*2.0, .12+y*1.8, bz+.07+h)], .020, tones[1], p.head, radii=[1, .8, .15])
    a = np.linspace(0, 6.283, 14)[:-1]
    tube('tie', [(.112*math.cos(t), .12+.112*math.sin(t), .637) for t in a], .042, clay('#ffc52e', .6), p.head, closed=True)
    for k, (x, z) in enumerate(((-.36, .20),)): tube('wisp', [(x*.9, H.y(abs(x)*.9, .36)-.03, .37), (x*1.08, -.30, .27), (x*1.16, -.26, .12)], .022, hm, p.head, radii=[1.2, 1, .3])
    necklace(p, '#f6efe0', 17, .032, 1.52, .13)
    e = sphere('stud', .032, (-H.a*1.06, -.03, -.13), clay('#e8c25a', .2, 0, .4, metal=.9), p.head, seg=12, ring=8)
    return p
def gur(loc, yaw=0):
    """his friend: ginger, freckles, a towel turban, two slices of cucumber, not a care in the world"""
    p = Puppet('gur', loc, yaw, dict(skin='#f0bd9a', nosecol='#e79f7c', head=(.46, .54, .47, .12), nose=(.10, .12, .105), nosez=-.05, hair='#c8602a', browcol='#b5551f', print=(ele('eleG', '#e2643f', '#fff1d0', '#ffd23f'), .62, (0, .1), .83), shirt='#e2643f', bw=.50, bd=.84,
        eyer=.135, eyex=.18, eyez=.09, iris='#4a7ba6', lidcol='#e3a583', browz=.30, browr=.034, browl=.13, mouthz=-.28, lip='#c4705c', lipr=.017, blush=.5))
    H = p.H; tw = clay('#2fb0a8', .95, .7, 0, 0, 14)
    # turban: a wound towel
    a = np.linspace(0, 6.283, 34)[:-1]
    for k, (z, g, r) in enumerate(((.33, 1.02, .085), (.43, .92, .10), (.54, .72, .11))): tube('tur', [(H.a*g*math.cos(t+k), H.d*g*math.sin(t+k)+.02, z+.035*math.sin(t+k*2.)) for t in a], r, tw, p.head, closed=True)
    sphere('turt', 1, (0, .04, .56), tw, p.head, (.32, .36, .17)); tube('turk', [(-.18, -.34, .46), (.0, -.44, .56), (.14, -.30, .68), (.05, -.02, .74)], .10, tw, p.head, radii=[.6, 1.1, 1, .5])
    for x, z in ((.20, -.09), (.27, -.13), (.16, -.14), (.31, -.06), (.24, -.05)):
        for sx in (-1, 1): sphere('fre', .013, (sx*x, H.y(x, z)-.002, z), clay('#c9764a', .6, 0), p.head, seg=8, ring=6)
    p.cuc = []
    for sx, c in ((-1, 3), (1, -4)):
        e = empty('cuc', (sx*.185, -.655, .095), p.head); e.rotation_euler = (R(-4), 0, R(sx*9)); cyl('cs', .168, .05, (0, 0, 0), clay('#3f8a3a', .4, .2, .3), e, (R(90), 0, 0), .012); cyl('ci', .148, .056, (0, 0, 0), clay('#d3eba4', .3, .15, .5), e, (R(90), 0, 0), .008); cyl('cj', .092, .060, (0, 0, 0), clay('#e6f4c4', .25, .1, .6), e, (R(90), 0, 0), .006)
        for k in range(8): t = 6.283*k/8+c; sphere('sd', 1, (.062*math.cos(t), -.031, .062*math.sin(t)), clay('#f7f6da', .3, 0, .5), e, (.012, .006, .022), (0, -t+R(90), 0), seg=8, ring=6)
        p.cuc.append(e)
    return p
def flower(parent, loc, k, col, rot=(0, 0, 0), ctr='#ffc22e'):
    g = empty('flw', loc, parent); g.rotation_euler = [R(a) for a in rot]; c = clay(col, .55, .2, 0, .1)
    for i in range(5): a = 6.283*i/5; sphere('pt', 1, (.095*k*math.cos(a), 0, .095*k*math.sin(a)), c, g, (.085*k, .028*k, .072*k), (0, -a, 0), seg=14, ring=9)
    sphere('ct', .038*k, (0, -.03*k, 0), clay(ctr, .5, .2), g, seg=10, ring=7); return g
def apron_tex():
    def fn(d, im):
        r = random.Random(3); d.rectangle((0, 0, 900, 900), fill='#fff4dc')
        for j in range(5):
            for i in range(5):
                x, y = 90+i*180+(90 if j % 2 else 0), 90+j*180; c = ['#ff6b57', '#ffae2b', '#ff8fb0'][(i+j) % 3]
                for k in range(6): a = 6.283*k/6; d.ellipse((x+36*math.cos(a)-25, y+36*math.sin(a)-25, x+36*math.cos(a)+25, y+36*math.sin(a)+25), fill=c)
                d.ellipse((x-17, y-17, x+17, y+17), fill='#fff4dc'); d.ellipse((x+72, y+64, x+98, y+78), fill='#4fa56a')
    return tex('apron', (900, 900), fn)
def rosa(loc, yaw=0, old=False):
    """a tiny sweet granny with terrible hands. old=True: her mother, even smaller"""
    d_ = dict(skin='#e6b18a', nosecol='#dc9674', head=(.47, .51, .45, .13), nose=(.10, .12, .10), nosez=-.06, hair='#d9d8dc', browcol='#bcb9c0', shirt='#2f8fb5', sleeve='#2f8fb5', bw=.53, bd=.86, eyer=.128, eyex=.175, eyez=.075, iris='#6b4426', lash=.35, lidcol='#d59c7c', browz=.27, browr=.024, browl=.115, mouthz=-.265, lip='#c4685c', lipr=.018, blush=.62, pants='#fff4dc', shoe='#ff8a5c', scale=.82)
    if old: d_.update(skin='#dba27c', nosecol='#cf8665', head=(.46, .49, .43, .16), nose=(.115, .15, .12), nosez=-.075, hair='#f7f5f2', browcol='#efece8', shirt='#5b3f86', sleeve='#5b3f86', long=True, forearm='#5b3f86', eyer=.158, eyex=.19, eyez=.07, pupil=9, irisa=24, iris='#6d8fb8', lash=0, lidcol='#c98d6b', browz=.30, browr=.036, lip='#a8584f', lipr=.015, mouthz=-.285, blush=.35, scale=.60)
    p = Puppet('savta' if old else 'rosa', loc, yaw, d_); H = p.H; hc = d_['hair']; hm = clay(hc, .6, .55, 0, 0, 8)
    if not old:
        p.cap(lambda x, y, z: z > .27-.05*abs(x) if y < -.10 else z > (-.22 if y > .08 else .255-(y+.10)*2.7), .99, hc, .075, .5, 8, .6, 170, 120); p.cap(lambda x, y, z: z > .285-.05*abs(x) if y < -.10 else z > (-.22 if y > .08 else .27-(y+.10)*2.7), 1.06, hc, .05, .8, 8, .55, 170, 120)
        for i, (x, z, ro) in enumerate([(-.27, .30, 34), (-.13, .355, 16), (.03, .365, -4), (.19, .335, -24), (.31, .27, -42)]): sphere('fr', 1, (x, H.y(min(abs(x), .33), min(z, .33))-.02, z), hm, p.head, (.12, .07, .075), (0, R(ro), 0))
        sphere('bun', 1, (0, .16, .56), hm, p.head, (.23, .22, .19)); a = np.linspace(0, 6.283, 14)[:-1]; tube('bt', [(.15*math.cos(t), .15+.15*math.sin(t), .46) for t in a], .035, clay('#ff6b57', .6), p.head, closed=True)
        flower(p.head, (.40, -.20, .24), 1.25, '#ff4f6a', (0, 0, 38))
        wrinkles(p, [[(.345, .10), (.385, .125), (.42, .135)], [(.35, .065), (.395, .07), (.43, .065)], [(.20, -.12), (.235, -.17), (.24, -.23)]], '#c98a68')
        gd = clay('#e8c25a', .2, 0, .4, metal=.9)
        for sx in (-1, 1):
            a = np.linspace(0, 6.283, 16)[:-1]; tube('hoop', [(sx*H.a*1.05, -.02+.085*math.sin(t), -.24+.085*math.cos(t)) for t in a], .018, gd, p.head, closed=True)
    else:
        rn = random.Random(5)
        for i in range(58):
            a = rn.uniform(-.3, math.pi+.3); e = rn.uniform(-.2, 1.4); x, y, z = .49*math.cos(a)*math.cos(e), .08+.40*math.sin(a)*math.cos(e), .08+.45*math.sin(e)
            if y < -.05 and z < .33: continue
            sphere('puf', rn.uniform(.075, .115), (x, y, z), hm, p.head, seg=12, ring=8)
        wrinkles(p, [[(.02, .37), (.12, .385), (.22, .365)], [(.36, .02), (.40, .05), (.43, .055)], [(.36, -.01), (.41, -.005), (.435, -.01)], [(.17, -.15), (.215, -.20), (.225, -.28)], [(.10, -.36), (.15, -.385), (.21, -.38)], [(.30, -.16), (.32, -.22), (.30, -.28)]], '#b97a58', .009)
        gm = clay('#1d2230', .2, 0, .7); a = np.linspace(0, 6.283, 30)[:-1]
        for sx in (-1, 1): tube('gl', [(sx*.20+.185*math.cos(t), -.625, .075+.172*math.sin(t)) for t in a], .026, gm, p.head, closed=True); tube('gt', [(sx*.385, -.61, .09), (sx*.475, -.30, .09), (sx*.485, .0, .04)], .018, gm, p.head)
        tube('gb', [(-.03, -.63, .10), (0, -.645, .115), (.03, -.63, .10)], .02, gm, p.head)
        # crocheted shawl
        sm = clay('#e7b54a', .95, 1.0, 0, 0, 26); v = []; f = []; na, nz = 40, 7
        for j in range(nz):
            q = j/(nz-1); r_ = .24+.36*q
            for i in range(na): t = 6.283*i/na; v.append((r_*1.02*math.cos(t), r_*.93*math.sin(t)-.02, 1.575-.42*q**1.3-.05*q*math.sin(t*10)*.5))
        for j in range(nz-1):
            for i in range(na): f.append((j*na+i, (j+1)*na+i, (j+1)*na+(i+1) % na, j*na+(i+1) % na))
        o = mesh('shawl', v, f, sm, p.body); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .045; md.offset = 1
        for i in range(20): t = 6.283*i/20; sphere('pom', .034, (.62*math.cos(t), .565*math.sin(t)-.02, 1.13-.025*math.sin(t*10)), clay('#ff6b57', .9, .6, 0, 0, 20), p.body, seg=10, ring=7)
    # flowered apron
    am = imgmat('apronm', apron_tex(), 0, .85, .3) if not old else clay('#7d5aad', .85, .4, 0, 0, 9)
    if not old:
        n = 16; v = []; f = []; uv = []
        for j in range(n+1):
            z = .34+(1.36-.34)*j/n; hw = .43 if z < .98 else .43-.21*(z-.98)/.38
            for i in range(n+1): x = -hw+2*hw*i/n; v.append((x, torso_front(p, x, z)-.022, z)); uv.append((.5+x*.62, z*.62))
        for j in range(n):
            for i in range(n): f.append((j*(n+1)+i, j*(n+1)+i+1, (j+1)*(n+1)+i+1, (j+1)*(n+1)+i))
        o = mesh('apr', v, f, am, p.body); ul = o.data.uv_layers.new(name='uv')
        for po in o.data.polygons:
            for li in po.loop_indices: ul.data[li].uv = uv[o.data.loops[li].vertex_index]
        md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .025; md.offset = -1; cm = clay('#ff6b57', .7, .2)
        for sx in (-1, 1): tube('str', [(sx*.20, torso_front(p, .20, 1.34)-.03, 1.34), (sx*.21, -.20, 1.50), (sx*.15, .05, 1.60)], .028, cm, p.body)
        a = np.linspace(0, 6.283, 40)[:-1]; tube('wst', [(.578*math.cos(t), .497*math.sin(t), .86) for t in a], .026, cm, p.body, closed=True)
    return p
def bangles(p, side, n=3):
    """gold bracelets riding on the wrist; call after arm()"""
    if not hasattr(p, 'bg'): p.bg = {}
    if side not in p.bg:
        e = empty('bg', (0, 0, 0), p.body); a = np.linspace(0, 6.283, 16)[:-1]
        for k in range(n): tube('ban', [(.098*math.cos(t), .098*math.sin(t), k*.045) for t in a], .016, clay(['#e8c25a', '#ff6b57', '#e8c25a'][k % 3], .2, 0, .5, metal=.8 if k != 1 else 0), e, closed=True)
        p.bg[side] = e
    sl, fo, hd = p.arms[side]; s = fo.data.splines[0].points; h = Vector(s[3].co[:3]); e = Vector(s[1].co[:3]); d = (e-h).normalized(); p.bg[side].location = h+d*.13; p.bg[side].rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
class Foot:
    """bare foot, sole towards -y, toes up"""
    def __init__(s, side, skin, name='foot'):
        s.side = side; s.e = empty(name); m = clay(skin, .5, .2, sss=.2); so = clay('#eab08c' if skin != '#eab08c' else skin, .55, .2, sss=.2)
        sphere('fb', 1, (0, 0, -.02), m, s.e, (.125, .075, .215)); sphere('ball', 1, (0, -.030, .085), so, s.e, (.115, .062, .085)); sphere('heel', 1, (0, -.026, -.145), so, s.e, (.088, .062, .080)); s.t = []
        for i in range(5): r = (.056, .043, .040, .036, .031)[i]; x = -side*(.085-.047*i-(0 if i else .008)); o = sphere('toe', 1, (0, 0, 0), so, s.e, (r, r*.95, r*1.2), seg=16, ring=10); s.t.append((o, x, .205-.012*i*i*.55+(.02 if i == 0 else .0)))
    def set(s, loc, rot=(0, 0, 0), wig=0., curl=0.):
        s.e.location = loc; s.e.rotation_euler = [R(a) for a in rot]
        for i, (o, x, z) in enumerate(s.t): w = wig*math.sin(i*1.3); o.location = (x*(1+.18*curl), -.01-.03*w-.02*curl, z+.012*w)
        s.e.hide_render = False
