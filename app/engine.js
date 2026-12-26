/* Motorerkennung für alle MS43-Motoren. Grundlage: Achsen und Nockenwellen-Konstanten der 430069-BINs von MS4X.
   v = Hubraum cm³ (skaliert die Last in mg/Hub), l = Lastachse der VANOS-Teillastkennfelder, k = Drehmoment im Verhältnis zum M54B30,
   h = Prüfwerte der unveränderten VANOS-Kennfelder (Einlass, Auslass) */
const ENG=[
{n:'M54B30',v:2979,l:[50,75,100,125,175,250,325,400,450,500,550,600],k:[[0,1]]},
{n:'M54B25',v:2494,l:[75,100,125,150,175,225,250,280,320,360,400,440],k:[[3500,.817],[6000,.829]],h:[697066349,933039325]},
{n:'M54B22',v:2171,l:[33,71,93,103,114,131,147,202,251,300,380,550],k:[[3500,.7],[6100,.735]],h:[2464583091,2756569380]},
/* ab Werk mit MS42; MS43 nur nach Umbau, Datei von MS4X erstellt */
{n:'M52TUB28',u:'Umbau auf MS43',v:2793,l:[50,75,125,175,225,275,325,375,425,475,525,575],k:[[3500,.933],[5500,.887],[5900,.83],[7200,.8]],h:[3157092604,2136001880]},
/* nur mit MS42: Erkennung am Kürzel der Software (0x48004), Werksangaben 523i und 520i */
{n:'M52TUB25',v:2494,l:[],k:[[3500,.817],[5500,.78],[5900,.735],[6500,.68]]},{n:'M52TUB20',v:1991,l:[],k:[[3500,.633],[5900,.648]]}];
const K42={1:'M52TUB20',2:'M52TUB25',3:'M52TUB28',4:'M52TUB20',5:'M52TUB25',6:'M52TUB28',7:'M52TUB28',w:'M52TUB20',s:'M52TUB28'};
const tmap=r=>maps.find(m=>!m.pl&&r.test(m.t)),tval=t=>{const m=maps.find(m=>m.t===t);return m&&O?P(O,m,0):NaN};
let EC=[];
/** erkannter Motor oder null; wird nur bei neuer BIN oder XDF neu bestimmt */
function engine(){if(EC[0]===O&&EC[1]===maps)return EC[2];let e=null;const m=O&&tmap(/^ip_cam_sp_tco_2_in_pl__n__maf_iv/);
if(O&&is42(O)){const c=String.fromCharCode(O[(O.length===32768?0:0x48000)+4]);e=ENG.find(x=>x.n===K42[c])||null}else if(m&&!alt42(O))e=ENG.find(x=>m.c===x.l.length&&x.l.every((v,i)=>Math.abs(lab(m.X,i)-v)<1))||null;
/* MS41: Der Motor steht nicht eindeutig in der BIN. Schwelle für hohe Last deshalb nach dem kleinsten M52 (2,0 l) */
EC=[O,maps,e];LT=e?Math.round(400*e.v/2979):is41(O)?267:400;return e}
/** Name des Motors für die Anzeige. MS43X hat dieselben Lastachsen, rechnet aber anders: Simulation und Abstimmungen bleiben dort aus */
const motorN=()=>{const e=engine();if(e||!O||!/^43X/.test(swOf(O)))return e?.n||'';const m=tmap(/^ip_cam_sp_ron98_in_pl__n__maf_iv/);return m&&ENG.find(x=>x.l.length&&m.c===x.l.length&&x.l.every((v,i)=>Math.abs(lab(m.X,i)-v)<1))?.n||''};
/** „ExtendedLoad“-XDF auf einer BIN ohne diesen Patch: Lastachse genau doppelt so groß wie in jeder Serie */
function xlOff(){const m=O&&tmap(/^ip_cam_sp_tco_2_in_pl__n__maf_iv/);return!!m&&!is42(O)&&ENG.some(x=>m.c===x.l.length&&x.l.every((v,i)=>Math.abs(lab(m.X,i)-2*v)<2))}
/** Verstellbereich der Nockenwelle [min,max] aus der BIN */
function camRng(ex){const i=tval('c_cam_ini_'+(ex?'ex':'in')),g=tval('c_cam_adj_rng_max_'+(ex?'ex':'in'));return isFinite(i)&&isFinite(g)?ex?[i,i+g]:[i-g,i]:null}
const lerp=(A,x)=>{if(x<=A[0])return[0,0];for(let i=1;i<A.length;i++)if(x<=A[i])return[i-1,(x-A[i-1])/(A[i]-A[i-1])];return[A.length-1,0]};
const ekf=r=>{const k=(engine()||ENG[0]).k,[i,t]=lerp(k.map(x=>x[0]),r);return k[i][1]+(t?(k[i+1][1]-k[i][1])*t:0)};
