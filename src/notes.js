// Các trang của ghi chú xếp thành một cột cuộn từ trên xuống. Mỗi trang là một "view" có bảng vẽ riêng; N.page là trang đang dùng.
const NOB={unsel(){},fit(){},draw(){},list:()=>[],S:1,w:0,h:0,o:{id(){}}};
const N={note:null,page:0,mode:'type',q:'',zoom:1,views:[],at:null,shown:null,hold:false,width:0,get board(){return curView()?.board||NOB}};
const plainName=n=>n.name||(n.lk?'Ghi chú đã khoá':'')||['title','word','project','customer','m.r'].map(k=>n.pages.map(p=>p.f[k]).find(Boolean)).find(Boolean)||(n.pages[0]?.tpl==='venn'&&['a','b'].map(k=>n.pages[0].f['m.'+k]).filter(Boolean).join(' và '))||'Chưa đặt tên';
const books=()=>live('books').sort((a,b)=>(a.o??a.c)-(b.o??b.c));
const notesOf=b=>liveNotes().filter(n=>n.book===b).sort((a,b)=>b.c-a.c);
// Bỏ dấu, giữ nguyên số ký tự để tô đậm đúng chỗ
const chars=s=>[...String(s).normalize('NFC')];
const FOLD=new Map,fold=a=>a.map(c=>{let r=FOLD.get(c);if(r===undefined){const x=c.normalize('NFD')[0].toLowerCase();FOLD.set(c,r=x==='đ'?'d':x[0])}return r}).join('');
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
    const src=[{s:plainName(n),w:'Tên ghi chú',p:0,top:3},{s:tgText(n),w:'Nhãn',p:0,top:2}];
    n.pages.forEach((p,i)=>{for(const k in p.f)if(typeof p.f[k]==='string')src.push({s:p.f[k],w:k.startsWith('m.')?DK[p.tpl]?.n||'Ý trong mindmap':'Trang '+(i+1),p:i,k,top:0});if(p.tpl==='flow')for(const x of p.mm||[])for(const l of [x.l,...(x.to||[]).map(t=>t[1])])if(l&&!['Có','Không'].includes(l))src.push({s:l,w:'Chữ trên mũi tên',p:i,k:'m.'+x.i,top:0});for(const x of inkTexts(D.ink.get(p.id)?.s))src.push({s:x.t,w:(x.l?'Giấy lật, trang ':x.t.startsWith('Biểu đồ ')?'Biểu đồ, trang ':x.t.startsWith('Bảng: ')?'Bảng, trang ':'Trang ')+(i+1),p:i,top:0});const h=handOf(p);if(h)src.push({s:h,w:`Viết tay, trang ${i+1}`,p:i,top:0})});
    for(const x of src)x.f=foldS(x.s);
    if(!toks.every(t=>src.some(x=>x.f.includes(t))))continue;
    const hits=src.filter(x=>toks.some(t=>x.f.includes(t)));for(const x of hits)x.sc=x.top+toks.filter(t=>x.f.includes(t)).length*4;
    hits.sort((a,b)=>b.sc-a.sc);const seen=new Set,h=hits.filter(x=>!seen.has(x.s)&&seen.add(x.s));res.push({n,hits:h.slice(0,4),more:h.length-4,sc:h[0].sc});
  }
  return {toks,res:res.sort((a,b)=>b.sc-a.sc||b.n.u-a.n.u)};
}
function renderSide(){
  const el=$('#tree'),tab=RD.tab;document.querySelectorAll('#stabs [data-st]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.st===tab));$('#newnote').hidden=$('#newbook').hidden=tab!=='notes';$('#addbook').hidden=$('#addart').hidden=tab!=='books';$('#addclip').hidden=tab!=='clips';$('#newmeet').hidden=tab!=='meet';$('#q').placeholder={notes:'Tìm trong mọi sổ',books:'Tìm sách',clips:'Tìm clip',meet:'Tìm trong mọi cuộc họp'}[tab];$('#q').setAttribute('aria-label',$('#q').placeholder);
  {const on=tab==='meet'&&document.body.dataset.page==='note',e=$('#meetpage'),was=!e.hidden;$('#notepage').classList.toggle('meet',tab==='meet');e.hidden=!on;if(tab==='meet'){tgBar();shelfSync();mtSide();if(on&&!was){toolbar();renderMeet()}return}if(was)toolbar();delete el.dataset.mh}
  tgBar();shelfSync();
  if(tab!=='notes')return renderDocs(el);const r=tgFilter(search(N.q));
  if(r){
    el.innerHTML=`<p class="count">${r.res.length?`${r.res.length} ghi chú ${TG.on.size?'có '+esc(tgTitle()):'trong mọi sổ'}`:TG.on.size?`Không tìm thấy trong các ghi chú có ${esc(tgTitle())}. Bấm vào nhãn đang chọn để tìm trong mọi sổ.`:'Không tìm thấy trong sổ nào. Trang viết tay cần bấm "Đọc chữ" một lần thì mới tìm được.'}</p>`+r.res.slice(0,80).map(x=>`<div class="hit"><b>${mark(plainName(x.n),r.toks)}</b><small>${esc(D.books.get(x.n.book)?.n||'')}</small>${x.hits.map(h=>`<button data-note="${esc(x.n.id)}" data-p="${h.p}" data-k="${esc(h.k||'')}"><i>${h.w}</i> ${mark(h.s,r.toks)}</button>`).join('')}${x.more>0?`<small>và ${x.more} chỗ khác</small>`:''}</div>`).join('')+`<button class="btn hqn" data-hq>${icn('ask')}Hỏi lại về "${esc(N.q.trim().slice(0,40))}"</button>`;return;
  }
  if(TG.on.size){el.innerHTML=tgSide();return}
  el.innerHTML=books().map(b=>{const l=notesOf(b.id);return `<details open data-book="${esc(b.id)}"><summary><i class="cover" style="background:${cvTint(b)}"></i><span>${esc(b.n)}</span><small>${l.length}</small><button data-newin="${esc(b.id)}" aria-label="Thêm ghi chú vào ${esc(b.n)}" title="Thêm ghi chú">+</button><button data-bookmenu="${esc(b.id)}" aria-label="Sửa sổ ${esc(b.n)}" title="Đổi tên hoặc xoá sổ">⋯</button></summary>${l.map(n=>`<button class="nitem" ${n.id===N.note?.id?'aria-current="true"':''} data-note="${esc(n.id)}" data-p="0">${n.lk?icn('lock'):isMind(n)?icn(mindIc(n)):''}<span>${esc(plainName(n))}</span><small>${dm(iso(new Date(n.c)))}</small></button>`).join('')||'<p class="empty">Chưa có ghi chú.</p>'}</details>`}).join('');
}
let sideT;const sideSoon=()=>{clearTimeout(sideT);sideT=setTimeout(renderSide,350)};
const pg=()=>N.note?.pages[N.page];
const curView=()=>{const p=pg();return p&&N.views.find(v=>v.id===p.id)};
const viewOf=e=>N.views.find(v=>v.sheet.contains(e));
function openNote(id,p=0,key){
  const n=noteRd(id);if(!n&&isLocked(id))return void khAsk(id).then(ok=>ok&&openNote(id,p,key));if(!n||n.del)return;if(RD.tab==='meet')RD.tab='notes';SH.on=false;N.board.unsel();if(RD.open&&RD.open.note!==id)closeDoc(true);if(N.note!==n)N.shown=null;N.at=null;N.note=n;N.page=Math.min(p,n.pages.length-1);renderSide();renderPage();meta('lastNote',id);
  if(innerWidth<900)$('#notepage').classList.add('focus');
  if(isMind(n)){if(key?.startsWith('m.'))mindGo(key.slice(2));return}
  if(key){const f=curView().fields.querySelector(`[data-k="${CSS.escape(key)}"]`);if(f){foFind(f,pg(),key);f.scrollIntoView({block:'center',inline:'center'});f.classList.add('flash');setTimeout(()=>f.classList.remove('flash'),2400)}}
}
function makeView(p){
  const mk=(c,to)=>{const e=document.createElement('div');e.className=c;to?.append(e);return e},t=template(p.tpl),sheet=mk('sheet'),page=mk('npage',sheet),v={id:p.id,tpl:p.tpl,t,sheet,page,bg:mk('bg',page),fields:mk('fields',page),on:false,built:false};
  v.board=Board({note:1,sc:$('#scroller'),sheet,page,dims:()=>({w:t.w,h:t.h,max:t.h>t.w?1.1:2}),id:()=>v.id,owner:()=>N.note.id,on:()=>N.mode==='draw',vis:()=>v.on,zoom:noteZoom,drew:eqDrew,fo:()=>v.fo,foOpen:e=>foOpen(v,e)});return v;
}
const dataOf=v=>v.p||N.note?.pages.find(p=>p.id===v.id);
function buildView(v){
  v.built=true;v.bg.innerHTML=v.t.html;
  for(const f of v.t.fields){
    let e;
    if(f.kind==='check'){e=document.createElement('button');e.className='pck';e.setAttribute('aria-label','Ô đánh dấu')}
    else e=richMake(f);
    e.dataset.k=f.k;if(f.al)e.style.textAlign=f.al;e.style.cssText+=`;left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px`;e._f=f;v.fields.append(e);
  }
  fillView(v,true);
}
function fillView(v,all){ // đưa dữ liệu vào ô, giữ nguyên con trỏ của ô đang gõ
  const p=dataOf(v);if(!v.built||!p)return;srcPage(v.fields,p);
  for(const e of v.fields.children){const x=p.f[e.dataset.k];if(e._f.kind==='check'){e.setAttribute('aria-pressed',!!x);continue}
    const t=typeof x==='string'?x:'',fs=toFs(toLines(t,p.fs?.[e.dataset.k],e.cell));if(e.value!==t||JSON.stringify(e.fs)!==JSON.stringify(fs)){const on=e===document.activeElement,a=e.selectionStart,b=e.selectionEnd;e.load(t,fs);e._u=[];e._r=[];if(on)e.setSelectionRange(Math.min(a,t.length),Math.min(b,t.length))}else if(!all)continue;else e.show(e.lines);if(e._f.kind==='cell')fit(e)}
}
function noteNames(){const n=N.note;if(document.activeElement!==$('#nname'))$('#nname').value=n.name||'';$('#nname').placeholder=plainName(n);tgHead();apBar()}
function renderMind(){ // ghi chú mindmap có khung riêng, không có trang giấy
  noteNames();for(const v of N.views){if(act===v.board)act=null;v.sheet.remove()}N.views=[];N.page=0;N.shown=N.note.id;N.at=pg().id;mindOpen(N.note);toolbar();wandLeft();gaBar();
}
function renderPage(){
  N.board.unsel();khBtn();const has=!!N.note;layoutSplit();if(isMind(N.note))return renderMind();mindOpen(null);if(!has){N.shown=N.at=null;if(WD.cur?.kind==='note')wandShut();gaBar();return toolbar()}
  const n=N.note,box=$('#sheets'),old=new Map(N.shown===n.id?N.views.map(v=>[v.id,v]):[]),was=N.views;
  noteNames();
  N.views=n.pages.map(p=>{const v=old.get(p.id);return v?.tpl===p.tpl?v:makeView(p)});
  for(const v of was)if(!N.views.includes(v)){if(act===v.board)act=null;v.sheet.remove()}
  N.views.forEach((v,i)=>{if(box.children[i]!==v.sheet)box.insertBefore(v.sheet,box.children[i]||null);fillView(v)});
  const jump=N.at!==pg().id;N.shown=n.id;fitPage();if(jump){N.hold=true;$('#scroller').scrollTop=N.page?curView().sheet.offsetTop-12:0;nearViews()}
  setPage(N.page);setMode(N.mode);wandLeft();gaBar();foApply();if(jump&&curView()?.fo?.all){foOpen(curView());$('#scroller').scrollTop=curView().sheet.offsetTop-12;nearViews()}
}
function setPage(i){ // trang đang dùng: thêm trang, xoá trang, đoạn trích và hoàn tác áp dụng cho trang này
  N.page=i;N.at=pg().id;const n=N.note.pages.length;$('#pages').textContent=`${i+1} / ${n}`;$('#ptpl').textContent=template(pg().tpl).n;$('#pdel').disabled=n<2;handBtn();srcSoon();
  N.views.forEach((v,k)=>k===i?v.sheet.setAttribute('aria-current','true'):v.sheet.removeAttribute('aria-current'));
  if(act?.o.note&&act!==N.board&&!act.sel&&!act.busy()){act=N.board;toolbar()}
}
const shareOf=v=>{const s=$('#scroller'),a=Math.max(s.scrollTop,v.sheet.offsetTop),b=Math.min(s.scrollTop+s.clientHeight,v.sheet.offsetTop+v.sheet.offsetHeight);return Math.max(0,b-a)};
function nearViews(){ // chỉ dựng các trang ở gần màn hình
  const s=$('#scroller');if(!s.clientWidth)return;
  for(const v of N.views){const t=v.sheet.offsetTop,near=t<s.scrollTop+s.clientHeight+500&&t+v.sheet.offsetHeight>s.scrollTop-500;if(near===v.on)continue;if(!near&&(v.board.sel||v.board.busy()))continue;v.on=near;if(near&&!v.built)buildView(v);v.board.fit();if(near)foLater()}
}
function onScroll(){
  if(!N.note||!N.views.length||$('#editor').hidden)return;nearViews();const h=$('#scroller').clientHeight,c=curView();
  if(N.hold&&c&&shareOf(c)>=.35*Math.min(h,c.sheet.offsetHeight))return;N.hold=false;let k=0;N.views.forEach((v,i)=>{if(shareOf(v)>shareOf(N.views[k])+1)k=i});if(k!==N.page)setPage(k);
}
function fitPage(){ // vừa chiều rộng, giữ nguyên chỗ đang xem
  const s=$('#scroller');if(!N.note||!s.clientWidth)return;const v=N.views.find(v=>v.sheet.offsetTop+v.sheet.offsetHeight>s.scrollTop+12),f=v&&v.sheet.offsetHeight?(s.scrollTop-v.sheet.offsetTop)/v.sheet.offsetHeight:0;
  N.width=s.clientWidth;for(const x of N.views){x.board.zoom=N.zoom;x.board.fit()}if(v&&f>0)s.scrollTop=v.sheet.offsetTop+f*v.sheet.offsetHeight;$('#zoomv').textContent=Math.round(N.zoom*100)+'%';nearViews();
}
function noteZoom(z,cx,cy){
  const s=$('#scroller'),r=s.getBoundingClientRect();cx??=r.left+r.width/2;cy??=r.top+r.height/2;const v=N.views.find(v=>v.sheet.getBoundingClientRect().bottom>=cy)||N.views.at(-1);if(!v)return;
  const q=v.page.getBoundingClientRect(),x=(cx-q.left)/v.board.S,y=(cy-q.top)/v.board.S;N.zoom=z;fitPage();const w=v.page.getBoundingClientRect();s.scrollLeft+=w.left+x*v.board.S-cx;s.scrollTop+=w.top+y*v.board.S-cy;nearViews();
}
function fit(e){ // chữ dài trong ô bảng: thu nhỏ rồi xuống 2, 3 dòng
  const f=e._f,big=f.big?Math.min(f.al?46:27,f.h*.66):Math.min(21,f.h*.56);if(!e.value){e.style.fontSize=big+'px';e.style.lineHeight=f.h+'px';return}
  for(const n of [1,2,3]){e.style.fontSize=(n===1?big:Math.min(big,f.h/n*.8))+'px';e.style.lineHeight=f.h/n+'px';if(e.scrollHeight<=f.h+2)break}
}
let fullWarn=0;
function onField(e){
  const el=e.target,w=viewOf(el),p=w&&dataOf(w);if(!el.dataset.k||!p)return;if(e.inputType||e.isTrusted)richSync(el,e.inputType);if(!el._c)eqRich(el);if(!e.isTrusted||!el._c)richBar();const v=el.value,fs=el.fs;if(v)p.f[el.dataset.k]=v;else delete p.f[el.dataset.k];
  if(fs)(p.fs||={})[el.dataset.k]=fs;else if(p.fs){delete p.fs[el.dataset.k];if(!Object.keys(p.fs).length)delete p.fs}
  if(el._f.kind==='cell')fit(el);else if(usedH(el)+(el._fh||0)>el._f.h+4&&Date.now()-fullWarn>20000){fullWarn=Date.now();toast('Đã hết dòng trên trang. Kéo xuống cuối và bấm "Thêm trang" để viết tiếp.')}
  foTyped(el,p);save('notes',N.note);tkEdit(el);if(['title','word','project','customer'].includes(el.dataset.k)){$('#nname').placeholder=plainName(N.note);sideSoon()}
}
function fieldKey(e){
  const f=e.target._f;if(!f||f.kind!=='cell'||e.isComposing)return;
  const go=(r)=>{const k=`${f.t}.${r}.${f.c}`,x=[...e.target.parentNode.children].find(x=>x.dataset.k===k);if(x){x.focus();return 1}};
  if(e.key==='Enter'){e.preventDefault();f.t!=null&&go(f.r+1)}
  else if(f.t!=null&&(e.key==='ArrowDown'||e.key==='ArrowUp')&&go(f.r+(e.key==='ArrowDown'?1:-1)))e.preventDefault();
}

function setMode(m){if(m!=='draw')N.board.unsel();N.mode=m;$('#sheets').classList.toggle('draw',m==='draw');if(m==='draw'&&!isMind(N.note))act=N.board;toolbar()}

/* ---- Xem tất cả trang ---- */
function pageGrid(){
  const n=N.note,g=$('#gpages');g.innerHTML=n.pages.map((p,i)=>{const t=template(p.tpl);return `<div class="gp" data-id="${esc(p.id)}" aria-current="${i===N.page}"><button data-g="go" data-i="${i}" aria-label="Mở trang ${i+1}"><span class="th" style="aspect-ratio:${t.w}/${t.h}"><span class="paper" style="width:${t.w}px;height:${t.h}px">${t.html}</span></span></button><div><b>${i+1}</b>${[['left','Đưa lên trước',i===0],['right','Đưa ra sau',i===n.pages.length-1],['more','Chuyển sang ghi chú khác, nhân đôi, xoá',0]].map(([k,l,off])=>`<button class="ib" data-g="${k}" data-i="${i}" title="${l}" aria-label="${l}, trang ${i+1}" ${off?'disabled':''}><svg class="ic" aria-hidden="true"><use href="#i-${k}"/></svg></button>`).join('')}</div></div>`}).join('');
  $('#gtip').hidden=n.pages.length<2;if(!$('#gdlg').open)$('#gdlg').showModal();
  drawPapers(g.querySelectorAll('.paper'),n);
}
function drawPapers(l,n){ // ghi chú dài: chỉ vẽ hình của trang sắp thấy
  const at=new Map([...l].map((e,i)=>[e.parentElement,[e,n.pages[i]]])),o=new IntersectionObserver(v=>{for(const x of v)if(x.isIntersecting){o.unobserve(x.target);if(x.target.isConnected)drawPaper(...at.get(x.target))}},{rootMargin:'300px'});for(const e of at.keys())o.observe(e);
}
function drawPaper(box,p){ // hình thu nhỏ của một trang: box là .paper nằm trong khung .th
  const t=template(p.tpl),k=box.parentElement.clientWidth/t.w,l=D.ink.get(p.id)?.s||[];box.style.transform=`scale(${k})`;
    for(const f of t.fields){const v=p.f[f.k];if(typeof v!=='string'||!v)continue;const x=document.createElement('div');x.className='gt tf '+f.kind;x.append(...lineEls(toLines(v,p.fs?.[f.k],f.kind==='cell'),f));x.style.cssText=`left:${f.x+6}px;top:${f.y}px;width:${f.w-8}px;height:${f.h}px;line-height:${f.rh||f.h}px;font-size:${Math.min(22,(f.rh||f.h)*.58)}px`;box.append(x)}
    l.filter(isPic).forEach(s=>box.append(objEl(s)));const c=document.createElement('canvas');c.width=t.w*k*2;c.height=t.h*k*2;c.style.width=t.w+'px';c.style.height=t.h+'px';box.append(c);paint(c.getContext('2d'),l,k*2);l.filter(s=>s.k==='t'||s.k==='m'||s.k==='l').forEach(s=>{const e=objEl(s);e.onclick=null;box.append(e)});
}
function addPage(){ // thêm một trang cùng mẫu ngay sau trang đang dùng
  const o=pg(),f={};for(const k of ['title','date','project','version'])if(o.f[k])f[k]=o.f[k];N.note.pages.splice(N.page+1,0,{id:uid(),tpl:o.tpl,f});N.page++;save('notes',N.note);renderPage();
}
function pgBack(id,p,i,go){ // lấy lại trang vừa xoá. Đọc lại ghi chú, vì trong lúc chờ nó có thể đã đổi từ máy khác hoặc đã khoá
  const n=noteRd(id);if(!n||n.del)return toast('Ghi chú đang khoá hoặc đã xoá nên chưa lấy lại trang được.');if(n.pages.some(q=>q.id===p.id))return;const k=Math.min(i,n.pages.length);n.pages.splice(k,0,p);if(N.note===n&&(go||k<=N.page))N.page=go?k:N.page+1;save('notes',n);if(N.note===n)renderPage();
}
function pageAct(a,i,yes){
  if(a==='trash'&&!yes)return sure(`trang ${i+1}`,'Chữ và nét viết trên trang này sẽ mất theo.',()=>pageAct(a,i,1));
  const n=N.note,cur=n.pages[N.page].id,back=()=>{const k=n.pages.findIndex(p=>p.id===cur);N.page=k<0?Math.min(N.page,n.pages.length-1):k;save('notes',n);renderPage()};
  if(a==='go'){$('#gdlg').close();N.page=i;N.at=null;return renderPage()}
  N.board.unsel();
  if(a==='left'||a==='right'){const [p]=n.pages.splice(i,1);n.pages.splice(i+(a==='left'?-1:1),0,p)}
  if(a==='dup'){const p=structuredClone(n.pages[i]),k=D.ink.get(p.id);p.id=uid();tkDup(p);n.pages.splice(i+1,0,p);if(k)save('ink',{id:p.id,note:n.id,s:structuredClone(k.s).map(fresh),...(k.hw?{hw:{...k.hw}}:{})})}
  if(a==='trash'){const [p]=n.pages.splice(i,1);toast(`Đã xoá trang ${i+1}`,()=>{pgBack(n.id,p,i);if($('#gdlg').open)pageGrid()})}
  back();pageGrid();if(a==='left'||a==='right'){const k=i+(a==='left'?-1:1),l=$('#gpages').querySelectorAll(`[data-i="${k}"]`);[...l].find(b=>b.dataset.g===a&&!b.disabled)?.focus()}
}
function makeNote(book,kind,quiet){
  const d=new Date,date=`${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`;
  const [,qk]=kind.split(':');kind=kind.split(':')[0];const mk=tpl=>{const p={id:uid(),tpl,f:template(tpl).fields.some(f=>f.k==='date')?{date}:{}};if(tpl in DK)diaStart(p,+(qk??3));return p};
  const n={id:uid(),book,name:'',kw:'',c:Date.now(),pages:(kind==='req'?REQ:[kind]).map(mk)};save('notes',n);if(quiet)return n;tgClear();N.zoom=1;N.q=$('#q').value='';openNote(n.id);if(['mind','flow','fish'].includes(kind))mindEdit('r');if(kind==='venn')mindEdit('a');if(kind==='mindv'){setMode('draw');toast('Cầm bút vẽ khung và nét nối ở bất cứ đâu. Nút Hình khối tự làm tròn khung bạn vẽ.')}
}
let pickFor=null,pickCur='';
// cur: mẫu chọn sẵn (thêm trang). Có cur thì bấm mẫu chỉ là chọn, bấm OK mới làm; không có thì bấm mẫu là làm luôn
function pickSet(t){pickCur=t;document.querySelectorAll('#ptpls [data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t))}
function pick(title,cb,withReq,half,cur){pickFor=cb;pickCur=cur||'';$('#ptitle').textContent=title;$('#pok').hidden=!cur;
  $('#ptpls').innerHTML=[...(cur?[cur]:withReq?[...(half?['mind']:['mind','mindv','mindai']),...Object.keys(DK)]:[]),'mindv',...(half?PICK:[...PICK.slice(4),...PICK.slice(0,4)]).filter(x=>withReq||x!=='req').concat(withReq?[]:REQ).filter(x=>x!==cur)].filter((x,i,l)=>l.indexOf(x)===i).map(id=>{const t=template(id==='req'?'rf1':id==='mindai'?'mind':id);return `<button data-t="${id}"><span class="th" style="aspect-ratio:${t.w}/${t.h}"><span class="paper" style="width:${t.w}px;height:${t.h}px">${t.html}${t.demo||''}</span></span>${id==='req'?'Requirement (bộ 8 trang)':id==='mindai'?icn('wand')+'AI vẽ mindmap từ ghi chú':esc(t.n)}</button>`}).join('');
  if(cur)pickSet(cur);$('#pdlg').showModal();$('#pdlg').scrollTop=0;if(cur)$('#pok').focus({preventScroll:true});document.querySelectorAll('#ptpls .paper').forEach(p=>p.style.transform=`scale(${p.parentElement.clientWidth/parseFloat(p.style.width)})`)}
function ask(title,value,ok,del){const f=$('#aform');$('#atitle').textContent=title;f.v.value=value;$('#adel').hidden=!del;$('#acov').hidden=true;f.onsubmit=e=>{e.preventDefault();const v=f.v.value.trim();if(v){$('#adlg').close();ok(v)}};$('#adel').onclick=()=>{$('#adlg').close();del()};$('#adlg').showModal();f.v.select()}
function bookEdit(k){ask('Tên sổ',k.n,v=>{k.n=v;save('books',k);renderSide()},()=>{const l=notesOf(k.id);sure(`sổ ${cutName(k.n)}`,l.length?`${l.length} ghi chú trong sổ này cũng bị xoá.`:'Sổ này đang trống.',()=>removeNotes(l,k,`Đã xoá sổ "${k.n}" và ${l.length} ghi chú`))});$('#acov').hidden=false;$('#acov').onclick=()=>{$('#adlg').close();coverDlg(k.id)}}
function removeNotes(ns,book,msg){
  const gone=[...ns.map(n=>['notes',n]),...(book?[['books',book]]:[])];gone.forEach(([s,x])=>{if(s==='notes'&&x.lk&&KH.open.has(x.id))x=noteOf(x.id);x.del=1;save(s,x)});if(N.note?.del)N.note=null;renderSide();renderPage();
  toast(msg,()=>{gone.forEach(([s,x])=>{const y=raw(s,x.id);delete y.del;save(s,y)});renderSide();if(ns[0])openNote(ns[0].id)});
}
function initNotes(){
  const sc=$('#scroller'),box=$('#sheets');let tick=0;sc.addEventListener('scroll',()=>{if(!tick)tick=requestAnimationFrame(()=>{tick=0;onScroll()})},{passive:true});
  new ResizeObserver(()=>{if(sc.clientWidth!==N.width&&!N.views.some(v=>v.board.busy()))fitPage();else nearViews()}).observe(sc);
  const use=e=>{const i=N.views.indexOf(viewOf(e.target));if(i<0)return;N.hold=true;if(i!==N.page)setPage(i)};box.addEventListener('pointerdown',use,true);box.addEventListener('focusin',use,true);
  initInk();initRich();initSource();initFold();
  let qt;$('#q').oninput=e=>{N.q=e.target.value;clearTimeout(qt);qt=setTimeout(renderSide,120)};
  $('#tree').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.mo)return openMeet(d.mo);if(d.doc)return openDoc(d.doc,true);if(d.docmenu)return docMenu(b,D.docs.get(d.docmenu));
    if(d.newin){e.preventDefault();return pick('Chọn mẫu giấy',t=>makeNote(d.newin,t),1)}
    if(d.bookmenu){e.preventDefault();const k=D.books.get(d.bookmenu);return bookEdit(k)}
    if('hq' in d)return askFrom(N.q.trim());if(d.note)openNote(d.note,+d.p,d.k);
  };
  $('#newbook').onclick=newBook;
  $('#newnote').onclick=()=>{const b=N.note?.book||books()[0]?.id;if(!b)return toast('Bạn cần tạo một sổ trước.');pick(`Ghi chú mới trong "${D.books.get(b).n}"`,t=>makeNote(b,t),1)};
  $('#ptpls').onclick=e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(t&&pickCur)pickSet(t);else if(t){$('#pdlg').close();t==='mindai'?maPick():t==='quad'?diaQuad(pickFor):pickFor(t)}};$('#pok').onclick=()=>{$('#pdlg').close();pickFor(pickCur)};$('#pclose').onclick=()=>$('#pdlg').close();$('#aclose').onclick=()=>$('#adlg').close();
  $('#nname').oninput=e=>{N.note.name=e.target.value.trim();save('notes',N.note);sideSoon();if(mindOn())mindDraw()};
  $('#pmore').onclick=()=>{N.board.unsel();N.page=N.note.pages.length-1;addPage()};
  $('#padd').onclick=()=>{N.board.unsel();pick('Thêm trang sau trang này',t=>{const f={},o=pg().f;for(const k of ['title','date','project','version'])if(o[k]&&template(t).fields.some(x=>x.k===k))f[k]=o[k];N.note.pages.splice(N.page+1,0,{id:uid(),tpl:t,f});N.page++;save('notes',N.note);renderPage()},0,0,pg().tpl)};
  $('#pdel').onclick=()=>sure(`trang ${N.page+1}`,'Chữ và nét viết trên trang này sẽ mất theo.',()=>{N.board.unsel();const n=N.note,i=N.page,[p]=n.pages.splice(i,1);N.page=Math.min(i,n.pages.length-1);save('notes',n);renderPage();toast(`Đã xoá trang ${i+1}`,()=>pgBack(n.id,p,i,1))});
  $('#ndel').onclick=()=>{const n=N.note;sure(`ghi chú ${cutName(plainName(n))}`,n.pages.length>1?`Cả ${n.pages.length} trang của ghi chú này sẽ mất theo.`:'',()=>removeNotes([n],null,`Đã xoá "${plainName(n)}"`))};
  box.addEventListener('input',onField);box.addEventListener('keydown',fieldKey);
  box.addEventListener('click',e=>{const b=e.target.closest('.pck');if(!b)return;const f=dataOf(viewOf(b)).f,k=b.dataset.k;if(f[k])delete f[k];else f[k]=true;b.setAttribute('aria-pressed',!!f[k]);save('notes',N.note)});
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
  $('#zin').onclick=()=>noteZoom(Math.min(4,N.zoom+.25));$('#zout').onclick=()=>noteZoom(Math.max(.5,N.zoom-.25));$('#grid2').onclick=pageGrid;$('#gclose').onclick=()=>$('#gdlg').close();$('#gpages').onclick=e=>{const b=e.target.closest('[data-g]');if(!b||performance.now()-MV.skip<350)return;const i=+b.dataset.i;if(b.dataset.g!=='more')return pageAct(b.dataset.g,i);menu(b,[['Chuyển sang ghi chú khác',()=>mvPick(i)],['Nhân đôi trang',()=>pageAct('dup',i)],...(N.note.pages.length>1?[['Xoá trang',()=>pageAct('trash',i),'bad']]:[])])};$('#wide').onclick=()=>$('#notepage').classList.toggle('focus');
}
