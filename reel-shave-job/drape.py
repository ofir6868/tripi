"""Real wrinkles: every shirt falls on its owner once with Blender's cloth solver, seated; the result is kept as an offset per vertex
in drape_<name>.npz (rest space), which human.py adds from then on."""
import sys; sys.path.insert(0, '.')
from human import *; import bl_common as C, people
who = sys.argv[1]; sc = C.reset(2); sc.gravity = (0, 0, -9.81); h = people.ALL[who](nodrape=True) if False else people.ALL[who]()
P0 = {}; P1 = dict(spine=(8, 0, 0), handL=dict(at=(.24, -.42, .30)), handR=dict(at=(-.24, -.42, .30)))
h.garments, G = h.garments, h.garments
ob, u, d, faces = G[0]; NF = 26
# the body that the cloth lies on: the whole skin, posed
bodyf = F('body'); uq = np.unique(bodyf); mp = -np.ones(len(BASE), int); mp[uq] = np.arange(len(uq))
def at(k):
    sA = h.arm0; r = {}
    for sd in 'LR':
        W0_ = h.arm0[sd]['W']-h.hip; W1 = np.array(P1['hand'+sd]['at']); r['hand'+sd] = dict(at=W0_*(1-k)+W1*k)
    r['spine'] = tuple(np.array(P1['spine'])*k); h.pose(r); return h._lbs(h.V, np.arange(len(h.V)))
B0 = at(0); body = mesh('col', B0[uq], mp[bodyf], mat('c')[0]); body.modifiers.new('col', 'COLLISION'); body.collision.thickness_outer = .003; body.collision.cloth_friction = 12
keys = []
for i in range(NF+1):
    k = smooth(2, 18, float(i)); keys.append(at(k)[uq])
body.shape_key_add(name='Basis')
for i in range(1, NF+1):
    kb = body.shape_key_add(name='k%d' % i); kb.data.foreach_set('co', keys[i].astype(np.float32).ravel())
    for f_, v in ((i-1, 0), (i, 1), (i+1, 0)):
        if i == NF and f_ == i+1: continue
        kb.value = v; kb.keyframe_insert('value', frame=f_+1)
# the cloth, one level finer than the shell
at(0); V0 = h._lbs(h.V[u]+d, u); cl = mesh('cl', V0, faces, mat('d')[0]); md = cl.modifiers.new('s', 'SUBSURF'); md.levels = 1; bpy.context.view_layer.objects.active = cl; cl.select_set(True)
n0 = len(cl.data.vertices); bpy.ops.object.modifier_apply(modifier='s')
top = np.array([v.co[:] for v in cl.data.vertices]); vg = cl.vertex_groups.new(name='pin'); cut = np.array([x.value for x in ob.data.attributes['cut'].data])
cm = cl.modifiers.new('cloth', 'CLOTH'); st = cm.settings; st.quality = 6; st.mass = .18; st.tension_stiffness = 18; st.compression_stiffness = 14; st.shear_stiffness = 6; st.bending_stiffness = .25; st.shrink_min = -.06; cm.collision_settings.distance_min = .003; cm.collision_settings.collision_quality = 3; cm.collision_settings.use_self_collision = False
cm.point_cache.frame_start = 1; cm.point_cache.frame_end = 60; sc.frame_end = 60
import time; t = time.time()
for f_ in range(1, NF+int(sys.argv[2]) if len(sys.argv) > 2 else NF+14): sc.frame_set(f_)
dg = bpy.context.evaluated_depsgraph_get(); E_ = cl.evaluated_get(dg).data; Y = np.array([v.co[:] for v in E_.vertices]); print('sim', time.time()-t, 'moved', np.abs(Y-top).max())
# back to the rest pose: undo the skinning of every vertex (weights of the fine mesh = weights of the shell, subdivided)
at(1.); q = faces
def fine(A):                                                               # the same subdivision, for any per-vertex numbers
    out = []
    for c in range(0, A.shape[1], 3):
        B = np.zeros((len(A), 3)); B[:, :A[:, c:c+3].shape[1]] = A[:, c:c+3]; o = mesh('t', B, faces, mat('e')[0]); m_ = o.modifiers.new('s', 'SUBSURF'); m_.levels = 1; m_.subdivision_type = 'SIMPLE'; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; out.append(np.array([v.co[:] for v in e.vertices])[:, :A[:, c:c+3].shape[1]]); bpy.data.objects.remove(o)
    return np.concatenate(out, 1)
Wd = np.zeros((len(u), len(BONES))); np.put_along_axis(Wd, WI[u], WW[u], 1); act = np.where(Wd.sum(0) > 0)[0]; Wf = fine(Wd[:, act]); Wf /= Wf.sum(1, keepdims=True)
o_ = h.H-h.hip; M = np.einsum('nb,bij->nij', Wf, h.D[act]); tr = np.einsum('nb,bi->ni', Wf, h.p[act]-np.einsum('bij,bj->bi', h.D[act], o_[act])); X = np.linalg.solve(M, (Y-tr)[..., None])[..., 0]+h.hip
faces2 = np.array([list(p.vertices)+[-1]*(4-len(p.vertices)) for p in cl.data.polygons]); np.savez_compressed('drape_%s.npz' % who, X=X.astype(np.float32), W=Wf.astype(np.float32), act=act, F=faces2.astype(np.int32), cut=fine(cut[:, None].repeat(3, 1))[:, 0].astype(np.float32)); print('ok', X.shape)
