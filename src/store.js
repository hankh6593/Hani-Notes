// Lưu trữ trong trình duyệt (IndexedDB). Mỗi bản ghi có id, u (lần sửa cuối), del (đã xoá):
// đủ để gộp file sao lưu bây giờ và để đồng bộ máy chủ sau này.
const STORES=['tasks','books','notes','ink','plans','docs'];
const EXTRA=['plans','docs']; // dự án và sách, clip nằm ở cơ sở dữ liệu thứ hai để không đụng tới dữ liệu cũ
const D=Object.fromEntries(STORES.map(s=>[s,new Map]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
let db=null,db2=null,queue=new Map,flushT=0,chan=null,onRemote=()=>{},onStatus=()=>{},onSaved=()=>{};
const prom=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function openStore(){
  const r=indexedDB.open('lich-va-ghi-chu',1);
  r.onupgradeneeded=()=>{for(const s of [...STORES,'meta'])r.result.createObjectStore(s,{keyPath:'id'})};
  const q=indexedDB.open('lich-va-ghi-chu-them',1);
  q.onupgradeneeded=()=>{for(const s of EXTRA)q.result.createObjectStore(s,{keyPath:'id'});q.result.createObjectStore('files')};
  const [a,b]=await Promise.all([prom(r),prom(q)]);
  for(const s of STORES)for(const x of await prom((EXTRA.includes(s)?b:a).transaction(s).objectStore(s).getAll()))D[s].set(x.id,x);
  db2=b;db=a;
  try{chan=new BroadcastChannel('lich-va-ghi-chu');chan.onmessage=e=>{
    const got=[];for(const [s,x] of e.data){const c=D[s].get(x.id);if(!c||c.u<x.u){D[s].set(x.id,x);got.push([s,x.id])}}if(got.length){onRemote(got);onSaved()}}}catch{}
  navigator.storage?.persist?.().catch(()=>{});
}
function save(s,x,keepTime){
  if(!keepTime)x.u=Math.max(Date.now(),(x.u||0)+1);
  D[s].set(x.id,x);queue.set(s+'/'+x.id,[s,x]);onStatus('saving');flushT||=setTimeout(flush,250); // không dời hẹn giờ, để đang gõ liên tục vẫn được lưu đều
}
async function flush(){
  clearTimeout(flushT);flushT=0;if(!queue.size)return;
  const q=[...queue.values()];queue=new Map;
  try{
    if(!db)throw Error('no db');
    await Promise.all([[db,STORES.filter(s=>!EXTRA.includes(s))],[db2,EXTRA]].map(([d,l])=>{
      const w=q.filter(v=>l.includes(v[0]));if(!w.length)return;const tx=d.transaction(l,'readwrite');for(const [s,x] of w)tx.objectStore(s).put(x);
      return new Promise((ok,no)=>{tx.oncomplete=ok;tx.onerror=tx.onabort=()=>no(tx.error)})}));
    chan?.postMessage(q);if(!queue.size)onStatus('saved');onSaved();
  }catch(e){for(const v of q){const k=v[0]+'/'+v[1].id;if(!queue.has(k))queue.set(k,v)}onStatus('error');console.error(e)}
}
addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
async function meta(id,v){
  if(!db)return;if(v===undefined)return (await prom(db.transaction('meta').objectStore('meta').get(id)))?.v;
  return prom(db.transaction('meta','readwrite').objectStore('meta').put({id,v}));
}
// file sách: chỉ nằm trên máy này, khoá là id của sách
const fileDb=(mode,fn)=>{const t=db2.transaction('files',mode);return prom(fn(t.objectStore('files')))};
const live=s=>[...D[s].values()].filter(x=>!x.del);
function backupJSON(){const o={app:'lich-va-ghi-chu',v:1,at:new Date().toISOString()};for(const s of STORES)o[s]=[...D[s].values()];return JSON.stringify(o)}
const okDate=s=>s==null||/^\d{4}-\d\d-\d\d$/.test(s);
const OK={
  tasks:x=>typeof x.t==='string'&&okDate(x.date)&&okDate(x.due)&&(x.start==null||Number.isFinite(x.start))&&Number.isFinite(x.est)&&(x.subs==null||Array.isArray(x.subs)&&x.subs.every(s=>s&&typeof s.t==='string'))&&(x.lb==null||Array.isArray(x.lb)&&x.lb.every(Number.isInteger))&&okDate(x.from),
  books:x=>typeof x.n==='string',
  notes:x=>typeof x.book==='string'&&Array.isArray(x.pages)&&x.pages.length>0&&x.pages.every(p=>p&&typeof p.id==='string'&&typeof p.tpl==='string'&&p.f&&typeof p.f==='object'),
  plans:x=>typeof x.n==='string'&&Array.isArray(x.bks)&&x.bks.length>0&&x.bks.every(b=>b&&typeof b.id==='string'&&typeof b.n==='string')&&(!x.lb||typeof x.lb==='object'),
  docs:x=>typeof x.t==='string'&&['pdf','epub','clip'].includes(x.type),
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
