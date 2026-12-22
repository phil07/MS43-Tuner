/* Messfahrten: Vollgaszüge aus einer Aufzeichnung auswerten, Vorher und Nachher vergleichen, Simulation auf das eigene Auto abgleichen.
   Moment aus der Beschleunigung: Drehzahl im festen Gang ergibt das Tempo, daraus Kraft = Masse × Beschleunigung + Fahrwiderstand.
   Luftfüllung (mg/Hub) kommt direkt vom Luftmassenmesser und hängt weder vom Gewicht noch von der Steigung ab.
   Beides wird auf 20 °C und 1013 hPa umgerechnet (DIN 70020). */
(()=>{
const cs=document.createElement('style');cs.textContent=`
.mfr{display:grid;grid-template-columns:1fr auto;gap:8px 12px;padding:12px 0;border-top:1px solid var(--ln)}.mfr b{font-weight:500}.mfr .hint{margin-top:2px}
.mfr .row{grid-column:1/-1;margin:0;gap:8px}.mfr .row{flex-wrap:nowrap}.mfr select{flex:1 1 0;min-width:0;min-height:44px;border-radius:10px;background:var(--p);color:var(--t);border:1px solid var(--b);padding:0 6px;font:inherit;font-size:14px}.mfr select:first-child{flex-grow:1.25}#mfc{margin-bottom:14px}#mfc [hidden]{display:none!important}.mfr button{min-height:44px;padding:0 10px;font-size:14px}
.mfe{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}.mfe label{font-size:12.5px;color:var(--m);display:grid;gap:5px;align-content:end}.mfe input{width:100%;min-width:0;background:var(--p);color:var(--t);border:1px solid var(--b);border-radius:10px;padding:10px;font:inherit}`;document.head.append(cs);
const sec=document.createElement('section');sec.className='cd';sec.id='mfc';
sec.innerHTML=`<h2>Messfahrten <small>Vorher und nachher vergleichen, Simulation auf dein Auto abgleichen</small></h2>
<div class="hint">Vollgas im 3. Gang von etwa 1800 bis 6000 U/min, dabei nicht schalten. Nur auf abgesperrter Strecke oder dem Prüfstand, und nie selbst am Handy tippen. Am besten je 3 Fahrten, in beide Richtungen, bei warmem Motor.</div>
<div class="mfe"><label>Gewicht mit Fahrer (kg)<input type="text" inputmode="numeric" id="mfg"></label><label>Außen­temperatur (°C)<input type="text" inputmode="numeric" id="mft"></label><label>Luftdruck (hPa)<input type="text" inputmode="numeric" id="mfp"></label></div>
<div class="lb">Nächste Aufzeichnung<span>Vorher = Original</span></div><div class="sg wd" id="mfw"><button data-w="v" class="on">Vorher</button><button data-w="n">Nachher</button></div>
<label class="fi" style="width:100%;margin-top:12px">${I('file')}Aufzeichnung wählen (CSV)<input type="file" id="mff" accept="*/*"></label>
<div class="hint" id="mfi" style="margin-top:8px">Oder unter „Diagnose“ Live-Daten aufzeichnen und dort auf „Als Messfahrt auswerten“ tippen.</div>
<div id="mfv"></div><div class="st4" id="mfs" style="margin-top:12px"></div><canvas id="mfk" hidden role="img" aria-label="Gemessenes Drehmoment über der Drehzahl"></canvas>
<div class="lgd" id="mfl" hidden><span><i style="background:#a4a8af"></i>Vorher</span><span><i style="background:var(--ok)"></i>Nachher</span><span><i style="background:var(--a)"></i>Rechnung Original</span></div>
<div class="row" style="margin-top:12px"><button id="mfa" hidden></button></div><div id="mfh"></div>
<details><summary class="hint">Wie genau ist das?</summary><div class="nt">Das Drehmoment aus der Beschleunigung hängt an Gewicht, Steigung und Wind. 1 % Steigung macht im 3. Gang rund 12 Nm aus, deshalb in beide Richtungen fahren. 50 kg falsches Gewicht verfälschen den Wert um etwa 3 %. Der Unterschied zwischen Vorher und Nachher ist genauer als der einzelne Wert, solange Strecke, Gewicht, Reifen und Tank gleich bleiben.<br><br>Die gemessene Luftfüllung ist unabhängig davon und zeigt am besten, ob VANOS etwas bringt. Sie gibt es mit K+DCAN-Kabel oder Deep-OBD-Stecker, mit ELM327 aus der Luftmasse berechnet.<br><br>Abgleich: Aus den Vorher-Fahrten wird je Drehzahl bestimmt, wie stark dein Motor von der Werkskurve abweicht. „Leistung“, „Selbst fahren“ und „Probefahrt“ rechnen danach mit deinem Motor und deinem Gewicht. Dein Auto beschleunigt danach oft langsamer als die Werksangabe, weil BMW mit leichtem Auto misst. Außerhalb des gemessenen Bereichs gilt der letzte gemessene Wert. Motorschutz und Klopfen werden dadurch nicht beurteilt.</div></details>`;
(document.getElementById('x3')||document.querySelector('main')).prepend(sec);
const el=i=>document.getElementById(i),DEF={g:0,t:20,p:1013,on:false,runs:[]};let S={...DEF},wer='v',AUS=null;
const save=()=>DB.set({mf:S}).catch(full),zahl=v=>parseFloat(String(v).replace(',','.')),de=(v,n=0)=>(Math.abs(v)<.5*10**-n?0:v).toFixed(n).replace('.',','),pm=(v,n=0)=>(v>0&&+v.toFixed(n)!==0?'+':'')+de(v,n);
const med=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?b[b.length>>1]:NaN},mit=a=>a.reduce((x,y)=>x+y,0)/a.length;
/** Spalten finden: Zeit, Drehzahl, Tempo, Gas, Füllung, Ansaugluft */
function spalten(H){const f=(...R)=>{for(const r of R){const i=H.findIndex(h=>r.test(h));if(i>=0)return i}return-1};
return{t:f(/^(zeit|time|timestamp|t)\b/i),n:f(/rpm|drehzahl|engine ?speed|\bn_?32\b|^n$|nmot/i),v:f(/^tempo\b|vehicle ?speed|geschwindigkeit|\bvs(_|\b)|\bspeed.*km\/h/i),g:f(/fahrpedal|accelerator|pedal|\bpvs/i,/drosselklappe|throttle|\btps/i),l:f(/mg\/?(stk|hub|str|stroke)/i,/maf_?st|\bload\b/i),a:f(/ansaugluft|intake.*(temp|air)|\btia\b|\biat\b/i)}}
/** Vollgaszüge aus einer CSV holen */
function zuege(D){const C=spalten(D.H);if(C.t<0)throw'Zeitspalte nicht gefunden';if(C.n<0)throw'Drehzahl nicht gefunden';
let R=D.R.map(r=>({t:r[C.t],n:r[C.n],v:C.v<0?NaN:r[C.v],g:C.g<0?NaN:r[C.g],l:C.l<0?NaN:r[C.l],a:C.a<0?NaN:r[C.a]})).filter(r=>isFinite(r.t)&&isFinite(r.n)&&r.n>300);if(R.length<8)throw'zu wenige Messpunkte';
const dt=med(R.slice(1).map((r,i)=>r.t-R[i].t).filter(x=>x>0));if(!(dt>0))throw'Zeitspalte läuft nicht';if(dt>5)R.forEach(r=>r.t/=1000);
const mx=k=>Math.max(...R.map(r=>isFinite(r[k])?r[k]:-1)),gm=mx('g'),lm=mx('l'),voll=gm>=45?r=>r.g>=.9*gm:lm>100?r=>r.l>=.8*lm:()=>true;
const Z=[];let z=[];const ab=()=>{if(z.length)Z.push(z);z=[]};
for(const r of R){const p=z.at(-1);if(!voll(r)){ab();continue}if(p&&(r.t-p.t>1.5||r.n<p.n-60))ab();if(p&&r.t<=p.t)continue;z.push(r)}ab();
const gut=Z.filter(z=>z.length>=8&&z.at(-1).n-z[0].n>=1200&&z.at(-1).t-z[0].t>=1.5);
if(!gut.length)throw gm>=45||lm>100?'kein durchgehender Vollgaszug über mindestens 1200 U/min in einem Gang gefunden':'kein Zug über mindestens 1200 U/min gefunden';return gut}
/** Gang aus dem Verhältnis Drehzahl zu Tempo; 0 = nicht erkennbar */
function gang(z,gb,fz){const w=FAHRT.auto(gb,fz),q=med(z.filter(r=>r.v>20).map(r=>r.n/r.v));if(!isFinite(q))return 0;let b=0,d=.1;w.r.forEach((_,i)=>{const e=Math.abs(FAHRT.upm(w,i,1/3.6)/q-1);if(e<d){d=e;b=i+1}});return b}
const korr=r=>({T:Math.max(.9,Math.min(1.12,1013/r.p*Math.sqrt((273+r.temp)/293))),l:Math.max(.85,Math.min(1.2,1013/r.p*(273+r.temp)/293))});
/** Moment und Füllung je 100 U/min aus einem Zug */
function rechne(r,m=S.g){if(!r.gang)return null;const w=FAHRT.auto(r.gb,r.fz),i=r.gang-1,k=w.r[i]*w.FD,P=r.pts,dt=med(P.slice(1).map((p,j)=>p[0]-P[j][0])),h=Math.max(.35,2.2*dt),t0=P[0][0]+Math.min(.4,2*dt),K=korr(r);
const vn=2*Math.PI*w.RW/60/k,me=m*(1.03+.0014*k*k),rho=(r.p/1013)*(293/(273+r.temp)),o={};
/* örtliche Anpassung n(t) = a + b·x + c·x²; b ist der Drehzahlanstieg */
const fit=t=>{const s=[0,0,0,0,0],y=[0,0,0];let lw=0,ls=0,cnt=0;for(const p of P){const x=p[0]-t,g=Math.exp(-.5*(x/h)**2);if(g<.01)continue;if(g>.3)cnt++;let q=g;for(let j=0;j<5;j++){s[j]+=q;q*=x}y[0]+=g*p[1];y[1]+=g*p[1]*x;y[2]+=g*p[1]*x*x;if(p[2]>0){lw+=g;ls+=g*p[2]}}
const[a,b,c,d,e]=s,D=a*(c*e-d*d)-b*(b*e-c*d)+c*(b*d-c*c);if(cnt<3||Math.abs(D)<1e-12)return null;
return{n:(y[0]*(c*e-d*d)-b*(y[1]*e-d*y[2])+c*(y[1]*d-c*y[2]))/D,b:(a*(y[1]*e-d*y[2])-y[0]*(b*e-c*d)+c*(b*y[2]-c*y[1]))/D,l:lw>0?ls/lw:NaN}};
const te=P.at(-1)[0]-Math.max(.2,.6*h),L=[];for(let t=t0;t<=te;t+=.05){const f=fit(t);if(f&&f.b>0)L.push(f)}
for(let j=1;j<L.length;j++)for(let n=Math.ceil(L[j-1].n/100)*100;n<=L[j].n;n+=100){const q=(n-L[j-1].n)/((L[j].n-L[j-1].n)||1),b=L[j-1].b+(L[j].b-L[j-1].b)*q,v=n*vn,F=me*b*vn+.6*rho*w.cA*v*v+w.fr*m*9.81,T=F*w.RW/(k*w.e)*K.T,l=(L[j-1].l+(L[j].l-L[j-1].l)*q)*K.l;if(o[n]==null)o[n]={T,l}}
return Object.keys(o).length>=6?o:null}
/** Mittel je Gruppe: Kurve, Streuung zwischen den Fahrten */
function gruppe(g){const A=S.runs.filter(r=>r.w===g).map(r=>({r,o:rechne(r)})).filter(x=>x.o);if(!A.length)return null;const o={};for(const{o:c}of A)for(const n in c)(o[n]=o[n]||[]).push(c[n]);
/* nur Drehzahlen, die alle Fahrten abdecken: sonst verfälschen Bergauf-Fahrten den Rand */const alle=Object.keys(o).filter(n=>o[n].length===A.length),K={};for(const n of alle.length>=10?alle:Object.keys(o)){const L=o[n].map(x=>x.l).filter(isFinite);K[n]={T:mit(o[n].map(x=>x.T)),l:L.length?mit(L):NaN,z:o[n].length}}
return{A,K,n:A.length}}
/* mittlerer Wert je Fahrt relativ zu einer Bezugskurve, nur im gemeinsamen Drehzahlbereich */
const rel=(G,B,N,k)=>G.A.map(({o})=>{const M=N.filter(n=>o[n]&&isFinite(o[n][k])&&B[n]);return M.length?mit(M.map(n=>o[n][k]/B[n][k])):NaN}).filter(isFinite);
const streu=a=>a.length<2?NaN:Math.sqrt(a.reduce((s,x)=>s+(x-mit(a))**2,0)/(a.length-1)/a.length);
/* Student-t für 95 %, je weniger Fahrten, desto vorsichtiger */const TQ=[0,12.7,4.3,3.2,2.8,2.6,2.45];
function vergleich(V,N,k){const M=Object.keys(V.K).filter(n=>N.K[n]&&isFinite(V.K[n][k])&&isFinite(N.K[n][k]));if(M.length<5)return null;
const a=rel(V,V.K,M,k),b=rel(N,V.K,M,k);if(!a.length||!b.length)return null;const d=mit(b)/mit(a)-1,s=Math.hypot(streu(a),streu(b)),f=k==='T'?.02:.01;
/* Unsicherheit: Streuung der Fahrten, aber nie weniger als die Grenze des Verfahrens */return{d,u:isFinite(s)?Math.max(f,s*(TQ[a.length+b.length-2]||2.2)):NaN,von:+M[0],bis:+M.at(-1),abs:mit(M.map(n=>N.K[n][k]-V.K[n][k])),M}}
/** Abgleich aus den Vorher-Fahrten: Faktor je Drehzahl gegenüber der Rechnung für das Original */
function faktor(V){const mo=FAHRT.serie(),N=Object.keys(V.K).map(Number).sort((a,b)=>a-b),F=N.map(n=>V.K[n].T/mo(n));if(N.length<10)return null;
const G=N.map((n,i)=>{let s=0,w=0;N.forEach((m,j)=>{const g=Math.exp(-.5*((m-n)/250)**2);s+=g*F[j];w+=g});return s/w}),m=mit(G);
return{N,G,m,ok:m>.75&&m<1.25&&G.every(x=>x>.6&&x<1.4),f:n=>{if(n<=N[0])return G[0];for(let i=1;i<N.length;i++)if(n<=N[i])return G[i-1]+(G[i]-G[i-1])*(n-N[i-1])/(N[i]-N[i-1]);return G.at(-1)}}}
function zeige(){for(const[i,k]of[['mfg','g'],['mft','t'],['mfp','p']])if(document.activeElement!==el(i))el(i).value=de(S[k]);
el('mfw').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.w===wer));
const V=gruppe('v'),N=gruppe('n'),t=(k,v,u='')=>`<div><small>${k}</small><b>${v} <small>${u}</small></b></div>`,pk=G=>Math.max(...Object.entries(G.K).map(([n,x])=>n*x.T/9549));
const KA=V&&O?faktor(V):null;AUS={V,N,KA};if(S.on&&!KA?.ok)S.on=false;FAHRT.kal=S.on&&KA?{f:KA.f,m:S.g,fz:V.A[0].r.fz}:null;
const T=V&&N?vergleich(V,N,'T'):null,L=V&&N?vergleich(V,N,'l'):null;let h='';
if(V)h+=t('Vorher',de(pk(V)),'kW');if(N)h+=t('Nachher',de(pk(N)),'kW');
if(T)h+=t('Drehmoment',pm(T.d*100,1)+' %',isFinite(T.u)?'<br>± '+de(T.u*100,1)+' %':'');if(L)h+=t('Luftfüllung',pm(L.d*100,1)+' %',isFinite(L.u)?'<br>± '+de(L.u*100,1)+' %':'');
if(T&&O&&W){const mo=FAHRT.serie(),mw=FAHRT.jetzt();h+=t('Rechnung sagt',pm(mit(T.M.map(n=>mw(+n)-mo(+n))),1),'Nm')+t('Gemessen',pm(T.abs,1),'Nm')}
if(KA&&!N)h+=t('Zur Rechnung',pm((KA.m-1)*100,1),'%');el('mfs').innerHTML=h;
const vd=(c,i,a,b)=>`<div class="vd ${c}" style="margin-top:14px"><div class="ic">${I(i)}</div><div><b>${a}</b><div class="hint">${b}</div></div></div>`;let u='';
if(T||L){const wenig=V.n<2||N.n<2,B=[T,L].filter(x=>x&&isFinite(x.u)),plus=B.filter(x=>x.d>x.u).length,minus=B.filter(x=>x.d<-x.u).length,sg=B.filter(x=>Math.abs(x.d)>x.u),wo=(sg.length===2?'Drehmoment und Luftfüllung liegen':sg[0]===T?'Das Drehmoment liegt':'Die Luftfüllung liegt')+' klar außerhalb der Messgenauigkeit.'+(sg.length===1&&B.length===2?` Beim ${sg[0]===T?'Vergleich der Luftfüllung':'Drehmoment'} streuen die Fahrten noch zu stark.`:'');
u=wenig?vd('m','info','Noch keine sichere Aussage','Mit nur einer Fahrt je Seite lässt sich nicht sagen, ob der Unterschied echt ist. Bitte mindestens je 2, besser 3 Fahrten.')
:plus&&minus?vd('w','alert','Messungen widersprechen sich','Drehmoment und Luftfüllung zeigen in verschiedene Richtungen. Gewicht, Strecke und Wind waren vermutlich nicht gleich.')
:plus?vd('','check','Messbar besser',wo):minus?vd('w','alert','Messbar schlechter',wo)
:vd('m','info','Kein messbarer Unterschied','Der Unterschied ist kleiner als die Messgenauigkeit.')}
else if(V&&N)u=vd('m','info','Vergleich nicht möglich','Vorher und Nachher haben keinen gemeinsamen Drehzahlbereich.');
if(KA&&!KA.ok)u+=vd('w','alert','Werte passen nicht zum Auto',`Gemessen ${de(KA.m*100)} % des erwarteten Drehmoments. Bitte Gang, Getriebe, Felgen und Gewicht prüfen. Der Abgleich ist gesperrt.`);
el('mfv').innerHTML=u;const a=el('mfa');a.hidden=!KA?.ok;a.className=S.on?'':'pr';a.textContent=S.on?'Abgleich ausschalten':'Simulation auf mein Auto abgleichen';
el('mfh').innerHTML=S.runs.map((r,i)=>{const o=rechne(r),n=o?Object.keys(o).map(Number):[],kw=o?Math.max(...n.map(x=>x*o[x].T/9549)):0;return`<div class="mfr"><div><b>${esc(r.name)}</b><div class="hint">${o?`${n[0]}–${n.at(-1)} U/min · ${de(kw)} kW · ${de(r.temp)} °C`:r.gang?'nicht auswertbar, zu wenige Messpunkte':'Bitte den Gang wählen'}</div></div>
<div class="row"><select data-i="${i}" data-k="w" aria-label="Vorher oder nachher"><option value="v"${r.w==='v'?' selected':''}>Vorher</option><option value="n"${r.w==='n'?' selected':''}>Nachher</option></select><select data-i="${i}" data-k="gang" aria-label="Gang">${r.gang?'':'<option value="0" selected>Gang?</option>'}${[2,3,4,5].map(x=>`<option value="${x}"${r.gang===x?' selected':''}>${x}. Gang</option>`).join('')}</select><button data-x="${i}">Entfernen</button></div></div>`}).join('');
male(V,N)}
function male(V,N){const c=el('mfk');c.hidden=el('mfl').hidden=!(V||N);if(c.hidden||window.TAB!=='f')return;const[x,w,h]=FAHRT.cv(c,220),p={l:34,r:8,t:10,b:22},mo=FAHRT.serie(),Y=[];for(let n=1000;n<=6600;n+=100)Y.push([n,mo(n)]);
const alle=[...Y.map(y=>y[1]),...[V,N].filter(Boolean).flatMap(G=>Object.values(G.K).map(k=>k.T))],lo=Math.max(0,Math.floor(Math.min(...alle)/50)*50),hi=Math.ceil(Math.max(...alle)/50)*50,X=n=>p.l+(w-p.l-p.r)*(n-1000)/5600,yy=v=>h-p.b-(h-p.t-p.b)*(v-lo)/((hi-lo)||1);
FAHRT.grid(x,w,h,p,4);x.fillStyle='#969ba4';for(let i=0;i<=4;i++)x.fillText(Math.round(lo+(hi-lo)*(4-i)/4),4,p.t+(h-p.t-p.b)*i/4+3);for(let n=1000;n<=6000;n+=1000)x.fillText(n,X(n)-10,h-6);
const zg=(A,f,b,d)=>{x.beginPath();A.forEach(([n,v],i)=>i?x.lineTo(X(n),yy(v)):x.moveTo(X(n),yy(v)));x.strokeStyle=f;x.lineWidth=b;x.setLineDash(d||[]);x.stroke();x.setLineDash([])};
zg(Y,'#8ab6e8',1.6,[4,4]);for(const[G,f]of[[V,'#a4a8af'],[N,'#79c2a0']])if(G){for(const{o}of G.A)zg(Object.entries(o).map(([n,k])=>[+n,k.T]),f+'55',1);zg(Object.entries(G.K).map(([n,k])=>[+n,k.T]),f,2.6)}}
/* nach jeder Änderung auch Leistung und Fahrt neu rechnen */
const neu=()=>{save();zeige();FAHRT.neu()};
/** Aufzeichnung übernehmen */
function nimm(text,name){let Z;try{Z=zuege(CSVLES(text))}catch(e){const m=typeof e==='string'?e:'Datei nicht lesbar';el('mfi').textContent=`${name}: ${m}. Es wurde nichts übernommen.`;st('Messfahrt nicht übernommen');return 0}
const gb=FAHRT.gb,fz=FAHRT.fz,d=new Date().toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'});let k=0;
for(const z of Z){const pts=z.map(r=>[+(r.t-z[0].t).toFixed(3),+r.n.toFixed(1),isFinite(r.l)?+r.l.toFixed(1):0]),sg=JSON.stringify(pts);if(S.runs.some(r=>JSON.stringify(r.pts)===sg))continue;const a=med(z.map(r=>r.a).filter(isFinite));
S.runs.push({name:`Fahrt ${S.nr=(S.nr||0)+1} · ${d}`,w:wer,gb,fz,gang:gang(z,gb,fz),temp:a>-30&&a<70?a:S.t,p:S.p,pts});k++}
if(S.runs.length>30)S.runs.splice(0,S.runs.length-30);
el('mfi').textContent=k?`${name}: ${k===1?'1 Vollgaszug':k+' Vollgaszüge'} übernommen.`:`${name}: schon übernommen.`;neu();return k}
window.MESS=(t,n)=>{const k=nimm(t,n);goTab('f',1);sec.scrollIntoView();return k};
el('mff').onchange=async e=>{const f=e.target.files[0];if(!f)return;const t=await f.text();e.target.value='';nimm(t,f.name)};
el('mfw').onclick=e=>{const b=e.target.closest('button');if(b){wer=b.dataset.w;zeige()}};
const GR={mfg:['g',1000,3500],mft:['t',-30,50],mfp:['p',800,1080]};for(const i in GR)el(i).onchange=e=>{const[k,a,b]=GR[i],v=zahl(e.target.value);if(!(v>=a&&v<=b)){st(`Möglich sind ${a} bis ${b}`);e.target.value=de(S[k]);return}S[k]=v;if(k==='g')neu();else{save();st('Gilt für die nächsten Aufzeichnungen')}};
el('mfa').onclick=()=>{S.on=!S.on;neu();st(S.on?'Simulation rechnet jetzt mit deinem Motor':'Simulation rechnet wieder mit Werkswerten')};
el('mfh').onchange=e=>{const t=e.target;if(t.dataset.i==null)return;S.runs[+t.dataset.i][t.dataset.k]=t.dataset.k==='gang'?+t.value:t.value;neu()};
el('mfh').onclick=e=>{const b=e.target.closest('[data-x]');if(b&&confirm(`${S.runs[+b.dataset.x].name} entfernen?`)){S.runs.splice(+b.dataset.x,1);neu()}};
/** von sim.js, wenn BIN, Auto oder Sprit wechseln */
window.messNeu=()=>{if(!S.g)S.g=FAHRT.auto(FAHRT.gb,FAHRT.fz).MS;zeige()};
window.messTest=()=>AUS;
addEventListener('resize',()=>{if(window.TAB==='f')male(AUS?.V,AUS?.N)});
READY.then(async()=>{const x=await DB.get('mf').catch(()=>null);if(x&&Array.isArray(x.runs))S={...DEF,...x};messNeu();if(S.on)FAHRT.neu()});
})();
