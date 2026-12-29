"""Frame output: linear picture + mist from one Cycles render, packed as log values so fog, glow and grading happen later on any machine."""
import bpy, numpy as np, os, time
LO, HI = -12., 7.
def enc(x): return (np.log2(np.maximum(x, 2.**LO))-LO)/(HI-LO)
def dec(y): return 2.**(y*(HI-LO)+LO)-2.**LO
def setup(sc, near, far):
    vl = sc.view_layers[0]; vl.use_pass_mist = True; m = sc.world.mist_settings; m.start = near; m.depth = far-near; m.falloff = 'LINEAR'; sc['mist'] = (near, far)
def read(tmp):
    import OpenEXR; c = {n: v.pixels for p in OpenEXR.File(tmp, separate_channels=True).parts for n, v in p.channels.items()}; g = lambda e: next(np.asarray(v, np.float32) for n, v in c.items() if n.endswith(e))
    return np.stack([g('Combined.'+k) for k in 'RGB'], -1), g('Mist.Z')
def render(sc, path):
    """path without extension -> path.npy? no: path.png, 16 bit, log rgb on top, mist below."""
    import cv2
    im = sc.render.image_settings; im.media_type = 'MULTI_LAYER_IMAGE'; im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '16'; im.exr_codec = 'NONE'; t = time.time(); tmp = f'/tmp/a/r{os.getpid()}.exr'; os.makedirs('/tmp/a', exist_ok=True); sc.render.filepath = tmp; bpy.ops.render.render(write_still=True)
    rgb, mist = read(tmp)
    a = np.concatenate([enc(rgb), np.repeat(np.clip(mist, 0, 1)[..., None], 3, 2)], 0); q = path+'.tmp.png'; cv2.imwrite(q, (np.clip(a, 0, 1)[..., ::-1]*65535+.5).astype(np.uint16), [cv2.IMWRITE_PNG_COMPRESSION, 1]); os.replace(q, path+'.png'); os.remove(tmp); print('FRAME %s %.1fs' % (path, time.time()-t), flush=True)
def load(path):
    import cv2; a = cv2.imread(path, cv2.IMREAD_UNCHANGED)[..., ::-1].astype(np.float32)/65535; h = a.shape[0]//2; return dec(a[:h]), a[h:, :, 0]
def make_lut(path, n=48, look='AgX - Medium High Contrast'):
    """AgX as a 3D table over log input."""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = look; g = np.linspace(0, 1, n); B, G, R_ = np.meshgrid(g, g, g, indexing='ij'); v = dec(np.stack([R_, G, B], -1)).reshape(n*n, n, 3); im = bpy.data.images.new('lut', n, n*n, float_buffer=True, alpha=False); px = np.ones((n*n, n, 4), np.float32); px[..., :3] = v; im.pixels.foreach_set(px.ravel()); im.update()
    s = sc.render.image_settings; s.media_type = 'IMAGE'; s.file_format = 'PNG'; s.color_mode = 'RGB'; s.color_depth = '16'; im.save_render('/tmp/a/lut.png', scene=sc); import cv2; o = cv2.imread('/tmp/a/lut.png', cv2.IMREAD_UNCHANGED)[::-1, :, ::-1].astype(np.float32)/65535; np.save(path, o.reshape(n, n, n, 3))
