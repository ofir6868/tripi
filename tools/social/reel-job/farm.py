"""renders every shot in pieces, two at a time, and packs each shot as one 10-bit file (log picture above, distance below)."""
import os, subprocess, sys, time, json, glob
W, H, SPP, PAR = sys.argv[1:5]; PAR = int(PAR); PY = sys.executable; os.makedirs('fr', exist_ok=True); os.makedirs('out', exist_ok=True)
PLAN = json.load(open('plan.json')); k_, n_ = map(int, os.environ.get('PART', '1/1').split('/')); PLAN = PLAN if n_ == 1 else [q for q in PLAN if (q[0] in ('s7', 's1', 's2', 's4')) == (k_ == 1)]   # two machines: the crane shot on one, the rest on the other
#                    # [shot, first, last+1]
Q = []
for s, a, b in PLAN:
    n = b-a; k = 2 if n > 55 else 1; c = [a+n*i//k for i in range(k+1)]; Q += [(s, x, y) for x, y in zip(c, c[1:])]
left = {s: sum(1 for q in Q if q[0] == s) for s, _, _ in PLAN}; live = []; t0 = time.time()
def pack(s, a, b):
    m = [f for f in range(a, b) if not os.path.exists(f'fr/{s}_{f:03d}.png')]; print('PACK', s, 'missing', m, '%.0fs' % (time.time()-t0), flush=True)
    if m: return
    subprocess.run(f'ffmpeg -v error -y -framerate 24 -start_number {a} -i fr/{s}_%03d.png -vf scale=in_range=pc:out_range=pc:out_color_matrix=bt709 -c:v libx264 -preset medium -crf 9 -pix_fmt yuv444p10le -color_range pc -colorspace bt709 out/{s}_{a:03d}.mkv'.split(), check=True); [os.remove(f'fr/{s}_{f:03d}.png') for f in range(a, b)]
while Q or live:
    while Q and len(live) < PAR:
        s, a, b = Q.pop(0); ts = ','.join('%.5f' % (f/24) for f in range(a, b)); live.append((s, a, b, subprocess.Popen([PY, 'src/restage.py', s, 'fr', W, H, SPP, ts], stdout=open(f'out/log_{s}_{a}.txt', 'w'), stderr=subprocess.STDOUT, env=dict(os.environ, THR='2'))))
    for x in live[:]:
        if x[3].poll() is not None:
            live.remove(x); s = x[0]; left[s] -= 1
            if x[3].returncode: print('FAILED', x[:3], open(f'out/log_{s}_{x[1]}.txt').read()[-1500:], flush=True)
            if not left[s]: p = next(p for p in PLAN if p[0] == s); pack(*p)
    time.sleep(1)
print('ALL', '%.0fs' % (time.time()-t0))
