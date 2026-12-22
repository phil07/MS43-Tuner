/* Kennfeld-Editor: Auswahl, Wert/Prozent/Festwert, Werkzeuge, Ansichten, Diagramm.
   Wird vor dem Hauptskript geladen; hier stehen nur Funktionen, edInit() verbindet die Bedienung. */
const ED={sc:'f',a:-1,b:-1,op:'w',am:{w:'',p:'5',f:''},vw:'w',gr:false,ya:-.7,ok:null,cb:null};
const nz=v=>{const n=parseFloat(String(v).trim().replace(',','.'));return isFinite(n)?n:NaN};
const sg=v=>(v>0?'+':'')+fmt(v);
const pct=(p,o)=>Math.abs(o)>1e-9?(p-o)/Math.abs(o)*100:NaN;
const fp=v=>isFinite(v)?(v>0?'+':'')+String(+v.toFixed(1))+' %':'–';
/** Auswahl als Rechteck [Zeile von, bis, Spalte von, bis] */
function edBox(){const m=cur,r=Math.floor(sel/m.c),c=sel%m.c;if(sel<0)return null;
if(ED.sc==='a')return[0,m.r-1,0,m.c-1];if(ED.sc==='z')return[r,r,0,m.c-1];if(ED.sc==='s')return[0,m.r-1,c,c];
if(ED.sc==='b'&&ED.a>=0){const b=ED.b<0?ED.a:ED.b,r1=Math.floor(ED.a/m.c),r2=Math.floor(b/m.c),c1=ED.a%m.c,c2=b%m.c;return[Math.min(r1,r2),Math.max(r1,r2),Math.min(c1,c2),Math.max(c1,c2)]}
return[r,r,c,c]}
function edIds(){const b=edBox(),L=[];if(b)for(let r=b[0];r<=b[1];r++)for(let c=b[2];c<=b[3];c++)L.push(r*cur.c+c);return L}
/* Differenz-Ansicht: grün = erhöht, rot = verringert, kräftiger = stärker */
const dcol=t=>t>0?`hsl(152 ${24+18*t}% ${17+15*t}%)`:t<0?`hsl(3 ${24+24*-t}% ${18+19*-t}%)`:'#1d2024';
function redrawTb(){const m=cur;if(!m||!O){$('tb').innerHTML=$('tl').innerHTML='';return}
const n=m.r*m.c,vw=n>1?ED.vw:'w',abs=vw==='w'||vw==='o',R=cpR(),V=[],A=[];let lo=1/0,hi=-1/0,mx=0;
for(let i=0;i<n;i++){const v=P(W,m,i),o=P(R,m,i);A.push(v-o);const x=vw==='w'?v:vw==='o'?o:vw==='d'?v-o:pct(v,o);V.push(x);if(abs)for(const y of[v,o])if(isFinite(y)){lo=Math.min(lo,y);hi=Math.max(hi,y)}if(isFinite(x)){mx=Math.max(mx,Math.abs(x))}}
const S=new Set(edIds());
let h='<table><tr><td class="h cn"></td>';for(let c=0;c<m.c;c++){const v=lab(m.X,c,W);h+=`<td class="h${m.X.u==LU&&v>=LT?' hl':''}" data-c="${c}">${fa(v)}</td>`}h+='</tr>';
for(let r=0;r<m.r;r++){const v=lab(m.Y,r,W);h+=`<tr><td class="h rh${m.Y.u==LU&&v>=LT?' hl':''}" data-r="${r}">${fa(v)}</td>`;
for(let c=0;c<m.c;c++){const i=r*m.c+c,p=V[i],d=A[i],t=hi>lo?(p-lo)/(hi-lo):.5,ch=Math.abs(d)>1e-6;
h+=`<td data-i="${i}" style="background:${abs?heat(isFinite(t)?t:0):dcol(ch&&mx?(isFinite(p)?p/mx:Math.sign(d)):0)}" class="${S.has(i)?'s ':''}${!abs?(ch?'':'z'):d>1e-6?'u':d<-1e-6?'d':''}">${abs?fmt(p):!ch?'·':vw==='d'?sg(p):fp(p).replace(' %','')}</td>`}h+='</tr>'}
$('tb').innerHTML=h+'</table>';
const ax=a=>a.u?(a.u==LU?'Last mg/Hub':a.u==='rpm'?'Drehzahl U/min':esc(a.u)):'–';
$('tl').innerHTML=n<2?'':`<div class="lg2">${abs?`<span>${fmt(lo)}<i style="background:linear-gradient(90deg,${[0,.2,.4,.6,.8,1].map(heat).join()})"></i>${fmt(hi)}</span>`:''}<span><i class="u"></i>${R===O?'erhöht':'höher als 2. BIN'}</span><span><i class="d"></i>${R===O?'verringert':'niedriger'}</span></div>${vw==='o'?`<div class="hint" style="margin-top:6px;color:var(--t)">Du siehst: ${cpN()}. Markiert ist, wo dein Stand abweicht.</div>`:''}${cpAx(m,R)?'<div class="hint" style="margin-top:6px;color:var(--wa)">Die Achsen sind in der zweiten BIN anders. Gleiche Felder gelten dort für andere Punkte.</div>':''}<div class="hint" style="margin-top:6px">Spalten: ${ax(m.X)} · Zeilen: ${ax(m.Y)}${m.X.u==LU||m.Y.u==LU?` · <span style="color:var(--wa)">orange</span> = hohe Last ab ${LT} mg/Hub`:''}</div>`;
$('vo').textContent=cpN();$('vb').style.display=n>1?'':'none';$('vb').querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===ED.vw));$('gb2').classList.toggle('on',ED.gr);graph()}
function tiles(){const m=cur,L=edIds(),av=B=>{let s=0,k=0;for(const i of L){const v=P(B,m,i);if(isFinite(v)){s+=v;k++}}return k?s/k:NaN},p=av(W),o=av(cpR()),x=L.length>1?'Ø ':'';
return`<div class="st4"><div><small>${x}Jetzt</small><b id="tv">${fmt(p)}</b></div><div><small>${x}${cpN()}</small><b>${fmt(o)}</b></div><div><small>${x}Änderung</small><b id="td">${sg(p-o)}<small><br>${fp(pct(p,o))}</small></b></div></div>`}
function pnl(){const m=cur;if(!m||!O)return $('pn').innerHTML='';
const one=m.r*m.c===1;if(one)sel=0;
if(sel<0)return $('pn').innerHTML='<div class="hint" style="margin:14px 0 12px">Zum Ändern ein Feld antippen. Ein Tipp auf einen Zeilen- oder Spaltenkopf wählt die ganze Reihe.</div><button data-s="a">Ganzes Kennfeld wählen</button>';
const L=edIds(),st0=res(m),u=ED.op==='p'?'%':/iga/.test(m.t)?'°':'';if(ED.am.w==='')ED.am.w=fmt(st0);if(ED.am.f==='')ED.am.f=fmt(P(W,m,sel));
const two=m.r>1&&m.c>1,SC=[['f','Feld'],...(two?[['z','Zeile'],['s','Spalte']]:[]),['b','Bereich'],['a','Alles']];
const Q=ED.op==='p'?[1,2,5,10]:ED.op==='w'?[1,2,4,8].map(k=>+(k*st0).toPrecision(4)):[];
const seg=(n,A,v)=>`<div class="sg wd">${A.map(([k,t])=>`<button data-${n}="${k}"${k===v?' class="on"':''}>${t}</button>`).join('')}</div>`;
$('pn').innerHTML=`${one?'':`<div class="lb">Auswahl<span>${ED.sc==='b'&&ED.b<0?'gegenüberliegende Ecke antippen':L.length+(L.length>1?' Felder':' Feld')}</span></div>${seg('s',SC,ED.sc)}`}
${tiles()}<div class="lb">Ändern um</div>${seg('o',[['w','Wert'],['p','Prozent'],['f','Festwert']],ED.op)}
<div class="stp${ED.op==='f'?' fx':''}">${ED.op==='f'?'':'<button id="mi" aria-label="Verringern">−</button>'}<label><input type="text" inputmode="decimal" id="am" value="${esc(ED.am[ED.op])}" aria-label="Betrag" autocomplete="off"><span>${u}</span></label>${ED.op==='f'?'<button id="fs" class="pr">Setzen</button>':'<button id="pu" aria-label="Erhöhen">+</button>'}</div>
${Q.length?`<div class="ch2 qk">${Q.map(q=>`<button data-q="${q}"${nz(ED.am[ED.op])===q?' class="on"':''}>${fmt(q)}${ED.op==='p'?' %':''}</button>`).join('')}</div>`:''}
<div class="lb">Werkzeuge</div><div class="ch2 tk"><button data-t="orig">Auf Original</button>${cpR()!==O?'<button data-t="take">Aus 2. BIN</button>':''}${one?'':`<button data-t="glatt"${L.length<2?' disabled':''}>Glätten</button><button data-t="lin"${L.length<3?' disabled':''}>Verlauf</button><button data-t="copy">Kopieren</button><button data-t="paste"${ED.cb?'':' disabled'}>Einfügen</button>`}</div>
<details><summary class="hint">Erklärung und technische Details</summary><div class="hint">${one?'':'<b>Glätten</b> gleicht jedes gewählte Feld an seine Nachbarn an. <b>Verlauf</b> füllt gleichmäßig zwischen den Eckwerten der Auswahl. <b>Einfügen</b> beginnt oben links in der Auswahl. '}Prozent rechnet vom jetzigen Wert; + erhöht immer, auch bei negativen Werten. Kleinster Schritt: ${fmt(st0)}.</div><div class="hint" style="font-family:var(--mo);margin:8px 0">Zeile ${fa(lab(m.Y,Math.floor(sel/m.c)))} · Spalte ${fa(lab(m.X,sel%m.c))} · Raw 0x${rv(W,off(m,sel),m.b,m.le).toString(16).toUpperCase()} · Adresse ${hx(off(m,sel)+base)} · ${m.b*8}-bit</div></details>`}
/** Zielwerte schreiben, danach ehrlich melden: geändert, zu klein für einen Schritt, am Wertebereich begrenzt */
function edWrite(L,T,name){const m=cur,rs=res(m);let far=0;
L.forEach((i,k)=>{const o=P(O,m,i),d=T[k]-o,lim=/iga/i.test(m.t)?10:Math.max(40*rs,Math.abs(o)*.25);if(Math.abs(d)>lim+1e-9&&Math.abs(d)>Math.abs(P(W,m,i)-o)+1e-9&&Math.abs(d)>Math.abs(far))far=d});
if(far&&ED.ok!==m){if(!confirm(`Das weicht stark vom Original ab (bis ${sg(far)}). Trotzdem übernehmen?`))return;ED.ok=m}
let ch=0,sm=0,li=0,no=0;
L.forEach((i,k)=>{const c=P(W,m,i),v=inv(m,T[k]);if(!isFinite(T[k])||!isFinite(v)){no++;return}setRaw(m,i,v);const n=P(W,m,i);if(Math.abs(n-c)>1e-9)ch++;else if(Math.abs(T[k]-c)>1e-9&&Math.abs(T[k]-c)<=rs*.5+1e-9)sm++;if(Math.abs(n-T[k])>rs*.51+1e-9)li++});
if(ch)save();ui();
st(`${name}: ${ch} ${ch===1?'Feld':'Felder'} geändert`+(sm?` · ${sm} unverändert, kleiner als ein Schritt (${fmt(rs)})`:'')+(li?` · ${li} am Wertebereich begrenzt`:'')+(no?` · ${no} nicht berechenbar`:''))}
function edStep(dir){const m=cur,a=nz(ED.am[ED.op]);if(!m||!O||sel<0)return;if(ED.vw==='o')ED.vw='w';if(!isFinite(a)||(ED.op!=='f'&&a<=0))return st('Bitte eine Zahl größer als 0 eingeben');
const L=edIds(),T=L.map(i=>{const c=P(W,m,i);return ED.op==='f'?a:c+dir*(ED.op==='p'?Math.abs(c)*a/100:a)});edWrite(L,T,ED.op==='f'?'Festwert '+fmt(a):(dir>0?'+':'−')+fmt(a)+(ED.op==='p'?' %':''))}
const edPos=(d,n)=>{const v=[...Array(n).keys()].map(i=>+lab(d,i,W)),up=v.every((x,i)=>isFinite(x)&&(!i||x>v[i-1])),dn=v.every((x,i)=>isFinite(x)&&(!i||x<v[i-1]));return up||dn?v:v.map((_,i)=>i)};
function edTool(t){const m=cur,b=edBox(),L=edIds();if(!m||!O||!b)return;if(ED.vw==='o'&&t!=='copy')ED.vw='w';
if(t==='take'){const R=cpR();if(cpAx(m,R)&&!confirm('Die Achsen sind in der zweiten BIN anders. Trotzdem übernehmen?'))return;return edWrite(L,L.map(i=>P(R,m,i)),'Aus 2. BIN')}
if(t==='orig'){for(const i of L){const o=off(m,i);if(o>=0&&o+m.b<=W.length)W.set(O.subarray(o,o+m.b),o)}save();ui();return st(`${L.length} ${L.length===1?'Feld':'Felder'} auf Original`)}
if(t==='glatt'){const g=(r,c)=>r<0||c<0||r>=m.r||c>=m.c?NaN:P(W,m,r*m.c+c);
return edWrite(L,L.map(i=>{const r=Math.floor(i/m.c),c=i%m.c;let s=0,w=0;for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const v=g(r+y,c+x),k=(2-Math.abs(y))*(2-Math.abs(x));if(isFinite(v)){s+=v*k;w+=k}}return s/w}),'Glätten')}
if(t==='lin'){const[r1,r2,c1,c2]=b,Y=edPos(m.Y,m.r),X=edPos(m.X,m.c),e=(r,c)=>P(W,m,r*m.c+c),A=e(r1,c1),B=e(r1,c2),C=e(r2,c1),D=e(r2,c2);
return edWrite(L,L.map(i=>{const r=Math.floor(i/m.c),c=i%m.c,y=r2>r1?(Y[r]-Y[r1])/(Y[r2]-Y[r1]):0,x=c2>c1?(X[c]-X[c1])/(X[c2]-X[c1]):0;return(A*(1-x)+B*x)*(1-y)+(C*(1-x)+D*x)*y}),'Verlauf')}
if(t==='copy'){ED.cb={r:b[1]-b[0]+1,c:b[3]-b[2]+1,v:L.map(i=>P(W,m,i))};const s=[];for(let r=0;r<ED.cb.r;r++)s.push(ED.cb.v.slice(r*ED.cb.c,(r+1)*ED.cb.c).map(v=>fmt(v)).join('\t'));
try{navigator.clipboard?.writeText(s.join('\n')).catch(()=>{})}catch(e){}pnl();return st(`${L.length} ${L.length===1?'Wert':'Werte'} kopiert`)}
if(t==='paste'&&ED.cb){const q=ED.cb;if(q.v.length===1)return edWrite(L,L.map(()=>q.v[0]),'Einfügen');
if(b[0]+q.r>m.r||b[2]+q.c>m.c)return st(`Passt nicht: ${q.r}×${q.c} Werte ab diesem Feld`);
const I=[];for(let r=0;r<q.r;r++)for(let c=0;c<q.c;c++)I.push((b[0]+r)*m.c+b[2]+c);edWrite(I,q.v,'Einfügen')}}
/* Diagramm: Linie (mit Original) bei einer Achse, drehbare 3D-Fläche bei zwei Achsen */
function graph(){const cv=$('gr'),m=cur,on=ED.gr&&m&&O&&m.r*m.c>1;$('gw').style.display=on?'':'none';if(!on)return;const w=cv.clientWidth,h=270,d=devicePixelRatio||1;if(!w)return;
cv.width=w*d;cv.height=h*d;cv.style.height=h+'px';const x=cv.getContext('2d');x.scale(d,d);x.font='11px system-ui';x.lineJoin='round';
const n=m.r*m.c,V=[],Z=[],R=cpR(),so=ED.vw==='o';for(let i=0;i<n;i++){V.push(P(W,m,i));Z.push(P(R,m,i))}const E=so&&m.r>1&&m.c>1?Z:V;
const F=V.concat(Z).filter(isFinite);if(!F.length)return;const lo=Math.min(...F),hi=Math.max(...F),nv=v=>hi>lo?(v-lo)/(hi-lo):.5,S=new Set(edIds());
if(m.r===1||m.c===1){const A=m.c===1?m.Y:m.X,X=edPos(A,n),px=i=>44+(w-60)*(X[i]-X[0])/((X[n-1]-X[0])||1),py=v=>h-28-(h-46)*nv(v);
x.strokeStyle='rgba(255,255,255,.08)';x.fillStyle='#969ba4';for(let k=0;k<5;k++){const y=py(lo+(hi-lo)*k/4);x.beginPath();x.moveTo(44,y);x.lineTo(w-16,y);x.stroke();x.fillText(fmt(+(lo+(hi-lo)*k/4).toPrecision(4)),2,y+4)}
for(let i=0;i<n;i+=Math.max(1,Math.ceil(n/6))){const t=fa(lab(A,i,W)),l=x.measureText(t).width;x.fillText(t,Math.min(w-l-2,px(i)-l/2),h-8)};
const ln=(B,c,q)=>{x.beginPath();B.forEach((v,i)=>i?x.lineTo(px(i),py(v)):x.moveTo(px(i),py(v)));x.setLineDash(q);x.strokeStyle=c;x.lineWidth=2;x.stroke();x.setLineDash([])};ln(Z,'#6d727b',[4,4]);ln(V,'#8ab6e8',[]);
x.fillStyle='#fff';V.forEach((v,i)=>{if(S.has(i)){x.beginPath();x.arc(px(i),py(v),4,0,7);x.fill()}});$('gt').textContent=`Gestrichelt: ${cpN()}. Punkte: Auswahl.`;return}
const c=Math.cos(ED.ya),s=Math.sin(ED.ya),sc=Math.min(w*.69,400),pr=(r,k,v)=>{const a=k/(m.c-1)-.5,b=r/(m.r-1)-.5,X=a*c-b*s,Y=a*s+b*c;return[w/2+X*sc,h*.69+Y*sc*.36-nv(v)*h*.42,Y]};
const N=E.map((v,i)=>pr(Math.floor(i/m.c),i%m.c,isFinite(v)?v:lo)),Q=[];
for(let r=0;r<m.r-1;r++)for(let k=0;k<m.c-1;k++){const i=r*m.c+k,q=[i,i+1,i+m.c+1,i+m.c];Q.push([q.reduce((t,j)=>t+N[j][2],0),q])}Q.sort((a,b)=>a[0]-b[0]);
x.strokeStyle='rgba(255,255,255,.16)';x.beginPath();[[0,0],[0,m.c-1],[m.r-1,m.c-1],[m.r-1,0]].forEach(([r,k],j)=>{const p=pr(r,k,lo);j?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.closePath();x.stroke();
for(const[,q]of Q){x.beginPath();q.forEach((j,k)=>k?x.lineTo(N[j][0],N[j][1]):x.moveTo(N[j][0],N[j][1]));x.closePath();x.fillStyle=heat(q.reduce((t,j)=>t+nv(E[j]),0)/4);x.fill();const chg=q.some(j=>Math.abs(V[j]-Z[j])>1e-6);x.strokeStyle=chg?'rgba(255,255,255,.6)':'rgba(0,0,0,.4)';x.lineWidth=chg?1:.7;x.stroke()}
x.fillStyle='#fff';for(const i of S)if(S.size<n){x.beginPath();x.arc(N[i][0],N[i][1],3,0,7);x.fill()}
x.fillStyle='#969ba4';const tx=(r,k,t)=>{const p=pr(r,k,lo),l=x.measureText(t).width;x.fillText(t,Math.max(2,Math.min(w-l-2,p[0]+(p[0]>w/2?6:-l-6))),Math.min(h-4,p[1]+14))};
tx(0,m.c-1,'Spalte '+fa(lab(m.X,m.c-1)));tx(m.r-1,0,'Zeile '+fa(lab(m.Y,m.r-1)));tx(0,0,fa(lab(m.X,0))+' / '+fa(lab(m.Y,0)));
$('gt').textContent=(so?`Du siehst: ${cpN()}. `:'')+'Waagerecht wischen dreht. Farben wie in der Tabelle, helle Kanten: geändert, Punkte: Auswahl.'}
function edReset(){sel=-1;Object.assign(ED,{sc:'f',a:-1,b:-1,op:'w',am:{w:'',p:'5',f:''},ok:null})}
function edInit(){
$('tb').onclick=e=>{const t=e.target.closest('td');if(!t||!cur)return;const D=t.dataset,m=cur;
if(D.r!=null){sel=D.r*m.c;ED.sc=m.c>1?'z':'f'}else if(D.c!=null){sel=+D.c;ED.sc=m.r>1?'s':'f'}
else if(D.i!=null){const i=sel=+D.i;if(ED.sc==='a')ED.sc='f';if(ED.sc==='b'){if(ED.a<0||ED.b>=0){ED.a=i;ED.b=-1}else ED.b=i}}else return;ED.am.f='';redrawTb();pnl()};
$('vb').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v)ED.vw=b.dataset.v;else ED.gr=!ED.gr;redrawTb()};
$('pn').oninput=e=>{if(e.target.id==='am'){ED.am[ED.op]=e.target.value;$('pn').querySelectorAll('[data-q]').forEach(b=>b.classList.toggle('on',+b.dataset.q===nz(e.target.value)))}};
$('pn').onkeydown=e=>{if(e.target.id==='am'&&e.key==='Enter'){e.target.blur();if(ED.op==='f')edStep(1)}};
$('pn').onclick=e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
if(D.s){ED.sc=D.s;if(sel<0)sel=0;if(D.s==='b'){ED.a=sel;ED.b=-1}redrawTb();pnl()}
else if(D.o){ED.op=D.o;pnl()}else if(D.q){ED.am[ED.op]=D.q;pnl()}else if(D.t)edTool(D.t);
else if(b.id==='mi')edStep(-1);else if(b.id==='pu'||b.id==='fs')edStep(1)};
let x0=null;const g=$('gr');g.onpointerdown=e=>{x0=e.clientX;g.setPointerCapture(e.pointerId)};g.onpointermove=e=>{if(x0==null)return;ED.ya+=(e.clientX-x0)*.01;x0=e.clientX;graph()};g.onpointerup=g.onpointercancel=()=>x0=null;
addEventListener('resize',graph)}
