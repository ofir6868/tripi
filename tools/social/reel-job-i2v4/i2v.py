"""Wan 2.2 A14B image-to-video, 4 steps, two experts one after the other. env: HI LO (gguf files), DEV, DT, OUT; reads shots.pt"""
import os, gc, time, torch, numpy as np, subprocess
from diffusers import WanTransformer3DModel, GGUFQuantizationConfig, AutoencoderKLWan
E=os.environ.get; DEV=E('DEV','cuda'); DT=getattr(torch,E('DT','float16')); OUT=E('OUT','out'); CFG=E('CFG','cfg'); T=time.time(); os.makedirs(OUT,exist_ok=True)
def log(*a): print(round(time.time()-T),*a,flush=True)
D=torch.load('shots.pt'); WH=E('WH'); NS=int(E('NS','1')); import torch.nn.functional as F_
if E('ONLY'): D={k:D[k] for k in E('ONLY').split(',')}
if WH:
    w_,h_=map(int,WH.split('x')); rs=lambda x:None if x is None else F_.interpolate(x.permute(2,0,1)[None].float(),size=(h_,w_),mode='bicubic',antialias=True).clamp(0,255).round().byte()[0].permute(1,2,0)
    for d in D.values(): d['first'],d['last']=rs(d['first']),rs(d['last'])
D={f'{k}-{n+1}':dict(d,seed=d['seed']+1000*n) for k,d in D.items() for n in range(NS)}; s=[1-i/4 for i in range(5)]; S=[5*x/(1+4*x) for x in s]      # shift 5, steps 1000 937 833 625
A=lambda x: torch.tensor(x).view(1,-1,1,1,1)
def vae(): v=AutoencoderKLWan.from_pretrained(CFG+'/vae',torch_dtype=torch.float32).to(DEV); v.enable_tiling(); return v
v=vae(); mean,std=A(v.config.latents_mean),A(v.config.latents_std)
for k,d in D.items():
    h,w,_=d['first'].shape; n=d['frames']; x=torch.zeros(1,3,n,h,w); f=lambda i:(i.permute(2,0,1)[None].float()/127.5-1); x[:,:,0]=f(d['first']); q=(n-1)//4+1; msk=torch.zeros(1,4,q,h//8,w//8); msk[:,:,0]=1
    if d['last'] is not None: x[:,:,-1]=f(d['last']); msk[:,-1:,-1]=1
    with torch.no_grad(): c=v.encode(x.to(DEV,v.dtype)).latent_dist.mode().float().cpu()
    d['cond']=torch.cat([msk,(c-mean)/std],1); log(k,'first frame encoded %.2f'%c.std())
del v; gc.collect(); torch.cuda.empty_cache() if DEV=='cuda' else 0
L={k:torch.randn(1,16,*d['cond'].shape[2:],generator=torch.Generator().manual_seed(d['seed'])) for k,d in D.items()}
for which,steps in ((E('HI','hi.gguf'),(0,1)),(E('LO','lo.gguf'),(2,3))):
    m=WanTransformer3DModel.from_single_file(which,quantization_config=GGUFQuantizationConfig(compute_dtype=DT),torch_dtype=DT,config=CFG,subfolder='transformer').to(DEV).eval(); gc.collect(); log(which,'loaded')
    if DEV=='cuda': log('GPU GB %.1f'%(torch.cuda.memory_allocated()/1e9))
    for k,d in D.items():
        c,t=d['cond'].to(DEV,DT),d['text'].to(DEV,DT)
        for i in steps:
            with torch.no_grad(): v=m(hidden_states=torch.cat([L[k].to(DEV,DT),c],1),timestep=torch.tensor([S[i]*1000],device=DEV),encoder_hidden_states=t,return_dict=False)[0].float().cpu()
            assert torch.isfinite(v).all(), 'nan at %s step %d'%(k,i)
            L[k]=L[k]+(S[i+1]-S[i])*v; log(k,'step',i,'std %.3f'%L[k].std())
        torch.save({a:b.to(torch.float16) for a,b in L.items()},OUT+'/latents.pt')
    del m; gc.collect(); torch.cuda.empty_cache() if DEV=='cuda' else 0
v=vae()
for k,l in L.items():
    with torch.no_grad(): x=v.decode((l*std+mean).to(DEV,v.dtype),return_dict=False)[0][0].float().cpu()
    x=((x.clamp(-1,1)+1)*127.5).round().byte().permute(1,2,3,0).numpy(); n,h,w,_=x.shape
    p=subprocess.Popen(f'ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s {w}x{h} -r 16 -i - -vf scale=out_range=tv:out_color_matrix=bt709,format=yuv444p -c:v libx264 -crf 8 {OUT}/{k}.mp4'.split(),stdin=subprocess.PIPE); p.communicate(x.tobytes()); log(k,'saved',x.shape)
