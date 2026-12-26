"""Cloud panorama (part of an equirect), EXR. python3 plate_clouds.py -- OUT.exr W H SPP Z"""
from shot_b import *
LON, LAT = (-42, 42), (-62, 62)
if __name__ == '__main__':
    a = C.args_after_dashes(); O, W, H, SPP, Z = a[0], int(a[1]), int(a[2]), int(a[3]), float(a[4])
    sc = setup(W, H, SPP, shutter=0); sky(sc, el=2.2, az=SAZ, alt=1200, strength=.45); s, d = sun(sc, 5.5, SAZ, 22, (1, .40, .13), .8); clouds(sc); cam = camera(sc, 24); cam.location = (0, -12, Z); cam.rotation_euler = (math.radians(90), 0, 0)
    c = cam.data; c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; c.longitude_min, c.longitude_max = map(math.radians, LON); c.latitude_min, c.latitude_max = map(math.radians, LAT); c.clip_end = 1e5
    im = sc.render.image_settings; im.file_format = 'OPEN_EXR'; im.color_depth = '16'; im.color_mode = 'RGB'; sc.render.filepath = O; sc.cycles.adaptive_threshold = .03
    import gpu_pick; gpu_pick.go(sc); bpy.ops.render.render(write_still=True); print('PLATE', O)
