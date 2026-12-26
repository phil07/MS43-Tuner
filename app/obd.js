/* MS43 Sim: OBD-Diagnose über ELM327-Dongle (Bluetooth, Bluetooth LE, WLAN). Verbindung nur in der Android-App. */
(()=>{
let A=window.MS43OBD,demo=null;const D=window.MS43DTC,$=id=>document.getElementById(id),KK='ms43v2_obd';
const cs=document.createElement('style');cs.textContent=`
#odc .sg{margin:0 0 14px}#odc .row+.hint,#odc .hint+.row{margin-top:12px!important}#oin{margin:18px 0!important}#oin b{font-size:15px}
.odl{display:flex;flex-direction:column;gap:6px;margin:8px 0}.odl button{justify-content:space-between;width:100%;text-align:left}
.odl button small{color:var(--m)}.odl button.on{border-color:var(--a)}
.ost{display:flex;align-items:center;gap:10px;margin:10px 0;font-size:14px}.ost i{width:9px;height:9px;border-radius:50%;background:var(--m);flex:none}
.ost.ok i{background:var(--ok)}.ost.cn i{background:var(--wa);animation:op 1s infinite}.ost.er i{background:var(--er)}
@keyframes op{50%{opacity:.3}}
.dtc{background:var(--p);border:1px solid var(--b);border-left:3px solid var(--wa);border-radius:10px;padding:14px;margin:8px 0}
.dtc.e{border-left-color:var(--er)}.dtc.g{border-left-color:var(--m)}
.dtc .dh{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.dtc .dh b{font-size:17px;font-weight:600}
.dtc .dt{font-weight:600;margin-top:6px}.dtc .du{color:var(--m);font-size:13px;margin-top:6px;line-height:1.45}
.dtc .dm{color:var(--m);font:11px var(--mo);margin-top:8px;overflow-wrap:anywhere}
.tg{font-size:11px;padding:3px 8px;border-radius:6px;display:inline-flex;align-items:center;gap:5px;background:rgba(255,255,255,.05);color:var(--m)}
.tg.e{background:rgba(229,128,128,.12);color:var(--er)}.tg.w{background:rgba(222,176,106,.11);color:var(--wa)}.tg.g{background:rgba(121,194,160,.1);color:var(--ok)}
.okb{background:var(--p);border:1px solid var(--b);border-left:3px solid var(--ok);border-radius:10px;padding:14px;margin:8px 0}
#olg{background:var(--p);border:1px solid var(--b);border-radius:10px;padding:8px;font:11px var(--mo);max-height:260px;overflow:auto;white-space:pre-wrap;word-break:break-all;color:var(--m)}
.tg .i{width:13px;height:13px;stroke-width:2.2}.rdy{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}`;
document.head.append(cs);
const sec=document.createElement('section');sec.className='cd';sec.id='odc';
const first=document.querySelector('main>section');first?first.after(sec):document.querySelector('main').prepend(sec);
const lk=`<details style="margin-top:14px"><summary class="hint">Fehlercode nachschlagen</summary><div class="row" style="margin-top:8px"><input type="text" id="oq" placeholder="z. B. P0171" style="flex:1"></div><div id="oqr"></div></details>`;
if(!A){sec.innerHTML=`<h2>Fehlercodes <small>Fehlerspeicher lesen und löschen</small></h2><div class="hint">Die Verbindung zum OBD-Dongle geht nur in der Android-App (APK). Hier kannst du Codes nachschlagen.</div>${lk}`;}
else sec.innerHTML=`<h2>Verbindung <small>OBD-Dongle oder BMW-Diagnose</small></h2>
<div class="sg wd" id="og"><button data-g="elm">OBD-Dongle</button><button data-g="usb">K+DCAN</button><button data-g="dobd">Deep OBD</button></div>
<div class="sg" id="ot"><button data-t="bt">Bluetooth</button><button data-t="ble">Bluetooth LE</button><button data-t="wifi">WLAN</button></div>
<div id="op"></div>
<div class="ost" id="ost"><i></i><span>Nicht verbunden</span></div>
<div class="row"><button class="pr" id="oc">Verbinden</button><button id="ox" style="display:none">Trennen</button><button id="odm">Ohne Auto ausprobieren</button></div>
<div id="odz" style="display:none;margin-top:10px"><div class="hint" style="margin-bottom:8px"><b>Demo mit ausgedachten Werten.</b> Probiere alles aus, es kann nichts passieren und nichts wird gespeichert. Der Motor läuft auf Knopfdruck:</div><div class="sg wd" id="odt"><button data-m="aus" class="on">Zündung an</button><button data-m="leer">Leerlauf</button><button data-m="fahrt">Fahrt</button></div></div>
<div class="st4" id="oin" style="margin-top:10px;display:none"></div>
<div id="omain" style="display:none">
<h3 id="oh3">Fehlerspeicher DME</h3>
<div class="row"><button class="pr" id="oro">Fehler lesen</button><button id="ocl">${I('trash')}Fehler löschen</button></div>
<div class="hint" id="ohi" style="margin-top:6px"></div>
<div id="ofl"></div>
<div id="obi" style="display:none"><h3>BIN auslesen</h3><div class="row"><button id="obl">Kennfelder auslesen</button></div><div class="hint" style="margin-top:6px">Sichert die Kennfelder aus dem Steuergerät. Es wird nur gelesen, nichts geschrieben. Zündung an, Motor aus, Bildschirm anlassen. Dauer: mit Kabel meist unter 1 Minute (MS42 etwa 2), über Bluetooth einige Minuten.</div><div id="obr"></div></div>
<div id="olh"><h3>Live-Daten</h3>
<div class="row"><button id="olv">Start</button><button id="olr" disabled>Aufzeichnen</button><button id="olc" disabled>Cockpit</button></div></div>
<div class="st4" id="olt" style="margin-top:10px"></div>
<div id="omb" style="display:none"></div>
<div id="ogb" style="display:none"></div>
<div id="odb" style="display:none"></div>
</div>
${lk}
<details id="egh" style="margin-top:10px;display:none"><summary class="hint">Getriebe: frühere Auslesungen</summary><div class="odl" id="egi"></div><div id="egj"></div><button id="egc" style="margin-top:10px">${I('trash')}Liste löschen</button></details>
<details style="margin-top:10px"><summary class="hint">Protokoll (für Fehlersuche)</summary>
<div class="row" style="margin-top:8px"><input type="text" id="otc" placeholder="Befehl, z. B. ATRV" style="flex:1"><button id="ots">Senden</button><button id="olgs">Log speichern</button></div>
<div id="olg" style="margin-top:8px"></div></details>`;
// ---- Nachschlagen
function card(c,extra='',cls='',tags=''){const i=D.info(c);
return`<div class="dtc ${cls}"><div class="dh"><b>${i.c}</b>${tags}${i.ms43?'':'<span class="tg">nicht in MS43-Tabelle</span>'}</div><div class="dt">${i.t}</div><div class="du">${i.u}</div><div class="dm">${i.g}${extra?' · '+extra:''}</div></div>`}
$('oq').oninput=e=>{const v=e.target.value.trim();$('oqr').innerHTML=/^[PCBU]?[0-9A-F]{4}$/i.test(v)?card(v):''};
if(!A)return;
// ---- Zustand
let S={t:'bt',a:'',n:'',h:'192.168.0.10',p:35000};try{Object.assign(S,JSON.parse(localStorage.getItem(KK)||'{}'))}catch(e){}
const save=()=>{if(demo)return;try{localStorage.setItem(KK,JSON.stringify(S))}catch(e){}};
let N=0,P={},mode='',proto='',busy=Promise.resolve(),LOG=[],live=false,rec=null,baud=9600,CL=null,lastCsv='',SUP=null,scanL=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let leise=false;const lg=s=>{if(leise)return;LOG.push(new Date().toLocaleTimeString()+' '+s);if(LOG.length>600)LOG.shift();const e=$('olg');if(e&&e.closest('details').open){e.textContent=LOG.slice(-150).join('\n');e.scrollTop=1e9}};
document.querySelector('#olg').closest('details').ontoggle=()=>lg('—');
const run=f=>{const p=busy.then(f);busy=p.catch(()=>{});return p};
const HE='Zündung an (Stellung 2), Motor aus. Gelesen wird der genormte OBD-Fehlerspeicher der Motorsteuerung: Codes, Kontrollleuchte, AU-Bereitschaft. Der BMW-eigene Speicher aus INPA nutzt das DS2-Protokoll. Das können ELM327-Dongles nicht, dafür gibt es oben „K+DCAN“ (Kabel) und „Deep OBD“ (Bluetooth).',HB='Zündung an (Stellung 2). Gelesen wird der BMW-eigene Fehlerspeicher der Motorsteuerung über DS2, wie bei INPA: mit Häufigkeit und Angabe, ob der Fehler gerade anliegt. Die Bedeutung steht dabei.';
/* DS2 = K+DCAN-Kabel oder Deep-OBD-Stecker */
const isB=()=>S.t==='usb'||S.t==='dobd',adr=()=>S.t==='dobd'?S.a2||'':S.a,nam=()=>S.t==='wifi'?S.h:S.t==='usb'?'K+DCAN-Kabel':S.t==='dobd'?S.n2||S.a2:S.n||S.a;
/** eine DS2-Anfrage; bis zu 3 Versuche. Liefert die Bytes nach dem Status (A0 = angenommen) */
async function dq(pay,to,ad=0x12,mal=3){let e0;for(let t=0;t<mal;t++){try{const x=(await new Promise((res,rej)=>{const i=++N;P[i]={res,rej};lg('> DS2 '+(ad===0x12?'':'['+ad.toString(16)+'] ')+pay);ad===0x12?A.ds2(i,pay,baud,to||(S.t==='usb'?600:1500)):A.ds2a(i,ad,pay,baud,to||(S.t==='usb'?1000:2000))}))[0]||'',b=by(x);
 if(ad===0x12)dmeT=Date.now();if(b[2]===0xA0)return b.slice(3,-1);if(b[2]===0xA1){e0=new Error('Steuergerät beschäftigt');await sleep(150);continue}const e=new Error('vom Steuergerät abgelehnt ('+(b[2]||0).toString(16).toUpperCase()+')');e.no=1;throw e}
 catch(e){if(e.no||!A.isOpen())throw e;e0=e;await sleep(40)}}throw e0}
/* Getriebe (Adresse 32) antwortet nur mit 9600 Baud und braucht nach einer Antwort der Motorsteuerung eine Pause */
let dmeT=0;const gq=async(p,einmal)=>{const w=160-(Date.now()-dmeT);if(w>0)await sleep(w);if(baud!==9600)throw new Error('Leitung noch belegt');return dq(p,einmal?3000:0,0x32,einmal?1:3)};
function raw(c,to=3000){lg('> '+c);return new Promise((res,rej)=>{const i=++N;P[i]={res,rej};A.cmd(i,c,to)})}
const lines=t=>t.split(/[\r\n]+/).map(s=>s.trim()).filter(s=>s&&!/^SEARCHING/i.test(s));
const hx=L=>L.map(l=>l.replace(/^[0-9A-F]{1,2}:\s*/i,'').replace(/\s/g,'')).filter(h=>/^[0-9A-F]+$/i.test(h)&&!/^[0-9A-F]{3}$/i.test(h)).map(h=>h.toUpperCase());
const bad=L=>L.some(l=>/NO DATA|UNABLE|ERROR|STOPPED|^\?$|BUFFER FULL|BUS BUSY|FB ERROR|DATA ERROR|<RX/i.test(l));
const by=h=>{const r=[];for(let i=0;i+1<h.length;i+=2)r.push(parseInt(h.substr(i,2),16));return r};
window.OBD={ev(t,d){
 if(t==='res'){const p=P[d.id];delete P[d.id];lg('< '+(d.t||'').replace(/\r/g,' ⏎ ').trim()+(d.e?'  ['+d.e+']':''));if(p)d.e?p.rej(new Error(d.e)):p.res(lines(d.t||''))}
 else if(t==='state')state(d);
 else if(t==='scan'){if(!scanL.some(x=>x.a===d.a)){scanL.push(d);scanL.sort((a,b)=>sc(b)-sc(a));panel()}}
 else if(t==='scanend'){scanning=false;if(d.err)msg('er',d.err);panel()}
 else if(t==='perm'){panel()}}};
const OBDN=/obd|elm|v-?link|vgate|icar|konnwei|veepeak|carista|vlinker|obdlink|scan|ios-vlink|android-vlink/i;
const sc=d=>(OBDN.test(d.n)?100:0)+(d.r||-100)/10;
function msg(c,t){const e=$('ost');e.className='ost '+(c||'');e.querySelector('span').textContent=t}
// ---- Verbindungs-Panel
let scanning=false;
function panel(){[...$('ot').children].forEach(b=>b.classList.toggle('on',b.dataset.t===S.t));const p=$('op');
 [...$('og').children].forEach(b=>b.classList.toggle('on',b.dataset.g===(isB()?S.t:'elm')));$('ot').style.display=isB()?'none':'';
 if(S.t==='usb'){const u=A.usbName?A.usbName():'';p.innerHTML=`<div class="hint">K+DCAN-Kabel mit OTG-Adapter (USB-C-Stecker auf USB-A-Buchse) anschließen und in die Dose im Innenraum stecken, Zündung an. Hat das Kabel einen Schalter, müssen Pin 7 und 8 verbunden sein.</div><div style="margin:12px 0">${!u?'Kein Kabel angesteckt.':u[0]==='?'?'Unbekannter USB-Chip ('+esc(u.slice(1))+'). Unterstützt werden FTDI und CH340.':esc(u)+' gefunden.'}</div><button id="orf">Nochmal prüfen</button>`;$('orf').onclick=panel;return}
 if(S.t==='wifi'){p.innerHTML=`<div class="hint">1. Dongle einstecken, Zündung an. 2. Android-WLAN mit dem Dongle verbinden (heißt z. B. „WiFi_OBDII“ oder „V-LINK“). Meldet Android „kein Internet“, dann „Verbunden bleiben“ wählen. 3. Hier verbinden.</div>
<div class="row" style="margin-top:8px"><input type="text" id="oh" value="${esc(S.h)}" style="flex:2" inputmode="decimal"><input type="number" id="opt" value="${S.p}" style="flex:1;width:90px"></div>
<div class="row" style="margin-top:6px"><button class="pre" data-h="192.168.0.10" data-p="35000">192.168.0.10 : 35000</button><button class="pre" data-h="192.168.4.1" data-p="35000">192.168.4.1 : 35000</button></div>`;
  p.querySelectorAll('.pre').forEach(b=>b.onclick=()=>{S.h=b.dataset.h;S.p=+b.dataset.p;save();panel()});
  $('oh').onchange=e=>{S.h=e.target.value.trim();save()};$('opt').onchange=e=>{S.p=+e.target.value||35000;save()};return}
 if(!A.perm()){p.innerHTML=`<div class="hint">Die App braucht die Erlaubnis für „Geräte in der Nähe“ (Bluetooth).</div><button class="pr" id="opm" style="margin-top:8px">Erlaubnis geben</button>`;$('opm').onclick=()=>A.askPerm();return}
 if(!A.btOn()){p.innerHTML=`<div class="hint">Bluetooth ist ausgeschaltet. Bitte in den Android-Einstellungen einschalten.</div><button id="orf" style="margin-top:8px">Nochmal prüfen</button>`;$('orf').onclick=panel;return}
 if(S.t==='bt'||S.t==='dobd'){let L=[];try{L=JSON.parse(A.paired())}catch(e){}
  if(L.err)L=[];L=L.filter(d=>d.t!==2).sort((a,b)=>sc(b)-sc(a));
  p.innerHTML=`<div class="hint">${S.t==='dobd'?'Nur für Bluetooth-Stecker mit Deep-OBD-Firmware und verbundenen Pins 7 und 8. Ein normaler ELM327 geht hier nicht. ':''}Den ${S.t==='dobd'?'Stecker':'Dongle'} zuerst in den Android-Bluetooth-Einstellungen koppeln (PIN meist 1234${S.t==='dobd'?'':' oder 0000'}). Danach erscheint er hier.</div>
<div class="odl">${L.map(d=>`<button data-a="${d.a}" data-n="${esc(d.n)}" class="${d.a===adr()?'on':''}"><span>${esc(d.n)}</span><small>${d.a}</small></button>`).join('')||'<div class="hint">Keine gekoppelten Geräte gefunden.</div>'}</div><button id="orf">Liste aktualisieren</button>`}
 else{p.innerHTML=`<div class="hint">Für Dongles mit Bluetooth LE (z. B. Vgate iCar Pro BLE, vLinker, OBDLink CX). Nicht koppeln, einfach hier suchen.</div>
<div class="odl">${scanL.map(d=>`<button data-a="${d.a}" data-n="${esc(d.n)}" class="${d.a===S.a?'on':''}"><span>${esc(d.n)}</span><small>${d.r} dBm</small></button>`).join('')}</div>
<button id="orf" ${scanning?'disabled':''}>${scanning?'Suche läuft …':'Suchen'}</button>`}
 p.querySelectorAll('.odl button').forEach(b=>b.onclick=()=>{if(S.t==='dobd'){S.a2=b.dataset.a;S.n2=b.dataset.n}else{S.a=b.dataset.a;S.n=b.dataset.n}save();panel()});
 $('orf').onclick=()=>{if(S.t==='ble'){scanL=[];scanning=true;A.scan()}panel()};
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const wechsel=t=>{if(t===S.t)return;if($('oc').style.display==='none')$('ox').onclick();S.t=t;if(!isB())S.te=t;save();panel()};
$('ot').onclick=e=>{const b=e.target.closest('button');if(b)wechsel(b.dataset.t)};
$('og').onclick=e=>{const b=e.target.closest('button');if(b)wechsel(b.dataset.g==='elm'?S.te||'bt':b.dataset.g)};
// ---- Verbinden
/* Demo: Schnittstelle vorübergehend austauschen, danach alles zurück. Gespeicherte Einstellungen bleiben unberührt. */
$('odm').onclick=()=>{if(demo)return;demo={A,t:S.t};A=window.DEMO((t,d)=>{if(demo)OBD.ev(t,d)});window.DEMOAN=true;S.t='usb';mode='';baud=9600;CL=null;$('odm').style.display='none';$('odz').style.display='';$('op').style.display=$('og').style.display=$('ot').style.display='none';[...$('odt').children].forEach(b=>b.classList.toggle('on',b.dataset.m==='aus'));state({s:'connecting'});A.connect()};
$('odt').onclick=e=>{const b=e.target.closest('button');if(!b||!demo)return;A.zustand(b.dataset.m);[...$('odt').children].forEach(x=>x.classList.toggle('on',x===b))};
function demoAus(){if(!demo)return;A=demo.A;S.t=demo.t;demo=null;window.DEMOAN=false;SM.neu();$('odm').style.display='';$('odz').style.display='none';$('op').style.display=$('og').style.display='';panel()}
$('oc').onclick=()=>{if(S.t==='usb'){mode='';baud=9600;CL=null;A.connect('usb','',0);return}
 if(S.t!=='wifi'&&!adr()){msg('er','Bitte erst ein Gerät auswählen');return}
 if(S.t!=='wifi'&&!A.perm()){A.askPerm();return}
 mode='';proto='';SUP=null;baud=9600;CL=null;A.connect(S.t,S.t==='wifi'?S.h:adr(),S.t==='wifi'?S.p:0)};
$('ox').onclick=async()=>{if(baud!==9600){await run(stopLive).catch(()=>{})}else stopLive();A.close();state({s:'closed',m:''});demoAus()};
function state(d){const on=d.s==='open';$('odm').style.display=d.s==='closed'&&!demo?'':'none';$('ox').style.display=d.s==='closed'?'none':'';$('oc').style.display=d.s==='closed'?'':'none';
 if(d.s==='connecting')msg('cn','Verbinde mit '+nam()+' …');
 if(d.s==='closed'){msg(d.m?'er':'',d.m?'Getrennt: '+d.m:'Nicht verbunden');$('omain').style.display='none';stopLive();for(const k in P){P[k].rej(new Error('getrennt'));delete P[k]}}
 if(on){const B=isB();run(B?initB:initElm).then(()=>{$('omain').style.display='';$('odb').style.display=B?'':'none';$('omb').style.display=B?'':'none';$('omb').querySelectorAll('[data-43],#omr').forEach(e=>{e.style.display=B&&sw42?'none':''});MC.neu();MO.neu();SM.neu();$('obi').style.display=B&&!demo?'':'none';$('ekk').style.display=demo?'none':'';$('ogb').style.display=B?'':'none';G.neu();$('obr').innerHTML='';$('ohi').textContent=B?HB:HE;$('oh3').textContent=B?'BMW-Fehlerspeicher DME':'Fehlerspeicher DME';$('ofl').innerHTML=$('olt').innerHTML=''})
 .catch(e=>msg('er',B?'Die Motorsteuerung antwortet nicht. Zündung an? Pin 7 und 8 verbunden? ('+e.message+')':'Dongle antwortet nicht richtig: '+e.message))}}
async function setup(){for(const c of['ATE0','ATL0','ATS0','ATH0','ATAT1'])await raw(c,2000)}
async function initElm(){msg('cn','Dongle wird eingerichtet …');
 await raw('ATZ',4000).catch(()=>{});await sleep(400);await raw('ATE0',2000).catch(()=>{});await setup();
 const v=(await raw('ATI',2000)).join(' ');const u=(await raw('ATRV',2000).catch(()=>['?'])).join(' ');
 if(!/ELM|OBD|STN|v\d/i.test(v))throw new Error('kein ELM327 erkannt ('+v+')');
 info([['Adapter',v.replace(/^ATI\s*/,'').slice(0,22)],['Bordspannung',u.replace(/[^\d.,V]/g,'')||'?'],['Modus','–']]);
 msg('ok','Verbunden mit '+nam())}
/* BMW-Anschluss: Steuergerät nach der Kennung fragen. Steht die DME noch auf der schnellen Übertragung (Abbruch beim Loggen), zurückstellen. */
async function initB(){msg('cn','Frage die Motorsteuerung …');let id;baud=9600;
 try{id=await dq('00')}catch(e){if(S.t==='usb'){baud=125000;try{id=await dq('00');await dq(DS2.SLOW)}finally{baud=9600}}else{A.useLline(true);id=await dq('00')}}
 const t=String.fromCharCode(...id).replace(/[^\x20-\x7e]/g,'').trim();mode='ds2';CL=DS2.LV;
 msg('cn','Erkenne Steuergeräte …');const E=await erkenne();
 info([['Motorsteuerung',E.m||'nicht erkannt'],['Getriebe',E.g||'keine Antwort'],['DME-Teilenummer',t.slice(0,7)||'?'],['Anschluss',demo?'Demo':S.t==='usb'?'Kabel':'Bluetooth']]);msg('ok',demo?'Demo läuft':'Verbunden mit der Motorsteuerung')}
/* Nur lesen: Software-Kennung der Motorsteuerung (MS42 04:8042, MS43 07:0042) und Speicher-Kennungen des Getriebes. Scheitert etwas, bleibt die Verbindung trotzdem bestehen. */
let sw42='';
async function erkenne(){const E={m:'',g:''};sw42='';
 try{const s=await M42.id(dq);if(s){sw42=s;E.m='MS42 · '+s}else{const k=String.fromCharCode(...await dq('060007004206'));if(/^43[0-9A-Z]{4}$/.test(k))E.m='MS43 · '+k}}catch(e){lg('# Motorsteuerung nicht erkannt: '+e.message)}
 try{const w=160-(Date.now()-dmeT);if(w>0)await sleep(w);await dq('00',0,0x32,1);const p=await EGS.profil(gq);E.g=p?p.id:'vermutlich GS20'}catch(e){lg('# Getriebe: '+e.message)}
 return E}
function info(a){const e=$('oin');e.style.display='';e.innerHTML=a.map(x=>`<div><small>${x[0]}</small><b style="font-size:14px">${esc(x[1])}</b></div>`).join('')}
function setMode(t){const b=$('oin').children[2];if(b)b.querySelector('b').textContent=t}
// ---- Protokolle
async function mObd(){if(mode==='obd')return;msg('cn','Suche OBD-Protokoll (bis 20 s) …');mode='';
 await raw('ATD',2000);await setup();await raw('ATSP0',2000);
 const r=await raw('0100',20000);if(bad(r)||!hx(r).some(h=>h.includes('4100')))throw new Error('keine Antwort vom Auto – Zündung an? ('+r.join(' ')+')');
 const h=hx(r).find(h=>h.includes('4100'));SUP=new Set();sup(h.slice(h.indexOf('4100')+4),0);
 proto=(await raw('ATDPN',2000)).join('').replace(/^A/,'');mode='obd';
 const PN={1:'SAE J1850 PWM',2:'SAE J1850 VPW',3:'ISO 9141-2',4:'ISO 14230 (5 Baud)',5:'ISO 14230 (schnell)',6:'CAN 11/500',7:'CAN 29/500',8:'CAN 11/250',9:'CAN 29/250'};
 setMode('OBD · '+(PN[proto]||proto));
 if(SUP.has(0x20)){const r2=await raw('0120',4000).catch(()=>[]);const h2=hx(r2).find(h=>h.includes('4120'));if(h2)sup(h2.slice(h2.indexOf('4120')+4),0x20)}
 if(!SUP.has(0x0C))X1='';else{const t=await raw('010C1',2500).catch(()=>[]);X1=hx(t).some(h=>h.includes('410C'))?'1':''}
 msg('ok','Verbunden · OBD')}
function sup(h,base){for(let i=0;i<32;i++)if(parseInt(h.substr(i>>2,1),16)>>(3-(i&3))&1)SUP.add(base+i+1)}
// ---- Fehler lesen
function bericht(L,ex){lastRep=['MS43 Tuner · Diagnosebericht'+(demo?' · DEMO, ausgedachte Werte':''),new Date().toLocaleString('de-DE'),'',...L,'',ex||''].join('\n');return'<button id="orp" style="margin-top:10px">'+I('save')+'Bericht speichern</button>'}
let lastRep='';const repBtn=()=>{if($('orp'))$('orp').onclick=()=>window.sv?.(new Blob([lastRep],{type:'text/plain'}),'ms43_diagnose_'+new Date().toISOString().slice(0,10)+'.txt')};
/* BMW-Fehlerspeicher */
/* MS42 hat einen anderen Speicheraufbau; die Kennung entscheidet, welcher Weg gilt */
const fehlerDme=async()=>await M42.id(dq)?M42.faults(dq):DS2.faults(dq);
async function readB(){await stopLive();const F=await fehlerDme();if(!F.length){$('ofl').innerHTML='<div class="okb">Der BMW-Fehlerspeicher der Motorsteuerung ist leer.</div>';return}
 const T=[];$('ofl').innerHTML=`<div class="hint" style="margin-top:10px">${F.length} ${F.length===1?'Fehler':'Fehler'} im Speicher, ältester zuerst</div>`+F.map(f=>{const i=f.pc?D.info(f.pc):{t:f.name||'Fehlerpfad '+f.p,u:f.u||'Dieser Fehler hat keinen P-Code und ist nur über die BMW-Diagnose sichtbar.'},z=f.da?'liegt gerade an':f.spor?'sporadisch, gerade nicht da':'gespeichert, gerade nicht da';
  T.push((f.pc||'ohne P-Code')+' / BMW '+f.bmw+' (0x'+f.bmw.toString(16).toUpperCase().padStart(2,'0')+'): '+i.t+'\n   Art: '+(f.art||'ohne Angabe')+' · '+z+' · Häufigkeit '+f.n+'\n   Mögliche Ursachen: '+i.u);
  return`<div class="dtc ${f.da?'e':'g'}"><div class="dh"><b>${f.pc||'BMW '+f.bmw}</b><span class="tg ${f.da?'e':'w'}">${z}</span></div><div class="dt">${i.t}</div><div class="du">${i.u}</div><div class="dm">BMW-Code ${f.bmw} (0x${f.bmw.toString(16).toUpperCase().padStart(2,'0')})${f.art?' · '+f.art:''} · Häufigkeit ${f.n}</div></div>`}).join('')+bericht(T);repBtn()}
$('oro').onclick=()=>isB()?op(readB):op(async()=>{await stopLive();await mObd();
 const q1=async()=>hx(await raw('0101',5000).catch(()=>[])).find(h=>h.includes('4101'));let st=await q1(),cnt=0;
 /* Zündung war aus oder Verbindung neu: einmal neu aufbauen. Ohne Antwort niemals „keine Fehler“ melden. */
 if(!st){mode='';await mObd();st=await q1()}if(!st)throw new Error('keine Antwort vom Auto. Der Fehlerspeicher wurde nicht gelesen.');let head='';
 if(st){const b=by(st.slice(st.indexOf('4101')+4));const mil=b[0]>>7,n=b[0]&127;cnt=n;
  head=`<div class="${mil?'dtc e':'okb'}" style="${mil?'':'margin-top:8px'}">${mil?'<b>Motorkontrollleuchte AN</b>':'Motorkontrollleuchte aus'} · ${n===1?'1 abgasrelevanter Fehler':n+' abgasrelevante Fehler'} gemeldet${rdy(b)}</div>`}
 const L3=pd(await raw('03',8000),'43'),L7=pd(await raw('07',8000).catch(()=>[]),'47');
 let ff='';const f=hx(await raw('020200',5000).catch(()=>[])).find(h=>h.includes('420200'));
 if(f){const c=f.slice(f.indexOf('420200')+6,f.indexOf('420200')+10);if(c&&c!=='0000'){const V=[];
  for(const[p,n,fn]of FF){const r=hx(await raw('02'+p+'00',4000).catch(()=>[])).find(h=>h.includes('42'+p+'00'));if(r){const b=by(r.slice(r.indexOf('42'+p+'00')+6));if(b.length)V.push(n+': '+fn(b))}}
  ff=`<div class="dtc g"><div class="dt">Umweltbedingungen beim Speichern von ${D.code(parseInt(c,16))}</div><div class="du">${V.join(' · ')||'keine Daten'}</div></div>`}}
 const zl=(c,z)=>{const i=D.info(c);return i.c+' ('+z+'): '+i.t+'\n   Mögliche Ursachen: '+i.u},ftx=ff?new DOMParser().parseFromString(ff.replace('</div><div',': </div><div'),'text/html').body.textContent:'';
 const BB=bericht([...L3.map(c=>zl(c,'gespeichert')),...L7.filter(c=>!L3.includes(c)).map(c=>zl(c,'ausstehend'))],ftx);
 $('ofl').innerHTML=head+(L3.length?L3.map(c=>card(c,'gespeichert (Modus 03)','e','<span class="tg e">gespeichert</span>')).join(''):cnt?`<div class="dtc e"><div class="dt">${cnt} Fehler gemeldet, aber nicht übertragen</div><div class="du">Bitte nochmal auf „Fehler lesen“ tippen.</div></div>`:'<div class="okb">Keine gespeicherten OBD-Fehler.</div>')+
  L7.filter(c=>!L3.includes(c)).map(c=>card(c,'noch nicht bestätigt (Modus 07)','','<span class="tg w">ausstehend</span>')).join('')+ff+(L3.length||L7.length?BB:'');repBtn()});
const FF=[['04','Last',b=>Math.round(b[0]*100/255)+' %'],['05','Kühlmittel',b=>b[0]-40+' °C'],['0C','Drehzahl',b=>Math.round((b[0]*256+b[1])/4)+' U/min'],['0D','Tempo',b=>b[0]+' km/h'],['06','Kurzz.-Trim B1',b=>((b[0]-128)*100/128).toFixed(1)+' %'],['07','Langz.-Trim B1',b=>((b[0]-128)*100/128).toFixed(1)+' %'],['08','Kurzz.-Trim B2',b=>((b[0]-128)*100/128).toFixed(1)+' %'],['09','Langz.-Trim B2',b=>((b[0]-128)*100/128).toFixed(1)+' %']];
function rdy(b){if(b.length<4)return'';const M=[[0,'Katalysator'],[2,'Tankentlüftung'],[3,'Sekundärluft'],[5,'Lambdasonden'],[6,'Sondenheizung']];
 const t=M.filter(m=>b[2]>>m[0]&1).map(m=>`<span class="tg ${b[3]>>m[0]&1?'w':'g'}">${I(b[3]>>m[0]&1?'clock':'check')}${m[1]}</span>`).join('');
 const t2=[[0,'Aussetzer'],[1,'Kraftstoffsystem'],[2,'Bauteile']].filter(m=>b[1]>>m[0]&1).map(m=>`<span class="tg ${b[1]>>(m[0]+4)&1?'w':'g'}">${I(b[1]>>(m[0]+4)&1?'clock':'check')}${m[1]}</span>`).join('');
 return`<div class="hint" style="margin-top:8px">Bereitschaftstests für die AU (Uhr = noch nicht gelaufen)</div><div class="rdy">${t2+t}</div>`}
function pd(L,svc){const can=/^[6-9A-C]$/i.test(proto),out=[];const H=hx(L);
 if(can){const h=H.join('');let i=h.indexOf(svc);while(i>=0&&i%2===0){const n=parseInt(h.substr(i+2,2),16);for(let k=0;k<n;k++){const c=h.substr(i+4+4*k,4);if(c.length===4&&c!=='0000')out.push(c)}i=h.indexOf(svc,i+4+4*n)}}
 else for(const h of H)if(h.startsWith(svc))for(let i=2;i+4<=h.length;i+=4){const c=h.substr(i,4);if(c!=='0000')out.push(c)}
 return[...new Set(out.map(c=>D.code(parseInt(c,16))))]}
// ---- Löschen
/* BMW-Fehlerspeicher löschen (05): vorher lesen, nur bei stehendem Motor, danach nachlesen */
const loeschB=()=>op(async()=>{await stopLive();const x=await dq(DME.LIVE);if((x.length===DME.LEN||x.length===M42.LEN)&&DME.w(x,0)>0)throw Object.assign(new Error('Motor läuft, nichts gelöscht'),{hint:'Motor aus, Zündung wieder an, dann nochmal.'});
 const alt=await fehlerDme();lg('# Fehler vor dem Löschen: '+(alt.map(f=>(f.pc||'BMW '+f.bmw)+' x'+f.n).join(', ')||'keine'));let fe=null;try{await dq('05',4000,0x12,1)}catch(e){fe=e}await sleep(1500);const n=await fehlerDme();
 await readB();$('ofl').insertAdjacentHTML('afterbegin',n.length?`<div class="dtc e"><div class="dt">${fe?'Löschen nicht bestätigt':n.length===1?'Ein Fehler ist noch da':n.length+' Fehler sind noch da'}</div><div class="du">${fe?esc(fe.message):'Vermutlich liegt die Ursache gerade an, dann wird der Fehler sofort wieder eingetragen.'}</div></div>`:`<div class="okb"><b>Fehlerspeicher gelöscht und nachgeprüft</b><div class="hint" style="margin-top:6px">${alt.length?'Gelöscht: '+alt.map(f=>f.pc||'BMW '+f.bmw).join(', ')+'. ':''}Zündung aus und wieder an.</div></div>`)});
$('ocl').onclick=()=>{if(!confirm('Fehlerspeicher der DME wirklich löschen?\n\nZündung an, Motor aus.\nDanach sind auch die AU-Bereitschaftstests zurückgesetzt. Die laufen erst nach einigen Fahrten wieder durch.'))return;if(isB()){loeschB();return}
 op(async()=>{await stopLive();let ok=false;
  await mObd();const h=hx(await raw('04',8000));ok=h.some(x=>x.startsWith('44'));
  if(!ok)throw new Error('Löschen wurde nicht bestätigt (Details im Protokoll)');
  $('ofl').innerHTML=`<div class="okb">Fehlerspeicher gelöscht. Zündung aus und wieder an, dann neu auslesen.</div>`})};
let opErr=false;
async function op(f,ziel='ofl'){opErr=false;const bs=[...document.querySelectorAll('#omain button')].filter(b=>!b.disabled);bs.forEach(b=>b.disabled=true);$(ziel).innerHTML='<div class="hint" style="margin:10px 0">Bitte warten …</div>';
 try{await run(f)}catch(e){opErr=true;if(!isB())mode='';$(ziel).innerHTML=e.hint?`<div class="dtc e"${e.knopf?' data-k':''}><div class="dt">${esc(e.message)}</div><div class="du">${esc(e.hint)}</div></div>`:`<div class="dtc e"><div class="dt">${esc(e.message)}</div><div class="du">${isB()?'Zündung an? Kabel oder Stecker richtig eingesteckt, Pin 7 und 8 verbunden?':'Zündung an? Dongle richtig eingesteckt?'} Beim E39 bis ca. 09/2000 gibt es nur die runde Diagnosebuchse im Motorraum; dafür braucht man ein Adapterkabel. Details stehen unten im Protokoll.</div></div>`;if(!isB()){setMode('–');msg('er','Keine Daten vom Auto')}}
 bs.forEach(b=>b.disabled=false);$('olr').disabled=!live}
const G=window.EGSUI({q:gq,leise:x=>{leise=x},op,run,stop:()=>stopLive(),sleep,offen:()=>A.isOpen(),lg,esc});
const SM=window.SCHALTUI({q:gq,leise:x=>{leise=x},op,run,stop:()=>stopLive(),sleep,offen:()=>A.isOpen(),lg,esc});
const MO=window.MODULUI({q:async(ad,p)=>{const w=160-(Date.now()-dmeT);if(w>0)await sleep(w);if(baud!==9600)throw new Error('Leitung noch belegt');dmeT=Date.now();try{return await dq(p,700,ad,2)}finally{dmeT=Date.now()-60}},op,stop:()=>stopLive(),offen:()=>A.isOpen(),esc});
const MC=window.DMEUI({q:(p,to,mal)=>dq(p,to,0x12,mal||3),m42:()=>sw42,op,stop:()=>stopLive(),sleep,offen:()=>A.isOpen(),lg,esc});
// ---- Live-Daten
const LV=[[0x0C,'Drehzahl','U/min',b=>(b[0]*256+b[1])/4,0],[0x0D,'Tempo','km/h',b=>b[0],0],[0x05,'Kühlmittel','°C',b=>b[0]-40,0],[0x0F,'Ansaugluft','°C',b=>b[0]-40,0],
 [0x10,'Luftmasse','g/s',b=>(b[0]*256+b[1])/100,1],[0x04,'Last','%',b=>b[0]*100/255,0],[0x0E,'Zündwinkel','° v. OT',b=>b[0]/2-64,1],[0x11,'Drosselklappe','%',b=>b[0]*100/255,0],
 [0x14,'Sonde vor Kat B1','V',b=>b[0]/200,2],[0x18,'Sonde vor Kat B2','V',b=>b[0]/200,2],[0x15,'Sonde nach Kat B1','V',b=>b[0]/200,2],[0x19,'Sonde nach Kat B2','V',b=>b[0]/200,2],
 [0x03,'Lambdaregelung','',b=>({1:'wartet (kalt)',2:'aktiv',4:'aus (Last)',8:'aus (Fehler)',16:'aktiv (Sonde gestört)'})[b[0]]||'–',0],
 [0x06,'Kurzz.-Trim B1','%',b=>(b[0]-128)*100/128,1],[0x07,'Langz.-Trim B1','%',b=>(b[0]-128)*100/128,1],[0x08,'Kurzz.-Trim B2','%',b=>(b[0]-128)*100/128,1],[0x09,'Langz.-Trim B2','%',b=>(b[0]-128)*100/128,1]];
let V={};
function tiles(){if(live)window.LIVEWERT?.(V,CL||LV.filter(p=>!SUP||SUP.has(p[0])));$('olc').disabled=!live;const L=CL||LV.filter(p=>!SUP||SUP.has(p[0]));let t=L.map(p=>`<div><small>${p[1]}</small><b>${V[p[0]]==null?'–':typeof V[p[0]]==='string'?V[p[0]]:V[p[0]].toFixed(p[4])}<small> ${p[2]}</small></b></div>`).join('');
 if(!CL&&V[0x10]!=null&&V[0x0C]>300)t+=`<div><small>Füllung</small><b>${Math.round(V[0x10]*20000/V[0x0C])}<small> mg/Hub</small></b></div>`;
 if(live&&HZ)t+=`<div><small>Aktualisierung</small><b>${HZ.toFixed(1)}<small> pro s</small></b></div>`;
 if(rec)t+=`<div><small>Aufnahme</small><b>${rec.length}<small> Zeilen</small></b></div>`;$('olt').innerHTML=t}
/* K-Leitung ist langsam (wenige Werte pro Sekunde): schnelle Größen in jeder Runde, von den trägen reihum je eine.
   Die angehängte „1“ (erwartete Antworten) erspart dem ELM327 die Wartezeit; nur wenn der Dongle das kann (X1). */
const FAST=[0x0C,0x10,0x04,0x0E,0x11];let HZ=0,X1='';
async function loop(){let leer=0,sl=0;const L=LV.filter(p=>!SUP||SUP.has(p[0])),F=L.filter(p=>FAST.includes(p[0])),R=L.filter(p=>!FAST.includes(p[0]));let first=true;HZ=0;
 const get=async p=>{const id=p[0].toString(16).toUpperCase().padStart(2,'0');
  try{const h=hx(await run(()=>raw('01'+id+X1,2500))).find(x=>x.includes('41'+id));if(h){V[p[0]]=p[3](by(h.slice(h.indexOf('41'+id)+4)));return 1}V[p[0]]=null}catch(e){V[p[0]]=null;if(!A.isOpen())live=false}return 0};
 while(live){let ok=0;const t0=Date.now(),Q=first?L:F.concat(R.length?[R[sl++%R.length]]:[]);
  for(const p of Q){if(!live)break;ok+=await get(p)}
  if(live&&!ok&&++leer>=3){stopLive();mode='';setMode('–');msg('er','Keine Daten vom Auto. Zündung an?');tiles();return}if(ok)leer=0;
  if(!first)HZ=HZ?HZ*.7+.3*1000/Math.max(1,Date.now()-t0):1000/Math.max(1,Date.now()-t0);first=false;
  /* Drehzahl kommt zuerst: Zeitpunkt vom Anfang der Runde */if(rec&&ok)rec.push([t0,...LV.map(p=>V[p[0]]??''),V[0x10]&&V[0x0C]>300?(V[0x10]*20000/V[0x0C]).toFixed(0):'']);tiles();await sleep(10)}}
/* Stopp, Abbruch oder Trennung: eine laufende Aufnahme geht nie verloren, sondern wird gespeichert */
let slowP=null,lesP=null;/* lesP = gerade laufende Messwert-Abfrage: erst zu Ende lesen, dann die Geschwindigkeit umstellen */
async function stopLive(){if(live)window.LIVEWERT?.(null);live=false;$('olc').disabled=true;G.aus();SM.aus();if($('olv')){$('olv').textContent='Start';$('olr').disabled=true}if(rec)saveRec();
 if(baud!==9600&&A.isOpen()){slowP=slowP||Promise.resolve(lesP).catch(()=>{}).then(()=>dq(DS2.SLOW)).catch(()=>{}).then(()=>{baud=9600;slowP=null});await slowP}}
/* BMW-Messwerte: ein Paket mit allem. Mit Kabel und stehendem Motor schaltet die DME auf 125000 Baud, sonst bleibt es bei 9600. */
async function schnell(){if(S.t==='usb'){try{await dq(DS2.FAST);baud=125000;await sleep(60)}catch(e){if(!e.no){baud=125000;try{await dq('00')}catch(x){baud=9600}}if(baud===9600)lg('# schnelle Übertragung nicht möglich, weiter mit 9600')}}}
let liesB=null;
async function startB(){await stopLive();if(!sw42)await schnell();
 /* mit Patch: ein großes Paket. Ohne: BMWs eigenes Messwertpaket und dazu die Zündwinkel je Zylinder */
 let b=null;if(!sw42)try{b=await dq(DS2.LIVE)}catch(e){if(!e.no){await stopLive();throw e}}
 if(b&&b.length===DS2.LEN){CL=DS2.LV;liesB=()=>dq(DS2.LIVE).then(b=>{if(b.length!==DS2.LEN)throw new Error('Länge');return b});return}
 try{b=await dq(DME.LIVE)}catch(e){await stopLive();throw e.no?new Error('Diese Motorsteuerung liefert keine Messwerte.'):e}
 if(sw42&&b.length===M42.LEN){let z=false;if(sw42==='0110C6')try{z=(await dq(M42.ZW)).length===6}catch(e){if(!e.no){await stopLive();throw e}}CL=M42.LV(z);liesB=async()=>{const b=await dq(DME.LIVE);if(b.length!==M42.LEN)throw new Error('Länge');return z?b.concat(await dq(M42.ZW)):b};return}
 if(b.length!==DME.LEN){await stopLive();throw new Error('Unbekanntes Messwert-Format ('+b.length+' Byte).')}
 let z=false;try{z=(await dq(DME.ZW)).length===6}catch(e){if(!e.no){await stopLive();throw e}}
 CL=DME.LV(z);liesB=async()=>{const b=await dq(DME.LIVE);if(b.length!==DME.LEN)throw new Error('Länge');return z?b.concat(await dq(DME.ZW)):b}}
/* Kennfeldbereich auslesen: nur Lesebefehl 06, geprüft mit Prüfsumme je Paket und den Checksummen der BIN */
let halt=false;
$('obl').onclick=()=>{halt=false;const R=$('obr');op(async()=>{await stopLive();$('ofl').innerHTML='';R.innerHTML='<div class="okb"><div id="obp">Verbindung wird vorbereitet …</div><progress id="obb" max="1" value="0" style="width:100%;margin:10px 0"></progress><button id="obx">Abbrechen</button></div>';$('obx').onclick=()=>{halt=true};
 const m42=await M42.id(dq);if(!m42)await schnell();const t0=Date.now();let u=null;lg('# Kennfelder auslesen mit '+baud+' Baud');
 try{leise=true;u=await DS2.kalib(p=>dq(p),(n,g)=>{if($('obb')){$('obb').value=n/g;const s=n>3000?Math.round((Date.now()-t0)/n*(g-n)/1000):0;$('obp').textContent=Math.floor(n/g*100)+' % gelesen'+(s?' · noch etwa '+(s>90?Math.ceil(s/60)+' min':s+' s'):'')}return !halt},m42)}
 catch(e){R.innerHTML='';throw e.no?new Error('Das Steuergerät gibt diesen Bereich nicht heraus. Es wurde nichts gespeichert.'):new Error('Auslesen abgebrochen: '+e.message+'. Es wurde nichts gespeichert, am Steuergerät hat sich nichts geändert.')}
 finally{leise=false;await stopLive()}
 if(!u){R.innerHTML='<div class="hint" style="margin-top:10px">Abgebrochen. Es wurde nichts gespeichert.</div>';return}
 lg('# fertig in '+Math.round((Date.now()-t0)/1000)+' s');zeigBin(u,m42)})};
function zeigBin(u,m42=''){const R=$('obr'),leer=u.every(x=>x===u[0]),id=String.fromCharCode(...u.subarray(0x42,0x48)),sw=/^[0-9A-Z]{6}$/.test(id)?id:'';const pr=sw===(m42?'0110C6':'430069');let ok=!pr;if(pr)try{ok=check(u).every(c=>c.ok)}catch(e){}
 if(leer){R.innerHTML='<div class="dtc e"><div class="dt">Das Steuergerät hat keine Kennfelder geliefert</div><div class="du">Alle Werte sind gleich. Diese Software sperrt den Bereich vermutlich. Es wurde nichts gespeichert.</div></div>';return}
 const n=(B)=>{if(!B)return -1;if(is41(B)||is42(B)!==!!m42)return -1;const c=B.length===u.length?B:B.subarray(m42?0x48000:0x70000);let k=0;for(let i=0;i<u.length-16;i++)if(c[i]!==u[i])k++;return k},a=n(O),b=n(W);
 const v=a<0?'':a===0?'Stimmt genau mit deiner geöffneten BIN (Original) überein.':b===0?'Stimmt genau mit deiner geänderten BIN überein.':`Unterscheidet sich in ${Math.min(a,b)} Bytes von deiner geöffneten BIN.`;
 const nm=`${m42?'MS42':'MS43'}_${sw||'unbekannt'}_Kennfelder_${new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')}.bin`,bl=()=>new Blob([u],{type:'application/octet-stream'});
 R.innerHTML=`<div class="${ok?'okb':'dtc w'}"><b>${ok?'Vollständig ausgelesen':'Ausgelesen, aber die Checksummen passen nicht'}</b><div class="hint" style="margin-top:6px">Software ${esc(sw||'nicht erkannt')} · ${u.length>>10} KB · ${ok?pr?'Checksummen gültig':'zweimal gelesen und verglichen, Checksummen dieser Software kann die App hier nicht prüfen':'Bitte noch einmal auslesen und vergleichen. Nicht als Sicherung verwenden, solange das so bleibt'}. ${v}</div><div class="row" style="margin-top:12px"><button id="obs" class="pr">Speichern</button><button id="obo">In der App öffnen</button></div><div class="hint" style="margin-top:10px">Enthält alle Kennfelder, aber kein Programm. Zum Zurückspielen im MS4x Flasher den Teil-Flash (Partial) verwenden. ${m42?'':'Für die MS4X-Patches braucht die App eine 512-KB-BIN.'}</div></div>`;
 $('obs').onclick=()=>window.sv(bl(),nm);$('obo').onclick=async()=>{await ldB(new File([u],nm));goTab('s',1)}}
async function loopB(){let leer=0,t1=0;HZ=0;while(live){const t0=Date.now();try{const b=await run(()=>live?lesP=liesB():null);if(!b)break;leer=0;for(const p of CL)V[p[0]]=p[3](b);if(rec)rec.push([t0,...CL.map(p=>V[p[0]])])}
  catch(e){if(!A.isOpen()){live=false;break}if(++leer>=3){V={};await stopLive();msg('er','Keine Daten vom Steuergerät. Zündung an?');tiles();return}}
  const d=Date.now();HZ=HZ?HZ*.9+100/Math.max(1,d-t0):1000/Math.max(1,d-t0);if(d-t1>150){t1=d;tiles()}await sleep(10)}}
function saveRec(){const R=rec;rec=null;$('olr').textContent='Aufzeichnen';if(!R||!R.length)return;
 const C=CL||LV,L=['Zeit (s);'+C.map(p=>p[1]+' ('+p[2]+')').join(';')+(CL?'':';Füllung (mg/Hub)')].concat(R.map(r=>[((r[0]-R[0][0])/1000).toFixed(3),...r.slice(1).map(v=>typeof v==='number'?String(+v.toFixed(2)).replace('.',','):String(v).replace('.',','))].join(';')));
 lastCsv=L.join('\n');$('ofl').innerHTML='<div class="okb">Aufnahme beendet: '+R.length+' Messpunkte.<div class="row" style="margin-top:12px"><button id="okm" class="pr">Als Messfahrt auswerten</button>'+(CL&&CL.some(p=>p[0]==='k0')?'<button id="okl">Im Klopf-Log auswerten</button>':'')+(CL?'<button id="okf">Für Luftmassenmesser</button>':'')+'</div></div>';$('okm').onclick=()=>window.MESS(lastCsv,'Aufnahme vom Auto');if($('okf'))$('okf').onclick=()=>window.LMFAHRT(lastCsv);
 if($('okl'))$('okl').onclick=()=>{window.KLOG(lastCsv,'Aufnahme vom Auto');goTab('f',1);$('lgc').scrollIntoView()};
 window.sv?.(new Blob([L.join('\n')],{type:'text/csv'}),'ms43_live_'+new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')+'.csv')}
$('olv').onclick=()=>{if(live){stopLive();return}
 if(isB()){op(startB).then(()=>{if(opErr)return;V={};live=true;$('olv').textContent='Stopp';$('olr').disabled=false;$('ofl').innerHTML=S.t==='usb'&&baud===9600?'<div class="hint" style="margin:10px 0">Langsame Übertragung. Für volle Geschwindigkeit bei Zündung an und stehendem Motor auf Start tippen, danach den Motor starten.</div>':'';tiles();loopB()});return}
 op(async()=>{await mObd()}).then(()=>{if(mode!=='obd')return;V={};live=true;$('olv').textContent='Stopp';$('olr').disabled=false;$('ofl').innerHTML='';tiles();loop()})};
$('olc').onclick=()=>window.cockpitAuf();
$('olr').onclick=()=>{if(!rec){rec=[];$('olr').textContent='Aufnahme speichern'}else saveRec()};
// ---- Terminal
$('ots').onclick=()=>{const c=$('otc').value.trim();if(!c)return;$('otc').value='';if(!A.isOpen()){lg('# nicht verbunden');return}run(()=>isB()?dq(c.replace(/\s/g,'')).then(b=>lg('= '+b.map(x=>x.toString(16).padStart(2,'0')).join(' '))):raw(c,6000)).catch(e=>lg('# '+e.message))};
$('otc').onkeydown=e=>{if(e.key==='Enter')$('ots').onclick()};
$('olgs').onclick=()=>(window.sv||(()=>{}))(new Blob([LOG.join('\n')],{type:'text/plain'}),'ms43_obd_log.txt');
panel();
})();
