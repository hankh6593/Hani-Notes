// Kho Neon (Postgres) dùng chung cho bản web và bản artifact. Bản artifact gửi SQL qua kết nối Neon của người dùng (claude-adapter.js),
// bản web gọi các hàm trong neon.sql bằng đăng nhập Google (Firebase). Hai bên chỉ khác nhau ở NT; phần đồng bộ là một.
// items(key,u,by,b,s,z,d): d là bản ghi dạng jsonb, s là giờ máy chủ để hỏi phần mới, b là bản mà máy gửi đã thấy. Bản ghi nặng: d trống, z mảnh nằm ở parts(key,i,d).
const NT={},PIECE=3e5,NBPS=/^[\w~.:@+-]{1,200}$/;
const b64=b=>{let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)},unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let slots=3;const waits=[]; // không gọi quá 3 lượt cùng lúc
async function turn(f){if(slots)slots--;else await new Promise(r=>waits.push(r));try{return await f()}finally{const n=waits.shift();if(n)n();else slots++}}
async function putParts(key,blob,say){const n=Math.ceil(blob.size/PIECE);for(let i=0;i<n;i++){await NT.partPut(key,i,b64(new Uint8Array(await blob.slice(i*PIECE,(i+1)*PIECE).arrayBuffer())));say?.(Math.round((i+1)/n*100))}return n}
async function getParts(key,n,say){const l=[];for(let i=0;i<n;i++){const r=await NT.partGet(key,i);if(!r[0])throw Error('offline');l.push(unb64(r[0].d));say?.(Math.round((i+1)/n*100))}return l}
let out=[],outT=0; // các bản ghi chờ gửi chung một lượt
async function sendOut(){
  const l=out.splice(0);outT=0;let group=[],size=0;const groups=[group];for(const x of l){if(size&&size+x.n>4e5){groups.push(group=[]);size=0}group.push(x);size+=x.n}
  for(const g of groups)try{const ok=new Set((await NT.put(g.map(x=>x.row))).map(r=>r.key));g.forEach(x=>x.ok(ok.has(x.row.key)))}catch(e){g.forEach(x=>x.no(e))}
}
const NB={
  retry:null,
  known(k,u){const i=k.indexOf('_'),x=D[k.slice(0,i)]&&raw(k.slice(0,i),k.slice(i+1));return !Y.wait.has(k)&&Y.seen[k]===u&&x?.u>=u},
  // Neon không tự báo khi có dữ liệu mới, nên app hỏi lại mỗi 30 giây khi trang đang hiện, và hỏi ngay khi quay lại trang.
  // Không ai chạm vào trang 10 phút thì ngưng hỏi, để Neon được nghỉ và đỡ tốn giờ miễn phí.
  listen(uid,since,cb,err){
    let off=false,t=0,busy=false,cur=since,bad=0,touch=Date.now(),idle=false;const LIM=4e5;
    const ask=async()=>{if(off||busy||document.hidden)return;if(Date.now()-touch>6e5){idle=true;return}busy=true;clearTimeout(t);let wait=3e4;
      try{const l=await NT.ask(Math.max(0,Math.floor(cur-15000))),need=l.filter(r=>!NB.known(r.key,+r.u));
        for(let i=0;i<need.length&&!off;){const g=[];let n=0;while(i<need.length&&g.length<200&&(!g.length||n+ +need[i].n<LIM)){n+=+need[i].n;g.push(need[i++])}
          const d=new Map((await NT.take(g.map(r=>r.key))).map(r=>[r.key,r]));
          const got=g.map(r=>{const v=d.get(r.key);if(!v||+v.u!==+r.u)return null;return {key:r.key,u:+r.u,by:r.by,s:0,x:typeof v.d==='string'?JSON.parse(v.d):v.d,get:r.z?async()=>new Blob(await getParts(r.key+'~'+r.u,r.z)):null}}).filter(Boolean);
          if(!off&&got.length)cb(got,false)}
        if(off)return;const s=l.reduce((a,r)=>Math.max(a,+r.s),cur);cb(l.length?[{key:'_',u:0,s}]:[],l.length<5000);cur=s;bad=0;if(l.length>=5000)wait=0;
      }catch(e){if(off)return;err(e);if(NT.deny(e))wait=0,off=2;else wait=Math.min(6e5,3e4*2**bad++)}finally{busy=false;if(!off)t=setTimeout(ask,wait)}
    };
    const seen=()=>{if(!document.hidden){touch=Date.now();ask()}},hand=()=>{touch=Date.now();if(idle){idle=false;ask()}};
    document.addEventListener('visibilitychange',seen);addEventListener('pointerdown',hand,true);addEventListener('keydown',hand,true);
    NB.retry=()=>{if(off===2)off=false;touch=Date.now();ask()};ask();
    return()=>{off=true;clearTimeout(t);NB.retry=null;document.removeEventListener('visibilitychange',seen);removeEventListener('pointerdown',hand,true);removeEventListener('keydown',hand,true)};
  },
  async push(uid,key,{u,by,d},base){ // d: bản ghi dạng JSON
    const b=new Blob([d]),row={key,u,by,b:base??null};let n=b.size;
    if(n<3e5)row.d=JSON.parse(d.replaceAll('\\u0000',''));else{row.z=await putParts(key+'~'+u,await new Response(b.stream().pipeThrough(new CompressionStream('gzip'))).blob());n=300}
    const ok=await new Promise((ok,no)=>{out.push({row,n,ok,no});outT||=setTimeout(sendOut,60)});
    if(n===300&&ok)NT.partOld(key+'~'+u).catch(console.warn);return ok;
  },
  maxFile:d=>d.up?4e7:2.6e7,
  async putFile(d,f,say){return {cloud:await putParts('file_'+d.id,f,say)}},
  getFile:(d,say)=>getParts('file_'+d.id,d.cloud,say),
  delFile:d=>NT.partDel('file_'+d.id),
};
/* ---- Bản web: gọi Data API của Neon ---- */
if(!ART){
  const rpc=(fn,a)=>turn(async()=>{for(let k=0;;k++){
    const r=await fetch(`${FIREBASE.neon}/rpc/${fn}`,{method:'POST',headers:{Authorization:'Bearer '+await FB.token(k>0),'Content-Type':'application/json'},body:JSON.stringify(a||{}),signal:AbortSignal.timeout(60000)});if(r.ok)return r.json();
    const e=await r.json().catch(()=>({}));if(!k&&(r.status===401||/chua dang nhap/.test(e.message||'')))continue;throw Object.assign(Error(e.message||'neon '+r.status),{code:'neon-'+(e.code||r.status),status:r.status})}});
  Object.assign(NT,{hello:()=>rpc('hello'),joined:()=>rpc('joined'),ask:since=>rpc('ask',{since}),take:keys=>rpc('take',{keys}),put:rows=>rpc('put',{rows}),partPut:(k,n,v)=>rpc('part_put',{k,n,v}),partGet:(k,n)=>rpc('part_get',{k,n}),partDel:k=>rpc('part_del',{k}),partOld:k=>rpc('part_old',{k}),deny:e=>e?.code==='neon-42501'});
}
/* ---- Bản web chuyển từ Firestore sang Neon: chỉ khi máy này đã đồng bộ xong với Firestore và tài khoản đã được cho phép ở bản artifact ---- */
const NJ={t:0,n:0,at:0,told:false,busy:false,code:'',shown:false};
async function joinNeon(){
  const u=Y.user;if(ART||Y.neon||!FIREBASE?.neon||!u||NJ.busy||document.hidden||!navigator.onLine)return;clearTimeout(NJ.t);NJ.busy=true;let wait=0;
  try{
    const h=await NT.hello();if(Y.user!==u)return;
    if(!h.ok){NJ.err='';NJ.code=h.code;wait=NJ.n++<40?15000:0;joinView();if(!NJ.shown){NJ.shown=true;if(!document.querySelector('dialog[open]'))$('#njdlg').showModal()}return}
    NJ.at||=Date.now();if((Y.busy||!Y.ready||pending().length)&&Date.now()-NJ.at<20000){wait=2000;return} // Firestore không trả lời thì vẫn chuyển: máy nào cũng còn đủ dữ liệu của mình
    const keys=new Map;for(let s=-1;;){const l=await NT.ask(s);l.forEach(r=>keys.set(r.key,+r.u));if(l.length<5000)break;s=+l.at(-1).s-1}
    if(Y.user!==u)return;Y.ready=false;clearTimeout(Y.timer);for(let i=0;Y.busy&&i<40;i++)await new Promise(r=>setTimeout(r,100));Y.busy=false;Y.stop?.();Y.stop=null;await Y.chain;if(Y.user!==u)return;Y.ready=false;
    const seen={};if(h.joined)for(const k in Y.seen)if(keys.has(k))seen[k]=Y.seen[k]; // máy đầu tiên gộp từng mục, máy sau chỉ gửi phần Neon chưa có
    for(const d of D.docs.values())if(d.cloud&&!d.asset){d.fb=d.cloud;delete d.cloud;save('docs',d,true)} // file sách đang ở Firestore: chép sang sau
    await flush();await meta('sync/neon-'+u.uid,{seen,cur:0,v:3,first:!h.joined});await meta('neon/'+u.uid,1);Y.neon=true;NJ.code='';joinView();$('#njdlg').close();listenNow(u);toast('Web và artifact đã dùng chung dữ liệu.');
  }catch(e){console.warn('neon',e);wait=NT.deny(e)?0:6e4;NJ.err=String(e?.message||e).slice(0,160);joinView();if(!NJ.told){NJ.told=true;toast(`Chưa nối được với Neon (${NJ.err}). Web vẫn lưu như cũ.`)}}finally{NJ.busy=false;if(wait)NJ.t=setTimeout(joinNeon,wait)}
}
function joinView(){
  $('#njopen').hidden=ART||!(NJ.code||NJ.err)||Y.neon;$('#njcode').textContent=NJ.code||'…';$('#njerr').hidden=!!NJ.code||!NJ.err;$('#njerr').textContent=`Chưa nối được với Neon: ${NJ.err}`;if(!ART&&Y.neon)$('#suser').textContent=neonText();
}
const neonText=()=>`Đang đăng nhập: ${Y.user?.email||''}. Web và artifact dùng chung dữ liệu.`;
function initJoin(){$('#njx').onclick=()=>$('#njdlg').close();$('#njopen').onclick=()=>{$('#bdlg').close();$('#njdlg').showModal();joinNeon()};document.addEventListener('visibilitychange',()=>{if(!document.hidden&&NJ.code){NJ.n=0;joinNeon()}})}
