import sys,numpy as np
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
from scipy.ndimage import map_coordinates
N=2048
for n in sys.argv[1:]:
    a=np.asarray(Image.open(f'out/{n}.png').convert('RGB')).astype(np.float32); H,W=a.shape[:2]; t=(np.arange(N)+.5)/N*2-1; u,v=np.meshgrid(t,t); o=np.ones_like(u)
    # camera frame: f forward (towards the window), r right, u up; faces in three.js order px nx py ny pz nz (seen from inside)
    F={'f':(u,-v,o),'r':(o,-v,-u),'b':(-u,-v,-o),'l':(-o,-v,u),'u':(u,o,v),'d':(u,-o,-v)}
    for k,(r,up,f) in F.items():
        x=(np.arctan2(r,f)/(2*np.pi)+.5)*W-.5; y=(.5-np.arctan2(up,np.hypot(r,f))/np.pi)*H-.5; im=np.stack([map_coordinates(np.concatenate([a[:,-4:,c],a[:,:,c],a[:,:4,c]],1),[y,x+4],order=1,mode='nearest') for c in range(3)],-1)
        Image.fromarray(np.clip(im+.5,0,255).astype(np.uint8)).save(f'out/{n}_{k}.webp',quality=88,method=5)
    Image.fromarray(a.astype(np.uint8)).resize((512,256),Image.LANCZOS).save(f'out/{n}_s.webp',quality=80)
    import os; os.remove(f'out/{n}.png'); print('cube',n,flush=True)
