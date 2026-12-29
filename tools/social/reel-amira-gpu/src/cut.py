"""The edit. python cut.py VOICEDIR OUTDIR : writes cut.json (shots, jaws, captions) and vo/*.wav (each line, cleaned and levelled)."""
import sys, json, os, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
V, OUT = sys.argv[1:3]; SR = 48000; FPS = 25; os.makedirs(OUT+'/vo', exist_ok=True); OPEN = os.environ.get('OPEN', 'O4')
def clip(name, f, parts, tempo=1.0, gain=1.0):
    """parts: [(a, b, gap after)] pieces of a take, joined"""
    out = []
    for i, (a, b, gap) in enumerate(parts):
        q = f'/tmp/_c{i}.wav'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-t', str(b-a), '-i', f'{V}/{f}.wav', '-ac', '1', '-ar', str(SR), q], check=True); x, _ = sf.read(q); n = int(.012*SR); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); out += [x, np.zeros(int(gap*SR))]
    x = np.concatenate(out)
    if tempo != 1:
        import parselmouth as pm; from parselmouth.praat import call
        s = pm.Sound(x, SR); m = call(s, 'To Manipulation', .01, 70, 480); d = call(m, 'Extract duration tier'); call(d, 'Remove points between', 0, 99); call(d, 'Add point', .01, 1/tempo); call([d, m], 'Replace duration tier'); x = call(m, 'Get resynthesis (overlap-add)').values[0]
    x = sosfiltfilt(butter(2, 95, 'high', fs=SR, output='sos'), x); lv = np.abs(x) > .06*np.abs(x).max(); x = x/np.sqrt((x[lv]**2).mean())*.13*gain; sf.write(f'{OUT}/vo/{name}.wav', x, SR); return x
def jaw(x, off, dur):
    """mouth opening at 25 a second for a shot, from the loudness of the voice"""
    n = SR//FPS; m = int(np.ceil(dur*FPS))+2; y = np.zeros((m+2)*n); i = int(off*SR); k = min(len(x), len(y)-i); y[i:i+k] = x[:k]; e = np.sqrt((y[:m*n].reshape(m, n)**2).mean(1)+1e-12); d = 20*np.log10(e/(np.percentile(e[e > 1e-4], 93)+1e-9)); v = np.clip((d+17)/16, 0, 1)**1.15
    w = np.convolve(v, [.18, .64, .18], 'same'); return [round(float(a), 3) for a in np.minimum(1, w*1.02)]
TP = 1.04
C = dict(   # dad: one voice, one scene (m2), the opening is the take Ofir chose (l25)
 open=clip('open', 'l25', [(5.80, 8.08, 0)], 1.0, 1.10),
 stay=clip('stay', 'h25', [(.50, 1.58, .16), (1.80, 3.16, 0)], TP),
 fetch=clip('fetch', 'm2', [(30.27, 32.02, 0)], 1.0, 1.08),
 ask=clip('ask', 'h25', [(5.64, 6.36, .14), (6.52, 7.07, 0)], TP),
 week=clip('week', 'm2', [(7.30, 9.20, 0)]),
 tm=clip('tm', 'm2', [(10.92, 13.16, 0)]),
 free=clip('free', 'm2', [(14.72, 15.78, 0)], 1.0, 1.08),
 trip=clip('trip', 'h25', [(15.84, 18.06, 0)], TP),
 also=clip('also', 'm2', [(17.26, 18.89, 0)]),
 t34=clip('t34', 'm2', [(20.44, 22.17, 0)]),
 end=clip('end', 'n1', [(9.62, 11.56, 0)], 1.0, 1.05),
 home=clip('home', 'm2', [(27.02, 28.73, 0)], 1.0, 1.05))
q = lambda t: round(round(t*FPS)/FPS, 3); S = {}; LINES = []; T = 0.
# shot, [(line, who, starts at or None = after the last one + gap, gap)], air after the last line, extras
P = [(OPEN, [('open', 'D', 0)], .22), ('call', [('stay', 'S', .16)], .36), ('L2', [('fetch', 'D', .04)], .40), ('A1', [('ask', 'S', .22), ('week', 'D', '+.80')], .46), ('A3', [('tm', 'D', .34), ('free', 'D', '+.86')], .34), ('A4', [('trip', 'S', .20)], .30), ('A5', [('also', 'D', .22), ('t34', 'D', '+.42')], .66), ('L3', [('end', 'S', .02)], .42), ('A6', [('home', 'D', .20)], 3.60)]
def hit(ln, frac):   # where the last word lands: the loudest moment of the last part of the line
    x = C[ln]; k = int(len(x)*frac); n = SR//50; e = np.array([(x[i:i+n]**2).mean() for i in range(k, len(x)-n, n)]); return (k+int(e.argmax())*n)/SR
AT = {}
for sid, L, air in P:
    o = 0; e = dict(t0=q(T), env={}); J = []
    for ln, who, a in L:
        a = round(o+float(a), 3) if isinstance(a, str) else a; AT[ln] = a; o = a+len(C[ln])/SR; LINES.append((ln, round(q(T)+a, 3), len(C[ln])/SR)); J.append((ln, who, a))
    d = q(o+air); e.update(dur=d, n=int(round(d*FPS)), line=J[-1][0], who=J[-1][1], at=q(T)+J[-1][2])
    for ln, who, a in J: v = jaw(C[ln], a, d); w = e['env'].get(who); e['env'][who] = v if w is None else [max(x, y) for x, y in zip(w, v)]
    S[sid] = e; T = q(T+d)
dl = lambda ln: len(C[ln])/SR
S[OPEN]['hit'] = round(hit('open', .66), 3); S['L3']['hit'] = round(.02+hit('end', .66), 3); S['A1'].update(cam=S['A1']['dur']-.5, week=AT['week'])
a = S['A3']; a.update({'in': .92, 'up': 1, 'free': AT['free'], 'lick': round(AT['tm']+dl('tm')+.26, 3), 'out': a['dur']}); a['swipe'] = round(a['lick']+.36, 3)
S['L2'].update(slam=round(S['L2']['dur']-.36, 3), tvrest=1); S['A5'].update(also=AT['also']+.3, pause=round(AT['also']+dl('also'), 3), punch=AT['t34'], turn=round(S['A5']['dur']-1.0, 3)); S['L3']['turn'] = round(S['L3']['dur']-.30, 3); S['A6']['card'] = round(AT['home']+dl('home')+.10, 3)
json.dump(dict(fps=FPS, len=T, open=OPEN, lines=LINES, shots=S, order=[p[0] for p in P]), open(OUT+'/cut.json', 'w'), ensure_ascii=False, indent=1)
for k, v in S.items(): print(k, v['t0'], v['dur'], v['n'], v['line'], {a: b for a, b in v.items() if a in ('slam', 'in', 'fly', 'arg', 'free', 'out', 'also', 'pause', 'turn', 'week', 'hit', 'lick', 'swipe', 'card', 'punch')})
print('LEN', T, 'frames', sum(v['n'] for v in S.values()))
