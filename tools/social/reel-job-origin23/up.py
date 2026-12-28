"""python3 up.py IN.mp4 OUTDIR PREFIX [every]  video -> 1080x1920 png, Real-ESRGAN general x4v3 (BSD-3) mixed with plain Lanczos"""
import sys, os, subprocess, numpy as np, torch, torch.nn as nn, torch.nn.functional as F, cv2, time
class Net(nn.Module):
    def __init__(s, nf=64, nc=32):
        super().__init__(); s.body = nn.ModuleList([nn.Conv2d(3, nf, 3, 1, 1), nn.PReLU(nf)])
        for _ in range(nc): s.body += [nn.Conv2d(nf, nf, 3, 1, 1), nn.PReLU(nf)]
        s.body.append(nn.Conv2d(nf, 48, 3, 1, 1)); s.up = nn.PixelShuffle(4)
    def forward(s, x):
        o = x
        for l in s.body: o = l(o)
        return s.up(o)+F.interpolate(x, scale_factor=4, mode='nearest')
BF='amx_bf16' in open('/proc/cpuinfo').read() or 'avx512_bf16' in open('/proc/cpuinfo').read(); torch.set_num_threads(4); n = Net().eval(); d = torch.load(os.path.dirname(os.path.abspath(__file__))+'/v3.pth', weights_only=True, map_location='cpu'); n.load_state_dict(d.get('params', d)); n = n.to(memory_format=torch.channels_last).cuda()
def fr(p):
    w, h = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip().split(',')[:2])
    b = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-vf', 'scale=in_range=tv:out_range=pc:in_color_matrix=bt709,format=rgb24', '-f', 'rawvideo', '-'], capture_output=True).stdout; return np.frombuffer(b, np.uint8).reshape(-1, h, w, 3)
def fit(im, W=1080, H=1920):
    h, w = im.shape[:2]; s = max(W/w, H/h); im = cv2.resize(im, (round(w*s), round(h*s)), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_LANCZOS4); y, x = (im.shape[0]-H)//2, (im.shape[1]-W)//2; return im[y:y+H, x:x+W]
def up(f, mix=.75):
    x = torch.from_numpy(f.copy()).permute(2, 0, 1)[None].float().div(255).cuda().to(memory_format=torch.channels_last)
    with torch.no_grad(), torch.autocast('cuda', torch.float16): y = n(x)
    y = y.float().cpu().clamp(0, 1)[0].permute(1, 2, 0).numpy(); return np.clip(fit(y)*mix+fit(f.astype(np.float32)/255)*(1-mix), 0, 1)
if __name__ == '__main__':
    V = fr(sys.argv[1]); os.makedirs(sys.argv[2], exist_ok=True); st = int(sys.argv[4]) if len(sys.argv) > 4 else 1; t = time.time()
    for i in range(0, len(V), st): cv2.imwrite(f'{sys.argv[2]}/{sys.argv[3]}_{i:03d}.png', (up(V[i])*255+.5).astype(np.uint8)[..., ::-1])
    print(len(V), 'frames', round(time.time()-t, 1), 's')
