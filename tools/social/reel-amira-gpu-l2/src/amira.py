"""python amira.py CUT.json SHOT OUTDIR W H SPP "0,1,2|range(0,30)" [TVDIR]
One shot of the Reel, any frames of it (12.5 a second, as in stop motion). A frame that exists is skipped."""
import sys, os, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
import pup
from cast import *
CUT = json.load(open(sys.argv[1])); SID, OUT, W, H, SPP = sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6]); FR = list(eval(sys.argv[7])); TVD = sys.argv[8] if len(sys.argv) > 8 else None
SH = CUT['shots'][SID]; FPS = float(os.environ.get('FPS', 25)); r = math.radians; sc = bpy.context.scene; os.makedirs(OUT, exist_ok=True)
def ez(t, a, b): x = min(1, max(0, (t-a)/(b-a))) if b > a else float(t >= a); return x*x*(3-2*x)
def key(t, ks):
    if t <= ks[0][0]: return ks[0][1]
    for (a, u), (b, v) in zip(ks, ks[1:]):
        if t <= b: q = ez(t, a, b); return u+(v-u)*q
    return ks[-1][1]
def pop(t, a, d=.16, over=.18):
    """0 to 1 with a little overshoot"""
    if t <= a: return 0
    x = (t-a)/d; return x*(1+over) if x < 1 else 1+over*math.exp(-(x-1)*2.2)*math.cos((x-1)*3.2)
def wob(t, s, f=1.0): return .6*math.sin(t*f*2.1+s*1.7)+.4*math.sin(t*f*3.7+s*2.9)
def talk(who, t):
    e = SH.get('env', {}).get(who); i = int(round(t*25)); return e[min(max(i, 0), len(e)-1)] if e else 0
def look(o, tgt): o.rotation_euler = (Vector(tgt)-o.location).to_track_quat('-Z', 'Y').to_euler()
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam; cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 22; cam.rotation_mode = 'XYZ'
def shoot(loc, tgt, lens, roll=0, up=.08):
    """up: how much higher everything sits, in picture heights"""
    cam.location = loc; look(cam, tgt); cd.lens = lens; cd.shift_y = -up*H/W
    if roll: cam.rotation_euler.rotate_axis('Z', r(roll))
def dadface(p, t, seed=0, **k):
    j = talk('D', t); b = dict(talk=j, yaw=3*wob(t, seed), pitch=-5*j+2*wob(t, seed+3), roll=3*wob(t, seed+5), lid=.95, gaze=(0, 0)); b.update(k); b['pitch'] += k.get('dp', 0); b.pop('dp', None); p.pose(**b)
def blink(t, at): return min([1]+[abs(t-a)/.12 for a in at])
def chew(a, t, yaw=20, look_=0, seed=0):
    """an alpaca chews sideways"""
    q = t*2*math.pi*1.55; a.pose(talk=.10+.09*math.sin(q), yaw=yaw+2*math.sin(q*.5), roll=2.5*math.sin(q), pitch=1.5*math.sin(q*.5+1), lid=.62*min(1, blink(t, [1.3+seed, 3.7+seed])), gaze=(look_, 0)); a.lo.rotation_euler[1] = r(7*math.sin(q)); a.lo.location.x = .022*math.sin(q)
def mug(par, loc=(0, -.13, .02)):
    m = mat('tin2', '#e9e3d2', .35, coat=.4, bump=.1); g = empty('mug', loc, par); cyl('mg', .115, .24, m, g, (0, 0, -.1), .125, open_=True); cyl('rim', .127, .02, mat('rimb', '#2a4f86', .4, coat=.4), g, (0, 0, .13), open_=True, bev=.004)
    mesh('tea', [(.105*math.cos(t), .105*math.sin(t), .10) for t in np.linspace(0, 6.283, 24, endpoint=False)], [tuple(range(24))], mat('tea', '#8a4a1c', .1, coat=1), g); tube('han', [(.11, 0, .08), (.19, 0, .06), (.19, 0, -.02), (.11, 0, -.05)], .018, m, g); return g
def phone(par, w=.62, h=1.30):
    g = empty('ph', (0, 0, 0), par); box('phb', (w, .07, h), mat('phb', '#15161a', .25, coat=.6), g, (0, 0, 0), .055, 6); s = plane('phs', w*.93, h*.955, mat('phs', '#0c1a22', .3, emit=1.0), g, (0, -.0365, 0)); g['w'], g['h'] = w*.93, h*.955; return g
def corners(g):
    from bpy_extras.object_utils import world_to_camera_view as w2c
    bpy.context.view_layer.update(); w, h = g['w']/2, g['h']/2; return [[(lambda c: (c.x*W, (1-c.y)*H))(w2c(sc, cam, g.matrix_world @ Vector((x*w, -.037, z*h))))] for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
TRACK = {}
# ------------------------------------------------------------------ shots
def L1():   # globe into the bin, finger at the lens
    S = salon(); p = dad('salon'); B = bin_(None, (-.74, -.9, -.50)); G = globe(None, (-.74, -.9, -.18)); p.hand('R', 'point', 1.55); p.hand('L', 'open', 1.55); hits = [.0, .36, .72, 1.1]
    def f(t):
        k = sum(ez(t, h-.02, h+.07) for h in hits)/len(hits); b = sum(math.exp(-(t-h)*16)*(t >= h) for h in hits); z = -.10-.36*k; G.location = (-.74+.01*wob(t, 2, 6), -.9, z); G.rotation_euler = (.3, .4+.5*k, 1.1+.35*k); G.scale = (1+.06*b, 1+.06*b, 1-.10*b); up = max([0]+[math.sin(math.pi*min(1, max(0, (t-(h-.22))/.22))) for h in hits[1:]])*.20
        p.reach('L', (-.70, -.78, z+.46+up), (r(-24), 0, r(4)), (.55, 0, .12)); jab = pop(t, .0, .10)+.25*math.exp(-abs(t-1.25)*9)
        p.reach('R', (.50+.02*wob(t, 1, 3), -1.45-.28*jab, .12+.05*wob(t, 4, 2)), (r(-52), 0, r(-10)), (.42, .1, -.32)); p.root.location = (.06, 0, -.05-.05*b)
        dadface(p, t, frown=1.15, brow=-.35, pitch=-6*talk('D', t)-3*b, yaw=-3+3*wob(t, 1), roll=4, gaze=(0, -3), lid=1.0); shoot((-.04+.012*b*math.sin(t*90), -3.62+.30*ez(t, 0, 2.2), .60), (-.06, 0, .36+.012*b), 31)
    return f, S
def O2():   # the big backpack flies into the lens
    S = salon(); p = dad('salon'); p.hand('R', 'point', 1.55); p.hand('L', 'open', 1.5); bg = mat('pack', '#d9562f', .9, bump=.6, weave=24, sheen=.3); b2 = mat('pack2', '#2d3b55', .9, bump=.6, weave=24, sheen=.3); K = empty('K')
    box('bp', (1.12, .6, 1.5), bg, K, (0, 0, 0), .2, 6); box('bplid', (1.16, .64, .36), b2, K, (0, 0, .85), .15, 6); box('pk', (.8, .2, .6), b2, K, (0, -.36, -.2), .08, 5); tube('mt', [(-.72, 0, 1.14), (.72, 0, 1.14)], .17, mat('smat', '#5f8f7c', .9, bump=.5), K)
    for x in (-.42, .42): tube('st', [(x, -.02, 1.32), (x, -.34, 1.1), (x, -.40, .3), (x, -.33, -.72)], .035, mat('strp', '#f0b93f', .8, bump=.4), K)
    def f(t):
        q = min(1, t/.34); fall = max(0, t-.42); K.location = (.05-.25*fall, -1.0-1.75*q, .55+.55*math.sin(q*2.2)-.35*q-9*fall*fall-.3*fall); K.rotation_euler = (r(35-40*q), r(10*q+60*fall), r(-25+20*q)); s = 1-.0*q; hit = math.exp(-(t-.34)*9)*(t >= .34); K.scale = (1+.10*hit, 1-.25*hit, 1+.10*hit)
        th = 1-ez(t, .0, .35); p.reach('L', (-.45-.25*(1-th), -1.2*th-.5, .55*th-.2), (r(-20), 0, r(10)), (.4, .1, -.2)); g = pop(t, .5, .14); p.reach('R', (.45+.05*g, -1.1-.6*g, .4*(1-g)+.12), (r(-52), 0, r(-10)), (.42, .1, -.32))
        dadface(p, t, frown=1.15, brow=-.35, yaw=-3+3*wob(t, 1), roll=4, pitch=-6*talk('D', t)+8*th, gaze=(0, -3)); shoot((.03*hit*math.sin(t*80), -3.55+.28*ez(t, .4, 2.2), .60+.03*hit), (0, 0, .36), 31)
    return f, S
def O3():   # inside the mouth: a tiny backpacker holds dad's jaw open, until it snaps
    S = salon(); p = dad('salon'); p.hand('R', 'point', 1.45); B = bin_(None, (-.80, -.55, -.62)); G = globe(None, (-.80, -.55, -.56)); G.rotation_euler = (.3, .9, 2.45); T_ = empty('tiny', (0, -.62, .06), p.lo); k0 = 1.34; T_.scale = (k0,)*3; sk = mat('tsk', '#e0a271', .95, bump=.6, bscale=140, sheen=.5); rr = np.random.default_rng(2); fz = mat('tfz', '#e8b283', .9, sheen=.3)
    def fl(o, n, c, keep=None): fuzz(o, n, .0065, .0006, mat('tf'+c, c, .9, sheen=.3), rr, keep)
    o = ell('tb', (.047, .037, .075), mat('tsh', '#2f7f86', .95, bump=.6, bscale=140, sheen=.4), T_, (0, 0, .07)); fl(o, 1500, '#3f9aa0'); o = ell('th', (.05, .046, .046), sk, T_, (0, 0, .178)); fl(o, 1200, '#e8b283', lambda c: (c[:, 1] > -.035)+1e-9); bpm = mat('tpk', '#f0b93f', .95, bump=.6, bscale=140, sheen=.4); o = box('tp', (.16, .075, .23), bpm, T_, (0, .075, .13), .03, 4); [tube('tsr', [(q*.03, -.03, .13), (q*.036, -.043, .08), (q*.047, 0, .04)], .010, bpm, T_) for q in (-1, 1)]; ell('tn', (.013,)*3, mat('tnose', '#d98f62', .9, bump=.3), T_, (0, -.049, .172), nu=14, nv=8); tube('tr', [(-.10, .07, .268), (.10, .07, .268)], .028, mat('smat', '#5f8f7c', .95, bump=.6, bscale=140), T_)
    ew = mat('eyew', '#f4f0e6', .22, coat=.6)
    for sx in (-1, 1): ell('tw', (.0165,)*3, ew, T_, (sx*.0185, -.036, .193), nu=16, nv=10); ell('te', (.0082,)*3, mat('pupil', '#070707'), T_, (sx*.0175, -.0475, .194), nu=12, nv=8)
    M1 = mesh('tm1', [(.017*math.cos(a), -.0455+.004*abs(math.sin(a)), .157-.014*math.sin(a)) for a in np.linspace(0, math.pi, 12)], [tuple(range(12))], mat('mouth'), T_); M2 = ell('tm2', (.016, .006, .019), mat('mouth'), T_, (0, -.044, .147), nu=16, nv=10)
    hr = np.random.default_rng(1); P = []
    while len(P) < 420:
        d = hr.normal(0, 1, 3); d /= np.linalg.norm(d)
        if d[2] < (.62 if d[1] < -.1 else -.1): continue
        P.append([d*.046, d*.060, d*.071+hr.normal(0, .007, 3)])
    strands('thr', P, .0034, mat('sonhair', '#33211a', .85), T_, (0, 0, .180)); tube('tband', [(.050*math.cos(t), .047*math.sin(t), .206+.002*math.sin(t)) for t in np.linspace(0, 6.283, 13)[:-1]], .006, mat('bandm', '#d9562f', .95, bump=.5), T_, cyc=True)
    arms = [tube('ta', [(sx*.035, 0, .11), (sx*.07, -.01, .13), (sx*.08, -.01, .2)], .0145, mat('tsh'), T_) for sx in (-1, 1)]; hs = [ell('thd', (.021,)*3, sk, T_, (0, 0, 0), nu=16, nv=10) for _ in arms]; legs = [tube('tl', [(sx*.018, 0, .03), (sx*.022, 0, -.03)], .017, mat('tlg', '#33425e', .9, bump=.5), T_) for sx in (-1, 1)]
    # what is left outside once the mouth is shut: two kicking legs in boots
    KL = []
    for sx in (-1, 1):
        g = empty('kl', (-.25+sx*.05, -.60, .005), p.lo); tube('klt', [(0, .10, 0), (0, -.06, .016), (0, -.21, 0)], [.042, .040, .035], mat('tlg'), g); ell('bt', (.046, .040, .070), mat('boot', '#e8553a', .8, bump=.5), g, (0, -.245, .034)); ell('sole', (.048, .013, .074), mat('sole', '#f4ead5', .8), g, (0, -.283, .036)); tube('sock', [(0, -.185, .003), (0, -.212, 0)], .043, mat('tpk'), g); KL.append(g)
    sn = SH.get('snap', 1.22)
    def f(t):
        out = ez(t, .80, 1.16); shut = t >= sn; lj = talk('D', t); ho = 1-ez(t, .74, .92); jaw = lj*(1-ho)+ho*(.86+.12*lj); jaw = 0.0 if shut else jaw; ka = min(1, max(0, (t-.1)/.35)); q = max(0, (t-.72)/.5)
        sq = k0*min(1, .10+1.25*jaw); T_.scale = (k0*(.55+.45*sq/k0), k0*(.55+.45*sq/k0), sq) if t < sn-.001 else (0, 0, 0); T_.location = (.03*math.sin(t*19)*ka, -.69+.14*q, .035+.02*abs(math.sin(t*14))*(1-ka)); T_.rotation_euler = (r(-4*ka), r(9*math.sin(t*17)*ka), r(6*math.sin(t*13)*ka)); M1.scale = (1, 1, 1-ka) if ka < .5 else (0, 0, 0); M2.scale = (1, 1, 1) if ka >= .5 else (0, 0, 0)
        for i, a in enumerate(arms):
            sx = (-1, 1)[i]; b = a.data.splines[0].bezier_points; w = (1-ka); h = (sx*(.085+.022*w*math.sin(t*22+i)), -.02, .215+.075*ka+.006*ka*math.sin(t*60+i)); b[2].co = h; hs[i].location = h
        for i, g in enumerate(KL): g.scale = (1.45,)*3 if shut and not os.environ.get('NOLEGS') else (0, 0, 0); kk = math.sin(t*27+i*math.pi); g.rotation_euler = (r(62+26*kk), 0, r(-26+(-1, 1)[i]*6+6*kk))
        ga = pop(t, .95, .14); wg = math.sin(t*20)*(t > 1.0); bump = math.exp(-(t-sn)*11)*shut; p.reach('R', (.60-.14*ga, -.5-.45*ga, -.45+.52*ga), (r(-66), r(-12*wg), r(-10)), (.42, .1, -.32))
        gulp = math.exp(-abs(t-1.62)*12); dadface(p, t, talk=jaw, frown=1.15, brow=-.35+.35*bump, yaw=-2*out+2*out*wob(t, 1), roll=3*out, pitch=-3-4*jaw+5*bump-3*gulp, gaze=(0, -3-9*ez(t, sn+.18, sn+.30)), lid=.95+.12*bump, squash=0); p.root.location.z = -.05*bump
        a = Vector((.0, -1.66+.05*t, .16)); b = Vector((0, -3.30+.30*ez(t, 1.1, 2.04), .60)); shoot(a.lerp(b, out), Vector((0, -.4, .27)).lerp(Vector((-.02, 0, .36)), out), 24+8*out, up=.02+.075*out)
    return f, S
def O4():   # dad, close, straight into the lens: a verdict
    S = salon(); p = dad('salon'); p.hand('R', 'point', 1.35); cd.dof.use_dof = True; cd.dof.focus_distance = 1.98; cd.dof.aperture_fstop = .42; h = SH.get('hit', .95)
    def f(t):
        j = talk('D', t); n = math.exp(-((t-h)/.13)**2); a = ez(t, h-.02, h+.14); sh = math.sin(t*9.5)*(1-ez(t, h-.35, h-.1)); up = ez(t, h-.55, h-.18)*(1-a)
        p.pose(talk=j, yaw=3.2*sh, pitch=-3*j-4*up+9*n+2.5*a, roll=1.5*sh, lid=.80-.10*up-.10*a, brow=-.48+.26*up-.08*n, frown=.80-.25*up+.15*a, gaze=(0, -2)); p.root.location = (0, -.10*a-.05*n, -.04*n)
        k = ez(t, h-.55, h-.2); d = ez(t, h-.10, h+.03); p.reach('R', (1.0, -.3, -1.1), (0, 0, 0), (.36, .1, -.32))
        shoot((0, -2.72+.10*ez(t, 0, h), .46), (0, 0, .42), 36+2.6*a+.5*ez(t, h+.3, h+1.5), up=.13)
    return f, S
def L2():   # the suitcase slams
    S = salon(); p = dad('salon'); C, L = suitcase(None, (0, -1.0, -.92)); wd = mat('ctab', '#d6b98c', .55, bump=.3, coat=.2); box('ct', (2.5, 1.35, .12), wd, None, (0, -1.02, -1.27), .05, 4); [box('ctl', (.12, .12, 1.4), wd, None, (x, y, -2.0), .03) for x in (-1.1, 1.1) for y in (-1.5, -.55)]
    wh = mat('tp', '#e6d3b4', .95, bump=.5, bscale=40, sheen=.3); RL = []
    for i, (x, y, z, t0) in enumerate(((-.40, -1.12, -.58, .55), (.12, -1.16, -.55, .90), (.52, -1.02, -.60, 1.22))): g = empty('roll', (x, y, z)); cyl('rl', .155, .30, wh, g, (0, 0, 0), bev=.02); cyl('rh', .055, .305, mat('tph', '#8c6a4a', .9), g, (0, 0, 0)); RL.append((g, x, y, z, t0))
    p.hand('R', 'open', 1.5); p.hand('L', 'open', 1.5); slam = SH.get('slam', .9)
    def f(t):
        q = ez(t, slam-.2, slam); b = math.exp(-(t-slam)*10)*(t >= slam); L.rotation_euler[0] = r(-108*(1-q)+3*b); C.location.z = -.92+.05*b; C.rotation_euler = (0, r(1.5*b), 0); a = -108*(1-q); y = -.53+.475-.93*math.cos(r(a)); z = -.92-.93*math.sin(r(a))+.12
        y = -1.0+.47-.93*math.cos(r(-a)); z = -.92+.93*math.sin(r(-a))+.10
        for i, (g, gx, gy, gz, t0) in enumerate(RL): h = max(0, t0-t)/.26; hb = math.exp(-(t-t0)*13)*(t >= t0); g.location = (gx+(-.5, .3, .6)[i]*h, gy, gz+2.6*h*h+.4*h); g.rotation_euler = (r((70, 25, 80)[i]+260*h), r(30*i), r(40*i)); g.scale = ((1+.2*hb, 1+.2*hb, 1-.25*hb) if t > t0-.26 and q < .8 else (0, 0, 0))
        for s, x in (('R', 1), ('L', -1)): Q = Vector((x*.80, y+.08, z+.03)).lerp(Vector((x*.56, -1.16, -.92+.42)), q); p.reach(s, Q, (r(-70*(1-q)), 0, r(-x*(6+10*q))), (.40, .1-.45*q, -.1+.30*q))
        jmp = math.exp(-((t-.16)/.10)**2); p.root.location = (0, -.05*q, .03-.07*b+.10*jmp); dadface(p, t, frown=1.2, brow=-.3+.5*(1-ez(t, .1, .4)), yaw=4*wob(t, 2, 2), pitch=-6*talk('D', t)+4*q, lid=1, gaze=(0, -4)); shoot((.02*b*math.sin(t*80), -4.2+.3*ez(t, 0, 1.8), .62), (0, 0, .30), 31)
    return f, S
def call():   # the son on the phone
    S = andes(); p = son('andes'); a = alpaca(); a.root.location = (-.86, .75, -.18); p.root.location = (.22, 0, .02); p.hand('L', 'open', 1.35)
    def f(t):
        chew(a, t, 16, 8); j = talk('S', t); w = ez(t, .1, .45); p.pose(talk=j, yaw=-3+3*wob(t, 2), pitch=-3*j+2*wob(t, 7), roll=-3+2*wob(t, 4), lid=.78*blink(t, [1.25]), brow=.35, gaze=(0, -2)); p.reach('L', (-.52+.07*math.sin(t*9)*w, -.75, -.25+.35*w), (r(-72), r(12*math.sin(t*9)), r(14)), (.35, .1, -.25)); shoot((.10+.03*wob(t, 1), -4.1+.05*wob(t, 3), .52+.02*wob(t, 5)), (.04, 0, .44), 31, 2+1.2*wob(t, 6))
    return f, S
def A1():   # a month later: the son wants to go home, dad doesn't
    S = andes(); p = dad('andes'); k = son('andes'); a = alpaca(); a.root.location = (.16, 1.15, .12); p.root.location = (-.50, 0, -.02); k.root.location = (.86, .18, .02); g = p.hand('L', 'hold', 1.45); mug(g); k.hand('L', 'open', 1.3); w0 = SH.get('week', 1.4)
    def f(t):
        chew(a, t, 6, 0); jd, js = talk('D', t), talk('S', t); up = 1-ez(t, w0-.35, w0-.02); n = ez(t, w0+1.5, w0+1.8); q = ez(t, .0, .2)
        p.reach('L', (-.10+.10*up, -.98, -.18+.46*up), (r(8*up), 0, r(-14)), (.42, .05, -.35)); p.pose(talk=jd*.9, yaw=4+3*wob(t, 2, .6), pitch=5*up-2*jd+2*wob(t, 5, .6), roll=4*math.sin(t*1.6), lid=(.10 if t < w0-.12 else .52), brow=-.12, frown=-.30, gaze=(6, 2))
        k.reach('L', (-.52, -.62, -.30+.26*q*(1-n)-.35*n), (r(-62), 0, r(14)), (.3, .1, -.3)); k.pose(talk=js, yaw=-24*(1-n)+3*wob(t, 3, 1.4), pitch=-5*js+3+4*n, roll=5*math.sin(t*4)*(1-n)+2*n, lid=(.62-.12*n)*blink(t, [w0+1.62]), brow=.1-.25*n, frown=-.9, gaze=(-14*(1-n), 0))
        shoot((0, -5.35+.45*ez(t, 0, SH.get('cam', SH['dur'])), .74), (.02, 0, .40), 37)
    return f, S
def A2():
    S = andes(); p = son('andes'); p.root.location = (.02, 0, .0); p.hand('L', 'open', 1.35); p.hand('R', 'open', 1.35); a = alpaca(); a.root.location = (-1.25, 1.2, -.2)
    def f(t):
        j = talk('S', t); u = pop(t, .25, .16); chew(a, t, 30, 20); b = SH.get('beat', 0)
        for s, sx in (('L', -1), ('R', 1)): p.reach(s, (sx*(.62+.06*u), -.55-.15*u, -.55+.62*u+.03*math.sin(t*13+sx)), (r(-60*u), 0, r(-sx*16)), (.35, .1, -.3))
        p.pose(talk=j, yaw=3*wob(t, 3, 1.6), pitch=-6*j+2*wob(t, 7), roll=4*wob(t, 4, 1.4), lid=1.05, brow=.9, frown=-.8, gaze=(-3, 0)); shoot((0, -4.2+.45*ez(t, 0, 1.8), .60), (0, 0, .44), 32)
    return f, S
ROTL = eval(os.environ.get('ROTL', '(-28,0,-106)')); ROTS = eval(os.environ.get('ROTS', '(-38,0,-92)'))
def A3():   # dad shows the plan: licks a finger like a man with a newspaper, and swipes
    S = andes(); p = dad('andes'); a = alpaca(); a.root.location = (-1.02, .75, -.05); p.root.location = (.46, 0, -.02); p.hand('L', 'hold', 1.5); p.hand('R', 'point', 1.3); F = phone(None); t1 = SH.get('in', .5); k = SH.get('lick', 1.6); s = SH.get('swipe', k+.42)
    ty0, tz0 = p.tongue.location.y, p.tongue.location.z
    def f(t):
        q = ez(t, t1-.32, t1); j = talk('D', t); P0 = Vector((-.42, -1.05, -.15)); P1 = Vector((-.33, -2.45, .30)); c = P0.lerp(P1, q); F.location = c; F.rotation_euler = (r(-10*(1-q)), 0, r(18*(1-q)-3)); F.rotation_euler.rotate_axis('Y', r(4*(1-q)+1.0*wob(t, 3, .8)))
        p.reach('L', (c.x-.46-.36, c.y+.02, c.z-.40), (r(-84), r(78), 0), (.42, -.30, .02))
        up = ez(t, k-.34, k-.04); go = ez(t, k+.20, s); sw = ez(t, s, s+.20); aw = ez(t, s+.34, s+.62); R0 = Vector((.72, -.70, -.70)); R1 = Vector((.40, -1.0, .25)); R2 = Vector((c.x-.46+.40, c.y-.17, c.z-.36)); R3 = R2+Vector((.02, 0, .50)); R4 = Vector((.70, -.80, .10))
        Q = R0.lerp(R1, up).lerp(R2, go).lerp(R3, sw).lerp(R4, aw); lick = math.exp(-((t-k-.06)/.10)**2); Q.y += .05*lick
        A0, A1, A2 = Vector((-30, 0, -10)), Vector((12, 0, 172)), Vector((-60, 0, 30)); 
        rot = [A0, Vector(ROTL), Vector(ROTS), Vector((-72, 0, -14))]; e = rot[0].lerp(rot[1], up).lerp(rot[2], go).lerp(rot[3], aw)
        p.reach('R', Q, tuple(r(x) for x in e), (.42, -.10, -.25))
        o = ez(t, k-.16, k-.02)*(1-ez(t, k+.12, k+.24)); chew(a, t, 24+14*ez(t, .3, .8), -10)
        p.pose(talk=max(j, .62*o), yaw=-8+3*wob(t, 2)+4*o, pitch=-4*j+2*wob(t, 5)+5*o, roll=3*wob(t, 4), lid=.95-.35*o, brow=-.12+.25*o, frown=-.25, gaze=(-6-8*go*(1-aw), -4*q+(-6*go*(1-aw)))); p.tongue.location.y = ty0-.20*o; p.tongue.location.z = tz0+.03*o; shoot((0, -4.9, .66), (0, 0, .42), 36); TRACK['phone'] = corners(F)
    return f, S
def A4():
    S = andes(); p = son('andes'); p.root.location = (.0, 0, .0); p.hand('R', 'open', 1.35); p.hand('L', 'open', 1.35); a = alpaca(); a.root.location = (-1.05, .9, -.1)
    def f(t):
        j = talk('S', t); chew(a, t, 32, 20, 1); h = [.25, .62, 1.0]; b = sum(math.exp(-abs(t-x)*12) for x in h); [p.reach(sd, (sx*(.60+.04*b), -.62, -.02+.12*b), (r(-62), 0, r(-sx*16)), (.35, .1, -.3)) for sd, sx in (('L', -1), ('R', 1))]; p.pose(talk=j, yaw=-5+4*wob(t, 3, 1.5), pitch=-5*j+3*b, roll=4*wob(t, 4, 1.4), lid=.9, brow=.1, frown=.7, gaze=(-4, 0)); shoot((.05, -3.75+.3*ez(t, 0, 1.6), .56), (0, 0, .46), 32)
    return f, S
def A5():   # dad, calm. the alpaca turns to us
    S = andes(); p = dad('andes'); a = alpaca(); a.root.location = (-.92, .42, -.20); p.root.location = (.32, 0, -.02); g = p.hand('L', 'hold', 1.45); mug(g); k = SH.get('turn', 1.9)
    def f(t):
        j = talk('D', t); q = ez(t, k, k+.45); chew(a, t, 26*(1-q)-4*q, 14*(1-q)); s = SH.get('pause', 1.05); p.reach('L', (-.32, -.98, -.18), (0, 0, r(-14)), (.42, .05, -.35)); n = math.exp(-abs(t-s-.35)*7); p.pose(talk=j, yaw=-7+2*wob(t, 2, .5)+7*ez(t, s, s+.3), pitch=-3*j-5*n+1.5*wob(t, 5, .5), roll=2.5*math.sin(t*1.4), lid=.62*blink(t, [.12, s+.02]), brow=-.18+.14*ez(t, s, s+.25), frown=-.25, gaze=(2, 0)); shoot((-.04*q, -4.9+.75*ez(t, 0, 3)+.42*ez(t, SH.get('punch', 9)-.04, SH.get('punch', 9)+.30), .72), (-.02-.06*q, 0, .42), 37)
    return f, S
LX, LY, LZ, YA = eval(os.environ.get('LICK', '(.32, -.55, -.07, 62)'))
def A6():   # dad on the call, the time of his life. the alpaca agrees, with its tongue
    S = andes(); p = dad('andes'); a = alpaca(); p.root.location = (.17, 0, .0); p.hand('R', 'open', 1.5); c = SH['card']; L = [c+.62, c+1.06, c+1.50]; ty, tz = a.tongue.location.y, a.tongue.location.z
    def f(t):
        dd = SH['dur']; z = ez(t, dd-.50, dd+.04); j = max(talk('D', t), SH.get('j0', .5)*ez(t, dd-.16, dd-.04)); chew(a, t, 14, 6); ln = ez(t, c+.18, c+.50)*(1-ez(t, c+1.95, c+2.35)); up = sum(math.exp(-((t-x)/.13)**2) for x in L); a.root.location = (-.92+LX*ln, .30+LY*ln, -.12+LZ*ln+.03*math.sin(t*6)*(1-ln)+.10*up)
        if ln > .02: a.pose(talk=.10+.45*ln, yaw=14+(YA-14)*ln, pitch=8*ln-22*up, roll=0, lid=.62-.30*up, gaze=(6+10*ln, 0)); a.lo.rotation_euler[1] = 0; a.lo.location.x = 0
        a.tongue.location.y = ty-.30*ln; a.tongue.location.z = tz+.05*up
        w = math.sin(t*10); p.reach('R', (.74+.06*w, -.74, .20), (r(-74), r(14*w), r(-14)), (.4, .1, -.3)); sm = ez(t, c+.05, c+.25)*(1-ez(t, dd-1.05, dd-.85)); p.pose(talk=j, yaw=-4+4*wob(t, 2)+3*up, pitch=-6*j+2*wob(t, 5), roll=6*math.sin(t*5)*(1-z)*(1-.7*sm)+7*up, lid=(.80-.24*sm-.10*up)*blink(t, [.55, c+.15, dd-.95]), brow=-.14+.22*sm+.10*up, frown=-.25+.9*z, gaze=(0, -2)); A_ = Vector((.06+.03*wob(t, 1), -4.0+.05*wob(t, 3), .55+.02*wob(t, 5))); B_ = Vector((.17, -2.72, .46)); shoot(A_.lerp(B_, z), Vector((.02, 0, .42)).lerp(Vector((.17, 0, .42)), z), 31+5*z, (-2+1.4*wob(t, 6))*(1-z), up=.055+.075*z)
    return f, S
def L3():   # the son, at home, in dad's undershirt: the same verdict in the same frame
    S = salon(); p = son('salon'); p.hand('R', 'open', 1.35); cd.dof.use_dof = True; cd.dof.focus_distance = 1.98; cd.dof.aperture_fstop = .42; h = SH.get('hit', 1.1); e = SH.get('turn', 1.9)
    def f(t):
        j = talk('S', t); n = math.exp(-((t-h)/.13)**2); a = ez(t, h-.02, h+.14); q = ez(t, e, e+.26); sh = math.sin(t*9.5)*(1-ez(t, h-.35, h-.1))
        p.pose(talk=j, yaw=3.2*sh+40*q, pitch=-3*j+9*n+2.5*a, roll=1.5*sh, lid=(.80*blink(t, [e-.12]))-.10*a+.12*q, brow=-.30-.08*n+.4*q, frown=.9+.15*a-1.6*q, gaze=(14*q, -2+3*q)); p.root.location = (0, -.10*a-.05*n, -.04*n); p.reach('R', (1.0, -.3, -1.1), (0, 0, 0), (.36, .1, -.32))
        shoot((0, -2.72+.10*ez(t, 0, h), .46), (0, 0, .42), 36+2.6*a, up=.13)
    return f, S
f, S = globals()[SH.get('fn', SID)]()
sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .02; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.max_bounces = 5; sc.cycles_curves.shape = 'RIBBONS'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - High Contrast'; sc.view_settings.exposure = SH.get('exp', .15); sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.use_persistent_data = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'
if os.environ.get('DEV') == 'GPU':
    pr = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try: pr.compute_device_type = kind
        except TypeError: continue
        pr.refresh_devices(); got = [d for d in pr.devices if d.type == kind]
        if got:
            for d in pr.devices: d.use = d.type == kind
            print('GPU', kind, [d.name for d in got], flush=True); break
    else: raise SystemExit('NO GPU')
    sc.cycles.device = 'GPU'; sc.cycles.denoising_use_gpu = True
tv = sorted(x for x in os.listdir(TVD) if x.endswith('.png')) if TVD and os.path.isdir(TVD) else []; tvi = {}
tr = os.path.join(OUT, 'track.json')
for k in FR:
    fn = f'{OUT}/{k:04d}.png'
    if os.path.exists(fn) and os.path.getsize(fn) > 1000: continue
    t = k/FPS; f(t); sc.cycles.seed = k*7+3
    if tv and 'tv' in S:
        n = tv[43+abs((k//2)%16-8)] if SH.get('tvrest') else tv[min(len(tv)-1, k+int(SH.get('tvoff', 0)))]; tvi[n] = tvi.get(n) or bpy.data.images.load(os.path.join(TVD, n)); S['tv'].image = tvi[n]
    if TRACK.get('phone'): json.dump([c[0] for c in TRACK['phone']], open(f'{OUT}/{k:04d}.json', 'w'))
    if SPP == 0: continue
    t0 = time.time(); sc.render.filepath = fn+'.tmp.png'; bpy.ops.render.render(write_still=True); os.replace(fn+'.tmp.png', fn); print('FRAME', SID, k, '%.1f' % (time.time()-t0), flush=True)
