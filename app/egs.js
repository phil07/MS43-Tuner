/* Automatikgetriebe (EGS, DS2-Adresse 32): Adaptionen lesen und zurücksetzen, Fehlerspeicher, Live-Werte.
   Eigene Umsetzung. Fakten (Adressen, Befehle, Grenzen) aus GS860x-Adaption-Tool und gs860-5hp19, siehe THIRD_PARTY.md.
   Gelesen wird RAM mit 06 04, höchstens 32 Bytes je Anfrage. Geschrieben wird nichts, außer 43 = „Adaptionen zurücksetzen“, und nur nach Prüfung der Speicher-Kennungen. */
window.EGS=(()=>{
const hx=(v,n)=>v.toString(16).toUpperCase().padStart(n,'0');
/* r = gelesene Bereiche, s = feste Kennungen im Speicher, w = Lage der gelernten Werte */
const PR=[
{id:'GS8.60.4',g:'ZF 5HP19',s:[[0x9A04,0x1234],[0x9A0A,0xDEAD],[0x9A0C,0x1235]],r:[[0x9A02,12],[0x9A3A,44],[0x9AA8,60],[0x9B0A,32],[0x9B68,55],[0x9BA6,80]],
 w:{sd:0x9B68,fd:0x9B0A,ue:0x9AA8,ge:0x9A06,fl:0x9A3A,wk:0x9A02,sa:0x9BA6,sz:0x9BCE},ge:[-10,40],gn:['Wert 1','Wert 2'],frei:[]},
{id:'GS8.60.0',g:'ältere Ausführung',s:[[0x9A36,0xA11A],[0x9A94,0xACDC],[0x9B12,0xA33A],[0x9B58,0xA44A],[0x9BCE,0xA55A],[0x9CA6,0x1234]],r:[[0x9A36,2],[0x9A68,44],[0x9A94,2],[0x9AD2,60],[0x9B12,2],[0x9B34,32],[0x9B58,2],[0x9B96,55],[0x9BCE,18],[0x9CA6,8]],
 w:{sd:0x9B96,fd:0x9B34,ue:0x9AD2,ge:0x9CAA,fl:0x9A68,wk:0x9CA8},ge:[-20,20],gn:['N → D','N → R'],frei:[[0x9BD0,16]]}];
const NT=['bis 1600','1600–2800','2800–3700','3700–5000','ab 5000'],MT=['bis 20 Nm','20–60','60–100','100–132','132–164','164–196','196–228','228–300','300–400','ab 400 Nm'],OL=['Öl bis 65 °C','65–95 °C','ab 95 °C'];
const RZ=['kurz','mittel','länger','lang'];
/* Tabellen: k Schlüssel, z Zeilen, c Spalten, b Bytes je Wert, f Faktor, u Einheit, d Nachkommastellen, lo/hi Lerngrenzen in Zählern, n sichtbare Spalten */
const TB=[
{k:'sd',n:'Schaltdruck',t:'Druckkorrektur für jede einzelne Schaltung. Plus heißt: Das Getriebe braucht mehr Druck als vorgesehen.',b:1,f:.05,u:'bar',d:2,lo:-40,hi:40,z:['1→2','2→3','3→4','4→5','2→1','3→2','4→3','5→4','3→1','4→2','5→3'],c:NT,e:'Turbine U/min'},
{k:'fd',n:'Fülldruck',t:'Druck beim Befüllen der Kupplung, bevor sie beim Hochschalten greift.',b:2,f:.05,u:'bar',d:2,lo:-6,hi:10,z:['1→2','2→3','3→4','4→5'],c:['bis 1400','ab 1400'],m:4,e:'Turbine U/min'},
{k:'ue',n:'Überschneidung 2→3',t:'Druck in dem Moment, in dem eine Kupplung loslässt und die nächste übernimmt.',b:1,f:.05,u:'bar',d:2,lo:-30,hi:20,z:MT,c:OL,e:'Moment'},
{k:'ue',o:30,n:'Überschneidung 3→4',t:'Wie bei 2→3, für das Hochschalten in den 4. Gang.',b:1,f:.05,u:'bar',d:2,lo:-30,hi:20,z:MT,c:OL,e:'Moment'},
{k:'ge',n:'Gang einlegen',t:'Druck beim Einlegen von D oder R aus N oder P.',b:2,f:.05,u:'bar',d:2,z:0,c:['Einlegedruck'],e:''},
{k:'sa',n:'Zurückschalten im Schub, alte Kupplung',t:'Druckkorrektur für die Kupplung, die loslässt, wenn du vom Gas gehst.',b:2,f:1,u:'mbar',d:0,lo:-300,hi:1000,z:['2→1','3→2','4→3','5→4'],c:['1','2','3','4','5'],e:'Klasse'},
{k:'sz',n:'Zurückschalten im Schub, neue Kupplung',t:'Druckkorrektur für die Kupplung, die übernimmt, wenn du vom Gas gehst.',b:2,f:1,u:'mbar',d:0,lo:-500,hi:1000,z:['2→1','3→2','4→3','5→4'],c:['1','2','3','4','5'],e:'Klasse'},
{k:'fl',n:'Hochdrehen beim Zurückschalten',t:'Wie stark die Drehzahl beim Zurückschalten kurz hochläuft. 0 ist ideal.',b:2,f:1,u:'U/min',d:0,lo:-1,hi:700,z:['4→3','3→2','4→2',...RZ.map(x=>'5→4 '+x),...RZ.map(x=>'5→3 '+x)],c:['bis 4000','ab 4000'],e:'Turbine U/min'},
{k:'wk',n:'Wandlerkupplung',t:'Korrektur für den Punkt, an dem die Wandlerkupplung zu greifen beginnt.',b:2,f:.1,u:'%',d:1,lo:-1e5,hi:1e5,z:['Korrektur'],c:['Wert'],e:''}];
/** Tabelle für ein Profil auflösen: Liste von Zeilen mit {v Zähler, x Wert, am am Anschlag} */
function tabellen(p,M){return TB.filter(t=>p.w[t.k]!=null).map(t=>{const z=t.z||p.gn,m=t.m||t.c.length,[lo,hi]=t.lo==null?p.ge:[t.lo,t.hi],a=p.w[t.k]+(t.o||0);
 const w=z.map((_,r)=>t.c.map((_,c)=>{const q=a+(r*m+c)*t.b;let v=t.b===1?M[q]<<24>>24:(M[q]<<8|M[q+1])<<16>>16;return{v,x:v*t.f,am:v!==0&&(v>=hi||v<=lo),h:v>0?Math.min(1,v/hi):v<0?-Math.min(1,v/lo):0}}));
 const f=w.flat();return{...t,z,w,nz:f.filter(x=>x.v).length,ges:f.length,am:f.filter(x=>x.am).length,max:f.reduce((s,x)=>Math.abs(x.x)>Math.abs(s)?x.x:s,0)}})}
const wort=async(q,a)=>{const b=await q('0604'+hx(0xFF0000+a,6)+'02');if(b.length!==2)throw new Error('unerwartete Antwortlänge');return b[0]<<8|b[1]};
/** Steuergerät an den Speicher-Kennungen erkennen. null = unbekannte Software, dann wird nichts weiter gelesen */
async function profil(q){for(const p of PR){let ok=true;for(const[a,v]of p.s){let x;try{x=await wort(q,a)}catch(e){if(!e.no)throw e;x=-1}if(x!==v){ok=false;break}}if(ok)return p}return null}
const kennung=(p,M)=>p.s.every(([a,v])=>(M[a]<<8|M[a+1])===v);
async function lies(q,p){const M={};for(const[a,n]of p.r)for(let o=0;o<n;o+=32){const k=Math.min(32,n-o),b=await q('0604'+hx(0xFF0000+a+o,6)+hx(k,2));if(b.length!==k)throw new Error('unerwartete Antwortlänge '+b.length+' statt '+k);b.forEach((x,i)=>{M[a+o+i]=x})}
 if(!kennung(p,M))throw new Error('Die Speicher-Kennungen passen nicht. Die Werte wurden verworfen');return M}
/** Anzahl der Bytes ungleich 0 außerhalb der Kennungen */
function gelernt(p,M){let n=0;const T=TB.filter(t=>p.w[t.k]!=null),R=T.map(t=>[p.w[t.k]+(t.o||0),(t.z||p.gn).length*(t.m||t.c.length)*t.b]).concat(p.frei);for(const[a,l]of R)for(let i=0;i<l;i++)if(M[a+i])n++;return n}
/* Fehlercodes 5HP19 (BMW-Nummer dezimal). Texte eigene, Zuordnung aus BMW-Reparaturanleitung und INPA-Ausdrucken */
const FC={1:['P0745','Druckregler 1','Magnetventil im Getriebe, Kabelbaum oder Stecker'],2:['P0775','Druckregler 2','Magnetventil im Getriebe, Kabelbaum oder Stecker'],3:['P0795','Druckregler 3','Magnetventil im Getriebe, Kabelbaum oder Stecker'],4:['P2761','Druckregler Wandlerkupplung','Magnetventil im Getriebe, Kabelbaum oder Stecker'],
16:['P0750','Magnetventil 1','Ventil, Kabelbaum oder Stecker am Getriebe'],17:['P0755','Magnetventil 2','Ventil, Kabelbaum oder Stecker am Getriebe'],18:['P0760','Magnetventil 3','Ventil, Kabelbaum oder Stecker am Getriebe'],19:['P1761','Wählhebelsperre (Shiftlock)','Magnet am Wählhebel oder Leitung'],
32:['P0720','Abtriebsdrehzahl: Signal fehlt oder unplausibel','Drehzahlsensor im Getriebe, Kabelbaum, Stecker'],33:['P0715','Turbinendrehzahl: Signal fehlt oder unplausibel','Drehzahlsensor im Getriebe, Kabelbaum, Stecker. Auch zu hohe Turbinendrehzahl'],
48:['P0741','Wandlerkupplung: zu viel Schlupf','Verschlissene Wandlerkupplung, Wandlerdichtung, Ölstand oder altes Öl'],49:['','Gangüberwachung angesprochen','Eine Kupplung rutscht. Ölstand prüfen, weitere Fehler beachten'],
50:['P0731','1. Gang: Übersetzung stimmt nicht','Kupplung rutscht, Ölstand, Drehzahlsensor'],51:['P1731','1. Gang manuell: Übersetzung stimmt nicht','Kupplung rutscht, Ölstand, Drehzahlsensor'],52:['P0732','2. Gang: Übersetzung stimmt nicht','Kupplung rutscht, Ölstand, Drehzahlsensor'],53:['P0733','3. Gang: Übersetzung stimmt nicht','Kupplung rutscht, Ölstand, Drehzahlsensor'],54:['P0734','4. Gang: Übersetzung stimmt nicht','Kupplung rutscht, Ölstand, Drehzahlsensor'],55:['P0735','5. Gang: Übersetzung stimmt nicht','Kupplung rutscht, Ölstand, Drehzahlsensor'],
56:['','Überschneidung beim Hochschalten zu groß','Kupplung greift zu spät oder rutscht. Ölstand prüfen'],57:['P0782','Schaltung 2→3 auffällig','Kupplung oder Druckregler, Ölstand'],58:['P0783','Schaltung 3→4 auffällig','Kupplung oder Druckregler, Ölstand'],59:['P0721','Festbremsdrehzahl unplausibel','Abtriebsdrehzahl fehlt oder Wandler auffällig'],
60:['P0709','Wählhebel-Positionsschalter','Schalter am Getriebe verschmutzt, verstellt oder defekt'],62:['P1700','Turbinen- und Abtriebsdrehzahl fehlen','Stecker oder Kabelbaum am Getriebe'],65:['P1732','4. Gang im Notlauf: Übersetzung stimmt nicht','Kupplung rutscht, Ölstand'],
80:['P1794','Steuergerät: Programmspeicher','Getriebesteuergerät'],81:['P1791','Steuergerät: Datenspeicher','Getriebesteuergerät'],82:['P1792','Steuergerät: interne Überwachung','Getriebesteuergerät'],83:['P1893','Versorgung der Ventile','Stecker, Sicherung, Steuergerät'],96:['P1889','Bordspannung zu hoch oder zu niedrig','Batterie, Lichtmaschine, Sicherung'],97:['','Spannungsversorgung Klemme 30','Batterie war ab oder leer, Sicherung, Leitung'],
128:['P1747','CAN-Bus gestört','CAN-Leitung oder anderes Steuergerät'],129:['P1720','CAN: Steuergerät antwortet nicht','CAN-Leitung oder anderes Steuergerät'],144:['P1719','CAN: Versionen passen nicht','Falsches oder falsch programmiertes Steuergerät'],147:['P1765','Drosselklappenwert über CAN fehlt','Fehler in der Motorsteuerung zuerst beheben'],149:['','Raddrehzahlen über CAN ungültig','ABS/DSC: Raddrehzahlsensor']};
/** Antwort auf 04: Anzahl, dann je Fehler 19 Bytes (Code, Zustand, Häufigkeit, Zähler, 3 × Umwelt mit km/10). null = Aufbau unbekannt */
function fehler(b){if(!b.length)return null;if(!b[0])return b.every(x=>!x)?{n:0,L:[]}:null;const k=(b.length-1)/19;if(!Number.isInteger(k)||k<1||k>b[0])return null;const L=[];
 for(let i=0;i<k;i++){const r=b.slice(1+19*i,20+19*i),z=r[1]&0xC0,km=[0,1,2].map(j=>(r[7+5*j]<<8|r[8+5*j])*10).filter(Boolean);if(r[0])L.push({c:r[0],n:r[2],z:z===0xC0?2:z?1:0,km,t:FC[r[0]]||['','Fehler '+r[0],'Für diese Nummer ist in der App keine Bedeutung hinterlegt'],r})}return{n:b[0],L}}
/** Statuspaket 0B 03: 33 Bytes (GS8.60.4) oder 24 (GS8.60.0) */
function live(b){if(b.length!==33&&b.length!==24)throw Object.assign(new Error('unbekanntes Messwert-Format ('+b.length+' Byte)'),{no:1});const g=b[20]>>5;
 return[['Motor',b[0]*32,'U/min'],['Turbine',b[1]*32,'U/min'],['Abtrieb',b[2]*32,'U/min'],['Wandlerschlupf',(b[0]-b[1])*32,'U/min'],['Gang',g>=1&&g<=5?g:'–',''],['Schaltung läuft',b[21]&128?'ja':'nein',''],['Getriebeöl ca.',b[6]-55,'°C'],['Kühlmittel',b[5]-48,'°C'],['Bordspannung',(b[7]*.08).toFixed(1),'V'],['Notlauf',b[18]&1?'ja':'nein','']]}
return{PR,FC,profil,lies,tabellen,gelernt,kennung,fehler,live,LIVE:'0B03',WEG:'43'}})();

/* Oberfläche im Reiter Diagnose. X: q(Nutzdaten, einmal), op(Aktion, Ziel), run, stop, sleep, offen(), lg, esc */
window.EGSUI=X=>{
const $=id=>document.getElementById(id),{esc}=X,cs=document.createElement('style');cs.textContent=`
.egt{overflow-x:auto;margin-top:10px}.egt td{cursor:default;min-width:58px}.egt td.h{white-space:nowrap}.egt td.am{outline:2px solid var(--er);outline-offset:-2px}
.egd{border-top:1px solid var(--ln);margin:0!important;padding:0}.egd[open]{padding-bottom:14px}.egd summary{display:flex;justify-content:space-between;gap:12px;align-items:center}.egd summary small{color:var(--m);text-align:right;flex:none;margin-left:auto}.egd summary small.w{color:var(--er)}`;document.head.append(cs);
let P=null,M=null,an=false,vor=null,FE=null,wann=null;
const z=(v,d,s)=>(s&&v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(d).replace('.',','),col=h=>h?`rgba(${h>0?'222,150,80':'90,150,225'},${(.18+.5*Math.abs(h)).toFixed(2)})`:'#1d2024';
$('ogb').innerHTML=`<h3>Automatikgetriebe</h3><div class="row"><button class="pr" id="egr">Getriebe auslesen</button><button id="egl">Live-Werte</button></div>
<div class="hint" style="margin-top:6px">Liest Fehlerspeicher und Adaptionen, also womit das Getriebe Toleranzen und Verschleiß ausgleicht. Für ZF 5HP19 mit Steuergerät GS8.60.4 oder GS8.60.0. Zündung an, Motor aus.</div><div class="st4" id="egv" style="margin-top:10px"></div><div id="ego"></div>`;
const keins=e=>Object.assign(new Error('Kein Getriebesteuergerät gefunden'),{hint:'Mit Schaltgetriebe ist das normal. Bei Automatik: Zündung an? Motor aus? Dann nochmal versuchen. ('+e.message+')'});
async function suche(){let id;try{id=await X.q('00')}catch(e){throw keins(e)}X.lg('# Getriebe-Kennung '+id.map(x=>x.toString(16).padStart(2,'0')).join(' '));
 const p=await EGS.profil(X.q);if(!p)throw Object.assign(new Error('Dieses Getriebesteuergerät kennt die App nicht'),{hint:'Es antwortet, hat aber eine andere Software. Vermutlich GS20 mit GM-Getriebe, das steckt in manchen M54 bis Frühjahr 2001. Es wurde nichts verändert.'});return p}
/* Fehlerspeicher darf scheitern, ohne dass die Adaptionen verloren gehen. Unklare Antwort heißt nie „leer“. */
async function fehlerLesen(){try{const b=await X.q('04');return EGS.fehler(b)||{roh:b}}catch(e){return{err:e.message}}}
const stufe=['gerade nicht da','Zustand unklar','liegt gerade an'];
function fehlerHtml(F){if(F.err)return`<div class="dtc g"><div class="dt">Fehlerspeicher nicht gelesen</div><div class="du">${esc(F.err)}</div></div>`;
 if(F.roh)return'<div class="dtc g"><div class="dt">Fehlerspeicher: Antwort nicht verstanden</div><div class="du">Es können Fehler gespeichert sein. Bitte das Protokoll unten speichern und schicken, dann lässt sich das ergänzen.</div></div>';
 if(!F.n)return'<div class="okb">Fehlerspeicher des Getriebes ist leer.</div>';
 return F.L.map(f=>`<div class="dtc ${f.z===2?'e':'g'}"><div class="dh"><b>${f.t[0]||'BMW '+f.c}</b><span class="tg ${f.z===2?'e':'w'}">${stufe[f.z]}</span></div><div class="dt">${f.t[1]}</div><div class="du">${f.t[2]}</div><div class="dm">Getriebe-Code ${f.c} (0x${f.c.toString(16).toUpperCase().padStart(2,'0')}) · Häufigkeit ${f.n}${f.km.length?' · bei '+f.km.map(k=>k.toLocaleString('de-DE')+' km').join(', '):''}</div></div>`).join('')+(F.L.length<F.n?`<div class="hint">${F.n} Fehler gemeldet, ${F.L.length} übertragen.</div>`:'')}
function tab(t){return`<details class="egd"><summary><span>${t.n}</span><small class="${t.am?'w':''}">${t.am?t.am+' am Anschlag':t.nz?'bis '+z(t.max,t.d,1)+' '+t.u:'nichts gelernt'}</small></summary><div class="hint" style="margin-top:8px">${t.t}${t.k==='fl'?' „kurz“ bis „lang“: wie lange die Kupplung vorher frei war.':''}</div><div class="egt"><table><tr><td class="h">${t.e}</td>${t.c.map(c=>`<td class="h">${c}</td>`).join('')}</tr>${t.w.map((r,i)=>`<tr><td class="h" style="text-align:left">${t.z[i]}</td>${r.map(x=>`<td class="${x.am?'am':''}" style="background:${col(x.h)}">${z(x.x,t.d,1)}</td>`).join('')}</tr>`).join('')}</table></div><div class="hint" style="margin-top:6px">Werte in ${t.u}</div></details>`}
const roh=(p,m)=>p.r.map(([a,n])=>'FFFF'+a.toString(16).toUpperCase()+': '+Array.from({length:n},(_,i)=>m[a+i].toString(16).toUpperCase().padStart(2,'0')).join(' ')).join('\n');
function bericht(p,m,F,t){return['MS43 Tuner · Getriebe '+p.id+' ('+p.g+')',t.toLocaleString('de-DE'),'',...(F?['Fehlerspeicher:',...(F.err?['  nicht gelesen: '+F.err]:F.roh?['  nicht verstanden: '+F.roh.map(x=>x.toString(16).padStart(2,'0')).join(' ')]:F.n?F.L.map(f=>'  '+f.c+(f.t[0]?' / '+f.t[0]:'')+': '+f.t[1]+' · '+stufe[f.z]+' · Häufigkeit '+f.n+' · '+f.r.map(x=>x.toString(16).toUpperCase().padStart(2,'0')).join(' ')):['  leer']),'']:[]),
 ...EGS.tabellen(p,m).flatMap(t=>[t.n+' ('+t.u+')',[t.e,...t.c].join(';'),...t.w.map((r,i)=>[t.z[i],...r.map(x=>z(x.x,t.d)+(x.am?' (Anschlag)':''))].join(';')),'']),'Rohdaten',roh(p,m)].join('\n')}
const sichern=(p,m,F,t,n)=>window.sv(new Blob([bericht(p,m,F,t)],{type:'text/plain'}),'getriebe_'+n+'_'+t.toISOString().slice(0,16).replace(/[:T]/g,'-')+'.txt');
function zeig(kopf=''){const T=EGS.tabellen(P,M),n=EGS.gelernt(P,M),am=T.reduce((s,t)=>s+t.am,0);
 const s=!n?['okb','Noch nichts gelernt','Alle Adaptionen stehen auf 0, zum Beispiel nach dem Zurücksetzen oder nach abgeklemmter Batterie.']:am?['dtc e',am===1?'Ein Wert steht am Anschlag':am+' Werte stehen am Anschlag','Dort kann das Getriebe nicht weiter ausgleichen. Zuerst Ölstand und Ölzustand prüfen lassen, auch Verschleiß ist möglich. Zurücksetzen allein behebt die Ursache nicht.']:['okb','Adaptionen unauffällig','Kein Wert steht am Anschlag. Das Getriebe gleicht alles im erlaubten Bereich aus.'];
 $('ego').innerHTML=kopf+`<div class="hint" style="margin:14px 0 4px">${P.id} · ${P.g}</div>`+(FE?fehlerHtml(FE):'')+`<div class="${s[0]}"><div class="dt" style="margin:0">${s[1]}</div><div class="du" style="color:var(--m);font-size:13px;margin-top:6px;line-height:1.45">${s[2]}</div></div>${T.map(tab).join('')}
 <div class="row" style="margin-top:14px"><button id="egs">${I('save')}Speichern</button><button id="egx" ${n?'':'disabled'}>${I('trash')}Adaptionen zurücksetzen</button></div>`;
 $('egs').onclick=()=>sichern(P,M,FE,wann,'adaptionen');$('egx').onclick=weg;if($('egb'))$('egb').onclick=()=>sichern(vor.P,vor.M,vor.F,vor.t,'vor_dem_zuruecksetzen')}
$('egr').onclick=()=>X.op(async()=>{await X.stop();P=M=null;const p=await suche(),F=await fehlerLesen(),m=await EGS.lies(X.q,p);P=p;M=m;FE=F;wann=new Date();zeig()},'ego');
function weg(){if(!confirm('Alle Getriebe-Adaptionen zurücksetzen?\n\nZündung an, Motor aus, Auto steht, Hebel auf P.\n\nDas Getriebe schaltet danach auf den ersten Fahrten ungewohnt und lernt neu. Bei einem verschlissenen Getriebe kann es zunächst schlechter schalten als vorher.\n\nDie alten Werte lassen sich als Text speichern, aber nicht zurückspielen.'))return;
 X.op(async()=>{await X.stop();const p=await suche();
  /* Nur bei stehendem Motor. Ohne lesbaren Zustand nicht löschen. */
  let L;try{L=EGS.live(await X.q(EGS.LIVE))}catch(e){throw Object.assign(new Error('Zustand des Getriebes nicht lesbar, nichts zurückgesetzt'),{hint:e.message})}
  if(L[0][1]>0||L[1][1]>0||L[2][1]>0)throw Object.assign(new Error('Motor läuft oder Auto rollt, nichts zurückgesetzt'),{hint:'Motor aus, Zündung wieder an, Auto steht. Dann nochmal.'});
  const m=await EGS.lies(X.q,p),alt=EGS.gelernt(p,m);vor={P:p,M:m,F:FE,t:new Date()};P=p;M=m;wann=vor.t;
  let fe=null;try{await X.q(EGS.WEG,1)}catch(e){fe=e;X.lg('# Zurücksetzen: '+e.message)}
  await X.sleep(1500);let neu;
  try{neu=await EGS.lies(X.q,p)}catch(e){throw Object.assign(new Error('Ergebnis unklar: Kontrolle nach dem Zurücksetzen nicht möglich'),{hint:'Zündung aus und wieder an, dann „Getriebe auslesen“. ('+e.message+')',knopf:1})}
  const rest=EGS.gelernt(p,neu);M=neu;wann=new Date();const bk='<button id="egb" style="margin-top:12px">'+I('save')+'Alte Werte speichern</button>';
  zeig(rest===0?`<div class="okb"><b>Adaptionen zurückgesetzt und nachgeprüft</b><div class="hint" style="margin-top:6px">Zündung aus, kurz warten, wieder an. Danach mit warmem Öl gleichmäßig fahren und alle Gänge benutzen.</div>${bk}</div>`:
   `<div class="dtc e"><div class="dt">${fe?'Zurücksetzen nicht bestätigt':'Nicht alles zurückgesetzt'}</div><div class="du">${rest===alt?'Die Werte sind unverändert.':'Es sind noch Werte ungleich 0 vorhanden.'}${fe?' '+esc(fe.message):''}</div>${bk}</div>`)},'ego').then(()=>{if(vor&&!$('egb')&&$('ego').querySelector('[data-k]')){$('ego').insertAdjacentHTML('beforeend','<button id="egb">'+I('save')+'Alte Werte speichern</button>');$('egb').onclick=()=>sichern(vor.P,vor.M,vor.F,vor.t,'vor_dem_zuruecksetzen')}})}
const aus=()=>{an=false;if($('egl'))$('egl').textContent='Live-Werte'};
const kacheln=L=>{$('egv').innerHTML=L.map(x=>`<div><small>${x[0]}</small><b>${typeof x[1]==='number'?z(x[1],0):String(x[1]).replace('.',',')}<small> ${x[2]}</small></b></div>`).join('')};
$('egl').onclick=()=>{if(an){aus();return}let ok=false;X.op(async()=>{await X.stop();$('ego').innerHTML='';let b;try{b=await X.q(EGS.LIVE)}catch(e){if(e.no)throw Object.assign(new Error('Dieses Getriebesteuergerät liefert keine Live-Werte'),{hint:e.message});throw keins(e)}kacheln(EGS.live(b));if(P&&M)zeig();ok=true},'ego').then(async()=>{if(!ok)return;an=true;$('egl').textContent='Stopp';let leer=0;
 while(an){try{const b=await X.run(()=>an?X.q(EGS.LIVE):null);if(!an||!b)break;kacheln(EGS.live(b));leer=0}catch(e){if(!X.offen()||++leer>=3){aus();$('egv').innerHTML='';$('ego').innerHTML='<div class="dtc e"><div class="dt">Keine Live-Werte mehr</div><div class="du">Zündung an? Verbindung prüfen und nochmal starten.</div></div>';break}}await X.sleep(30)}})};
return{aus,neu(){aus();P=M=FE=vor=null;$('ego').innerHTML=$('egv').innerHTML=''}}};
