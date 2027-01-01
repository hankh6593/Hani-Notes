/* ---- Sách nằm ngoài app: đọc mà không giữ bản sao ----
   Hai cách, cả hai chỉ lưu tên, bìa, chỗ đọc, phần tô; file sách không vào kho files, không lên Neon hay Firestore.
   d.od = {i}: sách trong OneDrive, i là mã file. PDF lấy từng khúc 256 KB của trang đang xem; EPUB phải lấy cả file, giữ trong bộ nhớ tới khi đóng app.
   d.ext = 1: file người dùng tự chọn bằng bảng chọn file của máy. Máy tính Chrome nhớ được chỗ file (khoá fh_<id>), máy khác thì chọn lại sau khi tắt app.
   Riêng cuốn d.ext đang đọc được giữ tạm trên máy (kho files, khoá `tam`: {id,f,at}) để thoát ra vào lại là đọc tiếp. Chỉ một cuốn: mở cuốn khác thì thay, 7 ngày không mở thì xoá, tối đa 200 MB.
   Nối Microsoft: mã ứng dụng (công khai được) ở bản ghi `onedrive` của kho days, trường od.c. Đăng nhập kiểu PKCE, chỉ xin Files.Read. Thẻ đăng nhập ở localStorage `onedrive`, riêng từng máy;
   Microsoft cho trang web giữ phiên 24 giờ, hết thì chuyển sang trang Microsoft rồi quay lại. Chỗ khác cần file sách thì gọi bookFile(d, {ask}). Bản artifact không gọi ra ngoài được nên chỉ có cách thứ hai. */
const OD={mem:new Map,file:new Map,url:new Map,all:new Map,job:null,at:[],run:0,next:'',back:null};
const ODA='https://login.microsoftonline.com/common/oauth2/v2.0/',ODG='https://graph.microsoft.com/v1.0',ODS='Files.Read offline_access';
const outside=d=>!!(d?.od||d?.ext),odId=()=>rec('onedrive').od?.c||'',odHome=()=>location.origin+location.pathname.replace(/index\.html$/,'');
const odGet1=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}},odSet1=(k,v)=>{try{v?localStorage.setItem(k,JSON.stringify(v)):localStorage.removeItem(k)}catch{}};
const odErr=m=>Error(m),ODMSG={odlogin:'Phiên OneDrive trên máy này đã hết. Bấm nối lại là đọc tiếp đúng chỗ.',odgone:'Không thấy sách này trong OneDrive nữa. Có thể file đã bị xoá, hoặc bạn đang nối tài khoản khác.',odnet:'Chưa lấy được sách từ OneDrive. Bạn kiểm tra mạng rồi mở lại.',odweb:'Sách này đọc thẳng từ OneDrive, chỉ mở được ở bản web.',pick:'App chỉ giữ tạm cuốn đọc gần nhất, nên không còn file của cuốn này. Bạn chọn lại file, app mở tiếp đúng chỗ đang đọc.'};
/* ---- Đăng nhập ---- */
const odB64=a=>btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),odRand=()=>odB64(crypto.getRandomValues(new Uint8Array(32)));
async function odLogin(then,first){
  const c=odId();if(!c)return odOpen();if(!navigator.onLine)return toast('Máy đang mất mạng.');const v=odRand(),s='od-'+odRand();await flush();
  const h=odB64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))));odSet1('onedrive-cho',{v,s,c,t:Date.now(),then});
  location.assign(ODA+'authorize?'+new URLSearchParams({client_id:c,response_type:'code',redirect_uri:odHome(),response_mode:'fragment',scope:ODS,state:s,code_challenge:h,code_challenge_method:'S256',...(first?{prompt:'select_account'}:{})}));
}
// Vừa quay về từ trang Microsoft: lấy mã khỏi địa chỉ ngay, trước khi phần khác của app chạy
if(!ART&&/[#&]state=od-/.test(location.hash)){OD.back=Object.fromEntries(new URLSearchParams(location.hash.slice(1)));history.replaceState(null,'',location.pathname+location.search)}
async function odToken(body,c){
  let r,j;try{r=await fetch(ODA+'token',{method:'POST',body:new URLSearchParams({client_id:c,scope:ODS,...body})});j=await r.json()}catch{throw odErr('odnet')}
  if(!r.ok||!j.access_token){console.warn('onedrive',j?.error,j?.error_codes);if(r.status>=500||r.status===429)throw odErr('odnet');odSet1('onedrive',null);throw Object.assign(odErr('odlogin'),{code:j?.error_codes?.[0]})}
  const t={c,a:j.access_token,x:Date.now()+(j.expires_in||3600)*1000,r:j.refresh_token||body.refresh_token||''};odSet1('onedrive',t);return t.a;
}
async function odTok(again){
  const t=odGet1('onedrive');if(!t||t.c!==odId())throw odErr('odlogin');if(!again&&t.x>Date.now()+6e4)return t.a;if(!t.r)throw odErr('odlogin');
  return OD.job||=odToken({grant_type:'refresh_token',refresh_token:t.r},t.c).finally(()=>OD.job=null);
}
const odOn=()=>{const t=odGet1('onedrive');return !!t&&t.c===odId()};
async function odBack(){ // gọi lúc app đã mở xong
  const b=OD.back,w=odGet1('onedrive-cho');OD.back=null;if(!b)return;odSet1('onedrive-cho',null);
  if(!w||w.s!==b.state||Date.now()-w.t>18e5)return toast('Lần đăng nhập OneDrive này đã cũ. Bạn bấm nối lại nhé.');
  if(!b.code){console.warn('onedrive',b.error,b.error_description);return toast(b.error==='access_denied'?'Bạn chưa đồng ý cho app đọc OneDrive.':`Microsoft chưa cho đăng nhập: ${String(b.error_description||b.error).slice(0,140)}`)}
  try{await odToken({grant_type:'authorization_code',code:b.code,redirect_uri:odHome(),code_verifier:w.v},w.c)}catch(e){return toast(e.message==='odnet'?ODMSG.odnet:`Chưa nối được OneDrive${e.code?` (lỗi ${e.code})`:''}. Bạn xem lại bước 3: loại địa chỉ phải là Single-page application.`)}
  const d=w.then&&D.docs.get(w.then);if(d&&!d.del){RD.tab='books';if(document.body.dataset.page!=='note')show('note');openDoc(d.id)}else odOpen();
}
/* ---- Gọi OneDrive (Microsoft Graph), chỉ đọc ---- */
async function odApi(u){
  for(let k=0;;k++){const t=await odTok(k>0);let r;try{r=await fetch(u.startsWith('https:')?u:ODG+u,{headers:{Authorization:'Bearer '+t},cache:'no-store'})}catch{throw odErr('odnet')}
    if(r.ok)return r.json();if(r.status===401&&!k)continue;throw odErr(r.status===401||r.status===403?'odlogin':r.status===404?'odgone':'odnet')}
}
async function odInfo(i){ // địa chỉ tải sống vài phút tới một giờ, nên hết hạn thì xin lại
  const k='@microsoft.graph.downloadUrl',p='/me/drive/items/'+encodeURIComponent(i);let j=await odApi(p+'?$select=id,name,size,'+k);if(!j[k])j=await odApi(p);if(!j[k])throw odErr('odgone');OD.url.set(i,j[k]);return j;
}
const odWait=ms=>new Promise(r=>{const f=()=>{clearTimeout(t);removeEventListener('online',f);r()},t=setTimeout(f,ms);addEventListener('online',f)});
function odWhole(i,say){ // lấy cả file vào bộ nhớ, không ghi xuống máy
  let p=OD.all.get(i);if(!p){p=(async()=>{for(let k=0;;k++){if(!OD.url.has(i))await odInfo(i);let r;try{r=await fetch(OD.url.get(i),{cache:'no-store'})}catch{if(k>1)throw odErr('odnet');await odWait(1500);continue}
    if(!r.ok){OD.url.delete(i);if(k>1)throw odErr('odnet');continue}
    const n=+r.headers.get('content-length')||0,rd=r.body.getReader(),l=[];let got=0;try{for(;;){const {done,value}=await rd.read();if(done)break;l.push(value);got+=value.length;if(n)p.say?.(Math.min(99,Math.round(got/n*100)))}}catch{if(k>1)throw odErr('odnet');continue}return new Blob(l)}})();OD.all.set(i,p);p.finally(()=>OD.all.delete(i)).catch(()=>{})}
  if(say)p.say=say;return p;
}
function odFile(i,size){ // dùng như Blob: có size và slice().arrayBuffer(), mỗi khúc là một lần hỏi OneDrive
  let full=null;const part=async(a,z)=>{
    for(let k=0;;k++){if(full)return (await full).slice(a,z).arrayBuffer();
      try{if(!OD.url.has(i))await odInfo(i);const r=await fetch(OD.url.get(i),{headers:{Range:`bytes=${a}-${z-1}`},cache:'no-store'});
        if(r.status===206){const b=await r.arrayBuffer();if(b.byteLength===z-a)return b;throw odErr('odnet')}
        if(r.ok){r.body?.cancel().catch(()=>{});full=odWhole(i);full.catch(()=>full=null);continue} // máy chủ không chia khúc: đành lấy cả file
        OD.url.delete(i);if(k>2)throw odErr('odnet')}
      catch(e){if(e.message==='odlogin'||e.message==='odgone'||k>5)throw e;if(k===2&&navigator.onLine&&!(e.message in ODMSG)){full=odWhole(i);full.catch(()=>full=null);continue}if(k===1)toast('Mạng yếu, đang lấy lại trang từ OneDrive…');await odWait(1500*(k+1))}}};
  return {size,slice:(a=0,z=size)=>({arrayBuffer:()=>{a=Math.max(0,Math.min(size,a));z=Math.max(a,Math.min(size,z));return z>a?part(a,z):Promise.resolve(new ArrayBuffer(0))}})};
}
const odKeep=(id,f)=>{OD.mem.delete(id);OD.mem.set(id,f);while(OD.mem.size>2)OD.mem.delete(OD.mem.keys().next().value);return f}; // chỉ nhớ hai cuốn gần nhất
async function odBook(d,say){
  if(ART)throw odErr('odweb');const had=OD.mem.get(d.id);if(had)return odKeep(d.id,had);if(!navigator.onLine)throw odErr('odnet');
  const j=await odInfo(d.od.i);if(j.size&&j.size!==d.size){d.size=j.size;save('docs',d)}return odKeep(d.id,d.type==='pdf'?odFile(d.od.i,j.size):await odWhole(d.od.i,say));
}
/* ---- Bản giữ tạm: đúng một cuốn ---- */
const TAMAX=200*1048576,TADAY=7*864e5,tamGet=()=>fileDb('readonly',o=>o.get('tam')).catch(()=>null);
async function tamPut(id,f){
  if(f.size>TAMAX)return tamDrop();try{await fileDb('readwrite',o=>o.put({id,f,at:Date.now()},'tam'));OD.tam={id,n:f.size}}catch(e){console.warn('giữ tạm',e);await tamDrop()} // máy hết chỗ: vẫn đọc được, chỉ không nhớ
  if(!$('#notepage').hidden)renderSide();
}
async function tamDrop(id){if(id&&(await tamGet())?.id!==id)return;OD.tam=null;await fileDb('readwrite',o=>o.delete('tam')).catch(()=>{})}
async function tamTidy(){const t=await tamGet();if(!t)return;const d=D.docs.get(t.id);if(Date.now()-t.at>TADAY||!d||d.del||!d.ext)return tamDrop();OD.tam={id:t.id,n:t.f.size};if(RD.tab==='books')renderSide()}
/* ---- File của sách, dùng chung cho mọi nơi cần đọc sách. ask: đang có người bấm, được hiện câu hỏi; không thì im lặng trả null ---- */
async function bookFile(d,{ask,say}={}){
  const f=await fileDb('readonly',o=>o.get(d.id));if(f||!outside(d))return f||null;
  try{if(d.od)return await odBook(d,say);
    const m=OD.file.get(d.id);if(m)return m;const t=await tamGet();if(t?.id===d.id&&t.f?.size){OD.file.set(d.id,t.f);if(ask)tamPut(d.id,t.f);return t.f}const h=await fileDb('readonly',o=>o.get('fh_'+d.id)).catch(()=>null);
    if(h?.getFile){let p=await h.queryPermission({mode:'read'});if(p!=='granted'&&ask)p=await h.requestPermission({mode:'read'}).catch(()=>'');if(p==='granted'){const g=await h.getFile();OD.file.set(d.id,g);return g}}
    throw odErr('pick')}
  catch(e){if(ask)throw e;if(!(e?.message in ODMSG))console.warn('sách ngoài app',e);return null}
}
function outFail(d,e){ // hiện trong khung sách khi chưa lấy được file; trả về false nếu là lỗi khác
  const m=d&&outside(d)&&(ODMSG[e?.message]?e.message:/NotFound|NotReadable|NotAllowed/.test(e?.name)?'pick':'');if(!m)return false;OD.file.delete(d.id);
  $('#rscroll').innerHTML=`<div class="rmsg"><p>${ODMSG[m]}</p>${m==='odweb'?'':`<button class="btn pri" id="ragain"${m==='pick'?'':' data-net'}>${{odlogin:'Nối lại OneDrive',pick:'Chọn lại file'}[m]||'Thử lại'}</button>`}</div>`;
  const b=$('#ragain');if(b)b.onclick=()=>m==='odlogin'?odLogin(d.id):m==='pick'?outPick(d):openDoc(d.id);return true;
}
/* ---- Thêm sách mà không giữ file ---- */
async function outAdd(f,name,more,handle){
  const s=String.fromCharCode(...new Uint8Array(await f.slice(0,1024).arrayBuffer())),type=s.includes('%PDF-')?'pdf':s.startsWith('PK')?'epub':null;if(!type)throw Error(!f.size||!s?'blank':s.slice(60,68)==='BOOKMOBI'?'mobi':'type');
  if(type==='epub'&&more.od)f=await odWhole(more.od.i,t=>toast(`Đang lấy "${name}" từ OneDrive: ${t}%`));
  const id=await bookId(f),old=D.docs.get(id);let d=old&&!old.del?old:null;
  if(!d){const x=await bookFacts(f,type);d={id,type,t:(x.t||name.replace(/\.(pdf|epub)$/i,'')).slice(0,200),a:(x.a||'').slice(0,120),n:x.n,cover:x.cover,size:f.size,c:Date.now(),pos:{i:1,f:0},pct:0,marks:[],note:null,u:old?.u,...more};save('docs',d)}
  else if(!d.cloud&&!d.fb&&!await fileDb('readonly',o=>o.get(id))){delete d.od;delete d.ext;Object.assign(d,more);save('docs',d)} // sách đã có nhưng máy không có file: nối vào đây, giữ nguyên phần đã tô
  if(more.od)odKeep(id,f);else{OD.file.set(id,f);if(D.docs.get(id).ext)await tamPut(id,f);if(handle)await fileDb('readwrite',o=>o.put(handle,'fh_'+id)).catch(e=>console.warn('nhớ chỗ file',e))}
  BT.miss.delete(id);$('#toast').hidden=true;RD.tab='books';if(document.body.dataset.page!=='note')show('note');renderSide();openDoc(id);
}
const ODT=[{description:'Sách PDF, EPUB',accept:{'application/pdf':['.pdf'],'application/epub+zip':['.epub']}}];
async function outPick(d){ // d: sách đang chờ chọn lại file
  const go=async(f,h)=>{try{toast(`Đang mở "${f.name}"…`);await outAdd(f,f.name,{ext:1},h);if(d&&RD.open&&RD.open.id!==d.id)toast(`Đây là file khác với "${d.t}", nên app mở nó như một cuốn riêng.`)}catch(e){console.error('mở không lưu',e);toast(`"${f.name}": ${openErr(e)}`)}};
  // Android: bảng chọn file thường có OneDrive trong danh sách nhiều máy hơn, nên chỉ máy tính mới dùng cách nhớ chỗ file
  if(window.showOpenFilePicker&&!ART&&!/Android/i.test(navigator.userAgent)){let h;try{[h]=await showOpenFilePicker({types:ODT})}catch(e){if(e.name==='AbortError')return;console.warn(e)}if(h)return go(await h.getFile(),h)}
  const i=document.createElement('input');i.type='file';i.accept=$('#bookf').accept;i.onchange=()=>i.files[0]&&go(i.files[0]);i.click();
}
const addBookMenu=at=>menu(at,[['Từ máy này',()=>$('#bookf').click()],...(ART?[]:[['Từ OneDrive',odOpen]]),['Mở mà không lưu',()=>outPick()]]);
/* ---- Bảng OneDrive ---- */
const odStep=(t,x)=>`<li><b>${t}</b><span>${x}</span></li>`;
function odOpen(){
  let g=$('#oddlg');if(!g){document.body.insertAdjacentHTML('beforeend','<dialog id="oddlg" aria-labelledby="odh"><h2 id="odh">Sách trong OneDrive</h2><div id="odbox"></div></dialog>');g=$('#oddlg');g.onclick=odClick;g.addEventListener('submit',odSubmit);g.addEventListener('close',()=>OD.run++)}
  if(!g.open)g.showModal();OD.at=[];odDraw();
}
function odDraw(edit){
  const b=$('#odbox');if(!odId()||edit){
    b.innerHTML=`<p class="hint">Nối một lần thì mọi máy đều thấy sách trong OneDrive, chạm là đọc, không chiếm chỗ. Microsoft bắt mỗi người tự tạo một mã ứng dụng riêng, làm một lần là xong.</p>
<details class="odg"${edit?'':' open'}><summary>Cách lấy mã</summary><ol>${odStep('Tạo tài khoản Azure miễn phí',`Mở <a href="https://azure.microsoft.com/free" target="_blank" rel="noopener">azure.microsoft.com/free</a>, đăng nhập bằng tài khoản có OneDrive. Microsoft hỏi số điện thoại và một thẻ ngân hàng không phải thẻ trả trước để xác minh, có thể giữ tạm 1 USD rồi trả lại. Đừng chọn nâng cấp lên trả tiền.`)}${odStep('Tạo ứng dụng',`Mở <a href="https://entra.microsoft.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade" target="_blank" rel="noopener">App registrations</a>, bấm New registration. Tên ghi Hani Workspace. Ở Supported account types chọn <em>Any Entra ID Tenant + Personal Microsoft accounts</em>.`)}${odStep('Ghi địa chỉ app',`Ở Redirect URI chọn loại <em>Single-page application (SPA)</em>, dán địa chỉ này rồi bấm Register. <span class="odu"><code>${esc(odHome())}</code><button type="button" class="btn" data-od="copy">Chép</button></span>`)}${odStep('Chép mã về đây','Ở trang Overview, chép dòng <em>Application (client) ID</em> rồi dán vào ô dưới.')}</ol></details>
<form id="odform" novalidate><label>Application (client) ID<input name="c" value="${esc(odId())}" autocomplete="off" spellcheck="false" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"></label><p class="err" id="oderr" role="alert" hidden>Mã này không đúng dạng. Mã gồm 36 ký tự, có bốn dấu gạch ngang.</p><div class="acts"><button type="button" class="btn" data-od="pick">Mở không cần nối</button><button class="btn pri" data-net>Lưu và đăng nhập</button></div></form>`;return}
  if(!odOn()){b.innerHTML='<p class="hint">App chỉ xin quyền xem file, không sửa hay xoá được gì trong OneDrive.</p><div class="acts"><button type="button" class="btn" data-od="edit">Đổi mã ứng dụng</button><button type="button" class="btn pri" data-od="login" data-net>Đăng nhập Microsoft</button></div>';return}
  b.innerHTML=`<form id="odfind" role="search"><label class="find">${icn('search')}<input type="search" name="q" placeholder="Tìm tên sách" aria-label="Tìm trong OneDrive" autocomplete="off" enterkeyhint="search"></label></form><div id="odpath"></div><div id="odlist"></div><div class="acts"><button type="button" class="btn" data-od="out">Ngắt OneDrive ở máy này</button></div>`;odList();
}
async function odList(q,more){
  const run=++OD.run,e=$('#odlist'),at=OD.at.at(-1),F='$select=id,name,size,folder,file,parentReference&$top=200';
  $('#odpath').innerHTML=q?`<button type="button" class="btn" data-od="up">${icn('left')}Trở lại thư mục</button>`:at?`<button type="button" class="btn" data-od="up">${icn('left')}${esc(OD.at.at(-2)?.n||'OneDrive')}</button><b>${esc(at.n)}</b>`:'';
  if(!more)e.innerHTML='<p class="empty">Đang xem OneDrive…</p>';
  try{const j=await odApi(more||(q?`/me/drive/root/search(q='${encodeURIComponent(q.replace(/'/g,"''"))}')?${F}`:`/me/drive/${at?'items/'+encodeURIComponent(at.i):'root'}/children?${F}`));if(run!==OD.run)return;
    const l=(j.value||[]).filter(x=>x.folder&&!q||x.file&&/\.(pdf|epub)$/i.test(x.name)).sort((a,b)=>!!b.folder-!!a.folder||a.name.localeCompare(b.name,'vi',{numeric:true}));OD.next=j['@odata.nextLink']||'';
    const h=l.map(x=>x.folder?`<button type="button" class="odr" data-dir="${esc(x.id)}" data-n="${esc(x.name)}"><span><b>${esc(x.name)}</b><small>Thư mục, ${x.folder.childCount||0} mục</small></span>${icn('right')}</button>`:`<button type="button" class="odr" data-file="${esc(x.id)}" data-n="${esc(x.name)}" data-z="${+x.size||0}">${icn('book')}<span><b>${esc(x.name)}</b><small>${mb(x.size||0)}${q&&x.parentReference?.name?', trong '+esc(x.parentReference.name):''}</small></span></button>`).join('');
    e.querySelector('[data-od=more]')?.remove();if(more)e.insertAdjacentHTML('beforeend',h);else e.innerHTML=h||(OD.next?'':`<p class="empty">${q?'Không có sách nào khớp tên này.':'Thư mục này không có file PDF, EPUB hay thư mục con.'}</p>`);if(OD.next)e.insertAdjacentHTML('beforeend','<button type="button" class="btn" data-od="more">Xem thêm</button>');
  }catch(x){if(run!==OD.run)return;if(x.message==='odlogin'){e.innerHTML='<p class="empty">Phiên OneDrive trên máy này đã hết, hoặc tài khoản chưa cho app xem file.</p><button type="button" class="btn pri" data-od="login">Nối lại OneDrive</button>';return}console.warn('onedrive',x);e.innerHTML=`<p class="empty">${ODMSG[x.message]||'Chưa xem được OneDrive.'}</p><button type="button" class="btn" data-od="again">Thử lại</button>`}
}
async function odAdd(i,n,z){
  const had=live('docs').find(d=>d.od?.i===i);if(had){$('#oddlg').close();RD.tab='books';if(document.body.dataset.page!=='note')show('note');return openDoc(had.id)}
  if(OD.adding)return;OD.adding=true;toast(`Đang mở "${n}" từ OneDrive…`);
  try{const j=await odInfo(i);await outAdd(odFile(i,j.size||z),n,{od:{i}});$('#oddlg').close()}catch(e){console.error('onedrive',e);toast(ODMSG[e.message]||`"${n}": ${openErr(e)}`)}finally{OD.adding=false}
}
function odClick(e){
  const q=s=>e.target.closest(s);let b;if(b=q('[data-dir]')){OD.at.push({i:b.dataset.dir,n:b.dataset.n});return odList()}if(b=q('[data-file]'))return odAdd(b.dataset.file,b.dataset.n,+b.dataset.z);
  const k=q('[data-od]')?.dataset.od;if(!k)return;if(k==='copy')navigator.clipboard?.writeText(odHome()).then(()=>toast('Đã chép.'),()=>toast('Trình duyệt không cho chép. Bạn bôi dòng địa chỉ rồi chép tay nhé.'));
  else if(k==='pick'){$('#oddlg').close();outPick()}else if(k==='edit')odDraw(true);else if(k==='login')odLogin('',!odOn());else if(k==='more')odList('',OD.next);else if(k==='again')odList();
  else if(k==='up'){const f=$('#odfind');if(f.q.value){f.q.value=''}else OD.at.pop();odList()}else if(k==='out'){odSet1('onedrive',null);OD.mem.clear();OD.url.clear();odDraw();toast('Đã ngắt. Sách và phần đã tô vẫn còn trong danh sách.')}
}
function odSubmit(e){
  e.preventDefault();if(e.target.id==='odfind'){const q=e.target.q.value.trim();return odList(q)}
  const c=e.target.c.value.trim().toLowerCase(),ok=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(c);$('#oderr').hidden=ok;if(!ok)return;const r=rec('onedrive');delete r.del;r.od={c};save('days',r);odLogin('',true);
}
