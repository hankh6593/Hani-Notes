// Lưu trữ trong trình duyệt (IndexedDB). Mỗi bản ghi có id, u (lần sửa cuối), del (đã xoá):
// đủ để gộp file sao lưu bây giờ và để đồng bộ máy chủ sau này.
const STORES=['tasks','books','notes','ink'];
const D={tasks:new Map,books:new Map,notes:new Map,ink:new Map};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
let db=null,queue=new Map,flushT=0,chan=null,onRemote=()=>{},onStatus=()=>{},onSaved=()=>{};
const prom=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function openStore(){
  const r=indexedDB.open('lich-va-ghi-chu',1);
  r.onupgradeneeded=()=>{for(const s of [...STORES,'meta'])r.result.createObjectStore(s,{keyPath:'id'})};
  db=await prom(r);
  for(const s of STORES)for(const x of await prom(db.transaction(s).objectStore(s).getAll()))D[s].set(x.id,x);
  try{chan=new BroadcastChannel('lich-va-ghi-chu');chan.onmessage=e=>{
    const got=[];for(const [s,x] of e.data){const c=D[s].get(x.id);if(!c||c.u<x.u){D[s].set(x.id,x);got.push([s,x.id])}}if(got.length){onRemote(got);onSaved()}}}catch{}
  navigator.storage?.persist?.().catch(()=>{});
}
function save(s,x,keepTime){
  if(!keepTime)x.u=Math.max(Date.now(),(x.u||0)+1);
  D[s].set(x.id,x);queue.set(s+'/'+x.id,[s,x]);onStatus('saving');clearTimeout(flushT);flushT=setTimeout(flush,350);
}
async function flush(){
  clearTimeout(flushT);if(!queue.size)return;
  const q=[...queue.values()];queue=new Map;
  try{
    if(!db)throw Error('no db');
    const tx=db.transaction(STORES,'readwrite');for(const [s,x] of q)tx.objectStore(s).put(x);
    await new Promise((ok,no)=>{tx.oncomplete=ok;tx.onerror=tx.onabort=()=>no(tx.error)});
    chan?.postMessage(q);if(!queue.size)onStatus('saved');onSaved();
  }catch(e){for(const v of q){const k=v[0]+'/'+v[1].id;if(!queue.has(k))queue.set(k,v)}onStatus('error');console.error(e)}
}
addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
async function meta(id,v){
  if(!db)return;if(v===undefined)return (await prom(db.transaction('meta').objectStore('meta').get(id)))?.v;
  return prom(db.transaction('meta','readwrite').objectStore('meta').put({id,v}));
}
const live=s=>[...D[s].values()].filter(x=>!x.del);
function backupJSON(){const o={app:'lich-va-ghi-chu',v:1,at:new Date().toISOString()};for(const s of STORES)o[s]=[...D[s].values()];return JSON.stringify(o)}
const okDate=s=>s==null||/^\d{4}-\d\d-\d\d$/.test(s);
const OK={
  tasks:x=>typeof x.t==='string'&&okDate(x.date)&&okDate(x.due)&&(x.start==null||Number.isFinite(x.start))&&Number.isFinite(x.est),
  books:x=>typeof x.n==='string',
  notes:x=>typeof x.book==='string'&&Array.isArray(x.pages)&&x.pages.length>0&&x.pages.every(p=>p&&typeof p.id==='string'&&typeof p.tpl==='string'&&p.f&&typeof p.f==='object'),
  ink:x=>Array.isArray(x.s)&&x.s.every(s=>s&&Array.isArray(s.p))};
function restoreJSON(text){
  const o=JSON.parse(text);if(o?.app!=='lich-va-ghi-chu')throw Error('Đây không phải file sao lưu của app này.');
  let n=0,bad=0;
  for(const s of STORES)for(const x of Array.isArray(o[s])?o[s]:[]){
    if(!x||typeof x.id!=='string'||!Number.isFinite(x.u)||!OK[s](x)){bad++;continue}
    const c=D[s].get(x.id);if(!c||c.u<x.u){save(s,x,true);n++}
  }
  return {n,bad};
}
