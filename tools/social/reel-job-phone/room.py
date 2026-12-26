"""The steakhouse at night."""
from props import *
FONT = HERE+'/Rubik900.ttf'
def spot(kind, loc, to, power, col, size=.3, **k):
    l = bpy.data.lights.new('l', kind); l.energy = power; l.color = col; o = bpy.data.objects.new('l', l); COL().objects.link(o); o.location = loc; o.rotation_euler = (Vector(to)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if kind == 'AREA': l.size = size; l.shape = 'DISK'
    else: l.shadow_soft_size = size
    for a, v in k.items(): setattr(l, a, v)
    return o
def neon(text, loc, size, col, strength, rot_=(90, 0, 0)):
    c = bpy.data.curves.new('neon', 'FONT'); c.body = text; c.font = bpy.data.fonts.load(FONT); c.size = size; c.align_x = 'CENTER'; c.fill_mode = 'NONE'; c.bevel_depth = size*.022; c.bevel_resolution = 3; o = bpy.data.objects.new('neon', c); COL().objects.link(o); o.location = loc; o.rotation_euler = [R(x) for x in rot_]; c.materials.append(M('E%s:%g' % (col, strength))); return o
def room():
    rs0 = np.random.RandomState(9)
    m, nt, b = mat('brick', '#3a1f17', .85); N, L = nt.nodes, nt.links; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (R(90), 0, 0); br = N.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 4.2; br.inputs['Color1'].default_value = (*lin('#54291d'), 1); br.inputs['Color2'].default_value = (*lin('#331a14'), 1); br.inputs['Mortar'].default_value = (*lin('#17100d'), 1); br.inputs['Mortar Size'].default_value = .018; L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], br.inputs['Vector']); L.new(br.outputs['Color'], b.inputs['Base Color']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .6; bp.inputs['Distance'].default_value = .01; L.new(br.outputs['Color'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    boxm((9, .1, 4.2), (0, 4.6, 2.1), m, 0)
    for sx in (-1, 1): boxm((.1, 12, 4.2), (sx*3.6, 0, 2.1), M('#1a1412'), 0)
    boxm((9, 13, .1), (0, 0, -.05), M('chair'), 0); boxm((9, 13, .1), (0, 0, 3.6), M('#0d0a09'), 0)
    # what is behind the camera: a dark window to the street, lamps, a picture or two
    boxm((9, .1, 4.2), (0, -5.6, 2.1), M('#1c1512'), 0)
    for x in (-1.9, 0, 1.9): boxm((1.35, .04, 1.7), (x, -5.52, 1.75), M('E#23344f:.5'), 0); [boxm((.05, .06, 1.75), (x+q, -5.48, 1.75), M('black'), 0) for q in (-.68, 0, .68)]
    for i in range(26): ball(rs0.uniform(.02, .05), (rs0.uniform(-2.5, 2.5), -5.45, rs0.uniform(1.0, 2.3)), M(('E#ff7a3a:9', 'E#ffd59a:9', 'E#5aa0ff:7', 'E#ff3b4a:8')[rs0.randint(4)]), seg=10)
    for x in (-2.85, -.95, .95, 2.85): ball(.07, (x, -5.35, 2.5), M('E#ffb35c:14'), seg=14)
    # the bar: lit shelves with bottles
    rs = np.random.RandomState(5); B = bottle(); B.location = (0, 0, -5); cols = ['#7a3b12', '#1d4a2a', '#8a6a1c', '#5a1220', '#2a4c5a', '#a8702a']; gm = [mat('bt%d' % i, c, .1, Transmission_Weight=.6, Emission_Strength=.35)[0] for i, c in enumerate(cols)]
    for g, c in zip(gm, cols): g.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (*lin(c), 1)
    for k in range(4):
        z = 1.05+.46*k; boxm((3.6, .30, .03), (0, 4.36, z), M('chair'), .004); boxm((3.5, .02, .025), (0, 4.50, z+.03), M('E#ff9a45:7'), 0)
        for i in range(24):
            if rs.rand() < .12: continue
            r, h = rs.uniform(.030, .046), rs.uniform(.20, .34); lathe('b', [(.001, 0), (r, 0), (r, h*.62), (r*.4, h*.8), (r*.38, h), (.001, h)], gm[rs.randint(6)], (-1.68+.146*i+rs.randn()*.012, 4.34+rs.randn()*.02, z+.016), seg=16)
    boxm((3.9, .7, 1.05), (0, 4.0, .52), M('chair'), .02)
    neon('PARRILLA', (-1.05, 4.05, 2.86), .46, '#ff3b2a', 9); neon('24 HS', (1.55, 4.05, 2.90), .30, '#ffd08a', 5)
    # string of bulbs, and small lamps far away
    for j, (x0, y0, x1, y1) in enumerate(((-3.4, 1.0, 3.4, 3.6), (-3.4, 3.4, 3.4, 1.2), (-3.4, -1.2, 3.4, .2))):
        P = [(x0+(x1-x0)*t, y0+(y1-y0)*t, 2.95-.42*math.sin(math.pi*t)) for t in np.linspace(0, 1, 15)]; tube(P, .006, M('black'))
        for p in P[1:-1]: ball(.030, (p[0], p[1], p[2]-.05), M('E#ffb35c:16'), (1, 1, 1.25), seg=16)
    # two more tables in the back, only as glow and shapes
    for x, y in ((-2.3, 2.6), (2.35, 2.9), (-2.4, .6), (2.5, .9)):
        lathe('tt', [(.001, 0), (.38, 0), (.38, .03), (.001, .03)], M('table'), (x, y, .74)); c = candle(.0, 0); c.location = (x, y, .77); bpy.data.objects[c['light']].data.energy = 1.0
        for a in (.4, 2.4): lathe('bp', [(.001, 0), (.20, .02), (.23, .35), (.12, .58), (.07, .64), (.10, .72), (.11, .80), (.06, .88), (.001, .89)], M('#191417'), (x+.62*math.cos(a), y+.62*math.sin(a), .5), seg=20)
    # the lamp over the table
    lathe('shade', [(.03, .30), (.05, .28), (.23, .02), (.24, .0), (.225, .0), (.045, .26)], M('black'), (0, .35, 2.02), seg=48); ball(.055, (0, .35, 2.07), M('E#ffcf8f:26')); tube([(0, .35, 2.3), (0, .35, 3.6)], .006, M('black'))
def table():
    T = boxm((.98, 2.05, .045), (0, 0, .7275), M('table'), .008)
    for x in (-.4, .4):
        for y in (-.9, .9): boxm((.07, .07, .7), (x, y, .35), M('chair'), .005)
def seat(loc, yaw):
    g = empty(loc, (0, 0, R(yaw))); boxm((.44, .44, .05), (0, .02, .42), M('chair'), .012, parent=g); boxm((.42, .035, .20), (0, .25, .84), M('chair'), .012, (R(-8), 0, 0), g); [boxm((.035, .035, .94 if y > 0 else .42), (sx*.19, y, .47 if y > 0 else .21), M('chair'), .004, parent=g) for sx in (-1, 1) for y in (-.17, .235)]
def lights():
    w = bpy.data.worlds.new('w'); sc = bpy.context.scene; sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (*lin('#141a2a'), 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
    return dict(pend=spot('AREA', (0, .35, 1.98), (0, .3, 0), 44, (1, .76, .50), .46), fill=spot('AREA', (.5, -3.0, 2.3), (0, .5, 1.0), 30, (1, .80, .62), 1.6), rimL=spot('AREA', (-2.2, 2.7, 2.3), (0, .3, 1.1), 60, (1, .36, .24), .7), rimR=spot('AREA', (2.3, 2.6, 2.2), (0, .2, 1.1), 48, (.42, .62, 1.), .7))
