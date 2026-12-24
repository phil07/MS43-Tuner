/* Laufende Messwerte weiterverwenden: Cockpit in groß und Cursor im Kennfeld. obd.js ruft LIVEWERT(Werte, Spalten) bei jeder Runde, LIVEWERT(null) am Ende. */
(()=>{
const $=id=>document.getElementById(id),cs=document.createElement('style');cs.textContent=`
#ckp{position:fixed;inset:0;z-index:40;background:var(--bg);display:grid;grid-template-rows:auto 1fr;padding:calc(10px + env(safe-area-inset-top)) 14px calc(14px + env(safe-area-inset-bottom))}#ckp[hidden]{display:none}
#ckk{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}#ckk span{color:var(--m);font-size:13px}
#ckg{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:10px;min-height:0}@media(orientation:landscape){#ckg{grid-template-columns:repeat(3,1fr)}}
.ckt{position:relative;display:flex;flex-direction:column;justify-content:center;align-items:center;background:var(--p);border:1px solid var(--b);border-radius:14px;padding:8px;min-width:0;min-height:0;text-align:center}
.ckt small{color:var(--m);font-size:13px}.ckt b{font:600 clamp(34px,13vmin,84px)/1.05 var(--mo);font-variant-numeric:tabular-nums}.ckt em{font-style:normal;color:var(--m);font-size:12.5px;min-height:17px}
.ckt.w{border-color:var(--wa)}.ckt.w b,.ckt.w em{color:var(--wa)}.ckt.e{border-color:var(--er);background:rgba(229,128,128,.12)}.ckt.e b,.ckt.e em{color:var(--er)}
.ckt select{position:absolute;inset:0;opacity:0;width:100%;height:100%;font-size:16px}
#tb td.lc{outline:3px solid #fff;outline-offset:-3px;box-shadow:0 0 0 3px #000 inset!important}#lvk{margin:8px 0;display:flex;gap:8px;align-items:center;font-size:13px;color:var(--t)}#lvk i{width:9px;height:9px;border-radius:50%;background:var(--ok)}#lvk[hidden]{display:none}`;document.head.append(cs);
const K='ms43v2_cockpit',VOR=['^Drehzahl','^Öl$','^Kühlmittel$','^Klopfen max','^Batterie|^Bordsp','^Tempo'];let wahl=null;try{wahl=JSON.parse(localStorage.getItem(K))}catch(e){}if(!Array.isArray(wahl)||wahl.length!==6)wahl=null;
/** Warnstufe je Wert: [Klasse, Text]. n = Drehzahl für Werte, die nur bei laufendem Motor zählen */
const stufe=(t,v,n)=>{if(typeof v!=='number'||!isFinite(v))return['',''];
 if(/^Öl$/.test(t))return v>=130?['e','zu heiß']:v>=120?['w','heiß']:v<70?['w','noch kalt, nicht drehen']:['','warm'];
 if(/^Kühlmittel$/.test(t))return v>=115?['e','zu heiß, Motor aus']:v>=108?['w','heiß']:v<70?['w','kalt']:['','normal'];
 if(/^Klopfen/.test(t))return v>=5?['e','starkes Klopfen']:v>=3?['w','Klopfen']:['',''];
 if(/^Batterie|^Bordsp/.test(t))return n>500?v<12.8?['e','lädt nicht']:v<13.2?['w','lädt schwach']:v>15?['e','zu hoch']:['','lädt']:v<11.8?['w','schwach']:['',''];
 if(/^Drehzahl/.test(t))return v>=6500?['e','']:v>=6000?['w','']:['',''];
 if(/^Ansaugluft/.test(t))return v>=60?['w','heiß']:['',''];return['','']};
window.COCKPIT={stufe};
const box=document.createElement('div');box.id='ckp';box.hidden=true;box.innerHTML='<div id="ckk"><span>Auf ein Feld tippen, um den Wert zu wechseln</span><button id="ckx">Schließen</button></div><div id="ckg"></div>';document.body.append(box);
let CL=null,V={},bau='';
function felder(){const L=CL.map(p=>p[1]),d=VOR.map(r=>L.find(x=>new RegExp(r).test(x))),frei=L.filter(x=>!d.includes(x));return(wahl||[]).concat(Array(6).fill('')).slice(0,6).map((x,i)=>L.includes(x)?x:d[i]||frei[i]||L[i]||'')}
function malC(){if(box.hidden||!CL)return;const F=felder(),k=F.join()+'|'+CL.length;if(k!==bau){bau=k;$('ckg').innerHTML=F.map((f,i)=>`<div class="ckt" data-i="${i}"><small></small><b>–</b><em></em><select aria-label="Wert wählen">${CL.map(p=>`<option${p[1]===f?' selected':''}>${p[1]}</option>`).join('')}</select></div>`).join('')}
 const nn=CL.find(p=>/^Drehzahl/.test(p[1])),n=nn?V[nn[0]]:0;[...$('ckg').children].forEach((e,i)=>{const p=CL.find(x=>x[1]===F[i]);if(!p)return;const v=V[p[0]],[c,t]=stufe(p[1],v,n),a=e.children;e.className='ckt '+c;a[0].textContent=p[1]+(p[2]?' · '+p[2]:'');a[1].textContent=v==null?'–':typeof v==='number'?v.toFixed(p[4]).replace('.',',').replace('-','−'):v;a[2].textContent=t})}
$('ckg').onchange=e=>{const t=e.target.closest('.ckt');if(!t)return;const F=felder();F[+t.dataset.i]=e.target.value;wahl=F;try{localStorage.setItem(K,JSON.stringify(F))}catch(x){}bau='';malC()};
$('ckx').onclick=()=>{box.hidden=true};
window.cockpitAuf=()=>{box.hidden=false;bau='';malC()};
window.addEventListener('load',()=>{const b=window.appBack;window.appBack=()=>{if(!box.hidden){box.hidden=true;return true}return b?b():false}});
/* Cursor: nur in Kennfeldern mit Drehzahl- und Lastachse. Zeigt das nächstgelegene Feld, das Steuergerät rechnet zwischen den Feldern. */
const nah=(A,v)=>{let b=0;A.forEach((x,i)=>{if(Math.abs(x-v)<Math.abs(A[b]-v))b=i});return b},achse=(a,n)=>Array.from({length:n},(_,i)=>lab(a,i,W));
window.liveFeld=(m,n,l)=>{const art=a=>a.u===LU?'l':a.u==='rpm'?'n':'';if(!m||!W||m.r*m.c<2)return-1;const x=art(m.X),y=art(m.Y);if(!((x==='l'&&y==='n')||(x==='n'&&y==='l')))return-1;const g={n,l};return nah(achse(m.Y,m.r),g[y])*m.c+nah(achse(m.X,m.c),g[x])};
const kopf=document.createElement('div');kopf.id='lvk';kopf.hidden=true;kopf.innerHTML='<i></i><span></span>';$('tb').before(kopf);let tz=0;
function cursor(){const al=$('tb').querySelector('td.lc');if(!CL||window.TAB!=='k'||!cur){kopf.hidden=true;al?.classList.remove('lc');return}
 const g=r=>{const p=CL.find(x=>r.test(x[1]));return p?V[p[0]]:null},n=g(/^Drehzahl/);let l=g(/^Last$/);const pl=CL.find(x=>/^Last$/.test(x[1]));if(pl&&pl[2]!=='mg/Hub')l=null;if(l==null){const m=g(/^Luftmasse$/);if(m!=null&&n>300)l=m*20000/n}
 const i=typeof n==='number'&&typeof l==='number'?liveFeld(cur,n,l):-1,t=i<0?null:$('tb').querySelector(`td[data-i="${i}"]`);if(al&&al!==t)al.classList.remove('lc');t?.classList.add('lc');kopf.hidden=i<0;if(i>=0)kopf.lastChild.textContent=`Live: ${Math.round(n)} U/min, ${Math.round(l)} mg/Hub`}
window.LIVEWERT=(v,L)=>{if(!v){CL=null;box.hidden=true;cursor();return}V=v;CL=L;malC();const t=Date.now();if(t-tz>120){tz=t;cursor()}}})();

/* Luftmassenmesser-Abgleich: Korrektur des Gemischs über der Luftmasse aus einer Aufzeichnung → Kennlinie id_maf_tab */
(()=>{
const $=id=>document.getElementById(id),MT='id_maf_tab__v_maf',sec=document.createElement('section');sec.className='cd';sec.id='lmc';
sec.innerHTML=`<h2>Luftmassenmesser-Abgleich <small>Kennlinie aus deiner Fahrt korrigieren</small></h2><div class="hint">Zeichne unter „Diagnose“ mit warmem Motor 15 bis 20 Minuten auf: Stadt, Landstraße, Autobahn, möglichst gleichmäßig. Nur sinnvoll, wenn der Motor-Check keine Falschluft zeigt und der Luftmassenmesser in Ordnung ist, zum Beispiel nach Umbau von Filterkasten oder Ansaugung.</div>
<label class="fi" style="width:100%;margin-top:12px">${I('file')}Aufzeichnung wählen (CSV)<input type="file" id="lmf" accept="*/*"></label><div id="lmo"></div>`;($('lgc')||$('x3')).after(sec);
let E=null;const de=(v,d=1)=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(d).replace('.',',');
/** Auswertung: Bänder in kg/h mit Ø Korrektur in %. F = gelernte Teillast-Korrektur je Bank */
function rechne(D,F=[0,0]){const f=r=>D.H.findIndex(h=>r.test(h)),c={m:f(/luftmasse.*kg\/h|\bmaf\b.*kg/i),a:f(/lambdaregler b1|lambda integrator.*1/i),b:f(/lambdaregler b2|lambda integrator.*2/i),t:f(/k(ü|ue)hlmittel|coolant/i),n:f(/drehzahl|rpm/i)};if(c.m<0||c.a<0||c.b<0||c.n<0)throw'Nötig sind Luftmasse (kg/h), beide Lambdaregler und Drehzahl. Aufnahme mit K+DCAN-Kabel oder Deep-OBD-Stecker machen';
 const G=[25,40,60,85,115,155,210,290,400],B=G.slice(1).map((o,i)=>({u:G[i],o,s:[],m:0}));let z=0;
 for(let i=1;i<D.R.length;i++){const r=D.R[i],p=D.R[i-1],m=r[c.m];if(!(r[c.n]>700)||(c.t>=0&&!(r[c.t]>=75))||!(Math.abs(m-p[c.m])<=.08*m))continue;const a=r[c.a],b=r[c.b];/* genau 0 = Regelung aus */if(Math.abs(a)<.005&&Math.abs(b)<.005)continue;const q=B.find(x=>m>=x.u&&m<x.o);if(!q)continue;q.s.push((a+F[0]+b+F[1])/2);q.m+=m;q.d=(q.d||0)+(a+F[0]-b-F[1]);z++}
 const L=B.filter(x=>x.s.length>=40).map(x=>{const n=x.s.length,k=x.s.reduce((a,b)=>a+b,0)/n;return{m:x.m/n,k,n,s:Math.sqrt(x.s.reduce((a,b)=>a+(b-k)**2,0)/n),d:x.d/n}});return{L,z}}
/** Korrekturfaktor in % für eine Luftmasse: zwischen den Punkten gerade, außerhalb auf 0 auslaufend */
const korr=(L,m)=>{const a=L[0],z=L[L.length-1];if(m<=a.m)return a.k*Math.max(0,(m-a.m*.6)/(a.m*.4));if(m>=z.m)return z.k*Math.max(0,1-(m-z.m)/(z.m*.4));const i=L.findIndex(x=>x.m>=m),p=L[i-1],q=L[i];return p.k+(q.k-p.k)*(m-p.m)/(q.m-p.m)};
window.LMM={rechne,korr};
const karte=(c,t,u)=>`<div class="${c==='ok'?'okb':'dtc '+c}" style="margin-top:12px"><div class="dt" style="margin:0">${t}</div><div class="du" style="color:var(--m);font-size:13px;margin-top:6px;line-height:1.45">${u}</div></div>`;
function take(t){E=null;const o=$('lmo');let F=[0,0],alt=null;try{alt=JSON.parse(localStorage.getItem('ms43v2_gemisch'))}catch(e){}const frisch=alt&&Array.isArray(alt.f)&&Date.now()-alt.t<864e5*2;if(frisch)F=alt.f;
 let R;try{R=rechne(CSVLES(t),F)}catch(x){o.innerHTML=karte('e','Aufzeichnung passt nicht',esc(String(x.message||x)));return}
 const L=R.L;if(L.length<3){o.innerHTML=karte('w','Zu wenig brauchbare Daten',`${R.z} Messpunkte bei aktiver Lambdaregelung und gleichmäßiger Fahrt. Nötig sind mindestens drei verschiedene Geschwindigkeits­bereiche. Länger und abwechslungsreicher aufzeichnen.`);return}
 const mx=Math.max(...L.map(x=>Math.abs(x.k))),un=L.some(x=>Math.abs(x.d)>8),m=maps.find(x=>x.t===MT);
 const tab=`<div class="egt"><table><tr><td class="h" style="text-align:left">Luftmasse</td><td class="h">Korrektur</td><td class="h">Punkte</td></tr>${L.map(x=>`<tr><td class="h" style="text-align:left">${Math.round(x.m)} kg/h</td><td style="background:${x.k>0?`rgba(222,150,80,${Math.min(.7,.12+x.k/15).toFixed(2)})`:`rgba(90,150,225,${Math.min(.7,.12-x.k/15).toFixed(2)})`}">${de(x.k)} %</td><td class="h">${x.n}</td></tr>`).join('')}</table></div>${frisch?`<div class="hint">Gelernte Korrektur aus dem Motor-Check ist eingerechnet (${F.map(x=>de(x)).join(' / ')} %).</div>`:'<div class="hint" style="color:var(--wa)">Ohne frischen Motor-Check fehlt die gelernte Korrektur. Bitte vorher unter „Diagnose“ auf „Motor prüfen“ tippen und nochmal auswerten.</div>'}`;
 let k,ok=false;if(un)k=karte('e','Die beiden Bänke laufen auseinander','Das kann kein Luftmassenmesser verursachen, er misst für beide Bänke gemeinsam. Zuerst Lambdasonden, Einspritzventile und Auspuff prüfen.');else if(mx>12)k=karte('e','Abweichung zu groß für einen Abgleich','Mehr als 12 % sprechen für einen Defekt: Falschluft, Benzindruck oder Luftmassenmesser. Erst reparieren, sonst verdeckt der Abgleich den Fehler.');else if(mx<2)k=karte('ok','Kennlinie passt','Die Korrektur bleibt unter 2 %. Es gibt nichts zu tun.');else{ok=frisch;k=karte('w','Kennlinie weicht bis '+de(L.reduce((a,x)=>Math.abs(x.k)>Math.abs(a)?x.k:a,0))+' % ab','Die App kann sie genau um diese Werte ändern. Außerhalb des gemessenen Bereichs läuft die Änderung auf null aus. Vollgas bleibt damit ungeprüft.')}
 o.innerHTML=k+tab+(ok?m&&O?'<button id="lmb" class="pr" style="margin-top:12px">Kennlinie anpassen</button>':'<div class="hint">Zum Anpassen zuerst deine BIN öffnen.</div>':'');E=L;if($('lmb'))$('lmb').onclick=an}
function an(){const m=maps.find(x=>x.t===MT);if(!E||!m||!O)return;if(!confirm('Kennlinie des Luftmassenmessers anpassen?\n\nNach dem Flashen unter Diagnose die Lernwerte „Gemisch“ zurücksetzen und nach einer Fahrt nochmal prüfen.'))return;
 const n=m.r*m.c;let g=0,v0=-1;for(let i=0;i<n;i++){const x=P(W,m,i),k=x>0?korr(E,x):0;let r=k?inv(m,x*(1+k/100)):rv(W,off(m,i),m.b,m.le,m.sg);r=Math.max(r,v0);v0=Math.round(r);if(k&&Math.round(r)!==rv(W,off(m,i),m.b,m.le,m.sg)){setRaw(m,i,r);g++}}
 E=null;$('lmb').remove();save();ui();st(`Luftmassenmesser: ${g} Werte angepasst`);$('lmo').insertAdjacentHTML('beforeend',karte('ok','Kennlinie angepasst','Nach dem Flashen die Lernwerte „Gemisch“ zurücksetzen, dann erneut aufzeichnen. Rückgängig geht oben mit dem Pfeil.'))}
window.LMFAHRT=(t)=>{take(t);window.goTab?.('f',1);sec.scrollIntoView()};
$('lmf').onchange=async e=>{const f=e.target.files[0];if(!f)return;const t=await f.text();e.target.value='';take(t)}})();
