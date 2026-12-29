"""Adult characters in Blender: skin, eyes, hair strands, clothes. Shape from bake.py (MakeHuman, CC0), posed here with plain linear skinning.
Axes: metres, Z up, the person faces -Y, his left is +X. Bone angles are degrees about the world axes of the rest pose (A-pose)."""
import bpy, math, os, random
import numpy as np
from mathutils import Vector, Matrix, Euler
R = math.radians
PEOPLE_DIR = os.environ.get('PEOPLE', '/tmp/w/people')
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]; return tuple(((x+.055)/1.055)**2.4 if x > .04045 else x/12.92 for x in c)+(1.,)
def rot(rx=0, ry=0, rz=0):
    """rx then ry then rz, about fixed axes."""
    return np.array(Euler((R(rx), R(ry), R(rz)), 'XYZ').to_matrix())
def between(a, b):
    return np.array(Vector(a).rotation_difference(Vector(b)).to_matrix())
_m = {}
def mat(name, col, rough=.6, bump=0., scale=60., sss=0., metal=0., coat=0., emit=0., spec=.5, attr=False, sheen=0., detail=4, var=0., wr=0., ws=(9, 9, 3.2)):
    k = (name, col, rough, bump, scale, sss, metal, coat, emit, attr, sheen, wr, ws)
    if k in _m:
        try: _m[k].name; return _m[k]
        except ReferenceError: pass
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; I = b.inputs
    I['Base Color'].default_value = lin(col); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['Coat Weight'].default_value = coat; I['Specular IOR Level'].default_value = spec
    if sss: I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = (1., .35, .2); I['Subsurface Scale'].default_value = .012
    if sheen: I['Sheen Weight'].default_value = sheen; I['Sheen Roughness'].default_value = .5
    if emit: I['Emission Color'].default_value = lin(col); I['Emission Strength'].default_value = emit
    src = None
    if attr: a = N.new('ShaderNodeAttribute'); a.attribute_name = 'paint'; src = a.outputs['Color']; L.new(src, I['Base Color'])
    if bump or var:
        tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; L.new(tc.outputs['Object'], n.inputs['Vector'])
        if bump: bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .004; L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], I['Normal'])
        if var:
            mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = var; mx.inputs[6].default_value = lin(col)
            if src: L.new(src, mx.inputs[6])
            L.new(n.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], I['Base Color'])
    if wr: wrinkle(m, wr, ws)
    _m[k] = m; return m
def wrinkle(m, k=1., ws=(9, 9, 3.2)):
    """cloth folds as bump, in rest space, on top of whatever bump is there."""
    N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; at = N.new('ShaderNodeAttribute'); at.attribute_name = 'rest'; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = ws; L.new(at.outputs['Vector'], mp.inputs[0])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 2.2; n.inputs['Distortion'].default_value = .9; L.new(mp.outputs[0], n.inputs['Vector'])
    r = N.new('ShaderNodeMath'); r.operation = 'SUBTRACT'; r.inputs[1].default_value = .5; L.new(n.outputs[0], r.inputs[0]); a = N.new('ShaderNodeMath'); a.operation = 'ABSOLUTE'; L.new(r.outputs[0], a.inputs[0]); p = N.new('ShaderNodeMath'); p.operation = 'POWER'; p.inputs[1].default_value = 1.15; L.new(a.outputs[0], p.inputs[0])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = min(1, .75*k); bp.inputs['Distance'].default_value = .09*k; L.new(p.outputs[0], bp.inputs['Height']); old = b.inputs['Normal'].links
    if old: L.new(old[0].from_socket, bp.inputs['Normal'])
    L.new(bp.outputs[0], b.inputs['Normal'])
def meshob(name, V, F, m=None, smooth=True, parent=None):
    me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(V, float).tolist(), [], [list(dict.fromkeys(map(int, f))) for f in F]); me.update()
    if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.parent = parent
    if m: me.materials.append(m)
    return o
def compact(F):
    u = np.unique(F); mp = np.full(u.max()+1, -1); mp[u] = np.arange(len(u)); return u, mp[F]
def neighbours(n, F):
    from scipy.sparse import coo_matrix
    a = np.concatenate([F[:, i] for i in range(4)]); b = np.concatenate([F[:, (i+1) % 4] for i in range(4)]); k = a != b; a, b = a[k], b[k]
    A = coo_matrix((np.ones(len(a)*2), (np.r_[a, b], np.r_[b, a])), shape=(n, n)).tocsr(); A.data[:] = 1; return A
def normals(V, F):
    a, b, c, d = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]], V[F[:, 3]]; fn = np.cross(c-a, d-b); N = np.zeros_like(V)
    for i in range(4): np.add.at(N, F[:, i], fn)
    return N/np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
def grid_noise(P, f, seed=0):
    """cheap smooth noise -1..1 from a few sines, same on every machine."""
    r = np.random.default_rng(seed); s = 0
    for _ in range(7): d = r.normal(size=3); d /= np.linalg.norm(d); s = s+np.sin(P@d*f*r.uniform(.6, 1.5)+r.uniform(0, 6.28))
    return s/7*1.6

class Human:
    def __init__(s, who, skin='#c98f68', iris='#4a2f1b', lashes=False, stubble=0., stubcol='#1d1411', loc=(0, 0, 0), yaw=0, scale=1., name=None, sub=1):
        z = np.load(f'{PEOPLE_DIR}/{who}.npz'); s.z = z; s.name = name or who; s.P0 = z['P'].astype(np.float64); s.W = z['W'].astype(np.float64); s.W /= np.maximum(s.W.sum(1, keepdims=True), 1e-9)
        s.B = {b: i for i, b in enumerate(z['bones'])}; s.par = z['parent']; s.J = z['head'].astype(float); s.E = z['tail'].astype(float); s.fu = {n: i for i, n in enumerate(z['fu'])}; s.fi, s.fv, s.fo = z['fu_i'], z['fu_v'].astype(float), z['fu_o']
        s.root = bpy.data.objects.new(s.name, None); bpy.context.scene.collection.objects.link(s.root); s.root.location = loc; s.root.rotation_euler = (0, 0, R(yaw)); s.root.scale = (scale,)*3
        s.layers = []; s.rigid = []; s.skin = skin; s.hide = np.zeros(len(s.P0), bool)
        s.face = {}; s.bone = {}; s.gaze = (0, 0); s.off = np.zeros(3); s.ik = {}
        s.stub = (stubble, stubcol); s.sub = sub; s.lashes = lashes; s.lipc = ('#a04a3c', .55) if lashes is True else ('#a3604a', .34); s._body(sub); s._eyes(iris); s._mouth()
    # ------------------------------------------------------------ geometry
    def layer(s, name, idx, F, m, extra=None, sub=1, W=None, rest=None, thick=0.):
        """idx: base-mesh vertices this layer follows (weights, face units); rest: its own rest shape."""
        V = s.P0[idx] if rest is None else rest; o = meshob(s.name+'_'+name, V, F, m, parent=s.root)
        if thick: md = o.modifiers.new('t', 'SOLIDIFY'); md.thickness = thick; md.offset = 1
        if sub: md = o.modifiers.new('s', 'SUBSURF'); md.levels = md.render_levels = sub
        at = o.data.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', np.asarray(V, np.float32).ravel())
        s.layers.append(dict(o=o, idx=idx, V=V.copy(), W=s.W[idx] if W is None else W)); return o
    def _body(s, sub):
        F = s.z['F_body']; s.bodyF = F; u, f = compact(F); s.bu = u
        s.sk = mat('skin'+s.name, s.skin, .50, .30, 520, .22, attr=True, spec=.38, detail=5); s.bo = s.layer('body', u, f, s.sk, sub=sub); s.paint()
    def hide_body(s, cond):
        """drop skin faces hidden under clothes (cond on rest positions), so nothing pokes through."""
        me = s.bo.data; V = s.P0[s.bu]; k = cond(V); import bmesh; bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(k[v.index] for v in f.verts)], context='FACES_ONLY'); bm.to_mesh(me); bm.free()
    def paint(s):
        P = s.P0[s.bu]; J = s.J[s.B['head']]; x, y, z = P.T; base = np.array(lin(s.skin)[:3]); c = np.tile(base, (len(P), 1)); red = np.array(lin('#b8452e')[:3])
        eye = s.P0[np.unique(s.z['F_helper-l-eye'])].mean(0); mo = s.P0[np.unique(s.z['F_helper-upper-teeth'])].mean(0); s.eyec = eye; s.mouthc = mo
        g = lambda cx, cy, cz, r, rz=None: np.exp(-(((np.abs(x)-cx)/r)**2+((y-cy)/(r*1.5))**2+((z-cz)/(rz or r))**2))
        fy = y[(np.abs(x) < .02) & (np.abs(z-eye[2]) < .05)].min(); nz = (eye[2]*.45+mo[2]*.55)
        def tint(k, col, a):
            nonlocal c; k = (k*a)[:, None]; c = c*(1-k)+np.array(lin(col)[:3])*k
        front = np.clip((eye[1]+.03-y)/.03, 0, 1)
        tint(g(0, fy, nz+.012, .016, .02), '#b5533c', .38); tint(g(.040, eye[1]-.01, nz+.004, .024)*front, '#b8503a', .30)               # nose, cheeks
        head = s.W[s.bu][:, s.B['head']]; tint(np.clip((np.abs(x)-.072)/.01, 0, 1)*np.clip(1-np.abs(z-nz-.02)/.05, 0, 1)*(head > .6)*(y > eye[1]+.05), '#b5513a', .28)
        tint(g(.033, eye[1]-.015, eye[2]-.012, .015, .008)*front, '#6b3d38', .30); tint(g(.032, eye[1]-.015, eye[2]+.010, .018, .007)*front, '#7a4a38', .22)
        tint(g(.032, eye[1]-.018, eye[2]+.0045, .015, .0022)*front, '#20120d', .55)
        lip = np.exp(-((np.abs(x)/.026)**4+((z-mo[2]+.002)/.0085)**2))*(y < mo[1]+.004)*(head > .5); tint(lip, s.lipc[0], s.lipc[1])
        if s.lashes != True:                                                                                                              # short sides: the scalp under the hair is dark and fades out to the neck and temples
            hl = z-(eye[2]+.058+.014*np.clip((np.abs(x)-.030)/.02, 0, 1)*np.clip((eye[1]+.055-y)/.03, 0, 1))+.62*np.maximum(0, y-eye[1]-.035); bk = np.clip((y-eye[1]-.040)/.030, 0, 1); q = np.clip((hl+.052*bk)/(.004+.040*bk), 0, 1); tint(q*q*(3-2*q)*(head > .5), '#1c110b', .88)
        a, col = s.stub
        if a:                                                                                                                             # beard shadow
            jaw = np.clip((nz+.004-z)/.034, 0, 1)**1.2*np.clip((J[1]+.02-y)/.03, 0, 1)*np.clip((z-(mo[2]-.085))/.02, 0, 1)*(head > .35); jaw *= 1-.9*np.exp(-((np.abs(x)/.027)**4+((z-mo[2]+.002)/.0085)**2))
            side = np.clip((np.abs(x)-.048)/.018, 0, 1)*np.clip((eye[2]-z)/.01, 0, 1)*(y < J[1]+.02)*(y > J[1]-.05)*(head > .5); k = np.clip(np.maximum(jaw, side*.8), 0, 1); s.beardk = k; tint(k, col, a)
        n = grid_noise(P, 60, 3)*.05+grid_noise(P, 170, 5)*.03; c = np.clip(c*(1+n[:, None]), 0, 1)
        me = s.bo.data; at = me.color_attributes.get('paint') or me.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1))], 1).ravel().astype(np.float32))
    def _eyes(s, iris):
        s.eyes = []; W_ = mat('sclera', '#e9e2d8', .25, coat=.6, sss=.15); I_ = s._irismat(iris); K = mat('pupil', '#050505', .2, coat=1.); C_ = s._cornea()
        for side, sx in (('l', 1), ('r', -1)):
            P = s.P0[np.unique(s.z[f'F_helper-{side}-eye'])]; c = (P.max(0)+P.min(0))/2; r = (P[:, 0].max()-P[:, 0].min())/2; n, m = 40, 48; v = []; f = []; mi = []
            for j in range(m+1):
                th = math.pi*j/m; dip = .10*max(0, 1-(th/R(24))**2) if th < R(24) else 0
                for i in range(n): ph = 2*math.pi*i/n; q = r*(1-dip); v.append((q*math.sin(th)*math.cos(ph), -q*math.cos(th), q*math.sin(th)*math.sin(ph)))
            for j in range(m):
                d = 180*(j+.5)/m
                for i in range(n): f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i)); mi.append(2 if d < 10.5 else 1 if d < 27 else 0)
            o = meshob('eye', v, f, W_, parent=s.root); o.data.materials.append(I_); o.data.materials.append(K); o.data.polygons.foreach_set('material_index', mi)
            v2 = [(r*1.012*(1+.07*max(0, 1-(th/R(30))**2))*math.sin(th)*math.cos(p), -r*1.012*(1+.07*max(0, 1-(th/R(30))**2))*math.cos(th), r*1.012*(1+.07*max(0, 1-(th/R(30))**2))*math.sin(th)*math.sin(p)) for th in np.linspace(0, R(80), 20) for p in np.linspace(0, 2*math.pi, 40, endpoint=False)]
            k = meshob('cornea', v2, [(j*40+i, j*40+(i+1) % 40, (j+1)*40+(i+1) % 40, (j+1)*40+i) for j in range(19) for i in range(40)], C_, parent=o); k.visible_shadow = False
            s.eyes.append((o, c, sx))
        if not s.lashes: return
        lash = mat('lash', '#0d0908' if s.lashes is True else '#1a100b', .6)
        F = np.concatenate([s.z[f'F_helper-{a}-eyelashes-{b}'] for a in 'lr' for b in ('12' if s.lashes is True else '2')]); u, f = compact(F); s.layer('lash', u, f, lash, sub=0)
    def _irismat(s, col):
        m = bpy.data.materials.new('iris'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 900; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, .1, 1)
        L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector']); r = N.new('ShaderNodeValToRGB'); c = np.array(lin(col)[:3]); r.color_ramp.elements[0].color = (*(c*.45), 1); r.color_ramp.elements[1].color = (*np.minimum(1, c*2.2), 1); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .7; L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .35; return m
    def _cornea(s):
        m = bpy.data.materials.new('cornea'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); t = N.new('ShaderNodeBsdfTransparent'); g = N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .03; fr = N.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.4; mx = N.new('ShaderNodeMixShader'); L.new(fr.outputs[0], mx.inputs[0]); L.new(t.outputs[0], mx.inputs[1]); L.new(g.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], o.inputs[0]); return m
    def _mouth(s):
        for k, col in (('upper-teeth', '#e6dccb'), ('lower-teeth', '#e0d5c3'), ('tongue', '#a8504a')):
            u, f = compact(s.z['F_helper-'+k]); s.layer(k, u, f, mat(k, col, .3, coat=.4, sss=.2), sub=1)
    # ------------------------------------------------------------ hair
    def scalp(s, n, cond, seed=0):
        """n random points on the head skin where cond(P, N) is true, with normals."""
        P = s.P0; F = s.bodyF; hd = s.W[:, s.B['head']]; F = F[hd[F].min(1) > .8]; N = normals(P, s.bodyF); a, b, c, d = (P[F[:, i]] for i in range(4)); ar = np.linalg.norm(np.cross(c-a, d-b), axis=1); r = np.random.default_rng(seed); k = r.choice(len(F), n*8, p=ar/ar.sum()); u, v = r.random((2, n*8, 1)); f = F[k]
        q = lambda A: (A[f[:, 0]]*(1-u)+A[f[:, 1]]*u)*(1-v)+(A[f[:, 3]]*(1-u)+A[f[:, 2]]*u)*v; X, M = q(P), q(N); M /= np.linalg.norm(M, axis=1, keepdims=True); k = cond(X, M); return X[k][:n], M[k][:n]
    def strands(s, name, X, M, col, length=.03, steps=6, curl=0., cfreq=300., droop=0., comb=(0, 0, 0), rad=.00007, rnd=.3, seed=0, rough=.35, lift=1., follow=False):
        r = np.random.default_rng(seed); n = len(X); L = length*(1+rnd*r.uniform(-1, 1, n)) if np.isscalar(length) else length; pts = np.zeros((n, steps, 3)); d = M*lift+np.array(comb)+r.normal(0, .18, (n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); p = X-M*.001; pts[:, 0] = p; ph = r.uniform(0, 6.28, n)
        c = s.J[s.B['head']]+np.array((0, -.005, .075)); clump = grid_noise(X, 95, seed+9)*3
        for i in range(1, steps):
            q = i/(steps-1); st = (L/(steps-1))[:, None]; dd = d+np.array((0, 0, -droop*q))
            if curl:
                t = np.cross(d, (0, .3, 1)); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-6); b = np.cross(d, t); a = (cfreq*L*q+ph*.25+clump)[:, None]; dd = dd+curl*(np.cos(a)*t+np.sin(a)*b)
            p = p+dd/np.linalg.norm(dd, axis=1, keepdims=True)*st; pts[:, i] = p
        hc = bpy.data.hair_curves.new(name); hc.add_curves([steps]*n); hc.points.foreach_set('position', pts.reshape(-1).astype(np.float32)); w = np.tile(np.linspace(1, .35, steps), n)*rad*(3.2 if s.sub == 0 else 1.)
        at = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); at.data.foreach_set('value', w.astype(np.float32))
        m = bpy.data.materials.new('hair'); m.use_nodes = True; N, Lk = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); h = N.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'; h.inputs['Color'].default_value = lin(col); h.inputs['Roughness'].default_value = rough; h.inputs['Radial Roughness'].default_value = .5
        if 'Random Roughness' in h.inputs: h.inputs['Random Roughness'].default_value = .2
        Lk.new(h.outputs[0], o.inputs[0]); hc.materials.append(m); ob = bpy.data.objects.new(name, hc); bpy.context.scene.collection.objects.link(ob); ob.parent = s.root
        if follow:                                                     # rides on the moving face (brows, beard): keep nearest skin vertex
            from scipy.spatial import cKDTree; V = s.P0[s.bu]; _, i = cKDTree(V).query(X, k=3); s.layers.append(dict(hair=ob, idx3=s.bu[i], pts=pts))
        else: s.rigid.append((ob, 'head', None))
        return ob
    def brows(s, col='#1b110c', thick=1., n=420, up=.0):
        e = s.eyec
        def c(X, M): x = np.abs(X[:, 0]); q = (x-.0115)/.043; zc = e[2]+.0195+up+.0055*np.sin(np.clip(q, 0, 1)*2.3)-.002*q; return (q > 0) & (q < 1) & (np.abs(X[:, 2]-zc) < .0042*thick*(1-.55*np.clip(q, 0, 1)**2)) & (X[:, 1] < e[1]+.02)
        X, M = s.scalp(n*60, c); X, M = X[:int(n*2*thick)], M[:int(n*2*thick)]; o = []
        for sx in (1, -1): k = np.sign(X[:, 0]) == sx; o.append(s.strands('brow', X[k], M[k], col, .0085, 5, comb=(sx*1.5, 0, .35), rad=.00013, lift=.35, follow=True, seed=2))
        return o
    def beard(s, col='#1b110c', length=.004, n=5000, lo=.35):
        from scipy.spatial import cKDTree; T = cKDTree(s.P0[s.bu])
        def c(X, M): _, i = T.query(X); return s.beardk[i] > np.random.default_rng(1).uniform(lo, 1, len(X))
        X, M = s.scalp(n*4, c, 4); X, M = X[:n], M[:n]; return s.strands('beard', X, M, col, length, 4, droop=.6, rad=.00011, lift=.55, comb=(0, 0, -.5), follow=True, seed=3)
    # ------------------------------------------------------------ clothes
    def cloth(s, name, keep, m, gap=.012, smooth=6, hang=None, thick=.003, folds=.004, ff=34., seed=0, sub=2, shape=None, src='helper-tights', border=6, rib=0., ribm=None):
        """a garment from the CC0 body envelope: keep(P) picks its area, gap = looseness, hang=(z_top, k) lets it fall from the chest."""
        F = s.z['F_'+src]; u, f = compact(F); P = s.P0[u]; k = keep(P, s.W[u]); f = f[k[f].all(1)]; u2, f = compact(f); idx = u[u2]; V = s.P0[idx].copy(); A = neighbours(len(V), f); dg = np.asarray(A.sum(1)).ravel()[:, None]
        cnt = {}                                                       # open borders keep their line while smoothing
        for q in f:
            for i in range(4): e = tuple(sorted((q[i], q[(i+1) % 4]))); cnt[e] = cnt.get(e, 0)+1
        bd = np.zeros(len(V), bool); [bd.__setitem__(list(e), True) for e, c in cnt.items() if c == 1 and e[0] != e[1]]
        V = V+normals(V, f)*(gap(V) if callable(gap) else gap) if not callable(gap) else V+normals(V, f)*gap(V)[:, None]
        if hang:
            zt, kk = hang; c = V[V[:, 2] < zt][:, :2].mean(0); an = np.arctan2(V[:, 1]-c[1], V[:, 0]-c[0]); r = np.hypot(V[:, 0]-c[0], V[:, 1]-c[1]); arm = s.W[idx][:, [s.B[b] for b in ('upperarm_l', 'upperarm_r')]].sum(1) > .25; b = ((an+math.pi)/(2*math.pi)*36).astype(int) % 36
            for j in range(36):
                near = [(j+d) % 36 for d in (-1, 0, 1)]; i = np.nonzero((b == j) & (V[:, 2] < zt) & ~arm)[0]; t = np.nonzero(np.isin(b, near) & (np.abs(V[:, 2]-zt) < .06) & ~arm)[0]
                if len(t) and len(i): rr = r[t].max(); nr = np.maximum(r[i], r[i]*(1-kk)+rr*kk); V[i, :2] = c+(V[i, :2]-c)*(nr/r[i])[:, None]
        for _ in range(smooth): M = (A@V)/dg; V = np.where(bd[:, None], V*.7+M*.3 if _ < 2 else V, V*.45+M*.55)
        P1 = s.P0[idx]; Nb = normals(P1, f); mg = np.minimum(gap(P1) if callable(gap) else gap, .009)*np.where(bd, .5, 1); dd = ((V-P1)*Nb).sum(1); V = V+Nb*np.maximum(0, mg-dd)[:, None]     # never inside the body
        if shape: V = shape(V, s.W[idx])
        be = [e for e, c in cnt.items() if c == 1 and e[0] != e[1]]; nb = {}
        for a_, b_ in be: nb.setdefault(a_, []).append(b_); nb.setdefault(b_, []).append(a_)
        for _ in range(border):
            Q = V.copy()
            for i, q in nb.items(): Q[i] = V[i]*.4+V[q].mean(0)*.6
            V = Q
        n = normals(V, f); w = grid_noise(V*np.array((1, 1, .45)), ff, seed); w2 = grid_noise(V*np.array((1, 1, .3)), ff*2.3, seed+1); V = V+n*np.where(bd, .25, 1.)[:, None]*(folds*(1-2*np.abs(w))+folds*.45*(1-2*np.abs(w2)))[:, None]
        o = s.layer(name, idx, f, m, rest=V, sub=sub if s.sub else 1, thick=thick if s.sub else 0)
        if rib:                                                        # knitted edge round every opening
            seen = set(); rv, rf, rw = [], [], []
            for st in list(nb):
                if st in seen: continue
                lp = [st]; seen.add(st)
                while True:
                    q = [k for k in nb[lp[-1]] if k not in seen]
                    if not q: break
                    lp.append(q[0]); seen.add(q[0])
                if len(lp) < 8: continue
                Q = V[lp]; t = np.roll(Q, -1, 0)-np.roll(Q, 1, 0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); m1 = n[lp]; m2 = np.cross(t, m1); m2 /= np.maximum(np.linalg.norm(m2, axis=1, keepdims=True), 1e-9); K = 8; o0 = len(rv)
                for i in range(len(lp)):
                    for k in range(K): a_ = 2*math.pi*k/K; rv.append(Q[i]+(m1[i]*math.cos(a_)*.75+m2[i]*math.sin(a_)*1.6)*rib); rw.append(idx[lp[i]])
                for i in range(len(lp)):
                    for k in range(K): i2 = (i+1) % len(lp); rf.append((o0+i*K+k, o0+i*K+(k+1) % K, o0+i2*K+(k+1) % K, o0+i2*K+k))
            s.layer(name+'_rib', np.array(rw), rf, ribm or m, rest=np.array(rv), sub=1)
        return o
    # ------------------------------------------------------------ posing
    def pose(s, bone=None, face=None, gaze=None, off=None, reach=None):
        """bone {name: (rx,ry,rz)}; face {unit: 0..1}; reach {'l'/'r': (hand xyz, elbow hint xyz)} in the person's own space; also legs 'fl','fr'."""
        if bone is not None: s.bone = bone
        if face is not None: s.face = face
        if gaze is not None: s.gaze = gaze
        if off is not None: s.off = np.array(off, float)
        if reach is not None: s.ik = reach
        n = len(s.B); G = np.zeros((n, 3, 3)); T = np.zeros((n, 3)); names = list(s.B); chain = {}
        for k, (tgt, hint) in s.ik.items():
            a, b, c = (('upperarm_', 'lowerarm_', 'hand_') if len(k) == 1 else ('thigh_', 'calf_', 'foot_')); chain[a+k[-1]] = (b+k[-1], c+k[-1], np.array(tgt, float), np.array(hint, float))
        done = {}
        for b, i in s.B.items():
            p = s.par[i]; Gp, Tp = (G[p], T[p]) if p >= 0 else (np.eye(3), s.off); j = Gp@s.J[i]+Tp; q_ = s.bone.get(b, (0, 0, 0)); L = q_ if isinstance(q_, np.ndarray) else rot(*q_)
            if b in chain:
                b2, b3, tgt, hint = chain[b]; A0, B0, C0 = s.J[i], s.J[s.B[b2]], s.J[s.B[b3]]; l1, l2 = np.linalg.norm(B0-A0), np.linalg.norm(C0-B0); d = tgt-j; D = min(np.linalg.norm(d), (l1+l2)*.999); d = d/np.linalg.norm(d); x = (l1*l1-l2*l2+D*D)/(2*D); h = math.sqrt(max(0, l1*l1-x*x)); o = hint-j; o = o-d*(o@d); o /= max(1e-6, np.linalg.norm(o)); el = j+d*x+o*h; end = j+d*D
                def frame(dr, side): dr = dr/np.linalg.norm(dr); q = side-dr*(side@dr); q /= np.linalg.norm(q); return np.stack([dr, q, np.cross(dr, q)], 1)
                s0 = np.cross(B0-A0, C0-B0); s0 = s0 if np.linalg.norm(s0) > 1e-5 else np.array((0, 0, 1.)); s1 = np.cross(el-j, end-el); s1 = s1 if np.linalg.norm(s1) > 1e-5 else np.cross(d, o); s1 = s1*np.sign(np.cross(d, o)@np.cross(d, o)); s0n = s0/np.linalg.norm(s0)
                if 'thigh' in b: s0n = np.array((1., 0, 0))*np.sign(s0n[0] or 1) if abs(s0n[0]) > .3 else s0n
                G[i] = frame(el-j, s1)@frame(B0-A0, s0n).T; done[b2] = frame(end-el, s1)@frame(C0-B0, s0n).T
            elif b in done: G[i] = done[b]
            else: G[i] = Gp@L
            if b.startswith(('hand_', 'foot_')) and ('=' + b) in s.bone: G[i] = rot(*s.bone['='+b])       # absolute orientation
            elif b in done or b in chain: G[i] = G[i]
            T[i] = j-G[i]@s.J[i]
        s.G, s.T = G, T; D = s.P0.copy()
        for u, w in s.face.items():
            if w: i = s.fu[u]; a, b = s.fo[i], s.fo[i+1]; D[s.fi[a:b]] += s.fv[a:b]*w
        dF = D-s.P0
        for l in s.layers:
            if 'hair' in l:
                i = l['idx3']; w = s.W[i[:, 0]]; mv = dF[i].mean(1); q = l['pts']+mv[:, None]; M = np.einsum('vb,bij->vij', w, G); t = w@T; q = np.einsum('vij,vkj->vki', M, q)+t[:, None]; l['hair'].data.points.foreach_set('position', q.reshape(-1).astype(np.float32)); l['hair'].data.update_tag(); continue
            V = l['V']+dF[l['idx']]; M = np.einsum('vb,bij->vij', l['W'], G); V = np.einsum('vij,vj->vi', M, V)+l['W']@T; me = l['o'].data; me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.update()
        h = s.B['head']; g = s.gaze if isinstance(s.gaze[0], (tuple, list)) else (s.gaze, s.gaze)
        for (o, c, sx), q in zip(s.eyes, g): o.location = G[h]@c+T[h]; o.rotation_euler = Matrix((G[h]@rot(q[1], 0, q[0])).tolist()).to_euler()
        for o, b, m in s.rigid: i = s.B[b]; M = Matrix.Translation(T[i].tolist())@Matrix(G[i].tolist()).to_4x4(); o.matrix_local = M if m is None else M@m
    def attach(s, o, bone, rest=None):
        """o is placed in the rest pose's space and then follows the bone."""
        o.parent = s.root; s.rigid.append((o, bone, rest if rest is not None else o.matrix_basis.copy()))
    def at(s, bone, p=(0, 0, 0)): i = s.B[bone]; return s.G[i]@(s.J[i]+np.array(p))+s.T[i]
    def hand(s, side, curl=25, thumb=15, spread=0, wrist=None):
        """bone matrices for one hand. curl: degrees per joint, one number or (index, middle, ring, pinky)."""
        c = curl if isinstance(curl, (tuple, list)) else [curl]*4; J, E, B = s.J, s.E, s.B; o = {}; h = J[B['hand_'+side]]; f = J[B['middle_01_'+side]]-h; a = J[B['index_01_'+side]]-J[B['pinky_01_'+side]]
        pn = np.cross(f, a); pn /= np.linalg.norm(pn); pn *= -1 if side == 'r' else 1; pn = -pn if pn[2] > 0 else pn                         # palm faces down/in in the rest pose
        def ax(d, n, t): k = np.cross(d, n); k /= np.linalg.norm(k); return np.array(Matrix.Rotation(R(t), 3, Vector(k)))
        for n, t in zip(('index', 'middle', 'ring', 'pinky'), c):
            for k in (1, 2, 3): b = f'{n}_0{k}_{side}'; o[b] = ax(E[B[b]]-J[B[b]], pn, t*(1.0 if k < 3 else .7))
        for k in (1, 2, 3): b = f'thumb_0{k}_{side}'; o[b] = ax(E[B[b]]-J[B[b]], pn if k == 1 else (pn*.5+a/np.linalg.norm(a)*-.8), thumb*(.6 if k == 1 else 1))
        if wrist: o['hand_'+side] = rot(*wrist)
        return o
