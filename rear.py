"""Add original curved fascia to an isolated collection in the active Orbit Drive scene."""
import bpy,math,json,pathlib
def build_fascia(root):
 scene=bpy.context.scene
 assert scene.name=='Orbit Drive'
 assert not bpy.data.collections.get("OD · Road revision")
 group=bpy.data.collections.new("OD · Road revision")
 scene.collection.children.link(group)
 result={}
 for label,lo,hi,color,rough in [('bumper',0,.965,(1,.54,.002),.21),('surround',.465,.949,(.008,.009,.012),.3),('ruby',.592,.927,(.51,.01,.015),.15),('crystal',.494,.583,(.68,.64,.59),.15)]:
  pts=[];faces=[]
  for s in (-1,1):
   start=len(pts)
   for i in range(49):
    u=i/48;x=lo+(hi-lo)*u
    if label=='bumper':
     # shoulder return, lower lip and centre diffuser recess
     d=2.284-.17*(x/.965)**9
     floor=.153+.143*max(0,min(1,(.365-x)*12))+.03*u**6
     line=[(.716-.035*u**6,d-.048),(.705-.034*u**6,d-.009),(.68-.023*u**6,d),(.52,d+.002),(.498,d+.019),(.463,d+.024),(.35,d+.017),(floor+.036,d+.016),(floor,d-.012),(floor-.012,d-.085)]
    else:
     outer=label=='surround'
     d=(2.319 if outer else 2.337)-.079*(x/.95)**8
     y=.535+.024*(x-.5)
     top=.687-.028*(x/.95)**8
     if outer:y-=.017;top+=.015
     line=[(top,d-.019),(top-.008,d),(top-.02,d+.005),(y+.018,d+.004),(y,d),(y-.005,d-.018)]
    n=len(line)
    for k,(h,z) in enumerate(line):
     pts.append((s*x,z,h))
     if k and i:
      a=len(pts)-1
      face=(a-n-1,a-1,a,a-n)
      faces.append(face if s>0 else face[::-1])
  mesh=bpy.data.meshes.new('OD curved '+label);mesh.from_pydata(pts,[],faces);mesh.update()
  mesh.calc_loop_triangles()
  result[label]=[[round(c,6) for x,z,h in pts for c in (x,h,z)],[i for f in mesh.loop_triangles for i in reversed(f.vertices)]]
  ob=bpy.data.objects.new(mesh.name,mesh);group.objects.link(ob)
  mat=bpy.data.materials.new('OD '+label);mat.diffuse_color=(*color,1);mat.roughness=rough;mat.metallic=.23;mesh.materials.append(mat)
  for p in mesh.polygons:p.use_smooth=True
 (pathlib.Path(root)/'public'/'fascia.json').write_text(json.dumps(result,separators=(',',':')))
 print([(o.name,len(o.data.vertices)) for o in group.objects])
