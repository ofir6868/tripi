"""The beach party at night (from party.py)."""
from cast4 import *
def em(col, e): return clay(col, .5, 0, 0, 0, emit=e)
def build(s, rn):
    bg = s.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.06, .035, .16, 1); bg.inputs[1].default_value = .9
    # dark sky with a violet glow at the horizon, sea with a moon path
    def sky(d, im):
        for y in range(1000): q = y/1000; k = q**2.2; d.line((0, y, 1400, y), fill=(int(14+96*k), int(12+30*k), int(46+92*k)))
        r = random.Random(1)
        for i in range(170): x, y = r.randrange(1400), r.randrange(620); a = r.choice([1, 1, 2]); d.ellipse((x, y, x+a, y+a), fill=(200, 200, 235))
        d.ellipse((930, 120, 1050, 240), fill=(255, 240, 205))
    quad('sky', 60, 43, (0, 40, 14), imgmat('skyn', tex('nsky', (1400, 1000), sky), 1., 1))
    nx, ny = 70, 70; v = [(-12+24*i/(nx-1), -8+26*j/(ny-1), .035*math.sin(i*.7+j*.4)+.03*math.sin(j*.9-i*.3)) for j in range(ny) for i in range(nx)]
    mesh('sand', v, [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)], clay('#8a6a5a', .95, .6, 0, 0, 9))
    # DJ booth + speakers
    dk = clay('#1a1730', .5, .1, .2, 0); box('booth', (4.4, 1., 1.5), (-.3, 9.0, .75), dk, None, .08)
    for i, c in enumerate(['#ff3d9a', '#28d7ff', '#ffb02e', '#8a5bff', '#28e0a0', '#ff3d9a']): box('led', (.62, .05, .95), (-2.12+i*.73, 8.47, .78), em(c, 3.2), None, .04)
    for sx in (-1, 1):
        box('spk', (1.3, 1.1, 3.3), (sx*3.35-.3, 9.2, 1.65), dk, None, .1)
        for z, r_ in ((.75, .46), (1.85, .46), (2.75, .27)): cyl('cone', r_, .1, (sx*3.35-.3, 8.62, z), clay('#2d2850', .4, 0, .3), None, (R(90), 0, 0), .03); cyl('cone2', r_*.42, .16, (sx*3.35-.3, 8.60, z), clay('#ff3d9a' if sx < 0 else '#28d7ff', .4, 0, 0, 0, emit=1.2), None, (R(90), 0, 0), .03)
    # palms with fairy lights
    def palm(x, y, H_, lean, sd):
        r = random.Random(sd); tr = clay('#5b4330', .85, .6, 0, 0, 6); P = [np.array((x+lean*q*q, y, H_*q)) for q in np.linspace(0, 1, 7)]; tube('trunk', P, .17, tr, radii=[1.4, 1.1, 1, .95, .9, .85, .8])
        for i in range(46): q = i/46; a = i*1.05; c = P[0]*(1-q)+P[-1]*q; c[0] = x+lean*q*q; sphere('fl', .045, (c[0]+.21*math.cos(a), y+.21*math.sin(a), H_*q), em('#ffc46b', 9.), seg=8, ring=6)
        T = P[-1]
        for k in range(9):
            a = 6.283*k/9+r.uniform(-.2, .2); L = r.uniform(1.9, 2.5); gm = clay('#23623f' if k % 2 else '#2f7a4c', .6, .2, 0, 0); pts = [T+np.array((L*q*math.cos(a), L*q*math.sin(a)*.8, .55*q*2-1.35*q*q)) for q in np.linspace(0, 1, 8)]; tube('fr', pts, .035, gm)
            for i in range(1, 8):
                for sd_ in (-1, 1): d_ = pts[i]-pts[i-1]; d_ /= np.linalg.norm(d_); n_ = np.cross(d_, (0, 0, 1)); l = .6*math.sin(math.pi*(.2+.75*i/7)); e = pts[i]+(d_*.6+n_*sd_*.75)*l+np.array((0, 0, -.14)); tube('lf', [pts[i], (pts[i]+e)/2+np.array((0, 0, .04)), e], .06, gm, radii=[1, 1.1, .2])
    palm(-4.3, 6.4, 6.6, .9, 1); palm(4.4, 7.4, 7.2, -.8, 2)
    # strings of bulbs
    for (a, b, sag, y) in (((-5, 6.4), (5, 6.9), 1.4, 5.2), ((-5, 5.1), (5.2, 5.6), 1.1, 6.6), ((-5.5, 7.2), (5.5, 7.9), 1.5, 7.4)):
        P = [np.array((a[0]+(b[0]-a[0])*q, y, a[1]+(b[1]-a[1])*q-sag*4*q*(1-q))) for q in np.linspace(0, 1, 15)]; tube('wire', P, .015, dk)
        for i, p_ in enumerate(P): sphere('bulb', .12, p_+np.array((0, 0, -.13)), em(['#ffcf7a', '#ff6fb0', '#6fe0ff', '#ffcf7a'][i % 4], 9.), seg=14, ring=9)
