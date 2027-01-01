/* ---- Sắp lại trang: kéo đổi thứ tự trong "Các trang", chuyển một trang sang ghi chú khác ----
   Thứ tự trang là thứ tự trong n.pages. Hầu hết những gì thuộc về trang nằm ngay trong trang hoặc bản ghi ink cùng id nên tự đi theo (chữ, nét, ảnh, sticker, bảng, tiêu đề gập).
   pgMove lo phần nằm chỗ khác:
     ảnh      bản ghi ink 'img_…' có note là ghi chú chứa nó
     ô tick   việc trong lịch nhớ trang ở t.nl={n,p,…}
     ghi âm   bản ghi vẫn thuộc ghi chú cũ (au.n); ghi chú khác có nét viết theo đoạn đó thì nằm thêm trong au.ns, nên hai bên đều nghe được
   Hai ghi chú thường: giữ nguyên id trang. Có một bên bị khoá: trang, nét, ảnh được chép sang id mới rồi bản cũ bị xoá trắng, vì mỗi bản ghi ink
   được mã hoá theo ghi chú của nó (lock.js), và bản chưa mã hoá không được sót lại sau khi trang vào ghi chú khoá. */
const MV={drag:null,skip:-999,busy:false,id:''};
const mvId=id=>(id.startsWith('img_')?'img_':'')+(bornOf(id.replace('img_',''))?id.replace('img_','').slice(0,8):Date.now().toString(36))+Math.random().toString(36).slice(2,9).padEnd(7,'0'); // giữ giờ tạo của trang cho phần Nhìn lại
function mvRefs(l,o={img:new Set,rec:new Set}){ // ảnh và đoạn ghi âm mà các nét này dùng, kể cả trong giấy lật và bảng
  for(const s of l||[]){if(typeof s.src==='string'&&s.src.startsWith('img_'))o.img.add(s.src);if(s.k==='l'){mvRefs(s.a,o);mvRefs(s.b,o)}else if(s.k==='tb')for(const r of s.d)for(const x of r)x&&mvRefs(x.s,o);else if(Array.isArray(s.a)&&typeof s.a[0]==='string')o.rec.add(s.a[0])}return o;
}
function mvShared(pid){ // ảnh còn được dùng ở chỗ khác ngoài trang này
  const u=new Set,add=i=>i&&u.add(i);for(const x of new Set([...D.ink.values(),...KH.ink.values()]))if(x.id!==pid&&!x.del)mvRefs(x.s).img.forEach(add);
  for(const n of D.notes.values()){const m=noteRd(n.id);if(m)for(const p of m.pages)for(const y of p.mm||[])add(y.g)}for(const r of live('days')){add(r.pi?.g);(r.cap?.img||[]).forEach(add)}return u;
}
function mvRecs(ids,notes){for(const i of ids){const r=D.days.get(i);if(!r?.au||r.del)continue;const s=new Set(r.au.ns||[]);for(const n of notes){if(n===r.au.n)continue;const m=noteRd(n);if(m&&!m.del&&m.pages.some(p=>mvRefs(D.ink.get(p.id)?.s).rec.has(i)))s.add(n);else s.delete(n)}if([...s].join()===(r.au.ns||[]).join())continue;if(s.size)r.au.ns=[...s];else delete r.au.ns;save('days',r)}}
// Chuyển trang pid từ ghi chú from sang to, vào vị trí at (thiếu = cuối). made: ghi chú mới chưa lưu. un: kết quả của lần chuyển đang hoàn tác
async function pgMove(from,pid,to,{at,made,un}={}){
  const a=noteRd(from),b=made||noteRd(to),i=a?a.pages.findIndex(p=>p.id===pid):-1;if(i<0||!b||b.del||a===b)return null;KH.at=Date.now();
  const page=a.pages[i],old=D.ink.get(pid),refs=mvRefs(old?.s),dup=[...D.notes.keys()].some(k=>{const m=k!==from&&noteRd(k);return m&&m.pages.some(p=>p.id===pid)}),lock=isLocked(from)||isLocked(to),fresh=lock||dup,shared=refs.img.size?mvShared(pid):new Set,gone=[];
  let p=page;const made2=[];
  if(fresh){p=structuredClone(page);p.id=mvId(pid);
    if(old&&!old.del){let t=JSON.stringify({s:old.s||[],hw:old.hw});for(const g of refs.img){const r=D.ink.get(g);if(!r||r.lk)continue;const k=mvId(g);t=t.replaceAll(JSON.stringify(g),JSON.stringify(k));const c={...r,id:k,note:to};delete c.del;save('ink',c);made2.push(k);if(!shared.has(g)&&!dup)gone.push(r)}save('ink',{...JSON.parse(t),id:p.id,note:to});made2.push(p.id);if(!dup)gone.push(old)}
  }else if(old){for(const g of refs.img){const r=D.ink.get(g);if(r&&!shared.has(g)){r.note=to;save('ink',r)}}old.note=to;save('ink',old)}
  b.pages.splice(Math.min(at??b.pages.length,b.pages.length),0,p);
  if(un?.blank&&b.pages.length>1){const k=b.pages.findIndex(q=>q.id===un.blank);if(k>=0&&!Object.keys(b.pages[k].f).length&&!D.ink.get(un.blank)?.s?.length)b.pages.splice(k,1)}
  save('notes',b);
  const wipe=(r,note)=>save('ink',{id:r.id,note,u:r.u,s:[],del:1});
  if(isLocked(to)&&await khSeal()===false){ // chưa cất được bản mã hoá thì để nguyên trang ở chỗ cũ
    const m=noteRd(to);if(m){m.pages=m.pages.filter(q=>q.id!==p.id);if(m.pages.length)save('notes',m)}for(const k of made2){const r=D.ink.get(k);if(r)wipe(r,to)}return null}
  const A=noteRd(from),j=A?A.pages.findIndex(q=>q.id===pid):-1;if(j<0)return {pid:p.id,at:i};
  A.pages.splice(j,1);let blank='';if(!A.pages.length){blank=uid();A.pages.push({id:blank,tpl:page.tpl,f:{}});if(un?.made)A.del=1}save('notes',A);
  for(const r of gone){wipe(r,from);HIST.delete(r.id)}
  for(const t of [...D.tasks.values()])if(t.nl?.n===from&&t.nl.p===pid){t.nl={...t.nl,n:to,p:p.id};save('tasks',t)}
  mvRecs(refs.rec,[from,to]);return {pid:p.id,at:j,blank,made:!!made};
}
function mvShow(keep){ // vẽ lại sau khi trang đã đổi chỗ. keep: id trang đang xem
  if(N.note){const n=noteRd(N.note.id);N.note=n&&!n.del?n:null;if(N.note){const k=n.pages.findIndex(p=>p.id===keep);N.page=k<0?Math.min(N.page,n.pages.length-1):k}}renderSide();renderPage();if($('#gdlg').open){if(N.note)pageGrid();else $('#gdlg').close()}
}
async function mvGo(pid,to,made){
  if(MV.busy)return;MV.busy=true;const n=N.note,from=n.id,cur=pg().id,i=n.pages.findIndex(p=>p.id===pid);N.board.unsel();
  try{const r=await pgMove(from,pid,to,{made});mvShow(cur);if(!r)return toast('Chưa chuyển được trang này. Trang vẫn nằm ở chỗ cũ, bạn thử lại nhé.');
    const b=noteRd(to);toast(`Đã chuyển trang ${i+1} sang ${cutName(plainName(b),40)}${r.blank?'. Ghi chú này còn một trang trống':''}.`,async()=>{if(MV.busy)return;MV.busy=true;try{N.board.unsel();const c=pg()?.id,u=await pgMove(to,r.pid,from,{at:r.at,un:r});mvShow(c===r.blank&&u?u.pid:c);if(!u)toast('Chưa hoàn tác được. Nếu ghi chú đã khoá lại, bạn mở khoá rồi chuyển trang về nhé.')}finally{MV.busy=false}},
      ['Mở ghi chú',()=>{$('#gdlg').close();const m=noteRd(to);openNote(to,Math.max(0,m?m.pages.findIndex(p=>p.id===r.pid):0))}]);
  }catch(e){console.error('chuyen trang',e);mvShow(cur);toast('Chưa chuyển xong trang này. Bạn xem lại hai ghi chú nhé.')}finally{MV.busy=false}
}
/* ---- Chọn ghi chú nhận trang ---- */
function mvPick(i){
  const n=N.note,p=n.pages[i],g=$('#mvdlg'),q=$('#mvq');if(!p)return;N.board.unsel();MV.id=p.id;$('#mvh').textContent=`Chuyển trang ${i+1} sang ghi chú nào?`;mvStep();
  const l=liveNotes().filter(x=>x.id!==n.id&&!isMind(noteOf(x.id))).sort((a,b)=>(b.book===n.book)-(a.book===n.book)||b.u-a.u);q.value='';q.hidden=l.length<8;
  const row=x=>`<button type="button" data-n="${esc(x.id)}"><span><b>${esc(plainName(x))}</b><small>${esc(D.books.get(x.book)?.n||'')}${x.lk?' · có khoá':` · ${x.pages.length} trang`} · ${dm(iso(new Date(x.c)))}</small></span>${x.lk?icn('lock'):''}</button>`;
  const draw=()=>{const t=foldS(q.value).trim(),m=l.filter(x=>!t||foldS(plainName(x)+' '+(D.books.get(x.book)?.n||'')).includes(t));$('#mvlist').innerHTML=(t?'':`<button type="button" data-n=""><span><b>Ghi chú mới</b><small>Tách trang này ra thành một ghi chú riêng trong cùng sổ</small></span>${icn('plus')}</button>`)+m.slice(0,80).map(row).join('')+(t&&!m.length?'<p class="empty">Không tìm thấy ghi chú nào.</p>':'')};
  q.oninput=draw;draw();if(!g.open)g.showModal();$('#mvlist').scrollTop=0;
}
function mvStep(lines,go){const on=!!lines;$('#mvone').hidden=on;$('#mvtwo').hidden=!on;$('#mvok').hidden=$('#mvback').hidden=!on;if(on){$('#mvtwo').innerHTML=lines.map(x=>`<p>${esc(x)}</p>`).join('');$('#mvok').onclick=go;$('#mvok').focus()}}
async function mvTo(id){
  const n=N.note,pid=MV.id,g=$('#mvdlg');if(!n)return;if(id&&isLocked(id)&&!noteRd(id)&&!await khAsk(id))return;if(N.note?.id!==n.id||!g.open)return;
  const src=noteRd(n.id),p=src?.pages.find(q=>q.id===pid),to=id&&noteRd(id);if(!p||id&&(!to||to.del))return g.close();
  if(to&&isMind(to)){mvStep();return toast('Ghi chú này là mindmap nên không nhận trang giấy được.')}
  const A=isLocked(n.id),B=!!id&&isLocked(id),rec=mvRefs(D.ink.get(pid)?.s).rec.size,tk=live('tasks').some(t=>t.nl?.n===n.id&&t.nl.p===pid),warn=[];
  if(A&&!B)warn.push('Ghi chú này có khoá, còn ghi chú nhận thì không. Chuyển xong, ai mở app cũng đọc được trang này, và trang được đồng bộ mà không mã hoá.');
  if(B&&!A){warn.push('Trang này sẽ được khoá cùng ghi chú nhận. File sao lưu đã tải trước đây vẫn còn bản chưa khoá.');if(rec)warn.push('Đoạn ghi âm của trang không được mã hoá.');if(tk)warn.push('Việc lấy từ trang này vẫn hiện tên ngoài lịch.')}
  const go=()=>{g.close();const made=id?null:{id:uid(),book:n.book,name:A?'':`${plainName(src)} (trang ${src.pages.indexOf(p)+1})`,kw:A?'':src.kw||'',c:Date.now(),pages:[]};mvGo(pid,id||made.id,made)};
  if(warn.length)mvStep(warn,go);else go();
}
/* ---- Kéo đổi thứ tự ---- */
function pgOrder(pid,to){ // to: vị trí mới sau khi đã nhấc trang ra
  const n=N.note,i=n.pages.findIndex(p=>p.id===pid),cur=pg().id;if(i<0||to===i)return;N.board.unsel();const put=(m,k)=>{const j=m.pages.findIndex(p=>p.id===pid);if(j<0)return;const c=N.note===m?pg().id:0,[p]=m.pages.splice(j,1);m.pages.splice(Math.min(k,m.pages.length),0,p);save('notes',m);mvShow(c)};
  put(n,to);toast(`Trang ${i+1} giờ là trang ${to+1}.`,()=>{N.board.unsel();const m=noteRd(n.id);if(m)put(m,i)});
}
function initMove(){
  document.body.insertAdjacentHTML('beforeend','<dialog id="mvdlg" aria-labelledby="mvh"><h2 id="mvh"></h2><div id="mvone"><input id="mvq" type="search" placeholder="Tìm ghi chú" aria-label="Tìm ghi chú"><div id="mvlist"></div></div><div id="mvtwo" hidden></div><div class="acts"><button type="button" class="btn" id="mvno">Thôi</button><button type="button" class="btn" id="mvback">Chọn ghi chú khác</button><button type="button" class="btn pri" id="mvok">Chuyển trang</button></div></dialog>');
  $('#mvno').onclick=()=>$('#mvdlg').close();$('#mvback').onclick=()=>mvStep();$('#mvlist').onclick=e=>{const b=e.target.closest('[data-n]');if(b)mvTo(b.dataset.n)};
  const g=$('#gdlg'),box=$('#gpages');g.addEventListener('close',()=>{stop();closePop();document.body.append($('#pop'))});
  const clear=()=>box.querySelectorAll('.bef,.aft').forEach(e=>e.classList.remove('bef','aft'));
  const stop=()=>{const d=MV.drag;MV.drag=null;if(!d)return;clearTimeout(d.t);cancelAnimationFrame(d.raf);d.g?.remove();d.e.classList.remove('from');box.classList.remove('dragging');clear();return d};
  const start=d=>{if(!d.e.isConnected)return stop();d.on=true;closePop();const s=d.e.querySelector('.th'),r=s.getBoundingClientRect(),c=s.cloneNode(true),a=s.querySelectorAll('canvas');c.querySelectorAll('canvas').forEach((x,i)=>{if(a[i].width)x.getContext('2d').drawImage(a[i],0,0)});d.dx=d.x-r.left;d.dy=d.y-r.top;
    d.g=document.createElement('div');d.g.className='gghost';d.g.style.width=r.width+'px';d.g.append(c);g.append(d.g);d.e.classList.add('from');box.classList.add('dragging');navigator.vibrate?.(12);
    const roll=()=>{if(MV.drag!==d)return;const r=g.getBoundingClientRect(),v=d.y<r.top+56?-10:d.y>r.bottom-56?10:0;if(v){g.scrollTop+=v;aim(d)}d.raf=requestAnimationFrame(roll)};aim(d);roll()};
  const aim=d=>{d.g.style.transform=`translate(${d.x-d.dx}px,${d.y-d.dy}px) rotate(-2deg)`;let best=null,m=1e9;const one=getComputedStyle(box).gridTemplateColumns.split(' ').length<2;
    for(const c of box.children){const r=c.getBoundingClientRect(),q=Math.hypot(d.x-r.left-r.width/2,(d.y-r.top-r.height/2)*1.4);if(q<m){m=q;best=[c,one?d.y>r.top+r.height/2:d.x>r.left+r.width/2]}}
    clear();d.to=null;if(!best||best[0]===d.e)return;const l=[...box.children],i=l.indexOf(d.e),k=l.indexOf(best[0])+(best[1]?1:0),to=k>i?k-1:k;if(to===i)return;best[0].classList.add(best[1]?'aft':'bef');d.to=to};
  box.addEventListener('pointerdown',e=>{const c=e.target.closest('[data-g=go]')?.closest('.gp');if(!c||e.button||MV.drag||MV.busy||box.children.length<2)return;const d=MV.drag={id:e.pointerId,e:c,x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,mouse:e.pointerType==='mouse'};if(!d.mouse)d.t=setTimeout(()=>start(d),380)});
  addEventListener('pointermove',e=>{const d=MV.drag;if(!d||e.pointerId!==d.id)return;d.x=e.clientX;d.y=e.clientY;if(d.on)return aim(d);if(Math.hypot(d.x-d.ox,d.y-d.oy)<8)return;if(d.mouse)start(d);else stop()});
  addEventListener('pointerup',e=>{if(e.pointerId!==MV.drag?.id)return;const d=stop();if(!d.on)return;MV.skip=performance.now();if(d.to!=null&&N.note)pgOrder(d.e.dataset.id,d.to)});
  addEventListener('pointercancel',e=>{if(e.pointerId===MV.drag?.id)stop()});
  g.addEventListener('cancel',e=>{if(MV.drag?.on){e.preventDefault();stop()}else if(!$('#pop').hidden){e.preventDefault();closePop()}});
  box.addEventListener('touchmove',e=>{if(MV.drag?.on)e.preventDefault()},{passive:false});box.addEventListener('contextmenu',e=>{if(e.target.closest('[data-g=go]'))e.preventDefault()});box.addEventListener('dragstart',e=>e.preventDefault());
}
