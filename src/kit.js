/* ---- Bày sẵn đồ cho việc, dừng đâu làm tiếp ở đó ----
   t.kit: đồ gắn vào việc, [{k:'n',id:ghi chú} | {k:'d',id:sách hoặc clip} | {k:'l',u:địa chỉ,t:tên}]. Chỉ giữ id, không chép tên ghi chú, nên ghi chú có khoá không lộ gì. Ghi chú của cuộc hẹn (t.apn) tự đứng đầu.
   Bấm Bắt đầu: ghi chú mở bên phải để viết, sách, clip hoặc ghi chú thứ hai mở bên trái. Thứ còn lại nằm trên thanh #ktbar, chạm là mở. Link mở ở thẻ mới; trình duyệt chỉ cho mỗi lần bấm một thẻ, nên app chỉ tự mở link khi việc không có gì khác.
   Điện thoại: lần đầu chỉ mở ghi chú cho rộng chỗ; chạm sách thì chia đôi, chạm lại ghi chú thì ghi chú đầy màn hình.
   Tạm dừng: t.stop={x:lần sau làm gì tiếp, at, r:ghi chú đang viết, p:trang, l:thứ đang mở bên trái}. Bắt đầu lại thì mở đúng như vậy.
   Việc đang làm (KT.cur) nhớ ở localStorage `batdau`, riêng từng máy. Không đếm giờ, không AI. */
const KT={cur:null,list:[],done:null,f:'',ed:[]},KTIC={n:'note',d:'book',l:'link'};
const ktKey=x=>x.k+':'+(x.k==='l'?x.u:x.id);
function ktSee(x){ // thứ còn trong app thì trả về kèm tên và hình; đã xoá thì null
  if(x.k==='l')return {...x,ic:'link'};if(x.k==='n'){const n=noteOf(x.id);return n&&!n.del?{...x,t:plainName(n),ic:raw('notes',x.id)?.lk?'lock':isMind(n)?mindIc(n):'note'}:null}
  const d=D.docs.get(x.id);return d&&!d.del?{...x,t:d.t,ic:d.type==='clip'?'play':'book'}:null;
}
const ktAll=t=>{const n=apNote(t),l=(t.kit||[]).map(ktSee).filter(Boolean);return n&&!l.some(x=>x.k==='n'&&x.id===n.id)?[ktSee({k:'n',id:n.id}),...l]:l};
const ktHas=t=>!t.done&&!t.del&&!!(t.stop||t.kit?.some(ktSee));
const ktWord=t=>t.stop?'Làm tiếp':'Bắt đầu';
const ktBtn=(t,or='')=>ktHas(t)?`<button type="button" class="ktgo" data-a="kit" aria-label="${ktWord(t)}: ${esc(t.t)}">${sv('go')}<span>${ktWord(t)}</span></button>`:or;
const ktLine=t=>t.stop?.x&&!t.done?`<em class="ktl">Làm tiếp: ${esc(t.stop.x)}</em>`:'';
const ktRow=t=>t.stop?.x&&!t.done?`<button type="button" class="ktr" data-a="edit">${ktLine(t)}</button>`:''; // cả dòng riêng dưới việc, để tên việc không bị ép hẹp
const ktCur=()=>{const t=KT.cur&&D.tasks.get(KT.cur);return t&&!t.del&&!t.done?t:null};
function ktSet(id){KT.cur=id;try{id?localStorage.setItem('batdau',id):localStorage.removeItem('batdau')}catch{}ktBar()}
/* ---- Mở đồ ---- */
function ktLink(u){const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener noreferrer';document.body.append(a);a.click();a.remove()}
function ktBook(id){ // mở sách hoặc clip cạnh ghi chú đang viết, nối hai thứ với nhau như nút Mở kế bên
  const d=D.docs.get(id),n=N.note;if(!d||d.del)return;if(n&&(d.note!==n.id||d.plain)){d.note=n.id;delete d.plain;save('docs',d)}openDoc(id,false,true);
}
async function ktStart(id){
  const t=D.tasks.get(id);if(!t||t.del)return;const s=t.stop||{},l=ktAll(t),notes=l.filter(x=>x.k==='n'),docs=l.filter(x=>x.k==='d'),links=l.filter(x=>x.k==='l');
  ktSet(id);if(!t.ev&&!t.done&&!t.pr){t.pr=1;save('tasks',t)}refresh();
  if(!notes.length&&!docs.length){if(links.length){ktLink(links[0].u);if(links.length>1)toast('Các link còn lại nằm trên thanh ở đầu trang, chạm là mở.')}else toast('Bắt đầu thôi! Khi nghỉ, bấm Tạm dừng ở đầu trang để ghi lại đang tới đâu.');return}
  let R=notes.find(x=>x.id===s.r)||notes[0];if(R&&!noteRd(R.id)&&!await khAsk(R.id))R=null;if(KT.cur!==id)return; // không mở khoá thì vẫn mở các thứ khác
  const side=[...docs,...notes].filter(x=>x.id!==R?.id&&(R||x.k==='d')),L=side.find(x=>ktKey(x)===s.l)||(R&&(s.r&&!s.l||innerWidth<600)?null:side[0]);if(!R&&!L)return;
  if(RD.tab==='meet')RD.tab='notes';show('note');if(RD.open&&RD.open.id!==L?.id)closeDoc();if(CT.on)closeCalc();if(PK.id)peekClose();
  if(R)openNote(R.id,Math.max(0,noteRd(R.id).pages.findIndex(p=>p.id===s.p)));
  if(L)L.k==='n'?peekOpen(L.id):R?ktBook(L.id):openDoc(L.id,false,true);
}
async function ktGo(k){ // chạm một thứ trên thanh
  const t=ktCur(),x=t&&ktAll(t).find(x=>ktKey(x)===k);if(!x||x.k==='l')return;if(RD.tab==='meet')RD.tab='notes';
  const mine=N.note&&ktAll(t).some(y=>y.k==='n'&&y.id===N.note.id);
  if(x.k==='d'){show('note');if(RD.open?.id!==x.id)mine?ktBook(x.id):openDoc(x.id,false,true);return}
  if(!noteRd(x.id)&&!await khAsk(x.id))return;show('note');if(PK.id===x.id)return;if(N.note?.id===x.id){if(innerWidth<600)RD.open?closeDoc():PK.id&&peekClose();return}
  if(mine&&innerWidth>=600)peekOpen(x.id);else openNote(x.id); // điện thoại không đủ chỗ cho hai ghi chú, nên mở hẳn ghi chú đó
}
/* ---- Thanh của việc đang làm, nằm trên đầu mọi trang ---- */
function ktBar(){
  const e=$('#ktbar'),t=ktCur();if(!e)return;if(!t){e.hidden=true;e._h=e.innerHTML='';return}
  const on=new Set(document.body.dataset.page==='note'&&RD.tab!=='meet'?[N.note&&'n:'+N.note.id,PK.id&&'n:'+PK.id,RD.open&&'d:'+RD.open.id]:[]),l=ktAll(t);
  const h=`<button type="button" class="ktn" data-kt="edit" title="Sửa việc">${icn('go')}<span><b>${esc(t.t)}</b>${ktLine(t)}</span></button><div class="kts">${l.map(x=>x.k==='l'?`<a class="pill" href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${icn('link')}<span>${esc(x.t)}</span></a>`:`<button type="button" class="pill ${on.has(ktKey(x))?'on':''}" aria-pressed="${on.has(ktKey(x))}" data-kg="${esc(ktKey(x))}">${icn(x.ic)}<span>${esc(x.t)}</span></button>`).join('')}</div>${t.ev?`<button type="button" class="ib" data-kt="shut" title="Cất thanh này" aria-label="Cất thanh này">${icn('x')}</button>`:'<button type="button" class="btn" data-kt="stop">Tạm dừng</button><button type="button" class="btn pri" data-kt="done">Xong</button>'}`;
  e.hidden=false;if(e._h!==h){const x=e.querySelector('.kts')?.scrollLeft||0;e.innerHTML=e._h=h;e.querySelector('.kts').scrollLeft=x}
}
/* ---- Tạm dừng ---- */
function ktOpened(t){ // thứ đang mở mà chưa gắn vào việc
  if(document.body.dataset.page!=='note'||RD.tab==='meet')return [];const had=new Set(ktAll(t).map(ktKey));
  return [N.note&&{k:'n',id:N.note.id},RD.open&&{k:'d',id:RD.open.id},PK.id&&{k:'n',id:PK.id}].filter(x=>x&&!had.has(ktKey(x))).map(ktSee).filter(Boolean);
}
function ktStop(id){
  const t=D.tasks.get(id);if(!t||t.del||t.done)return;const g=$('#kpdlg'),f=$('#kpform'),l=ktOpened(t),at=document.body.dataset.page==='note'&&RD.tab!=='meet'?{r:N.note?.id,p:pg()?.id,l:RD.open?'d:'+RD.open.id:PK.id?'n:'+PK.id:''}:{r:t.stop?.r,p:t.stop?.p,l:t.stop?.l};
  $('#kph').textContent=`Tạm dừng ${cutName(t.t)}`;f.x.value=t.stop?.x||'';$('#kpo').hidden=!l.length;$('#kpo').innerHTML=l.length?`<b class="fl">Lần sau mở lại luôn</b>${l.map((x,i)=>`<label class="row"><input type="checkbox" name="o${i}" checked>${icn(x.ic)}<span>${esc(x.t)}</span></label>`).join('')}`:'';
  f.onsubmit=e=>{e.preventDefault();const y=D.tasks.get(id),add=l.filter((x,i)=>f['o'+i].checked).map(ktRaw),x=f.x.value.trim().slice(0,300);g.close();if(!y||y.del)return;
    if(F?.id===id){fLog();F=null;fSave();fShow(false)}ktSet(null);
    change([y],x?'Đã nhớ chỗ đang dở.':'Đã tạm dừng. Lần sau bấm Làm tiếp là mở lại.',t=>{if(add.length)t.kit=[...(t.kit||[]),...add];t.stop={x,at:Date.now(),...Object.fromEntries(Object.entries(at).filter(v=>v[1]))};if(!t.pr)t.pr=1},!y.date||y.date<=today()?['Để mai làm tiếp',()=>{const z=D.tasks.get(id);if(z&&!z.del)delay(z)}]:null)};
  g.showModal();f.x.focus();f.x.select();
}
/* ---- Gắn đồ: chọn ghi chú, sách, clip, link đã lưu, hoặc dán link mới ---- */
const ktRaw=x=>x.k==='l'?{k:'l',u:x.u,t:x.t}:{k:x.k,id:x.id};
const ktUrl=q=>/^https?:\/\/\S+$/i.test(q)||/^[\w-]+(\.[\w-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(q)?linkUrl(q):'';
function ktPick(list,done){KT.list=list;KT.done=done;KT.f='';$('#kq').value='';ktRows();$('#kl').scrollTop=0;$('#kdlg').showModal();if(!COARSE)$('#kq').focus()}
function ktRows(){
  const q=$('#kq').value.trim(),u=ktUrl(q),k=foldS(q).split(/\s+/).filter(Boolean),has=new Set(KT.list.map(ktKey)),l=[];
  if(!KT.f||KT.f==='n')for(const n of liveNotes())l.push({...ktSee({k:'n',id:n.id}),s:D.books.get(n.book)?.n||'',u2:n.u});
  if(!KT.f||KT.f==='d')for(const d of live('docs'))l.push({...ktSee({k:'d',id:d.id}),s:d.type==='clip'?'Clip':'Sách',u2:d.t2||d.c});
  if(!KT.f||KT.f==='l'){const m=new Map(linkRecs().map(r=>[r.lk.u,{k:'l',u:r.lk.u,t:r.lk.t,ic:'link',s:linkHost(r.lk.u),u2:r.c}]));for(const x of KT.list)if(x.k==='l'&&!m.has(x.u))m.set(x.u,{...x,ic:'link',s:linkHost(x.u),u2:Date.now()});l.push(...m.values())}
  const m=l.filter(x=>k.every(w=>foldS(x.t+' '+x.s).includes(w))).sort((a,b)=>has.has(ktKey(b))-has.has(ktKey(a))||(b.u2||0)-(a.u2||0)).slice(0,80),neu=u&&!m.some(x=>x.k==='l'&&x.u===u)?{k:'l',u,t:linkName(u),ic:'link',s:'Gắn link vừa dán'}:null;
  KT.rows=neu?[neu,...m]:m;document.querySelectorAll('#kf button').forEach(b=>{const on=b.dataset.kf===KT.f;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  $('#kl').innerHTML=KT.rows.map((x,i)=>`<button type="button" data-i="${i}" aria-pressed="${has.has(ktKey(x))}">${icn(x.ic)}<span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${has.has(ktKey(x))?'<em>Đã gắn</em>':''}</button>`).join('')||`<p class="empty">${q?'Không tìm thấy. Muốn gắn link thì dán cả địa chỉ vào ô trên.':KT.f==='l'?'Chưa có link nào. Dán địa chỉ vào ô trên để gắn.':'Chưa có gì để gắn. Bạn dán một link vào ô trên được.'}</p>`;
}
/* ---- Trong hộp sửa việc và ô thêm việc ---- */
const ktSum=l=>l?.length?`Kèm ${l.length} thứ`:'';
function ktForm(t,isNew){const f=$('#tform');KT.ed=structuredClone(t.kit||[]);f.nx.value=t.stop?.x||'';f.nx.closest('label').hidden=!t.stop;const b=$('#tstart');b.hidden=isNew||!!t.done;b.textContent=ktWord(t);ktDraw()}
function ktDraw(){$('#tkl').innerHTML=KT.ed.map((x,i)=>{const y=ktSee(x);return `<span>${icn(y?y.ic:KTIC[x.k])}<b>${esc(y?y.t:x.k==='n'?'Ghi chú đã xoá':'Sách, clip đã xoá')}</b><button type="button" data-kx="${i}" aria-label="Bỏ ${esc(y?.t||'mục này')}">${icn('x')}</button></span>`}).join('');taskSum()}
function ktRead(t){const f=$('#tform');if(KT.ed.length)t.kit=structuredClone(KT.ed);else delete t.kit;if(t.stop)t.stop={...t.stop,x:f.nx.value.trim().slice(0,300)}}
function ktQuick(f){ // nút Gắn đồ trong ô thêm việc; f._kit là đồ đã chọn
  f._kit=[];const b=f.querySelector('.ktq');b.onclick=()=>ktPick(f._kit,()=>quickSum(f));
}
const okKit=t=>(t.kit==null||Array.isArray(t.kit)&&t.kit.every(x=>x&&(x.k==='l'?typeof x.u==='string'&&/^https?:\/\//i.test(x.u)&&typeof x.t==='string':['n','d'].includes(x.k)&&typeof x.id==='string')))&&(t.stop==null||typeof t.stop==='object'&&typeof t.stop.x==='string'&&['r','p','l'].every(k=>okS(t.stop[k])));
function initKit(){
  $('#app').insertAdjacentHTML('afterbegin','<div id="ktbar" role="group" aria-label="Việc đang làm" hidden></div>');
  document.body.insertAdjacentHTML('beforeend',`<dialog id="kdlg" aria-labelledby="kh"><h2 id="kh">Gắn đồ cho việc</h2><input id="kq" type="search" placeholder="Tìm, hoặc dán link vào đây" aria-label="Tìm, hoặc dán link vào đây" autocomplete="off"><div id="kf" role="group" aria-label="Loại">${[['','Tất cả'],['n','Ghi chú'],['d','Sách, clip'],['l','Link']].map(([k,n])=>`<button type="button" class="pill" data-kf="${k}">${n}</button>`).join('')}</div><div id="kl"></div><div class="acts"><button type="button" class="btn pri" id="kok">Xong</button></div></dialog>
<dialog id="kpdlg" aria-labelledby="kph"><h2 id="kph"></h2><form id="kpform"><label>Lần sau làm gì tiếp?<input name="x" maxlength="300" placeholder="Ví dụ: viết nốt phần kết" autocomplete="off" enterkeyhint="done"></label><p class="hint">Bỏ trống cũng được.</p><div id="kpo"></div><div class="acts"><button type="button" class="btn" id="kpno">Làm tiếp</button><button class="btn pri">Tạm dừng</button></div></form></dialog>`);
  $('#kpno').onclick=()=>$('#kpdlg').close();$('#kok').onclick=()=>$('#kdlg').close();$('#kq').oninput=ktRows;
  $('#kq').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(ktUrl(e.target.value.trim()))$('#kl button')?.click()}};
  $('#kf').onclick=e=>{const b=e.target.closest('[data-kf]');if(b){KT.f=b.dataset.kf;ktRows()}};
  $('#kl').onclick=e=>{const x=KT.rows[e.target.closest('[data-i]')?.dataset.i];if(!x)return;const k=ktKey(x),i=KT.list.findIndex(y=>ktKey(y)===k);if(i>=0)KT.list.splice(i,1);else{if(KT.list.length>=12)return toast('Một việc gắn được tối đa 12 thứ.');KT.list.push(ktRaw(x))}if(x.k==='l'&&ktUrl($('#kq').value.trim()))$('#kq').value='';ktRows();KT.done?.()};
  $('#tkadd').onclick=()=>ktPick(KT.ed,ktDraw);$('#tkl').onclick=e=>{const b=e.target.closest('[data-kx]');if(b){KT.ed.splice(+b.dataset.kx,1);ktDraw()}};
  $('#tstart').onclick=()=>{const id=editing.id;apLeave(()=>ktStart(id))};
  $('#ktbar').onclick=e=>{const g=e.target.closest('[data-kg]')?.dataset.kg,a=e.target.closest('[data-kt]')?.dataset.kt,t=ktCur();if(!t)return;if(g)return ktGo(g);if(a==='edit')editTask(t);else if(a==='stop')ktStop(t.id);else if(a==='done')toggleDone(t);else if(a==='shut')ktSet(null)};
  try{KT.cur=localStorage.getItem('batdau')}catch{}if(!ktCur())KT.cur=null;ktBar();
}
