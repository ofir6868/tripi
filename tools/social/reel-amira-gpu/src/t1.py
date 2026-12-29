import sys; sys.path.insert(0,'/mnt/project-files/instagram/reels-amira/src')
import bpy, math, time
bpy.ops.wm.read_factory_settings(use_empty=True)
import pup; from pup import *
pup.C=bpy.context
sc=bpy.context.scene
t0=time.time()
p=Puppet('guy',3,skin='#d9905f',iris='#3d2716',torso='#2f6f73',bags='#c47f5a',nose=(.12,.12,.1),w=.55,hu=.55,hl=.33)
p.curls('#33211a',n=430)
p.hair_fuzz('#3a2a22',n=9000,L=.035,rad=.0028,part='lo',keep=lambda c:((c[:,2]<-.02)).astype(float)*(1+0*c[:,0])+1e-9)
m=Puppet('mom',4,skin='#e0a07a',iris='#3f5a35',torso='#a8485a',w=.52,d=.48,hu=.5,hl=.3,nose=(.085,.09,.075),browt=.018,brow='#7a5236',eyex=.17)
m.yarn('#c9a26a',L=.35,flip=.12,vol=1.1,n=60)
p.root.location=(-.62,0,0); m.root.location=(.62,.1,0)
g=p.hand('R','point',1.25); p.reach('R',(.30,-1.0,.25),(math.radians(5),0,0))
p.pose(talk=.7,yaw=8,gaze=(0,0),lid=.8,frown=.8); m.pose(talk=.1,yaw=-25,gaze=(-15,0),lid=.6,brow=.5)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); co.location=(0,-6,.6); co.rotation_euler=(math.radians(90),0,0); cam.lens=50; cam.sensor_fit='HORIZONTAL'; cam.sensor_width=22; sc.camera=co
def area(loc,rot,size,e,col):
    l=bpy.data.lights.new('l','AREA'); l.size=size; l.energy=e; l.color=col; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=[math.radians(v) for v in rot]
area((-2.5,-4,3.5),(50,0,-30),2,330,(1,.86,.7)); area((3,2,2.5),(-60,0,120),1.5,300,(.5,.7,1))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.1,.13,.2,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
plane('bg',14,14,mat('bg','#46606e'),None,(0,2.5,0))
sc.render.engine='CYCLES'; sc.cycles.samples=int(sys.argv[-1]); sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'; sc.cycles.max_bounces=5; sc.cycles_curves.shape='RIBBONS'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
sc.render.resolution_x,sc.render.resolution_y=540,960; sc.render.filepath='/tmp/a/t1.png'
print('build',time.time()-t0); t0=time.time(); bpy.ops.render.render(write_still=True); print('render',time.time()-t0)
