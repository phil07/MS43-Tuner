/* Motormodell aus den Tabellen der BIN. BMW hinterlegt im Steuergerät ein Abbild des Motors:
   Füllung je Ventilüberschneidung (ip_maf_vo_1…8), Moment je Füllung (ip_tqi_maf), Reibung (ip_tqfr), Bezugszündung (ip_iga_optm),
   Wirkungsgrad der Zündung (ip_fac_iga_tqr), Füllung je Drosselklappe (ip_maf_1_diag).
   Diese Tabellen beschreiben den Motor und kommen immer aus dem Original O. Was das Steuergerät vorgibt
   (Zündung, Gemisch, VANOS, Gaspedal), kommt aus der BIN, die gerade gerechnet wird.
   Bei Vollgas ist das Original auf die Werkskurve abgeglichen (K); gerechnet werden also Unterschiede dazu.
   Annahmen, die nicht in der BIN stehen: warmer Motor, 1000 mbar, Klopfgrenze 4° vor dem besten Zündwinkel bei hoher Last. */
(()=>{
const P0=1000,WT=[[0,1],[6,.995],[9,.983],[12,.954],[18,.844],[24,.707],[33,.44],[42,.12]];
const gL=l=>1-1.5*(l-.88)**2;
const ab=(A,x)=>{const n=A.length;if(n<2||x<=A[0])return[0,0];for(let i=1;i<n;i++)if(x<=A[i])return[i-1,(x-A[i-1])/((A[i]-A[i-1])||1)];return[n-2,1]};
/** Kennfeld als Zahlenfeld mit Zwischenwerten: f(Zeile, Spalte); null, wenn es fehlt */
function feld(B,t){const m=maps.find(m=>m.t===t)||maps.find(m=>m.t.startsWith(t+'__'));if(!m||!B||off(m,m.r*m.c)>B.length)return null;
const ax=(A,n)=>{const v=Array.from({length:n},(_,i)=>+lab(A,i));return v.every(isFinite)?v:null},X=m.c>1?ax(m.X,m.c):[0],Y=m.r>1?ax(m.Y,m.r):[0];if(!X||!Y)return null;const c=m.c,Z=Array.from({length:m.r*c},(_,i)=>P(B,m,i));if(!Z.every(isFinite))return null;
const f=(y,x)=>{const[r,s]=ab(Y,y),[k,q]=ab(X,x),r2=Math.min(Y.length-1,r+1),k2=Math.min(X.length-1,k+1);return(Z[r*c+k]*(1-q)+Z[r*c+k2]*q)*(1-s)+(Z[r2*c+k]*(1-q)+Z[r2*c+k2]*q)*s};
f.X=X;f.Y=Y;f.Z=Z;f.m=m;return f}
/* Kennlinie, egal ob als Zeile oder Spalte gespeichert */
const linie=(B,t)=>{const f=feld(B,t);return f&&(x=>f.Y.length>1?f(x,0):f(0,x))},wert=(B,t)=>{const f=feld(B,t);return f?f(0,0):NaN};
const wz=(T,d)=>{const[i,q]=ab(T.map(x=>x[0]),Math.abs(d));return T[i][1]*(1-q)+T[i+1][1]*q};
/* Klopfgrenze vor dem besten Winkel: bei kleiner Last 0°, bei hoher 4° */
const mbt=l=>4*Math.max(0,Math.min(1,(l-LT*.65)/(LT*.65)));
/** Verlust durch Zündung ohne Kennfelder der BIN: g = Grad gegenüber Original bei Vollgas */
const wirk=g=>wz(WT,g-4)/wz(WT,4);
let CO=[];
function koerper(){if(CO[0]===O&&CO[1]===maps)return CO[2];let k=null;engine();
if(O){const F=t=>feld(O,t),vo=[1,2,3,4,5,6,7,8].map(i=>F('ip_maf_vo_'+i)),e={vo,tqi:F('ip_tqi_maf'),fr:F('ip_tqfr__n'),opt:F('ip_iga_optm_tco_2'),nr:linie(O,'ip_nr_ip_maf'),dk:F('ip_maf_1_diag'),zO:F('ip_iga_ron_98_pl_ivvt'),z91:F('ip_iga_ron_91_pl_ivvt'),di:wert(O,'c_cam_op_in'),de:wert(O,'c_cam_op_ex')};
const w=F('ip_fac_iga_tqr');e.wt=WT;if(w){const A=(w.Y.length>1?w.Y:w.X).map((x,i)=>[Math.abs(x),w.Z[i]]);if(A.length>3&&A[0][0]===0&&A.every((x,i)=>!i||x[0]>A[i-1][0]))e.wt=A}
if(engine()&&vo.every(Boolean)&&e.tqi&&e.fr&&e.opt&&e.nr&&e.dk&&e.zO&&e.di>150&&e.de>150)k=e}
CO=[O,maps,k];return k}
/** Vorgaben des Steuergeräts aus BIN B */
function steuer(B){const F=t=>feld(B,t),L=t=>linie(B,t),s={z98:F('ip_iga_ron_98_pl_ivvt'),z1:F('ip_iga_tco_1_pl_ivvt'),ti1:F('ip_ti_tco_1_pl_ivvt_1'),ti2:F('ip_ti_tco_2_pl_ivvt_1'),fl:L('ip_ti_fl__n'),pf:L('id_pvs_fl__n'),pv:L('id_pvs_fl_ivvt__n'),tps:F('ip_tps_sp_pvs__pvs__n'),puc:L('ip_n_min_puc__tco')};
for(const k of['in','ex'])for(const t of[1,2]){s[k+t]=F(`ip_cam_sp_tco_${t}_${k}_pl`);s[k+'f'+t]=L(`ip_cam_sp_tco_${t}_${k}_fl`)}
const w=t=>{const f=F(t);return f?Math.max(0,Math.min(1,f(90,90))):0};s.fz=s.z1?w('ip_fac_pl_ivvt'):0;s.fi=w('ip_fac_cam_sp_in_pl');s.fe=w('ip_fac_cam_sp_ex_pl');
if(window.patchIn?.('maf based full load enrichment',B)){s.fl3=F('ip_ti_fl__n__maf');s.mf=L('id_maf_fl_ivvt__n')}
return s.z98&&s.fl&&s.pf&&s.pv&&s.in2&&s.ex2&&s.inf2&&s.exf2?s:null}
/** Modell für BIN B mit Sprit okt; tb = Werkskurve. null, wenn Tabellen fehlen */
function bau(B,okt,tb){const k=koerper();if(!k)return null;const sO=steuer(O),sB=B===O?sO:steuer(B);if(!sO||!sB)return null;
const mix=(a,b,f,...x)=>f>0&&a?a(...x)*f+b(...x)*(1-f):b(...x);
const cams=(s,n,l,voll)=>voll?[mix(s.inf1,s.inf2,s.fi,n),mix(s.exf1,s.exf2,s.fe,n)]:[mix(s.in1,s.in2,s.fi,n,l),mix(s.ex1,s.ex2,s.fe,n,l)];
/* Füllung in mg/Hub bei Saugrohrdruck p und Nockenstellung c */
const fuell=(p,n,c)=>{const q=Math.max(1,Math.min(8,k.nr(k.di/2-c[0]+k.de/2+c[1]))),a=Math.min(7,Math.floor(q)),r=q-a;return k.vo[a-1](p,n)*(1-r)+k.vo[a](p,n)*r};
const psi=p=>{const r=Math.min(1,p/P0);return r<=.528?1:Math.sqrt(Math.max(0,(r**1.4286-r**1.7143)/.0670))};
const loes=f=>{let a=50,b=P0;if(f(b)<=0)return b;for(let i=0;i<16;i++){const m=(a+b)/2;f(m)>0?b=m:a=m}return(a+b)/2};
/* Luft: Die Drosselklappe gibt vor, wie weit gedrosselt ist (Serienzustand); Saugrohrdruck und Füllung stellen sich mit den Nocken neu ein */
const dkAnteil=(s,n,ped)=>{/* Pedal → Klappe → Anteil der größten Füllung; ganz offen ab der Vollgas-Schwelle der Serie */if(ped*100>=sO.pf(n)||!s.tps)return s.tps?1:Math.min(1,ped/.7);const T=s.tps(Math.min(100,ped*100),n),m=k.dk,mx=m(n,m.X.at(-1)),e=s.tps.Y.at(-1),x=ped*100>e?(ped*100-e)/Math.max(1,sO.pf(n)-e):0,a=Math.min(1,m(n,T)/mx);return a+(1-a)*x};
const wot=(s,n)=>fuell(P0,n,cams(s,n,0,1));
const hub=(engine()||ENG[0]).v;/* cm³; Unterschied der Ladungswechselarbeit durch anderen Saugrohrdruck */
const KC=new Map();
/* Abgleich auf die Werkskurve, je 100 U/min */
const Kn=n=>{const i=Math.round(n/100);if(!KC.has(i)){const r=i*100,l=wot(sO,r),fr=k.fr(r,l),lo=1/(1+sO.fl(r));KC.set(i,(tb(r)+fr)/Math.max(20,k.tqi(r,l)*wz(k.wt,k.zO(r,l)-k.opt(r,l)-mbt(l))*gL(lo)))}return KC.get(i)};
/** Zustand bei Drehzahl n und Pedal 0…1. s = Vorgaben (Standard: diese BIN) */
function punkt(n,ped,s=sB){n=Math.max(400,Math.min(8200,n));const an=dkAnteil(s,n,ped),ref=wot(sO,n)*an;
/* Serienzustand bei dieser Klappenstellung liefert die Durchlassfläche */
const vO=ped*100>=sO.pv(n),cO=cams(sO,n,ref,vO),pO=an>=.999?P0:loes(p=>fuell(p,n,cO)-ref),A=an>=.999||pO>=P0-1?1e9:ref/Math.max(.02,psi(pO));
let l=ref,p=pO,c=cO,v=false;for(let i=0;i<3;i++){v=s.mf?l>=s.mf(n):ped*100>=s.pv(n);c=cams(s,n,l,v);p=A>=1e9?P0:loes(p=>fuell(p,n,c)-A*psi(p));l=fuell(p,n,c)}
const kl=okt<98&&k.z91?k.zO(n,l)+Math.min(0,k.z91(n,l)-k.zO(n,l))*3/7:Infinity,soll=mix(s.z1,s.z98,s.fz,n,l),z=Math.min(soll,kl);
let e=s.fl3?s.fl3(n,l):ped*100>=s.pf(n)?s.fl(n):0,lam=1;const an2=s.fl3?e>0:ped*100>=s.pf(n);
if(an2){lam=1/(1+e);/* geänderte Einspritzzeit wirkt nur ohne Lambdaregelung, also bei Volllast */if(s.ti2&&sO.ti2){const a=mix(s.ti1,s.ti2,s.fz,n,l),b=mix(sO.ti1,sO.ti2,sO.fz,n,l);if(a>0&&b>0)lam*=b/a}}
const fr=k.fr(n,l),T=Kn(n)*k.tqi(n,l)*wz(k.wt,z-k.opt(n,l)-mbt(l))*gL(Math.max(.6,Math.min(1.25,lam)))-fr+(p-pO)*hub/125664;
return{T,l,p,z,g:z-k.zO(n,l),lam,ein:c[0],aus:c[1],voll:v,fett:an2,klopf:soll>kl+.05,red:s.fz>=.5,camRed:s.fi>=.5}}
const brems=n=>k.fr(n,40);
return{punkt,brems,orig:(n,p)=>punkt(n,p,sO),puc:sB.puc?sB.puc(90):1300,k,sB}}
window.MOTOR={bau,wirk,gL,feld,linie,wert,da:()=>!!koerper()};
})();
