/* Abstimmungen als Patches: ändern nur einzelne Kennfeld-Werte, keinen Programmcode.
   Jede Maßnahme liefert Zielwerte je Feld; patch.js zeigt sie wie die übrigen Patches als Schalter.
   VANOS-Werte: „VANOS Tweak“ von DoCr, https://www.ms4x.net/wiki/Siemens_MS43 (Tabelle für den M54B30). */
const VT={N:[600,1000,1200,1500,1600,2000,2500,3000,3500,3900,4100,4500,4800,5500,6000,6500],L:[50,75,100,125,175,250,325,400,450,500,550,600],
ex:('-105 -105 -105 -104.6 -103.1 -97.5 -96 -96.8 -98.3 -104.3 -99 -99 '+
'-105 -104.6 -103.9 -102 -99 -96 -95.3 -96.4 -97.9 -103.9 -98.6 -98.6 '+
'-104.6 -103.9 -100.9 -97.5 -93.8 -92.6 -93.4 -94.9 -96.4 -101.6 -97.5 -97.5 '+
'-103.9 -102.4 -96.4 -92.6 -88.9 -88.1 -90 -91.5 -93.8 -97.1 -91.9 -91.9 '+
'-103.1 -101.6 -94.9 -91.1 -87.4 -86.6 -88.5 -90.4 -92.6 -96 -90.8 -90.8 '+
'-100.9 -98.6 -90.4 -87 -85.9 -85.1 -85.9 -88.5 -91.1 -95.6 -90.4 -90.4 '+
'-99 -96.4 -88.5 -85.9 -85.1 -84.8 -85.5 -88.9 -94.1 -97.5 -95.3 -95.3 '+
'-97.9 -95.3 -87.8 -85.9 -85.1 -85.1 -85.9 -91.9 -97.5 -100.9 -99 -99 '+
'-96.8 -94.5 -88.5 -86.6 -85.9 -96 -95.6 -95.6 -95.6 -95.6 -95.6 -97.5 '+
'-95.6 -94.1 -91.1 -88.5 -88.5 -99.8 -101.6 -101.6 -101.6 -101.6 -100.5 -101.3 '+
'-95.3 -93.8 -91.9 -90.4 -90.4 -101.3 -102 -102 -102 -102 -100.9 -101.6 '+
'-93.8 -93 -92.3 -92.3 -94.5 -102.4 -101.3 -101.3 -101.3 -101.3 -100.1 -101.3 '+
'-91.9 -91.5 -91.9 -92.3 -95.3 -105.8 -106.1 -106.1 -106.1 -106.1 -105 -102.8 '+
'-87.8 -88.5 -89.6 -91.1 -94.9 -106.1 -106.1 -106.1 -106.1 -106.1 -105 -103.1 '+
'-85.5 -87 -88.5 -90 -93.8 -106.1 -106.1 -106.1 -106.1 -106.1 -105 -103.1 '+
'-84 -85.9 -87.4 -88.9 -93 -106.1 -106.1 -106.1 -106.1 -106.1 -105 -103.1').trim().split(' ').map(Number),
in:('126 126 125.63 124.88 123 118.88 113.25 106.5 105 104.25 108 108 '+
'126 126 125.25 124.5 122.63 118.5 112.88 106.5 105 104.25 105 105 '+
'126 125.63 124.88 124.13 122.25 118.13 112.5 105.75 104.25 103.5 100.13 100.13 '+
'125.63 124.88 123.75 122.63 120.38 115.88 110.25 103.88 99.75 98.63 91.5 91.5 '+
'125.25 124.5 123.38 121.88 119.25 114.75 109.5 102.75 98.63 97.5 90.75 90.75 '+
'124.5 123.38 122.25 120.38 117.38 112.5 107.25 101.25 97.5 96.75 90.75 90.75 '+
'123.38 122.25 120.75 118.88 114.38 107.63 102 98.25 97.13 96.38 90.38 90.38 '+
'122.63 121.13 120 117.75 112.13 103.5 99.38 97.5 96.75 96.38 91.5 91.5 '+
'115.5 113.63 111.75 109.5 104.25 93.75 99.38 98.25 94.5 94.13 94.13 94.13 '+
'113.25 111.75 110.25 107.25 100.5 91.88 100.88 99.75 94.88 94.5 94.5 94.5 '+
'112.13 110.25 108 104.63 94.5 90.38 101.25 100.5 97.5 97.5 97.5 97.5 '+
'110.63 105.38 99.75 95.25 89.63 90.75 105.75 105 101.63 100.5 100.5 100.5 '+
'109.88 104.25 97.5 92.25 109.5 110.25 109.5 110.25 108.75 108.75 108.75 108.75 '+
'108.75 103.88 99.38 94.88 115.5 118.13 118.13 118.13 117.75 117.75 117.75 117.75 '+
'108.38 106.5 104.25 101.25 118.5 126 126 126 126 126 122.25 122.25 '+
'108.38 108.75 108 106.5 122.25 126 126 126 126 126 126 126').trim().split(' ').map(Number)};
/* Unterschied der Tabelle zur M54B30-Serie in Schritten von 0,375° */
const VD={in:'12 12 13 14 17 17 8 -7 -10 -11 0 0 12 12 12 13 20 22 15 1 -2 -3 0 0 12 12 13 15 22 26 22 12 10 9 0 0 12 13 14 18 23 24 18 12 15 18 0 0 12 13 14 19 24 23 17 10 13 16 0 0 12 13 16 21 23 20 16 13 13 15 0 0 12 14 16 20 18 10 7 10 14 15 0 0 14 15 19 19 16 17 11 2 4 11 0 0 0 0 0 0 0 0 18 -3 -10 -1 0 0 0 0 0 0 0 0 27 -3 -13 -1 0 0 0 0 0 0 0 0 29 -2 -8 0 0 0 0 0 0 0 0 0 29 -2 -9 -3 0 0 0 0 0 0 53 50 33 2 -4 0 0 0 0 0 0 0 61 63 49 7 -1 0 0 0 0 0 0 0 59 76 62 20 13 10 0 0 0 0 0 0 58 66 49 10 4 1 0 0'.split(' ').map(Number),
ex:'0 0 0 0 0 0 0 0 0 -14 0 0 0 0 0 0 0 0 0 0 0 -14 0 0 0 0 0 0 0 0 0 0 0 -11 0 0 0 0 0 0 0 0 0 0 -5 -14 0 0 0 0 0 0 0 0 0 0 -5 -14 0 0 0 0 0 0 0 0 0 0 -3 -14 0 0 0 0 0 0 0 0 0 0 0 -6 0 0 0 0 0 0 0 0 0 0 0 -6 0 0 0 0 0 0 0 -26 -18 1 4 5 5 0 0 0 0 0 -3 -32 -22 -8 -4 -2 2 0 0 0 0 0 -3 -30 -15 -5 0 0 2 0 0 0 0 0 -3 -18 -6 0 2 1 3 0 0 0 0 0 -3 -22 -14 -9 -7 -6 -6 0 0 0 0 0 -3 -21 -13 -8 -6 -5 -5 0 0 0 0 0 -3 -22 -14 -8 -6 -5 -5 0 0 0 0 0 -3 -24 -15 -8 -6 -5 -5 0'.split(' ').map(Number)};
/* M54B30: Tabellenwerte direkt. Andere MS43-Motoren: Serienwert des Motors + dieselbe Änderung in Grad, Last nach Hubraum skaliert.
   Grad sind übertragbar, weil Auslass-Nockenwelle und Verstellbereich gleich sind und der Einlass in Grundstellung überall am
   selben Punkt öffnet (Dauer/2 − Spreizung = −6°: 240°/126° beim M54B30, 228°/120° sonst). */
function vanosV(m,i){const ex=/_ex_/.test(m.t),k=ex?'ex':'in',e=engine(),b30=e===ENG[0],T=b30?VT[k]:VD[k],n=lab(m.Y,Math.floor(i/m.c)),l=lab(m.X,i%m.c);
const[r,a]=lerp(VT.N,n),[c,b]=lerp(VT.L,l*2979/e.v),g=(y,x)=>T[Math.min(15,y)*12+Math.min(11,x)];
const v=(g(r,c)*(1-b)+g(r,c+1)*b)*(1-a)+(g(r+1,c)*(1-b)+g(r+1,c+1)*b)*a,[lo,hi]=camRng(ex);
/* auf den Verstellbereich begrenzen: nicht erreichbare Winkel schicken die VANOS in den Notlauf (Vorlage geht bis −106,1°) */
return Math.max(lo,Math.min(hi,b30?v:P(O,m,i)+v*.375))}
/* Prüfwert eines Kennfelds: Die Übertragung setzt die Serienwerte voraus, sonst würde sich die Änderung doppeln */
const mapH=m=>{let h=0;for(let k=off(m,0),e=off(m,m.r*m.c);k<e;k++)h=(h*31+O[k])>>>0;return h};
const TUNE=[
{k:'t-iga',n:'Mehr Zündung für Super Plus 98',d:()=>`Zündung 1,5° früher bei 2500–4500 U/min und hoher Last (ab ${LT} mg/Hub). Nach BMWs eigenen Tabellen liegt die Serie hier schon am besten Zündwinkel, rechnerisch bringt es deshalb praktisch nichts. Danach die Klopfrücknahme bei Vollgas prüfen: Nimmt das Steuergerät mehr als 1–2° zurück, wieder ausschalten.`,tg:()=>'Nur 98 Oktan',
q:'Nur mit Super Plus (98 Oktan) fahren.',M:[/^ip_iga_ron_98_pl_ivvt__n__maf$/],f:(m,i)=>{const r=lab(m.Y,Math.floor(i/m.c));return r>=2500&&r<=4500&&ldv(m,i)>=LT?P(O,m,i)+1.5:null}},
{k:'t-fl',n:'Vollgas etwas fetter',d:()=>'Gemisch bei Vollgas auf λ 0,88 zwischen 2000 und 4500 U/min. Der Motor läuft kühler, der Verbrauch steigt bei Vollgas leicht.',tg:()=>'',
M:[/^ip_ti_fl__n$/],f:(m,i)=>{const r=lab(m.Y,i),t=1/.88-1;return r>=2000&&r<=4500&&P(O,m,i)<t?t:null}},
{k:'t-vanos',n:'VANOS-Optimierung',d:()=>{const e=engine(),b=!e||e===ENG[0];return'Andere Nockenwellen-Steuerzeiten in Teillast bei warmem Motor, für etwas mehr Kraft im mittleren Drehzahlbereich. '+(b?'Tabelle aus dem MS4X-Wiki, gedacht für den M54B30 mit Serienauspuff.':`Überträgt die Änderungen der M54B30-Tabelle aus dem MS4X-Wiki auf die ${e.u&&!is42(O)?'Ausgangswerte der MS4X-Datei für den':'Serienwerte des'} ${e.n}. Mit diesem Motor ist das nicht erprobt.`)+' Bei Vollgas nutzt das Steuergerät eigene VANOS-Kennfelder, dort ändert sich nichts. Die Wirkung ist nicht gemessen; „Fahrt“ → „Selbst fahren“ schätzt sie mit BMWs Füllungstabellen. Wirkt nicht zusammen mit „Weniger Kennfelder“.'},
tg:()=>engine()&&engine()!==ENG[0]?'Übertragen, nicht erprobt':'',w:()=>engine()!==ENG[0],
M:[/^ip_cam_sp_tco_2_in_pl__n__maf_iv/,/^ip_cam_sp_tco_2_ex_pl__n__maf_iv/],
no:()=>{if(!engine())return'Der Motor ist an dieser BIN nicht erkennbar. Die Werte brauchen den passenden Motor.';
const e=engine();if(is42(O)&&!e.h)return`Für den ${e.n} gibt es keine geprüften Werte. Die Tabelle stammt vom M54B30.`;if(e.h&&!TUNE[2].M.every((x,k)=>mapH(tmap(x))===e.h[k]))return`Die VANOS-Kennfelder in dieser BIN sind schon geändert. Die Übertragung auf den ${e.n} braucht die unveränderten Werte.`;
const a=tval('c_cam_op_in')/2-tval('c_cam_ini_in');return camRng(0)&&camRng(1)&&Math.abs(a+6)<.6&&Math.abs(tval('c_cam_op_ex')-228)<1&&tval('c_cam_ini_ex')===-105?'':'In dieser BIN sind andere Nockenwellen eingetragen. Die Tabelle passt nur zu Serien-Nockenwellen.'},
f:vanosV}];
/** Als Patch-Gruppen mit einem Eintrag je Feld; unveränderte Felder bleiben draußen, damit andere eigene Änderungen nicht stören */
function tuneGroups(){engine();if(is41(O))return[];return TUNE.filter(t=>O&&t.M.every(tmap)).map(t=>{const no=t.no?.()||'',E=[];
if(!no)for(const r of t.M){const m=tmap(r),B=Uint8Array.from(O);for(let i=0;i<m.r*m.c;i++){const v=t.f(m,i),x=v==null?NaN:inv(m,v),o=off(m,i);if(!isFinite(x)||o<0||o+m.b>O.length)continue;setRaw(m,i,x,B);const p=B.slice(o,o+m.b);if(p.some((y,k)=>y!==O[o+k]))E.push({a:o,z:m.b,p,b:null})}}
return{k:t.k,T:t.M.map(r=>maps.indexOf(tmap(r))),P:[{t:'[PATCH] '+t.n,d:'',c:[],E}],c:[],n:t.n,d:t.d(),r:'t',tg:t.tg(),tw:t.w?.(),q:t.q,no}})}
