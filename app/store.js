/* Gerätespeicher in IndexedDB. localStorage (bis v2) war mit BIN + XDF fast voll (5-MB-Grenze). */
const DB=(()=>{let p;const K='ms43v2_';
const open=()=>p||(p=new Promise((y,n)=>{const r=indexedDB.open('ms43',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)}));
const tx=async(mode,f)=>{const d=await open();return new Promise((y,n)=>{const t=d.transaction('kv',mode),o=f(t.objectStore('kv'));t.oncomplete=()=>y(o);t.onabort=t.onerror=()=>n(t.error)})};
const get=async k=>(await tx('readonly',s=>s.get(k))).result;
const set=o=>tx('readwrite',s=>{for(const k in o)o[k]==null?s.delete(k):s.put(o[k],k)});
const clear=()=>tx('readwrite',s=>s.clear());
/* einmalige Übernahme der Daten aus v1/v2; alte Einträge erst nach erfolgreichem Schreiben löschen */
async function migrate(){const L=localStorage,old=['o','w','x','n','p','pn'].filter(k=>L[K+k]!=null);if(!old.length)return;
if(await get('o')==null&&await get('x')==null){const b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),v={};
for(const k of old)v[k]=k==='o'||k==='w'?b(L[K+k]):L[K+k];if(!v.pn)delete v.p;await set(v)}
old.forEach(k=>L.removeItem(K+k))}
async function start(){await migrate();const[o,w,n,mc,id]=await Promise.all(['o','w','n','mc','id'].map(get));return{o,w,n,mc,id}}
return{get,set,clear,start}})();
