/* Original-BINs von MS4X (MS42, MS43) und die MS43X-Firmware. Die Dateien liegen nicht in der App: Sie werden erst auf Wunsch direkt aus den
   GitHub-Repos von MS4X geladen, immer aus demselben Stand, und mit SHA-256 geprüft. Für das MS41 gibt es dort keine.
   Je Zeile: Quelle, Software, Motor, Auto, Ausführung, Pfad, SHA-256 */
(()=>{
const Q=['ms43/45b8db5a092f5a9512902186f6b6b2187238035b/','ms42/4b3f591ccb96399f06dd8bb13a2a9dcb9ca56c17/','MS43X-Custom-Firmware/6079a713ac877a0a76ac9de613fd2f8f2a07e3e2/'],L=[
[0,"430069","M54B30","Z3","EU4 · Linkslenker","firmware/Siemens_MS43_MS430069_E36Z3_M54B30_EU4_LHD.bin","a728f30aec2582863e273404d175f7bd7570101307ad8cddd31a0747b6b83fbf"],
[3,"430069","M54B22","E39 5er","EU4 · Linkslenker","https://www.ms4x.net/wiki/File:Siemens_MS43_MS430069_E39_M54B22_EU4_LHD.bin","250a75c92ddc21dd064673b7caf25a6c9171331c405fa8695736508bd381d5a0"],
[0,"430069","M54B25","E39 5er","EU4 · Linkslenker","firmware/Siemens_MS43_MS430069_E39_M54B25_EU4_LHD.bin","200bfba44a41a6cdb1b46ed39a922860c8ece334d2090633eb2c9ea8ae3c8cbd"],
[0,"430069","M54B30","E39 5er","EU4 · Linkslenker","firmware/Siemens_MS43_MS430069_E39_M54B30_EU4_LHD.bin","d3c6e04c19cd8285788a01fa126a28bca782d286dda1c732a5e93c0614f28cb5"],
[0,"430069","M54B30","E39 5er","USA","firmware/Siemens_MS43_MS430069_E39_M54B30_US.bin","c8e3aa1289251fbb792c7d23e322ff5d1c12c8ac5b904205f81b986b97c79661"],
[0,"430069","M54B25","E46 Compact","EU4 · Linkslenker","firmware/Siemens_MS43_MS430069_E46_Compact_M54B25_EU4_LHD.bin","0c794bbeeccef05776018f8a4a9ef72c4b4aa09de781919632f00caab6010717"],
[0,"430069","M52TUB28","E46 3er","EU4 · Linkslenker","firmware/Siemens_MS43_MS430069_E46_M52TUB28_EU4_LHD.bin","7df12949a051e414cdc9ceb4a1119a0fa903a79217e631a086a2c5e83583ea9f"],
[0,"430069","M54B22","E46 3er","EU4 · Linkslenker","firmware/Siemens_MS43_MS430069_E46_M54B22_EU4_LHD.bin","3c44702a042395ce967c0431eeb60167b53e3595e8037b50c5c240a9e6b0a1a9"],
[0,"430069","M54B22","E46 3er","EU4 · Rechtslenker","firmware/Siemens_MS43_MS430069_E46_M54B22_EU4_RHD.bin","717700fd24f3175fc0bb21204b4ca7c726153a25f3bc8ef8ca10f4a52d4a2ae6"],
[0,"430069","M54B25","E46 3er","EU4 · Linkslenker","firmware/Siemens_MS43_MS430069_E46_M54B25_EU4_LHD.bin","0f97b32f0c5ad517f8834e33f909beac6771764f0ac79a12569344bda3f4443d"],
[0,"430069","M54B25","E46 3er","EU4 · Rechtslenker","firmware/Siemens_MS43_MS430069_E46_M54B25_EU4_RHD.bin","f07e3554b36bff79bfad9ea519eb391534167ec33ea35a27c1b9f17bd77b51be"],
[0,"430069","M54B25","E46 3er","USA","firmware/Siemens_MS43_MS430069_E46_M54B25_US.bin","a6aa131f57bf3f76b6239baa79f08500c4540c784ccdea56e9b9f6646451ee55"],
[0,"430069","M54B30","E46 3er","EU2 · Linkslenker","firmware/Siemens_MS43_MS430069_E46_M54B30_EU2_LHD.bin","b975d3e60bbace01fcb36148adb8f5cf6b62786504d17f75a91841986752d075"],
[0,"430069","M54B30","E46 3er","EU2 · Rechtslenker","firmware/Siemens_MS43_MS430069_E46_M54B30_EU2_RHD.bin","c3ec0732d872e084c80985e85cc866f75b8a3c295cabbb87ca88d27e4c946d5b"],
[0,"430069","M54B30","E46 3er","EU4 · Linkslenker","firmware/Siemens_MS43_MS430069_E46_M54B30_EU4_LHD.bin","513b69bcd31f2d8d774be1516a3266c7d392dea69da7baa2d061d5ecacee7cfc"],
[0,"430069","M54B30","E46 3er","EU4 · Rechtslenker","firmware/Siemens_MS43_MS430069_E46_M54B30_EU4_RHD.bin","0149fdb95ff5fd9d255c042152dd1f2b373927953c5ffddcc37f614437e62156"],
[0,"430069","M54B30","E46 3er","USA","firmware/Siemens_MS43_MS430069_E46_M54B30_US.bin","eb687fdd8eee4a0671dbe1d3294b4c25788b6cfa60c29f15d3b77293981909da"],
[0,"430069","M54B30","E53 X5","EU4","firmware/Siemens_MS43_MS430069_E53_M54B30_EU4.bin","37a4b8c1c839cec69ed7edd3aae3666143333b1eeb9cc95fe51f03d56feb681b"],
[0,"430069","M54B30","E53 X5","USA","firmware/Siemens_MS43_MS430069_E53_M54B30_US.bin","dde7081065ed358a8e382e29772fc11ef9c7443c14195dd98743a416f66eab0f"],
[1,"0110C6","M52TUB20","Z3","EU3","firmware/Siemens_MS42_0110C6_E36Z3_M52TUB20_EU3.bin","5197f17ee0b076db0fbc4da48dbf83e8f6cb0f9bb07f776be0442603d8113f62"],
[1,"0110C6","M52TUB28","Z3","EU3 · Linkslenker","firmware/Siemens_MS42_0110C6_E36Z3_M52TUB28_EU3_LHD.bin","fc218973748a5b2f9bc8909238bc9ab521c301e78120157fc2363d171346bf87"],
[1,"0110C6","M52TUB28","Z3","EU3 · Rechtslenker","firmware/Siemens_MS42_0110C6_E36Z3_M52TUB28_EU3_RHD.bin","7fb24b2e052421380e8eef45a5d099cdb6fd91985d3cc4c00412f300f095ff1d"],
[1,"0110C6","M52TUB28","E38 7er","EU3","firmware/Siemens_MS42_0110C6_E38_M52TUB28_EU3.bin","4694935fb437a1ce3bbea9f191cad6d78921a5f99ad588bcf799b68f16c837df"],
[1,"0110C6","M52TUB20","E39 5er","EU3","firmware/Siemens_MS42_0110C6_E39_M52TUB20_EU3.bin","0937d6e2a27a6d0e65b575365d819795eecbeeaf9d6dce0b5041a53a8baa4cfd"],
[1,"0110C6","M52TUB25","E39 5er","EU3 · Linkslenker","firmware/Siemens_MS42_0110C6_E39_M52TUB25_EU3_LHD.bin","a953cee773f09c43a38727c7d5a0517024ce6578fff72133d10625a0560f5e5a"],
[1,"0110C6","M52TUB25","E39 5er","EU3 · Rechtslenker","firmware/Siemens_MS42_0110C6_E39_M52TUB25_EU3_RHD.bin","fb1f755215696046f7903b162b04159b021e030b9fa41250af1f54855899f36a"],
[1,"0110C6","M52TUB28","E39 5er","EU3 · Linkslenker","firmware/Siemens_MS42_0110C6_E39_M52TUB28_EU3_LHD.bin","fd097c5279541f845d3556934981dfae74230488552a82eebd17cf1be29072d9"],
[1,"0110C6","M52TUB28","E39 5er","EU3 · Rechtslenker","firmware/Siemens_MS42_0110C6_E39_M52TUB28_EU3_RHD.bin","055cfbb36f936d0836d65f8793ebaf0e2b168b6137dd2a2288f137f9f9b210ae"],
[1,"0110C6","M52TUB20","E46 3er","EU2 · Kat-Vorbereitung ohne Lambdasonden","firmware/Siemens_MS42_0110C6_E46_M52TUB20_EU2_CATV.bin","9c0b7abd5a58331035c74508b14385a9b9a1da1285c55f2f6514ce5a3b00b6df"],
[1,"0110C6","M52TUB20","E46 3er","EU3","firmware/Siemens_MS42_0110C6_E46_M52TUB20_EU3.bin","c303a601f4112c253570f0bcfecadf48c311e5166e3da557dc9eb91c36a4382a"],
[1,"0110C6","M52TUB24","E46 3er","Thailand · Rechtslenker","firmware/Siemens_MS42_0110C6_E46_M52TUB24_THAI_RHD.bin","a2f9a3d3739f355eafa4a2cf6a562584c9f1a3e40a1daf83e0b6ae36384a1fe3"],
[1,"0110C6","M52TUB25","E46 3er","EU3 · Linkslenker","firmware/Siemens_MS42_0110C6_E46_M52TUB25_EU3_LHD.bin","a2f9a3d3739f355eafa4a2cf6a562584c9f1a3e40a1daf83e0b6ae36384a1fe3"],
[1,"0110C6","M52TUB25","E46 3er","EU3 · Rechtslenker","firmware/Siemens_MS42_0110C6_E46_M52TUB25_EU3_RHD.bin","d9f87a4628cac885f911ee29355082f29b48291bc65a3c85df81e9533404f22f"],
[1,"0110C6","M52TUB28","E46 3er","EU3 · Linkslenker","firmware/Siemens_MS42_0110C6_E46_M52TUB28_EU3_LHD.bin","010d6bf17bcfe46a9f436ba8e11dff375466ee948aaaf10d43a1d8325757b2cc"],
[1,"0110C6","M52TUB28","E46 3er","EU3 · Rechtslenker","firmware/Siemens_MS42_0110C6_E46_M52TUB28_EU3_RHD.bin","65c3b91a05a0d6ae40f82e39f327fdc2ff672f9b61e2c3233780535e44539f90"],
[2,"43X001","M54B30","E39 5er","EU4 · Linkslenker","MS43X001/firmware/Siemens_MS43_MS43X001_E39_M54B30_EU4_LHD.bin","38d50d347b33913c3911e03795445a69fd157392df3733564254cba92a585355"],
[2,"43X001","M54B22","E46 3er","EU4 · Linkslenker","MS43X001/firmware/Siemens_MS43_MS43X001_E46_M54B22_EU4_LHD.bin","f240eb62121d36c077e3669c3e543cc92637d0c6379b49f6bb765753a143129f"],
[2,"43X001","M54B25","E46 3er","EU4 · Linkslenker","MS43X001/firmware/Siemens_MS43_MS43X001_E46_M54B25_EU4_LHD.bin","3376ea2430a84a772b51bf2a1f2395520bbf467ed6ed0e364c71b168bfd762b3"],
[2,"43X001","M54B30","E46 3er","EU4 · Linkslenker","MS43X001/firmware/Siemens_MS43_MS43X001_E46_M54B30_EU4_LHD.bin","143beb46703dce2b6bac46804b8e1f4674b2692083ac07fc248a16f58ab205d9"],
[2,"43X001","M54B30","E46 3er","USA","MS43X001/firmware/Siemens_MS43_MS43X001_E46_M54B30_US.bin","af72ccb97af36e9d21c485e4e8531add045f0cfb5949546d971e9c680780e39f"],
[2,"43X002","M54B22","","","MS43X002/firmware/Siemens_MS43_MS43X002_M54B22.bin","f9dc2b4d533339fc176ac1e644ad77bf45177fdd9455e30a8909857a0063334d"],
[2,"43X002","M54B25","","","MS43X002/firmware/Siemens_MS43_MS43X002_M54B25.bin","ed262785d7896c4f3dbd9efca8180ee2736b06978d7a85dd24582f578a55d8da"],
[2,"43X002","M54B30","","","MS43X002/firmware/Siemens_MS43_MS43X002_M54B30.bin","226e268150d3956c3fca76a1779067d51050f1b2281df7a7892e0f3abcb5abb5"]];
const $=i=>document.getElementById(i),url=x=>x[0]===3?x[5]:'https://raw.githubusercontent.com/ms4x-net/'+Q[x[0]]+x[5],HB={M52TUB20:'2,0 l',M52TUB24:'2,4 l',M52TUB25:'2,5 l',M52TUB28:'2,8 l',M54B22:'2,2 l',M54B25:'2,5 l',M54B30:'3,0 l'};
const cs=document.createElement('style');cs.textContent=`
#fwd{box-sizing:border-box;width:min(560px,100vw);max-width:100vw;height:100%;max-height:100vh;margin:0 auto;padding:0;border:0;background:var(--p2);color:var(--t);overflow:auto}#fwd::backdrop{background:rgba(0,0,0,.6)}
#fwd .fh{position:sticky;top:0;background:var(--p2);display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px 10px;border-bottom:1px solid var(--ln);z-index:1}#fwd h2{margin:0}
#fwd .fb{padding:14px 18px 28px}#fwd h3{margin:24px 0 2px}.fr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--ln)}.fr>div:first-child{min-width:0}.fr b{display:block;font-weight:500}.fr .row{flex:none;flex-wrap:nowrap;gap:8px}.fr button,.fr a{min-height:44px;padding:6px 12px;font-size:14px}
.fr a{display:inline-flex;align-items:center;color:var(--a)}#fws{min-height:20px;margin-top:10px}#fws.e{color:var(--er)}`;document.head.append(cs);
const d=document.createElement('dialog');d.id='fwd';d.setAttribute('aria-labelledby','fwh');d.innerHTML='<div class="fh"><h2 id="fwh">BIN von MS4X</h2><button id="fwz">Schließen</button></div><div class="fb"><div class="hint">Erst den Motor wählen, dann das Auto. Zum Ansehen, Ausprobieren und Vergleichen mit deiner eigenen BIN.</div><div class="ch2" id="fwm"></div><div class="hint" id="fws" role="status"></div><div id="fwl"></div></div>';document.body.append(d);
let mo='',lauf=null;
const sag=(t,e)=>{$('fws').textContent=t;$('fws').className='hint'+(e?' e':'')};
function zeig(){const M=[...new Set(L.map(x=>x[2]))].sort((a,b)=>a<b?-1:1);if(!mo)mo=O&&M.includes(motorN())?motorN():'M54B30';
$('fwm').innerHTML=M.map(m=>`<button data-m="${m}"${m===mo?' class="on" aria-pressed="true"':' aria-pressed="false"'}>${m} · ${HB[m]}</button>`).join('');
const G=[...new Set(L.map(x=>x[1]))],T={'43X001':'MS43X · Vorgänger 43X001','43X002':'MS43X · 43X002'};let h='';
for(const s of G){const R=L.map((x,i)=>[x,i]).filter(([x])=>x[1]===s&&x[2]===mo);if(!R.length)continue;h+=`<h3>${T[s]||geraet(s)+' · Software '+s}</h3>`;
if(/^43X/.test(s))h+='<div class="hint" style="margin:6px 0">Eigene Firmware von MS4X mit Ladedruckregelung, Flex-Fuel und Launch Control. Nur für Rennstrecke, ohne Wegfahrsperre, keine Straßenzulassung.</div>';
if(mo==='M52TUB28'&&s==='430069')h+='<div class="hint" style="margin:6px 0">Nur für den Umbau auf MS43. Ab Werk hat dieser Motor ein MS42.</div>';
if(mo==='M52TUB24')h+='<div class="hint" style="margin:6px 0">Bei MS4X dieselbe Datei wie für den M52TUB25 im E46. Die App rechnet deshalb mit diesem Motor.</div>';
h+=R.map(([x,i])=>`<div class="fr"><div><b>${esc(x[3]||'Alle Autos')}</b><div class="hint">${esc(x[4]||mo)}</div></div><div class="row">${x[0]===3?`<a href="${url(x)}">Im Browser laden</a>`:`${O?`<button data-v="${i}">Vergleichen</button>`:''}<button class="pr" data-o="${i}">Öffnen</button>`}</div></div>`).join('')}
$('fwl').innerHTML=h+'<div class="hint" style="margin-top:18px">Quelle: MS4x Dev Team auf GitHub. Einige Dateien hat MS4X aus anderen Ständen übertragen. Vor dem Flashen immer die eigene BIN sichern und prüfen, ob Motor, Auto und Abgasnorm passen. Für das MS41 bietet MS4X keine BIN an, dort lädst du deine eigene.</div>'}
async function hole(i,vgl){if(lauf)return;const x=L[i],n=x[5].split('/').pop(),B=[...d.querySelectorAll('.fr button')],c=lauf=new AbortController(),t=setTimeout(()=>c.abort(),6e4);B.forEach(b=>b.disabled=true);sag('Wird geladen (512 KB) …');
try{const r=await fetch(url(x),{signal:c.signal,cache:'no-store',credentials:'omit'});if(!r.ok)throw new Error(r.status===404?'Die Datei gibt es bei MS4X nicht mehr.':'GitHub antwortet mit Status '+r.status+'.');
const u=new Uint8Array(await r.arrayBuffer()),h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',u))].map(b=>b.toString(16).padStart(2,'0')).join('');if(h!==x[6])throw new Error('Die Datei ist beschädigt oder wurde verändert und wird nicht verwendet.');
if(!d.open)return;const f=new File([u],n);
if(vgl){await cpFile(f);if(CB.raw&&CB.n===n){zu();goTab('k');$('cpc').scrollIntoView({block:'start'})}else sag('Vergleich nicht möglich: Deine BIN hat eine andere Software ('+(bsw()||'unbekannt')+').',1)}
else{await ldB(f);if(FN===n){zu();goTab('s',1)}else sag('')}}
catch(e){sag(e.name==='AbortError'?'Abgebrochen, das Laden hat zu lange gedauert.':e instanceof TypeError?'Keine Internetverbindung?':e.message,1)}
finally{clearTimeout(t);lauf=null;B.forEach(b=>b.disabled=false)}}
const zu=()=>{lauf?.abort();if(d.open)d.close()};
window.FWUI={L,url,auf(){const e=O&&motorN();mo=e&&L.some(x=>x[2]===e)?e:mo;sag('');zeig();d.showModal();d.scrollTop=0},zu(){if(!d.open)return false;zu();return true}};
$('fwz').onclick=zu;d.addEventListener('cancel',()=>lauf?.abort());
$('fwm').onclick=e=>{const b=e.target.closest('button');if(b){mo=b.dataset.m;sag('');zeig()}};
$('fwl').onclick=e=>{const b=e.target.closest('button');if(b)hole(+(b.dataset.o??b.dataset.v),b.dataset.v!=null)};
$('fwa').onclick=()=>FWUI.auf();$('fwn').onclick=()=>{$('fwn').closest('details').open=false;FWUI.auf()};
})();
