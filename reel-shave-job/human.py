"""Adult people for our Reels (Blender/bpy, Cycles). Body and face shapes: MakeHuman base mesh and targets (CC0), packed in mh.npz by
prep_mh.py. Everything else (posing, clothes, hair, skin, eyes) is ours.
Units: metres, z up, a person faces -y. Use: h = Human('omer', macro={}, shape={}, look={}); h.place(loc, yaw); h.pose(P) every frame.
P keys: spine/neck/head = (pitch, roll, yaw) degrees; handL/handR = dict(at=xyz, pole=xyz, dir=xyz, palm=xyz, curl=..) in the person's own
space (seat origin, facing -y); gaze=(yaw, pitch) ; face = {ARKit unit: 0..1}."""
import bpy, json, math, os
import numpy as np
from mathutils import Matrix, Vector, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__))
Z = np.load(HERE+'/mh.npz', allow_pickle=False)
BONES = json.loads(str(Z['bones'])); BI = {b[0]: i for i, b in enumerate(BONES)}
R = math.radians
C_ = lambda v: np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)*.1          # MakeHuman (dm, y up, faces +z) -> ours
BASE = C_(Z['V'].astype(float)); WI, WW = Z['WI'].astype(int), Z['WW'].astype(float)
def target(k):
    d = np.zeros_like(BASE); i = Z['TI/'+k]; d[i] = C_(Z['TD/'+k].astype(float)); return d
FU = [k[6:] for k in Z.files if k.startswith('TI/fu/')]
FUD = {k: (Z['TI/fu/'+k], C_(Z['TD/fu/'+k].astype(float))) for k in FU}
F = lambda g: Z['F/'+g]
def tri(q): return np.concatenate([q[:, :3], q[q[:, 3] >= 0][:, [0, 2, 3]]])
def norm(v): return v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def vnormals(V, T):
    n = np.zeros_like(V); f = np.cross(V[T[:, 1]]-V[T[:, 0]], V[T[:, 2]]-V[T[:, 0]])
    for k in range(3): np.add.at(n, T[:, k], f)
    return norm(n)
def rot(ax, deg): return np.array(Matrix.Rotation(R(deg), 3, Vector(ax)))
def eul(p, r, y): return rot((0, 0, 1), y)@rot((0, 1, 0), r)@rot((1, 0, 0), p)
def frame(a, b):
    a = norm(np.asarray(a, float)); b = np.asarray(b, float); b = norm(b-a*(a@b)); return np.stack([a, b, np.cross(a, b)], 1)
def lin(h): h = h.lstrip('#'); c = np.array([int(h[i:i+2], 16)/255 for i in (0, 2, 4)]); return np.where(c > .04045, ((c+.055)/1.055)**2.4, c/12.92)
smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
MASK = {}
def uvmask(name):
    if name not in MASK:
        im = bpy.data.images.load(HERE+'/m_%s.png' % name); w, h = im.size; a = np.array(im.pixels[:]).reshape(h, w, -1)[..., 0]; bpy.data.images.remove(im)
        q, u = F('body'), Z['U/body']; o = np.zeros(len(BASE)); uv = Z['UV'][u.ravel()]; o[q.ravel()] = a[np.clip((uv[:, 1]*h).astype(int), 0, h-1), np.clip((uv[:, 0]*w).astype(int), 0, w-1)]; MASK[name] = o
    return MASK[name]
# -------------------------------------------------------------------------------------------------- materials
def mat(name, col=None, rough=.5, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    if col is not None: b.inputs['Base Color'].default_value = (*lin(col), 1)
    b.inputs['Roughness'].default_value = rough
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m, m.node_tree, b
def noise_bump(nt, b, scale, strength, dist, detail=6, coord='Object', rough=.6):
    N, L = nt.nodes, nt.links; tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
    L.new(tc.outputs[coord], n.inputs['Vector']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = dist
    L.new(n.outputs['Fac'], bp.inputs['Height']); pr = b.inputs['Normal'].links
    if pr: L.new(pr[0].from_socket, bp.inputs['Normal'])
    L.new(bp.outputs['Normal'], b.inputs['Normal']); return n
def skin_mat(name):
    m, nt, b = mat(name, rough=.47, Subsurface_Weight=.16, Subsurface_Scale=.012, Specular_IOR_Level=.42); b.inputs['Subsurface Radius'].default_value = (1, .32, .16)
    N, L = nt.nodes, nt.links; a = N.new('ShaderNodeAttribute'); a.attribute_name = 'paint'; tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 38; n.inputs['Detail'].default_value = 5
    L.new(tc.outputs['Object'], n.inputs['Vector']); mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .90; mr.inputs['To Max'].default_value = 1.08; mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = .7; L.new(n.outputs['Fac'], mr.inputs['Value'])
    mx = N.new('ShaderNodeVectorMath'); mx.operation = 'SCALE'; L.new(a.outputs['Color'], mx.inputs[0]); L.new(mr.outputs[0], mx.inputs['Scale']); L.new(mx.outputs[0], b.inputs['Base Color'])
    rg = N.new('ShaderNodeAttribute'); rg.attribute_name = 'gloss'; L.new(rg.outputs['Fac'], b.inputs['Roughness'])
    noise_bump(nt, b, 520, .16, .0006, 3); noise_bump(nt, b, 95, .10, .0016, 4); return m
def cloth_mat(name, col, kind='knit', col2=None):
    m, nt, b = mat(name, col, .86, Sheen_Weight=.25, Sheen_Roughness=.5, Specular_IOR_Level=.2); N, L = nt.nodes, nt.links
    noise_bump(nt, b, 900 if kind == 'knit' else 500, .35, .0006, 2); noise_bump(nt, b, 9, .55, .012, 3, rough=.42)
    tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5; n.inputs['Detail'].default_value = 6; L.new(tc.outputs['Object'], n.inputs['Vector'])
    cr = N.new('ShaderNodeValToRGB'); c = lin(col); cr.color_ramp.elements[0].color = (*(c*.78), 1); cr.color_ramp.elements[1].color = (*np.minimum(c*1.12, 1), 1); cr.color_ramp.elements[0].position = .32; cr.color_ramp.elements[1].position = .68; L.new(n.outputs['Fac'], cr.inputs[0]); src = cr.outputs[0]
    if col2:
        w = N.new('ShaderNodeTexWave'); w.bands_direction = 'Z'; w.inputs['Scale'].default_value = 11; w.inputs['Distortion'].default_value = 0; L.new(tc.outputs['Object'], w.inputs['Vector']); r2 = N.new('ShaderNodeValToRGB'); r2.color_ramp.interpolation = 'CONSTANT'; r2.color_ramp.elements[0].color = (0, 0, 0, 1); r2.color_ramp.elements[1].position = .62; L.new(w.outputs['Fac'], r2.inputs[0])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(r2.outputs[0], mx.inputs['Factor']); L.new(src, mx.inputs['A']); mx.inputs['B'].default_value = (*lin(col2), 1); src = mx.outputs['Result']
    ct = N.new('ShaderNodeAttribute'); ct.attribute_name = 'cut'; band = N.new('ShaderNodeMath'); band.operation = 'LESS_THAN'; band.inputs[1].default_value = .017; L.new(ct.outputs['Fac'], band.inputs[0])
    dk = N.new('ShaderNodeMix'); dk.data_type = 'RGBA'; dk.blend_type = 'MULTIPLY'; fm = N.new('ShaderNodeMath'); fm.operation = 'MULTIPLY'; fm.inputs[1].default_value = .22; L.new(band.outputs[0], fm.inputs[0]); L.new(fm.outputs[0], dk.inputs['Factor']); L.new(src, dk.inputs['A']); dk.inputs['B'].default_value = (0, 0, 0, 1); L.new(dk.outputs['Result'], b.inputs['Base Color'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .7; bp.inputs['Distance'].default_value = .004; cr2 = N.new('ShaderNodeMapRange'); cr2.inputs['From Min'].default_value = .015; cr2.inputs['From Max'].default_value = .019; cr2.inputs['To Min'].default_value = 1; cr2.inputs['To Max'].default_value = 0; L.new(ct.outputs['Fac'], cr2.inputs['Value']); L.new(cr2.outputs[0], bp.inputs['Height']); L.new(b.inputs['Normal'].links[0].from_socket, bp.inputs['Normal']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    gt = N.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0; L.new(ct.outputs['Fac'], gt.inputs[0]); L.new(gt.outputs[0], b.inputs['Alpha']); return m
def hair_mat(name, mel=.8, red=.35, rough=.32, tint=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; [N.remove(x) for x in list(N) if x.type != 'OUTPUT_MATERIAL']; h = N.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'MELANIN'
    for k, v in {'Melanin': mel, 'Melanin Redness': red, 'Roughness': rough, 'Radial Roughness': .45, 'Random Color': .35, 'Random Roughness': .25, 'Coat': .1}.items():
        if k in h.inputs: h.inputs[k].default_value = v
    nt.links.new(h.outputs[0], [x for x in N if x.type == 'OUTPUT_MATERIAL'][0].inputs[0]); return m
def eye_mats(iris):
    w, nt, b = mat('sclera', '#efe6dc', .22, Subsurface_Weight=.15, Subsurface_Scale=.004, Coat_Weight=1., Coat_Roughness=.03)
    i, nt, b = mat('iris', iris, .35, Coat_Weight=1., Coat_Roughness=.02); N, L = nt.nodes, nt.links; a = N.new('ShaderNodeAttribute'); a.attribute_name = 'polar'; sp = N.new('ShaderNodeSeparateXYZ'); L.new(a.outputs['Vector'], sp.inputs[0])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 7; n.inputs['Detail'].default_value = 5; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (5, 5, .7); L.new(a.outputs['Vector'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector'])
    cr = N.new('ShaderNodeValToRGB'); c = lin(iris); e = cr.color_ramp.elements; e[0].position = .3; e[0].color = (*(c*.35), 1); e[1].position = .7; e[1].color = (*np.minimum(c*1.9, 1), 1); L.new(n.outputs['Fac'], cr.inputs[0])
    r2 = N.new('ShaderNodeValToRGB'); e = r2.color_ramp.elements; e[0].position = .0; e[0].color = (.55, .55, .55, 1); e[1].position = 1; e[1].color = (.10, .10, .10, 1); q = e.new(.35); q.color = (1.2, 1.2, 1.2, 1); q = e.new(.78); q.color = (.8, .8, .8, 1); L.new(sp.outputs[2], r2.inputs[0])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1; L.new(cr.outputs[0], mx.inputs['A']); L.new(r2.outputs[0], mx.inputs['B']); L.new(mx.outputs['Result'], b.inputs['Base Color'])
    p, _, _ = mat('pupil', '#030303', .2, Coat_Weight=1., Coat_Roughness=.02); return w, i, p
def mesh(name, V, faces, m, smooth_=True, parent=None):
    me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(V).tolist(), [], [[int(i) for i in q if i >= 0] for q in faces]); me.update()
    if smooth_: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for x in (m if isinstance(m, (list, tuple)) else [m]): me.materials.append(x)
    o.parent = parent; return o
def attr(o, name, val, kind='FLOAT_COLOR'):
    a = o.data.attributes.new(name, kind, 'POINT')
    if kind == 'FLOAT_COLOR': a.data.foreach_set('color', np.concatenate([val, np.ones((len(val), 1))], 1).ravel().astype(np.float32))
    elif kind == 'FLOAT_VECTOR': a.data.foreach_set('vector', np.asarray(val, np.float32).ravel())
    else: a.data.foreach_set('value', np.asarray(val, np.float32))
    return a
# -------------------------------------------------------------------------------------------------- the person
class Human:
    def __init__(s, name, macro=None, shape=None, look=None, sub=1):
        s.name = name; s.look = L = dict(skin='#c98f6b', iris='#4a2f1c'); L.update(look or {}); s.sub = sub
        s.root = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(s.root)
        M = dict(male=1., muscle=.5, weight=.5, race=(1, 0, 0), ideal=.6, head=1.); M.update(macro or {}); s.M = M
        s._shape(M, shape or {}); s._skeleton(); s._skin(); s._eyes(); s._mouth(); s.garments = []; s.hairs = []
    # ---- shape
    def _shape(s, M, shape):
        V = BASE.copy(); g = {'male': M['male'], 'female': 1-M['male']}; mu, we = M['muscle'], M['weight']
        tw = lambda x, lo, hi: {lo: max(0, 1-2*x), 'average': 1-abs(2*x-1), hi: max(0, 2*x-1)}
        for ge, a in g.items():
            if a <= 0: continue
            for r, b in zip(('caucasian', 'african', 'asian'), M['race']):
                if b: V += a*b*target('macrodetails/%s-%s-young' % (r, ge))
            for k1, w1 in tw(mu, 'min', 'max').items():
                for k2, w2 in tw(we, 'min', 'max').items():
                    if w1*w2 > 0: V += a*w1*w2*target('macrodetails/universal-%s-young-%smuscle-%sweight' % (ge, k1, k2))
            if M['ideal']: V += a*M['ideal']*target('macrodetails/%s-young-averagemuscle-averageweight-idealproportions' % ge)
        for k, w in shape.items():
            for sd in (('l-', 'r-') if 'TI/'+k not in Z.files else ('',)):
                c, n = k.split('/'); V += w*target('%s/%s%s' % (c, sd, n))
        s.V = V; s.headw = np.zeros(len(V))
        desc = {i for i, b in enumerate(BONES) if s._under(b[0], 'head')}
        s.headw = (np.isin(WI, list(desc))*WW).sum(1)
        if M['head'] != 1:                                                    # a slightly larger head reads better on a phone
            c = V[Z['J/joint-head']].mean(0); k = smooth(.0, 1, s.headw)[:, None]; s.V = V+(V-c)*(M['head']-1)*k
    def _under(s, b, top):
        while b:
            if b == top: return True
            b = BONES[BI[b]][1]
        return False
    def _joint(s, d):
        if d['strategy'] == 'CUBE': return s.V[Z['J/'+d['cube_name']]].mean(0)
        if d['strategy'] == 'VERTEX': return s.V[d['vertex_index']]
        return s.V[d['vertex_indices']].mean(0)
    def _skeleton(s):
        s.H = np.array([s._joint(b[2]['head']) for b in BONES]); s.T = np.array([s._joint(b[2]['tail']) for b in BONES]); s.par = [BI.get(b[1], -1) for b in BONES]
        s.hip = (s.H[BI['upperleg01.L']]+s.H[BI['upperleg01.R']])/2; s.arm0 = {}
        for sd in 'LR':
            S, E_, W_ = (s.H[BI[k+'.'+sd]] for k in ('upperarm01', 'lowerarm01', 'wrist')); kn = [s.H[BI['finger%d-1.%s' % (i, sd)]] for i in (2, 3, 5)]
            pn = np.cross(kn[0]-W_, kn[2]-W_)*(-1 if sd == 'L' else 1); pn = norm(pn)       # out of the palm
            tip = s.T[BI['finger3-3.'+sd]]
            if (s.T[BI['finger3-3.'+sd]]-W_)@pn < 0: pn = -pn if False else pn
            s.arm0[sd] = dict(S=S, E=E_, W=W_, fd=norm(kn[1]-W_), pn=pn)
        s.headC = s.H[BI['head']]
    # ---- skin
    def _skin(s):
        L = s.look; q = F('body'); used = np.unique(q[q >= 0]); s.bi = used; mp = -np.ones(len(BASE), int); mp[used] = np.arange(len(used)); s.bmap = mp
        V = s.V; s.T3 = tri(q); s.N = vnormals(V, s.T3); H = V[used]; base = lin(L['skin']); c = np.tile(base, (len(V), 1)); lips = uvmask('lips'); 
        eyeL, eyeR = V[Z['J/joint-l-eye']].mean(0), V[Z['J/joint-r-eye']].mean(0); mouth = V[Z['J/joint-mouth']].mean(0); s.eyec = (eyeL, eyeR); s.mouthc = mouth
        hh = s.headw > .5; s.top = V[used][s.headw[used] > .5][:, 2].max(); ed = np.linalg.norm(eyeL-eyeR); s.ed = ed; ec = (eyeL+eyeR)/2; s.ec = ec
        nose = V[used][np.argmin(np.where((s.headw[used] > .5) & (np.abs(V[used][:, 0]) < .01) & (V[used][:, 2] < ec[2]) & (V[used][:, 2] > mouth[2]), V[used][:, 1], 9))]; s.nosep = nose
        blob = lambda p, r: np.exp(-(((V-p)/r)**2).sum(1))
        red = lin('#b4402e'); ck = sum(blob(np.array([sx*ed*.62, nose[1]+.028, nose[2]+.004]), .026) for sx in (-1, 1)); nz = blob(nose, .016); ear = hh*smooth(.058, .075, np.abs(V[:, 0]))
        k = np.clip(L.get('flush', .16)*ck+.20*nz+.22*ear, 0, .6)[:, None]; c = c*(1-k)+(c*.45+red*.55)*k
        ue = sum(blob(np.array([sx*ed/2, ec[1]-.02, ec[2]-.017]), (.018, .03, .009)) for sx in (-1, 1)); c = c*(1-.22*np.clip(ue, 0, 1)[:, None])
        st = L.get('stubble', 0)
        s.beardm = hh*s._beard(V); c = c*(1-st*s.beardm[:, None])+lin('#2a1d18')*st*s.beardm[:, None]
        sc = hh*s._scalp(V)*L.get('scalp', .75); c = c*(1-sc[:, None])+lin(L.get('scalpcol', '#1d1310'))*sc[:, None]
        lp = lips[:, None]*L.get('lipk', .75); c = c*(1-lp)+lin(L.get('lip', '#a8584c'))*lp
        s.col = c; gl = .50-.10*nz-.16*lips-.05*ck; gl = np.clip(gl+.0, .28, .6); s.gloss = gl
        s.body = mesh(s.name+'_skin', V[used], mp[q], skin_mat(s.name+'_skin'), parent=s.root); attr(s.body, 'paint', c[used]); attr(s.body, 'gloss', gl[used], 'FLOAT'); s._sub(s.body, s.sub)
    def _sub(s, o, n):
        if n: m = o.modifiers.new('sub', 'SUBSURF'); m.levels = m.render_levels = n
    def _beard(s, V):
        """0..1 where a beard grows (jaw, chin, moustache), clean around the lips."""
        m, n = s.mouthc, s.nosep; x = np.abs(V[:, 0]); z = V[:, 2]; y = V[:, 1]; ed = s.ed; ear = .92*ed*1.18
        ey = s.ec[1]; line = np.interp(x, [0, ed*.22, ed*.38, ed*.60], [m[2]+.0165, m[2]+.0135, m[2]+.000, m[2]-.010])+np.interp(y, [ey+.036, ey+.058, ey+.076, ey+.088], [0, .012, .036, .080]); k = smooth(.005, -.005, z-line)*smooth(m[2]-.085, m[2]-.062, z)
        k = k*smooth(s.ec[1]+.104, s.ec[1]+.090, y); lip = np.exp(-(((x)/(ed*.45))**2+((z-m[2])/.0105)**2)**2*1.2)*(y < m[1]+.03); return k*(1-np.clip(lip*1.3, 0, 1))*(1-uvmask('lips'))
    def _scalp(s, V):
        """0..1 where head hair grows."""
        L = s.look; ed, ec, t = s.ed, s.ec, s.top; x = np.abs(V[:, 0]); y = V[:, 1]-ec[1]; z = V[:, 2]; hl = L.get('hairline', .058)
        front = ec[2]+hl-.010*smooth(0, .03, .03-x)*L.get('peak', .3); a = np.interp(y, [-.03, .02, .045, .062, .085, .11, .16], [0, .0, -.028, -.040, -.030, -.085, -.108]); lim = front+a+.012*smooth(.03, .055, x)*(y < .03)
        ear = np.exp(-(((x-.078)/.014)**2+((V[:, 2]-ec[2]+.008)/.032)**2+((y-.088)/.024)**2)); return smooth(-.004, .006, z-lim)*(1-np.clip(ear*1.6, 0, 1))
    # ---- eyes, teeth
    def _eyes(s):
        s.head = bpy.data.objects.new('head', None); bpy.context.scene.collection.objects.link(s.head); s.head.parent = s.root; s.eyes = []
        mats = eye_mats(s.look['iris'])
        for j, g in ((0, 'l'), (1, 'r')):
            v = s.V[np.unique(F('helper-%s-eye' % g))]; c = s.eyec[j]; v = v[np.linalg.norm(v-c, axis=1) < .03]; r = np.median(np.linalg.norm(v-c, axis=1))*s.look.get('eyek', 1.0); seg, ring = 48, 40; P, q, mi, pol = [], [], [], []; ia, pa = R(s.look.get('irisa', 29)), R(s.look.get('pupil', 12.5))
            for i in range(ring+1):
                th = math.pi*(i/ring)**1.35; rr = r*(1+.055*max(0, 1-(th/ia)**2)**1.2 if th < ia else 1)
                for k in range(seg): ph = 2*math.pi*k/seg; P.append((rr*math.sin(th)*math.cos(ph), -rr*math.cos(th), rr*math.sin(th)*math.sin(ph))); pol.append((math.cos(ph), math.sin(ph), min(1, max(0, (th-pa)/(ia-pa)))))
            for i in range(ring):
                th = math.pi*((i+.5)/ring)**1.35
                for k in range(seg): q.append((i*seg+k, i*seg+(k+1) % seg, (i+1)*seg+(k+1) % seg, (i+1)*seg+k)); mi.append(2 if th < pa else 1 if th < ia else 0)
            o = mesh('eye', P, q, list(mats), parent=s.head); o.data.polygons.foreach_set('material_index', mi); attr(o, 'polar', pol, 'FLOAT_VECTOR'); s.eyes.append((o, c, r))
    def _mouth(s):
        s.parts = []
        tm = mat('teeth', '#efe6d6', .22, Subsurface_Weight=.3, Subsurface_Scale=.003, Coat_Weight=.6)[0]; gm = mat('tongue', '#a64a45', .35, Subsurface_Weight=.3, Subsurface_Scale=.004)[0]
        for g, m in (('helper-upper-teeth', tm), ('helper-lower-teeth', tm), ('helper-tongue', gm)): s._part(g, m, 1)
        if s.look.get('lash'):
            lm = mat('lash', '#120c0a', .6)[0]
            for k in 'lr': s._part('helper-%s-eyelashes-%d' % (k, 2 if s.look['lash'] < 1 else 1), lm, 0)
    def _part(s, g, m, sub):
        q = F(g); used = np.unique(q[q >= 0]); mp = -np.ones(len(BASE), int); mp[used] = np.arange(len(used)); o = mesh(g, s.V[used], mp[q], m, parent=s.root); s._sub(o, sub); s.parts.append((o, used)); return o
    # ---- clothes: the CC0 'tights' shell, cut and let out
    def garment(s, col, kind='tee', ease=.012, sleeve=.55, neck=.0, hem=-.05, mat_=None, col2=None, strap=None, **k_):
        q = F('helper-tights'); used = np.unique(q); V = s.V; T = tri(q); n = vnormals(V, T); keep = np.ones(len(V), bool); zc = V[:, 2]
        arm = np.zeros(len(V))
        for sd in 'LR':
            A = s.arm0[sd]; d = A['E']-A['S']; t = ((V-A['S'])@d)/(d@d); w = (np.isin(WI, [i for i, b in enumerate(BONES) if s._under(b[0], 'upperarm01.'+sd)])*WW).sum(1); arm = np.maximum(arm, np.where(w > .35, t, 0)); 
        nk = s.H[BI['neck01']]; ctr = np.abs(V[:, 0]); tilt = R(k_.get('tilt', 27)); pn_ = np.array([0, -math.sin(tilt), math.cos(tilt)]); y0 = V[s.bi][(np.abs(V[s.bi][:, 2]-nk[2]) < .02) & (np.abs(V[s.bi][:, 0]) < .05)][:, 1].mean()
        cut = -((V-np.array([0, y0, nk[2]-.022+neck]))@pn_)                     # >0 is cloth: distance under the collar's plane
        if k_.get('v'): cut = np.minimum(cut, np.where(V[:, 1] < nk[1], (ctr-(V[:, 2]-(nk[2]-k_['v']))*.42), 9))
        if strap: cut = np.minimum(cut, np.where(zc > nk[2]-strap[2]-.03, np.minimum(np.maximum(ctr-strap[0], (nk[2]-strap[2])-zc), np.maximum(strap[1]-ctr, (nk[2]-strap[2]-.035)-zc)), 9))
        sl = (sleeve-arm)*.27 if sleeve else np.where(arm > 0, -arm*.27+.004, 9)
        cut = np.minimum(np.minimum(cut, sl), zc-(s.hip[2]+hem)); keep &= cut > -.045
        fk = q[keep[q].all(1)]; used = np.unique(fk); mp = -np.ones(len(V), int); mp[used] = np.arange(len(used))
        G = V[used]+n[used]*ease; tors = smooth(.35, .0, arm[used])
        if kind != 'tight':                                                   # hang straight from the chest / shoulder blades
            zz = G[:, 2]; ch = nk[2]-.17; cx = np.array([0, nk[1]*.0+V[used][:, 1].mean(), 0]); below = smooth(ch, ch-.18, zz)*tors
            r = np.abs(G[:, 0]); lim = np.percentile(np.abs(G[(np.abs(zz-ch) < .03) & (tors > .9)][:, 0]), 96) if ((np.abs(zz-ch) < .03) & (tors > .9)).any() else .16
            G[:, 0] *= 1+below*np.clip(lim*.98/np.maximum(np.abs(G[:, 0]).max()*0+np.interp(zz, [ch-.4, ch], [lim*.86, lim]), .05)-1, 0, .25)
            fr = G[(np.abs(zz-ch) < .03) & (tors > .9)][:, 1]; y0, y1 = (fr.min(), fr.max()) if len(fr) else (-.1, .1); mid = (y0+y1)/2; dy = G[:, 1]-mid; want = np.where(dy < 0, y0-mid, y1-mid); G[:, 1] += below*(want-dy)*.35*np.clip(np.abs(dy)/.07, 0, 1)
        # folds: long soft waves, stronger low on the torso and round the armpit
        rs = np.random.RandomState(abs(hash(s.name)) % 999 if False else sum(map(ord, s.name))); fz = 0
        for a in range(7):
            k = rs.randn(3)*(34, 30, 13); fz = fz+np.sin(G@k+rs.rand()*6.3)*rs.uniform(.4, 1)
        G += n[used]*(fz*.0032*(.35+.65*smooth(nk[2]-.08, nk[2]-.30, G[:, 2])))[:, None]*(1.0 if kind != 'tight' else .3)
        m = mat_ or cloth_mat(s.name+'_cloth', col, col2=col2); o = mesh(s.name+'_top', G, mp[fk], m, parent=s.root); attr(o, 'cut', cut[used], 'FLOAT'); md = o.modifiers.new('so', 'SOLIDIFY'); md.thickness = .0035; md.offset = 1; s._sub(o, 2)
        D = np.zeros((len(V), 3)); D[used] = G-V[used]; s.garments.append([o, used, D[used], mp[fk]])
        # skin that the cloth hides: taken out, so that it never pokes through
        from mathutils.kdtree import KDTree
        kd = KDTree(len(used)); [kd.insert(V[u], i) for i, u in enumerate(used)]; kd.balance(); edge = s._edge(fk); ek = KDTree(max(1, len(edge))); [ek.insert(V[u], i) for i, u in enumerate(edge)]; ek.balance()
        hid = np.zeros(len(V), bool)
        for u in s.bi:
            if s.headw[u] > .3: continue
            d = kd.find(V[u])[2]
            if d < .022 and cut[used[kd.find(V[u])[1]]] > .022: hid[u] = True
        s.hid = getattr(s, 'hid', np.zeros(len(V), bool)) | hid; return o
    def pants(s, col, ease=.014, ankle=.10):
        q = F('helper-tights'); V = s.V; n = vnormals(V, tri(q)); leg = np.isin(WI, [i for i, b in enumerate(BONES) if s._under(b[0], 'upperleg01.L') or s._under(b[0], 'upperleg01.R') or b[0] in ('root', 'pelvis.L', 'pelvis.R', 'spine05')]); w = (leg*WW).sum(1); foot = s.H[BI['foot.L']][2]
        k = (V[:, 2] < s.hip[2]+.10) & (V[:, 2] > foot+ankle*.5) & (w > .4); fk = q[k[q].all(1)]; used = np.unique(fk); mp = -np.ones(len(V), int); mp[used] = np.arange(len(used)); d = n[used]*(ease+.022*smooth(s.hip[2]-.25, foot, V[used][:, 2]))[:, None]
        o = mesh(s.name+'_pants', V[used]+d, mp[fk], cloth_mat(s.name+'_pants', col), parent=s.root); attr(o, 'cut', np.ones(len(used)), 'FLOAT'); s._sub(o, 1); s.legs = [o, used, d, None]; from mathutils.kdtree import KDTree; kd = KDTree(len(used)); [kd.insert(V[u], i) for i, u in enumerate(used)]; kd.balance(); hid = np.zeros(len(V), bool)
        for u in s.bi:
            if V[u][2] < s.hip[2]+.04 and V[u][2] > foot+.10 and w[u] > .4 and kd.find(V[u])[2] < .03: hid[u] = True
        s.hid = getattr(s, 'hid', np.zeros(len(V), bool)) | hid
        sh = mat(s.name+'_shoe', '#d9d4c8', .7)[0]; bq = F('body'); fz = np.unique(bq[(V[bq.clip(0)][:, :, 2] < foot+.035).all(1)]); mp = -np.ones(len(V), int); mp[fz] = np.arange(len(fz)); fq = bq[np.isin(bq, fz).all(1)]; dd = s.N[fz]*.010; so = mesh(s.name+'_shoe', V[fz]+dd, mp[fq], sh, parent=s.root); s._sub(so, 2); s.shoe = [so, fz, dd, None]
    def _edge(s, q):
        from collections import Counter
        c = Counter(tuple(sorted((int(a[i]), int(a[(i+1) % 4])))) for a in q for i in range(4)); return sorted({v for e, k in c.items() if k == 1 for v in e})
    def finish(s):
        """call once after the clothes: drops the hidden skin faces."""
        if not hasattr(s, 'hid'): return
        f = HERE+'/drape_%s.npz' % s.name; s.draped = []
        if os.path.exists(f):
            d = np.load(f); ob = s.garments[0][0]; m = ob.data.materials[0]; bpy.data.objects.remove(ob); s.garments = []; o = mesh(s.name+'_top', d['X'], d['F'], m, parent=s.root); attr(o, 'cut', d['cut'], 'FLOAT'); md = o.modifiers.new('so', 'SOLIDIFY'); md.thickness = .0035; md.offset = 1; s._sub(o, 1); s.draped = [(o, d['X'].astype(float), d['W'].astype(float), d['act'])]
        import bmesh
        me = s.body.data; bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); h = s.hid[s.bi]; bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(h[v.index] for v in f.verts)], context='FACES_ONLY'); bm.to_mesh(me); bm.free()
    # ---- hair: real strands
    def strands(s, count, length, comb, mask, material, radius=.00007, segs=7, clump=.5, nclump=260, curl=0., curlf=60., lift=.35, jitter=.18, grav=.25, seed=1, deform=False, inset=.0, taper=.35, keepout=.0025):
        """count strands on the faces where mask(V)>random. comb(p, n)->direction field (N,3). length(p)->m."""
        rs = np.random.RandomState(seed); V = s.V; T = s.T3[(s.headw[s.T3] > .5).all(1)]; mk = mask(V); a = np.linalg.norm(np.cross(V[T[:, 1]]-V[T[:, 0]], V[T[:, 2]]-V[T[:, 0]]), axis=1)*mk[T].mean(1); a = a/a.sum()
        f = rs.choice(len(T), count, p=a); u, v = rs.rand(2, count); fl = u+v > 1; u[fl], v[fl] = 1-u[fl], 1-v[fl]; bc = np.stack([1-u-v, u, v], 1); P0 = (V[T[f]]*bc[..., None]).sum(1); n = norm((s.N[T[f]]*bc[..., None]).sum(1))
        ok = rs.rand(count) < np.clip((mk[T[f]]*bc).sum(1)*1.4, 0, 1); f, bc, P0, n = f[ok], bc[ok], P0[ok], n[ok]; N_ = len(P0); Lh = length(P0)*(1+rs.randn(N_)*jitter*.6); Lh = np.clip(Lh, .001, None)
        cid = rs.choice(N_, min(nclump, N_), replace=False); from scipy.spatial import cKDTree; near = cKDTree(P0[cid]).query(P0)[1]; g = cid[near]
        skull = cKDTree(V[s.bi][s.headw[s.bi] > .5]); sv = V[s.bi][s.headw[s.bi] > .5]; sn = s.N[s.bi][s.headw[s.bi] > .5]
        pts = [P0-n*inset]; d = norm(n*lift+comb(P0, n)+rs.randn(N_, 3)*jitter); st = (Lh/segs)[:, None]; ph = rs.rand(N_)*6.28; phc = ph[g]*(1-.15)+ph*.15
        for k in range(1, segs+1):
            p = pts[-1]+d*st; nn, ii = skull.query(p); off = ((p-sv[ii])*sn[ii]).sum(1); push = np.clip(keepout*min(1, k/2)-off, 0, None)*(nn < .05); p = p+sn[ii]*push[:, None]; pts.append(p)
            d = norm(d*.62+comb(p, sn[ii])*.38+np.array([0, 0, -1])*grav*k/segs+rs.randn(N_, 3)*jitter*.35)
        X = np.stack(pts, 1); t = np.linspace(0, 1, segs+1)[None, :, None]
        if clump: X = X+(X[g]-X[g][:, :1]+P0[g][:, None]*0+X[g][:, :1]-X)*(clump*t**1.4)*(np.linalg.norm(P0-P0[g], axis=1) < .03)[:, None, None]
        if curl:
            ax = norm(X[:, -1]-X[:, 0]); e1 = norm(np.cross(ax, np.array([.3, .5, .8]))); e2 = np.cross(ax, e1); an = phc[:, None]+(t[..., 0]*Lh[:, None])*curlf*6.283; amp = curl*np.minimum(1, t[..., 0]*3)*(1+.25*rs.randn(N_, 1))
            X = X+(np.cos(an)[..., None]*e1[:, None]+np.sin(an)[..., None]*e2[:, None])*amp[..., None]
        hc = bpy.data.hair_curves.new(s.name+'_hair'); hc.add_curves([segs+1]*N_); hc.attributes['position'].data.foreach_set('vector', (X-s.headC).astype(np.float32).ravel()) if 'position' in hc.attributes else None
        ra = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', np.tile(radius*(1-(1-taper)*np.linspace(0, 1, segs+1)**2), N_).astype(np.float32))
        o = bpy.data.objects.new(s.name+'_hair', hc); bpy.context.scene.collection.objects.link(o); hc.materials.append(material); o.parent = s.head; s.hairs.append((o, X-s.headC, T[f], bc) if deform else (o, None, None, None)); return o
    def strands_fine(s, count, length, comb, mask, material, radius=.00006, segs=4, seed=1, clump=.15, jitter=.22, lift=.35, grav=.1):
        """short face hair (brows, beard): the mask is tested at every root, and the strands ride on the moving skin."""
        rs = np.random.RandomState(seed); V = s.V; T = s.T3[(s.headw[s.T3] > .5).all(1)]; a = np.linalg.norm(np.cross(V[T[:, 1]]-V[T[:, 0]], V[T[:, 2]]-V[T[:, 0]]), axis=1); cen = V[T].mean(1); a = a*(cen[:, 1] < s.ec[1]+.13); a = a/a.sum(); X = []; N_ = 0
        F_, B_ = [], []
        while N_ < count:
            f = rs.choice(len(T), 60000, p=a); r = np.sqrt(rs.rand(60000)); q = rs.rand(60000); bc = np.stack([1-r, r*(1-q), r*q], 1); p = (V[T[f]]*bc[..., None]).sum(1); ok = rs.rand(60000) < mask(p) if mask.__name__ != '_beard' else rs.rand(60000) < (mask(V)[T[f]]*bc).sum(1)
            F_.append(f[ok]); B_.append(bc[ok]); N_ += ok.sum(); 
            if ok.sum() == 0: break
        f, bc = np.concatenate(F_)[:count], np.concatenate(B_)[:count]; N_ = len(f); P0 = (V[T[f]]*bc[..., None]).sum(1); n = norm((s.N[T[f]]*bc[..., None]).sum(1)); Lh = length(P0)*(1+rs.randn(N_)*.2); pts = [P0-n*.0004]; d = norm(n*lift+comb(P0, n)+rs.randn(N_, 3)*jitter)
        for k in range(segs): pts.append(pts[-1]+d*(Lh/segs)[:, None]); d = norm(d+comb(P0, n)*.35+n*.05)
        X = np.stack(pts, 1); hc = bpy.data.hair_curves.new(s.name+'_fh'); hc.add_curves([segs+1]*N_); hc.attributes['position'].data.foreach_set('vector', (X-s.headC).astype(np.float32).ravel()); ra = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', np.tile(radius*(1-.7*np.linspace(0, 1, segs+1)), N_).astype(np.float32))
        o = bpy.data.objects.new(s.name+'_fh', hc); bpy.context.scene.collection.objects.link(o); hc.materials.append(material); o.parent = s.head; s.hairs.append((o, X-s.headC, T[f], bc)); return o
    # -------------------------------------------------------------------------------------------- acting
    def place(s, loc, yaw=0, scale=1.): s.root.location = loc; s.root.rotation_euler = (0, 0, R(yaw)); s.root.scale = (scale,)*3
    def pose(s, P):
        Dl = [np.eye(3)]*len(BONES); get = lambda k: P.get(k, (0, 0, 0)); sp = np.array(get('spine'), float)/3
        for b in ('spine04', 'spine03', 'spine02'): Dl[BI[b]] = eul(*sp)
        ck = np.array(get('chest'), float)
        if ck.any(): Dl[BI['spine01']] = eul(*ck)
        nk = np.array(get('neck'), float)/3
        for b in ('neck01', 'neck02', 'neck03'): Dl[BI[b]] = eul(*nk)
        Dl[BI['head']] = eul(*get('head'))
        for sd, sx in (('L', 1), ('R', -1)):
            th = P.get('leg'+sd, (80, 8, 80)); Dl[BI['upperleg01.'+sd]] = rot((0, 0, 1), sx*th[1])@rot((1, 0, 0), -th[0]); Dl[BI['lowerleg01.'+sd]] = rot((1, 0, 0), th[2]); sh = P.get('shrug'+sd, P.get('shrug', 0)); Dl[BI['clavicle.'+sd]] = rot((0, 1, 0), -sx*sh)@rot((0, 0, 1), sx*P.get('fwd'+sd, 0)*-1)
        n = len(BONES); D = [None]*n; p = np.zeros((n, 3)); o = s.H-s.hip
        def fk(i, L=None):
            q = s.par[i]
            if q < 0: D[i] = Dl[i]; p[i] = o[i]
            else: D[i] = D[q]@Dl[i] if L is None else L; p[i] = p[q]+D[q]@(o[i]-o[q])
        over = {}
        for i in range(n):
            nm = BONES[i][0]; q = s.par[i]
            if q >= 0: p[i] = p[q]+D[q]@(o[i]-o[q])
            if nm in over: D[i] = over[nm]; continue
            if nm[:-1] == 'upperarm01.' and P.get('hand'+nm[-1]): s._arm(nm[-1], P['hand'+nm[-1]], p[i], over, D[q]); D[i] = over[nm]; continue
            fk(i)
        D = np.array(D); s.D, s.p = D, p
        X = s.V.copy(); fc = P.get('face') or {}
        for k, w in fc.items():
            if w:
                for kk in ((k,) if k in FUD else (k+'Left', k+'Right')): i, d = FUD[kk]; X[i] += w*d
        if P.get('puff'):                                                       # a cheek full of food: side, amount
            for sx, a in P['puff']: c = np.array([sx*s.ed*.70, s.mouthc[1]+.030, s.mouthc[2]+.012]); g = np.exp(-(((X-c)/(.021, .026, .022))**2).sum(1))*(s.headw > .5); X += s.N*0+np.array([sx*.86, -.45, -.05])*(g*a)[:, None]
        s.Xr = X; Y = s._lbs(X, np.arange(len(X)))
        s._set(s.body, Y[s.bi]); [s._set(ob, Y[u]) for ob, u in s.parts]
        for ob, u, d, _ in s.garments+[x for x in (getattr(s, 'legs', None), getattr(s, 'shoe', None)) if x]: s._set(ob, s._lbs(s.V[u]+d, u))
        h = BI['head']; M4 = np.eye(4); M4[:3, :3] = D[h]; M4[:3, 3] = p[h]; s.head.matrix_local = Matrix(M4.tolist()); s.Mh = M4
        gz = P.get('gaze', (0, 0)); gz = gz if isinstance(gz[0], (tuple, list)) else (gz, gz)
        for (ob, c, r), g in zip(s.eyes, gz): ob.location = c-s.headC; ob.rotation_euler = (R(-g[1]), 0, R(g[0]))
        for ob, X_, W_, act in getattr(s, 'draped', []):
            o_ = s.H-s.hip; Mx = np.einsum('nb,bij->nij', W_, s.D[act]); tr_ = W_@(s.p[act]-np.einsum('bij,bj->bi', s.D[act], o_[act])); s._set(ob, np.einsum('nij,nj->ni', Mx, X_-s.hip)+tr_)
        for ob, X0, tr, bc in s.hairs:
            if X0 is None: continue
            dl = ((X[tr]-s.V[tr])*bc[..., None]).sum(1); ob.data.attributes['position'].data.foreach_set('vector', (X0+dl[:, None]).astype(np.float32).ravel()); ob.data.update_tag()
    def _lbs(s, X, u):
        Q = X-s.H[0]*0-s.hip; o = s.H-s.hip; y = np.zeros_like(X)
        for k in range(WI.shape[1]): b = WI[u, k]; w = WW[u, k]; y += w[:, None]*(np.einsum('nij,nj->ni', s.D[b], Q-o[b])+s.p[b])
        return y
    def _set(s, ob, Y): ob.data.vertices.foreach_set('co', Y.astype(np.float32).ravel()); ob.data.update()
    def _arm(s, sd, H, S, over, Dsh):
        A = s.arm0[sd]; sx = 1 if sd == 'L' else -1; W = np.asarray(H['at'], float); l1, l2 = np.linalg.norm(A['E']-A['S']), np.linalg.norm(A['W']-A['E']); d = W-S; L = np.linalg.norm(d); Lm = min(L, (l1+l2)*.995); d = d/L; W = S+d*Lm
        a = (l1*l1-l2*l2+Lm*Lm)/(2*Lm); h = math.sqrt(max(0, l1*l1-a*a)); pole = np.asarray(H.get('pole', (sx*.8, .35, -.75)), float); pp = norm(pole-d*(pole@d)); E_ = S+d*a+pp*h
        u0, f0 = norm(A['E']-A['S']), norm(A['W']-A['E']); fwd = np.array([0, -1., 0]); u1, f1 = norm(E_-S), norm(W-E_)
        n0 = norm(np.cross(u0, fwd)); n1 = np.cross(u1, f1); n1 = norm(n1) if np.linalg.norm(n1) > 1e-4 else n0; Du = frame(u1, n1)@frame(u0, n0).T; Dw = frame(f1, n1)@frame(f0, n0).T
        fd = norm(np.asarray(H.get('dir', f1), float)); pn = np.asarray(H.get('palm', (0, 0, -1)), float); Dh = frame(fd, pn)@frame(A['fd'], A['pn']).T
        rel = Matrix((Dh@Dw.T).tolist()).to_quaternion(); ax = Vector(f1); tw = 2*math.atan2(Vector((rel.x, rel.y, rel.z)).dot(ax), rel.w); tw = (tw+math.pi) % (2*math.pi)-math.pi; Tw = lambda k: np.array(Matrix.Rotation(tw*k, 3, ax))
        over['upperarm01.'+sd] = Dsh@(np.eye(3)*0)+Du; over['upperarm02.'+sd] = Du; over['lowerarm01.'+sd] = Tw(.25)@Dw; over['lowerarm02.'+sd] = Tw(.7)@Dw; over['wrist.'+sd] = Dh
        c = H.get('curl', .25); c = c if isinstance(c, (list, tuple)) else (c*.6,)+(c,)*4; sprd = H.get('spread', 0)
        for i in range(1, 6):
            if i > 1: over['metacarpal%d.%s' % (i-1, sd)] = Dh
            b1, b3 = s.H[BI['finger%d-1.%s' % (i, sd)]], s.T[BI['finger%d-3.%s' % (i, sd)]]; fdir = norm(b3-b1); axis = norm(np.cross(fdir, A['pn'])) if i > 1 else norm(np.cross(fdir, norm(A['pn']+.9*norm(s.H[BI['finger5-1.'+sd]]-b1)))); acc = np.eye(3)
            if i > 1 and sprd: acc = np.array(Matrix.Rotation(R(sprd*(i-3.5)*sx), 3, Vector(A['pn'])))
            for j, ang in enumerate((62, 88, 55) if i > 1 else (22, 38, 48)): acc = acc@np.array(Matrix.Rotation(R(ang*c[i-1]), 3, Vector(axis))); over['finger%d-%d.%s' % (i, j+1, sd)] = Dh@acc
        s.hand = getattr(s, 'hand', {}); s.hand[sd] = (W, Dh)
    def hand_matrix(s, sd):
        """4x4 of the hand in the person's space: columns = finger direction, palm normal, side."""
        W, Dh = s.hand[sd]; A = s.arm0[sd]; F_ = frame(Dh@A['fd'], Dh@A['pn']); M = np.eye(4); M[:3, :3] = F_; M[:3, 3] = W; return M
