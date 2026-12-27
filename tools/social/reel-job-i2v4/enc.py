"""shots.json + pictures -> shots.pt, on the GPU machine: text through UMT5, first frames as they are"""
import json, gc, torch, numpy as np; from PIL import Image; from transformers import AutoTokenizer, UMT5EncoderModel
J=json.load(open('shots.json')); R='te'; t=AutoTokenizer.from_pretrained(R+'/tokenizer'); m=UMT5EncoderModel.from_pretrained(R+'/text_encoder',torch_dtype=torch.bfloat16,low_cpu_mem_usage=True).to('cuda').eval(); D={}
for j in J:
    q=t(j['prompt'],padding='max_length',max_length=512,truncation=True,return_tensors='pt').to('cuda'); n=int(q.attention_mask.sum())
    with torch.no_grad(): e=m(q.input_ids,attention_mask=q.attention_mask).last_hidden_state[0].cpu(); e[n:]=0
    D[j['name']]=dict(text=e[None].to(torch.float16),first=torch.from_numpy(np.array(Image.open(j['img']).convert('RGB').resize((720,1280),3))),last=(torch.from_numpy(np.array(Image.open(j['last']).convert('RGB').resize((720,1280),3))) if j.get('last') else None),frames=j['frames'],seed=j['seed']); print(j['name'],n,flush=True)
torch.save(D,'shots.pt')
