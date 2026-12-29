/* Sayings V1. Content in sayings.json; map styles from OpenFreeMap (positron, fiord, dark). */
(async()=>{
"use strict";
const CONFIG={
  preview:!!window.SAYINGS_PREVIEW,
  formEndpoint:"https://formspree.io/f/xjyrlkdz",                                   // paste the form service's URL here to switch submissions on
  lights:"words",                                   // words or scatter (dots); people can switch
  accent:"plumstar",                               // starlight, bougainvillea, lagoon, lichen
  borders:false,                                     // country borders off by default: the sayings make the places
  tiles:"https://tiles.openfreemap.org/planet"      // OpenFreeMap; basemap.json is the fallback if it can't be reached
};
const $=s=>document.querySelector(s),B=document.body,esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches,narrow=()=>innerWidth<=760&&innerHeight>500,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),R=Math.PI/180;
const J=u=>fetch(u).then(r=>{if(!r.ok)throw u;return r.json()});
const[D,STYLES,shapes,OTHERS]=await Promise.all(["sayings.json","styles.json","shapes.json","others.json"].map(J));
const P=new Map(D.places.map(p=>[p.id,p])),SAY=D.sayings,Q=D.quotes;for(const p of D.places)p.s=SAY.filter(s=>s.p===p.id);
for(const{properties:o}of OTHERS.features)P.set(o.id,{id:o.id,name:o.n.replace(/^the /,""),the:/^the /.test(o.n),at:o.at,ll:o.at,b:o.b,tz:o.tz,s:[]});const isGap=id=>!!id&&!P.get(id).s.length;
const THEMES=[...new Set(Q.map(q=>q.th))].sort(),RTL=new Set(["fa","ar"]);
const bag=(list)=>{let b=[];return not=>{if(!b.length)b=list().slice().sort(()=>Math.random()-.5);let x=b.pop();if(x===not&&b.length)x=b.pop();return x}};
const anySay=bag(()=>SAY),anyQ=bag(()=>Q);
const st={mode:"say",view:"map",place:null,say:anySay(),theme:null,q:null};

/* ---- time and sun ---- */
const ZONES={"Europe/London":[-.1,51.5],"Europe/Dublin":[-6.3,53.3],"Europe/Paris":[2.35,48.9],"Europe/Madrid":[-3.7,40.4],"Europe/Lisbon":[-9.1,38.7],"Europe/Berlin":[13.4,52.5],"Europe/Rome":[12.5,41.9],"Europe/Amsterdam":[4.9,52.4],"Europe/Athens":[23.7,38],"Europe/Istanbul":[29,41],"Europe/Stockholm":[18.1,59.3],"Europe/Warsaw":[21,52.2],"America/New_York":[-74,40.7],"America/Chicago":[-87.6,41.9],"America/Denver":[-105,39.7],"America/Los_Angeles":[-118.2,34],"America/Toronto":[-79.4,43.7],"America/Sao_Paulo":[-46.6,-23.6],"Asia/Kolkata":[77.2,28.6],"Asia/Shanghai":[116.4,39.9],"Asia/Tokyo":[139.7,35.7],"Asia/Seoul":[127,37.6],"Asia/Singapore":[103.8,1.35],"Asia/Bangkok":[100.5,13.8],"Asia/Jakarta":[106.8,-6.2],"Asia/Dubai":[55.3,25.2],"Australia/Sydney":[151.2,-33.9],"Australia/Melbourne":[145,-37.8],"Pacific/Auckland":[174.8,-41.3]};
for(const p of D.places)ZONES[p.tz]??=p.ll;
const viewer=(()=>{let tz="Europe/London";try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||tz}catch{}return{tz,ll:ZONES[tz]||[-new Date().getTimezoneOffset()/4,30]}})();
let shift=0;const now=()=>Date.now()+shift*36e5; // shift: for previews only
const sunAt=(ll)=>{const d=new Date(now()),N=(now()-Date.UTC(d.getUTCFullYear(),0,0))/864e5,dec=-23.44*Math.cos(2*Math.PI/365*(N+10))*R,hr=d.getUTCHours()+d.getUTCMinutes()/60+ll[0]/15,H=(hr-12)*15*R,f=ll[1]*R;
 const e=Math.asin(Math.sin(f)*Math.sin(dec)+Math.cos(f)*Math.cos(dec)*Math.cos(H));let az=Math.atan2(-Math.sin(H),Math.tan(dec)*Math.cos(f)-Math.sin(f)*Math.cos(H));return{e:e/R,az,am:((hr%24)+24)%24<12}};
// the map's colours at rest are OpenFreeMap's own: Positron, Fiord and Dark. They travel with the sky, so nothing ever swaps
const PAL={
 positron:{land:[242,243,240],water:[183,203,220],ice:[250,250,250,.7],line:[179,179,179,.75],cu:[176,80,26],cu2:[128,52,14],ink:[24,24,52],halo:[250,248,244,.85],d:0},
 fiord:{land:[69,81,110],water:[56,67,92],ice:[58,66,115,.4],line:[155,187,232,.5],cu:[255,164,88],cu2:[255,206,150],ink:[255,243,228],halo:[18,20,34,.75],d:1},
 dark:{land:[12,12,12],water:[27,27,29],ice:[12,12,12,.7],line:[59,59,59,1],cu:[255,156,74],cu2:[255,214,160],ink:[255,243,228],halo:[10,10,18,.75],d:1}};
// accent: one colour per time of day, set against that sky. cu = marks and links, cu2 = the picked saying and its ring
const ACCENTS={
 starlight:{name:"Indigo to starlight",positron:["#3340a8","#1b2470"],fiord:["#ffe08c","#fff4d4"],dark:["#ffe294","#fff6dc"],glow:[255,214,130]},
 bougainvillea:{name:"Bougainvillea",positron:["#b4124f","#760a33"],fiord:["#ffabc8","#ffdce8"],dark:["#ff8fb6","#ffcfe0"]},
 lagoon:{name:"Lagoon",positron:["#00665b","#003f38"],fiord:["#8aead7","#d3fbf2"],dark:["#62e2c9","#c2f8ec"]},
 lichen:{name:"Lichen",positron:["#465d00","#2b3a00"],fiord:["#d9f07a","#f0fac2"],dark:["#cdee58","#ebfba9"]},
 ink:{name:"Ink to moonlight",positron:["#1f2a44","#0f1626"],fiord:["#f1ead8","#fffaf0"],dark:["#e9eefb","#ffffff"],glow:[225,232,255]},
 plum:{name:"Plum to pearl",positron:["#6a2c70","#45184a"],fiord:["#f6c9e4","#fde8f4"],dark:["#f0b8dc","#fbe2f2"],glow:[240,180,220]},
 light:{name:"Follows the light",positron:["#3340a8","#1b2470"],fiord:["#ffb38a","#ffdcc6"],dark:["#ffe294","#fff6dc"],glow:[255,214,130]},
 plumstar:{name:"Plum to starlight",positron:["#6a2c70","#45184a"],fiord:["#ffe08c","#fff4d4"],dark:["#ffe294","#fff6dc"],glow:[255,214,130]},
 copper:{name:"Copper (before)",positron:["#b0501a","#80340e"],fiord:["#ffa458","#ffce96"],dark:["#ff9c4a","#ffd6a0"]}};
let accent=CONFIG.accent;const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mixP=(a,b,t)=>Object.fromEntries(Object.keys(a).map(k=>[k,Array.isArray(a[k])?a[k].map((v,i)=>v+(b[k][i]-v)*t):a[k]+(b[k]-a[k])*t]));
const SKY={
 dawn:{nt:.8,s:["#1d284c","#434d80","#94769a","#dba08a"],b:[["#e79a7c",.75,.95,.55],["#33447e",.2,.1,.5],["#8a6a9c",.35,.6,.45]],c:[255,226,214,.3]},
 gold:{nt:.14,s:["#7193d4","#aeb0dc","#ecc5b8","#f6dcbf"],b:[["#f4b493",.75,.95,.55],["#a9bbe4",.15,.12,.5],["#f7d7a6",.5,1.05,.45]],c:[255,244,236,.42]},
 day:{nt:0,s:["#5596d8","#77afe4","#a3cbee","#d3e2ea"],b:[["#4f93da",.15,.05,.6],["#f3ddb8",.85,1.05,.42],["#8dc0ee",.65,.4,.5]],c:[255,255,255,.4]},
 dusk:{nt:.75,s:["#232a58","#6b4b7e","#c97566","#eaa274"],b:[["#ff9a62",.75,.95,.6],["#3a3f7c",.2,.1,.5],["#b55d86",.35,.6,.45]],c:[255,214,200,.34]},
 night:{nt:1,s:["#05070f","#090d1c","#0e1428","#161c34"],b:[["#222c58",.72,.9,.55],["#2a2044",.2,.3,.45],["#101834",.5,.1,.5]],c:[160,172,214,.16]}};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mixS=(a,b,t)=>({nt:a.nt+(b.nt-a.nt)*t,s:a.s.map((x,i)=>mixC(x,b.s[i],t)),b:a.b.map((x,i)=>[mixC(x[0],b.b[i][0],t),...[1,2,3].map(k=>x[k]+(b.b[i][k]-x[k])*t)]),c:a.c.map((x,i)=>x+(b.c[i]-x)*t),...(a.m&&b.m?{m:mixP(a.m,b.m,t)}:{})});
const toC=x=>typeof x==="string"?hex(x):x,mixC=(a,b,t)=>{a=toC(a);b=toC(b);return a.map((v,i)=>v+(b[i]-v)*t)};
const ph=(x,a,b)=>clamp((x-a)/(b-a),0,1);
// sky colour runs continuously with the sun; the map has three styles, so it steps at sunrise, sunset and full dark
function look(ll){const u=sunAt(ll),edge=u.am?SKY.dawn:SKY.dusk,e=u.e,sky=e<=0?mixS(SKY.night,edge,ph(e,-10,-4)):mixS(SKY.gold,SKY.day,ph(e,2,11));
 const map=e>0?"positron":e>-8?"fiord":"dark";return{sky:{...sky,m:PAL[map]},sun:u,map}}
// preview only: hold the sun at a moment of the day, wherever is in view
let hold="";const holdSun=()=>{if(!hold){shift=0;return}const ll=here().ll,base=Date.now();let best=null;for(let q=0;q<96;q++){shift=q/4;const u=sunAt(ll),d=hold==="noon"?-u.e:hold==="night"?u.e:(u.am===(hold==="dawn")?Math.abs(u.e+4):999);if(!best||d<best[0])best=[d,shift]}shift=best[1]};
/* 21 Dec: countries that span time zones. The time follows where you clicked, then the saying's region, then the country's main city. Lines are approximate state and zone borders. */
const ZT={
AU:(x,y)=>x<129?["Australia/Perth","in Western Australia"]:x<138&&y>-26?["Australia/Darwin","in the Northern Territory"]:x<141&&y<=-26?["Australia/Adelaide","in South Australia"]:y<-39.4?["Australia/Hobart","in Tasmania"]:y>-28.8||x<141?["Australia/Brisbane","in Queensland"]:y<-34-(x-141)*.3&&x<150.2?["Australia/Melbourne","in Victoria"]:["Australia/Sydney","in New South Wales"],
US:(x,y)=>y>51&&x<-129?["America/Anchorage","in Alaska"]:y<23&&x<-150?["Pacific/Honolulu","in Hawaii"]:x>(y>37?-87.5:-85.3)?["America/New_York","in the eastern US"]:x>(y>37?-102:-104.5)?["America/Chicago","in the central US"]:x>-114.8&&x<-109.05&&y<37&&y>31.3?["America/Phoenix","in Arizona"]:x<-114.05&&!(y>42&&y<45.5&&x>-117)?["America/Los_Angeles","on the US west coast"]:["America/Denver","in the US mountain states"],
BR:(x,y)=>x<-66.6&&y<-7.1?["America/Rio_Branco","in Acre"]:y>-24&&x<(y>-9.8?-58.5:-51.5)?["America/Manaus","in western Brazil"]:null,
RU:(x,y)=>x<22.9?["Europe/Kaliningrad","in Kaliningrad"]:x<55?null:x<66?["Asia/Yekaterinburg","in the Urals"]:x<75?["Asia/Omsk","around Omsk"]:x<106?["Asia/Krasnoyarsk","in central Siberia"]:x<119?["Asia/Irkutsk","around Lake Baikal"]:x>=130.5&&y<56?["Asia/Vladivostok","in the Russian Far East"]:x<135?["Asia/Yakutsk","in Yakutia"]:x<148?["Asia/Vladivostok","in the Russian Far East"]:x<160?["Asia/Magadan","around Magadan"]:["Asia/Kamchatka","in Kamchatka"],
ID:(x,y)=>x>=126.5?["Asia/Jayapura","in eastern Indonesia"]:x>=114.5?["Asia/Makassar","in central Indonesia"]:null,
MX:(x,y)=>x<-114.7&&y>28?["America/Tijuana","in Baja California"]:x<-105.3&&y>21.5?["America/Mazatlan","in north-west Mexico"]:x>-89.3&&y<21.7&&y>17.8?["America/Cancun","in Quintana Roo"]:null,
CL:(x,y)=>x<-100?["Pacific/Easter","on Easter Island"]:y<-49?["America/Punta_Arenas","in Magallanes"]:null,
ES:(x,y)=>x<-12?["Atlantic/Canary","in the Canary Islands"]:null,
PT:(x,y)=>x<-20?["Atlantic/Azores","in the Azores"]:null,
"x-CA":(x,y)=>x<-120?["America/Vancouver","in western Canada"]:x<-110?["America/Edmonton","in Alberta"]:x<-101.5&&y<60?["America/Regina","in Saskatchewan"]:x<-89.5?["America/Winnipeg","in central Canada"]:x>-59.5&&y>46.5&&y<52?["America/St_Johns","in Newfoundland"]:x>-67&&y<50?["America/Halifax","in Atlantic Canada"]:null};
// 28 Dec (JD): browsing sayings from anywhere, the sky and the time follow the saying on screen, not the viewer. Quotes stay under your own sky
const herePl=()=>st.mode!=="say"?null:st.place?P.get(st.place):st.say?P.get(st.say.p):null;
const here=()=>{const p=herePl();if(!p)return{ll:viewer.ll,tz:viewer.tz};const ll=spotOf(p);return{ll,tz:(ZT[p.id]?.(ll[0],ll[1])||[p.tz])[0]}};
function setAccent(k){accent=k;const A=ACCENTS[k];for(const s of["positron","fiord","dark"]){PAL[s].cu=rgb(A[s][0]);PAL[s].cu2=rgb(A[s][1])}B.style.setProperty("--cu-day",A.positron[0]);B.style.setProperty("--cu-night",A.fiord[0]);if(typeof sprites==="function"&&typeof PAL!=="undefined")try{sprites(PAL.dark.cu)}catch{}}
setAccent(accent);
let L=look(here().ll),cur=L.sky,skyAnim=0;
function relight(anim=true){if(CONFIG.preview)holdSun();const was=L.map;L=look(here().ll);const from=cur,to=L.sky,ms=was===L.map?1400:2600;let t0=0;cancelAnimationFrame(skyAnim);
 const step=n=>{t0||=n;const t=anim&&!reduce?clamp((n-t0)/ms,0,1):1,k=t*t*t*(t*(6*t-15)+10);cur=mixS(from,to,k);B.classList.toggle("dark",cur.m.d>.5);B.classList.toggle("night",L.map==="dark");tint();paintSky(performance.now());drawMarks();if(t<1)skyAnim=requestAnimationFrame(step)};step(performance.now());when()}

// the spot a place's sky and clock are taken from: where you clicked in it, else the saying's region, else its main city
function spotOf(pl){const s=st.say;return st.clk?.id===pl.id?st.clk.ll:s&&s.p===pl.id&&s.rg&&s.ll?s.ll:pl.ll}
function zoneOf(pl){const ll=spotOf(pl),z=ZT[pl.id]?.(ll[0],ll[1]);return z?{tz:z[0],lab:z[1]}:{tz:pl.tz,lab:"in "+the(pl)}}

// 28 Dec (JD): each time shows its local zone name (GMT/BST, JST…). [standard, summer]; Intl's own short name for any other zone
const TZA={"Europe/London":["GMT","BST"],"Europe/Dublin":["GMT","IST"],"Europe/Lisbon":["WET","WEST"],"Atlantic/Canary":["WET","WEST"],"Atlantic/Azores":["AZOT","AZOST"],
"Europe/Paris":["CET","CEST"],"Europe/Berlin":["CET","CEST"],"Europe/Madrid":["CET","CEST"],"Europe/Rome":["CET","CEST"],"Europe/Amsterdam":["CET","CEST"],"Europe/Stockholm":["CET","CEST"],"Europe/Warsaw":["CET","CEST"],
"Europe/Athens":["EET","EEST"],"Africa/Cairo":["EET","EEST"],"Europe/Kaliningrad":["EET","EET"],"Europe/Istanbul":["TRT","TRT"],"Europe/Moscow":["MSK","MSK"],
"Africa/Lagos":["WAT","WAT"],"Africa/Nairobi":["EAT","EAT"],"Africa/Johannesburg":["SAST","SAST"],"Asia/Tehran":["IRST","IRST"],"Asia/Kolkata":["IST","IST"],
"Asia/Bangkok":["ICT","ICT"],"Asia/Ho_Chi_Minh":["ICT","ICT"],"Asia/Jakarta":["WIB","WIB"],"Asia/Makassar":["WITA","WITA"],"Asia/Jayapura":["WIT","WIT"],"Asia/Kuala_Lumpur":["MYT","MYT"],"Asia/Manila":["PHT","PHT"],
"Asia/Shanghai":["CST","CST"],"Asia/Seoul":["KST","KST"],"Asia/Tokyo":["JST","JST"],"Asia/Yekaterinburg":["YEKT","YEKT"],"Asia/Omsk":["OMST","OMST"],"Asia/Krasnoyarsk":["KRAT","KRAT"],"Asia/Irkutsk":["IRKT","IRKT"],
"Asia/Yakutsk":["YAKT","YAKT"],"Asia/Vladivostok":["VLAT","VLAT"],"Asia/Magadan":["MAGT","MAGT"],"Asia/Kamchatka":["PETT","PETT"],
"Australia/Perth":["AWST","AWST"],"Australia/Darwin":["ACST","ACST"],"Australia/Adelaide":["ACST","ACDT"],"Australia/Brisbane":["AEST","AEST"],"Australia/Sydney":["AEST","AEDT"],"Australia/Melbourne":["AEST","AEDT"],"Australia/Hobart":["AEST","AEDT"],
"Pacific/Auckland":["NZST","NZDT"],"Pacific/Honolulu":["HST","HST"],"America/Anchorage":["AKST","AKDT"],"America/Los_Angeles":["PST","PDT"],"America/Tijuana":["PST","PDT"],"America/Phoenix":["MST","MST"],"America/Mazatlan":["MST","MST"],
"America/Denver":["MST","MDT"],"America/Chicago":["CST","CDT"],"America/Mexico_City":["CST","CST"],"America/New_York":["EST","EDT"],"America/Cancun":["EST","EST"],"America/Bogota":["COT","COT"],"America/Lima":["PET","PET"],
"America/Santiago":["CLT","CLST"],"Pacific/Easter":["EAST","EASST"],"America/Argentina/Buenos_Aires":["ART","ART"],"America/Sao_Paulo":["BRT","BRT"],"America/Manaus":["AMT","AMT"],"America/Rio_Branco":["ACT","ACT"],
"America/Vancouver":["PST","PDT"],"America/Edmonton":["MST","MDT"],"America/Regina":["CST","CST"],"America/Winnipeg":["CST","CDT"],"America/Toronto":["EST","EDT"],"America/Halifax":["AST","ADT"],"America/St_Johns":["NST","NDT"],
"Africa/Addis_Ababa":["EAT","EAT"],"Africa/Kampala":["EAT","EAT"],"Africa/Dar_es_Salaam":["EAT","EAT"],"Africa/Mogadishu":["EAT","EAT"],"Africa/Djibouti":["EAT","EAT"],"Africa/Asmara":["EAT","EAT"],
"Africa/Harare":["CAT","CAT"],"Africa/Lusaka":["CAT","CAT"],"Africa/Maputo":["CAT","CAT"],"Africa/Gaborone":["CAT","CAT"],"Africa/Kigali":["CAT","CAT"],"Africa/Blantyre":["CAT","CAT"],"Africa/Windhoek":["CAT","CAT"],"Africa/Khartoum":["CAT","CAT"],"Africa/Juba":["CAT","CAT"],
"Africa/Kinshasa":["WAT","WAT"],"Africa/Niamey":["WAT","WAT"],"Africa/Ndjamena":["WAT","WAT"],"Africa/Douala":["WAT","WAT"],"Africa/Luanda":["WAT","WAT"],"Africa/Libreville":["WAT","WAT"],"Africa/Bangui":["WAT","WAT"],"Africa/Brazzaville":["WAT","WAT"],"Africa/Porto-Novo":["WAT","WAT"],"Africa/Malabo":["WAT","WAT"],
"Africa/Accra":["GMT","GMT"],"Africa/Dakar":["GMT","GMT"],"Africa/Abidjan":["GMT","GMT"],"Africa/Bamako":["GMT","GMT"],"Africa/Conakry":["GMT","GMT"],"Africa/Freetown":["GMT","GMT"],"Africa/Monrovia":["GMT","GMT"],"Africa/Ouagadougou":["GMT","GMT"],"Africa/Nouakchott":["GMT","GMT"],"Africa/Lome":["GMT","GMT"],"Africa/Banjul":["GMT","GMT"],"Africa/Bissau":["GMT","GMT"],
"Africa/Tripoli":["EET","EET"],"Africa/Algiers":["CET","CET"],"Africa/Tunis":["CET","CET"],"Asia/Karachi":["PKT","PKT"],"Asia/Kathmandu":["NPT","NPT"],"Asia/Colombo":["SLST","SLST"],"Asia/Yangon":["MMT","MMT"],"Asia/Phnom_Penh":["ICT","ICT"],"Asia/Vientiane":["ICT","ICT"],
"Asia/Singapore":["SGT","SGT"],"Asia/Hong_Kong":["HKT","HKT"],"Asia/Taipei":["CST","CST"],"Asia/Riyadh":["AST","AST"],"Asia/Baghdad":["AST","AST"],"Asia/Kuwait":["AST","AST"],"Asia/Qatar":["AST","AST"],"Asia/Bahrain":["AST","AST"],"Asia/Aden":["AST","AST"],
"Asia/Dubai":["GST","GST"],"Asia/Muscat":["GST","GST"],"Asia/Kabul":["AFT","AFT"],"Asia/Jerusalem":["IST","IDT"],"Asia/Beirut":["EET","EEST"],"Asia/Tbilisi":["GET","GET"],"Asia/Yerevan":["AMT","AMT"],"Asia/Baku":["AZT","AZT"],"Asia/Tashkent":["UZT","UZT"],"Asia/Ulaanbaatar":["ULAT","ULAT"],
"Europe/Kyiv":["EET","EEST"],"Europe/Helsinki":["EET","EEST"],"Europe/Bucharest":["EET","EEST"],"Europe/Sofia":["EET","EEST"],"Europe/Riga":["EET","EEST"],"Europe/Vilnius":["EET","EEST"],"Europe/Tallinn":["EET","EEST"],"Europe/Chisinau":["EET","EEST"],"Asia/Nicosia":["EET","EEST"],
"Atlantic/Reykjavik":["GMT","GMT"],"America/Havana":["CST","CDT"],"America/Panama":["EST","EST"],"America/Caracas":["VET","VET"],"America/La_Paz":["BOT","BOT"],"America/Montevideo":["UYT","UYT"],"America/Guayaquil":["ECT","ECT"],"America/Guatemala":["CST","CST"],"America/Costa_Rica":["CST","CST"],
"Pacific/Fiji":["FJT","FJT"],"Pacific/Port_Moresby":["PGT","PGT"]};
function tzOff(tz,d){try{const v=new Intl.DateTimeFormat("en-GB",{timeZone:tz,timeZoneName:"longOffset"}).formatToParts(d).find(x=>x.type==="timeZoneName").value,m=v.match(/([+-])(\d\d):?(\d\d)?/);return m?(m[1]==="-"?-1:1)*(+m[2]*60+(+m[3]||0)):0}catch{return 0}}
function tzName(tz,d){const t=TZA[tz];if(t){const y=d.getUTCFullYear(),lo=Math.min(tzOff(tz,new Date(Date.UTC(y,0,15))),tzOff(tz,new Date(Date.UTC(y,6,15))));return tzOff(tz,d)>lo?t[1]:t[0]}
 try{return new Intl.DateTimeFormat("en-GB",{timeZone:tz,timeZoneName:"short"}).formatToParts(d).find(x=>x.type==="timeZoneName")?.value||""}catch{return""}}
function when(){const h=here();if(!h.tz){$("#when").textContent="";return}try{const d=new Date(now()),f=(o)=>new Intl.DateTimeFormat("en-GB",{timeZone:h.tz,...o});const z=f({timeZoneName:"short"}).formatToParts(d).find(x=>x.type==="timeZoneName")?.value||"";const t=f({hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(d),pl=herePl();if(pl){const z=zoneOf(pl),t2=new Intl.DateTimeFormat("en-GB",{timeZone:z.tz,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(d);$("#when").textContent=`${t2} ${tzName(z.tz,d)} ${z.lab}`;$("#when").title="Local time "+z.lab+(ZT[pl.id]?". Click elsewhere in the country for its other time zones.":"")}else{$("#when").textContent=`${t} ${tzName(h.tz,d)} where you are`;$("#when").title="Your local time"}}catch{}}

/* ---- sky: gradient and drifting cloud, at low resolution; grain sits on top at one device pixel ---- */
const sc=$("#skyc"),sx=sc.getContext("2d");
const cloud=(()=>{const N=256,c=document.createElement("canvas");c.width=c.height=N;const x=c.getContext("2d"),im=x.createImageData(N,N),T=new Float32Array(1024).map(()=>Math.random()),sm=t=>t*t*(3-2*t);
 const n=(u,v,p)=>{const i=Math.floor(u),j=Math.floor(v),a=sm(u-i),b=sm(v-j),g=(q,r)=>T[((q%p)+p)%p+(((r%p)+p)%p)*32];return g(i,j)*(1-a)*(1-b)+g(i+1,j)*a*(1-b)+g(i,j+1)*(1-a)*b+g(i+1,j+1)*a*b};
 const f=(u,v)=>{let t=0,am=.5,k=1;for(let o=0;o<4;o++){t+=am*n(u*k,v*k,4*k);am*=.5;k*=2}return t};
 for(let y=0;y<N;y++)for(let X=0;X<N;X++){const u=X/N*4,v=y/N*4;let t=f(u+f(u+1.7,v+9.2)*1.8,v+f(u+8.3,v+2.8)*1.8);t=clamp((t-.36)*2.4,0,1);const k=(y*N+X)*4;im.data[k]=im.data[k+1]=im.data[k+2]=255;im.data[k+3]=t*255}
 x.putImageData(im,0,0);return c})(),cc=document.createElement("canvas"),cx=cc.getContext("2d");
const css=(c,a=1)=>`rgba(${toC(c).slice(0,3).map(v=>Math.round(v)).join(",")},${a})`;
function paintSky(t){const w=Math.round(innerWidth/3),h=Math.round(innerHeight/3);if(sc.width!==w||sc.height!==h){sc.width=cc.width=w;sc.height=cc.height=h}
 const g=sx.createLinearGradient(0,0,0,h);[0,.4,.78,1].forEach((o,i)=>g.addColorStop(o,css(cur.s[i])));sx.fillStyle=g;sx.fillRect(0,0,w,h);
 for(const[c,x,y,r]of cur.b){const q=Math.max(w,h)*r,k=sx.createRadialGradient(w*x,h*y,0,w*x,h*y,q);k.addColorStop(0,css(c,.7));k.addColorStop(1,css(c,0));sx.fillStyle=k;sx.fillRect(0,0,w,h)}
 if(M&&map&&st.mode==="say"&&st.view==="map"){const q=map.globeR,rr=q?.[2];if(rr>0&&rr<1e5){const X=q[0]/3,Y=q[1]/3,a=rr/3,k=sx.createRadialGradient(X,Y,a*.96,X,Y,a*1.42),n=cur.nt;k.addColorStop(0,n>.5?css(mixC(cur.m.cu2,[190,190,235],.45),.34-.12*n):"rgba(255,255,255,.5)");k.addColorStop(.35,n>.5?"rgba(150,150,220,.1)":"rgba(255,255,255,.2)");k.addColorStop(1,"rgba(255,255,255,0)");sx.fillStyle=k;sx.fillRect(0,0,w,h)}}
 cx.globalCompositeOperation="source-over";cx.clearRect(0,0,w,h);const s=Math.max(w,h*1.1);
 for(const[k,vx,vy,a]of[[1.1,3.5,.6,.6],[1.7,-2.2,-.4,.5],[.75,5.5,.25,.42]]){const T=s*k,ox=((t/1000*vx)%T+T)%T,oy=((t/1000*vy+Math.sin(t/9000+k)*8)%T+T)%T;cx.globalAlpha=a;for(let X=-ox;X<w;X+=T)for(let Y=-oy;Y<h;Y+=T)cx.drawImage(cloud,X,Y,T,T)}
 cx.globalAlpha=1;cx.globalCompositeOperation="source-in";cx.fillStyle=css(cur.c.slice(0,3),cur.c[3]);cx.fillRect(0,0,w,h);sx.drawImage(cc,0,0);
 $("#gl").style.opacity=1-ph(cur.nt,.5,.9);$("#gd").style.opacity=ph(cur.nt,.4,.8)}
// grain measured from the Walkman reference: one-pixel specks, dark on light ground (spread 7.8/255) and light on dark (5/255)
(()=>{const dpr=Math.max(1,Math.round(devicePixelRatio||1)),N=512;for(const[id,v,k,pw]of[["#gl",24,dpr>1?9:5.5,1],["#gd",255,dpr>1?4.6:3,1.35]]){const c=document.createElement("canvas");c.width=c.height=N;const x=c.getContext("2d"),im=x.createImageData(N,N);for(let i=0;i<im.data.length;i+=4){im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=Math.min(150,Math.pow(-Math.log(Math.random()||1e-6),pw)*k)}x.putImageData(im,0,0);const e=$(id);e.style.backgroundImage=`url(${c.toDataURL()})`;e.style.backgroundSize=N/dpr+"px"}})();

/* ---- map ---- */
let map=null,live=false,fb=null,M=null,ready=false;
async function basemap(){try{const c=new AbortController(),t=setTimeout(()=>c.abort(),5000),r=await fetch(CONFIG.tiles,{signal:c.signal});clearTimeout(t);if(!r.ok)throw 0;live=true}catch{fb=await J("basemap.json");$("#attr").textContent="Map: OpenFreeMap styles, Natural Earth data"}}
function styleFor(){const layers=[],sources={shapes:{type:"geojson",data:shapes,promoteId:"id"},others:{type:"geojson",data:OTHERS,promoteId:"id"}};
 if(live)sources.openmaptiles={type:"vector",url:CONFIG.tiles};else for(const k in fb)sources["fb_"+k]={type:"geojson",data:fb[k]};
 for(const l of STYLES.positron){const c=structuredClone(l);if(c.type==="background"){layers.push(c);continue}
  if(!live){const k=c["source-layer"],s=k==="water"?["water","lakes"]:/glacier/.test(c.id)?["ice"]:c.id==="boundary_2"?["borders"]:[];delete c["source-layer"];delete c.filter;s.forEach(x=>layers.push({...c,id:c.id+"_"+x,source:"fb_"+x}))}else layers.push(c)}
 const sel=["boolean",["feature-state","sel"],false],hov=["boolean",["feature-state","hov"],false];
 const bo=BORD?1:0;for(const l of layers)if(/^boundary/.test(l.id))l.layout={...l.layout,visibility:BORD?"visible":"none"};
 layers.push({id:"oh",type:"fill",source:"others",paint:{"fill-opacity":["case",sel,.13,hov,.07,0]}},{id:"ohl",type:"line",source:"others",paint:{"line-width":["case",sel,1.6,1],"line-opacity":["case",sel,.95*bo,hov,.6*bo,0]}},
  {id:"sh",type:"fill",source:"shapes",paint:{"fill-opacity":["case",sel,.13,hov,.1,.02*bo]}},
  {id:"shl",type:"line",source:"shapes",paint:{"line-width":["case",sel,1.6,hov,1,.4],"line-opacity":["case",sel,.95*bo,hov,.7*bo,.22*bo]}});
 return{version:8,projection:{type:"globe"},transition:{duration:0,delay:0},sources,layers}}
let BORD=CONFIG.borders;
function setBorders(){if(!map)return;
 const sel=["boolean",["feature-state","sel"],false],hov=["boolean",["feature-state","hov"],false];
 for(const l of map.getStyle().layers)if(/^boundary/.test(l.id))map.setLayoutProperty(l.id,"visibility",BORD?"visible":"none");
 const bo=BORD?1:0;map.setPaintProperty("shl","line-opacity",["case",sel,.95*bo,hov,.7*bo,.22*bo]);map.setPaintProperty("ohl","line-opacity",["case",sel,.95*bo,hov,.6*bo,0]);map.setPaintProperty("sh","fill-opacity",["case",sel,.13,hov,.1,BORD?.02:0]);map.triggerRepaint()}
let tinted="";function tint(){if(!map||!map.getLayer("background"))return;const m=cur.m,key=JSON.stringify(m);if(key===tinted)return;tinted=key;
 for(const l of map.getStyle().layers){const p=(k,c)=>map.setPaintProperty(l.id,k,css(c,c[3]??1));
  if(l.id==="background")p("background-color",m.land);else if(/^water_|^water$/.test(l.id))p("fill-color",m.water);else if(/^landcover/.test(l.id))p("fill-color",m.ice);else if(l.id==="waterway")p("line-color",m.water);else if(/^boundary/.test(l.id))p("line-color",m.line);
  else if(l.id==="sh"||l.id==="oh")p("fill-color",m.cu);else if(l.id==="shl"||l.id==="ohl")p("line-color",m.cu);}}
const V=(ll)=>{const a=ll[0]*R,b=ll[1]*R;return[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function addProbe(){if(!map.getLayer("probe"))map.addLayer({id:"probe",type:"custom",renderingMode:"2d",onAdd(){},render(gl,o){const d=o.defaultProjectionData;M={m:d.mainMatrix,p:d.clippingPlane}}})}
const px=v=>{const m=M.m,w=m[3]*v[0]+m[7]*v[1]+m[11]*v[2]+m[15];return[((m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12])/w*.5+.5)*innerWidth,(.5-(m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13])/w*.5)*innerHeight,w]};
const seen=v=>dot(M.p,v)+M.p[3];
// the globe's outline on screen: the widest point where a ring of the sphere meets the horizon
function rim(){const p=M.p,n=Math.hypot(p[0],p[1],p[2]),u=[p[0]/n,p[1]/n,p[2]/n],d=-p[3]/n,s=Math.sqrt(Math.max(0,1-d*d)),h=Math.hypot(u[0],u[2])||1,e=[u[2]/h,0,-u[0]/h],f=[u[1]*e[2],u[2]*e[0]-u[0]*e[2],-u[1]*e[0]];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<24;i++){const t=i*Math.PI/12,q=px(u.map((x,k)=>x*d+(e[k]*Math.cos(t)+f[k]*Math.sin(t))*s));x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}return[(x0+x1)/2,(y0+y1)/2,Math.max(x1-x0,y1-y0)/2]}
const zoomFor=(rad,lat)=>Math.log2(rad*2*Math.PI*Math.cos(lat*R)/512);
/* 29 Dec (JD): on phones the globe sits in the gap between the sentence and the controls above the card (controls row + map credit = about 76px above the card), measured live so it fits each card */let MP={};const mpad=()=>{const n=performance.now();if(n-(MP.t||0)<120)return MP;const b=document.querySelector(".bar"),c=document.querySelector("#card"),cr=c&&c.getBoundingClientRect();MP={t:n,top:b?b.getBoundingClientRect().bottom+12:130,bottom:cr&&cr.height?innerHeight-cr.top+76+12:Math.min(innerHeight*.42,290)};return MP};
const pad=()=>({left:narrow()?0:Math.min(innerWidth*.14,220),right:0,...(narrow()?{top:mpad().top,bottom:mpad().bottom}:{top:70,bottom:30})});
const worldRad=()=>{const p=pad();return Math.min(innerWidth*.46,(innerHeight-p.top-p.bottom)*(narrow()?.6:.43))};
// as far out as you can go: the whole globe, and no further
const floor=lat=>zoomFor(worldRad(),lat),keepIn=(c,z)=>{const lat=clamp(c.lat,-80,80);return{center:new maplibregl.LngLat(c.lng,lat),zoom:clamp(+z,floor(lat),7)}};
function worldCam(ll,as){const p=pad(),lat=as?clamp(ll[1],-60,60):clamp(ll[1]*.8+14,-18,52),rad=worldRad(),pitch=narrow()?26:34,off=rad*Math.sin(pitch*R)*(narrow()?1.2:1.9);p.bottom+=off;return{center:[ll[0],lat],zoom:zoomFor(rad,lat),pitch,bearing:0,padding:p}}
function placeCam(p){const a=p.b,c=[p.id==="RU"?70:(a[0]+a[2])/2,(a[1]+a[3])/2],q=pad(),w=narrow()?innerWidth:Math.max(innerWidth-600,innerWidth*.5),h=innerHeight-q.top-q.bottom;if(p.id==="US")c[0]=-97,c[1]=39;const sx=p.id==="RU"?95:p.id==="US"?52:a[2]-a[0],sp=Math.max(sx*Math.cos(c[1]*R)/w,(a[3]-a[1])*.8/h,5/w)*R;
 const z=clamp(zoomFor(.72/sp,c[1]),1.2,5.6);q.bottom+=h*(narrow()?.1:.3*clamp(Math.abs(c[1])/35,.2,1))*clamp((4.4-z)/1.6,0,1)+(narrow()?0:Math.min(clamp(1250-innerWidth,0,300)*.8,h*.2));return{center:c,zoom:z,pitch:narrow()?42:50,bearing:0,padding:q}}
function go(cam,ms=2200){if(!map)return;if(reduce)map.jumpTo(cam);else map.easeTo({...cam,duration:ms,easing:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2})}
const srcOf=id=>id.startsWith("x-")?"others":"shapes";
function paintSel(){if(!map||!map.getSource("shapes"))return;map.removeFeatureState({source:"shapes"});map.removeFeatureState({source:"others"});const id=st.place||st.say?.p;if(id&&st.mode==="say")map.setFeatureState({source:srcOf(id),id},{sel:true})}

/* ---- marks. One dot per saying, gathered where it's from ---- */
// 21 Dec (JD): no map ripple on phones and tablets; it copies the map every frame and costs too much there
const PHONE=matchMedia("(pointer:coarse)").matches||innerWidth<760;
const mk=$("#marks"),mx=mk.getContext("2d");let hits=[],grow=reduce?1:0;
const sprite=(st)=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d"),g=x.createRadialGradient(64,64,0,64,64,64);st.forEach(([o,k])=>g.addColorStop(o,k));x.fillStyle=g;x.fillRect(0,0,128,128);return c};
let glow,warm,pool;function sprites(c){const dc=PAL.positron.cu;pool=sprite([[0,css(dc,.62)],[.35,css(dc,.34)],[.7,css(dc,.1)],[1,css(dc,0)]]);const q=(k,o)=>css(mixC(c,[255,255,255],k),o),e=ACCENTS[accent].glow||c,d=o=>css(mixC(e,[70,40,90],.22),o);glow=sprite([[0,q(.6,1)],[.12,q(.12,.7)],[.4,css(e,.17)],[1,d(0)]]);warm=sprite([[0,css(c,.42)],[.45,css(e,.14)],[1,d(0)]])}sprites(PAL.dark.cu);
const tang=v=>{const h=Math.hypot(v[0],v[2])||1,e=[v[2]/h,0,-v[0]/h];return[e,[v[1]*e[2],v[2]*e[0]-v[0]*e[2],-v[1]*e[0]]]},step=(v,[e,n],x,y)=>{const q=v.map((c,i)=>c+e[i]*x+n[i]*y),l=Math.hypot(...q);return q.map(c=>c/l)};
// sayings gather where they're from: at the named region when it's known, otherwise together at the middle of the country.
// one dot each, packed like seeds in a sunflower, so a place with more to say glows wider and brighter
const GROUPS=[];for(const p of D.places){const m=new Map();for(const s of p.s){const ll=s.fx?s.ll:p.at,k=ll.join();if(!m.has(k)){const g={p,ll,v:V(ll),s:[]};g.t=tang(g.v);m.set(k,g);GROUPS.push(g)}m.get(k).s.push(s)}}
for(const g of GROUPS)g.s.forEach((s,i)=>{s.v=g.v;s.g=g;s.i=i});
// the scatter: each saying's own points, spread over towns where it's said (see scatter.py). Same count for every saying
let LM=(()=>{try{return localStorage.sayingsLights}catch{}})()||CONFIG.lights||"words";if(!["words","scatter"].includes(LM))LM="words";for(const s of SAY){s.pv=[];const q=s.sc||[];for(let i=0;i<q.length;i+=2)s.pv.push(V([q[i],q[i+1]]))}
// what counts as fresh: a saying a visitor added in the last 30 days (its "added" date in sayings.json)
let example=CONFIG.preview,said=-1e9,speaking=false,saidLast=null;const mine=new Set(),EX=new Set(["BR","ID","KE","PT","JP","IE","IN","PL"]);
const isFresh=g=>g.f??=g.s.some(s=>s.added&&Date.now()-Date.parse(s.added)<30*864e5),freshReset=()=>GROUPS.forEach(g=>g.f=example&&EX.has(g.p.id)&&!g.s[0].fx?true:undefined);freshReset();
// scatter: fine points like settlements seen from above. By day small ink specks with a faint wash, after dark points of light
let spark;function scatter(nt,m,zf,small,flat,T,lit){const sel=st.say&&!isGap(st.place)?st.say:null,rd=(.75+1.5*zf)*small,hl=(3.2+5*zf)*small,day=1-nt;
 if(!spark||spark.k!==m.cu2.join()+nt.toFixed(1)){spark=sprite([[0,css(mixC(m.cu2,[255,255,255],.5),1)],[.18,css(m.cu2,.55)],[.5,css(m.cu,.12)],[1,css(m.cu,0)]]);spark.k=m.cu2.join()+nt.toFixed(1)}
 const ink=css(m.cu),lite=css(m.cu2),br=new Map(lit.map(o=>[o.g,o.br]));
 for(const s of SAY){const me=s===sel,b0=br.get(s.g)??0;for(const v of s.pv){const k=seen(v);if(k<=0)continue;const b=px(v);if(b[0]<-20||b[0]>W()+20||b[1]<-20||b[1]>H()+20)continue;const al=ph(k,0,.07)*grow*(1+.12*b0);
   if(day>.02){const dw=hl*1.5;mx.globalAlpha=Math.min(1,al*day*(me?.2:.11));mx.drawImage(pool,b[0]-dw,b[1]-dw*flat,dw*2,dw*2*flat);mx.globalAlpha=Math.min(1,al*day*(me?1:.62));mx.fillStyle=me?lite:ink;mx.beginPath();mx.ellipse(b[0],b[1],rd*(me?1.5:1),rd*(me?1.5:1)*Math.max(flat,.9),0,0,7);mx.fill()}
   if(nt>.02){mx.globalCompositeOperation="lighter";const q=hl*(me?1.6:1);mx.globalAlpha=Math.min(1,al*nt*(me?1:.8));mx.drawImage(spark,b[0]-q,b[1]-q*flat,q*2,q*2*flat);mx.globalCompositeOperation="source-over"}
   hits.push({p:P.get(s.p),s,v,b,a:al})}}}

// the default view: each saying's own words, placed where it's said, never overlapping. The chosen one larger, in italics
function words(nt,m,zf,small){const W_=innerWidth,H_=innerHeight,ink=nt>.5?m.cu2:m.cu,sel=st.say&&!isGap(st.place)?st.say:null,on=b=>b[0]>-60&&b[0]<W_+60&&b[1]>-60&&b[1]<H_+60;
 if(nt>.5)mx.globalCompositeOperation="lighter";
{const fs=Math.max(8,(7+8*zf)*small),per=zf>.3?1:2,taken=[],free=(x,y,w,h)=>{for(const q of taken)if(Math.abs(q[0]-x)<(q[2]+w)/2+2&&Math.abs(q[1]-y)<(q[3]+h)/2)return false;taken.push([x,y,w,h]);return true};
  mx.textAlign="center";mx.textBaseline="middle";const order=sel?SAY.filter(s=>s!==sel):SAY;
  for(let i=0;i<per;i++)for(const s of order){const me=s===sel;if(i>=s.pv.length)continue;const v=s.pv[(i*5)%s.pv.length],k=seen(v);if(k<=0)continue;const b=px(v);if(!on(b))continue;
   const f=me?fs*1.3:fs*(i?.85:1),w=s.t.length*f*.46;if(!free(b[0],b[1],w,f*1.05))continue;
   mx.font=`${me?"italic ":""}${f.toFixed(1)}px Newsreader, Georgia, serif`;mx.globalAlpha=ph(k,0,.07)*(me?1:(nt>.5?.62:.55)*(i?.7:1));mx.fillStyle=css(me?m.cu2:ink);mx.fillText(s.t,b[0],b[1]);hits.push({p:P.get(s.p),s,v,b,a:1,w:w/2+4,h:f*.7})}}
 if(sel&&sel.pv.length){const v=sel.pv[0],k=seen(v);if(k>0){const b=px(v),r=(2.2+2*zf)*small;mx.globalCompositeOperation="source-over";mx.globalAlpha=ph(k,0,.07);mx.fillStyle=css(m.cu2);mx.beginPath();mx.arc(b[0],b[1],r,0,7);mx.fill();mx.globalAlpha*=.35;mx.strokeStyle=css(m.cu2);mx.lineWidth=1;mx.beginPath();mx.arc(b[0],b[1],r*2.6,0,7);mx.stroke()}}
 mx.globalCompositeOperation="source-over"}
const W=()=>innerWidth,H=()=>innerHeight;
function disc(o,r,f,fill,a){mx.globalAlpha=a;mx.fillStyle=fill;mx.beginPath();mx.ellipse(o.b[0],o.b[1],r,r*f,0,0,7);mx.fill()}
function drawMarks(){if(!M||!map||st.mode!=="say"||st.view!=="map")return;const D2=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight;if(mk.width!==W*D2||mk.height!==H*D2){mk.width=W*D2;mk.height=H*D2}mx.setTransform(D2,0,0,D2,0,0);mx.globalCompositeOperation="source-over";mx.globalAlpha=1;mx.clearRect(0,0,W,H);hits=[];
 const c=map.getCenter(),v0=V([c.lng,c.lat]),e0=V([c.lng+.5,c.lat]),p0=px(v0),p1=px(e0),unit=Math.hypot(p1[0]-p0[0],p1[1]-p0[1])/Math.hypot(e0[0]-v0[0],e0[1]-v0[1],e0[2]-v0[2]);
 map.globeR=rim();const wr=Math.min(W,H)*.4,zf=ph(Math.log2(unit/wr),.25,1.9),nt=cur.m.d,m=cur.m,small=narrow()?.85:1,flat=clamp(Math.cos(map.getPitch()*R),.5,1),T=reduce?0:performance.now()/1000,dots=[],mains=[];
 for(const p of isGap(st.place)?[...D.places,P.get(st.place)]:D.places){const b=V(p.at),q=seen(b);if(q>0)mains.push({p,v:b,a:ph(q,0,.06),b:px(b)});}
 // far off, a place is one light. Closer in, it opens into its sayings
 const open=ph(zf,.12,.62),sp=(1.2+8*zf)*small,turn=T*.025,lit=[];for(const g of GROUPS){const k=seen(g.v);if(k<=0)continue;const al=ph(k,0,.07)*grow,n=g.s.length,b=px(g.v),R0=sp*Math.sqrt(n);if(b[0]<-260||b[0]>W+260||b[1]<-260||b[1]>H+260)continue;
  // a slow breath that travels round the world from east to west, like the day does
  const br=reduce?0:Math.sin(T*.95+g.ll[0]*R*1.6);lit.push({b,a:al,n,r:R0,g,br});
  g.s.forEach((s,i)=>{const q=n<2?0:sp*Math.sqrt(i+.35)*(1+.035*br),w=i*2.39996+turn,hot=s===st.say&&!isGap(st.place);dots.push({p:g.p,s,v:g.v,a:al,b:[b[0]+Math.cos(w)*q,b[1]+Math.sin(w)*q*flat],pick:hot,hot:hot&&(!!s.fx||s===st.dot)})})}
 const soft=(b,r,al)=>{if(r<=0||al<=.004)return;if(nt<.98){mx.globalAlpha=Math.min(1,al*(1-nt));mx.drawImage(pool,b[0]-r,b[1]-r*flat,r*2,r*2*flat)}if(nt>.02){mx.globalCompositeOperation="lighter";mx.globalAlpha=Math.min(1,al*nt*1.25);mx.drawImage(warm,b[0]-r*1.15,b[1]-r*1.15*flat,r*2.3,r*2.3*flat);mx.globalCompositeOperation="source-over"}};
  // a pulse: one soft swell of light that leaves the place and fades. No hard rings
 // new sayings ripple out from where they came from: three thin rings, like a stone dropped in water
 const ripple=(b,q,size,al)=>{mx.save();if(nt>.5)mx.globalCompositeOperation="lighter";mx.strokeStyle=css(nt>.5?m.cu2:m.cu);for(let j=0;j<3;j++){const p=q-j*.16;if(p<=0||p>=1)continue;const r=(5+size*(1-Math.pow(1-p,2.2)))*small;mx.globalAlpha=al*Math.pow(1-p,1.5)*Math.min(1,p*9)*(1-.22*j);mx.lineWidth=(1.5-.35*j)*small;mx.beginPath();mx.ellipse(b[0],b[1],r,r*flat,0,0,7);mx.stroke()}mx.restore()};
 // a ripple in the map itself: rings of the map just under the overlay are magnified and shrunk a little,
 // like a wave passing through cloth, with a faint light and shade on each crest
 const fabric=(b,q,size,al)=>{const cv=map.getCanvas(),k=cv.width/innerWidth,R=(4+size*(1-Math.pow(1-q,2)))*small,w=(10+10*zf)*small,amp=(5+5*zf)*small*al*Math.pow(1-q,1.3)*Math.min(1,q*6);if(amp<.15)return;
  const P=R+2*w,sx=b[0]-P,sy=b[1]-P*flat,sw=2*P,sh=2*P*flat;mx.save();
  for(let i=-6;i<6;i++){const r0=Math.max(0,R+i*w/3),r1=R+(i+1)*w/3;if(r1<=0)continue;const rm=(r0+r1)/2,x=(rm-R)/w,d=amp*Math.sin(x*Math.PI)*Math.exp(-x*x*1.4),s=1+d/Math.max(rm,4);
   mx.save();mx.beginPath();mx.ellipse(b[0],b[1],r1,r1*flat,0,0,7);if(r0>0)mx.ellipse(b[0],b[1],r0,r0*flat,0,0,7,true);mx.clip("evenodd");
   mx.drawImage(cv,sx*k,sy*k,sw*k,sh*k,b[0]-P*s,b[1]-P*flat*s,sw*s,sh*s);mx.restore()}
  const g=mx.createRadialGradient(b[0],b[1],Math.max(0,R-w),b[0],b[1],R+w),lit=nt>.5?255:255,sd=nt>.5?0:20,a=Math.min(.22,amp/40);
  g.addColorStop(0,`rgba(${sd},${sd},${sd+30},0)`);g.addColorStop(.35,`rgba(${sd},${sd},${sd+30},${a})`);g.addColorStop(.5,`rgba(${lit},${lit},${lit},0)`);g.addColorStop(.65,`rgba(${lit},${lit},${lit},${a*1.3})`);g.addColorStop(1,`rgba(${lit},${lit},${lit},0)`);
  mx.setTransform(mx.getTransform().scale(1,1));mx.fillStyle=g;mx.beginPath();mx.ellipse(b[0],b[1],R+w,(R+w)*flat,0,0,7);mx.fill();mx.restore()};
 const swell=(b,q,size,al)=>{const e=1-Math.pow(1-q,2.6);soft(b,(8+size*e)*small,al*Math.pow(1-q,1.15)*Math.min(1,q*7))};
 if(!reduce){const fresh=PHONE?[]:lit.filter(o=>isFresh(o.g)),N=fresh.length;if(N){const per=Math.max(4.2,N*.85);fresh.forEach((o,i)=>{const at=((T-i*per/N)%per+per)%per/2.6;if(at<1){fabric(o.b,at,(40+70*zf)*(1+.04*Math.min(20,o.n)),o.a);if(at>.22)fabric(o.b,(at-.22)/.78,(26+46*zf)*(1+.04*Math.min(20,o.n)),.55*o.a)}})}
  if(!PHONE)for(const id of mine){const p=P.get(id),v=V(p.at);if(seen(v)>0)fabric(px(v),(T/3.2)%1,40+64*zf,1)}
  const me=lit.find(o=>o.g===st.say?.g);if(me&&!isGap(st.place)){const at=(performance.now()-said)/1900;if(at<1)swell(me.b,at,52+74*zf,1*me.a);if(speaking)for(const k of[0,.5])swell(me.b,(T/1.15+k)%1,38+66*zf,.8*me.a)}}
 else if(!PHONE)for(const o of lit)if(isFresh(o.g))ripple(o.b,.35,24+34*zf,.6*o.a);
 if(LM==="scatter")scatter(nt,m,zf,small,flat,T,lit);else words(nt,m,zf,small);
 if(LM!=="scatter")for(const o of dots)hits.push(o);
 // names, only where there's room
 mx.globalAlpha=1;const cr=$("#card").getBoundingClientRect(),me0=st.place||st.say?.p,boxes=[[cr.left-6,cr.top-6,cr.right+6,cr.bottom+6],...["#sent",".right","#attr"].map(q=>{const r=$(q).getBoundingClientRect();return[r.left-4,r.top-4,r.right+4,r.bottom+4]})];mx.lineJoin="round";
 const show=mains.filter(o=>o.a>.8&&(o.p.id===me0||o.p.s.length>=14||zf>.5)).sort((a,b)=>(b.p.id===me0)-(a.p.id===me0)||b.p.s.length-a.p.s.length);
 for(const o of show){const me=o.p.id===me0,fs=(me?17:14.5)*(narrow()?.92:1);mx.font=`400 ${fs}px Newsreader, Georgia, serif`;const w=mx.measureText(o.p.name).width;const gr=lit.find(q=>q.g.p===o.p&&!q.g.s[0].fx),gy=gr?(gr.r+3)*flat+4:0;for(const dy of[gy+fs*.95,-gy-fs*.4,gy+fs*2]){const x=o.b[0]-w/2,y=o.b[1]+dy,b=[x-5,y-fs,x+w+5,y+5];if(b[0]<4||b[2]>W-4||boxes.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]))continue;boxes.push(b);mx.strokeStyle=css(m.halo,m.halo[3]);mx.lineWidth=4;mx.strokeText(o.p.name,x,y);mx.fillStyle=css(m.ink);mx.fillText(o.p.name,x,y);break}}}
function hit(x,y){let best=null,bd=narrow()?22:12;for(const o of hits){const d=o.w?(Math.abs(x-o.b[0])<o.w&&Math.abs(y-o.b[1])<o.h?.5:1e9):Math.hypot(x-o.b[0],y-o.b[1]);if(d<bd){bd=d;best=o}}return best}

/* ---- interface ---- */
const the=p=>(p.the||/^(GB|US|NL|PH)$/.test(p.id)?"the ":"")+p.name;
const langOf=s=>`lang="${esc(s.l)}" dir="${RTL.has(s.l)?"rtl":"auto"}"`;
const ARR=`<svg class="arr" viewBox="0 0 20 20" aria-hidden="true"><path d="M16.4 8.4A6.7 6.7 0 1 0 16.6 11.6"/><path d="M16.9 4.3v4.3h-4.3"/></svg>`;
/* ---- hear it said. Uses the voices already on the visitor's device; no icon when there isn't a fitting one ---- */
const SY=window.speechSynthesis,STRICT=new Set(["pt","zh","en"]),ODD=/^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i,LATAM=new Set(["MX","AR","CL","CO","PE"]);let voices=[];
// English (21 Dec, JD): only national sayings, and only in that country's own accent. Regional and dialect sayings get no voice rather than a wrong one
function voicesFor(s){if(!voices.length||(s.l==="en"&&s.rg))return[];const L=s.l==="tl"?["tl","fil"]:[s.l],g=voices.map(v=>({v,p:v.lang.replace("_","-").split("-")})).filter(x=>L.includes(x.p[0].toLowerCase()));const score=x=>{const c=(x.p[x.p.length-1]||"").toUpperCase();let n=c===s.p?8:s.l==="es"&&LATAM.has(s.p)&&c!=="ES"?5:0;if(STRICT.has(s.l)&&c!==s.p)return-1;if(!ODD.test(x.v.name))n+=3;if(/premium|enhanced|natural|google/i.test(x.v.name))n+=1;if(/siri/i.test(x.v.name))n-=4;if(!ODD.test(x.v.name)&&x.v.localService!==false)n+=1;return n};
 return g.map(x=>({v:x.v,n:score(x)})).filter(x=>x.n>=0).sort((p,q)=>q.n-p.n).map(x=>x.v)}
const voiceFor=s=>voicesFor(s)[0]||null;
const langName=l=>{try{return new Intl.DisplayNames(["en"],{type:"language"}).of(l)}catch{return"its own language"}};
const spk=s=>voiceFor(s)?`<button class="spk" type="button" data-a="hear" aria-label="Hear it in ${esc(langName(s.l+"-"+s.p))}" title="Hear it in ${esc(langName(s.l+"-"+s.p))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z"/><path class="w" d="M15.2 9.2a4 4 0 0 1 0 5.6"/><path class="w" d="M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/></svg></button>`:"";
const hush=()=>{speaking=false;if(SY)SY.cancel()};
function hear(b){const s=st.say;if(!s||!SY)return;if(b.classList.contains("on")){hush();b.classList.remove("on");return}hush();
 // Chrome on a Mac quietly falls back to its default English voice when handed a voice object from an older voice list,
 // so look the voice up again now, and always say which language and country the words are in
 voices=SY.getVoices();const cands=voicesFor(s).slice(0,3);if(!cands.length)return;
 // 28 Dec: some listed voices never speak (not downloaded, Siri voices, a network voice that drops), and the browser
 // gives no error. Try the best voice; if nothing has started after 1.5s, try the next, and last of all let the device
 // pick its own voice for that language
 const lang=(cands[0].lang||s.l).replace("_","-"),tries=[...cands,null];let i=0,ok=false;
 const off=()=>{b.classList.remove("on");speaking=false};
 const go=()=>{if(i>=tries.length||!b.classList.contains("on")){off();return}const vc=tries[i++],u=new SpeechSynthesisUtterance(s.t);if(vc){u.voice=vc;u.lang=vc.lang.replace("_","-")}else u.lang=lang;u.rate=.85;
  u.onstart=()=>{ok=true;speaking=true};u.onend=off;u.onerror=e=>{if(!ok&&e.error!=="interrupted"&&e.error!=="canceled"){SY.cancel();setTimeout(go,60)}else if(ok)off()};
  window._u=u;SY.resume?.();SY.speak(u);setTimeout(()=>{if(!ok&&b.classList.contains("on")){SY.cancel();SY.resume?.();setTimeout(go,60)}},1500)};
 b.classList.add("on");setTimeout(go,60)}
if(SY){const load=()=>{const n=voices.length;voices=SY.getVoices();if(!n&&voices.length&&st.mode!=="quote"&&st.say&&!isGap(st.place)){const t=$("#card .said");if(t&&!t.querySelector(".spk"))t.insertAdjacentHTML("beforeend",spk(st.say))}};voices=SY.getVoices();SY.addEventListener?.("voiceschanged",load);setTimeout(load,900);addEventListener("pagehide",hush)}

function card(){hush();queueMicrotask(when);if(st.say!==saidLast){saidLast=st.say;said=performance.now()}const c=$("#card");queueMicrotask(()=>document.documentElement.style.setProperty("--ch",c.offsetHeight+"px"));B.classList.toggle("quote",st.mode==="quote"&&st.view==="map");
 if(st.mode==="quote"){const q=st.q;c.innerHTML=`<div class="in"><p class="t">${esc(q.t)}</p><p class="by">${esc(q.a)}${q.w?` <span>· ${esc(q.w)}</span>`:""}</p><div class="foot"><button class="nx" data-a="again" aria-keyshortcuts="ArrowRight">Another${ARR}</button></div></div>`;return}
 if(isGap(st.place)){const p=P.get(st.place);c.innerHTML=`<div class="in"><p class="t">Nothing from ${esc(the(p))} yet</p><p class="none">Know a saying from there? Yours would be the first on the map.</p><div class="foot"><span></span><button class="nx" data-a="add">Add a saying from ${esc(the(p))}</button></div></div>`;return}
 const s=st.say,p=P.get(s.p);c.innerHTML=`<div class="in"><p class="meta">${st.place?`<span>${sayFlag(s,p)}${s.k} from ${esc(s.rg?s.rg+", "+p.name:the(p))}</span>`:`<button class="ov" data-a="go" title="Show ${esc(the(p))} on the map">${sayFlag(s,p)}${s.k} from ${esc(s.rg?s.rg+", "+p.name:the(p))}</button>`}${st.place?`<span>${p.s.indexOf(s)+1} of ${p.s.length}</span>`:""}</p><div class="said"><p class="t" ${langOf(s)}>${esc(s.t)}</p>${spk(s)}</div>${s.r?`<p class="rom">${esc(s.r)}</p>`:""}<dl>${s.w?`<dt>Word for word</dt><dd class="lit">${esc(s.w)}</dd>`:""}<dt>Meaning</dt><dd class="mn">${esc(s.m)}</dd></dl>${s.n?`<p class="note">${esc(s.n)}</p>`:""}<div class="foot"><button class="tiny" data-a="also">Heard it somewhere else?</button><button class="nx" data-a="again" aria-keyshortcuts="ArrowRight">Another${ARR}</button></div></div>`}
function sentence(){B.classList.toggle("close",!!st.place&&st.mode==="say");st.mode="say";/* 28 Dec (JD): quotes cut for launch; the data stays in all.json, the quote code stays dormant */const m=`<span class="lw">Sayings</span>`;
 $("#sent").innerHTML=st.mode==="say"?`${m} from ${st.place&&the(P.get(st.place))!==P.get(st.place).name?"the ":""}<button class="ddb" data-m="place" aria-haspopup="true" aria-expanded="false">${st.place?flag(st.place):""}${esc(st.place?P.get(st.place).name:"anywhere")}</button>`:`${m} about <button class="ddb" data-m="theme" aria-haspopup="true" aria-expanded="false">${esc(st.theme?st.theme.toLowerCase():"anything")}</button>`;{const a=$("#addb"),p=st.place&&P.get(st.place);a.hidden=st.mode!=="say"||st.view!=="map"||isGap(st.place);requestAnimationFrame(placeAdd);a.innerHTML=`<span class="pl" aria-hidden="true">+</span><span>Add<span class="sw"> a saying</span>${p?`<span class="frm"> from ${esc(the(p))}</span>`:""}</span>`;a.setAttribute("aria-label",p?`Add a saying from ${the(p)}`:"Add a saying")}}
const REG=[...new Set(D.places.map(p=>p.r))].sort();
// 27 Dec (JD): a small flag beside each country, as a cue for finding it. Flags from flag-icons (MIT), drawn small as webp, loaded only when shown
const FLAGS=new Set(["AD","AE","AF","AG","AI","AL","AM","AO","AR","AS","AT","AU","AW","AX","AZ","BA","BB","BD","BE","BF","BG","BH","BI","BJ","BL","BM","BN","BO","BR","BS","BT","BW","BY","BZ","CA","CD","CF","CG","CH","CI","CK","CL","CM","CN","CO","CR","CU","CV","CW","CY","CZ","DE","DJ","DK","DM","DO","DZ","EC","EE","EG","EH","ER","ES","ET","FI","FJ","FK","FM","FO","FR","GA","GB","GD","GE","GG","GH","GL","GM","GN","GQ","GR","GT","GU","GW","GY","HK","HN","HR","HT","HU","ID","IE","IL","IM","IN","IQ","IR","IS","IT","JE","JM","JO","JP","KE","KG","KH","KI","KM","KN","KP","KR","KW","KY","KZ","LA","LB","LC","LI","LK","LR","LS","LT","LU","LV","LY","MA","MC","MD","ME","MF","MG","MH","MK","ML","MM","MN","MO","MP","MR","MS","MT","MU","MV","MW","MX","MY","MZ","NA","NC","NE","NF","NG","NI","NL","NO","NP","NR","NU","NZ","OM","PA","PE","PF","PG","PH","PK","PL","PM","PN","PR","PS","PT","PW","PY","QA","RO","RS","RU","RW","SA","SB","SC","SD","SE","SG","SH","SI","SK","SL","SM","SN","SO","SR","SS","ST","SV","SX","SY","SZ","TC","TD","TG","TH","TJ","TL","TM","TN","TO","TR","TT","TV","TW","TZ","UA","UG","US","UY","UZ","VA","VC","VE","VG","VI","VN","VU","WF","WS","XK","YE","ZA","ZM","ZW"]);
// 27 Dec (JD): UK sayings tied to a region carry their nation's flag (Scotland, Wales, England). Northern Ireland has no official flag, so its sayings keep the Union flag (JD, 28 Dec)
function sayFlag(s,p){if(p.id!=="GB"||!s.rg)return flag(p.id);const r=s.rg;if(/Scotland|Scottish|Glasgow|Edinburgh|Highlands/.test(r))return flagImg("gb-sct");if(/Wales|Welsh/.test(r))return flagImg("gb-wls");if(/Northern Ireland|Belfast|Ulster/.test(r))return flag("GB");return flagImg("gb-eng")}
const flagImg=f=>`<img class="flag" src="vendor/flags/${f}.webp" alt="" width="16" height="12" loading="lazy" decoding="async">`;
function flag(id){const c=String(id||"").replace(/^x-/,"").toUpperCase();return FLAGS.has(c)?`<img class="flag" src="vendor/flags/${c.toLowerCase()}.webp" alt="" width="16" height="12" loading="lazy" decoding="async">`:""}
function openMenu(b){const m=$("#menu"),k=b.dataset.m;if(!m.hidden&&m.dataset.k===k){closeMenu();return}const it=(v,t,n,on,f="")=>`<button data-v="${esc(v)}" aria-current="${on}"><span>${f}${esc(t)}</span>${n?`<small>${n}</small>`:""}</button>`;
 m.innerHTML=k==="mode"?it("say","Sayings","idioms and proverbs",st.mode==="say")+it("quote","Quotes","by theme",st.mode==="quote"):k==="theme"?it("","Anything",Q.length,!st.theme)+THEMES.map(t=>it(t,t,Q.filter(q=>q.th===t).length,t===st.theme)).join(""):it("","Anywhere",SAY.length,!st.place)+REG.map(r=>`<h2>${esc(r)}</h2>`+D.places.filter(p=>p.r===r).sort((a,b)=>a.name.localeCompare(b.name)).map(p=>it(p.id,p.name,p.s.length,p.id===st.place,flag(p.id))).join("")).join("");
 m.dataset.k=k;m.hidden=false;b.setAttribute("aria-expanded","true");const r=b.getBoundingClientRect();m.style.left=clamp(r.left-12,16,innerWidth-m.offsetWidth-16)+"px";m.style.top=r.bottom+10+"px";(m.querySelector("[aria-current=true]")||m.firstChild).focus();openMenu.b=k}
function closeMenu(f){const m=$("#menu");if(m.hidden)return;m.hidden=true;const b=$(`[data-m="${openMenu.b}"]`);if(b){b.setAttribute("aria-expanded","false");if(f)b.focus()}}
function pickPlace(id,s){const was=st.place;st.mode="say";st.place=id||null;if(id){const p=P.get(id);if(p.s.length)st.say=s||(st.say?.p===id?st.say:p.s[0])}sentence();card();paintSel();if(st.view==="list"){rows()}
 if(id!==was||!id||!map){relight();if(id)go(placeCam(P.get(id)));else go(worldCam(was?P.get(was).at:[map?.getCenter().lng||0,20]))}else drawMarks()}
// forwards and back: through a place or a theme in order, otherwise along the trail of what's been shown
const trail={say:[],quote:[]},at={say:0,quote:0};
function along(k,cur,any,d){const t=trail[k];if(t[at[k]]!==cur){t.splice(at[k]+1);t.push(cur);at[k]=t.length-1}if(d<0){if(!at[k])return null;return t[--at[k]]}if(at[k]===t.length-1)t.push(any(cur));return t[++at[k]]}
function again(d=1){requestAnimationFrame(()=>$('#card [data-a="again"]')?.classList.add("spun"));const held=$("#card").contains(document.activeElement);step1(d);if(held)$('#card [data-a="again"]')?.focus({preventScroll:true})}
function step1(d){const turn=(l,x)=>l[(l.indexOf(x)+d+l.length)%l.length];
 if(st.mode==="quote"){const q=st.theme?turn(Q.filter(q=>q.th===st.theme),st.q):along("quote",st.q,anyQ,d);if(q){st.q=q;card()}return}
 if(isGap(st.place)){st.place=null;st.say=anySay(st.say);sentence();card();paintSel();relight();go(worldCam(P.get(st.say.p).at),1600);return}
 if(st.place){st.say=turn(P.get(st.place).s,st.say);card();drawMarks();return}
 const s=along("say",st.say,anySay,d);if(s){const was=st.say&&st.say.p;st.say=s;card();paintSel();if(s.p!==was)relight();when();go(worldCam(P.get(s.p).at),1600)}}
function act(a){if(a==="again")again();else if(a==="go")pickPlace(st.say.p,st.say);else if(a==="add")openForm(st.place||null);else if(a==="also")openAlso(st.say)}
$("#card").addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(b){b.dataset.a==="hear"?hear(b):act(b.dataset.a)}});
// left and right arrows move through sayings wherever the focus is, unless it's somewhere that needs them
addEventListener("keydown",e=>{if(!/^Arrow(Left|Right)$/.test(e.key)||e.shiftKey||e.altKey||e.ctrlKey||e.metaKey||st.view!=="map"||dlg.open||!$("#menu").hidden||e.target.closest?.("input,select,textarea"))return;e.preventDefault();e.stopPropagation();if(!e.repeat)again(e.key==="ArrowRight"?1:-1)},true);
let tx=null;$("#card").addEventListener("touchstart",e=>{tx=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});$("#card").addEventListener("touchend",e=>{if(!tx)return;const t=e.changedTouches[0],dx=t.clientX-tx[0],dy=t.clientY-tx[1];tx=null;if(Math.abs(dx)>48&&Math.abs(dx)>1.6*Math.abs(dy))again(dx<0?1:-1)},{passive:true});
$("#addb").onclick=()=>act("add");
function placeAdd(){const a=$("#addb"),c=$("#card");if(!c)return;const r=c.getBoundingClientRect();if(r.height)document.documentElement.style.setProperty("--above",(innerHeight-r.top+10)+"px");if(a.hidden)return;a.style.left=Math.max(r.left,innerWidth<=760&&innerHeight>500?20:0)+"px";a.style.bottom=(innerHeight-r.top+10)+"px"}new ResizeObserver(placeAdd).observe($("#card"));addEventListener("resize",placeAdd);
$("#sent").addEventListener("click",e=>{const m=e.target.closest("[data-m]"),a=e.target.closest("[data-a]");if(m)openMenu(m);else if(a)act(a.dataset.a)});
$("#menu").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const k=$("#menu").dataset.k,v=b.dataset.v;closeMenu();if(k==="place"){st.clk=null;pickPlace(v||null)}else if(k==="theme"){st.theme=v||null;st.q=(v?Q.filter(q=>q.th===v)[0]:anyQ());sentence();card();rows()}else{st.mode=v;st.q??=anyQ();if(v==="quote")st.place=null;sentence();card();relight();rows();if(v==="say"&&map)map.jumpTo(worldCam(P.get(st.say.p).at))}$(`[data-m="${k}"]`)?.focus()});
document.addEventListener("click",e=>{if(!e.target.closest("#menu,[data-m]"))closeMenu()});
document.addEventListener("keydown",e=>{const m=$("#menu");if(e.key==="Escape"){if(!m.hidden)closeMenu(true);else if(st.place&&st.view==="map"&&!$("#dlg").open)pickPlace(null)}if(!m.hidden&&/^Arrow(Up|Down)$/.test(e.key)){e.preventDefault();const l=[...m.querySelectorAll("button")],i=l.indexOf(document.activeElement);l[(i+(e.key==="ArrowDown"?1:-1)+l.length)%l.length].focus()}});

/* ---- list view: everything, without the map ---- */
const fold=s=>(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
function rows(){if(st.view!=="list")return;const q=fold($("#fq").value.trim()),quote=st.mode==="quote";$("#fkl").hidden=quote;let groups,n;
 if(quote){const l=Q.filter(x=>(!st.theme||x.th===st.theme)&&(!q||fold([x.t,x.a,x.w,x.th].join(" ")).includes(q)));n=l.length;groups=THEMES.map(t=>[t,t,l.filter(x=>x.th===t)])}
 else{const pl=st.place&&!isGap(st.place)?st.place:"",k=$("#fk").value,l=SAY.filter(s=>(!pl||s.p===pl)&&(!k||s.k===k)&&(!q||fold([s.t,s.r,s.w,s.m,s.n,s.rg,P.get(s.p).name].join(" ")).includes(q)));n=l.length;groups=[...D.places].sort((a,b)=>a.name.localeCompare(b.name)).map(p=>[p.id,p.name,l.filter(s=>s.p===p.id)])}
 groups=groups.filter(g=>g[2].length);$("#count").textContent=n?`${n} ${quote?(n===1?"quote":"quotes"):(n===1?"saying":"sayings")}${quote?"":` from ${groups.length} ${groups.length===1?"place":"places"}`}`:"Nothing matches that yet. Try another word, or add the one you were looking for.";
 $("#jump").innerHTML=groups.length>1?groups.map(g=>`<li><a href="#g-${g[0]}">${esc(g[1])}</a></li>`).join(""):"";
 $("#rows").innerHTML=groups.map(g=>`<section class="grp" aria-labelledby="g-${g[0]}"><h2 id="g-${g[0]}" tabindex="-1">${esc(g[1])} <small>${g[2].length}</small></h2><ul>${g[2].map(s=>quote?`<li><p class="s">${esc(s.t)}</p><p>${esc(s.a)}${s.w?`<br><span class="k">${esc(s.w)}</span>`:""}</p></li>`:`<li><div><p class="s" ${langOf(s)}>${esc(s.t)}</p>${s.r?`<p class="rom">${esc(s.r)}</p>`:""}<p class="k">${s.k}${s.n?" · "+esc(s.n):""}</p></div><div>${s.w?`<p>“${esc(s.w.replace(/\.$/,""))}”</p>`:""}<p>${esc(s.m)}</p></div><button class="glb" data-s="${s.id}" title="See it on the map" aria-label="See it on the map: ${esc(s.t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.3 3.8 8.5s-1.2 6.1-3.8 8.5M12 3.5c-2.6 2.4-3.8 5.3-3.8 8.5s1.2 6.1 3.8 8.5"/></svg></button></li>`).join("")}</ul></section>`).join("")}
$("#filters").addEventListener("input",rows);$("#filters").addEventListener("submit",e=>e.preventDefault());
$("#jump").addEventListener("click",e=>{const a=e.target.closest("a");if(!a)return;e.preventDefault();const h=document.getElementById(a.hash.slice(1));h.scrollIntoView({behavior:reduce?"auto":"smooth"});h.focus({preventScroll:true})});
$("#rows").addEventListener("click",e=>{const b=e.target.closest("[data-s]");if(b){const s=SAY.find(x=>x.id===b.dataset.s);setView("map");st.place=null;pickPlace(s.p,s)}});
function setView(v,quiet){st.view=v;B.classList.toggle("list",v==="list");$("#vmap").setAttribute("aria-pressed",v==="map");$("#vlist").setAttribute("aria-pressed",v==="list");try{localStorage.sayingsView=v}catch{}
 if(v==="list"){if(isGap(st.place)){st.place=null;relight()}rows();if(!quiet)scrollTo(0,0)}else scrollTo(0,0);sentence();card();if(v==="map"&&map){map.resize();map.jumpTo(st.place?placeCam(P.get(st.place)):worldCam(P.get(st.say.p).at));drawMarks()}if(location.hash==="#list"&&v==="map")history.replaceState(null,"",location.pathname+location.search);else if(v==="list")try{history.replaceState(null,"","#list")}catch{};if(reduce)paintSky(0)}
function setLights(v){LM=v;$("#lwords").setAttribute("aria-pressed",v==="words");$("#ldots").setAttribute("aria-pressed",v==="scatter");try{localStorage.sayingsLights=v}catch{}map&&map.triggerRepaint()}setLights(LM);$("#lwords").onclick=()=>setLights("words");$("#ldots").onclick=()=>setLights("scatter");
$("#vmap").onclick=()=>setView("map");$("#vlist").onclick=()=>setView("list");$("#skip").onclick=e=>{e.preventDefault();setView("list");$("#list").focus()};

/* ---- submissions ---- */
// 27 Dec (JD): optional email. Updates only with the box ticked; an email alone is used just to say the saying is live
function okMail(f,err){const m=f.querySelector("[name=email]"),u=f.querySelector("[name=updates]");if(m.value.trim()&&!m.checkValidity()){err.textContent="That email doesn't look quite right. Check it, or leave it blank.";err.hidden=false;m.focus();return false}if(u.checked&&!m.value.trim()){err.textContent="Add your email so we can send you updates, or untick the box.";err.hidden=false;m.focus();return false}return true}
const dlg=$("#dlg");function openForm(id){$("#sub").hidden=false;$("#done").hidden=true;$("#s-err").hidden=true;if(id){$("#s-place").value=P.get(id).name;$("#s-where").value=""}else{$("#s-place").value="";$("#s-where").value=""}dlg.showModal();(id?$("#s-where"):$("#s-place")).focus()}
$("#s-x").onclick=$("#d-x").onclick=()=>dlg.close();
// 28 Dec (JD): clicking the map around a form closes it, like Close. Only a click that starts and ends outside the card counts, so dragging to select text doesn't
for(const d of [$("#dlg"),$("#dlg2")]){let down=false;const out=e=>{const r=d.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom};d.addEventListener("pointerdown",e=>{down=e.target===d&&out(e)});d.addEventListener("click",e=>{if(down&&e.target===d&&out(e))d.close();down=false})}
// "Heard it somewhere else?": someone says it where they're from too, or thinks we've put it in the wrong place. Read before anything changes
const dlg2=$("#dlg2");let alsoS=null;
function openAlso(sy){if(!sy)return;alsoS=sy;const p=P.get(sy.p),where=sy.rg?sy.rg+", "+p.name:the(p);const f=$("#alsof");f.reset();f.hidden=false;$("#a-done").hidden=true;$("#a-err").hidden=true;
 $("#a-say").textContent=`“${sy.t}”, listed as from ${where}.`;$("#a-pl").textContent=where;f.saying_id.value=sy.id;f.saying_text.value=sy.t;f.listed_place.value=where;dlg2.showModal();f.querySelector("[name=kind]").focus()}
$("#a-x").onclick=()=>dlg2.close();$("#a-dx").onclick=()=>dlg2.close();
$("#alsof").addEventListener("submit",async e=>{e.preventDefault();const f=e.target,err=$("#a-err"),c=$("#a-country");err.hidden=true;
 if(!c.value.trim()){err.textContent="Just tell us which country, and that's enough.";err.hidden=false;c.focus();return}
 if(!okMail(f,err))return;
 if(!CONFIG.formEndpoint){err.textContent="Preview only: the form isn't connected yet, so nothing was sent.";err.hidden=false;return}
 const b=f.querySelector("[type=submit]"),too=f.kind.value==="said_there_too";b.disabled=true;
 try{const r=await fetch(CONFIG.formEndpoint,{method:"POST",body:new FormData(f),headers:{Accept:"application/json"}});if(!r.ok)throw 0;
  $("#a-donet").textContent=too?`If it checks out, “${alsoS.t}” will show up there too.`:`We'll look into where “${alsoS.t}” really comes from, and move it if we've got it wrong.`;f.hidden=true;$("#a-done").hidden=false;$("#a-done h2").focus()}
 catch{err.textContent="That didn't send. Your words are still here, so please try again in a moment.";err.hidden=false}b.disabled=false});
$("#sub").addEventListener("submit",async e=>{e.preventDefault();const f=e.target,err=$("#s-err"),miss=["#s-place","#s-text","#s-mean"].map($).find(i=>!i.value.trim());err.hidden=true;if(miss){err.textContent="Add the country, the saying and what it means, and that's all we need.";err.hidden=false;miss.focus();return}if(!okMail(f,err))return;
 if(!CONFIG.formEndpoint){err.textContent="Preview only: the form isn't connected yet, so nothing was sent.";err.hidden=false;return}
 const b=f.querySelector("[type=submit]");b.disabled=true;try{const r=await fetch(CONFIG.formEndpoint,{method:"POST",body:new FormData(f),headers:{Accept:"application/json"}});if(!r.ok)throw 0;$("#donet").textContent=`“${$("#s-text").value.trim()}” is in the pile to read. If it checks out, it'll go on the map.`;{const q=$("#s-place").value.trim().toLowerCase().replace(/^the /,""),p=[...P.values()].find(p=>p.name.toLowerCase()===q);if(p)mine.add(p.id)}f.reset();f.hidden=true;$("#done").hidden=false;$("#done h2").focus()}catch{err.textContent="That didn't send. Your words are still here, so please try again in a moment.";err.hidden=false}b.disabled=false});

if(CONFIG.preview&&!(window.top!==window&&innerWidth<760)){const w=document.createElement("div");w.className="prev";w.innerHTML=`<label>Light <select id="hold"><option value="">Right now</option><option value="dawn">Dawn</option><option value="noon">Midday</option><option value="dusk">Dusk</option><option value="night">Night</option></select></label>${matchMedia("(prefers-reduced-transparency:reduce)").matches?'<label>Glass <select id="gls"><option value="1">Show it</option><option value="">My device setting</option></select></label>':''}<label>Accent <select id="acc">${Object.entries(ACCENTS).filter(([k])=>k!=="copper").map(([k,a])=>`<option value="${k}"${k===accent?" selected":""}>${a.name}</option>`).join("")}</select></label><label>Borders <select id="brd"><option value="">Hide</option><option value="1">Show</option></select></label><label>New sayings <select id="exn"><option value="1">Example pulses</option><option value="">None yet</option></select></label>`;if(window.top===window)w.insertAdjacentHTML("beforeend",'<a class="tiny" href="compare.html">Desktop and phone side by side</a>');document.querySelector(".credit .me").before(w);w.querySelector("#hold").onchange=e=>{hold=e.target.value;relight()};B.classList.add("showglass");w.querySelector("#acc").onchange=e=>{setAccent(e.target.value);tinted="";relight();map&&map.triggerRepaint()};w.querySelector("#brd").onchange=e=>{BORD=!!e.target.value;setBorders()};w.querySelector("#exn").onchange=e=>{example=!!e.target.value;freshReset()};const gs=w.querySelector("#gls");if(gs)gs.onchange=e=>B.classList.toggle("showglass",!!e.target.value);}
/* ---- splash (28 Dec, JD): "Sayings" and its line rise out of mist, hold, then dissolve while the world sharpens behind them. Once a visit; tap or any key skips ---- */
const splash=(()=>{const el=$("#splash");if(!el)return null;let seen=false;try{seen=!CONFIG.preview&&sessionStorage.sayingsSplash==="1";sessionStorage.sayingsSplash="1"}catch{}
 if(seen){el.remove();return null}
 const IN=2800,HOLD=1300,MAX=7000,t0=performance.now();let ready=false,gone=false;
 const leave=()=>{if(gone)return;gone=true;el.classList.add("sp-out");setTimeout(()=>el.remove(),2300)};
 const check=()=>{const e=performance.now()-t0;if(e>=IN+HOLD&&(ready||e>=MAX))leave();else if(!gone)setTimeout(check,120)};
 el.addEventListener("click",leave);addEventListener("keydown",leave,{once:true});
 requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add("sp-in")));setTimeout(check,IN+HOLD);
 return{ready(){ready=true}}})();
/* ---- start ---- */
sentence();card();paintSky(0);when();B.classList.toggle("dark",cur.m.d>.5);B.classList.toggle("night",L.map==="dark");
let want="map";try{want=localStorage.sayingsView||"map"}catch{}if(location.hash==="#list")want="list";if(location.hash==="#map")want="map";if(want==="list")setView("list",true);
let last=0;const loop=t=>{if(!document.hidden){if(t-last>40){last=t;paintSky(t)}if(!map?.isMoving())drawMarks()}requestAnimationFrame(loop)};if(!reduce)requestAnimationFrame(loop);
await basemap();
try{map=new maplibregl.Map({container:"map",style:styleFor(),...worldCam(P.get(st.say.p).at),attributionControl:false,minZoom:-2,maxZoom:7,transformConstrain:keepIn,maxPitch:65,dragRotate:true,canvasContextAttributes:{preserveDrawingBuffer:true,antialias:true},renderWorldCopies:false});map.jumpTo(worldCam(P.get(st.say.p).at))}
catch(e){console.warn(e);setView("list",true);$("#vmap").disabled=true;return}
window.sayings={map,st,setShift:h=>{shift=h;relight(false)},pickPlace,setView,setHold:(h,anim)=>{hold=h;relight(!!anim)}};
map.keyboard.enable();map.on("load",()=>{splash?.ready();addProbe();tint();paintSel();map.triggerRepaint();const t0=performance.now();const g=n=>{grow=reduce?1:1-Math.pow(1-clamp((n-t0)/1500,0,1),3);drawMarks();if(grow<1)requestAnimationFrame(g)};map.once("render",()=>requestAnimationFrame(g));ready=true});
map.on("render",()=>{drawMarks();if(reduce)paintSky(0)});
const tip=$("#tip");let hv=null;map.on("mousemove",e=>{const o=hit(e.point.x,e.point.y),f=map.getLayer("sh")?map.queryRenderedFeatures(e.point,{layers:["sh","oh"]})[0]:0,id=o?.p.id||f?.properties.id||null;if(id!==hv){if(hv&&map.getSource("shapes"))map.setFeatureState({source:srcOf(hv),id:hv},{hov:false});if(id)map.setFeatureState({source:srcOf(id),id},{hov:true});hv=id}map.getCanvas().style.cursor=id?"pointer":"grab";tip.hidden=!id;if(id){const p=P.get(id);tip.textContent=o?.s&&(st.place===id)?o.s.t:p.s.length?`${p.name} · ${p.s.length} sayings`:`${p.name} · nothing yet`;{const w=tip.offsetWidth/2+8;tip.style.left=clamp(e.point.x,w,Math.max(w,innerWidth-w))+"px"};tip.style.top=e.point.y+"px"}});
map.getCanvas().addEventListener("mouseleave",()=>tip.hidden=true);
map.on("click",e=>{const o=hit(e.point.x,e.point.y),f=map.queryRenderedFeatures(e.point,{layers:["sh","oh"]})[0];const was=st.clk?.ll;st.clk={id:o?.p.id||f?.properties.id,ll:[e.lngLat.lng,e.lngLat.lat]};if(st.clk.id&&st.clk.id===st.place){const z0=was?ZT[st.place]?.(was[0],was[1])?.[0]:null,z1=zoneOf(P.get(st.place)).tz;if(z0!==z1){relight();when()}}if(o){if(st.place===o.p.id||o.w)st.dot=o.s;pickPlace(o.p.id,(st.place===o.p.id||o.w)&&o.s?o.s:undefined)}else if(f)pickPlace(f.properties.id)});
// pinch or scroll right out and the globe settles upright, back to sayings from anywhere
let byHand=-1e9,rest;const hand=()=>{byHand=performance.now()},box=map.getCanvasContainer();box.addEventListener("wheel",hand,{passive:true});box.addEventListener("touchmove",e=>{if(e.touches.length>1)hand()},{passive:true});box.addEventListener("keydown",e=>{if(e.key==="-")hand()});
map.on("moveend",()=>{clearTimeout(rest);rest=setTimeout(()=>{const c=map.getCenter(),to=worldCam([c.lng,c.lat],true);if(performance.now()-byHand>8000||map.isMoving()||map.getZoom()>floor(c.lat)+.12||!st.place&&Math.abs(map.getPitch()-to.pitch)<.5&&Math.abs(map.getPadding().bottom-to.padding.bottom)<1)return;if(st.place){st.place=null;sentence();card();paintSel();relight()}go(to,700)},160)});
let rz;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{if(st.view==="map")map.jumpTo(st.place?placeCam(P.get(st.place)):worldCam(P.get(st.say.p).at))},150)});
setInterval(()=>relight(),60000);
})();
