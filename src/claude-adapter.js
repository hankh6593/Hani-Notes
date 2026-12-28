// Chỉ có trong bản artifact: thay firebase.js bằng Neon, kho file và Claude mà artifact dùng được. Cùng các hàm với window.FB nên sync.js dùng chung.
const CL={sample:undefined,lim:null,down:null,assets:null}; // sample: undefined là đang chờ, null là không dùng được
const capab=async n=>{try{return await window.claude?.use(n)??null}catch{return null}};
CL.ready=capab('sample').then(async s=>{CL.sample=s;CL.lim=s?await s.limits().catch(()=>null):null;return s});
CL.saver=capab('downloads').then(d=>CL.down=d);
// Kho Neon (Postgres) gọi qua kết nối Neon của người dùng: mỗi lệnh SQL là một lần gọi công cụ, nên gom nhiều bản ghi vào một lệnh.
// items(key,u,by,b,s,z,d): d là bản ghi dạng jsonb, s là giờ máy chủ để hỏi phần mới, b là bản mà máy gửi đã thấy. Bản ghi nặng: d trống, z mảnh nằm ở parts(key,i,d).
const NE={srv:'Neon',tool:'run_sql',mcp:null};
const b64=b=>{let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)},unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let slots=3;const waits=[]; // không gọi quá 3 lượt cùng lúc
async function turn(f){if(slots)slots--;else await new Promise(r=>waits.push(r));try{return await f()}finally{const n=waits.shift();if(n)n();else slots++}}
function rowsOf(p){for(let i=0;i<4;i++){if(typeof p==='string')try{p=JSON.parse(p)}catch{throw {code:'shape',message:p.slice(0,200)}}if(Array.isArray(p)){if(p.length===1&&Array.isArray(p[0]))p=p[0];return p}p=p?.rows??p?.result??p?.results??p?.data??[]}return []}
async function sql(q,read){
  const input={sql:q,project_id:NEON.project,database_name:NEON.database,max_rows:10000};
  const go=()=>turn(()=>NE.mcp.callTool(NE.srv,NE.tool,input,{cache:false}));let r;
  try{r=await go()}catch(e){if(!read||!e?.retryable)throw e;await new Promise(k=>setTimeout(k,Math.min(6e4,e.retryAfterMs||1500)+Math.random()*800));r=await go()} // chỉ thử lại lệnh đọc
  return rowsOf(r.payload??r.content?.find(c=>c.type==='text')?.text);
}
// Dữ liệu đi trong lệnh SQL dưới dạng base64, nên không chữ nào của người dùng thành lệnh được
const pack=v=>`convert_from(decode('${b64(new TextEncoder().encode(JSON.stringify(v)))}','base64'),'UTF8')::jsonb`,lit=k=>{if(!/^[\w~.:@+-]{1,200}$/.test(k))throw Error('key '+k);return `'${k}'`};
const PIECE=3e5;
async function putParts(key,blob,say){const n=Math.ceil(blob.size/PIECE);for(let i=0;i<n;i++){await sql(`insert into parts(key,i,d) values(${lit(key)},${i},'${b64(new Uint8Array(await blob.slice(i*PIECE,(i+1)*PIECE).arrayBuffer()))}') on conflict(key,i) do update set d=excluded.d returning i`,true);say?.(Math.round((i+1)/n*100))}return n}
async function getParts(key,n,say){const l=[];for(let i=0;i<n;i++){const r=await sql(`select d from parts where key=${lit(key)} and i=${i}`,true);if(!r[0])throw Error('offline');l.push(unb64(r[0].d));say?.(Math.round((i+1)/n*100))}return l}
const delParts=key=>sql(`delete from parts where key=${lit(key)} returning i`,true);
let out=[],outT=0; // các bản ghi chờ gửi chung một lệnh
async function sendOut(){
  const l=out.splice(0);outT=0;let group=[],size=0;const groups=[group];for(const x of l){if(size&&size+x.n>4e5){groups.push(group=[]);size=0}group.push(x);size+=x.n}
  for(const g of groups)try{
    const ok=new Set((await sql(`insert into items(key,u,by,b,s,z,d) select key,u,by,b,(extract(epoch from clock_timestamp())*1000)::bigint,z,d from jsonb_to_recordset(${pack(g.map(x=>x.row))}) as r(key text,u double precision,by text,b double precision,z int,d jsonb) on conflict(key) do update set u=excluded.u,by=excluded.by,b=excluded.b,s=excluded.s,z=excluded.z,d=excluded.d where items.u is not distinct from excluded.b or items.by=excluded.by or items.u=excluded.u returning key`)).map(r=>r.key));
    g.forEach(x=>x.ok(ok.has(x.row.key)));
  }catch(e){g.forEach(x=>x.no(e))}
}
const DENY=/^(needs_reauth|server_not_connected|selection_required|server_not_found|not_in_manifest|blocked_by_policy|approval_required|not_granted|capability_|held_export|consent_required|user_changed)/;
window.FB={
  init(){},signIn:async()=>{},signOut(){},retry:null,
  async onUser(cb){const [m,a]=await Promise.all([capab('mcp'),capab('assets')]);NE.mcp=m;CL.assets=a;cb(m&&NEON.project?{uid:'neon-'+NEON.project,email:''}:null)},
  // Neon không tự báo khi có dữ liệu mới, nên app hỏi lại mỗi 30 giây khi trang đang hiện, và hỏi ngay khi quay lại trang
  listen(uid,since,cb,err){
    let off=false,t=0,busy=false,cur=since,bad=0;const LIM=4e5;
    const ask=async()=>{if(off||busy||document.hidden)return;busy=true;clearTimeout(t);let wait=3e4;
      try{const l=await sql(`select key,u,by,s,z,coalesce(length(d::text),0) n from items where s>${Math.max(0,Math.floor(cur-15000))} order by s limit 5000`,true),need=l.filter(r=>!FB.known(r.key,+r.u));
        for(let i=0;i<need.length&&!off;){const g=[];let n=0;while(i<need.length&&g.length<200&&(!g.length||n+ +need[i].n<LIM)){n+=+need[i].n;g.push(need[i++])}
          const d=new Map((await sql(`select key,u,d from items where key in (${g.map(r=>lit(r.key)).join(',')})`,true)).map(r=>[r.key,r]));
          const got=g.map(r=>{const v=d.get(r.key);if(!v||+v.u!==+r.u)return null;return {key:r.key,u:+r.u,by:r.by,s:0,x:typeof v.d==='string'?JSON.parse(v.d):v.d,get:r.z?async()=>new Blob(await getParts(r.key+'~'+r.u,r.z)):null}}).filter(Boolean);
          if(!off&&got.length)cb(got,false)}
        if(off)return;const s=l.reduce((a,r)=>Math.max(a,+r.s),cur);cb(l.length?[{key:'_',u:0,s}]:[],true);cur=s;bad=0;if(l.length>=5000)wait=0;
      }catch(e){if(off)return;err(e);if(DENY.test(e?.code||''))wait=0,off=2;else wait=Math.min(6e5,3e4*2**bad++)}finally{busy=false;if(!off)t=setTimeout(ask,wait)}
    };
    const seen=()=>{if(!document.hidden)ask()};document.addEventListener('visibilitychange',seen);
    FB.retry=()=>{if(off===2)off=false;ask()};ask();
    return()=>{off=true;clearTimeout(t);FB.retry=null;document.removeEventListener('visibilitychange',seen)};
  },
  known:()=>false,
  async push(uid,key,{u,by,d},base){ // d: bản ghi dạng JSON
    const b=new Blob([d]),row={key,u,by,b:base??null};let n=b.size;
    if(n<3e5)row.d=JSON.parse(d.replaceAll('\\u0000',''));else{row.z=await putParts(key+'~'+u,await new Response(b.stream().pipeThrough(new CompressionStream('gzip'))).blob());n=300}
    const ok=await new Promise((ok,no)=>{out.push({row,n,ok,no});outT||=setTimeout(sendOut,60)});
    if(n===300&&ok)sql(`delete from parts where starts_with(key,${lit(key+'~')}) and key<>${lit(key+'~'+u)} returning i`,true).catch(console.warn);return ok;
  },
  // File sách: PDF vào kho file của artifact (tối đa 32 MB). Kho đó không nhận EPUB, nên EPUB chia mảnh trong Neon
  maxFile:d=>d.type==='pdf'&&CL.assets?32*1048576:d.up?4e7:1e7,
  async putFile(d,f,say){if(d.type==='pdf'&&CL.assets)return {asset:(await CL.assets.upload(f,{type:'application/pdf'})).id,cloud:1};return {cloud:await putParts('file_'+d.id,f,say)}},
  async getFile(d,say){if(d.asset){const r=await fetch('/_blob/'+d.asset);if(!r.ok)throw Error('offline');return [await r.blob()]}return getParts('file_'+d.id,d.cloud,say)},
  delFile:d=>d.asset?CL.assets?.delete(d.asset):delParts('file_'+d.id),
  async ai(_,prompt){const s=await CL.ready;if(!s)throw {code:'capability_disabled'};return s.json(prompt+'\nChỉ trả lời bằng một đối tượng JSON có các khoá trên, không thêm chữ nào khác.',{modelTier:'default',effort:'low'})},
};
const neonErr=e=>({needs_reauth:'Kết nối Neon đã hết hạn. Bạn vào Cài đặt của Claude, mục Kết nối, để nối lại Neon.',server_not_connected:'Tài khoản này chưa nối Neon. Bạn vào Cài đặt của Claude, mục Kết nối, để thêm Neon.',approval_required:'Bạn chưa cho phép trang này dùng Neon. Bấm Thử lại, rồi chọn Luôn cho phép.',not_in_manifest:'Trang này chưa được phép dùng Neon. Bạn tải lại trang rồi bấm Cho phép.',blocked_by_policy:'Công cụ chạy SQL của Neon đang bị tắt trong Cài đặt của Claude.'})[e?.code]||'Chưa nối được với Neon.';
const claudeErr=e=>({cancelled:'Đã dừng.',not_granted:'Bạn chưa cho phép trang này dùng Claude. Tải lại trang rồi bấm Cho phép nhé.',rate_limited:e?.reason==='usage_limit'?'Gói Claude của bạn đã hết lượt lúc này. Bạn thử lại sau nhé.':'Đang hỏi Claude hơi nhiều. Bạn chờ một chút rồi thử lại.',session_expired:'Bạn cần đăng nhập lại Claude.',refused:'Claude không trả lời nội dung này.',prompt_too_large:'Nội dung dài quá. Bạn chọn ít hơn rồi thử lại.',invalid_json:'Claude trả lời chưa đúng dạng. Bạn thử lại nhé.',image_rejected:'Claude không đọc được ảnh này.',images_unavailable:'Ở đây chưa gửi được chữ viết tay cho Claude.',upstream_error:navigator.onLine?'Claude đang bận. Bạn thử lại nhé.':'Đang mất mạng. Khi có mạng, bạn thử lại nhé.'})[e?.code]||(CL.sample===null||/disabled|declared|removed/.test(e?.code||'')?'Tài khoản hoặc trình duyệt này chưa dùng được Claude trong trang.':'Chưa hỏi được Claude. Bạn thử lại nhé.');
