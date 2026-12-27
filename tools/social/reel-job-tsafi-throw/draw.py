import json,time,torch; from diffusers import Flux2KleinPipeline; from diffusers.utils import load_image
T=time.time(); p=Flux2KleinPipeline.from_pretrained('black-forest-labs/FLUX.2-klein-4B',torch_dtype=torch.bfloat16); p.enable_model_cpu_offload(); r=load_image('ref.png')
for j in json.load(open('draw.json')):
    try: p(image=[r],prompt=j['prompt'],height=1280,width=704,num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator().manual_seed(j['seed'])).images[0].save(j['out']); print(j['out'],round(time.time()-T),flush=True)
    except Exception as e: print('draw failed',str(e)[:300],flush=True)
