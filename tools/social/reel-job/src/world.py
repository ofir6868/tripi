"""Set pieces: bamboo huts with real thatch, planks, jungle, karsts, signs, food, lights."""
from wardrobe import *
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); FONT = os.environ.get('FONT', '/mnt/project-files/instagram/fonts/Rubik.ttf')
rn = random.Random(5)
def scene(): return bpy.context.scene
def empty(name='e', loc=(0, 0, 0), yaw=0, parent=None): o = bpy.data.objects.new(name, None); scene().collection.objects.link(o); o.location = loc; o.rotation_euler = (0, 0, R(yaw)); o.parent = parent; return o
def inst(o, loc, yaw=0, sc=1., parent=None, tilt=(0, 0)):
    q = o.copy(); scene().collection.objects.link(q); q.location = loc; q.rotation_euler = (R(tilt[0]), R(tilt[1]), R(yaw)); q.scale = (sc,)*3 if np.isscalar(sc) else sc; q.parent = parent; return q
class Geo:
    """collects boxes/tubes into one mesh, so a hut is one object that can be instanced cheaply."""
    def __init__(s): s.V, s.F, s.M, s.n = [], [], [], 0; s.mats = []
    def add(s, V, F, m):
        if m not in s.mats: s.mats.append(m)
        s.V.append(np.asarray(V, float)); s.F += [tuple(i+s.n for i in f) for f in F]; s.M += [s.mats.index(m)]*len(F); s.n += len(V)
    def box(s, size, loc, m, rot_=(0, 0, 0), bev=.0):
        x, y, z = np.array(size)/2; b = min(bev, x*.9, y*.9, z*.9)
        if b: V = np.array([(sx*(x-(b if k != 0 else 0)), sy*(y-(b if k != 1 else 0)), sz*(z-(b if k != 2 else 0))) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1) for k in range(3)]); from scipy.spatial import ConvexHull; h = ConvexHull(V); c = h.simplices; n = h.equations[:, :3]; F = [tuple(t) if np.cross(V[t[1]]-V[t[0]], V[t[2]]-V[t[0]])@q > 0 else tuple(t[::-1]) for t, q in zip(c, n)]
        else: V = np.array([(a, b_, c) for a in (-x, x) for b_ in (-y, y) for c in (-z, z)]); F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        s.add(V@rot(*rot_).T+np.array(loc), F, m)
    def rod(s, a, b, r, m, n=10, r2=None, knots=0):
        a, b = np.array(a, float), np.array(b, float); d = b-a; L = np.linalg.norm(d); d /= L; u = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); v = np.cross(d, u); r2 = r if r2 is None else r2; qs = [0, 1]
        if knots: qs = sorted({0, 1}|{min(1, max(0, (k+.5)/knots+e)) for k in range(knots) for e in (-.018, 0, .018)})
        V = []; 
        for q in qs: k = 1.14 if knots and any(abs(q-(i+.5)/knots) < .004 for i in range(knots)) else 1.; V += [a+d*L*q+(u*math.cos(t)+v*math.sin(t))*(r+(r2-r)*q)*k for t in np.linspace(0, 2*math.pi, n, endpoint=False)]
        m_ = len(qs); s.add(V, [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(m_-1) for i in range(n)]+[tuple(range(n))[::-1], tuple(range((m_-1)*n, m_*n))], m)
    def build(s, name, parent=None, smooth=False):
        me = bpy.data.meshes.new(name); me.from_pydata(np.concatenate(s.V).tolist(), [], s.F); [me.materials.append(m) for m in s.mats]; me.polygons.foreach_set('material_index', s.M)
        if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
        me.update(); o = bpy.data.objects.new(name, me); scene().collection.objects.link(o); o.parent = parent; return o
def nodes(m): return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']
_w = {}
def cached(fn):
    def f(*a):
        k = (fn.__name__,)+a
        if k in _w:
            try: _w[k].name; return _w[k]
            except ReferenceError: pass
        _w[k] = fn(*a); return _w[k]
    return f
@cached
def wood(col='#6b4a30', dark=.35, sc=1.):
    m = mat('wood'+col+str(sc), col, .72, 0); N, L, b = nodes(m); tc = N.new('ShaderNodeTexCoord'); g = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (2.2*sc, 14*sc, 14*sc); L.new(tc.outputs['Object'], mp.inputs[0]); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3; n.inputs['Detail'].default_value = 6; n.inputs['Distortion'].default_value = .6; L.new(mp.outputs[0], n.inputs['Vector'])
    c = np.array(lin(col)[:3]); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .72; r.color_ramp.elements[0].color = (*(c*dark), 1); r.color_ramp.elements[1].color = (*(c*1.25), 1); L.new(n.outputs[0], r.inputs[0])
    h = N.new('ShaderNodeHueSaturation'); mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .6; mr.inputs[4].default_value = 1.35; L.new(g.outputs['Random Per Island'], mr.inputs[0]); L.new(mr.outputs[0], h.inputs['Value']); L.new(r.outputs[0], h.inputs['Color']); L.new(h.outputs[0], b.inputs['Base Color']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .008; L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); return m
@cached
def weave(col='#a8834f'):
    """woven bamboo wall."""
    m = mat('weave'+col, col, .62, 0); N, L, b = nodes(m); tc = N.new('ShaderNodeTexCoord'); ck = N.new('ShaderNodeTexChecker'); ck.inputs['Scale'].default_value = 9; mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, R(45), 0); mp.inputs['Location'].default_value = (.03, .013, .02); L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], ck.inputs['Vector']); c = np.array(lin(col)[:3])
    W = []
    for ax in ((1, 0, 0), (0, 0, 1)): w = N.new('ShaderNodeTexWave'); w.bands_direction = 'X' if ax[0] else 'Z'; w.inputs['Scale'].default_value = 9*3/ (2*math.pi)*1.05*2.0; w.inputs['Distortion'].default_value = .4; L.new(mp.outputs[0], w.inputs['Vector']); W.append(w)
    mx = N.new('ShaderNodeMix'); mx.data_type = 'FLOAT'; L.new(ck.outputs['Fac'], mx.inputs[0]); L.new(W[0].outputs[1], mx.inputs[2]); L.new(W[1].outputs[1], mx.inputs[3]); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (*(c*.22), 1); r.color_ramp.elements[1].color = (*(c*1.2), 1); r.color_ramp.elements[1].position = .55; L.new(mx.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; bp.inputs['Distance'].default_value = .012; L.new(mx.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); return m
def straw(name, P, D, L_, col='#a9854a', rad=.0045, steps=4, seed=0, droop=.25):
    r = np.random.default_rng(seed); n = len(P); pts = np.zeros((n, steps, 3)); D = D+r.normal(0, .10, D.shape); D /= np.linalg.norm(D, axis=1, keepdims=True); p = P.copy(); pts[:, 0] = p; L_ = L_*r.uniform(.75, 1.2, n)
    for i in range(1, steps): d = D+np.array((0, 0, -droop*(i/steps)**2)); p = p+d*(L_/(steps-1))[:, None]; pts[:, i] = p
    hc = bpy.data.hair_curves.new(name); hc.add_curves([steps]*n); hc.points.foreach_set('position', pts.reshape(-1).astype(np.float32)); at = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); at.data.foreach_set('value', (np.tile(np.linspace(1, .45, steps), n)*rad).astype(np.float32))
    m = mat('straw'+col, col, .8, 0); N, Lk, b = nodes(m); hi = N.new('ShaderNodeHairInfo') if hasattr(bpy.types, 'ShaderNodeHairInfo') else None
    if hi: rr = N.new('ShaderNodeValToRGB'); c = np.array(lin(col)[:3]); rr.color_ramp.elements[0].color = (*(c*.35), 1); rr.color_ramp.elements[1].color = (*(c*1.3), 1); Lk.new(hi.outputs['Random'], rr.inputs[0]); Lk.new(rr.outputs[0], b.inputs['Base Color'])
    hc.materials.append(m); o = bpy.data.objects.new(name, hc); scene().collection.objects.link(o); return o
def thatch(w, d, h, over=.45, n=16000, seed=0, rad=.006):
    """gable roof, ridge along X: rows of straw on both slopes. origin = centre of the eaves plane."""
    r = np.random.default_rng(seed); W = w/2+over; D_ = d/2+over; P, D = [], []; g = Geo()
    for sy in (-1, 1):
        sl = np.array((0, sy*D_, -h)); sl /= np.linalg.norm(sl); nr = np.array((0, sy*h, D_)); nr /= np.linalg.norm(nr); k = n//2; q = (np.floor(r.random(k)*11)+r.random(k)*.35)/11; x = r.uniform(-W, W, k); p = np.stack([x, sy*D_*q, h*(1-q)], 1)+nr*(.05+.06*r.random(k))[:, None]; P.append(p); D.append(np.tile(sl+nr*.10, (k, 1)))
        g.add([(-W, 0, h), (W, 0, h), (W, sy*D_, 0), (-W, sy*D_, 0)], [(0, 1, 2, 3)[::sy]], mat('under', '#4a3820', .9))
    k = 1400; x = r.uniform(-W, W, k); s_ = r.choice((-1, 1), k); P.append(np.stack([x, s_*.02, np.full(k, h+.10)], 1)); D.append(np.stack([np.zeros(k), s_*.8, np.full(k, -.35)], 1))
    o = straw('thatch', np.concatenate(P), np.concatenate(D), np.full(sum(map(len, P)), math.hypot(D_, h)/11*2.4), rad=rad, seed=seed); return [g.build('roofbase'), o]
def pic(name, size, fn):
    p = f'/tmp/a/{name}.png'; os.makedirs('/tmp/a', exist_ok=True); im = Image.new('RGB', size, 'white'); fn(ImageDraw.Draw(im), im); q = p+f'.{os.getpid()}.png'; im.save(q); os.replace(q, p); return p
def fnt(sz, w=900): f = ImageFont.truetype(FONT, sz); f.set_variation_by_axes([w]); return f
def picmat(name, path, emit=0., rough=.7):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L, b = nodes(m); t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); L.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough
    if emit: L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    return m
def quad(name, w, h, loc, m, rot_=(90, 0, 0), parent=None):
    o = meshob(name, [(-w/2, -h/2, 0), (w/2, -h/2, 0), (w/2, h/2, 0), (-w/2, h/2, 0)], [(0, 1, 2, 3)], m, False, parent); uv = o.data.uv_layers.new(name='uv'); [setattr(uv.data[i], 'uv', c) for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]; o.location = loc; o.rotation_euler = [R(a) for a in rot_]; return o
def signboard(text, w, h, loc, yaw=0, base='#7a5a3a', ink='#fff3dc', name=None, px=420, emit=.0, tilt=0, parent=None):
    """hand painted letters on planks."""
    def fn(d, im):
        W_, H_ = im.size; r = random.Random(text); n = max(2, round(h/.17)); b = tuple(int(base[i:i+2], 16) for i in (1, 3, 5))
        for i in range(n):
            k = r.uniform(.8, 1.12); y0, y1 = H_*i/n, H_*(i+1)/n; d.rectangle((0, y0, W_, y1), fill=tuple(min(255, int(c*k)) for c in b)); [d.line((0, y0+q, W_, y0+q+r.uniform(-6, 6)), fill=tuple(int(c*k*r.uniform(.75, .95)) for c in b), width=2) for q in np.arange(4, y1-y0, 9)]; d.rectangle((0, y0, W_, y0+4), fill=(30, 20, 12))
        sz = int(H_*.86)
        while d.textlength(text, font=fnt(sz, 800), direction='rtl') > W_*.88: sz -= 4
        d.text((W_/2, H_/2), text, font=fnt(sz, 800), fill=ink, anchor='mm', direction='rtl')
    nm = name or 'sign%d' % (abs(hash(text)) % 9999); r_ = empty('sg', loc, yaw, parent); boxob('board', (w, .035, h), (0, .02, 0), wood('#5a4028'), .008, (tilt, 0, 0), r_); quad('sgq', w*.985, h*.96, (0, -.001, 0), picmat(nm, pic(nm, (int(px*w), int(px*h)), fn), emit), (90+tilt, 0, 0), r_); return r_
# ---------------------------------------------------------------- plants
@cached
def leafmat(col='#2f6b34', trans=.35):
    m = mat('leaf'+col, col, .42, 0, spec=.4); N, L, b = nodes(m); g = N.new('ShaderNodeObjectInfo'); q = N.new('ShaderNodeNewGeometry'); h = N.new('ShaderNodeHueSaturation'); mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .55; mr.inputs[4].default_value = 1.35; L.new(q.outputs['Random Per Island'], mr.inputs[0]); L.new(mr.outputs[0], h.inputs['Value']); h.inputs['Color'].default_value = lin(col); L.new(h.outputs[0], b.inputs['Base Color'])
    t = N.new('ShaderNodeBsdfTranslucent'); L.new(h.outputs[0], t.inputs[0]); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = trans; o = N['Material Output']; L.new(b.outputs[0], mx.inputs[1]); L.new(t.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], o.inputs[0]); return m
def blade(p, d, up, L_, w, droop=.6, n=6, fold=.25):
    """one leaf as strip: points along a drooping curve."""
    d = np.array(d, float); d /= np.linalg.norm(d); s_ = np.cross(d, up); s_ = s_/max(1e-6, np.linalg.norm(s_)); V, F = [], []; q = np.array(p, float)
    for i in range(n+1):
        t = i/n; ww = w*math.sin(math.pi*min(1, .12+.88*t)**.8)*(1 if t < 1 else 0); u = np.cross(s_, d); V += [q-s_*ww+u*fold*ww, q, q+s_*ww+u*fold*ww]; d = d+np.array((0, 0, -droop/n)); d /= np.linalg.norm(d); q = q+d*L_/n
    for i in range(n): F += [(3*i, 3*i+1, 3*i+4, 3*i+3), (3*i+1, 3*i+2, 3*i+5, 3*i+4)]
    return V, F
def banana(seed=0, n=8, L_=1.7, w=.24, col='#3b7d3a'):
    r = random.Random(seed); g = Geo(); m = leafmat(col); st = mat('stem', '#6f7f42', .7)
    for i in range(n): a = i*2.4+r.uniform(-.3, .3); e = r.uniform(.8, 1.9); d = (math.cos(a), math.sin(a), e); p = np.array((math.cos(a)*.05, math.sin(a)*.05, .5+.05*i)); V, F = blade(p+np.array(d)/np.linalg.norm(d)*.35, d, (0, 0, 1), L_*r.uniform(.7, 1.1), w*r.uniform(.8, 1.15), r.uniform(1.2, 2.1), 9); g.add(V, F, m); g.rod(p, p+np.array(d)/np.linalg.norm(d)*.4, .018, st, 6)
    g.rod((0, 0, 0), (0, 0, .9), .07, st, 8, .04); return g.build('banana', smooth=True)
def palm(seed=0, H=6., n=15, L_=2.6, lean=.8):
    r = random.Random(seed); g = Geo(); tr = mat('ptrunk', '#6a5238', .9, .8, 9); m = leafmat('#2f6a38'); P = [np.array((lean*(q**1.8), 0, H*q)) for q in np.linspace(0, 1, 12)]
    for a, b, q in zip(P, P[1:], range(11)): g.rod(a, b, .15-.006*q, tr, 9, .135-.006*q)
    top = P[-1]
    for i in range(n):
        a = i*2.39996; e = r.uniform(-.1, 1.1); d = np.array((math.cos(a), math.sin(a), e)); d /= np.linalg.norm(d); q = top.copy(); k = 13; LL = L_*r.uniform(.8, 1.1)
        for j in range(k):
            q2 = q+d*LL/k; g.rod(q, q2, .02*(1-j/k)+.004, m, 4); s_ = np.cross(d, (0, 0, 1)); s_ /= np.linalg.norm(s_); l = .62*math.sin(math.pi*(.12+.80*j/k))
            for sd in (-1, 1): V, F = blade(q2, s_*sd+d*.7+np.array((0, 0, -.15)), (0, 0, 1), l, .026, .9, 3, .2); g.add(V, F, m)
            d = d+np.array((0, 0, -.13)); d /= np.linalg.norm(d); q = q2
    return g.build('palm')
def bush(seed=0, n=260, r0=1., leaf=.26, col='#2b5f33', flat=.75):
    """leafy crown: leaves on a lumpy ball."""
    r = np.random.default_rng(seed); g = Geo(); m = leafmat(col); g.add(*[(lambda V, F: (V*np.array((r0*.72, r0*.72, r0*.72*flat)), F))(*ball(10, 7))][0], mat('core', '#0d1a10', 1.))
    for i in range(n): q = r.normal(size=3); q /= np.linalg.norm(q); q[2] = abs(q[2])*1.1-.25; k = 1+.22*math.sin(q[0]*5+seed)*math.sin(q[1]*6); V, F = blade(q*r0*k*r.uniform(.72, 1.)*np.array((1, 1, flat)), q+r.normal(0, .45, 3)+np.array((0, 0, .1)), (0.1, 0, 1), leaf*r.uniform(.7, 1.3), leaf*.27, 1.1, 3); g.add(V, F, m)
    return g.build('bush')
def ball(n, m): V = np.array([(math.sin(math.pi*j/m)*math.cos(2*math.pi*i/n), math.sin(math.pi*j/m)*math.sin(2*math.pi*i/n), math.cos(math.pi*j/m)) for j in range(m+1) for i in range(n)]); return V, [(j*n+i, (j+1)*n+i, (j+1)*n+(i+1) % n, j*n+(i+1) % n) for j in range(m) for i in range(n)]
def grass(n, area, hfn=lambda x, y: 0*x, keep=lambda x, y: np.ones(len(x), bool), L_=.16, col='#4a6b34', seed=0, rad=.0035):
    r = np.random.default_rng(seed); x = r.uniform(area[0], area[1], n); y = r.uniform(area[2], area[3], n); k = keep(x, y); x, y = x[k], y[k]; return straw('grass', np.stack([x, y, hfn(x, y)], 1), np.stack([r.normal(0, .35, len(x)), r.normal(0, .35, len(x)), np.ones(len(x))], 1), np.full(len(x), L_), col, rad, 4, seed, .9)
def karst(loc, W_, H_, seed=0, col='#4c5548'):
    n, m = 64, 60; r = np.random.default_rng(seed); ph = r.uniform(0, 6.28, 9); V = []
    for j in range(m+1):
        t = j/m
        for i in range(n): a = 2*math.pi*i/n; k = (1-t**3.2)**.55*(1+.16*math.sin(3*a+ph[0]+t*2)+.10*math.sin(7*a+ph[1]-t*5)+.05*math.sin(15*a+ph[2]+t*9)+.05*math.sin(t*23+ph[3]+2*math.sin(a))); V.append((W_*k*math.cos(a), W_*.7*k*math.sin(a), H_*t*(1+.05*math.sin(5*a+ph[4]))))
    o = meshob('karst', V, [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(m) for i in range(n)], mat('rock'+col, col, .95, 1., .5, detail=9, var=.8)); o.location = loc; return o
# ---------------------------------------------------------------- lights
def area(loc, tgt, e, size, col, name='area'):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = e; l.size = size; l.shape = 'DISK'; l.color = col; o = bpy.data.objects.new(name, l); scene().collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def point(loc, e, col=(1, .62, .30), r=.06, name='pt', parent=None): l = bpy.data.lights.new(name, 'POINT'); l.energy = e; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new(name, l); scene().collection.objects.link(o); o.location = loc; o.parent = parent; return o
class Bulbs:
    """string lights: all bulbs of one string share a material, so a string can be switched on."""
    n = 0
    def __init__(s, spans, sag=.35, step=.42, col='#ffb45e', r=.032, power=0., emit=26.):
        Bulbs.n += 1; g = Geo(); wire = mat('wire', '#111111', .6); s.m = bpy.data.materials.new('bulb%d' % Bulbs.n); s.m.use_nodes = True; N, L, b = nodes(s.m); b.inputs['Base Color'].default_value = lin(col); b.inputs['Emission Color'].default_value = lin(col); s.em = b.inputs['Emission Strength']; s.e0 = emit; s.pts = []; V0, F0 = ball(10, 6)
        for a, b_ in spans:
            a, b_ = np.array(a, float), np.array(b_, float); L_ = np.linalg.norm(b_-a); k = max(3, int(L_/step)); Q = [a+(b_-a)*q-np.array((0, 0, sag*4*q*(1-q))) for q in np.linspace(0, 1, k+1)]
            for p, q in zip(Q, Q[1:]): g.rod(p, q, .006, wire, 5)
            for p in Q[1:-1]: g.rod(p, p-np.array((0, 0, .05)), .012, wire, 6); g.add(V0*r+p-np.array((0, 0, .075)), F0, s.m); s.pts.append(p)
        s.o = g.build('bulbs', smooth=True); s.lamps = [point(s.pts[int(len(s.pts)*q)]-np.array((0, 0, .15)), power, r=.12) for q in ((.25, .75) if power else ())]; s.p = power; s.on(1)
    def on(s, k):
        s.em.default_value = s.e0*k+.02
        for l in s.lamps: l.data.energy = s.p*k
def look(cam, loc, tgt, lens, foc=None, f=2.8, roll=0):
    cam.location = loc; q = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y'); cam.rotation_euler = (q.to_matrix().to_4x4() @ Matrix.Rotation(R(roll), 4, 'Z')).to_euler(); d = cam.data; d.sensor_fit = 'VERTICAL'; d.sensor_height = 36; d.lens = lens; d.dof.use_dof = f < 30; d.dof.focus_distance = max(.05, (Vector(foc if foc is not None else tgt)-Vector(loc)).length); d.dof.aperture_fstop = f
def init(w, h, spp, bg=(.05, .09, .18), be=.3):
    import bl_common as C; s = C.reset(int(os.environ.get('THR', 4))); C.set_res(s, w, h, spp); s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.cycles.max_bounces = 4; s.cycles.transparent_max_bounces = 6; s.cycles.use_light_tree = True; s.cycles.adaptive_threshold = .03; s.cycles.sample_clamp_indirect = 4
    s.cycles_curves.shape = 'RIBBONS'
    wd = bpy.data.worlds.new('W'); s.world = wd; wd.use_nodes = True; b = wd.node_tree.nodes['Background']; b.inputs[0].default_value = (*bg, 1); b.inputs[1].default_value = be; return s, C.add_camera(s, (0, 0, 0), (0, 0, 0), 40)
