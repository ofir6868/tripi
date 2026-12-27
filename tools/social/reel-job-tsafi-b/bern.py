"""Reference-to-video with Bernini-R (Apache 2.0, built on Wan 2.2 A14B): several reference pictures + a prompt, the model makes the whole clip.
shots.json = [{name, refs:[png], prompt, frames, seeds:[..], w, h, mode:'fast'|'full'}]. fast = 4 steps with the LightX2V LoRA, full = STEPS steps with guidance.
Own runner after github.com/bytedance/Bernini (Apache 2.0): every reference is a set of extra tokens whose rotary phase carries its number."""
import os, gc, json, time, math, torch, numpy as np, subprocess
from PIL import Image
E=os.environ.get; DEV=E('DEV','cuda'); DT=getattr(torch,E('DT','bfloat16')); OUT=E('OUT','out'); CFG=E('CFG','cfg'); T0=time.time(); LIMIT=float(E('LIMIT_MIN','105'))*60
SYS='You are a helpful assistant specialized in subject-to-video generation.'
def log(*a): print(round(time.time()-T0),*a,flush=True)
def rope(m,x,sid):
    c,s=m.rope(x); d=m.config.attention_head_dim; a=float(sid)*torch.pow(10000.,-torch.arange(0,d,2,dtype=torch.float64)/d); a=a.repeat_interleave(2).view(1,1,1,-1).to(c.device); C,S=a.cos().to(c.dtype),a.sin().to(c.dtype); return c*C-s*S, s*C+c*S
def forward(m,x,refs,t,text):
    """x: noisy latent [1,16,T,H,W]; refs: list of latents [1,16,1,h,w]; gives the velocity of x"""
    n=len(refs); sid=[float(i+1) for i in range(n)] if n<=5 else torch.linspace(1,5,n).tolist(); toks=[]; R=[]
    for l,s in list(zip(refs,sid))+[(x,0)]:
        R.append(rope(m,l,s)); toks.append(m.patch_embedding(l).flatten(2).transpose(1,2))
    h=torch.cat(toks,1).contiguous(); r=(torch.cat([a for a,_ in R],1),torch.cat([b for _,b in R],1)); k=toks[-1].shape[1]
    temb,tp,text,_=m.condition_embedder(t,text,None); tp=tp.unflatten(1,(6,-1))
    for b in m.blocks: h=b(h,text,tp,r)
    sh,sc=(m.scale_shift_table.to(temb.device)+temb.unsqueeze(1)).chunk(2,dim=1); h=h[:,-k:]
    h=(m.norm_out(h.float())*(1+sc)+sh).type_as(h); h=m.proj_out(h); _,_,f,H,W=x.shape
    return h.reshape(1,f,H//2,W//2,1,2,2,-1).permute(0,7,1,4,2,5,3,6).flatten(6,7).flatten(4,5).flatten(2,3)
def nd(diff,base,buf,eta,thr):
    buf['r']=diff+buf['m']*buf.get('r',0); diff=buf['r']; dm=[-1,-2,-4]; diff=diff*torch.minimum(torch.ones_like(diff),thr/diff.norm(p=2,dim=dm,keepdim=True)); v1=torch.nn.functional.normalize(base.double(),dim=dm); par=(diff.double()*v1).sum(dim=dm,keepdim=True)*v1; return ((diff.double()-par)+eta*par).to(diff.dtype)
def fit(p,mx=848,w=None,h=None):
    im=Image.open(p).convert('RGB'); s=min(1.,mx/max(im.size)); a,b=[max(16,int(round(v*s/16))*16) for v in im.size]; return torch.from_numpy(np.array(im.resize((a,b),3))).permute(2,0,1)[None,:,None].float()/127.5-1
def main():
    from diffusers import WanTransformer3DModel, GGUFQuantizationConfig, AutoencoderKLWan, UniPCMultistepScheduler
    os.makedirs(OUT,exist_ok=True); J=json.load(open('shots.json')); only=E('ONLY')
    J=[j for j in J if not only or j['name'] in only.split(',')]
    from transformers import AutoTokenizer, UMT5EncoderModel
    tk=AutoTokenizer.from_pretrained(CFG+'/tokenizer'); te=UMT5EncoderModel.from_pretrained(CFG+'/text_encoder',dtype=torch.bfloat16).to(DEV); emb={}
    def enc(s):
        q=tk(s,padding='max_length',max_length=512,truncation=True,return_tensors='pt'); n=int(q.attention_mask.sum()); e=te(q.input_ids.to(DEV),attention_mask=q.attention_mask.to(DEV)).last_hidden_state[0].clone(); e[n:]=0; return e[None].cpu()
    with torch.no_grad():
        for j in J: emb[j['name']]=enc(SYS+j['prompt'])
        emb['']=enc('')
    del te; gc.collect(); torch.cuda.empty_cache(); log('text')
    v=AutoencoderKLWan.from_pretrained(CFG+'/vae',torch_dtype=torch.float32).to(DEV); v.enable_tiling(); A=lambda q: torch.tensor(q).view(1,-1,1,1,1); mean,std=A(v.config.latents_mean),A(v.config.latents_std); C={}
    with torch.no_grad():
        for j in J:
            for r in j['refs']:
                if r not in C: C[r]=((v.encode(fit(r).to(DEV)).latent_dist.mode().float().cpu()-mean)/std); log(r,tuple(C[r].shape))
    del v; gc.collect(); torch.cuda.empty_cache(); L={}; ST={}
    for j in J:
        for s in j['seeds']: k=f"{j['name']}-{s}"; q=(j['frames']-1)//4+1; L[k]=torch.randn(1,16,q,j['h']//8,j['w']//8,generator=torch.Generator().manual_seed(s)); ST[k]=dict(j=j,buf=[dict(m=-.5),dict(m=-.5)])
    fs=[1-i/4 for i in range(5)]; FS=[5*x/(1+4*x) for x in fs]; NF=int(E('STEPS','24'))
    for k,a in ST.items():
        if a['j']['mode']=='full': sc=UniPCMultistepScheduler.from_pretrained(CFG+'/scheduler',flow_shift=float(E('SHIFT','5'))); sc.set_timesteps(NF); a['sc']=sc; a['i']=0
    def load(w): m=WanTransformer3DModel.from_single_file(w,quantization_config=GGUFQuantizationConfig(compute_dtype=DT),torch_dtype=DT,config=CFG,subfolder='transformer').to(DEV).eval(); gc.collect(); log(w,'loaded'); return m
    def lora(m,f):
        from safetensors.torch import load_file; from diffusers.loaders.lora_conversion_utils import _convert_non_diffusers_wan_lora_to_diffusers as cv
        d=cv(load_file(f)); m.load_lora_adapter(d,prefix='transformer'); m.to(DEV); log('lora',len(d))
    def vae_out(k):
        v=AutoencoderKLWan.from_pretrained(CFG+'/vae',torch_dtype=torch.float32).to(DEV); v.enable_tiling()
        for q in k:
            with torch.no_grad(): x=v.decode((L[q]*std+mean).to(DEV),return_dict=False)[0][0].float().cpu()
            x=((x.clamp(-1,1)+1)*127.5).round().byte().permute(1,2,3,0).numpy(); n,h,w,_=x.shape
            p=subprocess.Popen(f'ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s {w}x{h} -r 16 -i - -vf scale=out_range=tv:out_color_matrix=bt709,format=yuv444p -c:v libx264 -crf 8 {OUT}/{q}.mp4'.split(),stdin=subprocess.PIPE); p.communicate(x.tobytes()); log(q,'saved',x.shape)
        del v; gc.collect(); torch.cuda.empty_cache()
    for mode in ('fast','full'):
        K=[k for k,a in ST.items() if a['j']['mode']==mode]
        if not K: continue
        for wi,w in enumerate((E('HI','hi.gguf'),E('LO','lo.gguf'))):
            m=load(w)
            if mode=='fast': lora(m,('hi','lo')[wi]+'.safetensors')
            for k in list(K):
                j=ST[k]['j']; refs=[C[r].to(DEV,DT) for r in j['refs']]; te_=emb[j['name']].to(DEV,DT); un=emb[''].to(DEV,DT)
                with torch.no_grad():
                    if mode=='fast':
                        for i in ((0,1),(2,3))[wi]:
                            o=forward(m,L[k].to(DEV,DT),refs,torch.tensor([FS[i]*1000],device=DEV),te_).float().cpu(); assert torch.isfinite(o).all(); L[k]=L[k]+(FS[i+1]-FS[i])*o; log(k,'step',i)
                    else:
                        sc=ST[k]['sc']; sw=1. if wi==0 else .8
                        while ST[k]['i']<NF and (float(sc.timesteps[ST[k]['i']])>=875)==(wi==0):
                            if time.time()-T0>LIMIT: log('OUT OF TIME',k); K.remove(k); break
                            i=ST[k]['i']; t=sc.timesteps[i:i+1].to(DEV); x=L[k].to(DEV,DT); sg=float(sc.sigmas[i]); X=L[k]; P=[X-sg*forward(m,x,rf,t,tx).float().cpu() for rf,tx in (([],un),(refs,un),(refs,te_))]
                            g=P[0]+float(E('OI','4.5'))*sw*nd(P[1]-P[0],P[1],ST[k]['buf'][0],.5,50.)+float(E('OT','4'))*sw*nd(P[2]-P[1],P[2],ST[k]['buf'][1],.5,50.)
                            L[k]=sc.step((X-g)/sg,sc.timesteps[i],X,return_dict=False)[0]; ST[k]['i']+=1; log(k,'step',i)
            del m; gc.collect(); torch.cuda.empty_cache()
        vae_out(K)
if __name__=='__main__': main()
