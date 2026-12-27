const N={note:null,page:0,mode:'type',q:'',board:null};
const plainName=n=>n.name||['title','word','project','customer'].map(k=>n.pages.map(p=>p.f[k]).find(Boolean)).find(Boolean)||'Chưa đặt tên';
const books=()=>live('books').sort((a,b)=>a.c-b.c);
const notesOf=b=>live('notes').filter(n=>n.book===b).sort((a,b)=>b.c-a.c);
// Bỏ dấu, giữ nguyên số ký tự để tô đậm đúng chỗ
const chars=s=>[...String(s).normalize('NFC')];
const fold=a=>a.map(c=>{const x=c.normalize('NFD')[0].toLowerCase();return x==='đ'?'d':x[0]}).join('');
const foldS=s=>fold(chars(s));
function mark(s,toks){
  const a=chars(s),f=fold(a);let first=-1;const on=new Set;
  for(const t of toks)for(let i=f.indexOf(t);i>=0;i=f.indexOf(t,i+t.length)){if(first<0||i<first)first=i;for(let j=0;j<t.length;j++)on.add(i+j)}
  const from=Math.max(0,first-24),to=Math.min(a.length,from+110);let h=from?'…':'';
  for(let i=from;i<to;i++)h+=on.has(i)?`<mark>${esc(a[i])}</mark>`:esc(a[i]);
  return (h+(to<a.length?'…':'')).replaceAll('</mark><mark>','');
}
function search(q){
  const toks=[...new Set(foldS(q).split(/\s+/).filter(Boolean))];if(!toks.length)return null;const res=[];
  for(const n of live('notes')){
    const src=[{s:plainName(n),w:'Tên ghi chú',p:0,top:3},{s:n.kw||'',w:'Từ khoá',p:0,top:2}];
    n.pages.forEach((p,i)=>{for(const k in p.f)if(typeof p.f[k]==='string')src.push({s:p.f[k],w:'Trang '+(i+1),p:i,k,top:0})});
    for(const x of src)x.f=foldS(x.s);
    if(!toks.every(t=>src.some(x=>x.f.includes(t))))continue;
    const hits=src.filter(x=>toks.some(t=>x.f.includes(t)));for(const x of hits)x.sc=x.top+toks.filter(t=>x.f.includes(t)).length*4;
    hits.sort((a,b)=>b.sc-a.sc);const seen=new Set,h=hits.filter(x=>!seen.has(x.s)&&seen.add(x.s));res.push({n,hits:h.slice(0,4),more:h.length-4,sc:h[0].sc});
  }
  return {toks,res:res.sort((a,b)=>b.sc-a.sc||b.n.u-a.n.u)};
}
function renderSide(){
  const el=$('#tree'),tab=RD.tab;document.querySelectorAll('#stabs [data-st]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.st===tab));$('#newnote').hidden=$('#newbook').hidden=tab!=='notes';$('#addbook').hidden=tab!=='books';$('#addclip').hidden=tab!=='clips';$('#q').placeholder={notes:'Tìm trong mọi sổ',books:'Tìm sách',clips:'Tìm clip'}[tab];
  if(tab!=='notes')return renderDocs(el);const r=search(N.q);
  if(r){
    el.innerHTML=`<p class="count">${r.res.length?`${r.res.length} ghi chú trong mọi sổ`:'Không tìm thấy trong sổ nào. Chữ viết tay chỉ tìm được qua ô Từ khoá.'}</p>`+r.res.slice(0,80).map(x=>`<div class="hit"><b>${mark(plainName(x.n),r.toks)}</b><small>${esc(D.books.get(x.n.book)?.n||'')}</small>${x.hits.map(h=>`<button data-note="${esc(x.n.id)}" data-p="${h.p}" data-k="${esc(h.k||'')}"><i>${h.w}</i> ${mark(h.s,r.toks)}</button>`).join('')}${x.more>0?`<small>và ${x.more} chỗ khác</small>`:''}</div>`).join('');return;
  }
  el.innerHTML=books().map(b=>{const l=notesOf(b.id);return `<details open data-book="${esc(b.id)}"><summary class="${hue(b)}"><i class="cover"></i><span>${esc(b.n)}</span><small>${l.length}</small><button data-newin="${esc(b.id)}" aria-label="Thêm ghi chú vào ${esc(b.n)}" title="Thêm ghi chú">+</button><button data-bookmenu="${esc(b.id)}" aria-label="Sửa sổ ${esc(b.n)}" title="Đổi tên hoặc xoá sổ">⋯</button></summary>${l.map(n=>`<button class="nitem" ${n===N.note?'aria-current="true"':''} data-note="${esc(n.id)}" data-p="0"><span>${esc(plainName(n))}</span><small>${dm(iso(new Date(n.c)))}</small></button>`).join('')||'<p class="empty">Chưa có ghi chú.</p>'}</details>`}).join('');
}
let sideT;const sideSoon=()=>{clearTimeout(sideT);sideT=setTimeout(renderSide,350)};
const pg=()=>N.note?.pages[N.page];
function openNote(id,p=0,key){
  const n=D.notes.get(id);if(!n||n.del)return;N.board.unsel();if(RD.open&&RD.open.note!==id)closeDoc(true);N.note=n;N.page=Math.min(p,n.pages.length-1);renderSide();renderPage();meta('lastNote',id);
  if(innerWidth<900)$('#notepage').classList.add('focus');
  if(key){const f=[...document.querySelectorAll('#page [data-k]')].find(x=>x.dataset.k===key);if(f){f.scrollIntoView({block:'center',inline:'center'});f.classList.add('flash');setTimeout(()=>f.classList.remove('flash'),2400)}}
}
function renderPage(){
  N.board.unsel();const has=!!N.note;layoutSplit();if(!has)return toolbar();
  const n=N.note,p=pg(),t=template(p.tpl);
  if(document.activeElement!==$('#nname'))$('#nname').value=n.name||'';$('#nname').placeholder=plainName(n);if(document.activeElement!==$('#kw'))$('#kw').value=n.kw||'';
  $('#pages').innerHTML=n.pages.map((x,i)=>`<button data-pg="${i}" aria-pressed="${i===N.page}" title="${esc(template(x.tpl).n)}">${i+1}</button>`).join('');$('#ptpl').textContent=t.n;$('#pdel').disabled=n.pages.length<2;
  const page=$('#page');page.style.width=t.w+'px';page.style.height=t.h+'px';$('#bg').innerHTML=t.html;const box=$('#fields');box.textContent='';
  for(const f of t.fields){
    const v=p.f[f.k];let e;
    if(f.kind==='check'){e=document.createElement('button');e.className='pck';e.setAttribute('aria-pressed',!!v);e.setAttribute('aria-label','Ô đánh dấu')}
    else{e=document.createElement('textarea');e.className=f.kind;e.spellcheck=false;e.value=typeof v==='string'?v:'';e.setAttribute('aria-label',f.k);
      if(f.kind==='area'){e.style.lineHeight=f.rh+'px';e.style.fontSize=Math.min(22,f.rh*.58)+'px'}else e.rows=1}
    e.dataset.k=f.k;e.style.cssText+=`;left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px`;e._f=f;box.append(e);if(f.kind==='cell')fit(e);
  }
  fitPage();setMode(N.mode);
}
function fit(e){ // chữ dài trong ô bảng: thu nhỏ rồi xuống 2, 3 dòng
  const f=e._f,big=f.big?Math.min(27,f.h*.66):Math.min(21,f.h*.56);if(!e.value){e.style.fontSize=big+'px';e.style.lineHeight=f.h+'px';return}
  for(const n of [1,2,3]){e.style.fontSize=(n===1?big:Math.min(big,f.h/n*.8))+'px';e.style.lineHeight=f.h/n+'px';if(e.scrollHeight<=f.h+2)break}
}
let fullWarn=0;
function onField(e){
  const el=e.target,p=pg();if(!el.dataset.k||!p)return;const v=el.value;if(v)p.f[el.dataset.k]=v;else delete p.f[el.dataset.k];
  if(el._f.kind==='cell')fit(el);else if(el.scrollHeight>el._f.h+4&&Date.now()-fullWarn>20000){fullWarn=Date.now();toast('Đã hết dòng trên trang. Bấm "Thêm trang" để viết tiếp.')}
  save('notes',N.note);if(['title','word','project','customer'].includes(el.dataset.k)){$('#nname').placeholder=plainName(N.note);sideSoon()}
}
function fieldKey(e){
  const f=e.target._f;if(!f||f.kind!=='cell'||e.isComposing)return;
  const go=(r)=>{const k=`${f.t}.${r}.${f.c}`,x=[...$('#fields').children].find(x=>x.dataset.k===k);if(x){x.focus();return 1}};
  if(e.key==='Enter'){e.preventDefault();f.t!=null&&go(f.r+1)}
  else if(f.t!=null&&(e.key==='ArrowDown'||e.key==='ArrowUp')&&go(f.r+(e.key==='ArrowDown'?1:-1)))e.preventDefault();
}

const fitPage=()=>N.board?.fit();
function setMode(m){if(m!=='draw')N.board.unsel();N.mode=m;$('#page').classList.toggle('draw',m==='draw');if(m==='draw')act=N.board;toolbar()}

/* ---- Xem tất cả trang ---- */
function pageGrid(){
  const n=N.note,g=$('#gpages');g.innerHTML=n.pages.map((p,i)=>{const t=template(p.tpl);return `<div class="gp" aria-current="${i===N.page}"><button data-g="go" data-i="${i}" aria-label="Mở trang ${i+1}"><span class="th" style="aspect-ratio:${t.w}/${t.h}"><span class="paper" style="width:${t.w}px;height:${t.h}px">${t.html}</span></span></button><div><b>${i+1}</b>${[['left','Đưa lên trước',i===0],['right','Đưa ra sau',i===n.pages.length-1],['dup','Nhân đôi trang',0],['trash','Xoá trang',n.pages.length<2]].map(([k,l,off])=>`<button class="ib" data-g="${k}" data-i="${i}" title="${l}" aria-label="${l}" ${off?'disabled':''}><svg class="ic" aria-hidden="true"><use href="#i-${k}"/></svg></button>`).join('')}</div></div>`}).join('');
  if(!$('#gdlg').open)$('#gdlg').showModal();
  g.querySelectorAll('.gp').forEach((e,i)=>{const p=n.pages[i],t=template(p.tpl),box=e.querySelector('.paper'),k=box.parentElement.clientWidth/t.w,l=D.ink.get(p.id)?.s||[];box.style.transform=`scale(${k})`;
    for(const f of t.fields){const v=p.f[f.k];if(typeof v!=='string'||!v)continue;const x=document.createElement('div');x.className='gt';x.textContent=v;x.style.cssText=`left:${f.x+6}px;top:${f.y}px;width:${f.w-8}px;height:${f.h}px;line-height:${f.rh||f.h}px;font-size:${Math.min(22,(f.rh||f.h)*.58)}px`;box.append(x)}
    l.filter(s=>s.k==='i').forEach(s=>box.append(objEl(s)));const c=document.createElement('canvas');c.width=t.w*k*2;c.height=t.h*k*2;c.style.width=t.w+'px';c.style.height=t.h+'px';box.append(c);paint(c.getContext('2d'),l,k*2);l.filter(s=>s.k==='t'||s.k==='m').forEach(s=>{const e=objEl(s);e.onclick=null;box.append(e)})});
}
function pageAct(a,i){
  const n=N.note,cur=n.pages[N.page].id,back=()=>{const k=n.pages.findIndex(p=>p.id===cur);N.page=k<0?Math.min(N.page,n.pages.length-1):k;save('notes',n);renderPage()};
  if(a==='go'){$('#gdlg').close();N.page=i;return renderPage()}
  N.board.unsel();
  if(a==='left'||a==='right'){const [p]=n.pages.splice(i,1);n.pages.splice(i+(a==='left'?-1:1),0,p)}
  if(a==='dup'){const p=structuredClone(n.pages[i]),k=D.ink.get(p.id);p.id=uid();n.pages.splice(i+1,0,p);if(k)save('ink',{id:p.id,note:n.id,s:structuredClone(k.s).map(fresh)})}
  if(a==='trash'){const [p]=n.pages.splice(i,1);toast(`Đã xoá trang ${i+1}`,()=>{n.pages.splice(Math.min(i,n.pages.length),0,p);save('notes',n);if(N.note===n)renderPage();if($('#gdlg').open)pageGrid()})}
  back();pageGrid();
}
function makeNote(book,kind,quiet){
  const d=new Date,date=`${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`;
  const mk=tpl=>({id:uid(),tpl,f:template(tpl).fields.some(f=>f.k==='date')?{date}:{}});
  const n={id:uid(),book,name:'',kw:'',c:Date.now(),pages:(kind==='req'?REQ:[kind]).map(mk)};save('notes',n);N.board.zoom=1;if(quiet)return n;N.q=$('#q').value='';openNote(n.id);
}
let pickFor=null;
function pick(title,cb,withReq,half){pickFor=cb;$('#ptitle').textContent=title;
  $('#ptpls').innerHTML=(half?PICK:[...PICK.slice(4),...PICK.slice(0,4)]).filter(x=>withReq||x!=='req').concat(withReq?[]:REQ).map(id=>{const t=template(id==='req'?'rf1':id);return `<button data-t="${id}"><span class="th" style="aspect-ratio:${t.w}/${t.h}"><span class="paper" style="width:${t.w}px;height:${t.h}px">${t.html}</span></span>${id==='req'?'Requirement (bộ 8 trang)':esc(t.n)}</button>`}).join('');
  $('#pdlg').showModal();document.querySelectorAll('#ptpls .paper').forEach(p=>p.style.transform=`scale(${p.parentElement.clientWidth/parseFloat(p.style.width)})`)}
function ask(title,value,ok,del){const f=$('#aform');$('#atitle').textContent=title;f.v.value=value;$('#adel').hidden=!del;f.onsubmit=e=>{e.preventDefault();const v=f.v.value.trim();if(v){$('#adlg').close();ok(v)}};$('#adel').onclick=()=>{$('#adlg').close();del()};$('#adlg').showModal();f.v.select()}
function removeNotes(ns,book,msg){
  const gone=[...ns.map(n=>['notes',n]),...(book?[['books',book]]:[])];gone.forEach(([s,x])=>{x.del=1;save(s,x)});if(N.note?.del)N.note=null;renderSide();renderPage();
  toast(msg,()=>{gone.forEach(([s,x])=>{const y=D[s].get(x.id);delete y.del;save(s,y)});renderSide();if(ns[0])openNote(ns[0].id)});
}
function initNotes(){
  N.board=Board({sc:$('#scroller'),sheet:$('#sheet'),page:$('#page'),dims:()=>{if(!N.note)return;const t=template(pg().tpl);return {w:t.w,h:t.h,max:t.h>t.w?1.1:2}},id:()=>pg()?.id,owner:()=>N.note.id,on:()=>N.mode==='draw',fitted:()=>$('#zoomv').textContent=Math.round(N.board.zoom*100)+'%'});N.board.base.id='ink';initInk();
  let qt;$('#q').oninput=e=>{N.q=e.target.value;clearTimeout(qt);qt=setTimeout(renderSide,120)};
  $('#tree').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.doc)return openDoc(d.doc);if(d.docmenu)return docMenu(b,D.docs.get(d.docmenu));
    if(d.newin){e.preventDefault();return pick('Chọn mẫu giấy',t=>makeNote(d.newin,t),1)}
    if(d.bookmenu){e.preventDefault();const k=D.books.get(d.bookmenu);return ask('Tên sổ',k.n,v=>{k.n=v;save('books',k);renderSide()},()=>{const l=notesOf(k.id);removeNotes(l,k,`Đã xoá sổ "${k.n}" và ${l.length} ghi chú`)})}
    if(d.note)openNote(d.note,+d.p,d.k);
  };
  $('#newbook').onclick=()=>ask('Sổ mới','',v=>{save('books',{id:uid(),n:v,c:Date.now()});renderSide()});
  $('#newnote').onclick=()=>{const b=N.note?.book||books()[0]?.id;if(!b)return toast('Bạn cần tạo một sổ trước.');pick(`Ghi chú mới trong "${D.books.get(b).n}"`,t=>makeNote(b,t),1)};
  $('#ptpls').onclick=e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(t){$('#pdlg').close();pickFor(t)}};$('#pclose').onclick=()=>$('#pdlg').close();$('#aclose').onclick=()=>$('#adlg').close();
  $('#nname').oninput=e=>{N.note.name=e.target.value.trim();save('notes',N.note);sideSoon()};$('#kw').oninput=e=>{N.note.kw=e.target.value;save('notes',N.note)};
  $('#pages').onclick=e=>{const i=e.target.dataset.pg;if(i!=null){N.board.unsel();N.page=+i;renderPage()}};
  $('#padd').onclick=()=>{N.board.unsel();pick('Thêm trang sau trang này',t=>{const f={},o=pg().f;for(const k of ['title','date','project','version'])if(o[k]&&template(t).fields.some(x=>x.k===k))f[k]=o[k];N.note.pages.splice(N.page+1,0,{id:uid(),tpl:t,f});N.page++;save('notes',N.note);renderPage()})};
  $('#pdel').onclick=()=>{N.board.unsel();const n=N.note,i=N.page,[p]=n.pages.splice(i,1);N.page=Math.min(i,n.pages.length-1);save('notes',n);renderPage();toast(`Đã xoá trang ${i+1}`,()=>{n.pages.splice(i,0,p);N.page=i;save('notes',n);if(N.note===n)renderPage()})};
  $('#ndel').onclick=()=>removeNotes([N.note],null,`Đã xoá "${plainName(N.note)}"`);
  $('#fields').addEventListener('input',onField);$('#fields').addEventListener('keydown',fieldKey);
  $('#fields').addEventListener('click',e=>{const b=e.target.closest('.pck');if(!b)return;const f=pg().f,k=b.dataset.k;if(f[k])delete f[k];else f[k]=true;b.setAttribute('aria-pressed',!!f[k]);save('notes',N.note)});
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
  $('#zin').onclick=()=>N.board.zoomTo(Math.min(4,N.board.zoom+.25));$('#zout').onclick=()=>N.board.zoomTo(Math.max(.5,N.board.zoom-.25));$('#grid2').onclick=pageGrid;$('#gclose').onclick=()=>$('#gdlg').close();$('#gpages').onclick=e=>{const b=e.target.closest('[data-g]');if(b)pageAct(b.dataset.g,+b.dataset.i)};$('#wide').onclick=()=>$('#notepage').classList.toggle('focus');
}
