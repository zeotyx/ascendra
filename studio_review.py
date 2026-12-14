"""Non-destructive Cycles contact views, with +Y aft and +Z up."""
import bpy,pathlib
from mathutils import Vector
sc=bpy.context.scene
out=pathlib.Path('Evidence/Waterfront/studio').resolve()
out.mkdir(parents=True,exist_ok=True)
sc.render.engine='CYCLES'
sc.cycles.samples=12
sc.cycles.max_bounces=4
sc.cycles.use_denoising=False
sc.render.resolution_percentage=100
sc.render.resolution_x=720
sc.render.resolution_y=405
sc.render.image_settings.file_format='JPEG'
sc.render.image_settings.quality=95
sc.world.color=(.32,.34,.37)
bpy.ops.object.camera_add()
cam=sc.camera=bpy.context.object
def aim(obj,p,t):
    obj.location=p
    obj.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler()
def view(name,pos,target=(0,0,.57),lens=57,ortho=False):
    aim(cam,pos,target)
    cam.data.lens=lens
    cam.data.type='ORTHO' if ortho else 'PERSP'
    cam.data.clip_start=.025
    cam.data.ortho_scale=5.45
    sc.render.filepath=str(out/(name+'.jpg'))
    bpy.ops.render.render(write_still=True)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0))
floor=bpy.context.object
grey=bpy.data.materials.new('Matte neutral')
grey.diffuse_color=(.21,.23,.26,1)
floor.data.materials.append(grey)
def strip(loc,width,height,power):
    bpy.ops.object.light_add(type='AREA')
    lamp=bpy.context.object
    lamp.data.energy=power
    lamp.data.shape='RECTANGLE'
    lamp.data.size=width
    lamp.data.size_y=height
    aim(lamp,loc,(0,0,.6))
    return lamp
key=strip((-3,-3,5),6,3,830)
rim=strip((3,2,4),5,1.3,630)
fill=strip((-2,4,2),4,2,270)
view('three-quarter',(-4.4,-6.5,2.1))
view('front',(0,-7.2,1.09),lens=64)
view('rear',(0,7.2,1.1),lens=64)
view('side',(-8,0,.57),ortho=True)
view('cabin',(-.38,-.018,1.033),(-.18,-.82,.746),16)
sc.world.color=(.062,.062,.062)
for ob in [key,rim,fill]:
    ob.data.size_y=.18
    ob.data.energy=325
strip((-4,0,1.2),6,.072,115)
view('strips',(-5.4,5.9,2.45))
clay=bpy.data.materials.new('Clay')
clay.diffuse_color=(.59,.55,.49,1)
sc.view_layers[0].material_override=clay
sc.world.color=(.5,.5,.5)
key.data.size_y=3
view('clay',(-4,6.6,2.24))
