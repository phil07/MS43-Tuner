/* MS43 Sim: OBD-Diagnose über ELM327-Dongle (Bluetooth, Bluetooth LE, WLAN). Verbindung nur in der Android-App. */
(()=>{
const A=window.MS43OBD,D=window.MS43DTC,$=id=>document.getElementById(id),KK='ms43v2_obd';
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
else sec.innerHTML=`<h2>Verbindung <small>OBD-Dongle mit ELM327</small></h2>
<div class="sg" id="ot"><button data-t="bt">Bluetooth</button><button data-t="ble">Bluetooth LE</button><button data-t="wifi">WLAN</button></div>
<div id="op"></div>
<div class="ost" id="ost"><i></i><span>Nicht verbunden</span></div>
<div class="row"><button class="pr" id="oc">Verbinden</button><button id="ox" style="display:none">Trennen</button></div>
<div class="st4" id="oin" style="margin-top:10px;display:none"></div>
<div id="omain" style="display:none">
<h3>Fehlerspeicher DME</h3>
<div class="row"><button class="pr" id="oro">Fehler lesen</button><button id="ocl">${I('trash')}Fehler löschen</button></div>
<div class="hint" style="margin-top:6px">Zündung an (Stellung 2), Motor aus. Gelesen wird der genormte OBD-Fehlerspeicher der Motorsteuerung: Codes, Kontrollleuchte, AU-Bereitschaft. Der BMW-eigene Speicher aus INPA nutzt das DS2-Protokoll. Das können ELM327-Dongles nicht, dafür braucht es ein K+DCAN-Kabel.</div>
<div id="ofl"></div>
<h3>Live-Daten</h3>
<div class="row"><button id="olv">Start</button><button id="olr" disabled>Aufzeichnen</button></div>
<div class="st4" id="olt" style="margin-top:10px"></div>
</div>
${lk}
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
const save=()=>{try{localStorage.setItem(KK,JSON.stringify(S))}catch(e){}};
let N=0,P={},mode='',proto='',busy=Promise.resolve(),LOG=[],live=false,rec=null,SUP=null,scanL=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const lg=s=>{LOG.push(new Date().toLocaleTimeString()+' '+s);if(LOG.length>600)LOG.shift();const e=$('olg');if(e&&e.closest('details').open){e.textContent=LOG.slice(-150).join('\n');e.scrollTop=1e9}};
document.querySelector('#olg').closest('details').ontoggle=()=>lg('—');
const run=f=>{const p=busy.then(f);busy=p.catch(()=>{});return p};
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
 if(S.t==='wifi'){p.innerHTML=`<div class="hint">1. Dongle einstecken, Zündung an. 2. Android-WLAN mit dem Dongle verbinden (heißt z. B. „WiFi_OBDII“ oder „V-LINK“). Meldet Android „kein Internet“, dann „Verbunden bleiben“ wählen. 3. Hier verbinden.</div>
<div class="row" style="margin-top:8px"><input type="text" id="oh" value="${esc(S.h)}" style="flex:2" inputmode="decimal"><input type="number" id="opt" value="${S.p}" style="flex:1;width:90px"></div>
<div class="row" style="margin-top:6px"><button class="pre" data-h="192.168.0.10" data-p="35000">192.168.0.10 : 35000</button><button class="pre" data-h="192.168.4.1" data-p="35000">192.168.4.1 : 35000</button></div>`;
  p.querySelectorAll('.pre').forEach(b=>b.onclick=()=>{S.h=b.dataset.h;S.p=+b.dataset.p;save();panel()});
  $('oh').onchange=e=>{S.h=e.target.value.trim();save()};$('opt').onchange=e=>{S.p=+e.target.value||35000;save()};return}
 if(!A.perm()){p.innerHTML=`<div class="hint">Die App braucht die Erlaubnis für „Geräte in der Nähe“ (Bluetooth).</div><button class="pr" id="opm" style="margin-top:8px">Erlaubnis geben</button>`;$('opm').onclick=()=>A.askPerm();return}
 if(!A.btOn()){p.innerHTML=`<div class="hint">Bluetooth ist ausgeschaltet. Bitte in den Android-Einstellungen einschalten.</div><button id="orf" style="margin-top:8px">Nochmal prüfen</button>`;$('orf').onclick=panel;return}
 if(S.t==='bt'){let L=[];try{L=JSON.parse(A.paired())}catch(e){}
  if(L.err)L=[];L=L.filter(d=>d.t!==2).sort((a,b)=>sc(b)-sc(a));
  p.innerHTML=`<div class="hint">Den Dongle zuerst in den Android-Bluetooth-Einstellungen koppeln (PIN meist 1234 oder 0000). Danach erscheint er hier.</div>
<div class="odl">${L.map(d=>`<button data-a="${d.a}" data-n="${esc(d.n)}" class="${d.a===S.a?'on':''}"><span>${esc(d.n)}</span><small>${d.a}</small></button>`).join('')||'<div class="hint">Keine gekoppelten Geräte gefunden.</div>'}</div><button id="orf">Liste aktualisieren</button>`}
 else{p.innerHTML=`<div class="hint">Für Dongles mit Bluetooth LE (z. B. Vgate iCar Pro BLE, vLinker, OBDLink CX). Nicht koppeln, einfach hier suchen.</div>
<div class="odl">${scanL.map(d=>`<button data-a="${d.a}" data-n="${esc(d.n)}" class="${d.a===S.a?'on':''}"><span>${esc(d.n)}</span><small>${d.r} dBm</small></button>`).join('')}</div>
<button id="orf" ${scanning?'disabled':''}>${scanning?'Suche läuft …':'Suchen'}</button>`}
 p.querySelectorAll('.odl button').forEach(b=>b.onclick=()=>{S.a=b.dataset.a;S.n=b.dataset.n;save();panel()});
 $('orf').onclick=()=>{if(S.t==='ble'){scanL=[];scanning=true;A.scan()}panel()};
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
$('ot').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.t=b.dataset.t;save();panel()};
// ---- Verbinden
$('oc').onclick=()=>{if(S.t!=='wifi'&&!S.a){msg('er','Bitte erst ein Gerät auswählen');return}
 if(S.t!=='wifi'&&!A.perm()){A.askPerm();return}
 mode='';proto='';SUP=null;A.connect(S.t,S.t==='wifi'?S.h:S.a,S.t==='wifi'?S.p:0)};
$('ox').onclick=()=>{stopLive();A.close();state({s:'closed',m:''})};
function state(d){const on=d.s==='open';$('ox').style.display=d.s==='closed'?'none':'';$('oc').style.display=d.s==='closed'?'':'none';
 if(d.s==='connecting')msg('cn','Verbinde mit '+(S.t==='wifi'?S.h:S.n||S.a)+' …');
 if(d.s==='closed'){msg(d.m?'er':'',d.m?'Getrennt: '+d.m:'Nicht verbunden');$('omain').style.display='none';stopLive();for(const k in P){P[k].rej(new Error('getrennt'));delete P[k]}}
 if(on)run(initElm).then(()=>{$('omain').style.display=''}).catch(e=>msg('er','Dongle antwortet nicht richtig: '+e.message))}
async function setup(){for(const c of['ATE0','ATL0','ATS0','ATH0','ATAT1'])await raw(c,2000)}
async function initElm(){msg('cn','Dongle wird eingerichtet …');
 await raw('ATZ',4000).catch(()=>{});await sleep(400);await raw('ATE0',2000).catch(()=>{});await setup();
 const v=(await raw('ATI',2000)).join(' ');const u=(await raw('ATRV',2000).catch(()=>['?'])).join(' ');
 if(!/ELM|OBD|STN|v\d/i.test(v))throw new Error('kein ELM327 erkannt ('+v+')');
 info([['Adapter',v.replace(/^ATI\s*/,'').slice(0,22)],['Bordspannung',u.replace(/[^\d.,V]/g,'')||'?'],['Modus','–']]);
 msg('ok','Verbunden mit '+(S.t==='wifi'?S.h:S.n||S.a))}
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
$('oro').onclick=()=>op(async()=>{stopLive();await mObd();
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
 $('ofl').innerHTML=head+(L3.length?L3.map(c=>card(c,'gespeichert (Modus 03)','e','<span class="tg e">gespeichert</span>')).join(''):cnt?`<div class="dtc e"><div class="dt">${cnt} Fehler gemeldet, aber nicht übertragen</div><div class="du">Bitte nochmal auf „Fehler lesen“ tippen.</div></div>`:'<div class="okb">Keine gespeicherten OBD-Fehler.</div>')+
  L7.filter(c=>!L3.includes(c)).map(c=>card(c,'noch nicht bestätigt (Modus 07)','','<span class="tg w">ausstehend</span>')).join('')+ff+(L3.length||L7.length?'<button id="orp" style="margin-top:10px">'+I('save')+'Bericht speichern</button>':'');
 const zl=(c,z)=>{const i=D.info(c);return i.c+' ('+z+'): '+i.t+'\n   Mögliche Ursachen: '+i.u},ftx=ff?new DOMParser().parseFromString(ff.replace('</div><div',': </div><div'),'text/html').body.textContent:'';
 const bt=['MS43 Tuner · Diagnosebericht',new Date().toLocaleString('de-DE'),'',...L3.map(c=>zl(c,'gespeichert')),...L7.filter(c=>!L3.includes(c)).map(c=>zl(c,'ausstehend')),'',ftx].join('\n');
 if($('orp'))$('orp').onclick=()=>window.sv?.(new Blob([bt],{type:'text/plain'}),'ms43_diagnose_'+new Date().toISOString().slice(0,10)+'.txt')});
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
$('ocl').onclick=()=>{if(!confirm('Fehlerspeicher der DME wirklich löschen?\n\nZündung an, Motor aus.\nDanach sind auch die AU-Bereitschaftstests zurückgesetzt. Die laufen erst nach einigen Fahrten wieder durch.'))return;
 op(async()=>{stopLive();let ok=false;
  await mObd();const h=hx(await raw('04',8000));ok=h.some(x=>x.startsWith('44'));
  if(!ok)throw new Error('Löschen wurde nicht bestätigt (Details im Protokoll)');
  $('ofl').innerHTML=`<div class="okb">Fehlerspeicher gelöscht. Zündung aus und wieder an, dann neu auslesen.</div>`})};
async function op(f){const bs=[...document.querySelectorAll('#omain button')];bs.forEach(b=>b.disabled=true);$('ofl').innerHTML='<div class="hint" style="margin:10px 0">Bitte warten …</div>';
 try{await run(f)}catch(e){mode='';$('ofl').innerHTML=`<div class="dtc e"><div class="dt">${esc(e.message)}</div><div class="du">Zündung an? Dongle richtig eingesteckt? Beim E39 bis ca. 09/2000 gibt es nur die runde Diagnosebuchse im Motorraum; dafür braucht man ein Adapterkabel. Details stehen unten im Protokoll.</div></div>`;setMode('–');msg('er','Keine Daten vom Auto')}
 bs.forEach(b=>b.disabled=false);$('olr').disabled=!live}
// ---- Live-Daten
const LV=[[0x0C,'Drehzahl','U/min',b=>(b[0]*256+b[1])/4,0],[0x0D,'Tempo','km/h',b=>b[0],0],[0x05,'Kühlmittel','°C',b=>b[0]-40,0],[0x0F,'Ansaugluft','°C',b=>b[0]-40,0],
 [0x10,'Luftmasse','g/s',b=>(b[0]*256+b[1])/100,1],[0x04,'Last','%',b=>b[0]*100/255,0],[0x0E,'Zündwinkel','° v. OT',b=>b[0]/2-64,1],[0x11,'Drosselklappe','%',b=>b[0]*100/255,0],
 [0x14,'Sonde vor Kat B1','V',b=>b[0]/200,2],[0x18,'Sonde vor Kat B2','V',b=>b[0]/200,2],[0x15,'Sonde nach Kat B1','V',b=>b[0]/200,2],[0x19,'Sonde nach Kat B2','V',b=>b[0]/200,2],
 [0x03,'Lambdaregelung','',b=>({1:'wartet (kalt)',2:'aktiv',4:'aus (Last)',8:'aus (Fehler)',16:'aktiv (Sonde gestört)'})[b[0]]||'–',0],
 [0x06,'Kurzz.-Trim B1','%',b=>(b[0]-128)*100/128,1],[0x07,'Langz.-Trim B1','%',b=>(b[0]-128)*100/128,1],[0x08,'Kurzz.-Trim B2','%',b=>(b[0]-128)*100/128,1],[0x09,'Langz.-Trim B2','%',b=>(b[0]-128)*100/128,1]];
let V={};
function tiles(){const L=LV.filter(p=>!SUP||SUP.has(p[0]));let t=L.map(p=>`<div><small>${p[1]}</small><b>${V[p[0]]==null?'–':typeof V[p[0]]==='string'?V[p[0]]:V[p[0]].toFixed(p[4])}<small> ${p[2]}</small></b></div>`).join('');
 if(V[0x10]!=null&&V[0x0C]>300)t+=`<div><small>Füllung</small><b>${Math.round(V[0x10]*20000/V[0x0C])}<small> mg/Hub</small></b></div>`;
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
  if(rec&&ok)rec.push([Date.now(),...LV.map(p=>V[p[0]]??''),V[0x10]&&V[0x0C]>300?(V[0x10]*20000/V[0x0C]).toFixed(0):'']);tiles();await sleep(10)}}
/* Stopp, Abbruch oder Trennung: eine laufende Aufnahme geht nie verloren, sondern wird gespeichert */
function stopLive(){live=false;if($('olv')){$('olv').textContent='Start';$('olr').disabled=true}if(rec)saveRec()}
function saveRec(){const R=rec;rec=null;$('olr').textContent='Aufzeichnen';if(!R||!R.length)return;
 const L=['Zeit (s);'+LV.map(p=>p[1]+' ('+p[2]+')').join(';')+';Füllung (mg/Hub)'].concat(R.map(r=>[((r[0]-R[0][0])/1000).toFixed(2),...r.slice(1).map(v=>typeof v==='number'?String(+v.toFixed(2)).replace('.',','):String(v).replace('.',','))].join(';')));
 window.sv?.(new Blob([L.join('\n')],{type:'text/csv'}),'ms43_live_'+new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')+'.csv')}
$('olv').onclick=()=>{if(live){stopLive();return}
 op(async()=>{await mObd()}).then(()=>{if(mode!=='obd')return;live=true;$('olv').textContent='Stopp';$('olr').disabled=false;$('ofl').innerHTML='';tiles();loop()})};
$('olr').onclick=()=>{if(!rec){rec=[];$('olr').textContent='Aufnahme speichern'}else saveRec()};
// ---- Terminal
$('ots').onclick=()=>{const c=$('otc').value.trim();if(!c)return;$('otc').value='';if(!A.isOpen()){lg('# nicht verbunden');return}run(()=>raw(c,6000)).catch(e=>lg('# '+e.message))};
$('otc').onkeydown=e=>{if(e.key==='Enter')$('ots').onclick()};
$('olgs').onclick=()=>(window.sv||(()=>{}))(new Blob([LOG.join('\n')],{type:'text/plain'}),'ms43_obd_log.txt');
panel();
})();
