import bpy,json,math,os,sys,random,numpy as np
from mathutils import Vector,Matrix
U0,VF=-1.42,11.55; H=2.70; K=dict(end=6.34,panel=4.38,pillar=2.53,top=.92,up0=1.50); random.seed(4)
def P(x,d,y): return (x,-d,y)            # plan metres -> Blender
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; col=S.collection
def lin(h): h=h.lstrip('#'); return tuple((lambda v:v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
IM={}
def img(p,cs='sRGB'):
    if (p,cs) not in IM:
        i=bpy.data.images.load(os.path.abspath(p),check_existing=False); i.colorspace_settings.name=cs; IM[(p,cs)]=i
    return IM[(p,cs)]
class N: # tiny node helper
    def __init__(s,name): s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear(); s.o=s.n('ShaderNodeOutputMaterial')
    def n(s,k,ins={},**a):
        x=s.t.nodes.new(k)
        for q,v in a.items(): setattr(x,q,v)
        for q,v in ins.items(): s.set(x,q,v)
        return x
    def set(s,x,q,v):
        i=x.inputs[q]
        if hasattr(v,'node'): s.t.links.new(v,i)
        elif hasattr(v,'outputs'): s.t.links.new(v.outputs[0],i)
        else: i.default_value=v
    def out(s,x): s.t.links.new(x.outputs[0],s.o.inputs[0]); return s.m
    def math(s,op,a,b=0.,c=0.,clamp=False):
        x=s.n('ShaderNodeMath',operation=op,use_clamp=clamp)
        for i,v in enumerate((a,b,c)): s.set(x,i,v)
        return x.outputs[0]
    def ramp(s,f,a,b,A,B): # value map
        x=s.n('ShaderNodeMapRange',{'Value':f,'From Min':a,'From Max':b,'To Min':A,'To Max':B}); return x.outputs[0]
    def noise(s,v,scale,detail=4,rough=.55,dist=0): return s.n('ShaderNodeTexNoise',{'Vector':v,'Scale':scale,'Detail':detail,'Roughness':rough,'Distortion':dist}).outputs[0]
    def uv(s,scale=1.,rot=0,off=(0,0,0)): c=s.n('ShaderNodeUVMap'); m=s.n('ShaderNodeMapping',{'Vector':c,'Scale':(scale,scale,scale),'Rotation':(0,0,rot),'Location':off}); return m.outputs[0]
    def pos(s): return s.n('ShaderNodeNewGeometry').outputs['Position']
    def bevel(s,r=.0012,nrm=None):
        b=s.n('ShaderNodeBevel',{'Radius':r},samples=6)
        if nrm is not None: s.set(b,'Normal',nrm)
        return b.outputs[0]
    def bump(s,h,st,dist=.001,nrm=None):
        b=s.n('ShaderNodeBump',{'Height':h,'Strength':st,'Distance':dist})
        if nrm is not None: s.set(b,'Normal',nrm)
        return b.outputs[0]
def bsdf(q,c,r,nrm=None,**k):
    b=q.n('ShaderNodeBsdfPrincipled'); q.set(b,'Base Color',c); q.set(b,'Roughness',r)
    if nrm is not None: q.set(b,'Normal',nrm)
    for a,v in k.items(): q.set(b,a.replace('_',' '),v)
    return b
def smudge(q,p,r,amt=.05): return q.math('ADD',r,q.ramp(q.noise(p,5,5,.6),.3,.7,-amt,amt))
def paint(name,c,r=.4,bev=.0015,peel=.05,**k):
    q=N(name); p=q.pos(); nr=q.bump(q.noise(p,260,2),peel,.0004,q.bevel(bev) if bev else None); return q.out(bsdf(q,lin(c),smudge(q,p,r),nr,**k))
def scan(name,t,T,tintc=None,sat=0.,val=1.,rs=1.,ns=1.,rot=0,bev=0,sheen=0,mixc=.85,contrast=1.,uvw=None,**k): # scanned set; T = metres per repeat
    q=N(name); v=q.uv(1/T,rot) if uvw is None else uvw(q,T); d=q.n('ShaderNodeTexImage',{'Vector':v},image=img(f'ph/{t}_d.jpg')); c=d.outputs[0]
    if tintc:
        g=q.n('ShaderNodeRGBToBW',{'Color':c}).outputs[0]; a=np.empty(img(f'ph/{t}_d.jpg').size[0]*img(f'ph/{t}_d.jpg').size[1]*4,np.float32); img(f'ph/{t}_d.jpg').pixels.foreach_get(a); a=a.reshape(-1,4)[::97,:3]; a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); m=float(np.mean(a@np.array([.2126,.7152,.0722]))) ; g=q.math('DIVIDE',g,max(m,.01)); g=q.math('POWER',g,contrast)
        L=lin(tintc); c=q.n('ShaderNodeCombineColor',{0:q.math('MULTIPLY',g,L[0]),1:q.math('MULTIPLY',g,L[1]),2:q.math('MULTIPLY',g,L[2])}).outputs[0]
    else: c=q.n('ShaderNodeHueSaturation',{'Color':c,'Saturation':1+sat,'Value':val}).outputs[0]
    r=q.n('ShaderNodeTexImage',{'Vector':v},image=img(f'ph/{t}_r.jpg','Non-Color')).outputs[0] if os.path.exists(f'ph/{t}_r.jpg') else .6; r=q.math('MULTIPLY',r,rs) if rs!=1 else r
    nm=q.n('ShaderNodeNormalMap',{'Color':q.n('ShaderNodeTexImage',{'Vector':v},image=img(f'ph/{t}_n.jpg','Non-Color')).outputs[0],'Strength':ns}).outputs[0]
    if bev: nm=q.n('ShaderNodeVectorMath',{0:q.n('ShaderNodeVectorMath',{0:nm,1:q.bevel(bev)},operation='ADD').outputs[0]},operation='NORMALIZE').outputs[0]
    b=bsdf(q,c,r,nm,**k)
    if sheen: b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Sheen Roughness'].default_value=.5
    return q.out(b)
def steel(name,c,r=.24,axis='h',an=.75,bev=.0015,streak=.03):
    q=N(name); p=q.pos(); s=(6,6,900) if axis=='h' else (900,900,6); v=q.n('ShaderNodeMapping',{'Vector':p,'Scale':s}).outputs[0]; f=q.noise(v,1.,3,.6); big=q.noise(p,1.7,3)
    rr=q.math('ADD',q.ramp(f,.25,.75,r-streak,r+streak),q.ramp(big,.3,.7,-.035,.035)); nr=q.bump(f,.028,.0002,q.bevel(bev)); t=q.n('ShaderNodeTangent',direction_type='RADIAL',axis='Z').outputs[0]
    b=bsdf(q,lin(c),rr,nr,Metallic=1.); b.inputs['Anisotropic'].default_value=an; b.inputs['Anisotropic Rotation'].default_value=0. if axis=='h' else .25; q.set(b,'Tangent',t); return q.out(b)
def arch_glass(name,tint=(1,1,1,1),r=0.,f=1.):
    q=N(name); lp=q.n('ShaderNodeLightPath'); bf=q.n('ShaderNodeNewGeometry').outputs['Backfacing']; fr=q.n('ShaderNodeFresnel',{'IOR':q.ramp(bf,0,1,1.5,1/1.5)}).outputs[0]; g=q.n('ShaderNodeBsdfGlossy' if hasattr(bpy.types,'ShaderNodeBsdfGlossy') else 'ShaderNodeBsdfAnisotropic',{'Roughness':r}); t=q.n('ShaderNodeBsdfTransparent',{'Color':tint}); sh=q.math('MAXIMUM',lp.outputs['Is Shadow Ray'],lp.outputs['Is Diffuse Ray']); fac=q.math('MULTIPLY',q.math('MULTIPLY',fr,f),q.math('SUBTRACT',1.,sh)); m=q.n('ShaderNodeMixShader',{0:fac}); q.t.links.new(t.outputs[0],m.inputs[1]); q.t.links.new(g.outputs[0],m.inputs[2]); return q.out(m)
def emit(name,c,s):
    q=N(name); m=q.out(q.n('ShaderNodeEmission',{'Color':lin(c),'Strength':s})); m.cycles.emission_sampling='NONE'; return m
def cloth_trans(name,t,T,c,tr=.35):
    q=N(name); v=q.uv(1/T); L=lin(c); nm=q.n('ShaderNodeNormalMap',{'Color':q.n('ShaderNodeTexImage',{'Vector':v},image=img(f'ph/{t}_n.jpg','Non-Color')).outputs[0],'Strength':.8}).outputs[0]; a=bsdf(q,L,.9,nm); b=q.n('ShaderNodeBsdfTranslucent',{'Color':L}); m=q.n('ShaderNodeMixShader',{0:tr}); q.t.links.new(a.outputs[0],m.inputs[1]); q.t.links.new(b.outputs[0],m.inputs[2]); return q.out(m)
def objuv(q,T): # world box mapping without the exported uv
    return q.n('ShaderNodeMapping',{'Vector':q.pos(),'Scale':(1/T,1/T,1/T)}).outputs[0]
STEELW='#a79e93'; HOOD='#8f8478'
def stone_tile(name,c,r,T,var=.05,bev=.0012,rs=.3):
    q=N(name); o=q.n('ShaderNodeObjectInfo'); at=q.n('ShaderNodeAttribute',attribute_name='rnd').outputs['Fac'] if 0 else q.n('ShaderNodeAttribute',attribute_name='rnd').outputs[2]; v=q.n('ShaderNodeMapping',{'Vector':q.pos(),'Scale':(1/T,1/T,1/T)}).outputs[0]; v=q.n('ShaderNodeVectorMath',{0:v,1:q.n('ShaderNodeCombineXYZ',{0:q.math('MULTIPLY',at,7.3),1:q.math('MULTIPLY',at,3.9)}).outputs[0]},operation='ADD').outputs[0]
    d=q.n('ShaderNodeRGBToBW',{'Color':q.n('ShaderNodeTexImage',{'Vector':v},image=img('ph/concrete_floor_02_d.jpg')).outputs[0]}).outputs[0]; cl=q.noise(v,2.2,8,.6,.4); g=q.math('ADD',q.ramp(cl,.28,.72,1-var*1.6,1+var*1.6),q.ramp(d,.05,.45,-var*.9,var*.9)); g=q.math('MULTIPLY',g,q.ramp(at,0,1,.965,1.035)); L=lin(c); col_=q.n('ShaderNodeCombineColor',{0:q.math('MULTIPLY',g,L[0]),1:q.math('MULTIPLY',g,L[1]),2:q.math('MULTIPLY',g,L[2])}).outputs[0]
    rr=q.math('ADD',q.ramp(cl,.3,.7,r-.05,r+.05),q.ramp(d,.05,.45,.05,-.05)); return q.out(bsdf(q,col_,rr,q.bump(q.noise(q.pos(),420,2),.05,.0003,q.bevel(bev))))
def glaze(name,c):
    q=N(name); p=q.pos(); at=q.n('ShaderNodeAttribute',attribute_name='rnd').outputs[2]; L=lin(c); g=q.ramp(at,0,1,.95,1.02); nr=q.bump(q.noise(p,9,2,.4),.10,.004,q.bevel(.0018)); return q.out(bsdf(q,q.n('ShaderNodeCombineColor',{0:q.math('MULTIPLY',g,L[0]),1:q.math('MULTIPLY',g,L[1]),2:q.math('MULTIPLY',g,L[2])}).outputs[0],q.ramp(q.noise(p,30,3),.3,.7,.09,.17),nr,Coat_Weight=.35,Coat_Roughness=.04))
def marble(name):
    q=N(name); v=q.uv(1/1.2); c=q.n('ShaderNodeTexImage',{'Vector':v},image=img('tex/marble.webp')).outputs[0]; h=q.n('ShaderNodeTexImage',{'Vector':v},image=img('tex/marbleh.webp','Non-Color')).outputs[0]; return q.out(bsdf(q,c,q.ramp(q.noise(q.pos(),6,4),.3,.7,.06,.13),q.bump(h,.35,.0015,q.bevel(.0015))))
def artm(name,i):
    q=N(name); return q.out(bsdf(q,q.n('ShaderNodeTexImage',{'Vector':q.uv()},image=img(f'tex/art{i}.png')).outputs[0],.75))
def make():
    W=dict(wall=scan('wall','white_stucco',.9,'#efece6',ns=.22,rs=1.,uvw=None),ceil=paint('ceil','#f4f2ee',.9,0,.12),white=paint('white','#eeece7',.35),door=paint('door','#e9e5dd',.38),kf=paint('kf','#bdafa0',.42,.0018,.06),ku=paint('ku','#bdafa0',.42,.0018,.06),ch=paint('ch','#6f675d',.6),inn=paint('inn','#ecebe6',.45),
      oak=scan('oak','oak_veneer_04',1.0,'#c8a479',rs=1.,contrast=1.4,bev=.0015),kt=scan('kt','oak_veneer_01',.95,'#ccae88',rs=1.05,ns=.7,bev=.0014,contrast=.8),
      ap=steel('ap','#b9b5b0'),hd=steel('hd','#8d8780',.27),steel=steel('steel','#c4c0ba',.18,'h',.3),km=steel('km','#b9b2a8',.17,'h',.2),alu=steel('alu','#b5b5b3',.35,'v',.3),brass=steel('brass','#b98f52',.22,'v',.2),
      frame=paint('frame','#2c2f32',.38,.001),dark=paint('dark','#1d1e20',.42,.001),gap=paint('gap','#0f0f0f',.8,0),black=paint('black','#070708',.035,.001,0,Coat_Weight=1.),screen=paint('screen','#060607',.03,.0008,0),
      kc=stone_tile('kc','#8d8983',.36,1.7,.075,.0025),stone=stone_tile('stone','#cfc8bc',.22,1.4,.05,.002),marble=marble('marble'),tilefloor=stone_tile('tilefloor','#b0aaa1',.25,1.9,.06,.0016),grout=paint('grout','#857f76',.95,0,.4),groutw=paint('groutw','#cfcac1',.95,0,.4),glaze=glaze('glaze','#eeebe4'),deck=stone_tile('deck','#a29d95',.7,1.2,.06,.002),
      sofa=scan('sofa','curly_teddy_natural',.42,'#cfc6b7',ns=1.1,sheen=.35,contrast=.7),sofa2=scan('sofa2','curly_teddy_natural',.42,'#d3cbbd',ns=1.1,sheen=.35,contrast=.7),rug=scan('rug','curly_teddy_natural',.62,'#d9cfbf',ns=1.6,sheen=.3,contrast=1.),
      cush=scan('cush','rough_linen',.30,'#a9683f',sheen=.2),cush2=scan('cush2','rough_linen',.30,'#ddd4c5',sheen=.2),cush3=scan('cush3','rough_linen',.30,'#6f8169',sheen=.2),arm=scan('arm','poly_wool_herringbone',.3,'#46636a',sheen=.2),throw=scan('throw','waffle_pique_cotton',.34,'#7e8d83',sheen=.2),linen=scan('linen','rough_linen',.34,'#f1eee8',sheen=.15,ns=.9),linen2=scan('linen2','rough_linen',.34,'#dcd3c5',sheen=.15,ns=.9),head=scan('head','poly_wool_herringbone',.34,'#a99b87',sheen=.2),towel=scan('towel','terry_cloth',.22,'#e6e1d6',sheen=.3),curt=cloth_trans('curt','rough_linen',.4,'#ece7dc'),
      porc=paint('porc','#f1f0ec',.06,.0015,.02,Coat_Weight=.4),pot=paint('pot','#c3b49c',.75,0,.5),pot2=paint('pot2','#4c4944',.7,0,.5),soil=paint('soil','#2b211a',1.,0,1.),cream=paint('cream','#e9e2d5',.28,.001,.1),clay=paint('clay','#a5583a',.4,.001,.2),book=paint('book','#ece6da',.8),lemon=paint('lemon','#e2ae2a',.4,0,.5),leaf=paint('leaf','#3f6a34',.45,0),olive=paint('olive','#74855f',.6,0),bark=paint('bark','#5d4a38',.9,0,.6),wool=paint('wool','#9b9484',1.),
      outer=paint('outer','#bdb6aa',.95,0,.7),slab=paint('slab','#dedad2',.9,0,.4),mirror=N('mirror'),glass=arch_glass('glass',(.965,.985,.975,1)),rail=arch_glass('rail',(.93,.97,.955,1)),pane=arch_glass('pane',(.97,.985,.98,1)),glassy=arch_glass('glassy',(.95,.98,.97,1),f=1.4),
      lamp=emit('lamp','#ffdcb0',14),linsh=None,art0=artm('art0',0),art1=artm('art1',1))
    W['throw2']=W['throw']; q=W['mirror']; W['mirror']=q.out(bsdf(q,(.93,.94,.94,1),.004,None,Metallic=1.)); q=N('linsh'); a=q.n('ShaderNodeBsdfDiffuse',{'Color':lin('#efe4d0')}); b=q.n('ShaderNodeBsdfTranslucent',{'Color':lin('#f3e6cf')}); m=q.n('ShaderNodeMixShader',{0:.55}); q.t.links.new(a.outputs[0],m.inputs[1]); q.t.links.new(b.outputs[0],m.inputs[2]); W['linsh']=q.out(m)
    return W
M=make()
def meshobj(name,co,no,uv,mat,rnd=None):
    n=len(co); me=bpy.data.meshes.new(name); me.vertices.add(n); me.vertices.foreach_set('co',co.astype(np.float32).ravel()); me.loops.add(n); me.loops.foreach_set('vertex_index',np.arange(n,dtype=np.int32)); me.polygons.add(n//3); me.polygons.foreach_set('loop_start',np.arange(0,n,3,dtype=np.int32))
    if uv is not None: l=me.uv_layers.new(name='UVMap'); l.uv.foreach_set('vector',uv.astype(np.float32).ravel())
    if rnd is not None: a=me.attributes.new('rnd','FLOAT','POINT'); a.data.foreach_set('value',rnd.astype(np.float32))
    me.update(); me.validate(clean_customdata=False)
    if no is not None: me.polygons.foreach_set('use_smooth',np.ones(n//3,bool)); me.normals_split_custom_set(no.astype(np.float32).tolist())
    o=bpy.data.objects.new(name,me); me.materials.append(mat); col.objects.link(o); return o
meta=json.load(open('meta.json')); Z=np.load('mesh.npz'); pos=Z['pos'].reshape(-1,3).copy(); nor=Z['nor'].reshape(-1,3)/127.; uv=Z['uv'].reshape(-1,2)
pos[:,0]-=U0; pos[:,2]+=VF; co=np.stack([pos[:,0],-pos[:,2],pos[:,1]],1); no=np.stack([nor[:,0],-nor[:,2],nor[:,1]],1)
SKIPTAG={'plant','niche','lemon','table'} if '--nomodels' not in sys.argv else set(); G={}; off=0; NOTABLE='--notable' in sys.argv
for q in meta:
    s=slice(off,off+q['n']); off+=q['n']
    if q['b'] in 'EO' or (q['tag'] in SKIPTAG): continue
    m=q['m']; c=co[s]
    if m=='bs': continue
    if m=='tile' : continue
    if NOTABLE and c[:,0].min()>1.35 and c[:,0].max()<3.45 and -c[:,1].max()>3.9 and -c[:,1].min()<4.95: continue
    u=uv[s]*(q['T'] or 1.)
    if q['b'] in 'BZ' and m in('wall','ceil','door','marble','white','outer','slab'): lo,hi=c.min(0),c.max(0); e_=.00012*(1+q['id']%6); c=(c-(lo+hi)/2)*(1+2*e_/np.maximum(hi-lo,.004))+(lo+hi)/2 # no two faces share a plane
    G.setdefault(m,[[],[],[]]); G[m][0].append(c); G[m][1].append(no[s]); G[m][2].append(u)
for m,(a,b,c) in G.items(): meshobj(m,np.concatenate(a),np.concatenate(b),np.concatenate(c),M[m])
for x0,x1,d0,d1,y0,y1,m in((3.05,4.25,6.42,6.46,-.02,2.4,'white'),(-.4,7.6,-.1,6.9,2.72,2.75,'ceil'),(4.075,4.135,6.31,6.42,2.02,2.13,'door')): # nothing behind the entrance door
    b=bpy.data.meshes.new('back'); v=[P(x,d,y) for x in(x0,x1) for d in(d0,d1) for y in(y0,y1)]; b.from_pydata(v,[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]); o=bpy.data.objects.new('back',b); b.materials.append(M[m]); col.objects.link(o)
# ---- real tiles
CUBE=np.array([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]])*.5; TRI=np.array([0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7])
def tiles(name,L,mat): # list of (centre, size, tilt)
    V=[];r=[]
    for c,s,t in L:
        v=CUBE*np.array(s)
        if t: v=v@np.array(Matrix.Rotation(t[0],3,'X')@Matrix.Rotation(t[1],3,'Y')@Matrix.Rotation(t[2],3,'Z'))
        V.append((v+np.array(c))[TRI]); r.append(np.full(36,random.random()))
    return meshobj(name,np.concatenate(V),None,None,mat,np.concatenate(r))
g=.0028; L=[]; T=.80
for i in range(-1,11):
    for j in range(-1,10):
        x,d=i*T+.33,j*T+.12; x0,x1,d0,d1=x+g/2,x+T-g/2,max(d+g/2,-.055),min(d+T-g/2,6.75)
        if d1-d0<.01: continue
        L.append((P((x0+x1)/2,(d0+d1)/2,-.0052+random.uniform(-.00015,.00015)),(x1-x0,d1-d0,.0104),(random.gauss(0,.00025),random.gauss(0,.00025),0)))
tiles('floor',L,M['tilefloor']); tiles('floorgrout',[(P(3.6,3.35,-.012),(9,6.8,.0204),None)],M['grout'])
L=[]; g=.0016; tw,th=.40,.145; j=lambda s=.0016:random.gauss(0,s)
for r in range(4):
    y=K['top']+.001+r*th; x=K['pillar']-.002
    while x>.012: x0=max(x-tw,.012); L.append((P((x+x0)/2,K['end']-.0065,y+th/2),(x-x0-g,.009,th-g),(j(),0,j()))); x-=tw
    d=K['end']-.012
    while d>K['panel']: d0=max(d-tw,K['panel']+.001); L.append((P(.0065,(d+d0)/2,y+th/2),(.009,d-d0-g,th-g),(0,j(),j()))); d-=tw
tiles('splash',L,M['glaze']); tiles('splashgrout',[(P(1.27,K['end']-.0045,1.21),(2.51,.009,.578),None),(P(.0045,5.36,1.21),(.009,1.95,.578),None)],M['groutw'])
# ---- scanned models
def model(n,x,d,y,h=None,rz=0,k=None,only=None,w=None):
    p=f'ph/{n}/m.gltf'
    if not os.path.exists(p): print('no model',n); return
    old=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.abspath(p)); new=[o for o in bpy.data.objects if o not in old]
    ms=[o for o in new if o.type=='MESH']
    if only is not None: ms.sort(key=lambda o:o.name); keep=[ms[i] for i in only if i<len(ms)]; [bpy.data.objects.remove(o) for o in ms if o not in keep]; ms=keep; new=[o for o in new if o.name in bpy.data.objects] if 0 else list(set(bpy.data.objects)-old)
    bpy.context.view_layer.update(); pts=np.array([list(o.matrix_world@Vector(c)) for o in ms for c in o.bound_box]); lo,hi=pts.min(0),pts.max(0); s=k or (h/(hi[2]-lo[2]) if h else (w/max(hi[0]-lo[0],hi[1]-lo[1]) if w else 1.)); c=((lo+hi)/2); X=Matrix.Translation(P(x,d,y))@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(s,4)@Matrix.Translation((-c[0],-c[1],-lo[2]))
    for o in new:
        if o.parent is None: o.matrix_world=X@o.matrix_world
    print(n,'size',(hi-lo).round(2),'scale',round(s,2),len(ms))
if not '--nomodels' in sys.argv:
    e=K['end']; n0=1.518
    model('ceramic_vase_01',.90,e-.17,n0,h=.19); model('ceramic_vase_04',.42,e-.17,n0,h=.13,rz=.8); model('potted_plant_04',.18,e-.17,n0,h=.15); model('ceramic_vase_02',.66,e-.18,n0,h=.09)
    if not NOTABLE:
        for a,b,r in((-.045,.02,.3),(.045,.03,1.9),(0,-.045,4)): model('lemon',2.44+a,4.33+b,.765,w=.082,rz=r)
    model('pachira_aquatica_01',3.62,2.92,.0,h=1.45,only=[0]) if 0 else model('potted_plant_02',3.60,2.92,0,h=.72)
    model('potted_plant_02',.10,-2.25,-.04,h=.75,rz=1.2); model('potted_plant_01',.62,-2.42,-.04,h=.5)
    model('ceramic_vase_02',1.80,2.38,.372,h=.17); model('decorative_book_set_01',1.74,1.92,.373,k=.6,only=[0,1,2]) if 0 else None
# ---- light
def area(x,d,y,sx,sy,w,k=3000,rot=(0,0,0),spread=math.pi,shape='RECTANGLE',nm='a'):
    l=bpy.data.lights.new(nm,'AREA'); l.shape=shape; l.size=sx; l.size_y=sy; l.energy=w; l.spread=spread; l.use_temperature=True; l.temperature=k; o=bpy.data.objects.new(nm,l); o.location=P(x,d,y); o.rotation_euler=rot; o.visible_camera=False; col.objects.link(o); return o
SP=[[1.3,1.1],[2.75,1.1],[1.3,2.75],[2.75,2.75],[3.45,4.2],[1.0,4.35],[3.45,5.6],[5.55,1.55],[5.0,4.12],[6.3,4.12],[5.55,5.0],[5.55,5.85]]; A=float(os.environ.get('LAMPS','.42')); SPT=float(os.environ.get('SPOT','.22'))
for x,d in SP: area(x,d,H-.012,.066,.066,(30 if d>4.7 and x>4 else 11)*SPT,4100,(0,0,0),math.radians(95),'DISK')
area(1.27,e-.075 if 0 else 6.34-.075,1.488,2.40,.010,9*A,3700); 
for x in(1.22,1.56): area(x,6.34-.17,2.326,.045,.045,1.5*A,4000,spread=math.radians(130),shape='DISK')
for d in(4.84,5.28): area(.45,d,1.588,.04,.04,2.5*A,3800,spread=math.radians(110),shape='DISK')
def pt(x,d,y,w,r=.03,k=2800): l=bpy.data.lights.new('p','POINT'); l.energy=w; l.shadow_soft_size=r; l.use_temperature=True; l.temperature=k; o=bpy.data.objects.new('p',l); o.location=P(x,d,y); o.visible_camera=False; col.objects.link(o)
if not NOTABLE: pt(2.40,4.40,1.90,9*A,.045,3300)
pt(.30,3.14,1.44,9*A,.04); pt(6.98,2.48,.77,3.5*A,.02)
for z in(1.10,2.0): area(6.60 if 0 else 6.558,5.15,z,.012,.62,3*A,4300,(0,math.radians(90),0))
bpy.data.materials['lamp']
# sun and city: a real late afternoon direction (az, alt) seen from this facade (looks to 290 deg)
az,alt=[float(v) for v in os.environ.get('SUN','268,27').split(',')]; a=math.radians(az-290); sd=Vector((math.sin(a)*math.cos(math.radians(alt)),math.cos(a)*math.cos(math.radians(alt)),math.sin(math.radians(alt))))
l=bpy.data.lights.new('sun','SUN'); l.energy=float(os.environ.get('SUNW','22')); l.angle=math.radians(.9); l.use_temperature=True; l.temperature=4700; o=bpy.data.objects.new('sun',l); o.rotation_euler=(-sd).to_track_quat('-Z','Y').to_euler(); col.objects.link(o)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; t=w.node_tree; t.nodes.clear(); ow=t.nodes.new('ShaderNodeOutputWorld'); bg=t.nodes.new('ShaderNodeBackground'); b2=t.nodes.new('ShaderNodeBackground'); mx=t.nodes.new('ShaderNodeMixShader'); lp=t.nodes.new('ShaderNodeLightPath'); im=t.nodes.new('ShaderNodeTexEnvironment'); im.image=img('city.jpg'); im.image.colorspace_settings.name='sRGB'; SK=float(os.environ.get('SKY','26')); hs=t.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=.45; hs.inputs['Value'].default_value=1.
t.links.new(im.outputs[0],bg.inputs[0]); t.links.new(im.outputs[0],hs.inputs['Color']); t.links.new(hs.outputs[0],b2.inputs[0]); bg.inputs[1].default_value=SK*float(os.environ.get('VIEW','.20')); b2.inputs[1].default_value=SK; t.links.new(lp.outputs['Is Diffuse Ray'],mx.inputs[0]); t.links.new(bg.outputs[0],mx.inputs[1]); t.links.new(b2.outputs[0],mx.inputs[2]); t.links.new(mx.outputs[0],ow.inputs[0])
for x0,x1,y0,y1 in((.27,3.82,0,2.36),(5.79,6.77,.95,2.05)): # daylight portals, light faces into the flat
    o=area((x0+x1)/2,-.30,(y0+y1)/2,x1-x0,y1-y0,1,rot=(math.radians(-90),0,0)); o.data.cycles.is_portal=True
# ---- render
S.render.engine='CYCLES'; C=S.cycles; C.use_denoising=True; C.denoiser='OPENIMAGEDENOISE'; C.denoising_input_passes='RGB_ALBEDO_NORMAL'; C.denoising_prefilter='ACCURATE'; C.max_bounces=12; C.diffuse_bounces=7; C.glossy_bounces=6; C.transmission_bounces=8; C.transparent_max_bounces=16; C.caustics_reflective=False; C.caustics_refractive=False; C.sample_clamp_indirect=6; C.blur_glossy=.5; C.use_adaptive_sampling=True; C.adaptive_threshold=float(os.environ.get('NT','.012')); C.use_light_tree=True; C.denoising_use_gpu=os.environ.get('DEV','CPU')!='CPU'; C.time_limit=float(os.environ.get('TL','0'))
if os.environ.get('DEV','CPU')!='CPU':
    pr=bpy.context.preferences.addons['cycles'].preferences
    for ty in('OPTIX','CUDA'):
        try: pr.compute_device_type=ty; pr.get_devices(); [setattr(d,'use',d.type==ty) for d in pr.devices]; ok=any(d.use for d in pr.devices)
        except Exception as x: ok=False; print(x)
        if ok: C.device='GPU'; print('device',ty,[d.name for d in pr.devices if d.use]); break
S.view_settings.use_white_balance=True; S.view_settings.white_balance_temperature=float(os.environ.get('WB','5400')); S.view_settings.white_balance_tint=float(os.environ.get('TINT','3')); S.view_settings.view_transform='AgX'; S.view_settings.look=os.environ.get('LOOK','AgX - Medium High Contrast'); S.render.image_settings.file_format='PNG'; S.render.use_persistent_data=True
cam=bpy.data.cameras.new('c'); co_=bpy.data.objects.new('c',cam); col.objects.link(co_); S.camera=co_; cam.clip_start=.03
def look(x,d,y,yaw,pitch): # yaw in degrees from the facade direction, clockwise
    a=math.radians(yaw); p=math.radians(pitch); f=Vector((math.sin(a)*math.cos(p),math.cos(a)*math.cos(p),math.sin(p))); co_.location=P(x,d,y); co_.rotation_euler=f.to_track_quat('-Z','Y').to_euler()
#      name        x    d    y    yaw pitch lens/None exposure
V={'photo':(3.62,3.42,1.45,-137,-3.5,21,.75),'photo2':(1.55,4.35,1.5,-150,-6,24,.75),'k1':(3.05,3.35,1.5,0,0,None,.45),'k2':(1.45,4.95,1.5,0,0,None,.7),'living':(2.55,2.75,1.5,0,0,None,0),'bed':(4.72,1.95,1.5,0,0,None,.35),'bath':(5.5,5.15,1.5,0,0,None,-.25),
   't_liv':(3.3,3.5,1.45,-32,-6,20,-.1),'t_bed':(4.6,2.3,1.5,65,-10,18,.3),'t_bath':(5.55,4.85,1.5,165,-10,16,-.25)}
E0=float(os.environ.get('EV','0'))
def go(name,w,h,sp,out):
    x,d,y,yaw,pi,lens,ev=V[name]; 
    if lens is None: cam.type='PANO'; cam.panorama_type='EQUIRECTANGULAR'; pi=0
    else: cam.type='PERSP'; cam.lens=lens; cam.sensor_width=36; cam.dof.use_dof=False
    look(x,d,y,yaw,pi); S.render.resolution_x=w; S.render.resolution_y=h; C.samples=sp; S.view_settings.exposure=E0+ev; S.render.filepath=os.path.abspath(out); bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    import time
    for j in os.environ['JOBS'].split():
        n,w,h,sp=j.split(','); t0=time.time()
        if t0>float(os.environ.get('LIM','1e12')): print('SKIP',n,flush=True); continue
        go(n,int(w),int(h),int(sp),f'out/{n}.png'); 
        if os.environ.get('WEBP'): # small enough to travel; the PNG stays on the machine
            from PIL import Image; Image.MAX_IMAGE_PIXELS=None; Image.open(f'out/{n}.png').convert('RGB').save(f'out/{n}.webp',quality=95,method=4); os.remove(f'out/{n}.png')
        print('RENDERED',n,round(time.time()-t0),'s',flush=True)
