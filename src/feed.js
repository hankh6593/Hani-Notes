/* ---- Bảng tin: lướt qua đồ của chính mình, xen kẽ mẩu sách đang đọc, từ đang học, đoạn đã tô, ghi chú cũ. Hết phần hôm nay là dừng, muốn nữa thì bấm Xem tiếp ----
   Phần của một ngày chọn một lần rồi giữ nguyên, lưu trong D.days: {id:'feed', fe:{d:ngày, l:[mã thẻ], at:đã lướt tới thẻ thứ mấy, seen:{mã:ngày gặp gần nhất}, bk:{mã:mẩu sách đã đọc hôm nay, để lướt ngược lên vẫn còn}}}.
   Mã thẻ chỉ là chỗ tìm lại, không chép nội dung ghi chú: 'b|sách|thứ tự mẩu', 'v|từ', 'w|sách|từ đã tra', 't|…' (feTk), 'n|ghi chú|trang'.
   Ghi chú có khoá không bao giờ vào đây (live('notes') không trả về). Không AI, không chấm điểm, không đếm ngày hay giờ. */
const FE={max:10,l:[],io:null,see:null,t:0,sig:''},FEN={b:3,v:3,t:2,n:2},FEM={b:5,v:5,t:5,n:5}; // mỗi ngày mấy thẻ mỗi loại; loại nào thiếu thì loại khác bù tới FEM
const FEK={b:['book','Mẩu sách đang đọc'],v:['abc','Từ đang học'],t:['hl','Đoạn đã tô'],n:['note','Ghi chú cũ']};
const feRec=()=>{const r=rec('feed');r.fe||={d:'',l:[],at:0,seen:{}};return r};
const feTk=x=>x.kind==='m'?`t|m|${x.id}|${x.m}`:x.kind==='t'?`t|t|${x.p}|${x.f}|${paHash(x.q)}`:`t|i|${x.ink}|${x.fl?.id||''}${x.side||''}|${x.b.map(Math.round).join()}`;
const feRnd=s=>{let h=5381;for(const c of s)h=(Math.imul(h,33)^c.charCodeAt(0))|0;return ()=>{h=(h+0x6D2B79F5)|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}; // cùng ngày thì máy nào cũng chọn giống nhau
/* ---- Chọn thẻ cho hôm nay ---- */
const feInk=p=>(D.ink.get(p.id)?.s||[]).filter(s=>!s.hl),feHas=p=>pageText(p).trim().length>=20||feInk(p).length>=8;
function fePool(k,fe){ // [{key, u: lần sửa cuối}]
  if(k==='b')return feBook(fe);
  if(k==='v'){const n=Date.now(),on=vocs().filter(r=>vMean(r.vo)&&Object.values(r.vo.pr||{}).some(vOn)).map(r=>{const p=r.vo.pr[''];return {key:'v|'+r.id,pri:!vOn(p)?2:p.due<=n?0:p.iv<21?1:3}});
    return on.length>=FEN.v?on:[...on,...bookWords().filter(({x})=>x.m&&!vHas(x.w)).map(({d,x})=>({key:`w|${d.id}|${x.id}`,pri:2}))]}
  if(k==='t')return tnAll().filter(x=>!x.q||x.q.trim().length>2).map(x=>({key:feTk(x),pri:Date.now()-(x.kind==='m'&&bornOf(x.m)||x.u||0)<1728e5?1:0}));
  return live('notes').flatMap(n=>{const l=n.pages.filter(feHas);return l.length?[{key:`n|${n.id}|`,l,pri:Date.now()-(n.u||n.c)<1728e5?1:0}]:[]}).map(x=>({...x,pg:x.l}));
}
function feMake(fe,more){ // xếp thẻ: gặp lâu nhất (hoặc chưa gặp) lên trước, rồi trộn theo ngày. more: thêm một lượt vào phần hôm nay, không lặp lại thẻ đã có
  const T=today(),have=more?fe.l:[],rnd=feRnd(T+have.length),got={},dup=x=>have.some(h=>x.pg?h.startsWith(x.key):h===x.key);
  for(const k in FEN)got[k]=fePool(k,fe).filter(x=>!dup(x)).map(x=>({...x,s:fe.seen[x.key]||'',r:k==='b'?0:rnd()})).sort((a,b)=>(a.pri||0)-(b.pri||0)||(a.s<b.s?-1:a.s>b.s?1:0)||a.r-b.r);
  const n={};let sum=0;for(const k in FEN)sum+=n[k]=Math.min(FEN[k],got[k].length);
  for(let up=true;up&&sum<FE.max;){up=false;for(const k of ['t','n','v','b'])if(sum<FE.max&&n[k]<Math.min(FEM[k],got[k].length)){n[k]++;sum++;up=true}}
  const l=[];let was='';while(l.length<sum){const k=Object.keys(n).filter(k=>n[k]&&k!==was).sort((a,b)=>n[b]-n[a])[0]||was,x=got[k].shift();n[k]--;was=k;l.push(k==='n'?x.key+x.pg[Math.floor(x.r*x.pg.length)].id:x.key)}
  const seen=Object.fromEntries(Object.entries(fe.seen).sort((a,b)=>a[1]<b[1]?1:-1).slice(0,400));return more?{...fe,l:[...fe.l,...l]}:{d:T,l,at:0,seen};
}
/* ---- Từ mã thẻ tìm lại đúng thứ. Đã xoá hoặc vừa khoá thì trả null, thẻ tự biến mất ---- */
function feGet(key,tints){
  const [k,a,b]=key.split('|');
  if(k==='b'){const d=D.docs.get(a);return d&&!d.del?{k,key,d,j:+b}:null}
  if(k==='v'){const r=D.days.get(a);return r&&!r.del&&r.vo?{k,key,r,vo:r.vo}:null}
  if(k==='w'){const d=D.docs.get(a),x=d&&!d.del&&(d.words||[]).find(x=>x.id===b&&!x.del);return x?{k:'v',key,d,vo:vFromBook(d,x).vo,x}:null}
  if(k==='t'){const x=tints().get(key);return x?{k,key,x}:null}
  const n=D.notes.get(a),i=n&&!n.del&&!n.lk?n.pages.findIndex(p=>p.id===b):-1;return i>=0&&feHas(n.pages[i])?{k:'n',key,n,p:n.pages[i],i}:null;
}
/* ---- Vẽ ---- */
function feBody(c,i){
  if(c.k==='b')return `<div class="feb"><p class="mut">Đang lấy mẩu kế tiếp trong sách…</p></div>`;
  if(c.k==='v'){const v=c.vo,e=(v.ex||[])[0];return `<div class="fev"><p class="few"><b lang="en">${esc(v.w)}</b>${vSay(v.w)}</p>${v.p||v.k?`<small>${esc([v.p,v.k].filter(Boolean).join(' · '))}</small>`:''}${e?`<p class="fee" data-gk lang="en">${vMark(e.e)}</p>`:''}<button class="fem" data-bm aria-expanded="false"><span>Chạm để xem nghĩa</span><span hidden><strong>${esc(vMean(v))}</strong>${e?.v?`<em>${esc(e.v)}</em>`:''}</span></button></div>`}
  if(c.k==='t'){const x=c.x;return `<div class="fet" style="--c:${esc(x.c)}"><i>${esc(x.k<0?'Màu khác':TNK[x.k][0])}</i>${x.q?`<q data-gk${x.kind==='m'?` data-gm="${i}"`:''}>${esc(paCut(x.q,700))}</q>`:x.pdf?`<div data-bx="${i}"><p class="mut">Đang đọc chữ trong sách…</p></div>`:`<div class="tns" data-bs="${i}" inert></div>`}${x.n?`<p class="fen2">${esc(paCut(x.n,300))}</p>`:''}</div>`}
  const t=plainName(c.n),x=pageText(c.p).split('\n').filter(l=>l.trim()&&l.trim()!==t).join('\n');return `<div class="fent"><h2>${esc(t)}</h2>${feInk(c.p).length&&!isMind(c.n)?`<div class="tns" data-bs="${i}" inert></div>`:`<p data-gk>${esc(x.length>600?x.slice(0,600).trimEnd()+'…':x)}</p>`}</div>`;
}
const feFrom=c=>c.k==='b'?c.d.t:c.k==='v'?c.vo.src||c.d?.t||'Sổ từ vựng':c.k==='t'?`${c.x.t}, ${c.x.src==='book'&&D.docs.get(c.x.id)?.type==='epub'?'phần':'trang'} ${c.x.i}`:`${D.books.get(c.n.book)?.n||'Ghi chú'} · ${vdate(c.n.c)}`;
const feOpenName=c=>c.k==='b'?'Mở sách':c.k==='v'?c.r?'Xem bài học':'Mở trong sách':c.k==='t'?'Mở đúng chỗ':'Mở ghi chú';
function renderFeed(){
  const page=$('#feedpage');if(page.hidden)return;gkShut();const r=feRec();
  if(r.fe.d!==today()||!r.fe.l.length){const fe=feMake(r.fe);if(fe.l.length||r.fe.d){r.fe=fe;if(fe.l.length)save('days',r)}}
  let m=null;const tints=()=>m||=new Map(tnAll().map(x=>[feTk(x),x]));FE.l=r.fe.l.map((k,j)=>{const c=feGet(k,tints);return c&&!(c.k==='b'&&j<r.fe.at&&!r.fe.bk?.[k])&&{...c,j0:j}}).filter(Boolean);FE.sig=r.fe.d+r.fe.l.join();
  const n=FE.l.length,w=$('#fewrap');
  if(!n){w.innerHTML=`<section class="fec feend"><svg class="bun" aria-hidden="true"><use href="#i-bunny"/></svg><h1>Bảng tin còn trống</h1><p>Khi bạn đọc sách, tra từ, tô màu hay viết ghi chú, mỗi ngày app chọn ra vài thứ cho bạn lướt lại ở đây.</p></section>`;return}
  w.innerHTML=FE.l.map((c,i)=>`<article class="fec" data-bi="${i}" aria-label="${FEK[c.k][1]}, thẻ ${i+1} trên ${n}"><header>${icn(FEK[c.k][0])}<span><b>${FEK[c.k][1]}</b><small>${esc(feFrom(c))}</small></span><em>${i+1}/${n}</em></header><div class="fey">${feBody(c,i)}</div><footer>${c.k==='b'?`<button class="btn" data-bk="${i}" disabled>Xem tiếp</button>`:''}<button class="btn" data-bo="${i}">${feOpenName(c)}</button><button class="ib fex" data-bn="${i}" title="Thẻ tiếp" aria-label="Thẻ tiếp">${icn('left')}</button></footer></article>`).join('')
    +`<section class="fec feend" data-bi="${n}"><svg class="bun" aria-hidden="true"><use href="#i-bunny"/></svg><h1>Hết phần hôm nay rồi</h1><p id="ferest">Mai có phần mới. Bạn nghỉ ở đây, hoặc còn thích thì xem thêm một lượt nữa.</p><button class="btn" id="femore">Xem tiếp</button></section>`;
  FE.on=null;FE.l.forEach((c,i)=>{if(c.k==='b'&&r.fe.bk?.[c.key])feShow(c,i,r.fe.bk[c.key])});for(const e of w.querySelectorAll('[data-gm]')){const x=FE.l[+e.dataset.gm].x;gkAdd(gkAt(e,[[0,x.i,x.at,x.at==null?null:x.at+x.q.length]]),{id:x.id,mark:x.m,after:m=>{const b=e.closest('.fet');if(m.id===x.m&&TNK[m.c]){b.style.setProperty('--c',HLC[m.c]);b.firstElementChild.textContent=TNK[m.c][0]}}})}gkSoon();feWatch();const at=FE.l.findIndex(c=>c.j0>=r.fe.at),go=at<0?n:at;page.scrollTop=0;if(go)feTo(go,true);feNext(go);
}
function feTo(i,now){const e=document.querySelector(`#fewrap [data-bi="${i}"]`),p=$('#feedpage');if(!e)return;const y=e.offsetTop-Math.max(12,(p.clientHeight-e.offsetHeight)/2);p.scrollTo({top:y,behavior:now||matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})}
function fePass(i){ // thẻ i đang ở giữa màn hình: các thẻ trước nó coi như đã lướt qua
  const r=feRec(),fe=r.fe;if(fe.d!==today())return;const j=i<FE.l.length?FE.l[i].j0:fe.l.length,T=fe.d;let ch=0;const was=FE.on;if(was?.i!==i)FE.on={i,t:Date.now()};if(was&&i>was.i&&Date.now()-was.t>2500&&FE.l[was.i]?.k==='b')feRead(FE.l[was.i]);
  if(j>fe.at){for(let q=fe.at;q<j;q++){const k=fe.l[q];if(k[0]!=='b')fe.seen[k[0]==='n'?k.slice(0,k.lastIndexOf('|')+1):k]=T}fe.at=j;ch=1}
  if(ch)save('days',r);feNext(i);
}
function feMore(){ // thêm một lượt nữa vào phần hôm nay
  const r=feRec(),n=r.fe.l.length;if(r.fe.d!==today())return renderFeed();r.fe=feMake(r.fe,1);if(r.fe.l.length===n){$('#ferest').textContent='Bạn đã xem hết những gì có thể đem ra hôm nay rồi. Mai có phần mới nhé.';$('#femore').hidden=true;return}
  r.fe.at=n;save('days',r);renderFeed();$('#feedpage').focus({preventScroll:true});
}
function feFill(e){
  if(e.dataset.bs){const c=FE.l[+e.dataset.bs];e.removeAttribute('data-bs');try{tnShot(e,c.k==='t'?c.x:feCut(c))}catch(err){console.warn('bảng tin',err)}return}
  const x=FE.l[+e.dataset.bx].x;tnBook(x.id,[x],()=>feInkText(e,x));
}
function feCut(c){const b=bounds(feInk(c.p)),W=Math.max(320,b[2]-b[0]);return {id:c.n.id,p:c.p.id,b:[b[0],b[1],b[2],Math.min(b[3],b[1]+W*.9)],mh:Math.max(260,$('#feedpage').clientHeight*.5)}} // phần đầu chỗ có nét viết, đủ to để đọc
function feInkText(e,x){if(!e.isConnected)return;const r=TN.txt.get(tnKey(x))||{};e.innerHTML=r.q?`<q data-gk>${esc(paCut(r.q,700))}</q>`:r.img?`<img src="${r.img}" alt="Phần đã tô ở trang ${x.i}">`:`<p class="mut">Máy này chưa mở được file sách nên chưa lấy được chữ.</p>`}
function feWatch(){
  FE.io?.disconnect();FE.see?.disconnect();const root=$('#feedpage');
  FE.see=new IntersectionObserver(l=>{for(const v of l)if(v.isIntersecting){FE.see.unobserve(v.target);feFill(v.target)}},{root,rootMargin:'900px 0px'});for(const e of root.querySelectorAll('[data-bs],[data-bx]'))FE.see.observe(e);
  FE.io=new IntersectionObserver(l=>{for(const v of l)if(v.isIntersecting)fePass(+v.target.dataset.bi)},{root,rootMargin:'-48% 0px -48% 0px'});for(const e of root.querySelectorAll('[data-bi]'))FE.io.observe(e);
}
function feClear(){FE.io?.disconnect();FE.see?.disconnect();FE.l=[];FE.on=null;$('#fewrap').textContent=''} // rời trang thì bỏ nội dung, để ghi chú vừa khoá không nằm lại
function feChanged(got){ // dữ liệu đổi từ máy khác: chỉ vẽ lại khi phần hôm nay khác đi hoặc có thẻ vừa mất
  if($('#feedpage').hidden)return;const r=feRec();if(FE.sig!==r.fe.d+r.fe.l.join()||got.some(([s,id])=>['notes','docs'].includes(s)&&(D[s].get(id)?.del||D[s].get(id)?.lk)))renderFeed();
}
function feOpen(c){
  if(c.k==='t')return tnGo(c.x);if(c.k==='b'){show('note');return openDoc(c.d.id,false,true)}
  if(c.k==='n'){const n=D.notes.get(c.n.id),i=n&&!n.del&&!n.lk?n.pages.findIndex(p=>p.id===c.p.id):-1;if(i<0){toast('Ghi chú này vừa thay đổi.');return renderFeed()}show('note');return openNote(n.id,i)}
  if(c.r){KN.sec='en';KN.tab='voc';Object.assign(VO,{v:'word',id:c.r.id,draft:null,pk:null,err:'',open:new Set});return show('voc')}askOpen({k:'book',id:c.d.id,i:c.x.i,q:c.x.w,at:c.x.at});
}
function initFeed(){
  const p=$('#feedpage');p.innerHTML='<div id="fewrap"></div>';p.tabIndex=-1;
  p.onclick=e=>{const q=s=>e.target.closest(s);let b;if(b=q('[data-vsay]'))return vSpeak(b.dataset.vsay);if(b=q('[data-bm]')){const on=b.getAttribute('aria-expanded')!=='true',[a,z]=b.children;b.setAttribute('aria-expanded',on);a.hidden=on;z.hidden=!on;return}
    if(b=q('[data-bk]'))return feLong(+b.dataset.bk,b);if(q('#femore'))return feMore();if(b=q('[data-bn]'))return feTo(+b.dataset.bn+1);if(b=q('[data-bo]'))feOpen(FE.l[+b.dataset.bo])};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!p.hidden&&feRec().fe.d!==today())renderFeed()}); // qua ngày mới mà trang vẫn mở
}
/* ---- Mẩu sách: cắt và dời chỗ đọc đều nhờ cards.js (btGet, btHtml, btRead). Mẩu luôn lấy từ chỗ đang đọc, nên thẻ sách sau chỉ lấy chữ khi thẻ sách trước đã lướt qua.
   Dừng lại ở thẻ rồi mới lướt tiếp thì tính là đã đọc và dời chỗ đọc; lướt vèo qua thì không, thẻ sách sau hiện lại đúng mẩu đó. ---- */
function feBook(fe){ // cuốn đang đọc gần nhất mà máy này lấy được chữ
  const d=btBooks().find(d=>btOk(d)?btOf(d.id).x.length:!BT.err.has(btKey(d))&&(RD.have&&!outside(d)?RD.have.has(d.id):!BT.miss.has(d.id)));if(!d)return [];const n=fe.l.filter(k=>k.startsWith(`b|${d.id}|`)&&fe.d===today()).length;return Array.from({length:FEM.b},(_,i)=>({key:`b|${d.id}|${n+i}`}));
}
function feShow(c,i,b){const e=document.querySelector(`#fewrap [data-bi="${i}"] .feb`),x=document.querySelector(`#fewrap [data-bk="${i}"]`);if(!e)return;c.b=b;if(b){e.innerHTML=btHtml(b);gkTag(e,b);bhOn(e);gkAdd(e,{id:c.d.id})}else e.innerHTML='<p class="mut">Chưa lấy được mẩu kế tiếp của cuốn này. Bạn bấm Mở sách để đọc tiếp nhé.</p>';x.disabled=false;x.hidden=!b||b.z.i>=b.n&&b.z.f>=1}
async function feNext(i){ // soạn trước thẻ sách gần nhất phía dưới
  const at=FE.l.findIndex((c,k)=>k>=i&&c.k==='b'&&!c.rd),c=FE.l[at];if(!c||c.b!==undefined||c.wait)return;c.wait=1;const b=await btGet(c.d.id);c.wait=0;if(FE.l[at]===c)feShow(c,at,b)}
function feKeep(c,b){const r=feRec();if(r.fe.d!==today())return;(r.fe.bk||={})[c.key]={x:b.x,z:b.z,n:b.n};save('days',r)}
function feRead(c){const b=c.b,d=D.docs.get(c.d.id);if(!b||c.rd)return;c.rd=1;if(!d||d.del||!b.s||btSig(d)!==b.s)return;feKeep(c,b);btRead(d,b)}
async function feLong(i,at){ // Xem tiếp ngay trong thẻ: mẩu này coi như đã đọc, mẩu sau nối vào bên dưới
  const c=FE.l[i],b=c?.b,d=c&&D.docs.get(c.d.id);if(!b||!d||d.del||c.wait)return;c.wait=1;at.disabled=true;const e=at.closest('article').querySelector('.feb');
  if(btSig(d)===b.s)btRead(d,b);const n=await btGet(d.id);c.wait=0;if(FE.l[i]!==c)return;if(!n){at.hidden=true;e.insertAdjacentHTML('beforeend','<p class="mut">Hết chỗ lấy được chữ. Bạn mở sách để xem tiếp nhé.</p>');return}
  const m=document.createElement('div');m.innerHTML=btHtml(n);gkTag(m,n);bhOn(m);e.append(...m.childNodes);gkSoon();c.b={...n,x:[...b.x,...n.x].slice(-40)};c.rd=0;at.disabled=false;at.hidden=n.z.i>=n.n&&n.z.f>=1;
}
