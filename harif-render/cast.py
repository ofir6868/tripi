from rig import *
import shirt, os
if not os.path.exists('/tmp/a/shirt.png'): shirt.make('/tmp/a/shirt.png')
def checker(loc, yaw):
    p = Puppet('checker', loc, yaw, dict(skin='#d9a27c', nosecol='#cf9270', head=(.45, .55, .46, .04), nose=(.062, .095, .1), nosez=-.05, hair='#2b1a14',
        shirt='#22335c', sleeve='#22335c', long=True, forearm='#22335c', pants='#1c2740', shoe='#17191f', bw=.43, eyer=.135, eyex=.175, eyez=.09, iris='#4b2e1c', lash=1.1,
        lidcol='#c48c6a', browz=.285, browr=.027, browl=.125, mouthz=-.27, lip='#a35a4c', lipr=.02, blush=.18))
    H = p.H; hl = lambda x, y, z: z > .30+.55*max(0, -y-.25)*0+(.0 if y < 0 else -.95*min(1, y*3)) or (y > .02 and z > -.3)
    p.cap(lambda x, y, z: (z > .33-.10*abs(x)/.45 if y < -.05 else z > -.32 if y > .1 else z > .33-.045-(y+.05)*4.2), 1.035, '#2b1a14', .03, .6, 7)
    sphere('bun', .2, (0, .3, .60), clay('#2b1a14', .6, .6, 0, 0, 7), p.head, (1, 1, .9)); bpy_t = tube('tie', [(.12*math.cos(a), .24+.12*math.sin(a)*.8, .5+.1*math.sin(a)) for a in np.linspace(0, 6.28, 14)][:-1], .03, clay('#3f7fd0', .5), p.head, closed=True)
    # shirt collar, tie-less, lanyard + blank badge
    sh = clay('#cfe3f5', .7, .2, 0, 0)
    for sx in (-1, 1):
        box('collar', (.17, .03, .12), (sx*.095, -.185, 1.51), sh, p.body, .015, (R(-28), R(sx*24), R(sx*22)))
        tube('lan', [(sx*.15, -.17, 1.47), (sx*.13, -.30, 1.25), (sx*.03, -.355, 1.02)], .016, clay('#f0b429', .5), p.body)
    box('badge', (.17, .02, .22), (0, -.375, .90), clay('#f7f4ec', .4, .05), p.body, .02); box('badgep', (.09, .01, .09), (0, -.39, .93), clay('#88a6c8', .4, 0), p.body, .01)
    return p
def hero(loc, yaw):
    p = Puppet('hero', loc, yaw, dict(skin='#e3aa82', nosecol='#d98f6c', head=(.5, .56, .48, .10), nose=(.105, .15, .12), nosez=-.055, hair='#3a251a', stubble=('#6b4a3a', .55),
        shirt='#e8432e', print=('/tmp/a/shirt.png', 1.22, (.02, .06)), pants='#c9b48a', bw=.56, bd=.86, eyer=.155, eyex=.185, eyez=.12, iris='#6d4a26', lidcol='#d89a74', browz=.335, browr=.043, browl=.14, mouthz=-.29, lipr=.016, lip='#b8745a'))
    p.curls(lambda x, y, z: (y > .12 and z > -.12) or (z > .36 and y > .0) or (abs(x) > .42 and z > .08 and y > -.05), 95, .105, '#3a251a')
    # sunglasses up on the head
    bl = clay('#111318', .08, 0, 1., 0)
    for sx in (-1, 1):
        sphere('lens', 1, (sx*.17, -.10, .625), bl, p.head, (.155, .05, .115), (R(-68), 0, R(sx*-10))); tube('temple', [(sx*.32, -.08, .625), (sx*.48, .02, .48), (sx*.53, .12, .3)], .017, bl, p.head)
    tube('bridge', [(-.05, -.16, .645), (0, -.17, .665), (.05, -.16, .645)], .018, bl, p.head)
    # neck pillow: a proper soft U with round ends
    a = np.linspace(R(-76), R(256), 22); q = np.linspace(-1, 1, 22); rad = [max(.05, (1-abs(k)**9)**.5)*(1+.10*math.cos(k*3)) for k in q]
    tube('pillow', [(.33*math.cos(t), .30*math.sin(t)+.02, 1.575-.05*math.sin(t)) for t in a], .15, clay('#2f7fd0', .85, .12, 0, 0, 6), p.body, radii=rad)
    # hawaiian shirt: open collar, placket, buttons
    red = clay('#d93a27', .8, .15, 0, 0, 7); fy = lambda x, z: -.86*np.interp(z, [.28, .45, .75, 1.1, 1.38, 1.52], [.336, .549, .582, .515, .414, .224])*math.sqrt(max(.02, 1-(x/np.interp(z, [.28, .45, .75, 1.1, 1.38, 1.52], [.336, .549, .582, .515, .414, .224]))**2))
    tube('placket', [(0, fy(0, z)+.004, z) for z in np.linspace(1.33, .33, 14)], .022, red, p.body)
    for z in (1.12, .88, .64, .42): cyl('btn', .036, .022, (0, fy(0, z)-.028, z), clay('#fff6e6', .3, 0, .5, 0), p.body, (R(90), 0, 0), .006, 24)
    for sx in (-1, 1):
        P = np.array([(sx*.025, 1.33), (sx*.09, 1.47), (sx*.28, 1.42), (sx*.23, 1.20)]); g = np.linspace(0, 1, 9); v = []; f = []
        for a_ in g:
            for b_ in g: x, z = (P[0]*(1-a_)+P[3]*a_)*(1-b_)+(P[1]*(1-a_)+P[2]*a_)*b_; v.append((x, fy(x, z)-.018, z))
        for a_ in range(8):
            for b_ in range(8): f.append((a_*9+b_, a_*9+b_+1, a_*9+b_+10, a_*9+b_+9)[::sx])
        o = mesh('collar', v, f, red, p.body); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .03; md.offset = 1 if sx > 0 else 1; md = o.modifiers.new('b', 'BEVEL'); md.width = .01; md.segments = 2; md.limit_method = 'ANGLE'
    return p
def extra(kind, loc, yaw, over={}):
    base = dict(granny=dict(skin='#e8bd9b', nosecol='#dba184', head=(.46, .5, .45, .12), hair='#e9e6e2', browcol='#cfcac4', shirt='#8d5fb0', long=True, forearm='#8d5fb0', bw=.5, scale=.86, eyer=.12, browr=.022, browz=.28, iris='#4a6b7c', nose=(.08, .11, .09), lip='#b8485a', lash=.8),
        student=dict(skin='#b97d55', nosecol='#a96c48', head=(.44, .58, .45, .0), hair='#1c1310', shirt='#37a07a', bw=.44, scale=1.06, eyer=.145, browr=.03, nose=(.08, .12, .11), pants='#4a5a7a'),
        suit=dict(skin='#e0ad8a', nosecol='#d3947a', head=(.47, .6, .46, .14), hair='#6b6259', shirt='#4b4f5c', long=True, forearm='#4b4f5c', bw=.5, scale=1.04, eyer=.13, browr=.035, stubble=('#8a7a6e', .35), nose=(.085, .16, .13)),
        lady=dict(skin='#dca27d', nosecol='#cf8d6d', head=(.45, .54, .45, .06), hair='#a5482a', shirt='#e8527a', bw=.46, scale=.97, eyer=.145, browr=.024, lash=1.2, lip='#c5283d', nose=(.065, .09, .09), pants='#f0e6d2'))[kind]
    base.update(over)
    base.setdefault('lidcol', base['nosecol']); p = Puppet(kind, loc, yaw, base); H = p.H
    if kind == 'granny':
        p.curls(lambda x, y, z: (y > .02 and z > -.15) or z > .30, 80, .1, '#e9e6e2', seed=3)
        g = clay('#8a2f4a', .2, 0, .6, 0)
        for sx in (-1, 1): tube('gl', [(sx*.185+.155*math.cos(a), -.5, .1+.14*math.sin(a)) for a in np.linspace(0, 6.28, 18)][:-1], .014, g, p.head, closed=True)
        for k in range(9): a = R(200+k*17.5); sphere('pearl', .045, (.24*math.cos(a), .28*math.sin(a)-.02, 1.47-.02*(4-abs(k-4))), clay('#f7f1e6', .15, 0, .8, 0), p.body, seg=14, ring=9)
    if kind == 'student':
        p.cap(lambda x, y, z: z > .32 if y < -.05 else z > (-.1 if y > .1 else .3-(y+.05)*2.6), 1.05, '#1c1310', .05, .8, 12)
        hp = clay('#f2c230', .4, .1); tube('hp', [(.5*math.cos(a), .02, .02+.66*math.sin(a)) for a in np.linspace(0, math.pi, 12)], .035, hp, p.head)
        for sx in (-1, 1): sphere('hpc', 1, (sx*.49, .02, 0), hp, p.head, (.09, .15, .17))
    if kind == 'suit':
        p.cap(lambda x, y, z: (y > .1 and -.1 < z < .3) or (abs(x) > .3 and y > -.1 and 0 < z < .33), 1.04, '#6b6259', .04, .6, 8)
        box('tie', (.09, .03, .42), (0, -.36, 1.2), clay('#b5322e', .6, .2), p.body, .015, (R(-14), 0, 0))
    if kind == 'lady':
        hm = clay('#a5482a', .55, .7, 0, 0, 6); p.cap(lambda x, y, z: z > .30-.1*abs(x) if y < -.12 else z > (-.45 if y > .0 else .25-(y+.12)*5), 1.06, '#a5482a', .05, .7, 6)
        sphere('bob', 1, (0, .16, -.16), hm, p.head, (.52, .34, .44))
        hat = clay('#f4e3b5', .8, .5, 0, 0, 12); cyl('brim', .78, .035, (0, .05, .40), hat, p.head, (R(-10), 0, 0)); sphere('crown', 1, (0, .07, .42), hat, p.head, (.42, .42, .3)); cyl('band', .435, .08, (0, .07, .46), clay('#2f8f8a', .6), p.head, (R(-10), 0, 0))
    return p
