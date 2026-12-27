const N={note:null,page:0,mode:'type',tool:'pen',color:'#1b2140',size:2.4,hl:'#ffd84d',zoom:1,penOnly:false,q:'',hist:new Map};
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
  const r=search(N.q),el=$('#tree');
  if(r){
    el.innerHTML=`<p class="count">${r.res.length?`${r.res.length} ghi chú trong mọi sổ`:'Không tìm thấy trong sổ nào. Chữ viết tay chỉ tìm được qua ô Từ khoá.'}</p>`+r.res.slice(0,80).map(x=>`<div class="hit"><b>${mark(plainName(x.n),r.toks)}</b><small>${esc(D.books.get(x.n.book)?.n||'')}</small>${x.hits.map(h=>`<button data-note="${esc(x.n.id)}" data-p="${h.p}" data-k="${esc(h.k||'')}"><i>${h.w}</i> ${mark(h.s,r.toks)}</button>`).join('')}${x.more>0?`<small>và ${x.more} chỗ khác</small>`:''}</div>`).join('');return;
  }
  el.innerHTML=books().map(b=>{const l=notesOf(b.id);return `<details open data-book="${esc(b.id)}"><summary class="${hue(b)}"><i class="cover"></i><span>${esc(b.n)}</span><small>${l.length}</small><button data-newin="${esc(b.id)}" aria-label="Thêm ghi chú vào ${esc(b.n)}" title="Thêm ghi chú">+</button><button data-bookmenu="${esc(b.id)}" aria-label="Sửa sổ ${esc(b.n)}" title="Đổi tên hoặc xoá sổ">⋯</button></summary>${l.map(n=>`<button class="nitem" ${n===N.note?'aria-current="true"':''} data-note="${esc(n.id)}" data-p="0"><span>${esc(plainName(n))}</span><small>${dm(iso(new Date(n.c)))}</small></button>`).join('')||'<p class="empty">Chưa có ghi chú.</p>'}</details>`}).join('');
}
let sideT;const sideSoon=()=>{clearTimeout(sideT);sideT=setTimeout(renderSide,350)};
const pg=()=>N.note?.pages[N.page];
function openNote(id,p=0,key){
  const n=D.notes.get(id);if(!n||n.del)return;N.note=n;N.page=Math.min(p,n.pages.length-1);renderSide();renderPage();meta('lastNote',id);
  if(innerWidth<900)$('#notepage').classList.add('focus');
  if(key){const f=[...document.querySelectorAll('#page [data-k]')].find(x=>x.dataset.k===key);if(f){f.scrollIntoView({block:'center',inline:'center'});f.classList.add('flash');setTimeout(()=>f.classList.remove('flash'),2400)}}
}
function renderPage(){
  const has=!!N.note;$('#noneyet').hidden=has;$('#editor').hidden=!has;if(!has)return;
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

/* ---- Viết tay ---- */
const base=$('#ink'),liveC=$('#live');let S=1,R=1,stroke=null,raf=0;const touches=new Map;let pinch=null;
const strokes=()=>D.ink.get(pg()?.id)?.s||[];
function putInk(s){const id=pg().id,r=D.ink.get(id)||{id,note:N.note.id};r.s=s;save('ink',r)}
function fitPage(){
  if(!N.note)return;const t=template(pg().tpl),sc=$('#scroller');if(!sc.clientWidth)return;
  S=Math.max(.2,Math.min((sc.clientWidth-24)/t.w,t.h>t.w?1.1:2))*N.zoom;$('#page').style.transform=`scale(${S})`;$('#sheet').style.width=t.w*S+'px';$('#sheet').style.height=t.h*S+'px';
  R=Math.min(S*(devicePixelRatio||1),Math.sqrt(9e6/(t.w*t.h)));
  for(const c of [base,liveC]){c.width=Math.round(t.w*R);c.height=Math.round(t.h*R);c.style.width=t.w+'px';c.style.height=t.h+'px'}
  $('#zoomv').textContent=Math.round(N.zoom*100)+'%';drawAll();
}
function drawStroke(g,s){
  const p=s.p;if(p.length<3)return;g.setTransform(R,0,0,R,0,0);g.lineCap=g.lineJoin='round';g.strokeStyle=g.fillStyle=s.c;
  if(s.hl){g.globalAlpha=.42;g.lineWidth=s.w;g.beginPath();g.moveTo(p[0],p[1]);for(let i=3;i<p.length;i+=3)g.lineTo(p[i],p[i+1]);if(p.length===3)g.lineTo(p[0]+.1,p[1]);g.stroke();g.globalAlpha=1;return}
  const w=i=>s.w*(.45+1.1*p[i+2]);
  if(p.length===3){g.beginPath();g.arc(p[0],p[1],w(0)/2,0,7);g.fill();return}
  let x=p[0],y=p[1];
  for(let i=3;i<p.length;i+=3){const last=i+3>=p.length,mx=last?p[i]:(p[i]+p[i+3])/2,my=last?p[i+1]:(p[i+1]+p[i+4])/2;g.lineWidth=(w(i)+w(i-3))/2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(p[i],p[i+1],mx,my);g.stroke();x=mx;y=my}
}
const wipe=c=>{const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);return g};
function drawAll(){const g=wipe(base),l=strokes();for(const s of l)if(s.hl)drawStroke(g,s);for(const s of l)if(!s.hl)drawStroke(g,s);wipe(liveC)}
const pt=e=>{const r=base.getBoundingClientRect();return [(e.clientX-r.left)/S,(e.clientY-r.top)/S]};
const r1=v=>Math.round(v*10)/10;
function addPt(e){const [x,y]=pt(e),p=stroke.p,n=p.length;if(n&&Math.hypot(x-p[n-3],y-p[n-2])<.7)return;p.push(r1(x),r1(y),e.pointerType==='pen'?Math.round((e.pressure||.5)*100)/100:.5)}
function erase(e){
  const [x,y]=pt(e),rad=11,keep=[],gone=[];
  for(const s of strokes()){let hit=false;const p=s.p;
    for(let i=0;i<p.length&&!hit;i+=3){const j=i+3<p.length?i+3:i,dx=p[j]-p[i],dy=p[j+1]-p[i+1],l=dx*dx+dy*dy,k=l?Math.max(0,Math.min(1,((x-p[i])*dx+(y-p[i+1])*dy)/l)):0;hit=Math.hypot(x-p[i]-k*dx,y-p[i+1]-k*dy)<rad+s.w/2}
    (hit?gone:keep).push(s)}
  if(gone.length){stroke.gone.push(...gone);putInk(keep);drawAll()}
}
const hist=()=>{const id=pg().id;if(!N.hist.has(id))N.hist.set(id,{u:[],r:[]});return N.hist.get(id)};
function record(a,d){const h=hist();h.u.push({a,d});h.r=[];histBtns()}
function histBtns(){if(!N.note)return;const h=hist();$('#undo').disabled=!h.u.length;$('#redo').disabled=!h.r.length}
function undo(re){const h=hist(),x=(re?h.r:h.u).pop();if(!x)return;const out=new Set(re?x.d:x.a);putInk([...strokes().filter(s=>!out.has(s)),...(re?x.a:x.d)]);(re?h.u:h.r).push(x);drawAll();histBtns()}
function inkDown(e){
  e.preventDefault();document.activeElement?.blur?.();
  if(e.pointerType==='pen'&&!N.penOnly&&!N.penAsked){N.penOnly=N.penAsked=true;toolbar()}
  if(e.pointerType==='touch'){
    touches.set(e.pointerId,[e.clientX,e.clientY]);
    if(touches.size===2){if(stroke?.touch){stroke=null;wipe(liveC)}const [a,b]=[...touches.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),z:N.zoom}}
    if(N.penOnly||touches.size>1){base.setPointerCapture(e.pointerId);return}
  }else if(e.button!==0&&!(e.buttons&34))return;
  if(stroke)return;
  base.setPointerCapture(e.pointerId);const er=N.tool==='eraser'||(e.pointerType==='pen'&&(e.buttons&34));
  stroke={id:e.pointerId,touch:e.pointerType==='touch',er,gone:[],p:[],c:N.tool==='hl'?N.hl:N.color,w:N.tool==='hl'?24:N.size,hl:N.tool==='hl'?1:0};
  if(er)erase(e);else{addPt(e);paintLive()}
}
function paintLive(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;const g=wipe(liveC);if(stroke&&!stroke.er)drawStroke(g,stroke)})}
function inkMove(e){
  if(touches.has(e.pointerId)&&(N.penOnly||touches.size>1)){
    const o=touches.get(e.pointerId),sc=$('#scroller');touches.set(e.pointerId,[e.clientX,e.clientY]);if(stroke)return;
    const n=touches.size;sc.scrollLeft-=(e.clientX-o[0])/n;sc.scrollTop-=(e.clientY-o[1])/n;
    if(n===2&&pinch){const [a,b]=[...touches.values()],z=Math.max(.5,Math.min(4,pinch.z*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.d));if(Math.abs(z-N.zoom)>.03)zoomTo(z,(a[0]+b[0])/2,(a[1]+b[1])/2)}return}
  if(!stroke||e.pointerId!==stroke.id)return;e.preventDefault();
  const l=e.getCoalescedEvents?.()||[];for(const x of l.length?l:[e])stroke.er?erase(x):addPt(x);if(!stroke.er)paintLive();
}
function inkUp(e){
  touches.delete(e.pointerId);if(touches.size<2)pinch=null;if(!stroke||e.pointerId!==stroke.id)return;const s=stroke;stroke=null;
  if(s.er){if(s.gone.length)record([],s.gone);return}
  if(s.p.length){const k={c:s.c,w:s.w,p:s.p};if(s.hl)k.hl=1;putInk([...strokes(),k]);record([k],[])}drawAll();
}
function zoomTo(z,cx,cy){
  const sc=$('#scroller'),r=sc.getBoundingClientRect(),x=(cx??r.left+r.width/2)-r.left,y=(cy??r.top+r.height/2)-r.top,k=z/N.zoom,l=sc.scrollLeft,t=sc.scrollTop;N.zoom=z;fitPage();sc.scrollLeft=(l+x)*k-x;sc.scrollTop=(t+y)*k-y;
}
const PENS=['#1b2140','#3a4bd0','#d42f2f','#12805c'],HLS=['#ffd84d','#8fe3b0','#ffb0c8','#9fd0ff'];
function toolbar(){
  const d=N.mode==='draw';$('#inkbar').hidden=!d;document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===N.mode));
  document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===N.tool));
  $('#cols').hidden=N.tool==='eraser';$('#cols').innerHTML=(N.tool==='hl'?HLS:PENS).map((c,i)=>`<button data-c="${c}" style="--c:${c}" aria-label="Màu ${i+1}" aria-pressed="${c===(N.tool==='hl'?N.hl:N.color)}"></button>`).join('');
  $('#sizes').hidden=N.tool!=='pen';document.querySelectorAll('[data-size]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.size===N.size));$('#penonly').checked=N.penOnly;histBtns();
}
function setMode(m){N.mode=m;$('#page').classList.toggle('draw',m==='draw');toolbar()}
function makeNote(book,kind){
  const d=new Date,date=`${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`;
  const mk=tpl=>({id:uid(),tpl,f:template(tpl).fields.some(f=>f.k==='date')?{date}:{}});
  const n={id:uid(),book,name:'',kw:'',c:Date.now(),pages:(kind==='req'?REQ:[kind]).map(mk)};save('notes',n);N.q=$('#q').value='';N.zoom=1;openNote(n.id);
}
let pickFor=null;
function pick(title,cb,withReq){pickFor=cb;$('#ptitle').textContent=title;
  $('#ptpls').innerHTML=PICK.filter(x=>withReq||x!=='req').concat(withReq?[]:REQ).map(id=>{const t=template(id==='req'?'rf1':id);return `<button data-t="${id}"><span class="th" style="aspect-ratio:${t.w}/${t.h}"><span class="paper" style="width:${t.w}px;height:${t.h}px">${t.html}</span></span>${id==='req'?'Requirement (bộ 8 trang)':esc(t.n)}</button>`}).join('');
  $('#pdlg').showModal();document.querySelectorAll('#ptpls .paper').forEach(p=>p.style.transform=`scale(${p.parentElement.clientWidth/parseFloat(p.style.width)})`)}
function ask(title,value,ok,del){const f=$('#aform');$('#atitle').textContent=title;f.v.value=value;$('#adel').hidden=!del;f.onsubmit=e=>{e.preventDefault();const v=f.v.value.trim();if(v){$('#adlg').close();ok(v)}};$('#adel').onclick=()=>{$('#adlg').close();del()};$('#adlg').showModal();f.v.select()}
function removeNotes(ns,book,msg){
  const gone=[...ns.map(n=>['notes',n]),...(book?[['books',book]]:[])];gone.forEach(([s,x])=>{x.del=1;save(s,x)});if(N.note?.del)N.note=null;renderSide();renderPage();
  toast(msg,()=>{gone.forEach(([s,x])=>{const y=D[s].get(x.id);delete y.del;save(s,y)});renderSide();if(ns[0])openNote(ns[0].id)});
}
function initNotes(){
  let qt;$('#q').oninput=e=>{N.q=e.target.value;clearTimeout(qt);qt=setTimeout(renderSide,120)};
  $('#tree').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.newin){e.preventDefault();return pick('Chọn mẫu giấy',t=>makeNote(d.newin,t),1)}
    if(d.bookmenu){e.preventDefault();const k=D.books.get(d.bookmenu);return ask('Tên sổ',k.n,v=>{k.n=v;save('books',k);renderSide()},()=>{const l=notesOf(k.id);removeNotes(l,k,`Đã xoá sổ "${k.n}" và ${l.length} ghi chú`)})}
    if(d.note)openNote(d.note,+d.p,d.k);
  };
  $('#newbook').onclick=()=>ask('Sổ mới','',v=>{save('books',{id:uid(),n:v,c:Date.now()});renderSide()});
  $('#newnote').onclick=()=>{const b=N.note?.book||books()[0]?.id;if(!b)return toast('Bạn cần tạo một sổ trước.');pick(`Ghi chú mới trong "${D.books.get(b).n}"`,t=>makeNote(b,t),1)};
  $('#ptpls').onclick=e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(t){$('#pdlg').close();pickFor(t)}};$('#pclose').onclick=()=>$('#pdlg').close();$('#aclose').onclick=()=>$('#adlg').close();
  $('#nname').oninput=e=>{N.note.name=e.target.value.trim();save('notes',N.note);sideSoon()};$('#kw').oninput=e=>{N.note.kw=e.target.value;save('notes',N.note)};
  $('#pages').onclick=e=>{const i=e.target.dataset.pg;if(i!=null){N.page=+i;renderPage()}};
  $('#padd').onclick=()=>pick('Thêm trang sau trang này',t=>{const f={},o=pg().f;for(const k of ['title','date','project','version'])if(o[k]&&template(t).fields.some(x=>x.k===k))f[k]=o[k];N.note.pages.splice(N.page+1,0,{id:uid(),tpl:t,f});N.page++;save('notes',N.note);renderPage()});
  $('#pdel').onclick=()=>{const n=N.note,i=N.page,[p]=n.pages.splice(i,1);N.page=Math.min(i,n.pages.length-1);save('notes',n);renderPage();toast(`Đã xoá trang ${i+1}`,()=>{n.pages.splice(i,0,p);N.page=i;save('notes',n);if(N.note===n)renderPage()})};
  $('#ndel').onclick=()=>removeNotes([N.note],null,`Đã xoá "${plainName(N.note)}"`);
  $('#fields').addEventListener('input',onField);$('#fields').addEventListener('keydown',fieldKey);
  $('#fields').addEventListener('click',e=>{const b=e.target.closest('.pck');if(!b)return;const f=pg().f,k=b.dataset.k;if(f[k])delete f[k];else f[k]=true;b.setAttribute('aria-pressed',!!f[k]);save('notes',N.note)});
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{N.tool=b.dataset.tool;toolbar()});
  document.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{N.size=+b.dataset.size;toolbar()});
  $('#cols').onclick=e=>{const c=e.target.dataset.c;if(c){N[N.tool==='hl'?'hl':'color']=c;toolbar()}};
  $('#penonly').onchange=e=>{N.penOnly=e.target.checked;N.penAsked=true};$('#undo').onclick=()=>undo();$('#redo').onclick=()=>undo(1);
  $('#zin').onclick=()=>zoomTo(Math.min(4,N.zoom+.25));$('#zout').onclick=()=>zoomTo(Math.max(.5,N.zoom-.25));$('#wide').onclick=()=>$('#notepage').classList.toggle('focus');
  base.addEventListener('pointerdown',inkDown);base.addEventListener('pointermove',inkMove);base.addEventListener('pointerup',inkUp);base.addEventListener('pointercancel',inkUp);base.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('keydown',e=>{if(!$('#notepage').hidden&&N.note&&N.mode==='draw'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.closest('input,textarea')){e.preventDefault();undo(e.shiftKey)}});
  new ResizeObserver(()=>{if(!stroke)fitPage()}).observe($('#scroller'));
}
