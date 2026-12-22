/* Fünf Bereiche mit Leiste unten statt einer langen Seite. Läuft zuletzt, wenn alle Module eingefügt sind. */
(()=>{const $=i=>document.getElementById(i),main=document.querySelector('main');
const T=[['s','🏠','Start'],['k','📈','Kennfelder'],['p','🧩','Patches'],['f','🏁','Fahrt'],['d','🩺','Diagnose']],box={};
const wb=document.createElement('button');wb.id='wb';wb.hidden=true;main.prepend(wb);
for(const[t]of T){const d=box[t]=document.createElement('div');d.className='tp';d.id='tab-'+t;main.append(d)}
const sec=(t,...e)=>e.forEach(x=>x&&box[t].append(x)),up=i=>$(i).closest('section,details.cd');
sec('s',$('obc'),up('stc'),$('vsc'));sec('k',up('fav'),$('ed'),[...main.children].find(e=>e.matches('details.cd')));
sec('p',$('x4'));sec('f',$('x2'),$('x3'));sec('d',$('odc'));
const nav=document.createElement('nav');nav.id='nav';nav.setAttribute('aria-label','Bereiche');
nav.innerHTML='<div>'+T.map(([t,i,n])=>`<button data-t="${t}"><span aria-hidden="true">${i}</span>${n}</button>`).join('')+'</div>';
const to=document.createElement('div');to.id='to';to.setAttribute('role','status');document.body.append(nav,to);
const pos={};
/** Bereich wechseln; die Scrollposition jedes Bereichs bleibt erhalten */
window.goTab=(t,top)=>{if(window.TAB)pos[TAB]=scrollY;const ch=window.TAB!==t;window.TAB=t;for(const k in box)box[k].hidden=k!==t;
nav.querySelectorAll('button').forEach(b=>{const on=b.dataset.t===t;b.classList.toggle('on',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')});
if(ch)scrollTo(0,top?0:pos[t]||0);if(ch&&t==='f')dispatchEvent(new Event('resize'));warn()};
/* kritische Hinweise in jedem Bereich sichtbar halten */
function warn(){const c=$('stc').className,on=TAB!=='s'&&TAB!=='d'&&(c==='w'||c==='e');wb.hidden=!on;wb.className=c;if(on)wb.textContent=(c==='e'?'⛔ ':'⚠️ ')+$('sth').textContent+' – Details ansehen'}
const _w=window.warns;window.warns=function(){_w();warn()};
wb.onclick=()=>goTab('s',1);
nav.onclick=e=>{const b=e.target.closest('button');if(b)b.dataset.t===TAB?scrollTo({top:0,behavior:'smooth'}):goTab(b.dataset.t)};
/* Zurück-Taste (Android): erst Hinweis/Menü schließen, dann zum Start, dann App verlassen */
window.appBack=()=>{const m=document.querySelector('.mn[open]');if(m){m.open=false;return true}const u=$('upb');if(u&&u.querySelector('[data-x]')){u.remove();return true}if(TAB!=='s'){goTab('s');return true}return false};
document.addEventListener('click',e=>{const m=document.querySelector('.mn[open]');if(m&&!m.contains(e.target))m.open=false});
goTab('s')})();
