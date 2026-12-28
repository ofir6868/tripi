import json,torch,time,os
from huggingface_hub import snapshot_download
from diffusers import Flux2KleinPipeline
from PIL import Image
T=time.time(); os.makedirs('out',exist_ok=True)
d=snapshot_download('black-forest-labs/FLUX.2-klein-4B',ignore_patterns=['flux-2-klein-4b.safetensors','*.md','*.jpg'])
J=json.load(open('jobs.json')); p=Flux2KleinPipeline.from_pretrained(d,torch_dtype=torch.bfloat16)
p.text_encoder.to('cuda'); E={}
with torch.no_grad():
    for t in {j['prompt'] for j in J}: E[t]=p.encode_prompt(prompt=t,device='cuda')[0].cpu()
p.text_encoder=None; torch.cuda.empty_cache(); p.transformer.to('cuda'); p.vae.to('cuda'); p.vae.enable_tiling(); p.set_progress_bar_config(disable=True); print('ready',round(time.time()-T),flush=True)
for j in J:
    try:
        im=p(image=[Image.open(r).convert('RGB') for r in j['refs']] or None,prompt_embeds=E[j['prompt']].to('cuda'),width=j['w'],height=j['h'],num_inference_steps=j.get('steps',4),guidance_scale=1.0,generator=torch.Generator('cpu').manual_seed(j['seed'])).images[0]
        im.save('out/'+j['out'].replace('.png','.jpg'),quality=96); print(j['out'],round(time.time()-T),flush=True)
    except Exception as e: print('FAIL',j['out'],repr(e)[:300],flush=True); torch.cuda.empty_cache()
