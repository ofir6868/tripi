"""python3 shots.py OUT W H SPP SHOT START STEP [END]   renders frames START, START+STEP... of one shot (24 fps)."""
import sys; sys.path.insert(0, '.')
from cast6 import *; import bl_common as C
FPS = 24
DUR = dict(A=3.3, C=1.8, D=1.4, E=2.4, F=2.6, G=2.4, H=6.4)
ORDER = 'ACDEFGH'
def ez(x): x = min(1, max(0, x)); return x*x*(3-2*x)
def out(x): x = min(1, max(0, x)); return 1-(1-x)**3
def back(x): x = min(1, max(0, x)); return 1+2.2*(x-1)**3+1.2*(x-1)**2
def kf(t, K, e=ez):
    """[(time, value)], values may be tuples or dicts"""
    if t <= K[0][0]: return K[0][1]
    for (t0, a), (t1, b) in zip(K, K[1:]):
        if t < t1:
            k = e((t-t0)/(t1-t0))
            if isinstance(a, dict): return {q: a.get(q, 0)*(1-k)+b.get(q, 0)*k for q in {*a, *b}}
            return tuple(x*(1-k)+y*k for x, y in zip(a, b)) if isinstance(a, (tuple, list)) else a*(1-k)+b*k
    return K[-1][1]
def talk(t, t0, syl, d=.17, k=1.):
    """mouth shapes for a line that starts at t0: syl = openness per syllable"""
    o = 0; w = 0
    for i, a in enumerate(syl):
        x = (t-t0-i*d)/d
        if -.35 < x < 1.35: o = max(o, abs(a)*math.sin(math.pi*min(1, max(0, (x+.35)/1.7)))); w += (-a if a < 0 else 0)*max(0, 1-abs(x-.5)*1.6)
    return dict(jawOpen=.42*o*k, mouthFunnel=.55*w, mouthLowerDown=.25*o*k, mouthUpperUp=.15*o*k)
def mix(*ds):
    r = {}
    for d in ds:
        for k, v in d.items(): r[k] = r.get(k, 0)+v
    return r
HERO = (0, 1.24, 1.33)
class Show:
    def __init__(s, shot, W, H, spp):
        s.sc = sc = C.reset(4); C.set_res(sc, W, H, spp); sc.cycles.transparent_max_bounces = 24; sc.cycles.sample_clamp_indirect = 3; sc.cycles.adaptive_threshold = .03
        s.shot = shot; s.tower = shot in 'FG'; room(); table(); s.L = lights(); s.key = spot('AREA', (.25, -.15, 1.95), (0, 1.2, 1.30), 9 if shot in 'AFH' else 1.5, (1, .86, .70), .25); s.O = set_table(s.tower); who = dict(A='all', C=('yotam', 'omer', 'roni'), D='all', E=('yotam', 'omer', 'roni'), F='all', G=('yotam',), H='all')[shot]; SEAT.update(omer=((-.63, .50), 70), roni=((.63, .55), -68)) if shot == 'F' else None; s.A = {k: Actor(k) for k in SEAT if who == 'all' or k in who}
        sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; s.cam = C.add_camera(sc, (0, 0, 0), (0, 0, 0), 32); s.cam.data.dof.use_dof = True; s.cam.data.dof.aperture_blades = 7; getattr(s, 'setup_'+shot, lambda: None)()
    def look(s, loc, to, lens, focus=None, f=2.8, roll=0, shake=1., t=0):
        n = lambda a, p: shake*a*(math.sin(t*2.1+p)+.6*math.sin(t*4.7+p*2)+.3*math.sin(t*9.1+p)); L_ = Vector(loc)+Vector((n(.0035, 1), n(.002, 2), n(.003, 3))); T_ = Vector(to)+Vector((n(.002, 4), 0, n(.002, 5))); s.cam.location = L_; q = (T_-L_).to_track_quat('-Z', 'Y').to_euler(); q.rotate_axis('Z', R(roll)); s.cam.rotation_euler = q; s.cam.data.lens = lens; s.cam.data.dof.focus_distance = (Vector(focus or to)-L_).length; s.cam.data.dof.aperture_fstop = f
    def flicker(s, t):
        for i in (0, 1):
            c = s.O.get('candle%d' % i)
            if c: k = 1+.16*math.sin(t*11+i*2)+.10*math.sin(t*23+i); bpy.data.objects[c['light']].data.energy = 1.3*k
    def frame(s, i): t = i/FPS; s.t = t; s.flicker(t); getattr(s, 'shot_'+s.shot)(t); bpy.context.view_layer.update()
    # ---------------------------------------------------------------- A: "splitting evenly?" "evenly!"
    G_ = dict(omer='R', maya='R', itay='R', roni='L', shaked='L')
    def setup_A(s):
        for k, sd in s.G_.items(): s.A[k].hold(s.O['glasses'][k], sd, (.078, .046, 0), 'up')
    def glass(s, k, p):
        """hand round a wine glass whose bowl is at world p"""
        a, sd = s.A[k], s.G_[k]; sx = 1 if sd == 'L' else -1; return dict(at=np.array(a.loc(p))+np.array([sx*.035, .072, -.005]), dir=(-sx*.45, -.89, .22), palm=(-sx*.89, .45, 0), curl=(.45, .55, .55, .58, .60), pole=(sx*.75, .3, -.6))
    def shot_A(s, t):
        c = kf(t, [(0, (.10, -2.02, 1.60)), (1.75, (.07, -1.86, 1.56)), (3.2, (.03, -1.02, 1.47))]); s.look(c, kf(t, [(0, (0, .62, 1.05)), (1.75, (0, .62, 1.05)), (3.2, (0, .90, 1.06))]), 33, (0, .75, 1.25), 5.6, t=t); up = 1.62; r = lambda d: back((t-up-d)/.42)
        lo = dict(omer=(-.33, .30, 1.02), roni=(.32, .36, 1.02), maya=(-.35, -.34, 1.02), shaked=(.36, -.30, 1.02), itay=(-.36, -.98, 1.00)); hi = dict(omer=(-.17, .42, 1.27), roni=(.17, .44, 1.28), maya=(-.17, .02, 1.24), shaked=(.18, .06, 1.25), itay=(-.20, -.50, 1.20)); dl = dict(omer=.06, roni=.0, maya=.10, shaked=.04, itay=.13)
        yes = lambda d: mix(talk(t, up+d, (.75, 1.1), .24), dict(mouthSmile=.5*ez((t-up)/.3)))
        for k in s.G_:
            g = r(dl[k]); p = tuple(np.array(lo[k])*(1-g)+np.array(hi[k])*g); lk = kf(t, [(0, HERO if k == 'omer' else (-.70, .5, 1.32)), (1.25, (0, .8, 1.3) if k == 'omer' else (-.70, .5, 1.32)), (1.7, (0, .4, 1.3)), (2.5, (0, .4, 1.3)), (2.9, HERO if k in ('omer', 'roni') else (0, .3, 1.25))]); f = dict(mouthSmile=.35, eyeSquint=.15)
            if k == 'omer': f = mix(f, talk(t, .10, (.55, .8, .55, .9, .75, 1.), .17), dict(browInnerUp=.6*ez(t/.2)*(1-ez((t-1.5)/.3)), browOuterUp=.5*ez(t/.2)*(1-ez((t-1.5)/.3)))); oth = dict(at=(.12+.05*math.sin(t*5), -.40, .37+.03*math.sin(t*7)), dir=(-.35, -.9, .2), palm=(-.2, -.1, .97), curl=.22) if t < 1.55 else None
            else: oth = None
            sd = s.G_[k]; kw = {'hand'+sd: s.glass(k, p), 'hand'+('L' if sd == 'R' else 'R'): kf(t, [(1.35, oth), (1.75, dict(at=(.245, -.285, .25), dir=(-.35, -.9, -.1), palm=(-.25, 0, -1)))]) if oth and False else oth}
            s.A[k].pose(t, lk, .72 if k != 'omer' else .8, (7+4*g, 0, 0), face=mix(f, yes(dl[k])), nod=0, **kw)
        s.A['yotam'].pose(t, kf(t, [(0, (-.6, .5, 1.3)), (1.5, (-.5, .4, 1.3)), (2.0, (0, -.8, 1.36))]), .7, (6-2*ez((t-1.8)/.5), 0, 0), face=kf(t, [(0, dict(mouthSmile=.65, eyeSquint=.25)), (1.6, dict(mouthSmile=.65, eyeSquint=.25)), (2.05, dict(eyeWide=.95, browInnerUp=.8, browOuterUp=.35, mouthSmile=.45, jawOpen=.05)), (3.2, dict(eyeWide=.95, browInnerUp=1., browOuterUp=.3, mouthSmile=.12, mouthStretch=.35, jawOpen=.07))]))
    # ---------------------------------------------------------------- C: his smile dies
    def bg(s, t, cheer=1.):
        for k, x in (('omer', -1), ('roni', 1)):
            if k in s.A: s.A[k].pose(t+2, (0, -.3, 1.3), .7, (8, 0, 0), face=dict(mouthSmile=.6*cheer, jawOpen=.15*cheer*(1+math.sin(t*9+x))))
    def shot_C(s, t):
        s.bg(t); s.look(kf(t, [(0, (.02, .02, 1.22)), (1.8, (.01, .14, 1.23))]), (0, 1.22, 1.235), 55, (0, 1.17, 1.33), 2.2, t=t)
        lk = kf(t, [(0, (0, -.6, 1.3)), (.35, (0, -.6, 1.3)), (.55, (0, .82, .78)), (.95, (0, .82, .78)), (1.08, (-.40, .45, .78)), (1.36, (-.40, .45, .78)), (1.48, (.40, .48, .78)), (1.8, (.40, .48, .78))]); f = kf(t, [(0, dict(mouthSmile=.55, mouthPress=.0, eyeSquint=.1)), (.45, dict(mouthSmile=.45, mouthPress=.1)), (1.1, dict(mouthSmile=.10, mouthPress=.35, browInnerUp=.55, eyeWide=.2)), (1.8, dict(mouthPress=.55, mouthFrown=.2, browInnerUp=.75, eyeWide=.35))]); s.A['yotam'].pose(t, lk, .42, (5, 0, 0), face=f)
    # ---------------------------------------------------------------- D: what he sees
    def shot_D(s, t):
        k = ez((t-.35)/.7); s.look((0, 1.20, 1.36), tuple(np.array((0, .48, .77))*(1-k)+np.array((0, .22, .80))*k), 24+0*k, (0, .84, .77) if k < .5 else (0, .30, .78), 4, t=t); s.A['yotam'].h.root.hide_render = True
        for k_, a in s.A.items():
            if k_ == 'yotam': a.pose(t); [setattr(o, 'hide_render', True) for o in [a.h.root, a.h.head, *a.h.root.children_recursive]]; continue
            sx = 1; sw = .02*math.sin(t*9+a.seed); a.pose(t, (0, .2, 1.25) if a.seed % 2 else (.0, -.2, .9), .6, (10, 0, 0), face=mix(dict(mouthSmile=.5), talk(t, a.seed % 5*.2, (.6, .9, .5, .8, .6), .2) if a.seed % 2 else {}))
    # ---------------------------------------------------------------- E: "waiter, can I add something?"
    def shot_E(s, t):
        s.bg(t+3); s.look(kf(t, [(0, (-.05, -.02, 1.25)), (2.4, (-.04, .10, 1.26))]), (-.035, 1.22, 1.225), 47, (0, 1.17, 1.33), 2.2, t=t)
        lk = kf(t, [(0, (0, .82, .78)), (.35, (0, .82, .78)), (.62, (1.15, -.9, 1.62)), (2.4, (1.15, -.9, 1.62))]); g = back((t-.55)/.40)
        f = mix(kf(t, [(0, dict(mouthPress=.5, browInnerUp=.3)), (.5, dict(mouthPress=.3)), (.8, dict(mouthSmileLeft=.25, browOuterUpLeft=.5)), (1.95, dict(mouthSmileLeft=.35, browOuterUpLeft=.5)), (2.25, dict(mouthSmileLeft=.85, mouthSmileRight=.45, eyeSquint=.35, browOuterUpLeft=.6))]), talk(t, .72, (.8, .9, .6, .9, .8, -.7, .7, .9), .155))
        s.A['yotam'].pose(t, lk, .62, (5, 0, 0), face=f, tilt=4*ez((t-1.9)/.3), handR=dict(at=np.array((-.245, -.285, .25))*(1-g)+np.array((-.165, -.26, .60))*g, dir=(.35*(1-g)+.05*g, -.9*(1-g)-.12*g, -.1*(1-g)+1.*g), palm=(.25*(1-g)+.10*g, -.0-.99*g, -1*(1-g)), curl=(.35+.45*g, .35-.33*g, .35+.50*g, .35+.52*g, .35+.52*g), pole=(-.8, .35, -.6)))
    # ---------------------------------------------------------------- F: the tower
    def setup_F(s):
        s.forks = {}
        for k, sd in dict(omer='R', roni='R', maya='R', shaked='L').items(): f = fork(); b = steak(3, .017, .013, .012); b.parent = f; b.location = (0, -.098, .002); s.forks[k] = sd; s.A[k].hold(f, sd, (.055, .030, 0), np.array([[0, -1., 0, 0], [0, 0, 1, 0], [-1, 0, 0, 0], [0, 0, 0, 1.]]))
        s.sp = [tube([(0, 0, 0), (0, 0, .01)], .0007, M('E#ffd48a:90'), res=1) for _ in range(90)]; s.spl = spot('POINT', (0, 0, 0), (0, 0, 1), 6, (1, .80, .50), .02)
    def sparks(s, t):
        rs = np.random.RandomState(int(t*FPS)*7+1); T = [np.array(o.matrix_world@Vector((0, 0, .11))) for o in s.O['sparks']]
        for i, o in enumerate(s.sp):
            c = T[i % 3]; d = norm(rs.randn(3)+np.array([0, 0, .25])); a = rs.uniform(.004, .035); b = a+rs.uniform(.008, .034); S = o.data.splines[0].points; S[0].co = (*(c+d*a), 1); S[1].co = (*(c+d*b+np.array([0, 0, -.2*b*b*3])), 1)
        s.spl.location = T[0]+np.array([0, -.03, .03]); s.spl.data.energy = 5+3*rs.rand()
    def shot_F(s, t):
        k = 1-(1-min(1, t/2.1))**2.4; s.look(tuple(np.array((.20, -.10, 1.10))*(1-k)+np.array((.04, -1.42-.04*t, 1.45))*k), tuple(np.array((.0, .80, 1.03))*(1-k)+np.array((0, .72, 1.06))*k), 34-1*k, (0, .72, 1.05), 5.6, t=t); s.sparks(t); T = (0, .80, 1.04)
        for q, a in s.A.items():
            if q == 'yotam': continue
            kw = {}
            if q in s.forks: sx = 1 if s.forks[q] == 'L' else -1; kw['hand'+s.forks[q]] = dict(at=(sx*.17, -.36, .43), dir=(-sx*.55, -.45, .35), palm=(-sx*.55, .75, .1), curl=(.7, .72, .8, .85, .85), pole=(sx*.7, .2, -.75))
            a.pose(.0, (0, .42, 1.12) if q != 'itay' else (0, .9, 1.25), .8, (11, 0, 0), live=0, face=dict(eyeWide=.95, browInnerUp=.7, browOuterUp=.5, jawOpen=.22+.10*(a.seed % 3)), **kw)
        s.A['yotam'].pose(t, (.05, -1.2, 1.45), .5, (3, 0, 0), tilt=3, face=dict(mouthSmile=.85, eyeSquint=.30, browOuterUp=.25, cheekSquint=.4), handL=dict(at=(.30, -.34, .245)), handR=dict(at=(-.30, -.34, .245)))
    # ---------------------------------------------------------------- G: "what? we're splitting evenly."
    def setup_G(s):
        s.O['lob'].location = (0, 0, -9); K = [o for o in s.O['tower'].children if o != s.O['lob']][1:]; [setattr(o, 'location', (0, 0, -9)) for o in K[3:]]
        b = steak(31, .118, .082, .042, True); s.A['yotam'].hold(b, 'R', (.062, .034, 0), 'hand'); s.bone = b
        m = np.eye(4); s.A['yotam'].held[-1] = (b, 'R', (.060, .036, 0), np.array(Matrix.Rotation(R(90), 4, 'X')@Matrix.Rotation(R(90), 4, 'Z')@Matrix.Translation((.24, 0, -.022)))); s.setup_F_sparks()
    def setup_F_sparks(s): s.sp = [tube([(0, 0, 0), (0, 0, .01)], .0007, M('E#ffd48a:90'), res=1) for _ in range(90)]; s.spl = spot('POINT', (0, 0, 0), (0, 0, 1), 6, (1, .80, .50), .02)
    def shot_G(s, t):
        s.sparks(t); s.look(kf(t, [(0, (-.08, -.06, 1.30)), (2.4, (-.05, .08, 1.30))]), (-.02, 1.22, 1.215), 46, (0, 1.17, 1.33), 2.4, t=t); ch = math.sin(t*6.283*2.3); on = 1-ez((t-.70)/.15)+ez((t-1.95)/.2)
        f = mix(dict(jawOpen=.10*on*(1+ch), mouthPress=.25*on, jawLeft=.35*on*math.sin(t*6.283*1.15), cheekPuff=.12, browOuterUpLeft=.75*ez((t-.6)/.2), browOuterUpRight=.2, browDownRight=.25*ez((t-.6)/.2), eyeSquint=.22*ez((t-1.8)/.3), mouthSmileLeft=.45+.50*ez((t-1.85)/.3), mouthSmileRight=.30+.35*ez((t-1.85)/.3), mouthDimpleLeft=.5*ez((t-1.85)/.3)), talk(t, .74, (.95,), .22, .8), talk(t, 1.08, (.45, .75, .5, .8, .7, .9), .145, .8))
        sh = 7*ez((t-.7)/.25)*(1-ez((t-1.75)/.4)); s.A['yotam'].pose(t, kf(t, [(0, (-.3, .3, .9)), (.35, (-.3, .3, .9)), (.55, (-.12, -1., 1.36)), (2.4, (-.12, -1., 1.36))]), .62, (4, 0, 0), face=f, tilt=-4*ez((t-.7)/.3), puff=((1, .046+.006*ch*on), (-1, .018)), shrug=sh, handR=dict(at=(-.235, -.27, .40+.05*ez((t-.7)/.25)), dir=(.62, -.62, .10), palm=(.60, .72, .10), curl=(.75, .84, .84, .84, .84), pole=(-.8, .25, -.6)), handL=dict(at=np.array((.245, -.285, .25))*(1-sh/7)+np.array((.30, -.33, .47))*sh/7, dir=(.25, -.85, .25), palm=(.1, -.2, 1) if sh > .5 else (-.25, 0, -1), curl=.18))
    # ---------------------------------------------------------------- H: the phone turns over in front of the table, the table waits behind it for frame 0
    def setup_H(s):
        from phone import phone
        s.setup_A(); s.ph, s.tex, s.img = phone(); s.ph.rotation_mode = 'QUATERNION'; s.k = [bpy.data.objects.new('k%d' % i, bpy.data.lights.new('k%d' % i, 'AREA')) for i in range(3)]
        for o, sz, e, c in zip(s.k, (.5, .35, .5), (5., 7., 2.2), ((1, .84, .66), (1, .55, .28), (.55, .70, 1))): COL().objects.link(o); o.data.size = sz; o.data.energy = e; o.data.color = c; o.visible_camera = False
    def shot_H(s, t):
        T = DUR['H']; s.shot_A(t-T); s.flicker(t); cam = s.cam; bpy.context.view_layer.update(); L0 = cam.location.copy(); q = cam.rotation_euler.to_quaternion(); X, Y, Z = q@Vector((1, 0, 0)), q@Vector((0, 1, 0)), q@Vector((0, 0, 1)); d = .80; vh = d*36/33                # vh = height of the view at that distance
        out_ = 5.75
        #            time   height of phone / view, centre x, centre y (in view heights)
        K = [(0, (.50, 0, -.95)), (.95, (.80, 0, 0)), (1.35, (.80, 0, 0)), (2.0, (1.06, 0, -.17)), (2.75, (1.06, 0, -.17)), (3.35, (1.06, 0, .02)), (4.35, (1.06, 0, .02)), (4.85, (.66, 0, -.145)), (out_, (.67, 0, -.14)), (T, (.55, 0, -1.0))]
        h, x, y = kf(t, K, lambda k: 1-(1-k)**3 if t < .95 else (k**2.2 if t > out_ else ez(k))); yaw = -540*(1-out(t/1.25)) if t < 1.25 else (200*((t-out_)/(T-out_))**1.7 if t > out_ else 9*math.sin((t-1.25)*1.1)*(1 if 1 else 0)); pit = kf(t, [(0, 24), (1.1, 0), (out_, 0), (T, -26)]); rol = kf(t, [(0, -16), (1.1, 0), (out_, 0), (T, 14)])
        s.ph.scale = (h*vh,)*3; s.ph.location = L0-Z*d+X*(x*vh)+Y*(y*vh); s.ph.rotation_quaternion = q@Quaternion((0, 0, 1), R(rol))@Quaternion((1, 0, 0), R(pit))@Quaternion((0, 1, 0), R(yaw))
        i = int(round(24*ez((t-2.75)/.62))); s.tex.image = s.img[i]; s.ui = i
        for o, p in zip(s.k, ((-.55, .75, .55), (.75, .10, .10), (.1, -.6, .5))): o.location = L0-Z*d+X*p[0]+Y*p[1]+Z*p[2]; o.rotation_euler = (o.location-(L0-Z*d)).to_track_quat('Z', 'Y').to_euler()
        for o in s.k: o.data.energy = dict(k0=5., k1=7., k2=2.2)[o.name]*(1-ez((t-out_-.15)/.4))
        r = ez((t-out_-.05)/.55); cam.data.dof.focus_distance = d*(1-r)+(Vector((0, .75, 1.25))-L0).length*r; cam.data.dof.aperture_fstop = 5.6*r+(1-r)*3.2
def track(W=1080, H=1920):
    """screen corners per frame of H, so the real app pixels go in sharp afterwards: phone.json {frame: [ui image, facing, 4 corners]}"""
    import json; from bpy_extras.object_utils import world_to_camera_view as wc
    S = Show('H', W, H, 4); o = {}
    for i in range(round(DUR['H']*FPS)):
        S.frame(i); g = S.ph; M = g.matrix_world; a, b, z = g['sw']/2, g['sh']/2, g['sz']; P = [wc(S.sc, S.cam, M@Vector(p)) for p in ((-a, b, z), (a, b, z), (a, -b, z), (-a, -b, z))]; n = (M.to_3x3()@Vector((0, 0, 1))).normalized(); f = n.dot((S.cam.location-M@Vector((0, 0, z))).normalized()); o[i] = [S.ui, f, [(p.x*W, (1-p.y)*H) for p in P]]
    json.dump(dict(r=S.ph['sr']/S.ph['sw'], f=o), open('phone.json', 'w'))
if __name__ == '__main__':
    if sys.argv[1] == 'track': track(); sys.exit()
    O_, W, H, spp, shot, a, st = sys.argv[1], *map(int, sys.argv[2:5]), sys.argv[5], int(sys.argv[6]), int(sys.argv[7]); n = round(DUR[shot]*FPS); e = int(sys.argv[8]) if len(sys.argv) > 8 else n; S = Show(shot, W, H, spp); os.makedirs(O_, exist_ok=True)
    for i in range(a, min(e, n), st):
        p = '%s/%s_%03d.png' % (O_, shot, i)
        if os.path.exists(p): continue
        S.frame(i); C.render_png(S.sc, p, .15)
