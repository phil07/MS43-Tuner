/* Demo ohne Auto: nachgebildete Steuergeräte (MS43, GS8.60.4 und einige andere) mit derselben Schnittstelle wie die Android-Seite.
   Alle Zahlen sind ausgedacht. Solange die Demo läuft, ist window.DEMOAN gesetzt, dann wird nichts dauerhaft gespeichert. */
window.DEMO=ev=>{
let an=false,art='aus',t0=Date.now();const hx=a=>a.map(x=>(x&255).toString(16).padStart(2,'0')).join('').toUpperCase(),rahmen=(ad,st,d=[])=>{const f=[ad,d.length+4,st,...d];return hx([...f,f.reduce((a,b)=>a^b)])},w=v=>{v=Math.max(0,Math.min(65535,Math.round(v)));return[v>>8,v&255]},by=v=>Math.max(0,Math.min(255,Math.round(v)));
const pf=c=>DS2.FP.findIndex(f=>f.startsWith(c));let F=[[pf('67'),[0x88,0,3]],[pf('0E'),[0x41,0,1]]],g91=[1,...w((.31+131.072)/.004),...w(52.4/.00152587890625),...w((.27+131.072)/.004),...w(51.9/.00152587890625),1,1],g92=[...w(2300),...Array(25).fill(0)],mess=0;
/* Fahrzustand: aus, Leerlauf oder eine sich wiederholende Fahrt */
function zu(){const s=(Date.now()-t0)/1000,r=(a,f)=>Math.sin(s*f)*a;if(art==='aus')return{n:0,v:0,p:0,l:0,mf:0,z:0,g:0};if(art==='leer')return{n:680+r(12,3)+r(6,7.3),v:0,p:0,l:118+r(3,2),mf:15+r(.6,2),z:11+r(1.5,4),g:0};
 const x=s%24,G=[[0,1.2],[4,2.1],[8,2.9],[13,4]],i=G.findIndex((_,j)=>x<(G[j+1]?.[0]??24)),a=G[i][0],b=G[i+1]?.[0]??24,q=(x-a)/(b-a),last=x<19?1:.25,k=[27,15,10.4,7.4][i],n=2600+q*2900*(i===3?.35:1);return{n,v:n/k/3.4*1.28,p:last*78,l:last*560+60,mf:n*(last*560+60)*6/2/1e6*60,z:last>.5?22+r(1.5,5):34,kn:last>.5&&n>4200?2.25:0,g:i+1}}
function m03(){const z=zu(),b=Array(41).fill(0),s=(i,v)=>{const[x,y]=w(v);b[i]=x;b[i+1]=y},warm=z.n?96:62;s(0,z.n);b[2]=by(z.v);s(3,z.p/.0018311);s(5,(z.p*.95+2)/.0018311);s(7,z.mf*4);b[9]=by((24+48)/.75);b[10]=by((warm+48)/.75);b[11]=by((warm+2+48)/.796);b[12]=by((warm-28+48)/.75);b[13]=by((72-z.z)/.375);s(14,z.n?(z.l/85+.6)/.0053333:0);b[20]=by((z.n>1500?88-60:120-60)/.375);b[21]=by((-60+105)/.375);
 s(23,(50+Math.sin(Date.now()/700)*2)/.0015259);s(25,(50+Math.cos(Date.now()/800)*2)/.0015259);s(31,z.l/.0212);b[37]=0;s(38,1002/.08292);b[40]=by((z.n?13.9:12.3)/.10156);return b}
const zw=()=>{const z=zu();return[0,0,0,0,0,z.kn||0].map(k=>by((72-z.z+k)/.375))};
const mem=a=>{const d=a-0xED08E;if(d>=0&&d<22*DS2.FP.length)return d%22?0:parseInt(DS2.FP[d/22].slice(0,2),16);if(a===0x401BB)return F.length;if(a>=0x41974&&a<0x41974+162)return F[a-0x41974]?.[0]??0;const o=a-0x411DA;if(o>=0&&o<12*162){const f=F.find(x=>x[0]===Math.floor(o/12));return f?f[1][o%12]||0:0}return a>=0x70042&&a<0x70048?'430069'.charCodeAt(a-0x70042):0};
function motor(p){const A=d=>rahmen(0x12,0xA0,d),nein=()=>rahmen(0x12,0xB0);if(p==='00')return A([...'1437806110130'].map(c=>c.charCodeAt(0)));if(p==='0B03')return A(m03());if(p==='060000FBAB06')return A(zw());
 if(p==='0B91')return A(g91);if(p==='0B90')return A([160,160,0,0,0,160,120,120,0,0,0,120]);if(p==='0B92')return A(g92);if(p==='0B93')return A([0x80,0]);
 if(p.startsWith('0600')&&p.length===12){const a=parseInt(p.substr(4,6),16),n=parseInt(p.substr(10,2),16);return n>123?nein():A(Array.from({length:n},(_,i)=>mem(a+i)))}
 if(p==='05'){F=[];return A([])}if(p==='430400'){g91=[1,...w(32768),...w(32768),...w(32768),...w(32768),1,1];return A([])}if(p==='430200'){g92=Array(27).fill(0);return A([])}if(p.startsWith('43')||p.startsWith('23')||p.startsWith('91'))return A([]);
 if(p.startsWith('22')){mess=0;return A([0])}if(p==='2BA0'||p==='2BA1')return A(++mess<4?[0,0,0]:[6,p==='2BA0'?24:27,p==='2BA0'?21:23]);if(p==='2B05')return A([0,...[18,22,41,19,24,20].flatMap(x=>w(x+Math.random()*6)),...Array(12).fill(0)]);return rahmen(0x12,0xFF)}
/* Getriebe: Adaptionen im angelernten Zustand */
const PR=EGS.PR[0],K={};for(const[a,v]of PR.s){K[a]=v>>8;K[a+1]=v&255}let GM={...K},GF=[1,0x32,0x81,2,0x31,0x98,0x98,0x98,0x5E,0x3F,...Array(10).fill(0)];const setz=(a,v)=>{GM[a]=v&255};[-3,-2,-4,-2,0,-1,-3,-5,-2,1,0,-2,-4,-3,-1].forEach((v,i)=>setz(PR.w.ue+i,v));[2,5,3,4,1,6].forEach((v,i)=>setz(PR.w.sd+i*3,v));setz(PR.w.fd+1,4);setz(PR.w.wk+1,18);
const AN={0x56:[0],0x80:[0],0xA4:[0],0x5B:[1,10,0,1],0xD0:[0],0x44:[0]};
function getr(p){const A=d=>rahmen(0x32,0xA0,d);if(p==='00')return A([1,0x42,0x36]);if(p==='04')return A(GF);if(p==='05'){GF=[0];return A([])}if(p==='43'){GM={...K};return A([])}
 if(p==='0B03'){const z=zu(),b=Array(33).fill(0),I=[3.665,1.999,1.407,1,.742];let ab=0,tu=z.n*32/34,n=z.n,s=0;
  /* Fahrt: Abtrieb steigt stetig, beim Gangwechsel gleitet die Turbine in 0,5 s auf die neue Übersetzung; ab dem 3. Gang Wandler zu */
  if(z.g){const x=(Date.now()-t0)/1000%24,Q=[[0,350],[4,1400],[8,2450],[13,3600],[19,4300],[24,2500]],i=Q.findIndex((q,k)=>x<Q[k+1][0]),a=[0,4,8,13][z.g-1],y=Math.min(1,(x-a)/.5);ab=Q[i][1]+(Q[i+1][1]-Q[i][1])*(x-Q[i][0])/(Q[i+1][0]-Q[i][0]);tu=ab*(z.g>1?I[z.g-2]+(I[z.g-1]-I[z.g-2])*y:I[0]);s=z.g>1&&y<1;n=tu+(z.g<3||s?260:20)}
  b[0]=by(n/32);b[1]=by(tu/32);b[2]=by(ab/32);b[3]=by(z.p*1.4);b[4]=by(z.p>30?48:5);b[21]=s?128:0;b[5]=by((z.n?96:62)+48);b[6]=by((z.n?82:55)+55);b[7]=by((z.n?13.9:12.3)/.08);b[18]=z.g?0x2C:0xDC;b[20]=z.g<<5;return A(b)}
 if(p.startsWith('0604FF')){const a=parseInt(p.substr(6,4),16),n=parseInt(p.substr(10,2),16);return A(Array.from({length:n},(_,i)=>GM[a+i]??0))}return rahmen(0x32,p.startsWith('06')?0xB0:0xFF)}
const aw=(id,t,e)=>setTimeout(()=>{if(an)ev('res',{id,t:t||'',e})},22);
return{perm:()=>true,btOn:()=>true,isOpen:()=>an,usbName:()=>'Demo',paired:()=>'[]',scan(){},askPerm(){},useLline(){},cmd(id){aw(id,'',"In der Demo nicht verfügbar")},
 connect(){an=true;setTimeout(()=>ev('state',{s:'open'}),250)},close(){an=false},
 ds2(id,p){aw(id,motor(p))},ds2a(id,ad,p){const t=ad===0x32?getr(p):AN[ad]?p==='00'?rahmen(ad,0xA0,[1,2,3]):p==='04'?rahmen(ad,0xA0,AN[ad]):rahmen(ad,0xFF):'';aw(id,t,t?undefined:'keine Antwort')},
 zustand(x){if(x){art=x;t0=Date.now()}return art}}};
