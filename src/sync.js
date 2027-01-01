// Đồng bộ với Firebase. IndexedDB vẫn là bản chính trên từng máy, nên mất mạng vẫn dùng bình thường.
// seen[key] = u của bản mà máy chủ và máy này cùng có. Khác u hiện tại nghĩa là máy này có sửa đổi chưa gửi.
const Y={user:null,state:'off',seen:{},me:'',ready:false,busy:false,wait:new Set,stop:null,timer:0,chain:Promise.resolve()};
const neo=()=>ART||Y.neon; // đang đồng bộ với Neon; bản web chưa chuyển thì vẫn là Firestore
const syncOn=ART||!!FIREBASE&&(location.protocol==='https:'||location.hostname==='localhost');
const zip=async o=>new Uint8Array(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
const unzip=async b=>JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
const keyOf=(s,id)=>s+'_'+id;
const pending=()=>STORES.flatMap(s=>[...D[s].values()].filter(x=>Y.seen[keyOf(s,x.id)]!==x.u).map(x=>[s,x]));
function setSync(st){Y.state=st;showStatus()}
const syncText=()=>({off:'',out:ART?'Chỉ lưu trên máy này':'Chưa đồng bộ',load:'Đang đồng bộ…',ok:'Đã đồng bộ',wait:neo()?'Chưa nối được Neon, vẫn lưu trên máy':'Chờ có mạng',tab:'Đồng bộ ở tab khác',denied:'Không có quyền đồng bộ',big:'Có trang quá nặng, chưa đồng bộ được',error:'Lỗi đồng bộ, vẫn lưu trên máy'})[Y.state];
async function startSync(){
  if(!syncOn)return;setSync('load');
  if(!ART)await new Promise((ok,no)=>{const e=document.createElement('script');e.src='firebase.js';e.onload=ok;e.onerror=no;document.head.append(e)});
  if(!ART)initJoin();
  Y.me=await meta('device');if(!Y.me)await meta('device',Y.me=uid());
  FB.init(FIREBASE);FB.onUser(async u=>{const on=!ART&&u&&FIREBASE.neon?await meta('neon/'+u.uid).catch(()=>0):0;
    Y.stop?.();Y.stop=null;Y.release?.();Y.release=null;Y.user=u;Y.ready=false;Y.neon=!!on;mailUser();NJ.code='';clearTimeout(NJ.t);if(ART)$('#suser').textContent=u?'Dữ liệu tự lưu vào Neon của bạn. Mở trang này trên máy nào cũng thấy.':'Ở đây chưa dùng được kết nối Neon, nên dữ liệu chỉ nằm trên máy này. Dùng kết nối trong artifact cần gói Claude trả phí.';else $('#suser').textContent=u?on?neonText():`Đang đăng nhập: ${u.email}`:'Đăng nhập cùng một tài khoản Google trên mỗi máy để dữ liệu tự đồng bộ.';$('#sin').hidden=ART||!!u;$('#sout').hidden=ART||!u;if(ART&&u&&!db)$('#nostore').hidden=true;
    if(!u)return setSync('out');setSync('tab');
    const run=async done=>{ // chỉ một tab đồng bộ
      if(Y.user!==u)return done();Y.release=done;setSync('load');
      if(!ART&&FIREBASE.neon){Y.neon=!!await meta('neon/'+u.uid).catch(()=>0);if(Y.user!==u)return} // tab khác có thể vừa chuyển xong
      listenNow(u);
    };
    (navigator.locks?navigator.locks.request('lich-sync',()=>new Promise(run)):Promise.reject()).catch(()=>new Promise(run)); // trình duyệt không cho khoá thì đồng bộ luôn
  });
}
async function listenNow(u){
  const m=await meta(syncKey(u))||{seen:{},cur:0};if(Y.user!==u)return;if(m.v!==3)m.cur=0;Y.seen=m.seen;Y.cur=m.cur;Y.first=m.first; // v3: bản app cũ đã bỏ qua dự án, sách và sổ theo ngày, nên đọc lại từ đầu một lần
  Y.wait.clear();const n=neo(),same=()=>Y.user===u&&neo()===n;
  Y.stop=(n?NB:FB).listen(u.uid,Math.max(0,m.cur-60000),(l,live)=>{Y.chain=Y.chain.then(()=>same()&&receive(u,l,live)).catch(e=>same()&&syncFail(e))},e=>same()&&syncFail(e));
  clearTimeout(Y.slow);Y.slow=setTimeout(()=>{if(!same()||Y.ready||Y.state!=='load')return;setSync('wait');if(ART){$('#nretry').hidden=false;$('#suser').textContent='Neon chưa trả lời. Claude có thể đang chờ bạn cho phép trang này dùng Neon. Bạn tìm khung hỏi đó, hoặc bấm Thử lại.'}},25000);
  if(!n)joinNeon(); // xin mã ngay, không đợi Firestore
}
const syncKey=u=>'sync/'+(Y.neon?'neon-':'')+u.uid;
function syncFail(e){console.error('sync',e);if(ART){setSync('wait');$('#suser').textContent=neonErr(e);$('#nretry').hidden=false;clearTimeout(Y.timer);if(!DENY.test(e?.code||''))Y.timer=setTimeout(pushAll,60000);return}if(Y.neon){setSync(NT.deny(e)?'denied':'wait');if(e?.status)$('#suser').textContent=`${neonText()} Lỗi Neon: ${e.message}`;clearTimeout(Y.timer);if(!NT.deny(e))Y.timer=setTimeout(pushAll,60000);return}setSync(e?.code==='permission-denied'?'denied':navigator.onLine&&e?.code!=='unavailable'?'error':'wait');clearTimeout(Y.timer);Y.timer=setTimeout(pushAll,30000)}
const saveSeen=()=>meta(syncKey(Y.user),{seen:Y.seen,cur:Y.cur,v:3,...(Y.first?{first:true}:{})});
async function receive(u,l,live){
  if(Y.user!==u)return;const got=[];let cur=Y.cur;
  for(const r of l){
    cur=Math.max(cur,r.s);const i=r.key.indexOf('_'),s=r.key.slice(0,i),id=r.key.slice(i+1);if(!STORES.includes(s))continue;
    let x;try{x=r.x||await unzip(r.get?await r.get():r.d)}catch{continue}if(x?.id!==id||x.u!==r.u||!OK[s](x))continue;
    if(Y.user!==u)return;Y.wait.delete(r.key);PA.hush=KH.raw=1;try{if(merge(s,x,r))got.push([s,id])}finally{PA.hush=KH.raw=0}
  }
  await flush();if(Y.user!==u)return;if(got.length)onRemote(got);
  if(!queue.size){Y.cur=cur;await saveSeen()}
  if(live){if(!Y.ready)rpSoon();Y.ready=true;upSoon();gaUpSoon(3000);if(ART){$('#nretry').hidden=true;$('#suser').textContent='Dữ liệu tự lưu vào Neon của bạn. Mở trang này trên máy nào cũng thấy.';guests();kbShare()}else if(Y.neon)$('#suser').textContent=neonText()}pushSoon(0);
}
function merge(s,x,r){ // trả true nếu dữ liệu trên máy này thay đổi
  const k=r.key,l=raw(s,x.id),base=Y.seen[k];Y.seen[k]=x.u;
  if(!l){save(s,x,true);return true}
  if(l.u===x.u)return false;
  if(r.by===Y.me&&l.u>x.u)return false;
  const both=base!==undefined?l.u!==base&&x.u!==base:!!Y.first; // cả hai máy cùng sửa
  if(both){
    if(s==='docs'&&!l.del&&!x.del){const w=l.u>x.u?l:x;w.marks=mergeMarks(l.marks,x.marks);w.words=mergeMarks(l.words,x.words);if(l.sum||x.sum)w.sum=mergeSum(l.sum,x.sum);{const o=(l.tocAt||0)>(x.tocAt||0)?l:x;if(o.tocAt){w.toc=o.toc;w.tocAt=o.tocAt;w.off=o.off}}{const g=glMerge(l.goal,x.goal);if(g)w.goal=g}for(const k of ['cloud','asset','fb']){const v=l[k]||x[k];if(v)w[k]=v}w.note=w.note||l.note||x.note;w.u=Math.max(l.u,x.u);save(s,w);return true}
    if(s==='days'&&!l.del&&!x.del){const w=l.u>x.u?l:x,o=w===l?x:l;w.foc=[...new Map([...(o.foc||[]),...(w.foc||[])].map(f=>[f.id,f])).values()].sort((a,b)=>a.s-b.s);if(o.note&&w.note!==o.note&&!(w.note||'').includes(o.note))w.note=[w.note,o.note].filter(Boolean).join('\n');if(o.goals){const g=new Set((w.goals||[]).map(a=>a.t));w.goals=[...(w.goals||[]),...o.goals.filter(a=>!g.has(a.t))]}if(l.vo&&x.vo)w.vo.pr=mergePr(l.vo.pr,x.vo.pr);if(l.gr&&x.gr)w.gr=mergeGr(l.gr,x.gr);w.u=Math.max(l.u,x.u);save(s,w);return true}
    if((l.lk||x.lk)&&(s==='ink'||s==='notes'&&!l.del===!x.del)){const w=l.lk&&!x.lk?l:x.lk&&!l.lk?x:l.u>x.u?l:x,o=w===l?x:l; // có khoá: không đọc được để gộp, nên giữ cả hai, lúc mở khoá mới gộp
      if(s==='ink'){const a=[...(l.lk?.o||[]),...(x.lk?.o||[]),...(o.lk&&o.lk.d!==w.lk.d?[{k:o.lk.k,d:o.lk.d}]:[])];if(a.length)w.lk.o=a;if(!o.lk||o.s.length)w.s=[...w.s,...o.s]}else if(!l.del&&(o.lk?o.lk.d!==w.lk.d:true))khCopy(o,w);
      w.u=Math.max(l.u,x.u);save(s,w);return true}
    if(s==='ink'){const has=new Set(l.s.map(a=>JSON.stringify(a)));l.s=[...l.s,...x.s.filter(a=>!has.has(JSON.stringify(a)))];if(!l.hw&&x.hw)l.hw=x.hw;l.u=Math.max(l.u,x.u);save(s,l);return true}
    if(!l.del!==!x.del){const keep=l.del?x:l;keep.u=Math.max(l.u,x.u);save(s,keep);return true} // sửa thắng xoá
    if(s==='notes'&&!l.del)keepCopy(l.u>x.u?x:l,l.u>x.u?l:x);
  }
  if(x.u>l.u){save(s,x,true);return true}return both;
}
function keepCopy(lose,win){ // giữ lại bản thua nếu có chữ khác, để không mất gì
  const w=new Map(win.pages.map(p=>[p.id,p.f])),art=n=>n.pages.flatMap(p=>p.mm||[]).flatMap(x=>[x.k&&JSON.stringify(x.k),x.g,x.l&&x.i+x.l,x.to&&x.i+JSON.stringify(x.to)].filter(Boolean)).concat(n.pages.flatMap(p=>(p.ms||[]).map(m=>'s'+m.i))),has=new Set(art(win));
  if(art(lose).every(a=>has.has(a))&&lose.pages.every(p=>Object.entries(p.f).every(([k,v])=>!v||w.get(p.id)?.[k]===v)))return;
  const c=structuredClone(lose);c.id=uid();c.name=plainName(lose)+' (bản trùng)';
  for(const p of c.pages){const old=p.id;p.id=uid();const ink=raw('ink',old);if(ink&&!ink.lk)save('ink',{id:p.id,note:c.id,s:structuredClone(ink.s),...(ink.hw?{hw:{...ink.hw}}:{})})}
  save('notes',c);toast(`"${plainName(lose)}" được sửa ở cả hai máy. Bản còn lại nằm trong "${c.name}".`);
}
function khCopy(o,w){ // ghi chú có khoá bị sửa ở cả hai máy
  if(!o.lk)return keepCopy(o,w);const id=uid();save('notes',{...o,id,name:((o.name||'Ghi chú đã khoá')+' (bản trùng)').slice(0,90),lk:{...o.lk,of:o.lk.of||o.id}});toast('Một ghi chú khoá được sửa ở cả hai máy. Bản còn lại nằm trong "bản trùng", mở bằng cùng mã số.');
}
function pushSoon(ms=2500){if(Y.ready){clearTimeout(Y.timer);Y.timer=setTimeout(pushAll,ms)}}
async function pushAll(){
  if(!Y.ready||Y.busy)return;const u=Y.user,n=neo(),id=Y.busy={},same=()=>Y.user===u&&neo()===n&&Y.busy===id;let big=false,again=false;
  try{
    const todo=pending().filter(([s,x])=>!Y.wait.has(keyOf(s,x.id)));if(todo.length)setSync('load');
    const lot=neo()?100:8;for(let i=0;i<todo.length;i+=lot)await Promise.all(todo.slice(i,i+lot).map(async([s,x])=>{
      const k=keyOf(s,x.id),sent=x.u,base=Y.seen[k],d=neo()?JSON.stringify(x):await zip(x);if(d.length>(neo()?12e6:1e6)){big=true;return}
      if(!same())return;const ok=await (n?NB:FB).push(u.uid,k,{u:sent,by:Y.me,d},base);if(!same())return;
      if(ok){if(!(Y.seen[k]>sent))Y.seen[k]=sent}else if(Y.seen[k]===base)Y.wait.add(k);else again=true;
    }));
    if(!same())return;await saveSeen();const left=pending().some(([s,x])=>!Y.wait.has(keyOf(s,x.id)));setSync(big?'big':'ok');if((left&&!big)||again)pushSoon();else if(!neo())joinNeon();else if(Y.first&&!Y.wait.size){Y.first=false;await saveSeen();NT.joined().catch(console.warn)}
  }catch(e){if(same())syncFail(e)}finally{if(Y.busy===id)Y.busy=false}
}
addEventListener('online',()=>{if(neo())NB.retry?.();pushSoon(500)});
