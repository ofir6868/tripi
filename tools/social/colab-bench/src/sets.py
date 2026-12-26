from cast import *
import bl_common as C, os
from PIL import Image, ImageDraw, ImageFont
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts', 'Rubik%s.ttf')
def tex(name, size, fn):
    p = '/tmp/a/%s.png' % name; im = Image.new('RGB', size, 'white'); fn(ImageDraw.Draw(im), im); tmp = p+'.%d.png' % os.getpid(); im.save(tmp); os.replace(tmp, p); return p
def rtl(d, xy, t, sz, col, w=900, anchor='mm'): d.text(xy, t, font=ImageFont.truetype(F % w, sz), fill=col, anchor=anchor, direction='rtl')
def imgmat(name, path, emit=0., rough=.6, bump=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); L.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough
    if emit: L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    if bump:
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 60; bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .02
        tc = N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'], n.inputs['Vector']); L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m
def quad(name, w, h, loc, mat, rot=(90, 0, 0), parent=None):
    o = mesh(name, [(-w/2, -h/2, 0), (w/2, -h/2, 0), (w/2, h/2, 0), (-w/2, h/2, 0)], [(0, 1, 2, 3)], mat, parent, False); uv = o.data.uv_layers.new(name='uv')
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
    o.location = loc; o.rotation_euler = [R(a) for a in rot]; return o
LIGHTS = {}
def area(name, loc, tgt, e, size, col):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = e; l.size = size; l.shape = 'DISK'; l.color = col; o = bpy.data.objects.new(name, l); sc().collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); LIGHTS[name] = (l, e, o); return o
def init(w, h, spp):
    s = C.reset(int(os.environ.get('THR', 4))); C.set_res(s, w, h, spp); s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = -.18; s.cycles.max_bounces = 3; s.cycles.denoising_prefilter = 'FAST'; s.cycles.use_light_tree = True; s.cycles.adaptive_threshold = .04
    wd = bpy.data.worlds.new('W'); s.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes['Background']; bg.inputs[0].default_value = (.62, .76, 1, 1); bg.inputs[1].default_value = .45
    LIGHTS['world'] = (bg.inputs[1], .45, None); return s
def towel_tex():
    def fn(d, im):
        d.rectangle((0, 0, 600, 900), fill='#fdfcf8')
        for y0 in (60, 690):
            for k in range(3): d.rectangle((0, y0+k*42, 600, y0+k*42+22), fill='#2f7fd0')
        rtl(d, (300, 400), 'מלון', 230, '#1f5fb0')
    return tex('towel', (600, 900), fn)
class Towel:
    """Hanging towel between two hands, bottom end fixed at zb (inside the case) or hanging free."""
    def __init__(s, parent, w=.72, L=1.05):
        s.w, s.L = w, L; s.nx, s.nz = 22, 26; me = bpy.data.meshes.new('towel')
        v = [(0, 0, 0)]*(s.nx*s.nz); f = [(j*s.nx+i, (j+1)*s.nx+i, (j+1)*s.nx+i+1, j*s.nx+i+1) for j in range(s.nz-1) for i in range(s.nx-1)]
        me.from_pydata(v, [], f); s.o = link(me, 'towel', TOWELM[0], parent); uv = me.uv_layers.new(name='uv')
        for p in me.polygons:
            for li in p.loop_indices: vi = me.loops[li].vertex_index; uv.data[li].uv = ((vi % s.nx)/(s.nx-1), 1-(vi//s.nx)/(s.nz-1))
        md = s.o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .035
    def set(s, c, sway=0., ph=0., zmin=None):
        """c = centre of the top edge (body coords)."""
        P = []
        for j in range(s.nz):
            q = j/(s.nz-1)
            for i in range(s.nx):
                u = i/(s.nx-1)*2-1; x = u*s.w/2*(1-.06*math.sin(q*3)); z = c[2]-q*s.L-.05*(1-u*u)*(1-q)
                y = c[1]+.035*math.sin(u*7+ph)*(.4+q)+sway*q*q
                if zmin is not None and z < zmin: y += .5*(zmin-z)*0; z = zmin+(z-zmin)*.02
                P.append((c[0]+x, y, z))
        s.o.data.vertices.foreach_set('co', np.array(P, np.float32).ravel()); s.o.data.update()
TOWELM = []
def suitcase(loc, col, yaw=0, corner=False):
    r = empty('case', loc); r.rotation_euler = (0, 0, R(yaw)); m = clay(col, .4, .15, .3, 0)
    box('shell', (.62, .32, .86), (0, 0, .53), m, r, .09); dk = clay('#20242c', .5, .1)
    for k in range(4): box('rib', (.025, .335, .74), (-.2+k*.133, 0, .53), m, r, .012)
    box('zip', (.635, .03, .875), (0, 0, .53), dk, r, .015)
    for sx in (-1, 1):
        cyl('wh', .06, .05, (sx*.23, 0, .06), dk, r, (0, R(90), 0)); tube('h', [(sx*.13, .1, .9), (sx*.13, .1, 1.18), (sx*.13, .1, 1.2)], .014, clay('#aab2bd', .3, 0, 0, 0, metal=.8), r)
    tube('hh', [(-.15, .1, 1.2), (0, .1, 1.21), (.15, .1, 1.2)], .028, dk, r)
    if corner: o = quad('cor', .42, .5, (.08, -.2, .62), TOWELM[0], (80, 12, 0), r)
    return r
def opencase(loc, col, yaw=0):
    r = empty('ocase', loc); r.rotation_euler = (0, 0, R(yaw)); m = clay(col, .4, .15, .3, 0); lin_ = clay('#e9dcc3', .8, .3)
    box('b', (.86, .60, .20), (0, 0, .12), m, r, .07); box('bi', (.76, .5, .06), (0, 0, .215), lin_, r, .02)
    l = empty('lidp', (0, .30, .22), r); l.rotation_euler = (R(-12), 0, 0); box('l', (.86, .14, .60), (0, .05, .30), m, l, .06); box('li', (.76, .03, .5), (0, -.03, .30), lin_, l, .02)
    for i, (x, y, c) in enumerate([(-.25, -.1, '#e2725b'), (.24, .08, '#5b8fc9'), (.2, -.14, '#f0c24b'), (-.2, .12, '#7fb58a')]): box('cl', (.26, .2, .1), (x, y, .27), clay(c, .8, .4), r, .045, (0, 0, i*.4))
    return r
def terminal(s, sign=True, desk=True):
    TOWELM.append(imgmat('towelm', towel_tex(), .06, .95, .6))
    fl = clay('#d9d6cf', .22, 0, 0, 0); box('floor', (40, 40, .2), (0, 6, -.1), fl, None, 0)
    for i in range(-6, 7): box('grout', (.02, 40, .002), (i*1.5, 6, .001), clay('#b9b5ac', .5, 0, 0, 0), None, 0)
    for j in range(-4, 14): box('grout', (40, .02, .002), (0, j*1.5, .0012), clay('#b9b5ac', .5, 0, 0, 0), None, 0)
    # glass wall + sky
    def sky(d, im):
        for y in range(800): q = y/800; d.line((0, y, 1600, y), fill=(int(110+120*q), int(180+50*q), int(240+5*q)))
        for (x, y, r) in [(200, 330, 70), (290, 310, 95), (390, 345, 65), (1050, 200, 60), (1130, 180, 85), (1220, 215, 60)]: d.ellipse((x-r*1.4, y-r*.6, x+r*1.4, y+r*.6), fill='#ffffff')
        if sign: return
        d.rectangle((0, 690, 1600, 800), fill='#9aa39b')
        d.rounded_rectangle((560, 560, 1240, 660), 50, fill='#fbfbfb'); d.polygon([(600, 590), (520, 420), (620, 420), (720, 580)], fill='#ff8a3c'); d.polygon([(880, 640), (760, 740), (860, 740), (1010, 640)], fill='#dfe5ea')
        for k in range(12): d.rounded_rectangle((740+k*34, 590, 756+k*34, 612), 6, fill='#5b7f9e')
    quad('sky', 22, 11, (0, 15, 4.6), imgmat('skym', tex('sky%d' % sign, (1600, 800), sky), .95, 1))
    fr = clay('#f2efe8', .5, .1, 0, 0)
    for i in range(-4, 5): box('mull', (.22, .3, 9), (i*2.7, 14.5, 4.5), fr, None, .04)
    for z in (.4, 4.3, 8.6): box('trans', (24, .3, .2), (0, 14.38, z), fr, None, .04)
    # signs
    def sg(d, im): d.rectangle((0, 0, 1000, 260), fill='#1f2c4d'); rtl(d, (560, 130), 'בידוק ביטחוני', 118, '#ffffff', 700); d.polygon([(110, 60), (110, 200), (40, 130)], fill='#ffc93c'); d.rectangle((108, 108, 180, 152), fill='#ffc93c')
    if sign: b = box('sign', (3.3, .14, .9), (.1, 6.4, 5.35), clay('#1f2c4d', .5, .1), None, .05); quad('signt', 3.2, .83, (.1, 6.32, 5.35), imgmat('signm', tex('sign', (1000, 260), sg), .7))
    for x in ((-1.3, 1.5) if sign else ()): cyl('rod', .03, 4, (x, 6.4, 7), fr)
    def ad(d, im):
        d.rectangle((0, 0, 1200, 700), fill='#ff8a3c'); d.ellipse((60, 60, 330, 330), fill='#ffe08a'); d.pieslice((-200, 480, 1400, 1500), 180, 360, fill='#1c9a8c')
        rtl(d, (720, 210), 'טסים?', 250, '#ffffff'); d.rounded_rectangle((110, 400, 1090, 590), 95, fill='#ffffff'); d.text((600, 493), 'tripmaker.co.il', font=ImageFont.truetype(F % 800, 116), fill='#17323a', anchor='mm')
    if 0: box('adb', (4.0, .3, 2.5), (-.75, 13.4, 4.0), clay('#e8e4da', .5, .1), None, .08); quad('adt', 3.8, 2.22, (-.75, 13.23, 4.0), imgmat('adm', tex('ad', (1200, 700), ad), .7))
    for x in (): cyl('adl', .07, 2.8, (x, 13.4, 1.4), fr)
    # x-ray machine behind the checker
    g = clay('#c3cad3', .45, .12, .2, 0); dk = clay('#2a2f3a', .6, .1); box('xm', (2.0, 2.2, 1.9), (3.1, 3.6, 1.25), g, None, .15); box('xb', (2.03, 2.3, .35), (3.1, 3.6, .28), dk, None, .06)
    for i in range(6): box('cur', (.15, .03, .85), (2.7+i*.165, 2.48, 1.2), dk, None, .01)
    box('belt', (1.1, 2.4, .12), (3.1, 1.7, .72), dk, None, .05); box('beltf', (1.2, 2.3, .6), (3.1, 1.7, .35), g, None, .05)
    # rope barrier
    st = clay('#3a4150', .4, .05, .2, 0, metal=.3); rp = clay('#e2453c', .7, .1, 0, 0)
    for x, ys in ((-3.3, (.9, 3.7, 6.5, 9.3)), (1.7, (2.4, 5.2, 8.0, 10.8) if not sign else ())):
        for y in ys: cyl('post', .05, 1.05, (x, y, .53), st); cyl('base', .2, .05, (x, y, .03), st); sphere('k', .075, (x, y, 1.07), st)
        for a, b_ in zip(ys, ys[1:]): box('rope', (.02, b_-a, .11), (x, (a+b_)/2, .96), rp, None, .008)
    # desk
    wd = clay('#e7dcc6', .5, .2); box('desk', (1.05, .62, 1.02), (.93, -.62, .51), wd, None, .05, (0, 0, R(-22))); box('dtop', (1.2, .74, .07), (.93, -.62, 1.05), clay('#33507a', .4, .1, .3), None, .03, (0, 0, R(-22)))
    def stk(d, im): d.rounded_rectangle((0, 0, 900, 300), 0, fill='#ff8a3c'); d.text((450, 150), 'tripmaker.co.il', font=ImageFont.truetype(F % 800, 104), fill='#ffffff', anchor='mm')
    q = empty('stq', (.93, -.62, .0)); q.rotation_euler = (0, 0, R(-22)); quad('stk', .84, .28, (0, -.3125, .60), imgmat('stkm', tex('stk', (900, 300), stk), .15), (90, 0, 0), q)
    if not desk:                                 # end card: plain desk square to the checker
        for o in [o for o in bpy.data.objects if o.name.split('.')[0] in ('desk', 'dtop', 'stk')]: o.hide_render = True
        f = empty('dF', (.82, -.05, 0)); f.rotation_euler = (0, 0, R(-22)); box('desk2', (1.9, .62, 1.02), (0, -.60, .51), wd, f, .05); box('dtop2', (2.05, .74, .07), (0, -.60, 1.05), clay('#33507a', .4, .1, .3), f, .03)
    area('key', (-3.2, -5.5, 5.2), (0, 0, 1.8), 560, 1.8, (1, .92, .80)); area('rim', (3.5, 4.0, 5.2), (0, 0, 1.8), 380, 1.6, (.75, .87, 1)); area('fill', (4.2, -4.5, 2.6), (0, 0, 1.7), 70, 3, (1, .85, .75)); area('back', (0, 5, 7.5), (0, 5, 0), 380, 5, (1, .97, .92))
    l = bpy.data.lights.new('spot', 'SPOT'); l.energy = 0; l.spot_size = R(34); l.spot_blend = .35; l.shadow_soft_size = .15; l.color = (1, .95, .82); o = bpy.data.objects.new('spot', l); s.collection.objects.link(o); LIGHTS['spot'] = (l, 0, o)
def mood(k, spot=0.):
    """k=1 normal terminal, 0 = black interrogation room; spot = lamp energy."""
    for n, (l, e, o) in LIGHTS.items():
        if n == 'spot': l.energy = spot
        elif n == 'world': l.default_value = e*(k*.92+.08) if k > .1 else e*k*4
        else: l.energy = e*(k if n != 'rim' else max(k, .3) if n != 'fill' else e*max(k, .5) / e)
    for n in ('skym', 'signm', 'adm'):
        m = bpy.data.materials.get(n)
        if m: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = {'skym': .95, 'signm': .7, 'adm': .75}[n]*k
def look(cam, loc, tgt, lens, foc=None, f=2.8, roll=0):
    cam.location = loc; q = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y'); cam.rotation_euler = (q.to_matrix().to_4x4() @ Matrix.Rotation(R(roll), 4, 'Z')).to_euler(); d = cam.data
    d.sensor_fit = 'VERTICAL'; d.sensor_height = 36; d.lens = lens; d.dof.use_dof = True; d.dof.focus_distance = (Vector(foc or tgt)-Vector(loc)).length; d.dof.aperture_fstop = f
