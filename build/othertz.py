# Adds each empty country's main time zone to the site's others.json, so the clock and sky work there too.
# Zones come from sources/country_tz.json (from the IANA time zone list; the main city's zone where a country has several).
import json,os
here=os.path.dirname(os.path.abspath(__file__))
src=os.path.join(here,'lib','country_tz.json') if os.path.exists(os.path.join(here,'lib')) else os.path.join(here,'sources','country_tz.json')
site=os.path.join(here,'site') if os.path.exists(os.path.join(here,'site')) else os.path.join(here,'..','docs')
tz=json.load(open(src));p=os.path.join(site,'others.json');o=json.load(open(p))
for f in o['features']:
    c=f['properties']['id'][2:]
    if c in tz:f['properties']['tz']=tz[c]
json.dump(o,open(p,'w'),separators=(',',':'))
print('time zones added to',sum('tz' in f['properties'] for f in o['features']),'empty countries')
