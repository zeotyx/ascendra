"""Constrained roofs with inward slopes following irregular eaves and courtyard rings."""
import json,shapely
from shapely.geometry import Polygon
for city in [0,4]:
 base='public/maps/'+str(city)
 out=[]
 for h,r,*holes in json.load(open(base+'.json'))['b']:
  p=Polygon(r,holes).buffer(0)
  if p.is_empty or p.area<10:
   out.append([]);continue
  inset=p.buffer(-min(4,p.area/p.length*.85),join_style=2,mitre_limit=2)
  tris=[]
  for part in [p.difference(inset),inset]:
   for tri in shapely.constrained_delaunay_triangles(part).geoms:
    for x,z in list(tri.exterior.coords)[:3]:
     tris.extend([round(x,2),round(z,2),round(min(4,p.boundary.distance(shapely.Point(x,z))),2)])
  out.append(tris)
 json.dump(out,open(base+'-roofs.json','w'),separators=(',',':'))
 print(city,len(out))
