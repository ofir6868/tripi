"""python days.py OUTDIR W H SPP FRAMES(a-b,.. | all | track) : ten days out of four, one take above the clouds."""
import sys; from mk import *; from tl_days import T
out, w, h, spp, what = sys.argv[1], *map(int, sys.argv[2:5]), sys.argv[5]; os.makedirs(out, exist_ok=True)
s = init(w, h, spp, int(os.environ.get('THR', 4))); N = round(T['N']*FPS); A = []; E_ = T['N']; rng = np.random.default_rng(4)
cam = C.add_camera(s, (0, -9.6, 2.5), (90, 0, 0), 50); tgt = empty('tgt'); foc = empty('foc'); cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 2.0; cam.data.dof.focus_object = foc
con = cam.constraints.new('TRACK_TO'); con.target = tgt; con.track_axis = 'TRACK_NEGATIVE_Z'; con.up_axis = 'UP_Y'; A += [cam, tgt, foc]
bg = s.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.52, .72, 1, 1); bg.inputs[1].default_value = .62
def sky(d, im):
    for y in range(1000): q = (y/1000)**1.1; d.line((0, y, 1400, y), fill=(int(30+214*q**1.5), int(112+124*q**1.15), int(214+34*q)))
quad('sky', 190, 135, (0, 95, 6), imgmat('skyd', tex('dsky', (1400, 1000), sky), 1.12, 1))
cm = clay('#ffffff', .95, .22, 0, 0, 2.4, emit=.30); CL = []
# a floor of cloud far below, and a few that pass
for a in ((-11, 46, -5.5, 4.6), (8, 50, -5.0, 5.0), (0, 40, -7.2, 5.0), (-20, 58, -3.5, 4.4), (20, 56, -3.2, 4.4), (-6, 28, -5.6, 3.2), (6.5, 25, -5.4, 3.0), (0, 19, -5.2, 2.5), (-5.4, 16, -3.7, 1.7), (5.5, 14, -3.5, 1.6), (-9.5, 40, 5.4, 1.5), (9.8, 44, 7.6, 1.7), (-3.4, 9, -2.9, 1.15), (3.5, 8, -2.7, 1.1), (.3, 7.5, -3.2, 1.2)): CL.append(cloud(*a, None, cm))
CX = [c.location.copy() for c in CL]; A += CL
sun((50, 0, -32), 2.7, 2.0); area('key', (-4.5, -8, 6.5), (0, 0, 2.2), 430, 2.2, (1, .94, .84)); area('rim', (4.6, 2.2, 5.5), (0, -1, 2), 360, 1.4, (1, .86, .66)); area('fill', (4, -8, 1.0), (0, 0, 2), 170, 4, (.8, .9, 1)).visible_glossy = False
# ================= the ten days
DAYS = [22, 23, 24, 25, 26, 27, 28, 29, 30, 1]; TAKE = [3, 4, 5, 7]; REST = [i for i in range(10) if i not in TAKE]; K = .60; SP = .675
org, tea, wht, ink = clay('#ff7a12', .28, .02, .8, 0, 9.), clay('#12897e', .30, .02, .8, 0, 9.), clay('#f3fffc', .4, 0, .2, 0, emit=.10), clay('#1c0a02', 1., 0, 0, 0); TL = []
for i, n in enumerate(DAYS):
    e = empty('tile'); o_ = i in TAKE; slab('t', K, K, .24, .15, org if o_ else tea, e, .055); txt3d(str(n), .335, (0, -.125, -.005), ink if o_ else wht, e, .012, .004); TL.append(e)
A += TL; ink.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
BD = empty('board'); slab('bd', 5*SP+.24, 2*SP+.24, .16, .26, clay('#fbf7ee', .5, .05, .3, 0, 6.), BD, .05, (0, .16, 0)); slot = lambda i: Vector(((2-i % 5)*SP, -.02, (.5-i//5)*SP))
for i in range(10): p = slot(i); slab('sl', K+.02, K+.02, .03, .16, clay('#ddd3c0', .8, 0, 0, 0), BD, .01, (p.x, .072, p.z))
A.append(BD)
# ================= the phone, and the drum of holidays
PN = phone(); CDW, CDH = 2.36, 2.36*483/1080; AP = CDH/2/math.tan(R(30))+.055; DM = empty('drum'); CDS = []
nvy, tq = clay('#14172b', .22, 0, .7, 0), clay('#3fae9c', .3, 0, .6, 0, emit=.25); og_ = clay('#2b3152', .3, 0, .6, 0, emit=.05)
for i in range(6):
    f_ = empty('face', (0, 0, 0), DM); f_.rotation_euler = (R(60*i), 0, 0); c = empty('card', (0, -AP, 0), f_); slab('cs', CDW, CDH-.03, .08, .12, nvy, c, .03); slab('ce', CDW+.06, CDH+.03, .05, .15, tq if i == 0 else og_, c, .02, (0, .03, 0)); CDS.append(c)
for sx in (-1, 1): cyl('hub', AP*.74, .06, (sx*(CDW/2+.02), 0, 0), clay('#ff8a33', .3, 0, .6, 0), DM, (0, R(90), 0), .02, 48)
A += [PN, DM]
# ================= the form, and the boss's stamp
FM = empty('form'); FW, FH = 2.75, 3.62; slab('clip', FW+.30, FH+.34, .13, .16, clay('#8a5a34', .45, .15, .5, 0, 3.), FM, .04, (0, .10, .02)); slab('metal', 1.15, .34, .14, .09, metal('#dfe4ee', .2), FM, .04, (0, -.03, FH/2+.10)); cyl('mh', .10, .16, (0, -.06, FH/2+.20), metal('#dfe4ee', .2), FM, (R(90), 0, 0), .02)
def form(d, im):
    W_, H_ = im.size; d.rectangle((0, 0, W_, H_), fill='#fffdf7'); T_ = lambda x, y, t, z, c, w_=800, a='rm': d.text((x, y), t, font=F(z, w_), fill=c, anchor=a, direction='rtl')
    T_(W_/2, 215, 'בקשה לחופש', 168, '#1b2033', 900, 'mm'); d.line((90, 340, W_-90, 340), fill='#d9d2c2', width=6); T_(W_-90, 425, 'הימים שלי:', 96, '#8d90a6', 700)
    T_(W_-90, 905, 'אישור הבוס:', 96, '#8d90a6', 700); d.rounded_rectangle((90, 1030, W_-90, 1500), 40, outline='#d9d2c2', width=7)
quad('paper', FW, FH, (0, -.0, 0), imgmat('form', tex('form', (1240, 1632), form), 0, .75), FM)
def okst(d, im):
    W_, H_ = im.size; l = Image.new('L', im.size, 0); q = ImageDraw.Draw(l); q.rounded_rectangle((20, 20, W_-21, H_-21), 70, outline=255, width=30); q.rounded_rectangle((66, 66, W_-67, H_-67), 40, outline=255, width=9); q.text((W_/2, H_*.47), 'מאושר', font=F(330), fill=255, anchor='mm', direction='rtl')
    a = np.asarray(l, np.float32); r = np.random.default_rng(1); n = np.asarray(Image.fromarray(r.integers(0, 255, (H_//7, W_//7)).astype(np.uint8)).resize((W_, H_), Image.BICUBIC), np.float32); a *= np.clip((n-30)/46, .35, 1); im.paste(Image.merge('RGBA', [Image.new('L', im.size, v) for v in (10, 128, 84)]+[Image.fromarray(a.astype(np.uint8))]))
OK = quad('ok', 2.20, .92, (0, -.014, -.98), imgmat('ok', tex('ok', (1200, 500), okst, 'RGBA', (10, 128, 84, 0)), 0, .55, True), FM, (90, -6, 0)); A += [FM, OK]
SM = empty('stamp'); wd, wd2, gr = clay('#b8743c', .32, .12, .7, 0, 4.), clay('#8f5426', .35, .1, .6, 0, 4.), clay('#0d7a52', .5, 0, .2, 0); slab('rub', 2.12, .86, .09, .10, gr, SM, .02, (0, -.045, 0)); slab('base', 2.30, 1.04, .30, .16, wd, SM, .06, (0, -.24, 0))
hd = lathe('hnd', smooth_prof([(.30, 0), (.26, .10), (.16, .30), (.14, .55), (.21, .80), (.33, 1.02), (.34, 1.22), (.22, 1.42), (.02, 1.48)], 8), wd2, SM, 1., 48); hd.location = (0, -.38, 0); hd.rotation_euler = (R(90), 0, 0); br = cyl('brs', .32, .07, (0, -.40, 0), metal('#f0b757'), SM, (R(90), 0, 0), .02); txt3d('הבוס'[::-1], .40, (-.76, -.385, .0), clay('#ffe9c8', .4, 0, .3, 0), SM, .015, .004); A.append(SM)
PL = plane(); PV = empty('pv'); PL.parent = PV; PL.rotation_mode = 'XYZ'; A += [PV]
# where a pixel of the page is in the world
def onpx(M, px, py): return M @ Vector(((px/1290-.5)*SCRW, GLASS_Y-.03, (.5-py/2796)*SCRH))
def oncard(M, px, py): return M @ Vector(((px/1080-.5)*CDW, -.05, (.5-py/483)*CDH))
def path(u):
    """the plane's way, u in seconds after take-off; the ten days fly behind it"""
    P = [(-.6, (-5.2, 9, -2.6)), (0, (-3.6, 6.0, -.6)), (.55, (-1.0, 1.6, .75)), (1.05, (1.15, -.3, 1.75)), (1.52, (1.55, 3.6, 3.0)), (1.98, (-.3, 8.0, 3.9)), (2.42, (-3.6, 10.5, 4.3)), (2.95, (-9.5, 12, 5.2)), (4.0, (-22, 16, 7.5))]
    if u <= P[0][0]: a, b = P[0], P[1]; k = (u-a[0])/(b[0]-a[0]); return Vector(a[1]).lerp(Vector(b[1]), k)
    if u >= P[-1][0]: a, b = P[-2], P[-1]; k = (u-a[0])/(b[0]-a[0]); return Vector(a[1]).lerp(Vector(b[1]), k)
    i = next(j for j in range(len(P)-1) if u <= P[j+1][0]); g = lambda j: Vector(P[max(0, min(len(P)-1, j))][1]); tm = lambda j: P[max(0, min(len(P)-1, j))][0]; dt = tm(i+1)-tm(i); k = (u-tm(i))/dt
    m0 = (g(i+1)-g(i-1))*(dt/max(.01, tm(i+1)-tm(i-1))); m1 = (g(i+2)-g(i))*(dt/max(.01, tm(i+2)-tm(i))); return (2*k**3-3*k*k+1)*g(i)+(k**3-2*k*k+k)*m0+(-2*k**3+3*k*k)*g(i+1)+(k**3-k*k)*m1
LAND = dict(zip(TAKE, T['land'])); START = {3: (.5, -7.3, 2.75), 4: (-2.6, -6.6, 5.2), 5: (2.6, -6.8, 5.0), 7: (-2.4, -6.9, .6)}
def bd_pose(t):
    """the board: here at the start, falls when the phone comes, and is back for the next round"""
    z, y, rx = 2.08, 0., -9+1.2*math.sin(1.3*t); hit = sum(math.exp(-(t-a)*10)*math.sin(min(1, (t-a)/.03)*math.pi/2) for a in T['land']+[T['six']+.14+.07*i for i in range(6)] if t >= a); y += .16*hit*(.6 if t > T['six'] else 1); rx += 2.0*hit
    q = ph(t, T['phin'], .55); z -= 6*ein(q); rx -= 40*q
    if t > T['phin']+.7: k = ph(t, E_-1.0, .85); z = lerp(-4.5, 2.08, eback(k, .9)); rx = -9+1.2*math.sin(1.3*(t-E_))-25*(1-eio(k)); y = 0
    return Matrix.LocRotScale(Vector((0, y, z+.03*math.sin(1.9*t))), Euler((R(rx), 0, R(-3+3*math.sin(.9*(t if t < E_-1.2 else t-E_)))), 'XYZ'), None)
def pose(t):
    BM = bd_pose(t); BD.matrix_basis = BM
    # --- phone
    p = T['phin']; k = ph(t, p, .95); z = lerp(-4.2, 2.10, eback(k, .7)); rz = lerp(30, 0, eout(k)); ry = lerp(240, 0, eout(ph(t, p, 1.1))); yy = kf(t, [(p, 0), (T['pop'], 6), (T['steps'][2], -7), (T['steps'][5], 6), (T['tap'], -5)]); q = ph(t, T['phout'], .5); z -= 7.4*ein(q); ry -= 60*ein(q)
    PN.location = (.02*math.sin(1.1*t), .1, z+.03*math.sin(2.1*t)); PN.rotation_euler = (R(-4+2*math.sin(1.7*t)), R(rz+1.4*math.sin(1.25*t)), R(ry+yy+1.6*math.sin(1.45*t)))
    if t < p-.03 or t > T['phout']+.6: PN.location.z = -9.
    M = Matrix.LocRotScale(PN.location, PN.rotation_euler, None)
    # --- the drum: comes out of the card on the glass, turns through the year, comes back to Pesach
    k1 = eback(ph(t, T['pop'], .46), 1.3); q = ein(ph(t, T['phout'], .42)); home = onpx(M, 645, 1715+100); st = T['steps']; turn = sum(eback(ph(t, a-.05, .30), 1.2) for a in st); fin = Vector((.02*math.sin(1.6*t), -2.0+.04*math.sin(1.3*t), 1.62+.03*math.sin(2.2*t)))
    if T['pop'] <= t < T['phout']+.5: DM.location = home.lerp(fin, k1)+Vector((0, 0, -6.5*q)); sc_ = lerp(.70, 1, k1); DM.scale = (sc_, lerp(.08, 1, k1), sc_); DM.rotation_euler = (R(-60*turn+4*math.sin(1.9*t)+3*k1), R(2*math.sin(1.5*t)), R(5*math.sin(1.15*t)*k1))
    else: DM.location = (0, -60, 0); DM.scale = (1, 1, 1); DM.rotation_euler = (0, 0, 0)
    Mf = Matrix.LocRotScale(DM.location, Euler((DM.rotation_euler.x+R(60*turn), DM.rotation_euler.y, DM.rotation_euler.z)), DM.scale) @ Matrix.Translation((0, -AP, 0))      # Pesach's face when it is in front
    # --- the form
    f0 = T['form']; k = ph(t, f0, .6); fz = lerp(-4.6, 1.98, eback(k, .9)); hs = T['stamp']; kick = math.exp(-(t-hs)*9)*math.sin(min(1, (t-hs)/.03)*math.pi/2) if t >= hs else 0; q = ph(t, T['go']-.05, .60); fz -= 7*ein(q)
    FM.location = (0, .35+.45*kick, fz+.02*math.sin(1.8*t)); FM.rotation_euler = (R(-7+4.5*kick+20*ein(q)), R(-1.5+1.0*math.sin(1.2*t)+14*ein(q)), R(5+2.5*math.sin(1.0*t)))
    if t < f0-.03 or t > T['go']+.7: FM.location.z = -9.
    FMm = Matrix.LocRotScale(FM.location, FM.rotation_euler, None); OK.scale = (1, 1, 1) if t >= hs else (.0001,)*3
    # --- the stamp: comes, hangs there, thinks about it, and falls
    c0 = FMm @ Vector((0, -.02, -.98)); u = t-T['stampin']; hov = Vector((1.18+.10*math.sin(2.3*t), -2.15+.12*math.sin(1.7*t), 1.02+.14*math.sin(2.9*t))); rh = (-32+5*math.sin(2.3*t), 12+7*math.sin(1.9*t), 38+6*math.sin(1.6*t)); k = eout(ph(t, T['stampin'], .55)); L_ = Vector((5.2, -3.0, 3.6)).lerp(hov, k); r_ = list(rh)
    w_ = eio(ph(t, hs-.42, .24)); L_ = L_.lerp(Vector((.55, -3.0, 1.75)), w_); r_ = [lerp(a, b, w_) for a, b in zip(r_, (-14, 0, 16))]; d_ = ein(ph(t, hs-.14, .14)); L_ = L_.lerp(c0, d_); r_ = [lerp(a, b, d_) for a, b in zip(r_, (-7, -7.5, 5))]
    if t > hs: q = eio(ph(t, hs+.10, .55)); L_ = c0.lerp(Vector((4.6, -3.4, .4)), q)+Vector((0, -.9, 0))*math.sin(math.pi*min(1, q*1.4)) if q < 1 else Vector((0, -60, 0)); r_ = [lerp(a, b, q) for a, b in zip((-7, -7.5, 5), (-35, 24, 60))]
    if u < -.02: L_ = Vector((0, -60, 0))
    SM.location = L_; SM.rotation_euler = [R(v) for v in r_]
    # --- the plane
    u = t-T['go']; pos = path(u-.10) if u > -.5 else Vector((0, -60, -20)); dr_ = (path(u-.05)-path(u-.15)).normalized() if u > -.5 else Vector((-1, 0, 0)); PV.location = pos; roll = R(max(-38, min(38, 60*((path(u+.25)-path(u-.05)).normalized().cross(dr_)).z))) if u > -.5 else 0
    qn = dr_.to_track_quat('-X', 'Z') @ Euler((roll, 0, 0)).to_quaternion(); e_ = qn.to_euler('XYZ', PV.rotation_euler); PV.rotation_euler = e_; PV.scale = (.92,)*3
    if u > 4.4: PV.location = (0, -60, -20)
    # --- the days
    for i, tl in enumerate(TL):
        sl = BM @ Vector((slot(i).x, -.04, slot(i).z)); br_ = BM.to_euler(); o_ = i in TAKE; loc, rot, sc_ = Vector((0, -60, -20)), Euler((0, 0, 0)), 1.; t_ = t-E_ if t > E_-(.45 if i == 3 else -.02) else t       # the next round has begun
        if t_ < T['phin']+1.2:
            if o_:
                a = LAND[i]; d = .30 if i != 3 else .42; k = ph(t_, a-d, d); s0 = Vector(START[i]); loc = s0.lerp(sl, ein(k)); g = 1-ein(k); rot = Euler((br_.x+g*R(70 if i % 2 else -60), g*R(40*(-1)**i), br_.z+g*R(-50*(-1)**i)))
                if t_ < a-d: loc = s0+Vector((0, -2.5, 0))*min(1, (a-d-t_)*6)
                if t_ > a: sc_ = 1+ring(t_, a, .10, 5.5, 9)
            else:
                j = REST.index(i); a = T['six']+.14+.07*j; k = ph(t_, a-.30, .30); s0 = Vector(((-1)**j*4.2, -3.0, 1.0+.7*j)); loc = s0.lerp(sl, eio(k)); g = 1-k; rot = Euler((br_.x, g*R(160*(-1)**j), br_.z)); sc_ = 1+ring(t_, a, .10, 5.5, 9)
                if k <= 0: loc = Vector((0, -60, -20))
            if t_ > T['wave']: q = t_-T['wave']-.035*i; loc = loc+Vector((0, -.34*max(0, math.sin(math.pi*min(1, max(0, q)/.30))), .05*math.sin(math.pi*min(1, max(0, q)/.30))))
            q = ph(t_, T['fly']+.03*i, .66)                                    # into the calculator
            if q > 0: e = eio(q); g_ = onpx(M, 1095-90*i, 1713+126); loc = loc.lerp(g_, e)+Vector(((1 if i < 5 else -1)*.7, -1.1, .5))*math.sin(math.pi*e); sc_ = lerp(1, .15, e); pr = PN.rotation_euler; rot = Euler((lerp(rot.x, pr.x, e)+2*math.pi*e*0, rot.y+R(360)*e*0, lerp(rot.z, 0, e)))
            if q >= 1: loc = Vector((0, -60, -20))
        elif o_ and T['pick'][0]-.02 <= t < T['go']+.56:                             # exactly these four
            j = TAKE.index(i); a = T['pick'][j]; k = eback(ph(t, a, .42), 1.5); h_ = oncard(Mf, 990-90*i, 276); up = Vector(((1.5-j)*.575, -2.75+.05*math.sin(2*t+j), 3.02+.05*math.sin(2.4*t+j*.8))); loc = h_.lerp(up, k); sc_ = lerp(.24, .88, k); rot = Euler((R(-6)+R(-360)*(1-eout(ph(t, a, .5))), 0, R(4*math.sin(1.4*t+j))))
            if t < a: loc = Vector((0, -60, -20))
            b = T['form']+.30+.09*j; e = eio(ph(t, b, .36)); fp = FMm @ Vector(((1.5-j)*.64, -.13, .42)); loc = loc.lerp(fp, e)+Vector((0, -.5, 0))*math.sin(math.pi*e); fr_ = FM.rotation_euler; rot = Euler((lerp(rot.x, fr_.x, e), lerp(rot.y, fr_.y, e), lerp(rot.z, fr_.z, e))) if e > 0 else rot; sc_ = lerp(sc_, .97, e)*(1+ring(t, b+.36, .08, 5.5, 9)) if e > 0 else sc_
        elif T['go']+.55 < t < T['go']+5.0:                                         # ten days of holiday, in tow
            v = t-T['go']-.10-.36-.095*i; loc = path(v); d_ = (path(v+.05)-path(v-.05)).normalized(); rot = Euler((R(-6), -.75*math.atan2(d_.z, max(.35, abs(d_.x)))*(1 if d_.x > 0 else -1), R(14*math.sin(3.2*t+.55*i)))); sc_ = .80        # the dates stay readable all the way
            if v < -.5: loc = Vector((0, -60, -20))
        tl.location = loc; tl.rotation_euler = rot; tl.scale = (max(.0001, sc_),)*3
    for c_, x0, vx in zip(CL, CX, (.5, -.4, .3, .6, -.5, .5, -.4, .3, .35, -.35, .6, -.5, .22, -.2, .15)): c_.location.x = x0.x+vx*math.sin(2*math.pi*t/E_)*1.6
    # --- the eye
    tt = t-E_ if t > E_-.3 else t; shk = sum(a*math.exp(-(tt-b_)*10)*math.sin(50*(tt-b_)) for a, b_ in [(.05, v) for v in T['land']]+[(.10, T['stamp'])] if tt >= b_)
    cp = kf(t, [(0, (0, -9.75, 2.35)), (T['wave'], (0, -9.45, 2.4)), (T['pop'], (.08, -9.55, 2.45)), (T['steps'][5], (-.10, -9.35, 2.45)), (T['form']+.6, (.05, -9.6, 2.4)), (T['stamp']-.1, (0, -9.0, 2.3)), (T['go']+.4, (0, -9.7, 2.3)), (E_, (0, -9.75, 2.35))]); tp = kf(t, [(0, (0, 0, 2.62)), (T['wave'], (0, 0, 2.58)), (T['pop'], (0, 0, 2.50)), (T['form'], (0, 0, 2.50)), (T['form']+.6, (0, 0, 2.40)), (T['go'], (0, 0, 2.35)), (T['go']+.9, (0, 0, 2.62)), (E_, (0, 0, 2.62))])
    cam.location = (cp[0], cp[1], cp[2]+shk); tgt.location = (tp[0]+shk*.4, tp[1], tp[2]+shk*.5)
    foc.location = (0, kf(t, [(0, -.2), (T['pop'], -.6), (T['pop']+.4, -2.8), (T['phout'], -2.8), (T['form']+.4, 0.), (T['go']+.2, 0), (T['go']+.7, 1.5), (T['go']+2, 6), (E_-1.0, 5), (E_-.3, -.2)]), 2.3)
bake(A, pose, N)
TH = dict(screen=(PN, scr_corners()), **{f'c{i}': (c, rect(CDW, CDH-.03, -.042)) for i, c in enumerate(CDS)}, **{f't{i}': (TL[i], rect(K, K, -.12)) for i in range(10)}, **{f'u{i}': (TL[i], rect(K, K, .12)) for i in TAKE})
if what == 'track': track(s, cam, TH, N, 8, out+'/track_days.json'); sys.exit()
fr = range(N) if what == 'all' else [int(v) for p in what.split(',') for v in (range(int(p.split('-')[0]), int(p.split('-')[1])) if '-' in p else [p])]
for f in fr:
    p = f'{out}/d_{f:04d}.png'
    if os.path.exists(p): continue
    s.frame_set(f); C.render_png(s, p, .05)
