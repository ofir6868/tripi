"""Talking shots of the dubbed cut. python3 dubshots.py CUT.json SHOT OUT W H SPP [all|i,i,..] [k/n]   (15 fps, mouth from the voice)
CUT.json (make_cut.py): {"shots": [{"name","kind","dur","lip": [[open,width]..], "ev": {..seconds..}}]}"""
import sys, os, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.environ.get('ORIG', os.path.join(HERE, '..', '..', 'src')))
from shots import *
import sets as _S
_tex = _S.tex
_S.tex = lambda name, size, fn: ('/tmp/a/%s.png' % name) if os.path.exists('/tmp/a/%s.png' % name) else _tex(name, size, fn)   # ready-made textures travel with the job (no Hebrew shaping needed there)
BASE = dict(her='s4', him='s3', queue='s10', end='e1')
def lipm(l, base, teeth=.32, amp=.17, wmin=.075, wmax=.20):      # l = (open 0..1, width 0..1)
    if l is None or l[0] <= .02: return dict(base)
    m = dict(base); m['open'] = max(.014, amp*l[0]); m['w'] = wmin+(wmax-wmin)*l[1]; m['teeth'] = teeth if l[1] > .3 else teeth*.4; return m
MON_END = (0., -3.9, 1.50)                       # a little lower than the first version: her mouth has to show
def wink(p, a):                                 # a 0..1 closes his camera-side eye
    sx, c, ball, (lu, ll), gl = p.eye[1]; lu.rotation_euler[0] += R(70*a); ll.rotation_euler[0] -= R(8*a); gl.hide_render = a > .5
    if not hasattr(p, 'wl'): rr = p.r*1.09*1.12; p.wl = tube('wl', [(rr*math.cos(q), -rr*math.sin(q), 0) for q in np.linspace(.25, math.pi-.25, 12)], .013, clay('#4a2a1c', .6, 0, 0, 0), lu)
    p.wl.hide_render = a < .5
def drops(t, n, seed=4, v0=.22, spread=.43, r0=.05):
    rn = random.Random(seed); L = []
    for i in range(n):
        x = rn.uniform(-spread, spread); z0 = rn.uniform(-.05, .44); v = rn.uniform(.6, 1.4)*v0; ph = rn.random(); q = (t*v/.5+ph) % 1; z = z0-q*.5
        if abs(x) < .34 and -.04 < z < .26: x = math.copysign(.37+.05*rn.random(), x)
        if abs(x) < .24 and z < -.08: x = math.copysign(.27+.08*rn.random(), x)
        L.append((x, max(-.44, z), r0*rn.uniform(.6, 1.05)*min(1, q*6+.3)))
    return L
class Dub(Scene):
    def __init__(s, S, w, h, spp):
        super().__init__(BASE[S['kind']], w, h, spp); s.S = S; s.k = S['name']; s.base = BASE[S['kind']]
        if S['kind'] == 'her' and s.k != 'h4': s.ck.arm(-1, (-.09, -.52, 1.15), (-.46, -.22, .98), -80)
    def lip(s, i): L = s.S.get('lip') or []; return L[i] if 0 <= i < len(L) else None
    def her(s, t, i, d, hz, side=-16, yaw=22, brow2=None, **k):
        c = s.ck; m = lipm(s.lip(i), dict(w=.095, curve=-.012), .25, .15, .06, .125); q = STARE(yaw=yaw, gaze=(-2, 0), mouth=m, **k)
        if brow2 is not None: q['brow2'] = brow2
        c.pose(**q); a = R(side); look(s.cam, (CX+d*math.sin(a), CY-d*math.cos(a), hz+.03), (CX, CY-.2, hz), 62, (CX-.12, CY-.42, 2.1), 2.6)
    def him(s, t, i, d, hz, base, teeth=.32, amp=.17, wk=0, L=(), wmax=.20, **k):
        h = s.he; h.pose(mouth=lipm(s.lip(i), base, teeth, amp, .09, wmax), **k); h.sweat(list(L)); a = R(10)
        if wk or hasattr(h, 'wl'): wink(h, wk)
        look(s.cam, (HX+d*math.sin(a)*1.6, HY-d*math.cos(a), hz+.02), (HX+.06, HY-.2, hz), 62, (HX+.15, HY-.42, 2.1), 2.6)
        o = LIGHTS['spot'][2]; o.location = (HX+.35, HY-3.0, 4.9); o.rotation_euler = (Vector((HX, HY-.1, 1.7))-o.location).to_track_quat('-Z', 'Y').to_euler()
    def set(s, t, i):
        k = s.k; E = s.S.get('ev', {}); D = s.S['dur']; tr = (math.sin(i*2.1)*.5+math.sin(i*5.3)*.5); l = s.lip(i) or (0, .5); boil(i//2)
        if s.S['kind'] in ('her', 'him') and s.q: s.idleq(t)
        if k == 'h1':                            # frame 0: her face fills the screen, already talking to YOU, and leans in
            mood(1); u = 1-(1-min(1, t/.5))**3; s.her(t, i, 2.72-.42*u, 1.92, lid=13, brow=-.03+.012*l[0], pitch=-3+5*u, dz=.012*l[0])
        if k == 'h2':                            # "mm-hm": one brow goes up
            mood(.9); u = ov(t, .06, .3); s.her(t, i, 2.35, 1.91, lid=14, brow=-.035, brow2=-.035+.085*u, roll=-4*u)
        if k == 'h3':                            # "nu": a tiny chin lift
            mood(.62); u = math.sin(min(1, t/.4)*math.pi); s.her(t, i, 2.15, 1.92, lid=12, brow=-.035+.03*u, pitch=-7*u)
        if k == 'h4':                            # silence, eyes only
            mood(.34); s.her(t, i, 1.72-.10*rm(t, 0, D), 2.16, lid=11, brow=-.04)
        if k == 'h5':
            mood(1); b = E.get('blink', .25); bl = b <= t < b+.14; sg = rm(t, E.get('sigh', 0), E.get('sigh', 0)+.3)*(1-rm(t, E.get('sigh', 0)+.4, E.get('sigh', 0)+.7))
            s.her(t, i, 2.95-.35*rm(t, 0, D), 1.90, lid=-42 if bl else 13, brow=-.035+.02*l[0], dz=.02*sg, pitch=-2*sg+1.5*l[0])
        if k == 'm1':                            # too fast, too charming
            nod = math.sin(t*15)*(.0 if t > .75 else 1); w = E.get('wink', .85); wk = rm(t, w, w+.07)*(1-rm(t, w+.24, w+.33))
            mood(1); s.him(t, i, 3.15, 1.90, dict(w=.205, curve=.075), .5, .15, wk, yaw=-8+4*nod, pitch=2*nod, roll=-5+3*math.sin(t*6), gaze=(4, 0), lid=40, lidlow=-42, brow=.035+.03*l[0], browtilt=-4, dz=.02*l[0])
        if k == 'm2':                            # falls apart
            u = rm(t, 0, .22); z = E.get('conf', .7); v = rm(t, z-.1, z+.12); g = (-26, 0) if .10 < t < .28 else (28, 0) if .28 <= t < .46 else (5, 0); mood(1-.3*v)
            s.him(t, i, 3.15-.46*ov(t, z-.1, .4, 1.4), 1.86, dict(w=.15, curve=.004, wob=.007, wph=i), .4, .22, 0, drops(t+.35, 2+int(5*rm(t, 0, 1.2)), 7, .3), yaw=-9+5*math.sin(t*13)*u, roll=4*math.sin(t*9)*u, gaze=g, lid=48+12*u, lidlow=-50, brow=.055+.03*l[0], browtilt=-16, flush=.2+.25*v, dz=.025*l[0], shake=(.005*tr*v, 0))
        if k == 'm3':                            # whisper: he leans into the lens, eyes check the room
            u = ov(t, 0, .3, 1.2); g = (-30, -2) if t < .28 else (28, -2) if t < .52 else (5, 2); mood(.42)
            s.him(t, i, 2.80-.40*u, 1.80, dict(w=.10, curve=-.022, wob=.006, wph=i), .5, .10, 0, drops(t+.8, 11, 11, .22), wmax=.15, yaw=-10, pitch=7*u, gaze=g, lid=58, lidlow=-58, brow=.075, browtilt=-24, flush=.5, dz=-.05*u, shake=(.005*tr, 0))
        if k == 'm4':                            # the shout
            z = E.get('conf', .15); v = ov(t, z, .22, 1.6); mood(.30-.25*rm(t, 0, .2), 1000*rm(t, 0, .15)); a = rm(t, z-.05, z+.1)
            s.him(t, i, 2.85-.22*v, 1.82, dict(w=.17, curve=-.045, wob=.013*(l[0] < .15), wph=i*2.3), .28, .34, 0, drops(t, 20, 4, .55), wmax=.23, yaw=-9+3*math.sin(t*21)*a, pitch=-10*v*min(1, l[0]+.3), gaze=(3, 3), lid=70, lidlow=-66, brow=.09, browtilt=-31, flush=.85, squash=-.06*l[0], shake=(.014*tr, .006*math.sin(i*3.7)))
        if s.S['kind'] == 'queue': s.queue(t, i, l, E)
        if s.S['kind'] == 'end': s.finish(t, i, l, E)
    def queue(s, t, i, l, E):                    # crane up over the line: everybody took one. the granny mutters
        h, c = s.he, s.ck; mood(1); q = sm((t+.12)/.85); A = (HX+.75, -4.2, 2.02), (HX+.02, -.2, 1.98); B = (HX+.15, -8.3, 10.6), (HX+.02, 4.15, .7)
        look(s.cam, [a+(b-a)*q for a, b in zip(A[0], B[0])], [a+(b-a)*q for a, b in zip(A[1], B[1])], 62-9*q+5*rm(t, .75, s.S['dur']), None, 2.4+13*q)
        if q > .5: s.cam.data.dof.focus_distance = (Vector((HX, 2.6, 1.5))-s.cam.location).length
        h.pose(yaw=-14, gaze=(4, 0) if t < E['up'] else (0, -6), lid=58, lidlow=-56, brow=.055, browtilt=-20, mouth=dict(w=.11, curve=-.03), flush=.3*(1-q)); h.sweat([(-.31, -.05, .045), (.40, -.12, .04), (.27, -.2, .05)]); c.pose(**STARE(yaw=5))
        for n, p in enumerate(s.q):
            a = E['up']+n*.13; u = ov(t, a, .42, 1.6); guilty = t > a-.1; zt = .42+((1.62 if n < 2 else 1.74)-.42)*u; Y = -.80+.12*u; p.arm(-1, (-.41, Y, zt+.03), (-.62, -.25, .92+.1*u)); p.arm(1, (.41, Y, zt+.03), (.62, -.25, .92+.1*u)); p.tw.set((0, Y-.03, zt), 0., n*1.3, .27/p.scale); p.tw.o.hide_render = u < .02
            side = [1, -1][n % 2]; m = dict(w=.09, curve=-.008) if not guilty else dict(w=.13, curve=-.018)
            if n == 1: m = lipm(s.lip(i), m, .3, .20, .09, .17)
            if n == 0: L2 = s.S.get('lip2') or []; m = lipm(L2[i] if i < len(L2) else None, m, .3, .18, .09, .17)
            p.pose(lean=9*(1-u), yaw=6*side, pitch=8*(1-u), gaze=(20*side*(1 if t < a+.6 else -1), 2) if guilty else (14, -8), lid=52 if guilty else 40, lidlow=-52, brow=.05 if guilty else .02, browtilt=-16 if guilty else 0, mouth=m, dz=.03*math.sin(min(1, max(0, (t-a)/.5))*math.pi))
    def finish(s, t, i, l, E):                   # she turns the monitor to us and says the line herself
        c = s.ck; f = E.get('swing', .55); u = ov(t, f, .5, 1.5); dim = rm(t, f+.03, f+.6); mood(1-.965*dim, 520*dim); LIGHTS['fill'][0].energy = 40; b = E.get('blink', 9); bl = b <= t < b+.14
        c.pose(**STARE(yaw=-10*(1-rm(t, .0, .2)), gaze=(-4*(1-rm(t, 0, .2)), 2*dim), lid=-42 if bl else 12, pitch=2*dim+1.5*l[0], brow=-.035+.02*l[0], mouth=lipm(s.lip(i), dict(w=.095, curve=-.012+.022*rm(t, E.get('smile', 9), E.get('smile', 9)+.3)), .25, .16, .06, .125)))
        p = [a+(b_-a)*u for a, b_ in zip(MON[0], MON_END)]; s.mon.location = p; s.mon.rotation_euler = (R(-6*u), 0, R(152*(1-u))); e = Vector((.62, -.62, 1.13)); q = Vector(p)+Vector((0, .15, -.1)); s.armt.data.splines[0].points[0].co = (*e, 1); set_tube(s.armt, [e, e+Vector((0, 0, .16)), e.lerp(q, .45)+Vector((.22, 0, .02)), q])
        gr = 1-rm(t, f+.18, f+.48); hx = p[0]-.34-.25*(1-gr); c.arm(-1, (hx*gr+.10*(1-gr), (-.60)*gr-.52*(1-gr), 1.34*gr+1.15*(1-gr)), (-.46, -.22, .98), -80)
        z = rm(t, f-.1, f+.62); th = R(-22); D = 7.0+(CD-7.0)*z; O = Vector((CX, CY, 0)); ax = Vector((math.sin(th), -math.cos(th), 0)); look(s.cam, O+ax*D+Vector((0, 0, 2.15+(CZ-2.15)*z)), O+ax*(.3+1.0*z)+Vector((0, 0, 2.0+(TZ-2.0)*z)), 62-6*z, O+ax*(.4+1.4*z)+Vector((0, 0, 1.9)), 2.4+5*z)
        o = LIGHTS['spot'][2]; o.location = O+ax*3.4+Vector((0, 0, 5.2)); o.rotation_euler = (O+Vector((0, 0, 1.9))-o.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update(); from bpy_extras.object_utils import world_to_camera_view as wc
        s.quad = [[(v := wc(s.sc, s.cam, s.scr.matrix_world @ Vector(p_))).x, 1-v.y] for p_ in ((-MW/2, MH/2, 0), (MW/2, MH/2, 0), (MW/2, -MH/2, 0), (-MW/2, -MH/2, 0))]
if __name__ == '__main__':
    cut, shot, out, w, h, spp = sys.argv[1], sys.argv[2], sys.argv[3], *map(int, sys.argv[4:7]); what = sys.argv[7] if len(sys.argv) > 7 else 'all'
    S = next(x for x in json.load(open(cut))['shots'] if x['name'] == shot); os.makedirs(out, exist_ok=True); X = Dub(S, w, h, spp); n = math.ceil(S['dur']*15-1e-6)
    fr = list(range(n)) if what == 'all' else [int(x) for x in what.split(',')]
    if len(sys.argv) > 8: a, b = map(int, sys.argv[8].split('/')); fr = fr[a::b]
    if os.environ.get('DEV', 'CPU') == 'GPU':
        pr = bpy.context.preferences.addons['cycles'].preferences
        for ty in ('OPTIX', 'CUDA'):
            try: pr.compute_device_type = ty; pr.get_devices(); on = [d for d in pr.devices if d.type == ty]
            except TypeError: continue
            if on:
                for d in pr.devices: d.use = d.type == ty
                X.sc.cycles.device = 'GPU'; break
    for i in fr:
        p = f'{out}/{shot}_{i:03d}.png'
        if os.path.exists(p): continue
        X.set(i/15, i); C.render_png(X.sc, p+'.tmp.png'); os.replace(p+'.tmp.png', p)
        if hasattr(X, 'quad'): json.dump(X.quad, open(p.replace('.png', '.json'), 'w'))
