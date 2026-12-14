"""Generate editable, metre-scale Pardubice street fittings in an isolated scene."""
import bpy, math, json, pathlib, sys
from math import sin,cos,pi
root=pathlib.Path(__file__).parent
dest=pathlib.Path(sys.argv[-1]).resolve()
assert not dest.exists() and dest.suffix=='.blend'
scene=bpy.data.scenes.new('Smetanovo • study')
bpy.context.window.scene=scene
scene.unit_settings.system='METRIC'
palette={'sand':0xc7a578,'lip':0xf1dfbc,'water':0x5b8584,'iron':0x343d3a,'gold':0xb98d4a,'green':0x466459,'wood':0xa67449,'milk':0xf6e2bf}
out={}
def loft(name,material,sections,n=32,offset=(0,0,0),scroll=False):
    pts=[];faces=[]
    for j,row in enumerate(sections):
        z,r,*p=row
        ry=p[0] if p else r
        for i in range(n):
            angle=2*pi*i/n
            x=r*cos(angle);y=ry*sin(angle)
            if scroll:x+=p[1]
            elif len(p)>1:y+=p[1]
            pts.append((x+offset[0],y+offset[1],z+offset[2]))
            if j:
                a=(j-1)*n+i;b=(j-1)*n+(i+1)%n
                faces.append((a,b,b+n,a+n))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(pts,[],faces);mesh.validate();mesh.update();mesh.calc_loop_triangles()
    ob=bpy.data.objects.new(name,mesh);scene.collection.objects.link(ob)
    ob.location.x=list(out.keys()).index(name)*9 if name in out else len(out)*9
    mat=bpy.data.materials.get(material) or bpy.data.materials.new(material)
    col=palette[material]
    mat.diffuse_color=tuple(((col>>i&255)/255)**2.2 for i in (16,8,0))+(1,)
    mesh.materials.append(mat)
    mesh.set_sharp_from_angle(angle=.64)
    for f in mesh.polygons:f.use_smooth=True
    # Export face corners split across bevels. Blender Z up to Three Y up.
    mesh.update()
    record=out.setdefault(name,[])
    for tri in mesh.loop_triangles:
        for i in tri.loops:
            x,y,z=mesh.vertices[mesh.loops[i].vertex_index].co
            nx,ny,nz=mesh.corner_normals[i].vector
            record.extend([round(t,5) for t in (x,z,-y,nx,nz,-ny)]+[col])
loft('cascade','lip',[(-.24,3.98),(.035,3.98),(.084,3.94),(.084,3.73),(.051,3.69),(-.08,3.69)],96)
loft('cascade','water',[(.042,3.72),(.042,3.14)],96)
for j in range(4):
    r=3.23-.43*j;y=.04+j*.175
    loft('cascade','sand',[(y-.024,r-.046),(y+.136,r-.046),(y+.149,r),(y+.171,r),(y+.18,r-.018),(y+.18,r-.48 if j<3 else .002)],96)
loft('cascade','gold',[(.745,.37),(.77,.37),(.781,.33),(.781,.002)],48)
loft('bollard','iron',[(-.04,.082),(.053,.081),(.074,.05),(.58,.038),(.59,.051),(.608,.051),(.616,.042),(.662,.056),(.69,.045),(.71,.002)],16)
loft('bollard','gold',[(.562,.04),(.58,.04)],16)
loft('lamp','iron',[(-.18,.19),(.17,.18),(.22,.15),(.85,.116),(.91,.132),(.99,.098),(1.15,.071),(4.62,.047),(4.67,.074),(4.76,.053),(4.85,.004)],16)
for s in [-1,1]:
    # Bell reflectors suspended from the scrolls.
    loft('lamp','iron',[(3.76,.257),(3.8,.26),(3.824,.218),(4.05,.11),(4.08,.067),(4.16,.038)],24,(s*.59,0,0))
    loft('lamp','milk',[(3.51,.005),(3.54,.088),(3.65,.147),(3.78,.169)],20,(s*.59,0,0))
    for i in range(10):
        a=i*pi/10;b=(i+1)*pi/10
        x1=s*(.295+.295*cos(a));x2=s*(.295+.295*cos(b))
        z1=4.14+.35*sin(a);z2=4.14+.35*sin(b)
        loft('lamp','iron',[(z1,.019,.019,x1),(z2,.019,.019,x2)],8,scroll=True)
# Bronze memorial, simplified portrait mass and a fluted stem.
loft('memorial','green',[(0,.34),(.13,.34),(.17,.207),(1.59,.189),(1.71,.224),(1.77,.16),(1.91,.121),(1.97,.181,.207,-.05),(2.09,.194,.244,-.06),(2.26,.205,.226,-.025),(2.39,.225,.238),(2.5,.161,.191),(2.54,.068), (2.546,.004)],24)
loft('memorial','gold',[(.58,.214),(.614,.216),(.645,.211)],24)
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
(root/'public/square.json').write_text(json.dumps(out,separators=(',',':')))
