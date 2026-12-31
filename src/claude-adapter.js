// Chỉ có trong bản artifact: thay firebase.js bằng Neon, kho file và Claude mà artifact dùng được. Cùng các hàm với window.FB nên sync.js dùng chung.
const CL={sample:undefined,lim:null,down:null,assets:null}; // sample: undefined là đang chờ, null là không dùng được
const capab=async n=>{try{return await window.claude?.use(n)??null}catch{return null}};
CL.ready=capab('sample').then(async s=>{CL.sample=s;CL.lim=s?await s.limits().catch(()=>null):null;return s});
CL.saver=capab('downloads').then(d=>CL.down=d);
const NE={srv:'Neon',tool:'run_sql',mcp:null}; // mỗi lệnh SQL là một lần gọi công cụ, nên neon.js gom nhiều bản ghi vào một lệnh
function rowsOf(p){for(let i=0;i<4;i++){if(typeof p==='string')try{p=JSON.parse(p)}catch{throw {code:'shape',message:p.slice(0,200)}}if(Array.isArray(p)){if(p.length===1&&Array.isArray(p[0]))p=p[0];return p}p=p?.rows??p?.result??p?.results??p?.data??[]}return []}
async function sql(q,read){
  const input={sql:q,project_id:NEON.project,database_name:NEON.database,max_rows:10000};
  const go=()=>turn(()=>NE.mcp.callTool(NE.srv,NE.tool,input,{cache:false}));let r;
  try{r=await go()}catch(e){if(!read||!e?.retryable)throw e;await new Promise(k=>setTimeout(k,Math.min(6e4,e.retryAfterMs||1500)+Math.random()*800));r=await go()} // chỉ thử lại lệnh đọc
  return rowsOf(r.payload??r.content?.find(c=>c.type==='text')?.text);
}
// Dữ liệu đi trong lệnh SQL dưới dạng base64, nên không chữ nào của người dùng thành lệnh được
const pack=v=>`convert_from(decode('${b64(new TextEncoder().encode(JSON.stringify(v)))}','base64'),'UTF8')::jsonb`,lit=k=>{if(!/^[\w~.:@+-]{1,200}$/.test(k))throw Error('key '+k);return `'${k}'`};
Object.assign(NT,{
  ask:since=>sql(`select key,u,by,s,z,coalesce(length(d::text),0) n from items where s>${since} and not starts_with(key,'days_kb-') order by s limit 5000`,true), // kho bài học của bản web nằm sẵn trong file cạnh trang
  take:keys=>sql(`select key,u,d from items where key in (${keys.map(lit).join(',')})`,true),
  put:rows=>sql(`insert into items(key,u,by,b,s,z,d) select key,u,by,b,(extract(epoch from clock_timestamp())*1000)::bigint,z,d from jsonb_to_recordset(${pack(rows)}) as r(key text,u double precision,by text,b double precision,z int,d jsonb) on conflict(key) do update set u=excluded.u,by=excluded.by,b=excluded.b,s=excluded.s,z=excluded.z,d=excluded.d where items.u is not distinct from excluded.b or items.by=excluded.by or items.u=excluded.u returning key`),
  partPut:(k,i,d)=>sql(`insert into parts(key,i,d) values(${lit(k)},${i},'${d}') on conflict(key,i) do update set d=excluded.d returning i`,true),
  partGet:(k,i)=>sql(`select d from parts where key=${lit(k)} and i=${i}`,true),
  partDel:k=>sql(`delete from parts where key=${lit(k)} returning i`,true),
  partOld:k=>sql(`delete from parts where starts_with(key,${lit(k.slice(0,k.lastIndexOf('~')+1))}) and key<>${lit(k)} returning i`,true),
  deny:e=>DENY.test(e?.code||''),
  // Tài khoản ở bản web đang xin dùng chung dữ liệu
  guests:()=>sql('select uid,code from rieng.owners where ok is null order by c limit 5',true),
  allow:uid=>sql(`update rieng.owners set ok=now() where uid=${lit(uid)} and ok is null returning uid`),
  kbHave:()=>sql(`select key from items where starts_with(key,'days_kb-') and exists(select 1 from rieng.owners where ok is not null) union all select '-' where not exists(select 1 from rieng.owners where ok is not null)`,true),
  refuse:uid=>sql(`delete from rieng.owners where uid=${lit(uid)} and ok is null returning uid`),
});
const DENY=/^(needs_reauth|server_not_connected|selection_required|server_not_found|not_in_manifest|blocked_by_policy|approval_required|not_granted|capability_|held_export|consent_required|user_changed)/;
window.FB={
  init(){},signIn:async()=>{},signOut(){},
  async onUser(cb){const [m,a]=await Promise.all([capab('mcp'),capab('assets')]);NE.mcp=m;CL.assets=a;cb(m&&NEON.project?{uid:'neon-'+NEON.project,email:''}:null)},
  async ai(_,prompt,kind,images){const s=await CL.ready;if(!s)throw {code:'capability_disabled'};if(images?.length&&!CL.lim?.images?.maxCount)throw {code:'images_unavailable'};return s.json(prompt+'\nChỉ trả lời bằng một đối tượng JSON có các khoá trên, không thêm chữ nào khác.',{modelTier:'default',effort:'low',...(images?.length?{images:images.slice(0,CL.lim.images.maxCount),cache:false}:{})})},
};
const neonErr=e=>({needs_reauth:'Kết nối Neon đã hết hạn. Bạn vào Cài đặt của Claude, mục Kết nối, để nối lại Neon.',server_not_connected:'Tài khoản này chưa nối Neon. Bạn vào Cài đặt của Claude, mục Kết nối, để thêm Neon.',approval_required:'Bạn chưa cho phép trang này dùng Neon. Bấm Thử lại, rồi chọn Luôn cho phép.',not_in_manifest:'Trang này chưa được phép dùng Neon. Bạn tải lại trang rồi bấm Cho phép.',blocked_by_policy:'Công cụ chạy SQL của Neon đang bị tắt trong Cài đặt của Claude.'})[e?.code]||'Chưa nối được với Neon.';
const claudeErr=e=>({cancelled:'Đã dừng.',not_granted:'Bạn chưa cho phép trang này dùng Claude. Tải lại trang rồi bấm Cho phép nhé.',rate_limited:e?.reason==='usage_limit'?'Gói Claude của bạn đã hết lượt lúc này. Bạn thử lại sau nhé.':'Đang hỏi Claude hơi nhiều. Bạn chờ một chút rồi thử lại.',session_expired:'Bạn cần đăng nhập lại Claude.',refused:'Claude không trả lời nội dung này.',prompt_too_large:'Nội dung dài quá. Bạn chọn ít hơn rồi thử lại.',invalid_json:'Claude trả lời chưa đúng dạng. Bạn thử lại nhé.',image_rejected:'Claude không đọc được ảnh này.',images_unavailable:'Ở đây chưa gửi được ảnh cho Claude.',upstream_error:navigator.onLine?'Claude đang bận. Bạn thử lại nhé.':'Đang mất mạng. Khi có mạng, bạn thử lại nhé.'})[e?.code]||(CL.sample===null||/disabled|declared|removed/.test(e?.code||'')?'Tài khoản hoặc trình duyệt này chưa dùng được Claude trong trang.':'Chưa hỏi được Claude. Bạn thử lại nhé.');

/* ---- Cho bản web dùng chung dữ liệu: người dùng so mã rồi bấm Cho phép ---- */
const GU={busy:false,n:0,no:new Set};
async function guests(){
  if(GU.busy||!Y.ready||document.querySelector('dialog[open]'))return;GU.busy=true;
  try{const g=(await NT.guests()).find(x=>!GU.no.has(x.uid));if(!g||document.querySelector('dialog[open]'))return;
    $('#gucode').textContent=g.code;$('#guyes').disabled=false;$('#guerr').hidden=true;
    $('#guyes').onclick=async()=>{$('#guyes').disabled=true;try{await NT.allow(g.uid);$('#gudlg').close();toast('Đã cho phép. Bản web sẽ tự nối trong ít giây.');kbShare()}catch(e){$('#guerr').textContent=neonErr(e);$('#guerr').hidden=false;$('#guyes').disabled=false}};
    $('#guno').onclick=()=>{$('#gudlg').close();NT.refuse(g.uid).catch(console.warn);toast('Đã từ chối.')};$('#gulater').onclick=()=>{GU.no.add(g.uid);$('#gudlg').close()};$('#gudlg').showModal();
  }catch(e){console.warn('guests',e)}finally{GU.busy=false}
}
// Kho bài học soạn sẵn nằm trong file cạnh trang. Khi bản web đã dùng chung Neon thì chép kho vào Neon một lần để web tự nhận
const KS={busy:false,done:false};
async function kbShare(){
  if(KS.busy||KS.done||!Y.ready)return;KS.busy=true;
  try{const have=new Set((await NT.kbHave()).map(r=>r.key));if(have.has('-'))return;
    const r=await fetch('so-tu.json');if(!r.ok)throw Error('kb '+r.status);const l=(await r.json()).days.filter(x=>x.kb&&!have.has('days_'+x.id));
    const ok=await Promise.all(l.map(x=>NB.push('','days_'+x.id,{u:x.u,by:Y.me,d:JSON.stringify(x)},null)));KS.done=ok.every(Boolean);
    if(l.length&&KS.done)toast('Đã chép kho từ và bài ngữ pháp sang bản web.');
  }catch(e){console.warn('kb share',e)}finally{KS.busy=false}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(guests,800)});setInterval(()=>{if(!document.hidden&&GU.n++<20)guests()},60000);
