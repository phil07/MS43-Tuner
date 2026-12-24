/* Motorsteuerung über DS2 mit Serien-Software: Messwerte ohne Patch, Gemisch-Anpassung, Rücksetzen, Bauteile, VANOS, Laufruhe.
   Befehle und Bytes aus BMWs Diagnosedaten (MS430DS0) und am Programmcode von 430069 nachgeprüft: Verteiler 09:FB76, Ansteuerung 0A:7006, Rücksetzen 0A:5904.
   Das Steuergerät prüft vor jeder Ansteuerung selbst seine Bedingungen (c_acr_diag_*) und meldet 0 = läuft, 1 = Bedingung nicht erfüllt, 2 = Wert ungültig. */
window.DME=(()=>{
const w=(b,o)=>b[o]<<8|b[o+1],f=(x,d=1)=>(x<0?'−':'')+Math.abs(x).toFixed(d).replace('.',',');
/* 0B 03: 41 Bytes. Danach, wenn lesbar, 6 Bytes Zündwinkel aus 00:FBAB in Zündfolge 1-5-3-6-2-4. Gleiche Namen wie in DS2.LV, damit Auswertungen beide Quellen verstehen. */
const ZF=[0,4,2,5,1,3],ig=(b,z)=>72-.375*b[41+ZF.indexOf(z)],Z6=[0,1,2,3,4,5],kr=(b,i)=>Math.max(...Z6.map(k=>ig(b,k)))-ig(b,i);
const L0=[['n','Drehzahl','U/min',b=>w(b,0),0],['l','Last','mg/Hub',b=>w(b,31)*.0212,0]],
LK=[['km','Klopfen max.','°',b=>Math.max(...Z6.map(i=>kr(b,i))),1],['ig','Zündwinkel Ø','°',b=>Z6.reduce((s,i)=>s+ig(b,i),0)/6,1],...Z6.map(i=>['k'+i,'Klopfen Zyl. '+(i+1),'°',b=>kr(b,i),1])],
LZ=[['ig','Zündwinkel Zyl. 1','°',b=>72-.375*b[13],1]],
L1=[['vi','VANOS Einlass','°',b=>.375*b[20]+60,1],['va','VANOS Auslass','°',b=>-.375*b[21]-60,1],['mf','Luftmasse','kg/h',b=>w(b,7)/4,0],['pd','Fahrpedal','°',b=>w(b,3)*.0018311,0],['dk','Drosselklappe','°',b=>w(b,5)*.0018311,1],
['l1','Lambdaregler B1','%',b=>w(b,23)*.0015259-50,1],['l2','Lambdaregler B2','%',b=>w(b,25)*.0015259-50,1],['ti','Einspritzzeit B1','ms',b=>w(b,14)*.0053333,2],['tk','Kühlmittel','°C',b=>b[10]*.75-48,0],['to','Öl','°C',b=>b[11]*.796-48,0],['ta','Ansaugluft','°C',b=>b[9]*.75-48,0],['tr','Kühleraustritt','°C',b=>b[12]*.75-48,0],
['lu','E-Lüfter','%',b=>b[37]*.39063,0],['p','Luftdruck','hPa',b=>w(b,38)*.08292,0],['v','Tempo','km/h',b=>b[2],0],['ub','Batterie','V',b=>b[40]*.10156,1]];
const LV=z=>[...L0,...(z?LK:LZ),...L1];
/* Lernwerte 0B 91; Grenzen stehen in der BIN (c_ti_ad_*), Vorgabe = 430069 */
const G0={am:.5,aM:-.504,fm:12,fM:-8};
function grenzen(){try{const r=(a,k,o)=>{const v=(O[(O.length===65536?0:0x70000)+a]|O[(O.length===65536?0:0x70000)+a+1]<<8)*k+o;return v};if(O&&is42(O)&&check(O).length){const o=O.length===32768?0:0x48000,R=(a,k,z)=>(O[o+a]|O[o+a+1]<<8)*k+z,g={am:R(0x7DE,.004,-131.072),aM:R(0x7E0,.004,-131.072),fm:R(0x7E4,.0015258789,-50),fM:R(0x7E6,.0015258789,-50)};return g.am>.05&&g.aM<-.05&&g.fm>1&&g.fM<-1?g:G0}if(!O||typeof check!=='function'||!check(O).length)return G0;const g={am:r(0x94A,.004,-131.072),aM:r(0x94C,.004,-131.072),fm:r(0x952,.0015258789,-50),fM:r(0x954,.0015258789,-50)};return g.am>.05&&g.am<5&&g.aM<-.05&&g.aM>-5&&g.fm>1&&g.fm<50&&g.fM<-1&&g.fM>-50?g:G0}catch(e){return G0}}
const gemisch=b=>({an:!!b[0],a:[w(b,1)*.004-131.072,w(b,5)*.004-131.072],f:[w(b,3)*.00152587890625-50,w(b,7)*.00152587890625-50]});
/** Deutung der Lernwerte: Schwellen aus BMW-Schulung (0,2 ms / 8 %), nach unten enger, weil das MS43 bei −8 % aufhört */
function deuten(m,g=G0){const A=m.a.map(x=>x>=.2?1:x<=-.2?-1:0),fu=Math.max(g.fM*.66,-8),F=m.f.map(x=>x>=8?1:x<=fu?-1:0),E=[],an=m.a.some(x=>x>=g.am-.01||x<=g.aM+.01)||m.f.some(x=>x>=g.fm-.05||x<=g.fM+.05);
if(!m.an)return{s:'g',an:false,E:[['Noch keine Lernwerte','Die Gemisch-Anpassung ist gerade nicht freigegeben. Motor warm fahren, Fehlerspeicher prüfen, dann nochmal.']]};
if(m.a.concat(m.f).every(x=>Math.abs(x)<.002))return{s:'g',an:false,E:[['Alles auf Null','Die Werte wurden zurückgesetzt, zum Beispiel weil die Batterie ab war. Erst nach einigen warmen Fahrten sind sie aussagekräftig.']]};
const b=(X,v)=>X[0]===v&&X[1]===v,e=(X,v)=>(X[0]===v)!==(X[1]===v);
if(b(A,1)&&b(F,1))E.push(['Gemisch überall zu mager','Der Motor braucht im Leerlauf und bei Fahrt mehr Sprit als berechnet. Häufig größere Falschluft oder zu wenig Benzindruck (Filter, Pumpe, Druckregler).']);
else if(b(A,1))E.push(['Verdacht auf Falschluft','Vor allem im Leerlauf fehlt gemessene Luft. Typisch beim M54: Kurbelgehäuse-Entlüftung, Ansaugbalg, Unterdruckschläuche, DISA-Dichtung, Ventildeckeldichtung.']);
else if(b(F,1))E.push(['Bei Fahrt zu mager','Der Luftmassenmesser zeigt zu wenig an (verschmutzt oder alt) oder der Benzindruck reicht nicht. Kleine Falschluft wäre eher im Leerlauf zu sehen.']);
if(b(A,-1)&&b(F,-1))E.push(['Gemisch überall zu fett','Zu viel Sprit im Leerlauf und bei Fahrt: Benzindruck zu hoch, undichte Einspritzventile oder Luftmassenmesser zeigt zu viel.']);
else if(b(A,-1))E.push(['Im Leerlauf zu fett','Möglich sind ein hängendes Tankentlüftungsventil, undichte Einspritzventile oder viel Benzin im Motoröl.']);
else if(b(F,-1))E.push(['Bei Fahrt zu fett','Der Luftmassenmesser zeigt vermutlich zu viel an, oder der Benzindruck ist zu hoch.']);
if(e(A,1)||e(A,-1)||e(F,1)||e(F,-1))E.push(['Nur eine Bank auffällig','Dann liegt die Ursache eher an dieser Bank: Lambdasonde, undichter Auspuff vor der Sonde oder ein Einspritzventil. Bank 1 = Zylinder 1–3, Bank 2 = Zylinder 4–6.']);
if(!E.length)return{s:'ok',an:false,E:[['Gemisch in Ordnung','Alle Lernwerte liegen im üblichen Bereich. Kein Hinweis auf Falschluft oder Spritmangel.']]};
return{s:an?'e':'w',an,E}}
const vanos=b=>({ei:.375*b[0]+60,es:.375*b[1]+60,ai:-.375*b[6]-60,as:-.375*b[7]-60});
/* Zurücksetzen 43 hh ll; Bits aus dem Programmcode */
const RS=[['lam','Gemisch','0400','Nach Reparaturen an Luftmassenmesser, Lambdasonden, Falschluft oder Benzindruck. Lernt auf den nächsten warmen Fahrten neu.'],
['ll','Leerlauf','0200','Nach Reinigen des Leerlaufstellers. Der Leerlauf kann kurz schwanken.'],['dk','Drosselklappe','0800','Nach Tausch oder Reinigung der Drosselklappe. Danach Zündung aus, 10 Sekunden warten, Zündung an und eine Minute kein Gas geben.'],
['kr','Klopfregelung','0100','Nach Wechsel auf besseren Sprit. Der Motor lernt die Zündung neu.']];
/* Bauteile: Befehl(e), Dauer. Zuordnung über die Ausgangsbits im Programmcode, nicht über fremde Listen (die sind teils falsch) */
const BT=[['84','Benzinpumpe',['FF'],4000,'Leises Summen hinten rechts unter der Rückbank.'],['8E','Lüfter vorne (elektrisch)',['80'],6000,'Der Lüfter vor dem Kühler läuft mit halber Kraft. Finger weg!'],
['88','DISA-Klappe',['FF','00','FF','00','FF','00'],900,'Klackt dreimal seitlich an der Ansaugbrücke.'],['8A','Abgasklappe',['FF','00','FF'],1500,'Bewegt sich am Endschalldämpfer. Nicht jedes Auto hat sie.'],
['BB','Tankentlüftung',['80'],4000,'Ventil tickt vorne im Motorraum.'],['B7','Leerlaufsteller',['C0','40','C0','40'],900,'Brummt und klackt unter der Ansaugbrücke.'],
['A6','VANOS-Ventil Einlass',['80'],2000,'Leises Summen vorne am Motor.'],['A7','VANOS-Ventil Auslass',['80'],2000,'Leises Summen vorne am Motor.'],
['94','Klimakompressor-Kupplung',['FF','00','FF'],1200,'Klackt vorne unten am Riementrieb.'],['81','Sekundärluftpumpe',['FF'],4000,'Lautes Heulen wie ein Staubsauger. Nicht jedes Auto hat sie.'],['91','Motorkontrollleuchte',['FF'],4000,'Leuchtet im Kombiinstrument. Mit Zündung an leuchtet sie oft ohnehin.'],
...Z6.map(i=>['B'+(i+1),'Einspritzventil Zyl. '+(i+1),['5D0A'],1500,'Tickt etwa 15-mal. Dabei kommen ein paar Tropfen Benzin in den Zylinder.'])];
/* VANOS-Zeitmessung: [Befehl, spät, früh]; innerhalb der Grenzen aus der BIN */
const VT=[['A0','Einlass','A046',120,86],['A1','Auslass','3678',-80,-105]];
return{LV,LEN:41,LIVE:'0B03',ZW:'060000FBAB06',grenzen,gemisch,deuten,vanos,RS,BT,VT,f,w,s16:(b,o)=>w(b,o)<<16>>16,ZF}})();

/* Oberfläche. X: q(Nutzdaten, Zeit, mal), op, stop, sleep, lg, esc, offen */
window.DMEUI=X=>{
const $=id=>document.getElementById(id),{esc}=X,{f,w,s16}=DME;let G=null,halt=false,laeuft='';
$('omb').innerHTML=`<h3>Motor-Check</h3><div class="row"><button class="pr" id="omc">Motor prüfen</button><button id="omr">Laufruhe messen</button></div>
<div class="hint" style="margin-top:6px">Liest, wie stark die Motorsteuerung das Gemisch korrigieren muss, und erklärt, was das bedeutet. Zündung an genügt. Am besten nach einer längeren Fahrt.</div><div id="omo"></div>
<details class="egd" style="margin-top:14px!important"><summary>Lernwerte zurücksetzen</summary><div class="hint">Nur nach einer Reparatur sinnvoll. Es löscht die Folge, nicht die Ursache.</div>${DME.RS.map(r=>`<div class="cr" style="padding:10px 0"><div style="flex:1"><b>${r[1]}</b><div class="hint">${r[3]}</div></div><button data-r="${r[0]}">Zurücksetzen</button></div>`).join('')}<div id="orr"></div></details>
<details class="egd" data-43><summary>Bauteile testen</summary><div class="hint">Zündung an, Motor aus. Die App schaltet das Bauteil kurz ein und wieder aus. Tippen, hinhören, fertig. Hände weg von Lüfter und Riemen.</div><div class="odl" id="obt">${DME.BT.map((b,i)=>`<button data-b="${i}"><span>${b[1]}</span><small>testen</small></button>`).join('')}</div><button id="osp" style="display:none">Sofort stoppen</button><div id="oba"></div></details>
<details class="egd" data-43><summary>VANOS-Test</summary><div class="hint">Misst, wie schnell die Nockenwellen verstellen. BMWs eigener Test in der Motorsteuerung. Auto steht, Handbremse an, Leerlauf oder P, Öl zwischen 70 und 120 °C. Während des Tests ruhig 1000 bis 1800 U/min halten.</div><div class="row" style="margin-top:10px"><button id="ovt">Test starten</button><button id="ovh" style="display:none">Abbrechen</button></div><div id="ovo"></div></details>`;
const karte=(c,t,u)=>`<div class="${c==='ok'?'okb':'dtc '+c}"><div class="dt" style="margin:0">${t}</div><div class="du">${u}</div></div>`,F=(t,h)=>Object.assign(new Error(t),{hint:h});
async function werte(){const b=await X.q(DME.LIVE);if(b.length===M42.LEN)return M42.auf43(b);if(b.length!==DME.LEN)throw F('Unbekanntes Messwert-Format','Diese Software der Motorsteuerung kennt die App nicht. Es wurde nichts verändert.');return b}
async function ausSein(){const b=await werte();if(w(b,0)>0||b[2]>0)throw F('Motor läuft oder Auto rollt, nichts verändert','Motor aus, Zündung wieder an, dann nochmal.');return b}
async function lern(){let b;try{b=await X.q('0B91')}catch(e){if(e.no&&X.m42())return{an:false,a:[0,0],f:[0,0]};throw e}if(X.m42()&&b.length===10)b=M42.lern43(b);if(b.length!==11)throw F('Lernwerte nicht lesbar','Unbekanntes Format, es wurde nichts verändert.');return DME.gemisch(b)}
$('omc').onclick=()=>X.op(async()=>{await X.stop();const b=await werte(),m=await lern();if(m.an&&!window.DEMOAN)try{localStorage.setItem('ms43v2_gemisch',JSON.stringify({t:Date.now(),f:m.f}))}catch(e){}const g=DME.grenzen(),d=DME.deuten(m,g);let v=null,ll=null,k=null;
 if(!X.m42())try{const x=await X.q('0B90');if(x.length===12)v=DME.vanos(x)}catch(e){if(!e.no)throw e}if(!X.m42())try{const x=await X.q('0B92');if(x.length===27)ll=[0,2,4].map(o=>s16(x,o)*.00152587890625)}catch(e){if(!e.no)throw e}if(!X.m42())try{const x=await X.q('0B93');if(x.length===2)k=w(x,0)/655.35}catch(e){if(!e.no)throw e}
 const an=w(b,0)>300,Z=(n,i,a)=>`<tr><td class="h" style="text-align:left">${n}</td>${m[i].map(x=>`<td style="background:${Math.abs(x)<.002?'#1d2024':x>0?`rgba(222,150,80,${Math.min(.7,.15+.55*x/(i==='a'?g.am:g.fm)).toFixed(2)})`:`rgba(90,150,225,${Math.min(.7,.15+.55*x/(i==='a'?g.aM:g.fM)).toFixed(2)})`}">${x>0?'+':''}${f(x,i==='a'?2:1)}</td>`).join('')}<td class="h">${a}</td></tr>`;
 const T=[...d.E.map(e=>e[0]+': '+e[1]),'','Leerlauf Bank 1/2: '+m.a.map(x=>f(x,3)).join(' / ')+' ms','Fahrt Bank 1/2: '+m.f.map(x=>f(x,2)).join(' / ')+' %',...(ll?['Leerlaufsteller ohne/mit Fahrstufe/mit Klima: '+ll.map(x=>f(x,2)).join(' / ')+' %']:[]),...(k==null?[]:['Oktan-Anpassung: '+f(k,0)+' %']),...(v?['VANOS Einlass Ist/Soll: '+f(v.ei)+' / '+f(v.es)+' °','VANOS Auslass Ist/Soll: '+f(v.ai)+' / '+f(v.as)+' °']:[]),'Kühlmittel '+f(b[10]*.75-48,0)+' °C, Öl '+f(b[11]*.796-48,0)+' °C'];
 const va=v&&an?[['Einlass',v.ei-v.es],['Auslass',v.ai-v.as]].filter(x=>Math.abs(x[1])>5):[];
 $('omo').innerHTML=d.E.map(e=>karte(d.s,e[0],e[1])).join('')+(d.an?karte('e','Ein Lernwert steht am Anschlag','Mehr kann die Motorsteuerung nicht ausgleichen. Das sollte bald repariert werden.'):'')+(va.length?karte('w','VANOS weicht ab: '+va.map(x=>x[0]+' '+f(Math.abs(x[1]))+'°').join(', '),'Kurz nach einem Gasstoß ist das normal. Bleibt es im ruhigen Leerlauf so, den VANOS-Test unten machen.'):'')+
 `<div class="egt"><table><tr><td class="h" style="text-align:left">Korrektur</td><td class="h">Bank 1</td><td class="h">Bank 2</td><td class="h">Grenze</td></tr>${Z('Leerlauf (ms)','a',f(g.aM,2)+' … +'+f(g.am,2))}${Z('Fahrt (%)','f',f(g.fM,0)+' … +'+f(g.fm,0))}</table></div><div class="hint" style="margin-top:6px">Plus = braucht mehr Sprit als berechnet, Minus = weniger. Bis etwa ±0,2 ms und ±8 % ist üblich.</div>
 <div class="st4" style="margin-top:12px">${[...(v?[['VANOS Einlass',f(v.ei)+'°',an?'Soll '+f(v.es)+'°':'Motor aus'],['VANOS Auslass',f(v.ai)+'°',an?'Soll '+f(v.as)+'°':'Motor aus']]:[]),...(ll?[['Leerlauf-Lernwert',f(ll[0])+' %','']]:[]),...(k==null?[]:[['Oktan-Anpassung',f(k,0)+' %','']])].map(x=>`<div><small>${x[0]}</small><b>${x[1]}<small> ${x[2]}</small></b></div>`).join('')}</div><button id="oms" style="margin-top:12px">${I('save')}Speichern</button>`;
 $('oms').onclick=()=>window.sv(new Blob([['MS43 Tuner · Motor-Check',new Date().toLocaleString('de-DE'),'',...T].join('\n')],{type:'text/plain'}),'motorcheck_'+new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')+'.txt')},'omo');
$('omb').querySelectorAll('[data-r]').forEach(B=>B.onclick=()=>{const r=DME.RS.find(x=>x[0]===B.dataset.r);if(!confirm('Lernwerte „'+r[1]+'“ zurücksetzen?\n\nZündung an, Motor aus.\n\n'+r[3]))return;
 X.op(async()=>{await X.stop();await ausSein();let alt=null;if(r[0]==='lam'){alt=await lern();X.lg('# Gemisch vorher: '+alt.a.concat(alt.f).map(x=>f(x,3)).join(' / '))}
  await X.q('43'+r[2],3000,1);await X.sleep(600);let ok=true;if(r[0]==='lam'){const n=await lern();ok=n.a.concat(n.f).every(x=>Math.abs(x)<.01)||!n.an}
  if(r[0]==='ll'&&!X.m42()){const x=await X.q('0B92');ok=[0,2,4].every(o=>s16(x,o)===0)}
  $('orr').innerHTML=ok?karte('ok',r[1]+' zurückgesetzt',(alt&&alt.an?'Vorher: Leerlauf '+alt.a.map(x=>f(x,2)).join(' / ')+' ms, Fahrt '+alt.f.map(x=>f(x,1)).join(' / ')+' %. ':'')+r[3]):karte('e','Nicht alles zurückgesetzt','Der Befehl wurde angenommen, aber es stehen noch Werte im Speicher. Nochmal auslesen.')},'orr')});
/* Ansteuern: immer mit Ende. Schlägt das Ausschalten fehl, wird das deutlich gesagt. */
async function aus(k){for(let t=0;t<3;t++){try{await X.q('23'+k,1500,1);return true}catch(e){if(e.no)return true;await X.sleep(120)}}return false}
$('obt').onclick=ev=>{const B=ev.target.closest('button');if(!B||laeuft)return;const b=DME.BT[+B.dataset.b];halt=false;laeuft=b[1];
 X.op(async()=>{await X.stop();await ausSein();$('osp').style.display='';$('osp').disabled=false;$('oba').innerHTML=karte('g',b[1]+' läuft …',b[4]);let st=0,fe=null,zu=true;
  try{for(const v of b[2]){if(halt)break;const a=await X.q('22'+b[0]+v,1500,1);st=a[0]||0;if(st)break;for(let t=0;t<b[3]&&!halt;t+=100)await X.sleep(100)}}catch(e){fe=e}finally{zu=await aus(b[0])}
  if(!zu)throw F(b[1]+': Ausschalten nicht bestätigt','Bitte die Zündung ausschalten. Damit gehen alle Bauteile sicher aus.');
  if(fe&&fe.no)throw F(b[1]+' gibt es an diesem Auto nicht','Die Motorsteuerung kennt das Bauteil in dieser Ausstattung nicht.');if(fe)throw fe;
  if(st)throw F(b[1]+': nicht angesteuert',st===1?'Die Motorsteuerung lässt es gerade nicht zu. Motor aus, Zündung an, Auto steht?':'Die Motorsteuerung hat den Wert abgelehnt.');
  $('oba').innerHTML=karte('ok',b[1]+(halt?' gestoppt':' getestet'),halt?'Bauteil ist aus.':'Hast du es gehört oder gesehen? '+b[4]+' Wenn nichts passiert: Sicherung, Stecker und Kabel prüfen, dann das Bauteil.')},'oba').finally(()=>{laeuft='';$('osp').style.display='none'})};
$('osp').onclick=$('ovh').onclick=()=>{halt=true};
/* VANOS */
const VK='ms43v2_vanos',alt=()=>{try{const a=JSON.parse(localStorage.getItem(VK)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
$('ovt').onclick=()=>{if(!confirm('VANOS-Test starten?\n\nAuto steht, Handbremse an, Leerlauf oder P.\nMotor läuft und ist warm.\n\nWährend des Tests ruhig 1000 bis 1800 U/min halten. Der Motor klingt dabei kurz anders.'))return;halt=false;
 X.op(async()=>{await X.stop();const O=$('ovo'),zeig=(t,b)=>{O.innerHTML=karte('g',t,`${w(b,0)} U/min · Öl ${f(b[11]*.796-48,0)} °C`)};$('ovh').style.display='';$('ovh').disabled=false;const R=[];
  /* bis zu 40 s auf passende Drehzahl warten */
  for(let t=Date.now();;){const b=await werte(),n=w(b,0),oel=b[11]*.796-48;if(halt)throw F('Test abgebrochen','Es wurde nichts verstellt.');if(n<300)throw F('Motor läuft nicht','Motor starten und nochmal versuchen.');if(b[2]>0)throw F('Auto rollt','Der Test geht nur im Stand.');if(oel<70)throw F('Öl noch zu kalt ('+f(oel,0)+' °C)','Erst warm fahren, ab 70 °C geht es.');if(oel>120)throw F('Öl zu heiß ('+f(oel,0)+' °C)','Bitte abkühlen lassen.');
   if(n>=900&&n<=1900)break;zeig(n<900?'Bitte etwas Gas geben':'Bitte weniger Gas',b);if(Date.now()-t>40000)throw F('Drehzahl nicht erreicht','Bitte 1000 bis 1800 U/min halten.');await X.sleep(150)}
  for(const v of DME.VT){let z=null,zu=true,fe=null;O.innerHTML=karte('g',v[1]+' wird gemessen …','Drehzahl ruhig halten.');
   try{const a=await X.q('22'+v[0]+v[2],1500,1);if(a[0])throw F(v[1]+': Test nicht gestartet','Die Motorsteuerung lässt ihn gerade nicht zu. Drehzahl 1000 bis 1800 U/min, Öl warm, Auto steht?');
    for(let t=Date.now();Date.now()-t<15000&&!halt;){await X.sleep(200);const s=await X.q('2B'+v[0]);if(s[0]===6){z=[s[1]*10,s[2]*10];break}if(s[0]===5)throw F(v[1]+': Test vom Steuergerät beendet','Meist war die Drehzahl außerhalb von 800 bis 2000 U/min. Nochmal versuchen.')}
   }catch(e){fe=e}finally{if(!z)zu=await aus(v[0])}
   if(!zu)throw F('Testende nicht bestätigt','Bitte Zündung aus und wieder an.');if(fe)throw fe;if(halt)throw F('Test abgebrochen','Die Nockenwellen werden wieder normal geregelt.');if(!z)throw F(v[1]+': keine Messung in 15 Sekunden','Die Verstellung kommt nicht am Ziel an. Das spricht für verschlissene VANOS-Dichtungen, ein hängendes Magnetventil oder zu wenig Öldruck. Zur Sicherheit wiederholen.');R.push(z)}
  const H=alt(),l=H[H.length-1];H.push({t:new Date().toISOString(),R});if(!window.DEMOAN)try{localStorage.setItem(VK,JSON.stringify(H.slice(-20)))}catch(e){}
  const zeile=(r,n)=>`<tr><td class="h" style="text-align:left">${n}</td>${r.flat().map(x=>`<td>${x} ms</td>`).join('')}</tr>`;
  O.innerHTML=karte('ok','VANOS verstellt','Beide Nockenwellen haben das Ziel erreicht. Einen offiziellen Grenzwert kenne ich nicht. Aussagekräftig ist der Vergleich mit einer späteren Messung: Werden die Zeiten deutlich länger, lassen die Dichtungen nach.')+`<div class="egt"><table><tr><td class="h"></td><td class="h">Einlass früher</td><td class="h">Einlass später</td><td class="h">Auslass früher</td><td class="h">Auslass später</td></tr>${zeile(R,'Heute')}${l?zeile(l.R,new Date(l.t).toLocaleDateString('de-DE')):''}</table></div>`},'ovo').finally(()=>{$('ovh').style.display='none'})};
/* Laufruhe: BMW-Funktion 05 im Leerlauf, Reihenfolge 1-5-3-6-2-4 */
$('omr').onclick=()=>X.op(async()=>{await X.stop();const O=$('omo'),b=await werte();if(w(b,0)<400||w(b,0)>1100||b[2]>0)throw F('Dafür muss der Motor im Leerlauf laufen','Auto steht, kein Gas, Klimaanlage aus. Dann nochmal.');
 const S=Array(6).fill(0);let n=0,A=null,zu=true,fe=null;
 try{const a=await X.q('2205',1500,1);if(a[0])throw F('Messung nicht gestartet','Die Motorsteuerung lässt sie gerade nicht zu. Motor warm und ruhig im Leerlauf?');
  for(let k=0;k<25;k++){O.innerHTML=karte('g','Laufruhe wird gemessen …','Kein Gas geben. '+Math.round(k*4)+' %');await X.sleep(250);const s=await X.q('2B05');if(s.length!==25)throw F('Unbekanntes Format','');if(s[0])throw F('Messung abgebrochen','Der Motor war nicht mehr im Leerlauf.');for(let i=0;i<6;i++)S[i]+=Math.abs(s16(s,1+2*i))*.00122;A=Array.from({length:6},(_,i)=>w(s,13+2*i));n++}
 }catch(e){fe=e}finally{zu=await aus('05')}if(fe)throw fe;if(!zu)throw F('Messung lässt sich nicht beenden','Bitte Zündung aus und wieder an.');
 const Q=[],M=[];DME.ZF.forEach((z,i)=>{Q[z]=S[i]/n;M[z]=A[i]});const mx=Math.max(...Q,.001),me=[...Q].sort((a,b)=>a-b)[3],au=Q.map((q,i)=>i).filter(i=>M[i]>0||Q[i]>3*me&&Q[i]>.3);
 O.innerHTML=(au.length?karte(M.some(x=>x>0)?'e':'w','Zylinder '+au.map(i=>i+1).join(', ')+' auffällig',(M.some(x=>x>0)?'Das Steuergerät zählt Aussetzer. ':'')+'Zuerst Zündspule und Zündkerze mit einem Nachbarzylinder tauschen. Wandert der Fehler mit, ist es das Teil. Sonst Einspritzventil und Kompression prüfen.'):karte('ok','Motor läuft gleichmäßig','Kein Zylinder fällt aus der Reihe, keine Aussetzer gezählt.'))+
 `<div class="egt"><table><tr><td class="h" style="text-align:left">Zylinder</td>${Q.map((_,i)=>`<td class="h">${i+1}</td>`).join('')}</tr><tr><td class="h" style="text-align:left">Unruhe</td>${Q.map(q=>`<td style="background:rgba(222,150,80,${(.1+.5*q/mx).toFixed(2)})">${f(q,2)}</td>`).join('')}</tr><tr><td class="h" style="text-align:left">Aussetzer</td>${M.map(x=>`<td>${x}</td>`).join('')}</tr></table></div><div class="hint" style="margin-top:6px">Unruhe ohne Einheit, nur der Vergleich der Zylinder zählt.</div>`},'omo');
return{neu(){for(const i of['omo','orr','oba','ovo'])$(i).innerHTML=''},halt(){halt=true}}};
