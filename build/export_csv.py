# Writes read-only spreadsheet views of data/all.json. Edit all.json, not these.
import json,csv
d=json.load(open('../data/all.json'))
def dump(rows,path,first):
    keys=first+[k for r in rows for k in r if k not in first]
    keys=list(dict.fromkeys(keys))
    with open(path,'w',newline='',encoding='utf-8-sig') as f:
        w=csv.DictWriter(f,keys,extrasaction='ignore');w.writeheader()
        for r in rows:w.writerow({k:(', '.join(map(str,v)) if isinstance(v,list) else v) for k,v in r.items()})
dump(d['sayings'],'../data/sayings.csv',['v1','place','region','type','text','roman','literal','meaning','set','confidence','note','id','theme','ideas','same_as'])
dump(d['quotes'],'../data/quotes.csv',['v1','text','author','work','years','theme','provenance','note','id'])
print('csv written')
