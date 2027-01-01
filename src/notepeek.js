/* ---- Ghi chú cạnh ghi chú: khung trái mở một ghi chú cũ để xem, khung phải vẫn là ghi chú đang viết ----
   Khung trái chỉ xem: không sửa, không lưu gì vào ghi chú đó. Bấm Đổi bên để viết vào nó.
   Trang giấy dựng lại từ mẫu và dữ liệu của trang; mindmap mượn phần xếp của mind.js trên một bản chép (pkMindDo). */
const PK={id:null,v:[],zoom:1,w:0,m:null,at:new Map,io:null,t:0,i:0};
const peekNote=()=>{const n=PK.id&&noteRd(PK.id);return n&&!n.del?n:null};
const pkBody=()=>$('#pkbody');
function peekOpen(id){
  const n=noteRd(id);if(!n&&isLocked(id))return void khAsk(id).then(ok=>ok&&peekOpen(id));if(!n||n.del)return;if(RD.open){closeDoc(true);meta('src','')}if(CT.on){CT.on=false;ctSave();ctFold(false)}if(RD.tab==='meet')RD.tab='notes';SH.on=false;pkKeep();if(PK.id!==id)PK.zoom=1;PK.id=id;meta('peek',id);
  $('#notepage').classList.add('focus');renderSide();layoutSplit();peekDraw(true);toolbar();fitPage();
}
function peekClose(quiet){ // quiet: khung trái sắp mở thứ khác
  if(!PK.id)return;pkKeep();pkClear();PK.id=null;meta('peek','');if(quiet)return;$('#notepage').classList.toggle('focus',!!N.note);renderSide();layoutSplit();toolbar();fitPage();
}
function pkClear(){PK.io?.disconnect();PK.io=null;PK.v=[];PK.m=null;pkBody().textContent='';$('#pkcopy').hidden=true}
const pkKeep=()=>{const b=pkBody();if(PK.id&&b.scrollHeight>b.clientHeight)PK.at.set(PK.id,b.scrollTop/b.scrollHeight)};
const pkSig=p=>JSON.stringify(p)+(D.ink.get(p.id)?.u||0);
function peekDraw(fresh){
  const n=peekNote(),b=pkBody();if(!n)return PK.id&&peekClose();$('#pkname b').textContent=plainName(n);
  if(isMind(n)){pkClear();pkMind(n)}
  else{
    const old=new Map(fresh?[]:PK.v.map(v=>[v.id+v.tpl,v]));if(fresh||PK.m)pkClear();
    PK.io||=new IntersectionObserver(es=>{for(const x of es){const v=PK.v.find(v=>v.sheet===x.target);if(v){v.on=x.isIntersecting;pkPaint(v)}}},{root:b,rootMargin:'400px 0px'});
    PK.v=n.pages.map(p=>old.get(p.id+p.tpl)||pkView(p));const keep=new Set(PK.v.map(v=>v.sheet));for(const e of [...b.children])if(!keep.has(e)){PK.io.unobserve(e);e.remove()}
    PK.v.forEach((v,i)=>{if(b.children[i]!==v.sheet)b.insertBefore(v.sheet,b.children[i]||null);if(v.new){v.new=false;PK.io.observe(v.sheet)}const p=n.pages[i],s=pkSig(p);if(v.sig!==s){v.sig=s;v.p=p;v.done=false;pkPaint(v)}});
  }
  pkFit();if(fresh)b.scrollTop=(PK.at.get(n.id)||0)*b.scrollHeight;pkPage();
}
/* ---- Trang giấy ---- */
function pkView(p){
  const t=template(p.tpl),mk=(c,to)=>{const e=document.createElement('div');e.className=c;to?.append(e);return e},sheet=mk('sheet'),page=mk('npage',sheet),bg=mk('bg',page);bg.innerHTML=t.html;
  const v={id:p.id,tpl:p.tpl,t,sheet,page,under:mk('obs',page),fields:mk('fields',page),ink:document.createElement('canvas'),new:true,on:false,done:false,p};page.append(v.ink);v.over=mk('obs',page);return v;
}
function pkPaint(v){ // ngoài màn hình thì bỏ hình nét để nhẹ máy
  if(!v.on){v.ink.width=v.ink.height=0;return}const {t,p}=v,l=D.ink.get(p.id)?.s||[];
  if(!v.done){v.done=true;v.fields.textContent=v.under.textContent=v.over.textContent='';
    for(const f of t.fields){const x=p.f[f.k];let e;if(f.kind==='check'){if(!x)continue;e=document.createElement('span');e.className='pck';e.setAttribute('role','img');e.setAttribute('aria-label','Đã đánh dấu');e.setAttribute('aria-pressed','true')}
      else{if(typeof x!=='string'||!x)continue;e=richMake(f);e.contentEditable='false';e.removeAttribute('role');e.removeAttribute('aria-multiline')}
      if(f.al)e.style.textAlign=f.al;e.style.cssText+=`;left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px`;e._f=f;v.fields.append(e);if(f.kind!=='check'){e.load(x,p.fs?.[f.k]);if(f.kind==='cell')fit(e)}}
    for(const s of l)if(isObj(s)){const e=s.k==='t'?objEl(s,t):objEl(s);if(s.k==='l'){flShow(e,OPEN.has(s.id));e.onclick=()=>flTurn(null,s)}(isPic(s)?v.under:v.over).append(e)}}
  const R=Math.min((v.S||1)*(devicePixelRatio||1),Math.sqrt(6e6/(t.w*t.h)));v.ink.width=Math.round(t.w*R);v.ink.height=Math.round(t.h*R);v.ink.style.width=t.w+'px';v.ink.style.height=t.h+'px';paint(v.ink.getContext('2d'),l.filter(s=>!isObj(s)),R);
}
function pkFit(){
  const b=pkBody(),W=b.clientWidth;if(!W||!PK.id)return;const y=b.scrollHeight>b.clientHeight?b.scrollTop/b.scrollHeight:0,x=(b.scrollLeft+W/2)/Math.max(W,b.scrollWidth);PK.w=W;
  for(const v of PK.v){const t=v.t;v.S=Math.max(.15,Math.min((W-24)/t.w,t.h>t.w?1.1:2))*PK.zoom;v.page.style.cssText=`width:${t.w}px;height:${t.h}px;transform:scale(${v.S});--s:${v.S}`;v.sheet.style.width=t.w*v.S+'px';v.sheet.style.height=t.h*v.S+'px';if(v.on)pkPaint(v)}
  if(PK.m)pkMindPlace();b.scrollTop=y*b.scrollHeight;b.scrollLeft=x*b.scrollWidth-W/2;$('#pkz').textContent=Math.round(PK.zoom*100)+'%';
}
const pkZoom=z=>{PK.zoom=Math.max(.5,Math.min(4,z));pkFit()};
function pkPage(){ // trang đang nằm giữa khung
  const b=pkBody(),y=b.scrollTop+b.clientHeight*.4;let k=0;PK.v.forEach((v,i)=>{if(v.sheet.offsetTop<=y)k=i});PK.i=k;$('#pkpages').textContent=PK.v.length?`Trang ${k+1} / ${PK.v.length}`:mindName(peekNote().pages[0].tpl);
}
/* ---- Mindmap ---- */
function pkMindDo(fn){ // cho các hàm của mind.js chạy trên khung này, xong trả lại nguyên trạng cho mindmap bên phải
  const was={...MI},box=pkBody().firstElementChild,ids=[[box,'mind'],...['mstage','mworld','medges','mfolds'].map(i=>[box.querySelector('.pk-'+i),i])];
  for(const k in MI)delete MI[k];Object.assign(MI,PK.m);for(const [e,i] of ids)e.id=i;
  try{fn()}finally{for(const [e] of ids)e.removeAttribute('id');for(const e of MI.els.values())e.removeAttribute('id');PK.m={...MI};for(const k in MI)delete MI[k];Object.assign(MI,was)}
}
function pkMind(n){
  const b=pkBody(),p=structuredClone(n.pages[0]);for(const x of p.mm||[])delete x.z; // chỉ để xem nên mở hết nhánh đang gập
  b.innerHTML=`<div class="pkmind" data-k="${esc(p.tpl)}"><div class="pk-mstage"><div class="pk-mworld"><svg class="pk-medges" aria-hidden="true"></svg><div class="pk-mfolds"></div></div></div></div>`;
  PK.m={n,p,T:null,sel:null,ed:null,x:0,y:0,k:1,one:b.clientWidth<560,els:new Map,pos:new Map,hist:new Map,views:new Map,pts:new Map};
  pkMindDo(()=>{MI.T=mindTree(p);for(const m of mindSeen()){const e=mindEl(m);e.setAttribute('role','note');e.removeAttribute('aria-selected');e.querySelector('.mg').onload=()=>{if(PK.m?.p===p)pkFit()}}});
}
function pkMindPlace(){
  const b=pkBody(),box=b.firstElementChild,one=b.clientWidth<560;if(one!==PK.m.one)return pkMind(PK.m.n),pkMindPlace();box.classList.toggle('one',one);
  const w=box.querySelector('.pk-mworld');w.style.transform='none';pkMindDo(()=>{mindPlace();let a=1e9,t=1e9,c=-1e9,d=-1e9;const see=(x,y,z,q)=>{a=Math.min(a,x);t=Math.min(t,y);c=Math.max(c,z);d=Math.max(d,q)};for(const q of MI.pos.values())see(q.x,q.y,q.x+q.w,q.y+q.h);if(MI.ext)see(...MI.ext);a-=24;t-=56;c+=24;d+=24;
    const k=Math.max(.4,Math.min(1.1,b.clientWidth/(c-a)))*PK.zoom,W=(c-a)*k;box.style.width=Math.max(b.clientWidth,W)+'px';box.style.height=Math.max(b.clientHeight,(d-t)*k)+'px';w.style.transform=`translate(${Math.max(0,b.clientWidth-W)/2-a*k}px,${-t*k}px) scale(${k})`});
}
/* ---- Chọn, đổi bên, chép ---- */
function peekPick(){
  const l=live('notes').sort((a,b)=>b.u-a.u),g=$('#ndlg'),q=$('#nfind');if(!l.length)return toast('Chưa có ghi chú nào để mở.');
  $('#nplain').hidden=$('#nnew').hidden=true;$('#ntitle').textContent='Mở ghi chú nào bên cạnh?';q.value='';q.hidden=l.length<8;
  const draw=()=>{const t=foldS(q.value).trim();$('#nlist').innerHTML=l.filter(n=>!t||foldS(plainName(n)+' '+(D.books.get(n.book)?.n||'')).includes(t)).slice(0,80).map(n=>`<button data-n="${esc(n.id)}"><span><b>${esc(plainName(n))}</b><small>${esc(D.books.get(n.book)?.n||'')} · ${n.pages.length} trang · ${dm(iso(new Date(n.c)))}</small></span>${n.id===PK.id?'<em>Đang xem</em>':n===N.note?'<em>Đang viết</em>':''}</button>`).join('')||'<p class="empty">Không tìm thấy ghi chú nào.</p>'};
  q.oninput=draw;$('#nlist').hidden=false;draw();$('#nlist').scrollTop=0;g.onclose=()=>{$('#nnew').hidden=false};$('#nlist').onclick=e=>{const id=e.target.closest('[data-n]')?.dataset.n;if(id){g.close();peekOpen(id)}};g.showModal();
}
function peekSwap(){
  const a=peekNote(),b=N.note,i=PK.i;if(!a)return;if(!b||a===b)return openNote(a.id,i);pkKeep();PK.id=b.id;PK.zoom=1;meta('peek',b.id);openNote(a.id,isMind(a)?0:i);$('#notepage').classList.add('focus');peekDraw(true);
}
const pkText=()=>{const s=getSelection();return PK.id&&s.rangeCount&&!s.isCollapsed&&pkBody().contains(s.anchorNode)&&pkBody().contains(s.focusNode)?s.toString().replace(/\u200b/g,'').replace(/\n{3,}/g,'\n\n').trim():''};
function peekSend(){ // đưa đoạn đang chọn sang ghi chú bên phải, ngay dưới chỗ đang viết
  const t=pkText();if(!t)return;if(!N.note)return toast('Bạn mở ghi chú bên phải trước nhé.');getSelection().removeAllRanges();$('#pkcopy').hidden=true;
  noteLine(t);
  toast('Đã chép sang ghi chú đang viết.');
}
function peekSeen(id){if(!PK.id)return;const n=noteRd(PK.id);if(id!==PK.id&&!n?.pages.some(p=>p.id===id||p.mm?.some(x=>x.g===id)))return;clearTimeout(PK.t);PK.t=setTimeout(()=>PK.id&&peekDraw(),350)} // ghi chú đang xem vừa đổi, ở bên phải hoặc ở máy khác
function initPeek(){
  const b=(i,k,l)=>`<button class="ib" id="${i}" title="${l}" aria-label="${l}">${icn(k)}</button>`;
  $('#bar2').insertAdjacentHTML('beforebegin',`<section id="peek" aria-label="Ghi chú để xem" hidden><div class="ebar pkhead">${b('pkx','x','Đóng, chỉ giữ ghi chú đang viết')}<button id="pkname" title="Chọn ghi chú khác"><b></b>${icn('right')}</button><button class="pill" id="pkswap" title="Đổi bên: viết vào ghi chú này">${icn('swap')}<span>Đổi bên</span></button>${b('pkflip','split','Xếp trên dưới hoặc trái phải')}</div><div id="pkbody" tabindex="0"></div><button class="btn pri" id="pkcopy" hidden>Chép sang ghi chú</button><div class="ebar foot"><span id="pkpages"></span><div class="zoom">${b('pkzo','minus','Thu nhỏ')}<span id="pkz"></span>${b('pkzi','plus','Phóng to')}</div></div></section>`);
  const e=pkBody();$('#pkx').onclick=()=>peekClose();$('#pkname').onclick=peekPick;$('#pkswap').onclick=peekSwap;$('#pkflip').onclick=()=>$('#rflip').onclick();$('#pkzo').onclick=()=>pkZoom(PK.zoom-.25);$('#pkzi').onclick=()=>pkZoom(PK.zoom+.25);
  let tick=0;e.addEventListener('scroll',()=>{tick||=requestAnimationFrame(()=>{tick=0;if(PK.id)pkPage()})},{passive:true});new ResizeObserver(()=>{if(PK.id&&e.clientWidth&&e.clientWidth!==PK.w)pkFit()}).observe(e);
  let z=null;const far=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY); // chụm hai ngón
  e.addEventListener('touchstart',v=>{z=v.touches.length===2?[far(v.touches),PK.zoom]:null},{passive:true});e.addEventListener('touchmove',v=>{if(!z||v.touches.length!==2)return;v.preventDefault();pkZoom(z[1]*far(v.touches)/z[0])},{passive:false});e.addEventListener('wheel',v=>{if(!v.ctrlKey)return;v.preventDefault();pkZoom(PK.zoom*Math.exp(-v.deltaY/200))},{passive:false});
  document.addEventListener('selectionchange',()=>{if(PK.id)$('#pkcopy').hidden=!pkText()});$('#pkcopy').addEventListener('pointerdown',v=>v.preventDefault());$('#pkcopy').onclick=peekSend;
}
