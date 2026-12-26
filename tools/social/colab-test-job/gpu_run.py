"""Run any of our bpy scene scripts on the GPU, without editing it.
python gpu_run.py DEVICE script.py args...    DEVICE = CPU | GPU
Wraps bpy render so that every render uses the asked device, and writes one timing line per frame."""
import sys, os, time, json, runpy
import bpy
DEV, script = sys.argv[1], sys.argv[2]
LOG = os.environ.get('TIMES')
USED = {'device': 'CPU'}
def pick():
    pr = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
        try: pr.compute_device_type = kind
        except TypeError: continue
        pr.refresh_devices()
        got = [d for d in pr.devices if d.type == kind]
        if got:
            for d in pr.devices: d.use = d.type == kind      # GPU only, the small Colab CPU would slow it down
            return kind, [d.name for d in got]
    raise SystemExit('NO GPU FOUND')
_done = [False]
def prepare(sc):
    if os.environ.get('ADAPT'): sc.cycles.adaptive_threshold = float(os.environ['ADAPT'])
    if DEV != 'GPU': return
    if not _done[0]:
        k, names = pick(); USED['device'] = k+' '+', '.join(names); _done[0] = True; print('GPU:', USED['device'], flush=True)
    sc.cycles.device = 'GPU'
    if hasattr(sc.cycles, 'denoising_use_gpu'): sc.cycles.denoising_use_gpu = True
sys.path.insert(0, os.path.dirname(os.path.abspath(script)))
import bl_common as C
_reset = C.reset
def reset(*a, **k): sc = _reset(*a, **k); _done[0] = False; prepare(sc); return sc
C.reset = reset
_png, last = C.render_png, [time.time()]
def render_png(sc, path, *a, **k):
    prepare(sc); t = time.time(); _png(sc, path, *a, **k); n = time.time()
    if LOG: open(LOG, 'a').write(json.dumps(dict(f=os.path.basename(path), render=round(n-t, 3), total=round(n-last[0], 3), end=n, device=USED['device'], w=sc.render.resolution_x, h=sc.render.resolution_y, spp=sc.cycles.samples))+'\n')
    last[0] = n
C.render_png = render_png
sys.argv = sys.argv[2:]
runpy.run_path(script, run_name='__main__')
