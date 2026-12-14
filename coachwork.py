"""Orbit Drive surfacing master. Blender background Python, metres, wheels at +/-1.33."""
import bpy, json, math
from math import sin,cos,pi,sqrt
out={}
def patch(name,rows,flip=False):
    n=len(rows[0]); assert all(len(r)==n for r in rows)
    faces=[(q,q+1,q+n+1,q+n) for i in range(len(rows)-1) for q in range(i*n,i*n+n-1)]
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([v for row in rows for v in row],[],[f[::-1] if flip else f for f in faces])
    mesh.validate()
    mesh.calc_loop_triangles()
    a,b=out.setdefault(name,[[],[]]); start=len(a)//3
    a.extend(round(x,6) for p in mesh.vertices for x in p.co)
    b.extend(start+i for f in mesh.loop_triangles if f.area>1e-10 for i in f.vertices)
def grid(name,n,m,fn,flip=False):
    patch(name,[[fn(i/n,j/m) for j in range(m+1)] for i in range(n+1)],flip)
def lerp(a,b,t):return a+(b-a)*t
def smooth(t):
    t=min(1,max(0,t));return t*t*(3-2*t)
# Centre and shoulder rails derived from the supplied early coupe. End returns
# are parameterized in depth, independently of width, to retain a broad nose.
stations=[(-2.294,.945,.442,.455),(-2.13,.955,.49,.536),(-1.95,.977,.544,.623),(-1.72,.996,.611,.705),(-1.41,1.008,.678,.755),(-1.15,.991,.73,.756),(-.894,.963,.763,.749),(-.45,.962,.775,.758),(.08,.98,.78,.785),(.397,.994,.788,.806),(.76,1.007,.815,.845),(1.21,1.03,.857,.87),(1.52,1.024,.854,.859),(1.83,1.009,.832,.835),(2.06,.991,.784,.814),(2.24,.975,.76,.785),(2.28,.97,.748,.764)]
def spline(t,k):
    i=next((i for i in range(len(stations)-1) if t<=stations[i+1][0]),len(stations)-2)
    a,b,c,d=[stations[max(0,min(i+j,len(stations)-1))] for j in [-1,0,1,2]]
    u=(t-b[0])/(c[0]-b[0])
    return b[k]+(c[k]-b[k])*smooth(u)+(c[0]-b[0])*u*(1-u)*((1-u)*(c[k]-a[k])/(c[0]-a[0])-u*(d[k]-b[k])/(d[0]-b[0]))
def depth(t,f):
    cap=.042*(1-sqrt(max(0,1-smooth((f-.91)/.09)**2)))
    return t+smooth((-t-1.82)/.474)*(.215*f**4+cap)-smooth((t-1.76)/.52)*(.186*f**5+cap)
def crown(t,f):
    c=spline(t,2);h=spline(t,3)
    # A rolled haunch, strongest over the rear axle, blending to the deck.
    hip=smooth((t-.43)/.74)*smooth((2.26-t)/.62)
    return .023*hip*sin(pi*smooth((f-.59)/.41))+.008*hip*smooth((f-.6)/.28)+c+(h-c)*smooth(f/.89)+.018*(1-f*f)-.029*smooth((f-.855)/.145) + .014*sin(pi*f)**2*smooth((-t-.88)/.83)
def skin(t,f,s):return (s*spline(t,1)*f,crown(t,f),depth(t,f))
def shoulder(t,s):
    x,y,z=skin(t,1,s)
    d=abs(abs(t)-1.33)
    bottom=.344+sqrt(max(0,.381**2-d*d)) if d<=.381 else .127
    # Roll the shoulder into a convex flank, fading into the circular arch return.
    blend=smooth((d-.381)/.16)*smooth((t+2.294)/.19)*smooth((2.28-t)/.19)
    profile=[(.915,0,-.038),(.994,0,-.045),(.997,.014,-.042),(.999,.051,-.028),
             (1,.23,-.014),(1,.42,-.01),(1.001,.53,-.006),(1.002,.59,.001),
             (1.002,.76,.009),(1.001,.9,.008),(1,.971,.004),(1,1,0)]
    rail=[]
    for scl,k,bulge in profile:
        h=lerp(bottom,y,k)
        # Compound tumblehome above the wheel and an undercut below the hips.
        roll=.014*smooth((t-.38)/.69)*smooth((2.19-t)/.55)*sin(k*pi)
        rail.append((x*(scl+blend*bulge+roll),h,z))
    return rail
def longitudinal(a,b):
    # More support at wheel tangencies. A paired vertical return runs down to the sill.
    ts=[lerp(a,b,i/68) for i in range(69)]
    for axle in [-1.33,1.33]:
        for i in range(49):
            t=axle+.381*cos(pi*i/48)
            if a<t<b:ts.append(t)
        for k in (-1,1):
            t=axle+k*.3813
            if a<t<b:ts.append(t)
    return sorted(set(ts))
F=[0,.12,.25,.38,.48,.56,.63,.69,.76,.8,.84,.875,.91,.925,.94,.952,.964,.976,.985,.993,.998,1]
for name,a,b in [('nose',-2.294,-.896),('tail',.4,2.28)]:
    rows=[]
    for t in longitudinal(a,b):
        left=shoulder(t,-1)[:-1];right=shoulder(t,1)[:-1]
        rows.append(left+[skin(t,f,-1) for f in F[:0:-1]]+[skin(t,f,1) for f in F]+right[::-1])
    patch(name,rows,True)
for s in (-1,1):
    rows=[]
    for i in range(39):
        t=lerp(-.89,.394,i/38);x,y,z=skin(t,1,s)
        rows.append([(x*f,h,z) for f,h in [(.917,.142),(.961,.142),(.975,.169),(.975,.246),(.978,.334),(.983,.375),(.993,.401),(1.016,.561),(1.014,y-.095),(1.007,y-.036),(1,y),( .979,y+.025),(.951,y+.032),(.925,y+.02)]])
    patch('door'+str(s),rows,s<0)
    # Returned wheel wells, following the full wheel arc rather than a floating bead.
    for axle in [-1.33,1.33]:
        # Return the vertical leg of each arch into the wheel housing.
        for side in (-1,1):
            t=axle+side*.381
            grid('wells',5,4,lambda u,v:(s*lerp(.682,spline(t,1)-.012,u),
                lerp(.134,.344,v),t+side*.002),s*side<0)
        ring=[]
        for i in range(83):
            a=pi*i/82;t=axle+.381*cos(a);w=spline(t,1)
            ring.append([(s*x,.344+r*sin(a),axle+r*cos(a)) for x,r in [(w*.998,.403),(w*1.004,.393),(w*1.007,.385),(w*1.006,.38),(w*.995,.375),(w-.039,.375)]])
        patch('lip',ring,s<0)
        grid('wells',64,2,lambda i,j:(s*lerp(spline(axle+.381*cos(pi*i),1)-.034,.65,j),.344+.379*sin(pi*i),axle+.379*cos(pi*i)),s<0)
    # Sculpted rocker and the rising rear edge of the side air scoop.
    patch('rocker',[[(s*x,y,t) for x,y in [(w-.068,.117),(w,.122),(w+.011,.132),(w+.014,.16),(w-.006,h),(w-.04,h+.012)]] for t,w,h in [(-.969,.978,.162),(-.923,.99,.185),(-.57,.989,.177),(.08,.999,.17),(.215,1,.181),(.55,1.011,.178),(.89,1.015,.169),(.966,1.001,.144)]],s<0)
    grid('duct',12,6,lambda u,v:(s*(1.015+.01*v),.16+.191*u,lerp(.29-.151*u,.689-.25*u,v)),s<0)
    grid('scoop',20,8,lambda u,v:(s*(1.016+.052*sin(v*pi*.86)+.01*u),.154+.205*u,lerp(.47-.23*u,.826-.385*u,v)+.014*sin(v*pi)),s<0)
    # A and C pillars are ruled surfaces with a rolled edge at the glass.
    grid('pillar',28,6,lambda u,v:(s*(lerp(.855,.644,u)+.054*v+.016*sin(pi*u)),.753+.384*u+.03*sin(pi*u)+.009*sin(v*pi),lerp(-1.109,-.265,u)+v*.057),s<0)
    def flank(t,v):
        x=lerp(.645,.931,t)+.025*sin(t*pi)
        y=lerp(1.148,.822,t)+.033*sin(t*pi)
        z=lerp(.522,1.78,t)
        return s*lerp(x,lerp(.951,.984,t),v),lerp(y,lerp(.797,.819,t),v)+.029*sin(v*pi)*(1-t),z-.113*v*(1-t)
    grid('buttress',27,14,flank,s<0)
    # Skin the fixed quarter window directly on the sloping buttress. The
    # former flat triangle sat inside the body and vanished in profile.
    def quarter(u,v,offset):
        x,y,z=flank(.015+.385*u,lerp(.095+.716*u,.929-.079*u,v))
        return x+s*offset,y+offset*.75,z
    grid('quarter',21,10,lambda u,v:quarter(u,v,.009),s<0)
    for edge in range(4):
        def trim(u,v):
            t,w=[(u,.038*v),(1-.018*v,u),(u,1-.043*v),(.018*v,u)][edge]
            return quarter(t,w,.012)
        grid('frame',21,2,trim,s<0)

    grid('sail',22,5,lambda t,v:(s*lerp(lerp(.62,.67,t),lerp(.645,.931,t),v),lerp(1.149,.822,t)+.032*sin(t*pi)+.008*sin(v*pi),lerp(.521,1.78,t)),s<0)
    grid('wingduct',15,4,lambda t,v:(s*(.981+.022*t),.799+.048*t+.012*v,lerp(.5,1.29,t)),s<0)
    grid('wing',22,8,lambda u,v:(s*lerp(.862+.016*u,.986+.029*u,v),.832+.06*u+.019*sin(v*pi)-.012*v,lerp(.57,1.29,u)-.077*v),s<0)
# Curved bonnet cutlines and flush lamp pockets, sampled from the skin itself.
for s in [-1,1]:
    def head(u,v,lift):
        t=lerp(-2.135,-1.656,u)
        f=lerp(.538+.058*u,.865+.057*u,v)
        x,y,z=skin(t,f,s)
        return x,y+lift,z
    grid('headbed',20,12,lambda u,v:head(u,v,.003),s<0)
    grid('headlens',20,12,lambda u,v:head(u,v,.019+.009*sin(u*pi)*sin(v*pi)),s<0)
    for center,shift in [(.294,.524),(.722,.607)]:
        def projector(a,r,h):
            return head(shift+r*.194*sin(2*pi*a),center+r*.217*cos(2*pi*a),h)
        for key,profile in [('eyelid',[(1,.005),(.93,.015),(.82,.017),(.75,.016)]),('optic',[(.751,.016),(.63,.021),(.42,.023),(.012,.024)]),('beam',[(.67,.022),(.596,.023)])]:
            patch(key,[[projector(i/32,r,h) for r,h in profile] for i in range(33)],s<0)
    grid('eyelid',10,1,lambda u,v:head(.143+v*.046,.15+u*.72,.012),s<0)
    grid('seam',32,1,lambda u,v:skin(lerp(-2.126,-1.096,u),.519+.108*u+.005*v,s),s<0)
# Closing nose and tail. The inward lips and dark inner walls are continuous
# around each mouth. Geometric rings are generated separately from the grille.
def face(s,f,h,end,carve=True):
    t=2.28 if end else -2.294
    r=spline(t,1)
    if end:
        d=depth(t,f)+.027*sin(pi*(h-.13)/.59)-.018*smooth((.235-h)/.107)
        if carve:
            v=(h-.513)/.204
            u=(f-.456+.048*v)/(.467+.019*v)
            d-=.045*smooth(u/.075)*smooth((1-u)/.075)*smooth(v/.17)*smooth((1-v)/.18)
        # Stamped registration pocket, plus a soft runout at each corner.
        d-=.045*smooth((.377-f)/.076)*smooth((h-.285)/.035)*smooth((.515-h)/.04)
    else:
        d=depth(t,f)+.038*sin(pi*(h-.127)/.315)
    return s*f*r,h,lerp(d,depth(t,f),smooth((f-.92)/.08))
# Skin all four sides of a true cutout. The edges of the fascia and
# the first bevel ring share the same parametric contour.
for end,lo,hi,bot,top in [(0,.519,.886,.176,.389),(1,.485,.922,.236,.51)]:
    t=2.28 if end else -2.294
    material='rear' if end else 'chin'
    def limits(v):
        return lo-(.042 if not end else .022)*v,hi-.019*v
    def floor(f):
        return .127+(.145*smooth((.33-f)/.12) if end else 0)
    for s in [-1,1]:
        flip=(s>0)==bool(end)
        def band(u,v,above):
            f=u
            return face(s,f,lerp(top,crown(t,f),v) if above else lerp(floor(f),bot,v),end)
        for above in [True,False]:
            grid(material,96,16,lambda u,v:band(u,v,above),flip)
        for outer in [False,True]:
            def cheek(u,v):
                l,r=limits(v)
                return face(s,lerp(r,1,u) if outer else l*u,lerp(bot,top,v),end)
            grid(material,24,18,cheek,flip)
        def return_point(u,v,q,inset):
            l,r=limits(v)
            f=lerp(l+q,r-q,u)
            x,h,z=face(s,f,lerp(bot+q,top-q,v),end)
            return x,h,z+(1 if end else -1)*inset
        for side in range(4):
            def flange(t,q,d):
                u,v=[(t,0),(1,t),(1-t,1),(0,1-t)][side]
                return return_point(u,v,q,d)
            for key,rail in [(material,[(0,0),(.004,.003),(.009,.001),(.013,-.009)]),
                             ('throat',[(.013,-.009),(.017,-.035),(.021,-.088)])]:
                patch(key,[[flange(i/28,q,d) for q,d in rail] for i in range(29)],flip)
        grid('inlet',20,8,lambda u,v:return_point(u,v,.021,-.088),flip)
        for j in range(10):
            grid('fins',12,3,lambda u,v:return_point((j+.42+.13*v)/10,u,.019,-.048-.022*v),flip)
        # Heat exchanger vanes behind the mouth, tilted to catch skylight.
        for j in range(8):
            grid('fins',18,3,lambda u,v:return_point(u,(j+.36+.29*v)/8,.018,-.033-.021*v),flip)
# Bridge the scuttle and deck behind the doors, leaving the full glass outline.
for s in [-1,1]:
    def jamb(u,v):
        z=lerp(-.898,.41,u)
        return s*(.815+.133*v),lerp(.15,.193,v),z
    grid('jamb',12,4,jamb)
    grid('frame',18,6,lambda u,v:(s*lerp(.938,.655,u),lerp(.735,1.147,u),lerp(-.894,-.258,u)-v*lerp(.185,.022,u)))
    grid('frame',22,4,lambda u,v:(s*lerp(.978,.665,u),lerp(.771,1.147,u),.395+.128*v-.011*u))
    # Panel below the windscreen, overlapping the dashboard only under the seal.
    grid('divider',15,4,lambda u,v:(s*(.87+.05*v),lerp(.215,.774,u),-.875-.064*v))
    # Side intake blade below the rear quarter window.
    grid('vent',18,5,lambda u,v:(s*(.998+.023*u),.805+.028*u+.031*v,.488+.744*u))
    # Front lower splitter follows the radiused nose.
    grid('aeroblade',48,6,lambda u,v:(s*u*.907,.125+.014*v,depth(-2.294,u*.96)-.025-.011*sin(pi*v)),s<0)
    grid('splitter',26,5,lambda u,v:(s*u*.907,.129+.037*v,depth(-2.294,u*.96)-.022-.016*sin(pi*v)),s<0)
grid('scuttle' ,12,28,lambda u,v:((2*v-1)*.92,.739+.015*sin(pi*v),-.921+.46*u))
grid('windshield',32,44,lambda u,v:((2*v-1)*lerp(.855,.644,u),.753+.384*u+.03*sin(pi*u)+.026*(1-(2*v-1)**2),lerp(-1.109,-.265,u)-.078*(1-(2*v-1)**2)))
grid('roof',30,42,lambda u,v:((2*v-1)*(.644+.024*sin(pi*u)),1.137+.029*sin(pi*u)+.026*(1-(2*v-1)**2)+.011*u,lerp(-.265,.529,u)-.078*(1-u)*(1-(2*v-1)**2)))
for s in [-1,1]:
    # continuous horizontal hood shut line
    grid('shut',16,1,lambda u,v:skin(-2.124+v*.006,u*.531,s),s<0)
for key in ('shut','seam'):
    a=out[key][0]
    for j in range(1,len(a),3):a[j]+=.002
# Three-piece lamp clusters follow the curved rear corners.
for s in [-1,1]:
    def lamp(u,v,d):
        f=lerp(.456-.048*v,.923-.029*v,u)
        h=lerp(.513+.006*u,.717-.01*u,v)
        x,h,z=face(s,f,h,1,False)
        return x,h,z+d+.005*sin(pi*v)+.002*sin(pi*u)
    # Rolled seal, stepped black surround and recessed multi-faceted light guides.
    for side in range(4):
        def bezel(t,q,d):
            u,v=[(t,0),(1,t),(1-t,1),(0,1-t)][side]
            return lamp(q+(1-2*q)*u,1.8*q+(1-3.6*q)*v,d)
        patch('lamptrim',[[bezel(i/32,q,d) for q,d in [(-.009,.003),(0,.008),(.014,.009),(.025,.003),(.062,-.017)]] for i in range(33)],s<0)
    grid('lamptrim',32,12,lambda u,v:lamp(.032+.936*u,.062+.876*v,-.011),s<0)
    for start,stop,key in [(.036,.215,'ruby'),(.225,.414,'crystal'),(.425,.681,'ruby'),(.693,.964,'ruby')]:
        def cell(u,v,d):
            return lamp(lerp(start,stop,u),.079+.842*v,d)
        grid(key,16,16,lambda u,v:cell(u,v,.001-.009*sin(pi*u)*sin(pi*v)+.001*cos(8*pi*u)),s<0)
        for i in range(12):
            grid('flute' if key=='ruby' else 'crystal',9,2,lambda u,v:cell(u,(i+.22+.19*v)/12,.002+.0015*sin(pi*v)),s<0)
        for i in range(8):
            grid('prism',2,8,lambda u,v:cell((i+.39+.075*u)/8,v,.0038+.0009*sin(pi*u)),s<0)
    grid('cover',36,15,lambda u,v:lamp(.014+.972*u,.026+.948*v,.008+.005*sin(pi*v)),s<0)
    # Radiused deck access seam and its return down the side of the engine lid.
    grid('seam',36,1,lambda u,v:skin(1.63+.59*u,.65-.086*u+.0045*v,s),s<0)
    grid('seam',22,1,lambda u,v:skin(2.22+.004*v,.568*u,s),s<0)
    # Quarter light, separate from the moving door.
    # Curved high-level deck louvres.
for i in range(6):
    def louvre(t,u):
        q=(i+u*1.13)/6.24
        x=(t*2-1)*(.606+.041*q)
        return x,1.141-.277*q+.024*sin(pi*q)+.038*u+.011*sin(t*pi),.55+1.072*q+.028*sin(t*pi)
    grid('louvre',22,4,louvre)
    # Fold the exposed trailing edge back towards the glazed engine bay.
    def folded(t,v):
        x,y,z=louvre(t,1)
        return x,y-.035*v,z+.003*sin(v*pi)-.007*v
    grid('vent',22,3,folded)
    grid('blade',32,3,lambda u,v:folded(u,v*.094))
    for side in [0,1]:
        grid('vent',7,3,lambda u,v:(lambda x,y,z:(x,y-.041*v,z))(*louvre(side,u)))
# Emergency and parking light cover at the trailing roof edge.
grid('stop',20,2,lambda i,j:((i-.5)*.49,1.132+.019*j,.548+.005*sin(pi*i)))
# Five deep-drawn round apertures in a forged alloy wheel face. Axis +X outboard.
for i in range(5):
    rows=[]
    for j in range(49):
        a=j*2*pi/48
        outer=(.211*cos((j-6)*pi/60),.211*sin((j-6)*pi/60))
        if j<=6 or j>=42:
            angle=(j if j<24 else j-48)*pi/30
            boundary=(.211*cos(angle),.211*sin(angle))
        elif j<=18 or j>=30:
            sign=1 if j<24 else -1
            r=lerp(.211,.045,((j if j<24 else 48-j)-6)/12)
            boundary=(r*cos(pi/5),sign*r*sin(pi/5))
        else:
            angle=(24-j)*pi/30
            boundary=(.045*cos(angle),.045*sin(angle))
        row=[]
        for r,dep,w in [(.054,.11,0),(.055,.137,0),(.056,.146,0),(.059,.151,0),(.063,.153,0),(.064,.154,.24),(.064,.153,.65),(.064,.151,1)]:
            y=lerp(.126+r*cos(a),boundary[0],w)
            z=lerp(r*sin(a),boundary[1],w)
            ang=2*pi*i/5
            row.append((dep-.011*w*(y/.211)**2,y*cos(ang)-z*sin(ang),y*sin(ang)+z*cos(ang)))
        rows.append(row)
    patch('forged',rows)

# Wrap the lower returns under both bumpers and soften the corner break.
# Apply to every matching skin, fin and lip, leaving the axle envelope fixed.
for key in ('chin','rear','nose','tail','throat','inlet','fins','splitter','aeroblade'):
    a=out[key][0]
    for i in range(0,len(a),3):
        x,y,z=a[i:i+3]
        end=smooth((abs(z)-1.765)/.32)
        outer=smooth((abs(x)-.46)/.51)
        under=smooth((.47-y)/.35)
        a[i]=x*(1-.052*end*under*outer)
        a[i+1]=y+.028*end*outer*smooth((.31-y)/.19)
        a[i+2]=z-math.copysign(end*outer*under*(.058 if z>0 else .029),z)
# Raised diagonal moulding bars on the outside sidewall.
for j in range(96):
    def knurl(u,v):
        a=(j+.21*u+.14*v)*pi/48
        r=.276+.019*v
        return (.147-.003*v+.0014*sin(pi*u),r*cos(a),r*sin(a))
    grid('knurl',2,1,knurl)
with open('public/body.json' ,'w') as f:json.dump(out,f,separators=(',',':'))
print('coachwork',len(out),sum(len(b)//3 for a,b in out.values()))
