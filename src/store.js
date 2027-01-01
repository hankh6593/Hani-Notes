// Lưu trữ trong trình duyệt (IndexedDB). Mỗi bản ghi có id, u (lần sửa cuối), del (đã xoá):
// đủ để gộp file sao lưu bây giờ và để đồng bộ máy chủ sau này.
const STORES=['tasks','books','notes','ink','plans','docs','days'];
const EXTRA=['plans','docs']; // dự án và sách, clip nằm ở cơ sở dữ liệu thứ hai để không đụng tới dữ liệu cũ
const D=Object.fromEntries(STORES.map(s=>[s,new Map]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const DAYS=['days']; // sổ theo ngày (giờ tập trung, việc chính, ghi chú ngày, mục tiêu tuần): cơ sở dữ liệu thứ ba
let db=null,db2=null,db3=null,queue=new Map,flushT=0,chan=null,onRemote=()=>{},onStatus=()=>{},onSaved=()=>{},onSave=()=>{};
const prom=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function openStore(){
  const r=indexedDB.open('lich-va-ghi-chu',1);
  r.onupgradeneeded=()=>{for(const s of [...STORES.filter(s=>!DAYS.includes(s)),'meta'])r.result.createObjectStore(s,{keyPath:'id'})};
  const q=indexedDB.open('lich-va-ghi-chu-them',1);
  q.onupgradeneeded=()=>{for(const s of EXTRA)q.result.createObjectStore(s,{keyPath:'id'});q.result.createObjectStore('files')};
  const y=indexedDB.open('lich-va-ghi-chu-ngay',1);y.onupgradeneeded=()=>{for(const s of DAYS)y.result.createObjectStore(s,{keyPath:'id'})};
  const [a,b,c]=await Promise.all([prom(r),prom(q),prom(y)]);
  for(const s of STORES)for(const x of await prom((DAYS.includes(s)?c:EXTRA.includes(s)?b:a).transaction(s).objectStore(s).getAll()))D[s].set(x.id,x);
  db3=c;db2=b;db=a;
  try{chan=new BroadcastChannel('lich-va-ghi-chu');chan.onmessage=e=>{
    const got=[];for(const [s,x] of e.data){const c=raw(s,x.id);if(!c||c.u<x.u){D[s].set(x.id,x);got.push([s,x.id])}}if(got.length){onRemote(got);onSaved()}}}catch{}
  navigator.storage?.persist?.().catch(()=>{});
}
function save(s,x,keepTime){
  if(!keepTime&&!KH.raw&&(s==='notes'||s==='ink')&&khTake(s,x))return; // ghi chú có khoá: lock.js mã hoá rồi mới lưu
  if(!keepTime)x.u=Math.max(Date.now(),(x.u||0)+1);
  D[s].set(x.id,x);if(!(x.lk&&(s==='notes'||s==='ink')))onSave(s,x,keepTime);peekSeen(x.id);if(s==='tasks')tkSoon();queue.set(s+'/'+x.id,[s,x]);onStatus('saving');flushT||=setTimeout(flush,250); // không dời hẹn giờ, để đang gõ liên tục vẫn được lưu đều
}
async function flush(){
  clearTimeout(flushT);flushT=0;if(!queue.size)return;
  const q=[...queue.values()];queue=new Map;
  try{
    if(!db){if(ART&&Y.user){onStatus('saved');onSaved();return}throw Error('no db')}
    await Promise.all([[db,STORES.filter(s=>!EXTRA.includes(s)&&!DAYS.includes(s))],[db2,EXTRA],[db3,DAYS]].map(([d,l])=>{
      const w=q.filter(v=>l.includes(v[0]));if(!w.length)return;const tx=d.transaction(l,'readwrite');for(const [s,x] of w)tx.objectStore(s).put(x);tx.commit?.(); // chốt ngay: đóng trang giữa chừng mà chưa chốt thì trình duyệt bỏ cả lần lưu này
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
const live=s=>[...D[s].values()].filter(x=>!x.del&&!(x.lk&&s==='notes')); // ghi chú có khoá không nằm trong này, xem lock.js
const liveNotes=()=>[...D.notes.values()].filter(x=>!x.del); // kể cả ghi chú có khoá (chỉ có vỏ)
function backupJSON(){const o={app:'lich-va-ghi-chu',v:1,at:new Date().toISOString()};for(const s of STORES)o[s]=[...D[s].values()];return JSON.stringify(o)}
const okDate=s=>s==null||/^\d{4}-\d\d-\d\d$/.test(s);
const okS=v=>v==null||typeof v==='string',okL=(v,f)=>Array.isArray(v)&&v.every(f);
// Knowledge: phần soạn sẵn (kb), kết quả ngữ pháp (gr), bài đọc (rd), câu đã phân tích (an), mục khác (kn)
const okKn=x=>(x.kb==null||['w','gram','book','ex'].includes(x.kb.k)&&okL(x.kb.l,v=>v&&typeof v==='object')&&(x.kb.k!=='w'||Number.isInteger(x.kb.t)&&typeof x.kb.tn==='string'&&x.kb.l.every(v=>typeof v.i==='string'&&typeof v.w==='string'&&Array.isArray(v.m)))&&(x.kb.k!=='gram'||x.kb.l.every(v=>typeof v.id==='string'&&typeof v.t==='string'&&['use','form','ex','bad'].every(k=>Array.isArray(v[k]))))&&(x.kb.k!=='book'||x.kb.l.every(v=>okL(v.s,s=>s&&Array.isArray(s.l)&&Array.isArray(s.g))))&&(x.kb.k!=='ex'||typeof x.kb.lv==='string'&&x.kb.l.every(v=>okL(v.q,q=>q&&typeof q.p==='string'&&okL(q.a,a=>typeof a==='string')&&q.a.length>0))))
  &&(x.gr==null||typeof x.gr==='object'&&['n','r','iv','due'].every(k=>Number.isFinite(x.gr[k]))&&okL(x.gr.wrong,v=>typeof v==='string'))
  &&(x.rd==null||typeof x.rd.t==='string'&&typeof x.rd.x==='string'&&okL(x.rd.q,q=>q&&typeof q.q==='string'&&okL(q.o,o=>typeof o==='string'))&&okL(x.rd.w,w=>typeof w==='string')&&okL(x.rd.id,w=>typeof w==='string')&&okL(x.rd.ans,w=>typeof w==='string')&&okL(x.rd.qa,Number.isFinite)&&Number.isFinite(x.c))
  &&(x.an==null||Number.isFinite(x.c)&&okL(x.an.l,v=>v&&typeof v.text==='string'&&['parts','clauses','vocab'].every(k=>v[k]==null||okL(v[k],p=>p&&typeof p==='object'))&&(v.parts||[]).every(p=>typeof p.text==='string'&&(p.words==null||Array.isArray(p.words)))))
  &&(x.kn==null||typeof x.kn.t==='string'&&okS(x.kn.g)&&okS(x.kn.x)&&Number.isFinite(x.c));
const OK={
  tasks:x=>typeof x.t==='string'&&okKit(x)&&okDate(x.date)&&okDate(x.due)&&(x.start==null||Number.isFinite(x.start))&&Number.isFinite(x.est)&&(x.subs==null||Array.isArray(x.subs)&&x.subs.every(s=>s&&typeof s.t==='string'))&&(x.wait==null||typeof x.wait.w==='string'&&typeof x.wait.d==='string'&&okDate(x.wait.d)&&okDate(x.wait.a)&&Number.isFinite(x.wait.n))&&(x.lb==null||Array.isArray(x.lb)&&x.lb.every(Number.isInteger))&&okDate(x.from)&&['tags','dl'].every(k=>x[k]==null||Array.isArray(x[k])&&x[k].every(v=>typeof v==='string'))&&(x.rem==null||Number.isFinite(x.rem))&&['apn','ag','ap0'].every(k=>okS(x[k]))&&(x.rid==null||typeof x.rid==='string'&&(x.rd===''||okDate(x.rd))),
  books:x=>typeof x.n==='string'&&(x.o==null||Number.isFinite(x.o))&&okCv(x.cv),
  notes:x=>typeof x.book==='string'&&Array.isArray(x.pages)&&x.pages.length>0&&x.pages.every(p=>p&&typeof p.id==='string'&&typeof p.tpl==='string'&&p.f&&typeof p.f==='object'&&(p.mm==null||okMind(p.mm))&&(p.ms==null||okMs(p.ms))),
  plans:x=>typeof x.n==='string'&&Array.isArray(x.bks)&&x.bks.length>0&&x.bks.every(b=>b&&typeof b.id==='string'&&typeof b.n==='string')&&(!x.lb||typeof x.lb==='object'),
  docs:x=>typeof x.t==='string'&&['pdf','epub','clip'].includes(x.type)&&okGoal(x.goal),
  days:x=>okKn(x)&&okPin(x)&&okCd(x)&&(x.lg==null||typeof x.lg==='object'&&/^\d{4}-\d\d-\d\d$/.test(x.lg.d)&&['n','b'].every(k=>x.lg[k]&&typeof x.lg[k]==='object'&&Object.values(x.lg[k]).every(Array.isArray))&&okL(x.lg.w,v=>typeof v==='string'))&&['foc','top','keep','goals'].every(k=>x[k]==null||Array.isArray(x[k]))&&(x.foc||[]).every(f=>f&&Number.isFinite(f.m)&&typeof f.id==='string')&&(x.goals||[]).every(g=>g&&typeof g.t==='string')&&(x.note==null||typeof x.note==='string')&&(x.imp==null||typeof x.imp==='object'&&typeof x.imp.t==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.imp.date)&&['sit','act','res','num','fb','link','plan','k'].every(k=>x.imp[k]==null||typeof x.imp[k]==='string'))&&(x.lk==null||typeof x.lk==='object'&&/^https?:\/\//i.test(x.lk.u)&&typeof x.lk.t==='string'&&['k','n'].every(k=>x.lk[k]==null||typeof x.lk[k]==='string'))&&(x.cap==null||typeof x.cap==='object'&&typeof x.cap.x==='string'&&Number.isFinite(x.c)&&(x.cap.img==null||Array.isArray(x.cap.img)&&x.cap.img.every(i=>typeof i==='string'))&&(x.cap.ink==null||Array.isArray(x.cap.ink.s)&&x.cap.ink.s.every(s=>s&&Array.isArray(s.p)&&s.p.every(Number.isFinite))))&&(x.rp==null||typeof x.rp==='object'&&(x.rp.f==='d'||x.rp.f==='w'&&Array.isArray(x.rp.wd)&&x.rp.wd.length>0&&x.rp.wd.every(n=>Number.isInteger(n)&&n>=0&&n<7)||x.rp.f==='m'&&Number.isInteger(x.rp.md)&&x.rp.md>0&&x.rp.md<32)&&typeof x.rp.from==='string'&&okDate(x.rp.from)&&okDate(x.rp.end)&&Number.isFinite(x.rp.v)&&(x.rp.dd==null||Number.isInteger(x.rp.dd))&&typeof x.rp.k?.t==='string'&&Number.isFinite(x.rp.k.est))&&(x.mt==null||typeof x.mt==='object'&&typeof x.mt.t==='string'&&Number.isFinite(x.c)&&Number.isFinite(x.mt.s)&&Array.isArray(x.mt.x)&&x.mt.x.every(l=>Array.isArray(l)&&Number.isFinite(l[0])&&typeof l[1]==='string')&&['n','sum'].every(k=>x.mt[k]==null||typeof x.mt[k]==='string')&&(x.mt.dec==null||Array.isArray(x.mt.dec)&&x.mt.dec.every(v=>typeof v==='string'))&&(x.mt.td==null||Array.isArray(x.mt.td)&&x.mt.td.every(v=>v&&typeof v.t==='string'&&Number.isFinite(v.est)&&okDate(v.due)&&okDate(v.d)&&['k','w','s','rp','nt','q','id'].every(k=>okS(v[k])))))&&(x.vo==null||typeof x.vo==='object'&&typeof x.vo.w==='string'&&Number.isFinite(x.c)&&['p','k','lv','src','tp'].every(k=>x.vo[k]==null||typeof x.vo[k]==='string')&&['m','ex','fam','syn','ant','col','phr','idi','gra'].every(k=>x.vo[k]==null||Array.isArray(x.vo[k])&&x.vo[k].every(v=>v&&typeof v==='object'&&typeof v[k==='m'?'v':k==='ex'?'e':'w']==='string'&&Object.values(v).every(t=>typeof t==='string')))&&(x.vo.dv==null||Array.isArray(x.vo.dv)&&x.vo.dv.every(v=>typeof v==='string'))&&(x.vo.pr==null||typeof x.vo.pr==='object'&&Object.values(x.vo.pr).every(p=>p&&['r','iv','ef','due','l'].every(k=>Number.isFinite(p[k])))))&&(x.au==null||typeof x.au==='object'&&typeof x.au.n==='string'&&typeof x.au.ty==='string'&&Number.isFinite(x.c)&&Number.isFinite(x.au.s)&&okL(x.au.g,g=>okL(g,Number.isFinite)))&&(x.cfg==null||Number.isFinite(x.cfg.ws)&&Number.isFinite(x.cfg.we)),
  ink:x=>Array.isArray(x.s)&&x.s.every(s=>s&&Array.isArray(s.p))&&(x.hw==null||typeof x.hw.t==='string')};
function restoreJSON(text){
  const o=JSON.parse(text);if(o?.app!=='lich-va-ghi-chu')throw Error('Đây không phải file sao lưu của app này.');
  let n=0,bad=0;
  for(const s of STORES)for(const x of Array.isArray(o[s])?o[s]:[]){
    if(ART&&x?.kb)continue; // bản artifact đọc kho từ file nằm cạnh trang
    if(!x||typeof x.id!=='string'||!Number.isFinite(x.u)||!OK[s](x)){bad++;continue}
    const c=raw(s,x.id);if(!c||c.u<x.u){save(s,x,true);n++}
  }
  return {n,bad};
}
