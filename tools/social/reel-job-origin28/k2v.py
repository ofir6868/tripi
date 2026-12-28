"""Kandinsky S2V 1.0 (MIT): one still + one speech file -> the character speaks it. shots.json = [{name,img,wav,prompt,seed,w,h,frames(latent)}]
env MODEL = Lite or Pro. Pro is loaded in 4 bit so it fits a 24 GB card."""
import os,json,gc,time,subprocess,numpy as np,torch,soundfile as sf
from PIL import Image
from huggingface_hub import snapshot_download
from diffusers import KandinskyS2VTransformer3DModel, BitsAndBytesConfig, AutoencoderKLHunyuanVideo
from diffusers.modular_pipelines.kandinsky_s2v import encoders as E, KandinskyS2VDistilledAutoBlocks
from diffusers.modular_pipelines.kandinsky_s2v.modular_pipeline import DEFAULT_PROMPT
from transformers import Qwen2_5OmniThinkerForConditionalGeneration, Qwen2_5OmniProcessor, CLIPTextModel, CLIPTokenizer
M=os.environ.get('MODEL','Lite'); T=time.time(); D='cuda'; B=torch.bfloat16; os.makedirs('out',exist_ok=True)
def log(*a): print(round(time.time()-T),*a,flush=True)
J=json.load(open('shots.json')); 
from diffusers.modular_pipelines.kandinsky_s2v.before_denoise import KandinskyS2VPrepareStep
if any(j.get('short') for j in J): KandinskyS2VPrepareStep.check_inputs=staticmethod(lambda *a:None)   # below 30 only for jobs marked short: as many latents as the line needs
for j in J:
    need=int(-(-(sf.info(j['wav']).duration*25-1)//4))+2; j['latents']=max(16,need) if j.get('short') and need<30 else max(30,j.get('latents',32)); log(j['name'],'latents',j['latents'])
J=[j for j in J]; J=[j for j in J if not os.environ.get('ONLY') or j['name'] in os.environ['ONLY'].split(',')]
R=lambda m,**k: snapshot_download(f'kandinskylab/Kandinsky-S2V-1.0-{m}-distill-Diffusers',**k)
if not os.path.exists('text.pt'):
    t=R('Lite',allow_patterns=['text_encoder*','tokenizer*','text_encoder_2/*','tokenizer_2/*']); log('text files')
    te=Qwen2_5OmniThinkerForConditionalGeneration.from_pretrained(t+'/text_encoder',dtype=B,low_cpu_mem_usage=True,device_map={'':0}); tk=Qwen2_5OmniProcessor.from_pretrained(t+'/tokenizer'); c=CLIPTextModel.from_pretrained(t+'/text_encoder_2',dtype=B).to(D); ck=CLIPTokenizer.from_pretrained(t+'/tokenizer_2'); X={}; log('text loaded')
    with torch.no_grad():
        for j in J:
            a,sr=sf.read(j['wav']); a=a.mean(1) if a.ndim>1 else a; assert sr==16000,(j['wav'],sr)
            pe,pp,ae,n,s=E.encode_prompt_and_speech(tk,te,ck,c,j.get('prompt') or DEFAULT_PROMPT,a.astype(np.float32),j.get('latents',32),25,None,D)
            X[j['name']]=dict(prompt_embeds=pe.cpu(),pooled_prompt_embeds=pp.cpu(),audio_embeds=ae.cpu(),num_chunks=n,track_seconds=s); log(j['name'],'text ok',n,round(s,2),tuple(ae.shape))
    torch.save(X,'text.pt'); del te,c; gc.collect(); torch.cuda.empty_cache()
X=torch.load('text.pt',weights_only=False); m=R(M,allow_patterns=['transformer/*','vae/*','scheduler/*','modular_model_index.json']); log('model files')
bl=KandinskyS2VDistilledAutoBlocks(); bl.sub_blocks.pop('text_encoder'); dec=bl.sub_blocks.pop('decode'); p=bl.init_pipeline(m); p.load_components(names=['scheduler'])
vae=AutoencoderKLHunyuanVideo.from_pretrained(m+'/vae',torch_dtype=B).to(D); vae.enable_tiling()
GB=torch.cuda.get_device_properties(0).total_memory/1e9  # 70 and up (A100 80 GB, G4): full weights. 36 and up: 4 bit, stays on the card. L4: 4 bit, blocks visit the card
q=dict(quantization_config=BitsAndBytesConfig(load_in_4bit=True,bnb_4bit_quant_type='nf4',bnb_4bit_compute_dtype=B)) if M=='Pro' and GB<70 else {}
tr=KandinskyS2VTransformer3DModel.from_pretrained(m+'/transformer',torch_dtype=B,**q); tr=tr if q else tr.to(D); 
if q and GB<36:
    # 4-bit blocks wait in RAM and visit the card one by one, so the activations of a 5 s clip fit in 24 GB
    def swap(b):
        P=[(w,w.data.cpu().pin_memory()) for w in b.parameters()]
        def on(*a):
            for w,c in P: w.data=c.to(D,non_blocking=True)
        def off(*a):
            for w,c in P: w.data=c
        b.register_forward_pre_hook(lambda m,a:on()); b.register_forward_hook(lambda m,a,o:off()); off()
    for b in list(tr.visual_transformer_blocks): swap(b)
    torch.cuda.empty_cache()
p.update_components(vae=vae,transformer=tr); log(M,'loaded','%.1f GB'%(torch.cuda.memory_allocated()/1e9))
from diffusers.modular_pipelines.kandinsky_s2v.decoders import decode_latents
from diffusers.video_processor import VideoProcessor
vp=VideoProcessor(vae_scale_factor=8)
LIM=float(os.environ.get('LIMIT','9999'))
for s,j in sorted([(s,j) for j in J for s in j['seeds']],key=lambda q:q[0]):
    if 1:
        if time.time()-T>LIM*60: log('out of time before',j['name'],s); continue
        try:
            t0=time.time(); x={k:(v.to(D) if torch.is_tensor(v) else v) for k,v in X[j['name']].items()}; w,h=j.get('w',432),j.get('h',768)
            lat=p(image=Image.open(j['img']).convert('RGB'),width=w,height=h,num_latent_frames=j.get('latents',32),generator=torch.Generator(D).manual_seed(s),output='latent_chunks',**x); torch.cuda.empty_cache()
            with torch.no_grad(): f=torch.cat([decode_latents(vae,l).float().cpu() for l in lat],2)
            f=f[:,:,:int(x['track_seconds']*25)]; v=((f[0].permute(1,2,3,0).clamp(-1,1)+1)*127.5).round().byte().numpy(); n=f"{j['name']}-{M[0]}{s}"
            r=subprocess.Popen(f"ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s {v.shape[2]}x{v.shape[1]} -r 25 -i - -i {j['wav']} -vf scale=out_range=tv:out_color_matrix=bt709,format=yuv444p -c:v libx264 -crf 8 -c:a aac -b:a 160k out/{n}.mp4".split(),stdin=subprocess.PIPE); r.communicate(v.tobytes()); print(flush=True); log('CLIP',n,v.shape,'%.0f s'%(time.time()-t0),'max GB %.1f'%(torch.cuda.max_memory_allocated()/1e9))
        except Exception as e: log('FAIL',j['name'],s,repr(e)[:600]); torch.cuda.empty_cache()
