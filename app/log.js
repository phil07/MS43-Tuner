/* MS43 Sim: Logger-Import für die Klopfrücknahme (CSV von RomRaider, TunerPro, MS4x-Logger u. a.) */
(()=>{
const IGM='ip_iga_ron_98_pl_ivvt__n__maf';
const cs=document.createElement('style');cs.textContent=`
.vd{display:flex;gap:14px;align-items:center;margin-top:12px}.vd .ic{font-size:28px;width:50px;height:50px;border-radius:16px;display:grid;place-items:center;flex:none;background:rgba(61,220,151,.12)}
.vd.w .ic{background:rgba(255,181,71,.14)}.vd.e .ic{background:rgba(255,93,108,.15)}.vd.m .ic{background:rgba(255,255,255,.05)}.vd b{font-size:16px}
#lg{overflow:auto;margin-top:12px}#lg td{min-width:38px;padding:6px 5px;font-size:11px;cursor:default}
#lm select{background:var(--p);color:var(--t);border:1px solid var(--b);border-radius:10px;padding:8px;font:inherit;max-width:100%}
#lm .kc{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:6px}`;
document.head.append(cs);
const host=document.getElementById('x3')||document.querySelector('main'),sec=document.createElement('section');sec.className='cd';sec.id='lgc';
sec.innerHTML=`<h2>📈 Klopf-Log auswerten <small>CSV-Datei vom Logger laden (RomRaider, TunerPro, MS4x-Logger …)</small></h2>
<label class="fi pr" style="width:100%">📂 Log-Datei wählen<input type="file" id="lf" accept="*/*"></label>
<div class="hint" id="li" style="margin-top:8px">Tipp: Vollgaszug im 3. oder 4. Gang von ca. 2000 bis 6000 U/min mit Super Plus loggen. Nötig sind Drehzahl, Last (mg/Hub) und die Klopfrücknahme (je Zylinder oder global).</div>
<div id="lv"></div><div class="st4" id="ls" style="margin-top:12px"></div><div id="lg"></div>
<div class="row" style="margin-top:12px"><button id="lfx" style="display:none">↩ Zündung in klopfenden Feldern zurücknehmen</button></div>
<details id="lmd"><summary class="hint">Spalten zuordnen</summary><div id="lm" style="margin-top:8px"></div></details>`;
host.append(sec);
let D=null,M={r:-1,l:-1,k:[]},SG={},G=null;
const num=v=>{v=String(v).trim().replace(/^"|"$/g,'');if(/^-?\d+,\d+$/.test(v))v=v.replace(',','.');return v===''?NaN:+v};
function pcsv(t){const L=t.split(/\r?\n/).filter(l=>l.trim());if(L.length<3)throw'Zu wenige Zeilen';
let best=null;for(const d of[';','\t',',']){for(let h=0;h<Math.min(15,L.length-2);h++){const H=L[h].split(d);if(H.length<3)continue;const R=L[h+1].split(d).map(num);if(R.length===H.length&&R.filter(isFinite).length>=R.length/2){best={d,h};break}}if(best)break}
if(!best)throw'Kein CSV-Format erkannt (Trennzeichen ; , oder Tab)';
const H=L[best.h].split(best.d).map(s=>s.trim().replace(/^"|"$/g,'')),R=[];
for(let i=best.h+1;i<L.length;i++){const r=L[i].split(best.d).map(num);if(r.length>=H.length-1&&r.filter(isFinite).length>=2)R.push(r)}
return{H,R}}
function auto(){const H=D.H,f=re=>H.findIndex(h=>re.test(h));
M.r=f(/rpm|drehzahl|engine ?speed|\bn_?32\b|^n$|nmot|u\/min/i);
M.l=f(/mg\/?(stk|hub|str|stroke)|maf_?st|\bload\b|last|\brl\b/i);if(M.l<0)M.l=f(/\bmaf\b(?!.*(kg|g\/s))/i);
M.k=H.map((h,i)=>[h,i]).filter(([h])=>/knk|knock|klopf/i.test(h)&&!/count|cnt|zähl|noise|ger(ä|a)usch|thr|schwell|volt|idx|index|sens/i.test(h)).map(x=>x[1]);
sign()}
function sign(){SG={};for(const k of M.k){let p=0,n=0;for(const r of D.R){const v=r[k];if(v>0)p++;else if(v<0)n++}SG[k]=n>p?-1:1}}
function form(){const H=D.H,o=(s)=>'<option value="-1">– keine –</option>'+H.map((h,i)=>`<option value="${i}"${i===s?' selected':''}>${esc(h)}</option>`).join('');
$('lm').innerHTML=`<div class="row"><label class="c">Drehzahl <select id="lmr">${o(M.r)}</select></label><label class="c">Last <select id="lml">${o(M.l)}</select></label></div><div class="hint" style="margin-top:8px">Klopfrücknahme-Spalten:</div><div class="kc">${H.map((h,i)=>`<label class="c"><input type="checkbox" data-k="${i}"${M.k.includes(i)?' checked':''}> ${esc(h)}</label>`).join('')}</div>`}
const fa1=v=>isFinite(v)?String(+v.toFixed(Math.abs(v)>=100?0:1)):'–';
function near(A,v){let b=0;for(let i=1;i<A.length;i++)if(Math.abs(A[i]-v)<Math.abs(A[b]-v))b=i;return b}
function ana(){if(!D)return;const m=maps.find(x=>x.t===IGM);
if(M.r<0||!M.k.length){$('lv').innerHTML=vd('m','ℹ️','Spalten nicht erkannt','Bitte unter „Spalten zuordnen“ Drehzahl und Klopfrücknahme wählen.');$('lmd').open=true;$('ls').innerHTML=$('lg').innerHTML='';$('lfx').style.display='none';return}
const kr=r=>Math.max(0,...M.k.map(k=>isFinite(r[k])?SG[k]*r[k]:0)),hasL=M.l>=0;
const A=D.R.filter(r=>isFinite(r[M.r])&&r[M.r]>=1500&&(!hasL||r[M.l]>=LT));
let mx=0,sum=0,p1=0,p2=0;for(const r of A){const k=kr(r);mx=Math.max(mx,k);sum+=k;if(k>1)p1++;if(k>2)p2++}
const n=A.length,pc=x=>n?Math.round(x/n*100):0;
$('ls').innerHTML=[['Zeilen gesamt',D.R.length],['davon Volllast',n+(hasL?'':' <small>(ohne Last)</small>')],['Max. Rücknahme',fa1(mx)+'<small>°</small>'],['Ø Rücknahme',fa1(n?sum/n:0)+'<small>°</small>'],['Anteil > 1°',pc(p1)+'<small> %</small>'],['Anteil > 2°',pc(p2)+'<small> %</small>']].map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('');
let lv;if(!n)lv=vd('m','ℹ️','Keine Vollgas-Daten im Log',`Es gibt keine Zeilen ab 1500 U/min${hasL?` und ${LT} mg/Hub`:''}. Bitte einen Vollgaszug loggen.`);
else if(mx<1)lv=vd('','✓','Kein nennenswertes Klopfen','Die Zündung passt so. Der Vorschlag kann bleiben.');
else if(mx<=2&&pc(p2)<5)lv=vd('w','⚠️','Leichtes Klopfen','Bis 2° Rücknahme. Beobachten – bei Bedarf die markierten Felder zurücknehmen.');
else lv=vd('e','⛔','Deutliches Klopfen','Mehr als 2° Rücknahme. Zündung in den markierten Feldern zurücknehmen!');
if(!hasL&&n)lv+='<div class="hint" style="margin-top:6px">Ohne Lastspalte zählen alle Zeilen ab 1500 U/min.</div>';$('lv').innerHTML=lv;
G=null;$('lg').innerHTML='';$('lfx').style.display='none';
if(m&&O&&n&&hasL){const RY=[...Array(m.r).keys()].map(i=>lab(m.Y,i)),CX=[...Array(m.c).keys()].map(i=>lab(m.X,i));G=Array.from({length:m.r},()=>Array(m.c).fill(null));
for(const r of A){const y=near(RY,r[M.r]),x=near(CX,r[M.l]),k=kr(r);G[y][x]=Math.max(G[y][x]??0,k)}
const col=k=>k==null?'transparent':k<.5?'hsl(150 45% 22%)':k<1?'hsl(95 45% 24%)':k<=2?'hsl(38 70% 30%)':'hsl(355 65% 34%)';
let h='<div class="hint">Max. Klopfrücknahme je Feld der Zündung 98 (Zeilen U/min, Spalten mg/Hub):</div><table><tr><td class="h"></td>'+CX.map(v=>`<td class="h${v>=LT?' hl':''}">${fa1(v)}</td>`).join('')+'</tr>';
for(let y=0;y<m.r;y++){if(!G[y].some(v=>v!=null))continue;h+=`<tr><td class="h">${fa1(RY[y])}</td>`+G[y].map(k=>`<td style="background:${col(k)}">${k==null?'':fa1(k)}</td>`).join('')+'</tr>'}
$('lg').innerHTML=h+'</table>';if(mx>=1)$('lfx').style.display=''}}
const vd=(c,i,t,s)=>`<div class="vd ${c}"><div class="ic">${i}</div><div><b>${t}</b><div class="hint">${s}</div></div></div>`;
function fixk(){const m=maps.find(x=>x.t===IGM);if(!G||!m||!O)return;if(!confirm('Zündung 98 in allen Feldern mit mehr als 1° Klopfrücknahme um den gemessenen Wert später stellen?'))return;
const rs=res(m);let n=0;for(let y=0;y<m.r;y++)for(let x=0;x<m.c;x++){const k=G[y][x];if(k==null||k<1)continue;const i=y*m.c+x,v=inv(m,P(W,m,i)-Math.ceil(k/rs)*rs);if(isFinite(v)){setRaw(m,i,v);n++}}
save(false);ui();st(`Zündung in ${n} Feldern zurückgenommen – danach erneut loggen`);$('stc').scrollIntoView({behavior:'smooth'})}
$('lf').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{D=pcsv(await f.text());auto();form();$('li').textContent=`${f.name}: ${D.R.length} Zeilen, ${D.H.length} Spalten · erkannt: Drehzahl „${D.H[M.r]||'–'}“, Last „${D.H[M.l]||'–'}“, Klopfen: ${M.k.map(k=>D.H[k]).join(', ')||'–'}`;ana()}catch(x){D=null;$('li').textContent='Log nicht lesbar: '+x}};
$('lm').onchange=e=>{const t=e.target;if(t.id==='lmr')M.r=+t.value;else if(t.id==='lml')M.l=+t.value;else if(t.dataset.k!=null){const k=+t.dataset.k;M.k=t.checked?[...M.k,k]:M.k.filter(x=>x!==k);sign()}ana()};
$('lfx').onclick=fixk;

})();
