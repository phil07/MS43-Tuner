/* Abstimmungen für den M54B30 als Patches: ändern nur einzelne Kennfeld-Werte, keinen Programmcode.
   Jede Maßnahme liefert Zielwerte je Feld; patch.js zeigt sie wie die übrigen Patches als Schalter.
   VANOS-Werte: „VANOS Tweak“ von DoCr, https://www.ms4x.net/wiki/Siemens_MS43 (Tabelle zum Kopieren, nur M54B30). */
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
const tmap=r=>maps.find(m=>!m.pl&&r.test(m.t)),tval=t=>{const m=maps.find(m=>m.t===t);return m?P(O,m,0):NaN};
const TUNE=[
{k:'t-iga',n:'Mehr Zündung für Super Plus 98',d:'Zündung 1,5° früher bei 2500–4500 U/min und hoher Last (ab 400 mg/Hub). Bringt nur wenige PS. Danach die Klopfrücknahme bei Vollgas prüfen: Nimmt das Steuergerät mehr als 1–2° zurück, wieder ausschalten.',tg:'Nur 98 Oktan',
q:'Nur mit Super Plus (98 Oktan) fahren.',M:[/^ip_iga_ron_98_pl_ivvt__n__maf$/],f:(m,i)=>{const r=lab(m.Y,Math.floor(i/m.c));return r>=2500&&r<=4500&&ldv(m,i)>=LT?P(O,m,i)+1.5:null}},
{k:'t-fl',n:'Vollgas etwas fetter',d:'Gemisch bei Vollgas auf λ 0,88 zwischen 2000 und 4500 U/min. Der Motor läuft kühler, der Verbrauch steigt bei Vollgas leicht.',tg:'',
M:[/^ip_ti_fl__n$/],f:(m,i)=>{const r=lab(m.Y,i),t=1/.88-1;return r>=2000&&r<=4500&&P(O,m,i)<t?t:null}},
{k:'t-vanos',n:'VANOS-Optimierung',d:'Andere Nockenwellen-Steuerzeiten in Teillast bei warmem Motor, für etwas mehr Kraft im mittleren Drehzahlbereich. Laut MS4X-Wiki für den Serienmotor mit Serienauspuff gedacht. Die Wirkung ist hier nicht gemessen und in „Fahrt“ nicht berechnet. Wirkt nicht zusammen mit „Weniger Kennfelder“.',tg:'Nur M54B30',
M:[/^ip_cam_sp_tco_2_in_pl__n__maf_iv/,/^ip_cam_sp_tco_2_ex_pl__n__maf_iv/],
/* nur wenn Motor (Nockenwellen-Grundstellung) und Stützstellen genau zur Tabelle passen */
no:()=>{if(tval('c_cam_ini_in')!==126||tval('c_cam_ini_ex')!==-105)return'Deine BIN ist nicht als M54B30 erkennbar. Die Werte gelten nur für diesen Motor.';
return TUNE[2].M.every(r=>{const m=tmap(r);return m.r===16&&m.c===12&&VT.N.every((v,i)=>lab(m.Y,i)===v)&&VT.L.every((v,i)=>Math.abs(lab(m.X,i)-v)<.5)})?'':'Drehzahl- oder Lastpunkte in deiner BIN sind anders. Die Tabelle passt nicht.'},
/* auf den mechanischen Bereich begrenzen (die Vorlage geht beim Auslass bis −106,1°) */
f:(m,i)=>{const e=/_ex_/.test(m.t),hi=e?tval('c_cam_ini_ex'):tval('c_cam_ini_in'),g=tval('c_cam_adj_rng_max_'+(e?'ex':'in')),v=VT[e?'ex':'in'][i];return e?Math.max(hi,Math.min(hi+(g||25),v)):Math.min(hi,Math.max(hi-(g||40),v))}}];
/** Als Patch-Gruppen mit einem Eintrag je Feld; unveränderte Felder bleiben draußen, damit andere eigene Änderungen nicht stören */
function tuneGroups(){return TUNE.filter(t=>O&&t.M.every(tmap)).map(t=>{const no=t.no?.()||'',E=[];
if(!no)for(const r of t.M){const m=tmap(r),B=Uint8Array.from(O);for(let i=0;i<m.r*m.c;i++){const v=t.f(m,i),x=v==null?NaN:inv(m,v),o=off(m,i);if(!isFinite(x)||o<0||o+m.b>O.length)continue;setRaw(m,i,x,B);const p=B.slice(o,o+m.b);if(p.some((y,k)=>y!==O[o+k]))E.push({a:o,z:m.b,p,b:null})}}
return{k:t.k,T:t.M.map(r=>maps.indexOf(tmap(r))),P:[{t:'[PATCH] '+t.n,d:t.d,c:[],E}],c:[],n:t.n,d:t.d,r:'t',tg:t.tg,q:t.q,no}})}
