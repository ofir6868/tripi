"""One scene, many render settings, loaded once.  python sets_run.py SHOT OUT frames(24-35 or 1,5) SETS [keep]
SETS = 1080x1920x16,720x1280x8,...   env DEV=GPU|CPU, KIND=CUDA to forbid OptiX. A line per frame in OUT/times.jsonl.
Without `keep` the pictures are deleted after timing, except the first frame of each set."""
import json, os, sys, time
sys.path.insert(0, 'src'); import bpy, bl_common as C, shots
shot, out, fr, sets = sys.argv[1:5]; keep = len(sys.argv) > 5; DEV = os.environ.get('DEV', 'GPU'); T0 = time.time(); dev = 'CPU'
a, _, b = fr.partition('-'); fr = list(range(int(a), int(b)+1)) if b else [int(x) for x in fr.split(',')]
sets = [tuple(map(int, s.split('x'))) for s in sets.split(',')]; S = shots.Scene(shot, *sets[0]); sc = S.sc
if DEV == 'GPU':
    pr = bpy.context.preferences.addons['cycles'].preferences
    for k in ([os.environ['KIND']] if os.environ.get('KIND') else ['OPTIX', 'CUDA']):
        try: pr.compute_device_type = k
        except TypeError: continue
        pr.refresh_devices(); g = [d for d in pr.devices if d.type == k]
        if g: break
    else: raise SystemExit('NO GPU')
    for d in pr.devices: d.use = d.type == k
    sc.cycles.device = 'GPU'; sc.cycles.denoising_use_gpu = True; dev = k+' '+g[0].name
else: sc.render.threads = os.cpu_count()
print('device', dev, 'scene ready %.0f s' % (time.time()-T0), flush=True)
for w, h, spp in sets:
    d = f'{out}/{w}x{spp}'; os.makedirs(d, exist_ok=True); C.set_res(sc, w, h, spp); L = []
    for n, i in enumerate(fr):
        t = time.time(); S.set(i/15, i); p = f'{d}/{shot}_{i:03d}.png'; C.render_png(sc, p); L.append(time.time()-t)
        open(f'{out}/times.jsonl', 'a').write(json.dumps(dict(shot=shot, w=w, spp=spp, i=i, s=round(L[-1], 3), first=n == 0, end=round(time.time(), 2), dev=dev))+'\n')
        if n and not keep: os.remove(p)
    print(f'{shot} {w}x{h} spp{spp}: first {L[0]:.2f}, then {sum(L[1:])/max(1, len(L)-1):.2f} s/frame', flush=True)
