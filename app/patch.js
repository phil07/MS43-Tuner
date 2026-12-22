/* MS43 Sim: MS4X Community-Patchliste – jede Maßnahme einzeln per Schalter (liest XDFPATCH aus der Patchlisten-XDF) */
(()=>{
const KP=K+'p';let PT='',PS=[],GR=[];
const cs=document.createElement('style');cs.textContent=`
.sw{position:relative;width:54px;height:32px;flex:none;display:inline-block}.sw input{opacity:0;width:0;height:0;position:absolute}
.sw span{position:absolute;inset:0;border-radius:99px;background:#2b3243;transition:.2s;cursor:pointer}
.sw span::before{content:'';position:absolute;width:26px;height:26px;left:3px;top:3px;border-radius:50%;background:#fff;transition:.2s}
.sw input:checked+span{background:var(--ok)}.sw input:checked+span::before{transform:translateX(22px)}
.sw input:indeterminate+span{background:var(--wa)}.sw input:indeterminate+span::before{transform:translateX(11px)}
.pr2{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--b)}
.pr2 b{font-size:15px}.pr2 .hint{margin-top:2px}
.tg2{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.tg2 span{font-size:11px;padding:2px 9px;border-radius:99px;background:rgba(255,255,255,.06);color:var(--m)}
.ps{margin:0 0 8px;padding:8px 0 8px 12px;border-left:2px solid var(--a)}.pv{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:6px 0}.pv b{font-size:14px}
.pin{display:flex;gap:6px;align-items:center;flex:none}.pin input{width:96px;background:var(--p);color:var(--t);border:1px solid var(--b);border-radius:10px;padding:8px;font:inherit;text-align:right}.pin span{font-size:12px;color:var(--m);min-width:34px}
.ib{min-height:34px;width:34px;padding:0;border-radius:50%;font-size:14px;margin-left:4px;vertical-align:middle;background:rgba(76,194,255,.1);border-color:rgba(76,194,255,.35);color:var(--a)}.ib.on{background:var(--a);color:#081018}
.ids{margin-top:6px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,.04);font-size:12.5px;color:var(--t);white-space:pre-line}
.tg2 .g{background:rgba(61,220,151,.14);color:var(--ok)}.tg2 .w{background:rgba(255,181,71,.14);color:var(--wa)}.tg2 .e{background:rgba(255,93,108,.15);color:var(--er)}
#pl h3{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--m);margin:18px 0 0}`;
document.head.append(cs);
/* deutsche Kurzbeschreibung, Einordnung (g empfohlen/unkritisch, w mit Bedacht, e Vorsicht, m nicht für E39/Sonderfall), Hinweis */
const DE={
'ds2 logging feature enhancement':['Mehr Logger-Werte','Neuer Logger-Befehl mit mehr Messwerten (u. a. Zündwinkel, Klopfen). Gut für den Klopf-Log.','g','Empfohlen'],
'ds2 speed increase':['Schnellere Logger-Abfrage','Das Steuergerät beantwortet Logger-Anfragen öfter – mehr Messpunkte pro Sekunde.','g','Empfohlen'],
'mil knock indicator':['Klopf-Anzeige über die Motorleuchte','Die Motorkontrollleuchte zeigt leichtes oder starkes Klopfen an – ideal zum Testen der Zündung. Mit Standardwerten.','g','Empfohlen'],
'fuel cut table switch over cruise control':['Schubabschaltung per Tempomat umschalten','Die Schub-Kennfelder für Zündung und Einspritzung werden über den Tempomat-Schalter statt über die Klimaanlage gewählt.','g',''],
'remove deprecated launch control':['Alte Launch Control entfernen','Entfernt die Launch Control aus Patchlisten bis v2.5. Bei einer Serien-BIN ohne Wirkung.','g',''],
'maf based full load enrichment':['Vollgas-Anreicherung nach Luftmasse','Vollgas wird über die Luftmasse (16×12-Kennfeld) statt über die Pedalstellung erkannt. Mit M54B30-Standardwerten.','w','Abstimmung nötig'],
'map reduction':['Weniger Kennfelder (nur tco_1)','Das Steuergerät nutzt nur noch die Kaltmotor-Kennfelder (tco_1). Diese müssen danach für den warmen Motor passen.','w','Abstimmung nötig'],
'ds2 baudrate switch engine stopped bypass':['Schnelle Diagnose auch bei laufendem Motor','Erlaubt die schnellere Logger-Verbindung bei laufendem Motor.','w','Experimentell'],
'checksum bypass':['Checksummen-Prüfung abschalten','Schaltet die Prüfung der Kalibrier-Checksummen ab. Nicht nötig – dieses Tool korrigiert die Checksummen beim Speichern.','w','Nicht nötig'],
'maf sensor hack 2048kg/h':['Luftmassenmesser bis 2048 kg/h','Größerer Messbereich, z. B. für Kompressor-Umbauten. Danach LMM-Skalierung anpassen.','w','Nur mit Umbau'],
'maf sensor hack 4096kg/h':['Luftmassenmesser bis 4096 kg/h','Größerer Messbereich für starke Aufladung. Danach LMM-Skalierung anpassen.','w','Nur mit Umbau'],
'alpha/n':['Alpha/N (Last aus Drosselklappe)','Last wird aus der Drosselklappenstellung statt aus dem Luftmassenmesser berechnet – für Einzeldrosseln.','w','Nur mit Umbau'],
'boost control':['Ladedruck-Regelung','Ladedruck-Steuerung für Turbo oder Kompressor.','w','Nur mit Aufladung'],
'ignition cut limiter':['Drehzahlbegrenzer per Zündunterbrechung','Begrenzer schaltet die Zündung ab („Knallen“). Kann Kat und Motor schädigen.','e','Vorsicht'],
'launch control & rolling anti lag':['Launch Control & Anti-Lag','Startdrehzahl-Begrenzer und Anti-Lag für die Rennstrecke. Belastet Kupplung, Antrieb und Kat.','e','Rennstrecke'],
'immobilizer bypass':['Wegfahrsperre (EWS) abschalten','Nur beim Tausch des Steuergeräts sinnvoll. Der Diebstahlschutz entfällt. Mit DTC-128-Fix.','e','Diebstahlschutz aus'],
'clear immobilizer data':['EWS-Daten löschen','Löscht die Wegfahrsperren-Daten zum Neuanlernen per INPA. Nur per Bootmode-Flash!','e','Bootmode-Flash'],
'm cluster led support':['M3-Tacho-LEDs','Drehzahl-Warn-LEDs wie im E46 M3. Nur mit E46-M3-Kombiinstrument.','m','Nicht für E39'],
'custom can - olm boost gauge':['Ladedruck im Ölstand-Instrument','Ladedruck-Anzeige im Ölstand-Instrument (Bosch-Kombi). Nur mit Aufladung.','m','Nicht für E39'],
'e3x vehicle speed sensor accuracy improvement':['Genaueres Tempo-Signal (E3x)','Für ältere Tachosignale vom Differential (E36/Z3). Beim E39 kommt das Tempo meist über ABS/CAN – vorher prüfen.','m','Prüfen'],
"daniel_f. 430056 update fix":['430056-Update-Fix','Nur wenn früher eine 430056-BIN von Daniel_F geflasht war.','m','Sonderfall']};
const LBL={c_tco_min_cp:'Mindest-Kühlmitteltemperatur für die Ladedruck-Regelung',c_conf_n_max_max_td:'Zündunterbrechung am Begrenzer (0 = aus, 1 = an)',c_t_max_knk_mil:'Leuchtdauer der Klopf-Anzeige',
c_tco_max_lc_nls_ral_iga_rtd:'Max. Kühlmitteltemperatur für die Zündrücknahme',c_iga_rtd_lc_nls_ral:'Zündwinkel während Launch Control / Anti-Lag',c_pvs_min_lc_nls:'Mindest-Pedalstellung für Launch Control',
c_conf_lc:'Launch-Control-Modus (0 = aus, 1 = bei getretener Kupplung, 2 = Kupplung + Tempomat aktiviert)',c_conf_lc_iga_rtd:'Zusätzliche Zündrücknahme bei Launch Control (0 = aus, 1 = an)',c_n_max_lc:'Launch-Control-Drehzahl',c_vs_max_lc:'Launch Control aktiv bis',
c_conf_ral:'Anti-Lag (0 = aus, 1 = an)',c_pvs_min_ral:'Mindest-Pedalstellung für Anti-Lag',c_maf_fl_accin:'Last-Schwelle: Klimakompressor aus bei Vollgas',
id_icl_toil_led__n:'Warmlauf-LEDs nach Öltemperatur',id_icl_n_led__n:'Schaltblitz-LEDs nach Drehzahl','id_maf_tab__v_maf (2048kg/h)':'LMM-Kennlinie (2048 kg/h)','id_maf_tab__v_maf_1__v_maf_2 (2048kg/h)':'LMM-Kennfeld 16×16 (2048 kg/h)',
'id_maf_tab__v_maf (4096kg/h)':'LMM-Kennlinie (4096 kg/h)','id_maf_tab__v_maf_1__v_maf_2 (4096kg/h)':'LMM-Kennfeld 16×16 (4096 kg/h)',ip_cppwm_min__n__maf:'Ladedruck-Taktung',ip_cppwm_min_cat_var__n__maf:'Ladedruck-Taktung (Kat-Variante)',
id_maf_fl_ivvt__n:'Vollgas-Schwelle für VANOS',id_maf_fl_vim__n_vim:'Vollgas-Schwelle für DISA',ip_ti_fl__n__maf:'Vollgas-Anreicherung (Faktor)',ip_ti_fl__n__maf___afr:'Vollgas-Anreicherung als AFR',ip_ti_fl__n__maf___lambda:'Vollgas-Anreicherung als Lambda'};
const OP=new Set();const XC={'launch control & rolling anti lag':[17,18,19]};let TM={};
function meta(t){const d=new DOMParser().parseFromString(t,'text/xml');TM={};d.querySelectorAll('XDFTABLE,XDFCONSTANT').forEach(T=>{const u=[...T.querySelectorAll('units')].map(x=>x.textContent);TM[T.querySelector('title')?.textContent||'']={c:[...T.querySelectorAll('CATEGORYMEM')].map(x=>+x.getAttribute('category')),u:u[u.length-1]||'',d:T.querySelector('description')?.textContent.trim()||''}})}
const sets=g=>maps.map((m,i)=>[m,i]).filter(([m])=>{const t=TM[m.t];return m.pl&&t&&!t.c.includes(100)&&t.c.some(c=>g.c.includes(c))});
function setsHtml(g){const L=sets(g);if(!L.length)return'';let h='<div class="ps"><div class="hint" style="margin-bottom:4px">⚙ Einstellungen</div>';
for(const[m,i]of L){const t=TM[m.t],lb=LBL[m.t]||m.t,u=t.u&&!/^\[/.test(t.u)&&t.u!=='-'?esc(t.u):'';
if(m.r*m.c===1){const v=P(W,m,0),o=P(O,m,0);h+=`<div class="pv"><div><b>${esc(lb)}</b><div class="hint">${esc(m.t)}${Math.abs(v-o)>1e-9?` · Original ${fmt(o)}`:''}${t.d?` <button class="ib${OP.has(i)?' on':''}" data-d="${i}" aria-label="Beschreibung anzeigen">ⓘ</button>`:''}</div>${t.d?`<div class="ids"${OP.has(i)?'':' hidden'}>${esc(t.d)}</div>`:''}</div><div class="pin"><input type="number" data-m="${i}" value="${fmt(v)}" step="${res(m)}"><span>${u}</span></div></div>`}
else h+=`<div class="pv"><div><b>${esc(lb)}</b><div class="hint">${esc(m.t)} · ${m.r}×${m.c}${t.d?` <button class="ib${OP.has(i)?' on':''}" data-d="${i}" aria-label="Beschreibung anzeigen">ⓘ</button>`:''}</div>${t.d?`<div class="ids"${OP.has(i)?'':' hidden'}>${esc(t.d)}</div>`:''}</div><button data-o="${i}">Öffnen</button></div>`}
return h+'</div>'}
const AL={'immobilizer bypass dtc fix':'immobilizer bypass','m3 cluster default values':'m cluster led support','lc & ral default values':'launch control & rolling anti lag','maf based fl default values - m54b30':'maf based full load enrichment'};
const SEC=[['g','Empfohlen & unkritisch'],['w','Mit Bedacht – Umbau oder Abstimmung nötig'],['e','Vorsicht'],['m','Nicht für den E39 / Sonderfall']];
const nk=t=>{const k=t.replace(/^\s*\[(PATCH|DATA)\]\s*/i,'').trim().toLowerCase();return AL[k]||k};
const hb=h=>Uint8Array.from((h||'').match(/../g)||[],x=>parseInt(x,16));
function pp(t){const d=new DOMParser().parseFromString(t,'text/xml'),xb=Number(d.querySelector('BASEOFFSET')?.getAttribute('offset'))||0;
return[...d.querySelectorAll('XDFPATCH')].map(P=>({t:P.querySelector('title')?.textContent.trim()||'?',d:P.querySelector('description')?.textContent.trim()||'',
c:[...P.querySelectorAll('CATEGORYMEM')].map(x=>+x.getAttribute('category')),E:[...P.querySelectorAll('XDFPATCHENTRY')].map(e=>({a:xb+parseInt(e.getAttribute('address'),16),z:parseInt(e.getAttribute('datasize'),16),p:hb(e.getAttribute('patchdata')),b:e.hasAttribute('basedata')?hb(e.getAttribute('basedata')):null})).filter(e=>e.p.length===e.z&&e.a>=0&&e.a+e.z<=0x80000)})).filter(p=>p.E.length)}
function group(){const g={};for(const p of PS){const k=nk(p.t);(g[k]=g[k]||{k,P:[]}).P.push(p)}
GR=Object.values(g).map(x=>{const de=DE[x.k];return{...x,c:[...new Set(x.P.flatMap(p=>p.c).concat(XC[x.k]||[]))],n:de?.[0]||x.P[0].t.replace(/^\s*\[(PATCH|DATA)\]\s*/i,''),d:de?.[1]||x.P[0].d.slice(0,220),r:de?.[2]||'w',tg:de?.[3]||'',dt:x.P.length>1}})}
const eqb=(x,B,a)=>x&&x.every((v,i)=>v===B[a+i]);
function est(g){let on=0,off=0,n=0;const C=g.P.filter(p=>/^\s*\[PATCH\]/i.test(p.t));for(const p of(C.length?C:g.P))for(const e of p.E){n++;if(eqb(e.p,W,e.a))on++;else if(e.b?eqb(e.b,W,e.a):O.subarray(e.a,e.a+e.z).every((v,i)=>v===W[e.a+i]))off++}return on===n?1:off===n?0:-1}
const isOrig=g=>g.P.every(p=>p.E.every(e=>O.subarray(e.a,e.a+e.z).every((v,i)=>v===W[e.a+i])));
function setG(g,on){for(const p of g.P)for(const e of p.E)W.set(on?e.p:(e.b||O.subarray(e.a,e.a+e.z)),e.a)}
const host=document.getElementById('x4')||document.querySelector('main'),sec=document.createElement('section');sec.className='cd';sec.id='plc';
sec.innerHTML=`<h2>🧩 Community-Patchliste (MS4X) <small>Jede Maßnahme einzeln ein- oder ausschalten</small></h2>
<div class="hint" id="pn2">Patchliste wird geladen …</div>
<details><summary class="hint">Andere Version der Patchliste verwenden</summary><div class="row" style="margin-top:8px"><label class="fi">📄 XDF wählen<input type="file" id="pf" accept="*/*"></label><button id="pr0" style="display:none">↺ Eingebaute Liste</button></div>
<div class="hint" style="margin-top:6px">Quelle: MS4x Dev Team, <a href="https://www.ms4x.net/wiki/TunerPro_MS43_Community_Patchlist" style="color:var(--a)">MS4X-Wiki</a>. Nur für Software 430069.</div></details>
<div id="pl"></div>`;host.append(sec);
function render(){const el=$('pl');if(!PS.length){el.innerHTML='';return}
if(!O){el.innerHTML='<div class="hint" style="margin-top:10px">Die Schalter erscheinen, sobald deine BIN geladen ist.</div>';return}
if(ver(O)!=='430069'){el.innerHTML='<div class="wl"><div class="e">Die Patchliste funktioniert nur mit einer 512-KB-BIN mit Software 430069.</div></div>';return}
let h='';for(const[r,tt]of SEC){const L=GR.map((g,i)=>[g,i]).filter(([g])=>g.r===r);if(!L.length)continue;h+=`<h3>${tt}</h3>`;
for(const[g,i]of L){const s=est(g),ch=!isOrig(g),pre=s===1&&!ch;h+=`<div class="pr2"><div><b>${esc(g.n)}</b><div class="hint">${esc(g.d)}</div><div class="tg2">${g.tg?`<span class="${r}">${esc(g.tg)}</span>`:''}${g.dt?'<span>mit Standardwerten</span>':''}${s<0?'<span class="w">teilweise aktiv</span>':''}${ch?'<span class="g">geändert</span>':''}${pre?'<span>schon so in deiner BIN</span>':''}</div></div><label class="sw"${pre?' style="opacity:.45"':''}><input type="checkbox" data-g="${i}"${s===1?' checked':''}${pre?' disabled':''}><span></span></label></div>${s!==0?setsHtml(g):(sets(g).length?`<div class="hint" style="margin:0 0 6px">⚙ ${sets(g).length} Einstellwert${sets(g).length>1?'e':''} – erscheinen nach dem Einschalten</div>`:'')}`}}
el.innerHTML=h+'<div class="hint" style="margin-top:10px">Patches ändern Programmcode – beim Speichern werden alle Checksummen automatisch korrigiert.</div>';
el.querySelectorAll('input[data-g]').forEach(c=>{if(est(GR[+c.dataset.g])<0)c.indeterminate=true})}
function merge(){if(!PT)return;const base=maps.filter(m=>!m.pl),add=parse(PT).filter(m=>!base.some(b=>b.t===m.t)).map(m=>(m.pl=1,m));maps=base.concat(add);list()}
const KN=K+'pn';
/* own = Name einer selbst gewählten XDF; ohne own gilt die mitgelieferte Liste (patchlist.xdf) */
function load(t,own){const n=pp(t);if(!n.length){st('In dieser XDF sind keine Patches');return false}
PS=n;meta(t);PT=t;group();const v=t.match(/<fileversion>([^<]*)/)?.[1];
$('pn2').textContent=`${own?'Eigene Datei: '+own:'✓ Eingebaut: MS4X Community Patchlist'}${v?' v'+v:''} · ${PS.length} Patches`;
$('pr0').style.display=own?'':'none';merge();ui();return true}
async function builtin(){try{const r=await fetch('patchlist.xdf');if(!r.ok)throw r.status;load(await r.text())}catch(e){$('pn2').textContent='Eingebaute Patchliste nicht lesbar – bitte unten eine XDF wählen.'}}
$('pf').onchange=async e=>{const f=e.target.files[0];if(!f)return;const t=await f.text();if(load(t,f.name))try{localStorage[KP]=t;localStorage[KN]=f.name}catch(x){st('Speicher voll: '+x.message)}};
$('pr0').onclick=()=>{localStorage.removeItem(KP);localStorage.removeItem(KN);builtin()};
$('pl').onclick=e=>{const d=e.target.closest('[data-d]');if(d){const i=+d.dataset.d,x=d.closest('.pv').querySelector('.ids');x.hidden=!x.hidden;x.hidden?OP.delete(i):OP.add(i);d.classList.toggle('on',!x.hidden);return}const b=e.target.closest('[data-o]');if(b)pick(+b.dataset.o)};
$('pl').onchange=e=>{const c=e.target;if(c.dataset.m!=null&&O){const m=maps[+c.dataset.m],r=inv(m,+String(c.value).replace(',','.'));if(isFinite(r)){setRaw(m,0,r);save(false);ui();render();st(`${LBL[m.t]||m.t}: ${fmt(P(W,m,0))}`)}return}if(c.dataset.g==null||!O)return;const g=GR[+c.dataset.g],on=c.checked;
if(on&&g.r==='e'&&!confirm(`${g.n}\n\n${g.d}\n\nWirklich einschalten?`)){c.checked=false;return}
if(on&&g.r==='m'&&!confirm(`${g.n}: ${g.tg}.\n\n${g.d}\n\nTrotzdem einschalten?`)){c.checked=false;return}
setG(g,on);save(false);ui();render();st(`${g.n}: ${on?'eingeschaltet':'ausgeschaltet'}`)};
const _w=warns;window.warns=function(){_w();if(!O||!GR.length||!$('wn'))return;const A=GR.filter(g=>!isOrig(g)&&est(g)!==0);if(!A.length)return;
$('wn').insertAdjacentHTML('beforeend',A.map(g=>`<div class="${g.r==='e'?'w':g.r==='m'?'w':'g'}">Patch aktiv: ${esc(g.n)}${g.tg?' – '+esc(g.tg):''}</div>`).join(''));
if(A.some(g=>g.r==='e'||g.r==='m')&&$('stc').className===''){$('stc').className='w';$('stc').querySelector('.ic').textContent='⚠️';$('sth').textContent='Achtung – bitte prüfen'}};
const _sx=setXdf;window.setXdf=t=>{_sx(t);merge();render()};
const _ui=ui;window.ui=()=>{_ui();render()};
/* Version 1.0 speicherte die Liste ohne Namen – die mitgelieferte ersetzt sie */
if(localStorage[KP]&&localStorage[KN])load(localStorage[KP],localStorage[KN])||builtin();else{localStorage.removeItem(KP);builtin()}
})();
