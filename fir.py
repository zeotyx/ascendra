"""Bake two CC0 Alpine fir variants from their full meshes."""
import bpy, sys, pathlib,json
from mathutils import Vector
src=pathlib.Path(sys.argv[-1])
out=pathlib.Path('public/trees').resolve()
out.mkdir(parents=True,exist_ok=True)
for i,h in enumerate([19.2,14.4]):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    data=json.loads((src/'fir_tree_01.gltf').read_text())
    data["nodes"]=[{"mesh":0}]
    data["scenes"]=[{"nodes":[0]}]
    data["meshes"]=[data["meshes"][i]]
    path=src/'selected.gltf'
    path.write_text(json.dumps(data))
    bpy.ops.import_scene.gltf(filepath=str(path))
    sc=bpy.context.scene
    sc.render.engine='CYCLES'
    sc.cycles.samples=10
    sc.cycles.max_bounces=1
    sc.cycles.use_denoising=False
    sc.render.film_transparent=True
    sc.render.resolution_percentage=100
    sc.render.resolution_x=512
    sc.render.resolution_y=1024
    sc.view_settings.view_transform='Standard'
    sc.world=bpy.data.worlds.new("Sky")
    sc.world.color=(.73,.79,.87)
    bpy.ops.object.light_add(type='SUN',rotation=(.35,.35,-.3))
    sun=bpy.context.object
    sun.data.energy=2.2
    sun.data.angle=.36
    bpy.ops.object.camera_add()
    cam=sc.camera=bpy.context.object
    cam.data.type='ORTHO'
    cam.data.ortho_scale=h
    sc.render.image_settings.file_format='WEBP'
    sc.render.image_settings.quality=94
    sc.render.image_settings.color_mode='RGBA'
    for j in range(2):
        view=Vector((0,-1,0) if not j else (1,0,0))
        cam.location=Vector((0,0,h*.49))+view*20
        cam.rotation_euler=(-view).to_track_quat('-Z','Y').to_euler()
        sc.render.filepath=str(out/f'fir{i*2+j}.webp')
        bpy.ops.render.render(write_still=True)
