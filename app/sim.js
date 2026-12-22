/* MS43 Sim Teil 2: Leistung + Fahrtsimulation (MT/AT ZF 5HP19). Verhaltensmodell, keine ECU-/TCM-Emulation. */
(()=>{
const V2='2.0',IG='ip_iga_ron_98_pl_ivvt__n__maf',FL='ip_ti_fl__n';
const cs=document.createElement('style');cs.textContent=`
canvas{width:100%;display:block;border-radius:12px;background:rgba(0,0,0,.18);margin:12px 0 8px}
.pr{min-width:150px}
select{background:var(--p);color:var(--t);border:1px solid var(--b);border-radius:10px;padding:8px 10px;font:inherit;min-height:38px}
.sg{display:inline-flex;border:1px solid var(--b);border-radius:10px;overflow:hidden}
.sg button{border:0;border-radius:0;background:transparent;min-height:42px}
.sg button.on{background:rgba(76,194,255,.14);color:var(--a)}
.pr{background:linear-gradient(90deg,var(--a),var(--a2));border:0;color:#081018;font-weight:700}
.lgd{display:flex;gap:12px;flex-wrap:wrap;font-size:11.5px;color:var(--m)}
.lgd i{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:5px;vertical-align:middle}
.st4 b small{display:inline;font-size:11px;letter-spacing:0;text-transform:none}
.wl div{padding:9px 11px;border-radius:8px;border-left:3px solid var(--m);margin:6px 0;background:rgba(255,255,255,.025);font-size:13px}
.wl .e{border-color:var(--er);color:#ffc2c8}.wl .w{border-color:var(--wa);color:#ffe0ad}.wl .g{border-color:var(--ok)}.wl .m{color:var(--m)}
.nt{font-size:11.5px;color:var(--m);margin-top:8px}`;
document.head.append(cs);
const host=document.getElementById('x2')||document.querySelector('main'),sec=document.createElement('div');sec.style.cssText='display:grid;gap:14px';
sec.innerHTML=`<section class="cd"><h2>Wie viel Leistung? <small>Vollgas: Original (gestrichelt) gegen deine Änderungen</small></h2>
<div class="st4" id="ps"></div><canvas id="pc"></canvas><div class="lgd"><span><i style="background:var(--a)"></i>Drehmoment Nm</span><span><i style="background:var(--a2)"></i>Leistung kW</span><span>- - - Original</span></div></section>
<section class="cd"><h2>Probefahrt <small>Strecke wählen, Getriebe wählen, los</small></h2>
<div class="ch2" id="sp"><button data-p="st" class="on">🏙️ Stadt</button><button data-p="ul">🌳 Landstraße</button><button data-p="ab">🛣️ Autobahn</button><button data-p="vl">🚀 Vollgas</button><button data-p="ks">❄️ Kaltstart</button><button data-p="mi">🔀 Gemischt</button></div>
<div class="row"><div class="sg" id="gb"><button data-g="MT" class="on">Schaltgetriebe</button><button data-g="AT">Automatik</button></div><button id="go" class="pr">▶ Losfahren</button></div>
<div id="sv" style="margin-top:12px"></div><div class="wl" id="sw"></div>
<div class="st4" id="ss" style="margin-top:12px"></div><canvas id="tc"></canvas>
<div class="lgd"><span><i style="background:var(--a)"></i>Lambda</span><span><i style="background:var(--a2)"></i>Leistung</span><span><i style="background:var(--wa)"></i>Last</span><span><i style="background:#cfd5e2"></i>Tempo</span><span><i style="background:rgba(255,93,108,.6);height:10px"></i>kritisch</span><span><i style="background:rgba(255,181,71,.5);height:10px"></i>Achtung</span></div>
<details><summary class="hint">Wie wird gerechnet?</summary><div class="nt">Verhaltensmodell, keine echte Steuergeräte- oder Getriebe-Emulation. Drehzahl- und Lastachsen kommen aus der BIN (über die Achsen-Verknüpfung der XDF). Vollgas = Lastspalten ab 500 mg/Hub von ${IG}, Lambda bei Vollgas = 1/(1+${FL}). Fahrzeug E39 530i: 1700 kg, cw·A 0,68, Reifen 225/55 R16. Schaltgetriebe 4,23/2,52/1,66/1,22/1,00, Automatik ZF 5HP19 3,67/2,00/1,41/1,00/0,74, Achse 3,46.</div></details></section>`;
host.append(sec);
const fm=n=>maps.find(m=>m.t===n);
const BC=[[800,190],[1000,215],[1500,245],[2000,265],[2500,285],[3000,300],[3500,300],[4000,292],[4500,286],[5000,281],[5500,278],[5900,275],[6200,262],[6500,245],[6800,220],[7200,190]];
const tb=r=>{if(r<=BC[0][0])return BC[0][1];for(let i=1;i<BC.length;i++)if(r<=BC[i][0]){const[a,x]=BC[i-1],[b,y]=BC[i];return x+(y-x)*(r-a)/(b-a)}return 190};
function ri(m,r){const A=m.Y,n=m.r;if(A.u==='rpm'&&A.o!=null){const v=[...Array(n).keys()].map(i=>lab(A,i));if(v.every(isFinite)){if(r<=v[0])return 0;for(let i=1;i<n;i++)if(r<=v[i])return i-1+(r-v[i-1])/((v[i]-v[i-1])||1);return n-1}}return Math.max(0,Math.min(n-1,(r-600)/6200*(n-1)))}
const FLC=m=>{const c=[];if(m.X.u===LU)for(let k=0;k<m.c;k++)if(lab(m.X,k)>=500)c.push(k);return c.length?c:[...Array(Math.min(4,m.c)).keys()].map(k=>m.c-1-k)};
function rowv(m,r,fn){const f=ri(m,r),a=Math.floor(f),b=Math.min(m.r-1,a+1),w=f-a;return fn(a)*(1-w)+fn(b)*w}
function igD(r){const m=fm(IG);if(!m||!O)return 0;const C=FLC(m);return rowv(m,r,R=>{let s=0,k=0;for(const c of C){const i=R*m.c+c,d=P(W,m,i)-P(O,m,i);if(isFinite(d)){s+=d;k++}}return k?s/k:0})}
function lam(B,r){const m=fm(FL);if(!m||!B)return 1/1.1;const v=rowv(m,r,R=>P(B,m,R*m.c));return isFinite(v)&&v>-.5?1/(1+v):1/1.1}
const gL=l=>1-1.5*(l-.88)**2;
const tf=(g,lo,lt)=>(1+(g>=0?.015*Math.min(g,4)+.004*Math.max(0,g-4):.025*g))*gL(lt)/gL(lo);
function prep(){const a=[];for(let n=0;n<=72;n++){const r=n*100,g=igD(r),lo=lam(O,r),lt=lam(W,r);a.push({g,lo,lt,f:tf(g,lo,lt)})}return a}
const at=(T,r)=>T[Math.max(0,Math.min(72,Math.round(r/100)))];
function cv(c,h){const d=devicePixelRatio||1,w=c.clientWidth||600;c.width=w*d;c.height=h*d;c.style.height=h+'px';const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.font='10px system-ui';return[x,w,h]}
function ln(x,A,X,Y,col,lw,dash){x.beginPath();A.forEach((v,i)=>{i?x.lineTo(X(i),Y(v)):x.moveTo(X(i),Y(v))});x.strokeStyle=col;x.lineWidth=lw;x.setLineDash(dash||[]);x.stroke();x.setLineDash([])}
function grid(x,w,h,p,n){x.strokeStyle='#242a37';x.lineWidth=1;for(let i=0;i<=n;i++){const y=p.t+(h-p.t-p.b)*i/n;x.beginPath();x.moveTo(p.l,y);x.lineTo(w-p.r,y);x.stroke()}}
const tile=(k,v)=>`<div><small>${k}</small><b>${v}</b></div>`;
function pcurve(){const T=prep(),R=[],to=[],tt=[],po=[],pt=[];
for(let r=1000;r<=6500;r+=100){const e=at(T,r),b=tb(r);R.push(r);to.push(b);tt.push(b*e.f);po.push(b*r/9549);pt.push(b*e.f*r/9549)}
const[x,w,h]=cv($('pc'),220),p={l:38,r:38,t:12,b:22},hiN=Math.max(...tt,...to)*1.12,hiK=Math.max(...pt,...po)*1.12,n=R.length;
grid(x,w,h,p,4);const X=i=>p.l+(w-p.l-p.r)*i/(n-1),YN=v=>h-p.b-(h-p.t-p.b)*(v-150)/(hiN-150),YK=v=>h-p.b-(h-p.t-p.b)*v/hiK;
x.fillStyle='#7f889b';for(let r=1000;r<=6500;r+=1000)x.fillText(r,X((r-1000)/100)-10,h-6);
for(let i=0;i<=4;i++){x.fillText(Math.round(150+(hiN-150)*(4-i)/4),4,p.t+(h-p.t-p.b)*i/4+3);x.fillText(Math.round(hiK*(4-i)/4),w-p.r+6,p.t+(h-p.t-p.b)*i/4+3)}
ln(x,po,X,YK,'#4a3f7a',2,[4,4]);ln(x,pt,X,YK,'#8b6cff',2.5);ln(x,to,X,YN,'#5b6478',2,[4,4]);ln(x,tt,X,YN,'#4cc2ff',2.5);
const mN=Math.max(...tt),mN0=Math.max(...to),mK=Math.max(...pt),mK0=Math.max(...po),sg=v=>(v>=0?'+':'')+v.toFixed(1);
const lmx=Math.max(...T.slice(30,66).map(e=>e.lt)),gmx=Math.max(...T.slice(10,70).map(e=>e.g));
$('ps').innerHTML=tile('Drehmoment',`${mN.toFixed(0)} <small>Nm</small>`)+tile('Leistung',`${mK.toFixed(0)} <small>kW · ${(mK*1.36).toFixed(0)} PS</small>`)+tile('Gewinn',`${sg(mN-mN0).replace('.0','')} <small>Nm · ${sg(mK-mK0)} kW</small>`);
return{dN:mN-mN0,lmx,gmx}}
const K2=[[0,0],[8,50],[20,50],[26,0],[30,0],[38,50],[50,30],[56,0],[60,0]];
const PR={st:{d:60,k:K2},ul:{d:90,k:[[0,0],[15,100],[40,100],[50,70],[60,100],[85,100],[90,90]]},ab:{d:120,v0:100,k:[[0,100],[20,180],[50,180],[60,130],[80,200],[110,200],[120,180]]},vl:{d:45,v0:30,full:1,k:[[0,30]]},ks:{d:120,cold:1,k:[[0,0],[10,0],[20,40],[40,50],[50,0],[60,0],[75,70],[100,70],[115,30],[120,0]]},mi:{d:150,k:[[0,0],[10,50],[30,50],[40,0],[45,0],[60,100],[80,100],[95,150],[120,150],[135,80],[150,60]]}};
const GB={MT:{r:[4.23,2.52,1.66,1.22,1],s:6500,h:6800,e:.9,st:.35},AT:{r:[3.67,2,1.41,1,.74],s:6200,h:6500,e:.86,st:.25,up:[[1900,5900],[2000,6000],[2100,6100],[2200,6100]],dn:[[1100,3800],[1300,4300],[1500,4800],[1700,5000]]}};
const tgt=(k,t)=>{for(let i=1;i<k.length;i++)if(t<=k[i][0]){const[a,x]=k[i-1],[b,y]=k[i];return x+(y-x)*(t-a)/(b-a)}return k[k.length-1][1]};
const lp=(a,p)=>a[0]+(a[1]-a[0])*p,FD=3.46,RW=.316,MS=1700;
function sim(pid,gbn){const pr=PR[pid],g=GB[gbn],T=prep(),dt=.05,N=Math.round(pr.d/dt),out=[],ev=[];
let v=(pr.v0||0)/3.6,gi=0,sh=0,cd=0,tc=pr.cold?20:90,I=0;
const lk=gr=>v/(2*Math.PI*RW)*60*g.r[gr]*FD;
if(v>0)while(gi<4&&lk(gi+1)>(pr.full?1800:2000))gi++;
for(let k=0;k<=N;k++){const t=k*dt,vt=pr.full?99:tgt(pr.k,t)/3.6,L=lk(gi);
let rpm,ped,Fb=0;
const Fres=.6*.68*v*v+.012*MS*9.81*(v>.1);
if(pr.full)ped=1;else if(vt<.3&&v<.5){ped=0;Fb=v>0?MS*3:0;I=0}
else{const e=vt-v;if(e<-1){ped=0;Fb=MS*Math.min(4,-e*1.2);I=0}else{I=Math.max(-5,Math.min(5,I+e*dt));const ff=Fres*RW/(FD*g.r[gi]*g.e*250);ped=Math.max(0,Math.min(1,ff+.28*e+.05*I))}}
if(gbn==='MT')rpm=L<1100?(ped>0?Math.max(L,1100+1400*ped):750):L;
else{const lock=gi>=2&&ped<.4;rpm=Math.max(L*(lock?1:1.15),700+1600*ped)}
rpm=Math.min(rpm,g.h);
const e=at(T,rpm),wf=Math.max(0,Math.min(1,(ped-.6)/.4)),f=1+(e.f-1)*wf;
let Te=ped>.02?tb(rpm)*ped*f:(rpm>1100?-25:0);
if(pr.cold&&tc<60)Te*=.97;
if(rpm>g.s&&Te>0)Te*=Math.max(0,(g.h-rpm)/(g.h-g.s));
let Tt=Te;if(sh>0){sh-=dt;Tt=gbn==='MT'?0:Te*.55}
const F=Tt*g.r[gi]*FD*g.e/RW;
v=Math.max(0,v+(F-Fres-Fb)/MS*dt);
tc=Math.min(90,tc+dt*(.25+.6*ped));
if(sh<=0){const L2=lk(gi);
if(gbn==='MT'){if(gi<4&&L2>2300+3800*ped){gi++;sh=g.st;ev.push(k)}else if(gi>0&&(L2<1300||(ped>.9&&L2<3500&&L2*g.r[gi-1]/g.r[gi]<5600))){gi--;sh=g.st;ev.push(k)}}
else if(cd<=0){if(gi<4&&(rpm>lp(g.up[gi],ped)||rpm>=g.s-100)){gi++;sh=g.st;cd=1.5;ev.push(k)}else if(gi>0&&L2<lp(g.dn[gi-1],ped)&&L2*g.r[gi-1]/g.r[gi]*1.15<Math.min(g.s-400,lp(g.up[gi-1],ped)-700)){gi--;sh=g.st;cd=1.5;ev.push(k)}}}cd-=dt;
let l=ped>.75?e.lt:1;if(pr.cold&&tc<60)l=Math.min(l,.9+.1*(tc-20)/40);
const ig=e.g*wf,fl=ped>.75,kn=fl&&ig>3,ma=fl&&l>.95,cr=fl&&(l>1||ig>6);
out.push({v:v*3.6,rpm,gi,ped,l,kw:Math.max(0,Te)*rpm/9549,ld:ped>.02?120+480*ped*tb(rpm)/300:90,s:cr?2:(kn||ma)?1:0,kn,ma,cr})}
return{out,ev,pr,gbn}}
function edges(A,key){let n=0,p=0;for(const o of A){if(o[key]&&!p)n++;p=o[key]}return n}
function show(S){const A=S.out,n=A.length,[x,w,h]=cv($('tc'),240),p={l:8,r:8,t:10,b:18};
const X=i=>p.l+(w-p.l-p.r)*i/(n-1),H=h-p.t-p.b,Yr=(lo,hi)=>v=>h-p.b-H*(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo);
A.forEach((o,i)=>{if(o.s){x.fillStyle=o.s>1?'rgba(255,93,108,.28)':'rgba(255,181,71,.2)';x.fillRect(X(i),p.t,Math.max(1,X(1)-X(0))+.5,H)}});
grid(x,w,h,p,4);x.fillStyle='#5b6478';S.ev.forEach(i=>x.fillRect(X(i)-.5,p.t,1.5,8));
const mk=Math.max(50,...A.map(o=>o.kw))*1.1,mv=Math.max(60,...A.map(o=>o.v))*1.1;
ln(x,A.map(o=>o.v),X,Yr(0,mv),'#cfd5e2',1.2,[3,3]);ln(x,A.map(o=>o.ld),X,Yr(0,800),'#ffb547',1.5);ln(x,A.map(o=>o.kw),X,Yr(0,mk),'#8b6cff',2);ln(x,A.map(o=>o.l),X,Yr(.75,1.1),'#4cc2ff',2.2);
x.fillStyle='#7f889b';const d=S.pr.d;for(let s=0;s<=d;s+=d>60?30:10)x.fillText(s+' s',X(s/d*(n-1))-(s?12:0),h-5);
const ls=A.map(o=>o.l),av=ls.reduce((a,b)=>a+b,0)/n,f=v=>v.toFixed(3);
$('ss').innerHTML=tile('Höchstes Tempo',`${Math.max(...A.map(o=>o.v)).toFixed(0)} <small>km/h</small>`)+tile('Max. Leistung',`${Math.max(...A.map(o=>o.kw)).toFixed(0)} <small>kW</small>`)+tile('Gemisch Ø',`λ ${f(av)}`)+tile('Schaltungen',S.ev.length)+tile('Max. Last',`${Math.max(...A.map(o=>o.ld)).toFixed(0)} <small>mg</small>`)+tile('λ min/max',`<small>${f(Math.min(...ls))} / ${f(Math.max(...ls))}</small>`);
const pc=pcurve(),wl=[],c=edges(A,'cr'),m=edges(A,'ma'),k=edges(A,'kn');
if(c)wl.push(['e',`${c}× kritisch: zu mager (λ > 1,00) oder viel zu früh gezündet unter Last.`]);
if(m)wl.push(['w',`${m}× zu mager bei Vollgas (λ > 0,95) – Motor wird heiß.`]);
if(k)wl.push(['w',`${k}× Klopfgefahr (Zündung > +3° unter Last) – nur mit 98 Oktan.`]);
if(Math.max(...A.map(o=>o.ld))>1389)wl.push(['e','Last über Seriengrenze 1389 mg/Hub.']);
if(S.gbn==='AT'){
if(pc.dN>8)wl.push(['w',`Automatik: +${pc.dN.toFixed(0)} Nm mehr Moment. Das Getriebe kennt das nicht und schaltet mit zu wenig Druck – Kupplungen können rutschen.`])}
if(!O)wl.push(['m','Keine BIN geladen – gerechnet wird mit Serienwerten.']);

const lv=wl.some(x=>x[0]=='e')?'e':wl.some(x=>x[0]=='w')?'w':'';$('sv').innerHTML=`<div id="stc" class="${lv}"><div class="ic">${lv=='e'?'⛔':lv=='w'?'⚠️':'✓'}</div><div><b>${lv=='e'?'Kritische Momente auf der Fahrt':lv=='w'?'Ein paar heikle Momente':'Fahrt ohne Probleme'}</b><div class="hint">${S.pr.d} s · ${S.gbn=='AT'?'Automatik':'Schaltgetriebe'}</div></div></div>`;$('sw').innerHTML=wl.map(([c,t])=>`<div class="${c}">${esc(t)}</div>`).join('')}
let gb='MT',pf='st',last=null;
$('gb').onclick=e=>{const b=e.target.closest('button');if(!b)return;gb=b.dataset.g;$('gb').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));run()};
const run=()=>{last=sim(pf,gb);show(last)};
$('go').onclick=run;$('sp').onclick=e=>{const b=e.target.closest('button');if(!b)return;pf=b.dataset.p;$('sp').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));run()};
const _w=warns;window.warns=function(){_w();try{pcurve()}catch(e){}};
addEventListener('resize',()=>{pcurve();if(last)show(last)});
pcurve();READY.then(()=>run());
console.log('ms43_sim2.js v'+V2+' geladen');
})();
