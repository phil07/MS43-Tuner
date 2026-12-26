/* Selbst fahren: Gas, Bremse und Gänge in Echtzeit. Motor aus motor.js, Auto aus sim.js, Begrenzer und Schubabschaltung aus der BIN. */
(()=>{
const cs=document.createElement('style');cs.textContent=`
#dgz{margin:6px 0 0}.dch{display:flex;gap:6px;flex-wrap:wrap;min-height:26px;justify-content:center}.dch span{font-size:12px;padding:3px 10px;border-radius:7px;background:rgba(255,255,255,.05);color:var(--m)}.dch .w{background:rgba(222,176,106,.13);color:var(--wa)}.dch .e{background:rgba(229,128,128,.14);color:var(--er)}
.dpd{display:grid;grid-template-columns:1fr 64px 1fr;gap:10px;margin:14px 0;user-select:none;-webkit-user-select:none}
.ped{position:relative;height:150px;border-radius:16px;background:var(--p);border:1px solid var(--ln);overflow:hidden;touch-action:none;cursor:pointer;-webkit-tap-highlight-color:transparent;outline-offset:2px}
.ped i{position:absolute;left:0;right:0;bottom:0;height:0;background:rgba(138,182,232,.28)}#dbr i{background:rgba(229,128,128,.26)}
.ped b{position:absolute;left:0;right:0;top:14px;text-align:center;font-weight:500;pointer-events:none}.ped small{position:absolute;left:0;right:0;bottom:12px;text-align:center;color:var(--m);pointer-events:none}
.dsh{display:grid;gap:10px}.dsh button{font-size:24px;padding:0;min-height:0;touch-action:manipulation}
@media(max-height:520px) and (min-width:600px){#dja{display:grid;grid-template-columns:1fr 1fr;column-gap:18px;align-items:start}#dja>*{grid-column:1/-1}#dja>#dgz{grid-column:1;grid-row:1}#dja>#dst{grid-column:1;grid-row:2}#dja>.dpd{grid-column:2;grid-row:1/3;margin:0}#dja>.dpd .ped{height:210px}#dja>#dau{margin-top:10px}}
#dks{margin-top:16px}#dk{margin:10px 0 6px}`;document.head.append(cs);
const sec=document.createElement('section');sec.className='cd';sec.id='drv';
sec.innerHTML=`<h2>Selbst fahren <small>Gas, Bremse und Gänge mit deiner BIN</small></h2>
<div class="hint" id="dno" hidden>Dafür braucht die App eine BIN vom MS43 (430069) oder MS42 (0110C6), deren Motor sie erkennt, und die eingebaute Kennfeld-Beschreibung.</div>
<div id="dja"><canvas id="dgz" role="img" aria-label="Drehzahl, Tempo und Gang"></canvas><div class="dch" id="dst"></div>
<div class="dpd"><div class="ped" id="dbr" tabindex="0" role="slider" aria-label="Bremse" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i><b>Bremse</b><small>halten</small></div>
<div class="dsh"><button id="dhi" aria-label="Hochschalten">+</button><button id="dlo" aria-label="Runterschalten">−</button></div>
<div class="ped" id="dga" tabindex="0" role="slider" aria-label="Gaspedal" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i><b>Gas</b><small>oben = Vollgas</small></div></div>
<div class="sg wd" id="dau"><button data-a="1" class="on">Schaltet selbst</button><button data-a="0">Ich schalte</button></div>
<div class="st4" id="dti" style="margin-top:16px"></div>
<div id="dks"><div class="lb">Aktives Kennfeld<span id="dkn"></span></div><div class="sg wd" id="dkw"><button data-k="z" class="on">Zündung</button><button data-k="in">Einlass</button><button data-k="ex">Auslass</button></div>
<canvas id="dk" role="img" aria-label="Kennfeld mit aktuellem Betriebspunkt"></canvas><div class="hint" id="dkh"></div></div>
<div class="row" style="margin-top:14px"><button id="drs">Neu starten</button><button id="dop">Kennfeld öffnen</button></div>
<details><summary class="hint">Was wird berechnet, was nicht?</summary><div class="nt">Aus deiner BIN: Gaspedal-Kennlinie, Zündung und VANOS in Teillast und Vollgas, Vollgas-Anreicherung, Drehzahlbegrenzer weich und hart je Gang, Tempobegrenzer weich und hart, Schubabschaltung, „Weniger Kennfelder“, „Vollgas-Anreicherung nach Luftmasse“ und die Launch-Control-Drehzahl. Füllung, Moment, Reibung und Zündwirkungsgrad kommen aus BMWs eigenen Motortabellen in der BIN. Bei Vollgas ist die Serie auf die Werkskurve abgeglichen.<br><br>Super 95: Die Serien-Zündung ist für 98 Oktan ausgelegt. Mit 95 stellt das Steuergerät etwas später, das ist normal und kein Fehler.<br><br>Nicht berechnet: ob der Motor wirklich klopft, DISA, Abgasanlage, Kaltlauf, Leerlaufregelung, Abgaswerte und alle übrigen Einstellungen. In Teillast hält die Lambdaregelung das Gemisch auf λ 1, geänderte Einspritzzeiten wirken deshalb nur bei Vollgas. Der beste Zündwinkel kommt aus BMWs Kennfeld ip_iga_optm. Unterschiede von wenigen Nm sind kleiner als der Fehler der Rechnung.<br><br>Launch Control: im Stand Bremse und Gas zusammen halten, dann die Bremse lösen. Tastatur: Pfeil hoch Gas, Pfeil runter Bremse, + und − schalten.</div></details></div>`;
FAHRT.sec.children[0].after(sec);
let g,M,z,LIM,gas=0,br=0,au=true,kw='z',raf=0,alt=0,frame=0,KF={},FC={},spur=new Set();
const el=id=>document.getElementById(id),an=()=>window.TAB==='f'&&!document.hidden;
const zeile=(t,B)=>{const m=maps.find(m=>m.t===t);return m&&B?Array.from({length:m.r*m.c},(_,i)=>P(B,m,i)):null},w1=(t,d)=>{const a=zeile(t,W);return a&&isFinite(a[0])?a[0]:d};
/** Auto, Motor und Grenzen aus der aktuellen BIN übernehmen */
function lade(){M=FAHRT.motor();const ok=!!M;el('dno').hidden=ok;el('dja').hidden=!ok;if(!ok)return false;g=FAHRT.wagen();const a=FAHRT.gb==='AT'?'at':'mt';
const H=zeile(`id_n_max_max_${a}__gear`,W),S=zeile(`id_n_max_${a}__gear`,W);
/* Eintrag 0 = ohne Gang, 1–5 = Gänge */
const h=i=>H&&H[i]>1000?Math.min(H[i],8160):g.h,s=i=>Math.min(S&&S[i]>1000?S[i]:g.s,h(i));
const lc=window.patchIn?.('launch control & rolling anti lag',W),lm=lc?w1('c_conf_lc',0):0;
LIM={h:[0,1,2,3,4,5].map(h),s:[0,1,2,3,4,5].map(s),hy:w1('c_n_max_hys_max',320),vs:g.vl,vh:g.vl>=400?999:g.vl+w1('c_vs_max_add',5),lc:lm===1||lm===2?w1('c_n_max_lc',8160):0,lv:lc?w1('c_vs_max_lc',0):0,puc:M.puc};
const k=(t2,t1,r)=>maps.find(m=>m.t.startsWith(r?t1:t2)),p=M.punkt(3000,.3);KF={z:k('ip_iga_ron_98_pl_ivvt','ip_iga_tco_1_pl_ivvt',p.red),in:k('ip_cam_sp_tco_2_in_pl','ip_cam_sp_tco_1_in_pl',p.camRed),ex:k('ip_cam_sp_tco_2_ex_pl','ip_cam_sp_tco_1_ex_pl',p.camRed)};return true}
function neu(){z={v:0,gi:0,n:750,sh:0,cd:0,t:0,cut:false,vcut:false,schub:false,T:0,lc:false,t100:0,t200:0,t0:null,vm:0,o:null,msg:'',mt:0,F:0};spur=new Set()}
const L=(gi,v=z.v)=>FAHRT.upm(g,gi,v),sage=t=>{z.msg=t;z.mt=2.5};
function schalte(d){const x=z.gi+d;if(!M||x<0||x>4||z.sh>0)return;const n=L(x);
if(d<0&&n>LIM.h[x+1])return sage(`Nicht geschaltet: Motor würde auf ${Math.round(n/10)*10} U/min überdrehen`);
z.gi=x;z.sh=FAHRT.gb==='MT'?.28:.25;z.cd=.9}
/** ein Zeitschritt */
function schritt(dt){const at=FAHRT.gb==='AT',i=z.gi+1,ll=L(z.gi);z.t+=dt;if(z.mt>0&&(z.mt-=dt)<=0)z.msg='';
const steht=z.v<.3,halt=steht&&br>.3&&gas>.1;z.lc=false;let ziel;
if(halt&&!at){/* Kupplung getreten: Motor dreht frei */const f=M.punkt(z.n,gas),lim=LIM.lc&&z.v*3.6<=LIM.lv?Math.min(LIM.lc,LIM.h[0]):LIM.h[0];
if(z.n>=lim)z.cut=true;else if(z.n<lim-(LIM.lc?100:LIM.hy))z.cut=false;z.lc=LIM.lc>0&&z.n>lim-400;z.o=f;z.T=z.cut?-M.brems(z.n):f.T;z.n=Math.max(700,Math.min(lim+60,z.n+z.T/.22*9.549*dt));z.v=0;z.F=0;return}
const G=at?FAHRT.getr():null;if(G){z.wk=G.wandler(z.gi,ll/g.r[z.gi],gas,z.wk||0);ziel=Math.max(ll*[1.15,1.03,1][z.wk],700+1600*gas)}
else if(at){const lock=z.gi>=2&&(gas<.4||gas>.9);ziel=Math.max(ll*(lock?1:1.15),700+1600*gas)}
else ziel=z.gi===0||ll<900?Math.max(ll,gas>.02?Math.min(1100+2400*gas,LIM.s[i]-300):750):ll;
z.n+=(ziel-z.n)*Math.min(1,dt/(z.sh>0?.09:.06));
const n=z.n;
/* Begrenzer und Schubabschaltung */
if(n>=LIM.h[i])z.cut=true;else if(n<LIM.h[i]-LIM.hy)z.cut=false;
if(z.v*3.6>=LIM.vh)z.vcut=true;else if(z.v*3.6<LIM.vh-3)z.vcut=false;
if(gas<.02&&n>LIM.puc+200)z.schub=true;else if(gas>=.02||n<LIM.puc)z.schub=false;
const o=z.o=M.punkt(n,gas);let T=o.T;if(gas<.02&&!z.schub&&n<1100)T=0;
z.weich=!z.cut&&n>LIM.s[i]&&T>0;if(z.weich)T*=Math.max(.15,1-(n-LIM.s[i])/Math.max(32,LIM.h[i]-LIM.s[i]));
if(z.cut||z.vcut||z.schub)T=-M.brems(n);
const Fr=FAHRT.Fr(g,z.v);z.vweich=false;if(z.v*3.6>=LIM.vs&&T>0){z.vweich=true;T=Math.min(T,Fr*g.RW/(g.r[z.gi]*g.FD*g.e))}
z.T=T;let Tr=T;if(z.sh>0){z.sh-=dt;Tr=at?T*.55:0}
if(at&&z.gi===0&&T>0)Tr*=1+.9*Math.max(0,1-ll/n/.85);
/* Schleppmoment wirkt über den Antrieb erst, wenn die Kupplung greift */if(T<0&&ll<700)Tr=0;
let F=Tr*g.r[z.gi]*g.FD*(T>0?g.e:1/g.e)/g.RW;F=Math.min(F,g.MS*9.81*.6);
const mr=(g.MS*(1.03+.0014*(g.r[z.gi]*g.FD)**2)+g.rot)*g.c.q[g.a],Fb=br*g.MS*9.4,v0=z.v;
z.v=Math.max(0,z.v+(F-(z.v>0||F>Fr?Fr:F>0?F:0)-Fb)/mr*dt);
if(v0===0&&z.v>0){z.t0=z.t;z.t100=z.t200=0}if(z.t0!=null){if(!z.t100&&z.v*3.6>=100)z.t100=z.t-z.t0;if(!z.t200&&z.v*3.6>=200)z.t200=z.t-z.t0}
z.vm=Math.max(z.vm,z.v*3.6);z.cd-=dt;
if(au&&G&&z.sh<=0&&z.cd<=0){const j=z.gi,l=L(j),no=l/g.r[j];if(j<4&&gas>.02&&(G.hoch(j,no,gas)||z.n>=LIM.s[i]-60)){const f=G.zeit(j,l,T,G.O);schalte(1);z.sh*=f}else if(j>0&&(G.runter(j,no,gas)||(gas<=.02&&l<1000))&&l*g.r[j-1]/g.r[j]<LIM.s[j]-200)schalte(-1)}
else if(au&&!G&&z.sh<=0&&z.cd<=0){const l=at?Math.max(L(z.gi),z.gi<2?z.n:0):L(z.gi),j=z.gi,ho=gas>.95?LIM.s[i]-60:Math.min(at?1900+3900*gas:2200+3800*gas,LIM.s[i]-100);
const zug=(gi,n)=>M.punkt(n,gas).T*g.r[gi];
if(j<4&&gas>.02&&(l>=ho||gas>.95&&l>5000&&zug(j+1,l*g.r[j+1]/g.r[j])>zug(j,l)))schalte(1);
else if(j>0){const nn=l*g.r[j-1]/g.r[j],gr=Math.min(LIM.s[j]-600,gas>.95?5600:2200+3800*gas-500);if(l<1150||(l<1200+2600*gas&&nn<gr))schalte(-1)}}}
const HF=[0,1000,2000,3000,4000,5000,6000,7000,8000];
function anzeige(){const[x,w,h]=FAHRT.cv(el('dgz'),206),cx=w/2,cy=128,R=Math.min(112,w/2-24),A=n=>Math.PI*(.86+1.28*Math.min(8200,Math.max(0,n))/8000),i=z.gi+1,bo=(a,b,c,l)=>{x.beginPath();x.arc(cx,cy,R,A(a),A(b));x.strokeStyle=c;x.lineWidth=l;x.stroke()};
x.lineCap='butt';bo(0,8000,'#2a2d33',10);if(LIM.s[i]<8000)bo(LIM.s[i],8000,'rgba(229,128,128,.45)',10);bo(0,z.n,z.n>=LIM.s[i]?'#e58080':'#8ab6e8',10);
x.fillStyle='#969ba4';x.textAlign='center';for(const n of HF){const a=A(n);x.fillText(n/1000,cx+Math.cos(a)*(R-17),cy+Math.sin(a)*(R-17)+4)}
x.fillStyle='#eceef1';x.font='500 46px Inter,system-ui';x.fillText((z.v*3.6).toFixed(0),cx,cy+6);x.font='12px Inter,system-ui';x.fillStyle='#969ba4';x.fillText('km/h',cx,cy+24);
x.font='500 20px Inter,system-ui';x.fillStyle='#eceef1';x.fillText(z.sh>0?'·':(z.gi+1)+'. Gang',cx,cy+54);x.font='12px Inter,system-ui';x.fillStyle='#969ba4';x.fillText(Math.round(z.n/10)*10+' U/min',cx,cy+72);x.textAlign='left'}
const de=(v,n=0)=>(Math.abs(v)<.5*10**-n?0:v).toFixed(n).replace('.',','),ti=(k,v,u='')=>`<div><small>${k}</small><b>${v} <small>${u}</small></b></div>`;
function status(){const o=z.o,S=[];if(z.msg)S.push(['w',z.msg]);if(z.lc)S.push(['w','Launch Control']);if(FAHRT.gb==='AT'&&z.v>1&&z.wk!=null&&FAHRT.getr())S.push(['','Wandler '+['offen','schlupft','zu'][z.wk]]);if(z.cut)S.push(['e','Begrenzer hart']);else if(z.weich)S.push(['w','Begrenzer weich']);if(z.vcut)S.push(['e','Tempobegrenzer hart']);else if(z.vweich)S.push(['w','Tempobegrenzer']);
if(o){if(z.schub)S.push(['','Schubabschaltung']);else if(o.voll||o.fett)S.push(['','Volllast']);else if(gas>.02)S.push(['','Teillast']);if(gas>.02&&!z.schub&&!z.cut&&o.spaeter>.3)S.push(o.mehr?['w','Mehr Zündung wirkt mit Super 95 nicht']:['','Super 95: Zündung '+de(o.spaeter,1)+'° später']);if(o.g>3&&o.l>LT)S.push(['w','Klopfgefahr']);if(o.fett&&o.lam>.95&&gas>.5)S.push(['e','Zu mager'])}
if(!S.length)S.push(['','Bereit']);const t=S.map(([c,t])=>`<span class="${c}">${esc(t)}</span>`).join('');if(el('dst').innerHTML!==t)el('dst').innerHTML=t;
const aus=z.schub||z.cut||z.vcut,b=o&&gas>.02&&!aus&&z.sh<=0?M.orig(z.n,gas):null,d=b?o.T-b.T:0;
el('dti').innerHTML=ti('Leistung',de(Math.max(0,z.T)*z.n/9549),'kW')+ti('Drehmoment',de(z.T),'Nm')+ti('Zum Original',(d>.5?'+':'')+de(d,1),'Nm')+ti('Zündung',o&&!aus?de(o.z,1):'–','°')+ti('Gemisch',aus?'–':o?'λ '+de(o.lam,2):'–')+ti('Füllung',o?de(o.l):'–','mg')+ti('0–100',z.t100?de(z.t100,1):'–','s')+ti('0–200',z.t200?de(z.t200,1):'–','s')+ti('Höchstes Tempo',de(z.vm),'km/h')}
const nah=(A,v)=>A.reduce((b,x,i)=>Math.abs(x-v)<Math.abs(A[b]-v)?i:b,0);
function karte(){const m=KF[kw];if(!m)return;if(FC.M!==M||FC.m!==m)FC={M,m,f:MOTOR.feld(W,m.t)};const f=FC.f;if(!f)return;const[x,w,h]=FAHRT.cv(el('dk'),Math.min(230,40+m.r*9.5)),l=36,b=18,cw=(w-l)/m.c,ch=(h-b)/m.r,o=z.o;
const lo=Math.min(...f.Z),hi=Math.max(...f.Z);for(let r=0;r<m.r;r++)for(let c=0;c<m.c;c++){const i=r*m.c+c;x.fillStyle=heat((f.Z[i]-lo)/((hi-lo)||1));x.globalAlpha=spur.has(kw+i)?1:.45;x.fillRect(l+c*cw+.5,r*ch+.5,cw-1,ch-1);x.globalAlpha=1;if(Math.abs(P(O,m,i)-f.Z[i])>1e-6){x.fillStyle='#fff';x.fillRect(l+c*cw+cw/2-1,r*ch+ch/2-1,2.5,2.5)}}
x.fillStyle='#969ba4';for(let r=0;r<m.r;r+=3)x.fillText(Math.round(f.Y[r]),2,r*ch+ch/2+4);for(let c=0;c<m.c-1;c+=3)x.fillText(Math.round(f.X[c]),l+c*cw+1,h-4);
const eig=kw==='z'||!o?.voll,aktiv=o&&!z.schub&&!z.cut&&eig;if(aktiv){const r=nah(f.Y,z.n),c=nah(f.X,o.l);spur.add(kw+(r*m.c+c));const p=(A,v)=>{let i=0;while(i<A.length-2&&v>A[i+1])i++;return i+Math.max(0,Math.min(1,(v-A[i])/(A[i+1]-A[i])))+.5};const X=l+p(f.X,o.l)*cw,Y=p(f.Y,z.n)*ch;x.beginPath();x.arc(X,Y,6.5,0,7);x.lineWidth=4;x.strokeStyle='#111';x.stroke();x.lineWidth=2.5;x.strokeStyle='#fff';x.stroke()}
el('dkn').textContent=(kw==='z'?'Zündung':'VANOS')+' · U/min × mg/Hub';const tt=!eig?'Bei Vollgas gilt ein eigenes VANOS-Kennfeld, dieses hier ist gerade nicht aktiv.':z.schub?'Schubabschaltung: keine Zündung, kein Kennfeld aktiv.':'Ring = hier fährst du gerade. Kräftige Felder hast du schon benutzt, Punkte sind Felder, die du geändert hast.';if(el('dkh').textContent!==tt)el('dkh').textContent=tt}
function male(){if(!M)return;anzeige();status();karte()}
function bild(t){raf=0;if(!an()||!M){gas=br=0;zeigP();return}let d=Math.min(.1,(t-alt)/1000||0);alt=t;while(d>0){schritt(Math.min(.01,d));d-=.01}
anzeige();if(++frame%4===0){status();karte()}
/* im Stand ohne Pedal anhalten, spart Akku */if(z.v>0||gas>0||br>0||z.n>800||z.mt>0)raf=requestAnimationFrame(bild);else male()}
const los=()=>{if(!raf&&M&&an()){alt=performance.now();raf=requestAnimationFrame(bild)}};
const zeigP=()=>{for(const[id,v]of[['dga',gas],['dbr',br]]){const e=el(id);e.querySelector('i').style.height=v*100+'%';e.setAttribute('aria-valuenow',Math.round(v*100))}};
function pedal(id,setz){const e=el(id);let pid=null;const f=ev=>{const r=e.getBoundingClientRect(),v=(r.bottom-ev.clientY)/r.height;setz(Math.max(.05,Math.min(1,v/.85)));zeigP();los()},weg=ev=>{if(ev.pointerId!==pid)return;pid=null;setz(0);zeigP()};
e.addEventListener('pointerdown',ev=>{if(pid!=null)return;pid=ev.pointerId;try{e.setPointerCapture(pid)}catch(x){}f(ev);ev.preventDefault()});e.addEventListener('pointermove',ev=>{if(ev.pointerId===pid)f(ev)});for(const t of['pointerup','pointercancel','lostpointercapture'])e.addEventListener(t,weg);e.addEventListener('contextmenu',ev=>ev.preventDefault())}
pedal('dga',v=>gas=v);pedal('dbr',v=>br=v);
/* pointerdown statt click: Mit einem Finger auf dem Gas löst der zweite kein „click“ aus. click ohne Zeiger (detail 0) kommt von Tastatur und Vorlesehilfe */
for(const[id,d]of[['dhi',1],['dlo',-1]]){const e=el(id),f=()=>{schalte(d);los();if(!raf)male()};e.addEventListener('pointerdown',ev=>{if(!ev.button)f()});e.addEventListener('click',ev=>{if(!ev.detail)f()})}
el('dau').onclick=e=>{const b=e.target.closest('button');if(!b)return;au=b.dataset.a==='1';el('dau').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))};
el('dkw').onclick=e=>{const b=e.target.closest('button');if(!b)return;kw=b.dataset.k;el('dkw').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));if(M)karte()};
el('drs').onclick=()=>{gas=br=0;zeigP();neu();male()};el('dop').onclick=()=>{const i=maps.indexOf(KF[kw]);if(i>=0)pick(i)};
/* Tastatur, solange man nicht in einem Feld tippt */
const ta={ArrowUp:v=>gas=v,ArrowDown:v=>br=v};addEventListener('keydown',e=>{if(!an()||!M||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.ctrlKey||e.metaKey)return;if(!sec.contains(document.activeElement)&&!raf)return;
if(ta[e.key]){ta[e.key](1);zeigP();los();e.preventDefault()}else if(!e.repeat&&(e.key==='+'||e.key==='-')){schalte(e.key==='+'?1:-1);los()}});addEventListener('keyup',e=>{if(ta[e.key]){ta[e.key](0);zeigP()}});
addEventListener('blur',()=>{gas=br=0;zeigP()});
/** nach Änderungen an BIN, Getriebe, Felgen oder Sprit neu einlesen */
window.driveNeu=()=>{const v=FAHRT.gb+O?.length;if(!z)neu();if(!lade())return;if(z.gb&&z.gb!==FAHRT.gb)neu();z.gb=FAHRT.gb;if(!raf)male();if(z.v>0)los()};
/* nur für Tests: s Sekunden mit festem Pedal fahren */
window.driveTest=(s,a={})=>{if(a.neu){neu();z.gb=FAHRT.gb}if(a.au!=null)au=a.au;gas=a.gas??0;br=a.br??0;for(let t=0;t<s;t+=.01){schritt(.01);a.fn?.(z)}const r={...z,v:z.v*3.6,LIM};gas=br=0;male();return r};window.driveSchalte=d=>schalte(d);
/* kommt auch beim Öffnen des Bereichs: Kennfelder können sich geändert haben */addEventListener('resize',()=>{if(an())driveNeu()});
driveNeu();READY.then(()=>driveNeu());
})();
