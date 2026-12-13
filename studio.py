"""Run in Blender after node transfer.mjs with root set to the project folder."""
import bpy, json, math, pathlib
root=pathlib.Path(globals().get('root',pathlib.Path(__file__).parent if '__file__' in globals() else '.'))
assert bpy.app.background and not bpy.data.filepath and not bpy.data.is_dirty
src=root.parent.parent/'work'/'vehicle-transfer.json'
data=json.loads(src.read_text())
assert len(data)==52 and all(a['tri'] for a in data)
assert not bpy.data.scenes.get("Orbit Drive")
assert not (root/'Orbit-Drive.blend').exists()
studio=bpy.data.scenes.new("Orbit Drive")
studio.unit_settings.system='METRIC'
studio.world=bpy.data.worlds.new("OD · Studio")
studio.world.color=(.15,.18,.24)
parts=bpy.data.collections.new("OD · Murcielago")
studio.collection.children.link(parts)
palette={}
def create(name,verts,faces,material):
    m=bpy.data.meshes.new(name)
    m.from_pydata(verts,[],faces)
    m.validate()
    m.update()
    o=bpy.data.objects.new(name,m)
    parts.objects.link(o)
    m.materials.append(material)
    return o
for i,a in enumerate(data):
    key=tuple(a['color'])+(a['metal'],a['rough'],a['alpha'],a['coat'])
    if key not in palette:
        label='Yellow lacquer' if a['coat'] and a['alpha']==1 else 'Glass' if a['alpha']<1 else 'Machined' if a['metal']>.6 else 'Trim'
        mat=bpy.data.materials.new('OD · '+label)
        palette[key]=mat
        mat.diffuse_color=(*a['color'],a['alpha'])
        mat.use_nodes=True
        bs=mat.node_tree.nodes.get('Principled BSDF')
        for k,v in [('Base Color',mat.diffuse_color),('Roughness',a['rough']),('Metallic',a['metal']),('Alpha',a['alpha']),('Coat Weight',a['coat'])]:
            bs.inputs[k].default_value=v
    mat=palette[key]
    o=create('OD %02d · '%i+mat.name.split('· ')[-1],a['points'],a['tri'],mat)
    for poly in o.data.polygons:poly.use_smooth=True
    o.data.set_sharp_from_angle(angle=math.radians(35))
# Rear centre opening in metres. Axis conversion from Y-up game to Z-up Blender.
verts=[];faces=[]
for j in range(-2,3):
    for i in range(-17,18):
        x=(i+.5*(j%2))*.0278
        if abs(x)>.472:continue
        z=.598+j*.02408
        offset=len(verts)
        for radius,depth in [(.01586,2.305),(.0139,2.305),(.0136,2.295)]:
            for n in range(6):
                a=(n+.5)*math.pi/3
                verts.append((x+radius*math.cos(a),depth,z+radius*math.sin(a)))
        for ring in range(2):
            for n in range(6):
                u=offset+ring*6+n;v=offset+ring*6+(n+1)%6
                faces.extend([(u,u+6,v),(v,u+6,v+6)])
mat=bpy.data.materials.new('OD · Graphite honeycomb')
mat.diffuse_color=(.07,.077,.081,1);mat.metallic=.7;mat.roughness=.28
grille=create('OD · Rear honeycomb',verts,faces,mat)
asset=[[round(c,6) for x,y,z in verts for c in (x,z,y)],[i for f in faces for i in reversed(f)]]
(root/'public'/'grille.json').write_text(json.dumps(asset,separators=(',',':')))
studio['source']='Orbit Drive / Three.js assembly'
studio['dimensions']='metres, +Z up, -Y forward'
bpy.context.window.scene=studio
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        v=area.spaces.active
        v.overlay.show_overlays=False
        v.shading.color_type='MATERIAL'
        v.shading.show_cavity=True
        v.region_3d.view_distance=6.9
        v.region_3d.view_location=(0,0,.68)
        from mathutils import Vector
        v.region_3d.view_rotation=Vector((-4,-7,2.7)).to_track_quat('Z','Y')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Orbit-Drive.blend'),compress=True)
print(studio.name,len(parts.objects),len(verts),len(faces),list(grille.dimensions))
