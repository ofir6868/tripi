import sys,json,os,time,gc,torch
from huggingface_hub import snapshot_download
from diffusers import Flux2KleinPipeline, Flux2Transformer2DModel
from diffusers.utils import load_image, logging; logging.disable_progress_bar()
T=time.time(); D=torch.bfloat16; J=json.load(open(sys.argv[1])); os.makedirs('out',exist_ok=True)
R=snapshot_download('black-forest-labs/FLUX.2-klein-4B',allow_patterns=['*.json','*.txt','*.jinja','transformer/*','text_encoder/*','vae/*','tokenizer/*','scheduler/*'])
p=Flux2KleinPipeline.from_pretrained(R,transformer=None,vae=None,torch_dtype=D).to('cuda'); print('text model',round(time.time()-T),flush=True)
with torch.no_grad(): E=[p.encode_prompt(prompt=j['prompt'],device='cuda')[0].cpu() for j in J]
del p; gc.collect(); torch.cuda.empty_cache()
p=Flux2KleinPipeline.from_pretrained(R,text_encoder=None,tokenizer=None,torch_dtype=D).to('cuda'); p.vae.enable_tiling(); p.set_progress_bar_config(disable=True); print('model',round(time.time()-T),flush=True)
for j,e in zip(J,E):
    for s in range(j.get('n',4)):
        im=p(image=[load_image('in/'+r) for r in j.get('refs',[])] or None,prompt_embeds=e.to('cuda'),height=j.get('h',1280),width=j.get('w',720),num_inference_steps=j.get('steps',4),guidance_scale=1.0,generator=torch.Generator().manual_seed(j.get('seed',1)+s)).images[0]
        im.save(f"out/{j['name']}-{s+1}.png"); print(j['name'],s+1,round(time.time()-T),flush=True)
