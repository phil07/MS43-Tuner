/* Vergleich: Arbeitsstand gegen Original oder gegen eine zweite BIN.
   Warnungen und „Auf Original“ beziehen sich immer auf das Original, nur die Anzeige wechselt die Basis. */
const CB={own:0,raw:null,n:'',b:null,on:false,L:[]};
const cpR=()=>CB.on&&CB.b?CB.b:O,cpN=()=>CB.on&&CB.b?'2. BIN':'Original';
const swOf=B=>is41(B)?(id41(B)==='41'?'1429861':'MS41 ID '+id41(B)):is42(B)?'0110C6':B.length===32768?txt(B,0x42):B.length===0x80000&&!/^43/.test(txt(B,0x70042))&&/^0110/.test(txt(B,0x48042))?txt(B,0x48042):String.fromCharCode(...B.subarray(B.length-0xFFBE,B.length-0xFFB8));
/** Zweite BIN an die geladene anpassen (ganze BIN oder nur Kalibrierung). Liefert Fehlertext oder '' */
function cpFit(){CB.b=null;const c=CB.raw;if(!c||!O)return'';
if(![524288,65536,32768,262144,24576].includes(c.length))return`Die zweite BIN hat ${c.length} Byte – das passt zu keinem MS41, MS42 oder MS43.`;
if(swOf(c)!==swOf(O))return'Die zweite BIN hat einen anderen Software-Stand. Ein Vergleich wäre falsch.';
/* ganze BIN gegen Teilabbild: beide auf den gemeinsamen Bereich bringen */
if(c.length===O.length)CB.b=c;else if(c.length>O.length)CB.b=c.slice(BASIS(O),BASIS(O)+O.length);else{CB.b=Uint8Array.from(O);CB.b.set(c,BASIS(c))}return''}
function cpDrop(){CB.raw=CB.b=null;CB.n='';CB.on=false;DB.set({c:null,cn:null}).catch(full)}
async function cpLoad(){try{const c=await DB.get('c');if(!c||CB.raw)return;CB.raw=c;CB.n=await DB.get('cn')||'2. BIN';if(cpFit())CB.raw=null;ui()}catch(e){}}
async function cpFile(f){if(!f)return;if(!O)return st('Bitte zuerst die eigene BIN laden');const o=[CB.raw,CB.n];CB.raw=await rd(f);CB.n=f.name;const e=cpFit();
if(e){[CB.raw,CB.n]=o;cpFit();cmp();return st(e)}CB.on=true;DB.set({c:CB.raw,cn:CB.n}).catch(full);ui();st('Zweite BIN geladen')}
const cpSame=(m,A,B)=>{const a=Math.max(0,off(m,0)),e=Math.min(A.length,off(m,m.r*m.c));for(let k=a;k<e;k++)if(A[k]!==B[k])return false;return true};
/** Haben die Achsen in der Vergleichs-BIN andere Stützstellen? Dann sind gleiche Felder nicht direkt vergleichbar. */
const cpAx=(m,R)=>R!==O&&[m.X,m.Y].some(d=>{if(d.o==null)return false;const s=d.o-base;for(let k=Math.max(0,s);k<s+d.n*d.b;k++)if(O[k]!==R[k])return true;return false});
function cmp(){const box=$('cpl');CB.own=0;if(!O){$('cpc').style.display=$('cpb').style.display='none';return}
$('cpc').style.display='';const R=cpR(),two=R!==O,cov=new Uint8Array(W.length),L=[];let vals=0,rest=0,own=0;
/* Definitionen überschneiden sich teils: jedes Byte zählt einmal, XDF vor Patchliste. Fahrzeugdaten (FIN usw.) sind keine Kennfelder. */
for(const m of [...maps.filter(fv),...maps.filter(m=>!m.pl),...maps.filter(m=>m.pl&&!/^(UIF|User Info)/.test(m.t))]){if(cpSame(m,W,R))continue;
let neu=false;for(let k=Math.max(0,off(m,0));k<Math.min(W.length,off(m,m.r*m.c));k++)if(W[k]!==R[k]&&!cov[k]){neu=true;break}if(!neu)continue;let n=0,lo=1/0,hi=-1/0;
for(let i=0;i<m.r*m.c;i++){const d=P(W,m,i)-P(R,m,i);if(isFinite(d)&&Math.abs(d)>1e-9){n++;lo=Math.min(lo,d);hi=Math.max(hi,d)}}
cov.fill(1,Math.max(0,off(m,0)),Math.max(0,off(m,m.r*m.c)));if(n){vals+=n;L.push({m,n,lo,hi,ax:cpAx(m,R)})}}
for(let k=0;k<W.length;k++){if(W[k]!==R[k]&&!cov[k])rest++;if(W[k]!==O[k])own++}
CB.L=L;CB.own=own;$('cpb').style.display=own?'':'none';
$('cps').querySelectorAll('button').forEach(b=>b.classList.toggle('on',(b.dataset.b==='c')===CB.on));
$('cpf').innerHTML=CB.on?(CB.b?`<span>${esc(CB.n)}</span><button data-x="f">Andere wählen</button><button data-x="d">Entfernen</button>`:'<span>Zum Beispiel einen früheren Stand oder eine andere Abstimmung.</span><button data-x="f" class="pr">Zweite BIN wählen</button><button data-x="m">Original von MS4X</button>'):'';
if(CB.on&&!CB.b){box.innerHTML=$('cph').innerHTML='';$('cpx').style.display='none';return}
$('cpx').style.display=L.length?'':'none';
$('cph').textContent=L.length?`${L.length} ${L.length===1?'Eintrag':'Einträge'} mit ${vals} ${vals===1?'Wert':'Werten'} ${two?'unterschiedlich':'geändert'}`:rest?'':two?'Beide Stände sind gleich.':'Noch nichts geändert.';
box.innerHTML=L.slice(0,150).map(({m,n,lo,hi,ax},j)=>{const f=fv(m),one=m.r*m.c===1,i=maps.indexOf(m);
return`<div class="cr"><button data-i="${i}"><b>${esc(f?f[1]:m.t)}</b><em>${one?`${fmt(P(R,m,0))} → ${fmt(P(W,m,0))}`:`${n} von ${m.r*m.c} Feldern · <i class="${lo<0?'dn':'up'}">${sg(lo)}</i>${hi-lo>1e-9?` bis <i class="${hi<0?'dn':'up'}">${sg(hi)}</i>`:''}`}</em>${ax?'<em class="wa">Achsen unterscheiden sich</em>':''}</button><button data-r="${j}">${two?'Übernehmen':'Zurücksetzen'}</button></div>`}).join('')
+(L.length>150?`<div class="hint" style="margin-top:10px">Die ersten 150 von ${L.length}. Alle stehen in der Tabelle zum Speichern.</div>`:'')
+(rest?`<div class="hint" style="margin-top:12px">Dazu ${rest} Byte außerhalb der bekannten Kennfelder, zum Beispiel Programm-Patches${two?', Checksummen oder Fahrzeugdaten':''}.</div>`:'')}
/** Ein Kennfeld komplett aus der Vergleichsbasis holen */
function cpTake(j){const x=CB.L[j],R=cpR();if(!x)return;if(x.ax&&!confirm('Die Achsen dieses Kennfelds sind in der zweiten BIN anders. Die Werte würden dann an anderen Drehzahl- oder Lastpunkten gelten. Trotzdem übernehmen?'))return;
const s=Math.max(0,off(x.m,0)),e=Math.min(W.length,off(x.m,x.m.r*x.m.c)),f=fv(x.m);W.set(R.subarray(s,e),s);save();ui();st((f?f[1]:x.m.t)+(R===O?': zurück auf Original':': aus der zweiten BIN übernommen'))}
function cpCsv(){const R=cpR(),z=v=>isFinite(v)?String(+v.toFixed(4)).replace('.',','):'',q=s=>'"'+String(s).replace(/"/g,'""')+'"',o=[['Kennfeld','Zeile','Spalte',cpN(),'Jetzt','Änderung','Änderung %'].join(';')];
for(const{m}of CB.L)for(let i=0;i<m.r*m.c;i++){const a=P(R,m,i),b=P(W,m,i);if(isFinite(b-a)&&Math.abs(b-a)>1e-9)o.push([q(m.t),z(lab(m.Y,Math.floor(i/m.c))),z(lab(m.X,i%m.c)),z(a),z(b),z(b-a),z(pct(b,a))].join(';'))}
sv(new Blob(['\ufeff'+o.join('\r\n')],{type:'text/csv'}),'ms43_vergleich.csv')}
function cpInit(){
$('cps').onclick=e=>{const b=e.target.closest('button');if(b){CB.on=b.dataset.b==='c';ui()}};
$('cpf').onclick=e=>{const x=e.target.dataset.x;if(x==='f')$('fc').click();if(x==='m')FWUI.auf();if(x==='d'){cpDrop();ui();st('Zweite BIN entfernt')}};
$('fc').onchange=e=>{cpFile(e.target.files[0]);e.target.value=''};
$('cpl').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.r!=null)cpTake(+b.dataset.r);else{if(ED.vw==='w'||ED.vw==='o')ED.vw='d';pick(+b.dataset.i)}};
$('cpx').onclick=cpCsv;$('cpb').onclick=()=>{CB.on=false;ui();goTab('k');$('cpc').scrollIntoView({block:'start'})}}
