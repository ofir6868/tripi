import soundfile as sf,numpy as np,parselmouth as pm
from parselmouth.praat import call
def load(f,a,b): x,r=sf.read(f'/tmp/v/w/{f}.wav'); return x[int(a*r):int(b*r)],r
def edit(x,r,pts=None,comp=1.0,base=None,tempo=1.0):
    """pts: new pitch (time, hz) replacing the curve from pts[0].time on; comp: narrows the range round base before that"""
    s=pm.Sound(x,r); m=call(s,'To Manipulation',.01,60,420); p=call(m,'Extract pitch tier'); n=call(p,'Get number of points'); L=[(call(p,'Get time from index',i+1),call(p,'Get value at index',i+1)) for i in range(n)]; call(p,'Remove points between',0,99); t0=pts[0][0] if pts else 99
    for t,v in L:
        if t<t0: call(p,'Add point',t,base*(v/base)**comp if base else v)
    for t,v in (pts or []): call(p,'Add point',t,v)
    call([p,m],'Replace pitch tier')
    if tempo!=1: d=call(m,'Extract duration tier'); call(d,'Remove points between',0,99); call(d,'Add point',.01,1/tempo); call([d,m],'Replace duration tier')
    return call(m,'Get resynthesis (overlap-add)').values[0]
def save(n,x,r): x=x/np.abs(x).max()*.8; k=int(.01*r); x[:k]*=np.linspace(0,1,k); x[-k:]*=np.linspace(1,0,k); sf.write(f'/tmp/a/op/{n}.wav',np.asarray(x,np.float32),r); print(n,'%.2f'%(len(x)/r))
x,r=load('dL',3.17,4.90); save('v1',x,r)
x,r=load('d25',3.28,5.72); save('v2',x,r)
save('v3',edit(x,r,[(1.98-.0,112),(2.06,150),(2.12,152),(2.20,112),(2.28,82),(2.40,70)],.62,130,1.14),r)
x2,r2=load('dad38',3.48,5.10); save('v4',edit(x2,r2,[(1.02,140),(1.10,150),(1.16,165),(1.22,150),(1.30,105),(1.36,85)],.62,170),r2)
save('v5',edit(x,r,None,.75,130,1.14),r); x3,r3=load('dad38',3.48,5.10); save('v0',x3,r3)
