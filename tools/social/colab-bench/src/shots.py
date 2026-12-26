"""python3 shots.py SHOT OUTDIR W H SPP [t,t,..| all] ; unique poses at 15 fps (animation on twos)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sets import *
import time
T = dict(s1=2.4, s2=1.3, s3=4.8, s4=1.3, s5=2.2, s6=.9, s7=2.3, s9=2.3, s10=4.4, s11=1.9, e1=5.2)
sm = lambda q: max(0., min(1., q))**2*(3-2*max(0., min(1., q)))
rm = lambda t, a, b: sm((t-a)/max(1e-6, b-a))
def ov(t, a, d=.35, k=2.2):                      # overshoot 0->1
    q = max(0., min(1., (t-a)/d)); return 1-(1-q)**3*math.cos(q*math.pi*k*.5) if q > 0 else 0.
def flap(t, a, b, sy):                           # syllable-timed mouth
    if not a <= t < b: return 0.
    q = (t-a)/(b-a)*sy; return .35+.65*abs(math.sin(math.pi*q)) if (q % 1) < .8 else .15
SMILE = dict(w=.18, curve=.055, open=0.)
HX, HY, CX, CY = -.72, 0., .82, -.05
def STARE(**k): d = dict(yaw=0, lid=11, lidlow=-40, brow=-.035, browbend=.012, browtilt=2, mouth=dict(w=.095, curve=-.012), gaze=(0, 0)); d.update(k); return d
MW, MH = 1.25, .86
MY, MZ, CD, CZ, TZ = [float(v) for v in os.environ.get('E1', '-3.9,1.665,8.4,2.75,1.95').split(',')]
MON = (.86, -.70, 1.58), (0., MY, MZ)          # monitor on the desk (its back to us) -> pushed toward the camera
class Scene:
    def __init__(s, shot, w, h, spp):
        s.sc = init(w, h, spp); terminal(s.sc, shot not in ('s10', 'e1'), shot != 'e1'); s.cam = C.add_camera(s.sc, (0, -6, 2), (90, 0, 0)); s.shot = shot
        s.ck = checker((CX, CY, 0), -38) if shot in ('s1', 's2', 's4', 's6', 's9', 's11', 's10', 'e1') else None
        s.he = hero((HX, HY, 0), 36) if shot in ('s1', 's3', 's5', 's7', 's10', 's11') else None
        if s.ck and shot in ('s1', 's11', 's9', 's2', 's4', 's6', 's10'):
            s.ck.arm(-1, (-.09, -.52, 1.15), (-.46, -.22, .98), -80); s.ck.arm(1, (.30, -.50, 1.15), (.52, -.12, .98), -80)
            pass
        s.hc = None
        if shot == 'e1':                         # her desk seen from the front, an x-ray monitor on a swing arm
            f = s.F = empty('F', (CX, CY, 0)); f.rotation_euler = (0, 0, R(-22)); s.ck.root.rotation_euler = (0, 0, R(-22)); g = clay('#3a4150', .45, .1, .3, 0); dk = clay('#171b24', .4, .06, .3, 0)
            m = s.mon = empty('mon', (0, 0, 0), f); box('bez', (MW+.10, .09, MH+.10), (0, 0, 0), g, m, .04); box('hump', (MW*.62, .16, MH*.6), (0, .10, 0), g, m, .07)
            for k in range(5): box('vent', (MW*.4, .02, .022), (0, .185, -.12+k*.06), dk, m, .008)
            s.scr = quad('scr', MW, MH, (0, -.052, 0), clay('#0c0e1c', .25, 0, .4, 0, emit=.6), (90, 0, 0), m)
            s.armt = tube('arm', [(0, 0, 0)]*4, .045, g, f); cyl('abase', .13, .05, (.62, -.62, 1.11), g, f)
        if s.he:
            s.hc = suitcase((HX-.42, HY-.72, 0), '#f2b632', 10); s.he.arm(-1, (-.72, -.30, 1.22), (-.78, .0, 1.05), -70); s.he.arm(1, (.52, -.12, .74), (.66, .03, 1.0))
        s.q = []
        Q = [('student', -1.95, 1.9, 16, {}), ('granny', .3, 3.3, 0, {}), ('suit', -1.6, 5.1, 12, {}), ('lady', .55, 6.8, 0, {}), ('student', -2.1, 8.5, 8, dict(skin='#e0ae88', shirt='#d65a4a', hair='#7a4a28')), ('suit', .1, 10.2, 0, dict(shirt='#7a5a3a', hair='#23201f'))]
        if shot in ('s1', 's3', 's5', 's7', 's10', 's11'):
            for i, (k, x, y, yaw, o) in enumerate(Q[:6 if shot == 's10' else 5]):
                if shot == 's11': x, y = ([(HX, HY)]+[(a[1], a[2]) for a in Q])[i]
                p = extra(k, (x, y, 0), 36 if (shot == 's11' and i == 0) else yaw, o); p.tw = None; s.q.append(p)
                if shot == 's10':
                    p.case = opencase((x+.02, y-.98, 0), ['#3f8f7a', '#b05f8a', '#3a4a6a', '#e9e2d2', '#c94f3d', '#5a6b3a'][i], 0); p.tw = Towel(p.root, .86, 1.15)
                elif not (shot == 's11' and i == 0): suitcase((x+.5, y-.35, 0), ['#3f8f7a', '#b05f8a', '#3a4a6a', '#e9e2d2', '#c94f3d'][i], 10); p.arm(-1, (-.5, -.1, .72)); p.arm(1, (.5, -.1, .72))
            if shot == 's11':
                p = s.q[0]; p.case = suitcase((0, 0, 0), '#3f8f7a', 10, True); p.arm(-1, (-.70, -.30, 1.18), (-.74, .0, 1.02), -70); p.arm(1, (.48, -.12, .74), (.62, .03, 1.0))
        s.sc.frame_set(1)
    def idleq(s, t):
        for i, p in enumerate(s.q):
            if s.shot == 's11' and i == 0: continue
            p.pose(yaw=8*math.sin(i*2.1), lid=35, gaze=(6*math.sin(i*3+int(t*1.2+i*.4)), 0), mouth=dict(w=.1, curve=-.01), roll=3*math.sin(i))
    def two(s, push=0.):
        look(s.cam, (.0, -8.3+push, 2.1), (.0, 0, 2.0), 59, (0, -.35, 2.05), 2.2)
    def set(s, t, step):
        boil(step//2); k = s.shot; h, c = s.he, s.ck; tr = (math.sin(step*2.1)*.5+math.sin(step*5.3)*.5)
        if s.q: s.idleq(t)
        if k == 's1':
            mood(1); s.two(.0)
            c.pose(**STARE(yaw=-4, pitch=0, gaze=(-10, 0), mouth=dict(w=.095, curve=-.012, open=.10*flap(t, 0., .85, 5))))
            m = dict(SMILE)
            fl = flap(t, 1.35, 1.7, 1); 
            if fl: m.update(open=.13*fl, w=.15, teeth=.3)
            elif t > 1.7: m.update(w=.2, curve=.075)
            nod = math.sin(max(0, min(1, (t-1.3)/.5))*math.pi)
            h.pose(yaw=4, pitch=9*nod, gaze=(8, 0), lid=44, lidlow=-44, brow=.03+.05*nod, browtilt=-6, mouth=m, dz=-.02*nod)
        if k in ('s2', 's4', 's6', 's9'):
            mood({'s2': 1, 's4': .62, 's6': .30, 's9': 1}[k])
            op = flap(t, .55, 1.85, 10) if k == 's9' else 0.
            c.pose(**STARE(yaw=22, gaze=(-2, 0), mouth=dict(w=.095, curve=-.012, open=.095*op), brow=-.035+(.0 if k != 's9' else .035*rm(t, .3, .5)), lid=11 if k != 's9' else 14))
            d = {'s2': 4.4, 's4': 3.4, 's6': 1.95, 's9': 4.2}[k]; hz = {'s6': 2.13, 's9': 1.93}.get(k, 1.98)
            a = R(-16); look(s.cam, (CX+d*math.sin(a), CY-d*math.cos(a), hz+.02), (CX+(.0), CY-.2, hz), 62, (CX-.12, CY-.42, 2.1), 2.4)
        if k in ('s3', 's5', 's7'):
            L = []; g = (4, 0); lid = 44; low = -46; br = .03; bt = -6; m = dict(SMILE); fl = 0; yaw = -10; pit = 0; dz = 0; roll = 0; sh = (0, 0); sq = 0
            if k == 's3':
                mood(1-.25*rm(t, 1.5, 3)); tw = rm(t, .8, 1.1)
                if .95 < t < 1.3: g = (-26, 0)
                elif 1.3 <= t < 1.6: g = (28, 0)
                br += .05*tw; bt -= 8*tw; lid += 8*tw; m = dict(w=.18-.05*tw, curve=.055-.045*tw, wob=.006*tw, wph=step)
                q = (t-1.65)/1.15
                if q > 0:                                                  # the drop; his eyes follow it
                    zz = .40-.62*min(1, max(0, q-.12))**1.3; r = .052*min(1, q*7); L.append((.27+.03*math.sin(q*4), zz, r))
                    if q < 1: g = (22, 18-52*max(0, q-.05)); pit = 0
                fl = .25*rm(t, 1.6, 3)
                gu = math.sin(max(0, min(1, (t-2.78)/.3))*math.pi); dz = -.045*gu; m['w'] -= .05*gu
                if t >= 3.05:
                    o = flap(t, 3.05, 4.45, 14); g = (4, 0) if t > 3.3 else (-18, -6); m = dict(w=.17, curve=.03, open=.16*o, teeth=.35) if o else dict(w=.19, curve=.03, wob=.005, wph=step); br = .11; bt = -20; roll = 5*rm(t, 3.05, 3.3); yaw = -10+4*math.sin(t*9)*(t < 4.45); lid = 50
                d = 4.3-.35*rm(t, 0, 4.8); hz = 1.98
            if k == 's5':
                mood(.62-.2*rm(t, 0, 1)); fl = .45; br = .10; bt = -20; lid = 56; low = -56; m = dict(w=.14, curve=-.01, wob=.01, wph=step*1.7); sh = (.006*tr, 0)
                L = [(x+.012*math.sin(z0*9), z0-(v*t) % 1.0*.55, r) for x, z0, v, r in [(-.30, .36, .16, .045), (.31, .34, .30, .05), (-.10, .40, .22, .036), (.12, .30, .12, .034), (.42, .1, .2, .04), (-.42, .12, .27, .038)]]
                if t > .35 and t < .75: g = (-24, -4)
                if t >= .95:
                    o = flap(t, .95, 1.5, 4); m = dict(w=.15, curve=-.03, open=.17*o, teeth=.3) if o else dict(w=.15, curve=-.045, wob=.008, wph=step); sq = .05*math.sin(max(0, min(1, (t-.95)/.25))*math.pi); br = .13; bt = -26
                d = 3.45; hz = 2.0
            if k == 's7':
                sh = (.014*tr*(t < .95), .006*math.sin(step*3.7)); mood(.42-.37*rm(t, 0, .35), 1000*rm(t, .0, .25)); fl = .8; br = .12; bt = -30; lid = 66; low = -64; m = dict(w=.17, curve=-.02, open=.10, teeth=1, wob=.01, wph=step*2.3, gap=True)
                rn = random.Random(4)
                for i in range(20):
                    x = rn.uniform(-.43, .43); z0 = rn.uniform(-.1, .44); v = rn.uniform(.25, .6); z = z0-((v*t+rn.random()*.3) % .5)
                    if abs(x) < .33 and -.02 < z < .24: x = math.copysign(.36+.05*rn.random(), x)
                    if abs(x) < .12 and z < .1: x = math.copysign(.2, x)
                    L.append((x, max(-.46, z), rn.uniform(.026, .05)))
                if t >= .95:
                    o = flap(t, .95, 1.6, 6); br = .15; lid = 72
                    m = dict(w=.21, curve=-.04, open=.30*max(.25, o), teeth=.28) if o else dict(w=.17, curve=-.06, wob=.012, wph=step)
                    pit = -9*math.sin(max(0, min(1, (t-.95)/.7))*math.pi); sq = -.05*math.sin(max(0, min(1, (t-.95)/.3))*math.pi)
                    if t > 1.65: lid = 52; br = .06; dz = -.03; g = (0, -8)
                d = 3.05-.25*rm(t, 0, 1); hz = 1.93; 
            h.pose(yaw=yaw, pitch=pit, roll=roll, gaze=g, lid=lid, lidlow=low, brow=br*.6, browtilt=bt, mouth=m, flush=fl, dz=dz, squash=sq, shake=sh); h.sweat(L)
            a = R(10); look(s.cam, (HX+d*math.sin(a)*1.6, HY-d*math.cos(a), hz+.02), (HX+(.13 if k == 's7' else .04), HY-.2, hz), 62, (HX+.15, HY-.42, 2.1), 2.4)
            o = LIGHTS['spot'][2]; o.location = (HX+.35, HY-3.0, 4.9); o.rotation_euler = (Vector((HX, HY-.1, 1.7))-o.location).to_track_quat('-Z', 'Y').to_euler()
        if k == 's10':
            mood(1); q = sm((t-.75)/1.25)
            A = (HX+.75, -4.2, 2.02), (HX+.02, -.2, 1.98); B = (HX+.15, -8.3, 10.6), (HX+.02, 4.15, .7)
            look(s.cam, [a+(b-a)*q for a, b in zip(A[0], B[0])], [a+(b-a)*q for a, b in zip(A[1], B[1])], 62+(-9)*q, None, 2.4+13*q)
            if q > .5: s.cam.data.dof.focus_distance = (Vector((HX, 2.6, 1.5))-s.cam.location).length
            L = [(.27, .1-.3*min(1, t/.6), .05), (-.31, -.05, .045), (.40, -.12, .04)] if t < .75 else [(-.31, -.05, .045), (.40, -.12, .04), (.27, -.2, .05)]
            bl = .34 < t < .47
            turn = rm(t, 3.35, 3.65)
            h.pose(yaw=-14+10*0, gaze=(4, 0) if t < 2.6 else (0, -6), lid=-40 if bl else 58, lidlow=-56, brow=.10, browtilt=-20, mouth=dict(w=.11, curve=-.03), flush=.3*(1-q)); h.sweat(L)
            c.pose(**STARE(yaw=5))
            for i, p in enumerate(s.q):
                a = 1.55+i*.24; u = ov(t, a, .5, 1.6); guilty = t > a-.1; sc_ = p.scale; zt = .42+((1.62 if i < 2 else 1.74)-.42)*u; Y = -.80+.12*u
                p.arm(-1, (-.41, Y, zt+.03), (-.62, -.25, .92+.1*u)); p.arm(1, (.41, Y, zt+.03), (.62, -.25, .92+.1*u)); p.tw.set((0, Y-.03, zt), 0., i*1.3, .27/sc_); p.tw.o.hide_render = u < .02
                side = [1, -1][i % 2]; gz = (20*side*(1 if t < a+.9 else -1), 2) if t < 3.35 else (18, -4)
                p.pose(lean=9*(1-u), yaw=(6*side), pitch=(8*(1-u)), gaze=gz if guilty else (14, -8), lid=52 if guilty else 40, lidlow=-52, brow=.05 if guilty else .02, browtilt=-16 if guilty else 0, mouth=dict(w=.09, curve=-.008) if not guilty else dict(w=.13, curve=-.018), dz=.03*math.sin(min(1, max(0, (t-a)/.5))*math.pi))
        if k == 'e1':
            u = ov(t, 1.12, .5, 1.5); dim = rm(t, 1.15, 1.75); mood(1-.965*dim, 520*dim); LIGHTS['fill'][0].energy = 40
            tr = rm(t, .33, .55); bl = 4.02 <= t < 4.2; hb = 3.95 <= t < 4.02 or 4.2 <= t < 4.27
            c.pose(**STARE(yaw=-38*(1-tr), gaze=(-12*(1-tr), 2*dim), lid=-42 if bl else (-10 if hb else 11), pitch=2*dim))
            p = [a+(b-a)*u for a, b in zip(*MON)]; s.mon.location = p; s.mon.rotation_euler = (R(-6*u), 0, R(152*(1-u)))
            e = Vector((.62, -.62, 1.13)); q = Vector(p)+Vector((0, .15, -.1)); s.armt.data.splines[0].points[0].co = (*e, 1); set_tube(s.armt, [e, e+Vector((0, 0, .16)), e.lerp(q, .45)+Vector((.22, 0, .02)), q])
            gr = 1-rm(t, 1.3, 1.6); hx = p[0]-.34-.25*(1-gr); c.arm(-1, (hx*gr+.10*(1-gr), (-.60)*gr-.52*(1-gr), 1.34*gr+1.15*(1-gr)), (-.46, -.22, .98), -80)
            z = rm(t, 1.0, 1.75); th = R(-22); D = 7.0+(CD-7.0)*z; O = Vector((CX, CY, 0)); ax = Vector((math.sin(th), -math.cos(th), 0)); look(s.cam, O+ax*D+Vector((0, 0, 2.15+(CZ-2.15)*z)), O+ax*(.3+1.0*z)+Vector((0, 0, 2.0+(TZ-2.0)*z)), 62-6*z, O+ax*(.4+1.4*z)+Vector((0, 0, 1.9)), 2.4+5*z)
            o = LIGHTS['spot'][2]; o.location = O+ax*3.4+Vector((0, 0, 5.2)); o.rotation_euler = (O+Vector((0, 0, 1.9))-o.location).to_track_quat('-Z', 'Y').to_euler()
            bpy.context.view_layer.update(); from bpy_extras.object_utils import world_to_camera_view as wc
            s.dbg = [round((1-wc(s.sc, s.cam, c.head.matrix_world @ Vector(p_)).y)*1920) for p_ in ((0, .3, .78), (0, -.4, .1), (0, -.45, -.27), (0, -.4, -.55))]
            s.quad = [[(v := wc(s.sc, s.cam, s.scr.matrix_world @ Vector(p_))).x, 1-v.y] for p_ in ((-MW/2, MH/2, 0), (MW/2, MH/2, 0), (MW/2, -MH/2, 0), (-MW/2, -MH/2, 0))]
        if k == 's11':
            mood(1); s.two(0); n = s.q[0]
            u = rm(t, 0., .75); wob = abs(math.sin(t*11))*(1-u)*(t > 0); h.root.location = (HX-2.4*u, HY-.35*u, .06*abs(math.sin(t*12))*(u < 1)); h.root.rotation_euler = (0, R(4*math.sin(t*12)), R(36-100*rm(t, 0, .3))); s.hc.location = (HX-.42-2.4*u, HY-.4*rm(t, 0, .3)-.72, 0)
            h.pose(yaw=-6, pitch=10, gaze=(0, -12), lid=26, brow=.05, browtilt=-18, mouth=dict(w=.12, curve=-.03), flush=.25); h.root.hide_render = u >= 1
            v = rm(t, .35, 1.05); st = abs(math.sin((t-.35)*11))*(0 < v < 1); n.root.location = (HX-.5*(1-v), HY+1.7*(1-v), .06*st); n.root.rotation_euler = (0, R(4*math.sin((t-.35)*11)*(0 < v < 1)), R(36)); n.case.location = (n.root.location[0]-.42, n.root.location[1]-.74, 0)
            sw = rm(t, 1.5, 1.7)
            n.pose(yaw=4, gaze=(8, 0) if v > .8 else (4, -4), lid=44+8*sw, lidlow=-46, brow=.03+.05*sw, browtilt=-6-10*sw, mouth=dict(w=.17, curve=.05))
            c.pose(**STARE(yaw=-4, gaze=(-10, 0) if t > .3 else (-14, -3), mouth=dict(w=.095, curve=-.012, open=.10*flap(t, 1.15, 1.9, 5))))
if __name__ == '__main__':
    shot, out, w, h, spp, what = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6]
    os.makedirs(out, exist_ok=True); S = Scene(shot, w, h, spp); n = round(T[shot]*15)
    fr = range(n) if what == 'all' else range(*[int(x) if x else None for x in what[1:].split(':')]) if what[0] == ':' and 0 else [round(float(x)*15) for x in what.split(',')] if what != 'all' else []
    if len(sys.argv) > 7: a, b = map(int, sys.argv[7].split('/')); fr = [i for i in fr if i % b == a]
    for i in fr:
        p = f'{out}/{shot}_{i:03d}.png'
        if os.path.exists(p): continue
        S.set(i/15, i); C.render_png(S.sc, p)
        if shot == 'e1': import json; json.dump(S.quad, open(p.replace('.png', '.json'), 'w'))
