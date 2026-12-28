"""same prompts and seeds as the baseline, on the 4-step model everyone uses; with the adapter, with and without the reference"""
import json,torch,time,os,glob,sys
from huggingface_hub import snapshot_download
from diffusers import Flux2KleinPipeline
from PIL import Image
T=time.time(); LIM=float(os.environ.get('TESTMIN',25))*60
d=snapshot_download('black-forest-labs/FLUX.2-klein-4B',ignore_patterns=['flux-2-klein-4b.safetensors','*.md','*.jpg'])
J=json.load(open('tests.json')); p=Flux2KleinPipeline.from_pretrained(d,torch_dtype=torch.bfloat16); p.text_encoder.to('cuda'); E={}
with torch.no_grad():
    for n,c in J:
        E[n,'t']=p.encode_prompt(prompt=f'tzfko man, {c}. stylized 3D animated film character',device='cuda')[0].cpu()
        E[n,'r']=p.encode_prompt(prompt=f'the man from the reference image, tzfko man, {c}. stylized 3D animated film character',device='cuda')[0].cpu()
p.text_encoder=None; torch.cuda.empty_cache(); p.transformer.to('cuda'); p.vae.to('cuda'); p.vae.enable_tiling(); p.set_progress_bar_config(disable=True)
L=sorted(glob.glob('out/tsafi-*.safetensors')); m=Image.open('refs/m.png').convert('RGB'); print(L,round(time.time()-T),flush=True)
for f in L: p.load_lora_weights('out',weight_name=os.path.basename(f),adapter_name='a'+f[-16:-12].replace('-','_'))
A=['a'+f[-16:-12].replace('-','_') for f in L]; plan=[]
order=[A[-1]]+([A[len(A)//2-1]] if len(A)>1 else [])+[a for i,a in enumerate(A[:-1]) if i!=len(A)//2-1]
for i,a in enumerate(order):
    for s in ((1,2) if i<2 else (1,)):
        for md in 'rt':
            for w in ((1.0,.8) if i==0 and s==1 and md=='r' else (1.0,)): plan+= [(a,s,md,w,n) for n,_ in J]
last=None
for a,s,md,w,n in plan:
    if time.time()-T>LIM: print('time is up'); break
    if last!=(a,w): p.set_adapters([a],[w]); last=(a,w)
    im=p(image=[m] if md=='r' else None,prompt_embeds=E[n,md].to('cuda'),width=768,height=1344,num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator('cpu').manual_seed(s)).images[0]
    im.save(f'out/{a}-{md}{w}-{n}-{s}.jpg',quality=93)
print('done',round(time.time()-T))
