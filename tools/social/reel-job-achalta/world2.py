"""Full Moon Party, Koh Phangan: sand, sea, a full moon and its path on the water, karst islands, a long-tail boat, a painted sign, torches and palms. Nothing here can be read as a field."""
from cast4 import *
from PIL import ImageFont, ImageFilter
from world import em
FT = '/tmp/a/Rubik900.ttf'
def ray(cam, tgt, lens, u, v, dist):             # the world point seen at (u, v) of the frame (0..1, from the top left), dist metres along the view axis
    c = Vector(cam); f = (Vector(tgt)-c).normalized(); r = f.cross(Vector((0, 0, 1))).normalized(); up = r.cross(f); h = 36/lens/2; return c+f*dist+r*((u-.5)*2*h*9/16*dist)+up*((.5-v)*2*h*dist)
def signtex(d, im):
    W, H = im.size
    d.rectangle((0, 0, W, H), fill=(22, 17, 52))
    for i in range(5): y0 = i*H//5; d.rectangle((0, y0, W, y0+H//5-5), fill=[(38, 30, 84), (44, 34, 94), (35, 27, 78), (46, 36, 98), (40, 31, 86)][i])
    d.rectangle((0, 0, W-1, H-1), outline='#ffb62e', width=16); f = lambda s: ImageFont.truetype(FT, s)
    g = Image.new('RGB', im.size); q = ImageDraw.Draw(g)
    for dd in (q, d): dd.text((W/2, H*.29), 'FULL MOON', font=f(196), fill='#fff3c4', anchor='mm'); dd.text((W/2, H*.645), 'PARTY', font=f(196), fill='#ff5fb0', anchor='mm'); dd.text((W/2, H*.885), 'KOH PHANGAN', font=f(66), fill='#58e6ff', anchor='mm')
    b = np.asarray(g.filter(ImageFilter.GaussianBlur(20)), np.float32); im.paste(Image.fromarray(np.clip(np.asarray(im, np.float32)+b*.45, 0, 255).astype(np.uint8)))
def sign(at, w, face, rope=1.6):
    e = empty('sg', at); d = Vector(face)-Vector(at); e.rotation_euler = (0, 0, math.atan2(d.y, d.x)+math.pi/2); h = w*.60
    box('board', (w*1.03, .10, h*1.05), (0, .06, 0), clay('#3a2a1e', .8, .5, 0, 0, 5), e, .03); quad('sgn', w, h, (0, -.005, 0), imgmat('sgnm', tex('fmsign', (1200, 720), signtex), .42, .6), (90, 0, 0), e)
    for sx in (-1, 1): tube('rp', [(sx*w*.42, 0, h*.5), (sx*w*.46, 0, h*.5+rope)], .022, clay('#c9a66a', .9, .4), e)
    for i in range(13):
        for sz in (-1, 1): sphere('sb', .030*w, ((i/12-.5)*w*1.03, -.06, sz*h*.545), em(['#ffcf7a', '#ff6fb0', '#6fe0ff'][i % 3], 4.), e, seg=10, ring=7)
    return e
def build(s, rn, cam, tgt, lens, moon, boat=None, sgn=None, moonr=2.0, dancers=()):
    bg = s.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.045, .06, .17, 1); bg.inputs[1].default_value = .9; YF = 40.; f = (Vector(tgt)-Vector(cam)).normalized()
    M = ray(cam, tgt, lens, *moon, (YF-2-cam[1])/f.y)
    def sky(d, im):
        for y in range(1000): q = y/1000; k = max(0, (q-.25)/.45)**1.5; k = min(1, k); d.line((0, y, 1400, y), fill=(int(10+34*k), int(16+64*k), int(52+82*k)))
        r = random.Random(1)
        for i in range(150): x, y = r.randrange(1400), r.randrange(600); a = r.choice([1, 1, 2]); d.ellipse((x, y, x+a, y+a), fill=(205, 212, 240))
    quad('sky', 70, 50, (0, YF+4, 14), imgmat('skyn2', tex('fmsky', (1400, 1000), sky), 1., 1))
    # the moon, with its seas and a halo
    def moont(d, im):
        r = random.Random(3); a = Image.new('L', im.size, 0); q = ImageDraw.Draw(a)
        for x, y, rr in ((190, 170, 80), (300, 150, 60), (250, 260, 95), (350, 290, 50), (150, 290, 45), (330, 380, 40)): q.ellipse((x-rr, y-rr, x+rr, y+rr), fill=120)
        for i in range(26): x, y, rr = r.randrange(40, 470), r.randrange(40, 470), r.randrange(6, 16); q.ellipse((x-rr, y-rr, x+rr, y+rr), fill=80)
        a = a.filter(ImageFilter.GaussianBlur(16)); im.paste(Image.composite(Image.new('RGB', im.size, '#d9c58e'), Image.new('RGB', im.size, '#fff4d2'), a))
    mm = imgmat('moonm', tex('fmmoon', (512, 512), moont), 2.7, 1); n = 64; o = mesh('moon', [(0, 0, 0)]+[(math.cos(6.2832*i/n), 0, math.sin(6.2832*i/n)) for i in range(n)], [(0, 1+i, 1+(i+1) % n) for i in range(n)], mm, None, False); uv = o.data.uv_layers.new(name='uv')
    for l in o.data.loops: p = o.data.vertices[l.vertex_index].co; uv.data[l.index].uv = (.5+p.x/2, .5+p.z/2)
    o.location = M; o.scale = (moonr,)*3
    mt = bpy.data.materials.new('halo'); mt.use_nodes = True; N, L = mt.node_tree.nodes, mt.node_tree.links; tc = N.new('ShaderNodeTexCoord'); ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(tc.outputs['Object'], ln.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .36; mr.inputs['From Max'].default_value = 1.; mr.inputs['To Min'].default_value = 1.; mr.inputs['To Max'].default_value = 0.; L.new(ln.outputs['Value'], mr.inputs['Value']); pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.6; L.new(mr.outputs[0], pw.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = .42; L.new(pw.outputs[0], mu.inputs[0])
    e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, .84, .52, 1); tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); L.new(mu.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs[0]); h = mesh('halo', [(0, 0, 0)]+[(math.cos(6.2832*i/n), 0, math.sin(6.2832*i/n)) for i in range(n)], [(0, 1+i, 1+(i+1) % n) for i in range(n)], mt, None, False); h.location = M+Vector((0, .1, 0)); h.scale = (moonr*2.8,)*3
    # sand: warm, rippled by the wind, trodden
    nx, ny = 120, 110; r = random.Random(7); ft = [(r.uniform(-8, 8), r.uniform(-7, 6), r.uniform(.09, .16)) for _ in range(150)]; v = []
    for j in range(ny):
        for i in range(nx):
            x, y = -12+24*i/(nx-1), -8+15.6*j/(ny-1); z = .035*math.sin(x*1.1+y*.6)+.018*math.sin(y*7+1.2*math.sin(x*1.3)); z -= sum(.05*math.exp(-((x-a)**2+(y-b)**2)/(2*c*c)) for a, b, c in ft if abs(x-a) < .5 and abs(y-b) < .5); z -= max(0, (y-5.6)/2)**2*.12; v.append((x, y, z))
    mesh('sand', v, [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)], clay('#e8c58c', .95, .45, 0, 0, 26))
    # sea: from the wet sand up to the horizon, with swell, foam and the moon's road of light
    SY = 6.4; HZ = 1.25; seaz = lambda y: -.02+HZ*max(0, (y-SY)/(YF-SY))**.9; nx, ny = 90, 120; v = []
    for j in range(ny):
        y = SY+(YF+3-SY)*(j/(ny-1))**1.7
        for i in range(nx): x = -26+52*i/(nx-1); a = .05+.004*(y-SY); v.append((x, y+.18*math.sin(x*.8)*(j == 0), seaz(y)+a*math.sin(y*1.9+.7*math.sin(x*.5))+a*.6*math.sin(x*1.3+y*.8)))
    mesh('sea', v, [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)], clay('#135a78', .22, .25, .6, 0, 3, emit=.16))
    fo = clay('#eef8ff', .6, .4, 0, 0, 8, emit=.35)
    for k, (yy, rr) in enumerate(((SY-.05, .075), (SY+.55, .045), (SY+1.5, .035))): tube('foam', [(x, yy+.16*math.sin(x*1.1+k*2)+.07*math.sin(x*3.1+k), seaz(max(SY, yy))+.03) for x in np.linspace(-13, 13, 70)], rr, fo)
    gl = em('#ffe9b0', 3.2); r = random.Random(11)
    for k in range(330):
        q = r.random()**1.4; y = SY+.4+(YF-SY-1)*q; w = .55+.9*(1-q)+y*.012; x = cam[0]+(M.x-cam[0])*(y-cam[1])/(M.y-cam[1])+r.gauss(0, w*.55); sphere('gl', 1, (x, y, seaz(y)+.07+.012*y*.4), gl, None, (r.uniform(.08, .30)*(1+y*.035), .05, .012+y*.0011), seg=8, ring=5)
    # limestone islands on the horizon
    r = random.Random(5)
    for k, (u, wd, hh) in enumerate(((-.62, 3.4, 4.4), (-.40, 2.2, 2.6), (.34, 2.4, 3.0), (.60, 3.8, 5.0), (.86, 2.4, 3.2))):
        cx = cam[0]+(f.x/f.y)*(YF-3-cam[1])+u*17; 
        if abs(cx-M.x) < wd*.8+moonr*.6: cx += math.copysign(wd*.8+moonr*.6-abs(cx-M.x), cx-M.x)
        km = clay('#1d3f58' if k % 2 else '#22496a', .9, .8, 0, 0, 2)
        for i in range(9): a = r.uniform(-.5, .5); sphere('kr', 1, (cx+a*wd, YF-2.5+r.uniform(-.6, .6), HZ+hh*.30*(1-abs(a))), km, None, (wd*r.uniform(.22, .34), .8, hh*(1-abs(a)*1.2)*r.uniform(.45, .62)), seg=14, ring=10)
    if boat:
        p = ray(cam, tgt, lens, *boat[:2], boat[2]); y = p.y; b = empty('bt', (p.x, y, seaz(y)+.10)); b.scale = (boat[3],)*3; b.rotation_euler = (0, R(-2), R(boat[4])); wd = clay('#8a4a26', .6, .5, .2, 0, 4); P = [(-2.3, 0, .55), (-1.7, 0, .16), (-.4, 0, 0), (.9, 0, .06), (1.9, 0, .5), (2.7, 0, 1.45)]; tube('hull', P, .34, wd, b, radii=[.55, .95, 1.15, 1.05, .62, .22]); tube('trim', [(x, -.30*q, z+.24) for (x, _, z), q in zip(P, (.5, .9, 1.1, 1, .6, .2))], .045, clay('#ffd23f', .5), b)
        for i, c in enumerate(('#ff3d7a', '#ffd23f', '#38d6c8')): tube('rb', [(2.35+.10*i, -.06, 1.02+.14*i), (2.42+.1*i, -.22, .7+.1*i), (2.30+.1*i, -.26, .30+.1*i)], .06, clay(c, .6, .2, 0, 0, 5, emit=.35), b)
        for x in (-1.0, .4):
            for sy in (-1, 1): tube('po', [(x, sy*.25, .1), (x, sy*.25, 1.0)], .03, wd, b)
        box('roof', (1.9, .75, .07), (-.3, 0, 1.03), clay('#e8792f', .7, .2, 0, 0, 5, emit=.12), b, .03); sphere('lamp', .11, (.62, -.2, .82), em('#ffcf7a', 14.), b)
    dk = clay('#3a2a1e', .8, .3, .1, 0)
    def palm(x, y, H_, lean, sd):
        r = random.Random(sd); tr = clay('#7a5a3c', .85, .6, 0, 0, 6); P = [np.array((x+lean*q*q, y, H_*q)) for q in np.linspace(0, 1, 7)]; tube('trunk', P, .17, tr, radii=[1.4, 1.1, 1, .95, .9, .85, .8]); T = P[-1]
        for i in range(40): q = i/40; a = i*1.05; sphere('fl', .045, (x+lean*q*q+.21*math.cos(a), y+.21*math.sin(a), H_*q), em('#ffc46b', 9.), seg=8, ring=6)
        for k in range(9):
            a = 6.283*k/9+r.uniform(-.2, .2); Ln = r.uniform(1.9, 2.5); gm = clay('#2c7a4c' if k % 2 else '#389a5e', .6, .2, 0, 0); pts = [T+np.array((Ln*q*math.cos(a), Ln*q*math.sin(a)*.8, .55*q*2-1.35*q*q)) for q in np.linspace(0, 1, 8)]; tube('fr', pts, .035, gm)
            for i in range(1, 8):
                for sd_ in (-1, 1): d_ = pts[i]-pts[i-1]; d_ /= np.linalg.norm(d_); n_ = np.cross(d_, (0, 0, 1)); l = .6*math.sin(math.pi*(.2+.75*i/7)); e = pts[i]+(d_*.6+n_*sd_*.75)*l+np.array((0, 0, -.14)); tube('lf', [pts[i], (pts[i]+e)/2+np.array((0, 0, .04)), e], .06, gm, radii=[1, 1.1, .2])
    palm(-3.9, 5.2, 5.6, .8, 1); palm(4.3, 5.4, 6.0, -.7, 2)
    for (a, b, sag, y) in (((-5, 5.6), (5, 6.0), .9, 4.6),):
        P = [np.array((a[0]+(b[0]-a[0])*q, y, a[1]+(b[1]-a[1])*q-sag*4*q*(1-q))) for q in np.linspace(0, 1, 15)]; tube('wire', P, .015, dk)
        for i, p_ in enumerate(P): sphere('bulb', .12, p_+np.array((0, 0, -.13)), em(['#ffcf7a', '#ff6fb0', '#6fe0ff', '#ffcf7a'][i % 4], 7.), seg=14, ring=9)
    if sgn: p = ray(cam, tgt, lens, *sgn[:3]); sign(p, sgn[3], cam)
def torch(x, y, h=2.0, k=1.):
    bm = clay('#b98a4a', .75, .5, 0, 0, 7); tube('tp', [(x, y, -.1), (x+.02, y, h)], .05*k, bm); lathe_ = cyl('tc', .10*k, .22*k, (x+.02, y, h), clay('#5a3418', .8, .5, 0, 0, 7), None, (0, 0, 0), .03); F = []
    for i, (dz, r_, c, e) in enumerate(((.26, .13, '#ff5a12', 2.6), (.33, .085, '#ff8a1e', 3.2), (.36, .045, '#ffd04a', 3.4))): F.append(sphere('fm', 1, (x+.02, y-.01*i, h+dz*k), em(c, e), None, (r_*k, r_*k, r_*1.9*k), seg=14, ring=10))
    return F
def bucket(x, y, c, k=1.):                       # the party's famous bucket, with straws
    e = empty('bk', (x, y, .0)); e.scale = (k,)*3; m = clay(c, .35, .05, .5, 0); cyl('b', .19, .34, (0, 0, .17), m, e, (0, 0, 0), .03); tube('h', [(-.19, 0, .33), (-.12, -.06, .52), (.12, -.06, .52), (.19, 0, .33)], .014, clay('#f4f4f4', .4), e); cyl('ic', .165, .03, (0, 0, .345), clay('#ff8a5a', .2, .3, .5, 0, 9), e, (0, 0, 0), .01)
    for i, cc in enumerate(('#ff4fb4', '#fff066', '#39f0ff')): tube('st', [(.03*i-.03, 0, .3), (.09*i-.09, .02, .66)], .014, em(cc, 1.4), e)
