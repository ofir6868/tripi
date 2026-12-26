import json,urllib.request
from texts import PLAIN,NIKUD
T={'n':'<|emotion:enthusiasm|>','d1':'<|emotion:amusement|>','d2':'<|prosody:expressive_high|>','d3':'<|emotion:surprise|>'}
for tag,src in (('plain',PLAIN),('nikud',NIKUD)):
    for k,t in src.items():
        for s in (1,2,3):
            b=dict(model='bosonai/higgs-tts-3-4b',input=T[k]+t,response_format='wav',seed=s,temperature=0.8,top_k=50)
            try:
                d=urllib.request.urlopen(urllib.request.Request('http://localhost:8095/v1/audio/speech',json.dumps(b).encode(),{'content-type':'application/json'}),timeout=180).read()
                open(f'out/hg-{tag}-{k}-{s}.wav','wb').write(d); print(tag,k,s,len(d),flush=True)
            except Exception as e:
                print(tag,k,s,repr(e)[:200], getattr(e,'read',lambda:b'')()[:300],flush=True)
                if 'refused' in repr(e): raise SystemExit
