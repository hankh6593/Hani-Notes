/* ---- Kệ sổ: mỗi sổ một bìa (mẫu có sẵn, tự vẽ, hoặc ảnh), xếp trên kệ, kéo để đổi chỗ ----
   Bìa nằm ngay trong bản ghi sổ: b.cv = {p: mẫu, c: màu, s?: [nét như ở ink.js], img?: ảnh JPEG, x?: 1 là giấu tên trên bìa}.
   Toạ độ nét theo khung 270 x 360. Sổ chưa chọn bìa thì có bìa mặc định tính từ id, không lưu gì. b.o: thứ tự trên kệ, thiếu thì theo ngày tạo. */
const CVW=270,CVH=360,SH={on:false,book:null,key:'',drag:null,cv:null,id:null,st:null,pen:false,tool:'pen',c:'#ffffff',w:6,undo:[]};
// [nền, đậm hơn, sáng hơn, chữ]
const CVC={mint:['#9fe3cb','#5fbf9f','#d6f5ea','#1c4238'],dau:['#ffb9c9','#ef7f9b','#ffe3ea','#5b2338'],dao:['#ffcaa3','#f0975c','#ffe9d8','#5a3015'],bo:['#ffe48f','#e6b93a','#fff6d3','#4f3c06'],troi:['#a9d5f7','#64a8dd','#dff0fd','#173a57'],tim:['#cfc0f5','#9a82da','#ece5fd','#38285f'],kem:['#f1e6d2','#c9ad82','#fbf6ec','#4b3b22'],reu:['#2f6a58','#1f4d40','#6fae99','#ffffff'],navy:['#2c3f66','#1b2a48','#7f96c6','#ffffff'],than:['#34373d','#212328','#858b96','#ffffff'],vang:['#8a3148','#651f33','#d38a9d','#ffffff'],trang:['#fbfcfc','#c3cdcb','#e7eeec','#26332f']};
const CVN={mint:'Xanh mint',dau:'Hồng dâu',dao:'Cam đào',bo:'Vàng bơ',troi:'Xanh trời',tim:'Tím',kem:'Kem',reu:'Xanh rêu',navy:'Xanh đậm',than:'Xám than',vang:'Đỏ rượu',trang:'Trắng'};
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const cvFlower=(x,y,r,a,m)=>`<g transform="translate(${x} ${y})">${many(5,i=>`<circle cx="${r1(Math.cos(i*1.2566-1.57)*r)}" cy="${r1(Math.sin(i*1.2566-1.57)*r)}" r="${r1(r*.72)}" fill="${a}"/>`)}<circle r="${r1(r*.55)}" fill="${m}"/></g>`;
const cvCloud=(x,y,k,f)=>`<path transform="translate(${x} ${y}) scale(${k})" d="M-34 14a15 15 0 0 1 3-29 22 22 0 0 1 41-6 17 17 0 0 1 23 17 10 10 0 0 1-1 18z" fill="${f}"/>`;
const cvStar=(x,y,r,f)=>`<path transform="translate(${x} ${y}) scale(${r/10})" d="M0-10 2.6-3.200 10-2.800 4.200 1.800 6.200 9 0 5-6.200 9-4.200 1.800-10-2.800-2.600-3.200z" fill="${f}" stroke="${f}" stroke-width="3" stroke-linejoin="round"/>`;
const cvLeaf=(x,y,a,k,f,d)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0 0C-24-20-22-58 0-82 22-58 24-20 0 0z" fill="${f}"/><path d="M0 8V-66M0-20l-11-12M0-20l11-12M0-38l-9-11M0-38l9-11" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
// Mỗi mẫu: [tên, vẽ(nền, đậm, sáng), 1 nếu tên sổ nằm thẳng trên nền chứ không có nhãn]
const CVP={
  tho:['Thỏ',(b,d,l)=>`<circle cx="135" cy="300" r="118" fill="${l}"/>${[[36,40],[236,34],[28,190],[244,176]].map(p=>cvFlower(...p,8,'#fff',d)).join('')}<g style="--bo:#5b3446;--bl:#ffb3c7;--open:1;--glad:0"><use href="#i-bunny" x="55" y="192" width="160" height="160"/></g>`],
  hoa:['Hoa cúc',(b,d,l)=>[[30,30,14],[140,22,10],[240,44,16],[24,176,11],[246,170,12],[50,262,20],[146,232,13],[222,256,18],[104,320,17],[186,330,13],[18,336,11],[254,330,12]].map(([x,y,r])=>cvFlower(x,y,r,'#fff',d)).join('')],
  dau:['Dâu tây',(b,d,l)=>[[44,196,-12],[136,214,8],[228,194,14],[88,282,10],[186,284,-10],[38,346,6],[136,350,-6],[234,348,10],[46,32,8],[136,24,-8],[228,34,-12]].map(([x,y,a])=>`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 30C-24 18-26-6-14-12-6-16 6-16 14-12 26-6 24 18 0 30z" fill="#f0637f"/><path d="M-14-13 0-6l14-7-6-7-8 4-8-4z" fill="#58b07e" stroke="#58b07e" stroke-width="3" stroke-linejoin="round"/><path d="M-8 2v3M8 2v3M0 9v3M-6 16v2M6 16v2" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`).join('')],
  may:['Mây',(b,d,l)=>cvCloud(62,44,1,l)+cvCloud(222,28,.7,'#fff')+cvCloud(214,206,1.1,'#fff')+cvCloud(56,238,1.35,l)+cvCloud(190,304,1.7,l)+cvCloud(66,336,1.5,'#fff')+cvStar(140,190,8,d)+cvStar(238,146,6,d)+cvStar(30,160,7,d)+cvStar(126,270,6,'#fff')],
  sao:['Trăng sao',(b,d,l)=>`<rect width="270" height="360" fill="${d}"/><path d="M176 196a70 70 0 1 0 40 108 58 58 0 0 1-40-108z" fill="#ffe48f"/>`+[[34,34,8],[92,22,5],[226,30,9],[36,180,6],[232,176,7],[60,330,8],[238,336,6],[196,250,9],[30,262,5],[160,28,5]].map(p=>cvStar(...p,'#fff3c4')).join('')],
  la:['Lá cây',(b,d,l)=>cvLeaf(30,360,20,1.7,d,l)+cvLeaf(96,372,-8,1.5,l,d)+cvLeaf(170,372,12,1.9,d,l)+cvLeaf(246,366,-14,1.6,l,d)+cvLeaf(266,-6,205,1,l,d)+cvLeaf(14,-6,160,.9,d,l)],
  song:['Sóng',(b,d,l)=>many(6,i=>`<path d="M-30 ${196+i*32}q25-30 50 0t50 0 50 0 50 0 50 0 50 0V400H-30z" fill="${[l,b,d][i%3]}"/>`)+`<circle cx="214" cy="40" r="20" fill="${l}"/>`],
  cham:['Chấm bi',(b,d,l)=>many(11,j=>many(8,i=>`<circle cx="${i*38+(j%2)*19}" cy="${j*36}" r="7.500" fill="${l}"/>`))],
  caro:['Ca rô',(b,d,l)=>many(5,i=>`<path d="M${i*60} 0h30v360h-30z" fill="${l}" opacity=".6"/>`)+many(6,i=>`<path d="M0 ${i*60}h270v30H0z" fill="${l}" opacity=".6"/>`)],
  soc:['Sọc',(b,d,l)=>many(7,i=>`<path d="M${i*42} 0h16v360h-16z" fill="${l}"/>`)],
  vo:['Vở học trò',(b,d,l)=>`<path d="M0 0h270v360H0z" fill="${b}"/>${many(24,i=>`<path d="M${i*26-330} 360 ${i*26+30} 0" stroke="${l}" stroke-width="2" opacity=".55"/>`)}<path d="M0 0h42v360H0z" fill="${d}"/>`],
  tron:['Trơn, dây chun',(b,d,l)=>`<path d="M234 0h11v360h-11z" fill="${d}"/>`,1],
  luoi:['Lưới',(b,d,l)=>`<g stroke="${l}" stroke-width="1" opacity=".5">${many(14,i=>`<path d="M${i*20+5} 0v360"/>`)}${many(18,i=>`<path d="M0 ${i*20+10}h270"/>`)}</g>`,1],
  khoi:['Hình khối',(b,d,l)=>`<path d="M0 360V230a130 130 0 0 1 130 130z" fill="${d}"/><path d="M130 230h140v130H130z" fill="${l}"/><circle cx="200" cy="295" r="42" fill="${b}"/><path d="M130 360a70 70 0 0 1 70 0z" fill="${d}"/>`,1],
  duong:['Đường cong',(b,d,l)=>`<g fill="none" stroke="${l}" stroke-width="1.500" opacity=".75">${many(13,i=>`<path d="M${-20} ${210+i*15}C60 ${150+i*19} 120 ${290+i*7} 180 ${220+i*13}S270 ${170+i*17} 300 ${190+i*15}"/>`)}</g>`,1],
  vien:['Viền mảnh',(b,d,l)=>`<rect x="26" y="16" width="228" height="328" rx="4" fill="none" stroke="${l}" stroke-width="2"/><path d="M100 300h80" stroke="${l}" stroke-width="2"/>`,1]};
const okCv=v=>v==null||typeof v==='object'&&typeof v.p==='string'&&typeof v.c==='string'&&(v.img==null||typeof v.img==='string')&&(v.s==null||Array.isArray(v.s)&&v.s.every(s=>s&&typeof s.c==='string'&&Number.isFinite(s.w)&&Array.isArray(s.p)&&s.p.every(Number.isFinite)));
const cvOf=b=>{const v=b.cv,has=(o,k)=>Object.hasOwn(o,k);if(v&&has(CVP,v.p)&&has(CVC,v.c))return v;
  const d={book0:['tho','mint'],book1:['dau','dau'],book2:['hoa','troi'],book3:['khoi','navy']}[b.id];if(d)return {p:d[0],c:d[1]};let h=0;for(const c of b.id)h=(h*31+c.charCodeAt(0))%9973;return {p:['tho','hoa','may','caro','la','cham','song','duong'][h%8],c:Object.keys(CVC)[(h>>3)%7]}};
const cvTint=b=>CVC[cvOf(b).c][0];
const cvImg=v=>/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(v.img||'')?v.img:'';
function coverHtml(v,name,w){ // bìa rộng w px; nét vẽ được tô sau bằng paintCovers
  const c=CVC[v.c],P=CVP[v.p],im=cvImg(v),bare=P[2]&&!im,z=Math.max(.055,Math.min(bare?.12:.105,.68/(.62*Math.max(1,...String(name).split(/\s+/).map(x=>x.length))))); // từ dài thì chữ nhỏ lại, khỏi gãy giữa từ
  return `<span class="bk" style="--bw:${w}px;--cb:${c[0]};--cd:${c[1]};--ct:${c[3]}">${im?`<img src="${im}" alt="" draggable="false">`:`<svg viewBox="0 0 270 360" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h270v360H0z" fill="${c[0]}"/>${P[1](...c)}</svg>`}<canvas></canvas>${v.x?'':`<span class="bkn${bare?' bare':''}"><b style="font-size:${r1(z*w)}px">${esc(name)}</b></span>`}</span>`;
}
function paintCover(e,s,live){const g=wipe(e);if(s?.length||live)paint(g,live?[...s,live]:s,e.width/CVW)}
const paintCovers=(root,list)=>root.querySelectorAll('.bk').forEach((e,i)=>{const s=list[i]?.s,c=e.querySelector('canvas');if(!s?.length)return;const R=Math.min(3,devicePixelRatio||1);c.width=Math.round(e.clientWidth*R);c.height=Math.round(e.clientHeight*R);paintCover(c,s)});
/* ---- Trang kệ ---- */
const shelfOn=()=>document.body.dataset.page==='note'&&RD.tab==='notes'&&!(RD.open&&!SH.on)&&(SH.on||!N.note);
function shelfSync(){ // gọi mỗi lần vẽ lại cột bên: bật, tắt và vẽ kệ
  const on=shelfOn(),e=$('#shelfpage'),was=!e.hidden,b=$('#shelfbtn');b.hidden=RD.tab!=='notes';b.setAttribute('aria-pressed',on&&!SH.book&&!TG.on.size);e.hidden=!on;$('#notepage').classList.toggle('shelf',on);
  if(on)renderShelf();else SH.key='';if(on!==was)toolbar();
}
function openShelf(book){tgClear();N.board.unsel();SH.on=true;SH.book=book||null;SH.key='';if(RD.tab!=='notes')RD.tab='notes';if(innerWidth<900)$('#notepage').classList.add('focus');renderSide();$('#shelfpage').scrollTop=0}
const shBack=(a,l)=>`<button class="ib ${a==='list'?'mback':''}" data-sh="${a}" aria-label="${l}" title="${l}">${icn(a==='list'?'side':'left')}</button>`;
function renderShelf(){
  if(SH.drag?.on)return;const box=$('#shelfwrap'),W=box.clientWidth;if(!W)return;
  if(SH.book){const b=D.books.get(SH.book);if(b&&!b.del)return renderBook(b,box);SH.book=null}
  if(TG.on.size)return tgShelf(box);const row=tgRow();
  const l=books(),gap=W<560?16:28,bw=W<560?Math.floor((W-gap*3)/3):Math.min(168,Math.max(132,Math.floor(W/6)-gap)),cols=Math.max(3,Math.floor((W-gap/2)/(bw+gap))),cnt=new Map;for(const n of liveNotes())cnt.set(n.book,(cnt.get(n.book)||0)+1);
  const key=W+'|'+row+'|'+l.map(b=>`${b.id},${b.u},${cnt.get(b.id)||0}`).join();if(key===SH.key)return;SH.key=key;
  const cells=l.map(b=>{const v=cvOf(b);return `<div class="shc" data-b="${esc(b.id)}"><button data-sh="open" aria-label="Mở sổ ${esc(b.n)}">${coverHtml(v,b.n,bw)}</button><small>${v.x?`<b>${esc(b.n)}</b>`:''}${cnt.get(b.id)||0} ghi chú</small></div>`});
  cells.push(`<div class="shc"><button data-sh="new" class="shnew" style="--bw:${bw}px">${icn('plus')}Sổ mới</button><small></small></div>`);
  const rows=[];for(let i=0;i<cells.length;i+=cols)rows.push(cells.slice(i,i+cols));const free=cols-rows.at(-1).length;
  box.innerHTML=`<div class="bar shbar">${shBack('list','Về danh sách')}<h1>Kệ sổ</h1><button class="btn pri" data-sh="new">${icn('plus')}Sổ mới</button></div>${row?`<div class="tgrow">${row}</div>`:''}${rows.map((r,i)=>`<div class="shrow" style="--gap:${gap}px;--bw:${bw}px">${r.join('')}${i===rows.length-1&&free?'<svg class="bun shbun" aria-hidden="true"><use href="#i-bunny"/></svg>':''}</div>`).join('')}<p class="shtip">Nhấn giữ một sổ rồi kéo để đổi chỗ.</p>`;
  paintCovers(box,l.map(cvOf));
}
const shGrid=(l,sub)=>l.length?`<div class="shgrid">${l.map(n=>{const t=template(n.pages[0].tpl);return `<button data-n="${esc(n.id)}"><span class="th">${n.lk?`<span class="shmind">${icn('lock')}</span>`:isMind(n)?`<span class="shmind">${icn(mindIc(n))}</span>`:`<span class="paper" style="width:${t.w}px;height:${t.h}px"></span>`}</span><b>${esc(plainName(n))}</b><small>${sub?sub(n):`${dm(iso(new Date(n.c)))}${n.lk?'':` · ${n.pages.length} trang`}`}</small></button>`}).join('')}</div>`:'<p class="empty">Sổ này chưa có ghi chú nào.</p>';
function shThumbs(box){SH.io?.disconnect();SH.io=new IntersectionObserver(es=>{for(const x of es)if(x.isIntersecting){SH.io.unobserve(x.target);const n=D.notes.get(x.target.dataset.n),p=x.target.querySelector('.paper');if(n&&p){p.innerHTML=template(n.pages[0].tpl).html;drawPaper(p,n.pages[0])}}},{root:$('#shelfpage'),rootMargin:'300px'});
  box.querySelectorAll('[data-n]').forEach(e=>SH.io.observe(e));}
function renderBook(b,box){
  const l=notesOf(b.id),key=[box.clientWidth,b.id,b.u,...l.map(n=>n.id+n.u+(D.ink.get(n.pages[0].id)?.u||''))].join();if(key===SH.key)return;SH.key=key;const v=cvOf(b);
  box.innerHTML=`<div class="bar shbar">${shBack('shelf','Về kệ sổ')}<span>Kệ sổ</span></div><div class="shhead"><button data-sh="cover" aria-label="Đổi bìa sổ ${esc(b.n)}" title="Đổi bìa">${coverHtml(v,b.n,box.clientWidth<560?104:138)}</button><div><h1>${esc(b.n)}</h1><p>${l.length} ghi chú</p><div class="shact"><button class="btn pri" data-sh="note">${icn('plus')}Ghi chú mới</button><button class="btn" data-sh="cover">${icn('pen')}Đổi bìa</button><button class="btn" data-sh="name">Đổi tên</button></div></div></div>
  ${shGrid(l)}`;
  paintCovers(box,[v]);shThumbs(box);
}
function newBook(){ask('Sổ mới','',v=>{const b={id:uid(),n:v,c:Date.now()};save('books',b);renderSide();coverDlg(b.id)})}
function moveBook(id,to,after){ // chỉ sửa bản ghi của sổ được kéo
  const b=D.books.get(id),l=books().filter(x=>x!==b),i=l.findIndex(x=>x.id===to)+(after?1:0),o=x=>x.o??x.c;if(!b||id===to||i<0)return;const a=l[i-1],z=l[i];b.o=a&&z?(o(a)+o(z))/2:a?o(a)+1000:o(z)-1000;save('books',b);renderSide();
}
function initDrag(box){
  const end=()=>{const d=SH.drag;SH.drag=null;if(!d)return;clearTimeout(d.t);d.g?.remove();box.classList.remove('dragging');box.querySelectorAll('.bef,.aft,.from').forEach(e=>e.classList.remove('bef','aft','from'));return d};
  const start=d=>{d.on=true;const s=d.e.querySelector('.bk'),r=s.getBoundingClientRect(),g=d.e.querySelector('button').cloneNode(true);d.dx=d.x-r.left;d.dy=d.y-r.top;g.className='shghost';g.tabIndex=-1;const c=s.querySelector('canvas');if(c.width)g.querySelector('canvas').getContext('2d').drawImage(c,0,0);document.body.append(g);d.g=g;d.e.classList.add('from');box.classList.add('dragging');at(d,d.x,d.y);navigator.vibrate?.(12)};
  const at=(d,x,y)=>{d.g.style.transform=`translate(${x-d.dx}px,${y-d.dy}px) rotate(-3deg)`;let best=null,m=1e9;for(const c of box.querySelectorAll('.shc[data-b]')){const r=c.getBoundingClientRect(),q=Math.hypot(x-r.left-r.width/2,(y-r.top-r.height/2)*1.4);if(q<m){m=q;best=[c,x>r.left+r.width/2]}}
    box.querySelectorAll('.bef,.aft').forEach(e=>e.classList.remove('bef','aft'));d.to=null;if(best&&best[0]!==d.e){best[0].classList.add(best[1]?'aft':'bef');d.to=[best[0].dataset.b,best[1]]}
    const s=$('#shelfpage'),r=s.getBoundingClientRect();if(y<r.top+50)s.scrollTop-=14;else if(y>r.bottom-50)s.scrollTop+=14};
  box.addEventListener('pointerdown',e=>{const c=e.target.closest('.shc[data-b]');if(!c||e.button||SH.drag)return;const d=SH.drag={id:e.pointerId,e:c,x:e.clientX,y:e.clientY,mouse:e.pointerType==='mouse'};if(!d.mouse)d.t=setTimeout(()=>start(d),380)});
  addEventListener('pointermove',e=>{const d=SH.drag;if(!d||e.pointerId!==d.id)return;if(!d.on){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return;if(!d.mouse)return end();start(d)}at(d,e.clientX,e.clientY)});
  addEventListener('pointerup',e=>{if(e.pointerId!==SH.drag?.id)return;const d=end();if(d.on){SH.skip=performance.now();SH.key='';d.to?moveBook(d.e.dataset.b,...d.to):renderShelf()}});
  addEventListener('pointercancel',e=>{if(e.pointerId===SH.drag?.id){const d=end();if(d.on)renderShelf()}});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&SH.drag?.on)end()});
  box.addEventListener('touchmove',e=>{if(SH.drag?.on)e.preventDefault()},{passive:false});box.addEventListener('contextmenu',e=>{if(e.target.closest('.shc[data-b]'))e.preventDefault()});box.addEventListener('dragstart',e=>e.preventDefault());
}
/* ---- Bảng chọn và vẽ bìa ---- */
const CPEN=['#ffffff','#1b2140','#ef5f86','#f0975c','#ffd84d','#3fae87','#4a90d9','#8a6fd0'],cvS=()=>SH.cv.s||[];
function coverDlg(id){
  const b=D.books.get(id);if(!b||b.del)return;SH.id=id;SH.cv=structuredClone(cvOf(b));SH.undo=[];SH.tool='pen';$('#cvname').textContent=b.n;const g=$('#cvdlg');
  $('#cvcol').innerHTML=Object.keys(CVC).map(k=>`<button type="button" data-cc="${k}" style="--c:${CVC[k][0]}" title="${CVN[k]}" aria-label="${CVN[k]}"></button>`).join('');
  $('#cvink').innerHTML=CPEN.map((c,i)=>`<button type="button" data-ci="${c}" style="--c:${c}" aria-label="Màu bút ${i+1}"></button>`).join('');
  g.showModal();g.scrollTop=0;cvDraw(true);
}
function cvDraw(all){ // all: vẽ lại cả hàng mẫu (khi đổi màu nền)
  const v=SH.cv,n=D.books.get(SH.id)?.n||'',im=cvImg(v),pad=$('#cvpad');
  pad.innerHTML=coverHtml(v,n,pad.clientWidth);const c=pad.querySelector('canvas'),R=Math.min(3,devicePixelRatio||1);c.width=Math.round(pad.clientWidth*R);c.height=Math.round(c.width*CVH/CVW);cvInk();
  if(all)$('#cvpat').innerHTML=Object.keys(CVP).map(k=>`<button type="button" data-cp="${k}" aria-label="${CVP[k][0]}">${coverHtml({p:k,c:v.c,x:1},'',72)}<small>${CVP[k][0]}</small></button>`).join('');
  document.querySelectorAll('#cvpat [data-cp]').forEach(e=>e.setAttribute('aria-pressed',!im&&e.dataset.cp===v.p));document.querySelectorAll('#cvcol [data-cc]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.cc===v.c));$('#cvshow').checked=!v.x;$('#cvnoimg').hidden=!im;
}
function cvInk(){const c=$('#cvpad canvas');if(c)paintCover(c,cvS(),SH.st?.s);document.querySelectorAll('#cvink [data-ci]').forEach(e=>e.setAttribute('aria-pressed',SH.tool==='pen'&&e.dataset.ci===SH.c));document.querySelectorAll('#cvw [data-cw]').forEach(e=>e.setAttribute('aria-pressed',+e.dataset.cw===SH.w));$('#cver').setAttribute('aria-pressed',SH.tool==='er');$('#cvundo').disabled=!SH.undo.length;$('#cvwipe').disabled=!cvS().length}
function cvPhoto(f){ // cắt vừa khung bìa, đủ nhỏ để đồng bộ
  if(!f)return;const id=SH.id;return shrinkImage(f).then(async r=>{const g=new Image;g.src=r.d;await g.decode();if(SH.id!==id||!$('#cvdlg').open)return;const c=document.createElement('canvas');c.width=CVW*2;c.height=CVH*2;const k=Math.max(c.width/g.naturalWidth,c.height/g.naturalHeight),w=g.naturalWidth*k,h=g.naturalHeight*k,x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(g,(c.width-w)/2,(c.height-h)/2,w,h);SH.cv.img=c.toDataURL('image/jpeg',.8);cvDraw()}).catch(()=>toast('Không đọc được ảnh này.'));
}
function initCoverPad(){
  const e=$('#cvpad'),at=v=>{const r=e.getBoundingClientRect(),k=CVW/r.width;return [r1((v.clientX-r.left)*k),r1((v.clientY-r.top)*k),v.pointerType==='pen'?Math.round((v.pressure||.5)*100)/100:.5]};
  const rub=([x,y])=>{const l=cvS().filter(s=>!hits(s,x,y,9));if(l.length!==cvS().length){SH.cv.s=l;cvInk()}};
  e.addEventListener('pointerdown',v=>{if(v.pointerType==='pen')SH.pen=true;else if(SH.pen&&v.pointerType==='touch')return;if(SH.st||v.button&&!(v.buttons&34))return;v.preventDefault();try{e.setPointerCapture(v.pointerId)}catch{}const er=SH.tool==='er'||!!(v.buttons&34);SH.st={id:v.pointerId,er,was:cvS(),s:er?null:{c:SH.c,w:SH.w,p:at(v)}};er?rub(at(v)):cvInk()});
  e.addEventListener('pointermove',v=>{const s=SH.st;if(!s||v.pointerId!==s.id)return;if(s.er)return rub(at(v));for(const c of v.getCoalescedEvents?.().length?v.getCoalescedEvents():[v])s.s.p.push(...at(c));cvInk()});
  const end=v=>{const s=SH.st;if(!s||v.pointerId!==s.id)return;SH.st=null;if(s.s&&v.type!=='pointercancel')SH.cv.s=[...s.was,s.s];if(cvS()!==s.was)SH.undo.push(s.was);cvInk()};e.addEventListener('pointerup',end);e.addEventListener('pointercancel',end);e.addEventListener('contextmenu',v=>v.preventDefault());
}
function initShelf(){
  const box=$('#shelfwrap'),g=$('#cvdlg');initDrag(box);initCoverPad();new ResizeObserver(()=>{if(!$('#shelfpage').hidden)renderShelf()}).observe($('#shelfpage'));
  $('#shelfbtn').onclick=()=>openShelf();
  box.addEventListener('click',e=>{if(performance.now()-(SH.skip||-999)<350||tgClick(e))return;const n=e.target.closest('[data-n]')?.dataset.n;if(n)return openNote(n);const a=e.target.closest('[data-sh]')?.dataset.sh,b=D.books.get(SH.book);
    if(a==='open')openShelf(e.target.closest('[data-b]').dataset.b);else if(a==='shelf')openShelf();else if(a==='new')newBook();else if(a==='list')$('#notepage').classList.remove('focus');
    else if(b&&a==='cover')coverDlg(b.id);else if(b&&a==='name')bookEdit(b);else if(b&&a==='note')pick(`Ghi chú mới trong "${b.n}"`,t=>makeNote(b.id,t),1)});
  $('#cvcol').onclick=e=>{const c=e.target.closest('[data-cc]')?.dataset.cc;if(c){SH.cv.c=c;cvDraw(true)}};
  $('#cvpat').onclick=e=>{const p=e.target.closest('[data-cp]')?.dataset.cp;if(p){SH.cv.p=p;delete SH.cv.img;cvDraw()}};
  $('#cvink').onclick=e=>{const c=e.target.closest('[data-ci]')?.dataset.ci;if(c){SH.c=c;SH.tool='pen';cvInk()}};$('#cvw').onclick=e=>{const w=e.target.closest('[data-cw]')?.dataset.cw;if(w){SH.w=+w;SH.tool='pen';cvInk()}};
  $('#cver').onclick=()=>{SH.tool=SH.tool==='er'?'pen':'er';cvInk()};$('#cvundo').onclick=()=>{SH.cv.s=SH.undo.pop();cvInk()};$('#cvwipe').onclick=()=>{SH.undo.push(cvS());SH.cv.s=[];cvInk()};
  $('#cvimg').onclick=()=>$('#cvfile').click();$('#cvfile').onchange=e=>{const f=e.target.files[0];e.target.value='';cvPhoto(f)};$('#cvnoimg').onclick=()=>{delete SH.cv.img;cvDraw()};
  $('#cvshow').onchange=e=>{if(e.target.checked)delete SH.cv.x;else SH.cv.x=1;cvDraw()};$('#cvclose').onclick=()=>g.close();addEventListener('resize',()=>{if(g.open)cvDraw()});
  $('#cvok').onclick=()=>{const b=D.books.get(SH.id);g.close();if(!b||b.del)return;const old=b.cv,v=SH.cv;if(!v.s?.length)delete v.s;b.cv=v;save('books',b);renderSide();toast('Đã đổi bìa sổ.',()=>{const x=D.books.get(b.id);if(old)x.cv=old;else delete x.cv;save('books',x);renderSide()})};
}
