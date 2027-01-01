/* ---- Ghi nhanh: nút nổi ở mọi trang, cất vào hộp chờ rồi phân loại sau ----
   Mỗi mục là một bản ghi trong D.days: {id:'q…', c, cap:{x:chữ, img:[id ảnh trong ink], ink:{w,h,s:[nét]}, to}}. `to`: đã gắn vào một việc, chỉ còn giữ hình cho việc đó. */
const QC={tab:'new',img:[],s:[],w:0,h:220,pad:false,edit:null,c:C.ink};
const caps=()=>live('days').filter(r=>r.cap&&!r.cap.to).sort((a,b)=>b.c-a.c);
const capLine=c=>c.x?.trim().split('\n')[0].trim().slice(0,200)||'';
const capUrl=c=>{const m=(c.x||'').match(/https?:\/\/[^\s<>"']+/i);return m?m[0].replace(/[).,;]+$/,''):''};
const imgData=id=>{const d=D.ink.get(id)?.d;return /^data:image\/(jpeg|png|webp);base64,/.test(d||'')?d:''};
function inkPic(k){ // nét viết tay thành ảnh xem trước, chỉ cắt phần có nét
  const [a,b,c,d]=bounds(k.s),x=Math.max(0,a-10),y=Math.max(0,b-10),w=c-x+10,h=d-y+10,e=document.createElement('canvas');e.width=w*2;e.height=h*2;const g=e.getContext('2d');
  paint(g,k.s.map(s=>({...s,p:s.p.map((v,i)=>i%3===0?v-x:i%3===1?v-y:v)})),2);return {src:e.toDataURL('image/png'),w,h};
}
const capPics=c=>(c.img||[]).map(imgData).filter(Boolean).map(d=>`<img src="${esc(d)}" alt="Ảnh đã ghi">`).join('')+(c.ink?.s?.length?`<img class="hand" src="${inkPic(c.ink).src}" alt="Chữ viết tay">`:'');
/* ---- Bảng viết tay ---- */
let qPen=false,qSt=null;
function qDraw(){const e=$('#qpad'),g=e.getContext('2d'),R=Math.min(3,devicePixelRatio||1);e.style.height=QC.h+'px';QC.w=e.clientWidth||QC.w;e.width=QC.w*R;e.height=QC.h*R;paint(g,qSt?.s?[...QC.s,qSt.s]:QC.s,R)}
function qPad(on){QC.pad=on;$('#qdraw').setAttribute('aria-pressed',on);$('#qhand').hidden=!on;if(on)qDraw()}
function initPad(){
  const e=$('#qpad'),at=v=>{const r=e.getBoundingClientRect();return [r1(v.clientX-r.left),r1(v.clientY-r.top),v.pointerType==='pen'?Math.round((v.pressure||.5)*100)/100:.5]};
  const rub=([x,y])=>{const n=QC.s.length;QC.s=QC.s.filter(s=>{for(let i=0;i<s.p.length;i+=3){const j=i+3<s.p.length?i+3:i;if(segD(x,y,s.p[i],s.p[i+1],s.p[j],s.p[j+1])<12)return false}return true});if(QC.s.length!==n)qDraw()};
  e.addEventListener('pointerdown',v=>{if(v.pointerType==='pen')qPen=true;else if(qPen&&v.pointerType==='touch')return;if(qSt)return;v.preventDefault();try{e.setPointerCapture(v.pointerId)}catch{}const er=!!(v.buttons&34);qSt={id:v.pointerId,er,s:er?null:{c:QC.c,w:2.4,p:at(v)}};if(er)rub(at(v));else qDraw()});
  e.addEventListener('pointermove',v=>{if(!qSt||v.pointerId!==qSt.id)return;if(qSt.er||v.buttons&34){qSt.er=true;qSt.s=null;return rub(at(v))}for(const c of v.getCoalescedEvents?.().length?v.getCoalescedEvents():[v])qSt.s.p.push(...at(c));qDraw()});
  const end=v=>{if(!qSt||v.pointerId!==qSt.id)return;const s=qSt.s;qSt=null;if(s&&v.type!=='pointercancel'){QC.s.push(s);if(bounds([s])[3]>QC.h-36&&QC.h<900)QC.h+=140}qDraw()};e.addEventListener('pointerup',end);e.addEventListener('pointercancel',end);e.addEventListener('contextmenu',v=>v.preventDefault());
  $('#qundo').onclick=()=>{QC.s.pop();qDraw()};$('#qwipe').onclick=()=>{const l=QC.s;if(l.length)sure('hết nét viết','',()=>{QC.s=[];qDraw();toast('Đã xoá nét viết.',()=>{QC.s=l;qDraw()})})};
}
/* ---- Ghi ---- */
const qDraft=()=>{try{localStorage.setItem('ghinhanh',QC.edit?'':$('#qx').value)}catch{}};
const qImgs=()=>{$('#qimgs').innerHTML=QC.img.map((id,i)=>`<span><img src="${esc(imgData(id))}" alt="Ảnh ${i+1}"><button type="button" data-qi="${i}" aria-label="Bỏ ảnh ${i+1}">×</button></span>`).join('')};
function qTab(t){QC.tab=t;$('#qform').hidden=t!=='new';$('#qlist').hidden=t==='new';document.querySelectorAll('#qseg [data-qt]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.qt===t));capCount();if(t!=='new')drawBox();else if(QC.pad)qDraw()}
function openCap(o={}){
  if(o.edit){const c=o.edit.cap;Object.assign(QC,{edit:o.edit,img:[...(c.img||[])],s:structuredClone(c.ink?.s||[]),h:c.ink?.h||220});$('#qx').value=c.x||''}
  else{if(QC.edit)qReset();if(o.x)$('#qx').value=[$('#qx').value.trim(),o.x].filter(Boolean).join('\n')}
  $('#qh').textContent=QC.edit?'Sửa ghi nhanh':'Ghi nhanh';qImgs();if(!$('#qdlg').open){$('#toast').hidden=true;$('#qdlg').showModal()}qTab(o.tab||'new');qPad(!!(o.pen||QC.s.length||QC.pad&&!QC.edit));if(QC.tab==='new'&&!o.pen)$('#qx').focus();
}
function qReset(){Object.assign(QC,{edit:null,img:[],s:[],h:220});$('#qx').value='';qDraft();qImgs()}
function qSave(){
  const x=$('#qx').value.trim();if(!x&&!QC.img.length&&!QC.s.length)return $('#qx').focus();
  const r=QC.edit||{id:'q'+uid(),c:Date.now()},cap={x};if(QC.img.length)cap.img=[...QC.img];if(QC.s.length)cap.ink={w:QC.w,h:QC.h,s:QC.s};const was=QC.edit;
  save('days',{...r,cap});qReset();capChanged();if(was)return qTab('box');$('#qdlg').close();toast('Đã cất vào hộp chờ.',()=>capDel(D.days.get(r.id),1),['Mở hộp chờ',()=>openCap({tab:'box'})]);
}
async function qAddImgs(files){for(const f of files){if(!/^image\//.test(f.type))continue;let r;try{r=await shrinkImage(f)}catch{toast('Không đọc được ảnh này.');continue}const id='img_'+uid();save('ink',{id,note:'ghinhanh',s:[],d:r.d,w:r.w,h:r.h});QC.img.push(id)}qImgs()}
/* ---- Hộp chờ ---- */
function capCount(){const n=caps().length;$('#qbtn').dataset.n=n||'';$('#qn').textContent=n?` (${n})`:'';const e=$('#dinbox');e.hidden=!n;e.innerHTML=n?`<span>Hộp chờ có ${n} mục chưa phân loại</span><b>Mở</b>`:''}
const capChanged=()=>{capCount();if($('#qdlg').open&&QC.tab==='box')drawBox()};
function capDel(r,v){if(!r)return;r=D.days.get(r.id)||r;if(v)r.del=1;else delete r.del;save('days',r);capChanged()}
const wordy=c=>{const l=capLine(c);return !c.img&&!c.ink&&!capUrl(c)&&/^[a-z][a-z' -]*(\s*[:=–-].*)?$/i.test(l)&&l.split(/\s*[:=–]\s*|\s+-\s+/)[0].split(' ').length<=3};
function drawBox(){
  const l=caps();$('#qlist').innerHTML=l.length?`<ul>${l.map(r=>{const c=r.cap,u=capUrl(c),d=new Date(r.c),k=wordy(c)?'word':u?'link':c.img||c.ink?'note':'task',b=(a,t)=>`<button class="btn ${a===k?'pri':''}" data-qa="${a}">${t}</button>`;
    return `<li data-id="${esc(r.id)}"><button class="qbody" data-qa="edit">${c.x?`<span>${esc(c.x)}</span>`:''}${capPics(c)}<small>${rel(iso(d))} ${hm(d.getHours()*60+d.getMinutes())} · chạm để sửa</small></button><div>${u?b('link','Lưu link'):''}${b('task','Việc')}${b('note','Ghi chú')}${b('pin','Bảng ghim')}${c.x?b('word','Từ vựng'):''}${c.x?b('imp','Thành tích'):''}${u?`<a class="btn" href="${esc(u)}" target="_blank" rel="noopener noreferrer">Mở link</a>`:''}<button class="btn del" data-qa="del">Xoá</button></div></li>`}).join('')}</ul>`:'<p class="empty">Hộp chờ đang trống. Ý tưởng nào nảy ra, bạn cứ ghi trước rồi phân loại sau.</p>';
}
function capTask(r){
  const c=r.cap,d=new Date(r.c),x=(c.x||'').trim(),t=capLine(c),pic=c.img||c.ink,k=newTask({t:t||`Ghi nhanh ${dm(iso(d))} ${hm(d.getHours()*60+d.getMinutes())}`,note:x!==t?x:'',...(pic?{cap:r.id}:{})});
  save('tasks',k);if(pic){r.cap={...c,to:'t'};save('days',r)}else capDel(r,1);capChanged();refresh();
  toast(`Đã thêm việc "${k.t}"`,()=>{k.del=1;save('tasks',k);const o=D.days.get(r.id);if(pic){delete o.cap.to;save('days',o);capChanged()}else capDel(o,0);refresh()},['Đặt ngày, giờ',()=>{$('#qdlg').close();editTask(D.tasks.get(k.id))}]);
}
/* Đưa vào cuối ghi chú mà không cần mở ghi chú đó */
function capIntoNote(r,n){
  const c=r.cap,x=(c.x||'').trim(),pic=c.img||c.ink,old=structuredClone(n.pages),last=()=>n.pages.at(-1),add=tpl=>{const p={id:uid(),tpl,f:{}};n.pages.push(p);return p};let undoInk=()=>{};
  if(isMind(n)){const im=c.img||[];for(const id of im){const o=D.ink.get(id);if(o){o.note=n.id;save('ink',o)}}if(x||c.ink||im[0])mindInto(n,x,{...(c.ink?.s.length?{k:{s:c.ink.s}}:{}),...(im[0]?{g:im[0]}:{})});for(const id of im.slice(1))mindInto(n,'',{g:id})}
  else if(!pic){
    const ar=p=>template(p.tpl).fields.filter(f=>f.kind==='area').sort((a,b)=>b.w*b.h-a.w*a.h)[0],fits=(f,v)=>v.split('\n').reduce((s,l)=>s+wrapText(l,f.w-12,areaFit(f).z).length*areaFit(f).n,0)<=Math.floor(f.h/f.rh);
    let p=last(),f=ar(p),v=f&&[(p.f[f.k]||'').trimEnd(),x].filter(Boolean).join('\n');if(!f||D.ink.get(p.id)?.s.length||!fits(f,v)){p=add(f?p.tpl:'linev');f=ar(p);v=x}p.f[f.k]=v;
  }else{
    const W=1000,items=[];let p=last(),had=D.ink.get(p.id),l=p.tpl==='blank'?had?.s||[]:null,y=l?.length?bounds(l)[3]+30:60;const H=template('blank').h,B=template('blank').w;
    const blocks=[...(x?[{h:wrapText(x.replace(/\n/g,' '),B-120,22).length*32+x.split('\n').length*32,mk:y=>({k:'t',t:x,c:C.ink,z:22,w:0,p:[60,y,0,60,y,0]}),text:1}]:[]),
      ...(c.img||[]).filter(imgData).map(id=>{const o=D.ink.get(id),k=Math.min((B-120)/(o.w||W),(H-160)/(o.h||W),1.2),w=(o.w||W)*k,h=(o.h||W)*k;return {h,mk:y=>({k:'i',src:id,w:0,p:[60,r1(y),0,r1(60+w),r1(y+h),0]})}}),
      ...(c.ink?.s.length?[(()=>{const [a,b,q,d]=bounds(c.ink.s),k=Math.min(1.6,(B-120)/Math.max(1,q-a),(H-160)/Math.max(1,d-b));return {h:(d-b)*k,mk:y=>c.ink.s.map(s=>({...s,w:r1(s.w*k),p:s.p.map((v,i)=>i%3===0?r1(60+(v-a)*k):i%3===1?r1(y+(v-b)*k):v)}))}})()]:[])];
    const put=new Map;for(const b of blocks){if(!l||y+b.h>H-40){p=add('blank');l=[];y=60}const o=[b.mk(y)].flat();if(b.text){const s=o[0];s.p[3]=B-60;s.p[4]=r1(y+b.h)}l=[...l,...o];put.set(p.id,l);y+=b.h+30}
    const before=[...put.keys()].map(id=>[id,structuredClone(D.ink.get(id))]);for(const [id,s] of put){const o={...(D.ink.get(id)||{id}),note:n.id,s};delete o.del;save('ink',o)}for(const id of c.img||[]){const o=D.ink.get(id);if(o){o.note=n.id;save('ink',o)}}
    undoInk=()=>{for(const [id,o] of before)save('ink',o?{...o,u:D.ink.get(id).u}:{id,note:n.id,s:[],u:D.ink.get(id).u,del:1})};
  }
  const show=()=>{if(N.note?.id===n.id){HIST.clear();N.shown=null;N.page=Math.min(N.page,n.pages.length-1);if(!$('#notepage').hidden)renderPage()}if(!$('#notepage').hidden)renderSide()};
  save('notes',n);capDel(r,1);show();return ()=>{n.pages=old;save('notes',n);undoInk();capDel(r,0);show()};
}
const capOpen=(id,p)=>{$('#qdlg').close();show('note');openNote(id,p)};
function capNote(r){ // chọn ghi chú có sẵn hoặc tạo mới
  $('#nplain').hidden=true;$('#nnew').textContent='Tạo ghi chú mới';const g=$('#ndlg'),q=$('#nfind'),l=live('notes').sort((a,b)=>b.u-a.u),go=(n,fresh)=>{const back=capIntoNote(r,n);toast(`Đã đưa vào "${plainName(n)}"`,()=>{back();if(fresh){n.del=1;save('notes',n);renderSide();if(N.note===n){N.note=null;if(!$('#notepage').hidden)renderPage()}}},['Mở',()=>capOpen(n.id,n.pages.length-1)])};
  const draw=()=>{const t=foldS(q.value).trim();$('#nlist').innerHTML=l.filter(n=>!t||foldS(plainName(n)+' '+(D.books.get(n.book)?.n||'')).includes(t)).slice(0,80).map(n=>`<button data-n="${esc(n.id)}"><span><b>${esc(plainName(n))}</b><small>${esc(D.books.get(n.book)?.n||'')} · ${n.pages.length} trang</small></span></button>`).join('')||`<p class="empty">${l.length?'Không tìm thấy ghi chú nào.':'Chưa có ghi chú nào.'}</p>`};
  $('#ntitle').textContent='Đưa vào ghi chú nào?';q.value='';q.hidden=l.length<8;q.oninput=draw;draw();g.onclose=null;
  $('#nlist').onclick=e=>{const id=e.target.closest('[data-n]')?.dataset.n;if(id){g.close();go(D.notes.get(id))}};
  $('#nnew').onclick=()=>{g.close();const b=(D.books.get('book0')&&!D.books.get('book0').del?D.books.get('book0'):books()[0])||(()=>{const k={id:uid(),n:'Ghi nhanh',c:Date.now()};save('books',k);return k})(),n=makeNote(b.id,r.cap.img||r.cap.ink?'blank':'linev',1);n.name=capLine(r.cap).slice(0,60)||`Ghi nhanh ${dm(iso(new Date(r.c)))}`;go(n,true)};
  g.showModal();
}
function capWord(r){ // mỗi dòng một từ: "từ: nghĩa", "từ - nghĩa" hoặc chỉ có từ
  const ws=r.cap.x.split('\n').map(s=>s.replace(/^[\s•*-]+/,'').trim()).filter(Boolean).map(s=>{const m=s.match(/^(.+?)(?:\s*[:=–]\s*|\s+-\s+)(.+)$/);return m&&!/^https?$/i.test(m[1])?[m[1].trim(),m[2].trim()]:[s,'']});
  const isV=n=>n.pages.some(p=>p.tpl==='vocabv'||p.tpl==='vocab');let n=live('notes').filter(isV).sort((a,b)=>b.u-a.u)[0],fresh=false;
  if(!n){let b=D.books.get('book1');if(!b||b.del){b={...(b||{id:'book1',c:2}),n:'Từ vựng'};delete b.del;save('books',b)}n=makeNote('book1','vocabv',1);n.name='Từ vựng ghi nhanh';fresh=true}
  const old=structuredClone(n.pages);let at=0;
  for(const [w,m] of ws){let i=n.pages.findLastIndex(p=>p.tpl==='vocabv'||p.tpl==='vocab'),p=n.pages[i];const f=p=>template(p.tpl).fields.filter(f=>f.kind==='cell'&&f.t==='t'),rows=f(p)[0].rows,inked=D.ink.get(p.id)?.s.length;let k=0;for(const x of f(p))if(p.f[x.k])k=Math.max(k,x.r+1);
    if(k>=rows||inked){p={id:uid(),tpl:p.tpl,f:p.f.title?{title:p.f.title}:{}};n.pages.splice(++i,0,p);k=0}p.f[`t.${k}.w`]=w;if(m)p.f[`t.${k}.m`]=m;at=i}
  const redo=()=>{if(N.note?.id===n.id&&!$('#notepage').hidden){N.shown=null;N.page=Math.min(N.page,n.pages.length-1);renderPage()}if(!$('#notepage').hidden)renderSide()};
  save('notes',n);capDel(r,1);redo();toast(`Đã thêm ${ws.length>1?ws.length+' từ':`"${ws[0][0].slice(0,40)}"`} vào "${plainName(n)}"`,()=>{n.pages=old;if(fresh)n.del=1;save('notes',n);capDel(r,0);if(fresh&&N.note===n)N.note=null;redo()},['Mở',()=>capOpen(n.id,at)]);
}
/* ---- Nút nổi: kéo được, nhớ chỗ theo phần trăm màn hình ---- */
function initCapBtn(){
  const b=$('#qbtn');let pos=null,d=null,moved=0;try{pos=JSON.parse(localStorage.getItem('nutghi'))}catch{}
  const put=()=>{if(!Array.isArray(pos)||!pos.every(Number.isFinite)){b.style.left=b.style.top='';return b.classList.remove('put')}const m=6;b.classList.add('put');b.style.left=Math.max(m,Math.min(innerWidth-b.offsetWidth-m,pos[0]*innerWidth))+'px';b.style.top=Math.max(m,Math.min(innerHeight-b.offsetHeight-m,pos[1]*innerHeight))+'px'};put();addEventListener('resize',put);
  b.addEventListener('pointerdown',e=>{const r=b.getBoundingClientRect();d={x:e.clientX,y:e.clientY,l:r.left,t:r.top,pen:e.pointerType==='pen'};moved=0;try{b.setPointerCapture(e.pointerId)}catch{}});
  b.addEventListener('pointermove',e=>{if(!d)return;const x=e.clientX-d.x,y=e.clientY-d.y;if(!moved&&Math.hypot(x,y)<9)return;moved=1;pos=[(d.l+x)/innerWidth,(d.t+y)/innerHeight];put()});
  const up=()=>{if(d&&moved)try{localStorage.setItem('nutghi',JSON.stringify(pos))}catch{}QC.byPen=d?.pen;d=null};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);
  b.addEventListener('click',()=>{if(moved){moved=0;return}openCap({pen:QC.byPen});QC.byPen=false});
}
/* ---- Nhận từ nút Chia sẻ của Android (chỉ bản web đã cài ra màn hình chính) ----
   sw.js cất gói vào ngăn 'chia-se'. Id của mục và của ảnh lấy từ tên gói, nên app bị tắt giữa chừng rồi lấy lại cũng không thành hai mục. Không lưu được thì giữ gói, lần mở sau thử lại. */
const shareText=f=>['title','text','url'].map(k=>String(f.get(k)||'').trim()).filter((v,i,l)=>v&&!l.some((o,j)=>o.includes(v)&&(o!==v||j<i))).join('\n');
async function shareTake(){
  if(ART||!self.caches||!await caches.has('chia-se'))return;const box=await caches.open('chia-se'),got=[];let bad=0,fail=0;
  for(const k of await box.keys()){
    const id=k.url.split('/').pop(),rid='q'+id;if(!db){fail++;continue}
    if(!D.days.has(rid)){
      let f;try{f=await (await box.match(k)).formData()}catch(e){console.error(e);bad++;await box.delete(k);continue}
      const files=f.getAll('img').filter(v=>v instanceof File&&v.size),cap={x:shareText(f)},img=[];if(files.length)toast('Đang cất ảnh vào hộp chờ…');
      for(const [i,v] of files.entries())try{const r=await shrinkImage(v),n=`img_${id}_${i}`;save('ink',{id:n,note:'ghinhanh',s:[],d:r.d,w:r.w,h:r.h});img.push(n)}catch{bad++}
      if(img.length)cap.img=img;if(!cap.x&&!img.length){if(!files.length)bad++;await box.delete(k);continue}
      save('days',{id:rid,c:parseInt(id,36)||Date.now(),cap});await flush();got.push(rid);
      if(queue.has('days/'+rid)){fail++;continue}
    }
    await box.delete(k);
  }
  if(!got.length&&!bad&&!fail)return;capChanged();
  toast(fail?'Chưa lưu được thứ vừa chia sẻ. App sẽ thử lại ở lần mở sau.':got.length?`Đã cất ${got.length>1?got.length+' mục':'thứ vừa chia sẻ'} vào hộp chờ.${bad?' Có ảnh không đọc được.':''}`:'Không đọc được thứ vừa chia sẻ.',
    got.length&&!fail?()=>got.forEach(i=>capDel(D.days.get(i),1)):null,got.length?['Mở hộp chờ',()=>openCap({tab:'box'})]:null);
}
const shareIn=()=>(navigator.locks?navigator.locks.request('chia-se',shareTake):shareTake()).catch(console.error); // hai cửa sổ cùng mở thì lần lượt
function initCap(){
  initCapBtn();initPad();const g=$('#qdlg');try{$('#qx').value=localStorage.getItem('ghinhanh')||''}catch{}
  $('#qx').oninput=qDraft;$('#qform').onsubmit=e=>{e.preventDefault();qSave()};$('#qdraw').onclick=()=>qPad(!QC.pad);$('#qimg').onclick=()=>$('#qfile').click();$('#qfile').onchange=e=>{const l=[...e.target.files];e.target.value='';qAddImgs(l)};
  $('#qimgs').onclick=e=>{const i=e.target.closest('[data-qi]')?.dataset.qi;if(i!=null){QC.img.splice(+i,1);qImgs()}};
  g.addEventListener('paste',e=>{const l=[...(e.clipboardData?.files||[])].filter(f=>/^image\//.test(f.type));if(l.length&&QC.tab==='new'){e.preventDefault();qAddImgs(l)}});g.addEventListener('close',()=>{if(QC.edit)qReset()});
  $('#qseg').onclick=e=>{const t=e.target.closest('[data-qt]')?.dataset.qt;if(t){if(t==='box'&&QC.edit)qReset();qTab(t)}};$('#qc').onclick=()=>g.close();$('#dinbox').onclick=()=>openCap({tab:'box'});
  $('#qlist').addEventListener('click',e=>{const a=e.target.closest('[data-qa]')?.dataset.qa,r=D.days.get(e.target.closest('[data-id]')?.dataset.id);if(!a||!r?.cap)return;
    if(a==='edit')return openCap({edit:r});if(a==='task')return capTask(r);if(a==='note')return capNote(r);if(a==='pin')return capPin(r);if(a==='word')return capWord(r);if(a==='link')return capLink(r);if(a==='imp'){g.close();return editImp(null,null,r)}if(a==='del')sure('mục này khỏi hộp chờ',(r.cap.t||'').slice(0,120),()=>{capDel(r,1);toast('Đã xoá khỏi hộp chờ.',()=>capDel(r,0))})});
  addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey){if(e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();openCap()}else if(e.key==='Enter'&&g.open&&QC.tab==='new'){e.preventDefault();qSave()}}});
  addEventListener('resize',()=>{if(g.open&&QC.pad)qDraw()});capCount();
  const u=new URLSearchParams(location.search);if(u.has('ghi')){const x=[...new Set(['title','text','url'].map(k=>u.get(k)?.trim()).filter(Boolean))].join('\n');history.replaceState(null,'',location.pathname);return ()=>{openCap({x});shareIn()}} // nút Ghi nhanh khi nhấn giữ biểu tượng app, và máy còn giữ kiểu Chia sẻ cũ
  const no=u.get('chia')==='0';if(u.has('chia'))history.replaceState(null,'',location.pathname);return async()=>{await shareIn();if(no)toast('Máy không còn chỗ để nhận thứ vừa chia sẻ.')}
}
