"""speech-to-video, 4 short lines: reference frame + wav -> out/s-NAME-SIZE.mp4 (25 fps)"""
import time,torch,librosa,numpy as np,subprocess
from PIL import Image
from diffusers import ModularPipeline, ComponentsManager
T=time.time(); log=lambda *a:print(round(time.time()-T),*a,flush=True)
cm=ComponentsManager(); cm.enable_auto_cpu_offload(device='cuda')
p=ModularPipeline.from_pretrained('kandinskylab/Kandinsky-S2V-1.0-Lite-distill-Diffusers',components_manager=cm)
try: p.load_components(dtype=torch.bfloat16)
except TypeError: p.load_components(torch_dtype=torch.bfloat16)
log('loaded')
B="A hand drawn 2D cartoon of a young man with dark tousled hair and stubble in an olive green t-shirt with a round compass pendant, facing the camera against a plain yellow sunburst background. He speaks with precise articulation: the lips close briefly and firmly and open relaxed in time with the speech, the jaw follows. The head and shoulders move naturally with the rhythm of the words, the eyebrows rise and fall, he blinks. "
R={'ticket':('f-ttalk.png','He holds a red and white boarding pass next to his face, cheerful and confident, and waves it a little while he talks.'),'remind':('f-ctalk.png','He holds a red alarm clock in both hands, calm and confident, nods and gives a small wink at the end.'),'wow':('f-wow.png','He holds a ringing alarm clock in both hands, startled, eyebrows high.'),'ready':('f-ready.png','He holds both open hands up in front of him, inviting and playful.')}
for (H,W) in ((928,512),(768,512)):
    for n,(f,t) in R.items():
        try:
            im=Image.open(f).convert('RGB').resize((704,1280)); 
            if H==768: im=im.crop((0,60,704,1116))
            a,_=librosa.load(n+'.wav',sr=16000); v=p(image=im,audio=a,prompt=B+t,height=H,width=W,generator=torch.Generator('cpu').manual_seed(7),output='videos')[0]
            x=np.stack([np.asarray(i) for i in v]) if not hasattr(v,'shape') else np.asarray(v)
            if x.dtype!=np.uint8: x=(np.clip(x,0,1)*255).round().astype(np.uint8)
            if x.ndim==5: x=x[0]
            if x.shape[1]==3: x=x.transpose(0,2,3,1)
            k,h,w,_=x.shape; q=subprocess.Popen(f'ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s {w}x{h} -r 25 -i - -vf scale=out_range=tv:out_color_matrix=bt709,format=yuv444p -c:v libx264 -crf 8 out/s-{n}-{H}.mp4'.split(),stdin=subprocess.PIPE); q.communicate(np.ascontiguousarray(x).tobytes()); log(n,H,x.shape)
        except Exception as e: log('failed',n,H,repr(e)[:600])
