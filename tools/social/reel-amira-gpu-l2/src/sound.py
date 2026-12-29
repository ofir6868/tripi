"""python sound.py CUTDIR OUT.wav   real instruments (VSCO 2 CE, CC0), real sounds (FSD50K, CC0 only), voices from cut.py."""
import sys, os, json, re, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, fftconvolve, resample_poly
CD, OUT = sys.argv[1:3]; CUT = json.load(open(CD+'/cut.json')); SH = CUT['shots']; LN = {n: (a, d) for n, a, d in CUT['lines']}; OP = CUT['open']; LEN = CUT['len']; SR = 48000; SND = os.environ.get('SND', '/tmp/snd'); N = int(round(LEN*SR)); T8 = N+4*SR; rng = np.random.default_rng(7); K = json.load(open(SND+'/keys.json')); ONLY = os.environ.get('ONLY')
def filt(x, lo=None, hi=None, o=2):
    if lo: x = sosfiltfilt(butter(o, lo, 'high', fs=SR, output='sos'), x, axis=0)
    if hi: x = sosfiltfilt(butter(o, hi, 'low', fs=SR, output='sos'), x, axis=0)
    return x
_c = {}
def rd(p):
    if p not in _c:
        x, r = sf.read(p); x = x if x.ndim == 1 else x.mean(1)
        if r != SR: g = np.gcd(r, SR); x = resample_poly(x, SR//g, r//g)
        _c[p] = x
    return _c[p]
def on(x, th=.08): return x[max(0, int(np.argmax(np.abs(x) > th*np.abs(x).max()))-60):]
def bus(): return np.zeros((T8, 2)), np.zeros((T8, 2))
MU, FX, VO = bus(), bus(), bus()
def add(B, t, x, g=1., pan=0., wet=.12):
    i = int(round(t*SR))
    if i < 0: x = x[-i:]; i = 0
    L, W = B; x = x[:len(L)-i]; p = np.array([np.cos((pan+1)*np.pi/4), np.sin((pan+1)*np.pi/4)])*1.41; L[i:i+len(x)] += x[:, None]*g*p; W[i:i+len(x)] += x[:, None]*g*p*wet
def rate(x, r): return x if r == 1 else np.interp(np.arange(0, len(x)-1, r), np.arange(len(x)), x)
def env(x, a=.004, b=.05): x = x.copy(); i, j = max(1, int(a*SR)), max(1, int(min(b*SR, len(x)))); x[:i] *= np.linspace(0, 1, i); x[-j:] *= np.linspace(1, 0, j); return x
def note(ins, m, d=1.2, rel=.10):
    L = [(p, int(k)) for p, k in K[ins]]; b = min(abs(k-m) for _, k in L); c = [q for q in L if abs(q[1]-m) == b]; p, k = c[int(rng.integers(len(c)))]; x = on(rd(SND+'/vsco/'+p), .06); return env(rate(x, 2**((m-k)/12))[:int(d*SR)], .001, rel)/(np.abs(x).max()+1e-9)
def perc(pat, v=None):
    c = [p for p, _ in K['GM-StylePerc'] if re.search(pat, p)]; p = c[int(rng.integers(len(c)))] if v is None else c[v % len(c)]; x = on(rd(SND+'/vsco/'+p), .05); return x/np.abs(x).max()
def fs(i, a=0., d=None, lo=None, hi=None, r=1., fi=.004, fo=.06, trim=False):
    x = rd(f'{SND}/fs/{i}.wav'); x = x[int(a*SR):None if d is None else int((a+d)*SR)]; x = on(x) if trim else x; x = rate(x, r)
    if lo or hi: x = filt(x, lo, hi)
    return env(x, fi, fo)/np.abs(x).max()
LICK = json.loads(os.environ.get('LICK', '["388478", 0, 0.3]'))
S0 = lambda s: SH[s]['t0']; E0 = lambda s: SH[s]['t0']+SH[s]['dur']
# ------------------------------------------------ music
def stern(t, d, rise=0):
    """the living room: contrabass and pizzicato, very sure of itself"""
    b = .30; k = 0
    for i, (m, u) in enumerate(((40, 52), (None, 55), (39, 51), (None, 55), (40, 52), (None, 58), (43, 55))):
        q = t+i*b
        if q > t+d-.05: break
        if m: add(MU, q, note('ContrabassPizz', m, .5), .80, -.1, .08); add(MU, q, filt(perc(r'BDrumNewhit_v[45]'), None, 1800), .5, 0, .05)
        [add(MU, q, note('ViolinEnsPizz', u+12+j, .3), .22, .3, .2) for j in (0, 3)]
        add(MU, q, perc(r'Snare2-Hit'), .06, .2, .1)
def andes(t0, t1, g=1., stop=(), fill=True, melody=True):
    """harp, marimba and a big drum in a mountain two-step: long, short-short"""
    B = .5; CH = [(43, (55, 59, 62, 67)), (40, (55, 59, 64, 67)), (48, (55, 60, 64, 67)), (38, (57, 62, 66, 69))]
    ML = [[(0, 79), (.5, 76), (.75, 74), (1, 76), (1.5, 74), (1.75, 71)], [(0, 71), (.5, 74), (.75, 76), (1, 79), (1.5, 76)], [(0, 76), (.5, 79), (.75, 81), (1, 83), (1.5, 81), (1.75, 79)], [(0, 81), (.5, 79), (.75, 76), (1, 74), (1.5, 69)]]
    n = int(np.ceil((t1-t0)/B))
    for i in range(n):
        t = t0+i*B
        if t > t1-.06 or any(a-.02 <= t < b-.02 for a, b in stop): continue
        c = CH[(i//4) % 4]; r, V = c
        add(MU, t, note('ContrabassPizz', r if i % 2 == 0 else r+7, .6), .55*g, -.05, .06)
        add(MU, t, filt(perc(r'BDrumNewhit_v[34]'), None, 1600), (.55 if i % 2 == 0 else .30)*g, 0, .08)
        for q, w in ((0, 1.), (.25, .55), (.375, .7)):
            if t+q*1. > t1-.03: continue
            [add(MU, t+q+.012*j+rng.normal(0, .002), note('Harp', m+(12 if q else 0), .9), .30*g*w, -.35+.1*j, .22) for j, m in enumerate(V if not q else V[1:])]
        for q, w in ((0, .5), (.25, 1.), (.375, .7)): add(MU, t+q, perc(r'Tamb1-Shake_'), .055*g*w, .5, .1)
        if melody and i % 4 in (0, 2):
            for q, m in ML[(i//4) % 4]:
                if (q >= 1) == (i % 4 == 2) and t+(q % 1)*2*B*.5*2 < t1: add(MU, t+(q % 1)*2*B, note('Marimba', m, .9), .34*g, .2, .22); add(MU, t+(q % 1)*2*B+.005, note('Harp', m, 1.2), .20*g, .1, .25)
if OP == 'O4':   # the line first, almost bare; the music answers it
    add(MU, 0, note('ContrabassPizz', 40, .6), .55, -.1, .08); add(MU, SH[OP]['hit'], note('ContrabassPizz', 40, .9), .8, 0, .1); [add(MU, SH[OP]['hit']+.46+i*.15, note('ContrabassPizz', m, .3), .7, 0, .1) for i, m in enumerate((43, 42, 40))]
else: stern(0, SH[OP]['dur']); add(MU, 0, perc(r'cymbal-crash1_m[pf]'), .10, .2, .2)
if not ONLY:
    andes(S0('call'), E0('call'), .75); stern(S0('L2'), SH['L2']['slam']-.1)
    for i in range(7): add(MU, S0('L2')+.95+i*.115, note('ViolinEnsPizz', 60+i*2, .25), .16+.03*i, .2, .2)
    p = S0('A5')+SH['A5']['pause']; r0 = S0('A5')+SH['A5']['turn']; b0 = S0('A1'); snap = lambda t: b0+np.ceil((t-b0)/.5-1e-6)*.5
    andes(b0, S0('L3')-.02, 1., stop=[(p-.10, r0+.10)]); stern(S0('L3'), SH['L3']['dur']-.05); andes(S0('A6'), LEN-.02, .74)
    g_ = [55, 59, 62, 64, 67, 71, 74, 76, 79, 83, 86, 88]; [add(MU, b0-.16+i*.018, note('Harp', m, 1.4), .20, -.4+.07*i, .3) for i, m in enumerate(g_)]; t = S0('A3')+SH['A3']['in']-.22; [add(MU, t+i*.022, note('Harp', m, 1.2), .17, -.3+.06*i, .3) for i, m in enumerate(g_[2:])]
    add(MU, S0('A6'), perc(r'cymbal-crash1_m[pf]'), .08, -.2, .2)
# ------------------------------------------------ sounds
thud = lambda t, g=.5, r=1., pan=0: add(FX, t, fs('332667' if r < 1 else '332668', r=r, trim=True), g, pan, .1)
sw = lambda t, i='402204', g=.18, r=1., pan=0: add(FX, t-.08, fs(i, r=r, trim=True, lo=200), g, pan, .15)
def opening(op):
    if op == 'O4': h = SH['O4']['hit']; thud(h, .75, .8); add(FX, h, perc(r'BDrumNewhit_v5'), .5, 0, .1); return
    add(FX, 0, perc(r'BDrumNewhit_v6'), .8, 0, .15); thud(0, .6, .8)
    if op == 'O3':
        sn = SH['O3'].get('snap', 1.22); add(FX, .10, fs('320139', 1.2, .7, trim=True), .16, 0, .1); sw(.92, '402238', .34, .85); add(FX, sn, rate(perc(r'Claves1_Hit_v2'), .62), .34, 0, .12); thud(sn, .9, .8); add(FX, sn, perc(r'BDrumNewhit_v5'), .55, 0, .1); [thud(sn+.14+i*.116, .20-.02*i, 1.55, -.3) for i in range(6)]
    if op == 'L1':
        for t in (0, .36, .72, 1.1): add(FX, t+.03, fs('427390', trim=True, r=.8), .55, -.4, .15); thud(t+.03, .35, .8, -.4)
    if op == 'O2': sw(.12, '402238', .3, 1.1); thud(.34, 1., .75); add(FX, .34, perc(r'BDrumNewhit_v6'), .9, 0, .1); add(FX, .36, fs('388478', 0, .5, trim=True), .2, .2, .1); sw(.55, '402204', .2, .8); thud(1.05, .5, .9)
opening(OP)
def air(a, b, g=.02):
    x = filt(rng.normal(0, 1, (int((b-a)*SR), 2)), 180, 900); m = 1+.5*np.interp(np.arange(len(x))/SR, np.arange(0, b-a+1, .35), rng.normal(0, 1, len(np.arange(0, b-a+1, .35)))); x = x*m[:, None]/x.std(); f = int(.08*SR); x[:f] *= np.linspace(0, 1, f)[:, None]; x[-f:] *= np.linspace(1, 0, f)[:, None]; i = int(a*SR); FX[0][i:i+len(x)] += x*g
if not ONLY:
    baa = lambda t, g=.12, r=.72, a=0., pan=-.4: add(FX, t, fs('200333', a, .8, lo=150, r=r, trim=True, fi=.02, fo=.25), g, pan, .2)
    c = S0('call'); air(c, E0('call'), .010); add(FX, c, rate(perc(r'Claves1_Hit_v2'), 1.5), .10, 0, .1); baa(c+1.55, .09)
    l = S0('L2'); add(FX, l+.05, fs('180686', 3., 1.5, lo=200), .14, 0, .1); sl = l+SH['L2']['slam']; add(FX, sl, perc(r'BDrumNewhit_v6'), .8, 0, .12); thud(sl, 1., .75); add(FX, sl+.01, fs('422651', trim=True), .5, 0, .12); add(FX, sl+.05, fs('432913', trim=True, lo=500), .12, .3, .1); sw(sl-.12, '402204', .2, .9)
    [thud(l+t, .42, 1.25, p) for t, p in ((.55, -.3), (.90, .1), (1.22, .35))]
    a = S0('A1'); air(a, E0('A5'), .009); add(FX, a+.0, fs('336541', .55, .7, trim=True), .20, -.2, .1); add(FX, a+.42*0+.02, fs('334061', .1, .5), .0, 0, .1)
    b = S0('A3'); sw(b+SH['A3']['in']-.18, '402204', .22, 1.0, -.2); add(FX, b+SH['A3']['lick']-.02, fs(LICK[0], *LICK[1:3], trim=True, lo=300), .30, .2, .05); sw(b+SH['A3']['swipe']+.10, '402204', .16, 1.3, -.1); [add(FX, b+SH['A3']['swipe']+.06+(i/11)**1.7*.9, rate(perc(r'Claves1_Hit_v1'), 1.8), .035, .1, .05) for i in range(11)];  add(FX, b+SH['A3']['free'], note('Xylophone', 91, .5), .14, .2, .3); add(FX, b+SH['A3']['free']+.08, note('Xylophone', 98, .6), .14, .3, .3)
    d = S0('A4'); [thud(d+x, .25, 1.3, .2) for x in (.25, .62, 1.0)]
    f = S0('A5'); baa(f+SH['A5']['turn']+.30, .22, .66, .0, -.5); add(FX, f+SH['A5']['turn'], note('Marimba', 55, .6), .22, -.2, .3)
    h = S0('L3'); add(FX, h, perc(r'BDrumNewhit_v6'), .8, 0, .15); [(add(FX, h+t+.03, fs('427390', trim=True, r=.8), .42, -.4, .15), thud(h+t+.03, .3, .8, -.4)) for t in (0, .36, .72, 1.1)]
    [add(FX, h+SH['L3']['turn']-.06+t, note('Marimba', m, .35), .20, .4, .25) for t, m in ((0, 79), (.09, 84), (.24, 79), (.33, 84))]
    z = S0('A6'); [add(FX, z+SH['A6']['card']+x-.10, fs(LICK[0], *LICK[1:3], trim=True, lo=250, r=.8), .24, -.3, .08) for x in (.62, 1.06, 1.50)]; sw(z+.02, '402238', .30, 1.0); air(z, LEN, .010); baa(z+2.9, .13, .7); sw(LEN-.42, '402238', .30, .8); sw(LEN-.10, '402204', .16, 1.2)
# ------------------------------------------------ voices
def vox(n):
    x = rd(f'{CD}/vo/{n}.wav'); x = x+.45*filt(x, 2300, 7000); return x/np.sqrt((x[np.abs(x) > .06*np.abs(x).max()]**2).mean())*.16
for n, (t, d) in LN.items():
    if ONLY and n != 'open': continue
    x = vox(n)
    if n == 'week': k = int(.55*SR); g = np.ones(len(x)); g[:k] = 1.8; g[k:k+2400] = np.linspace(1.8, 1, 2400); x = x*g   # the hum
    if n in ('stay', 'home'): x = .55*x+.75*filt(x, 330, 3600)
    wet = .10
    if n == 'open' and OP == 'O3': k = int(.80*SR); w = np.r_[np.ones(k), np.linspace(1, 0, 4000), np.zeros(max(0, len(x)-k-4000))][:len(x)]; add(VO, t, filt(x, 160, 1500)*w, .30, 0, 1.6)
    add(VO, t, x, 1.0*(1.06 if n in ('open', 'home') else 1), 0, wet)
ir = rng.normal(0, 1, (int(.8*SR), 2))*np.exp(-np.arange(int(.8*SR))/SR*8)[:, None]; ir = filt(ir, 250, 5000); ir /= np.sqrt((ir**2).sum(0)); rev = lambda w: np.stack([fftconvolve(w[:, c], ir[:, c])[:len(w)] for c in (0, 1)], 1)
def hold(depth, pre=.07, rel=.30):
    e = np.sqrt(filt((VO[0]**2).sum(1), None, 12).clip(0)) > .012; h = SR//200; n = len(e)//h; q = e[:n*h].reshape(n, h).any(1); p = int(pre*200); q = np.array([q[k:k+p+1].any() for k in range(n)]); g = np.ones(n); lo = 1.
    for k in range(n): lo = lo+(depth-lo)*(1-np.exp(-1/(200*.03))) if q[k] else lo+(1-lo)*(1-np.exp(-1/(200*rel))); g[k] = lo
    return np.interp(np.arange(len(e))/SR, np.arange(n)/200, g)
dip = lambda x, h: x-(1-h[:, None])*.55*filt(x, 900, 5200)
MIX = [float(v) for v in os.environ.get('MIX', '.62,.75,1.0').split(',')]; hm, hf = hold(.30), hold(.55); mus = dip(filt(MU[0]+rev(MU[1]), 45), hm)*hm[:, None]; fx = dip(filt(FX[0]+rev(FX[1]), 40), hf)*hf[:, None]; vo = VO[0]+rev(VO[1])
if ONLY: N = int(SH[OP]['dur']*SR)
Y = (mus*MIX[0]+fx*MIX[1]+vo*MIX[2]); tail = Y[N:N+int(1.0*SR)].copy(); Y = Y[:N]; Y[:len(tail)] += (0 if ONLY else 1)*tail*np.linspace(1, 0, len(tail))[:, None]
def loud(Z): sf.write('/tmp/z.wav', Z, SR, subtype='FLOAT'); m = subprocess.run('ffmpeg -hide_banner -i /tmp/z.wav -af loudnorm=I=-14:TP=-1.5:print_format=json -f null -', shell=True, capture_output=True, text=True).stderr; return json.loads(m[m.rindex('{'):])
G = 10**((-14-float(loud(Y)['input_i']))/20)
for _ in range(4):
    Z = Y*G; pk = .84; a = np.abs(Z); Z = np.where(a > .55, np.sign(Z)*(.55+(pk-.55)*np.tanh((a-.55)/(pk-.55))), Z); j = loud(Z); G *= 10**((-14-float(j['input_i']))/20)
sf.write(OUT, Z, SR, subtype='PCM_24'); r = lambda x: 20*np.log10(np.sqrt((x[:N]**2).mean())+1e-9); print('LUFS', j['input_i'], 'TP', j['input_tp'], 'len', N/SR, 'music %.1f fx %.1f vo %.1f' % (r(mus*MIX[0]), r(fx*MIX[1]), r(vo*MIX[2])))
