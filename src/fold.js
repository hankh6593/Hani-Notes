/* ---- Gập ghi chú theo tiêu đề, và mục lục bên cạnh ----
   Tiêu đề đang gập có kiểu đoạn g:1 trong p.fs (rich.js). Chữ không bị sửa, chỉ không hiện.
   Phần bị gập là mọi dòng tới tiêu đề kế tiếp cùng cấp hoặc lớn hơn, qua cả trang sau nếu trang đó cùng tên ghi chú.
   Nét bút, ảnh, giấy lật nằm trong phần gập cũng ẩn, thứ nằm dưới dời lên theo. Toạ độ lưu không đổi: v.fo giữ các dải bị gập
   {z:[{x0,x1,b:[[y0,y1]]}],crop,all}, Board (ink.js) dùng foAt để vẽ và foInv để đổi chỗ bút chạm về toạ độ thật.
   Bản gửi đi, hình thu nhỏ và khung xem bên trái luôn hiện đủ. */
const FO={busy:false,raf:0,toc:localStorage.getItem('mucluc')==='1',over:false,k:new WeakMap,rows:[]};
const foAreas=t=>t.fields.filter(f=>f.kind==='area').sort((a,b)=>a.x-b.x),foMain=t=>foAreas(t).reduce((m,f)=>!m||f.w*f.h>m.w*m.h?f:m,null);
const foHead=l=>l.p.h&&lineT(l).trim()?l.p.h:0;
const foBox=(p,k)=>{const v=N.views.find(v=>v.id===p.id);return v?.built?[...v.fields.children].find(e=>e.dataset.k===k):null};
function foLines(p,k){ // các dòng của một ô, lấy từ ô đang mở hoặc từ dữ liệu
  const e=foBox(p,k);if(e)return e.lines;let m=FO.k.get(p);if(!m)FO.k.set(p,m={});const t=typeof p.f[k]==='string'?p.f[k]:'',s=p.fs?.[k],c=m[k];if(c&&c.t===t&&c.s===s)return c.l;const l=toLines(t,s);m[k]={t,s,l};return l;
}
// Zone: nét bút thuộc về cột nào. Trả về phần đã bị rút lên phía trên điểm đó, null nếu điểm nằm trong phần gập
const foZone=(z,x)=>z.z.find(c=>x>=c.x0&&x<c.x1)?.b||[];
function foAt(z,x,y){let d=0;for(const [a,b] of foZone(z,x)){if(y>=b)d+=b-a;else if(y>a)return null;else break}return d}
function foInv(z,x,y){let d=0;for(const [a,b] of foZone(z,x)){if(y+d<a)break;d+=b-a}return d}
const foMid=s=>{const [a,b,c,d]=bounds([s]);return [(a+c)/2,(b+d)/2]},foOff=(z,s)=>foAt(z,...foMid(s));
function foFix(z,s,g){ // nét vừa viết trên trang đang gập: đưa về toạ độ thật theo chỗ nhìn thấy, để nét không rơi vào phần gập
  const [x,y]=foMid(s),d=foInv(z,x,y-g)-g;return d?map(s,1,0,0,0,d):s;
}
function foScan(n){ // mỗi trang: h[k][i] là tiêu đề đang gập che dòng i, hoặc null
  let cur=null,name='';return n.pages.map(p=>{
    const t=template(p.tpl),M=foMain(t),ti=typeof p.f.title==='string'?p.f.title.trim():'',r={p,t,h:{},ls:{},all:false};if(!M||ti&&ti!==name)cur=null;name=ti||name;const from=cur;
    for(const f of foAreas(t)){let c=f===M?cur:null;const ls=r.ls[f.k]=foLines(p,f.k);
      r.h[f.k]=ls.map((l,i)=>{const lv=foHead(l);if(c&&lv&&lv<=c.lv)c=null;if(c){if(lineT(l).trim())c.n++;return c}if(lv&&l.p.g)c={lv,p,k:f.k,i,n:0,pg:0};else return null;r.own=[...(r.own||[]),c];return null});
      if(f===M)cur=c}
    if(from&&r.h[M.k].every(c=>c===from)){r.all=true;r.by=from;from.pg++}return r});
}
const foHas=n=>n.pages.some(p=>p.fs&&Object.values(p.fs).some(s=>s?.p&&Object.values(s.p).some(q=>q?.g)))||N.views.some(v=>v.fo||v.built&&[...v.fields.children].some(e=>e._l?.some(l=>l.p.g)));
function foLater(){if(!FO.raf)FO.raf=requestAnimationFrame(()=>{FO.raf=0;foApply()})}
const foShown=e=>{if(FO.busy||!N.note||!e.isConnected||e.cell||!$('#sheets').contains(e))return;if(foHas(N.note))foApply();else foLater()}; // gọi sau mỗi lần ô chữ vẽ lại
function foApply(){
  if(FO.busy||!N.note||isMind(N.note)||!$('#scroller').clientWidth||N.shown!==N.note.id)return;FO.busy=true;
  try{const R=foScan(N.note);N.views.forEach((v,i)=>{if(R[i]?.p.id===v.id)foView(v,R[i])})}finally{FO.busy=false}nearViews();foToc();
}
function foView(v,r){
  const any=r.all||Object.values(r.h).some(l=>l.some(Boolean));if(any&&!r.all&&!v.built)buildView(v);let z=null;
  v.sheet.classList.toggle('foall',r.all);let bar=v.sheet.querySelector(':scope>.fobar');if(!r.all)bar?.remove();
  else{z={z:[],crop:0,all:true};if(!bar){bar=document.createElement('button');bar.className='fobar';v.sheet.append(bar);bar.onclick=()=>foOpen(v)}const h=`${icn('right')}<span>Trang ${N.views.indexOf(v)+1} đang gập trong “${esc(cutT(lineT(foLines(r.by.p,r.by.k)[r.by.i]).trim(),50))}”</span>`;if(bar.innerHTML!==h)bar.innerHTML=h}
  if(v.built){
    const F=foAreas(v.t),pr=v.page.getBoundingClientRect(),S=pr.width/v.t.w||1,l=D.ink.get(v.id)?.s||[],btn=[],Z=F.map((f,i)=>({f,x0:i?(F[i-1].x+F[i-1].w+f.x)/2:-1e9,x1:F[i+1]?(f.x+f.w+F[i+1].x)/2:1e9,b:[],free:0}));
    for(const c of Z){const {f}=c,e=[...v.fields.children].find(e=>e.dataset.k===f.k),h=r.h[f.k],kids=[...e.children];
      for(const x of kids)x.removeAttribute('data-fd');e._fo=null;e._fh=0;
      if(!r.all&&h.some(Boolean)){ // đo lúc mở hết, rồi mới ẩn
        const H=kids.map(x=>x.offsetHeight);let y=f.y;const end=f.y+f.h;for(let i=0;i<h.length;i++){const y0=y;if(!h[i]){y+=H[i]||0;continue}while(i<h.length&&h[i]){y+=H[i]||0;e._fh+=H[i]||0;i++}const a=Math.min(end,y0),b=i>=h.length?end:Math.min(end,y);if(b>a)c.b.push([r1(a),r1(b)]);i--}
        h.forEach((q,i)=>{if(q)kids[i]?.setAttribute('data-fd','')});e._fo=h;c.free=c.b.reduce((s,[a,b])=>s+b-a,0);
      }else{let b=e.value.trim()?f.y+usedH(e):0;for(const s of l){const q=bounds([s]);if((q[0]+q[2])/2>=c.x0&&(q[0]+q[2])/2<c.x1)b=Math.max(b,q[3])}c.free=b?Math.max(0,f.y+f.h-b-8):1e9}
      if(!r.all&&v.on)r.ls[f.k].forEach((q,i)=>{if(!foHead(q)||h[i]||!kids[i])return;const g=document.createRange();g.selectNodeContents(kids[i]);const R=[...g.getClientRects()].filter(x=>x.width>0),q1=R.at(-1);if(!q1)return;const o=q.p.g&&r.own.find(w=>w.k===f.k&&w.i===i),x=(q1.right-pr.left)/S,y=(q1.top+q1.bottom)/2;btn.push({k:f.k,i,on:!!q.p.g,x:Math.min(x,f.x+f.w-20),y:(y-pr.top)/S,t:o?[o.n?o.n+' dòng':'',o.pg?o.pg+' trang':''].filter(Boolean).join(', '):'',nm:lineT(q).trim()})});
    }
    if(Z.some(c=>c.b.length)){const low=Math.max(...F.map(f=>f.y+f.h)),c=v.t.fields.some(f=>f.y+f.h>low+5)?0:Math.min(...Z.map(c=>c.free));z={z:Z.map(({x0,x1,b})=>({x0,x1,b})),crop:Math.max(0,Math.floor(Math.min(c,v.t.h-90))),all:false}}
    foBtns(v,btn);
  }
  const was=JSON.stringify(v.fo||null);v.fo=z;if(JSON.stringify(z)!==was){if(WD.cur?.b===v.board)wandShut();v.board.fit()}
}
function foBtns(v,l){ // nút gập ngay sau chữ của tiêu đề
  const key=JSON.stringify(l);if(v.fok===key)return;v.fok=key;v.fob=l;let w=v.page.querySelector(':scope>.fos');if(!w){w=document.createElement('div');w.className='fos';v.page.append(w)}
  const c=w.children;l.forEach((b,j)=>{let e=c[j];if(!e){e=document.createElement('button');e.innerHTML=icn('right')+'<span></span>';w.append(e)}
    e.style.left=r1(b.x)+'px';e.style.top=r1(b.y)+'px';e.setAttribute('aria-expanded',!b.on);const t=(b.on?'Mở phần ':'Gập phần ')+b.nm;e.setAttribute('aria-label',t);e.title=b.on?'Mở ra':'Gập lại';e.lastChild.textContent=b.t;e.dataset.fk=b.k;e.dataset.fi=b.i});
  while(c.length>l.length)c[c.length-1].remove();
}
function foSet(l,g){ // gập hoặc mở: ghi vào dữ liệu và vào ô đang mở, chữ không đổi
  let ch=false;for(const {p,k,i} of l){const s=p.fs?.[k],q=s?.p?.[i];if(!q?.h||!!q.g===!!g)continue;const n={...q};if(g)n.g=1;else delete n.g;p.fs[k]={...s,p:{...s.p,[i]:n}};ch=true;
    const e=foBox(p,k);if(e){e._l=e.lines.map((x,j)=>j===i?{...x,p:n}:x);e.children[i]?.toggleAttribute('data-g',!!g)}}
  if(ch)save('notes',N.note);return ch;
}
function foToggle(p,k,i,g=!foLines(p,k)[i]?.p.g){
  N.board.unsel();srcShut();const e=foBox(p,k),s=e&&e===document.activeElement&&e.sel();foSet([{p,k,i}],g);N.hold=true;foApply();
  if(s&&e._fo?.[lineAt(e.lines,s[1])[0]]){const at=textOf(e.lines.slice(0,i+1)).length;e.setSelectionRange(at);[RT.a,RT.b]=[at,at]}richBar(); // con trỏ không ở lại trong phần vừa gập
}
function foReveal(p,k,i){let any=false;for(let n=0;n<9;n++){const r=foScan(N.note).find(r=>r.p.id===p.id),c=r?.h[k]?.[i];if(!c||!foSet([c],0))break;any=true}if(any)foApply();return any}
function foOpen(v,e){ // mở hết phần gập có trên trang; e: bút đang chạm, giữ nguyên chỗ dưới đầu bút
  if(!v?.fo)return;const S=v.board.S,q=v.page.getBoundingClientRect(),y=e&&(e.clientY-q.top)/S,to=e&&y+foInv(v.fo,(e.clientX-q.left)/S,y);
  for(let n=0;n<9;n++){const r=foScan(N.note).find(r=>r.p.id===v.id),l=new Set([...Object.values(r.h).flat().filter(Boolean),...(r.own||[])]);if(!l.size||!foSet([...l],0))break}foApply();
  if(e)$('#scroller').scrollTop+=v.page.getBoundingClientRect().top+to*S-e.clientY;
}
/* Gõ, xoá quanh phần đang gập: không bao giờ xoá chữ mà người dùng không thấy */
function foHit(e,a,b){if(!e._fo)return false;const i=lineAt(e.lines,a)[0],j=lineAt(e.lines,b)[0];return foHitL(e,i,j)}
function foHitL(e,i,j){const v=viewOf(e),p=v&&dataOf(v);let any=false;for(let n=i;n<=j;n++)if(e._fo?.[n]&&p&&foReveal(p,e.dataset.k,n))any=true;if(any)toast('Đã mở phần đang gập để bạn thấy trước khi xoá.');return any}
function foGuard(e,v,[a,b]){ // true: đã mở ra, thao tác này bỏ qua
  const t=v.inputType,[i,c]=lineAt(e.lines,a),[j,d]=lineAt(e.lines,b),l=e.lines[i];
  if(/^insert(Paragraph|LineBreak)$/.test(t)&&a===b&&l.p.g&&c>0){const w=viewOf(e);if(w){foSet([{p:dataOf(w),k:e.dataset.k,i}],0);foApply()}return false}
  if(!e._fo||a===b&&!/^delete/.test(t))return false;
  if(!foHitL(e,a===b&&/Backward/.test(t)&&!c?i-1:i,a===b&&/Forward/.test(t)&&d>=lineT(e.lines[j]).length?j+1:j))return false;v.preventDefault();return true;
}
function foTyped(e,p){ // sau khi chữ đổi: chỗ vừa đổi và con trỏ phải nhìn thấy được
  const ch=e._chg;e._chg=null;if(e.cell)return;foShown(e);for(const i of [ch,e===document.activeElement?lineAt(e.lines,e.selectionEnd)[0]:null])if(i!=null&&e._fo?.[i])foReveal(p,e.dataset.k,i);
}
function foFind(e,p,k){ // mở từ ô tìm: mở đúng phần có chữ cần tìm
  const q=foldS(N.q||'').split(/\s+/).filter(Boolean),l=foLines(p,k),h=foScan(N.note).find(r=>r.p===p)?.h[k];if(!h?.some(Boolean))return;
  const i=q.length?l.findIndex(x=>{const f=foldS(lineT(x));return q.some(t=>f.includes(t))}):-1;if(i>=0)foReveal(p,k,i);else foOpen(curView());
}

/* ---- Mục lục ---- */
const foHeads=n=>n.pages.flatMap((p,pi)=>{const l=foAreas(template(p.tpl)).flatMap(f=>foLines(p,f.k).map((x,i)=>foHead(x)&&{p,pi,k:f.k,i,lv:x.p.h,t:lineT(x).trim(),g:!!x.p.g}).filter(Boolean));if(l.length||n.pages.length<2)return l;
  const a=foMain(template(p.tpl)),s=(a&&foLines(p,a.k).map(lineT).find(x=>x.trim())||handOf(p)||'').trim().split('\n')[0];return [{p,pi,t:`Trang ${pi+1}`,s:cutT(s,50)||(D.ink.get(p.id)?.s?.length?'viết tay':'trống'),pgo:1}]});
const foWide=()=>$('#editor').clientWidth>=720,foTocOn=()=>foWide()?FO.toc:FO.over;
let foKey='';
function foToc(){
  const ed=$('#editor'),b=$('#ntoc'),x=$('#toc'),on=!!N.note&&!isMind(N.note)&&!ed.hidden&&foTocOn();b.setAttribute('aria-pressed',on);x.hidden=!on;ed.classList.toggle('tocon',on&&foWide());if(!on){foKey='';return}
  const s=$('#scroller');x.style.top=s.offsetTop+'px';x.style.height=s.offsetHeight+'px';x.style.left=s.offsetLeft+ed.clientWidth-x.offsetWidth+'px';
  const l=FO.rows=foHeads(N.note),h=l.filter(r=>!r.pgo),key=JSON.stringify([N.note.id,l.map(r=>[r.pi,r.k,r.i,r.lv,r.t,r.s,r.g])]);
  if(key!==foKey){foKey=key;const top=x.querySelector('.tocl')?.scrollTop||0,min=Math.min(3,...h.map(r=>r.lv));
    x.innerHTML=`<div class="toch"><b>Mục lục</b><button class="ib" data-tx aria-label="Đóng mục lục" title="Đóng">${icn('x')}</button></div>${h.length?`<div class="toca"><button class="btn" data-tg="1"${h.every(r=>r.g)?' disabled':''}>Gập hết</button><button class="btn" data-tg="0"${h.some(r=>r.g)?'':' disabled'}>Mở hết</button></div>`:'<p class="toce">Ghi chú này chưa có tiêu đề. Ở chế độ Gõ, chạm vào một dòng rồi chọn Tiêu đề 1, 2 hoặc 3 ở ô kiểu chữ.</p>'}<div class="tocl">${l.map((r,i)=>r.pgo?`<div class="tocr pgo"><button data-ti="${i}"><span>${r.t}</span><small>${esc(r.s)}</small></button></div>`:`<div class="tocr" style="--d:${r.lv-min}"><button class="tocf" data-tf="${i}" aria-expanded="${!r.g}" aria-label="${r.g?'Mở phần':'Gập phần'} ${esc(r.t)}" title="${r.g?'Mở ra':'Gập lại'}">${icn('right')}</button><button data-ti="${i}"><span>${esc(r.t)}</span></button></div>`).join('')}</div>`;
    x.querySelector('.tocl').scrollTop=top}
  foHere();
}
function foHere(){ // đánh dấu mục đang xem
  const x=$('#toc');if(x.hidden)return;const s=$('#scroller'),at=s.scrollTop+Math.min(140,s.clientHeight*.25);let k=-1;
  FO.rows.forEach((r,i)=>{const v=N.views.find(v=>v.id===r.p.id);if(!v)return;const b=!r.pgo&&v.fob?.find(b=>b.k===r.k&&b.i===r.i),y=b?v.sheet.offsetTop+b.y*v.board.S:r.pgo||!v.built?v.sheet.offsetTop:1e9;if(y<=at&&!v.fo?.all)k=i});
  x.querySelectorAll('.tocr').forEach((e,i)=>{if(i!==k)return e.removeAttribute('aria-current');if(e.hasAttribute('aria-current'))return;e.setAttribute('aria-current','true');const l=e.parentNode;if(e.offsetTop<l.scrollTop||e.offsetTop+e.offsetHeight>l.scrollTop+l.clientHeight)l.scrollTop=e.offsetTop-l.clientHeight/2});
}
function foGo(r){ // nhảy tới một mục; mục nằm trong phần gập thì mở phần đó
  const n=N.note,i=n?.pages.findIndex(p=>p.id===r.p.id);if(!(i>=0))return;N.board.unsel();const p=n.pages[i],v=N.views[i],s=$('#scroller');if(!r.pgo)foReveal(p,r.k,r.i);else if(v.fo?.all)foOpen(v);
  N.hold=true;s.scrollTop=v.sheet.offsetTop-12;setPage(i);nearViews();if(!r.pgo){const e=foBox(p,r.k)?.children[r.i];if(e){s.scrollTop+=e.getBoundingClientRect().top-s.getBoundingClientRect().top-16;nearViews();e.classList.add('flash');setTimeout(()=>e.classList.remove('flash'),2400)}}
  if(!foWide()){FO.over=false;foToc()}else foHere();
}
function foTocSet(on){if(foWide()){FO.toc=on;try{localStorage.setItem('mucluc',on?'1':'0')}catch{}}else FO.over=on;foToc()}
function initFold(){
  const box=$('#sheets'),s=$('#scroller');
  $('#grid2').insertAdjacentHTML('beforebegin',`<button class="ib" id="ntoc" title="Mục lục" aria-label="Mục lục" aria-pressed="false">${icn('list')}</button>`);$('#editor').insertAdjacentHTML('beforeend','<aside id="toc" aria-label="Mục lục của ghi chú" hidden></aside>');
  $('#ntoc').onclick=()=>foTocSet(!foTocOn());
  $('#toc').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('tx' in d)return foTocSet(false);if('tg' in d){N.board.unsel();srcShut();document.activeElement?.blur?.();foSet(FO.rows.filter(r=>!r.pgo),d.tg==='1');foApply();return}
    if('tf' in d){const r=FO.rows[d.tf];foToggle(r.p,r.k,r.i);return $('#toc').querySelector(`[data-tf="${d.tf}"]`)?.focus({preventScroll:true})}if('ti' in d)foGo(FO.rows[d.ti])};
  box.addEventListener('mousedown',e=>{if(e.target.closest('.fos'))e.preventDefault()}); // giữ con trỏ và bàn phím
  box.addEventListener('click',e=>{const b=e.target.closest('.fos button');if(!b)return;const p=dataOf(viewOf(b));foToggle(p,b.dataset.fk,+b.dataset.fi)});
  // Đang viết bằng bút (chỉ nhận bút): chạm ngón tay vào chữ tiêu đề cũng gập, mở được
  let d=null;const at=e=>{const v=viewOf(e.target);if(!v?.built||v.fo?.all)return null;for(const x of v.fields.querySelectorAll('.area .ln.hd:not([data-fd])')){const g=document.createRange();g.selectNodeContents(x);for(const r of g.getClientRects())if(r.width&&e.clientX>=r.left-6&&e.clientX<=r.right+6&&e.clientY>=r.top-6&&e.clientY<=r.bottom+6)return [v,x]}return null};
  box.addEventListener('pointerdown',e=>{d=N.mode==='draw'&&T.penOnly&&!GA.listen&&e.pointerType==='touch'&&e.isPrimary&&!e.target.closest('button,.ob')&&!SR.eat?{x:e.clientX,y:e.clientY,t:e.timeStamp,h:at(e)}:null},true);
  box.addEventListener('pointerup',e=>{const q=d;d=null;if(!q?.h||e.timeStamp-q.t>450||Math.hypot(e.clientX-q.x,e.clientY-q.y)>8)return;const [v,x]=q.h,f=x.parentNode;foToggle(dataOf(v),f.dataset.k,[...f.children].indexOf(x))},true);
  let t=0;s.addEventListener('scroll',()=>{if(!t)t=setTimeout(()=>{t=0;foHere()},90)},{passive:true});
  new ResizeObserver(()=>{if(s.clientWidth)foLater()}).observe(s);document.fonts.addEventListener?.('loadingdone',foLater);
}
