/* ---- Bảng tin: lướt qua đồ của chính mình, xen kẽ mẩu sách đang đọc, từ đang học, đoạn đã tô, ghi chú cũ. Hết phần hôm nay là dừng, muốn nữa thì bấm Xem tiếp ----
   Phần của một ngày chọn một lần rồi giữ nguyên, lưu trong D.days: {id:'feed', fe:{d:ngày, l:[mã thẻ], at:đã lướt tới thẻ thứ mấy, seen:{mã:ngày gặp gần nhất}}}.
   Mã thẻ chỉ là chỗ tìm lại, không chép nội dung: 'b|sách|thứ tự mẩu', 'v|từ', 'w|sách|từ đã tra', 't|…' (btTk), 'n|ghi chú|trang'.
   Ghi chú có khoá không bao giờ vào đây (live('notes') không trả về). Không AI, không chấm điểm, không đếm ngày hay giờ. */
const BT={max:10,l:[],io:null,see:null,t:0,sig:''},BTN={b:3,v:3,t:2,n:2},BTM={b:5,v:5,t:5,n:5}; // mỗi ngày mấy thẻ mỗi loại; loại nào thiếu thì loại khác bù tới BTM
const BTK={b:['book','Mẩu sách đang đọc'],v:['abc','Từ đang học'],t:['hl','Đoạn đã tô'],n:['note','Ghi chú cũ']};
const btRec=()=>{const r=rec('feed');r.fe||={d:'',l:[],at:0,seen:{}};return r};
const btTk=x=>x.kind==='m'?`t|m|${x.id}|${x.m}`:x.kind==='t'?`t|t|${x.p}|${x.f}|${paHash(x.q)}`:`t|i|${x.ink}|${x.fl?.id||''}${x.side||''}|${x.b.map(Math.round).join()}`;
const btRnd=s=>{let h=5381;for(const c of s)h=(Math.imul(h,33)^c.charCodeAt(0))|0;return ()=>{h=(h+0x6D2B79F5)|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}; // cùng ngày thì máy nào cũng chọn giống nhau
/* ---- Chọn thẻ cho hôm nay ---- */
const btInk=p=>(D.ink.get(p.id)?.s||[]).filter(s=>!s.hl),btHas=p=>pageText(p).trim().length>=20||btInk(p).length>=8;
function btPool(k){ // [{key, u: lần sửa cuối}]
  if(k==='b')return btBook();
  if(k==='v'){const n=Date.now(),on=vocs().filter(r=>vMean(r.vo)&&Object.values(r.vo.pr||{}).some(vOn)).map(r=>{const p=r.vo.pr[''];return {key:'v|'+r.id,pri:!vOn(p)?2:p.due<=n?0:p.iv<21?1:3}});
    return on.length>=BTN.v?on:[...on,...bookWords().filter(({x})=>x.m&&!vHas(x.w)).map(({d,x})=>({key:`w|${d.id}|${x.id}`,pri:2}))]}
  if(k==='t')return tnAll().filter(x=>!x.q||x.q.trim().length>2).map(x=>({key:btTk(x),pri:Date.now()-(x.kind==='m'&&bornOf(x.m)||x.u||0)<1728e5?1:0}));
  return live('notes').flatMap(n=>{const l=n.pages.filter(btHas);return l.length?[{key:`n|${n.id}|`,l,pri:Date.now()-(n.u||n.c)<1728e5?1:0}]:[]}).map(x=>({...x,pg:x.l}));
}
function btMake(fe,more){ // xếp thẻ: gặp lâu nhất (hoặc chưa gặp) lên trước, rồi trộn theo ngày. more: thêm một lượt vào phần hôm nay, không lặp lại thẻ đã có
  const T=today(),have=more?fe.l:[],rnd=btRnd(T+have.length),got={},dup=x=>have.some(h=>x.pg?h.startsWith(x.key):h===x.key);
  for(const k in BTN)got[k]=btPool(k).filter(x=>!dup(x)).map(x=>({...x,s:fe.seen[x.key]||'',r:k==='b'?0:rnd()})).sort((a,b)=>(a.pri||0)-(b.pri||0)||(a.s<b.s?-1:a.s>b.s?1:0)||a.r-b.r);
  const n={};let sum=0;for(const k in BTN)sum+=n[k]=Math.min(BTN[k],got[k].length);
  for(let up=true;up&&sum<BT.max;){up=false;for(const k of ['t','n','v','b'])if(sum<BT.max&&n[k]<Math.min(BTM[k],got[k].length)){n[k]++;sum++;up=true}}
  const l=[];let was='';while(l.length<sum){const k=Object.keys(n).filter(k=>n[k]&&k!==was).sort((a,b)=>n[b]-n[a])[0]||was,x=got[k].shift();n[k]--;was=k;l.push(k==='n'?x.key+x.pg[Math.floor(x.r*x.pg.length)].id:x.key)}
  const seen=Object.fromEntries(Object.entries(fe.seen).sort((a,b)=>a[1]<b[1]?1:-1).slice(0,400));return more?{...fe,l:[...fe.l,...l]}:{d:T,l,at:0,seen};
}
/* ---- Từ mã thẻ tìm lại đúng thứ. Đã xoá hoặc vừa khoá thì trả null, thẻ tự biến mất ---- */
function btGet(key,tints){
  const [k,a,b]=key.split('|');
  if(k==='b'){const d=D.docs.get(a);return d&&!d.del?{k,key,d,j:+b}:null}
  if(k==='v'){const r=D.days.get(a);return r&&!r.del&&r.vo?{k,key,r,vo:r.vo}:null}
  if(k==='w'){const d=D.docs.get(a),x=d&&!d.del&&(d.words||[]).find(x=>x.id===b&&!x.del);return x?{k:'v',key,d,vo:vFromBook(d,x).vo,x}:null}
  if(k==='t'){const x=tints().get(key);return x?{k,key,x}:null}
  const n=D.notes.get(a),i=n&&!n.del&&!n.lk?n.pages.findIndex(p=>p.id===b):-1;return i>=0&&btHas(n.pages[i])?{k:'n',key,n,p:n.pages[i],i}:null;
}
/* ---- Vẽ ---- */
function btBody(c,i){
  if(c.k==='b')return `<div class="btb" data-bb="${i}"><p class="mut">Đang mở sách…</p></div>`;
  if(c.k==='v'){const v=c.vo,e=(v.ex||[])[0];return `<div class="btv"><p class="btw"><b lang="en">${esc(v.w)}</b>${vSay(v.w)}</p>${v.p||v.k?`<small>${esc([v.p,v.k].filter(Boolean).join(' · '))}</small>`:''}${e?`<p class="bte" lang="en">${vMark(e.e)}</p>`:''}<button class="btm" data-bm aria-expanded="false"><span>Chạm để xem nghĩa</span><span hidden><strong>${esc(vMean(v))}</strong>${e?.v?`<em>${esc(e.v)}</em>`:''}</span></button></div>`}
  if(c.k==='t'){const x=c.x;return `<div class="btt" style="--c:${esc(x.c)}"><i>${esc(x.k<0?'Màu khác':TNK[x.k][0])}</i>${x.q?`<q>${esc(paCut(x.q,700))}</q>`:x.pdf?`<div data-bx="${i}"><p class="mut">Đang đọc chữ trong sách…</p></div>`:`<div class="tns" data-bs="${i}" inert></div>`}${x.n?`<p class="btn2">${esc(paCut(x.n,300))}</p>`:''}</div>`}
  const t=plainName(c.n),x=pageText(c.p).split('\n').filter(l=>l.trim()&&l.trim()!==t).join('\n');return `<div class="btnt"><h2>${esc(t)}</h2>${btInk(c.p).length&&!isMind(c.n)?`<div class="tns" data-bs="${i}" inert></div>`:`<p>${esc(x.length>600?x.slice(0,600).trimEnd()+'…':x)}</p>`}</div>`;
}
const btFrom=c=>c.k==='b'?c.d.t:c.k==='v'?c.vo.src||c.d?.t||'Sổ từ vựng':c.k==='t'?`${c.x.t}, ${c.x.src==='book'&&D.docs.get(c.x.id)?.type==='epub'?'phần':'trang'} ${c.x.i}`:`${D.books.get(c.n.book)?.n||'Ghi chú'} · ${vdate(c.n.c)}`;
const btOpenName=c=>c.k==='b'?'Đọc tiếp trong sách':c.k==='v'?c.r?'Xem bài học':'Mở trong sách':c.k==='t'?'Mở đúng chỗ':'Mở ghi chú';
function renderFeed(){
  const page=$('#feedpage');if(page.hidden)return;const r=btRec();
  if(r.fe.d!==today()||!r.fe.l.length){const fe=btMake(r.fe);if(fe.l.length||r.fe.d){r.fe=fe;if(fe.l.length)save('days',r)}}
  let m=null;const tints=()=>m||=new Map(tnAll().map(x=>[btTk(x),x]));BT.l=r.fe.l.map((k,j)=>{const c=btGet(k,tints);return c&&{...c,j0:j}}).filter(Boolean);BT.sig=r.fe.d+r.fe.l.join();
  const n=BT.l.length,w=$('#btwrap');
  if(!n){w.innerHTML=`<section class="btc btend"><svg class="bun" aria-hidden="true"><use href="#i-bunny"/></svg><h1>Bảng tin còn trống</h1><p>Khi bạn đọc sách, tra từ, tô màu hay viết ghi chú, mỗi ngày app chọn ra vài thứ cho bạn lướt lại ở đây.</p></section>`;return}
  w.innerHTML=BT.l.map((c,i)=>`<article class="btc" data-bi="${i}" aria-label="${BTK[c.k][1]}, thẻ ${i+1} trên ${n}"><header>${icn(BTK[c.k][0])}<span><b>${BTK[c.k][1]}</b><small>${esc(btFrom(c))}</small></span><em>${i+1}/${n}</em></header><div class="bty">${btBody(c,i)}</div><footer><button class="btn" data-bo="${i}">${btOpenName(c)}</button><button class="ib btx" data-bn="${i}" title="Thẻ tiếp" aria-label="Thẻ tiếp">${icn('left')}</button></footer></article>`).join('')
    +`<section class="btc btend" data-bi="${n}"><svg class="bun" aria-hidden="true"><use href="#i-bunny"/></svg><h1>Hết phần hôm nay rồi</h1><p id="btrest">Mai có phần mới. Bạn nghỉ ở đây, hoặc còn thích thì xem thêm một lượt nữa.</p><button class="btn" id="btmore">Xem tiếp</button></section>`;
  btWatch();const at=BT.l.findIndex(c=>c.j0>=r.fe.at),go=at<0?n:at;page.scrollTop=0;if(go)btTo(go,true);
}
function btTo(i,now){const e=document.querySelector(`#btwrap [data-bi="${i}"]`),p=$('#feedpage');if(!e)return;const y=e.offsetTop-Math.max(12,(p.clientHeight-e.offsetHeight)/2);p.scrollTo({top:y,behavior:now||matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})}
function btPass(i){ // thẻ i đang ở giữa màn hình: các thẻ trước nó coi như đã lướt qua
  const r=btRec(),fe=r.fe;if(fe.d!==today())return;const j=i<BT.l.length?BT.l[i].j0:fe.l.length,T=fe.d;let ch=0;if(j>fe.at){for(let q=fe.at;q<j;q++){const k=fe.l[q];if(k[0]==='b')btRead(k);else fe.seen[k[0]==='n'?k.slice(0,k.lastIndexOf('|')+1):k]=T}fe.at=j;ch=1}
  if(ch){save('days',r)}
}
function btMore(){ // thêm một lượt nữa vào phần hôm nay
  const r=btRec(),n=r.fe.l.length;if(r.fe.d!==today())return renderFeed();r.fe=btMake(r.fe,1);if(r.fe.l.length===n){$('#btrest').textContent='Bạn đã xem hết những gì có thể đem ra hôm nay rồi. Mai có phần mới nhé.';$('#btmore').hidden=true;return}
  r.fe.at=n;save('days',r);renderFeed();$('#feedpage').focus({preventScroll:true});
}
function btFill(e){
  if(e.dataset.bb){const c=BT.l[+e.dataset.bb];e.removeAttribute('data-bb');btSnip(e,c);return}
  if(e.dataset.bs){const c=BT.l[+e.dataset.bs];e.removeAttribute('data-bs');try{tnShot(e,c.k==='t'?c.x:btCut(c))}catch(err){console.warn('bảng tin',err)}return}
  const x=BT.l[+e.dataset.bx].x;tnBook(x.id,[x],()=>btInkText(e,x));
}
function btCut(c){const b=bounds(btInk(c.p)),W=Math.max(320,b[2]-b[0]);return {id:c.n.id,p:c.p.id,b:[b[0],b[1],b[2],Math.min(b[3],b[1]+W*.9)],mh:Math.max(260,$('#feedpage').clientHeight*.5)}} // phần đầu chỗ có nét viết, đủ to để đọc
function btInkText(e,x){if(!e.isConnected)return;const r=TN.txt.get(tnKey(x))||{};e.innerHTML=r.q?`<q>${esc(paCut(r.q,700))}</q>`:r.img?`<img src="${r.img}" alt="Phần đã tô ở trang ${x.i}">`:`<p class="mut">Máy này chưa mở được file sách nên chưa lấy được chữ.</p>`}
function btWatch(){
  BT.io?.disconnect();BT.see?.disconnect();const root=$('#feedpage');
  BT.see=new IntersectionObserver(l=>{for(const v of l)if(v.isIntersecting){BT.see.unobserve(v.target);btFill(v.target)}},{root,rootMargin:'900px 0px'});for(const e of root.querySelectorAll('[data-bb],[data-bs],[data-bx]'))BT.see.observe(e);
  BT.io=new IntersectionObserver(l=>{for(const v of l)if(v.isIntersecting)btPass(+v.target.dataset.bi)},{root,rootMargin:'-48% 0px -48% 0px'});for(const e of root.querySelectorAll('[data-bi]'))BT.io.observe(e);
}
function btClear(){BT.io?.disconnect();BT.see?.disconnect();BT.l=[];$('#btwrap').textContent=''} // rời trang thì bỏ nội dung, để ghi chú vừa khoá không nằm lại
function btChanged(got){ // dữ liệu đổi từ máy khác: chỉ vẽ lại khi phần hôm nay khác đi hoặc có thẻ vừa mất
  if($('#feedpage').hidden)return;const r=btRec();if(BT.sig!==r.fe.d+r.fe.l.join()||got.some(([s,id])=>['notes','docs'].includes(s)&&(D[s].get(id)?.del||D[s].get(id)?.lk)))renderFeed();
}
function btOpen(c){
  if(c.k==='t')return tnGo(c.x);if(c.k==='b')return btBookOpen(c);
  if(c.k==='n'){const n=D.notes.get(c.n.id),i=n&&!n.del&&!n.lk?n.pages.findIndex(p=>p.id===c.p.id):-1;if(i<0){toast('Ghi chú này vừa thay đổi.');return renderFeed()}show('note');return openNote(n.id,i)}
  if(c.r){KN.sec='en';KN.tab='voc';Object.assign(VO,{v:'word',id:c.r.id,draft:null,pk:null,err:'',open:new Set});return show('voc')}askOpen({k:'book',id:c.d.id,i:c.x.i,q:c.x.w,at:c.x.at});
}
function initFeed(){
  const p=$('#feedpage');p.innerHTML='<div id="btwrap"></div>';p.tabIndex=-1;
  p.onclick=e=>{const q=s=>e.target.closest(s);let b;if(b=q('[data-vsay]'))return vSpeak(b.dataset.vsay);if(b=q('[data-bm]')){const on=b.getAttribute('aria-expanded')!=='true',[a,z]=b.children;b.setAttribute('aria-expanded',on);a.hidden=on;z.hidden=!on;return}
    if(q('#btmore'))return btMore();if(b=q('[data-bn]'))return btTo(+b.dataset.bn+1);if(b=q('[data-bo]'))btOpen(BT.l[+b.dataset.bo])};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!p.hidden&&btRec().fe.d!==today())renderFeed()}); // qua ngày mới mà trang vẫn mở
}
/* ---- Mẩu sách: cách cắt và vẽ nằm ở phần đọc lướt thẻ ---- */
const btBook=()=>[],btSnip=()=>{},btRead=()=>{},btBookOpen=c=>{show('note');openDoc(c.d.id,false,true)};
