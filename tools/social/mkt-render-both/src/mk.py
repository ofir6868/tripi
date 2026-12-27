"""Shared by the two product Reels: phone, glass, clouds, plane-text textures, baking, tracking. Blender 5.3 (bpy), Cycles."""
import bpy, math, os, sys, json, numpy as np
from mathutils import Vector, Matrix, Euler
import bl_common as C, rig
from rig import clay, box, cyl, sphere, tube, lathe, smooth_prof, mesh, empty, lin, R
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); TEX = os.environ.get('TEXDIR', '/tmp/m/tex'); os.makedirs(TEX, exist_ok=True)
FPS = 30
def F(s, w=900): f = ImageFont.truetype(HERE+'/Rubik.ttf', int(s)); f.set_variation_by_axes([w]); return f
clamp = lambda x, a=0., b=1.: max(a, min(b, x)); lerp = lambda a, b, k: a+(b-a)*k
def ph(t, a, d): return clamp((t-a)/d)
eout = lambda k: 1-(1-k)**3; ein = lambda k: k**3; eio = lambda k: k*k*(3-2*k); eio2 = lambda k: k**3*(k*(6*k-15)+10)
eback = lambda k, s=1.6: 1+(s+1)*(k-1)**3+s*(k-1)**2
def ring(t, a, amp, fr, dec): u = t-a; return 0. if u < 0 else amp*math.sin(2*math.pi*fr*u)*math.exp(-u*dec)
def kf(t, K, e=eio):
    if t <= K[0][0]: return np.array(K[0][1], float) if hasattr(K[0][1], '__len__') else K[0][1]
    for (a, u), (b, v) in zip(K, K[1:]):
        if t <= b: k = e((t-a)/(b-a)); return np.array(u, float)*(1-k)+np.array(v, float)*k if hasattr(u, '__len__') else u*(1-k)+v*k
    return np.array(K[-1][1], float) if hasattr(K[-1][1], '__len__') else K[-1][1]
def init(w, h, spp, thr=4):
    s = C.reset(thr); rig._m.clear(); rig.BOIL.clear(); rig._sph.clear(); C.set_res(s, w, h, spp); s.render.fps = FPS
    s.view_settings.view_transform = 'Khronos PBR Neutral'
    s.render.use_motion_blur = True; s.render.motion_blur_shutter = .5; s.render.motion_blur_position = 'CENTER'
    wd = bpy.data.worlds.new('w'); s.world = wd; wd.use_nodes = True; return s
def tex(name, size, fn, mode='RGB', bg=(0, 0, 0)):
    p = f'{TEX}/{name}.png'; im = Image.new(mode, size, bg); fn(ImageDraw.Draw(im), im); im.save(p); return p
def imgmat(name, path, emit=0., rough=.6, alpha=False, coat=0., tint=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); t.extension = 'EXTEND'
    b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat
    if emit: b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Specular IOR Level'].default_value = 0; L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    else: L.new(t.outputs[0], b.inputs['Base Color'])
    if alpha: L.new(t.outputs[1], b.inputs['Alpha'])
    return m
def quad(name, w, h, loc, mat, parent=None, rot=(90, 0, 0), sub=0):
    """upright by default, faces -y."""
    n = sub+1; v = [(-w/2+w*i/n, -h/2+h*j/n, 0) for j in range(n+1) for i in range(n+1)]; f = [(j*(n+1)+i, j*(n+1)+i+1, (j+1)*(n+1)+i+1, (j+1)*(n+1)+i) for j in range(n) for i in range(n)]
    o = mesh(name, v, f, mat, parent); uv = o.data.uv_layers.new(name='u')
    for l in o.data.loops: x, y, _ = o.data.vertices[l.vertex_index].co; uv.data[l.index].uv = (x/w+.5, y/h+.5)
    o.location = loc; o.rotation_euler = [R(a) for a in rot]; return o
def slab(name, W_, H_, D_, r, m, par=None, bev=.03, loc=(0, 0, 0), rot=(90, 0, 0)):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; bev = min(bev, D_*.49); c.extrude = D_/2-bev; c.bevel_depth = bev; c.bevel_resolution = 5; q = c.splines.new('POLY'); P = []; w_, h_ = W_-2*bev, H_-2*bev; r = max(.001, min(r, w_/2, h_/2))
    for cx, cy, a0 in ((w_/2-r, h_/2-r, 0), (-w_/2+r, h_/2-r, 90), (-w_/2+r, -h_/2+r, 180), (w_/2-r, -h_/2+r, 270)):
        for i in range(17): a = R(a0+i*90/16); P.append((cx+r*math.cos(a), cy+r*math.sin(a)))
    q.points.add(len(P)-1); q.use_cyclic_u = True
    for a, b in zip(q.points, P): a.co = (*b, 0, 1)
    o = bpy.data.objects.new(name, c); rig.sc().collection.objects.link(o); c.materials.append(m); o.parent = par; o.location = loc; o.rotation_euler = [R(a) for a in rot]; return o
def txt3d(s, size, loc, mat, par=None, ext=.02, bev=.006, rot=(90, 0, 0), font='Rubik900.ttf'):
    x = bpy.data.curves.new('t', 'FONT'); x.font = bpy.data.fonts.load(HERE+'/'+font); x.body = s; x.size = size; x.align_x = 'CENTER'; x.align_y = 'CENTER'; x.extrude = ext; x.bevel_depth = bev; x.bevel_resolution = 2
    o = bpy.data.objects.new('t', x); rig.sc().collection.objects.link(o); x.materials.append(mat); o.parent = par; o.location = loc; o.rotation_euler = [R(a) for a in rot]; return o
def area(name, loc, target, power, size, col=(1, 1, 1), parent=None):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power; l.size = size; l.color = col; o = bpy.data.objects.new(name, l); rig.sc().collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.parent = parent; return o
def sun(rot, power, ang=2.5, col=(1, .93, .82)):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.angle = R(ang); l.color = col; o = bpy.data.objects.new('sun', l); rig.sc().collection.objects.link(o); o.rotation_euler = [R(a) for a in rot]; return o
def metal(col, rough=.22): return clay(col, rough, 0, .5, 0, metal=.95)
PW, PH_ = 2.16, 4.50                    # the phone, and its glass (screen 1170 x 2532)
SCRW, SCRH = 2.0, 2.0*2532/1170
def phone(name='phone'):
    e = empty(name); fr = metal('#e8964a', .18); gl = clay('#04050a', .06, 0, 1., 0); bk = clay('#d9772c', .32, 0, .7, 0, metal=.35)
    slab('body', PW, PH_, .24, .36, fr, e, .055); slab('glass', PW-.07, PH_-.07, .262, .335, gl, e, .018)
    slab('back', PW-.16, PH_-.16, .03, .30, bk, e, .012, (0, .127, 0))
    for z, l, sx in ((.9, .5, 1), (.95, .22, -1), (.45, .36, -1), (0, .36, -1)): box('btn', (.05, .08, l), (sx*1.085, 0, z), fr, e, .02)
    slab('isl', .98, 1.0, .09, .26, clay('#c96a22', .25, 0, .8, 0, metal=.4), e, .03, (.46, .155, 1.55))
    for x, z in ((.68, 1.80), (.68, 1.30), (.22, 1.55)):
        o = cyl('lens', .19, .09, (x, .20, z), fr, e, (R(90), 0, 0), .015); o = cyl('lensg', .155, .10, (x, .204, z), clay('#05070d', .04, 0, 1., 0), e, (R(90), 0, 0), .012)
    return e
GLASS_Y = -.134                          # where the picture lies, in the phone's own space
def scr_corners(): return [Vector((x*SCRW/2, GLASS_Y, z*SCRH/2)) for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
def rect(w, h, y): return [Vector((x*w/2, y, z*h/2)) for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
def cloud(x, y, z, k, par=None, mat=None):
    e = empty('cloud', (x, y, z), par); m = mat or clay('#ffffff', .95, .25, 0, 0, 3., emit=.32)
    for dx, dz, r, dy in ((-1.25, -.12, .55, 0), (-.55, .10, .78, .1), (.35, .28, .95, 0), (1.15, .0, .68, .1), (0, -.25, .75, -.2), (.75, -.25, .6, -.25), (-.95, -.25, .5, -.2)): sphere('cl', r*k, (dx*k, dy*k, dz*k), m, e, (1.12, .75, .82))
    return e
# ---------------- animation: every moving thing is placed by one function of time, then baked
def bake(objs, pose, n, extra=None):
    """all poses first, then keys: straight lines between frames, but a thing that is put away or fetched jumps, it never smears across the picture."""
    kp = bpy.context.preferences.edit; F_ = range(-1, n+2); P = []
    for f in F_:
        pose(f/FPS); P.append([(tuple(o.location), tuple(o.rotation_euler), tuple(o.scale)) for o in objs]+[getattr(d, p) for d, p in (extra or [])])
    J = {}; m = len(objs); prev = [list(P[0][i][1]) for i in range(m)]
    for j, f in enumerate(F_):
        for i, o in enumerate(objs):
            l, r, sc_ = P[j][i]; r = [a+2*math.pi*round((b-a)/(2*math.pi)) for a, b in zip(r, prev[i])]; prev[i] = r; o.location, o.rotation_euler, o.scale = l, r, sc_; nx = P[min(j+1, len(P)-1)][i]
            jump = (Vector(nx[0])-Vector(l)).length > 6 or (min(sc_[0], nx[2][0]) < .001 < max(sc_[0], nx[2][0])); kp.keyframe_new_interpolation_type = 'CONSTANT' if jump else 'LINEAR'
            for q in ('location', 'rotation_euler', 'scale'): o.keyframe_insert(q, frame=f)
            if jump: J.setdefault(i, set()).add(f)
            if jump:                                                                  # the jump falls while the shutter is closed: no ghost of it in any frame
                kp.keyframe_new_interpolation_type = 'LINEAR'; r2 = [a+2*math.pi*round((b-a)/(2*math.pi)) for a, b in zip(nx[1], r)]; o.location, o.rotation_euler, o.scale = nx[0], r2, nx[2]
                for q in ('location', 'rotation_euler', 'scale'): o.keyframe_insert(q, frame=f+.5)
                if os.environ.get('JUMPS'): print('JUMP', f+1, o.name, [round(v, 1) for v in l], [round(v, 1) for v in nx[0]], round(sc_[0], 3), round(nx[2][0], 3))
        kp.keyframe_new_interpolation_type = 'LINEAR'
        for i, (d, p) in enumerate(extra or []): setattr(d, p, P[j][m+i]); d.keyframe_insert(p, frame=f)
    for i, F in J.items():                                                          # said once more to the keys themselves: hold still, then jump
        act = objs[i].animation_data.action; bag = act.layers[0].strips[0].channelbag(objs[i].animation_data.action_slot)
        for fc in bag.fcurves:
            for k_ in fc.keyframe_points:
                if round(k_.co.x, 3) in F: k_.interpolation = 'CONSTANT'
def track(s, cam, things, n, sub=8, path=None, shutter=.5):
    """things: name -> (object, 4 corners). Image positions (0..1) at `sub` moments of every frame."""
    from bpy_extras.object_utils import world_to_camera_view as w2c
    out = {k: [] for k in things}
    for f in range(n):
        fr = {k: [] for k in things}
        for q in range(sub):
            u = f+((q+.5)/sub-.5)*shutter; i = math.floor(u); s.frame_set(i, subframe=u-i)
            for k, (o, P) in things.items(): m = o.matrix_world; fr[k].append([(lambda v: (round(v.x, 6), round(1-v.y, 6), round(v.z, 4)))(w2c(s, cam, m @ p)) for p in P])
        for k in things: out[k].append(fr[k])
    if path: json.dump(out, open(path, 'w'))
    return out
def plane(par=None):
    """a clay airliner, nose toward -x."""
    pl = empty('plane', parent=par); wh, org, nv, tl = clay('#ffffff', .3, .04, .6, 0), clay('#ff7a2f', .32, .04, .6, 0), clay('#1a2550', .15, 0, 1., 0), clay('#12857c', .35, 0, .6, 0)
    b = lathe('fus', smooth_prof([(.02, -1.55), (.16, -1.35), (.33, -.7), (.36, .2), (.33, .85), (.20, 1.25), (.02, 1.42)], 8), wh, pl, 1., 56); b.rotation_euler = (0, R(-90), 0); b.rotation_euler = (0, R(90), 0)
    def wing(P, m, th=.045): o = mesh('wing', [(*p, z) for z in (-th, th) for p in P], [(0, 1, 2, 3)[::-1], (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, pl, False); md = o.modifiers.new('b', 'BEVEL'); md.width = .04; md.segments = 4; return o
    for sy in (-1, 1):
        wing([(-.45, sy*.2), (.40, sy*.2), (.85, sy*1.85), (.52, sy*1.85)][::sy], wh).location = (0, 0, -.06); wing([(1.0, sy*.1), (1.38, sy*.1), (1.55, sy*.70), (1.32, sy*.70)][::sy], org).location = (0, 0, .1)
        wing([(.80, sy*1.80), (.52, sy*1.80), (.70, sy*1.97), (.88, sy*1.97)][::-sy], org, .06).location = (0, 0, -.03)
        en = lathe('eng', smooth_prof([(.10, -.24), (.155, -.1), (.155, .1), (.12, .26)]), org, pl, 1.); en.location = (.02, sy*.76, -.22); en.rotation_euler = (0, R(-90), 0); cyl('engin', .11, .03, (-.245, sy*.76, -.22), nv, pl, (0, R(90), 0), .005)
        for i in range(9): sphere('win', 1, (-.78+i*.20, sy*.342, .10), nv, pl, (.042, .03, .055))
    fn = mesh('fin', [(x, y, z) for y in (-.045, .045) for x, z in ((.92, .25), (1.38, .20), (1.66, .95), (1.38, .95))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], org, pl, False); md = fn.modifiers.new('b', 'BEVEL'); md.width = .04; md.segments = 4
    sphere('cock', 1, (-1.14, 0, .17), nv, pl, (.20, .215, .10)); return pl
