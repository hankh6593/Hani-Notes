/* ---- Nhắc trên điện thoại: Google Tasks và Google Lịch, chỉ có ở bản web ----
   Google Tasks: danh sách riêng "Hani Chăm Chỉ", hai chiều (tên, ngày, đã xong). API của Google Tasks bỏ phần giờ, nên không nhắc đúng giờ được.
   Google Lịch: một lịch riêng cùng tên, app chỉ gửi sang. Việc và sự kiện có giờ thành cuộc hẹn kèm thông báo, điện thoại tự nhắc khi app đóng.
   Lịch riêng nên pullCal (chỉ đọc lịch chính) không lấy ngược về thành bản trùng. Quyền calendar.app.created chỉ đụng được tới lịch do app tạo.
   D.days 'gset' giữ gset:{on, l:id danh sách, c:id lịch, ts:lần lấy cuối, rem:nhắc trước mấy phút, m:{id việc:[id Google, trạng thái lần trước, giờ, lúc xong]}, ev:{id việc:[hash, lúc kết thúc]}}.
   Không ghi vào bản ghi của việc, vì nút Hoàn tác trả lại bản cũ của việc. */
const GSC=['https://www.googleapis.com/auth/tasks','https://www.googleapis.com/auth/calendar.app.created'],GNAME='Hani Chăm Chỉ',GT={busy:false,err:null,at:0,wait:0};
const gs=()=>({m:{},ev:{},ts:0,rem:0,...rec('gset').gset}),gtOn=()=>mailOn()&&!!gs().on,gtLive=()=>gtOn()&&tokLive(GSC);
const gsPut=g=>{const r=rec('gset');r.gset=g;save('days',r)};
const mergeGs=(a,b)=>({...a,...b,m:{...a.m,...b.m},ev:{...a.ev,...b.ev},ts:Math.min(a.ts||0,b.ts||0)}); // hai máy cùng gửi: b là bản mới hơn
const gTitle=t=>t.t.trim().replace(/\s+/g,' ').slice(0,1000),gDate=t=>t.date||t.due||'',gHour=t=>t.date&&t.start!=null?hm(t.start):'';
const gState=t=>JSON.stringify([gTitle(t),gDate(t),t.done?1:0]);
const gOut=t=>!!(t.del||t.ev||t.gc);
function gPendT(g){ // việc cần gửi sang Google Tasks
  const z=addD(today(),31),near=addD(today(),7);
  return [...D.tasks.values()].filter(t=>{const m=g.m[t.id];if(gOut(t))return !!m;if(!gTitle(t))return false;if(m)return m[1]!==gState(t)||m[2]!==gHour(t);const d=gDate(t);return !t.done&&d<=(t.rid?near:z)});
}
const gRem=(t,g)=>t.rem??(t.date&&t.start!=null&&g.rem!==''?g.rem:null);
function gEvent(t,g){ // cuộc hẹn cần có trong lịch riêng, hoặc null
  const rem=gRem(t,g),d=gDate(t);if(gOut({...t,ev:0})||t.done||rem==null||!d||d>addD(today(),31)||!gTitle(t))return null;
  const has=t.date&&t.start!=null,s=day(d);s.setMinutes(has?t.start:540);const e=new Date(+s+Math.max(5,has?t.est:15)*6e4);
  return {t:gTitle(t),s,e,rem,at:+s-rem*6e4,h:gHash(JSON.stringify([gTitle(t),d,has?t.start:null,has?t.est:0,rem]))};
}
function gPendE(g){
  const o=[],n=Date.now();
  for(const t of live('tasks')){const e=gEvent(t,g),m=g.ev[t.id];if(e&&(m?m[0]!==e.h:e.at>n))o.push([t.id,e])}
  for(const id in g.ev){const t=D.tasks.get(id);if(t&&!gEvent(t.del?{...t,done:1}:t,g)&&g.ev[id][1]>n)o.push([id,null])}
  return o;
}
const gEvId=id=>'hani'+[...new TextEncoder().encode(id)].map(b=>b.toString(16).padStart(2,'0')).join('');
const gBody=e=>{const timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone,at=d=>({dateTime:d.toISOString(),timeZone});return {summary:e.t,description:'Từ app Lịch và ghi chú. Hãy sửa trong app, sửa ở đây thì app không biết.',start:at(e.s),end:at(e.e),status:'confirmed',transparency:'transparent',reminders:{useDefault:false,overrides:[{method:'popup',minutes:e.rem}]}}};
const gone=e=>e.status===404||e.status===410;
async function gList(g){ // tìm hoặc tạo danh sách
  if(g.l)return;let pageToken='';
  do{const r=await gget('tasks','users/@me/lists',[['maxResults','100'],...(pageToken?[['pageToken',pageToken]]:[])]),x=r.items?.find(l=>l.title===GNAME);if(x)g.l=x.id;pageToken=r.nextPageToken}while(!g.l&&pageToken);
  if(!g.l)g.l=(await gget('tasks','users/@me/lists',[],'POST',{title:GNAME})).id;g.m={};g.ts=0;
}
const gPath=(g,id)=>`lists/${encodeURIComponent(g.l)}/tasks${id?'/'+encodeURIComponent(id):''}`;
async function gPullT(g,same){ // lấy những gì vừa đổi ở Google Tasks
  const t0=Date.now(),l=[];let pageToken='',n=0;
  do{const r=await gget('tasks',gPath(g),[['maxResults','100'],['showCompleted','true'],['showHidden','true'],['showDeleted','true'],...(g.ts?[['updatedMin',new Date(g.ts-6e5).toISOString()]]:[]),...(pageToken?[['pageToken',pageToken]]:[])]);if(!same())return;l.push(...r.items||[]);pageToken=r.nextPageToken}while(pageToken);
  const by=new Map(Object.entries(g.m).map(([k,v])=>[v[0],k]));
  for(const r of l){
    const mark=/Hani#(\S+)/.exec(r.notes||'')?.[1],id=by.get(r.id)||mark||'gt'+gHash(r.id),m=g.m[id];let t=D.tasks.get(id);
    if(r.deleted){if(m&&m[0]===r.id)m[0]='';continue} // xoá bên Google: việc trong app vẫn còn, chỉ gửi lại khi được sửa
    if(m&&m[0]&&m[0]!==r.id)continue;const title=(r.title||'').trim().replace(/\s+/g,' '),date=r.due?.slice(0,10)||'',done=r.status==='completed'?1:0,rs=JSON.stringify([title,date,done]);
    if(!t){if(mark||done||!title)continue;t=newTask({id,t:title.slice(0,1000),note:(r.notes||'').slice(0,5000),date:date||null,src:'gtasks'});save('tasks',t);g.m[id]=[r.id,rs,''];n++;continue}
    if(!m||!m[0]){g.m[id]=[r.id,rs,m?m[2]:''];continue}
    if(rs===m[1]||t.del)continue;const base=JSON.parse(m[1]),clean=gState(t)===m[1];
    const x={...t};if(clean){if(title&&title!==base[0])x.t=title;if(date!==base[1]){if(x.date||!x.due){x.date=date||null;if(!date)x.start=null}else x.due=date||null}}
    if((clean||done)&&done!==base[2]&&!!x.done!==!!done){x.done=!!done;x.doneAt=done?Date.parse(r.completed)||Date.now():null}
    m[1]=rs;if(gState(x)!==gState(t)){save('tasks',x);n++}
  }
  g.ts=t0;if(n)refresh();
}
async function gPool(l,fn){let i=0,err=null;await Promise.all([0,1,2,3].map(async()=>{while(i<l.length&&!err)try{await fn(l[i++])}catch(e){err=e}}));if(err)throw err}
async function gPushT(g,same){
  await gPool(gPendT(g).map(t=>t.id),async id=>{
    if(!same())return;const t=D.tasks.get(id),m=g.m[id],send=(p,method,b)=>gget('tasks',gPath(g,p),[],method,b);
    if(gOut(t)){if(m?.[0])await send(m[0],'DELETE').catch(e=>{if(!gone(e))throw e});delete g.m[id];return}
    const h=gState(t),s=gHour(t),d=gDate(t),b={title:gTitle(t),due:d?d+'T00:00:00.000Z':null,status:t.done?'completed':'needsAction'};if(!t.done)b.completed=null;
    if(t.src!=='gtasks'&&(!m?.[0]||m[2]!==s))b.notes=(s?`Lúc ${s}\n`:'')+'Hani#'+id;
    let gid=m?.[0];if(gid)try{await send(gid,'PATCH',b)}catch(e){if(!gone(e))throw e;gid='';if(t.src!=='gtasks')b.notes=(s?`Lúc ${s}\n`:'')+'Hani#'+id}
    if(!gid)gid=(await send('','POST',b)).id;g.m[id]=[gid,h,s,t.done?Date.now():0];
  });
  for(const id in g.m)if(g.m[id][3]&&Date.now()-g.m[id][3]>30*864e5)delete g.m[id]; // việc xong đã lâu thì thôi theo dõi
}
async function gPushE(g,same){
  const mk=async()=>{const r=await gget('cal','calendars',[],'POST',{summary:GNAME,description:'Lời nhắc từ app Lịch và ghi chú',timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone});g.c=r.id;g.ev={};await gget('cal','users/me/calendarList/'+encodeURIComponent(g.c),[],'PATCH',{selected:true}).catch(e=>console.warn('calendarList',e))};
  if(g.c)await gget('cal','calendars/'+encodeURIComponent(g.c),[]).catch(e=>{if(!gone(e))throw e;g.c=''}); // người dùng có thể đã xoá lịch này
  if(!same())return;if(!g.c)await mk();const p='calendars/'+encodeURIComponent(g.c)+'/events';
  await gPool(gPendE(g),async([id,e])=>{
    if(!same())return;const eid=gEvId(id);
    if(!e){await gget('cal',p+'/'+eid,[],'DELETE').catch(x=>{if(!gone(x))throw x});delete g.ev[id];return}
    const b=gBody(e),add=()=>gget('cal',p,[],'POST',{id:eid,...b}),put=()=>gget('cal',p+'/'+eid,[],'PUT',b);
    if(g.ev[id])await put().catch(x=>{if(!gone(x))throw x;return add()});else await add().catch(x=>{if(x.status!==409)throw x;return put()});
    g.ev[id]=[e.h,+e.e];
  });
  for(const id in g.ev)if(g.ev[id][1]<Date.now()-864e5)delete g.ev[id];
}
async function gSync(ask){ // ask: người dùng vừa bấm, được mở cửa sổ của Google
  if(GT.busy||!mailOn()||(!ask&&!gtLive()))return;
  if(!Y.ready){if(ask)toast(Y.state==='tab'?'App đang mở ở tab khác. Bạn bấm nút này ở tab đó nhé.':'App đang đồng bộ dữ liệu. Bạn thử lại sau vài giây nhé.');return}
  const u=Y.user,gen=ML.gen,same=()=>Y.user===u&&ML.gen===gen;GT.busy=true;GT.err=null;drawGt();let g=null;
  try{
    if(!tokLive(GSC)){const ok=await getTok(GSC,same);if(!ok)return}
    g=structuredClone(gs());g.on=1;const errs=[];
    try{for(let i=0;i<2;i++)try{await gList(g);if(same())await gPullT(g,same);if(same())await gPushT(g,same);break}catch(e){if(i||e.status!==404)throw e;g.l=''}}catch(e){errs.push(e)} // danh sách bị xoá bên Google thì tạo lại
    if(same())try{for(let i=0;i<2;i++)try{await gPushE(g,same);break}catch(e){if(i||e.status!==404)throw e;g.c=''}}catch(e){errs.push(e)}
    if(errs.length)throw errs.find(e=>e.code==='login')||Object.assign(errs[0],{all:errs});GT.at=Date.now();
  }catch(e){if(!same())return;console.error('gtask',e);if(e.code==='login'||e.code==='scope')ML.tok=null;if(!/popup-closed|cancelled/.test(e.code||''))GT.err=e;GT.wait=Date.now()+6e4}
  finally{GT.busy=false;if(g&&same()&&(g.l||g.c)){const c=gs();if(JSON.stringify({...c,ts:0})!==JSON.stringify({...g,rem:c.rem,ts:0})||g.ts-c.ts>18e5)gsPut({...g,rem:c.rem})}if(same())drawGt()}
}
async function gOff(wipe){ // ngừng nối; wipe: xoá luôn danh sách và lịch bên Google
  const g=gs();
  if(wipe){if(GT.busy)return toast('Đang gửi sang Google. Bạn thử lại sau vài giây nhé.');GT.busy=true;const u=Y.user,same=()=>Y.user===u;try{if(!tokLive(GSC)&&!await getTok(GSC,same))return;const ok=e=>{if(!gone(e))throw e};if(g.l)await gget('tasks','users/@me/lists/'+encodeURIComponent(g.l),[],'DELETE').catch(ok);if(g.c)await gget('cal','calendars/'+encodeURIComponent(g.c),[],'DELETE').catch(ok);if(!same())return;g.l=g.c=''}catch(e){if(!same())return;if(!/popup-closed|cancelled/.test(e.code||''))GT.err=e;return}finally{GT.busy=false;drawGt()}}
  ML.gen++;ML.busy=GT.busy=false;const tok=tokLive(GSC)&&!mailHas()&&ML.tok;gsPut({...g,on:0,m:{},ev:{},ts:0});GT.err=null;if(tok){ML.tok=null;revokeTok(tok)}drawGt();
  toast(wipe?'Đã ngừng nối và xoá danh sách, lịch của app bên Google.':'Đã ngừng nối. Những gì đã gửi vẫn nằm bên Google.');
}
function drawGt(){
  const el=$('#dgt');if(!el)return;if(ART||!syncOn){el.hidden=true;return}el.hidden=false;const g=gs(),on=gtOn();
  let h=secHead('Nhắc trên điện thoại',on?`<button class="lk" data-g="more">Cài đặt</button>`:'');if(GT.err)h+=`<p class="merr" role="alert">${mailErr(GT.err)}</p>`;
  if(!Y.user)h+='<p class="hint">Đăng nhập Google trong app để nối với Google Tasks và Google Lịch.</p>';
  else if(!on)h+=`<p class="hint">Việc sẽ nằm trong Google Tasks, việc có giờ sẽ được Google Lịch nhắc cả khi app đóng.</p><button class="btn pri" data-g="go" ${GT.busy?'disabled':''}>${GT.busy?'Đang nối…':'Nối Google Tasks'}</button>`;
  else{const n=new Set([...gPendT(g).map(t=>t.id),...gPendE(g).map(x=>x[0])]).size;
    h+=`<p class="hint">${GT.busy?'Đang gửi sang Google…':n?`${n} thay đổi chưa gửi sang Google, điện thoại chưa biết để nhắc.`:'Google đã có đủ việc của bạn.'}</p>`;if(!GT.busy)h+=`<button class="btn ${n?'pri':''}" data-g="go">${n?'Gửi sang Google':'Lấy từ Google Tasks'}</button>`}
  if(el._h!==h){el._h=h;el.innerHTML=h}
}
function initGt(){
  if(ART)return;
  $('#dgt').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;if(b.dataset.g==='go')return gSync(true);
    const g=gs(),l=[[0,'Nhắc đúng giờ'],[5,'Nhắc trước 5 phút'],[10,'Nhắc trước 10 phút'],[30,'Nhắc trước 30 phút'],['','Chỉ khi tôi đã chọn']];
    menu(b,[...l.map(([v,n])=>[(g.rem===v?'✓ ':'')+n,()=>{gsPut({...gs(),rem:v});drawGt();toast(v===''?'App chỉ nhắc những việc bạn đã chọn Nhắc.':`Việc có giờ mà chưa chọn Nhắc: ${n.toLowerCase()}.`)}]),['Ngừng nối',()=>gOff(false)],['Ngừng và xoá hết',()=>gOff(true),'bad']]);
  });
  setInterval(()=>{if(document.hidden||GT.busy||!gtOn())return;drawGt();if(!gtLive()||!Y.ready||Date.now()<GT.wait)return;const g=gs();if(gPendT(g).length||gPendE(g).length||Date.now()-GT.at>6e5)gSync()},5000);
}
