"""Planted footsteps. Feet live in the world, the body is carried over them, so nothing can skate."""
import math, numpy as np
from cast import *
def rz(d): c, s = math.cos(math.radians(d)), math.sin(math.radians(d)); return np.array(((c, -s), (s, c)))
class Steps:
    """h person; start/end (x, y, yaw) of the root; legs0/legs1 = stance() legs at both ends; plan [(side, lift time, land time, along 0..1 or None = final place, side offset)]."""
    def __init__(s, h, start, end, legs0, legs1, plan, move, z, high=.085, yaw=None):
        s.h, s.A, s.B, s.z, s.move, s.high = h, np.array(start, float), np.array(end, float), z, move, high; s.f0 = fz(h, 1); s.yawt = yaw or move; s.k = {}
        a = h.J[h.B['foot_l']][0]; dr = s.B[:2]-s.A[:2]; hd = math.degrees(math.atan2(dr[0], -dr[1])) if np.linalg.norm(dr) > .3 else None
        for sd, key, x in (('l', 'fl', 1), ('r', 'fr', -1)):
            w = lambda P, L: (tuple(P[:2]+rz(P[2])@np.array(L[key][0][:2])), P[2]+14*x); K = [(-9, -9)+w(s.A, legs0)+(0.,)]
            for q in plan:
                if q[0] != sd: continue
                if q[3] is None: K.append((q[1], q[2])+w(s.B, legs1)+(1.,))
                else: c = s.A[:2]+dr*q[3]; yw = hd if hd is not None else s.A[2]+(s.B[2]-s.A[2])*q[3]; K.append((q[1], q[2], tuple(c+rz(yw)@np.array((x*a*.62, 0.))), yw+7*x, q[3]))
            s.k[sd] = K
    def foot(s, sd, t):
        """ankle world xy, height, yaw, pitch (toes up positive)."""
        K = s.k[sd]; i = max(j for j, q in enumerate(K) if t >= q[0] or j == 0); a = K[i]; b = K[i-1] if i else a; p = (t-a[0])/(a[1]-a[0]) if i else 2; big = min(1, math.dist(a[2], b[2])/.5) if i else 0; fwd = lambda yw: rz(yw)@np.array((0., -1.))
        off_ = 26*big
        if p < 1:                                                  # swing: heel already up, toes clear, heel lands first
            e = p*p*(3-2*p); e = .5*e+.5*p if p < .5 else .5*e+.5*p; xy = np.array(b[2])*(1-e)+np.array(a[2])*e; yw = b[3]+(a[3]-b[3])*e; pt = -off_*(1-min(1, p/.55))+13*big*max(0, (p-.45)/.55); lz = s.high*(.35+.65*big)*math.sin(math.pi*p)**.9+.13*math.sin(math.radians(off_))*(1-p)**2; xy = xy+fwd(yw)*.13*(1-math.cos(math.radians(off_)))*(1-p); return xy, lz+.05*math.sin(math.radians(13*big))*p*p*p, yw, pt
        xy = np.array(a[2]); yw = a[3]; u = t-a[1]; pt = 13*big*(1-min(1, u/.09)) if i else 0; lz = .05*math.sin(math.radians(pt)); nx = K[i+1] if i+1 < len(K) else None
        if nx is not None and t > nx[0]-.13: b2 = min(1, math.dist(nx[2], a[2])/.5); q = (t-nx[0]+.13)/.13; r = 26*b2*q*q; pt = -r; lz = .13*math.sin(math.radians(r)); xy = xy+fwd(yw)*.13*(1-math.cos(math.radians(r)))
        return xy, lz, yw, pt
    def along(s, t):
        """the body stays between the feet: mean of both, smoothed a little."""
        def one(K, t): i = max(j for j, q in enumerate(K) if t >= q[0] or j == 0); return K[i][4] if not i else K[i-1][4]+(K[i][4]-K[i-1][4])*min(1, (t-K[i][0])/(K[i][1]-K[i][0]))
        w = np.exp(-(np.linspace(-1, 1, 9)*1.6)**2); return float(sum(a*(one(s.k['l'], t+d)+one(s.k['r'], t+d))/2 for a, d in zip(w/w.sum(), np.linspace(-.13, .13, 9))))
    def __call__(s, t):
        """root (x, y, yaw), legs for reach, absolute foot bones, w = -1..1 which foot carries, d = left foot ahead of right (m), v = how much he is moving."""
        k = s.along(t); kv = min(1, max(0, (s.along(t+.04)-s.along(t-.04))/.08*np.linalg.norm(s.B[:2]-s.A[:2])/1.2)); yk = ease(s.yawt[0], s.yawt[1], t)
        xy = s.A[:2]+(s.B[:2]-s.A[:2])*k; yw = s.A[2]+(s.B[2]-s.A[2])*yk; M = rz(-yw); legs, bones, up_, d = {}, {}, {}, {}
        for sd, key, x in (('l', 'fl', 1), ('r', 'fr', -1)):
            p, lz, fy, pt = s.foot(sd, t); q = M@(p-xy); legs[key] = ((q[0], q[1], s.f0+lz), (q[0]*1.25, -2, .6)); bones['=foot_'+sd] = (pt, 0, fy-yw); up_[sd] = lz; d[sd] = -q[1]
        w = math.tanh((up_['r']-up_['l'])/.03); return (xy[0], xy[1], yw), legs, bones, w, d['l']-d['r'], kv
    def sit(s, off, legs, bones):
        """lower the hips just enough for both legs to reach."""
        h = s.h; L = np.linalg.norm(h.J[h.B['calf_l']]-h.J[h.B['thigh_l']])+np.linalg.norm(h.J[h.B['foot_l']]-h.J[h.B['calf_l']]); z = off[2]
        for sd, key in (('l', 'fl'), ('r', 'fr')): j = h.J[h.B['thigh_'+sd]]; f = legs[key][0]; dd = (f[0]-j[0]-off[0])**2+(f[1]-j[1]-off[1])**2; z = min(z, f[2]+math.sqrt(max(.01, (L*.992)**2-dd))-j[2])
        return (off[0], off[1], z)
