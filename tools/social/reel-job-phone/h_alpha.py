"""The phone of shot H alone, with alpha: python3 h_alpha.py OUT W H SPP START STEP"""
import sys; from shots import *
O_,W,H,spp,a,st=sys.argv[1],*map(int,sys.argv[2:7]); S=Show('H',W,H,spp); os.makedirs(O_,exist_ok=True); keep=set(); q=[S.ph]
while q: o=q.pop(); keep.add(o.name); q+=list(o.children)
for o in bpy.data.objects:
    if o.name not in keep: o.visible_camera=False
if os.environ.get('DEV')=='GPU':
    c=bpy.context.preferences.addons['cycles'].preferences; c.compute_device_type='OPTIX'; c.get_devices(); G=[d for d in c.devices if d.type!='CPU']
    if not G: c.compute_device_type='CUDA'; c.get_devices(); G=[d for d in c.devices if d.type!='CPU']
    for d in c.devices: d.use=d.type!='CPU'
    S.sc.cycles.device='GPU'; print('DEVICE',[d.name for d in G],flush=True)
r=S.sc.render; r.film_transparent=True; S.cam.data.dof.use_dof=False
for i in range(a,round(DUR['H']*FPS),st):
    p='%s/H_%03d.png'%(O_,i)
    if os.path.exists(p): continue
    S.frame(i); S.cam.data.dof.use_dof=False; r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.image_settings.color_depth='8'; r.filepath=os.path.abspath(p); bpy.ops.render.render(write_still=True)
