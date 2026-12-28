"""Wan text encoder on the GPU machine: wantext.py shots.json -> shots.pt (same as prep.py) ; also text.pt.wan for refine"""
import sys,json,torch,numpy as np,os
from PIL import Image
from huggingface_hub import snapshot_download
from transformers import AutoTokenizer,UMT5EncoderModel
R=snapshot_download('Wan-AI/Wan2.2-I2V-A14B-Diffusers',allow_patterns=['text_encoder/*','tokenizer/*','transformer/config.json','vae/config.json'])
os.makedirs('cfg/transformer',exist_ok=True); os.makedirs('cfg/vae',exist_ok=True); os.system(f'cp -Lf {R}/transformer/config.json cfg/transformer/; cp -Lf {R}/vae/config.json cfg/vae/')
J=json.load(open(sys.argv[1])); t=AutoTokenizer.from_pretrained(R+'/tokenizer'); m=UMT5EncoderModel.from_pretrained(R+'/text_encoder',dtype=torch.bfloat16,low_cpu_mem_usage=True).to('cuda'); E={}
with torch.no_grad():
    for j in J:
        q=t(j['prompt'],padding='max_length',max_length=512,truncation=True,return_tensors='pt').to('cuda'); n=int(q.attention_mask.sum()); e=m(q.input_ids,attention_mask=q.attention_mask).last_hidden_state[0]; e[n:]=0; E[j['name']]=e[None].to(torch.float16).cpu()
torch.save(E,'text.pt.wan')
def fit(p,w,h):
    im=Image.open(p).convert('RGB'); s=max(w/im.width,h/im.height); im=im.resize((round(im.width*s),round(im.height*s)),3); x,y=(im.width-w)//2,(im.height-h)//2; return torch.from_numpy(np.array(im.crop((x,y,x+w,y+h))))
D={}
for j in J:
    if 'frames' not in j: continue
    w,h=j.get('w',704),j.get('h',1280); D[j['name']]=dict(text=E[j['name']],first=fit(j['img'],w,h),last=fit(j['last'],w,h) if j.get('last') else None,frames=j['frames'],seed=j.get('seed',1))
torch.save(D,'shots.pt'); print('wan text ok',len(E),len(D))
