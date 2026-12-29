"""python comp.py CUT.json FRAMESROOT AUDIO.wav OUT.mp4 [W] [ONLY=O3]   felt-letter captions, the real phone screen, call frame, encode."""
import sys, os, json, math, subprocess, glob, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
CUT = json.load(open(sys.argv[1])); ROOT, AUD, OUT = sys.argv[2:5]; W = int(sys.argv[5]) if len(sys.argv) > 5 else 1080; ONLY = sys.argv[6].split(',') if len(sys.argv) > 6 else None; H = W*16//9; K = W/1080
HERE = os.path.dirname(os.path.abspath(__file__)); FD = '/mnt/project-files/instagram/competition/B/src/fonts/'; UI = os.environ.get('UI', HERE+'/../ui'); SRCFPS = float(os.environ.get('SRCFPS', 25)); FPS = 25
f_ = lambda s, w=900: ImageFont.truetype(FD+f'Rubik{w}.ttf', int(s)); rg = np.random.default_rng(4)
def noise(h, w, s, a):
    n = cv2.resize(rg.normal(0, 1, (max(2, int(h/s)), max(2, int(w/s)))).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC); return n*a
def hexc(c): c = c.lstrip('#'); return np.array([int(c[i:i+2], 16) for i in (0, 2, 4)], np.float32)
def felt(text, size, col, stitch='#ffffff', edge='#1b2340', ew=13, rot=0, maxw=850):
    """a word cut from felt: cloth grain, soft bevel, a line of stitches, a dark backing and a shadow"""
    S = 2; fo = f_(size*S)
    while fo.getlength(text, direction='rtl') > maxw*S: size -= 2; fo = f_(size*S)
    w = int(fo.getlength(text, direction='rtl'))+130*S; h = int(size*S*1.42)+110*S; m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).text((w/2, h/2), text, font=fo, fill=255, anchor='mm', direction='rtl'); M = np.asarray(m, np.float32)/255
    k = int(ew*S); bk = cv2.dilate(M, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*k+1, 2*k+1))); bk = cv2.GaussianBlur(bk, (0, 0), 1.2*S)
    g = noise(h, w, 2.2, 8)+noise(h, w, 7, 6)+noise(h, w, 34, 5); dt = cv2.distanceTransform((M > .5).astype(np.uint8), cv2.DIST_L2, 5); B = cv2.GaussianBlur(np.minimum(dt, 9*S), (0, 0), 1.6*S); gx, gy = cv2.Sobel(B, cv2.CV_32F, 1, 0), cv2.Sobel(B, cv2.CV_32F, 0, 1); sh = np.clip((-gx*.5-gy)*2.0, -34, 34)*-1
    c = hexc(col)[None, None]+(g-sh*0+(-gy*2.6-gx*1.2).clip(-30, 30)*-1)[..., None]; e = hexc(edge)[None, None]+(noise(h, w, 2.5, 5)+noise(h, w, 9, 4))[..., None]; rgb = e*(1-M[..., None])+c*M[..., None]
    if stitch:
        ins = (dt > size*S*.052).astype(np.uint8); cs, _ = cv2.findContours(ins, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); st = np.zeros((h, w), np.float32); dash, gap = size*S*.085, size*S*.062
        for q in cs:
            p = q[:, 0].astype(float)
            if len(p) < 50: continue
            p = np.concatenate([p, p[:1]]); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); n = max(3, round(s[-1]/(dash+gap))); u = s[-1]/n
            for i in range(n): a = np.linspace(i*u, i*u+u*.58, 6); pts = np.stack([np.interp(a, s, p[:, 0]), np.interp(a, s, p[:, 1])], 1); cv2.polylines(st, [np.round(pts*8).astype(np.int32)], False, 1., max(2, int(size*S*.017)), cv2.LINE_AA, 3)
        shd = np.roll(st, (3, 2), (0, 1)); rgb = rgb*(1-.38*shd[..., None]); rgb = rgb*(1-st[..., None]*.92)+hexc(stitch)[None, None]*st[..., None]*.92
    A = np.clip(bk, 0, 1); ds = cv2.GaussianBlur(np.roll(A, int(9*S), 0), (0, 0), 8*S)*.50; a = A+ds*(1-A); rgb = np.where(a[..., None] > 0, (rgb*A[..., None]+np.array([10, 12, 26])*(ds*(1-A))[..., None])/np.maximum(a, 1e-4)[..., None], 0)
    im = Image.fromarray(np.dstack([rgb.clip(0, 255), a*255]).astype(np.uint8), 'RGBA').resize((w//S, h//S), Image.LANCZOS); return im.rotate(rot, Image.BICUBIC, expand=True) if rot else im
def stack(lines, gap=-128):
    ims = [felt(*l[:3], **(l[3] if len(l) > 3 else {})) for l in lines]; w = max(i.width for i in ims); h = sum(i.height for i in ims)+gap*(len(ims)-1); im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); y = 0
    for i in ims: im.alpha_composite(i, ((w-i.width)//2, y)); y += i.height+gap
    return im
WH, YE, RE, INK = '#f7f1e3', '#ffc62e', '#e8472f', '#1b2340'
def pill(text, size=46, bg='#1b2340', fg='#ffffff', w=700, pad=34, bold=700):
    fo = f_(size*2, bold); L = int(fo.getlength(text, direction='rtl')); im = Image.new('RGBA', (L+pad*4, int(size*2*1.75)), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.rounded_rectangle((0, 0, im.width-1, im.height-1), im.height//2, fill=bg); d.text((im.width/2, im.height/2), text, font=fo, fill=fg, anchor='mm', direction='rtl'); return im.resize((im.width//2, im.height//2), Image.LANCZOS)
SH = CUT['shots']; OP = CUT['open']; LN = {n: (a, d) for n, a, d in CUT['lines']}; CAPS = []
def cap(sid, a, b, im, y, x=516, kind='pop'): s = SH[sid]; CAPS.append((s['t0']+a, s['t0']+(b if b is not None else s['dur']), im, x, y, kind))
def build():
    s = SH[OP]; cap(OP, 0, None, stack([('טיול אחרי צבא', 142, WH, dict(stitch='#c9b48a', ew=16)), ('זה חרטא!', 236, YE, dict(stitch='#8a5a00', ew=17))], -140), 1330, 512, kind='verdict')
    a = LN['stay'][0]-SH['call']['t0']; cap('call', 0, None, stack([('אבא, אני נשאר', 104, WH, dict(stitch='#c9b48a')), ('עוד חודש.', 132, YE, dict(stitch='#8a5a00'))]), 1325)
    a = LN['fetch'][0]-SH['L2']['t0']; cap('L2', a, a+.52, stack([('מה?!', 190, YE, dict(stitch='#8a5a00', rot=-3))]), 1085); cap('L2', a+.52, None, stack([('אני בא', 112, WH, dict(stitch='#c9b48a')), ('לקחת אותך!', 146, YE, dict(stitch='#8a5a00', rot=-1.5))]), 1085)
    a = LN['week'][0]-SH['A1']['t0']; k = LN['ask'][0]-SH['A1']['t0']; cap('A1', 0, a-.05, felt('חודש אחרי', 118, WH, stitch='#e8472f', edge='#c23a26', rot=-2), 300); cap('A1', k, a-.05, stack([('נו, אבא,', 112, WH, dict(stitch='#c9b48a')), ('חוזרים?', 150, YE, dict(stitch='#8a5a00'))]), 1325); cap('A1', a+.72, None, stack([('עוד שבוע,', 112, WH, dict(stitch='#c9b48a')), ('גג.', 150, YE, dict(stitch='#8a5a00'))]), 1325)
    q = SH['A3']; W2 = dict(stitch='#c9b48a'); Y2 = dict(stitch='#8a5a00'); cap('A3', 0, 2.1, felt('שלושה שבועות אחרי', 104, WH, stitch='#e8472f', edge='#c23a26', rot=-2), 300); cap('A3', .34, None, stack([('איזה מסלול', 126, YE, Y2), ('טריפמייקר', 126, '#ff8a3c', dict(stitch='#ffe3c4')), ('בנה לי!', 108, WH, W2)]), 1465); cap('A3', q['free'], None, felt('בחינם!', 140, RE, stitch='#ffd9c9', rot=-7), 320, 560)
    a = LN['trip'][0]-SH['A4']['t0']; cap('A4', a, None, stack([('זה טיול', 108, WH, dict(stitch='#c9b48a')), ('אחרי צבא!', 146, YE, dict(stitch='#8a5a00'))]), 1325)
    q = SH['A5']; a = LN['also'][0]-q['t0']; cap('A5', a, q['also']-.02, felt('נו?', 150, WH, stitch='#c9b48a'), 1325); cap('A5', q['also']-.02, q['punch']-.06, stack([('גם אני', 112, WH, dict(stitch='#c9b48a')), ('אחרי צבא.', 146, WH, dict(stitch='#c9b48a'))]), 1325); cap('A5', q['punch'], None, stack([('34 שנה', 196, YE, dict(stitch='#8a5a00', rot=-2, ew=16)), ('אחרי.', 122, WH, dict(stitch='#c9b48a'))]), 1350)
    cap('L3', 0, None, stack([('טיול אחרי צבא', 142, WH, dict(stitch='#c9b48a', ew=16)), ('זה חרטא!', 236, YE, dict(stitch='#8a5a00', ew=17))], -140), 1330, 512, kind='verdictL3'); cap('L3', 0, None, felt('בינתיים, בבית', 92, WH, stitch=WH, edge='#c23a26', ew=16, rot=-2), 1030, 512)
    a, d = LN['home'][0]-SH['A6']['t0'], LN['home'][1]; e = SH['A6']['dur']-.34; 
    cap('A6', a, a+d+.12, stack([('חרטא זה', 112, WH, dict(stitch='#c9b48a')), ('לשבת בבית!', 160, YE, dict(stitch='#8a5a00', rot=-1.5))]), 1325); cap('A6', a+d+.12, e, tag(), 1330); cap('A6', a+d+.30, e, felt('חרטא או שווה כל שקל?', 92, WH, stitch='#e8472f', edge='#c23a26', ew=15), 262)
def tag():
    im = Image.new('RGBA', (1720, 400), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.rounded_rectangle((0, 0, 1719, 399), 110, fill=(16, 20, 46, 245)); fo = f_(108); a, b = fo.getlength('TRIP'), fo.getlength('MAKER'); g = f_(104, 700); s = 'בונה לכם מסלול'; w = a+b+40+g.getlength(s, direction='rtl'); x = 860+w/2
    d.text((x-b, 130), 'MAKER', font=fo, fill='#ffffff', anchor='lm'); d.text((x-a-b, 130), 'TRIP', font=fo, fill='#ff8a3c', anchor='lm'); d.text((x-a-b-40, 132), s, font=g, fill='#ffffff', anchor='rm', direction='rtl'); d.text((860, 278), 'בחינם', font=f_(122), fill='#ffc62e', anchor='mm', direction='rtl'); return im.resize((880, 205), Image.LANCZOS)
def back(x, o=2.2): x = min(1, max(0, x))-1; return x*x*((o+1)*x+o)+1
def paste(im, c, cx, cy, s=1., al=1.):
    w, h = max(2, int(c.width*K*s)), max(2, int(c.height*K*s)); q = c if (w, h) == c.size else c.resize((w, h), Image.LANCZOS if s <= 1 else Image.BICUBIC)
    if al < 1: q = q.copy(); q.putalpha(q.getchannel('A').point(lambda v: int(v*al)))
    im.paste(q, (int(cx*K-w/2), int(cy*K-h/2)), q)
def caps(im, t):
    for a, b, c, x, y, k in CAPS:
        if not a-1e-6 <= t < b-1e-6: continue
        u = t-a; s, dx, dy = 1., 0, 0
        if k == 'pop': s = .62+.38*back(u/.18)
        if k == 'open': s = 1+.10*math.exp(-u*13)+.05*math.exp(-abs(u-.95)*14); dx = 7*math.exp(-u*6)*math.sin(u*70)+5*math.exp(-abs(u-.95)*9)*math.sin(u*80)
        if k.startswith('verdict'): s = 1+.07*math.exp(-abs(u-SH[k[7:] or OP]['hit'])*13)
        paste(im, c, x+dx, y+dy, s, 1 if k != 'pop' else min(1, .4+u/.08))
    return im
# ---- the phone: what the live site showed
def ui():
    p = sorted(glob.glob(UI+'/d1-*.jpg')); return dict(top=UI+'/top.png', run=p, glacier=UI+'/day7.png') if p else None
U = ui(); _im = {}
def load(p):
    if p not in _im: _im[p] = Image.open(p).convert('RGB')
    return _im[p]
def screen(u, d):
    """u seconds since the phone arrived; the page waits for the wet finger, then flies"""
    R = U['run']; a = SH['A3']['swipe']-SH['A3']['in']+.17
    if u < a: return load(U['top'])
    q = min(1, (u-a)/1.15); q = 1-(1-q)**2.6; return load(R[min(len(R)-1, int(q*(len(R)-1)))])
def phone(im, tr, u, d):
    src = screen(u, d); w, h = src.size; hh = min(h, int(w*2.153)); src = src.crop((0, 0, w, hh)); q = np.array([[p[0]*W/tr['W'], p[1]*W/tr['W']] for p in tr['c']], np.float32); M = cv2.getPerspectiveTransform(np.array([[0, 0], [w, 0], [w, hh], [0, hh]], np.float32), q); m = Image.new('L', (w, hh), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w-1, hh-1), int(w*.105), fill=255)
    sc = max(.05, np.linalg.norm(q[1]-q[0])/w); S = np.asarray(src); 
    if sc < .8: S = cv2.GaussianBlur(S, (0, 0), .42/sc)
    a = cv2.warpPerspective(S, M, (W, H), flags=cv2.INTER_LINEAR); b = cv2.warpPerspective(np.asarray(m), M, (W, H), flags=cv2.INTER_LINEAR).astype(np.float32)[..., None]/255; o = np.asarray(im).astype(np.float32); hand = cv2.GaussianBlur(np.clip((o[..., 0]-o[..., 2]-22)/26, 0, 1), (0, 0), .8*K+.2)[..., None]; b = b*(1-hand); return Image.fromarray((np.asarray(im)*(1-b)+a*b).astype(np.uint8))
def callui(im, t, other, x0=60, y0=210, clock=True, z=1.):
    """a video call round the picture: the other side in the corner"""
    d = ImageDraw.Draw(im, 'RGBA'); k = K; d.rounded_rectangle((x0*k, y0*k, (x0+240*z)*k, (y0+320*z)*k), 34*k, fill=(15, 18, 30, 255)); o = Image.open(other).convert('RGB') if other and os.path.exists(other) else None
    if o is not None: o = o.resize((int(228*z*k), int(228*z*k*o.height/o.width)), Image.LANCZOS); o = o.crop((0, int(o.height*.06), o.width, int(o.height*.06)+int(308*z*k))); m = Image.new('L', o.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, o.width-1, o.height-1), 30*k, fill=255); im.paste(o, (int((x0+6)*k), int((y0+6)*k)), m)
    return im
def frame(sid, i):
    j = int(i*SRCFPS/FPS+1e-6); p = f'{ROOT}/{sid}/{j:04d}.png'
    while not os.path.exists(p) and j > 0: j -= 1; p = f'{ROOT}/{sid}/{j:04d}.png'
    return Image.open(p).convert('RGB') if os.path.exists(p) else Image.new('RGB', (W, H), '#333333'), j
def grade(im):
    a = np.asarray(im, np.float32)/255; g = a.mean(2, keepdims=True); a = g+(a-g)*1.10; a = np.clip(a, 0, 1); a = a+.10*(a-.5)*(1-np.abs(2*a-1)); return Image.fromarray((np.clip(a, 0, 1)*255).astype(np.uint8))
if __name__ == '__main__':
    build(); order = [x for x in CUT['order'] if not ONLY or x in ONLY]; t0 = SH[order[0]]['t0']; du = sum(SH[x]['n'] for x in order)/FPS
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-ss', str(t0), '-t', str(du), '-i', AUD, '-c:v', 'libx264', '-preset', 'slow' if W == 1080 else 'fast', '-crf', os.environ.get('CRF', '17'), '-maxrate', os.environ.get('MR', '9.3M'), '-bufsize', '40M', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-shortest', OUT], stdin=subprocess.PIPE)
    for sid in order:
        s = SH[sid]
        for i in range(s['n']):
            t = s['t0']+i/FPS; im, j = frame(sid, i)
            if im.size != (W, H): im = im.resize((W, H), Image.LANCZOS)
            im = grade(im); tj = f'{ROOT}/{sid}/{j:04d}.json'
            if sid == 'A3' and U and os.path.exists(tj):
                c = json.load(open(tj)); sz = Image.open(f'{ROOT}/{sid}/{j:04d}.png').size[0] if os.path.exists(f'{ROOT}/{sid}/{j:04d}.png') else W; im = phone(im, dict(c=c, W=sz), max(0, i/FPS-s['in']+.15), s['out']-s['in']+.15)
            if sid == 'call': im = callui(im, i/FPS, f'{ROOT}/{OP}/{50+abs((i//2)%16-8):04d}.png', 772, 200, True, 1.16)
            if sid == 'A6' and i/FPS < s['dur']-.44: im = callui(im, i/FPS+31, f'{ROOT}/L3/{int(max(0, SH["L3"]["n"]-3)*SRCFPS/25):04d}.png', 795, 350, False)
            p.stdin.write(np.asarray(caps(im, t)).tobytes())
    p.stdin.close(); p.wait(); print(OUT, du)
