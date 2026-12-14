"""Bake the full CC0 crown to orthographic volume slices with Cycles."""
import bpy, math, sys, pathlib
from mathutils import Vector
src=pathlib.Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
import json
out=pathlib.Path("public/trees")
out.mkdir(parents=True,exist_ok=True)
data=json.loads((src/'tree_small_02.gltf').read_text())
parts=data["meshes"][0]["primitives"]
# Separate solid bark for near-field parallax and actual self shadow.
def read(name,prims):
    data["meshes"][0]["primitives"]=prims
    path=src/(name+".gltf")
    path.write_text(json.dumps(data))
    bpy.ops.import_scene.gltf(filepath=str(path))
    return bpy.context.selected_objects[0]
stem=read("stem",parts[2:])
stem.name="Scanned stem"
bpy.context.view_layer.objects.active=stem
decimate=stem.modifiers.new("Runtime","DECIMATE")
decimate.ratio=.052
bpy.ops.object.modifier_apply(modifier=decimate.name)
mesh=stem.data
mesh.calc_loop_triangles()
coords=[]
for face in mesh.loop_triangles:
    for i in face.loops:
        v=mesh.vertices[mesh.loops[i].vertex_index]
        x,y,z=v.co
        a,b,c=v.normal
        coords.extend(round(f,5) for f in [x,z,-y,a,c,-b,*mesh.uv_layers.active.data[i].uv])
(out/'stem.json').write_text(json.dumps(coords,separators=(',',':')))
print('Stem triangles',len(coords)//24)
import shutil
for slot in ['diff','nor_gl']:
    shutil.copyfile(src/'textures'/('tree_small_02_'+slot+'_1k.jpg'),out/('stem-'+slot+'.jpg'))
stem.hide_render=True
crown=read("sprays",parts[:2])
crown.name="Layered canopy"

sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=8
sc.cycles.max_bounces=1
sc.cycles.use_denoising=False
sc.render.film_transparent=True
sc.render.resolution_percentage=100
sc.render.resolution_x=sc.render.resolution_y=640
sc.view_settings.view_transform='Standard'
sc.world=bpy.data.worlds.new("Sky")
sc.world.color=(.57,.62,.68)
bpy.ops.object.light_add(type='SUN',rotation=(.35,.35,-.3))
sun=bpy.context.object
sun.data.energy=2.1
sun.data.angle=.36
bpy.ops.object.camera_add()
cam=sc.camera=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=5.1
sc.render.image_settings.file_format='WEBP'
sc.render.image_settings.quality=93
sc.render.image_settings.color_mode='RGBA'
for i in range(2):
    view=Vector((0,-1,0) if not i else (1,0,0))
    center=Vector((0,-.58,2.38))
    cam.location=center+view*10
    cam.rotation_euler=(-view).to_track_quat('-Z','Y').to_euler()
    for j in range(5):
        if i and j==4:continue
        cam.data.clip_start=7.45+j*1.275 if j<4 else 6
        cam.data.clip_end=cam.data.clip_start+1.275 if j<4 else 14
        sc.render.filepath=str(out.resolve()/f'layer{i*4+j if j<4 else 8}.webp')
        bpy.ops.render.render(write_still=True)
