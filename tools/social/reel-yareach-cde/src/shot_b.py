"""Shot B: out of the clouds into golden light. t = 5.55..8.35 s. Local height 0 = top of the cloud sea."""
from ylib import *
from shot_a import sky, mat
T0, T1 = 4.8, 7.4
WP = [(4.55, 5.4), (5.22, 6.05), (6.02, 6.92), (6.27, 7.25), (7.12, 8.05), (7.55, 8.55)]
HERO = [(26, 'h4', 1.05), (30.9, 'h5', 1.05)]; TS = {'h4': 5.05, 'h5': 6.05}
SEL, SAZ = 4.5, -13.
def clouds(sc, seed=0, top=0., q=1.):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 700, top-45)); o = bpy.context.active_object; o.scale = (2600, 2000, 150); bpy.ops.object.transform_apply(scale=True)
    m, nt, N, L = C.new_mat('cloud'); N.remove(N['Principled BSDF']); v = N.new('ShaderNodeVolumePrincipled'); v.inputs['Color'].default_value = (1, 1, 1, 1); v.inputs['Anisotropy'].default_value = .35; L.new(v.outputs[0], N['Material Output'].inputs['Volume'])
    g = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], sp.inputs[0])
    def mth(op, a, c=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, x in enumerate((a, c)):
            if x is None: continue
            if hasattr(x, 'links'): L.new(x, n.inputs[i])
            else: n.inputs[i].default_value = x
        return n.outputs[0]
    def nz(sc_, det, w=0, rgh=.55):
        n = N.new('ShaderNodeTexNoise'); n.noise_dimensions = '3D'; mp = N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (seed*13.1, w, 0); mp.inputs['Scale'].default_value = (sc_, sc_, sc_*1.25); L.new(g.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector']); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = rgh; return n.outputs[0]
    big, mid = nz(.0062, 1.5), nz(.026, 5, 5, .58)                                       # billows: height of the top from big noise, edges from the fine one
    h = mth('MULTIPLY', mth('SUBTRACT', big, .5), 190.); h = mth('ADD', h, mth('MULTIPLY', mth('SUBTRACT', mid, .5), 95.)); d = mth('SUBTRACT', mth('ADD', h, top-18.), sp.outputs[2]); den = mth('MINIMUM', mth('MAXIMUM', mth('MULTIPLY', d, .055), 0.), 1.); L.new(mth('MULTIPLY', den, .16), v.inputs['Density'])
    o.data.materials.append(m); m.cycles.volume_step_rate = 1.; sc.cycles.volume_max_steps = 512; sc.cycles.volume_bounces = 3; sc.cycles.volume_step_rate = 1.; return o
ZK = [(5.4, -30), (6.05, 26, 2.4), (6.92, 26.6, 1.), (7.25, 30.7, 1.8), (8.05, 31.3, 1.), (8.55, 130, 2.6)]
def cam_at(t):
    zf = lambda u: path(ZK, warp(u, WP)); pb = pull(zf, t); t = warp(t, WP)
    z = path(ZK, t); x = path([(5.4, 0), (6.05, 1.9), (6.92, 1.4, 1.), (7.25, -.6), (8.05, -1.1, 1.), (8.55, 0)], t); y = path([(5.4, -12), (6.05, -12.6), (6.92, -11.4, 1.), (7.25, -11.6), (8.05, -10.6, 1.), (8.55, -12)], t)
    tz = path([(5.4, -26), (6.05, 25.6, 2.4), (6.92, 26.0, 1.), (7.25, 30.2, 1.8), (8.05, 30.6, 1.), (8.55, 134, 2.6)], t); r = path([(5.4, -5), (6.05, 1.5), (6.92, .5, 1.), (7.25, -1.2), (8.05, -.3, 1.), (8.55, 5)], t); sh = .035
    return (x+sh*fbm(t*1.3, 1), y-pb+sh*fbm(t*1.1, 2), z+sh*fbm(t*1.2, 3)), (sh*fbm(t, 4), 0, tz+sh*fbm(t, 5)), r+.25*fbm(t*.9, 6)
def plate_world(sc, f, LON=(-42, 42), LAT=(-62, 62), k=1.):
    N, L = sc.world.node_tree.nodes, sc.world.node_tree.links; tc = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], s.inputs[0])
    def m(op, a, c=0.): n = N.new('ShaderNodeMath'); n.operation = op; [L.new(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', v) for i, v in enumerate((a, c))]; return n.outputs[0]
    lon = m('ARCTAN2', s.outputs[0], s.outputs[1]); lat = m('ARCSINE', s.outputs[2]); u = m('DIVIDE', m('SUBTRACT', lon, math.radians(LON[0])), math.radians(LON[1]-LON[0])); v = m('DIVIDE', m('SUBTRACT', lat, math.radians(LAT[0])), math.radians(LAT[1]-LAT[0])); c = N.new('ShaderNodeCombineXYZ'); L.new(u, c.inputs[0]); L.new(v, c.inputs[1]); t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f); t.image.colorspace_settings.name = 'Linear Rec.709'; t.extension = 'EXTEND'; t.interpolation = 'Cubic'; L.new(c.outputs[0], t.inputs[0]); L.new(t.outputs[0], N['Background'].inputs[0]); N['Background'].inputs[1].default_value = k
def build(W, H, spp, shutter=.5, light=False):
    sc = setup(W, H, spp, expo=EXPO, shutter=shutter); plate_world(sc, TEX+'/cloudG.exr', k=.62); s, d = sun(sc, 9, SAZ-46, 7.5, (1, .56, .24), 1.)
    tw_ = tower(-60, 170, HERO, seed=9, glow=.20, deck=(27, 36), shorts=('m8', 'm1')); LV = prep(tw_, TS); fill = area(sc, (0, -14, 0), (0, 0, 0), 7, 2400, (1, .90, .78)); cam = camera(sc, 24, 5.6); r_ = random.Random(3)
    wisps(sc, [(r_.uniform(-7, 7), r_.uniform(-9, 9), z, r_.uniform(4, 9)) for z in np.linspace(-34, 7, 15)]+[(r_.uniform(-7, 7), r_.uniform(-9, 9), z, r_.uniform(4, 9)) for z in np.linspace(58, 150, 16)], (1.25, .74, .52), .8)
    def fr(t, f):
        p, tg, r = cam_at(t); aim(cam, f, p, tg, r, focus=max(4, -p[1]-.6), lens=25); q0 = (p[0]-4, p[1]-1.5, p[2]+3); key(fill, f, loc=q0, rot=(Vector((0, 0, tg[2]))-Vector(q0)).to_track_quat('-Z', 'Y').to_euler()); slams(t, f, tw_, LV, TS)
    animate(T0, T1, fr); return sc
EXPO = float(os.environ.get('EXPO', '0'))
if __name__ == '__main__':
    a = C.args_after_dashes(); O, W, H, SPP = a[0], int(a[1]), int(a[2]), int(a[3]); sc = build(W, H, SPP, shutter=float(os.environ.get('SHUTTER', '.5'))); render(sc, eval(a[4]), O, 'b')
