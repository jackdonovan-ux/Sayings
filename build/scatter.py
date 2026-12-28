# each saying scatters the same number of points over towns in its own country, or near its named region,
# so a place grows brighter only with more sayings. Run after geo.js
import json,random,math
random.seed(11);K=16
T=json.load(open('sources/towns.json'))
C=json.load(open('sources/ne_50m_admin_0_countries.geojson'))['features']
n3={}
for f in C:
    p=f['properties'];a=p.get('ISO_A2_EH');n=p.get('ISO_N3_EH') or p.get('ISO_N3')
    if a and n and n!='-99':n3[a]=n.zfill(3)
n3.update({'FR':'250','NO':'578'})
D=json.load(open('../docs/sayings.json'));P={p['id']:p for p in D['places']}
g=lambda s:random.gauss(0,s)
miss=set()
for s in D['sayings']:
    p=P[s['p']];tw=T.get(n3.get(s['p'],''),[]);pts=[]
    if s.get('fx'):
        lo,la=s['ll'];k=math.cos(math.radians(la));r=(s.get('rk') or 80)/111   # reach of the region, in degrees
        near=[t for t in tw if math.hypot((t[1]-lo)*k,t[2]-la)<r]
        for i in range(K):
            if len(near)>=3:t=random.choice(near);j=min(.1,r*.2);pts.append((t[1]+g(j)/k,t[2]+g(j)))
            else:pts.append((lo+g(r*.45)/k,la+g(r*.45)))
    elif len(tw)>=4:
        for i in range(K):t=random.choice(tw);k=math.cos(math.radians(t[2]));pts.append((t[1]+g(.14)/k,t[2]+g(.11)))
    else:
        miss.add(s['p']);lo,la=p['at'];k=math.cos(math.radians(la))
        for i in range(K):pts.append((lo+g(1.2)/k,la+g(1)))
    s['sc']=[round(v,2) for q in pts for v in q]
json.dump(D,open('../docs/sayings.json','w'),ensure_ascii=False,separators=(',',':'))
print('no towns:',miss,{k:len(T.get(n3.get(k,''),[])) for k in P})
