"""Character LoRA on FLUX.2 klein base 4B (Apache 2.0). Half the steps also see the master portrait as a reference image,
so the adapter helps both ways of working: words only, and words + reference. env: TINY=1 runs the code on a toy net, CPU."""
import os,json,time,random,math,torch,glob
import numpy as np
from PIL import Image
from huggingface_hub import snapshot_download
from diffusers import Flux2KleinPipeline as P, Flux2Transformer2DModel as TR, AutoencoderKLFlux2 as AE
from peft import LoraConfig
from peft.utils import get_peft_model_state_dict
T0=time.time(); say=lambda *a:print(round(time.time()-T0),*a,flush=True)
TINY=os.environ.get('TINY'); dev='cpu' if TINY else 'cuda'; D=torch.float32 if TINY else torch.bfloat16
MAXS=int(os.environ.get('STEPS',2200)); LIM=float(os.environ.get('MINUTES',72))*60; SAVE=int(os.environ.get('SAVE',500)); R=24; LR=1e-4; BS=1; ACC=2
os.makedirs('out',exist_ok=True); torch.manual_seed(0); random.seed(0)
C=json.load(open('captions.json'))   # {file:{cap, reg}}
if TINY:
    tr=TR(in_channels=128,num_layers=1,num_single_layers=1,attention_head_dim=128,num_attention_heads=1,joint_attention_dim=64,guidance_embeds=False,axes_dims_rope=(32,32,32,32),rope_theta=2000)
    Z={f:torch.randn(1,128,12,10) for f in C}; ZR=[torch.randn(1,128,8,6)]; E={(f,k):torch.randn(1,20,64) for f in C for k in 'tr'}
else:
    d=snapshot_download('black-forest-labs/FLUX.2-klein-base-4B',ignore_patterns=['flux-2-klein-base-4b.safetensors','*.jpg']); say('downloaded')
    p=P.from_pretrained(d,transformer=None,torch_dtype=torch.bfloat16); p.text_encoder.to(dev); p.vae.to(dev,torch.float32)
    E={}
    with torch.no_grad():
        for f,c in C.items():
            E[f,'t']=p.encode_prompt(prompt=c['cap'],device=dev)[0].cpu()
            if not c.get('reg'): E[f,'r']=p.encode_prompt(prompt='the man from the reference image, '+c['cap'],device=dev)[0].cpu()
        def enc(path,area):
            im=Image.open(path).convert('RGB'); s=math.sqrt(area/(im.width*im.height)); w,h=[max(16,round(x*s/32)*32) for x in im.size]
            x=torch.from_numpy(np.asarray(im.resize((w,h),Image.LANCZOS))).permute(2,0,1)[None].float()/127.5-1
            return p._encode_vae_image(x.to(dev),None).cpu()
        Z={f:enc('data/'+f,768*896) for f in C}; Zs={f:enc('data/'+f,512*608) for f in C}; ZR=[enc(q,512*640) for q in sorted(glob.glob('refs/*.png'))]
    del p; torch.cuda.empty_cache(); say('encoded',len(Z))
    tr=TR.from_pretrained(d,subfolder='transformer',torch_dtype=D).to(dev)
tr.requires_grad_(False); tr.enable_gradient_checkpointing()
tr.add_adapter(LoraConfig(r=R,lora_alpha=R,init_lora_weights='gaussian',target_modules=['to_q','to_k','to_v','to_out.0','add_q_proj','add_k_proj','add_v_proj','to_add_out','linear_in','linear_out','to_qkv_mlp_proj','to_out']if not TINY else ['to_q','to_k','to_v','to_out.0','to_qkv_mlp_proj']) if TINY else
  LoraConfig(r=R,lora_alpha=R,init_lora_weights='gaussian',target_modules=r'(transformer_blocks\.\d+\.(attn\.(to_q|to_k|to_v|to_out\.0|add_q_proj|add_k_proj|add_v_proj|to_add_out)|ff(_context)?\.linear_(in|out)))|(single_transformer_blocks\.\d+\.attn\.(to_qkv_mlp_proj|to_out))'))
L=[q for q in tr.parameters() if q.requires_grad]
for q in L: q.data=q.data.float()
say('lora params M',round(sum(q.numel() for q in L)/1e6,1)); assert L
opt=torch.optim.AdamW(L,lr=LR,weight_decay=1e-4); own=[f for f in C if not C[f].get('reg')]; reg=[f for f in C if C[f].get('reg')]
def save(n):
    sd={k:v.to(torch.float16 if not TINY else torch.float32) for k,v in get_peft_model_state_dict(tr).items()}
    P.save_lora_weights('out',transformer_lora_layers=sd,weight_name=f'tsafi-{n}.safetensors'); say('saved',n,round(os.path.getsize(f'out/tsafi-{n}.safetensors')/1e6,1),'MB')
bag=[]; hist=[]; t1=time.time()
for st in range(1,MAXS+1):
    for g in opt.param_groups: g['lr']=LR*min(1,st/50)*(1 if st<MAXS*.7 else max(.15,1-(st-MAXS*.7)/(MAXS*.3)))
    for _ in range(ACC):
        if reg and random.random()<.12: f=random.choice(reg); mode='t'
        else:
            if not bag: bag=own[:]; random.shuffle(bag)
            f=bag.pop(); mode='r' if random.random()<.5 else 't'
        z=(Z if TINY or random.random()<.7 else Zs)[f].to(dev,torch.float32); e=E[f,mode].to(dev,D)
        u=torch.sigmoid(torch.randn(1)).item(); s=2.2*u/(1+1.2*u); n=torch.randn_like(z); x=(1-s)*z+s*n
        ids=P._prepare_latent_ids(x).to(dev); X=P._pack_latents(x); N=X.shape[1]
        if mode=='r':
            zr=random.choice(ZR).to(dev,torch.float32); ri=P._prepare_latent_ids(zr).to(dev).clone(); ri[...,0]=10   # same time offset as the pipeline's first reference
            X=torch.cat([X,P._pack_latents(zr)],1); ids=torch.cat([ids,ri],1)
        with torch.autocast(dev,dtype=torch.bfloat16,enabled=not TINY):
            v=tr(hidden_states=X.to(D),timestep=torch.tensor([s],device=dev,dtype=D),guidance=None,encoder_hidden_states=e,txt_ids=P._prepare_text_ids(e).to(dev),img_ids=ids,return_dict=False)[0][:,:N]
        loss=((v.float()-P._pack_latents(n-z))**2).mean(); (loss/ACC).backward(); hist.append(loss.item())
    torch.nn.utils.clip_grad_norm_(L,1.0); opt.step(); opt.zero_grad(set_to_none=True)
    if st in (5,20) or st%100==0: say('step',st,'loss',round(float(np.mean(hist[-200:])),4),'s/step',round((time.time()-t1)/st,2))
    if st%SAVE==0: save(f'{st:04d}')
    if time.time()-T0>LIM: say('time is up at',st); save(f'{st:04d}'); break
