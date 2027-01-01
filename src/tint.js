/* ---- Đoạn tô: mỗi màu tô có một ý nghĩa cố định, và một trang gom mọi đoạn cùng màu từ ghi chú và sách ----
   Không lưu thêm gì, chỉ đọc chỗ đã có: phần tô trong sách ở marks của D.docs (c là số thứ tự trong HLC), nền chữ gõ ở p.fs (h),
   nét dạ quang ở bản ghi ink của trang ghi chú và trang PDF (hl). Thứ tự các màu trùng với HLC.
   Màu ngoài bốn màu này nằm ở nhóm "Màu khác" (k = -1), không tự đổi. Ghi chú có khoá không bao giờ vào đây, kể cả khi đang mở. */
const TNK=[['Ý chính','Điều quan trọng nhất cần nhớ'],['Áp dụng','Ví dụ hay, cách làm muốn thử'],['Chưa hiểu','Cần xem lại hoặc hỏi thêm'],['Từ mới','Từ, khái niệm và định nghĩa']];
const TNR=['#fff0a8','#c9f2dc','#ffd3e0','#cfe5ff']; // cùng bốn màu, bản nhạt dùng làm nền chữ gõ
const TN={k:null,src:'all',l:[],max:60,txt:new Map,busy:new Set,see:null,run:0};
const tnRgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
function tnKind(c){ // mã màu thành số thứ tự; màu tự chọn mà rất gần một trong bốn màu thì tính là màu đó
  c=String(c||'').toLowerCase();for(const l of [HLC,TNR])if(l.includes(c))return l.indexOf(c);if(HSW.includes(c)||RHL.includes(c)||!RHEX.test(c))return -1;
  const v=tnRgb(c);let b=-1,m=40;for(const l of [HLC,TNR])l.forEach((x,i)=>{const d=Math.hypot(...tnRgb(x).map((n,j)=>n-v[j]));if(d<m){m=d;b=i}});return b;
}
const tnName=c=>TNK[tnKind(c)]?.[0]||'';
/* Nút chọn màu có tên, dùng ở thanh bút, thanh tô trong sách và nền chữ gõ. l: bốn màu, on: màu đang dùng, at: thuộc tính của nút */
const tnPick=(l,on,at)=>`<span class="tnp4">${l.map((c,i)=>`<button ${at(c,i)} style="--c:${c}" aria-pressed="${on===c}" title="${TNK[i][0]}: ${TNK[i][1]}"><i></i>${TNK[i][0]}</button>`).join('')}</span>`;
/* ---- Gom ---- */
function tnGroup(l){ // các nét dạ quang liền nhau (một đoạn dài tô nhiều dòng) là một mục. l: [{s: nét gốc, v: nét theo toạ độ trang}]
  const o=[];for(const x of l){const b=bounds([x.v]),g=o.at(-1),q=g?.b,w=x.v.w;
    if(g&&g.c===x.v.c&&b[1]-q[3]<Math.max(20,w)&&q[1]-b[3]<Math.max(20,w)&&b[0]-q[2]<80&&q[0]-b[2]<80){g.s.push(x.s);g.v.push(x.v);g.b=[Math.min(q[0],b[0]),Math.min(q[1],b[1]),Math.max(q[2],b[2]),Math.max(q[3],b[3])]}else o.push({c:x.v.c,s:[x.s],v:[x.v],b})}
  return o;
}
function tnRuns(t,fs){ // các đoạn có nền màu trong một ô chữ gõ: [từ, đến, màu]. Hết dòng này sang dòng kế mà cùng màu thì nối lại
  const o=[];for(const [a,z,s] of fs?.r||[]){if(!s?.h||z>t.length||!t.slice(a,z).trim())continue;const g=o.at(-1);if(g&&g[2]===s.h&&!t.slice(g[1],a).trim())g[1]=z;else o.push([a,z,s.h])}return o;
}
function tnAll(){
  const out=[];
  for(const d of docs()){const base={src:'book',id:d.id,t:d.t,u:d.t2||d.c};
    for(const m of d.marks||[])if(!m.del&&m.q&&m.c>=0)out.push({...base,kind:'m',k:m.c<4?m.c:-1,c:HLC[m.c]||HLC[0],m:m.id,i:m.i,y:m.at||0,at:m.at,q:m.q,n:m.n})}
  const pdf=new Map(docs().filter(d=>d.type==='pdf').map(d=>[d.id,d]));
  for(const r of D.ink.values()){const d=!r.del&&pdf.get(r.note),i=d&&r.id.startsWith(d.id+'_')?+r.id.slice(d.id.length+1):0;if(!i)continue;
    for(const g of tnGroup((r.s||[]).filter(s=>s.hl).map(s=>({s,v:s}))))out.push({src:'book',id:d.id,t:d.t,u:d.t2||d.c,kind:'i',k:tnKind(g.c),...g,ink:r.id,i,y:g.b[1],pdf:1})}
  for(const n of live('notes')){const base={src:'note',id:n.id,t:plainName(n),u:n.u,sub:D.books.get(n.book)?.n||''};
    n.pages.forEach((p,i)=>{
      for(const k in p.fs||{}){const t=p.f[k];if(typeof t!=='string')continue;const f=isMind(n)?null:template(p.tpl).fields.find(f=>f.k===k);for(const [a,z,c] of tnRuns(t,p.fs[k]))out.push({...base,kind:'t',k:tnKind(c),c,p:p.id,f:k,i:i+1,a,z,y:(f?.y||0)+t.slice(0,a).split('\n').length*(f?.rh||1),q:t.slice(a,z).trim()})}
      const l=D.ink.get(p.id)?.s||[],put=(g,more)=>out.push({...base,kind:'i',k:tnKind(g.c),...g,ink:p.id,p:p.id,i:i+1,y:g.b[1],...more});
      for(const g of tnGroup(l.flatMap(s=>s.hl?[{s,v:s}]:s.k==='tb'?tnCells(s):[])))put(g);
      for(const s of l)if(s.k==='l')for(const e of ['a','b'])for(const g of tnGroup((s[e]||[]).filter(q=>q.hl).map(q=>({s:q,v:q}))))put(g,{fl:s,side:e,y:s.p[1]+g.b[1]})})}
  return out;
}
const tnCells=t=>t.d.flatMap((q,r)=>q.flatMap((x,c)=>tbInk(x)?x.s.filter(s=>s.hl).map(s=>({s,v:map(s,1,0,0,...tbShift(t,r,c))})):[])); // nét tô trong ô của bảng
/* ---- Đổi màu một đoạn. Trả về hàm đổi lại như cũ ---- */
function tnInk(id,to){ // to: Map(nét, màu)
  const r=D.ink.get(id),back=new Map;if(!r)return back;const has=l=>l?.some(s=>to.has(s)),one=s=>{if(!to.has(s))return s;const q={...s,c:to.get(s)};back.set(q,s.c);return q};
  const l=(r.s||[]).map(s=>s.k==='tb'&&s.d.some(q=>q.some(x=>has(x?.s)))?{...s,d:s.d.map(q=>q.map(x=>has(x?.s)?{...x,s:x.s.map(one)}:x))}:s.k==='l'&&(has(s.a)||has(s.b))?{...s,...(s.a?{a:s.a.map(one)}:{}),...(s.b?{b:s.b.map(one)}:{})}:one(s));
  if(back.size){r.s=l;HIST.delete(id);save('ink',r)}return back;
}
function tnSet(x,k){
  if(x.kind==='m'){const put=c=>{const d=D.docs.get(x.id),m=d?.marks?.find(m=>m.id===x.m);if(!m||m.del)return false;m.c=c;m.u=Math.max(Date.now(),(m.u||0)+1);save('docs',d);if(RD.open===d)paintMarks();return true},was=D.docs.get(x.id)?.marks?.find(m=>m.id===x.m)?.c;return put(k)&&(()=>put(was))}
  if(x.kind==='i'){const back=tnInk(x.ink,new Map(x.s.map(s=>[s,HLC[k]])));return back.size>0&&(()=>tnInk(x.ink,back))}
  const put=(from,to)=>{const n=!isLocked(x.id)&&noteRd(x.id),p=n&&!n.del&&n.pages.find(p=>p.id===x.p),l=p?.fs?.[x.f]?.r;if(!l||p.f[x.f]?.slice(x.a,x.z)!==x.was)return false;let ch=0;for(const r of l)if(r[0]>=x.a&&r[1]<=x.z&&r[2]?.h===from){r[2]={...r[2],h:to};ch=1}if(ch)save('notes',n);return !!ch};
  x.was=noteRd(x.id)?.pages.find(p=>p.id===x.p)?.f[x.f]?.slice(x.a,x.z);return put(x.c,TNR[k])&&(()=>put(TNR[k],x.c));
}
/* ---- Hình của chỗ tô bằng bút: dựng đúng phần trang đó, nên chữ gõ, chữ viết tay, ảnh đều có ---- */
function tnBox(e,x,w,h){ // khung cắt quanh chỗ tô, rộng hơn một chút cho dễ đọc. Trả về {X,Y,W,H,k}
  let [a,b,c,d]=x.b;a=Math.max(0,a-22);b=Math.max(0,b-12);c=Math.min(w,c+22);d=Math.min(h,d+12);const W=Math.min(w,Math.max(c-a,320)),X=Math.min(a,w-W),H=Math.max(1,d-b),k=Math.min(1,(e.clientWidth||300)/W,(x.mh||260)/H);e.style.height=H*k+'px';return {X,Y:b,W,H,k}}
function tnShot(e,x){
  const n=noteRd(x.id),p=n?.pages.find(p=>p.id===x.p);if(!p||isLocked(x.id))return;const t=x.fl?{w:flW(x.fl),h:flH(x.fl)}:template(p.tpl),{X,Y,W,H,k}=tnBox(e,x,t.w,t.h),mk=(c,to)=>{const q=document.createElement('div');q.className=c;to.append(q);return q},cut=mk('tnc',e),pa=mk('npage',cut);
  cut.style.cssText=`width:${W*k}px;height:${H*k}px`;pa.style.cssText=`width:${t.w}px;height:${t.h}px;transform:scale(${k}) translate(${-X}px,${-Y}px)`;
  if(x.fl){const f=flEl(x.fl,null,1);f.querySelector(x.side==='a'?'.fb':'.fa').remove();f.querySelector('.fx')?.remove();f.style.left=f.style.top='0';f.classList.add('tnf1');pa.append(f);return}
  const near=(a,b,c,d)=>a<X+W&&c>X&&b<Y+H&&d>Y,l=D.ink.get(p.id)?.s||[],v={p,t:{...t,fields:t.fields.filter(f=>near(f.x,f.y,f.x+f.w,f.y+f.h))},bg:mk('bg',pa),fields:mk('fields',pa)};buildView(v);for(const f of v.fields.children)f.removeAttribute('contenteditable');
  const see=l.filter(s=>near(...bounds([s]))),under=mk('obs under',pa),c=document.createElement('canvas'),R=Math.min(3,k*(devicePixelRatio||1));c.width=Math.ceil(W*R);c.height=Math.ceil(H*R);c.style.cssText=`left:${X}px;top:${Y}px;width:${W}px;height:${H}px`;
  paint(c.getContext('2d'),see.filter(s=>!isObj(s)).map(s=>map(s,1,0,0,-X,-Y)),R);pa.append(c);const top=mk('obs over',pa);for(const s of see)if(isObj(s))(isPic(s)?under:top).append(s.k==='l'?flEl(s,null,1):objEl(s,{w:t.w,h:t.h}));
}
/* ---- Chỗ tô bằng bút trên PDF: lấy chữ nằm dưới nét. Trang là ảnh chụp thì cắt hình ---- */
const tnKey=x=>x.ink+'|'+x.b.map(Math.round).join();
async function tnBook(id,only,fill=tnFill){ // mở file sách một lần, đọc mọi chỗ tô đang hiện của cuốn đó. only, fill: trang Bảng tin (feed.js) chỉ cần đọc một chỗ rồi tự điền
  if(only){if(TN.txt.has(tnKey(only[0])))return fill(only[0])}else{if(TN.busy.has(id))return;TN.busy.add(id)}const run=TN.run,l=only||TN.l.filter(x=>x.pdf&&x.id===id&&!TN.txt.has(tnKey(x)));let doc=null;
  try{const f=await fileDb('readonly',o=>o.get(id));if(!f)throw Error('nofile');doc=await openPdf(f);const pages=new Map;
    for(const x of l){if(!only&&TN.run!==run)break;let g=pages.get(x.i);if(!g){const p=await doc.getPage(x.i),v=p.getViewport({scale:1});pages.set(x.i,g={p,k:1000/v.width,h:1000*v.height/v.width,tc:await p.getTextContent()})}
      const q=hlText(x.v.flatMap(s=>wordsUnder(s,g.tc,g.h,g.k)));if(q){TN.txt.set(tnKey(x),{q});fill(x);continue}
      const [a,b,c,d]=x.b,X=Math.max(0,a-22),Y=Math.max(0,b-12),W=Math.min(1000,c+22)-X,H=Math.min(g.h,d+12)-Y,R=Math.min(1.5,900/W),o=document.createElement('canvas');o.width=Math.ceil(W*R);o.height=Math.ceil(H*R);
      await g.p.render({canvas:o,viewport:g.p.getViewport({scale:g.k*R,offsetX:-X*R,offsetY:-Y*R})}).promise;const t=document.createElement('canvas');t.width=o.width;t.height=o.height;paint(t.getContext('2d'),x.v.map(s=>map(s,1,0,0,-X,-Y)),R);const u=o.getContext('2d');u.setTransform(1,0,0,1,0,0);u.globalCompositeOperation='multiply';u.drawImage(t,0,0);TN.txt.set(tnKey(x),{img:o.toDataURL('image/jpeg',.8)});fill(x)}
  }catch(e){if(e?.message!=='nofile')console.warn('đoạn tô',e);for(const x of l)if(!TN.txt.has(tnKey(x))){TN.txt.set(tnKey(x),{no:1});fill(x)}}
  finally{doc?.loadingTask.destroy();if(!only)TN.busy.delete(id)}
  if(!only&&TN.run!==run&&!$('#tintpage').hidden)tnWatch();
}
const tnQuote=q=>`<q>${esc(paCut(q,420))}</q>`;
function tnFill(x){ // điền vào chỗ đang chờ
  const i=TN.l.indexOf(x),e=i>=0&&document.querySelector(`#tnlist [data-tx="${i}"]`);if(!e)return;const r=TN.txt.get(tnKey(x));e.removeAttribute('data-tx');e.innerHTML=r.q?tnQuote(r.q):r.img?`<img src="${r.img}" alt="Phần đã tô ở trang ${x.i}">`:`<em>Nét tô ở trang ${x.i}. Máy này chưa mở được file sách nên chưa lấy được chữ.</em>`;
}
function tnWatch(){ // chỉ dựng hình và đọc sách cho mục sắp hiện ra
  TN.see?.disconnect();TN.see=new IntersectionObserver(l=>{for(const v of l){if(!v.isIntersecting)continue;const e=v.target;TN.see.unobserve(e);if(e.dataset.ts){const x=TN.l[+e.dataset.ts];e.removeAttribute('data-ts');try{tnShot(e,x)}catch(err){console.warn('đoạn tô',err)}}else if(e.dataset.tx)tnBook(TN.l[+e.dataset.tx].id)}},{root:$('#tintpage'),rootMargin:'400px 0px'});
  for(const e of document.querySelectorAll('#tnlist [data-ts],#tnlist [data-tx]'))TN.see.observe(e);
}
/* ---- Màn hình ---- */
const tnText=x=>x.q||TN.txt.get(tnKey(x))?.q||'';
function renderTint(){
  const page=$('#tintpage');if(page.hidden)return;TN.run++;const all=tnAll(),n=[0,1,2,3,-1].map(k=>all.filter(x=>x.k===k).length),num=k=>n[k<0?4:k];if(TN.k==null||TN.k<0&&!n[4])TN.k=[0,1,2,3].find(k=>n[k])??(n[4]?-1:0);
  const mine=all.filter(x=>x.k===TN.k),has=s=>mine.some(x=>x.src===s),both=has('note')&&has('book'),src=both?TN.src:'all',l=mine.filter(x=>src==='all'||x.src===src),gs=new Map;
  for(const x of l){const k=x.src+x.id;if(!gs.has(k))gs.set(k,[]);gs.get(k).push(x)}const G=[...gs.values()].sort((a,b)=>b[0].u-a[0].u);for(const g of G)g.sort((a,b)=>a.i-b.i||a.y-b.y);TN.l=G.flat();
  const lock=liveNotes().filter(isLocked).length,cut=TN.l.slice(0,TN.max),tab=k=>`<button data-tk="${k}" aria-pressed="${TN.k===k}" style="--c:${HLC[k]||'#c9c3d6'}"><i></i><b>${k<0?'Màu khác':TNK[k][0]}</b><em>${num(k)}</em><small>${k<0?'Màu chưa có quy định':TNK[k][1]}</small></button>`;
  let at=0,h='';for(const g of G){const s=g.filter(x=>cut.includes(x));if(!s.length)break;const x=g[0];
    h+=`<section><h2>${icn(x.src==='book'?'book':'note')}<span>${esc(x.t)}</span>${x.sub?`<small>${esc(x.sub)}</small>`:''}</h2><ul>${s.map(x=>{const i=at++,r=x.pdf&&TN.txt.get(tnKey(x)),w=x.src==='book'&&D.docs.get(x.id)?.type==='epub'?'Phần':'Trang';
      return `<li style="--c:${esc(x.c)}"><button data-to="${i}">${x.q?tnQuote(x.q):x.pdf?`<div${r?'':` data-tx="${i}"`}>${!r?'<em>Đang đọc chữ trong sách…</em>':r.q?tnQuote(r.q):r.img?`<img src="${r.img}" alt="Phần đã tô ở trang ${x.i}">`:`<em>Nét tô ở trang ${x.i}. Máy này chưa mở được file sách nên chưa lấy được chữ.</em>`}</div>`:`<div class="tns" data-ts="${i}" inert></div>`}${x.n?`<span class="tnn">${esc(paCut(x.n,300))}</span>`:''}<small>${w} ${x.i}${x.fl?', trên giấy lật':''}</small></button><button class="ib" data-tm="${i}" title="Đổi màu, chép" aria-label="Đổi màu hoặc chép đoạn này">${icn('more')}</button></li>`}).join('')}</ul></section>`}
  $('#tnwrap').innerHTML=`<header><h1>Đoạn đã tô</h1>${l.some(x=>!('p' in x)||x.q)&&l.length?`<button class="btn" id="tncopy">${icn('dup')}Chép hết</button>`:''}</header><div id="tntabs">${[0,1,2,3].map(tab).join('')}${n[4]?tab(-1):''}</div>
  ${both?`<div class="seg" id="tnsrc">${[['all','Tất cả'],['note','Ghi chú'],['book','Sách']].map(([v,t])=>`<button data-tf="${v}" aria-pressed="${src===v}">${t}</button>`).join('')}</div>`:''}
  <div id="tnlist">${h||`<div id="tnno"><svg class="bun" aria-hidden="true"><use href="#i-bunny"/></svg><p>${all.length?`Chưa có đoạn nào tô màu "${TNK[TN.k][0]}".`:'Chưa có đoạn nào được tô. Khi đọc sách hoặc viết ghi chú, bạn chọn màu theo tên, đoạn đó sẽ tự về đây.'}</p></div>`}</div>${TN.l.length>cut.length?`<button class="btn" id="tnmore">Xem thêm ${TN.l.length-cut.length} đoạn</button>`:''}
  ${all.length?'<p class="hint">Đoạn nào tô nhầm màu thì bấm nút ba chấm bên cạnh để đổi.</p>':''}${lock?`<p class="hint">${lock} ghi chú có khoá không hiện ở đây.</p>`:''}`;
  tnWatch();
}
function tnClear(){TN.run++;TN.see?.disconnect();TN.l=[];$('#tnwrap').textContent=''} // rời trang thì bỏ nội dung, để ghi chú vừa khoá không còn nằm lại
let tnT=0;const tnChanged=()=>{if($('#tintpage').hidden)return;clearTimeout(tnT);tnT=setTimeout(()=>{if($('#tintpage').hidden)return;const y=$('#tintpage').scrollTop;renderTint();$('#tintpage').scrollTop=y},500)};
const tnRef=x=>`(${x.t}, ${x.src==='book'&&D.docs.get(x.id)?.type==='epub'?'phần':'tr.'} ${x.i})`;
function tnMenu(at,x){
  menu(at,[...TNK.map((v,k)=>[v[0],()=>{const un=tnSet(x,k);if(!un){toast('Đoạn này vừa thay đổi. Bạn thử lại nhé.');return tnDraw()}tnDraw();toast(`Đã chuyển sang "${v[0]}".`,()=>{un();tnDraw()})},k]).filter(v=>v[2]!==x.k).map(([t,f,k])=>[t,f,'tnm tnm'+k]),...(tnText(x)?[['Chép đoạn này',()=>copyText(`"${tnText(x)}"${x.n?'\nGhi chú: '+x.n:''}\n${tnRef(x)}`)]]:[])]);
}
function tnDraw(){const p=$('#tintpage'),y=p.scrollTop;renderTint();p.scrollTop=y}
function tnCopy(){
  const src=document.querySelector('#tnsrc [aria-pressed=true]')?.dataset.tf,l=TN.l.filter(x=>tnText(x)),no=TN.l.length-l.length;if(!l.length)return toast('Các đoạn ở đây là hình viết tay nên chưa chép thành chữ được.');
  const o=[];let was='';for(const x of l){if(was!==x.src+x.id){was=x.src+x.id;o.push(`\n${x.t}`)}o.push(`• ${tnText(x)}${x.n?`\n  Ghi chú: ${x.n}`:''} (${D.docs.get(x.id)?.type==='epub'?'phần':'tr.'} ${x.i})`)}
  copyText(`${TN.k<0?'Màu khác':TNK[TN.k][0]}\n${o.join('\n')}`,`Đã chép ${l.length} đoạn${no?`, bỏ qua ${no} chỗ là hình`:''}.`);
}
/* ---- Mở đúng chỗ ---- */
function tnFlash(box,b){const e=document.createElement('div');e.className='tnf';e.style.cssText=`left:${b[0]-8}px;top:${b[1]-8}px;width:${b[2]-b[0]+16}px;height:${b[3]-b[1]+16}px`;box.append(e);setTimeout(()=>e.remove(),2600)}
function tnAt(y){const s=$('#scroller'),v=curView();N.hold=true;s.scrollTop=Math.max(0,v.sheet.offsetTop+y*v.board.S-s.clientHeight*.35);nearViews()}
async function tnGo(x){
  const gone=()=>{toast('Đoạn này đã bị xoá.');tnDraw()};
  if(x.src==='book'){const d=D.docs.get(x.id);if(!d||d.del)return gone();const q=tnText(x);show('note');if(RD.open!==d)await openDoc(d.id,false,true);if(RD.open!==d||!RD.doc&&!RD.ep)return;
    await goTo(x.i,q?{q,at:x.at}:{});if(x.pdf&&!RD.text&&RD.open===d&&RD.i===x.i){const s=$('#rscroll');s.scrollTop=Math.max(0,RD.sheet.offsetTop+x.b[1]*RD.board.S-s.clientHeight*.35);tnFlash(RD.page,x.b)}return}
  const n=!isLocked(x.id)&&noteRd(x.id),i=n&&!n.del?n.pages.findIndex(p=>p.id===x.p):-1;if(i<0)return gone();show('note');openNote(n.id,i,x.f);if(isMind(n))return;const v=curView();if(!v)return;
  if(x.kind==='t'){const e=v.fields.querySelector(`[data-k="${CSS.escape(x.f)}"]`);if(!e?.spot)return;foReveal(pg(),x.f,pg().f[x.f].slice(0,x.a).split('\n').length-1);e.classList.remove('flash');
    const g=document.createRange();{const [n,o]=e.spot(x.a+1);g.setStart(n,Math.max(0,o-1))}g.setEnd(...e.spot(x.z));const box=()=>{const r=g.getBoundingClientRect(),q=v.page.getBoundingClientRect(),S=v.board.S;return [(r.left-q.left)/S,(r.top-q.top)/S,(r.right-q.left)/S,(r.bottom-q.top)/S]},b=box();if(b[3]>b[1]){tnAt(b[1]);tnFlash(v.page,box())}return}
  foOpen(v);if(x.fl){if(x.side==='b')OPEN.add(x.fl.id);else OPEN.delete(x.fl.id);v.board.draw()}const [dx,dy]=x.fl?x.fl.p:[0,0],b=[x.b[0]+dx,x.b[1]+dy,x.b[2]+dx,x.b[3]+dy];tnAt(b[1]);tnFlash(v.page,b);
}
function initTint(){
  $('#tintpage').innerHTML='<div id="tnwrap"></div>';
  $('#tnwrap').onclick=e=>{const q=s=>e.target.closest(s);let b;
    if(b=q('[data-tk]')){TN.k=+b.dataset.tk;TN.max=60;TN.src='all';renderTint();$('#tintpage').scrollTop=0;document.querySelector(`#tntabs [data-tk="${TN.k}"]`)?.focus({preventScroll:true});return}if(b=q('[data-tf]')){TN.src=b.dataset.tf;TN.max=60;return renderTint()}
    if(q('#tncopy'))return tnCopy();if(q('#tnmore')){TN.max+=60;return tnDraw()}if(b=q('[data-tm]'))return tnMenu(b,TN.l[+b.dataset.tm]);if(b=q('[data-to]'))tnGo(TN.l[+b.dataset.to])};
  let w=0;new ResizeObserver(()=>{const c=$('#tintpage').clientWidth;if(c&&w&&Math.abs(c-w)>40)tnChanged();if(c)w=c}).observe($('#tintpage'));
}
