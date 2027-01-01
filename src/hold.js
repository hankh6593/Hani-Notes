/* ---- Nhấn giữ chữ ở ngoài trang sách: Bảng tin, lướt thẻ, Đọc 1 phút, Mình có 3 phút dùng đúng các nút như khi đọc sách ----
   Khung chữ nào muốn có thì gọi gkAdd(khung, {id: mã sách}) sau khi vẽ, và mỗi khối chữ bên trong mang _gk: [[từ chữ thứ mấy của khối, phần, đầu, cuối trong phần đó], …] (gkTag, gkAt).
   Nhờ vậy phần tô, ghi chú ngắn, từ đã dịch lưu thẳng vào bản ghi sách (marks, words) đúng chỗ như khi tô trong sách. Khung không có _gk (ghi chú, ví dụ của từ) thì chỉ có Dịch, Chép, Phân tích câu. */
const GK={k:null,of:new WeakMap,mode:'',w:null,sn:null,top:0,raf:0},GKH='#feedpage,#dread,#m3dlg,#kds';
function gkTag(box,b){const i=b.z?.i||1;[...box.children].forEach((e,k)=>{const x=b.x[k];if(x)e._gk=x.p||[[0,+(b.s||'').split('|')[0]||i]]});return box} // mẩu cũ chưa có p thì tìm theo chữ
const gkAt=(e,l)=>{e._gk=l;return e};
function gkAdd(e,o={}){e.dataset.gk='';GK.of.set(e,o);gkSoon()}
const gkSoon=()=>{GK.raf||=requestAnimationFrame(()=>{GK.raf=0;gkPaint()})};
function gkMap(root){ // m: chữ của khung, l: các khúc [a,z) trong khung ứng với phần i, chỗ [p,q) của sách
  const m=mapOf(root),l=[];for(const e of root._gk?[root]:root.children){if(!e._gk)continue;const t=m.at.filter(x=>e.contains(x.n));if(!t.length)continue;const a=t[0].a,z=t.at(-1).a+t.at(-1).n.length;e._gk.forEach((g,k)=>{const s=Math.min(z,a+g[0]),n=e._gk[k+1],f=n?Math.min(z,a+n[0]):z;if(f>s)l.push({a:s,z:f,i:g[1],p:g[2],q:g[3]})})}
  const g=[];for(const s of l){const w=g.at(-1);if(w?.i===s.i){w.z=s.z;w.l.push(s)}else g.push({i:s.i,a:s.a,z:s.z,l:[s]})}return {m,g};
}
function gkPos(g,o){const s=g.l.findLast(s=>s.a<=o)||g.l[0];return s.p==null?undefined:Math.round(s.p+Math.max(0,Math.min(1,(o-s.a)/(s.z-s.a)))*(s.q-s.p))}
function gkFind(m,g,q,at,tol){ // đoạn q của sách nằm đâu trong khúc này; đoạn tô dài hơn khung thì lấy phần thấy được
  const ix=[];let s='';for(let i=g.a;i<g.z;i++)if(!/[\s-]/.test(m.t[i])){s+=m.t[i];ix.push(i)}const b=q.replace(/[\s-]+/g,'');if(!b||!s)return null;
  const off=k=>{const p=gkPos(g,ix[k]);return p==null||at==null?0:Math.abs(p-at)};let best=-1;for(let k=s.indexOf(b);k>=0;k=s.indexOf(b,k+1))if(best<0||off(k)<off(best))best=k;
  if(best>=0)return b.length<40&&off(best)>tol?null:[ix[best],ix[best+b.length-1]+1];if(b.length<12)return null;if(b.includes(s))return [g.a,g.z];
  for(let n=Math.min(s.length,b.length)-1;n>7;n--){if(s.endsWith(b.slice(0,n))&&off(s.length-n)<=tol+40)return [ix[s.length-n],g.z];if(s.startsWith(b.slice(-n))&&(at==null||gkPos(g,g.a)==null||Math.abs(at+q.length-gkPos(g,ix[n-1]))<=tol+q.length*.2+40))return [g.a,ix[n-1]+1]}return null;
}
const gkDoc=o=>{const d=o?.id&&D.docs.get(o.id);return d&&!d.del?d:null},gkTol=d=>d.type==='pdf'?300:120;
function gkHits(root,c=gkMap(root)){ // phần tô và từ đã tra đang nằm trong khung này
  const o=GK.of.get(root)||{},d=gkDoc(o),h={c,d,o,marks:[],words:[]};if(!d)return h;
  for(const g of c.g){for(const x of d.marks||[])if(!x.del&&x.q&&x.i===g.i&&x.c!=null){const f=o.mark===x.id?[g.a,g.z]:gkFind(c.m,g,x.q,x.at,gkTol(d));if(f)h.marks.push({x,f})}
    for(const x of d.words||[])if(!x.del&&x.i===g.i&&oneWord(x.w)){const f=gkFind(c.m,g,x.w,x.at,gkTol(d));if(f)h.words.push({x,f})}}return h;
}
function gkPaint(){
  const o={n:[],w:[],l:[],0:[],1:[],2:[],3:[]};
  for(const e of document.querySelectorAll('[data-gk]')){if(!e.offsetParent&&!e.closest('#cards,dialog')||!gkDoc(GK.of.get(e)))continue;const h=gkHits(e),m=h.c.m,put=(k,f)=>{const r=m.range(...f);if(r)o[k]?.push(r)};
    for(const {x,f} of h.marks){if(h.o.mark!==x.id)put(x.c,f);if(x.n)put('n',f)}for(const {f} of h.words)put('w',f);
    if(!RD.nolearn)for(const q of lnFind(m))if(!h.words.some(w=>w.f[0]<q.z&&w.f[1]>q.a))put('l',[q.a,q.z])}
  HLC.forEach((_,k)=>paintHl('gk-h'+k,o[k]));for(const k of 'nwl')paintHl('gk-'+k,o[k]);
}
function gkSave(d,mark){save('docs',d);if(mark)GK.of.get(GK.last)?.after?.(mark);gkPaint();if(RD.open?.id===d.id){paintMarks();if(!$('#rpanel').hidden)panel()}}
/* ---- Chọn chữ ---- */
const gkTop=()=>document.querySelector('dialog[open]')||document.body; // thanh nút nằm trong bảng đang mở, không thì bị bảng che
function gkClear(){if(!GK.k)return;GK.k=null;GK.mode='';$('#gkbar').hidden=true;paintHl('gk-s');document.querySelectorAll('.gkh').forEach(x=>x.remove())}
function gkShut(){gkNoteEnd();gkClear();GK.w=null;$('#gkw').hidden=true} // đổi trang, qua thẻ khác
function gkDrawPick(){const k=GK.k;k.a=Math.min(k.from[0],k.to[0]);k.z=Math.max(k.from[1],k.to[1]);k.g=k.c.m.range(k.a,k.z);paintHl('gk-s',k.g?[k.g]:[])}
function gkPick(root,from,to,c=gkMap(root)){gkClear();GK.w=null;$('#gkw').hidden=true;GK.k={root,c,from,to};GK.last=root;gkDrawPick()}
function gkBegin(root,x,y){const c=gkMap(root),f=offAt(c.m,x,y),w=f<0?null:wordAt(c.m,f);if(!w)return false;gkPick(root,w,w,c);return true}
function gkExtend(x,y){
  const k=GK.k;let s=k.root;while(s&&!(s.scrollHeight>s.clientHeight+4&&/auto|scroll/.test(getComputedStyle(s).overflowY)))s=s.parentElement;if(s&&s!==document.documentElement){const q=s.getBoundingClientRect();if(y>q.bottom-30)s.scrollTop+=12;else if(y<q.top+30)s.scrollTop-=12}
  const f=offAt(k.c.m,x,y),w=f<0?null:wordAt(k.c.m,f)||[f,f];if(w){k.to=w;gkDrawPick()}
}
const gkText=()=>tidy(GK.k.c.m.t.slice(GK.k.a,GK.k.z));
function gkOld(k){return k.h.marks.filter(({f})=>f[0]<k.z&&f[1]>k.a).map(m=>m.x)}
function gkBar(handles){
  const k=GK.k;if(!k?.g)return;const r=[...k.g.getClientRects()].filter(b=>b.width>0);if(!r.length)return gkClear();k.h=gkHits(k.root,k.c);k.old=gkOld(k);k.parts=k.h.d?k.c.g.map(g=>({g,a:Math.max(g.a,k.a),z:Math.min(g.z,k.z)})).filter(p=>p.z>p.a&&k.c.m.t.slice(p.a,p.z).trim()):[];
  const b=$('#gkbar'),long=gkText().split(/\s+/).length>3;b.innerHTML=k.parts.length?barHtml(k.old[0],long):`<button class="pill" data-r="ai">Dịch</button><button class="pill" data-r="copy">Chép</button>${long?barAna:''}`;
  gkTop().append(b);b.hidden=false;b.style.left=b.style.top='0px';const z=b.getBoundingClientRect(),W=innerWidth,H=innerHeight,top=r[0].top,bot=r.at(-1).bottom,y=top>z.height+20?top-z.height-12:Math.min(H-z.height-8,bot+(handles?34:12)),x=Math.max(6,Math.min(W-z.width-6,r[0].left+(r[0].width-z.width)/2));
  b.style.left=x-z.left+'px';b.style.top=Math.max(6,y)-z.top+'px';k.y=k.root.getBoundingClientRect().top;
  document.querySelectorAll('.gkh').forEach(x=>x.remove());if(handles){const q=k.root.getBoundingClientRect();[[r[0].left,r[0].bottom],[r.at(-1).right,r.at(-1).bottom]].forEach(([x,y],i)=>{const h=document.createElement('div');h.className='rh gkh';h.dataset.end=i;h.style.left=x-q.left-22+'px';h.style.top=y-q.top+k.root.scrollTop-6+'px';k.root.append(h)})}
}
function gkMark(c,n){ // tô đoạn đang chọn; đoạn nằm vắt qua hai phần của sách thì thành hai phần tô
  const k=GK.k,d=k.h.d,now=Date.now(),l=k.parts.map(p=>({id:uid(),u:now,q:tidy(k.c.m.t.slice(p.a,p.z)),i:p.g.i,at:gkPos(p.g,p.a),c}));if(n)l[0].n=n;d.marks=[...(d.marks||[]),...l];return l;
}
function gkAct(b){
  const k=GK.k;if(!k)return;const t=gkText(),a=b.dataset.r,d=k.h.d,end=()=>{getSelection().removeAllRanges();gkClear()},src=()=>markSrc(d,{i:k.parts[0].g.i});
  if(a==='ana')return saOpen(t);
  if(a==='hl'){const c=+b.dataset.v;RD.hl=c;saveRD();if(k.old.length)for(const m of k.old){m.c=c;m.u=Date.now()}else gkMark(c);gkSave(d,k.old[0]);return end()}
  if(a==='pin'){const g=k.parts[0];pnFrom([{k:'q',t:t.slice(0,3000),d:d.id,i:g.g.i,at:gkPos(g.g,g.a),s:src().slice(1,-1)}]);return end()}
  if(a==='short')return gkNote();
  if(a==='unhl'){const l=k.old,put=v=>{const r=D.docs.get(d.id),ids=l.map(m=>m.id);for(const m of r.marks||[])if(ids.includes(m.id)){if(v)m.del=1;else delete m.del;m.u=Math.max(Date.now(),(m.u||0)+1)}gkSave(r)},n=l.some(m=>m.n),go=()=>{put(1);end();toast(n?'Đã bỏ tô và xoá ghi chú ngắn của đoạn này.':'Đã bỏ tô.',()=>put(0))};return n?sure('phần tô này','Ghi chú ngắn của đoạn này cũng mất theo.',go):go()}
  if(a==='copy'){copyText(t+(d&&k.parts.length?' '+src():''));return end()}
  if(a==='ai'){if(!k.parts.length){end();return twOpen(t)}const p=k.parts[0],[x,z]=sentence(k.c.m,k.a);GK.w={d:d.id,x:wordPut(d,p.g.i,t.slice(0,1500),tidy(k.c.m.t.slice(x,z)),gkPos(p.g,p.a)).id};gkDraw();gkPaint()}
}
/* ---- Nghĩa của từ vừa dịch: cùng một dòng như ở cuối trang sách ---- */
const gkWordOf=()=>{const d=GK.w&&D.docs.get(GK.w.d),x=d?.words?.find(x=>x.id===GK.w.x&&!x.del);return x?{d,x}:null};
function gkPlace(e){ // nằm ở nửa màn hình không có chữ đang chọn
  gkTop().append(e);e.hidden=false;const r=GK.k?.g?.getBoundingClientRect()||GK.w?.r;e.classList.toggle('up',!!r&&(r.top+r.bottom)/2>innerHeight*.52);
}
function gkDraw(){
  const e=$('#gkw'),w=gkWordOf();if(GK.w?.ln)return;if(!w){e.hidden=true;return}const a=document.activeElement;if(e.contains(a)&&a.tagName==='TEXTAREA')return;
  e.innerHTML=`<ol>${wordLi(w.x,true,true)}</ol>`;gkPlace(e);if(RD.open?.id===w.d.id)renderWords();
}
function gkLearn(h,r){ // chạm từ đang học: nghĩa trong sổ từ
  const t=lnHtml(h);if(!t)return false;gkClear();GK.w={ln:h.r.id,r};const e=$('#gkw');e.innerHTML=`<div class="gkl">${t}</div>`;gkPlace(e);return true;
}
function gkTap(root,x,y){ // chạm nhẹ, không giữ: như trong sách, chỉ mở đoạn đã tô, từ đã tra, từ đang học
  if(GK.k){gkClear();return true}const h=gkHits(root),m=h.c.m,f=offAt(m,x,y),w=f<0?null:wordAt(m,f);if(!w||!h.d)return false;const g=m.range(...w),on=(a,z)=>a<w[1]&&z>w[0];
  if(![...g.getClientRects()].some(b=>x>=b.left-4&&x<=b.right+4&&y>=b.top-4&&y<=b.bottom+4))return false;
  const k=h.words.find(v=>on(...v.f));if(k){GK.w={d:h.d.id,x:k.x.id,r:g.getBoundingClientRect()};gkDraw();return true}
  const l=RD.nolearn?null:lnFind(m).find(q=>on(q.a,q.z));if(l&&gkLearn(l,g.getBoundingClientRect()))return true;
  const o=h.marks.find(v=>on(...v.f));if(!o)return false;gkPick(root,[o.f[0],o.f[0]],[o.f[1],o.f[1]],h.c);gkBar(COARSE);if(o.x.n)gkNote();return true;
}
/* ---- Ghi chú ngắn ---- */
function gkNote(){
  const k=GK.k,m=k.old[0],q=m?.q||gkText();gkNoteEnd();GK.sn={d:k.h.d.id,m:m?.id,l:m?null:()=>gkMark(RD.hl||0,$('#gkt').value.trim().slice(0,5000))};$('#gkq').textContent=`"${q.slice(0,240)}"`;$('#gkt').value=m?.n||'';$('#gkdel').hidden=!m?.n;$('#gkbar').hidden=true;gkTop().append($('#gknote'));$('#gknote').hidden=false;$('#gkt').focus();
}
function gkNoteEnd(){ // gõ tới đâu lưu khi đóng
  const s=GK.sn;if(!s)return;GK.sn=null;$('#gknote').hidden=true;const t=$('#gkt').value.trim().slice(0,5000),d=D.docs.get(s.d);if(!d||d.del)return;let m=s.m&&(d.marks||[]).find(x=>x.id===s.m);if((m?.n||'')===t)return;
  if(m){if(t)m.n=t;else delete m.n;m.u=Math.max(Date.now(),(m.u||0)+1)}else if(GK.k)s.l();else return;gkSave(d,m);toast(t?'Đã lưu ghi chú ngắn.':'Đã xoá ghi chú ngắn.');
}
function initHold(){
  document.body.insertAdjacentHTML('beforeend','<div id="gkbar" role="toolbar" aria-label="Chữ đang chọn" hidden></div><div id="gkw" aria-live="polite" hidden></div><form id="gknote" aria-label="Ghi chú ngắn" hidden><p id="gkq"></p><textarea id="gkt" rows="3" placeholder="Ghi chú ngắn của bạn" aria-label="Ghi chú ngắn"></textarea><div class="ra"><button class="btn pri">Xong</button><button type="button" class="btn" id="gkdel">Xoá ghi chú</button></div></form>');
  const bar=$('#gkbar'),wd=$('#gkw'),nt=$('#gknote'),mine=t=>t.closest?.('#gkbar,#gkw,#gknote,.gkh');
  bar.addEventListener('pointerdown',e=>e.preventDefault());bar.onclick=e=>{const b=e.target.closest('[data-r]');if(b)gkAct(b)};
  nt.onsubmit=e=>{e.preventDefault();gkNoteEnd();gkClear()};$('#gkdel').onclick=()=>sure('ghi chú ngắn này','',()=>{$('#gkt').value='';gkNoteEnd();gkClear()});addEventListener('pagehide',()=>{if(GK.sn){gkNoteEnd();flush()}});
  wd.addEventListener('input',e=>{const w=gkWordOf();if(w){w.x.m=e.target.value;saveWord(w.x,w.d)}});
  wd.onclick=e=>{const s=e.target.closest('[data-vsay]');if(s)return vSpeak(s.dataset.vsay);const l=e.target.closest('[data-ln]')?.dataset.ln;if(l){const id=GK.w.ln;gkShut();if(l==='go'){if(CV.on)cvShut();document.querySelectorAll('dialog[open]').forEach(d=>d.close());KN.sec='en';KN.tab='voc';Object.assign(VO,{v:'word',id,draft:null,pk:null,err:'',open:new Set});show('voc')}return}
    const a=e.target.closest('button[data-w]')?.dataset.w,w=gkWordOf();if(!a||!w)return;if(a==='open'||a==='go'){GK.w=null;wd.hidden=true;return}if(a==='voc'){if(!w.x.m)return toast('Bạn ghi nghĩa của từ trước nhé.');document.activeElement?.blur?.();vTake([w]);return gkDraw()}
    if(a==='re'){translate(w.x,w.d);return gkDraw()}if(a==='ai')return askWord(w.x,w.d);if(a==='del')dropWords(w.d.id,[w.x.id])};
  addEventListener('pointerdown',e=>{const t=e.target;if(mine(t)||t.closest?.('#toast,#dedlg,#sadlg,#pop,#twbox'))return;if(GK.sn){gkNoteEnd();gkClear()}else if(GK.k&&!GK.k.root.contains(t))gkClear();if(!wd.hidden){GK.w=null;wd.hidden=true}},true);
  document.addEventListener('scroll',()=>{const k=GK.k;if(k&&!GK.mode&&Math.abs(k.root.getBoundingClientRect().top-k.y)>4)bar.hidden=true},{capture:true,passive:true});addEventListener('resize',()=>{if(!GK.sn&&GK.k&&!GK.mode)gkBar(!!document.querySelector('.gkh'))});
  addEventListener('keydown',e=>{if(e.key!=='Escape'||!GK.k&&!GK.sn&&wd.hidden||e.target.closest?.('#dedlg,#sadlg,#twbox'))return;e.preventDefault();e.stopImmediatePropagation();gkShut()},true);
  for(const s of document.querySelectorAll(GKH))gkHost(s);
  document.addEventListener('mouseup',e=>{if(GK.touch||mine(e.target))return;setTimeout(()=>{ // chuột: bôi đen như thường rồi hiện các nút
    const g=getSelection();if(g.isCollapsed||!g.rangeCount)return;const n=g.anchorNode,root=(n?.nodeType===1?n:n?.parentElement)?.closest?.('[data-gk]');if(!root||GK.k?.root===root&&!e.target.closest?.('[data-gk]'))return;
    const r=g.getRangeAt(0),c=gkMap(root),m=c.m;let a=m.off(r.startContainer,r.startOffset),z=m.off(r.endContainer,r.endOffset);if(a<0)a=m.at.find(x=>r.comparePoint(x.n,0)>=0)?.a??-1;if(z<0){const x=m.at.findLast(x=>r.comparePoint(x.n,0)===0);z=x?x.a+x.n.length:-1}
    if(a<0||z<=a)return;while(a<z&&/\s/.test(m.t[a]))a++;while(z>a&&/\s/.test(m.t[z-1]))z--;if(z<=a)return;gkPick(root,[a,a],[z,z],c);gkBar(false)},0)});
}
function gkHost(s){
  const cards=s.id==='kds',at=t=>t.closest?.('[data-gk]');let hold=0,p=null,pen=false,held=false;const stop=()=>{clearTimeout(hold);hold=0};
  const start=(root,x,y)=>{if(cards){if(CV.drag?.on||CV.busy)return false}if(!gkBegin(root,x,y))return false;CV.drag=null;GK.mode='hold';try{navigator.vibrate?.(12)}catch{}return true};
  const done=()=>{GK.mode='';gkBar(COARSE||GK.touch)};
  s.addEventListener('pointerdown',e=>{pen=e.pointerType==='pen';GK.touch=e.pointerType!=='mouse'},true);s.addEventListener('contextmenu',e=>{if(GK.touch&&at(e.target))e.preventDefault()});
  s.addEventListener('touchstart',e=>{stop();if(e.touches.length!==1){if(GK.mode)done();p=null;return}const t=e.touches[0],h=e.target.closest('.gkh'),root=at(e.target);p=null;
    if(h&&GK.k){e.preventDefault();const k=GK.k,a=[k.a,k.a],z=[k.z,k.z];[k.from,k.to]=h.dataset.end==='0'?[z,a]:[a,z];GK.mode='handle';$('#gkbar').hidden=true;document.querySelectorAll('.gkh').forEach(x=>x.style.opacity=0);return}
    if(!root||e.target.closest('button,a'))return;p={x:t.clientX,y:t.clientY,root,pen:pen&&!cards};hold=setTimeout(()=>{hold=0;if(p)start(root,p.x,p.y)},380)},{passive:false});
  s.addEventListener('touchmove',e=>{const t=e.touches[0];if(p?.pen&&!GK.mode){e.preventDefault();if(Math.hypot(t.clientX-p.x,t.clientY-p.y)>8){stop();if(!start(p.root,p.x,p.y))p.pen=false}}
    if(GK.mode&&GK.k){if(e.cancelable)e.preventDefault();gkExtend(t.clientX,GK.mode==='handle'?t.clientY-24:t.clientY)}else if(hold&&Math.hypot(t.clientX-p.x,t.clientY-p.y)>(cards?7:10))stop()},{passive:false});
  s.addEventListener('touchend',e=>{stop();p=null;if(GK.mode){e.preventDefault();done()}},{passive:false});s.addEventListener('touchcancel',()=>{stop();p=null;if(GK.mode)done()});
  /* chuột: giữ yên một từ. Ở lướt thẻ chữ không bôi đen được nên giữ rồi kéo để chọn thêm */
  let q=null;s.addEventListener('mousedown',e=>{held=false;stop();const root=at(e.target);if(GK.touch||e.button||!root||e.target.closest('button,a'))return;q={x:e.clientX,y:e.clientY};hold=setTimeout(()=>{hold=0;if(!getSelection().isCollapsed||!start(root,q.x,q.y))return;held=true},380)});
  addEventListener('mousemove',e=>{if(!q)return;if(GK.mode==='hold'&&held)gkExtend(e.clientX,e.clientY);else if(hold&&Math.hypot(e.clientX-q.x,e.clientY-q.y)>5)stop()});
  addEventListener('mouseup',()=>{if(!q)return;q=null;stop();if(held&&GK.mode){getSelection().removeAllRanges();done()}},true);
  if(!cards)s.addEventListener('click',e=>{const root=at(e.target);if(held){held=false;e.stopPropagation();return}if(!root||e.target.closest('button,a'))return;if(!getSelection().isCollapsed){e.stopPropagation();return}if(gkTap(root,e.clientX,e.clientY))e.stopPropagation()},true);
}
