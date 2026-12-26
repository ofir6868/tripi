import json,os,urllib.request,time
from concurrent.futures import ThreadPoolExecutor
R='ph/'; os.makedirs(R,exist_ok=True); RES=os.environ.get('TRES','2k')
TEX='oak_veneer_01 oak_veneer_04 curly_teddy_natural rough_linen waffle_pique_cotton poly_wool_herringbone terry_cloth white_stucco concrete_floor_02'.split()
MOD='potted_plant_01 potted_plant_02 potted_plant_04 ceramic_vase_01 ceramic_vase_02 ceramic_vase_04 lemon'.split()
def get(u,p=None):
    for n in range(5):
        try:
            d=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'interior-render/1.0'}),timeout=90).read()
            if p: os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'wb').write(d)
            return d
        except Exception as e: err=e; time.sleep(3)
    print('FAILED',u,err)
def tex(t):
    f=json.loads(get('https://api.polyhaven.com/files/'+t))
    for k,o in(('Diffuse','d'),('nor_gl','n'),('Rough','r')):
        if k in f and not os.path.exists(f'{R}{t}_{o}.jpg'): v=f[k].get(RES) or f[k]['2k']; get((v.get('jpg') or v.get('png'))['url'],f'{R}{t}_{o}.jpg')
def mod(m):
    v=json.loads(get('https://api.polyhaven.com/files/'+m))['gltf']; v=(v.get('2k') or v[sorted(v)[0]])['gltf']; b=f'{R}{m}/'
    if not os.path.exists(b+'m.gltf'):
        for k,x in v['include'].items(): get(x['url'],b+k)
        get(v['url'],b+'m.gltf')
with ThreadPoolExecutor(8) as e: list(e.map(tex,TEX)); list(e.map(mod,MOD))
print('assets',sum(os.path.getsize(os.path.join(a,f)) for a,_,c in os.walk(R) for f in c)//2**20,'MB')
