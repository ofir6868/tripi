"""A sky that knows what time it is: gradient, sun disc, clouds, stars and a matching sun lamp. set(el, az): sun elevation and compass angle (0 = towards -Y, 90 = towards +X)."""
from restage import *
KEY = [(-18, (.010, .020, .045), (.004, .008, .022), 0., (1, .4, .15)), (-7, (.06, .06, .11), (.010, .020, .06), 0., (1, .4, .15)), (-2, (.52, .20, .13), (.030, .050, .14), 0., (1, .36, .12)), (0, (.95, .36, .13), (.060, .095, .23), .5, (1, .38, .13)), (4, (1.10, .50, .18), (.12, .20, .42), 2.3, (1, .50, .22)), (12, (1.05, .78, .50), (.16, .32, .62), 3.4, (1, .72, .46)), (30, (.80, .90, 1.0), (.17, .37, .80), 4.4, (1, .90, .76)), (90, (.72, .86, 1.0), (.14, .34, .80), 5.0, (1, .96, .90))]
def at_el(el):
    E = [k[0] for k in KEY]; g = lambda j: np.array([np.interp(el, E, [k[j][c] for k in KEY]) for c in range(3)]); return g(1), g(2), float(np.interp(el, E, [k[3] for k in KEY])), g(4)
class Sky:
    def __init__(s, sc, disc=1.5, clouds=.6, seed=0., amb=1.):
        s.w = sc.world; N, L = s.w.node_tree.nodes, s.w.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputWorld'); s.bg = N.new('ShaderNodeBackground'); L.new(s.bg.outputs[0], o.inputs[0]); s.bg.inputs[1].default_value = amb
        def M(op, a, b=None, c=None, cl=False):
            n = N.new('ShaderNodeMath'); n.operation = op; n.use_clamp = cl
            for i, q in enumerate((a, b, c)):
                if q is None: continue
                if isinstance(q, (int, float)): n.inputs[i].default_value = q
                else: L.new(q, n.inputs[i])
            return n.outputs[0]
        def mixc(f, a, b, mode='MIX'):
            n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode; n.clamp_result = False
            for i, q in ((0, f), (6, a), (7, b)):
                if isinstance(q, (int, float)): n.inputs[i].default_value = q
                elif isinstance(q, tuple): n.inputs[i].default_value = (*q, 1)
                else: L.new(q, n.inputs[i])
            return n
        tc = N.new('ShaderNodeTexCoord'); v = tc.outputs['Generated']; nz = N.new('ShaderNodeVectorMath'); nz.operation = 'NORMALIZE'; L.new(v, nz.inputs[0]); v = nz.outputs[0]; sx = N.new('ShaderNodeSeparateXYZ'); L.new(v, sx.inputs[0]); up = M('MAXIMUM', sx.outputs[2], 0.)
        k = M('POWER', M('MULTIPLY', up, 1.75, cl=True), .72); s.g = mixc(k, (1, 1, 1), (0, 0, 0)); d = N.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; L.new(v, d.inputs[0]); s.dir = d.inputs[1]; dt = M('MAXIMUM', d.outputs['Value'], 0.)
        gl = M('ADD', M('MULTIPLY', M('POWER', dt, 9.), .35), M('MULTIPLY', M('POWER', dt, 160.), .9)); s.gl = mixc(1., (0, 0, 0), (1, 1, 1)); s.glow = N.new('ShaderNodeVectorMath'); s.glow.operation = 'SCALE'; L.new(gl, s.glow.inputs['Scale']); s.gc = s.glow.inputs[0]
        # clouds: long streaks near the horizon
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (2.1, 2.1, 15.); mp.inputs['Location'].default_value = (seed, seed*.7, 0); s.cl = mp.inputs['Location']; L.new(v, mp.inputs[0]); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.7; n.inputs['Detail'].default_value = 7; n.inputs['Roughness'].default_value = .56; n.inputs['Distortion'].default_value = .35; L.new(mp.outputs[0], n.inputs['Vector']); c = M('MULTIPLY', M('SUBTRACT', n.outputs[0], .50), 5.5, cl=True); band = M('MULTIPLY', M('MULTIPLY', up, 9., cl=True), M('SUBTRACT', 1.15, M('MULTIPLY', up, 1.1), cl=True)); c = M('MULTIPLY', M('MULTIPLY', c, band), clouds)
        a1 = N.new('ShaderNodeVectorMath'); a1.operation = 'ADD'; L.new(s.g.outputs[2], a1.inputs[0]); L.new(s.glow.outputs[0], a1.inputs[1]); s.cc = mixc(c, a1.outputs[0], (1, 1, 1))
        vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 95; L.new(v, vo.inputs['Vector']); st = M('MULTIPLY', M('LESS_THAN', vo.outputs['Distance'], .055), M('MULTIPLY', up, 2.2, cl=True)); s.st = N.new('ShaderNodeMath'); s.st.operation = 'MULTIPLY'; L.new(st, s.st.inputs[0]); a2 = N.new('ShaderNodeVectorMath'); a2.operation = 'ADD'; L.new(s.cc.outputs[2], a2.inputs[0]); L.new(s.st.outputs[0], a2.inputs[1])
        ds = N.new('ShaderNodeMapRange'); ds.inputs[1].default_value = math.cos(R(disc*1.06)); ds.inputs[2].default_value = math.cos(R(disc*.94)); L.new(d.outputs['Value'], ds.inputs[0]); sc2 = N.new('ShaderNodeVectorMath'); sc2.operation = 'SCALE'; s.dc = sc2.inputs[0]; L.new(ds.outputs[0], sc2.inputs['Scale']); a3 = N.new('ShaderNodeVectorMath'); a3.operation = 'ADD'; L.new(a2.outputs[0], a3.inputs[0]); L.new(sc2.outputs[0], a3.inputs[1]); L.new(a3.outputs[0], s.bg.inputs[0])
        l = bpy.data.lights.new('sun', 'SUN'); l.angle = R(1.2); s.sun = bpy.data.objects.new('sun', l); scene().collection.objects.link(s.sun); s.disc = disc; s.set(20, 0)
    def set(s, el, az, k=1., haze=1.):
        H, Z, e, c = at_el(el); d = np.array((math.sin(R(az))*math.cos(R(el)), -math.cos(R(az))*math.cos(R(el)), math.sin(R(el)))); s.d = d; s.s_ = s.g; s.g.inputs[6].default_value = (*H, 1); s.g.inputs[7].default_value = (*Z, 1); s.dir.default_value = tuple(d)
        vis = float(np.interp(el, (-9, -3, 1, 14, 40), (0, .35, 1, .9, .5))); s.gc.default_value = tuple(np.array(c)*1.5*vis*haze); s.dc.default_value = tuple(np.array(c)*np.interp(el, (0, 10, 30), (16, 26, 60))*np.array((1, .9, .7))); warm = np.array((1.25, .50, .30)) if el < 10 else np.array((1.2, 1.15, 1.1)); q = float(np.interp(el, (-10, -3, 2, 14), (.02, .30, 1., 1.05))); s.cc.inputs[7].default_value = (*(warm*q*(.75 if el < 10 else 1)), 1); s.st.inputs[1].default_value = float(np.interp(el, (-9, -4), (1.2, 0)))
        s.sun.data.energy = e*k; s.sun.data.color = tuple(c); s.sun.rotation_euler = Vector(tuple(-d)).to_track_quat('-Z', 'Y').to_euler()
