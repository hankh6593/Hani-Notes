/* ---- Email: Gmail và Google Lịch, chỉ đọc, chỉ có ở bản web ----
   Trình duyệt hỏi thẳng Google bằng quyền tạm khoảng 1 giờ (FB.google). Quyền này chỉ nằm trong tab, không lưu vào kho dữ liệu.
   Thư không được lưu lại, trừ thư mà người dùng bấm "Thành việc": việc có trường m:{id,from}.
   Cuộc hẹn thành sự kiện trong D.tasks, id 'gc…' cố định theo cuộc hẹn nên hai máy không tạo trùng; gc:{id,h}, h là bản Google gửi lần trước.
   'mlbo'.keep giữ các thư đã bỏ qua, 'mlbo'.off là lúc gỡ Gmail lần cuối (đồng bộ sang máy khác, để máy đó cũng ngừng lấy). */
const ML={tok:null,exp:0,list:null,busy:false,err:null,at:0,gen:0},MSC=['https://www.googleapis.com/auth/calendar.events.readonly','https://www.googleapis.com/auth/gmail.readonly'];
const mailOn=()=>!ART&&!!Y.user,mailHas=()=>ML.on&&ML.at>(rec('mlbo').off||0),tokLive=sc=>mailOn()&&ML.uid===Y.user.uid&&ML.tok&&Date.now()<ML.exp&&sc.every(s=>ML.sc.includes(s)),mailLive=()=>tokLive(MSC);
// Một quyền tạm dùng chung cho Email và Nhắc trên điện thoại, để mỗi giờ chỉ phải bấm một lần
async function getTok(want,same){const u=Y.user,sc=[...new Set([...(mailHas()?MSC:[]),...(gtOn()?GSC:[]),...want])],tok=await FB.google(sc,u.email);if(!same())return false;ML.tok=tok;ML.sc=sc;ML.uid=u.uid;ML.exp=Date.now()+55*6e4;return true}
const revokeTok=token=>fetch('https://oauth2.googleapis.com/revoke',{method:'POST',mode:'no-cors',body:new URLSearchParams({token})}).catch(()=>{}); // Google không cho đọc câu trả lời
const mailUrl=id=>`https://mail.google.com/mail/?authuser=${encodeURIComponent(Y.user?.email||'')}#all/${encodeURIComponent(id)}`;
async function gget(api,path,q,method='GET',body){
  const u=new URL({cal:'https://www.googleapis.com/calendar/v3/',mail:'https://gmail.googleapis.com/gmail/v1/',tasks:'https://tasks.googleapis.com/tasks/v1/'}[api]+path);for(const [k,v] of q)u.searchParams.append(k,v);
  const r=await fetch(u,{method,headers:{Authorization:'Bearer '+ML.tok,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});if(r.ok)return r.status===204?null:r.json();
  const j=await r.json().catch(()=>({})),s=JSON.stringify(j);throw Object.assign(Error(j.error?.message||'HTTP '+r.status),{api,status:r.status,code:r.status===401?'login':/SERVICE_DISABLED|accessNotConfigured/.test(s)?'api':/SCOPE_INSUFFICIENT|insufficientPermissions/.test(s)?'scope':r.status===429||/rateLimit|quotaExceeded/i.test(s)?'busy':'http'});
}
/* Lịch */
const gHash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=(a*33^c)>>>0;b=(b*31+c)>>>0}return a.toString(36)+b.toString(36)};
function gParts(e){ // một cuộc hẹn của Google thành một hay nhiều sự kiện theo ngày
  const t=(e.summary||'(Không có tên)').slice(0,300),a=e.start,b=e.end;if(!a||!b)return [];
  if(a.date){const o=[];for(let d=a.date;d<b.date&&o.length<31;d=addD(d,1))o.push({t,date:d,start:null,est:30});return o}
  const s=new Date(a.dateTime),z=new Date(b.dateTime),m=s.getHours()*60+s.getMinutes();return [{t,date:iso(s),start:m,est:Math.min(1440-m,Math.max(5,Math.round((z-s)/6e4)))}];
}
async function pullCal(same){
  const from=addD(today(),-1),to=addD(today(),31),l=[];let pageToken='';
  do{const r=await gget('cal','calendars/primary/events',[['timeMin',day(from).toISOString()],['timeMax',day(to).toISOString()],['singleEvents','true'],['maxResults','250'],...(pageToken?[['pageToken',pageToken]]:[])]);if(!same())return;l.push(...r.items||[]);pageToken=r.nextPageToken}while(pageToken&&l.length<2000);
  const seen=new Set;let n=0;
  for(const e of l){if(e.status==='cancelled'||e.eventType==='workingLocation'||e.attendees?.some(a=>a.self&&a.responseStatus==='declined'))continue;
    for(const p of gParts(e)){const id='gc'+gHash(Y.user.uid+'|'+e.id+(p.start==null?'|'+p.date:'')),h=JSON.stringify([p.t,p.date,p.start,p.est]),o=D.tasks.get(id);seen.add(id);
      if(o?.gc?.h===h&&!(o.del&&o.gc.off))continue; // Google không đổi thì giữ những gì người dùng đã sửa hoặc xoá trong app
      const x=o?{...o,...p}:newTask({id,...p,ev:true,src:'gcal'});delete x.del;x.gc={id:e.id,h};save('tasks',x);n++}}
  if(!pageToken)for(const t of live('tasks'))if(t.gc&&t.date>=from&&t.date<to&&!seen.has(t.id)){t.del=1;t.gc.off=1;save('tasks',t);n++} // cuộc hẹn đã huỷ hoặc dời đi
  if(n)refresh();
}
/* Thư */
const mhead=(m,k)=>m.payload?.headers?.find(h=>h.name.toLowerCase()===k)?.value||'';
const plainTxt=s=>new DOMParser().parseFromString(s||'','text/html').body.textContent;
async function pullMail(same){
  const r=await gget('mail','users/me/messages',[['q','in:inbox newer_than:7d -category:promotions -category:social'],['maxResults','30']]),ids=(r.messages||[]).map(m=>m.id),o=[];
  for(let i=0;i<ids.length;i+=10){if(!same())return;o.push(...await Promise.all(ids.slice(i,i+10).map(id=>gget('mail','users/me/messages/'+id,[['format','metadata'],['metadataHeaders','From'],['metadataHeaders','Subject']]))))}
  if(!same())return;ML.list=o.map(m=>{const f=mhead(m,'from');return {id:m.id,from:f.replace(/\s*<[^>]*>\s*$/,'').replace(/^"|"$/g,'')||f.replace(/[<>]/g,''),t:mhead(m,'subject')||'(Không có tiêu đề)',x:plainTxt(m.snippet),at:+m.internalDate,un:!!m.labelIds?.includes('UNREAD')}}).sort((a,b)=>b.at-a.at);
}
async function pullGoogle(ask){ // ask: được phép mở cửa sổ của Google, chỉ khi người dùng vừa bấm
  if(ML.busy||!mailOn())return;if(!ask&&!(mailLive()&&mailHas()))return;const u=Y.user,g=ML.gen,same=()=>Y.user===u&&ML.gen===g;ML.busy=true;ML.err=null;
  try{
    if(!mailLive()&&!await getTok(MSC,same))return;
    drawMail();const l=(await Promise.allSettled([pullCal(same),pullMail(same)])).filter(r=>r.status==='rejected').map(r=>r.reason);if(!same())return;
    if(l.length<2){ML.at=Date.now();ML.on=true;await meta('gmail/'+u.uid,ML.at)}if(l.length)throw l.find(e=>e.code==='login')||Object.assign(l[0],{all:l});
  }catch(e){if(!same())return;console.error('google',e);if(e.code==='login'||e.code==='scope')ML.tok=null;if(!/popup-closed|cancelled/.test(e.code||''))ML.err=e}
  finally{ML.busy=false;if(same()){drawMail();renderDay()}}
}
function mailErr(e){
  const api={cal:['calendar-json.googleapis.com','Google Calendar API'],mail:['gmail.googleapis.com','Gmail API'],tasks:['tasks.googleapis.com','Google Tasks API']};
  const off=(e.all||[e]).filter(x=>x.code==='api');if(off.length)return `Dự án Firebase chưa bật ${off.map(x=>`<a href="https://console.cloud.google.com/apis/library/${api[x.api][0]}?project=${encodeURIComponent(FIREBASE.projectId)}" target="_blank" rel="noopener noreferrer">${api[x.api][1]}</a>`).join(' và ')}. Mở link, bấm Enable, đợi vài phút rồi thử lại.`;
  return esc({scope:'Bạn chưa cho app đủ quyền. Bấm lại và đánh dấu tất cả các ô.',login:'Quyền đọc đã hết hạn. Bấm Cập nhật để lấy lại.',busy:'Google đang bận. Bạn thử lại sau một chút nhé.','auth/popup-blocked':'Chrome đã chặn cửa sổ của Google. Hãy cho phép cửa sổ bật lên rồi thử lại.','auth/user-mismatch':'Bạn vừa chọn tài khoản khác. Hãy chọn đúng tài khoản đang đăng nhập app.'}[e.code]||(navigator.onLine?'Chưa lấy được từ Google: '+(e.message||e.code):'Đang mất mạng.'));
}
function drawMail(){
  if(ART||$('#mailpage').hidden)return;const no=new Set(rec('mlbo').keep||[]),done=new Set(live('tasks').map(t=>t.m?.id).filter(Boolean)),l=(ML.uid===Y.user?.uid&&ML.list||[]).filter(m=>!no.has(m.id)),evs=live('tasks').filter(t=>t.gc&&t.date===today()).sort((a,b)=>(a.start??-1)-(b.start??-1));
  $('#mhead').innerHTML=`<h1>Email</h1>${mailOn()&&mailHas()?`<div><button class="btn" data-m="off">Gỡ Gmail</button><button class="btn pri" data-m="pull" ${ML.busy?'disabled':''}>${ML.busy?'Đang lấy…':'Cập nhật'}</button></div>`:''}`;
  let h=ML.err?`<p class="merr" role="alert">${mailErr(ML.err)}</p>`:'';
  if(!Y.user)h+='<div class="mhi"><p>Đăng nhập Google trong app trước, rồi quay lại đây để nối Gmail và Google Lịch.</p><button class="btn pri" data-m="login">Đăng nhập Google</button></div>';
  else if(!mailHas())h+=`<div class="mhi"><p>Cuộc hẹn trong Google Lịch sẽ hiện ở trang Lịch và Hôm nay. Thư mới trong 7 ngày sẽ hiện ở đây, bấm một nút là thành việc.</p><p>Trang này chỉ đọc, không gửi, sửa hay xoá gì trong Gmail và Google Lịch. Bạn gỡ ra lúc nào cũng được.</p><button class="btn pri" data-m="pull" ${ML.busy?'disabled':''}>${ML.busy?'Đang nối…':'Nối Gmail và Google Lịch'}</button></div>`;
  else{
    h+=`<h2>Cuộc hẹn hôm nay</h2>${evs.length?`<ul class="mev">${evs.map(t=>`<li><time>${t.start==null?'Cả ngày':hm(t.start)}</time><b>${esc(t.t)}</b></li>`).join('')}</ul>`:'<p class="empty">Hôm nay không có cuộc hẹn nào từ Google Lịch.</p>'}<h2>Thư trong 7 ngày</h2>`;
    h+=!ML.list||ML.uid!==Y.user.uid?`<p class="empty">${ML.busy?'Đang lấy thư…':'Bấm Cập nhật để xem thư mới.'}</p>`:l.length?`<ul id="gmlist">${l.map(m=>`<li data-mid="${esc(m.id)}" class="${m.un?'un':''}"><a href="${esc(mailUrl(m.id))}" target="_blank" rel="noopener noreferrer"><b>${esc(m.t)}</b><small>${esc(m.from)} · ${rel(iso(new Date(m.at)))}</small><em>${esc(m.x)}</em></a>${done.has(m.id)?'<span class="ok">Đã thành việc</span>':'<button class="btn pri" data-m="task">Thành việc</button><button class="btn" data-m="skip">Bỏ qua</button>'}</li>`).join('')}</ul>`:'<p class="empty">Không còn thư nào cần xem.</p>';
  }
  $('#mbody').innerHTML=h;
}
const mailStale=()=>mailOn()&&mailHas()&&Date.now()-ML.at>36e5;
async function mailUser(){ // gọi mỗi khi đổi tài khoản
  if(ART)return;ML.tok=ML.list=ML.err=null;ML.at=ML.exp=0;ML.on=false;GT.err=null;const u=Y.user;if(u){const t=await meta('gmail/'+u.uid).catch(()=>0);if(Y.user!==u)return;if(t){ML.on=true;ML.at=Math.max(ML.at,t)}}drawMail();renderDay();
}
function mailOff(drop){ // gỡ khỏi app: bỏ quyền ở Google, quên thư đã lấy; việc tạo từ thư vẫn còn
  const tok=mailLive()&&ML.tok,ids=drop?live('tasks').filter(t=>t.gc).map(t=>t.id):[],each=f=>{for(const i of ids){const t=D.tasks.get(i);f(t);save('tasks',t)}refresh()};ML.gen++;GT.busy=false;ML.tok=ML.list=ML.err=null;ML.at=ML.exp=0;ML.on=false;meta('gmail/'+Y.user.uid,0).catch(()=>{});
  const r=rec('mlbo');r.off=Date.now();save('days',r);each(t=>{t.del=1;t.gc.off=1});drawMail();
  if(tok)revokeTok(tok); // bỏ hết quyền; Nhắc trên điện thoại sẽ xin lại phần của nó ở lần bấm sau
  toast(`Đã gỡ Gmail và Google Lịch${ids.length?`, bỏ ${ids.length} cuộc hẹn khỏi lịch`:''}.`,ids.length?()=>each(t=>{delete t.del;delete t.gc.off}):null);
}
function renderMail(){drawMail();if(mailLive()&&Date.now()-ML.at>3e5)pullGoogle()}
function initMail(){
  if(ART){document.querySelector('nav [data-p=mail]').hidden=true;return}setInterval(()=>{if(!document.hidden&&mailLive()&&Date.now()-ML.at>6e5)pullGoogle()},6e4);
  $('#mailpage').addEventListener('click',e=>{
    const a=e.target.closest('[data-m]')?.dataset.m,m=ML.list?.find(x=>x.id===e.target.closest('[data-mid]')?.dataset.mid);if(a==='pull')return pullGoogle(true);if(a==='off')return menu(e.target.closest('[data-m]'),[['Gỡ, bỏ cuộc hẹn',()=>mailOff(true)],['Gỡ, giữ cuộc hẹn',()=>mailOff(false)]]);if(a==='login')return $('#sin').click();if(!m)return;
    if(a==='task'){const t=newTask({t:m.t.slice(0,300),note:`Từ: ${m.from}`,m:{id:m.id,from:m.from.slice(0,200)},src:'gmail'});save('tasks',t);refresh();drawMail();toast(`Đã thêm việc "${t.t}"`,()=>{t.del=1;save('tasks',t);refresh();drawMail()},['Sửa',()=>editTask(D.tasks.get(t.id))])}
    if(a==='skip'){const put=f=>{const r=rec('mlbo');r.keep=f(r.keep||[]).slice(-500);save('days',r);drawMail()};put(l=>[...l,m.id]);toast('Đã bỏ qua. Thư vẫn nằm trong Gmail.',()=>put(l=>l.filter(i=>i!==m.id)))}
  });
}
