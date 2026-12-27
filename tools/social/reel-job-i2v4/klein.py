"""stills on the GPU machine: FLUX.2 klein 4B edits of our own pictures (stills.json), before the motion takes"""
import json, os, torch, time; from diffusers import Flux2KleinPipeline; from diffusers.utils import load_image
T=time.time(); os.makedirs('out',exist_ok=True); p=Flux2KleinPipeline.from_pretrained('black-forest-labs/FLUX.2-klein-4B',torch_dtype=torch.bfloat16); p.enable_model_cpu_offload()
for j in json.load(open('stills.json')):
    for k in range(j['n']):
        im=p(prompt=j['prompt'],image=[load_image(r) for r in j['refs']],height=1280,width=720,num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator().manual_seed(j['seed']+k)).images[0]
        im.save(f"out/{j['name']}{k+1}.png"); print(j['name'],k+1,round(time.time()-T),flush=True)
