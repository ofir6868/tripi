import sys, time, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
import pup
from cast import *
which, spp, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; t0 = time.time(); r = math.radians; sc = bpy.context.scene
if which == 'salon':
    S = salon(); p = dad('salon'); B = bin_(None, (-.78, -1.0, -.45)); G = globe(None, (-.78, -1.0, -.12)); G.rotation_euler = (.3, .4, 1)
    p.hand('R', 'point', 1.5); p.hand('L', 'open', 1.5); p.reach('R', (.55, -1.75, .22), (r(8), 0, r(-28))); p.reach('L', (-.72, -.80, .40), (r(-28), 0, r(6)), (.5, 0, .0)); p.pose(talk=.85, yaw=-3, roll=4, pitch=-3, lid=1, frown=1.1, brow=-.3, gaze=(0, -2)); cam = ((0, -4.3, .75), (0, 0, .52), 33)
else:
    S = andes(); a = alpaca(); a.root.location = (-1.0, .55, -.35); a.pose(talk=.18, yaw=22, lid=.62, gaze=(10, 0))
    if which == 'son': p = son('andes'); p.root.location = (.35, .1, 0); p.pose(talk=.5, yaw=-6, lid=.85, brow=.2); p.hand('L', 'open', 1.3); p.reach('L', (-.45, -.7, -.1), (r(-70), 0, r(20)))
    else: p = dad('andes'); p.root.location = (.35, 0, 0); p.pose(talk=.25, yaw=-10, lid=.55, brow=.5, frown=-.5, gaze=(6, 0)); p.hand('L', 'hold', 1.3); p.reach('L', (-.42, -.95, -.02), (r(-10), 0, r(-15)))
    cam = ((0, -5.2, .75), (0, 0, .42), 38)
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); co.location = cam[0]; co.rotation_euler = (Vector(cam[1])-Vector(cam[0])).to_track_quat('-Z', 'Y').to_euler(); c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 22; c.lens = cam[2]; sc.camera = co
sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.max_bounces = 5; sc.cycles_curves.shape = 'RIBBONS'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - High Contrast'; sc.view_settings.exposure = .1
sc.render.resolution_x, sc.render.resolution_y = 540, 960; sc.render.filepath = out; print('build', time.time()-t0); t0 = time.time(); bpy.ops.render.render(write_still=True); print('render', time.time()-t0)
