"""Build offline ODbL extracts from OpenFreeMap and separate Terrarium DEM grids."""
import math,requests,json,io,pathlib,concurrent.futures,collections
from shapely.geometry import shape,box,LineString,Point
from shapely.ops import unary_union,linemerge
import mapbox_vector_tile as m,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
cache=pathlib.Path('../../work/maps'); cache.mkdir(exist_ok=True)
root=pathlib.Path('public/maps'); root.mkdir(exist_ok=True)
def get(url):
 p=cache/url.replace('/','_')
 if not p.exists():
  for i in range(3):
   try:
    r=requests.get(url,timeout=45);r.raise_for_status();p.write_bytes(r.content);break
   except Exception:
    if i==2:raise
 return p.read_bytes()
def tilepos(lat,lon,z):
 return (lon+180)/360*2**z,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)*2**(z-1)
def build(id,lat,lon):
 x,y=tilepos(lat,lon,14); scale=40075016.686*math.cos(math.radians(lat))/16384
 bounds=box(-1680,-1680,1680,1680)
 jobs=[]
 for a in range(int(x-1680/scale),int(x+1680/scale)+1):
  for b in range(int(y-1680/scale),int(y+1680/scale)+1):
   jobs.append((a,b,f'https://tiles.openfreemap.org/planet/20261122_124456_pt/14/{a}/{b}.pbf'))
 X,Y=tilepos(lat,lon,12)
 for a in range(int(X)-1,int(X)+2):
  for b in range(int(Y)-1,int(Y)+2):
   jobs.append((a,b,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{a}/{b}.png'))
 with concurrent.futures.ThreadPoolExecutor(5) as pool:list(pool.map(get,[j[-1] for j in jobs]))
 dem=np.zeros((768,768)); groups=collections.defaultdict(list);names={};poi=[]
 for a,b,url in jobs:
  if url.endswith('png'):
   i=(a-int(X)+1)*256;j=(b-int(Y)+1)*256
   ar=np.asarray(Image.open(io.BytesIO(get(url))),float)
   dem[j:j+256,i:i+256]=ar[:,:,0]*256+ar[:,:,1]+ar[:,:,2]/256-32768
   continue
  tile=m.decode(get(url),default_options={'y_coord_down':True,'transformer':lambda u,v:((a+u/4096-x)*scale,(b+v/4096-y)*scale)})
  clip=box((a-x)*scale,(b-y)*scale,(a+1-x)*scale,(b+1-y)*scale).intersection(bounds)
  for layer in ['building','landcover','landuse','water','transportation','transportation_name','poi']:
   for f in tile.get(layer,{}).get('features',[]):
    p=f['properties']; c=p.get('class'); g=shape(f['geometry'])
    if layer=='poi':
     if c in ['bus','bus_stop','tram_stop'] and g.geom_type=='Point' and clip.contains(g):poi.append([round(g.x,1),round(g.y,1)])
     continue
    if layer=='transportation_name':
     if p.get('name') and g.geom_type.endswith('LineString'):names[p['name']]=round(g.distance(Point(0,0)))
     continue
    if layer=='transportation':
     if c=='transit' and p.get('subclass')=='tram' and g.geom_type.endswith('LineString'):
      key=('tram',)
     elif c not in ['minor','primary','secondary','tertiary','trunk','motorway','service','residential','living_street'] or p.get('brunnel')=='tunnel' or not g.geom_type.endswith('LineString'):continue
     else:key=('r',c,p.get('oneway',0))
    elif layer=='building':
     if p.get('render_min_height',0)>1:continue
     key=('b',int(p.get('render_height',0)))
    elif layer=='water': key=('w',)
    elif c in ['grass','wood','park','cemetery','forest','recreation_ground','meadow','garden']:key=('g',)
    else:continue
    if not g.is_valid:g=g.buffer(0)
    g=g.intersection(clip)
    if not g.is_empty: groups[key].append(g)
 def coords(r):return [[round(i,2),round(j,2)] for i,j in r.coords]
 out=dict(lat=lat,lon=lon,r=[],b=[],w=[],g=[],tram=[],poi=poi)
 def parts(g):return list(g.geoms) if hasattr(g,'geoms') else [g]
 for key,gs in groups.items():
  if key[0]=='tram':
   out['tram']=[coords(l) for g in gs for l in parts(g) if l.geom_type=='LineString' and l.length>2]
  elif key[0]=='r':
   _,c,one=key
   width=dict(motorway=11,trunk=11,primary=10,secondary=9,tertiary=8,service=4.8).get(c,6.6)
   if one:width=max(4.6,width*.68)
   lines=[l for g in gs for l in parts(g) if l.geom_type=='LineString']
   for l in parts(linemerge(lines)):
    if l.length>2:out['r'].append([round(width,2),one,coords(l.simplify(.18))])
  else:
   for g in parts(unary_union(gs).simplify(.32)):
    if g.geom_type=='Polygon' and g.area>17:
     out[key[0]].append([key[1] if len(key)>1 else 0,coords(g.exterior)[:-1],*[coords(r)[:-1] for r in g.interiors if r.length>17]])
 u=(X%1+1)*256-.5+np.arange(-90,91)*20/scale*64;v=u+(Y%1-X%1)*256
 h=map_coordinates(gaussian_filter(dem,1.8),np.meshgrid(v,u,indexing='ij'),order=1)
 (root/f'{id}.bin').write_bytes(np.round(h*10).astype('<i2').tobytes())
 (root/f'{id}.json').write_text(json.dumps(out,separators=(',',':')))
 print(id,{k:len(v) for k,v in out.items() if isinstance(v,list)},sorted(names.items(),key=lambda x:x[1])[:10],h.min(),h.max(),flush=True)
build(0,50.0755,14.4142)
build(4,50.037,15.779)
