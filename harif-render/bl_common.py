"""Shared Blender (bpy) helpers for the TripMaker reel scenes.  Run with python3 (bpy pip module)."""
import bpy, math, os, sys, time
import numpy as np


def reset(threads=4):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.render.threads_mode = 'FIXED'
    sc.render.threads = threads
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    try:
        sc.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
        sc.cycles.denoising_prefilter = 'ACCURATE'
    except Exception as e:
        print('denoise opts', e)
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.max_bounces = 6
    sc.cycles.diffuse_bounces = 2
    sc.cycles.glossy_bounces = 3
    sc.cycles.transmission_bounces = 4
    sc.cycles.transparent_max_bounces = 40
    sc.cycles.volume_bounces = 0
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.render.use_persistent_data = True
    return sc


def set_res(sc, w, h, spp):
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    sc.render.resolution_percentage = 100
    sc.cycles.samples = spp


def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    return m, nt, nt.nodes, nt.links


def mesh_from_arrays(name, verts, faces, smooth=True, collection=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts.tolist() if hasattr(verts, 'tolist') else verts, [],
                   faces.tolist() if hasattr(faces, 'tolist') else faces)
    me.update()
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    (collection or bpy.context.scene.collection).objects.link(ob)
    return ob


def add_camera(sc, loc, rot_deg, lens=40.0, sensor=36.0, fit='VERTICAL'):
    cd = bpy.data.cameras.new('Cam')
    cam = bpy.data.objects.new('Cam', cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.location = loc
    cam.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    cd.lens = lens
    cd.sensor_fit = fit
    cd.sensor_height = sensor
    cd.sensor_width = sensor
    cd.clip_start = 0.1
    cd.clip_end = 100000
    return cam


def render_exr(sc, path, transparent=False):
    """Render a multilayer EXR (Combined RGBA + Depth)."""
    vl = sc.view_layers[0]
    vl.use_pass_z = True
    sc.render.film_transparent = transparent
    im = sc.render.image_settings
    im.media_type = 'MULTI_LAYER_IMAGE'
    im.file_format = 'OPEN_EXR_MULTILAYER'
    im.color_depth = '32'
    im.exr_codec = 'ZIP'
    sc.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print('RENDERED %s in %.1fs' % (path, time.time() - t), flush=True)


def render_png(sc, path, exposure=0.0, look=None):
    im = sc.render.image_settings
    im.media_type = 'IMAGE'
    im.file_format = 'PNG'
    im.color_mode = 'RGB'
    im.color_depth = '8'
    sc.view_settings.exposure = exposure
    sc.render.film_transparent = False
    sc.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print('RENDERED %s in %.1fs' % (path, time.time() - t), flush=True)


def cam_visibility(objs_visible, all_objs):
    """Only objs_visible are seen by camera rays; the rest still light/reflect."""
    vis = set(o.name for o in objs_visible)
    for o in all_objs:
        o.visible_camera = o.name in vis


def args_after_dashes():
    a = sys.argv
    return a[a.index('--') + 1:] if '--' in a else a[1:]
