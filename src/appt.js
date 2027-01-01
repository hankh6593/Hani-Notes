/* ---- Ghi chú của cuộc hẹn ----
   Mỗi cuộc hẹn có một ghi chú riêng, nối ở phía việc: t.apn = id ghi chú (ghi chú khoá vẫn tìm được, vì vỏ của nó giữ nguyên id).
   Ghi chú nhớ tên, tiêu đề, ngày app tự điền ở n.ap={n,t,d}: cuộc hẹn đổi tên hay dời giờ thì đổi theo, trừ chỗ người dùng đã tự sửa.
   "Lần trước" là cuộc hẹn sớm hơn có ghi chú hoặc có bản ghi ở trang Họp, và cùng một trong các thứ sau: việc lặp lại, chuỗi trong Google Lịch, tên (không kể hoa thường), nhóm tự nối t.ag.
   t.ap0: ghi chú thường mà người dùng tự chọn làm lần trước. Việc đã xoá vẫn được tính, để gỡ Google Lịch thì không mất dấu. Tất cả chạy trên máy, không AI. */
const AP={id:null,f0:'',prev:[]},APB='bookhen';
const apNote=t=>{const n=t?.apn&&raw('notes',t.apn);return n&&!n.del?n:null};
const apTask=id=>{let r=null;for(const t of D.tasks.values())if(t.apn===id&&(!r||r.del&&!t.del))r=t;return r};
const apName=s=>{s=String(s||'').normalize('NFC').toLocaleLowerCase('vi').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();return s==='không có tên'?'':s};
const apKeys=t=>[t.ag&&'g'+t.ag,t.rid&&'r'+t.rid,t.gc?.id&&'c'+t.gc.id.replace(/_\d{8}(T\d{6}Z?)?$/,''),apName(t.t)&&'n'+apName(t.t)].filter(Boolean);
const apCan=t=>!!(t&&t.date&&(t.ev||t.start!=null||t.apn));
const apWhen=t=>`${rel(t.date)}${t.start!=null?`, ${hm(t.start)} – ${hm(Math.min(1440,t.start+t.est))}`:''}`;
/* ---- Nội dung ngắn của một lần gặp ---- */
function apText(n){ // vài dòng đầu, bỏ tên và ngày app tự điền. Ghi chú có khoá thì không bao giờ hiện chữ ở ngoài
  const l=n.pages.flatMap(p=>{const f={...p.f};for(const k of ['title','date','project','version'])delete f[k];return [pageText({...p,f}),handOf(p)]}).join('\n').split('\n').map(s=>s.trim()).filter(Boolean);
  if(l.length)return cutName(l.slice(0,4).join(' · '),220).slice(1,-1);const k=n.pages.filter(p=>D.ink.get(p.id)?.s?.length).length;return k?`Viết tay, ${k} trang`:'';
}
const apMeets=()=>{const m=new Map;for(const r of meets()){const d=new Date(r.c),k=iso(d);if(!m.has(k))m.set(k,[]);m.get(k).push([d.getHours()*60+d.getMinutes(),r])}return m};
const apMeet=(t,ms=apMeets())=>t.ev&&t.start!=null&&ms.get(t.date)?.find(([m])=>m>=t.start-10&&m<t.start+t.est)?.[1]||null; // cùng cách meet.js đoán tên cuộc họp
const apSaid=(n,r)=>n?.lk?'Ghi chú có khoá':n&&apText(n)||(r?cutName(r.mt.sum||r.mt.n||r.mt.x.map(x=>x[1]).join(' ')||'Có bản ghi cuộc họp',220).slice(1,-1):'');
function apPrev(t){ // các lần trước, mới nhất đứng đầu: {d, s:chữ, n:ghi chú, r:cuộc họp}
  if(!t?.date)return [];const ms=apMeets(),pool=[];for(const x of D.tasks.values()){if(x===t||x.id===t.id||!x.date)continue;const n=apNote(x),r=x.del?null:apMeet(x,ms);if(n||r||x.ag)pool.push({x,n,r,k:apKeys(x)})}
  const keys=new Set(apKeys(t)),in1=new Set;for(let go=true;go;){go=false;for(const p of pool)if(!in1.has(p)&&p.k.some(k=>keys.has(k))){in1.add(p);p.k.forEach(k=>keys.add(k));go=true}}
  const out=[],had=new Set([t.apn]),add=(d,m,n,r)=>{if(n&&had.has(n.id))return;const s=apSaid(n,r);if(!s)return;if(n)had.add(n.id);out.push({d,m,s,n,r})},at=t.start??-1;
  for(const {x,n,r} of in1)if(x.date<t.date||x.date===t.date&&(x.start??-1)<at)add(x.date,x.start??-1,n,r);
  for(const id of [t,...[...in1].map(p=>p.x)].map(x=>x.ap0)){const n=id&&raw('notes',id);if(n&&!n.del)add(iso(new Date(n.c)),-1,n,null)}
  return out.sort((a,b)=>b.d.localeCompare(a.d)||b.m-a.m);
}
const apDay=d=>`${DOW[day(d).getDay()]} ${dm(d)}${d.slice(0,4)!==today().slice(0,4)?'/'+d.slice(0,4):''}`;
/* ---- Mở, tạo ---- */
const apAuto=t=>({n:`${cutName(t.t,90).slice(1,-1)} · ${dm(t.date)}`,t:t.t,d:`${t.date.split('-').reverse().join('/')}${t.start!=null?' '+hm(t.start):''}`});
function apFill(n,t){ // điền tên, tiêu đề, ngày giờ; chỗ người dùng đã sửa thì để yên
  const o=n.ap||{},a=apAuto(t);let ch=false;if((n.name||'')===(o.n||'')&&n.name!==a.n){n.name=a.n;ch=true}
  const fs=template(n.pages[0].tpl).fields,f=n.pages[0].f;for(const [k,v,w] of [['title',a.t,o.t],['date',a.d,o.d]])if(fs.some(x=>x.k===k)&&(f[k]||'')===(w||'')&&f[k]!==v){f[k]=v;ch=true}
  if(ch||!n.ap)n.ap=a;return ch;
}
function apSync(){ // ghi chú đang mở mà cuộc hẹn vừa đổi tên hay dời giờ: điền lại ngay
  const n=N.note,t=n?.ap&&!isLocked(n)&&apTask(n.id);if(!t||t.del||!t.date||!apFill(n,t))return;save('notes',n);const v=N.views.find(v=>v.id===n.pages[0].id);
  for(const e of v?.fields?.children||[])if(['title','date'].includes(e.dataset.k)&&e!==document.activeElement&&e.value!==n.pages[0].f[e.dataset.k])e.value=n.pages[0].f[e.dataset.k]||'';noteNames();renderSide();
}
function apMake(t){
  const p=apPrev(t).find(x=>x.n)?.n,o=p&&noteRd(p.id),tpl=o&&PICK.includes(o.pages[0].tpl)?o.pages[0].tpl:'linev';let b=p&&D.books.get(p.book);
  if(!b||b.del){b=D.books.get(APB);if(!b||b.del){b={...(b||{id:APB,n:'Cuộc hẹn',c:Date.now()})};delete b.del;save('books',b)}} // id cố định để hai máy không tạo sổ trùng
  const n=makeNote(b.id,tpl,true);delete n.pages[0].f.date;apFill(n,t);save('notes',n);t.apn=n.id;save('tasks',t);return n;
}
function apOpen(id){
  const t=D.tasks.get(id);if(!t||t.del||!t.date)return;const was=document.body.dataset.page;let n=apNote(t),neu=!n;
  if(neu){n=apMake(t);tgClear();N.q=$('#q').value=''}else{const r=noteRd(n.id);if(r&&!r.lk&&!isLocked(r)&&r.ap&&apFill(r,t))save('notes',r)}
  show('note');openNote(n.id);
  if(neu)toast(`Đã tạo ghi chú trong sổ "${D.books.get(n.book).n}"`,()=>{const x=D.tasks.get(id),m=noteRd(n.id);if(x?.apn===n.id){x.apn=null;save('tasks',x)}if(m){m.del=1;save('notes',m)}if(N.note?.id===n.id)N.note=null;renderSide();renderPage();show(was)});
}
/* Mở một lần trước: đang ở ghi chú của cuộc hẹn thì mở sang khung trái để vừa xem vừa viết, còn ở lịch thì mở thẳng */
function apSee(p,side){if(!p.n){show('meet');return openMeet(p.r.id)}if(side&&N.note&&N.note.id!==p.n.id)return peekOpen(p.n.id);show('note');openNote(p.n.id)}
/* ---- Nút trên lịch và trang Hôm nay ---- */
const apBtn=(t,c='apb')=>t.del||!t.date||!t.ev&&!apNote(t)?'':`<button type="button" class="${c} ${apNote(t)?'has':''}" data-a="ap" title="${apNote(t)?'Mở ghi chú cuộc hẹn':'Ghi chú cho cuộc hẹn này'}" aria-label="${apNote(t)?'Mở ghi chú':'Ghi chú cho'} ${esc(t.t)}">${sv('note')}</button>`;
/* ---- Trong hộp sửa cuộc hẹn ---- */
const apForm=()=>{const f=$('#tform');return JSON.stringify([[...new FormData(f)].filter(x=>typeof x[1]==='string'),!!f._ev,rpKey(f),subs,[...f._lb],KT.ed])};
function apDlg(t,isNew){ // gọi ở cuối editTask
  const e=$('#tap');AP.f0=apForm();AP.id=t.id;e.hidden=isNew||!apCan(t);if(e.hidden){e.textContent='';return}
  const n=apNote(t),l=AP.prev=apPrev(t),p=l[0],now=n&&apSaid(n);
  e.innerHTML=`<button type="button" class="btn ${t.ev||n?'pri':''}" data-ap="open">${icn('note')}${n?'Mở ghi chú':'Ghi chú cuộc hẹn'}</button>${now?`<p>${esc(now)}</p>`:''}${p?`<button type="button" class="aplast" data-ap="0"><b>Lần trước, ${apDay(p.d)}</b><span>${esc(p.s)}</span></button>`:''}`;
}
function apLeave(go){ // rời hộp sửa: có sửa gì chưa lưu thì lưu trước
  const f=$('#tform');if(apForm()!==AP.f0){f.requestSubmit();if($('#tdlg').open)return}else $('#tdlg').close();go();
}
/* ---- Dải trên đầu ghi chú: cuộc hẹn nào, lần trước nói gì ---- */
function apBar(){
  const e=$('#apbar'),n=N.note,t=n&&apTask(n.id);if(!t||!t.date){e.hidden=true;e.textContent='';e._h='';AP.prev=[];return}
  const l=AP.prev=apPrev(t),p=l[0],r=t.del?null:apMeet(t);AP.id=t.id;
  const h=`<button type="button" class="apw" data-ap="edit" ${t.del?'disabled':'title="Sửa cuộc hẹn"'}>${icn('cal')}<span>${t.del?'Cuộc hẹn đã xoá, ':''}${(s=>t.del?s:s[0].toUpperCase()+s.slice(1))(apWhen(t))}</span></button>${r?`<button type="button" class="apw" data-ap="meet">${icn('mic')}<span>Bản ghi cuộc họp</span></button>`:''}${p?`<button type="button" class="apl" data-ap="0" title="Mở bên cạnh để xem"><b>Lần trước ${apDay(p.d)}</b><span>${esc(p.s)}</span></button><button type="button" class="apw" data-ap="more" aria-haspopup="true">${l.length>1?`${l.length} lần trước`:'Chọn khác'}</button>`:t.del?'':`<button type="button" class="apw" data-ap="pick">Chọn ghi chú lần trước</button>`}`;
  e.hidden=false;if(e._h!==h)e.innerHTML=e._h=h;
}
function apLink(t,n){ // nối tay: cuộc hẹn t là lần sau của ghi chú n
  const ids=new Map,keep=x=>{if(!ids.has(x.id))ids.set(x.id,[x.ag||null,x.ap0||null])},put=x=>save('tasks',x),x=apTask(n.id);keep(t);
  if(x&&x!==t){keep(x);const g=x.ag||t.ag||uid(),old=t.ag;if(old&&old!==g)for(const y of D.tasks.values())if(y.ag===old){keep(y);y.ag=g;put(y)}if(x.ag!==g){x.ag=g;put(x)}t.ag=g}else t.ap0=n.id;put(t);apBar();
  toast(`Đã nối với "${plainName(n)}"`,()=>{for(const [id,[g,o]] of ids){const y=D.tasks.get(id);y.ag=g;y.ap0=o;put(y)}apBar()});
}
function apPick(t){ // ghi chú của các cuộc hẹn đứng trước, rồi tới ghi chú khác
  const own=new Set;for(const x of D.tasks.values())if(x.apn)own.add(x.apn);const l=liveNotes().filter(n=>n.id!==t.apn).sort((a,b)=>own.has(b.id)-own.has(a.id)||b.u-a.u),g=$('#ndlg'),q=$('#nfind');if(!l.length)return toast('Chưa có ghi chú nào khác để nối.');
  $('#nplain').hidden=$('#nnew').hidden=true;$('#ntitle').textContent='Lần trước ghi ở đâu?';q.value='';q.hidden=l.length<8;
  const draw=()=>{const k=foldS(q.value).trim();$('#nlist').innerHTML=l.filter(n=>!k||foldS(plainName(n)+' '+(D.books.get(n.book)?.n||'')).includes(k)).slice(0,80).map(n=>`<button data-n="${esc(n.id)}"><span><b>${esc(plainName(n))}</b><small>${esc(D.books.get(n.book)?.n||'')} · ${dm(iso(new Date(n.c)))}</small></span></button>`).join('')||'<p class="empty">Không tìm thấy ghi chú nào.</p>'};
  q.oninput=draw;$('#nlist').hidden=false;draw();$('#nlist').scrollTop=0;g.onclose=()=>{$('#nnew').hidden=false};$('#nlist').onclick=e=>{const n=raw('notes',e.target.closest('[data-n]')?.dataset.n);if(n){g.close();const x=D.tasks.get(t.id);if(x)apLink(x,n)}};g.showModal();
}
function initAppt(){
  $('#tcap').insertAdjacentHTML('afterend','<div id="tap" hidden></div>');$('#editor .ebar.head').insertAdjacentHTML('afterend','<div id="apbar" role="group" aria-label="Cuộc hẹn của ghi chú này" hidden></div>');
  $('#tap').onclick=e=>{const k=e.target.closest('[data-ap]')?.dataset.ap,id=AP.id,p=AP.prev[+k];if(k==='open')apLeave(()=>apOpen(id));else if(p)apLeave(()=>apSee(p))};
  $('#apbar').onclick=e=>{const b=e.target.closest('[data-ap]'),k=b?.dataset.ap,t=D.tasks.get(AP.id),l=AP.prev;if(!b||!t)return;
    if(k==='edit')return editTask(t);if(k==='pick')return apPick(t);if(k==='meet'){const r=apMeet(t);return r&&apSee({r})}
    if(k==='more')return menu(b,[...l.slice(0,12).map(p=>[`${apDay(p.d)}: ${cutName(p.s,34).slice(1,-1)}`,()=>apSee(p,true)]),...(t.del?[]:[['Chọn ghi chú khác…',()=>apPick(t)]])]);
    if(l[+k])apSee(l[+k],true)};
}
