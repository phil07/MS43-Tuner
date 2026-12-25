/* MS43 Sim Teil 2: Leistung + Fahrtsimulation (MT/AT ZF 5HP19). Verhaltensmodell, keine ECU-/TCM-Emulation. */
(()=>{
const V2='2.0',IG='ip_iga_ron_98_pl_ivvt__n__maf',FL='ip_ti_fl__n';
const cs=document.createElement('style');cs.textContent=`
canvas{width:100%;display:block;margin:18px 0 10px}
.lgd{display:flex;gap:12px;flex-wrap:wrap;font-size:11.5px;color:var(--m)}
.lgd i{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:5px;vertical-align:middle}
.nt{font-size:11.5px;color:var(--m);margin-top:8px}`;
document.head.append(cs);
const host=document.getElementById('x2')||document.querySelector('main'),sec=document.createElement('div');sec.style.cssText='display:grid;gap:14px';
sec.innerHTML=`<section class="cd"><h2>Auto und Sprit <small id="sfz"></small></h2>
<div class="lb">Getriebe</div><div class="sg wd" id="gb"><button data-g="MT">Schaltgetriebe</button><button data-g="AT">Automatik</button></div><div id="sgt" style="display:none"><div class="lb">Automatik schaltet nach</div><div class="sg wd" id="sgq"><button data-q="n">Meine BIN</button><button data-q="o">Original</button></div><div class="sg wd" id="sgp" style="margin-top:8px"><button data-p="D">D</button><button data-p="S">S (Sport)</button></div></div><div class="hint" id="sgh" style="margin-top:8px;display:none">Öffne unter Patches → Automatikgetriebe deine Getriebe-BIN. Dann schaltet die Automatik hier so, wie du sie abgestimmt hast.</div>
<div class="lb">Felgen<span id="sfr"></span></div><div class="sg wd" id="sf"></div>
<div class="lb">Sprit</div><div class="sg wd" id="so"><button data-o="95">Super 95</button><button data-o="98">Plus 98</button><button data-o="102">102 Oktan</button></div><div class="hint" id="soh" style="margin-top:10px"></div></section>
<section class="cd"><h2>Leistung und Drehmoment <small>Vollgas, gestrichelt das Original</small></h2>
<div class="st4" id="ps"></div><canvas id="pc"></canvas><div class="lgd"><span><i style="background:var(--a)"></i>Drehmoment Nm</span><span><i style="background:var(--a2)"></i>Leistung kW</span></div></section>
<section class="cd"><h2>Probefahrt <small>Berechnetes Verhalten auf einer Strecke</small></h2>
<div class="ch2" id="sp"><button data-p="st" class="on">Stadt</button><button data-p="ul">Landstraße</button><button data-p="ab">Autobahn</button><button data-p="vl">Vollgas</button><button data-p="ks">Kaltstart</button><button data-p="mi">Gemischt</button></div>
<div class="row"><button id="go" class="pr">Berechnen</button></div>
<div id="sv" style="margin-top:12px"></div><div class="wl" id="sw"></div>
<div class="st4" id="ss" style="margin-top:12px"></div><canvas id="tc"></canvas>
<div class="lgd"><span><i style="background:var(--a)"></i>Lambda</span><span><i style="background:var(--a2)"></i>Leistung</span><span><i style="background:var(--ok)"></i>Last</span><span><i style="background:#a4a8af"></i>Tempo</span><span><i style="background:rgba(229,128,128,.6);height:10px"></i>kritisch</span><span><i style="background:rgba(222,176,106,.5);height:10px"></i>Achtung</span></div>
<details><summary class="hint">Wie wird gerechnet?</summary><div class="nt">Verhaltensmodell, keine echte Steuergeräte- oder Getriebe-Emulation. Drehzahl- und Lastachsen kommen aus der BIN (über die Achsen-Verknüpfung der XDF). Der Serienzustand folgt den Werksangaben des erkannten Motors (M54B22, M54B25, M54B30, M52TUB28). Änderungen an Zündung, Gemisch und VANOS bei Vollgas werden mit den Motortabellen gerechnet, die BMW in der BIN hinterlegt hat (Füllung, Moment, Reibung, Zündwirkungsgrad). Fahrzeug: E39 Limousine mit dem erkannten Motor. Höchsttempo mit Serienzustand, 16 Zoll und Super Plus ist auf die Werksangabe abgeglichen, Änderungen daran sind gerechnet. Tempo- und Drehzahlbegrenzer kommen aus der BIN. Felgen: Abrollumfang aus der Reifengröße, Gewichte sind typische Werte. Sprit: Mit Super 95 regelt das Steuergerät zwischen den Kennfeldern für 98 und 91 Oktan; mehr Oktan als 98 bringt nur mit mehr Zündung etwas.</div></details></section>`;
host.append(sec);
const fm=n=>maps.find(m=>m.t===n);
const BC=[[800,190],[1000,215],[1500,245],[2000,265],[2500,285],[3000,300],[3500,300],[4000,292],[4500,286],[5000,281],[5500,278],[5900,275],[6200,262],[6500,245],[6800,220],[7200,190],[8000,110]];
const tb0=r=>{if(r<=BC[0][0])return BC[0][1];for(let i=1;i<BC.length;i++)if(r<=BC[i][0]){const[a,x]=BC[i-1],[b,y]=BC[i];return x+(y-x)*(r-a)/(b-a)}return 110};
/* KAL = Abgleich aus eigenen Messfahrten (mess.js): Faktor je Drehzahl und Gewicht */
let KAL=null;const tbW=r=>tb0(r)*ekf(r),tb=r=>tbW(r)*(KAL?KAL.f(r):1);
function ri(m,r){const A=m.Y,n=m.r;if(A.u==='rpm'&&A.o!=null){const v=[...Array(n).keys()].map(i=>lab(A,i));if(v.every(isFinite)){if(r<=v[0])return 0;for(let i=1;i<n;i++)if(r<=v[i])return i-1+(r-v[i-1])/((v[i]-v[i-1])||1);return n-1}}return Math.max(0,Math.min(n-1,(r-600)/6200*(n-1)))}
const FLC=m=>{const c=[];if(m.X.u===LU)for(let k=0;k<m.c;k++)if(lab(m.X,k)>=LT*1.25)c.push(k);return c.length?c:[...Array(Math.min(4,m.c)).keys()].map(k=>m.c-1-k)};
function rowv(m,r,fn){const f=ri(m,r),a=Math.floor(f),b=Math.min(m.r-1,a+1),w=f-a;return fn(a)*(1-w)+fn(b)*w}
/* Zündung bei Vollgas gegenüber dem Original mit 98 Oktan. B = O oder W. Bei 95 Oktan liegt die Klopfgrenze zwischen den
   Kennfeldern für 98 und 91 (3/7 des Wegs); mehr als diese Grenze nimmt die Klopfregelung wieder weg. */
let OK=98;const IG91='ip_iga_ron_91_pl_ivvt__n__maf';
function igD(B,r){const m=fm(IG);if(!m||!O)return 0;const n=fm(IG91),C=FLC(m);return rowv(m,r,R=>{let s=0,k=0;for(const c of C){const i=R*m.c+c,o=P(O,m,i),w=P(B,m,i);if(!isFinite(o)||!isFinite(w))continue;let d=w-o;
if(OK<98){const t=n&&n.r*n.c>i?P(O,n,i):NaN,g=isFinite(t)?Math.min(0,t-o)*3/7:-2;d=Math.min(d,g)}s+=d;k++}return k?s/k:0})}
/** Hat die Abstimmung bei Vollgas mehr Zündung als das Original? (unabhängig vom gewählten Sprit) */
function mehrZ(){const o=OK;OK=98;let m=0;for(let r=2000;r<=6500;r+=250)m=Math.max(m,igD(W,r));OK=o;return m>.3}
function lam(B,r){const m=fm(FL);if(!m||!B)return 1/1.1;const v=rowv(m,r,R=>P(B,m,R*m.c));return isFinite(v)&&v>-.5?1/(1+v):1/1.1}
const gL=l=>1-1.5*(l-.88)**2;
/* ohne Motortabellen in der BIN: nur Zündung und Gemisch, Wirkungsgrad der Zündung nach BMW-Tabelle */
const tf=(g,lo,lt)=>MOTOR.wirk(g)*gL(lt)/gL(lo);
/** Vollgas je 100 U/min: f = Moment jetzt, f0 = Moment Original, beide gegenüber der Werkskurve (98 Oktan) */
let MD=null;function prep(){const a=[];MD=O&&W?MOTOR.bau(W,OK,tb):null;if(MD){for(let n=0;n<=80;n++){const r=Math.max(500,n*100),w=MD.punkt(r,1),o=MD.orig(r,1),b=tb(r);a.push({g:w.g,g0:o.g,lo:o.lam,lt:w.lam,f:w.T/b,f0:o.T/b,l:w.l})}return a}
for(let n=0;n<=80;n++){const r=n*100,g=igD(W,r),g0=igD(O,r),lo=lam(O,r),lt=lam(W,r);a.push({g,g0,lo,lt,f:tf(g,lo,lt),f0:tf(g0,lo,lo)})}return a}
const at=(T,r)=>T[Math.max(0,Math.min(80,Math.round(r/100)))];
function cv(c,h){const d=devicePixelRatio||1,w=c.clientWidth||600;c.width=w*d;c.height=h*d;c.style.height=h+'px';const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.font='11px system-ui';return[x,w,h]}
function ln(x,A,X,Y,col,lw,dash){x.beginPath();A.forEach((v,i)=>{i?x.lineTo(X(i),Y(v)):x.moveTo(X(i),Y(v))});x.strokeStyle=col;x.lineWidth=lw;x.setLineDash(dash||[]);x.stroke();x.setLineDash([])}
function grid(x,w,h,p,n){x.strokeStyle='#242a37';x.lineWidth=1;for(let i=0;i<=n;i++){const y=p.t+(h-p.t-p.b)*i/n;x.beginPath();x.moveTo(p.l,y);x.lineTo(w-p.r,y);x.stroke()}}
const tile=(k,v)=>`<div><small>${k}</small><b>${v}</b></div>`;
function pcurve(){const T=prep(),R=[],to=[],tt=[],po=[],pt=[];
for(let r=1000;r<=6500;r+=100){const e=at(T,r),b=tb(r);R.push(r);to.push(b*e.f0);tt.push(b*e.f);po.push(b*e.f0*r/9549);pt.push(b*e.f*r/9549)}
const[x,w,h]=cv($('pc'),220),p={l:38,r:38,t:12,b:22},hiN=Math.max(...tt,...to)*1.12,hiK=Math.max(...pt,...po)*1.12,loN=Math.max(0,Math.min(150,Math.floor(Math.min(...tt,...to)/25)*25)),n=R.length;
grid(x,w,h,p,4);const X=i=>p.l+(w-p.l-p.r)*i/(n-1),YN=v=>h-p.b-(h-p.t-p.b)*(v-loN)/(hiN-loN),YK=v=>h-p.b-(h-p.t-p.b)*v/hiK;
x.fillStyle='#969ba4';for(let r=1000;r<=6500;r+=1000)x.fillText(r,X((r-1000)/100)-10,h-6);
for(let i=0;i<=4;i++){x.fillText(Math.round(loN+(hiN-loN)*(4-i)/4),4,p.t+(h-p.t-p.b)*i/4+3);x.fillText(Math.round(hiK*(4-i)/4),w-p.r+6,p.t+(h-p.t-p.b)*i/4+3)}
ln(x,po,X,YK,'#786d57',2,[4,4]);ln(x,pt,X,YK,'#d3bd93',2.5);ln(x,to,X,YN,'#5b6675',2,[4,4]);ln(x,tt,X,YN,'#8ab6e8',2.5);
const mN=Math.max(...tt),mN0=Math.max(...to),mK=Math.max(...pt),mK0=Math.max(...po),sg=v=>(v>=0?'+':'')+v.toFixed(1);
const lmx=Math.max(...T.slice(30,66).map(e=>e.lt)),gmx=Math.max(...T.slice(10,70).map(e=>e.g));
$('ps').innerHTML=tile('Drehmoment',`${mN.toFixed(0)} <small>Nm</small>`)+tile('Leistung',`${mK.toFixed(0)} <small>kW<br>${(mK*1.36).toFixed(0)} PS</small>`)+tile('Gewinn',`${sg(mN-mN0).replace('.0','')} <small>Nm<br>${sg(mK-mK0)} kW</small>`);
return{dN:mN-mN0,lmx,gmx}}
const K2=[[0,0],[8,50],[20,50],[26,0],[30,0],[38,50],[50,30],[56,0],[60,0]];
const PR={st:{d:60,k:K2},ul:{d:90,k:[[0,0],[15,100],[40,100],[50,70],[60,100],[85,100],[90,90]]},ab:{d:120,v0:100,k:[[0,100],[20,180],[50,180],[60,130],[80,200],[110,200],[120,180]]},vl:{d:160,full:1,k:[[0,0]]},ks:{d:120,cold:1,k:[[0,0],[10,0],[20,40],[40,50],[50,0],[60,0],[75,70],[100,70],[115,30],[120,0]]},mi:{d:150,k:[[0,0],[10,50],[30,50],[40,0],[45,0],[60,100],[80,100],[95,150],[120,150],[135,80],[150,60]]}};
/* E39 Limousine je Motor: Achse [Schalter, Automatik], Masse mit Fahrer, Werksangaben Tempo und 0–100 [Schalter, Automatik],
   q = Abgleich der Beschleunigung auf die Werksangabe (Serienzustand, 16 Zoll, 98 Oktan) */
const FZ={M54B30:{n:'530i',fd:[2.93,3.46],m:1690,v:[250,244],s:[7.1,7.6],q:[0.926,0.895]},M54B25:{n:'525i',fd:[3.15,3.15],m:1660,v:[238,232],s:[8.1,8.9],q:[0.923,0.892]},M54B22:{n:'520i',fd:[3.23,3.46],m:1645,v:[226,220],s:[9.1,10.2],q:[0.873,0.901]},M52TUB28:{n:'528i',fd:[2.93,3.46],m:1645,v:[240,235],s:[7.5,8.8],q:[0.919,0.961]},
/* Werksangaben für Tempo und Beschleunigung; Achse und Gewicht sind Näherungen (e) */
M52TUB25:{n:'523i',fd:[3.15,3.46],m:1630,v:[228,226],s:[8.5,9.6],q:[0.93,0.93],e:1},M52TUB20:{n:'520i',fd:[3.46,3.46],m:1615,v:[220,210],s:[10.2,11.2],q:[0.9,0.904],e:1}};
/* Reifen hinten (treiben an): Durchmesser mm, Mehrgewicht je Rad kg gegenüber 16 Zoll, Rollwiderstand */
const FE=[{z:15,n:'225/60 R15',d:651,m:-1.5,f:1},{z:16,n:'225/55 R16',d:654,m:0,f:1},{z:17,n:'235/45 R17',d:643,m:2,f:1.02},{z:18,n:'265/35 R18 hinten',d:643,m:5,f:1.06},{z:19,n:'275/30 R19 hinten',d:648,m:7,f:1.08}];
let gb='MT',fz=16,gq='n',gp='D';const KS='ms43v2_sim';try{const x=JSON.parse(localStorage[KS]||'{}');if(GB0(x.g))gb=x.g;if(FE.some(f=>f.z===x.f))fz=x.f;if([95,98,102].includes(x.o))OK=x.o}catch(e){}
function GB0(g){return g==='MT'||g==='AT'}
const GB={MT:{r:[4.21,2.49,1.66,1.24,1],e:.9,st:.35},AT:{r:[3.67,2,1.41,1,.74],e:.88,st:.25,up:[[1900,6200],[2000,6200],[2100,6200],[2200,6200]],dn:[[1100,3800],[1300,4300],[1500,4800],[1700,5000]]}};
const kon=(t,B)=>{const m=fm(t);const v=m&&B?P(B,m,m.r*m.c-1):NaN;return isFinite(v)&&v>0?v:null};
/** alles, was die Fahrt braucht: Auto, Räder, Grenzen aus der BIN B */
function wagen(g,B,zoll){const e=(O&&engine())||ENG[0],c=FZ[e.n],a=g==='AT'?1:0,f=FE.find(x=>x.z===zoll),x=GB[g];const nm=kon(a?'id_n_max_max_at__gear':'id_n_max_max_mt__gear',B),ns=kon(a?'id_n_max_at__gear':'id_n_max_mt__gear',B),vm=kon(a?'c_vs_max_at_1':'c_vs_max_mt_1',B);
const h=nm&&nm>=2000?Math.min(nm,8000):6800,so=ns&&ns>=2000&&ns<h?ns:h-150;const MS=KAL?KAL.m+4*(f.m-FE.find(x=>x.z===KAL.fz).m):c.m+4*f.m;return{...x,a,c:KAL?{...c,q:[1,1]}:c,f,FD:c.fd[a],RW:f.d/2000*.966,MS,rot:4*f.m*.75,fr:.012*f.f,h,s:Math.min(so,h-50),vl:(kon('c_n_min_vs_max',B)||0)>=8000?400:vm&&vm>=20?vm:255}}
const Fr=(w,v)=>.6*w.cA*v*v+(v>.1?w.fr*w.MS*9.81:0),upm=(w,g,v)=>v/(2*Math.PI*w.RW)*60*w.r[g]*w.FD;
/** höchstes Tempo (m/s), bei dem die Antriebskraft noch reicht; k = 'f' (jetzt) oder 'f0' (Original) */
function vmax(w,T,k){let best=0;for(let g=0;g<5;g++)for(let v=8;v<95;v+=.1){const n=upm(w,g,v);if(n>w.h)break;if(n<1500)continue;const M=tb(n)*at(T,n)[k]*(n>w.s?Math.max(0,(w.h-n)/(w.h-w.s)):1);if(M*w.r[g]*w.FD*w.e/w.RW>=Fr(w,v))best=Math.max(best,v)}return Math.min(best,w.vl/3.6)}
/** Luftwiderstand so abgleichen, dass der Serienzustand (16 Zoll, 98 Oktan) das Werkstempo erreicht */
const CA={};function abgleich(g){const k=KAL;KAL=null;try{return abgleich0(g)}finally{KAL=k}}
function abgleich0(g){const e=(O&&engine())||ENG[0],key=e.n+g;if(CA[key])return CA[key];const w={...wagen(g,null,16),vl:400},T=Array.from({length:73},()=>({f0:1})),z=w.c.v[w.a]/3.6;let lo=.55,hi=.75;for(let i=0;i<18;i++){w.cA=(lo+hi)/2;vmax(w,T,'f0')>z?lo=w.cA:hi=w.cA}
/* 250 km/h sind abgeregelt: dort zählt der gemeinsame Wert der Baureihe */return CA[key]=z*3.6>=250?.655:Math.max(.58,Math.min(.74,w.cA))}
function auto(g,B,z=fz){const w=wagen(g,B,z);w.cA=abgleich(g);return w}
const tgt=(k,t)=>{for(let i=1;i<k.length;i++)if(t<=k[i][0]){const[a,x]=k[i-1],[b,y]=k[i];return x+(y-x)*(t-a)/(b-a)}return k[k.length-1][1]};
const lp=(a,p)=>a[0]+(a[1]-a[0])*p;
/* Schaltlogik aus der Getriebe-BIN; alt = Original erzwingen */
const getr=(g,alt)=>g==='AT'&&window.GTFAHRT?GTFAHRT(gp,alt||gq==='o'):null;
function sim(pid,gbn,G=getr(gbn),T=prep()){const pr=PR[pid]||pid,g=auto(gbn,W||O),{FD,RW,MS}=g,dt=.05,N=Math.round(pr.d/dt),out=[],ev=[];
let v=(pr.v0||0)/3.6,gi=0,sh=0,cd=0,tc=pr.cold?20:90,I=0,t100=0,t160=0,ruhe=0,wk=0;const hub=((O&&engine())||ENG[0]).v/2979;
const zug=(gr,n)=>tb(n)*at(T,n).f*g.r[gr]*(n>g.s?Math.max(0,(g.h-n)/(g.h-g.s)):1);
const lk=gr=>v/(2*Math.PI*RW)*60*g.r[gr]*FD;
if(v>0)while(gi<4&&lk(gi+1)>(pr.full?1800:2000))gi++;
for(let k=0;k<=N;k++){const t=k*dt,vt=pr.full?99:tgt(pr.k,t)/3.6,L=lk(gi);
let rpm,ped,Fb=0;
const Fres=Fr(g,v);
if(pr.full)ped=1;else if(pr.gas)ped=pr.gas;else if(vt<.3&&v<.5){ped=0;Fb=v>0?MS*3:0;I=0}
else{const e=vt-v;if(e<-1){ped=0;Fb=MS*Math.min(4,-e*1.2);I=0}else{I=Math.max(-5,Math.min(5,I+e*dt));const ff=Fres*RW/(FD*g.r[gi]*g.e*250);ped=Math.max(0,Math.min(1,ff+.28*e+.05*I))}}
if(gbn==='MT')rpm=pr.full&&gi===0?Math.max(L,Math.min(3500,g.s-300)):L<1100?(ped>0?Math.max(L,1100+1400*ped):750):L;
else if(G){wk=G.wandler(gi,L/g.r[gi],ped,wk);rpm=Math.max(L*[1.15,1.03,1][wk],700+1600*ped)}
else{const lock=gi>=2&&(ped<.4||pr.full);rpm=Math.max(L*(lock?1:1.15),700+1600*ped)}
rpm=Math.min(rpm,g.h);
const e=at(T,rpm),wf=Math.max(0,Math.min(1,(ped-.6)/.4)),f=1+(e.f-1)*wf;
let Te=ped>.02?tb(rpm)*ped*f:(rpm>1100?-25:0);
if(pr.cold&&tc<60)Te*=.97;
if(rpm>g.s&&Te>0)Te*=Math.max(0,(g.h-rpm)/(g.h-g.s));
let Tt=Te;if(sh>0){sh-=dt;Tt=gbn==='MT'?0:Te*.55}
/* Drehmomentwandler der Automatik verstärkt beim Anfahren */
if(gbn==='AT'&&gi===0)Tt*=1+.9*Math.max(0,1-L/rpm/.85);
let F=Tt*g.r[gi]*FD*g.e/RW;F=Math.min(F,MS*9.81*.6);if(v*3.6>=g.vl)F=Math.min(F,Fres);
/* drehende Teile zählen in kleinen Gängen deutlich mit */let mr=MS*(1.03+.0014*(g.r[gi]*FD)**2)+g.rot;if(pr.full)mr*=g.c.q[g.a];const v1=v;
v=Math.max(0,v+(F-Fres-Fb)/mr*dt);if(!t100&&v*3.6>=100)t100=t+dt;if(!t160&&v*3.6>=160)t160=t+dt;
tc=Math.min(90,tc+dt*(.25+.6*ped));
if(sh<=0){const L2=lk(gi);
/* Vollgas: schalten, wenn der nächste Gang mehr schiebt, spätestens am Begrenzer */
const nx=pr.full&&gi<4&&L2>5000&&zug(gi+1,L2*g.r[gi+1]/g.r[gi])>zug(gi,L2);
if(gbn==='MT'){if(gi<4&&(pr.full?nx||L2>=g.s-50:L2>Math.min(2300+3800*ped,g.s-50))){gi++;sh=pr.full?.22:g.st;ev.push(k)}else if(gi>0&&(L2<1300||(ped>.9&&L2<3500&&L2*g.r[gi-1]/g.r[gi]<Math.min(5600,g.s-600)))){gi--;sh=g.st;ev.push(k)}}
else if(G&&cd<=0){const no=L2/g.r[gi];if(gi<4&&(G.hoch(gi,no,ped)||rpm>=g.s-60)){sh=g.st*G.zeit(gi,L2,Te,G.O);gi++;cd=.9;ev.push(k)}else if(gi>0&&G.runter(gi,no,ped)&&L2*g.r[gi-1]/g.r[gi]<g.s-200){gi--;sh=g.st;cd=.9;ev.push(k)}}
else if(!G&&cd<=0){if(gi<4&&(pr.full?(nx||rpm>=g.s-60)&&(gi<3||tb(L2*g.r[4]/g.r[3])*g.r[4]*FD*g.e/RW>Fres):rpm>lp(g.up[gi],ped)||rpm>=g.s-100)){gi++;sh=g.st;cd=1.5;ev.push(k)}else if(gi>0&&L2<lp(g.dn[gi-1],ped)&&L2*g.r[gi-1]/g.r[gi]*1.15<Math.min(g.s-400,lp(g.up[gi-1],ped)-700)){gi--;sh=g.st;cd=1.5;ev.push(k)}}}cd-=dt;
let l=ped>.75?e.lt:1;if(pr.cold&&tc<60)l=Math.min(l,.9+.1*(tc-20)/40);
const ig=e.g*wf,fl=ped>.75,kn=fl&&ig>(OK>98?4.5:3),ma=fl&&l>.95,cr=fl&&(l>1||ig>6);
out.push({v:v*3.6,rpm,gi,ped,l,kw:Math.max(0,Te)*rpm/9549,ld:ped>.02?120+480*ped*tb(rpm)/300:90,wk,
/* Verbrauch in l/h: abgegebene Leistung plus Reibung und Ladungswechsel, Wirkungsgrad .33, im Schub abgeschaltet. Näherung */
ve:ped<=.02&&L>1200?0:Math.max(.9*hub,(Math.max(0,Te)+hub*(22+.003*rpm))*rpm/9549/.33/8.97),s:cr?2:(kn||ma)?1:0,kn,ma,cr});
if(pr.full){ruhe=t>12&&sh<=0&&(v-v1)/dt<.02?ruhe+dt:0;if(ruhe>2)break}if(pr.bis&&v*3.6>=pr.bis)break}
return{out,ev,G,pr:{...pr,d:(out.length-1)*dt},gbn,g,t100,t160,vm:vmax(g,T,'f')*3.6,vm0:vmax({...g,...grenz(gbn)},T,'f0')*3.6}}
const grenz=g=>{const w=wagen(g,O,fz);return{h:w.h,s:w.s,vl:w.vl}};
function edges(A,key){let n=0,p=0;for(const o of A){if(o[key]&&!p)n++;p=o[key]}return n}
function show(S){const A=S.out,n=A.length,[x,w,h]=cv($('tc'),240),p={l:8,r:8,t:10,b:18};
const X=i=>p.l+(w-p.l-p.r)*i/(n-1),H=h-p.t-p.b,Yr=(lo,hi)=>v=>h-p.b-H*(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo);
A.forEach((o,i)=>{if(o.s){x.fillStyle=o.s>1?'rgba(229,128,128,.28)':'rgba(222,176,106,.2)';x.fillRect(X(i),p.t,Math.max(1,X(1)-X(0))+.5,H)}});
grid(x,w,h,p,4);x.fillStyle='#5b6675';S.ev.forEach(i=>x.fillRect(X(i)-.5,p.t,1.5,8));
const mk=Math.max(50,...A.map(o=>o.kw))*1.1,mv=Math.max(60,...A.map(o=>o.v))*1.1;
ln(x,A.map(o=>o.v),X,Yr(0,mv),'#a4a8af',1.2,[3,3]);ln(x,A.map(o=>o.ld),X,Yr(0,800),'#79c2a0',1.5);ln(x,A.map(o=>o.kw),X,Yr(0,mk),'#d3bd93',2);ln(x,A.map(o=>o.l),X,Yr(.75,1.1),'#8ab6e8',2.2);
x.fillStyle='#969ba4';const d=S.pr.d;for(let s=0;s<=d;s+=d>150?60:d>60?30:10)x.fillText(s+' s',X(s/d*(n-1))-(s?12:0),h-5);
const ls=A.map(o=>o.l),av=ls.reduce((a,b)=>a+b,0)/n,f=v=>v.toFixed(3);
const c1=S.g.c,a1=S.g.a,dez=(v,n=1)=>(Math.round(v*10+1e-6)/10).toFixed(n).replace('.',',');
$('ss').innerHTML=(S.pr.full?tile('Höchsttempo',`${S.vm.toFixed(0)} <small>km/h<br>Werk ${c1.v[a1]}</small>`)+tile('0–100 km/h',`${S.t100?dez(S.t100):'–'} <small>s<br>${S.G&&S.G.neu&&gq==='n'?'Original-Getriebe '+dez(sim(pf,'AT',getr('AT',1)).t100):'Werk '+dez(c1.s[a1])}</small>`):tile('Schnellster Moment',`${Math.max(...A.map(o=>o.v)).toFixed(0)} <small>km/h</small>`))+tile('Max. Leistung',`${Math.max(...A.map(o=>o.kw)).toFixed(0)} <small>kW</small>`)+tile('Gemisch Ø',`λ ${f(av)}`)+tile('Schaltungen',S.ev.length)+tile('Max. Last',`${Math.max(...A.map(o=>o.ld)).toFixed(0)} <small>mg</small>`)+tile('λ min/max',`<small>${f(Math.min(...ls))} / ${f(Math.max(...ls))}</small>`);
const pc=pcurve(),wl=[],c=edges(A,'cr'),m=edges(A,'ma'),k=edges(A,'kn');
if(c)wl.push(['e',`${c}× kritisch: zu mager (λ > 1,00) oder viel zu früh gezündet unter Last.`]);
if(m)wl.push(['w',`${m}× zu mager bei Vollgas (λ > 0,95) – Motor wird heiß.`]);
if(k)wl.push(['w',`${k}× Klopfgefahr (Zündung > +3° unter Last) – nur mit mindestens 98 Oktan.`]);
for(const[n,L,b]of window.stillgelegt?.()||[])if(b||MD)wl.push(['w',`„${n}“ macht wirkungslos: ${L.slice(0,4).join(', ')}. ${MD?'Das ist hier schon eingerechnet.':'Diese Rechnung zählt es trotzdem mit, im Auto ist die Wirkung nicht da.'}`]);
if(OK<98&&O&&mehrZ())wl.push(['w','Mehr Zündung eingestellt, aber Super 95 gewählt: Die Klopfregelung nimmt sie wieder zurück. Für diese Abstimmung Super Plus tanken.']);
if(Math.max(...A.map(o=>o.ld))>1389)wl.push(['e','Last über Seriengrenze 1389 mg/Hub.']);
if(S.gbn==='AT'){
if(pc.dN>8)wl.push(['w',`Automatik: +${pc.dN.toFixed(0)} Nm mehr Moment. Das Getriebe kennt das nicht und schaltet mit zu wenig Druck – Kupplungen können rutschen.`])}
if(!O)wl.push(['m','Keine BIN geladen – gerechnet wird mit Serienwerten.']);

const lv=wl.some(x=>x[0]=='e')?'e':wl.some(x=>x[0]=='w')?'w':'';$('sv').innerHTML=`<div id="stc" class="${lv}"><div class="ic">${I(lv=='e'?'stop':lv=='w'?'alert':'check')}</div><div><b>${lv=='e'?'Kritische Momente auf der Fahrt':lv=='w'?'Einige Hinweise':'Fahrt ohne Probleme'}</b><div class="hint">${S.pr.d.toFixed(0)} s · ${S.gbn=='AT'?'Automatik':'Schaltgetriebe'}</div></div></div>`;$('sw').innerHTML=wl.map(([c,t])=>`<div class="${c}">${esc(t)}</div>`).join('')}
let pf='st',last=null;
const HO={95:'Vom Werk zugelassen. Das Steuergerät nimmt Zündung zurück, dadurch etwas weniger Leistung. Mehr Zündung in der Abstimmung bringt damit nichts.',98:'Dafür nennt BMW die Leistung. Grundlage der Serien-Kennfelder.',102:'Mit Serien-Zündung keine Mehrleistung, das Steuergerät stellt nicht früher als sein Kennfeld. Bei mehr Zündung gibt es mehr Abstand zum Klopfen.'};
function wahl(){const e=(O&&engine())||ENG[0],f=FE.find(x=>x.z===fz);$('sfz').textContent='E39 '+FZ[e.n].n+' Limousine, Motor '+e.n+(FZ[e.n].e?' · Fahrwerte angenähert':'')+(KAL?' · auf dein Auto abgeglichen':'');$('sfr').textContent=f.n;$('sf').innerHTML=FE.map(x=>`<button data-f="${x.z}"${x.z===fz?' class="on"':''}>${x.z}″</button>`).join('');
$('gb').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.g===gb));{const G=gb==='AT'&&window.GTFAHRT?.(gp);$('sgt').style.display=G?'':'none';$('sgh').style.display=gb==='AT'&&!G?'':'none';$('sgq').style.display=G&&G.neu?'':'none';$('sgq').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.q===gq));$('sgp').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.p===gp))}$('so').querySelectorAll('button').forEach(x=>x.classList.toggle('on',+x.dataset.o===OK));$('soh').textContent=HO[OK]}
const neu=()=>{try{localStorage[KS]=JSON.stringify({g:gb,f:fz,o:OK})}catch(e){}window.messNeu?.();wahl();pcurve();run();window.driveNeu?.()};
$('gb').onclick=e=>{const b=e.target.closest('button');if(b){gb=b.dataset.g;neu()}};$('sf').onclick=e=>{const b=e.target.closest('button');if(b){fz=+b.dataset.f;neu()}};$('so').onclick=e=>{const b=e.target.closest('button');if(b){OK=+b.dataset.o;neu()}};
$('sgt').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.q)gq=b.dataset.q;else gp=b.dataset.p;neu()};
const run=()=>{last=sim(pf,gb);show(last)};
/* für „Selbst fahren“ (drive.js) */
window.FAHRT={sec,
/* für „Getriebe abstimmen“: Alltagswerte und Vollgas mit der Schaltlogik G, Motor aus der geöffneten BIN;
T = vorab gerechnete Motorwerte (vorab), Generator, damit die Anzeige zwischen den Fahrten nicht hängt */
vorab:()=>prep(),
*alltag(G,T){const F=(p,a)=>{const S=sim(p,'AT',G,T),A=S.out,km=A.reduce((s,o)=>s+o.v,0)*.05/3600;return{S,A,n:S.ev.length,l:A.reduce((s,o)=>s+o.ve,0)*.05/3600/km*100}},K=[],g=[];
for(const v of[50,100,130]){const{A}=F({d:v/5+40,k:[[0,0],[v/5,v],[v/5+40,v]]}),e=A.slice(-60),m=x=>e.reduce((s,o)=>s+o[x],0)/e.length;K.push({v,n:m('rpm'),g:e.at(-1).gi+1,w:e.at(-1).wk,l:m('ve')/m('v')*100});yield}
for(const x of[.4,.6]){const{S}=F({d:60,gas:x,bis:80,k:[[0,0]]}),A=S.out;g.push({t:S.pr.d,n:A.reduce((s,o)=>s+o.rpm,0)/A.length,w:A.filter(o=>o.wk>0).length/A.length});yield}
const s=F('st');yield;const u=F('ul');yield;return{k:K,g,st:{n:s.n,l:s.l},ul:{n:u.n,l:u.l}}},
voll(G,T){const S=sim('vl','AT',G,T);return{t100:S.t100,t160:S.t160}},
/* beste Kick-down-Schaltpunkte (Abtrieb/32): so spät, bis der nächste Gang mehr schiebt, höchstens Serie bzw. so weit unter dem Begrenzer wie ab Werk */
kick(o,lim,T){if(!O||!W)return null;const g=auto('AT',W),d=Math.max(0,wagen('AT',O,fz).s-g.s);T=T||prep();const z=(c,u)=>{const n=u*32*g.r[c];return tb(n)*at(T,n).f*g.r[c]};
return{s:g.s,d,a:o.map((x,c)=>{if(x>=250)return x;const m=Math.floor((Math.max(6400-lim[c],x*32*GTR.I5[c])-d)/32/GTR.I5[c]);let u=Math.round(m*.6);while(u<m&&z(c,u)>=z(c+1,u))u++;return u})}},
getr:()=>getr(gb),tb,Fr,upm,cv,kon,wagen:()=>auto(gb,W||O),motor:()=>O&&W?MOTOR.bau(W,OK,tb):null,get gb(){return gb},get fz(){return fz},ln,grid,
/* für Messfahrten: Auto ohne BIN-Grenzen und ohne Abgleich, Vollgasmoment laut Rechnung */
auto(g,z){const k=KAL;KAL=null;try{return auto(g,null,z)}finally{KAL=k}},set kal(k){KAL=k},
serie(){const M=O?MOTOR.bau(O,OK,tbW):null;return n=>M?M.punkt(n,1).T:tbW(n)},jetzt(){const M=O&&W?MOTOR.bau(W,OK,tbW):null;return n=>M?M.punkt(n,1).T:tbW(n)},
neu(){wahl();pcurve();if(last)run();window.driveNeu?.()},get okt(){return OK}};
$('go').onclick=run;$('sp').onclick=e=>{const b=e.target.closest('button');if(!b)return;pf=b.dataset.p;$('sp').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));run()};
const _w=warns;window.warns=function(){_w();if(!window.TAB||TAB==='f')try{window.messNeu?.();wahl();pcurve();window.driveNeu?.()}catch(e){}};
addEventListener('resize',()=>{if(TAB!=='f')return;wahl();pcurve();if(last)run()});
wahl();pcurve();READY.then(()=>{wahl();run()});
window.simTest=(g,f,o,p,q)=>{const a=[gb,fz,OK];gb=g;fz=f;OK=o;const S=sim(p||'vl',g,q===undefined?getr(g):q);[gb,fz,OK]=a;return{ev:S.ev.map(i=>[S.out[i].gi+1,Math.round(S.out[i].rpm)]),vm:S.vm,vm0:S.vm0,t100:S.t100,vEnde:S.out.at(-1).v,gang:S.out.at(-1).gi+1,rpm:S.out.at(-1).rpm,kw:Math.max(...S.out.map(o=>o.kw)),d:S.pr.d,cA:S.g.cA,h:S.g.h,s:S.g.s,vl:S.g.vl}};
console.log('ms43_sim2.js v'+V2+' geladen');
})();
