import inspect,torch,torchaudio
from texts import NIKUD
from chatterbox.mtl_tts import ChatterboxMultilingualTTS as C
sig=inspect.signature(C.from_pretrained); print(sig)
kw={'t3_model':'v3'} if 't3_model' in sig.parameters else {}
m=C.from_pretrained(device='cuda',**kw)
for k,t in NIKUD.items():
    for s in (1,2,3):
        torch.manual_seed(s); w=m.generate(t,language_id='he',exaggeration=0.6,cfg_weight=0.4)
        torchaudio.save(f'out/cb-{k}-{s}.wav',w.cpu(),m.sr); print(k,s,w.shape[-1]/m.sr,flush=True)
