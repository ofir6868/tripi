"""The orange phone with the TripMaker compass on its back. Local axes: x right, y up, front of the phone looks to +z. Height = 1."""
from props import *
H_, W_P, D_P, R_P = 1., .4692, .0445, .0725
def rr(w, h, r, n=14):
    P = []
    for cx, cy, a0 in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        for i in range(n+1): a = R(a0+90*i/n); P.append((cx+r*math.cos(a), cy+r*math.sin(a)))
    return P
def slab(w, h, r, z0, z1, m, bev=0, parent=None, seg=4):
    """rounded slab, edges eased by bev"""
    rings = []; 
    for i in range(seg+1): a = R(90*i/seg); rings.append((bev*(1-math.sin(a)), z0+bev*(1-math.cos(a))))
    rings += [(d, z1-(z-z0)) for d, z in reversed(rings)]; v, f = [], []; N = 0
    for d, z in rings: p = rr(w-2*d, h-2*d, max(.001, r-d)); N = len(p); v += [(x, y, z) for x, y in p]
    for j in range(len(rings)-1):
        for i in range(N): f.append((j*N+i, j*N+(i+1) % N, (j+1)*N+(i+1) % N, (j+1)*N+i))
    f.append(tuple(range(N))[::-1]); f.append(tuple((len(rings)-1)*N+i for i in range(N))); return mesh('slab', v, f, m, parent=parent)
def card(w, h, r, z, m, parent, back=False, at=(0, 0)):
    p = rr(w, h, r); v = [(x+at[0], y+at[1], z) for x, y in p]; o = mesh('card', v, [tuple(range(len(p)))[::-1] if back else tuple(range(len(p)))], m, parent=parent); uv = o.data.uv_layers.new(name='UVMap')
    for l in o.data.loops: x, y = p[l.vertex_index]; uv.data[l.index].uv = ((-x if back else x)/w+.5, y/h+.5)
    return o
def phone(tex='tex'):
    g = empty(); org, _, b = mat('ph_orange', '#ee5f1c', .34, Metallic=.35, Coat_Weight=.5, Coat_Roughness=.12); met, _, _ = mat('ph_metal', '#ff7a35', .24, Metallic=.9); blk, _, _ = mat('ph_glass', '#050507', .05, Coat_Weight=1.); dk, _, _ = mat('ph_dark', '#0b0c10', .12, Coat_Weight=.8)
    slab(W_P, H_, R_P, -D_P/2, D_P/2, met, .010, g); slab(W_P-.022, H_-.022, R_P-.011, -D_P/2-.0012, -D_P/2+.006, org, .001, g); slab(W_P-.012, H_-.012, R_P-.006, D_P/2-.004, D_P/2+.0012, blk, .001, g)
    m, nt, b = mat('ph_screen', '#000000', .10, Coat_Weight=.6, Coat_Roughness=.03); N, L = nt.nodes, nt.links; t = N.new('ShaderNodeTexImage'); t.extension = 'EXTEND'; I = [bpy.data.images.load(os.path.abspath('%s/s%02d.jpg' % (tex, i))) for i in range(25)]; t.image = I[0]; L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.; b.inputs['Specular IOR Level'].default_value = .25; b.inputs['Coat Weight'].default_value = .25
    card(W_P-.030, H_-.030, R_P-.015, D_P/2+.0018, m, g); g['h'] = 1.
    lm, nt, b = mat('ph_logo', '#000000', .3); N, L = nt.nodes, nt.links; t2 = N.new('ShaderNodeTexImage'); t2.image = bpy.data.images.load(os.path.abspath(tex+'/logo.png')); L.new(t2.outputs[0], b.inputs['Base Color']); L.new(t2.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .35
    card(.215, .215, .046, -D_P/2-.0018, lm, g, True, (0, -.075))
    bar = slab(W_P-.045, .150, .058, -D_P/2-.016, -D_P/2, org, .006, g); bar.location = (0, .385, 0)
    for x, y in ((.135, .420), (.135, .350), (.062, .385)):
        for r, z, mm in ((.0305, -.020, met), (.0255, -.0225, blk)): o = lathe('lens', [(r, 0), (r, .006)], mm, parent=g); o.location = (x, .385+(y-.385)*1.0, -D_P/2+z)
        ball(.012, (x, y, -D_P/2-.0205), dk, (1, 1, .35), parent=g)
    ball(.009, (-.13, .41, -D_P/2-.0165), M('E#ffe2b0:1.2'), (1, 1, .3), parent=g); ball(.006, (-.13, .365, -D_P/2-.0165), dk, (1, 1, .3), parent=g)
    for x, y, l in ((-1, .24, .035), (-1, .15, .062), (-1, .07, .062), (1, .13, .098)): boxm((.006, l, .018), (x*(W_P/2+.0008), y, 0), met, .0025, parent=g)
    return g, t, I
