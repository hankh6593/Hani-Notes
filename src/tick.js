/* ---- Ô tick trong ghi chú, đưa được vào lịch ----
   Dòng có ô tick là một kiểu đoạn của rich.js: p.fs[ô].p[dòng]={l:'c', x:1 nếu đã xong, t:id việc trong lịch}. Gõ "[] " ở đầu dòng hoặc bấm nút Ô tick.
   Dòng đã nối với việc thì xong hay chưa luôn đọc từ việc đó (tkOn), không chép sang ghi chú, nên tick ở đâu, trên máy nào thì hai bên cũng khớp.
   Việc nhớ dòng của nó ở t.nl={n:id ghi chú, p:id trang, s:chữ của dòng, t,d,m,u:tên, ngày, giờ, hạn app đã đặt}. Sửa dòng thì việc đổi theo,
   trừ phần người dùng đã tự sửa trong lịch. Xoá dòng thì việc vẫn còn; xoá việc thì dòng lại đưa vào lịch được.
   Ngày giờ đọc từ chữ bằng fdParse (find.js), chạy trên máy, không dùng AI. */
const TK={down:null,eat:false,t:0,e:new Map,yes:new Set};
const tkLocked=n=>typeof isLocked==='function'&&!!isLocked(n); // ghi chú có khoá (lock.js): nội dung được mã hoá, nhưng tên việc nằm ngoài lịch thì ai mở app cũng thấy
const tkTask=p=>{const t=p.t&&D.tasks.get(p.t);return t&&!t.del?t:null},tkOn=p=>{const t=p.t&&D.tasks.get(p.t);return t?!!t.done:!!p.x};
const tkFree=p=>okPar({...p,x:tkOn(p),t:null}),tkNew=p=>p.l==='c'?okPar({...p,x:0,t:null}):p; // bỏ nối với việc; dòng mới tách ra từ dòng có ô tick
const tkWhen=t=>t.date?[t.date===today()&&t.start!=null?'':rel(t.date),t.start!=null?hm(t.start):''].filter(Boolean).join(' '):t.due?'hạn '+rel(t.due):'chưa xếp';
function tkLine(e,p){ // gọi từ lineEls: lớp và chữ để CSS vẽ ô tick, nút lịch. Trả về chỗ chừa bên phải
  const t=tkTask(p),on=tkOn(p);e.classList.add('tick');if(on)e.classList.add('on');e.dataset.n=on?'☑':'☐';
  if(t){e.classList.add('linked');e.dataset.w=tkWhen(t)}return t?112:34;
}
function tkOnce(ls){const s=new Set;for(const l of ls)if(l.p.t){if(s.has(l.p.t))l.p=tkNew(l.p);s.add(l.p.t)}return ls} // một việc chỉ nối với một dòng
const tkUsed=id=>[...new Set([...live('notes'),...(N.note?[N.note]:[])])].some(n=>n.pages.some(p=>Object.values(p.fs||{}).some(f=>Object.values(f?.p||{}).some(x=>x?.t===id))));
const tkPaste=ls=>ls.map(l=>l.p.t&&tkUsed(l.p.t)?{...l,p:tkFree(l.p)}:l); // cắt rồi dán thì vẫn nối, chép thì không
function tkDup(p){for(const f of Object.values(p.fs||{}))for(const i in f?.p||{})if(f.p[i].t)f.p[i]=tkFree(f.p[i])} // nhân đôi trang
const tkName=l=>{const t=lineT(l),x=srcIn(t);return (x?t.slice(0,x.a)+t.slice(x.b):t).replace(/^•\s*/,'').replace(/\s+/g,' ').trim().slice(0,200)};
function tkRead(s){ // {t,d,m,u,est,urgent} từ chữ của dòng. Chữ đầu câu như "Nhắc", "Đặt" là một phần của tên việc, không phải lệnh
  const r=fdParse((/^(nhắc|nhac|thêm|them|tạo|tao|ghi|đặt|dat)(?![\p{L}\p{M}])/iu.test(s)?'- ':'')+s)?.row;if(!r)return {t:s,d:today(),m:null,u:null,est:30,urgent:false};
  return {t:r.rp?s:r.t,d:r.d||(r.due?null:today()),m:r.s?syMin(r.s):null,u:r.due||null,est:r.est,urgent:r.u};
}
/* ---- Chạm ---- */
function tkPut(e,i,p,step){ // đổi kiểu của một dòng rồi lưu. step: là một bước hoàn tác
  const s=e===document.activeElement&&e.sel(),old=e.lines,ls=old.map((l,k)=>k===i?{...l,p:okPar(p)}:l);if(s)e.show(ls,...s);else e.show(ls);if(step)richNote(e,old,'');else e._k='';richSaid(e);
}
function tkTick(e,i){const p=e.lines[i].p,t=tkTask(p);if(t)toggleDone(t);else tkPut(e,i,{...p,x:!tkOn(p),t:null},true)}
function tkAdd(e,i){
  const l=e.lines[i],s=tkName(l),v=viewOf(e),n=N.note;if(!s)return toast('Bạn gõ tên việc vào dòng này trước nhé.');if(!v||!n)return;if(tkLocked(n)&&!TK.yes.has(n.id))return tkAsk(n,()=>{const k=e.lines.indexOf(l);if(k>=0&&N.note?.id===n.id)tkAdd(e,k)});
  const r=tkRead(s),t=newTask({t:r.t,date:r.d,start:r.m,due:r.u,est:r.est,urgent:r.urgent,nl:{n:n.id,p:v.id,s,t:r.t,d:r.d,m:r.m,u:r.u}}),old=l.p.t,txt=lineT(l);
  save('tasks',t);tkPut(e,i,{...l.p,x:0,t:t.id});
  for(const h of [...e._u,...e._r]){const k=h.l.findIndex(x=>x.p.l==='c'&&lineT(x)===txt&&(!x.p.t||x.p.t===old));if(k>=0)h.l=h.l.map((x,j)=>j===k?{...x,p:okPar({...x.p,x:0,t:t.id})}:x)} // hoàn tác chữ không làm mất chỗ nối
  refresh();fuAsk([t],`Đã đưa "${t.t}" vào lịch`,()=>{t.del=1;save('tasks',t);refresh()})||toast(t.date?`Đã đưa "${t.t}" vào lịch ${rel(t.date)}${t.start!=null?' lúc '+hm(t.start):''}`:`Đã đưa "${t.t}" vào danh sách việc, hạn ${rel(t.due)}`,()=>{t.del=1;save('tasks',t);refresh()},['Đổi ngày giờ',()=>{const x=D.tasks.get(t.id);if(x&&!x.del)editTask(x)}]);
}
function tkAsk(n,go){const g=$('#tkdlg');$('#tkok').onclick=()=>{TK.yes.add(n.id);g.close();go()};g.showModal()}
function tkEdit(e){ // sửa chữ của dòng đã nối: đợi ngừng gõ rồi đổi việc theo
  if(e.cell||!e.lines.some(l=>l.p.t))return;clearTimeout(TK.e.get(e));TK.e.set(e,setTimeout(()=>{
    TK.e.delete(e);let any=false;for(const l of e.lines){const t=tkTask(l.p),q=t?.nl;if(!q||t.done)continue;const s=tkName(l);if(!s||s===q.s)continue;
      const a=tkRead(q.s),b=tkRead(s),z={...q,s},same=a.d===b.d&&a.m===b.m&&a.u===b.u;if(t.t===q.t)t.t=z.t=b.t;
      if(!same&&t.date===q.d&&t.start===q.m&&t.due===q.u){t.date=z.d=b.d;t.start=z.m=b.m;t.due=z.u=b.u;if(t.start!=null)t.est=Math.min(t.est,1440-t.start)}
      t.nl=z;save('tasks',t);any=true}if(any)refresh()},900));
}
function tkSoon(){clearTimeout(TK.t);TK.t=setTimeout(()=>{apSync();apBar(); // việc vừa đổi: vẽ lại ô tick ở các trang đang mở
  for(const e of document.querySelectorAll('rich-box')){if(e._c||e.cell||!e.lines.some(l=>l.p.t))continue;const s=e===document.activeElement&&e.sel();if(s)e.show(e.lines,...s);else e.show(e.lines)}},0)}
function tkHit(x,y,wide){ // tìm theo vị trí vì ô tick vẽ bằng CSS, và ở chế độ Viết tay có canvas che bên trên
  const v=N.views.find(v=>v.built&&v.on&&(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)(v.page.getBoundingClientRect()));if(!v)return null;const S=v.board.S,w=wide?9:4;
  for(const ln of v.fields.querySelectorAll('.ln.tick')){const r=ln.getBoundingClientRect(),c=getComputedStyle(ln),h=parseFloat(c.getPropertyValue('--t'))*S,f=ln.parentNode.getBoundingClientRect();if(y<Math.max(r.top,f.top)||y>Math.min(r.top+h,f.bottom))continue;
    const b=r.left+parseFloat(c.paddingLeft)*S,a=b-1.5*parseFloat(c.fontSize)*S,d=r.right-parseFloat(c.paddingRight)*S;
    if(x>=a-w&&x<=b)return {ln,k:'box'};if(x>=d&&x<=r.right+w&&(ln.matches('.linked')||!ln.matches('.on')))return {ln,k:'cal'}}
  return null;
}
function tkAct(h){
  const e=h.ln.parentNode;if(e?.tagName!=='RICH-BOX')return;const i=[...e.childNodes].indexOf(h.ln);if(e._c){e._c=false;richSync(e)}if(e.lines[i]?.p.l!=='c')return;
  if(h.k==='box')return tkTick(e,i);const t=tkTask(e.lines[i].p);if(t)editTask(t);else tkAdd(e,i);
}
function tkKey(e){const s=e.sel(),i=s?lineAt(e.lines,s[0])[0]:-1;if(e.lines[i]?.p.l!=='c')return false;tkTick(e,i);return true}
function tkHint(){try{if(localStorage.getItem('otick'))return;localStorage.setItem('otick','1')}catch{return}toast('Chạm hình lịch ở cuối dòng để đưa việc đó vào lịch.')}
/* ---- Từ việc trong lịch quay lại đúng dòng ---- */
const tkNote=t=>{const n=t.nl&&D.notes.get(t.nl.n);return n&&!n.del?n:null};
function tkOpen(t){
  const n=tkNote(t);if(!n)return;show('note');openNote(n.id,Math.max(0,n.pages.findIndex(p=>p.id===t.nl.p)));
  const ln=[...curView()?.fields.querySelectorAll('.ln.tick')||[]].find(x=>jsn(x.dataset.p||'null')?.t===t.id);if(ln){const e=ln.parentNode;foReveal(pg(),e.dataset.k,[...e.children].indexOf(ln));ln.scrollIntoView({block:'center'});ln.classList.add('flash');setTimeout(()=>ln.classList.remove('flash'),2400)}
}
function initTick(){
  document.body.insertAdjacentHTML('beforeend','<dialog id="tkdlg" aria-labelledby="tkh"><h2 id="tkh">Đưa dòng này ra lịch?</h2><p>Ghi chú này có khoá, nhưng việc trong lịch thì không. Chữ của dòng này sẽ hiện ở Hôm nay và Lịch, ai mở app cũng đọc được.</p><div class="acts"><button type="button" class="btn" id="tkno">Thôi</button><button type="button" class="btn pri" id="tkok">Đưa vào lịch</button></div></dialog>');$('#tkno').onclick=()=>$('#tkdlg').close();
  const box=$('#sheets'),ok=e=>N.note&&!isMind(N.note)&&(N.mode==='type'?!e.button:e.pointerType==='touch'&&T.penOnly);
  box.addEventListener('pointerdown',e=>{const h=ok(e)&&e.isPrimary!==false?tkHit(e.clientX,e.clientY,e.pointerType!=='mouse'):null;TK.down=h&&{x:e.clientX,y:e.clientY,t:e.timeStamp,h};TK.eat=!!h},true);
  box.addEventListener('mousedown',e=>{if(N.mode==='type'&&TK.eat)e.preventDefault()},true); // tick thì không bật bàn phím, không dời con trỏ
  box.addEventListener('pointerup',e=>{const d=TK.down;TK.down=null;if(d&&e.timeStamp-d.t<600&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<9)tkAct(d.h)},true);
  $('#tcap').addEventListener('click',e=>{if(e.target.closest('[data-nl]')&&editing){const t=editing;$('#tdlg').close();tkOpen(t)}});
}
