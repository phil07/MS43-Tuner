/* MS43 Sim: MS4X Community-Patchliste – jede Maßnahme einzeln per Schalter (liest XDFPATCH aus der Patchlisten-XDF) */
(()=>{
let PN='',PSW='',hol='',PM=null,PT='',PS=[],GR=[],PG=[],TK=[];
const cs=document.createElement('style');cs.textContent=`
.sw{position:relative;width:54px;height:32px;flex:none;display:inline-block}.sw input{opacity:0;width:0;height:0;position:absolute}
.sw span{position:absolute;inset:0;border-radius:99px;background:#34373d;transition:.2s;cursor:pointer}
.sw span::before{content:'';position:absolute;width:26px;height:26px;left:3px;top:3px;border-radius:50%;background:#fff;transition:.2s}
.sw input:checked+span{background:#4f9d7a}.sw input:checked+span::before{transform:translateX(22px)}
.sw input:indeterminate+span{background:var(--wa)}.sw input:indeterminate+span::before{transform:translateX(11px)}
.pr2{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--ln)}
.pr2 b{font-weight:500}.pr2 .hint{margin-top:2px}
.tg2{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.tg2 span{font-size:11px;padding:2px 9px;border-radius:6px;background:rgba(255,255,255,.05);color:var(--m)}
.pr2{align-items:flex-start}.pr2:has(+.ps){border:0;padding-bottom:4px}.pr2>div{min-width:0}
.ps{margin:8px 0 14px;padding:2px 14px;border-radius:12px;background:var(--p)}.ps .cap{padding:12px 0 8px;font-size:12.5px;color:var(--m)}
.pv{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 0;border-top:1px solid var(--ln)}.pv>div:first-child{min-width:0;overflow-wrap:anywhere}.pv b{display:block;font-size:14.5px;font-weight:500}
.pv:not(.go){flex-wrap:wrap}.pv:not(.go)>div:first-child{flex:1 1 100%}.ps .pin{width:100%}.ps .pin input{flex:1;min-width:0;width:auto;text-align:left;padding:10px 14px}.ps .pin span:empty{display:none}.pv.go{cursor:pointer}.pv.go>button{flex:none;border:0;background:none;padding:0;width:44px;min-height:44px;margin-right:-12px;color:var(--m)}
.pin{display:flex;gap:6px;align-items:center;flex:none}.pin input{width:96px;background:var(--p);color:var(--t);border:1px solid var(--b);border-radius:10px;padding:8px;font:inherit;text-align:right}.pin span{font-size:12px;color:var(--m);min-width:34px}
.ib{min-height:34px;width:34px;padding:0;border-radius:50%;margin-left:4px;vertical-align:middle;border:0;color:var(--m)}.ib.on{color:var(--a)}
.ids{margin-top:6px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,.04);font-size:12.5px;color:var(--t);white-space:pre-line}
.tg2 .g{background:rgba(121,194,160,.1);color:var(--ok)}.tg2 .w{background:rgba(222,176,106,.11);color:var(--wa)}.tg2 .e{background:rgba(229,128,128,.12);color:var(--er)}
.kf{display:flex;gap:8px;margin-top:8px;font-size:13px;line-height:1.45;color:var(--wa)}.kf svg{flex:none;width:17px;height:17px;margin-top:1px}
#pl h3{color:var(--a);margin:26px 0 0}`;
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
'id_maf_tab__v_maf (4096kg/h)':'LMM-Kennlinie (4096 kg/h)','id_maf_tab__v_maf_1__v_maf_2 (4096kg/h)':'LMM-Kennfeld 16×16 (4096 kg/h)',ip_cam_sp_tco_2_in_pl__n__maf_iv:'VANOS Einlass · Teillast',ip_cam_sp_tco_2_ex_pl__n__maf_iv:'VANOS Auslass · Teillast',ip_cppwm_min__n__maf:'Ladedruck-Taktung',ip_cppwm_min_cat_var__n__maf:'Ladedruck-Taktung (Kat-Variante)',
id_maf_fl_ivvt__n:'Vollgas-Schwelle für VANOS',id_maf_fl_vim__n_vim:'Vollgas-Schwelle für DISA',ip_ti_fl__n__maf:'Vollgas-Anreicherung (Faktor)',ip_ti_fl__n__maf___afr:'Vollgas-Anreicherung als AFR',ip_ti_fl__n__maf___lambda:'Vollgas-Anreicherung als Lambda'};
const OP=new Set();const XC={'launch control & rolling anti lag':[17,18,19]};let TM={};
function meta(t){const d=new DOMParser().parseFromString(t,'text/xml');TM={};d.querySelectorAll('XDFTABLE,XDFCONSTANT').forEach(T=>{const u=[...T.querySelectorAll('units')].map(x=>x.textContent);TM[T.querySelector('title')?.textContent||'']={c:[...T.querySelectorAll('CATEGORYMEM')].map(x=>+x.getAttribute('category')),u:u[u.length-1]||'',d:T.querySelector('description')?.textContent.trim()||''}})}
const sets=g=>g.T?g.T.map(i=>[maps[i],i]):maps.map((m,i)=>[m,i]).filter(([m])=>{const t=TM[m.t];return m.pl&&t&&!t.c.includes(100)&&t.c.some(c=>g.c.includes(c))});
function setsHtml(g){const L=sets(g);if(!L.length)return'';let h=`<div class="ps"><div class="cap">${g.T?'Kennfelder':'Einstellungen'}</div>`;
for(const[m,i]of L){const t=TM[m.t]||{u:'',d:''},lb=LBL[m.t]||fv(m)?.[1]||m.t,u=t.u&&!/^\[/.test(t.u)&&t.u!=='-'?esc(t.u):'';
if(m.r*m.c===1){const v=P(W,m,0),o=P(O,m,0);h+=`<div class="pv"><div><b>${esc(lb)}</b><div class="hint">${esc(m.t)}${Math.abs(v-o)>1e-9?` · Original ${fmt(o)}`:''}${t.d?` <button class="ib${OP.has(i)?' on':''}" data-d="${i}" aria-label="Beschreibung anzeigen">${I('info')}</button>`:''}</div>${t.d?`<div class="ids"${OP.has(i)?'':' hidden'}>${esc(t.d)}</div>`:''}</div><div class="pin"><input type="number" data-m="${i}" value="${fmt(v)}" step="${res(m)}"><span>${u}</span></div></div>`}
else{const c=nch(m);h+=`<div class="pv go" data-o="${i}"><div><b>${esc(lb)}</b><div class="hint">${g.T?'':esc(m.t)+' · '}${m.r}×${m.c}${c?` · ${c} ${c===1?'Wert':'Werte'} geändert`:''}${t.d?` <button class="ib${OP.has(i)?' on':''}" data-d="${i}" aria-label="Beschreibung anzeigen">${I('info')}</button>`:''}</div>${t.d?`<div class="ids"${OP.has(i)?'':' hidden'}>${esc(t.d)}</div>`:''}</div><button aria-label="${esc(lb)} öffnen">${I('next')}</button></div>`}}
return h+'</div>'}
/* nur in der MS42-Liste */
Object.assign(DE,{'m5 cluster led support':['M5-Tacho-LEDs','Drehzahl-Warn-LEDs mit den Werten für das E39-M5-Kombiinstrument. Schließt die M3-Werte aus.','m','Nur mit M5-Kombi'],
'checksum bypass (full)':['Alle Checksummen-Prüfungen abschalten','Schaltet alle drei Prüfungen im Steuergerät ab. Nicht nötig – die App korrigiert die Checksummen beim Speichern.','w','Nicht nötig'],
'force bank 1 injection tables':['Einspritz-Kennfelder von Bank 1 für beide Bänke','Für die Abstimmung: Es gilt nur noch das Teillast-Kennfeld von Bank 1.','w','Abstimmung nötig']});
Object.assign(LBL,{c_conf_n_max_td:'Zündunterbrechung am Begrenzer (0 = aus, 1 = an)',c_n_max_td_ofs:'Abstand der Zündunterbrechung zum Begrenzer',c_tco_max_iga_rtd_lc_nls_ral:LBL.c_tco_max_lc_nls_ral_iga_rtd});
const AL={'immobilizer bypass dtc fix':'immobilizer bypass','m3 cluster default values':'m cluster led support','lc & ral default values':'launch control & rolling anti lag','maf based fl default values - m54b30':'maf based full load enrichment',
'm cluster led support':['m cluster led support','m5 cluster led support'],'m3 cluster led mod default values':'m cluster led support','m5 cluster led mod default values':'m5 cluster led support','map reduction force cold maps':'map reduction','deceleration maps over cruise switch':'fuel cut table switch over cruise control'};
const SEC=[['t','Abstimmung'],['g','Empfohlen & unkritisch'],['w','Mit Bedacht – Umbau oder Abstimmung nötig'],['e','Vorsicht'],['m','Nicht für den E39 / Sonderfall']];
const nk=t=>{const k=t.replace(/^\s*\[(PATCH|DATA)\]\s*/i,'').trim().toLowerCase();return AL[k]||k};
const hb=h=>Uint8Array.from((h||'').match(/../g)||[],x=>parseInt(x,16));
function pp(t){const d=new DOMParser().parseFromString(t,'text/xml'),xb=Number(d.querySelector('BASEOFFSET')?.getAttribute('offset'))||0;
return[...d.querySelectorAll('XDFPATCH')].map(P=>({t:P.querySelector('title')?.textContent.trim()||'?',d:P.querySelector('description')?.textContent.trim()||'',
c:[...P.querySelectorAll('CATEGORYMEM')].map(x=>+x.getAttribute('category')),E:[...P.querySelectorAll('XDFPATCHENTRY')].map(e=>({a:xb+parseInt(e.getAttribute('address'),16),z:parseInt(e.getAttribute('datasize'),16),p:hb(e.getAttribute('patchdata')),b:e.hasAttribute('basedata')?hb(e.getAttribute('basedata')):null})).filter(e=>e.p.length===e.z&&e.a>=0&&e.a+e.z<=0x80000)})).filter(p=>p.E.length)}
/* MS42: Die Ladedruck-Anzeige erweitert den Code der M3-Tacho-LEDs. Beides zu einem Schalter zusammenfassen, sonst fehlt ihr die Grundlage */
function olm(){const A=PS.find(p=>/M Cluster LED Support/i.test(p.t)),B=PS.find(p=>/OLM Boost/i.test(p.t)),b=B?.E[0],i=A?A.E.findIndex(a=>b&&B.E.length===1&&b.a>a.a&&b.a<a.a+a.z&&a.b&&b.a+b.z>a.a+a.z):-1;if(i<0)return;
const a=A.E[i],z=b.a+b.z-a.a,p=new Uint8Array(z),q=new Uint8Array(z).fill(255);p.set(a.p);p.set(b.p,b.a-a.a);q.set(a.b);B.E=[...A.E.filter((x,k)=>k!==i),{a:a.a,z,p,b:q},...PS.filter(p=>/M3 Cluster/i.test(p.t)).flatMap(p=>p.E)];B.mit=1}
function group(){const g={};const m5=PS.some(p=>/M5 Cluster/i.test(p.t));olm();for(const p of PS)for(const k of[].concat(nk(p.t))){if(k==='m5 cluster led support'&&!m5)continue;(g[k]=g[k]||{k,P:[]}).P.push(p)}
PG=Object.values(g).map(x=>{const de=DE[x.k];return{...x,c:[...new Set(x.P.flatMap(p=>p.c).concat(XC[x.k]||[]))],n:de?.[0]||x.P[0].t.replace(/^\s*\[(PATCH|DATA)\]\s*/i,''),d:(de?.[1]||x.P[0].d.slice(0,220))+(x.P[0].mit?' Enthält die M3-Tacho-LEDs.':''),r:de?.[2]||'w',tg:de?.[3]||'',dt:x.P.length>1}});TK=[];link()}
/* Abstimmungen hängen an BIN und XDF: nur neu berechnen, wenn sich eins davon ändert */
function all(){if(TK[0]!==O||TK[1]!==maps||!TK.length){TK=[O,maps];GR=(O?tuneGroups():[]).concat(PG)}}
const eqb=(x,B,a)=>x&&x.every((v,i)=>v===B[a+i]);
/* Überschneidungen: Manche Patches schreiben an dieselbe Stelle.
   low räumt nur Platz frei, den z. B. der Logger-Patch danach belegt: fremde Bytes zählen dort nicht und bleiben unberührt.
   Alle anderen überschneidenden Patches schließen sich gegenseitig aus. */
const LOW='remove deprecated launch control',hits=(g,h)=>g.P.some(p=>p.E.some(a=>h.P.some(q=>q.E.some(b=>a.a<b.a+b.z&&b.a<a.a+a.z))));
function link(){for(const g of PG){g.low=g.k===LOW;g.X=PG.filter(h=>h!==g&&hits(g,h))}}
const main=g=>{const C=g.P.filter(p=>/^\s*\[PATCH\]/i.test(p.t));return C.length?C:g.P};
/** Bytes, die anderen eingeschalteten Patches gehören */
function taken(g){const S=new Set();for(const h of g.X||[])if(!h.low&&est(h)===1)for(const p of h.P)for(const e of p.E)for(let k=0;k<e.z;k++)S.add(e.a+k);return S}
const same2=(x,e,T)=>{for(let k=0;k<e.z;k++)if(!(T&&T.has(e.a+k))&&x[k]!==W[e.a+k])return false;return true},org=e=>O.subarray(e.a,e.a+e.z);
function est(g){let on=0,off=0,n=0;const T=g.low?taken(g):null;for(const p of main(g))for(const e of p.E){n++;if(same2(e.p,e,T))on++;else if(same2(e.b||org(e),e,T))off++}return on===n?1:off===n?0:-1}
/** Ist Patch k in BIN B eingespielt? */
window.patchIn=(k,B)=>{const g=PG.find(g=>g.k===k);return!!g&&!!B&&main(g).every(p=>p.E.every(e=>eqb(e.p,B,e.a)))};
const isOrig=g=>{const T=g.low?taken(g):null;return g.P.every(p=>p.E.every(e=>same2(org(e),e,T)))};
function put(g,on){const T=taken(g);for(const p of g.P)for(const e of p.E){const x=on?e.p:(e.b||org(e));for(let k=0;k<e.z;k++)if(!T.has(e.a+k))W[e.a+k]=x[k]}}
/** Schalten. Liefert die Namen der Patches, die dafür mit geändert wurden */
function setG(g,on){const L=[];if(on&&!g.low)for(const h of g.X||[]){
if(h.low){if(main(h).some(p=>p.E.some(e=>e.b&&eqb(e.b,W,e.a)))){put(h,1);L.push('alte Launch Control entfernt')}}
else if(est(h)!==0){put(h,0);L.push(h.n+' ausgeschaltet')}}
put(g,on);return L}
/* Patches, die Kennfelder stilllegen: Das Steuergerät liest danach andere Tabellen (Quelle: MS4X-Wiki, Community Patchlist).
   m = Kennfelder, die dann nicht mehr benutzt werden */
const STILL={'map reduction':{m:/^ip_(ti|iga|cam_sp)_tco_2_|^ip_iga_ron_9[18]_pl_ivvt/,s:'Das Steuergerät liest nur noch die Kaltmotor-Kennfelder (tco_1).'},
'maf based full load enrichment':{m:/^ip_ti_fl__n$/,s:'Der Patch benutzt sein eigenes Vollgas-Kennfeld (Drehzahl × Last).'},
'maf sensor hack 2048kg/h':{m:/^id_maf_tab__v_maf(_1__v_maf_2)?$/,s:'Der Patch hat eine eigene LMM-Kennlinie.'},'maf sensor hack 4096kg/h':{m:/^id_maf_tab__v_maf(_1__v_maf_2)?$/,s:'Der Patch hat eine eigene LMM-Kennlinie.'},
'alpha/n':{m:/^id_maf_tab__v_maf(_1__v_maf_2)?$/,s:'Der Luftmassenmesser wird nicht mehr benutzt.'}};
const nam=m=>LBL[m.t]||fv(m)?.[1]||m.t,kurz=L=>L.slice(0,4).join(', ')+(L.length>4?` und ${L.length-4} weitere`:'');
/** Was Patch g stilllegt: eingeschaltete Abstimmungen und selbst geänderte Kennfelder */
function legt(g){const r=!g.T&&STILL[g.k];if(!r)return[];const A=GR.filter(t=>t.T&&!t.no&&est(t)!==0&&t.T.some(i=>r.m.test(maps[i].t))),M=new Set(A.flatMap(t=>t.T));return A.map(t=>t.n).concat(maps.filter((m,i)=>!m.pl&&!M.has(i)&&r.m.test(m.t)&&!same(m)).map(nam))}
/** aktive Patches, die Abstimmung g wirkungslos machen */
const durch=g=>g.T?PG.filter(h=>STILL[h.k]&&est(h)===1&&g.T.some(i=>STILL[h.k].m.test(maps[i].t))):[];
/** Hinweis am Schalter */
function konf(g,s){if(g.T){const D=durch(g).map(h=>`„${h.n}“`).join(' und ');return!D||g.no?'':s?`Wirkt gerade nicht, weil ${D} eingeschaltet ist.`:`Bringt nichts, solange ${D} eingeschaltet ist.`}
const L=s<0?[]:legt(g);return L.length?`${s?'Macht wirkungslos':'Würde wirkungslos machen'}: ${kurz(L)}. ${STILL[g.k].s}`:''}
/** für Startseite und Fahrt: [Patch, Betroffenes, ändert es das Ergebnis der Simulation?] */
window.stillgelegt=()=>{if(!O||!GR.length)return[];return PG.filter(g=>STILL[g.k]&&est(g)===1).map(g=>[g.n,legt(g),maps.some(m=>!m.pl&&/^ip_iga_ron_98_pl_ivvt|^ip_ti_fl__n$/.test(m.t)&&STILL[g.k].m.test(m.t)&&!same(m))]).filter(x=>x[1].length)};
/** Eigene Werte, die beim Schalten verloren gehen: weder Original noch von einem Patch gesetzt. Liefert Anzahl und Namen */
function eigen(g,on,S=new Set(),top=true){const T=taken(g),F=new Map();for(const h of g.X||[])if(est(h)!==0)for(const p of h.P)for(const e of p.E)for(let k=0;k<e.z;k++)F.set(e.a+k,e.p[k]);
for(const p of g.P)for(const e of p.E){const x=on?e.p:(e.b||org(e));for(let k=0;k<e.z;k++){const a=e.a+k,w=W[a];if(!T.has(a)&&w!==x[k]&&w!==O[a]&&w!==e.p[k]&&!(e.b&&w===e.b[k])&&F.get(a)!==w)S.add(a)}}
if(on&&!g.low)for(const h of g.X||[])if(!h.low&&est(h)!==0)eigen(h,0,S,false);
if(!top||!S.size)return{n:0,L:[]};let n=0;const L=[],R=new Set(S);for(const m of maps){const o=off(m,0),z=m.r*m.c*m.b,c=new Set();for(const a of R)if(a>=o&&a<o+z)c.add(Math.floor((a-o)/m.b)),R.delete(a);if(c.size){n+=c.size;L.push(nam(m))}}
if(R.size){n+=R.size;L.push('Programmcode')}return{n,L}}
const host=document.getElementById('x4')||document.querySelector('main'),sec=document.createElement('section');sec.className='cd';sec.id='plc';
sec.innerHTML=`<h2>Patches <small>Abstimmung und MS4X-Community-Patches, einzeln schaltbar</small></h2>
<div class="hint" id="pn2">Patchliste wird geladen …</div>
<details><summary class="hint">Andere Version der Patchliste verwenden</summary><div class="row" style="margin-top:8px"><label class="fi">${I('file')}XDF wählen<input type="file" id="pf" accept="*/*"></label><button id="pr0" style="display:none">Eingebaute Liste</button></div>
<div class="hint" style="margin-top:6px">Quelle: MS4x Dev Team, MS4X-Wiki: <a href="https://www.ms4x.net/wiki/TunerPro_MS43_Community_Patchlist" style="color:var(--a)">MS43 (430069)</a>, <a href="https://www.ms4x.net/wiki/TunerPro_MS42_Community_Patchlist" style="color:var(--a)">MS42 (0110C6)</a>.</div></details>
<div id="pl"></div>`;host.append(sec);
function render(){all();window.limiter?.();const el=$('pl');if(!GR.length&&!PS.length){el.innerHTML='';return}
if(!O){el.innerHTML='<div class="hint" style="margin-top:10px">Die Schalter erscheinen, sobald deine BIN geladen ist.</div>';return}
const bad=!gilt();$('pn2').hidden=bad;let h='';for(const[r,tt]of SEC){const L=GR.map((g,i)=>[g,i]).filter(([g])=>g.r===r&&(r==='t'||!bad));if(!L.length){if(r==='t'&&!maps.some(m=>!m.pl))h+=`<h3>${tt}</h3><div class="hint" style="margin-top:8px">Erscheint, sobald die Kennfeld-XDF geladen ist.</div>`;continue}h+=`<h3>${tt}${r==='t'&&engine()?` für den ${engine().n}${engine().u?` (${engine().u})`:''}`:''}</h3>`;
for(const[g,i]of L){const s=g.no?0:est(g),kf=konf(g,s),ch=!g.no&&!isOrig(g),pre=!g.no&&s===1&&!ch;h+=`<div class="pr2"><div><b>${esc(g.n)}</b><div class="hint">${esc(g.d)}</div>${g.no?`<div class="hint" style="color:var(--wa);margin-top:6px">${esc(g.no)}</div>`:''}${kf?`<div class="kf">${I('alert')}<span>${esc(kf)}</span></div>`:''}<div class="tg2">${g.tg?`<span class="${g.tw?'w':r}">${esc(g.tg)}</span>`:''}${g.dt?'<span>mit Standardwerten</span>':''}${s<0?'<span class="w">teilweise aktiv</span>':''}${ch?'<span class="g">geändert</span>':''}${pre?'<span>schon so in deiner BIN</span>':''}</div></div><label class="sw"${pre||g.no?' style="opacity:.45"':''}><input type="checkbox" data-g="${i}"${s===1?' checked':''}${pre||g.no?' disabled':''}><span></span></label></div>${s!==0?setsHtml(g):(!g.T&&sets(g).length?`<div class="hint" style="margin:0 0 6px">${sets(g).length} Einstellwert${sets(g).length>1?'e':''} – erscheinen nach dem Einschalten</div>`:'')}`}}
if(bad)h+='<div class="wl" style="margin-top:16px"><div class="e">'+(PN&&PSW&&PSW!==bsw()?`Deine eigene Patchliste ist für Software ${PSW}, die BIN hat ${bsw()||'eine unbekannte Software'}.`:/^43X/.test(bsw())?'MS43X hat die Funktionen der Patchliste schon eingebaut, zum Beispiel Launch Control und Ladedruckregelung. Einstellen lassen sie sich unter Kennfelder.':is41(O)?'Für das MS41 gibt es bei MS4X keine Patchliste. Kennfelder ändern geht trotzdem.':'Community-Patches gibt es nur für eine 512-KB-BIN mit Software 430069 (MS43) oder 0110C6 (MS42).')+'</div></div>';
el.innerHTML=h+'<div class="hint" style="margin-top:10px">Abstimmungen ändern nur Kennfelder, die MS4X-Patches auch Programmcode. Beim Speichern werden alle Checksummen automatisch korrigiert.</div>';
el.querySelectorAll('input[data-g]').forEach(c=>{if(est(GR[+c.dataset.g])<0)c.indeterminate=true})}
function merge(){if(!PT)return;const base=maps.filter(m=>!m.pl),add=(PM||(PM=parse(PT))).filter(m=>!base.some(b=>b.t===m.t)).map(m=>(m.pl=1,m));maps=base.concat(add);list()}
/* own = Name einer selbst gewählten XDF; ohne own gilt die mitgelieferte Liste (patchlist.xdf) */
function load(t,own){const n=pp(t);if(!n.length){st('In dieser XDF sind keine Patches');return false}
PN=own||'';PSW=xsw(t);PS=n;meta(t);PT=t;PM=null;group();const v=t.match(/<fileversion>([^<]*)/)?.[1];
$('pn2').textContent=`${own?'Eigene Datei: '+own:'Eingebaut'}${v?' v'+v:''}${PSW?` für ${geraet(PSW)}`:''} · ${PS.length} Patches`;
$('pr0').style.display=own?'':'none';merge();ui();return true}
/* Welche der eingebauten Listen gebraucht wird, sagt die BIN; Programm-Patches dürfen nie auf das andere Steuergerät */
const datei=()=>is42(O)?'patchlist42.xdf':'patchlist.xdf',gilt=()=>!!O&&O.length===0x80000&&(PSW?PSW===bsw():ver(O)==='430069')&&(ver(O)==='430069'||is42(O));
const passend=()=>{if(!PN&&PSW&&O&&PSW!==bsw()&&(is42(O)||ver(O)==='430069')&&hol!==datei())builtin()};
async function builtin(){const f=datei();hol=f;try{const r=await fetch(f);if(!r.ok)throw r.status;const t=await r.text();if(f===datei())load(t)}catch(e){$('pn2').textContent='Eingebaute Patchliste nicht lesbar – bitte unten eine XDF wählen.'}finally{if(hol===f)hol=''}passend()}
$('pf').onchange=async e=>{const f=e.target.files[0];if(!f)return;const t=await f.text();e.target.value='';if(load(t,f.name))DB.set({p:t,pn:f.name}).catch(full)};
$('pr0').onclick=()=>{DB.set({p:null,pn:null}).catch(full);builtin()};
$('pl').onclick=e=>{const d=e.target.closest('[data-d]');if(d){const i=+d.dataset.d,x=d.closest('.pv').querySelector('.ids');x.hidden=!x.hidden;x.hidden?OP.delete(i):OP.add(i);d.classList.toggle('on',!x.hidden);return}const b=e.target.closest('[data-o]');if(b)pick(+b.dataset.o)};
$('pl').onchange=e=>{const c=e.target;if(c.dataset.m!=null&&O){const m=maps[+c.dataset.m],r=inv(m,+String(c.value).replace(',','.'));if(isFinite(r)){setRaw(m,0,r);save();ui();render();st(`${LBL[m.t]||m.t}: ${fmt(P(W,m,0))}`)}return}if(c.dataset.g==null||!O)return;const g=GR[+c.dataset.g],on=c.checked;
/* eine Rückfrage für alles: Risiko, Voraussetzung, Verlust eigener Werte */
const ei=eigen(g,on),Q=[];if(on&&g.r==='e')Q.push(g.d);if(on&&g.r==='m')Q.push(g.tg+'.',g.d);if(on&&g.q)Q.push(g.q);
if(ei.n)Q.push(`${ei.n===1?'1 eigener Wert wird':ei.n+' eigene Werte werden'} ${on?'überschrieben':'zurückgesetzt'}: ${kurz(ei.L)}. Mit „Rückgängig“ holst du ${ei.n===1?'ihn':'sie'} zurück.`);
if(Q.length&&!confirm(`${g.n}\n\n${Q.join('\n\n')}\n\n${on?(g.r==='m'?'Trotzdem einschalten?':'Einschalten?'):'Ausschalten?'}`)){render();return}
const L=setG(g,on);save();ui();render();st(`${g.n}: ${on?'eingeschaltet':'ausgeschaltet'}${L.length?' · '+L.join(' · '):''}${on&&konf(g,est(g))?' · Achtung, siehe Hinweis am Schalter':''}`)};
const _w=warns;window.warns=function(){_w();all();if(!O||!GR.length||!$('wn'))return;const A=GR.filter(g=>!g.no&&!isOrig(g)&&est(g)!==0);const SG=stillgelegt();for(const[n,L]of SG)$('wn').insertAdjacentHTML('beforeend',`<div class="w">„${esc(n)}“ macht wirkungslos: ${esc(kurz(L))}. Eins von beiden ausschalten.</div>`);if(!A.length&&!SG.length)return;$('st').textContent=sumT(NM,A.filter(g=>!g.T).length);
$('wn').insertAdjacentHTML('beforeend',A.map(g=>{const h=!g.T&&est(g)<0;return`<div class="${h||g.r==='e'||g.r==='m'?'w':'g'}">${h?'Patch nur teilweise aktiv: '+esc(g.n)+'. Bitte aus- und wieder einschalten.':(g.T?'Abstimmung':'Patch')+' aktiv: '+esc(g.n)+(g.tg?' – '+esc(g.tg):'')}</div>`}).join(''));
if(SG.length||A.some(g=>g.r==='e'||g.r==='m'||(!g.T&&est(g)<0))&&$('stc').className===''){$('stc').className='w';$('stc').querySelector('.ic').innerHTML=I('alert');$('sth').textContent='Achtung – bitte prüfen'}
/* Wichtiges zuerst: kritisch, Achtung, dann der Rest in bisheriger Reihenfolge */
const rg=x=>x.classList.contains('e')?0:x.classList.contains('w')?1:2,wn=$('wn'),K=[...wn.children];wn.append(...K.map((x,i)=>[rg(x),i,x]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]))};
const _sx=setXdf;window.tuneState=()=>{all();return GR.filter(g=>g.T).map(g=>({n:g.n,felder:g.P[0].E.length,an:est(g),no:g.no}))};
window.nachXdf=()=>{merge();ui()};window.setXdf=t=>{if(!_sx(t))return false;merge();render();return true};
/* Schalterliste nur zeichnen, wenn sie zu sehen ist; sonst beim Öffnen des Bereichs */
let alt=true;const _ui=ui;window.ui=()=>{_ui();passend();if(!window.TAB||TAB==='p'){render();alt=false}else alt=true};window.patchShow=()=>{if(alt){render();alt=false}};
READY.then(async()=>{const[t,n]=await Promise.all([DB.get('p'),DB.get('pn')]).catch(()=>[]);if(!(t&&n&&load(t,n)))await builtin()});
})();
