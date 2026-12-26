"""Shared pieces: slabs, towers, camera, easing. Frames are 30 fps."""
import bpy, math, os, sys, json, random
import numpy as np
from mathutils import Vector, Euler, Matrix, noise
import bl_common as C
FPS = 30
TEX = os.environ.get('YTEX', '/tmp/y/tex'); MJ = json.load(open(TEX+'/m/msgs.json'))
def clamp(x, a=0., b=1.): return max(a, min(b, x))
def ss(a, b, x): x = clamp((x-a)/(b-a)); return x*x*(3-2*x)
def lerp(a, b, t): return a+(b-a)*t
def eout(x, p=3): x = clamp(x); return 1-(1-x)**p
def ein(x, p=3): return clamp(x)**p
def eio(x, p=3): x = clamp(x); return .5*(2*x)**p if x < .5 else 1-.5*(2-2*x)**p
def spring(t, f=3.2, d=7.): return 1-math.exp(-d*t)*math.cos(2*math.pi*f*t) if t > 0 else 0.
def path(keys, t):
    """keys = [(t, value, power)] ease in-out between keys; value may be tuple"""
    if t <= keys[0][0]: return keys[0][1]
    for (a, va, *_), (b, vb, *p) in zip(keys, keys[1:]):
        if t <= b:
            k = eio((t-a)/(b-a), p[0] if p else 2.2)
            return tuple(lerp(x, y, k) for x, y in zip(va, vb)) if isinstance(va, tuple) else lerp(va, vb, k)
    return keys[-1][1]
def warp(t, W):
    """new time -> the time the camera keys were written in"""
    if t <= W[0][0]: return W[0][1]+t-W[0][0]
    for (a, x), (b, y) in zip(W, W[1:]):
        if t <= b: return x+(y-x)*(t-a)/(b-a)
    return W[-1][1]+t-W[-1][0]
def pull(zf, t, amt=9., v0=85.):
    """how far back the camera sits while it races up"""
    v = sum(abs(zf(t+d+.02)-zf(t+d-.02))/.04 for d in (-.05, -.025, 0, .025, .05))/5; x = min(1, v/v0); return amt*x*x*(3-2*x)
def fbm(t, seed=0, o=3):
    return sum(noise.noise((t*2**i, seed*7.3+i*3.1, 1.7))/2**i for i in range(o))

def mat(name, col=(.8, .8, .8), rough=.6, metal=0., coat=0., emit=0., ecol=None, sss=0.):
    m, nt, N, L = C.new_mat(name); b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    if emit: b.inputs['Emission Color'].default_value = (*(ecol or col), 1); b.inputs['Emission Strength'].default_value = emit
    if sss: b.inputs['Subsurface Weight'].default_value = sss
    return m
_mesh = {}
DEPTH = 1.15
def slab_mesh(key, glow=.25, rough=.5, depth=DEPTH):
    k = (key, glow, depth)
    if k in _mesh: return _mesh[k]
    v = MJ[key]; w, h = v['w'], v['h']; r = min(.5, h*.32); bev = .13; tail = not v['sys'] and key != 'card'
    # outline: rounded rectangle, plus a small tail at the lower corner of the speaker's side
    pts = []; n = 10; hw, hh = w/2-bev, h/2-bev; r -= bev*.5; side = -1 if v['mine'] else 1
    for cx, cy, a0 in ((hw-r, hh-r, 0), (-hw+r, hh-r, 90), (-hw+r, -hh+r, 180), (hw-r, -hh+r, 270)):
        for i in range(n+1): a = math.radians(a0+90*i/n); pts.append((cx+r*math.cos(a), cy+r*math.sin(a)))
    if tail:
        T = [(side*(hw), -hh+r+.12), (side*(hw+.10), -hh+.34), (side*(hw+.46), -hh+.02), (side*(hw-.05), -hh-.0)]
        out = []
        if side > 0:
            for p in pts:
                if p[0] > hw-r and p[1] < -hh+r: continue
                out.append(p)
            out += [T[3], T[2], T[1], T[0]]
        else:
            for p in pts[:2*(n+1)]: out.append(p)
            out += [T[0], T[1], T[2], T[3]]; out += pts[3*(n+1):]
        pts = out
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; sp = cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for p, q in zip(sp.points, pts): p.co = (*q, 0, 1)
    sp.use_cyclic_u = True; cu.extrude = depth/2-bev; cu.bevel_depth = bev; cu.bevel_resolution = 4
    o = bpy.data.objects.new('c', cu); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    me.transform(Matrix.Rotation(math.radians(90), 4, 'X'))           # face towards -Y, up = Z
    uv = me.uv_layers.new(name='P') if not me.uv_layers else me.uv_layers[0]
    co = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
    u = np.clip(co[li, 0]/w+.5, .004, .996); q = np.clip(co[li, 2]/h+.5, .006, .994); uv.data.foreach_set('uv', np.stack([u, q], 1).ravel())
    no = np.empty(len(me.polygons)*3); me.polygons.foreach_get('normal', no)
    me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(35))
    m, nt, N, L = C.new_mat('slab_'+key); b = N['Principled BSDF']; t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TEX}/m/{key}.png', check_existing=True); t.extension = 'EXTEND'; t.interpolation = 'Cubic'
    L.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = .12; b.inputs['Coat Roughness'].default_value = .25; b.inputs['Specular IOR Level'].default_value = .3
    L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = glow
    if v['sys']: b.inputs['Roughness'].default_value = .18
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 40; bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .02; tc = N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'], nz.inputs['Vector']); L.new(nz.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    me.materials.clear(); me.materials.append(m); me.polygons.foreach_set('material_index', [0]*len(me.polygons)); me.update()
    _mesh[k] = me; return me
def slab(key, glow=.25, scale=1., depth=DEPTH):
    o = bpy.data.objects.new('S_'+key, slab_mesh(key, glow, depth=depth)); bpy.context.scene.collection.objects.link(o); o.scale = (scale,)*3; o['h'] = MJ[key]['h']*scale; o['w'] = MJ[key]['w']*scale; o['key'] = key; return o
FK = [k for k in MJ if k[0] in 'fm' and k != 'f']; EX = ['v0', 'v1', 'v2', 'p0', 'poll', 's0', 's1', 's2']
def feed(rnd):
    """endless plausible order of filler keys"""
    last = []
    while True:
        k = rnd.choice(FK) if rnd.random() < .87 else rnd.choice(EX)
        if k in last: continue
        last = (last+[k])[-9:]; yield k
SHORT = ['m7', 'm1', 'm8', 'm10', 'm2', 'm0', 'm9', 'f18', 'm3', 'm4', 'm5']
DECK = [k for k in FK+EX if k not in SHORT]; random.Random(77).shuffle(DECK)
def tower(z0, z1, heroes=(), seed=1, glow=.25, gap=.07, fscale=1.25, jitter=1., deck=(0, 0), shorts=()):
    """Stack of slabs from z0 to z1. heroes = [(z of centre, key, scale)]. Returns list of dict(o, z, x, yaw, hero)"""
    rnd = random.Random(seed); fd = feed(rnd); dk = list(DECK[deck[0]:deck[1]]); sh_ = list(shorts) or list(SHORT); out = []; H = sorted(heroes); HZ_ = [h[0] for h in H]; z = z0; hi = 0
    def put(key, z, sc, hero):
        o = slab(key, glow, sc); v = MJ[key]; side = 0 if v['sys'] else (-1 if v['mine'] else 1); w = v['w']*sc
        x = 0 if hero and hero != 'side' else side*max(0, 3.1-w/2)*.9+rnd.uniform(-.25, .25)*jitter; y = 0 if hero else rnd.uniform(-.22, .22)*jitter; yaw = (0 if hero else rnd.gauss(0, 3.0))*jitter
        o.location = (x, y, z); o.rotation_euler = (0, 0, math.radians(yaw)); out.append(dict(o=o, z=z, x=x, y=y, yaw=yaw, hero=hero, key=key, h=o['h'])); return o
    while z < z1:
        if hi < len(H):
            zc, key, sc = H[hi][:3]; h = MJ[key]['h']*sc
            if z+1.2 > zc-h/2: put(key, z+h/2, sc, True); H[hi] = (*H[hi][:3], z+h/2); z += h+gap; hi += 1; continue
        k = dk.pop(0) if dk and any(-14 < z-q < 13 for q in HZ_) else next(fd); sc = fscale; h = MJ[k]['h']*sc
        if hi < len(H) and z+h+gap > H[hi][0]-MJ[H[hi][1]]['h']*H[hi][2]/2: dk.insert(0, k) if k in DECK else None; k = sh_[hi % len(sh_)]; h = MJ[k]['h']*sc
        put(k, z+h/2, sc, False); z += h+gap
    return out
def haze(m, col, dist, amax=.97):
    """fade a material into the air with distance from the camera"""
    N, L = m.node_tree.nodes, m.node_tree.links; out = N['Material Output']; src = out.inputs[0].links[0].from_socket; cd = N.new('ShaderNodeCameraData'); a = N.new('ShaderNodeMath'); a.operation = 'DIVIDE'; L.new(cd.outputs['View Distance'], a.inputs[0]); a.inputs[1].default_value = -dist; e = N.new('ShaderNodeMath'); e.operation = 'EXPONENT'; L.new(a.outputs[0], e.inputs[0]); q = N.new('ShaderNodeMath'); q.operation = 'SUBTRACT'; q.inputs[0].default_value = 1; L.new(e.outputs[0], q.inputs[1]); u = N.new('ShaderNodeMath'); u.operation = 'MULTIPLY'; L.new(q.outputs[0], u.inputs[0]); u.inputs[1].default_value = amax
    em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (*col, 1); mx = N.new('ShaderNodeMixShader'); L.new(u.outputs[0], mx.inputs[0]); L.new(src, mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0])
def key(o, f, loc=None, rot=None, scl=None):
    if loc is not None: o.location = loc; o.keyframe_insert('location', frame=f)
    if rot is not None: o.rotation_euler = rot; o.keyframe_insert('rotation_euler', frame=f)
    if scl is not None: o.scale = scl if hasattr(scl, '__len__') else (scl,)*3; o.keyframe_insert('scale', frame=f)
def linear():
    for a in bpy.data.actions:
        for l in getattr(a, 'layers', []):
            for s in l.strips:
                for cb in s.channelbags:
                    for fc in cb.fcurves:
                        n = len(fc.keyframe_points); fc.keyframe_points.foreach_set('interpolation', [1]*n)
def animate(T0, T1, fn, pad=1):
    """fn(t, f) sets keys for every frame of the shot"""
    f0, f1 = int(round(T0*FPS)), int(round(T1*FPS))
    for f in range(f0-pad, f1+pad+1): fn(f/FPS, f)
    linear()
def camera(sc, lens=24., fstop=None):
    cd = bpy.data.cameras.new('Cam'); cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam; cd.lens = lens; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.sensor_width = 36; cd.clip_start = .05; cd.clip_end = 1e6
    if fstop: cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop; cd.dof.focus_distance = 9
    return cam
def aim(cam, f, loc, target, roll=0., focus=None, lens=None):
    d = Vector(target)-Vector(loc); q = d.to_track_quat('-Z', 'Y'); e = (q.to_matrix() @ Matrix.Rotation(math.radians(roll), 3, 'Z')).to_euler('XYZ', cam.rotation_euler)
    key(cam, f, loc=loc, rot=e)
    if focus is not None: cam.data.dof.focus_distance = focus; cam.data.dof.keyframe_insert('focus_distance', frame=f)
    if lens is not None: cam.data.lens = lens; cam.data.keyframe_insert('lens', frame=f)
def sun(sc, el, az, energy, col, angle=.6):
    ld = bpy.data.lights.new('Sun', 'SUN'); ld.energy = energy; ld.color = col; ld.angle = math.radians(angle); o = bpy.data.objects.new('Sun', ld); sc.collection.objects.link(o)
    e, a = math.radians(el), math.radians(az); d = Vector((math.sin(a)*math.cos(e), math.cos(a)*math.cos(e), math.sin(e))); o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); return o, d
def area(sc, loc, target, size, power, col=(1, 1, 1), spread=180):
    ld = bpy.data.lights.new('A', 'AREA'); ld.energy = power; ld.size = size; ld.color = col; ld.spread = math.radians(spread); o = bpy.data.objects.new('A', ld); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; return o
def setup(W, H, spp, look='AgX - Medium High Contrast', expo=0., shutter=.5):
    sc = C.reset(threads=int(os.environ.get('THREADS', '4'))); _mesh.clear(); C.set_res(sc, W, H, spp); sc.render.fps = FPS; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = look; sc.view_settings.exposure = expo
    sc.render.use_motion_blur = shutter > 0; sc.render.motion_blur_shutter = shutter; sc.cycles.sample_clamp_indirect = 4; sc.cycles.adaptive_threshold = .02
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; return sc
def merged(name, V, F, m, smooth=False, attrs=None):
    me = bpy.data.meshes.new(name); V = np.asarray(V, np.float32).reshape(-1, 3); F = np.asarray(F, np.int32); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, F.shape[1], dtype=np.int32)); me.update(calc_edges=True)
    if smooth: me.polygons.foreach_set('use_smooth', [True]*len(F))
    for k, a in (attrs or {}).items(): at = me.attributes.new(k, 'FLOAT', 'FACE'); at.data.foreach_set('value', np.asarray(a, np.float32))
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); return o
CF = np.array([[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]])
def cubes(name, B, m, attr=None):
    """B = rows (cx, cy, z0, sx, sy, sz, yaw)"""
    B = np.asarray(B, float); n = len(B); u = np.array([[-.5, -.5, 0], [.5, -.5, 0], [.5, .5, 0], [-.5, .5, 0], [-.5, -.5, 1], [.5, -.5, 1], [.5, .5, 1], [-.5, .5, 1]])
    p = u[None]*B[:, None, 3:6]; c, s = np.cos(B[:, 6])[:, None], np.sin(B[:, 6])[:, None]; V = np.stack([p[..., 0]*c-p[..., 1]*s+B[:, 0:1], p[..., 0]*s+p[..., 1]*c+B[:, 1:2], p[..., 2]+B[:, 2:3]], -1)
    F = (CF[None]+np.arange(n)[:, None, None]*8).reshape(-1, 4); return merged(name, V, F, m, attrs={k: np.repeat(a, 6) for k, a in (attr or {}).items()})
def levels(tw_, TS):
    """Every hero in TS gets pushed in at its time: until then the whole tower above it sits lower by its height. Parents all slabs to one empty per level."""
    H = sorted([d for d in tw_ if d['key'] in TS and d['hero']], key=lambda d: d['z']); E = []
    for i in range(len(H)+1): e = bpy.data.objects.new(f'L{i}', None); bpy.context.scene.collection.objects.link(e); E.append(e)
    for d in tw_: n = sum(1 for h in H if h['z'] < d['z']-.01); d['lv'] = n; d['o'].parent = E[n]
    return H, E
def slams(t, f, tw_, LV, TS, left=('a2', 'h2', 'h5', 'x2', 'x4')):
    """hero slabs fly in and hit the tower at TS[key]+.2; their neighbours shake for a moment. TS value None = there from the start"""
    H, E = LV; dz = 0.
    for i, e in enumerate(E):
        if i: h = H[i-1]; q = (t-TS[h['key']]-.13)/.10; v = t-TS[h['key']]-.23; k = clamp(q)**1.5 if q < 1 else 1+.10*math.exp(-9*v)*math.sin(24*v); dz -= (h['h']+.07)*(1-k)
        key(e, f, loc=(0, 0, dz))
    off = {}
    for d in H:
        ts = TS[d['key']]; s = -1 if d['key'] in left else 1; q = (t-ts)/.2; far = q < -.4
        if q < 0: loc = (s*17, -8, d['z']+3) if not far else (s*17, -90, d['z']-60); rot = (0, 0, s*.9)
        else: e_ = q**1.35 if q < 1 else 1; v = t-ts-.2; b = math.exp(-9*v)*math.sin(26*v) if v > 0 else 0; loc = (s*17*(1-e_)+d['x']-s*.24*b, -8*(1-e_)+.4*b, d['z']+3*(1-e_)); rot = (0, 0, s*(.9*(1-e_)+.04*b))
        key(d['o'], f, loc=loc, rot=rot); u = t-ts-.2
        for n in d['near']:
            a = .32*math.exp(-abs(n['z']-d['z'])/9); v = u-abs(n['z']-d['z'])*.006
            if v > 0: off[n['id']] = off.get(n['id'], 0)+s*a*math.exp(-8*v)*math.sin(24*v)
    for n in LV[0][0]['allnear']: w = off.get(n['id'], 0); key(n['o'], f, loc=(n['x']-w*.9, n['y']+abs(w)*.5, n['z']), rot=(0, 0, math.radians(n['yaw'])+w*.06))
def prep(tw_, TS, r=26):
    for i, d in enumerate(tw_): d['id'] = i
    LV = levels(tw_, TS); al = {}
    for h in LV[0]: h['near'] = [d for d in tw_ if abs(d['z']-h['z']) < r and d['key'] not in TS]; al.update({d['id']: d for d in h['near']})
    LV[0][0]['allnear'] = list(al.values()); return LV
def wisps(sc, spots, col, k=1.):
    """soft shreds of cloud close to the camera: noise-cut cards. spots = [(x, y, z, size)]"""
    m, nt, N, L = C.new_mat('wisp'); N.remove(N['Principled BSDF']); tc = N.new('ShaderNodeTexCoord'); oi = N.new('ShaderNodeObjectInfo'); ad = N.new('ShaderNodeVectorMath'); L.new(tc.outputs['Object'], ad.inputs[0]); sc_ = N.new('ShaderNodeVectorMath'); sc_.operation = 'SCALE'; L.new(oi.outputs['Location'], sc_.inputs[0]); sc_.inputs['Scale'].default_value = .37; L.new(sc_.outputs[0], ad.inputs[1]); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.7; n.inputs['Detail'].default_value = 6; n.inputs['Roughness'].default_value = .55; L.new(ad.outputs[0], n.inputs['Vector']); g = N.new('ShaderNodeVectorMath'); g.operation = 'LENGTH'; L.new(tc.outputs['Object'], g.inputs[0])
    a = N.new('ShaderNodeMapRange'); a.interpolation_type = 'SMOOTHSTEP'; a.inputs[1].default_value = 1.; a.inputs[2].default_value = .1; L.new(g.outputs['Value'], a.inputs[0]); b = N.new('ShaderNodeMapRange'); b.interpolation_type = 'SMOOTHSTEP'; b.inputs[1].default_value = .36; b.inputs[2].default_value = .72; L.new(n.outputs[0], b.inputs[0]); q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; L.new(a.outputs[0], q.inputs[0]); L.new(b.outputs[0], q.inputs[1]); w = N.new('ShaderNodeMath'); w.operation = 'MULTIPLY'; L.new(q.outputs[0], w.inputs[0]); w.inputs[1].default_value = k
    e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); t = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); L.new(w.outputs[0], mx.inputs[0]); L.new(t.outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs[0])
    me = bpy.data.meshes.new('w'); me.from_pydata([(-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)], [], [(0, 1, 2, 3)]); me.materials.append(m)
    for x, yy, z, s in spots: o = bpy.data.objects.new('w', me); sc.collection.objects.link(o); o.location = (x, yy, z); o.scale = (s*1.5, 1, s); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
def render(sc, frames, out, prefix, wrap=None):
    os.makedirs(out, exist_ok=True)
    import gpu_pick; gpu_pick.go(sc)
    for f in frames:
        p = f'{out}/{prefix}_{f:04d}.png'
        if os.path.exists(p) and not os.environ.get('FORCE'): continue
        sc.frame_set(f); (wrap or C.render_png)(sc, p, sc.view_settings.exposure) if False else C.render_png(sc, p, exposure=sc.view_settings.exposure)
