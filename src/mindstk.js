/* ---- Sticker trên mindmap và các kiểu ghi chú bằng hình ----
   Nằm ở p.ms=[{i:id, a:id ý nó bám vào, t:mã sticker, x, y: tâm sticker tính từ tâm ý đó, w: bề rộng}]. Bám vào ý gần nhất (xa mọi ý thì bám ý giữa)
   nên mindmap xếp lại thì sticker đi theo. Ý bị gập hoặc bị xoá thì sticker ẩn cùng; mở ra hay hoàn tác thì hiện lại.
   MI.ss: sticker đang chọn. MI.sm: chỗ và cỡ tạm lúc đang kéo, tính theo mặt giấy. */
const msBack=new Set(Object.keys(STK.find(g=>g[0]==='Giấy dán')[1])); // giấy nhớ, băng dính nằm dưới các ý để không che chữ
const okMs=l=>okL(l,m=>m&&[m.i,m.a,m.t].every(v=>typeof v==='string')&&[m.x,m.y,m.w].every(Number.isFinite));
const msList=()=>(MI.p?.ms||[]).filter(m=>STKS.has(m.t)&&MI.pos.has(m.a)),msGet=i=>msList().find(m=>m.i===i);
const msHi=(t,w)=>{const s=STKS.get(t);return w*(s.h+18)/(s.w+18)};
function msBox(m){ // ô chữ nhật trên mặt giấy
  const z=MI.sm?.i===m.i?MI.sm:null,q=MI.pos.get(m.a),w=z?z.w:m.w,h=msHi(m.t,w),cx=z?z.x:q.x+q.w/2+m.x,cy=z?z.y:q.y+q.h/2+m.y;return {x:cx-w/2,y:cy-h/2,w,h,cx,cy};
}
function msDraw(){ // mindPlace gọi mỗi khi xếp xong; khung xem bên cạnh cũng dùng
  const E=MI.mse||=new Map,l=msList(),on=new Set(l.map(m=>m.i)),W=$('#mworld');for(const [i,e] of E)if(!on.has(i)){e.remove();E.delete(i)}
  for(const m of l){let e=E.get(m.i);if(!e){e=document.createElement('div');e.className='mst'+(msBack.has(m.t)?' msu':'');e.dataset.s=m.i;e.innerHTML='<img alt="" draggable="false"><i></i>';E.set(m.i,e)}
    const g=e.firstChild,u=stkPic(m.t),back=msBack.has(m.t);if(g.getAttribute('src')!==u){g.src=u;g.alt='Sticker '+STKS.get(m.t).n}if(!e.parentNode)back?W.prepend(e):W.append(e);
    const b=msBox(m);e.classList.toggle('on',m.i===MI.ss);e.style.width=b.w+'px';e.style.height=b.h+'px';e.style.transform=`translate(${r1(b.x)}px,${r1(b.y)}px)`;
    const x=MI.ext||[b.x,b.y,b.x,b.y];MI.ext=[Math.min(x[0],b.x),Math.min(x[1],b.y),Math.max(x[2],b.x+b.w),Math.max(x[3],b.y+b.h)]}
}
function msClear(){MI.mse?.forEach(e=>e.remove());MI.mse?.clear();MI.ss=MI.sm=null}
function msPick(i){mindDone();MI.sel=null;MI.pal=false;MI.ss=i;mindDraw()}
function msHold(cx,cy){ // ý ở gần nhất, tính từ mép; xa quá thì ý giữa
  let best='r',d=70;for(const [i,q] of MI.pos){const v=Math.hypot(Math.max(q.x-cx,0,cx-q.x-q.w),Math.max(q.y-cy,0,cy-q.y-q.h));if(v<d){d=v;best=i}}const q=MI.pos.get(best);return {a:best,x:r1(cx-q.x-q.w/2),y:r1(cy-q.y-q.h/2)};
}
const msW=(m,w)=>Math.max(18,Math.min(900,w));
function msSet(i,o){mindDo(()=>{MI.p.ms=MI.p.ms.map(m=>m.i===i?{...m,...o}:m)})}
function msSave(){const z=MI.sm;if(!z)return;MI.sm=null;if(!msGet(z.i))return mindDraw();msSet(z.i,{...msHold(z.x,z.y),w:r1(z.w)})}
const msGrab=i=>{const b=msBox(msGet(i));return MI.sm={i,x:b.cx,y:b.cy,w:b.w}};
/* Kéo để dời, kéo chấm góc hoặc chụm hai ngón để đổi cỡ. d là MI.st của mind.js */
function msDown(v){const e=v.target.closest('.mst'),i=e?.dataset.s;if(!e||MI.join||v.button!==0||!msGet(i)||v.pointerType!=='mouse'&&i!==MI.ss)return null;return {i,size:!!v.target.closest('.mst>i')}}
function msMove(d,dx,dy){
  const k=d.k;if(!k.b){if(MI.ss!==k.i)msPick(k.i);const m=msGet(k.i);if(!m){MI.st=null;return}k.b=msBox(m);msGrab(k.i)}
  const b=k.b;if(k.size){const z=Math.hypot(b.w,b.h),w=msW(0,b.w*Math.max(.05,((b.w+dx)*b.w+(b.h+dy)*b.h)/(z*z))),h=msHi(msGet(k.i).t,w);Object.assign(MI.sm,{w,x:b.x+w/2,y:b.y+h/2})}else{MI.sm.x=b.cx+dx;MI.sm.y=b.cy+dy}msDraw();
}
function msPinch(a,b,W){ // hai ngón đặt lên sticker đang chọn
  const m=msGet(MI.ss);if(!m)return null;const q=msBox(m),x=((a[0]+b[0])/2-MI.x)/MI.k,y=((a[1]+b[1])/2-MI.y)/MI.k,g=34/MI.k;if(x<q.x-g||x>q.x+q.w+g||y<q.y-g||y>q.y+q.h+g)return null;msGrab(m.i);return {d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,ms:q.w};
}
function msScale(k){const m=msGet(MI.ss);if(m)msSet(m.i,{w:r1(msW(m,m.w*k))})}
function msDel(){const i=MI.ss;if(msGet(i))mindDo(()=>{MI.p.ms=MI.p.ms.filter(m=>m.i!==i);if(!MI.p.ms.length)delete MI.p.ms;MI.ss=null})}
/* ---- Dán ---- */
function msAdd(t){
  closePop();mindDone();const s=STKS.get(t);if(!s||!MI.p)return;stkUsed(t);const wide=s.w>s.h*1.5,back=msBack.has(t),n=MI.pos.get(MI.sel),w=back?190:n?wide?104:62:wide?140:92,h=msHi(t,w);
  const rt=MI.pos.get('r'),all=[...MI.pos.values(),{x:rt.x+rt.w/2-25,y:rt.y-44,w:50,h:44}],ss=msList().map(msBox),hit=(l,x,y,g)=>l.some(q=>x+w/2+g>q.x&&x-w/2-g<q.x+q.w&&y+h/2+g>q.y&&y-h/2-g<q.y+q.h);let at;
  if(n&&!back)at=[[n.x+n.w,n.y-h*.18],[n.x,n.y-h*.18],[n.x+n.w,n.y+n.h+h*.18],[n.x,n.y+n.h+h*.18]].find(p=>!hit(ss,...p,-8)); // có chọn ý: dán lên góc của ý đó
  if(!at){const e=$('#mstage'),cx=n?n.x+n.w/2:(e.clientWidth/2-MI.x)/MI.k,cy=n?n.y+n.h/2:((e.clientHeight-70)/2-MI.y)/MI.k,lim=(x,y)=>x*MI.k+MI.x>w*MI.k/2&&x*MI.k+MI.x<e.clientWidth-w*MI.k/2&&y*MI.k+MI.y>h*MI.k/2&&y*MI.k+MI.y<e.clientHeight-80-h*MI.k/2;
    const c=[];for(let r=0;r<12;r++)for(let k=0;k<(r?16:1);k++){const a=k*Math.PI/8-Math.PI/4;c.push([cx+Math.cos(a)*r*36,cy+Math.sin(a)*r*36])}
    const ok=p=>!hit(ss,...p,2)&&!hit(all,...p,8);at=c.find(p=>ok(p)&&lim(...p))||c.find(ok)||c.find(p=>!hit(ss,...p,-20))||[cx,cy]} // chỗ trống gần giữa màn hình nhất
  const i=uid(),hold=msHold(...at);mindDo(()=>{MI.p.ms=[...(MI.p.ms||[]),{i,t,w,...hold}];MI.sel=null;MI.pal=false;MI.ss=i});mindShow(0,msBox(msGet(i)));
}
function msDup(){const m=msGet(MI.ss);if(!m)return;const b=msBox(m),d=Math.min(40,b.w*.4),i=uid();mindDo(()=>{MI.p.ms=[...MI.p.ms,{...m,i,...msHold(b.cx+d,b.cy+d)}];MI.ss=i});mindShow(0,msBox(msGet(i)))}
const msBtn=()=>`<button class="mb" data-m="stk" title="Sticker" aria-label="Sticker">${icn('stk')}<span>Sticker</span></button>`;
const msBar=()=>{const b=(a,i,t)=>`<button class="mb" data-m="${a}" title="${t}" aria-label="${t}">${icn(i)}<span>${t}</span></button>`;return msBtn()+b('ms-','minus','Nhỏ lại')+b('ms+','plus','To ra')+b('msdup','dup','Nhân đôi')+b('msdel','trash','Xoá')};
function msAct(a,at){if(a==='stk'){mindDone();stkPop($('#mbar [data-m=stk]')||at,msAdd)}else if(a==='msdup')msDup();else if(a==='msdel')msDel();else msScale(a==='ms+'?1.2:1/1.2)}
