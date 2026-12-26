"""golden grade of the cloud plate, linear light. python3 grade_plate.py IN.exr OUT.exr [preview.png]"""
import os, sys; os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'
import numpy as np
import bpy
im_ = bpy.data.images.load(sys.argv[1]); w_, h_ = im_.size; a = np.empty(w_*h_*im_.channels, np.float32); im_.pixels.foreach_get(a); a = a.reshape(h_, w_, -1)[::-1, :, :3].copy(); H, W = a.shape[:2]; L = a@np.array([.2126, .7152, .0722], np.float32); a = a/np.percentile(L, 90)*.9; L = L/np.percentile(L, 90)*.9
y = (np.arange(H)/H)[:, None]; hz = .5; sky = np.clip((hz-y)/.5, 0, 1)                    # 0 at the horizon, 1 at the top
g = L[..., None]+(a-L[..., None])*1.5; warm = np.array([1.16, .90, .74]); cool = np.array([.80, .86, 1.22]); t = np.clip((L-.18)/.7, 0, 1)[..., None]; g = np.maximum(g, 0)*(cool*(1-t)+warm*t)
top = np.array([.10, .20, .52]); mid = np.array([.62, .42, .46]); low = np.array([1.5, .80, .36]); s = sky[..., None]; c = np.where(s < .28, low+(mid-low)*(s/.28), mid+(top-mid)*np.clip((s-.28)/.6, 0, 1)); m = (y < hz-.004)[..., None]
x = (np.arange(W)/W)[None, :]; gl = np.exp(-(((x-.34)/.16)**2+((y-.485)/.10)**2))[..., None]
out = np.where(m, c*.75+g*.18, g)+gl*np.array([2.2, 1.05, .38])
sun = np.exp(-(((x-.34)*84)**2+((y-.468)*124)**2)/1.1)[..., None]*np.array([26, 17, 9]); out = out+np.where(m, sun, 0)
o_ = bpy.data.images.new('o', W, H, float_buffer=True, alpha=False); o_.colorspace_settings.name = 'Linear Rec.709'; q = np.ones((H, W, 4), np.float32); q[..., :3] = out[::-1]; o_.pixels.foreach_set(q.ravel()); o_.filepath_raw = sys.argv[2]; o_.file_format = 'OPEN_EXR'; o_.save()
if len(sys.argv) > 3:
    import cv2; p = 1-np.exp(-out*1.1); cv2.imwrite(sys.argv[3], (np.clip(p, 0, 1)**(1/2.2)*255)[..., ::-1])
