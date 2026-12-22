/* Update aus der App: neueste GitHub-Release prüfen, APK laden, Android-Installation öffnen (nur in der APK). */
(()=>{
const U=window.MS43UP,V=self.APP_VERSION,R=self.APP_REPO,KT='ms43v2_upt',$=id=>document.getElementById(id);
const num=v=>{const m=/^v([1-9]\d{0,8})$/.exec(String(v||''));return m?+m[1]:0};
const newer=(a,b)=>num(a)>num(b);
const cs=document.createElement('style');cs.textContent=`
#upb{position:fixed;left:12px;right:12px;bottom:calc(74px + env(safe-area-inset-bottom));max-width:560px;margin:auto;z-index:50;background:var(--p2);border:1px solid var(--a);border-radius:16px;padding:14px;box-shadow:0 12px 40px rgba(0,0,0,.6)}
#upb b{font-size:15px}#upb .row{margin-top:10px}#upb .bar{height:8px;border-radius:99px;background:var(--b);overflow:hidden;margin-top:10px}#upb .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--a),var(--a2));transition:width .15s}
#upb p{margin:6px 0 0;font-size:13px;color:var(--m);white-space:pre-line;max-height:30vh;overflow:auto}`;document.head.append(cs);
$('upv').textContent='Version '+V;
function box(h){let b=$('upb');if(!b){b=document.createElement('div');b.id='upb';b.setAttribute('role','status');document.body.append(b)}b.innerHTML=h;const x=b.querySelector('[data-x]');if(x)x.onclick=()=>b.remove();return b}
const say=(t,d='')=>{const b=box('<b></b><p></p><div class="row"><button data-x>OK</button></div>');b.querySelector('b').textContent=t;b.querySelector('p').textContent=d};
async function latest(){const r=await fetch(`https://api.github.com/repos/${R}/releases/latest`,{headers:{Accept:'application/vnd.github+json'},cache:'no-store'});
if(r.status===404)throw new Error('Es gibt noch keine veröffentlichte Version.');
if(r.status===403||r.status===429)throw new Error('GitHub begrenzt gerade die Anfragen. Bitte später nochmal versuchen.');
if(!r.ok)throw new Error('GitHub antwortet mit Status '+r.status);
const j=await r.json(),a=(j.assets||[]).find(a=>/\.apk$/i.test(a.name));if(!num(j.tag_name)||!a)throw new Error('In der neuesten Veröffentlichung fehlt die APK.');
return{v:j.tag_name,url:a.browser_download_url,size:a.size||0,notes:String(j.body||'').trim()}}
let last=null;
function offer(x){last=x;const b=box('<b></b><p></p><div class="row"><button class="pr" id="upg">⬇ Laden und installieren</button><button data-x>Später</button></div>');
b.querySelector('b').textContent=`Neue Version ${x.v} verfügbar`;b.querySelector('p').textContent=`Installiert: ${V}${x.size?` · Größe: ${(x.size/1048576).toFixed(1).replace('.',',')} MB`:''}${x.notes?'\n\n'+x.notes.slice(0,600):''}`;
$('upg').onclick=()=>start(x)}
function start(x){if(!U){location.href=x.url;return}const b=box('<b></b><div class="bar"><i></i></div><p>Verbinde …</p>');b.querySelector('b').textContent=`Lade ${x.v} …`;U.install(x.url,num(x.v))}
window.UPD={newer,ev(d){const b=$('upb');
if(d.s==='progress'&&b){const i=b.querySelector('.bar i'),p=b.querySelector('p');if(i&&d.t>0){i.style.width=Math.min(100,d.n/d.t*100)+'%';p.textContent=Math.floor(d.n/d.t*100)+' %'}}
else if(d.s==='perm'){const b=box('<b>Erlaubnis nötig</b><p>Android muss dieser App einmalig erlauben, Updates zu installieren. Den Schalter einschalten, zurückgehen und nochmal auf „Installieren“ tippen.</p><div class="row"><button class="pr" id="upg">Installieren</button><button data-x>Später</button></div>');$('upg').onclick=()=>last&&start(last)}
else if(d.s==='ready')say('Update geladen','Bitte die Installation im Android-Fenster bestätigen. Deine gespeicherten Dateien und Änderungen bleiben erhalten.');
else if(d.s==='error')say('Update nicht möglich',d.m)}};
async function run(manual){try{if(manual)box('<b>Suche nach Updates …</b>');const x=await latest();try{localStorage[KT]=Date.now()}catch(e){}
if(newer(x.v,V))offer(x);else if(manual)say('Alles aktuell',`Du hast die neueste Version (${V}).`)}
catch(e){if(manual)say('Update-Suche fehlgeschlagen',e instanceof TypeError?'Keine Internetverbindung?':e.message)}}
$('upc').onclick=()=>{$('upc').closest('details').open=false;run(true)};
/* beim Start höchstens einmal pro Stunde automatisch prüfen; offline passiert nichts */
if(U&&Date.now()-(+localStorage[KT]||0)>36e5)setTimeout(()=>run(false),1500);
})();
