"""every mp4 in in/ -> 1080x1920, Real-ESRGAN general x4v3 on the GPU mixed with Lanczos"""
import glob,subprocess,numpy as np,torch,torch.nn as nn,torch.nn.functional as F,time,os
class Net(nn.Module):
    def __init__(s,nf=64,nc=32):
        super().__init__(); s.body=nn.ModuleList([nn.Conv2d(3,nf,3,1,1),nn.PReLU(nf)])
        for _ in range(nc): s.body+=[nn.Conv2d(nf,nf,3,1,1),nn.PReLU(nf)]
        s.body.append(nn.Conv2d(nf,48,3,1,1)); s.up=nn.PixelShuffle(4)
    def forward(s,x):
        o=x
        for l in s.body: o=l(o)
        return s.up(o)+F.interpolate(x,scale_factor=4,mode='nearest')
n=Net().eval(); d=torch.load('v3.pth',map_location='cpu',weights_only=True); n.load_state_dict(d.get('params',d)); n=n.cuda().half(); os.makedirs('out/up',exist_ok=True); T=time.time()
for p in sorted(glob.glob('in/*.mp4')+glob.glob('out/*.mp4')):
    R=25 if p[:3]=='in/' else 16
    w,h=map(int,subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0',p],capture_output=True,text=True).stdout.strip().split(',')[:2])
    b=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-vf','scale=in_range=tv:out_range=pc:in_color_matrix=bt709,format=rgb24','-f','rawvideo','-'],capture_output=True).stdout; V=np.frombuffer(b,np.uint8).reshape(-1,h,w,3)
    q=subprocess.Popen(f"ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s 1080x1920 -r {R} -i - -vf scale=out_range=tv:out_color_matrix=bt709,format=yuv444p -colorspace bt709 -c:v libx264 -preset medium -crf 13 out/up/{os.path.basename(p)}".split(),stdin=subprocess.PIPE); s=max(1080/w,1920/h); H,W=round(h*s),round(w*s)
    for i in range(0,len(V),4):
        x=torch.from_numpy(V[i:i+4].copy()).cuda().permute(0,3,1,2).float()/255
        with torch.no_grad(): y=n(x.half()).float().clamp(0,1)
        r=lambda z:F.interpolate(z,size=(H,W),mode='bicubic',antialias=True); z=(r(y)*.75+r(x)*.25).clamp(0,1); a,c=(H-1920)//2,(W-1080)//2; q.stdin.write((z[:,:,a:a+1920,c:c+1080]*255).round().byte().permute(0,2,3,1).cpu().numpy().tobytes())
    q.stdin.close(); q.wait(); print(round(time.time()-T),p,len(V),flush=True)
