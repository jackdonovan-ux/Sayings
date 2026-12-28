const fs=require('fs'),d3=require('d3-geo');
const L=f=>JSON.parse(fs.readFileSync(__dirname+'/sources/'+f+'.geojson'));
const rd=(c)=>typeof c[0]==='number'?[+c[0].toFixed(2),+c[1].toFixed(2)]:c.map(rd).filter((p,i,a)=>typeof p[0]!=='number'||i===0||p[0]!==a[i-1][0]||p[1]!==a[i-1][1]);
const slim=(fc,keep)=>({type:'FeatureCollection',features:fc.features.filter(keep||(()=>1)).map(f=>({type:'Feature',properties:{},geometry:{type:f.geometry.type,coordinates:rd(f.geometry.coordinates)}}))});
const base={water:slim(L('ne_50m_ocean')),lakes:slim(L('ne_50m_lakes'),f=>f.properties.scalerank<=3),ice:slim(L('ne_50m_glaciated_areas')),borders:slim(L('ne_50m_admin_0_boundary_lines_land'))};
fs.writeFileSync(__dirname+'/../docs/basemap.json',JSON.stringify(base));
const all=JSON.parse(fs.readFileSync(__dirname+'/../data/all.json')),C=L('ne_50m_admin_0_countries').features;
let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
const FIX={'Scotland':[-4.2,56.8],'Wales, in Welsh':[-3.8,52.4],'Yorkshire and the north of England':[-1.5,53.9],'Texas':[-99.5,31.5],'Louisiana, in Louisiana French':[-92.3,30.5],'Hawaiʻi, in ʻŌlelo Hawaiʻi':[-155.5,19.6],'New England':[-72,43.7],'The South':[-86.5,33]};
const planar=(a,b)=>{const k=Math.cos((a[1]+b[1])/2*Math.PI/180);let dx=Math.abs(a[0]-b[0]);if(dx>180)dx=360-dx;return Math.hypot(dx*k,a[1]-b[1])};
const inR=(p,r)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])s=!s}return s};
const area=r=>{let t=0;for(let i=0,j=r.length-1;i<r.length;j=i++)t+=(r[j][0]*r[i][1]-r[i][0]*r[j][1])*Math.cos(r[i][1]*Math.PI/180);return Math.abs(t/2)};
const places=all.places.map(p=>{
 const iso={FR:'FRA',NO:'NOR'}[p.id],f=C.find(f=>f.properties.ISO_A2_EH===p.id||f.properties.ISO_A2===p.id||f.properties.ADM0_A3===iso);if(!f)throw p.id;
 const polys=(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(c=>({r:c[0],a:area(c[0])})).sort((a,b)=>b.a-a.a),top=polys[0].a;
 const use=polys.filter(q=>q.a>top*.08&&planar(d3.geoCentroid({type:'Polygon',coordinates:[q.r]}),d3.geoCentroid({type:'Polygon',coordinates:[polys[0].r]}))<28);
 if(p.id==='RU')for(let i=polys.length-1;i>=0;i--){const c=d3.geoCentroid({type:'Polygon',coordinates:[polys[i].r]});if(c[0]>32&&c[0]<37&&c[1]>44&&c[1]<46.5)polys.splice(i,1)}
 let cand=[];for(const q of use){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const c of q.r){x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);y0=Math.min(y0,c[1]);y1=Math.max(y1,c[1])}
  const n=Math.round(1400*q.a/use.reduce((s,u)=>s+u.a,0));let k=0,t=0;while(k<n&&t++<n*30){const c=[x0+rnd()*(x1-x0),y0+rnd()*(y1-y0)];if(inR(c,q.r)){c.e=Math.min(...q.r.map(v=>planar(v,c)));cand.push(c);k++}}}
 const main=cand.reduce((a,b)=>b.e>a.e?b:a),inner=cand.filter(c=>c.e>main.e*.18);
 const S=all.sayings.filter(s=>s.place===p.id&&s.v1),pts=[main],fixed=S.map(s=>s.xy?s.xy:FIX[s.note]?[FIX[s.note][0]+(rnd()-.5)*1.6,FIX[s.note][1]+(rnd()-.5)*.8]:null);fixed.forEach(q=>q&&pts.push(q));
 S.forEach((s,i)=>{let q=fixed[i];if(!q){q=inner.reduce((b,c)=>{const m=Math.min(...pts.map(u=>planar(u,c)));return m>b.m?{m,c}:b},{m:-1}).c;pts.push(q)}s.ll=[+q[0].toFixed(2),+q[1].toFixed(2)];s.fx=fixed[i]?1:undefined});
 const xs=use.flatMap(q=>q.r);let b=[Math.min(...xs.map(c=>c[0])),Math.min(...xs.map(c=>c[1])),Math.max(...xs.map(c=>c[0])),Math.max(...xs.map(c=>c[1]))];
 const cr=q=>{const c=d3.geoCentroid({type:'Polygon',coordinates:[q[0]]});return p.id==='RU'&&c[0]>32&&c[0]<37&&c[1]>44&&c[1]<46.5};if(p.id==='RU'){const n=f.geometry.coordinates.length;f.geometry.coordinates=f.geometry.coordinates.filter(q=>!cr(q));console.log('Crimea polygons left out of the Russia highlight:',n-f.geometry.coordinates.length)}
 const g={type:f.geometry.type,coordinates:rd(f.geometry.coordinates)};
 return{id:p.id,name:p.country,lang:p.lang,tz:p.tz,ll:[p.lon,p.lat],at:[+main[0].toFixed(2),+main[1].toFixed(2)],b:b.map(v=>+v.toFixed(1)),r:{eu:'Europe',af:'Africa and the Middle East',as:'Asia',oc:'Oceania',na:'North America',la:'Latin America',am:'The Americas'}[p.region]||p.region,g:p.group,geo:g}});
console.log([...new Set(places.map(p=>p.r))]);
fs.writeFileSync(__dirname+'/../docs/shapes.json',JSON.stringify({type:'FeatureCollection',features:places.map(p=>({type:'Feature',properties:{id:p.id},geometry:p.geo}))}));
places.forEach(p=>delete p.geo);
const sayings=all.sayings.filter(s=>s.v1).map(s=>({id:s.id,p:s.place,k:s.type==='idiom'?'Idiom':'Proverb',l:s.lang,t:s.text,r:s.roman||undefined,w:s.literal||undefined,m:s.meaning,n:s.note||undefined,rg:s.region||undefined,rk:s.reach||undefined,ll:s.ll,fx:s.fx,added:s.added||undefined}));
const LN=[[/in Welsh/,'cy'],[/Hawai/,'haw'],[/Tamil/,'ta'],[/Sanskrit/,'sa'],[/Louisiana French/,'fr'],[/^Scotland|Edinburgh|^Glasgow|^Ayrshire/,'sco']];sayings.forEach(s=>{for(const [r,l] of LN)if(s.n&&r.test(s.n))s.l=l;if(s.p==='IE'&&/^(The craic|Sound|It'll|Giving|Acting|I will|Stop)/.test(s.t)||s.p==='NZ'&&/^(Sweet|Yeah)/.test(s.t)||s.p==='ZA'&&/now/.test(s.t))s.l='en'});
const quotes=all.quotes.filter(q=>q.v1).map(q=>({id:q.id,th:q.t8,t:q.translation_en||q.text,a:q.author,y:q.years||undefined,o:q.origin||undefined,w:q.work||undefined}));
for(let i=quotes.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[quotes[i],quotes[j]]=[quotes[j],quotes[i]]} // so no theme opens on the same few names
fs.writeFileSync(__dirname+'/../docs/sayings.json',JSON.stringify({places,sayings,quotes}));
// the three OpenFreeMap styles, cut to what a world map of sayings needs: land, water, ice, borders
const keep=new Set(['background','water','landcover_ice_shelf','landcover_glacier','waterway','boundary_2','boundary_disputed','boundary_2_z5','boundary_2_z0-4','boundary_country','boundary_state','boundary_country_z0-4','boundary_country_z5-']);
const st={};for(const n of ['positron','fiord','dark']){const s=JSON.parse(fs.readFileSync(__dirname+'/sources/'+n+'.json'));const ls=s.layers.filter(l=>l.type==='background'||['water','boundary','landcover','waterway'].includes(l['source-layer'])&&l.type!=='symbol'&&!/wood|boundary_3|state/.test(l.id));console.log(n,ls.map(l=>l.id).join(' '));st[n]=ls}
fs.writeFileSync(__dirname+'/../docs/styles.json',JSON.stringify(st));
// everywhere without a saying yet, so a click there can ask for one
const NM={FM:'Micronesia',VI:'the US Virgin Islands',GS:'South Georgia',FK:'the Falkland Islands',SZ:'Eswatini',ST:'São Tomé and Príncipe',KP:'North Korea',LA:'Laos',PS:'Palestine',WF:'Wallis and Futuna',MF:'Saint Martin',BL:'Saint Barthélemy',AX:'Åland',FO:'the Faroe Islands',CZ:'Czechia',CI:"Côte d'Ivoire",CD:'DR Congo',CG:'the Republic of the Congo',CV:'Cabo Verde',BN:'Brunei',CF:'the Central African Republic',DO:'the Dominican Republic',AE:'the United Arab Emirates',BS:'the Bahamas',MV:'the Maldives',KM:'the Comoros',SB:'the Solomon Islands',MH:'the Marshall Islands',CK:'the Cook Islands',SC:'Seychelles',MP:'the Northern Mariana Islands',KY:'the Cayman Islands',VG:'the British Virgin Islands',TC:'the Turks and Caicos Islands',IM:'the Isle of Man',GM:'the Gambia',PN:'the Pitcairn Islands'};
const have=new Set(places.map(p=>p.id)),skip=new Set(['AQ','TF','IO','HM','GS']),seen=new Set();
const flatA=r=>{let t=0,y=0;for(let i=0,j=r.length-1;i<r.length;j=i++){t+=(r[j][0]-r[0][0])*(r[i][1]-r[0][1])-(r[i][0]-r[0][0])*(r[j][1]-r[0][1]);y+=r[i][1]}return Math.abs(t/2)*Math.cos(y/r.length*Math.PI/180)};
const others=C.filter(f=>{const a=f.properties.ISO_A2_EH;return !have.has(a)&&!skip.has(a)&&f.properties.NAME_LONG!=='Siachen Glacier'}).map((f,i)=>{const a=f.properties.ISO_A2_EH,n=f.properties.NAME_LONG,id='x-'+(a==='-99'?n.replace(/\W/g,''):a);
 const polys=(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(c=>({r:c[0],a:flatA(c[0])})).sort((x,y)=>y.a-x.a),use=polys.filter(q=>q.a>polys[0].a*.2),xs=use.flatMap(q=>q.r),c=d3.geoCentroid({type:'Polygon',coordinates:[polys[0].r]});
 return{type:'Feature',properties:{id,n:NM[a]||n,at:c.map(v=>+v.toFixed(2)),b:[Math.min(...xs.map(c=>c[0])),Math.min(...xs.map(c=>c[1])),Math.max(...xs.map(c=>c[0])),Math.max(...xs.map(c=>c[1]))].map(v=>+v.toFixed(1))},geometry:{type:f.geometry.type,coordinates:JSON.parse(JSON.stringify(f.geometry.coordinates),(k,v)=>typeof v==='number'?+v.toFixed(1):v).map(p=>f.geometry.type==='Polygon'?p.filter((q,i,A)=>!i||q[0]!==A[i-1][0]||q[1]!==A[i-1][1]):p.map(r=>r.filter((q,i,A)=>!i||q[0]!==A[i-1][0]||q[1]!==A[i-1][1])))}}});
fs.writeFileSync(__dirname+'/../docs/others.json',JSON.stringify({type:'FeatureCollection',features:others}));console.log('others',others.length);
fs.writeFileSync(__dirname+'/../docs/styles.json',JSON.stringify({positron:st.positron}));
