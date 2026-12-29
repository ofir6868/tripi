"""Felt hand-puppets built from code (bpy 5.3). Every part is rigid, so the fuzz never has to be rebuilt.
X right, Z up, puppets face -Y. A head is two half shells that open on a hinge, like a real hand puppet."""
import bpy, math, random
import numpy as np
from mathutils import Vector, Matrix, Euler
C = bpy.context; D = bpy.data
def srgb(h, a=1):
    h = h.lstrip('#'); h = ''.join(c*2 for c in h) if len(h) == 3 else h; f = lambda v: v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4
    return tuple(f(int(h[i:i+2], 16)/255) for i in (0, 2, 4)) + (a,)
def empty(name, loc=(0, 0, 0), par=None):
    o = D.objects.new(name, None); C.scene.collection.objects.link(o); o.location = loc; o.parent = par; o.rotation_mode = 'XYZ'; return o
MATS = {}
def mat(name, col='#888888', rough=.8, bump=0, bscale=60, sheen=0, emit=0, metal=0, img=None, trans=0, vary=0, weave=0, coat=0, sss=0, alpha=1):
    if name in MATS: return MATS[name]
    m = D.materials.new(name); MATS[name] = m
    try: m.use_nodes = True
    except Exception: pass
    n, l = m.node_tree.nodes, m.node_tree.links
    b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); I = b.inputs
    I['Base Color'].default_value = srgb(col); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal
    I['Alpha'].default_value = alpha
    if sheen: I['Sheen Weight'].default_value = sheen; I['Sheen Roughness'].default_value = .5; I['Sheen Tint'].default_value = srgb(col)
    if emit: I['Emission Color'].default_value = srgb(col); I['Emission Strength'].default_value = emit
    if trans: I['Transmission Weight'].default_value = trans
    if coat: I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .08
    tc = n.new('ShaderNodeTexCoord'); colsock = None
    if img:
        t = n.new('ShaderNodeTexImage'); t.image = D.images.load(img, check_existing=True); l.new(tc.outputs['UV'], t.inputs['Vector']); colsock = t.outputs['Color']
        l.new(colsock, I['Base Color'])
        if emit: l.new(colsock, I['Emission Color'])
    if vary:
        nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3.5; nz.inputs['Detail'].default_value = 5; l.new(tc.outputs['Object'], nz.inputs['Vector'])
        mx = n.new('ShaderNodeHueSaturation'); mr = n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 1-vary; mr.inputs['To Max'].default_value = 1+vary
        l.new(nz.outputs[0], mr.inputs['Value']); l.new(mr.outputs[0], mx.inputs['Value']); mx.inputs['Color'].default_value = srgb(col)
        if colsock: l.new(colsock, mx.inputs['Color'])
        l.new(mx.outputs[0], I['Base Color'])
    if bump or weave:
        bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump or .5; bp.inputs['Distance'].default_value = .01
        if weave:
            a, c = n.new('ShaderNodeTexWave'), n.new('ShaderNodeTexWave'); c.bands_direction = 'Z'; a.bands_direction = 'X'
            for w in (a, c): w.inputs['Scale'].default_value = weave; w.inputs['Distortion'].default_value = .6; l.new(tc.outputs['Object'], w.inputs['Vector'])
            mm = n.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; l.new(a.outputs[1], mm.inputs[0]); l.new(c.outputs[1], mm.inputs[1]); l.new(mm.outputs[0], bp.inputs['Height'])
        else:
            nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = bscale; nz.inputs['Detail'].default_value = 4; l.new(tc.outputs['Object'], nz.inputs['Vector']); l.new(nz.outputs[0], bp.inputs['Height'])
        l.new(bp.outputs[0], I['Normal'])
    return m
def mesh(name, V, F, m, par=None, loc=(0, 0, 0), smooth=True, uv=None):
    me = D.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F]); me.validate(); me.update()
    if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    if uv is not None:
        u = me.uv_layers.new(name='UVMap'); idx = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', idx); u.data.foreach_set('uv', np.asarray(uv)[idx].ravel())
    o = D.objects.new(name, me); C.scene.collection.objects.link(o); o.location = loc; o.parent = par; o.rotation_mode = 'XYZ'
    if m: me.materials.append(m)
    return o
def grid(nu, nv, closed=True):
    F = []
    for j in range(nv-1):
        for i in range(nu if closed else nu-1):
            a, b = j*nu+i, j*nu+(i+1) % nu; F.append((a, b, b+nu, a+nu))
    return F
def spow(v, e): return np.sign(v)*np.abs(v)**e
def ell(name, r, m, par=None, loc=(0, 0, 0), e=1, nu=48, nv=24, rot=None):
    """superellipsoid, e<1 is boxier"""
    ph = np.linspace(-math.pi/2, math.pi/2, nv); th = np.linspace(0, 2*math.pi, nu, endpoint=False); P, T = np.meshgrid(ph, th, indexing='ij')
    V = np.stack([r[0]*spow(np.cos(P), e)*spow(np.cos(T), e), r[1]*spow(np.cos(P), e)*spow(np.sin(T), e), r[2]*spow(np.sin(P), e)], -1).reshape(-1, 3)
    o = mesh(name, V, grid(nu, nv), m, par, loc)
    if rot: o.rotation_euler = rot
    return o
def box(name, s, m, par=None, loc=(0, 0, 0), bev=.03, seg=3, rot=None):
    x, y, z = [v/2 for v in s]; V = [(a*x, b*y, c*z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = mesh(name, V, F, m, par, loc, smooth=bev > 0)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'NONE'
    if rot: o.rotation_euler = rot
    return o
def plane(name, w, h, m, par=None, loc=(0, 0, 0), rot=(math.pi/2, 0, 0)):
    o = mesh(name, [(-w/2, -h/2, 0), (w/2, -h/2, 0), (w/2, h/2, 0), (-w/2, h/2, 0)], [(0, 1, 2, 3)], m, par, loc, False, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); o.rotation_euler = rot; return o
def tube(name, pts, r, m, par=None, loc=(0, 0, 0), res=8, cyc=False):
    cu = D.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = res; cu.use_fill_caps = True; cu.resolution_u = 8
    s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1); s.use_cyclic_u = cyc
    r = r if hasattr(r, '__len__') else [r]*len(pts)
    for b, p, q in zip(s.bezier_points, pts, r): b.co = p; b.radius = q; b.handle_left_type = b.handle_right_type = 'AUTO'
    o = D.objects.new(name, cu); C.scene.collection.objects.link(o); o.parent = par; o.location = loc; o.rotation_mode = 'XYZ'; cu.materials.append(m); return o
def strands(name, P, rad, m, par=None, loc=(0, 0, 0), taper=.3):
    """P: N x K x 3 polylines"""
    P = np.asarray(P, float); N, K = P.shape[:2]; cu = D.hair_curves.new(name); cu.add_curves([K]*N)
    cu.points.foreach_set('position', P.ravel())
    ra = np.broadcast_to(np.linspace(1, taper, K)*rad, (N, K)).ravel().astype(np.float32)
    at = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); at.data.foreach_set('value', ra)
    cu.materials.append(m); o = D.objects.new(name, cu); C.scene.collection.objects.link(o); o.parent = par; o.location = loc; o.rotation_mode = 'XYZ'; return o
def sample(o, n, rng, keep=None):
    me = o.data; me.calc_loop_triangles(); V = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
    T = np.empty(len(me.loop_triangles)*3, int); me.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3)
    A, B, E = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; nn = np.cross(B-A, E-A); ar = np.linalg.norm(nn, axis=1)+1e-12
    if keep is not None: ar = ar*keep((A+B+E)/3)
    i = rng.choice(len(T), n, p=ar/ar.sum()); u, v = rng.random(n), rng.random(n); f = u+v > 1; u[f], v[f] = 1-u[f], 1-v[f]
    p = A[i]+(B[i]-A[i])*u[:, None]+(E[i]-A[i])*v[:, None]; q = nn[i]/(np.linalg.norm(nn[i], axis=1)[:, None]+1e-12)
    q *= np.where((q*p).sum(1) < 0, -1, 1)[:, None]; return p, q
def fuzz(o, n, L, rad, m, rng, keep=None, lay=.8, K=3, down=0):
    p, q = sample(o, n, rng, keep); d = q+rng.normal(0, lay, (n, 3))*.6; d /= np.linalg.norm(d, axis=1)[:, None]; l = L*(.5+rng.random(n))[:, None]
    b = rng.normal(0, 1, (n, 3))*l*.35; b[:, 2] -= down*l[:, 0]
    P = np.stack([p-q*.002+d*l*t+b*t*t for t in np.linspace(0, 1, K)], 1); return strands(o.name+'_fz', P, rad, m, o)
FUZZ = 1.0
class Puppet:
    """spec: w,d,hu,hl head half sizes; skin; eye r; brow; hair; torso..."""
    def __init__(s, name, seed=1, w=.56, d=.5, hu=.52, hl=.34, e=.88, skin='#c08a5c', eye=.165, eyex=.18, eyez=.3, iris='#3a2a1c', brow='#241a14', browt=.035, browl=.15, nose=(.1, .1, .085), nosec=None, nosez=.11,
                 torso='#334', tw=.62, th=1.5, sleeve=None, bags=False, ears=True, neck=.2, weave=26, pupil=.42, shirt_img=None, collar=None, shoulders=.9, belly=0, pants=None):
        s.n = name; s.rng = np.random.default_rng(seed); s.w, s.d, s.hu, s.hl, s.e, s.eyer = w, d, hu, hl, e, eye; s.sp = dict(skin=skin)
        s.root = empty(name); s.neck = empty(name+'_neck', (0, 0, 0), s.root); s.head = empty(name+'_head', (0, 0, neck+hl), s.neck)
        hy = d*.45; s.up = empty(name+'_up', (0, hy, 0), s.head); s.lo = empty(name+'_lo', (0, hy, 0), s.head)
        s.mskin = mat(name+'skin', skin, .95, bump=.35, bscale=90, sheen=.5, vary=.07); s.mfz = mat(name+'fz', skin, .9, sheen=.3)
        mm = mat('mouth', '#4a0f16', .85, bump=.2, sheen=.3); mt = mat('tongue', '#c9525c', .8, bump=.3, sheen=.4)
        nu, nv = 72, 22; tt = np.linspace(0, 2*math.pi, nu, endpoint=False)
        def half(sg, h):
            V = []
            for ph in np.concatenate([[0, .012, .035, .07], np.linspace(.12, math.pi/2, nv-4)]):
                r = np.cos(ph)**e if ph < 1.57 else 0; r -= .06*max(0, 1-ph/.07)**2; z = sg*h*np.sin(ph)**.95
                sq = 1-.10*(1-np.sin(ph)) if sg < 0 else 1
                V.append(np.stack([w*r*spow(np.cos(tt), e), d*r*spow(np.sin(tt), e)*sq-hy, np.full(nu, z)], -1))
            V = np.concatenate(V); F = grid(nu, nv); F = F if sg > 0 else [f[::-1] for f in F]
            return V, F
        V, F = half(1, hu); s.oup = mesh(name+'U', V, F, s.mskin, s.up); V, F = half(-1, hl); s.olo = mesh(name+'L', V, F, s.mskin, s.lo)
        for o, par, zz in ((s.oup, s.up, .004), (s.olo, s.lo, -.004)):
            ring = [(w*.93*spow(np.cos(t), e), d*.93*spow(np.sin(t), e)*(1 if zz > 0 else .9)-hy, zz) for t in tt]
            mesh(name+'plate', ring+[(0, -hy, zz+(.05 if zz > 0 else -.05))], [(i, (i+1) % nu, nu) for i in range(nu)], mm, par)
        s.tongue = ell(name+'tong', (w*.42, d*.5, .035), mt, s.lo, (0, -hy-.09, .02))
        kf = lambda c: (c[:, 1] < .25).astype(float)+.35
        fuzz(s.oup, int(34000*FUZZ), .019, .0014, s.mfz, s.rng, kf); fuzz(s.olo, int(22000*FUZZ), .019, .0014, s.mfz, s.rng, kf)
        # eyes sit on the front of the upper half
        mw = mat('eyew', '#f4f0e6', .22, coat=.6); mi = mat(name+'iris', iris, .3, coat=.6); mb = mat('pupil', '#070707', .15, coat=1)
        s.eyes = []; s.lids = []; s.lol = []; s.brows = []
        for sx in (-1, 1):
            ez = eyez*hu/.52; rr = math.sqrt(max(.05, 1-(ez/hu)**2-(eyex/w)**2)); ey = -d*rr-hy+eye*.55; c = (sx*eyex, ey, ez)
            ell(name+'eye', (eye,)*3, mw, s.up, c, nu=40, nv=22); g = empty(name+'gaze', c, s.up); s.eyes.append(g)
            for ang, rf, mmm in ((pupil+.17, 1.006, mi), (pupil, 1.014, mb)):
                Vc = [(0, -eye*rf, 0)]; Fc = []; K = 28
                for j in range(1, 6):
                    a = ang*j/5
                    Vc += [(eye*rf*math.sin(a)*math.cos(t), -eye*rf*math.cos(a), eye*rf*math.sin(a)*math.sin(t)) for t in np.linspace(0, 2*math.pi, K, endpoint=False)]
                Fc = [(0, 1+i, 1+(i+1) % K) for i in range(K)]+[(1+(j-1)*K+i, 1+(j-1)*K+(i+1) % K, 1+j*K+(i+1) % K, 1+j*K+i) for j in range(1, 5) for i in range(K)]
                mesh(name+'cap', Vc, Fc, mmm, g)
            def shell(sg, rf):
                ph = np.linspace(0, math.pi/2, 12); t = np.linspace(0, 2*math.pi, 40, endpoint=False); P, T = np.meshgrid(ph, t, indexing='ij')
                Q = np.stack([np.cos(P)*np.cos(T), np.cos(P)*np.sin(T), sg*np.sin(P)], -1).reshape(-1, 3); inner = Q*eye*1.03; outer = Q*eye*rf
                f = grid(40, 12); n0 = len(Q); return np.concatenate([outer, inner]), f+[tuple(x+n0 for x in q[::-1]) for q in f]+[(i, n0+i, n0+(i+1) % 40, (i+1) % 40) for i in range(40)]
            V, F = shell(1, 1.13); lid = mesh(name+'lid', V, F, s.mskin, s.up, c); s.lids.append(lid)
            V, F = shell(-1, 1.10); ll = mesh(name+'lol', V, F, s.mskin, s.up, c); ll.rotation_euler[0] = math.radians(38); s.lol.append(ll)
            if bags: b = ell(name+'bag', (eye*.95, eye*.5, eye*.34), mat(name+'bag', bags, .95, bump=.3, sheen=.4), s.up, (c[0], c[1]-eye*.42, c[2]-eye*.98)); b.rotation_euler[0] = .25
            br = empty(name+'brow', (c[0], c[1]-eye*.72, c[2]+eye*1.35), s.up); s.brows.append(br); br['z'] = br.location.z
            bo = tube(name+'browt', [(-browl, .035, -.02), (0, -.02, .012), (browl, .035, -.02)], [browt*.7, browt, browt*.7], mat(name+'browm', brow, .95, sheen=.3), br)
            P = [];
            for _ in range(int(700*FUZZ)):
                x = s.rng.uniform(-1, 1); a = s.rng.uniform(0, 6.28); r0 = browt*(1-.3*x*x); p0 = np.array([x*browl, .035*x*x-.02*(1-x*x)+r0*math.cos(a)*.8, .012-.03*x*x+r0*math.sin(a)*.8]); dr = np.array([sx*.6, math.cos(a), math.sin(a)*1.0])*.035
                P.append([p0, p0+dr*.5, p0+dr+s.rng.normal(0, .006, 3)])
            strands(name+'browf', P, .0028, mat(name+'browm'), br)
        nm = mat(name+'nose', nosec or skin, .9, bump=.35, bscale=90, sheen=.5) if nosec else s.mskin
        s.nose = ell(name+'nose', nose, nm, s.up, (0, -d-hy-nose[1]*.35, nosez)); fuzz(s.nose, int(4000*FUZZ), .011, .0010, mat(name+'nfz', nosec or skin, .9, sheen=.3), s.rng)
        if ears:
            for sx in (-1, 1):
                o = ell(name+'ear', (.055, .085, .12), s.mskin, s.up, (sx*(w*.985), -hy+.02, .12)); o.rotation_euler = (0, sx*.25, sx*.3); fuzz(o, int(1500*FUZZ), .022, .0015, s.mfz, s.rng)
        # torso
        s.mcl = mat(name+'cloth', torso, .95, bump=.5, weave=weave, sheen=.35, vary=.05, img=shirt_img); s.msl = mat(name+'sleeve', sleeve or torso, .95, bump=.5, weave=weave, sheen=.35, vary=.05)
        s.tw = tw; s.tz = neck+.03; zs = np.linspace(0, -th, 26); V = []; uv = []; nn = 64
        for z in zs:
            k = min(1, -z/.42); rr = tw*(.34+.66*math.sin(k*math.pi/2)**.75)*(1+.06*(-z/th)); dd = rr*.72
            for t in np.linspace(0, 2*math.pi, nn, endpoint=False): V.append((rr*spow(np.cos(t), .85), dd*spow(np.sin(t), .85), z)); V[-1] = (V[-1][0]*(1+belly*.25*math.exp(-((z+1.0)/.45)**2)), V[-1][1]*(1+belly*(1 if V[-1][1] < 0 else .1)*math.exp(-((z+1.0)/.42)**2)), z); uv.append((.5+V[-1][0]/(2*tw*1.05), 1+z/th))
        s.torso = mesh(name+'T', V, [f[::-1] for f in grid(nn, 26)], s.mcl, s.root, (0, 0, s.tz), uv=uv)
        if pants:
            pm = mat(name+'pants', pants, .95, bump=.5, weave=weave, sheen=.3, vary=.05); rr = tw*1.09; V = []; zz = np.linspace(-1.42, -th-.1, 12)
            for z in zz: V += [(rr*(1+belly*.12*math.exp(-((z+1.0)/.45)**2))*spow(np.cos(t), .85), rr*.76*(1+(belly*.75 if np.sin(t) < 0 else 0)*math.exp(-((z+1.0)/.45)**2))*spow(np.sin(t), .85), z) for t in np.linspace(0, 2*math.pi, nn, endpoint=False)]
            mesh(name+'P', V, [f[::-1] for f in grid(nn, 12)], pm, s.root, (0, 0, s.tz)); tube(name+'waist', [tuple(np.array(V[i])+np.array([0, 0, s.tz])) for i in range(0, nn, 4)], .05, pm, s.root, cyc=True)
        tube(name+'nk', [(0, .03, -.15), (0, .03, neck+hl*.6)], .2, s.mskin, s.root)
        cm = mat(name+'col', collar or torso, .95, bump=.5, weave=weave*1.6, sheen=.3)
        tube(name+'collar', [(.25*math.cos(t), .02+.21*math.sin(t), neck+.0+.03*math.sin(t)) for t in np.linspace(0, 2*math.pi, 9)[:-1]], .05, cm, s.root, cyc=True)
        s.arms = {}
    def hand(s, side, pose, scale=1.0):
        """pose: point, open, fist, hold. local frame: fingers go to -Y, palm down."""
        g = empty(s.n+'hand'+side, par=s.root); sx = 1 if side == 'R' else -1; m = s.mskin; k = scale
        parts = [ell(s.n+'palm', (.105*k, .115*k, .062*k), m, g, (0, -.03*k, 0), e=.85)]
        curl = {'point': [0, 1, 1, 1], 'open': [0, 0, 0, 0], 'fist': [1, 1, 1, 1], 'hold': [.55]*4}[pose]; sprd = {'open': .16}.get(pose, .02)
        for i, c in enumerate(curl):
            x = (-.075+.05*i)*k*(-sx); a = (-.24+.16*i)*(-sx)*sprd/.1; L = ([.17, .185, .175, .14][i] if not (pose == 'point' and i == 0) else .27)*k; r = .032*k; b = np.array([x, -.12*k, 0])
            pts = [b, b+np.array([math.sin(a)*L*.5, -math.cos(a)*L*.5, .008])*(1), b+np.array([math.sin(a)*L, -math.cos(a)*L, 0])]
            if c: pts = [b, b+np.array([0, -L*.42, -.01*k]), b+np.array([0, -L*(.75-.62*c), -L*.42*c]), b+np.array([0, -L*(.62-.75*c), -L*.40*c])]
            f = tube(s.n+'fg', [tuple(p) for p in pts], [r, r*1.05, r*.95, r*.9][:len(pts)], m, g); parts.append(f)
            ell(s.n+'tip', (r*.97,)*3, m, g, tuple(pts[-1]), nu=16, nv=10)
        tpts = {'open': [(-sx*-.085, 0, 0), (-sx*-.15, -.05, 0), (-sx*-.19, -.11, .0)], 'point': [(-sx*-.08, 0, -.02), (-sx*-.09, -.09, -.05), (-sx*-.02, -.13, -.07)]}.get(pose, [(-sx*-.08, 0, -.02), (-sx*-.1, -.09, -.04), (-sx*-.04, -.15, -.06)])
        tpts = [tuple(np.array(p)*k) for p in tpts]; tube(s.n+'th', tpts, .034*k, m, g); ell(s.n+'tip', (.033*k,)*3, m, g, tpts[-1], nu=16, nv=10)
        fuzz(parts[0], int(2500*FUZZ), .022, .0015, s.mfz, s.rng)
        ps = [(sx*s.tw*.8, 0, s.tz-.25), (sx*s.tw*1.1, 0, -.6), (sx*s.tw, -.3, -.9)]
        arm = tube(s.n+'arm'+side, ps, [.15, .125, .1], s.msl, s.root); cuff = ell(s.n+'cuff', (.115, .115, .05), mat(s.n+'cuffm', s.sp.get('cuff', '#ddd'), .95, bump=.4, weave=60), g, (0, .085*k, 0)); cuff.rotation_euler[0] = math.pi/2
        s.arms[side] = (g, arm, k); return g
    def reach(s, side, to, rot=(0, 0, 0), elbow=(.25, .1, -.5)):
        g, arm, k = s.arms[side]; sx = 1 if side == 'R' else -1; g.location = to; g.rotation_euler = rot
        sh = Vector((sx*s.tw*.78, 0, s.tz-.24)); to = Vector(to); back = Euler(rot).to_matrix() @ Vector((0, .1*k, 0)); wr = to+back
        el = (sh+wr)/2+Vector((sx*elbow[0], elbow[1], elbow[2])); b = arm.data.splines[0].bezier_points
        for q, p in zip(b, (sh, el, wr)): q.co = p
    def pose(s, talk=0, yaw=0, pitch=0, roll=0, gaze=(0, 0), lid=1, lidd=0, brow=0, frown=0, browd=0, squash=0):
        """talk 0..1 jaw; angles in degrees; lid 1 open .. 0 closed; brow up in units; frown + angry - sad"""
        r = math.radians; a = talk*34; s.up.rotation_euler[0] = r(-a*.42) ; s.lo.rotation_euler[0] = r(a*.58)
        s.head.rotation_euler = (r(pitch), r(roll), r(yaw))
        for i, sx in enumerate((-1, 1)):
            s.eyes[i].rotation_euler = (r(gaze[1]), 0, r(gaze[0])); L = lid+lidd*sx; s.lids[i].rotation_euler = (r(80-160*L), 0, 0)
            s.brows[i].location.z = s.brows[i]['z']+brow*.1+browd*sx*.08; s.brows[i].rotation_euler = (0, r(-sx*frown*22), 0)
    # hair styles, all yarn
    def scalp(s, x, y, off=1.02):
        hy = s.d*.45; q = 1-(abs(x)/(s.w*off))**2-(abs(y)/(s.d*off))**2; return np.array([x, y-hy, s.hu*off*math.sqrt(max(0, q))])
    def hair_fuzz(s, col, n=16000, L=.07, rad=.004, front=.18, low=.12, part='up', keep=None, down=.3):
        o = s.oup if part == 'up' else s.olo; hy = s.d*.45; hu = s.hu
        k = keep or (lambda c: ((c[:, 2] > hu*(.80)-0*c[:, 1]) | ((c[:, 1]+hy > front) & (c[:, 2] > low))).astype(float)+1e-9)
        return fuzz(o, int(n*max(FUZZ, .3)), L, rad, mat(s.n+'hair'+part, col, .8, sheen=.3), s.rng, k, lay=.7, K=4, down=down)
    def curls(s, col, n=420, R=.045, L=.16, rad=.011, turns=2.6, zmin=.55, back=.0):
        hy = s.d*.45; P = []; m = mat(s.n+'hair', col, .85, sheen=.4, bump=.3)
        while len(P) < n:
            t = s.rng.uniform(0, 6.283); ph = math.asin(s.rng.uniform(.05, 1)); x, y, z = s.w*math.cos(ph)*math.cos(t), s.d*math.cos(ph)*math.sin(t), s.hu*math.sin(ph)
            if z < s.hu*zmin+(.35*s.hu if y < -.1 else 0) and y < back+.05: continue
            nrm = Vector((x/s.w**2, y/s.d**2, z/s.hu**2)).normalized(); nrm = (nrm+Vector(s.rng.normal(0, .3, 3))).normalized(); a = nrm.orthogonal().normalized(); b = nrm.cross(a); ph0 = s.rng.uniform(0, 6.28); l = L*s.rng.uniform(.7, 1.3); u = np.linspace(0, 1, 22)
            P.append([np.array(Vector((x, y-hy, z))+nrm*(l*q)+(a*math.cos(ph0+turns*6.28*q)+b*math.sin(ph0+turns*6.28*q))*R*(.5+.6*q)) for q in u])
        return strands(s.n+'hair', P, rad, m, s.up, taper=.8)
    def yarn(s, col, L=.9, rad=.013, n=64, layers=3, flip=.0, vol=1.05, front=-.42, wave=.0, side=.0):
        """straight yarn hair from a centre parting"""
        hy = s.d*.45; P = []; m = mat(s.n+'hair', col, .85, sheen=.4, bump=.3)
        for la in range(layers):
            for y0 in np.linspace(front*s.d/.5, s.d*.96, n):
                for sx in (-1, 1):
                    off = vol+.028*la+s.rng.normal(0, .008); y = y0+s.rng.normal(0, .008); ky = math.sqrt(max(.02, 1-(y/(s.d*off))**2)); pts = []; ph = s.rng.uniform(0, 6)
                    for q in np.linspace(0, 1, 26):
                        a = min(1, q*2.0)*math.pi/2*1.03; x = sx*(s.w*off*ky*math.sin(a)*(1)+side*sx*(1-min(1, q*2))); z = s.hu*off*ky*math.cos(a); yy = y
                        if q > .5: k = (q-.5)*2; z -= L*k*(1+s.rng.uniform(-.01, .01)); x += sx*flip*k*k; yy += .10*k*(1 if y > 0 else .6)
                        pts.append((x+wave*math.sin(ph+q*22)*q, yy-hy+wave*math.cos(ph+q*19)*q, z))
                    P.append(pts)
            # back curtain
            for x0 in np.linspace(-.95, .95, n):
                off = vol+.028*la; pts = []; kx = math.sqrt(1-x0*x0); ph = s.rng.uniform(0, 6)
                for q in np.linspace(0, 1, 26):
                    a = min(1, q*2)*math.pi/2; z = s.hu*off*kx*math.cos(a); y = s.d*off*kx*math.sin(a)
                    if q > .5: z -= L*(q-.5)*2
                    pts.append((s.w*off*x0+wave*math.sin(ph+q*22)*q, y-hy, z))
                P.append(pts)
        return strands(s.n+'hair', P, rad, m, s.up, taper=.9)
    def ball(s, col, loc, r, n=260, rad=.012):
        """a bun: yarn wound on a ball"""
        P = []; m = mat(s.n+'hair', col, .85, sheen=.4, bump=.3); ell(s.n+'bunc', (r*.96,)*3, m, s.up, loc, nu=24, nv=14)
        for _ in range(n):
            a = Vector(s.rng.normal(0, 1, 3)).normalized(); b = a.orthogonal().normalized(); c = a.cross(b); t0 = s.rng.uniform(0, 6.28); rr = r*s.rng.uniform(1, 1.05)
            P.append([np.array(Vector(loc)+(b*math.cos(t0+q)+c*math.sin(t0+q))*rr) for q in np.linspace(0, 2.6, 16)])
        return strands(s.n+'bun', P, rad, m, s.up, taper=.9)
