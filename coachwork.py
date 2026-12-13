"""Parametric coupe surfaces in game coordinates. Blender smooth mesh export."""
import bpy, math, json
from math import sin,cos,pi,sqrt
output={}
def loft(name,rings):
    mesh=bpy.data.meshes.new(name)
    n=len(rings[0])
    faces=[(q,q+n,q+n+1,q+1) for i in range(len(rings)-1) for q in range(i*n,i*n+n-1)]
    mesh.from_pydata([v for row in rings for v in row],[],faces)
    mesh.validate()
    mesh.calc_loop_triangles()
    output[name]=[[round(x,5) for v in mesh.vertices for x in v.co],[i for tri in mesh.loop_triangles for i in tri.vertices]]
stations=[(-2.294,.732,.399),(-2.22,.872,.443),(-2.045,.953,.512),(-1.78,.989,.594),(-1.34,1,.686),(-1.03,.984,.729),(-.86,.959,.738),(.38,.986,.786),(.94,1.012,.829),(1.32,1.025,.849),(1.84,1.008,.810),(2.09,.976,.77),(2.215,.955,.737),(2.28,.827,.704)]
def value(z,k):
    i=next((i for i in range(len(stations)-1) if z<=stations[i+1][0]),len(stations)-2)
    a,b,c,d=[stations[max(0,min(i+j,len(stations)-1))] for j in [-1,0,1,2]]
    u=(z-b[0])/(c[0]-b[0])
    return b[k]+(c[k]-b[k])*u*u*(3-2*u)+(c[0]-b[0])*u*(1-u)*((1-u)*(c[k]-a[k])/(c[0]-a[0])-u*(d[k]-b[k])/(d[0]-b[0]))
for end,start,stop in [('nose',-2.294,-.89),('tail',.397,2.28)]:
    rings=[]
    for i in range(121):
        z=start+(stop-start)*i/120
        w=value(z,1);y=value(z,2)
        d=abs(abs(z)-1.33)
        floor=.132 if d>.372 else .342+sqrt(max(0,.372**2-d*d))
        h=max(y-.025,.747-.32*d*d if d<.54 else y-.025,floor+.038)
        edge=[(.91,floor+.002),(.971,floor),(.988,floor+.011),(.999,.69*floor+.31*h),(1,h-.037),(.996,h-.019),(.982,h-.004),(.941,h+.009),(.881,h+.012),(.803,h+.008),(.707,y+.007),(.637,y+.004),(.624,y-.002),(.611,y+.002),(.51,y+.009),(.29,y+.017)]
        rings.append([(s*w*x,h1,z) for s in [-1,1] for x,h1 in (edge if s<0 else [(0,y+.021)]+edge[::-1])])
    loft(end,rings)
for name,a,b in [('roof',-.265,.57),('windshield',-1.11,-.266)]:
    rows=[]
    for j in range(26):
        t=j/25;z=a+(b-a)*t
        w=.66+.035*sin(pi*t) if name=='roof' else .848-.188*t
        y=1.136+.034*sin(t*pi) if name=='roof' else .754+.382*t+.026*sin(pi*t)
        rows.append([(w*i/20,y+.021*(1-(i/20)**2),z-.045*(1-(i/20)**2)) for i in range(-20,21)])
    loft(name,rows)
for s in [-1,1]:
    rows=[]
    for i in range(25):
        t=i/24
        rows.append([(s*(.925+.061*sin(t*2.15)+.018*sin(pi*u/8)),.139+(.591+.052*t)*u/8,-.893+1.285*t) for u in range(9)])
    loft('door'+str(s),rows)
with open('public/body.json','w') as f:json.dump(output,f,separators=(',',':'))
