"""sharpen a small talking clip with the Wan 2.2 low-noise expert: refine.json = [{name,src,img,s:[...]}]; needs text.pt {prompt key: emb}; keeps 25 fps, 704x1280"""
import os,gc,json,time,torch,numpy as np,subprocess,cv2,glob
from PIL import Image
from diffusers import WanTransformer3DModel,GGUFQuantizationConfig,AutoencoderKLWan
DT=torch.float16; D='cuda'; T=time.time(); log=lambda *a:print(round(time.time()-T),*a,flush=True)
VT=torch.bfloat16  # the VAE in half precision: 0.2 of 255 away from float32 on a real clip
W,H=704,1280; A=lambda x:torch.tensor(x).view(1,-1,1,1,1)
def fit(im):
    s=max(W/im.width,H/im.height); im=im.resize((round(im.width*s),round(im.height*s)),3); x,y=(im.width-W)//2,(im.height-H)//2; return np.array(im.crop((x,y,x+W,y+H)))
def read(f):
    c=cv2.VideoCapture(f); o=[]
    while 1:
        ok,i=c.read()
        if not ok: return o
        o.append(fit(Image.fromarray(i[...,::-1])))
J=[]; 
for j in json.load(open('refine.json')):
    for f in sorted(glob.glob(j['src'])):
        for s in j['s']:
            for a in j.get('at',[0]): J.append(dict(j,file=f,sig=s,a=a,out=os.path.basename(f)[:-4]+'-r%02d'%round(s*100)+('-a%d'%a if a else '')))
E=torch.load('text.pt.wan'); v=AutoencoderKLWan.from_pretrained('cfg/vae',torch_dtype=VT).to(D); v.enable_tiling(); m_,s_=A(v.config.latents_mean),A(v.config.latents_std); C={}
for j in J:
    if (j['file'],j['a']) in C: continue
    f=read(j['file']); f=f[max(0,min(j['a'],len(f)-81)):]; n=min(81,(len(f)-1)//4*4+1); x=torch.from_numpy(np.stack(f[:n])).permute(3,0,1,2)[None].float()/127.5-1; q=(n-1)//4+1
    c=torch.zeros_like(x); c[:,:,0]=torch.from_numpy(fit(Image.open(j['img']).convert('RGB'))).permute(2,0,1)[None].float()/127.5-1 if j.get('still',True) else x[:,:,0]
    with torch.no_grad(): z,k=[((v.encode(a.to(D,VT)).latent_dist.mode().float().cpu()-m_)/s_) for a in (x,c)]
    msk=torch.zeros(1,4,q,H//8,W//8); msk[:,:,0]=1; C[(j['file'],j['a'])]=(z,torch.cat([msk,k],1)); log(j['file'],n)
v.cpu(); torch.cuda.empty_cache()
m=WanTransformer3DModel.from_single_file('lo.gguf',quantization_config=GGUFQuantizationConfig(compute_dtype=DT),torch_dtype=DT,config='cfg',subfolder='transformer').to(D).eval(); L=[]
for j in J:
    z,c=C[(j['file'],j['a'])]; g=torch.Generator().manual_seed(7); s=j['sig']; x=(1-s)*z+s*torch.randn(z.shape,generator=g); st=[s,s*.5,0]
    for a,b in zip(st,st[1:]):
        with torch.no_grad(): u=m(hidden_states=torch.cat([x,c],1).to(D,DT),timestep=torch.tensor([a*1000],device=D),encoder_hidden_states=E[j['name']].to(D,DT),return_dict=False)[0].float().cpu()
        x=x+(b-a)*u
    L.append(x); log(j['out'],'done')
del m; gc.collect(); torch.cuda.empty_cache(); v.to(D)
for j,l in zip(J,L):
    with torch.no_grad(): x=v.decode((l*s_+m_).to(D,VT),return_dict=False)[0][0].float().cpu()
    x=((x.clamp(-1,1)+1)*127.5).round().byte().permute(1,2,3,0).numpy()
    p=subprocess.Popen(f"ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r 25 -i - -i {j['file']} -map 0:v -map 1:a -shortest -vf scale=out_range=tv:out_color_matrix=bt709,format=yuv444p -c:v libx264 -crf 10 -c:a copy out/{j['out']}.mp4".split(),stdin=subprocess.PIPE); p.communicate(x.tobytes()); log(j['out'],x.shape)
