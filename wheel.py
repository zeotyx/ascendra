import bpy,json,math
from math import sin,cos,pi
out=[]
for profile in [[(.208,-.139),(.29,-.144),(.324,-.133),(.339,-.107),(.34,-.063),(.333,-.06),(.34,-.055),(.34,-.003),(.33,0),(.34,.004),(.34,.056),(.33,.06),(.34,.064),(.339,.108),(.325,.13),(.295,.144),(.272,.147),(.266,.144),(.231,.147),(.208,.14)],[(.202,.09),(.205,.143),(.21,.149),(.224,.148),(.227,.14),(.225,-.13),(.201,-.13)]]:
 n=len(profile)
 mesh=bpy.data.meshes.new('turned')
 mesh.from_pydata([(x,r*cos(i*pi/40),r*sin(i*pi/40)) for i in range(80) for r,x in profile],[],[(i*n+j,(i*n+j+n)%(80*n),(i*n+j+n+1)%(80*n),i*n+j+1) for i in range(80) for j in range(n-1)])
 mesh.calc_loop_triangles()
 out.append([[round(c,5) for v in mesh.vertices for c in v.co],[i for t in mesh.loop_triangles for i in t.vertices]])
with open('public/wheel.json','w') as f:json.dump(out,f)
