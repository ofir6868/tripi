"""Who sits where, what is on the table, and the way each one moves."""
from room import *
TZ = .752; HZ = .535
SEAT = dict(yotam=((0, 1.27), 0), omer=((-.70, .55), 74), roni=((.70, .62), -72), maya=((-.71, -.12), 76), shaked=((.72, -.08), -74), itay=((-.72, -.80), 80))
class Actor:
    def __init__(s, k): s.k = k; s.h = make(k); (x, y), yaw = SEAT[k]; s.h.place((x, y, HZ), yaw); seat((x, y, 0), yaw); s.M = np.array(Matrix.Translation((x, y, HZ))@Matrix.Rotation(R(yaw), 4, 'Z')); s.Mi = np.linalg.inv(s.M); s.seed = sum(map(ord, k)); s.held = []
    def loc(s, p): return tuple((s.Mi@np.array([*p, 1.]))[:3])                # world -> own space
    def dirn(s, v): return tuple(s.Mi[:3, :3]@np.array(v, float))
    def look(s, target, hk=.62):
        """aims head and eyes at a world point. Returns (head yaw/pitch part, gaze part)."""
        t = np.array(s.loc(target)); e = np.array([0, -.02, .77]); d = t-e; yaw = math.degrees(math.atan2(d[0], -d[1])); pit = math.degrees(math.atan2(d[2], math.hypot(d[0], d[1]))); return yaw, pit
    def pose(s, t, look=(0, 0, 1.2), hk=.6, spine=(7, 0, 0), handL=None, handR=None, face=None, tilt=0, nod=0, live=1., gz=(0, 0), **k):
        w = lambda f, a, p=0: a*live*math.sin(t*f*6.283+s.seed+p); yaw, pit = s.look(look); yaw = max(-105, min(105, yaw)); hy, hp = yaw*hk, pit*hk*.8; gy, gp = max(-32, min(32, yaw-hy)), max(-24, min(22, pit-hp))
        P = dict(spine=(spine[0]+w(.21, .5), spine[1]+w(.13, .5, 1), spine[2]+hy*.12), chest=(w(.27, .35, 2), 0, 0), neck=(-hp*.35+nod*.4, tilt*.4, hy*.42), head=(-hp*.65+nod*.6-spine[0]*.75+w(.19, .5, 3), tilt*.6+w(.16, .6, 4), hy*.46+w(.11, .8, 5)), gaze=(gy+gz[0], gp+gz[1]), face=dict(face or {})); P.update(k)
        bl = s.blink(t) if live else 0; P['face']['eyeWide'] = max(P['face'].get('eyeWide', 0), .30 if s.k == 'yotam' else .12)-.25*P['face'].get('eyeSquint', 0); P['face']['eyeBlink'] = max(P['face'].get('eyeBlink', 0), bl)
        rest = {'L': dict(at=(.245, -.285, .250), dir=(-.35, -.9, -.10), palm=(-.25, 0, -1), curl=.35, pole=(.65, .45, -.7)), 'R': dict(at=(-.245, -.285, .250), dir=(.35, -.9, -.10), palm=(.25, 0, -1), curl=.35, pole=(-.65, .45, -.7))}
        for sd, H in (('L', handL), ('R', handR)): h = dict(rest[sd]); h.update(H or {}); h['at'] = tuple(np.array(h['at'])+np.array([w(.17, .002, 1), w(.14, .002, 2), w(.23, .002, 3)])); P['hand'+sd] = h
        s.h.pose(P); s.P = P
        for o, sd, off, mode in s.held: s._carry(o, sd, off, mode)
    def blink(s, t):
        rs = np.random.RandomState(s.seed); x = -1.0; 
        while x < t+.3: 
            x += rs.uniform(1.6, 3.6)
            if abs(t-x) < .11: return 1-abs(t-x)/.11
        return 0
    def hold(s, o, sd, off=(.085, .030, 0), mode='hand'): s.held.append((o, sd, off, mode))
    def _carry(s, o, sd, off, mode):
        H = s.M@s.h.hand_matrix(sd); p = H@np.array([*off[:3], 1.])
        if isinstance(mode, np.ndarray): m = H@mode; p = m[:, 3] if mode[:3, 3].any() else p; p = p+H[:3, :3]@np.array(off[:3])*0 if False else (H@np.array([*off[:3], 1.])+np.r_[H[:3, :3]@mode[:3, 3], 0])
        elif mode == 'up': m = np.eye(4); p = p-np.array([0, 0, .092, 0])                                        # a glass stays upright
        else: m = H.copy()
        m = m.copy(); m[:3, 3] = p[:3]; o.matrix_world = Matrix(m.tolist())
def set_table(tower=False):
    """what stands on the table; returns the movable parts"""
    O = {}; P = [steak_plate(1), steak_plate(2), steak_plate(3)]
    for q in P: q.location = (0, 0, -9)
    for i, (x, y, r) in enumerate(((-.29, .50, 100), (.29, .56, -95), (-.30, -.17, 85), (.30, -.13, -80), (-.30, -.80, 95))): inst(P[i % 3], (x, y, TZ), (0, 0, R(r)))
    F_, K_ = fork(), knife(); F_.location = K_.location = (0, 0, -9)
    for x, y, sx in ((-.27, .50, -1), (.27, .56, 1), (-.28, -.17, -1), (.28, -.13, 1), (-.28, -.80, -1)): inst(K_, (x, y+.20, TZ+.006), (0, 0, R(-sx*86))); inst(F_, (x, y-.195, TZ+.004), (0, 0, R(sx*92))) if not tower else None
    for i, (x, y) in enumerate(((.05, .16), (-.03, -.78))): c = candle(1.3); c.location = (x, y, TZ); O['candle%d' % i] = c
    B = bottle(); B.location = (.02, -.46, TZ) if not tower else (0, -1.6, -5); inst(B, (-.16, .10, TZ), (0, 0, 2)) if not tower else None; 
    g = wineglass(.5); g.location = (0, 0, -9); O['glasses'] = {}
    for k, (x, y) in dict(omer=(-.13, .32), roni=(.13, .78 if not tower else .30), maya=(-.12, -.36), shaked=(.13, .12), itay=(-.12, -.60)).items(): O['glasses'][k] = inst(g, (x, y, TZ))
    if not tower:
        O['salad'] = half_salad(); O['salad'].location = (0, .82, TZ); O['salad'].scale = (1.12,)*3; w = tumbler(); w.location = (.185, .90, TZ); O['water'] = w; f = inst(F_, (-.175, .82, TZ+.004), (0, 0, R(178))); b = bill(); b.location = (.03, .47, TZ); b.rotation_euler = (0, 0, R(12)); O['bill'] = b
    else:
        g = empty((-.215, .82, TZ)); O['tower'] = g; g.rotation_euler = (0, 0, R(14)); boxm((.33, .27, .028), (0, 0, .014), M('board'), .006, parent=g); z = .028; rs = np.random.RandomState(8)
        for i in range(8): s = steak(20+i, .118-.004*i, .088-.003*i, .044, True); s.parent = g; s.location = (.012*rs.randn(), .010*rs.randn(), z+.022); s.rotation_euler = (R(2.5*rs.randn()), R(2.5*rs.randn()), R([8, 172, -28, 205, 34, 150, 10, 195][i])); z += .041
        l = lobster(); l.parent = g; l.location = (-.05, .0, z+.008); l.rotation_euler = (R(8), 0, R(62)); l.scale = (.95,)*3; O['lob'] = l
        c = cake(); c.location = (.235, .76, TZ); c.scale = (1.2,)*3; O['cake'] = c; O['sparks'] = []
        for x, y in ((0, 0), (.028, .02), (-.022, .024)): s = sparkler(.11); s.parent = c; s.location = (x, y, c['top']); O['sparks'].append(s)
        w = tumbler(); w.location = (.16, 1.0, TZ)
    return O
