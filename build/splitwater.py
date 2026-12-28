# geo.js writes the world's ocean as one shape, which the globe draws wrongly (a band across Brazil).
# Cut it into 20-degree tiles. Run after geo.js.
import json
from shapely.geometry import shape,box,mapping
b=json.load(open('../docs/basemap.json'))
if len(b['water']['features'])==1:
    w=shape(b['water']['features'][0]['geometry'])
    if not w.is_valid:w=w.buffer(0)
    rnd=lambda o:round(o,3) if isinstance(o,float) else [rnd(v) for v in o] if isinstance(o,(list,tuple)) else o
    feats=[]
    for x in range(-180,180,20):
        for y in range(-90,90,20):
            c=w.intersection(box(x,y,x+20,y+20))
            if c.is_empty:continue
            c=c.buffer(0)
            for g in (c.geoms if hasattr(c,'geoms') else [c]):
                if g.geom_type=='Polygon' and g.area>1e-6:
                    m=mapping(g);feats.append({"type":"Feature","properties":{},"geometry":{"type":"Polygon","coordinates":rnd(m['coordinates'])}})
    b['water']={"type":"FeatureCollection","features":feats}
    json.dump(b,open('../docs/basemap.json','w'),separators=(',',':'));print('water tiles',len(feats))
