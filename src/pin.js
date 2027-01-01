/* ---- Bảng ghim: mặt bàn rộng để thả giấy ghi, ảnh, ghi chú, đoạn sách, link và nét viết tay, rồi kéo sắp tùy ý ----
   Bảng: {id:'pb…', c, bd:{n:tên}} trong D.days. Mỗi thứ trên bàn là một bản ghi riêng {id:'pi…', c, pi:{…}}, nên hai máy cùng sắp một bảng thì chỉ thứ bị sửa ở cả hai nơi mới phải chọn bản mới hơn.
   pi: b bảng, k loại, x y w (h) theo toạ độ mặt bàn, z thứ tự chồng.
     't' giấy ghi {t, c:màu, h:cao tối thiểu}; 'i' ảnh {g:id ảnh trong ink, w, h}; 'n' ghi chú {n:id}; 'q' đoạn sách {t, d:id sách, i:trang, at, s:nguồn}; 'l' link {u, t}; 'h' nét viết {ink:{w,h,s:[nét]}, o:id tờ giấy}
   Nét viết luôn nằm trên cùng; viết gọn trong một tờ giấy thì nét thuộc về tờ đó (o) và đi theo khi kéo, nhân đôi, xoá. */
const PN={b:null,x:0,y:0,k:1,sel:new Set,ed:null,pen:false,er:false,many:false,saw:false,c:0,wd:0,els:new Map,box:new Map,st:null,pts:new Map,pinch:null,hist:new Map,views:{},ink:null,tap:null,raf:0,pk:null};
const PNC=['#fff1a8','#c9f3df','#ffd6e0','#d3e7ff','#e6dcff','#ffffff'],PNS=['#1b2140','#d42f2f','#12805c','#2f5fd0','#e8762c'],PNW=[2.6,5.5],PNH={t:120,n:170,q:150,l:84};
const okPin=x=>(x.bd==null||typeof x.bd==='object'&&typeof x.bd.n==='string'&&Number.isFinite(x.c))&&(x.pi==null||typeof x.pi==='object'&&typeof x.pi.b==='string'&&'tinqlh'.includes(x.pi.k)&&['x','y','w','z'].every(k=>Number.isFinite(x.pi[k]))&&['h','c','i','at'].every(k=>x.pi[k]==null||Number.isFinite(x.pi[k]))&&['t','g','n','d','s','u','o'].every(k=>okS(x.pi[k]))&&(x.pi.k!=='h'||x.pi.ink&&Number.isFinite(x.pi.ink.w)&&Number.isFinite(x.pi.ink.h)&&okL(x.pi.ink.s,s=>s&&okL(s.p,Number.isFinite))));
const pnBoards=()=>live('days').filter(r=>r.bd).sort((a,b)=>a.c-b.c);
const pnOf=b=>live('days').filter(r=>r.pi&&r.pi.b===b).sort((a,b)=>(a.pi.k==='h')-(b.pi.k==='h')||a.pi.z-b.pi.z||a.c-b.c);
const pnBoard=()=>{const r=D.days.get(PN.b);if(r?.bd&&!r.del)return r;const l=pnBoards();PN.b=l[0]?.id||null;return l[0]||null};
const pnRec=id=>{const r=D.days.get(id);return r?.pi&&!r.del?r:null},pnOn=()=>!$('#pinpage').hidden;
const pnKeep=()=>{try{localStorage.setItem('bangghim',JSON.stringify({b:PN.b,v:PN.views,c:PN.c,w:PN.wd}))}catch{}};
function pnMake(n){const r={id:'pb'+uid(),c:Date.now(),bd:{n}};save('days',r);PN.b=r.id;pnKeep();return r}
/* ---- Lưu và hoàn tác ---- */
const pnSnap=ids=>ids.map(id=>{const r=D.days.get(id);return [id,r&&!r.del?JSON.stringify(r.pi):null]});
const pnHist=()=>{if(!PN.hist.has(PN.b))PN.hist.set(PN.b,{u:[],r:[]});return PN.hist.get(PN.b)};
function pnPush(pre){const now=pnSnap(pre.map(v=>v[0])),ch=pre.map((v,i)=>[v[0],v[1],now[i][1]]).filter(v=>v[1]!==v[2]);if(!ch.length)return;const h=pnHist();h.u.push(ch);if(h.u.length>80)h.u.shift();h.r=[]}
function pnDo(ids,fn){const pre=pnSnap(ids);fn();pnPush(pre);pnDraw()}
function pnPut(l){for(const [id,s] of l){const r=D.days.get(id)||{id,c:Date.now()};if(s){r.pi=JSON.parse(s);delete r.del}else r.del=1;save('days',r)}}
function pnUndo(re){pnDone();const h=pnHist(),ch=(re?h.r:h.u).pop();if(!ch)return;(re?h.u:h.r).push(ch);pnPut(ch.map(v=>[v[0],v[re?2:1]]));PN.ink=null;PN.sel=new Set([...PN.sel].filter(pnRec));pnDraw()}
const pnSet=(id,o)=>{const r=pnRec(id);if(r){r.pi={...r.pi,...o};save('days',r)}};
const pnTop=()=>Math.max(0,...pnOf(PN.b).map(r=>r.pi.z))+1;
/* ---- Chỗ đứng ---- */
const pnBox=r=>{const p=r.pi,m=PN.box.get(r.id);return [p.x,p.y,p.x+p.w,p.y+(p.k==='i'?p.h||p.w:p.k==='h'?p.w*p.ink.h/p.ink.w:m||Math.max(p.h||0,PNH[p.k]))]};
const pnHug=l=>l.reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],[1e9,1e9,-1e9,-1e9]);
const pnMeet=(a,b,m=0)=>a[0]<b[2]+m&&b[0]<a[2]+m&&a[1]<b[3]+m&&b[1]<a[3]+m;
function pnFree(w,h,cx,cy,had){ // chỗ trống gần (cx,cy) nhất
  for(let R=0;R<4000;R+=36){const n=R?Math.max(8,Math.round(R/14)):1;for(let i=0;i<n;i++){const a=i/n*6.2832,x=Math.round(cx+Math.cos(a)*R*1.3-w/2),y=Math.round(cy+Math.sin(a)*R-h/2),b=[x,y,x+w,y+h];if(!had.some(q=>pnMeet(b,q,18)))return [x,y]}}
  return [Math.round(cx-w/2),Math.round(cy-h/2)];
}
const pnMid=()=>{const g=$('#pnstage');return [(g.clientWidth/2-PN.x)/PN.k,((g.clientHeight-70)/2-PN.y)/PN.k]};
const pnRide=ids=>{const has=new Set(ids);return [...has,...pnOf(PN.b).filter(r=>r.pi.o&&has.has(r.pi.o)&&!has.has(r.id)).map(r=>r.id)]}; // nét viết trên một tờ giấy thì đi theo tờ giấy
const pnIn=b=>pnOf(PN.b).filter(r=>r.pi.k!=='h').findLast(r=>{const q=pnBox(r);return b[0]>=q[0]-14&&b[1]>=q[1]-14&&b[2]<=q[2]+14&&b[3]<=q[3]+14})?.id||'';
/* Thêm vào bảng đang mở. o.at: đúng chỗ thả; o.quiet: chưa ghi bước hoàn tác. Trả về id các thứ vừa thêm */
function pnAdd(l,o={}){
  if(!pnBoard())pnMake('Bảng ý tưởng');const had=pnOf(PN.b).filter(r=>r.pi.k!=='h').map(pnBox);let z=pnTop();const c=o.at||(pnOn()&&$('#pnstage').clientWidth?pnMid():had.length?(b=>[(b[0]+b[2])/2,(b[1]+b[3])/2])(pnHug(had)):[0,0]),ids=[];
  l.forEach((p,n)=>{const w=p.w||{t:220,n:250,q:290,l:270}[p.k]||240,h=p.h||(p.k==='h'?w*p.ink.h/p.ink.w:PNH[p.k]||160),[x,y]=o.at&&!n?[Math.round(c[0]-w/2),Math.round(c[1]-Math.min(h/2,40))]:pnFree(w,h,...c,had),r={id:'pi'+uid(),c:Date.now()+n,pi:{b:PN.b,x,y,w,z:z++,...p}};r.pi.w=w;save('days',r);had.push([x,y,x+w,y+h]);ids.push(r.id)});
  if(!o.quiet)pnPush(ids.map(id=>[id,null]));if(pnOn()){PN.sel=new Set(ids);pnDraw();pnShowAll(ids)}return ids;
}
const pnImgP=(id,W,H)=>{const k=Math.min(1,300/W,340/H);return {k:'i',g:id,w:Math.max(60,Math.round(W*k)),h:Math.max(30,Math.round(H*k))}};
async function pnImgs(files,at){
  const l=[];for(const f of files){if(!/^image\//.test(f.type))continue;try{const r=await shrinkImage(f),id='img_'+uid();save('ink',{id,note:'bangghim',s:[],d:r.d,w:r.w,h:r.h});l.push(pnImgP(id,r.w,r.h))}catch{toast('Không đọc được ảnh này.')}}
  if(l.length)pnAdd(l,{at});
}
const pnText=s=>{s=String(s||'').trim();if(!s)return null;const u=/^https?:\/\/\S+$/i.test(s)&&linkUrl(s);return u?{k:'l',u,t:linkHas(u)?.lk.t||linkName(u)}:{k:'t',t:s.slice(0,5000),c:0,...(s.length>220?{w:320}:{})}};
/* Ghim từ chỗ khác trong app: vào bảng dùng gần nhất, không rời trang đang xem */
function pnFrom(l,back){
  const ids=pnAdd(l),b=pnBoard();toast(`Đã ghim lên "${b.bd.n}"`,()=>{pnPut(ids.map(id=>[id,null]));back?.();pnDraw()},['Mở bảng',()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());pnGo(ids[0])}]);
}
function pnGo(id){const r=pnRec(id);if(!r||!D.days.get(r.pi.b)||D.days.get(r.pi.b).del)return toast('Mục này không còn trên bảng.');pnDone();PN.b=r.pi.b;PN.sel=new Set([id]);pnKeep();show('pin');pnShowAll([id])}
/* ---- Vẽ mặt bàn ---- */
function pnView(){
  const g=$('#pnstage');$('#pnworld').style.transform=`translate(${PN.x}px,${PN.y}px) scale(${PN.k})`;let s=30*PN.k;while(s<18)s*=2;g.style.setProperty('--gx',PN.x+'px');g.style.setProperty('--gy',PN.y+'px');g.style.setProperty('--gs',s+'px');g.style.setProperty('--ik',1/PN.k);$('#pnpct').textContent=Math.round(PN.k*100)+'%';
  if(PN.b){PN.views[PN.b]=[Math.round(PN.x),Math.round(PN.y),Math.round(PN.k*1000)/1000];clearTimeout(PN.vt);PN.vt=setTimeout(pnKeep,400)}pnBar();
}
function pnZoom(k,cx,cy){const g=$('#pnstage');cx??=g.clientWidth/2;cy??=g.clientHeight/2;k=Math.max(.15,Math.min(3,k));PN.x=cx-(cx-PN.x)*k/PN.k;PN.y=cy-(cy-PN.y)*k/PN.k;PN.k=k;pnView()}
function pnFit(ids){
  const g=$('#pnstage'),W=g.clientWidth,H=g.clientHeight,l=pnOf(PN.b).filter(r=>!ids||ids.includes(r.id)).map(pnBox);if(!W)return;if(!l.length){PN.k=1;PN.x=W/2;PN.y=(H-70)/2;return pnView()}
  const b=pnHug(l),k=Math.max(.15,Math.min(ids?1.6:1,(W-48)/(b[2]-b[0]),(H-130)/(b[3]-b[1])));PN.k=k;PN.x=W/2-(b[0]+b[2])/2*k;PN.y=(H-74)/2-(b[1]+b[3])/2*k+4;pnView();
}
function pnShowAll(ids){ // kéo khung vừa đủ để thấy các thứ này, chừa thanh dưới và bàn phím ảo
  const l=ids.map(pnRec).filter(Boolean);if(!l.length||!pnOn())return;const g=$('#pnstage'),q=g.getBoundingClientRect(),v=window.visualViewport,vb=v?v.offsetTop+v.height:innerHeight,low=vb<q.bottom-40,W=q.width,H=Math.max(120,Math.min(q.height,vb-q.top)-(low?10:84)),b=pnHug(l.map(pnBox)),m=16,T=60;
  if((b[2]-b[0])*PN.k>W-2*m||(b[3]-b[1])*PN.k>H-T)if(l.length>1)return pnFit(ids);
  const x=b[0]*PN.k+PN.x,y=b[1]*PN.k+PN.y,x2=b[2]*PN.k+PN.x,y2=b[3]*PN.k+PN.y;if(x<m||x2-x>W-2*m)PN.x+=m-x;else if(x2>W-m)PN.x-=x2-W+m;if(y<T||y2-y>H-T)PN.y+=T-y;else if(y2>H)PN.y-=y2-H;pnView();
}
function pnInkPic(k,w){const e=document.createElement('canvas'),R=Math.min(3,2*w/k.w,3000/Math.max(k.w,k.h));e.width=Math.max(1,k.w*R);e.height=Math.max(1,k.h*R);paint(e.getContext('2d'),k.s,R);return e}
function pnNotePic(n){ // trang đầu có viết tay thì vẽ lại thu nhỏ
  const p=n.pages.find(p=>D.ink.get(p.id)?.s.some(s=>!isObj(s)));if(!p)return null;const l=D.ink.get(p.id).s.filter(s=>!isObj(s)),b=bounds(l),x=Math.max(0,b[0]-20),y=Math.max(0,b[1]-20),w=Math.max(500,b[2]-x+20),h=Math.min(w*.7,b[3]-y+20),e=document.createElement('canvas'),R=500/w;e.width=500;e.height=Math.max(1,h*R);paint(e.getContext('2d'),l.map(s=>({...s,p:s.p.map((v,i)=>i%3===0?v-x:i%3===1?v-y:v)})),R);return e;
}
const pnSig=r=>{const p=r.pi,{x,y,z,b,...o}=p;let s=p.k==='h'?r.u+'':JSON.stringify(o);if(p.k==='i')s+=!!imgData(p.g);if(p.k==='n'){const n=D.notes.get(p.n);s+=n?.del?'x':n?.u+'.'+n?.pages.map(q=>D.ink.get(q.id)?.u||0).join()}return s+(PN.ed===r.id)};
function pnFill(e,r){
  const p=r.pi;e.className='pn pn-'+p.k;e.style.width=p.w+'px';e.style.height=p.k==='i'?(p.h||p.w)+'px':'';e.style.minHeight=p.k==='t'&&p.h?p.h+'px':'';e.style.background='';let lab='';
  if(p.k==='t'){e.style.background=PNC[p.c]||PNC[0];lab='Giấy ghi: '+(p.t||'trống').slice(0,80);
    if(PN.ed===r.id){const t=document.createElement('textarea');t.value=p.t||'';t.maxLength=5000;t.rows=1;t.placeholder='Viết ý tưởng vào đây';t.setAttribute('aria-label','Chữ trên giấy ghi');e.replaceChildren(t);return}e.innerHTML=`<p>${esc(p.t)}</p>`}
  else if(p.k==='i'){const d=imgData(p.g);lab='Ảnh';e.innerHTML=d?`<img src="${esc(d)}" alt="" draggable="false">`:'<p class="mut">Ảnh chưa tải về máy này</p>'}
  else if(p.k==='h'){lab='Nét viết tay';e.replaceChildren(pnInkPic(p.ink,p.w))}
  else if(p.k==='q'){lab='Đoạn sách: '+p.t.slice(0,80);e.innerHTML=`<blockquote>${esc(p.t)}</blockquote><small>${icn('book')}<span>${esc(p.s)}</span></small>`}
  else if(p.k==='l'){const h=linkHost(p.u);lab='Link: '+p.t;e.innerHTML=`<i class="lav c${[...h].reduce((s,c)=>s+c.charCodeAt(0),0)%5}" aria-hidden="true">${esc((h[0]||'?').toUpperCase())}</i><span><b>${esc(p.t||h)}</b><small>${esc(h)}</small></span>`}
  else{const n=D.notes.get(p.n);if(!n||n.del){lab='Ghi chú đã xoá';e.innerHTML=`<b>${esc(p.t||'Ghi chú')}</b><p class="mut">${n?'Ghi chú này đã bị xoá.':'Ghi chú chưa tải về máy này.'}</p>`}
    else if(n.lk){lab=plainName(n);e.innerHTML=`<small>${icn('lock')}<span>${esc(D.books.get(n.book)?.n||'Ghi chú')}</span></small><b>${esc(lab)}</b><p class="mut">Mở ra thì cần nhập mã.</p>`}
    else{const t=plainName(n),x=n.pages.map(pageText).join('\n').trim().split('\n').filter(l=>l.trim()&&l.trim()!==t).slice(0,8).join('\n').slice(0,400),c=pnNotePic(n);lab='Ghi chú: '+t;e.innerHTML=`<small>${icn(isMind(n)?mindIc(n):'note')}<span>${esc(D.books.get(n.book)?.n||'Ghi chú')}</span></small><b>${esc(t)}</b>${x?`<p>${esc(x)}</p>`:''}`;if(c)e.append(c)}}
  e.setAttribute('aria-label',lab);
}
function pnDraw(){
  if(!pnOn())return;const b=pnBoard(),l=b?pnOf(b.id):[],w=$('#pnworld'),ids=new Set(l.map(r=>r.id));for(const [id,e] of PN.els)if(!ids.has(id)){e.remove();PN.els.delete(id);PN.box.delete(id);PN.sel.delete(id)}
  const live=PN.st?.on&&PN.st.k!=='pan'?PN.st:null;
  l.forEach((r,i)=>{let e=PN.els.get(r.id);if(!e){e=document.createElement('div');e.tabIndex=0;e.dataset.i=r.id;e.setAttribute('role','group');PN.els.set(r.id,e);w.append(e)}const s=pnSig(r);if(e._s!==s&&!(PN.ed===r.id&&e.querySelector('textarea'))){pnFill(e,r);e._s=s}
    if(!live?.ids?.includes(r.id)){e.style.left=r.pi.x+'px';e.style.top=r.pi.y+'px'}e.style.zIndex=i+1;e.classList.toggle('on',PN.sel.has(r.id));if(r.pi.k==='h')e.classList.toggle('bare',pnBare(pnBox(r)))});
  for(const r of l)if(!'ih'.includes(r.pi.k))PN.box.set(r.id,PN.els.get(r.id).offsetHeight);
  $('#pnname span').textContent=b?.bd.n||'Bảng ý tưởng';$('#pnempty').hidden=l.length>0;const h=pnHist();$('#pnun').disabled=!h.u.length;$('#pnre').disabled=!h.r.length;pnTools();pnBar();
}
const pnSoon=()=>{PN.raf||=requestAnimationFrame(()=>{PN.raf=0;pnDraw()})},pnChanged=()=>{if(pnOn())pnSoon()};
function renderPin(){
  const b=pnBoard();pnDraw();const g=$('#pnstage');if(!g.clientWidth)return;const v=b&&PN.views[b.id];if(!v)pnFit();else{[PN.x,PN.y,PN.k]=v;const q=[-PN.x/PN.k,-PN.y/PN.k,(g.clientWidth-PN.x)/PN.k,(g.clientHeight-PN.y)/PN.k],l=pnOf(b.id).map(pnBox);l.length&&!l.some(x=>pnMeet(x,q))?pnFit():pnView()} // máy khác cỡ mà không thấy gì thì đưa về giữa
}
/* ---- Thanh của thứ đang chọn ---- */
function pnBar(){
  const e=$('#pnbar'),l=[...PN.sel].map(pnRec).filter(Boolean),mv=PN.st?.on&&PN.st.k!=='pan';e.hidden=!l.length||mv||!!PN.pinch||PN.pen;$('#pnrs').hidden=e.hidden||l.length>1||!!PN.ed;if(!l.length||mv)return;
  const one=l.length===1&&l[0],p=one?.pi,all=l.every(r=>r.pi.k==='t'),key=l.map(r=>r.id+(r.pi.c??'')).join()+!!PN.ed;
  if(e._k!==key){e._k=key;const bt=(a,t,i,c='')=>`<button class="ib ${c}" data-a="${a}" title="${t}" aria-label="${t}">${icn(i)}</button>`;
    e.innerHTML=`${one?p.k==='t'?PN.ed?'':'<button class="pill" data-a="edit">Sửa</button>':'nql'.includes(p.k)?'<button class="pill" data-a="open">Mở</button>':p.k==='i'?'<button class="pill" data-a="open">Xem to</button>':'':`<b>${l.length} thứ</b><button class="pill" data-a="tidy">Xếp gọn</button>`}${all?`<span class="pnc">${PNC.map((c,i)=>`<button data-c="${i}" style="--c:${c}" aria-label="Màu ${i+1}" aria-pressed="${l.every(r=>(r.pi.c||0)===i)}"></button>`).join('')}</span>`:''}${PN.ed?'<button class="pill" data-a="done">Xong</button>':bt('dup','Nhân đôi','dup')+(one&&p.k!=='h'?bt('back','Đưa xuống dưới','pnback'):'')+bt('del','Xoá','trash','bad')}`}
  const g=$('#pnstage'),b=pnHug(l.map(pnBox)),W=g.clientWidth,H=g.clientHeight,x=b[0]*PN.k+PN.x,x2=b[2]*PN.k+PN.x,y=b[1]*PN.k+PN.y,y2=b[3]*PN.k+PN.y,h=e.offsetHeight,bw=e.offsetWidth;
  e.style.left=Math.max(8,Math.min(W-bw-8,(x+x2-bw)/2))+'px';e.style.top=(y>h+16?Math.min(y-h-14,H-h-90):y2+14+h<H-80?y2+14:Math.max(8,Math.min(H-h-90,y+8)))+'px';const s=$('#pnrs').style;s.left=x2+'px';s.top=y2+'px';
}
function pnTools(){
  const e=$('#pntools');e.classList.toggle('pen',PN.pen);$('#pnstage').classList.toggle('draw',PN.pen);$('#pnmany').setAttribute('aria-pressed',PN.many);
  $('#pnpens').innerHTML=PN.pen?`<span class="pnc">${PNS.map((c,i)=>`<button data-pc="${i}" style="--c:${c}" aria-label="Màu bút ${i+1}" aria-pressed="${!PN.er&&PN.c===i}"></button>`).join('')}</span>${PNW.map((w,i)=>`<button class="ib" data-pw="${i}" title="${i?'Nét đậm':'Nét mảnh'}" aria-label="${i?'Nét đậm':'Nét mảnh'}" aria-pressed="${PN.wd===i}"><i class="pnw" style="height:${i?7:3}px"></i></button>`).join('')}<button class="ib" data-pe title="Tẩy" aria-label="Tẩy" aria-pressed="${PN.er}">${icn('er')}</button><button class="btn pri" data-px>Xong</button>`:'';
}
/* ---- Gõ trên giấy ghi ---- */
const pnTa=()=>PN.ed&&PN.els.get(PN.ed)?.querySelector('textarea');
const pnGrow=t=>{t.style.height='0';t.style.height=t.scrollHeight+'px';PN.box.set(PN.ed,PN.els.get(PN.ed).offsetHeight)};
function pnEdit(id,fresh){
  if(PN.ed===id)return;pnDone();const r=pnRec(id);if(r?.pi.k!=='t')return;PN.pre=fresh?[[id,null]]:pnSnap([id]);PN.fresh=!!fresh;PN.ed=id;PN.sel=new Set([id]);pnDraw();const t=pnTa();if(PN.k<.7||PN.k>1.8){const b=pnBox(r),g=$('#pnstage');PN.k=1;PN.x=g.clientWidth/2-(b[0]+b[2])/2;PN.y=g.clientHeight*.3-b[1]}
  t.focus({preventScroll:true});t.setSelectionRange(t.value.length,t.value.length);pnGrow(t);pnShowAll([id]);
}
function pnDone(){
  const id=PN.ed;if(!id)return;const t=pnTa(),r=pnRec(id);PN.ed=null;if(r&&t&&r.pi.t!==t.value){r.pi.t=t.value;save('days',r)}
  if(r&&PN.fresh&&!r.pi.t.trim()){r.del=1;save('days',r);PN.sel.delete(id)}else pnPush(PN.pre);pnDraw();
}
const pnNew=(at,pen)=>{pnDone();const [id]=pnAdd([{k:'t',t:'',c:PN.last||0,...(pen?{w:260,h:190}:{})}],{at,quiet:!pen});if(!pen)pnEdit(id,true)}; // cầm bút mà thêm giấy thì để trống cho viết tay
/* ---- Nét viết ---- */
const pnAbs=p=>{const k=p.w/p.ink.w;return p.ink.s.map(s=>map(s,k,0,0,p.x,p.y))};
const pnHost=b=>{const x=(b[0]+b[2])/2,y=(b[1]+b[3])/2;return pnOf(PN.b).filter(r=>r.pi.k!=='h').findLast(r=>{const q=pnBox(r);return x>q[0]&&x<q[2]&&y>q[1]&&y<q[3]})?.id||''};
const pnBare=b=>document.documentElement.dataset.th==='toi'&&!'ti'.includes(pnRec(pnHost(b))?.pi.k||'-'); // bản tối: nét nằm trên nền tối
const pnInkOf=l=>{const [a,b,c,d]=bounds(l),x=r1(a-3),y=r1(b-3),w=r1(c-a+6),h=r1(d-b+6);return {x,y,w,ink:{w,h,s:l.map(s=>map(s,1,0,0,-x,-y))}}};
function pnInk(s){ // nét viết liền nhau gom thành một cụm để kéo được cả cụm
  if(!pnBoard())pnMake('Bảng ý tưởng');const b=bounds([s]),host=pnHost(b),L=PN.ink,r=L&&pnRec(L.id),now=Date.now(),join=r&&r.pi.b===PN.b&&now-L.t<4000&&L.host===host&&r.pi.ink.s.length<200&&pnMeet(b,pnBox(r),70),id=join?r.id:'pi'+uid();
  pnDo([id],()=>{const l=join?[...pnAbs(r.pi),s]:[s],o={...pnInkOf(l),o:pnIn(bounds(l))};if(join)pnSet(id,o);else save('days',{id,c:now,pi:{b:PN.b,k:'h',z:pnTop(),...o}})});PN.ink={id,t:now,host};
}
const pnInkHit=(x,y,rad)=>pnOf(PN.b).filter(r=>r.pi.k==='h').findLast(r=>{const b=pnBox(r);return x>b[0]-rad&&x<b[2]+rad&&y>b[1]-rad&&y<b[3]+rad&&pnAbs(r.pi).some(s=>hits(s,x,y,rad))});
function pnRub(x,y,d){const rad=9/PN.k;for(const r of pnOf(PN.b))if(r.pi.k==='h'){const b=pnBox(r);if(x<b[0]-rad||x>b[2]+rad||y<b[1]-rad||y>b[3]+rad)continue;const l=pnAbs(r.pi),o=l.filter(s=>!hits(s,x,y,rad));if(o.length===l.length)continue;if(!d.pre.has(r.id))d.pre.set(r.id,pnSnap([r.id])[0]);if(o.length)pnSet(r.id,pnInkOf(o));else{r.del=1;save('days',r)}pnDraw()}}
function pnLive(){const e=$('#pnlive'),g=$('#pnstage'),R=Math.min(2,devicePixelRatio||1),W=g.clientWidth,H=g.clientHeight,s=PN.st?.s;if(e.width!==Math.round(W*R)||e.height!==Math.round(H*R)){e.width=Math.round(W*R);e.height=Math.round(H*R)}wipe(e);if(s)paint(e.getContext('2d'),[map(s,PN.k,0,0,PN.x,PN.y)],R)}
/* ---- Thao tác ---- */
const pnName=l=>l.length>1?`${l.length} thứ trên bảng`:({t:'giấy ghi này',i:'ảnh này',n:'ghi chú này khỏi bảng',q:'đoạn sách này khỏi bảng',l:'link này khỏi bảng',h:'nét viết này'})[l[0].pi.k];
function pnDel(){
  pnDone();const l=[...PN.sel].map(pnRec).filter(Boolean);if(!l.length)return;const ids=pnRide([...PN.sel]);sure(pnName(l),l.some(r=>r.pi.k==='n')?'Ghi chú gốc trong sổ vẫn còn.':'',()=>{const had=pnSnap(ids);pnDo(ids,()=>{for(const id of ids){const r=pnRec(id);if(r){r.del=1;save('days',r)}}PN.sel.clear()});toast(l.length>1?`Đã xoá ${l.length} thứ.`:'Đã xoá khỏi bảng.',()=>{pnPut(had);pnDraw()})});
}
function pnDup(){pnDone();const ids=pnRide([...PN.sel]);if(!ids.length)return;let z=pnTop();const out=[],to=new Map(ids.map(id=>[id,'pi'+uid()]));for(const id of ids){const r=pnRec(id),n={id:to.get(id),c:Date.now(),pi:structuredClone(r.pi)};if(n.pi.o)n.pi.o=to.get(n.pi.o)||'';n.pi.x+=28;n.pi.y+=28;n.pi.z=z++;save('days',n);out.push(n.id)}pnPush(out.map(id=>[id,null]));PN.sel=new Set(out);pnDraw()}
function pnTidy(){ // xếp thành các cột, giữ thứ tự từ trên xuống, trái sang phải
  const l=[...PN.sel].map(pnRec).filter(r=>r&&r.pi.k!=='h'),solo=l.length?l:[...PN.sel].map(pnRec);if(solo.length<2)return;const B=new Map(solo.map(r=>[r.id,pnBox(r)])),b=pnHug([...B.values()]),ids=pnRide(solo.map(r=>r.id)),n=Math.max(1,Math.round(Math.sqrt(solo.length*1.3))),cw=Math.max(...solo.map(r=>r.pi.w))+22,col=Array(n).fill(b[1]);
  const ride=new Map(solo.map(r=>[r.id,pnRide([r.id])]));pnDo(ids,()=>{const did=new Set(solo.map(r=>r.id));for(const r of solo.sort((p,q)=>Math.round((B.get(p.id)[1]-B.get(q.id)[1])/90)||B.get(p.id)[0]-B.get(q.id)[0])){const q=B.get(r.id),i=col.indexOf(Math.min(...col)),dx=b[0]+i*cw-q[0],dy=col[i]-q[1];col[i]+=q[3]-q[1]+22;pnSet(r.id,{x:r.pi.x+dx,y:r.pi.y+dy});for(const id of ride.get(r.id))if(!did.has(id)){did.add(id);const o=pnRec(id).pi;pnSet(id,{x:o.x+dx,y:o.y+dy})}}});pnShowAll(ids);
}
function pnOpen(id){
  const p=pnRec(id)?.pi;if(!p)return;if(p.k==='t')return pnEdit(id);if(p.k==='i')return pnFit([id]);if(p.k==='l'){const u=linkUrl(p.u);if(u){const e=document.createElement('a');e.href=u;e.target='_blank';e.rel='noopener noreferrer';document.body.append(e);e.click();e.remove()}return}
  if(p.k==='n'){const n=D.notes.get(p.n);if(!n||n.del)return toast('Ghi chú này không còn nữa.');show('note');return openNote(n.id)}
  if(p.k==='q'){const d=D.docs.get(p.d);if(!d||d.del)return toast('Sách này không còn trong app, đoạn trích vẫn giữ ở đây.');askOpen({k:'book',id:p.d,i:p.i,q:p.t,at:p.at})}
}
const pnAct={edit:()=>pnEdit([...PN.sel][0]),open:()=>pnOpen([...PN.sel][0]),done:()=>pnDone(),dup:pnDup,del:pnDel,tidy:pnTidy,back(){const id=[...PN.sel][0];pnDo([id],()=>pnSet(id,{z:Math.min(...pnOf(PN.b).map(r=>r.pi.z))-1}))}};
function pnMenu(at){
  pnDone();const l=pnBoards(),b=pnBoard(),go=id=>{PN.b=id;PN.sel.clear();PN.ink=null;pnKeep();renderPin()};
  menu(at,[...l.map(r=>[r.bd.n,()=>go(r.id),r===b?'on':'']),['+ Bảng mới',()=>ask('Tên bảng mới','',n=>go(pnMake(n.slice(0,80)).id))],...(b?[['Đổi tên bảng',()=>ask('Tên bảng',b.bd.n,n=>{const r=D.days.get(b.id);r.bd={...r.bd,n:n.slice(0,80)};save('days',r);pnDraw()})],['Xoá bảng',()=>{const its=pnOf(b.id);sure(`bảng ${cutName(b.bd.n)}`,its.length?`${its.length} thứ trên bảng cũng bị xoá. Ghi chú và sách gốc vẫn còn.`:'',()=>{const set=v=>{for(const r of [b,...its]){const o=D.days.get(r.id);if(v)o.del=1;else delete o.del;save('days',o)}};set(1);go(pnBoards()[0]?.id||null);toast(`Đã xoá "${b.bd.n}"`,()=>{set(0);go(b.id)})})},'bad']]:[])]);
}
/* ---- Chọn ghi chú, đoạn sách, link có sẵn ---- */
function pnPick(k){
  pnDone();const l=k==='n'?live('notes').sort((a,b)=>b.u-a.u).map(n=>({t:plainName(n),s:`${D.books.get(n.book)?.n||''} · ${n.pages.length} trang`,p:{k:'n',n:n.id,t:plainName(n).slice(0,200)}}))
    :k==='q'?docs().flatMap(d=>(d.marks||[]).filter(m=>!m.del&&m.q).map(m=>{const s=`${d.t.length>60?d.t.slice(0,60).replace(/\s+\S*$/,'')+'…':d.t}, ${d.type==='epub'?'phần':'tr.'} ${m.i}`;return {t:m.q,s,u:m.u||0,p:{k:'q',t:m.q.slice(0,3000),d:d.id,i:m.i,...(Number.isFinite(m.at)?{at:m.at}:{}),s}}})).sort((a,b)=>b.u-a.u)
    :linkRecs().sort((a,b)=>b.c-a.c).map(r=>({t:r.lk.t,s:linkHost(r.lk.u),p:{k:'l',u:r.lk.u,t:r.lk.t}}));
  PN.pk={k,l,on:new Set};$('#pnpt').textContent={n:'Ghim ghi chú nào?',q:'Ghim đoạn sách nào?',l:'Ghim link'}[k];$('#pnurl').hidden=k!=='l';$('#pnurl').reset();$('#pnpq').value='';$('#pnpq').hidden=l.length<7;pnList();$('#pndlg').showModal();if(k==='l')$('#pnurl').u.focus();
}
function pnList(){
  const {k,l,on}=PN.pk,q=foldS($('#pnpq').value).trim(),v=l.map((x,i)=>[x,i]).filter(([x])=>!q||q.split(/\s+/).every(t=>foldS(x.t+' '+x.s).includes(t))).slice(0,120);
  $('#pnpl').innerHTML=v.map(([x,i])=>`<button type="button" data-n="${i}" aria-pressed="${on.has(i)}"><span><b>${esc(x.t.length>220?x.t.slice(0,220)+'…':x.t)}</b><small>${esc(x.s)}</small></span>${icn('check')}</button>`).join('')||`<p class="empty">${l.length?'Không tìm thấy.':{n:'Chưa có ghi chú nào.',q:'Chưa có đoạn nào. Mở sách, chọn một đoạn rồi tô màu, hoặc bấm Ghim để đưa thẳng lên bảng.',l:'Chưa lưu link nào. Dán địa chỉ vào ô phía trên.'}[k]}</p>`;
  const b=$('#pnpok');b.hidden=!l.length;b.disabled=!on.size;b.textContent=on.size>1?`Ghim ${on.size} mục`:'Ghim';
}
/* Đưa một mục của Hộp chờ lên bảng */
function capPin(r){
  const c=r.cap,l=[],p=pnText(capUrl(c)&&c.x.trim()===capUrl(c)?capUrl(c):c.x);if(p)l.push(p);for(const id of c.img||[]){const o=D.ink.get(id);if(imgData(id))l.push(pnImgP(id,o.w||1000,o.h||1000))}
  if(c.ink?.s.length){const {x,y,...o}=pnInkOf(c.ink.s);l.push({k:'h',...o})}if(!l.length)return;capDel(r,1);pnFrom(l,()=>capDel(r,0));
}
function initPin(){
  try{const v=JSON.parse(localStorage.getItem('bangghim')||'{}');PN.b=typeof v.b==='string'?v.b:null;PN.c=PNS[v.c]?v.c:0;PN.wd=v.w?1:0;for(const k in v.v||{})if(okL(v.v[k],Number.isFinite)&&v.v[k].length===3&&v.v[k][2]>0)PN.views[k]=v.v[k]}catch{}
  const T=(a,t,i)=>`<button data-t="${a}">${icn(i)}<span>${t}</span></button>`;
  $('#pinpage').innerHTML=`<header id="pnhead"><button id="pnname" aria-haspopup="true" title="Đổi bảng"><span></span>${icn('right')}</button><button class="ib" id="pnun" title="Hoàn tác" aria-label="Hoàn tác">${icn('undo')}</button><button class="ib" id="pnre" title="Làm lại" aria-label="Làm lại">${icn('redo')}</button><div class="zoom"><button class="ib" data-z="out" aria-label="Thu nhỏ">${icn('minus')}</button><span id="pnpct"></span><button class="ib" data-z="in" aria-label="Phóng to">${icn('plus')}</button><button class="ib" data-z="fit" title="Xem cả bảng" aria-label="Xem cả bảng">${icn('crop')}</button></div></header>
  <section id="pnstage" tabindex="-1" aria-label="Mặt bàn"><div id="pnworld"></div><canvas id="pnlive" aria-hidden="true"></canvas><div id="pnrect" hidden></div><div id="pnempty"><svg class="bun" aria-hidden="true"><use href="#i-bunny"/></svg><p>Mặt bàn đang trống. Bấm một nút bên dưới, thả ảnh vào đây, hoặc cầm bút viết thẳng lên bàn.</p></div><button id="pnrs" aria-label="Kéo để đổi cỡ" hidden></button><div id="pnbar" role="toolbar" aria-label="Thứ đang chọn" hidden></div></section>
  <div id="pntools" role="toolbar" aria-label="Thêm vào bảng">${T('t','Giấy ghi','pnpaper')}${T('pen','Viết','pen')}${T('i','Ảnh','img')}${T('n','Ghi chú','note')}${T('q','Đoạn sách','book')}${T('l','Link','link')}<button data-t="many" id="pnmany" aria-pressed="false">${icn('lasso')}<span>Chọn nhiều</span></button><div id="pnpens"></div></div><input type="file" id="pnfile" accept="image/*" multiple hidden>`;
  document.body.insertAdjacentHTML('beforeend',`<dialog id="pndlg" aria-labelledby="pnpt"><h2 id="pnpt"></h2><form id="pnurl" novalidate><input name="u" inputmode="url" placeholder="Dán link vào đây" aria-label="Địa chỉ link" autocomplete="off"><button class="btn pri">Ghim link này</button></form><input id="pnpq" type="search" placeholder="Tìm" aria-label="Tìm"><div id="pnpl"></div><div class="acts"><button type="button" class="btn pri" id="pnpok">Ghim</button></div></dialog>`);
  const page=$('#pinpage'),g=$('#pnstage'),P=PN.pts,at=v=>{const r=g.getBoundingClientRect();return [v.clientX-r.left,v.clientY-r.top]},wd=([x,y])=>[(x-PN.x)/PN.k,(y-PN.y)/PN.k],press=v=>v.pointerType==='pen'?Math.round((v.pressure||.5)*100)/100:.5;
  const drop=()=>{const d=PN.st;PN.st=null;$('#pnrect').hidden=true;if(d?.s)pnLive();if(d?.pre?.size)pnPush([...d.pre.values()]);if(d?.on)pnDraw()};
  g.addEventListener('pointerdown',v=>{
    if(v.target.closest('#pnbar,textarea'))return;const pen=v.pointerType==='pen',tch=v.pointerType==='touch';if(pen)PN.saw=true;if(tch&&PN.st?.pen)return; // đang viết bằng bút thì bỏ qua lòng bàn tay
    PN.tap=null;closePop();if(tch){P.set(v.pointerId,at(v));if(P.size===2){drop();const [a,b]=[...P.values()];PN.pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,k:PN.k,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2};return pnBar()}if(P.size>2)return}
    if(PN.st){if(!pen)return;drop()}if(v.button===2&&!pen)return;const q=at(v),[x,y]=wd(q),d={id:v.pointerId,pen,x:q[0],y:q[1],wx:x,wy:y,ox:PN.x,oy:PN.y,slop:v.pointerType==='mouse'?4:9,on:false};
    if(v.target.closest('#pnrs')){const id=[...PN.sel][0],r=pnRec(id);PN.st={...d,k:'size',i:id,p:{...r.pi},b:pnBox(r),slop:1};g.setPointerCapture(v.pointerId);return}
    const hit=pnInkHit(x,y,(tch?14:8)/PN.k)?.id||v.target.closest('.pn')?.dataset.i,er=pen&&!!(v.buttons&34);
    if(er||PN.pen&&!(tch&&PN.saw)&&v.button!==1||pen&&!hit){pnDone();if(er||PN.pen&&PN.er){PN.st={...d,k:'er',on:true,pre:new Map};pnRub(x,y,PN.st)}else{PN.st={...d,k:'ink',on:true,s:{c:PNS[PN.c],w:PNW[PN.wd]*Math.max(1,.8/PN.k),p:[r1(x),r1(y),press(v)]}};$('#pnlive').classList.toggle('bare',pnBare([x,y,x,y]));pnLive()}try{g.setPointerCapture(v.pointerId)}catch{}return pnBar()}
    if(v.button===1)v.preventDefault();PN.st={...d,k:v.button===1||PN.pen?'pan':hit?'drag':PN.many||v.shiftKey?'box':'pan',i:hit,add:v.shiftKey||PN.many}});
  g.addEventListener('pointermove',v=>{
    if(P.has(v.pointerId))P.set(v.pointerId,at(v));const z=PN.pinch;if(z){if(P.size<2)return;const [a,b]=[...P.values()],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;PN.x+=x-z.x;PN.y+=y-z.y;z.x=x;z.y=y;return pnZoom(z.k*Math.hypot(a[0]-b[0],a[1]-b[1])/z.d,x,y)}
    const d=PN.st;if(!d||d.id!==v.pointerId)return;const q=at(v);
    if(d.k==='ink'){for(const c of v.getCoalescedEvents?.().length?v.getCoalescedEvents():[v]){const [x,y]=wd(at(c));d.s.p.push(r1(x),r1(y),press(c))}return pnLive()}if(d.k==='er')return pnRub(...wd(q),d);
    const dx=q[0]-d.x,dy=q[1]-d.y;if(!d.on){if(Math.hypot(dx,dy)<d.slop)return;d.on=true;try{g.setPointerCapture(v.pointerId)}catch{}if(d.k!=='pan')pnDone();if(d.k==='drag'){if(!pnRec(d.i)){PN.st=null;return}if(!PN.sel.has(d.i)){PN.sel=new Set(d.add?[...PN.sel,d.i]:[d.i]);pnDraw()}d.ids=pnRide([...PN.sel]);d.from=d.ids.map(id=>[id,pnRec(id).pi.x,pnRec(id).pi.y]);for(const id of d.ids)PN.els.get(id)?.classList.add('lift')}pnBar()}
    if(d.k==='pan'){PN.x=d.ox+dx;PN.y=d.oy+dy;return pnView()}
    if(d.k==='drag'){d.dx=Math.round(dx/PN.k);d.dy=Math.round(dy/PN.k);for(const [id,x,y] of d.from){const e=PN.els.get(id);if(e){e.style.left=x+d.dx+'px';e.style.top=y+d.dy+'px'}}return}
    if(d.k==='box'){const s=$('#pnrect');s.hidden=false;s.style.cssText=`left:${Math.min(d.x,q[0])}px;top:${Math.min(d.y,q[1])}px;width:${Math.abs(dx)}px;height:${Math.abs(dy)}px`;d.q=wd(q);return}
    if(d.k==='size'){const p=d.p,e=PN.els.get(d.i),w=Math.round(Math.max(p.k==='h'?20:p.k==='i'?60:140,Math.min(1600,p.w+dx/PN.k)));if(!e)return;d.o={w};if(p.k==='i')d.o.h=Math.round(w*(p.h||p.w)/p.w);if(p.k==='t')d.o.h=Math.round(Math.max(60,d.b[3]-d.b[1]+dy/PN.k));if(p.k==='h')return e.firstChild.style.width=w+'px',e.style.width=w+'px';e.style.width=w+'px';if(d.o.h)e.style[p.k==='t'?'minHeight':'height']=d.o.h+'px'}});
  const up=v=>{
    const had=P.delete(v.pointerId);if(PN.pinch){if(P.size<2){PN.pinch=null;pnBar()}return}const d=PN.st;if(!d||d.id!==v.pointerId)return;const ok=v.type==='pointerup';PN.st=null;$('#pnrect').hidden=true;
    if(d.k==='ink'){pnLive();const b=bounds([d.s]);if(!ok)return pnDraw();if(!PN.pen&&Math.max(b[2]-b[0],b[3]-b[1])<6/PN.k+d.s.w){PN.sel.clear();return pnDraw()}PN.sel.clear();return pnInk(d.s)} // chạm bút lên bàn trống chỉ là bỏ chọn
    if(d.k==='er'){pnPush([...d.pre.values()]);return pnDraw()}if(!d.on){if(ok&&d.k!=='size')PN.tap={i:d.i,add:d.add,at:[d.wx,d.wy]};return}
    if(d.k==='drag'){for(const id of d.ids)PN.els.get(id)?.classList.remove('lift');if(ok&&d.dx!=null){let z=pnTop();pnDo(d.ids,()=>{for(const [id,x,y] of d.from){const r=pnRec(id);if(r)pnSet(id,{x:x+d.dx,y:y+d.dy,...(r.pi.k==='h'?{}:{z:z++})})}for(const id of d.ids){const r=pnRec(id);if(r?.pi.k==='h'&&!d.ids.includes(r.pi.o))pnSet(id,{o:pnIn(pnBox(r))})}})}else pnDraw()}
    else if(d.k==='box'&&d.q){const b=[Math.min(d.wx,d.q[0]),Math.min(d.wy,d.q[1]),Math.max(d.wx,d.q[0]),Math.max(d.wy,d.q[1])];PN.sel=new Set([...(v.shiftKey?PN.sel:[]),...pnOf(PN.b).filter(r=>pnMeet(pnBox(r),b)).map(r=>r.id)]);pnDraw()}
    else if(d.k==='size'){const e=PN.els.get(d.i);if(e)e._s='';if(ok&&d.o)pnDo([d.i],()=>pnSet(d.i,d.o));else pnDraw()}else pnDraw()};
  g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up);addEventListener('pointerup',v=>{if(!g.contains(v.target))up(v)});
  g.addEventListener('click',v=>{ // chạm một lần để chọn, chạm lần nữa để sửa hoặc mở
    const t=PN.tap;PN.tap=null;if(!t)return;if(!t.i){pnDone();PN.sel.clear();return pnDraw()}if(PN.ed===t.i)return;pnDone();if(!pnRec(t.i))return;
    if(t.add){PN.sel.has(t.i)?PN.sel.delete(t.i):PN.sel.add(t.i);return pnDraw()}if(PN.sel.size===1&&PN.sel.has(t.i))return pnOpen(t.i);PN.sel=new Set([t.i]);pnDraw()});
  g.addEventListener('dblclick',v=>{if(!PN.pen&&!v.target.closest('.pn,#pnbar,#pnrs')&&!pnInkHit(...wd(at(v)),10/PN.k))pnNew(wd(at(v)))});
  g.addEventListener('contextmenu',v=>{if(!v.target.closest('textarea'))v.preventDefault()});g.addEventListener('dragstart',v=>v.preventDefault());g.addEventListener('scroll',()=>{g.scrollLeft=g.scrollTop=0});
  g.addEventListener('wheel',v=>{const ta=v.target.closest('textarea');if(ta&&!v.ctrlKey)return;v.preventDefault();const u=v.deltaMode?18:1;if(v.ctrlKey||v.metaKey)return pnZoom(PN.k*Math.exp(-v.deltaY*u*(Math.abs(v.deltaY)<40?.01:.002)),...at(v));PN.x-=(v.shiftKey&&!v.deltaX?v.deltaY:v.deltaX)*u;PN.y-=(v.shiftKey&&!v.deltaX?0:v.deltaY)*u;pnView()},{passive:false});
  g.addEventListener('focusin',v=>{const e=v.target.closest('.pn');if(e&&e===v.target&&e.matches(':focus-visible')&&!PN.st&&!PN.sel.has(e.dataset.i)){PN.sel=new Set([e.dataset.i]);pnDraw();pnShowAll([e.dataset.i])}});
  g.addEventListener('input',v=>{const r=pnRec(PN.ed);if(!r||v.target!==pnTa())return;r.pi.t=v.target.value;save('days',r);pnGrow(v.target);pnShowAll([r.id])});
  g.addEventListener('focusout',v=>{if(v.target===pnTa()&&document.hasFocus()&&!v.relatedTarget?.closest?.('#pnbar'))setTimeout(()=>{if(PN.ed&&document.activeElement!==pnTa())pnDone()})});
  $('#pnbar').addEventListener('mousedown',v=>v.preventDefault()); // đang gõ mà bấm nút thì ô chữ không mất con trỏ
  $('#pnbar').addEventListener('click',v=>{const c=v.target.closest('[data-c]'),a=v.target.closest('[data-a]')?.dataset.a;if(c){PN.last=+c.dataset.c;const ids=[...PN.sel],set=()=>{for(const id of ids)pnSet(id,{c:PN.last})};if(PN.ed){set();PN.els.get(PN.ed).style.background=PNC[PN.last];pnBar()}else pnDo(ids,set)}else if(a)pnAct[a]()});
  $('#pnname').onclick=v=>pnMenu(v.currentTarget);$('#pnun').onclick=()=>pnUndo();$('#pnre').onclick=()=>pnUndo(1);$('#pnhead').addEventListener('click',v=>{const z=v.target.closest('[data-z]')?.dataset.z;if(z==='fit')pnFit();else if(z)pnZoom(PN.k*(z==='in'?1.25:.8))});
  $('#pntools').addEventListener('click',v=>{
    const q=s=>v.target.closest(s);let b;if(b=q('[data-pc]')){PN.c=+b.dataset.pc;PN.er=false;pnKeep();return pnTools()}if(b=q('[data-pw]')){PN.wd=+b.dataset.pw;PN.er=false;pnKeep();return pnTools()}if(q('[data-pe]')){PN.er=!PN.er;return pnTools()}if(q('[data-px]')){PN.pen=PN.er=false;return pnDraw()}
    const t=q('[data-t]')?.dataset.t;if(!t)return;if(t==='t')return pnNew(null,v.pointerType==='pen');pnDone();if(t==='pen'){PN.pen=true;PN.many=false;PN.sel.clear();return pnDraw()}if(t==='many'){PN.many=!PN.many;if(PN.many)toast('Chạm từng thứ, hoặc kéo một khung trên bàn để chọn nhiều.');return pnDraw()}if(t==='i')return $('#pnfile').click();pnPick(t)});
  $('#pnfile').onchange=v=>{const l=[...v.target.files];v.target.value='';pnImgs(l)};
  $('#pnurl').onsubmit=v=>{v.preventDefault();const f=$('#pnurl'),u=linkUrl(f.u.value);if(!u){toast('Địa chỉ này chưa đúng. Ví dụ: example.com/bai-viet');return f.u.focus()}$('#pndlg').close();pnAdd([{k:'l',u,t:linkHas(u)?.lk.t||linkName(u)}])};
  $('#pnpq').oninput=pnList;$('#pnpl').onclick=v=>{const i=v.target.closest('[data-n]')?.dataset.n;if(i==null)return;const o=PN.pk.on;o.has(+i)?o.delete(+i):o.add(+i);v.target.closest('[data-n]').setAttribute('aria-pressed',o.has(+i));const b=$('#pnpok');b.disabled=!o.size;b.textContent=o.size>1?`Ghim ${o.size} mục`:'Ghim'};
  $('#pnpok').onclick=()=>{const {l,on}=PN.pk;$('#pndlg').close();pnAdd([...on].map(i=>l[i].p))};
  page.addEventListener('dragover',v=>{const t=v.dataTransfer?.types||[];if(['Files','text/uri-list','text/plain'].some(k=>t.includes(k))){v.preventDefault();v.dataTransfer.dropEffect='copy'}});
  page.addEventListener('drop',v=>{const t=v.dataTransfer;if(!t||v.target.closest('textarea'))return;v.preventDefault();const p=wd(at(v)),f=[...t.files];if(f.length){if(!f.some(x=>/^image\//.test(x.type)))return toast('Bảng ghim nhận ảnh, chữ và link. Sách thì bạn thêm ở trang Ghi chú, mục Sách.');return pnImgs(f,p)}const x=pnText((t.getData('text/uri-list')||'').split(/\r?\n/).find(l=>l&&l[0]!=='#')||t.getData('text/plain'));if(x)pnAdd([x],{at:p})});
  const busy=v=>page.hidden||document.querySelector('dialog[open]')||v.target.closest?.('input,textarea,select,[contenteditable]');
  addEventListener('paste',v=>{if(busy(v))return;v.stopPropagation();const f=[...v.clipboardData?.files||[]].filter(f=>/^image\//.test(f.type));if(f.length){v.preventDefault();return pnImgs(f)}const x=pnText(v.clipboardData?.getData('text/plain'));if(x){v.preventDefault();pnAdd([x])}},true);
  addEventListener('keydown',v=>{
    if(page.hidden||v.isComposing)return;const k=v.key,mod=v.ctrlKey||v.metaKey,stop=()=>{v.preventDefault();v.stopPropagation()};if(PN.ed&&v.target===pnTa()){if(k==='Escape'||k==='Enter'&&mod){stop();const id=PN.ed;pnDone();PN.els.get(id)?.focus({preventScroll:true})}return}if(busy(v))return;
    if(mod&&k.toLowerCase()==='z'){stop();return pnUndo(v.shiftKey)}if(mod&&k.toLowerCase()==='y'){stop();return pnUndo(1)}if(mod&&k.toLowerCase()==='a'){stop();PN.sel=new Set(pnOf(PN.b).map(r=>r.id));return pnDraw()}if(mod&&k.toLowerCase()==='d'&&PN.sel.size){stop();return pnDup()}if(mod||v.altKey)return;
    if(k==='Escape'){if(!$('#pop').hidden)return closePop();if(PN.pen||PN.many){PN.pen=PN.er=PN.many=false}else PN.sel.clear();return pnDraw()}if(!PN.sel.size||v.target.closest('button'))return;
    if(k==='Delete'||k==='Backspace'){stop();pnDel()}else if(k==='Enter'&&PN.sel.size===1){stop();pnOpen([...PN.sel][0])}
    else if(k.startsWith('Arrow')){stop();const s=v.shiftKey?40:8,dx=k==='ArrowLeft'?-s:k==='ArrowRight'?s:0,dy=k==='ArrowUp'?-s:k==='ArrowDown'?s:0,ids=pnRide([...PN.sel]);pnDo(ids,()=>{for(const id of ids){const p=pnRec(id).pi;pnSet(id,{x:p.x+dx,y:p.y+dy})}})}},true);
  new ResizeObserver(()=>{const w=g.clientWidth,h=g.clientHeight;if(!w||page.hidden)return;if(PN.w&&(PN.w!==w)){PN.x+=(w-PN.w)/2;pnView()}PN.w=w;if(PN.ed)pnShowAll([PN.ed]);else pnBar()}).observe(g);
  window.visualViewport?.addEventListener('resize',()=>{if(PN.ed&&pnOn())pnShowAll([PN.ed])});
}
