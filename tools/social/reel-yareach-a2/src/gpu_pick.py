import bpy, os
def go(sc):
    if os.environ.get('DEV') != 'GPU': return
    pr = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try: pr.compute_device_type = kind
        except TypeError: continue
        pr.refresh_devices(); got = [d for d in pr.devices if d.type == kind]
        if got:
            for d in pr.devices: d.use = d.type == kind
            sc.cycles.device = 'GPU'; sc.cycles.denoising_use_gpu = True; print('GPU', kind, [d.name for d in got], flush=True); return
    raise SystemExit('NO GPU')
