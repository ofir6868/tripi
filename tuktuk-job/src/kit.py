"""Primitives and materials. Everything is a plain mesh; poses are set per frame by code."""
import bpy, bmesh, math, os, numpy as np
from mathutils import Matrix, Vector, Euler, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); TEX = os.path.join(HERE, 'tex'); FONT = os.path.join(HERE, 'fonts', 'Rubik.ttf')
def lin(c):
    if isinstance(c, str) and len(c) == 4: c = '#'+''.join(x*2 for x in c[1:])
    if isinstance(c, str): c = tuple(int(c[i:i+2], 16)/255 for i in (1, 3, 5))
    return tuple((x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4) for x in c[:3])
_M = {}
def mat(col, rough=.42, coat=.25, metal=0, emit=0, bump=0, bscale=30, rim=.35, alpha=1, var=0, vscale=1.2, trans=0):
    """Toy material: vinyl or felt. rim = soft brighter edge (cheap stand-in for light going through)."""
    k = (col, rough, coat, metal, emit, bump, bscale, rim, alpha, var, vscale, trans)
    if k in _M: return _M[k]
    m = bpy.data.materials.new('m%d' % len(_M)); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']; c = lin(col)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .18
    src = None
    if var:
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = vscale; n.inputs['Detail'].default_value = 3; g = N.new('ShaderNodeNewGeometry'); L.new(g.outputs['Position'], n.inputs['Vector'])
        r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .68
        r.color_ramp.elements[0].color = (*[x*(1-var) for x in c], 1); r.color_ramp.elements[1].color = (*[min(1, x*(1+var)+.02*var) for x in c], 1); L.new(n.outputs['Fac'], r.inputs['Fac']); src = r.outputs['Color']
    if rim and not metal:
        lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .35; mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        sat = [min(1, x*1.35+.10) for x in c]; mx.inputs['B'].default_value = (*sat, 1); mx.inputs['A'].default_value = (*c, 1)
        if src: L.new(src, mx.inputs['A'])
        mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = rim; L.new(lw.outputs['Facing'], mu.inputs[0]); L.new(mu.outputs[0], mx.inputs['Factor']); src = mx.outputs['Result']
    if src: L.new(src, b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (*c, 1)
    if emit: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = emit
    if bump:
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bscale; n.inputs['Detail'].default_value = 4; tc = N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'], n.inputs['Vector'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .03; L.new(n.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    if alpha < 1: b.inputs['Alpha'].default_value = alpha
    if trans: b.inputs['Transmission Weight'].default_value = trans
    _M[k] = m; return m
def imgmat(path, emit=0, rough=.45, alpha=False):
    k = ('img', path, emit, rough, alpha)
    if k in _M: return _M[k]
    m = bpy.data.materials.new('i%d' % len(_M)); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path if os.path.isabs(path) else os.path.join(TEX, path)); t.extension = 'EXTEND'
    L.new(t.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough
    if emit: L.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    if alpha: L.new(t.outputs['Alpha'], b.inputs['Alpha'])
    _M[k] = m; return m
def eyemat(iris):
    k = ('eye', iris)
    if k in _M: return _M[k]
    m = bpy.data.materials.new('eye'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeVectorMath'); nz.operation = 'NORMALIZE'; L.new(tc.outputs['Object'], nz.inputs[0])
    sx = N.new('ShaderNodeSeparateXYZ'); L.new(nz.outputs[0], sx.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = -1; L.new(sx.outputs['Y'], mu.inputs[0]); ac = N.new('ShaderNodeMath'); ac.operation = 'ARCCOSINE'; L.new(mu.outputs[0], ac.inputs[0])
    r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; ic = lin(iris); d = [x*.35 for x in ic]
    pts = [(0, (.004, .004, .006)), (.40, (.004, .004, .006)), (.43, d), (.56, ic), (.60, [x*.4 for x in ic]), (.63, (.86, .87, .9))]
    e[0].position, e[0].color = 0, (*pts[0][1], 1); e[1].position, e[1].color = pts[-1][0], (*pts[-1][1], 1)
    for p, c in pts[1:-1]: q = e.new(p); q.color = (*c, 1)
    L.new(ac.outputs[0], r.inputs['Fac']); L.new(r.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .22; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .03
    _M[k] = m; return m
COL = [None]
def coll(name):
    c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c); COL[0] = c; return c
def link(ob, parent=None):
    (COL[0] or bpy.context.scene.collection).objects.link(ob)
    if parent: ob.parent = parent
    return ob
def empty(name, parent=None): return link(bpy.data.objects.new(name, None), parent)
def ob_from(me, name, m, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), sc=(1, 1, 1)):
    o = bpy.data.objects.new(name, me)
    if m is not None and not me.materials: me.materials.append(m)
    elif m is not None and me.materials[0] is not m: o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = m
    link(o, parent); o.location = loc; o.rotation_euler = rot; o.scale = sc if hasattr(sc, '__len__') else (sc,)*3; return o
def fin(bm, name, smooth=True, angle=None):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free()
    if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    if angle: me.set_sharp_from_angle(angle=math.radians(angle))
    return me
_ME = {}
def cached(k, f):
    if k not in _ME: _ME[k] = f()
    return _ME[k]
def m_sphere(seg=40, ring=24):
    def f(): bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=1); return fin(bm, 'sph')
    return cached(('sph', seg, ring), f)
def m_hemi(cut=0., seg=36, ring=22):
    """Part of the unit sphere above z = cut."""
    def f():
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring*2, radius=1); bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(0, 0, cut), plane_no=(0, 0, 1), clear_inner=True); return fin(bm, 'hemi')
    return cached(('hemi', cut, seg), f)
def m_box(x, y, z, r=.08, seg=3):
    def f():
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(x, y, z), verts=bm.verts); rr = min(r, .49*min(x, y, z)); bmesh.ops.bevel(bm, geom=bm.edges[:]+bm.verts[:], offset=rr, segments=seg, profile=.5, affect='EDGES'); return fin(bm, 'box', True, 50)
    return cached(('box', x, y, z, r, seg), f)
def m_cyl(r1=1, r2=1, h=1, seg=32, bev=.0):
    def f():
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=h)
        if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z) < 1e-5], offset=bev, segments=3, affect='EDGES')
        return fin(bm, 'cyl', True, 40)
    return cached(('cyl', r1, r2, h, seg, bev), f)
def m_torus(R, r, seg=40, s2=14, arc=1.):
    def f():
        bm = bmesh.new(); g = []
        n = seg if arc >= 1 else seg+1
        for i in range(n):
            a = 2*math.pi*arc*i/seg; g.append([bm.verts.new(((R+r*math.cos(b))*math.cos(a), (R+r*math.cos(b))*math.sin(a), r*math.sin(b))) for b in [2*math.pi*j/s2 for j in range(s2)]])
        for i in range(seg if arc >= 1 else seg): A, B = g[i], g[(i+1) % n] if arc >= 1 else g[i+1]; [bm.faces.new((A[j], B[j], B[(j+1) % s2], A[(j+1) % s2])) for j in range(s2)]
        return fin(bm, 'tor')
    return cached(('tor', R, r, seg, s2, arc), f)
def m_tube(P, r, s2=10, key=None, taper=None):
    """Tube along points P; round caps."""
    def f():
        Q = [Vector(p) for p in P]; bm = bmesh.new(); rings = []; up = Vector((0, 1, 0)); n = len(Q)
        for i, q in enumerate(Q):
            t = (Q[min(i+1, n-1)]-Q[max(i-1, 0)]).normalized(); s = t.cross(up); s = s.normalized() if s.length > 1e-4 else t.cross(Vector((1, 0, 0))).normalized(); u = s.cross(t).normalized(); rr = r*(taper(i/(n-1)) if taper else 1)
            rings.append([bm.verts.new(q+(s*math.cos(a)+u*math.sin(a))*rr) for a in [2*math.pi*j/s2 for j in range(s2)]])
        for A, B in zip(rings, rings[1:]): [bm.faces.new((A[j], A[(j+1) % s2], B[(j+1) % s2], B[j])) for j in range(s2)]
        for q, R_, d in ((Q[0], rings[0], Q[0]-Q[1]), (Q[-1], rings[-1], Q[-1]-Q[-2])):
            c = bm.verts.new(q+d.normalized()*r*.6*(taper(0 if q is Q[0] else 1) if taper else 1)); [bm.faces.new((R_[j], c, R_[(j+1) % s2])) for j in range(s2)]
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return fin(bm, 'tube')
    return cached(key, f) if key else f()
def m_grid(F, nu, nv, name='grid', uv=True):
    """F(u,v)->(x,y,z), u,v in 0..1."""
    V = [F(i/nu, j/nv) for j in range(nv+1) for i in range(nu+1)]; Q = [(j*(nu+1)+i, j*(nu+1)+i+1, (j+1)*(nu+1)+i+1, (j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)]
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], Q); me.polygons.foreach_set('use_smooth', [True]*len(Q))
    if uv:
        l = me.uv_layers.new(name='UVMap'); d = [((v % (nu+1))/nu, (v//(nu+1))/nv) for q in Q for v in q]; l.data.foreach_set('uv', np.array(d, 'f').ravel())
    me.update(); return me
def m_plane(w, h, name='pl'):
    """Upright picture facing -Y."""
    return cached(('pl', w, h), lambda: m_grid(lambda u, v: ((u-.5)*w, 0, (v-.5)*h), 1, 1, name))
def m_text(s, size=1, ext=.08, bev=.02, key=None):
    def f():
        c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.extrude = ext; c.bevel_depth = bev; c.align_x = 'CENTER'; c.align_y = 'CENTER'
        c.font = bpy.data.fonts.get('Rubik') or bpy.data.fonts.load(FONT); o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.transform(Matrix.Rotation(math.pi/2, 4, 'X')); return me
    return cached(('txt', s, size, ext, bev), f)
# --- easing
def cl(x, a=0., b=1.): return a if x < a else b if x > b else x
def ss(t, a, b): x = cl((t-a)/(b-a)) if b != a else float(t >= a); return x*x*(3-2*x)
def lerp(a, b, k): return a+(b-a)*k
def back(t, a, b, o=1.7): x = cl((t-a)/(b-a))-1; return x*x*((o+1)*x+o)+1
def eout(t, a, b, p=3): return 1-(1-cl((t-a)/(b-a)))**p
def ein(t, a, b, p=2): return cl((t-a)/(b-a))**p
def spring(t, t0, f=3.2, d=5.): x = t-t0; return 0 if x < 0 else math.exp(-d*x)*math.sin(2*math.pi*f*x)
def pulse(t, a, b, c, d): return ss(t, a, b)*(1-ss(t, c, d))
