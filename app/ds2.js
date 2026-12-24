/* BMW-Diagnose über DS2 (wie INPA): K+DCAN-Kabel oder Bluetooth-Stecker mit Deep-OBD-Firmware. Liest nur, schreibt nichts ins Steuergerät.
   Rahmen und Leitung macht Android (Ds2.java); hier stehen Befehle und Bedeutung der Bytes.
   Fehlerspeicher: Speicher lesen mit Befehl 06; Aufbau in allen geprüften 430069-/43X001-BINs gleich (162 Fehlerpfade).
   Messwerte: Befehl 0B B0 aus dem Patch „Mehr Logger-Werte“ (MS4X), 86-Byte-Antwort, höherwertiges Byte zuerst. */
window.DS2=(()=>{
/* je Fehlerpfad: BMW-Code (1 Byte), dann P-Code für zu hoch, zu niedrig, kein Signal, unplausibel */
const FP=('080103010201020102 530339033903390335 410340034003400341 120365036503650366 D60500050005000500 7A0198019701970197 0B2185218421842184 113199319931993199 0A0118011701170117 '+
'10111E111F01110111 0E0113011201120112 0C0116011601160116 0F1515151515151515 0D2185218321832183 960132013101340134 CA2177217821781314 CB2179218021801314 BA0136013601360136 '+
'970152015101540154 BB0156015601560156 190032003100300030 BC0135013501350135 370052005100500050 BD0155015501550155 4F0038003700360036 BE0141014101410141 3D0058005700560056 '+
'BF0161016101610161 E90420042004200420 980138013701400140 E71088108811781119 E51087108801330133 E30171017201721314 DE0125012501250125 EB1090109210921092 E12097209620962096 '+
'D72271227022702270 D82273227222722272 EA0430043004300430 990158015701600160 E81096109610951114 E61089109401530153 E40174017501751314 EC1091109310931093 E22099209820982098 '+
'440443044504440444 060262026102010201 210274027302050205 160268026702030203 170277027602060206 050265026402020202 180271027002040204 1D0351130103510351 1F0355130503550355 '+
'1E0353130303530353 030356130603560356 010352130203520352 020354130403540354 380350035003500350 D20350035003500350 390327032703270327 3B1327132713271327 351506150715081508 '+
'1B1502150315041504 D31500150115011501 4A0533053205320532 450232023102310231 152089208800100010 670011001100110011 690012001200120012 132091209000130013 680014001400140014 '+
'6A0015001500150015 340478047704770477 640604060406040604 DB1610161016101610 D90600060006000600 831612161216121612 841612161216121612 821613161316131613 851613161316131613 '+
'811611161116111611 890000000000000000 D11666166616601660 801661166116611662 F40000000000000000 EE0301030103010313 F20305030503050313 F00303030303030313 F30306030603060313 '+
'EF0302030203020313 F10304030403040313 3E0413041404140414 231414141314131413 F50491049104910491 F60492049204920492 F70411041104110411 241695169516951695 6E2123212221222122 '+
'6F2128212721272127 722120212021202120 700123012201220122 710223022202220222 760121012101210121 770221022102210221 752121212121212121 921624162416241624 931625162516251625 '+
'6D1636163616361636 871675167516751675 881694169416941694 A01638163816381638 A11639163916391639 A21637163716371637 731632163316341635 2F1605160516051605 950101010101010101 '+
'270571057105710571 780000000000000000 7D0480048004800480 7C1513151215121512 7B0599059805980598 2A1565156515651565 2B1565156515651565 2D1567156715671567 FA0441044104410441 '+
'CC0505050505050505 DC0139013901390139 DD0159015901590159 F81097109710971097 F91098109810981098 DF0139013901390139 E00159015901590159 C52229222822282228 C41171117211731173 '+
'5A0000000000000000 5B0000000000000000 5D0000000000000000 5E1419141914191419 5F0000000000000000 600000000000000000 610491049104910491 620411041104110411 632440244024402440 '+
'C60421042104210421 C70431043104310431 260000000000000000 A80128012801280128 301602160216021602 311603160316031603 321604160416041604 331604160416041604 8C2402240124011444 '+
'7E2420241924192419 8E1449144814471447 8F0442045604560456 3F0070007000700070 400071007100710071 861670165316541654 250000000000000000 8B0460046004600460 8D0461046104610461').split(' ');
const DESC=0xED08E,LIST=0x41974,COUNT=0x401BB,REC=0x411DA;
/* Pfade ohne P-Code sieht nur diese Diagnose */
const NT={82:'CAN: Zeitüberschreitung eines Steuergeräts',85:'Aussetzererkennung: Adaption',118:'Gaspedal und Bremse gleichzeitig betätigt',135:'Abgastemperatur-Sensor',136:'Abgastemperatur-Sensor',137:'Abgastemperatur-Sensor',139:'Sekundärluft-Ventil',140:'Sekundärluftpumpe',146:'Kupplungsschalter',157:'Außentemperatur: unplausibel',159:'Hauptrelais: Abfallverzögerung'};
const ART=['Wert zu hoch','Wert zu niedrig','kein Signal','unplausibel'];
const h2=(v,n)=>v.toString(16).toUpperCase().padStart(n,'0');
/** q(Nutzdaten-hex) → Bytes nach dem Status; read teilt große Bereiche auf */
async function read(q,addr,n){const o=[];while(o.length<n){const k=Math.min(120,n-o.length),r=await q('0600'+h2(addr+o.length,6)+h2(k,2));if(r.length!==k)throw new Error('unerwartete Antwortlänge '+r.length+' statt '+k);o.push(...r)}return o}
/** Kennfeldbereich (64 KB, Datei 0x70000–0x7FFFF) auslesen. Befehl 06 der Serien-Software 430069 gibt CPU 07:0000–07:FFFF ohne Freischaltung heraus
   (Behandlung bei 0A:6A38: höchstens 123 Bytes je Anfrage; gesperrte Seiten kommen als FF, dazu gehören Startbereich-Schlüssel und 01:0000–03:FFFF).
   stand(gelesen, gesamt) meldet den Fortschritt und bricht mit false ab.
   Was die BMW-Checksummen nicht abdecken, wird ein zweites Mal gelesen und verglichen; bei anderer Software alles. */
const KN=0x10000;
/* ms42 = Software-Kennung 0110xx: 32 KB ab 04:8000 (Behandlung bei 02:0966), die CRC deckt bei 0110C6 0x0000–0x7843 ab */
async function kalib(q,stand,ms42=''){const KA=ms42?0x48000:0x70000,KN=ms42?0x8000:0x10000,OHNE=ms42?[[0x7844,KN]]:[[0x3000,0x3FE0],[0xEE00,KN]];const u=new Uint8Array(KN);let fertig=0,ges=KN+OHNE.reduce((s,[a,b])=>s+b-a,0);
const lies=async(a,b,f)=>{for(let o=a;o<b;){if(stand(fertig,ges)===false)return false;const k=Math.min(120,b-o);let r;
for(let t=0;;t++){try{r=await q('0600'+h2(KA+o,6)+h2(k,2));if(r.length!==k)throw new Error('unerwartete Antwortlänge '+r.length+' statt '+k);break}catch(e){if(e.no||t>=2)throw e}}
f(r,o);o+=k;fertig+=k}return true};
if(!await lies(0,KN,(r,o)=>u.set(r,o)))return null;
const Z=String.fromCharCode(...u.subarray(0x42,0x48))===(ms42?'0110C6':'430069')?OHNE:[[0,KN]];ges=KN+Z.reduce((s,[a,b])=>s+b-a,0);
for(const[a,b]of Z)if(!await lies(a,b,(r,o)=>{if(r.some((x,i)=>x!==u[o+i]))throw Object.assign(new Error('Zwei Durchgänge haben verschiedene Werte geliefert'),{diff:1})}))return null;
stand(ges,ges);return u}
function decode(p,r){const b=r[0]&15,t=b?31-Math.clz32(b&-b):3,f=FP[p],pc=f.substr(2+4*t,4);
return{p,bmw:parseInt(f.slice(0,2),16),pc:pc==='0000'?'':'P'+pc,art:ART[t],name:NT[p]||'',da:!!(r[0]&64),spor:!!(r[0]&128),n:r[2]}}
async function faults(q){const d=await read(q,DESC,111);for(let i=0;i<6;i++)if(d[22*i]!==parseInt(FP[i].slice(0,2),16))throw new Error('Der Fehlerspeicher dieser Software ist anders aufgebaut. Es wurde nichts gelesen. Unterstützt wird 430069.');
const n=(await read(q,COUNT,1))[0];if(!n)return[];if(n>FP.length)throw new Error('unplausible Fehleranzahl '+n);
const L=[...new Set(await read(q,LIST,n))].filter(p=>p<FP.length),o=[];for(const p of L)o.push(decode(p,await read(q,REC+12*p,12)));return o}
const w=(b,o)=>b[o]<<8|b[o+1],T=o=>b=>b[o]*.747058824-48,ig=(b,i)=>72-.375*b[0x1A+i];
/* Klopfrücknahme je Zylinder: Abstand zum frühesten Zylinder. Nehmen alle gleich viel zurück, ist das hier nicht zu sehen. */
const kr=(b,i)=>Math.max(...[0,1,2,3,4,5].map(k=>ig(b,k)))-ig(b,i);
const LV=[['n','Drehzahl','U/min',b=>w(b,6),0],['l','Last','mg/Hub',b=>w(b,0x15)*.021194781,0],['km','Klopfen max.','°',b=>Math.max(...[0,1,2,3,4,5].map(i=>kr(b,i))),1],
['ig','Zündwinkel Ø','°',b=>[0,1,2,3,4,5].reduce((s,i)=>s+ig(b,i),0)/6,1],...[0,1,2,3,4,5].map(i=>['k'+i,'Klopfen Zyl. '+(i+1),'°',b=>kr(b,i),1]),
['vi','VANOS Einlass','°',b=>.375*b[0x30]+60,1],['va','VANOS Auslass','°',b=>-.375*b[0x31]-60,1],['mf','Luftmasse','kg/h',b=>w(b,0x13)/4,0],['pd','Fahrpedal','°',b=>w(b,9)*.001831055,0],['dk','Drosselklappe','°',b=>w(b,0x0D)*.0018310547,1],
['l1','Lambdaregler B1','%',b=>w(b,0x28)*.0015258789-50,1],['l2','Lambdaregler B2','%',b=>w(b,0x2C)*.0015258789-50,1],['ti','Einspritzzeit B1','ms',b=>w(b,0x26)*.0053333333,2],['tk','Kühlmittel','°C',T(0x10),0],['to','Öl','°C',b=>b[0x11]*.796078431-48,0],['ta','Ansaugluft','°C',T(0x0F),0],['tr','Kühleraustritt','°C',T(0x12),0],
['on','Oktan-Anpassung','%',b=>b[0x3F]/2.55,0],['md','Drehmoment (DME)','Nm',b=>w(b,0x40),0],['v','Tempo','km/h',b=>b[8],0],['ub','Batterie','V',b=>b[0x3C]*.10196078,1]];
return{FP,read,kalib,KN,decode,faults,LV,LIVE:'0BB0',LEN:82,FAST:'9101E84800',SLOW:'9100258000'}})();
