/* Fünf Bereiche mit Leiste unten. Motor hat zwei Seiten (k Kennfelder, p Patches), das Getriebe (g) ist ein eigener Bereich mit eigener Farbe. Läuft zuletzt, wenn alle Module eingefügt sind. */
(()=>{const $=i=>document.getElementById(i),main=document.querySelector('main');
const T=[['s','home','Start'],['m','motor','Motor'],['g','gang','Getriebe'],['f','gauge','Fahrt'],['d','pulse','Diagnose']],box={},SE=['s','k','p','g','f','d'],MO=t=>t==='k'||t==='p';let mo='k';
const wb=document.createElement('button');wb.id='wb';wb.hidden=true;main.prepend(wb);
const mb=document.createElement('div');mb.id='mb';mb.innerHTML=`<div class="sg wd" id="mbs"><button data-m="k">Kennfelder</button><button data-m="p">Patches</button></div><button class="pr" id="mbx">${I('save')}Motor-BIN speichern</button>`;main.append(mb);
for(const t of SE){const d=box[t]=document.createElement('div');d.className='tp';d.id='tab-'+t;main.append(d)}
const sec=(t,...e)=>e.forEach(x=>x&&box[t].append(x)),up=i=>$(i).closest('section,details.cd');
sec('s',$('obc'),up('stc'),$('gks'),document.querySelector('footer'));sec('k',up('fav'),$('cpc'),$('ed'),[...main.children].find(e=>e.matches('details.cd:not(#lic):not(#gtc)')));
sec('p',$('lic'),$('x4'));sec('g',$('gtc'));sec('f',$('nsm'),$('x2'),$('x3'));sec('d',$('odc'));
const nav=document.createElement('nav');nav.id='nav';nav.setAttribute('aria-label','Bereiche');
nav.innerHTML='<div>'+T.map(([t,i,n])=>`<button data-t="${t}">${I(i)}${n}</button>`).join('')+'</div>';
const to=document.createElement('div');to.id='to';to.setAttribute('role','status');document.body.append(nav,to);
const pos={};
/** Bereich wechseln; die Scrollposition jedes Bereichs bleibt erhalten */
window.goTab=(t,top)=>{if(t==='m')t=mo;if(MO(t))mo=t;if(window.TAB)pos[TAB]=scrollY;const ch=window.TAB!==t;window.TAB=t;for(const k in box)box[k].hidden=k!==t;
nav.querySelectorAll('button').forEach(b=>{const on=b.dataset.t===(MO(t)?'m':t);b.classList.toggle('on',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')});
if(t==='g'&&document.body.dataset.t==='m')$('to').classList.remove('on');document.body.dataset.t=MO(t)?'m':t;mb.hidden=!MO(t);mb.querySelectorAll('[data-m]').forEach(b=>{const on=b.dataset.m===t;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});titel();hbt();if(t==='p')window.patchShow?.();if(t==='g')window.GTZEIG?.();if(ch)scrollTo(0,top?0:pos[t]||0);if(ch&&(t==='f'||t==='k'))dispatchEvent(new Event('resize'));warn()};
/* Kopfzeile nennt immer das Steuergerät, das gerade bearbeitet wird */
function titel(){const t=window.TAB,h=$('ht'),m=MO(t),g=t==='g',G=g&&window.GTBIN?.();h.innerHTML=m||g?`${I(m?'motor':'gang')}<span>${m?'Motor':'Getriebe'}<small></small></span>`:'';if(m||g)h.querySelector('small').textContent=m?(O?[geraet(bsw()),bsw()].filter(Boolean).join(' · ')||'unbekannte Software':'keine BIN geladen'):G?G.L.n+' · 5HP19':'keine BIN geladen';else h.textContent=t==='s'?'MS43 Tuner':T.find(x=>x[0]===t)[2];
$('mbx').hidden=!O||!W||!!xlauf||!W.some((v,i)=>v!==O[i])}
window.GTTITEL=titel;const _u=window.ui,_k=window.kopf;window.ui=()=>{_u();titel()};window.kopf=()=>{_k();titel()};
/* Rückgängig gilt immer nur für das Steuergerät, das gerade offen ist */
const _h=window.hbt;window.hbt=()=>{const g=window.TAB==='g';if(g){const[a,b]=window.GTSCHRITT();$('un').disabled=!a;$('re').disabled=!b}else _h()};
for(const[i,r]of[['un',0],['re',1]]){const f=$(i).onclick;$(i).onclick=()=>window.TAB==='g'?GTSCHRITT(r):f()}
$('mbs').onclick=e=>{const b=e.target.closest('button');if(b)goTab(b.dataset.m)};$('mbx').onclick=()=>$('ex').click();
/* kritische Hinweise in jedem Bereich sichtbar halten */
function warn(){const c=$('stc').className,on=TAB!=='s'&&TAB!=='d'&&TAB!=='g'&&(c==='w'||c==='e');wb.hidden=!on;wb.className=c;if(on){wb.innerHTML=I(c==='e'?'stop':'alert')+'<span></span>';wb.lastChild.textContent=$('sth').textContent}}
const _w=window.warns;window.warns=function(){_w();warn()};
wb.onclick=()=>goTab('s',1);
nav.onclick=e=>{const b=e.target.closest('button');if(b)b.dataset.t===(MO(TAB)?'m':TAB)?scrollTo({top:0,behavior:'smooth'}):goTab(b.dataset.t)};
/* Zurück-Taste (Android): erst Hinweis/Menü schließen, dann zum Start, dann App verlassen */
window.appBack=()=>{if(window.FWUI?.zu())return true;const m=document.querySelector('.mn[open]');if(m){m.open=false;return true}const u=$('upb');if(u&&u.querySelector('[data-x]')){u.remove();return true}if(TAB!=='s'){goTab('s');return true}return false};
document.addEventListener('click',e=>{const m=document.querySelector('.mn[open]');if(m&&!m.contains(e.target))m.open=false});
/* Menü: im Motor nur Motor-Einträge, im Getriebe nur Getriebe-Einträge, sonst beide mit Überschrift */
const mn=document.querySelector('.mn'),zu=()=>mn.open=false;
mn.querySelector('summary').addEventListener('click',()=>{const G=window.GTBIN?.();$('ra').disabled=!O||!W.some((v,i)=>v!==O[i]);$('gml').textContent=G?'Andere Getriebe-BIN laden':'Getriebe-BIN laden';$('gmr0').hidden=$('gmz').hidden=!G;$('gmr0').disabled=!G||!G.neu});
mn.addEventListener('click',e=>{if(e.target.closest('.mg button'))zu()});mn.addEventListener('change',zu);
$('gmf').onchange=async e=>{const f=e.target.files[0];if(f)await GTRAUF(f,TAB==='s');e.target.value=''};$('gmr0').onclick=()=>$('gor').click();$('gmz').onclick=()=>$('gzu').click();
goTab('s')})();
