/* ---- Giấy lật: tờ giấy dán một mép lên trang, chạm để lật ----
   Một đối tượng trong nét mực của trang: {k:'l', id, c: màu giấy, w:0, p:[x0,y0,0,x1,y1,0], ta, tb, sa, sb, a:[…], b:[…]}.
   Mặt a là mặt ngoài, b là phần giấu ở dưới. ta, tb là chữ gõ, sa, sb là {z,c,f} của chữ đó.
   a, b chứa nét bút, ảnh, sticker, ô chữ, toạ độ tính từ góc trên trái của tờ giấy.
   Đối tượng không bị sửa tại chỗ: đổi gì cũng tạo tờ mới rồi thay tờ cũ, nên hoàn tác dùng chung với nét bút.
   Đang mở hay đậy chỉ nhớ trong OPEN (như băng che), không lưu. */
const FSW=['#fff1a8','#ffd3df','#c6eeda','#cfe3fb','#e2d7fa','#ffdcb8'],FTOP=14,FROOM=48; // chừa mép dưới cho góc gấp và nút

const flSide=s=>OPEN.has(s.id)?'b':'a',flW=s=>s.p[3]-s.p[0],flH=s=>s.p[4]-s.p[1];
const flAt=(l,x,y)=>l.findLast(q=>q.k==='l'&&hits(q,x,y,0));
const flFold=(s,S)=>Math.min(44/S,flW(s)*.4,flH(s)*.45); // cạnh của góc gấp
const flCorner=(s,x,y,S)=>{const f=flFold(s,S);return x>s.p[3]-f&&y>s.p[4]-f};
const flStyle=(s,k)=>({z:k==='a'?Math.max(24,Math.min(40,flW(s)/12)):22,c:'#1b2140',f:'be',...s['s'+k]});
const flWith=(s,k,l)=>({...s,[k]:l});
const flFree=s=>s.k!=='l'&&s.k!=='m'&&s.k!=='tb'; // băng che, bảng và giấy lật khác không dán lên giấy lật được
const inkTexts=l=>(l||[]).flatMap(s=>s.k==='t'&&s.t?[{t:s.t}]:s.k==='g'?[{t:'Biểu đồ '+grText(s)}]:s.k==='tb'?tbText(s).map(t=>({t})):s.k==='l'?[s.ta,s.tb,...[...(s.a||[]),...(s.b||[])].map(q=>q.k==='g'?'Biểu đồ '+grText(q):q.k==='t'&&q.t)].filter(Boolean).map(t=>({t,l:1})):[]);
const flSeen=l=>l.flatMap(s=>s.k==='tb'?[s,...tbStrokes(s)]:s.k!=='l'?[s]:(s[flSide(s)]||[]).map(q=>map(q,1,0,0,s.p[0],s.p[1]))); // mặt đang thấy, tính theo toạ độ trang
const flPicked=(q,poly)=>{if(q.k==='t'||isPic(q)||q.k==='l')return inside((q.p[0]+q.p[3])/2,(q.p[1]+q.p[4])/2,poly);let n=0,m=0;for(let i=0;i<q.p.length;i+=3){m++;if(inside(q.p[i],q.p[i+1],poly))n++}return n>=m*.5};
function flScale(s,k){for(const f of ['a','b']){if(s[f])s[f]=s[f].map(q=>map(q,k,0,0,0,0));s['s'+f]={...flStyle(s,f),z:r1(flStyle(s,f).z*(s['s'+f]?.z?k:1))}}return s}
function flMin(s){let w=90,h=64;for(const q of [...(s.a||[]),...(s.b||[])]){const [,,c,d]=bounds([q]);w=Math.max(w,c);h=Math.max(h,d)}return [w,h]}
const flDone=new WeakMap; // tờ giấy → phần tử đã dựng, để khỏi vẽ lại mọi tờ sau mỗi nét
function flEl(s,B,fresh){
  const R=B?Math.min(3,(B.S||1)*(devicePixelRatio||1)):1,w=flW(s),h=flH(s),was=!fresh&&B&&flDone.get(s);
  if(was&&was.R===R){was.el.classList.remove('sel');flShow(was.el,OPEN.has(s.id));return was.el}
  const mk=(t,c,to)=>{const e=document.createElement(t);e.className=c;to?.append(e);return e},e=mk('div','ob ob-l');let whole=true;
  e.style.cssText=`left:${s.p[0]}px;top:${s.p[1]}px;width:${w}px;height:${h}px`;e.style.setProperty('--c',s.c);e.style.setProperty('--up',90+Math.asin(Math.min(.9,20/h))*57.3+'deg');e.style.perspective=Math.max(1300,h*7)+'px';e.dataset.fl=s.id;for(const k of ['a','b'])e.classList.toggle('has'+k,!!s['t'+k]);
  for(const k of ['b','a']){
    const f=mk('div','fs f'+k,e),l=s[k]||[],y=flStyle(s,k),t=mk('div','ft');
    for(const q of l)if(isPic(q)){const x=objEl(q);if(q.k==='i'&&!x.getAttribute('src'))whole=false;f.append(x)}
    if(l.some(q=>!isObj(q))){const c=mk('canvas','',f),r=Math.min(R,Math.sqrt(4e6/(w*h)));c.width=Math.max(1,Math.round(w*r));c.height=Math.max(1,Math.round(h*r));c.style.width=w+'px';c.style.height=h+'px';paint(c.getContext('2d'),l,r)}
    for(const q of l)if(q.k==='t'){const x=objEl(q);x.style.maxWidth=Math.max(60,w-q.p[0])+'px';f.append(x)}
    t.textContent=s['t'+k]||'';t.style.cssText=`color:${y.c};font-size:${y.z}px;font-family:${fontOf(y.f)}`;f.append(t);
  }
  if(B){
    const b=(c,i,l,fn)=>{const x=mk('button',c,e);x.type='button';x.title=l;x.setAttribute('aria-label',l);x.innerHTML=i?icn(i):'';x.onmousedown=v=>v.preventDefault();x.onclick=v=>{v.stopPropagation();fn(x)};return x};
    const on=fn=>()=>{const x=B.list().find(q=>q.id===s.id);if(x)fn(x)};
    b('fw','text','Gõ chữ lên mặt này',on(x=>B.flap(x)));const m=b('fm','more','Thêm',on(x=>flMenu(m,B,x)));b('fx','','Lật giấy',()=>flTurn(B,s));e.onclick=()=>flTurn(B,s);
  }else mk('span','fx',e);
  flShow(e,!!B&&OPEN.has(s.id));if(B&&whole&&!fresh)flDone.set(s,{R,el:e});return e;
}
function flShow(e,open){e.classList.toggle('open',open);const x=e.querySelector('button.fx');if(x){x.title=open?'Đậy giấy lại':'Lật giấy lên';x.setAttribute('aria-label',x.title);x.setAttribute('aria-expanded',open)}}
function flTurn(B,s,open=!OPEN.has(s.id)){ // đang gõ mặt này mà lật thì gõ tiếp mặt kia
  const typing=B?.flapOn?.()===s.id;if(typing)B.flapEnd();if(open)OPEN.add(s.id);else OPEN.delete(s.id);
  for(const e of document.querySelectorAll('.ob-l'))if(e.dataset.fl===s.id)flShow(e,open);
  if(typing){const x=B.list().find(q=>q.id===s.id);if(x)B.flap(x)}else if(B?.sel)toolbar();
}
function flMenu(at,B,s){menu(at,[['Gõ chữ lên mặt này',()=>B.flap(s)],['Dời, đổi cỡ, đổi màu',()=>{B.unsel();setMode('draw');T.tool='lasso';B.select([s])}],['Nhân đôi',()=>flCopy(B,s)],['Xoá giấy lật',()=>{B.unsel();B.commit([],[s]);B.draw();toolbar();toast('Đã xoá giấy lật',()=>{if(B.list().some(q=>q.id===s.id))return;B.commit([s],[]);B.draw();toolbar()})},'bad']])}
function flCopy(B,s){const d=(v,m)=>v+24>m?-24:24,n=fresh(map(s,1,0,0,d(s.p[3],B.w),d(s.p[4],B.h)));B.commit([n],[]);B.draw();toolbar()}
function flNew(){ // tờ mới nằm giữa phần trang đang thấy, né tờ đã có ở đúng chỗ đó
  const B=N.board;if(!N.note||!B.w)return;B.unsel();
  const w=r1(Math.min(B.w*.8,Math.max(340,230/B.S))),h=r1(Math.min(B.h*.6,w*.56)),[cx,cy]=B.center(),l=B.list();
  let x=Math.max(8,Math.min(B.w-w-8,cx-w/2)),y=Math.max(8,Math.min(B.h-h-8,cy-h/2));
  for(let i=0;i<12&&l.some(q=>q.k==='l'&&Math.hypot(q.p[0]-x,q.p[1]-y)<20);i++){x=Math.min(B.w-w-8,x+26);y=Math.min(B.h-h-8,y+26)}
  const s={k:'l',id:uid(),c:FSW[l.filter(q=>q.k==='l').length%FSW.length],w:0,p:[r1(x),r1(y),0,r1(x+w),r1(y+h),0]};
  if(N.mode==='draw'){B.add([s]);toast('Cầm bút viết thẳng lên giấy. Chạm góc gấp để lật và viết mặt dưới.')}
  else{B.commit([s],[]);B.draw();toolbar();B.flap(s)}
}
function flWrap(B){ // cất thứ đang khoanh xuống dưới một tờ giấy vừa khít
  B.settle();const x=B.sel,l=x.now.filter(flFree);if(!l.length)return;const [a,b,c,d]=bounds(l),m=20,x0=Math.max(4,a-m),y0=Math.max(4,b-m),x1=Math.min(B.w-4,Math.max(c+m,x0+170)),y1=Math.min(B.h-4,Math.max(d+m+16,y0+100)),s={k:'l',id:uid(),c:FSW[B.list().filter(q=>q.k==='l').length%FSW.length],w:0,p:[x0,y0,0,x1,y1,0].map(r1)};
  s.b=l.map(q=>map(q,1,0,0,-s.p[0],-s.p[1]));B.commit([s],l,x.lift);B.sel=null;B.select([s]);toast('Đã cất xuống dưới giấy lật. Chạm góc gấp để mở.');
}
const flOn=()=>N.board.list().filter(s=>s.k==='l');
function flAll(open){N.board.unsel();for(const s of flOn())flTurn(null,s,open)}
function initFlap(){
  $('#flapb').onclick=e=>{const l=flOn();if(!l.length)return flNew();const open=l.some(s=>!OPEN.has(s.id));menu(e.currentTarget,[['Dán giấy lật mới',flNew],[open?'Mở hết trên trang này':'Đậy hết trên trang này',()=>flAll(open)]])};
}
