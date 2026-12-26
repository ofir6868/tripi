import sys; sys.path.insert(0,'.')
from cast6 import *; import bl_common as C; S9=dict(omer=dict(look=(0,1.27,1.3)))
W_,H_,spp=int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); tower=sys.argv[5]=='1'
sc=C.reset(4); C.set_res(sc,W_,H_,spp); sc.cycles.transparent_max_bounces=24; sc.cycles.sample_clamp_indirect=4
room(); table(); L=lights(); O=set_table(tower); A={k:Actor(k) for k in SEAT}
for k in A: A[k].pose(0,look=(0,1.2,1.3) if k!='yotam' else (0,-2,1.5),face={'mouthSmile':.4})
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
cam=C.add_camera(sc,(0,0,0),(0,0,0),float(sys.argv[8])); cam.location=eval(sys.argv[6]); cam.rotation_euler=(Vector(eval(sys.argv[7]))-cam.location).to_track_quat('-Z','Y').to_euler()
C.render_png(sc,sys.argv[1],float(sys.argv[9]) if len(sys.argv)>9 else 0)
