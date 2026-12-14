"""Reproduce the live game hierarchy in a fresh, independent Blender scene."""
import bpy, json, pathlib, math
from mathutils import Vector
def assemble(root):
    root=pathlib.Path(root)
    data=json.loads((root/'.assembly/assembly.json').read_text())
    tag='OD · Road GT'
    assert 40<len(data)<200 and not bpy.data.scenes.get(tag)
    studio=bpy.data.scenes.new(tag)
    studio.unit_settings.system='METRIC'
    studio.world=bpy.data.worlds.new('OD · Preview')
    studio.world.color=(.19,.19,.19)
    collection=bpy.data.collections.new('OD · Editable road coupé')
    studio.collection.children.link(collection)
    nodes=[];palette={}
    for i,a in enumerate(data):
        geo=None
        label=a['label']
        if 'tri' in a:
            key=tuple(a['color'])+(a['metal'],a['rough'],a['alpha'],a['coat'])
            if key not in palette:
                paint=a['coat'] and a['alpha']==1
                name='Lacquer' if paint else 'Glazing' if a['alpha']<1 else 'Alloy' if a['metal']>.6 else 'Detail'
                mat=bpy.data.materials.new('Study '+name)
                palette[key]=mat
                mat.diffuse_color=(*a['color'],a['alpha'])
                mat.use_nodes=True
                bs=mat.node_tree.nodes.get('Principled BSDF')
                for k,v in [('Base Color',mat.diffuse_color),('Roughness',a['rough']),('Metallic',a['metal']),('Alpha',a['alpha']),('Coat Weight',a['coat']),('Coat Roughness',.078)]:
                    bs.inputs[k].default_value=v
            mat=palette[key]
            if label=='mount':label=mat.name
            geo=bpy.data.meshes.new(label)
            geo.from_pydata(a['points'],[],a['tri'])
            geo.validate();geo.update()
            geo.materials.append(mat)
            for poly in geo.polygons:poly.use_smooth=True
            geo.set_sharp_from_angle(angle=math.radians(33))
        ob=bpy.data.objects.new('ODC %02d '%i+label,geo)
        collection.objects.link(ob)
        if geo is None:ob.empty_display_size=.06
        pos=Vector(a['pos'])
        if a['parent']>=0:
            ob.parent=nodes[a['parent']]
            pos-=Vector(data[a['parent']]['pos'])
        ob.location=pos
        nodes.append(ob)
    studio['generator']='coachwork.py / car.ts / assembly.mjs'
    bpy.context.window.scene=studio
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.overlay.show_overlays=False
            v.shading.color_type='MATERIAL';v.shading.show_cavity=True
            v.region_3d.view_distance=6.9;v.region_3d.view_location=(0,0,.68)
            v.region_3d.view_rotation=Vector((-4,-7,2.7)).to_track_quat('Z','Y')
    print(studio.name,len(nodes),sum(len(o.data.polygons) for o in nodes if o.type=='MESH'))
if __name__=='__main__' and bpy.app.background:
    root=pathlib.Path(__file__).parent.resolve()
    assemble(root)
    import sys
    dest=pathlib.Path(sys.argv[-1]).resolve()
    assert dest.suffix=='.blend' and not dest.exists() and not dest.with_suffix('.glb').exists()
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
    # Blender 4.3 can export identity transforms for objects in the newly
    # created scene. Reopen our own saved master in this background process.
    bpy.ops.wm.open_mainfile(filepath=str(dest), load_ui=False, use_scripts=False)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=str(dest.with_suffix('.glb')),export_format='GLB',use_active_scene=True,export_animations=False)
