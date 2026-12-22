/* Begrenzer für Drehzahl und Tempo. Zusammenhang laut MS4X-Wiki:
   weich (id_n_max_*) schaltet einzelne Einspritzventile ab, hart (id_n_max_max_*) alle Zylinder, jeweils je Gang.
   Über id_n_max_vs_max_* schaltet die DME den weichen Begrenzer ab; die Tabelle muss deshalb mitwandern.
   Tempo: weich c_vs_max_*_1, hart = weich + c_vs_max_add, aktiv ab Drehzahl c_n_min_vs_max (8160 = aus). */
(()=>{
const N={mt:{s:'id_n_max_mt__gear',h:'id_n_max_max_mt__gear',x:'id_n_max_vs_max_mt__gear',v:'c_vs_max_mt_1'},at:{s:'id_n_max_at__gear',h:'id_n_max_max_at__gear',x:'id_n_max_vs_max_at__gear',v:'c_vs_max_at_1'}},ADD='c_vs_max_add',MIN='c_n_min_vs_max',AUS=8160;
window.LIMN=new Set([...Object.values(N.mt),...Object.values(N.at),ADD,MIN]);
const M=t=>maps.find(m=>!m.pl&&m.t===t),V=(B,t)=>{const m=M(t);return m?Array.from({length:m.r*m.c},(_,i)=>P(B,m,i)):[]},mx=a=>Math.max(...a),put=(t,a)=>{const m=M(t);a.forEach((v,i)=>setRaw(m,i,inv(m,Math.min(v,m.f(2**(8*m.b)-1)))))};
let g='mt';const auf=v=>Math.round(v/32)*32;
/** Stand für ein Getriebe aus BIN B */
const st0=(B,k)=>{const n=N[k];return{s:V(B,n.s),h:V(B,n.h),v:V(B,n.v)[0],a:V(B,ADD)[0],tAus:V(B,MIN)[0]>=8000}};
const da=()=>!!O&&[...Object.values(N.mt),...Object.values(N.at),ADD,MIN].every(M);
/* weicher Begrenzer je Gang auf a; die Abschalttabelle behält ihren Abstand */
function weich(a){const n=N[g],o=V(O,n.s),x=V(O,n.x);put(n.s,a);put(n.x,x.map((v,i)=>Math.max(v,v+a[i]-o[i])))}
/* Staffelung der Gänge immer aus dem Original, damit sie auch nach „Aus“ wieder stimmt */
const staffel=(t,v)=>{const o=V(O,t),m=mx(o);return o.map(x=>auf(Math.min(AUS,v+x-m)))};
function hart(v){const n=N[g],a=st0(W,g),o=st0(O,g),aus=a.s.every((x,i)=>x>=a.h[i]),h=staffel(n.h,v),gap=mx(a.h)>=AUS?mx(o.h)-mx(o.s):mx(a.h)-mx(a.s);put(n.h,h);weich(aus&&mx(a.h)<AUS?h:staffel(n.s,v-gap).map((x,i)=>Math.min(x,h[i])))}
const box=document.createElement('details');box.className='cd';box.id='lic';
box.innerHTML='<summary>Begrenzer <small id="lis" style="display:block;font-weight:400;font-size:13px;color:var(--m);margin-top:3px"></small></summary><div id="lib"></div>';
(document.getElementById('x4')||document.querySelector('main')).before(box);
const row=(id,t,h,v,u,aus,off)=>`<div class="pv"><div><b>${t}</b><div class="hint">${h}</div></div><div class="pin"><input type="text" inputmode="numeric" data-l="${id}" value="${off?'aus':v}" aria-label="${t}"><span>${u}</span>${aus?`<button data-a="${id}"${off?' disabled':''}>Aus</button>`:''}</div></div>`;
window.limiter=()=>{const ok=da();box.style.display=ok?'':'none';if(!ok)return;const a=st0(W,g),o=st0(O,g),nA=mx(a.h)>=AUS,sA=a.s.every((v,i)=>v>=a.h[i]);
$('lis').textContent=(nA?'Drehzahl aus':mx(a.h)+' U/min')+' · '+(a.tAus?'Tempo aus':a.v+' km/h');
$('lib').innerHTML=`<div class="sg wd" id="lig" style="margin:14px 0 4px"><button data-g="mt"${g==='mt'?' class="on"':''}>Schaltgetriebe</button><button data-g="at"${g==='at'?' class="on"':''}>Automatik</button></div>
<div class="ps"><div class="cap">Drehzahl · Original ${mx(o.s)} weich, ${mx(o.h)} hart</div>${row('s','Weich','Schaltet einzelne Zylinder ab. „Aus“ heißt: nur der harte greift.',mx(a.s),'U/min',1,sA)}${row('h','Hart','Schaltet alle Zylinder ab. Der weiche wandert mit.',mx(a.h),'U/min',1,nA)}</div>
<div class="hint">Höchster Gang; die anderen Gänge liegen bis zu ${mx(o.s)-Math.min(...o.s)} U/min tiefer, diese Staffelung bleibt.</div>
<div class="ps"><div class="cap">Tempo · Original ${o.tAus?'aus':o.v+' weich, '+(o.v+o.a)+' hart'}</div>${row('v','Weich','Schaltet einzelne Zylinder ab.',a.v,'km/h',1,a.tAus)}${row('a','Hart','Schaltet die Benzinpumpe ab. Gilt für beide Getriebe.',a.v+a.a,'km/h',0,a.tAus)}</div>
<button id="lio">Alle Begrenzer auf Original</button>`};
const fertig=t=>{save();ui();limiter();st(t)};
const HZ=v=>`${v>=AUS?'Drehzahlbegrenzer ausschalten?':'Drehzahlbegrenzer auf '+v+' U/min?'}\n\nAb Werk liegt die Grenze bei ${mx(st0(O,g).h)} U/min. Laut Forumsberichten schwingt die Kurbelwelle des M54B30 um 6700 bis 6800 U/min stark, dabei kann sich der Antrieb der Ölpumpe lösen. Ohne Öldruck ist der Motor zerstört. Oberhalb von 6500 U/min fällt die Leistung ohnehin ab.${v>=AUS?'\n\nOhne Begrenzer reicht ein verpasster Gangwechsel für einen Motorschaden.':''}\n\nTrotzdem übernehmen?`;
$('lib').onclick=e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
if(D.g){g=D.g;return limiter()}
if(b.id==='lio'){for(const t of LIMN){const m=M(t),o=off(m,0);W.set(O.subarray(o,o+m.r*m.c*m.b),o)}return fertig('Alle Begrenzer auf Original')}
if(D.a==='s'){weich(V(W,N[g].h));return fertig('Weicher Drehzahlbegrenzer aus, der harte bleibt')}
if(D.a==='h'){if(!confirm(HZ(AUS)))return;put(N[g].h,V(W,N[g].h).map(()=>AUS));weich(V(W,N[g].s).map(()=>AUS));return fertig('Drehzahlbegrenzer aus')}
if(D.a==='v'){if(!confirm('Tempobegrenzer ausschalten?\n\nReifen, Bremsen und Fahrwerk müssen für das höhere Tempo zugelassen sein (Geschwindigkeitsindex W bis 270, Y bis 300 km/h). Die Betriebserlaubnis kann erlöschen.'))return;put(MIN,[AUS]);return fertig('Tempobegrenzer aus (beide Getriebe)')}};
$('lib').onchange=e=>{const l=e.target.dataset.l;if(!l)return;const v=nz(e.target.value),a=st0(W,g);if(!isFinite(v)){limiter();return st('Bitte eine Zahl eingeben')}
if(l==='s'||l==='h'){if(v<3000||v>AUS){limiter();return st('Möglich sind 3000 bis '+AUS+' U/min')}
if(l==='h'){if(v>6800&&!confirm(HZ(auf(v))))return limiter();hart(auf(v));const s=st0(W,g);return fertig(`Drehzahl: weich ${mx(s.s)}, hart ${mx(s.h)} U/min`)}
weich(staffel(N[g].s,auf(v)).map((x,i)=>Math.min(a.h[i],x)));return fertig(auf(v)>mx(a.h)?'Weich kann nicht über hart liegen: weich ist jetzt aus':`Weich: ${mx(st0(W,g).s)} U/min`)}
if(l==='v'){if(v<60||v>255){limiter();return st('Möglich sind 60 bis 255 km/h, darüber nur „Aus“')}put(N[g].v,[Math.round(v)]);if(a.tAus)put(MIN,V(O,MIN)[0]>=8000?[800]:V(O,MIN));return fertig(`Tempo: weich ${Math.round(v)}, hart ${Math.round(v)+a.a} km/h`)}
const d=v-a.v;if(d<1||d>31){limiter();return st(`Hart muss 1 bis 31 km/h über weich liegen (${a.v+1} bis ${a.v+31})`)}put(ADD,[d]);if(a.tAus)put(MIN,V(O,MIN)[0]>=8000?[800]:V(O,MIN));fertig(`Tempo: hart ${v} km/h`)};
/* Hinweise auf der Startseite */
window.limWarn=()=>{const o=[];if(!da())return o;let ch=false;for(const t of LIMN)if(!same(M(t)))ch=true;if(!ch)return o;
for(const[k,n]of[['mt','Schaltgetriebe'],['at','Automatik']]){const a=st0(W,k),b=st0(O,k),h=mx(a.h),h0=mx(b.h);if(h>=AUS)o.push(['e',`Drehzahlbegrenzer (${n}) ist aus. Gefahr eines Motorschadens.`]);else if(h>h0)o.push([h>7000?'e':h>6800?'w':'g',`Drehzahlbegrenzer (${n}): ${h} statt ${h0} U/min.${h>6800?' Über Serie, Gefahr für Ölpumpe und Ventiltrieb.':''}`]);else if(h<h0||mx(a.s)!==mx(b.s))o.push(['g',`Drehzahlbegrenzer (${n}): weich ${mx(a.s)}, hart ${h} U/min.`]);
if(!a.tAus&&a.v!==b.v)o.push(['g',`Tempobegrenzer (${n}): ${a.v} statt ${b.v} km/h.`])}
const a=st0(W,'mt'),b=st0(O,'mt');if(a.tAus&&!b.tAus)o.push(['w','Tempobegrenzer ist aus. Reifen und Bremsen müssen dafür zugelassen sein.']);else if(a.a!==b.a)o.push(['g',`Tempobegrenzer hart: ${a.a} km/h über weich.`]);return o};
})();
