"""All printed things in the room, drawn here: map, dino sheet, signs, pig label, posters, rug, laundry."""
import json, math, random, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex')+'/'; F = '/mnt/project-files/instagram/competition/B/src/fonts/'
f = lambda s, w=900: ImageFont.truetype(F+f'Rubik{w}.ttf', s)
rnd = random.Random(5)
def he(d, xy, t, fo, c, **k): d.text(xy, t, font=fo, fill=c, direction='rtl', anchor=k.pop('anchor', 'mm'), **k)
def world():
    W, H = 2400, 1300; im = Image.new('RGB', (W, H), '#7fb4c6'); d = ImageDraw.Draw(im); g = json.load(open('/tmp/a/land.json')); cols = ['#e9c46a', '#e07a5f', '#81b29a', '#f2cc8f', '#c98b9b', '#9fb8ad', '#d9a066']
    P = lambda lo, la: (W*(lo+180)/360, H*(84-la)/145)
    for i in range(0, W, 200): d.line([(i, 0), (i, H)], fill='#8dbecd', width=2)
    for i in range(0, H, 160): d.line([(0, i), (W, i)], fill='#8dbecd', width=2)
    for k, ft in enumerate(g['features']):
        ge = ft['geometry']; polys = ge['coordinates'] if ge['type'] == 'MultiPolygon' else [ge['coordinates']]
        for p in polys: q = [P(*c[:2]) for c in p[0]]; d.polygon(q, fill=cols[k*3 % 7]); d.line(q+[q[0]], fill='#5b4a3a', width=3)
    # folds
    sh = Image.new('L', (W, H), 128); sd = ImageDraw.Draw(sh)
    for x in (600, 1200, 1800): sd.rectangle([x-10, 0, x, H], fill=112); sd.rectangle([x, 0, x+10, H], fill=146)
    for y in (433, 866): sd.rectangle([0, y-10, W, y], fill=112); sd.rectangle([0, y, W, y+10], fill=146)
    sh = sh.filter(ImageFilter.GaussianBlur(6)); from PIL import ImageChops; im = ImageChops.overlay(im, Image.merge('RGB', (sh,)*3)); d = ImageDraw.Draw(im); d.rectangle([0, 0, W-1, H-1], outline='#f4ead5', width=34); im.save(O+'map.png')
def dino(d, x, y, s, c, fl=1, c2='#ffffff'):
    X = lambda px, py: (x+fl*px*s, y+py*s)
    body = [(-1.9, .35), (-1.2, .1), (-.7, -.35), (0, -.5), (.45, -.4), (.75, -1.0), (.85, -1.45), (1.15, -1.62), (1.6, -1.5), (1.65, -1.25), (1.2, -1.15), (1.15, -.6), (.95, .0), (.75, .35), (.75, .95), (.4, .95), (.35, .5), (-.35, .5), (-.4, .95), (-.75, .95), (-.75, .4), (-1.2, .42)]
    d.polygon([X(*p) for p in body], fill=c); d.line([X(*p) for p in body+body[:1]], fill=c, width=max(2, int(.16*s)), joint='curve')
    for px, py in ((-1.05, -.05), (-.6, -.42), (-.1, -.58), (.35, -.52)): d.polygon([X(px-.16, py+.06), X(px, py-.28), X(px+.16, py+.02)], fill=c2)
    a, b = X(1.2, -1.42); r = .07*s; d.ellipse([a-r, b-r, a+r, b+r], fill='#20242c')
def sheet():
    W = 2048; im = Image.new('RGB', (W, W), '#3f7f94'); d = ImageDraw.Draw(im); cs = ['#f2b84b', '#e8694a', '#9fd08a', '#f3e3c3', '#d987a5']; n = 0
    for j in range(8):
        for i in range(8):
            x = i*256+128+(128 if j % 2 else 0); y = j*256+140
            for dx in (0, -W): dino(d, x+dx, y, 62, cs[n % 5], 1 if (i+j) % 2 else -1, cs[(n+2) % 5])
            n += 2 if i % 3 else 1
            for q in range(3): a, b = x+rnd.randint(-120, 120), y+rnd.randint(-140, 130); d.ellipse([a-5, b-5, a+5, b+5], fill='#5f9cb0')
    im.save(O+'sheet.png')
def sign(name, lines, bg, fg, W=900, H=620, s=190, rot=0, tape=True):
    im = Image.new('RGB', (W, H), bg); d = ImageDraw.Draw(im); y = H/2-(len(lines)-1)*s*.58
    for i, t in enumerate(lines): he(d, (W/2, y+i*s*1.16), t, f(s), fg)
    im.save(O+name)
def label():
    im = Image.new('RGB', (1000, 480), '#f7efdc'); d = ImageDraw.Draw(im); d.rectangle([14, 14, 985, 465], outline='#c23b32', width=12); he(d, (500, 235), 'לדירה', f(300), '#c23b32'); im.save(O+'label.png')
def rug():
    W = 1200; im = Image.new('RGB', (W, W), '#8a4a3a'); d = ImageDraw.Draw(im)
    for i, c in enumerate(['#e9c46a', '#8a4a3a', '#e7d9b8', '#456b74', '#8a4a3a', '#e9c46a', '#e7d9b8']): r = 580-i*80; d.ellipse([600-r, 600-r, 600+r, 600+r], fill=c)
    im.save(O+'rug.png')
def wall():
    W, H = 1400, 1400; im = Image.new('RGB', (W, H), '#d9a99a'); d = ImageDraw.Draw(im)
    for x in range(0, W, 140): d.rectangle([x, 0, x+70, H], fill='#d3a092')
    im.save(O+'wall.png')
def poster():
    W, H = 700, 1000; im = Image.new('RGB', (W, H), '#23405a'); d = ImageDraw.Draw(im); d.ellipse([110, 180, 590, 660], fill='#f2b84b'); dino(d, 330, 640, 170, '#e8694a', 1, '#f3e3c3'); he(d, (350, 905), 'רוקיסטים', f(120), '#f3e3c3'); im.save(O+'poster.png')
def diploma():
    im = Image.new('RGB', (900, 640), '#fbf3e0'); d = ImageDraw.Draw(im); d.rectangle([22, 22, 877, 617], outline='#b8903f', width=14); he(d, (450, 150), 'תעודת הצטיינות', f(92), '#7b5a22'); he(d, (450, 320), 'ילד הכי מסודר', f(100), '#333'); he(d, (450, 450), 'גן שקמה', f(80, 700), '#555'); d.ellipse([400, 510, 500, 600], fill='#c23b32'); im.save(O+'diploma.png')
if __name__ == '__main__':
    world(); sheet(); label(); rug(); wall(); poster(); diploma(); sign('knock.png', ['אמא', 'לדפוק!'], '#f2d64b', '#1d1d1f'); sign('box.png', ['חורף'], '#c9a271', '#3a2a1a', 700, 300, 170)
    for n in os.listdir(O): print(n, Image.open(O+n).size)
def poncho():
    W = 1600; im = Image.new('RGB', (W, W), '#b03a3a'); d = ImageDraw.Draw(im); y = 0; pat = [('#b03a3a', 70), ('#f0b93f', 22), ('#1f6f78', 60), ('#f3e6cc', 16), ('#d9562f', 60), ('#2d2a4a', 40), ('#f0b93f', 14), ('#8c2f5c', 70), ('#f3e6cc', 20), ('#2c8a6b', 60)]
    i = 0
    while y < W:
        c, h = pat[i % len(pat)]; d.rectangle([0, y, W, y+h], fill=c)
        if h == 60:
            for x in range(0, W, 60): d.polygon([(x, y+h), (x+30, y+8), (x+60, y+h)], fill='#f3e6cc' if i % 4 else '#f0b93f')
        y += h; i += 1
    im.save(O+'poncho.png')
def blanket():
    W, H = 1600, 800; im = Image.new('RGB', (W, H), '#7c2f54'); d = ImageDraw.Draw(im); y = 0
    for c, h in [('#7c2f54', 60), ('#e3a13a', 30), ('#275e6b', 70), ('#e9dcc0', 20), ('#c4503a', 90), ('#e3a13a', 20), ('#275e6b', 40), ('#7c2f54', 110), ('#e9dcc0', 24), ('#c4503a', 60), ('#2c8a6b', 70), ('#e3a13a', 30), ('#7c2f54', 200)]:
        d.rectangle([0, y, W, y+h], fill=c)
        if h in (70, 90):
            for x in range(0, W, 100): d.polygon([(x+50, y+6), (x+90, y+h/2), (x+50, y+h-6), (x+10, y+h/2)], fill='#e9dcc0')
        y += h
    im.save(O+'blanket.png')
def globe():
    W, H = 2000, 1000; im = Image.new('RGB', (W, H), '#2f7fa3'); d = ImageDraw.Draw(im); g = json.load(open('/tmp/a/land.json')); cols = ['#f0b93f', '#e0603f', '#7fb069', '#f3dfb0', '#d9738c', '#8fc0a9', '#e08e45']
    for k, ft in enumerate(g['features']):
        ge = ft['geometry']; polys = ge['coordinates'] if ge['type'] == 'MultiPolygon' else [ge['coordinates']]
        for p in polys: q = [(W*(c[0]+180)/360, H*(90-c[1])/180) for c in p[0]]; d.polygon(q, fill=cols[k*3 % 7]); d.line(q+[q[0]], fill='#1d4a5e', width=3)
    im.save(O+'globe.png')
def photo():
    im = Image.new('RGB', (700, 860), '#9fc4cf'); d = ImageDraw.Draw(im); d.rectangle([0, 560, 700, 860], fill='#d8b98a'); d.ellipse([190, 210, 510, 560], fill='#dd9a6a'); d.pieslice([170, 150, 530, 520], 180, 360, fill='#33211a'); d.ellipse([265, 340, 325, 400], fill='#fff'); d.ellipse([375, 340, 435, 400], fill='#fff'); d.ellipse([285, 360, 312, 388], fill='#111'); d.ellipse([395, 360, 422, 388], fill='#111'); d.arc([270, 390, 430, 500], 20, 160, fill='#4a0f16', width=14); d.rounded_rectangle([150, 590, 550, 900], 70, fill='#f2b84b'); im.save(O+'photo.png')
if __name__ == '__main__': poncho(); blanket(); globe(); photo()
