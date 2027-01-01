/* ---- Gập ghi chú theo tiêu đề, và mục lục bên cạnh ----
   Tiêu đề đang gập có kiểu đoạn g:1 trong p.fs (rich.js). Chữ không bị sửa, chỉ không hiện.
   Phần bị gập là mọi dòng tới tiêu đề kế tiếp cùng cấp hoặc lớn hơn, qua cả trang sau nếu trang đó cùng tên ghi chú.
   Nét bút, ảnh, giấy lật nằm trong phần gập cũng ẩn, thứ nằm dưới dời lên theo. Toạ độ lưu không đổi: v.fo giữ các dải bị gập
   {z:[{x0,x1,b:[[y0,y1]]}],crop,all}, Board (ink.js) dùng foAt để vẽ và foInv để đổi chỗ bút chạm về toạ độ thật.
   Bản gửi đi, hình thu nhỏ và khung xem bên trái luôn hiện đủ. */
const FO={busy:false,raf:0,toc:localStorage.getItem('mucluc')==='1',over:false,k:new WeakMap,rows:[],tp:new WeakMap};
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
/* Tiêu đề viết tay: các nét (hoặc ô chữ) có chung h:[mã, cấp] trong bản ghi ink. Đang gập thì mã nằm ở p.hg của trang.
   Trong mã dưới, một tiêu đề là {p,k,i} (gõ) hoặc {p,hid} (viết tay). */
const foHC=new WeakMap;
function foHands(p){
  const l=D.ink.get(p.id)?.s;if(!l?.some(s=>s.h))return [];let r=foHC.get(l);if(r)return r;const m=new Map;
  for(const s of l)if(Array.isArray(s.h)&&typeof s.h[0]==='string'&&[1,2,3].includes(s.h[1])){if(!m.has(s.h[0]))m.set(s.h[0],{hid:s.h[0],lv:s.h[1],l:[]});m.get(s.h[0]).l.push(s)}
  r=[...m.values()];for(const h of r){h.b=bounds(h.l);h.t=h.l.every(s=>s.k==='t')?h.l.map(s=>s.t).join(' ').replace(/\s+/g,' ').trim():''}foHC.set(l,r);return r;
}
const foCx=h=>(h.b[0]+h.b[2])/2;
function foCols(t){ // các cột gập được: vùng ghi nhiều dòng, hoặc cả trang nếu mẫu không có ô nào. Giấy dạng bảng thì không gập
  const F=foAreas(t);if(!F.length)return t.fields.length?[]:[{k:'',f:{k:'',x:0,y:0,w:t.w,h:t.h,rh:40},x0:-1e9,x1:1e9}];
  return F.map((f,i)=>({k:f.k,f,x0:i?(F[i-1].x+F[i-1].w+f.x)/2:-1e9,x1:F[i+1]?(f.x+f.w+F[i+1].x)/2:1e9}));
}
function foTops(p,f,ls){ // [đầu, cuối] của từng dòng gõ khi mở hết
  const c=FO.tp.get(ls);if(c)return c;const e=foBox(p,f.k),k=e?[...e.children]:[],fd=k.filter(x=>x.hasAttribute('data-fd'));fd.forEach(x=>x.removeAttribute('data-fd'));
  let y=f.y,ok=k.length===ls.length;const r=ls.map((l,i)=>{const h=k[i]?.offsetHeight||0;if(!h)ok=false;const a=y;y+=h||f.rh;return [a,y]});fd.forEach(x=>x.setAttribute('data-fd',''));if(ok)FO.tp.set(ls,r);return r;
}
function foItems(p,c,ls){ // dòng gõ và tiêu đề viết tay của một cột, từ trên xuống
  const f=c.f,H=foHands(p).filter(h=>foCx(h)>=c.x0&&foCx(h)<c.x1);if(!H.length)return ls.map((l,i)=>({i}));const T=foTops(p,f,ls),g=y=>f.y+Math.round((y-f.y)/f.rh)*f.rh;
  const hs=H.map(h=>{const m=h.l.map(s=>foMid(s)[1]);let a=g(h.b[1]),b=g(h.b[3]);if(a>Math.min(...m)-1)a-=f.rh;if(b<Math.max(...m)+1)b+=f.rh;for(const [x,y] of T){if(x<a-1&&y>a+1)a=x;if(x<b-1&&y>b+1)b=y}return {...h,y0:a,y1:b}}).sort((a,b)=>a.y0-b.y0);
  const o=[];let q=0;ls.forEach((l,i)=>{while(q<hs.length&&hs[q].y0<=T[i][0]+1)o.push({hd:hs[q++]});const on=hs.slice(0,q).findLast(h=>T[i][0]<h.y1-1);o.push({i,y:T[i],...(on?{on}:{})})});while(q<hs.length)o.push({hd:hs[q++]});return o;
}
function foScan(n){ // mỗi trang: h[k][i] là tiêu đề đang gập che dòng i hoặc null, hh: như vậy với tiêu đề viết tay, bd[k]: dải bị gập của cột có tiêu đề viết tay
  let cur=null,name='';return n.pages.map((p,pi)=>{
    const t=template(p.tpl),C=foCols(t),M=C.reduce((m,c)=>!m||c.f.w*c.f.h>m.f.w*m.f.h?c:m,null),ti=typeof p.f.title==='string'?p.f.title.trim():'',r={p,t,C,h:{},hh:new Map,ls:{},bd:{},rows:[],own:[],cs:new Set,all:false};if(!M||ti&&ti!==name)cur=null;name=ti||name;const from=cur;
    if(foHands(p).length&&Object.keys(p.fs||p.f).length){const v=N.views.find(v=>v.id===p.id);if(v&&!v.built)buildView(v)}
    for(const col of C){const {k,f}=col,ls=r.ls[k]=k?foLines(p,k):[],it=foItems(p,col,ls),hand=it.some(x=>x.hd),h=r.h[k]=ls.map(()=>null),bd=[];let c=col===M?cur:null,at=f.y;if(c)r.cs.add(c);
      const stop=y=>{if(c&&y>at+1){bd.push([r1(at),r1(y)]);if(hand&&D.ink.get(p.id).s.some(s=>{const [X,Y]=foMid(s);return X>=col.x0&&X<col.x1&&Y>at&&Y<y}))c.ink=1}c=null},start=(o,y)=>{r.own.push(c=o);r.cs.add(o);at=Math.max(f.y,y)};
      for(const x of it){
        if(x.hd){const q=x.hd,g=!!p.hg?.[q.hid];r.rows.push({p,pi,hid:q.hid,lv:q.lv,t:q.t,g,hd:q});if(c&&q.lv<=c.lv)stop(q.y0);r.hh.set(q.hid,c);if(c)c.n++;else if(g)start({lv:q.lv,p,hid:q.hid,n:0,pg:0},q.y1);continue}
        const i=x.i,l=ls[i],lv=foHead(l);if(lv)r.rows.push({p,pi,k,i,lv,t:lineT(l).trim(),g:!!l.p.g});
        if(x.on&&!lv){h[i]=r.hh.get(x.on.hid);continue}
        if(c&&lv&&lv<=c.lv)stop(x.y?.[0]);if(c){if(lineT(l).trim())c.n++;h[i]=c}else if(lv&&l.p.g)start({lv,p,k,i,n:0,pg:0},x.y?.[1])}
      const end=c;stop(f.y+f.h);if(hand)r.bd[k]=bd;if(col===M)cur=end}
    for(const q of foHands(p))if(!r.hh.has(q.hid))r.rows.push({p,pi,hid:q.hid,lv:q.lv,t:q.t,hd:q,flat:1});
    if(from&&cur===from&&r.h[M.k].every(c=>c===from)&&!r.own.some(o=>!o.k||o.k===M.k)&&[...r.hh.values()].every(c=>c===from)){r.all=true;r.by=from;from.pg++}return r});
}
const foName=o=>o.hid?foHands(o.p).find(h=>h.hid===o.hid)?.t||'tiêu đề viết tay ở trang '+(N.note.pages.indexOf(o.p)+1):lineT(foLines(o.p,o.k)[o.i]).trim();
const foHas=n=>n.pages.some(p=>p.hg&&foHands(p).some(h=>p.hg[h.hid]))||n.pages.some(p=>p.fs&&Object.values(p.fs).some(s=>s?.p&&Object.values(s.p).some(q=>q?.g)))||N.views.some(v=>v.fo||v.built&&[...v.fields.children].some(e=>e._l?.some(l=>l.p.g)));
function foLater(){if(!FO.raf)FO.raf=requestAnimationFrame(()=>{FO.raf=0;if(N.views.some(v=>v.board.busy())){clearTimeout(FO.wt);FO.wt=setTimeout(foLater,250)}else foApply()})} // đang viết dở thì đợi nhấc bút
const foFonts=()=>{FO.tp=new WeakMap;foLater()}; // chiều cao dòng có thể đã đổi
function foInk(){if(N.note&&!isMind(N.note)&&(!$('#toc').hidden||N.views.some(v=>v.fo||v.fob?.some(b=>b.hid))||N.note.pages.some(p=>foHands(p).length)))foLater()} // nét trên trang vừa đổi
const foShown=e=>{if(FO.busy||!N.note||!e.isConnected||e.cell||!$('#sheets').contains(e))return;if(foHas(N.note))foApply(e===document.activeElement);else foLater()}; // gọi sau mỗi lần ô chữ vẽ lại
function foApply(typing){
  if(FO.busy||!N.note||isMind(N.note)||!$('#scroller').clientWidth||N.shown!==N.note.id)return;FO.busy=true;
  try{const R=foScan(N.note);N.views.forEach((v,i)=>{if(R[i]?.p.id===v.id)foView(v,R[i])})}finally{FO.busy=false}nearViews();if(typing&&!$('#toc').hidden){clearTimeout(FO.tt);FO.tt=setTimeout(foToc,200)}else foToc();
}
function foView(v,r){
  const any=r.all||Object.values(r.h).some(l=>l.some(Boolean))||Object.values(r.bd).some(b=>b.length);if(any&&!r.all&&!v.built)buildView(v);let z=null;
  v.sheet.classList.toggle('foall',r.all);let bar=v.sheet.querySelector(':scope>.fobar');if(!r.all)bar?.remove();
  else{z={z:[],crop:0,all:true};if(!bar){bar=document.createElement('button');bar.className='fobar';v.sheet.append(bar);bar.onclick=()=>foOpen(v)}const h=`${icn('right')}<span>Trang ${N.views.indexOf(v)+1} đang gập trong “${esc(cutT(foName(r.by),50))}”</span>`;if(bar.innerHTML!==h)bar.innerHTML=h}
  if(v.built){
    const F=r.C.map(c=>c.f),pr=v.page.getBoundingClientRect(),S=pr.width/v.t.w||1,l=D.ink.get(v.id)?.s||[],btn=[],Z=r.C.map(c=>({...c,b:[],free:0}));
    for(const c of Z){const {f}=c,e=[...v.fields.children].find(e=>e.dataset.k===f.k),h=r.h[f.k],kids=e?[...e.children]:[],bd=r.bd[f.k];
      for(const x of kids)x.removeAttribute('data-fd');if(e){e._fo=null;e._fh=0}
      if(!r.all&&bd&&(bd.length||h.some(Boolean))){c.b=bd;h.forEach((q,i)=>{if(q&&kids[i])e._fh+=kids[i].offsetHeight});h.forEach((q,i)=>{if(q)kids[i]?.setAttribute('data-fd','')});if(e&&h.some(Boolean))e._fo=h;c.free=bd.reduce((s,[a,b])=>s+b-a,0)}
      else if(!r.all&&h.some(Boolean)){ // đo lúc mở hết, rồi mới ẩn
        const H=kids.map(x=>x.offsetHeight);let y=f.y;const end=f.y+f.h;for(let i=0;i<h.length;i++){const y0=y;if(!h[i]){y+=H[i]||0;continue}while(i<h.length&&h[i]){y+=H[i]||0;e._fh+=H[i]||0;i++}const a=Math.min(end,y0),b=i>=h.length?end:Math.min(end,y);if(b>a)c.b.push([r1(a),r1(b)]);i--}
        h.forEach((q,i)=>{if(q)kids[i]?.setAttribute('data-fd','')});e._fo=h;c.free=c.b.reduce((s,[a,b])=>s+b-a,0);
      }else{let b=e?.value.trim()?f.y+usedH(e):0;for(const s of l){const q=bounds([s]);if((q[0]+q[2])/2>=c.x0&&(q[0]+q[2])/2<c.x1)b=Math.max(b,q[3])}c.free=b?Math.max(0,f.y+f.h-b-8):1e9}
      if(!r.all&&v.on)r.ls[f.k].forEach((q,i)=>{if(!foHead(q)||h[i]||!kids[i])return;const g=document.createRange();g.selectNodeContents(kids[i]);const R=[...g.getClientRects()].filter(x=>x.width>0),q1=R.at(-1);if(!q1)return;const o=q.p.g&&r.own.find(w=>w.k===f.k&&w.i===i),x=(q1.right-pr.left)/S,y=(q1.top+q1.bottom)/2;btn.push({k:f.k,i,on:!!q.p.g,x:Math.min(x,f.x+f.w-20),y:(y-pr.top)/S,t:foCount(o),nm:lineT(q).trim()})});
    }
    if(Z.some(c=>c.b.length)){const low=Math.max(...F.map(f=>f.y+f.h)),c=v.t.fields.some(f=>f.y+f.h>low+5)?0:Math.min(...Z.map(c=>c.free));z={z:Z.map(({x0,x1,b})=>({x0,x1,b})),crop:Math.max(0,Math.floor(Math.min(c,v.t.h-90))),all:false}}
    if(!r.all&&v.on)for(const q of r.rows)if(q.hid&&!q.flat&&!r.hh.get(q.hid)){const [,a,x,b]=q.hd.b,y=(a+b)/2,d=z?foAt(z,foCx(q.hd),y):0;if(d!==null)btn.push({hid:q.hid,on:q.g,x:Math.min(x+8,v.t.w-60),y:y-d,t:foCount(q.g&&r.own.find(o=>o.hid===q.hid)),nm:foName(q)})}
    foBtns(v,btn);
  }
  const was=JSON.stringify(v.fo||null);v.fo=z;if(JSON.stringify(z)!==was){if(WD.cur?.b===v.board)wandShut();v.board.fit()}
}
const foCount=o=>o?[o.n&&!o.ink?o.n+' dòng':'',o.pg?o.pg+' trang':''].filter(Boolean).join(', ')||'⋯':'';
function foBtns(v,l){ // nút gập ngay sau chữ của tiêu đề
  const key=JSON.stringify(l);if(v.fok===key)return;v.fok=key;v.fob=l;let w=v.page.querySelector(':scope>.fos');if(!w){w=document.createElement('div');w.className='fos';v.page.append(w)}
  const c=w.children;l.forEach((b,j)=>{let e=c[j];if(!e){e=document.createElement('button');e.innerHTML=icn('right')+'<span></span>';w.append(e)}
    e.style.left=r1(b.x)+'px';e.style.top=r1(b.y)+'px';e.setAttribute('aria-expanded',!b.on);const t=(b.on?'Mở phần ':'Gập phần ')+b.nm;e.setAttribute('aria-label',t);e.title=b.on?'Mở ra':'Gập lại';e.lastChild.textContent=b.t;e.dataset.fk=b.k??'';e.dataset.fi=b.i??'';e.dataset.fh=b.hid||''});
  while(c.length>l.length)c[c.length-1].remove();
}
function foSet(l,g){ // gập hoặc mở: ghi vào dữ liệu và vào ô đang mở, chữ không đổi
  let ch=false;for(const {p,k,i,hid} of l){if(hid){if(!!p.hg?.[hid]===!!g)continue;const o={...p.hg};if(g)o[hid]=1;else delete o[hid];if(Object.keys(o).length)p.hg=o;else delete p.hg;ch=true;continue}
    const s=p.fs?.[k],q=s?.p?.[i];if(!q?.h||!!q.g===!!g)continue;const n={...q};if(g)n.g=1;else delete n.g;p.fs[k]={...s,p:{...s.p,[i]:n}};ch=true;
    const e=foBox(p,k);if(e){e._l=e.lines.map((x,j)=>j===i?{...x,p:n}:x);e.children[i]?.toggleAttribute('data-g',!!g)}}
  if(ch)save('notes',N.note);return ch;
}
function foToggle(o,g=o.hid?!o.p.hg?.[o.hid]:!foLines(o.p,o.k)[o.i]?.p.g){
  N.board.unsel();srcShut();const e=document.activeElement?.tagName==='RICH-BOX'&&$('#sheets').contains(document.activeElement)?document.activeElement:null,s=e&&!e.cell&&e.sel();foSet([o],g);N.hold=true;foApply();
  if(s&&e._fo){let j=lineAt(e.lines,s[1])[0];if(e._fo[j]){while(j>=0&&e._fo[j])j--;if(j<0)e.blur();else{const at=textOf(e.lines.slice(0,j+1)).length;e.setSelectionRange(at);[RT.a,RT.b]=[at,at]}}}richBar(); // con trỏ không ở lại trong phần vừa gập
}
function foShow(p,of){let any=false;for(let n=0;n<9;n++){const r=foScan(N.note).find(r=>r.p.id===p.id),c=r&&of(r);if(!c||!foSet([c],0))break;any=true}if(any)foApply();return any}
const foReveal=(p,k,i)=>foShow(p,r=>r.h[k]?.[i]);
/* Đặt nét đang khoanh làm tiêu đề cấp lv; bấm lại đúng cấp đó thì thôi làm tiêu đề */
const foMarkable=s=>!isMind(N.note)&&!s.hl&&(s.k==='t'||!isObj(s)),foLv=l=>{const h=l[0]?.h;return h&&l.every(s=>s.h?.[0]===h[0])?h[1]:0};
function foMark(B,lv){
  const x=B.sel;if(!x?.now.every(foMarkable))return;const was=foLv(x.now),id=x.now[0].h?.[0],off=was===lv,all=was&&B.list().filter(s=>s.h?.[0]===id).length===x.now.length,to=all?id:uid();
  x.now=x.now.map(({h,...s})=>off?s:{...s,h:[to,lv]});B.settle();B.draw();toolbar();toast(off?'Đã bỏ tiêu đề, nét chữ vẫn còn.':was?`Đã đổi thành Tiêu đề ${lv}.`:`Đã đặt làm Tiêu đề ${lv}. ${foCols(template((N.note.pages.find(p=>p.id===B.o.id())||pg()).tpl)).length?'Chạm mũi tên bên cạnh để gập phần dưới.':'Xem trong Mục lục.'}`);
}
function foFresh(l){const m={};return l.map(s=>{const q=fresh(s);return s.h?{...q,h:[m[s.h[0]]||=uid(),s.h[1]]}:q})} // bản chép là tiêu đề riêng
function foOpen(v,e){ // mở hết phần gập có trên trang; e: bút đang chạm, giữ nguyên chỗ dưới đầu bút
  if(!v?.fo)return;const S=v.board.S,q=v.page.getBoundingClientRect(),y=e&&(e.clientY-q.top)/S,to=e&&y+foInv(v.fo,(e.clientX-q.left)/S,y);
  for(let n=0;n<9;n++){const r=foScan(N.note).find(r=>r.p.id===v.id),l=r.cs;if(!l.size||!foSet([...l],0))break}foApply();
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
const foHeads=n=>foScan(n).flatMap(({p,rows},pi)=>{if(rows.length||n.pages.length<2)return rows;
  const a=foMain(template(p.tpl)),s=(a&&foLines(p,a.k).map(lineT).find(x=>x.trim())||handOf(p)||'').trim().split('\n')[0];return [{p,pi,t:`Trang ${pi+1}`,s:cutT(s,50)||(D.ink.get(p.id)?.s?.length?'viết tay':'trống'),pgo:1}]});
function foPic(c,h){ // vẽ lại chính nét chữ của tiêu đề trong mục lục
  const [a,b,x,y]=h.b,k=Math.min(1,26/(y-b),186/(x-a)),d=Math.max(2,devicePixelRatio||1),w=(x-a)*k+4,t=(y-b)*k+4;c.width=Math.ceil(w*d);c.height=Math.ceil(t*d);c.style.width=w+'px';c.style.height=t+'px';
  const m=h.l.map(s=>map(s,1,0,0,2/k-a,2/k-b)),g=c.getContext('2d');paint(g,m,k*d);g.setTransform(k*d,0,0,k*d,0,0);g.textBaseline='top';for(const s of m)if(s.k==='t'){g.font=`${s.z}px ${fontOf(s.f)}`;g.fillStyle=s.c;g.fillText(s.t.split('\n')[0],s.p[0],s.p[1])}
}
const foWide=()=>$('#editor').clientWidth>=720,foTocOn=()=>foWide()?FO.toc:FO.over;
let foKey='';
function foToc(){
  const ed=$('#editor'),b=$('#ntoc'),x=$('#toc'),on=!!N.note&&!isMind(N.note)&&!ed.hidden&&foTocOn();b.setAttribute('aria-pressed',on);x.hidden=!on;ed.classList.toggle('tocon',on&&foWide());if(!on){foKey='';return}
  const s=$('#scroller');x.style.top=s.offsetTop+'px';x.style.height=s.offsetHeight+'px';x.style.left=s.offsetLeft+ed.clientWidth-x.offsetWidth+'px';
  const l=FO.rows=foHeads(N.note),h=l.filter(r=>!r.pgo),key=JSON.stringify([N.note.id,l.map(r=>[r.pi,r.k,r.i,r.lv,r.t,r.s,r.g,r.hd&&[r.hid,r.hd.l.length,r.hd.b.map(Math.round),r.hd.l.map(s=>s.c).join()]])]);
  if(key!==foKey){foKey=key;const top=x.querySelector('.tocl')?.scrollTop||0,min=Math.min(3,...h.map(r=>r.lv));
    x.innerHTML=`<div class="toch"><b>Mục lục</b><button class="ib" data-tx aria-label="Đóng mục lục" title="Đóng">${icn('x')}</button></div>${h.length?`<div class="toca"><button class="btn" data-tg="1"${h.every(r=>r.g||r.flat)?' disabled':''}>Gập hết</button><button class="btn" data-tg="0"${h.some(r=>r.g)?'':' disabled'}>Mở hết</button></div>`:'<p class="toce">Ghi chú này chưa có tiêu đề. Ở chế độ Gõ, chạm vào một dòng rồi chọn Tiêu đề 1, 2 hoặc 3 ở ô kiểu chữ. Chữ viết tay thì bấm nút khoanh chọn, khoanh quanh chữ rồi chọn Tiêu đề 1, 2, 3.</p>'}<div class="tocl">${l.map((r,i)=>r.pgo?`<div class="tocr pgo"><button data-ti="${i}"><span>${r.t}</span><small>${esc(r.s)}</small></button></div>`:`<div class="tocr" style="--d:${r.lv-min}">${r.flat?'<i class="tocf"></i>':`<button class="tocf" data-tf="${i}" aria-expanded="${!r.g}" aria-label="${r.g?'Mở phần':'Gập phần'} ${esc(r.t||foName(r))}" title="${r.g?'Mở ra':'Gập lại'}">${icn('right')}</button>`}<button data-ti="${i}"${r.t?'':` aria-label="${esc(foName(r))}"`}>${r.t?`<span>${esc(r.t)}</span>`:`<canvas data-tc="${i}"></canvas>`}</button></div>`).join('')}</div>`;
    for(const c of x.querySelectorAll('[data-tc]'))foPic(c,l[c.dataset.tc].hd);x.querySelector('.tocl').scrollTop=top}
  foHere();
}
function foHere(){ // đánh dấu mục đang xem
  const x=$('#toc');if(x.hidden)return;const s=$('#scroller'),at=s.scrollTop+Math.min(140,s.clientHeight*.25);let k=-1;
  FO.rows.forEach((r,i)=>{const v=N.views.find(v=>v.id===r.p.id);if(!v)return;const b=!r.pgo&&v.fob?.find(b=>r.hid?b.hid===r.hid:b.k===r.k&&b.i===r.i),y=b?v.sheet.offsetTop+b.y*v.board.S:r.pgo||!v.built?v.sheet.offsetTop:r.flat?v.sheet.offsetTop+r.hd.b[1]*v.board.S:1e9;if(y<=at&&!v.fo?.all)k=i});
  x.querySelectorAll('.tocr').forEach((e,i)=>{if(i!==k)return e.removeAttribute('aria-current');if(e.hasAttribute('aria-current'))return;e.setAttribute('aria-current','true');const l=e.parentNode;if(e.offsetTop<l.scrollTop||e.offsetTop+e.offsetHeight>l.scrollTop+l.clientHeight)l.scrollTop=e.offsetTop-l.clientHeight/2});
}
function foGo(r){ // nhảy tới một mục; mục nằm trong phần gập thì mở phần đó
  const n=N.note,i=n?.pages.findIndex(p=>p.id===r.p.id);if(!(i>=0))return;N.board.unsel();const p=n.pages[i],v=N.views[i],s=$('#scroller');if(r.hid)foShow(p,q=>q.hh.get(r.hid));else if(!r.pgo)foReveal(p,r.k,r.i);else if(v.fo?.all)foOpen(v);
  N.hold=true;s.scrollTop=v.sheet.offsetTop-12;setPage(i);nearViews();if(r.hid){const y=r.hd.b[1],d=v.fo&&foAt(v.fo,foCx(r.hd),(y+r.hd.b[3])/2)||0;s.scrollTop+=Math.max(0,(y-d)*v.board.S-16);nearViews()}else if(!r.pgo){const e=foBox(p,r.k)?.children[r.i];if(e){s.scrollTop+=e.getBoundingClientRect().top-s.getBoundingClientRect().top-16;nearViews();e.classList.add('flash');setTimeout(()=>e.classList.remove('flash'),2400)}}
  if(!foWide()){FO.over=false;foToc()}else foHere();
}
function foTocSet(on){if(foWide()){FO.toc=on;try{localStorage.setItem('mucluc',on?'1':'0')}catch{}}else FO.over=on;foToc()}
function initFold(){
  const box=$('#sheets'),s=$('#scroller');
  $('#grid2').insertAdjacentHTML('beforebegin',`<button class="ib" id="ntoc" title="Mục lục" aria-label="Mục lục" aria-pressed="false">${icn('list')}</button>`);$('#editor').insertAdjacentHTML('beforeend','<aside id="toc" aria-label="Mục lục của ghi chú" hidden></aside>');
  $('#ntoc').onclick=()=>foTocSet(!foTocOn());
  $('#toc').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('tx' in d)return foTocSet(false);if('tg' in d){N.board.unsel();srcShut();document.activeElement?.blur?.();foSet(FO.rows.filter(r=>!r.pgo&&!r.flat),d.tg==='1');foApply();return}
    if('tf' in d){const r=FO.rows[d.tf];foToggle(r);return $('#toc').querySelector(`[data-tf="${d.tf}"]`)?.focus({preventScroll:true})}if('ti' in d)foGo(FO.rows[d.ti])};
  box.addEventListener('mousedown',e=>{if(e.target.closest('.fos'))e.preventDefault()}); // giữ con trỏ và bàn phím
  box.addEventListener('click',e=>{const b=e.target.closest('.fos button');if(!b||e.timeStamp-(FO.tap||-1e9)<400)return;const p=dataOf(viewOf(b));foToggle(b.dataset.fh?{p,hid:b.dataset.fh}:{p,k:b.dataset.fk,i:+b.dataset.fi})});
  // Đang viết bằng bút (chỉ nhận bút): chạm ngón tay vào chữ tiêu đề cũng gập, mở được
  let d=null;const at=e=>{const v=viewOf(e.target);if(!v?.built||v.fo?.all)return null;for(const x of v.fields.querySelectorAll('.area .ln.hd:not([data-fd])')){const g=document.createRange();g.selectNodeContents(x);for(const r of g.getClientRects())if(r.width&&e.clientX>=r.left-6&&e.clientX<=r.right+6&&e.clientY>=r.top-6&&e.clientY<=r.bottom+6)return {p:dataOf(v),k:x.parentNode.dataset.k,i:[...x.parentNode.children].indexOf(x)}}
    const q=v.page.getBoundingClientRect(),S=v.board.S,x=(e.clientX-q.left)/S,y=v.board.at(x,(e.clientY-q.top)/S),p=dataOf(v),h=foHands(p).find(h=>x>h.b[0]-8&&x<h.b[2]+8&&y>h.b[1]-8&&y<h.b[3]+8);return h&&v.fob?.some(b=>b.hid===h.hid)?{p,hid:h.hid}:null};
  box.addEventListener('pointerdown',e=>{d=N.mode==='draw'&&T.penOnly&&!GA.listen&&e.pointerType==='touch'&&e.isPrimary&&!e.target.closest('button,.ob')&&!SR.eat?{x:e.clientX,y:e.clientY,t:e.timeStamp,h:at(e)}:null},true);
  box.addEventListener('pointerup',e=>{const q=d;d=null;if(!q?.h||e.timeStamp-q.t>450||Math.hypot(e.clientX-q.x,e.clientY-q.y)>8)return;FO.tap=e.timeStamp;foToggle(q.h)},true);
  let t=0;s.addEventListener('scroll',()=>{if(!t)t=setTimeout(()=>{t=0;foHere()},90)},{passive:true});
  new ResizeObserver(()=>{if(s.clientWidth)foLater()}).observe(s);document.fonts.addEventListener?.('loadingdone',foFonts);
}
