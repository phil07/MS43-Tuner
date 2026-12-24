/* Getriebe abstimmen: Schaltpunkte und Wandlerkupplung in einer BIN des GS8.60.4 (512 KB / 64 KB Teil) oder GS8.60.0 (256 KB / 32 KB Teil), ZF 5HP19.
   Tabellen werden am Aufbau erkannt, nicht an festen Adressen, weil sie je Software-Stand um einige Bytes wandern. Voraussetzung sind passende Checksummen (CRC-16/XMODEM).
   Bedeutung der Tabellen nach rudywolf, gs860-5hp19 (siehe THIRD_PARTY.md). Drücke und Schaltzeiten werden bewusst nicht angeboten. */
window.GTR=(()=>{
const I5=[3.665,1.999,1.407,1,.742];
/* Bereiche: [von, bis, Ablage], Adressen des Steuergeräts; k = Kennfeldbereich; v = Dateianfang */
const AR={524288:{n:'GS8.60.4',v:0,k:2,r:[[0,0x4400,0x5FFE],[0x8000,0x6FF7C,0x6FFFE],[0x70000,0x7FFCE,0x7FFFE]]},262144:{n:'GS8.60.0',v:0,k:2,r:[[0,0x4300,0x5FFE],[0x10000,0x3F77C,0x3F7FE],[0x8000,0xFFCE,0xFFFE]]},
65536:{n:'GS8.60.4',v:0x70000,k:0,r:[[0x70000,0x7FFCE,0x7FFFE]]},32768:{n:'GS8.60.0',v:0x8000,k:0,r:[[0x8000,0xFFCE,0xFFFE]]}};
const T=Uint16Array.from({length:256},(_,i)=>{let c=i<<8;for(let k=0;k<8;k++)c=c&0x8000?c<<1^0x1021:c<<1;return c&0xFFFF});
const crc=(B,a,b)=>{let c=0;for(let i=a;i<b;i++)c=(c<<8&0xFFFF)^T[(c>>8^B[i])&255];return c};
/** Aufbau einer BIN: {n, m: Lage der 16 Schaltmatrizen, w: Wandlertabelle, g: Gruppen für D/S, ok: Checksummen} oder Fehlertext */
function lies(B){const a=AR[B.length];if(!a)return'Falsche Dateigröße. Möglich sind 512 KB oder 64 KB (GS8.60.4) und 256 KB oder 32 KB (GS8.60.0).';
 const S=a.r.map(([x,y,z])=>crc(B,x-a.v,y-a.v)===(B[z-a.v]<<8|B[z-a.v+1]));const K=a.r[a.k],u=K[0]-a.v,o=K[1]-a.v;
 /* 16 Matrizen im Abstand 0x70: Kopf 00 08 00 0B, Achse 1–8, Pedalachse steigend bis 255 */
 const kopf=i=>B[i]===0&&B[i+1]===8&&B[i+2]===0&&B[i+3]===11&&[1,2,3,4,5,6,7,8].every((x,j)=>B[i+4+j]===x)&&B[i+22]===255;let m=-1;for(let i=u;i+16*0x70<=o&&m<0;i++)if(kopf(i)&&Array.from({length:16},(_,k)=>kopf(i+k*0x70)).every(Boolean))m=i;
 if(m<0)return'Keine Schalttabellen gefunden. Das ist keine BIN eines GS8.60.4 oder GS8.60.0.';if(!S[a.k])return'Die Checksumme der Kennfelder stimmt nicht. Die Datei ist beschädigt oder schon ohne Korrektur verändert. Bitte neu auslesen.';
 /* Wandler: Kopf 00 1E 00 nn, Achse 0–29 */
 let w=null;for(let i=u;i<o-340&&!w;i++)if(B[i]===0&&B[i+1]===30&&B[i+2]===0&&B[i+3]>=5&&B[i+3]<=12&&Array.from({length:30},(_,j)=>B[i+4+j]===j).every(Boolean))w={y:i+34,r:B[i+3],d:i+34+B[i+3]};
 /* Gruppen: vier gleiche Zeilen für P0–P3, je Zeile Gang 2–5 verschieden und 1–10 */
 let g=null;if(w){const s=a.n==='GS8.60.4'?6:4,f=s===6?1:0,H=[];for(let i=u;i<o-4*s;i++){const z=[0,1,2,3].map(j=>B[i+f+j]);if(z.some(x=>x<1||x>10)||new Set(z).size<4||(s===6&&(B[i+5]!==0||B[i]>12)))continue;let ok=true;for(let k=1;k<4&&ok;k++)for(let j=0;j<s;j++)if(B[i+k*s+j]!==B[i+j]){ok=false;break}
  if(ok&&z.every(G=>{for(let r=0;r<w.r;r++){const q=w.d+30*r+3*G-3;if(!(B[q]<=B[q+1]&&B[q+1]<=B[q+2]&&B[q+2]>0))return false}return true}))H.push(z)}const E=[...new Set(H.map(String))];if(E.length===1)g=H[0]}
 return{n:a.n,m,w,g,ok:S.every(Boolean),teil:a.v>0}}
const fix=B=>{const a=AR[B.length],[x,y,z]=a.r[a.k],c=crc(B,x-a.v,y-a.v);B[z-a.v]=c>>8;B[z-a.v+1]=c&255;return B};
/* Programme: D = 14 und 6, S = 11 und 15, M = 10 */
const PG={D:[14,6],S:[11,15]},LIM=[1120,610,490,400];
const zelle=(L,k,r,c)=>L.m+k*0x70+23+8*r+c,ped=(B,L,k,r)=>B[L.m+k*0x70+12+r];
/** Einstellungen auf das Original anwenden. e = {D:{h,z,x:{}}, S:{…}, w}. h/z in %, x = Einzelwerte „Zeile,Spalte“ in Schritten, nl = Drehzahlgrenze */
function rechne(O,L,e,nl=6400){const W=O.slice();for(const p in PG){const q=e[p];if(!q)continue;for(const k of PG[p])for(let r=0;r<11;r++){for(let c=0;c<4;c++){const o=O[zelle(L,k,r,c)],od=O[zelle(L,k,r,c+4)];let v=o,d=od;
  if(o>0&&o<250){const max=Math.max(o,Math.floor((nl-LIM[c])/32/I5[c])),min=Math.min(o,Math.ceil(1050/32/I5[c+1]));v=Math.min(max,Math.max(min,Math.round(o*(1+q.h/100))))}
  if(od>0&&od<250){d=Math.round(od*(1+q.z/100));d=Math.min(d,Math.max(od,Math.floor((nl-500)/32/I5[c])));d=Math.max(1,d)}
  if(v<250&&d>0)d=Math.min(d,Math.max(1,v-Math.min(Math.max(1,o-od),4)));
  const x=q.x||{};if(v<250&&v>0)v+=x[r+','+c]||0;if(d>0&&d<250)d+=x[r+','+(c+4)]||0;W[zelle(L,k,r,c)]=Math.max(0,Math.min(255,v));W[zelle(L,k,r,c+4)]=Math.max(0,Math.min(255,d))}}}
 if(L.g&&e.w)for(let i=0;i<4;i++)for(let r=0;r<L.w.r;r++){const q=L.w.d+30*r+3*L.g[i]-3,o=[O[q],O[q+1],O[q+2]];if(o[2]>=250)continue;const mi=Math.ceil(1300/32/I5[i+1]),n=o.map(x=>x>=250?x:Math.round(x*(1+e.w/100)));n[2]=Math.max(Math.min(o[2],mi),n[2]);n[1]=Math.min(Math.max(n[1],Math.min(o[1],Math.ceil(900/32/I5[i+1]))),n[2]-Math.min(1,o[2]-o[1]));n[0]=Math.min(n[0],n[1]-Math.min(1,o[1]-o[0]));for(let j=0;j<3;j++)W[q+j]=Math.max(0,Math.min(249,n[j]))}
 return W}
/** Prüfung: nur Stellen, die schlechter sind als das Original. Liste [Schwere, Text] */
function pruef(O,W,L,nl=6400){const E=new Map(),S=['1→2','2→3','3→4','4→5'],mel=(s,t)=>E.set(t,s);for(const p in PG)for(const k of PG[p]){const v=(B,r,c)=>B[zelle(L,k,r,c)];for(let r=0;r<11;r++){const P=ped(O,L,k,r);for(let c=0;c<4;c++){const u=v(W,r,c),d=v(W,r,c+4),ou=v(O,r,c),od=v(O,r,c+4);
   if(u<250&&d>0&&u-d<3&&u-d<ou-od)mel('e',`${p}: ${S[c]} und zurück liegen zu dicht beieinander, das Getriebe würde pendeln`);
   if(u<250&&u!==ou&&u>ou&&u*32*I5[c]>nl-LIM[c]+32*I5[c])mel('e',`${p}: ${S[c]} kommt zu spät, der Motor läuft vorher in den Begrenzer`);
   if(d!==od&&d>od&&d*32*I5[c]>nl-500)mel('e',`${p}: Zurückschalten ${S[c].split('→').reverse().join('→')} würde den Motor überdrehen`);
   if(u<ou&&u*32*I5[c+1]<900)mel('w',`${p}: nach ${S[c]} dreht der Motor unter 900 U/min, das brummt`);
   if(r&&u<v(W,r-1,c)&&ou>=v(O,r-1,c))mel('w',`${p}: ${S[c]} schaltet mit mehr Gas früher als mit weniger`);if(c<3&&u>=v(W,r,c+1)&&ou<v(O,r,c+1))mel('e',`${p}: ${S[c]} liegt über ${S[c+1]}`)}}}
 return[...E].map(([t,s])=>[s,t])}
return{AR,crc,lies,fix,rechne,pruef,PG,I5,zelle,ped}})();
(()=>{const $=id=>document.getElementById(id),cs=document.createElement('style');cs.textContent=`
#gtb table{margin-top:10px}#gtb td{min-width:62px;padding:9px 6px;text-align:center}#gtb td.h{min-width:0}#gtb td small{display:block;font-size:10px;opacity:.7;margin-top:1px}#gtb td.on{outline:2px solid #fff;outline-offset:-2px}#gtb .egt{overflow-x:auto}
.gsl{padding:12px 0;border-top:1px solid var(--ln)}.gsl>div{display:flex;justify-content:space-between;gap:12px;align-items:baseline}.gsl output{font-family:var(--mo);font-size:14px}.gsl input{width:100%;accent-color:var(--a);margin:10px 0 2px}.gsl p{display:flex;justify-content:space-between;color:var(--m);font-size:12px;margin:0}`;document.head.append(cs);
const box=document.createElement('details');box.className='cd';box.id='gtc';box.innerHTML=`<summary>Automatikgetriebe <small id="gts" style="display:block;font-weight:400;font-size:13px;color:var(--m);margin-top:3px">Schaltpunkte und Wandler abstimmen</small></summary><div id="gtb"></div>`;($('lic')||$('x4')).after(box);
const leer=()=>({D:{h:0,z:0,x:{}},S:{h:0,z:0,x:{}},w:0});let O=null,W=null,L=null,N='',e=leer(),pg='D',ri=0,ein='u',sel=null;
/* Abtrieb → Tempo mit Achse und Reifen des erkannten Autos */
const kmh=v=>{let k=1.18;try{const w=FAHRT.auto('AT',FAHRT.fz);k=32/w.FD*2*Math.PI*w.RW*.06}catch(x){}return v*k};
const cp=()=>{W=GTR.rechne(O,L,e);DB.set({gt:{o:O,n:N,e}}).catch(full)};
async function nimm(f){const u=new Uint8Array(await f.arrayBuffer()),l=GTR.lies(u);if(typeof l==='string'){st(l);$('gte').innerHTML=`<div class="dtc e"><div class="dt">${esc(f.name)} geht nicht</div><div class="du">${l}</div></div>`;return}O=u;L=l;N=f.name;e=leer();sel=null;cp();mal();st('Getriebe-BIN geöffnet')}
const SH=[['1→2','2→3','3→4','4→5'],['2→1','3→2','4→3','5→4']],pro=p=>p>=255?'Kick-down':p>=250?'Vollgas':Math.round(p/2.54)+' %';
const wert=(v,c)=>ein==='u'?Math.round(v*32*GTR.I5[c]/10)*10:Math.round(kmh(v)),vz=x=>(x>0?'+':x<0?'−':'')+Math.abs(x);
function tab(){const k=GTR.PG[pg][0],o4=ri*4;let h='<table><tr><td class="h" style="text-align:left">Gas</td>'+SH[ri].map(s=>`<td class="h">${s}</td>`).join('')+'</tr>';let vor=-1;
 for(let r=0;r<11;r++){const p=GTR.ped(O,L,k,r),t=pro(p);if(t===vor)continue;vor=t;h+=`<tr><td class="h" style="text-align:left;white-space:nowrap">${t}</td>`;for(let c=0;c<4;c++){const v=W[GTR.zelle(L,k,r,c+o4)],o=O[GTR.zelle(L,k,r,c+o4)],nie=v>=250||v===0,d=v-o;h+=`<td data-z="${r},${c+o4}" class="${sel===r+','+(c+o4)?'on':''}" style="background:${d>0?'rgba(222,150,80,.38)':d<0?'rgba(90,150,225,.38)':'#1d2024'}">${nie?'nie':wert(v,c)}${d&&!nie?`<small>${wert(o,c)}</small>`:''}</td>`}h+='</tr>'}return h+'</table>'}
function wt(){if(!L.g)return'<div class="hint">Die Wandler-Tabelle dieser Software erkennt die App nicht sicher, deshalb bleibt sie unverändert.</div>';const z=r=>[0,1,2,3].map(i=>{const q=L.w.d+30*r+3*L.g[i]-3,f=j=>{const v=W[q+j],o=O[q+j],c=i+1;return(v>=250?'nie':wert(v,c))+(v!==o?`<small>${o>=250?'nie':wert(o,c)}</small>`:'')};return[f(1),f(2)]}),a=z(Math.min(1,L.w.r-1)),b=z(L.w.r-1);
 return`<div class="gsl"><div><b>Wandler schließen</b><output id="gwo">${e.w?vz(e.w)+' %':'Original'}</output></div><input type="range" id="gw" min="-30" max="20" step="1" value="${e.w}"><p><span>früher</span><span>später</span></p></div><div class="hint">Geschlossen heißt: kein Schlupf, weniger Wärme und Verbrauch, direkteres Fahrgefühl. Zu früh geschlossen brummt es bei niedriger Drehzahl.</div><div class="egt"><table><tr><td class="h"></td><td class="h">2. Gang</td><td class="h">3. Gang</td><td class="h">4. Gang</td><td class="h">5. Gang</td></tr>${[['Schlupf ab, wenig Gas',a,0],['Zu ab, wenig Gas',a,1],['Schlupf ab, viel Gas',b,0],['Zu ab, viel Gas',b,1]].map(([t,x,j])=>`<tr><td class="h" style="text-align:left">${t}</td>${x.map(y=>`<td style="background:#1d2024;cursor:default">${y[j]}</td>`).join('')}</tr>`).join('')}</table></div>`}
function mal(){const B=$('gtb');if(!O){$('gts').textContent='Schaltpunkte und Wandler abstimmen';B.innerHTML=`<div class="hint">Für ZF 5HP19 mit GS8.60.4 oder GS8.60.0. Du brauchst eine BIN deines Getriebesteuergeräts, zum Beispiel am Laptop mit dem MS4X Flasher ausgelesen. Sie bleibt getrennt von der Motor-BIN.</div><label class="fi" style="width:100%;margin-top:12px">${I('file')}Getriebe-BIN wählen<input type="file" id="gtf" accept="*/*"></label><div id="gte"></div>`;$('gtf').onchange=x=>x.target.files[0]&&nimm(x.target.files[0]);return}
 const q=e[pg],P=GTR.pruef(O,W,L),n=W.reduce((s,x,i)=>s+(x!==O[i]),0),bad=P.some(x=>x[0]==='e');$('gts').textContent=n?`${L.n} · ${n} Werte geändert`:`${L.n} · Original`;
 B.innerHTML=`<div class="hint" style="margin-bottom:12px">${esc(N)} · ${L.n}${L.teil?' (Teil)':''}${L.ok?' · Checksummen gültig':' · Programm-Checksumme weicht ab, Datei vor dem Flashen neu auslesen'}</div>
 <div class="sg wd" id="gpg"><button data-p="D"${pg==='D'?' class="on"':''}>D</button><button data-p="S"${pg==='S'?' class="on"':''}>S (Sport)</button></div>
 <div class="gsl" style="border:0"><div><b>Hochschalten</b><output id="gho">${q.h?vz(q.h)+' %':'Original'}</output></div><input type="range" id="gh" min="-25" max="25" step="1" value="${q.h}"><p><span>früher, ruhiger</span><span>später, sportlicher</span></p></div>
 <div class="gsl"><div><b>Zurückschalten</b><output id="gzo">${q.z?vz(q.z)+' %':'Original'}</output></div><input type="range" id="gz" min="-25" max="25" step="1" value="${q.z}"><p><span>später</span><span>früher, spontaner</span></p></div>
 <div class="row" style="margin-top:6px"><div class="sg" id="gri"><button data-r="0"${ri?'':' class="on"'}>Hoch</button><button data-r="1"${ri?' class="on"':''}>Zurück</button></div><div class="sg" id="gei"><button data-e="u"${ein==='u'?' class="on"':''}>U/min</button><button data-e="k"${ein==='k'?' class="on"':''}>km/h</button></div></div>
 <div class="egt">${tab()}</div>${sel?`<div class="row" style="margin-top:10px;align-items:center"><button data-d="-1">−</button><span style="flex:1;text-align:center;font-size:13.5px">${SH[ri][+sel.split(',')[1]%4]} bei ${pro(GTR.ped(O,L,GTR.PG[pg][0],+sel.split(',')[0]))}</span><button data-d="1">+</button></div>`:`<div class="hint" style="margin-top:8px">Feld antippen, um es einzeln zu ändern. ${ein==='u'?'Drehzahl nach dem Wandler. Der Motor dreht mit offenem Wandler etwas höher.':'Ungefähr, gilt für Serienreifen und -achse.'}</div>`}
 ${wt()}<div class="wl" style="margin-top:14px">${P.map(x=>`<div class="${x[0]}">${x[1]}</div>`).join('')||(n?'<div class="g">Schaltpunkte sind schlüssig, kein Pendeln, kein Überdrehen</div>':'')}</div>
 <div class="row" style="margin-top:14px"><button class="pr" id="gsv"${!n||bad?' disabled':''}>${I('save')}Getriebe-BIN speichern</button><button id="gor"${n?'':' disabled'}>Original</button><button id="gzu">Schließen</button></div>
 <div class="hint" style="margin-top:8px">Zum Flashen möglichst den Teil-Flash (Partial) verwenden, vorher das Original sichern und danach unter Diagnose die Adaptionen zurücksetzen. Schaltdrücke ändert die App nicht. Noch nicht am echten Auto getestet.</div>`;
 const sl=(i,o,f)=>{$(i).oninput=x=>{$(o).textContent=+x.target.value?vz(+x.target.value)+' %':'Original'};$(i).onchange=x=>{f(+x.target.value);cp();mal()}};sl('gh','gho',v=>q.h=v);sl('gz','gzo',v=>q.z=v);if($('gw'))sl('gw','gwo',v=>e.w=v)}
$('gtb').onclick=x=>{const b=x.target.closest('button,td[data-z]');if(!b)return;const d=b.dataset;if(d.p){pg=d.p;sel=null}else if(d.r){ri=+d.r;sel=null}else if(d.e)ein=d.e;else if(d.z)sel=sel===d.z?null:d.z;else if(d.d){const X=e[pg].x,[r]=sel.split(',').map(Number),k=GTR.PG[pg][0],t=pro(GTR.ped(O,L,k,r));/* gleich beschriftete Zeilen (Vollgas) gemeinsam ändern */for(let i=0;i<11;i++)if(pro(GTR.ped(O,L,k,i))===t){const z=i+','+sel.split(',')[1],v=O[GTR.zelle(L,k,i,+sel.split(',')[1])];if(v>0&&v<250)X[z]=(X[z]||0)+ +d.d}cp()}
 else if(b.id==='gor'){if(!confirm('Alle Getriebe-Änderungen verwerfen?'))return;e=leer();cp()}else if(b.id==='gzu'){if(W.some((v,i)=>v!==O[i])&&!confirm('Getriebe-BIN schließen? Deine Änderungen gehen verloren.'))return;O=W=L=null;DB.set({gt:null}).catch(full)}
 else if(b.id==='gsv'){const B=GTR.fix(W.slice()),l=GTR.lies(B);if(typeof l==='string'||l.m!==L.m){st('Prüfung nach dem Speichern fehlgeschlagen, nichts gespeichert');return}window.sv(new Blob([B],{type:'application/octet-stream'}),N.replace(/(_getunt)?\.[^.]*$|$/,'_getunt.bin'));st('Getriebe-BIN mit korrigierter Checksumme gespeichert');return}else return;mal()};
mal();READY.then(async()=>{const g=await DB.get('gt').catch(()=>null);if(!g||!g.o)return;const l=GTR.lies(g.o);if(typeof l==='string')return;O=g.o;L=l;N=g.n||'getriebe.bin';e={...leer(),...g.e};W=GTR.rechne(O,L,e);mal()});
window.gtrTest=()=>({O,W,L,e})})();
