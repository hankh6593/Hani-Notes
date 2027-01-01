// Bảng vẽ dùng chung cho trang ghi chú và trang sách. Mỗi trang là một bản ghi "ink": {id,note,s:[đối tượng]}.
// Đối tượng nào cũng có p:[x,y,lực bút,...]:
//   nét bút {c,w,p,k?,ln?} với k: thiếu = bút máy, 'b' = bút bi, 'c' = thư pháp; ln = các đoạn thẳng (hình khối)
//   nét viết trong lúc ghi âm có thêm a:[id bản ghi, giây] (audio.js)
//   kết quả của phép tính viết tay là ô chữ có thêm eq (eq.js)
//   nét thuộc tiêu đề viết tay có thêm h:[mã, cấp] (fold.js)
//   biểu đồ {k:'g',id,y,n,u,d,c,w:0,p} (chart.js)
//   dạ quang {c,w,p,hl:1}; ô chữ {k:'t',t,c,z,f?,w:0,p} với f là mã phông; ảnh {k:'i',src,w:0,p}; băng che {k:'m',id,c,w,p}; giấy lật {k:'l',…} (flap.js); bảng {k:'tb',…} (table.js)
// Ảnh nằm ở bản ghi ink riêng {id:'img_…',note,s:[],d:'data:image/…'} để không làm nặng trang.
const T=Object.assign({tool:'pen',pi:0,hi:0,pens:[{k:'f',c:'#1b2140',w:2.4},{k:'b',c:'#2f5fd0',w:2.2},{k:'b',c:'#d42f2f',w:2.2},{k:'c',c:'#12805c',w:5}],
  hls:[{c:'#ffd84d',w:24},{c:'#8fe3b0',w:24},{c:'#ffb0c8',w:24},{c:'#9fd0ff',w:24}],straight:false,erPart:false,erW:11,shape:'auto',tapeC:'#8fdcc0',tapeW:34,textC:'#1b2140',textZ:26,steady:1,penOnly:false,penAsked:false},
  (()=>{try{return JSON.parse(localStorage.getItem('congcu'))||{}}catch{return {}}})());
if(!T.pens?.length||!T.hls?.length)Object.assign(T,{pens:[{k:'f',c:'#1b2140',w:2.4}],hls:[{c:'#ffd84d',w:24}]});
T.pi=Math.min(T.pi,T.pens.length-1);T.hi=Math.min(T.hi,T.hls.length-1);
const FN={be:['Be Vietnam','"Be Vietnam Pro",sans-serif'],nu:['Nunito','Nunito,sans-serif'],pa:['Patrick Hand','"Patrick Hand",sans-serif'],ma:['Mali','Mali,sans-serif'],lo:['Lora','Lora,serif'],da:['Dancing Script','"Dancing Script",cursive']}; // phông cho ô chữ: s.f, thiếu = be
const fontOf=f=>(Object.hasOwn(FN,f)?FN[f]:FN.be)[1];if(!Object.hasOwn(FN,T.textF))T.textF='be';
const saveT=()=>{try{localStorage.setItem('congcu',JSON.stringify({...T,clip:undefined}))}catch{}};
const HIST=new Map,OPEN=new Set; // lịch sử hoàn tác theo trang; băng che đang mở
let act=null; // bảng vẽ dùng gần nhất: hoàn tác, dán và thao tác vùng chọn áp dụng cho bảng này
const r1=v=>Math.round(v*10)/10;
const isObj=s=>s.k==='t'||s.k==='i'||s.k==='m'||s.k==='l'||s.k==='g'||s.k==='tb',isPic=s=>s.k==='i'||s.k==='g'||s.k==='tb'; // isPic: ảnh, sticker, biểu đồ, bảng, nằm dưới nét bút
const segD=(x,y,a,b,c,d)=>{const dx=c-a,dy=d-b,l=dx*dx+dy*dy,k=l?Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/l)):0;return Math.hypot(x-a-k*dx,y-b-k*dy)};

function drawStroke(g,s,R){
  const p=s.p,n=p.length;if(n<3||isObj(s))return;g.setTransform(R,0,0,R,0,0);g.lineCap=g.lineJoin='round';g.strokeStyle=g.fillStyle=s.c;
  if(s.hl||s.ln){
    if(s.hl)g.globalAlpha=.42;g.lineWidth=s.w;g.beginPath();g.moveTo(p[0],p[1]);for(let i=3;i<n;i+=3)g.lineTo(p[i],p[i+1]);if(n===3)g.lineTo(p[0]+.1,p[1]);g.stroke();g.globalAlpha=1;return}
  const w=s.k==='b'?()=>s.w:s.k==='c'?i=>{const j=Math.max(3,i),a=Math.atan2(p[j+1]-p[j-2],p[j]-p[j-3]);return s.w*(.25+1.05*Math.abs(Math.sin(a+Math.PI/4)))}:i=>s.w*(.45+1.1*p[i+2]);
  if(n===3){g.beginPath();g.arc(p[0],p[1],(s.k==='c'?s.w:w(0))/2,0,7);g.fill();return}
  let x=p[0],y=p[1];
  if(s.k==='b'){g.lineWidth=s.w;g.beginPath();g.moveTo(x,y)}
  for(let i=3;i<n;i+=3){const last=i+3>=n,mx=last?p[i]:(p[i]+p[i+3])/2,my=last?p[i+1]:(p[i+1]+p[i+4])/2;
    if(s.k==='b')g.quadraticCurveTo(p[i],p[i+1],mx,my);else{g.lineWidth=(w(i)+w(i-3))/2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(p[i],p[i+1],mx,my);g.stroke()}x=mx;y=my}
  if(s.k==='b')g.stroke();
}
const paint=(g,l,R)=>{for(const s of l)if(s.hl)drawStroke(g,s,R);for(const s of l)if(!s.hl)drawStroke(g,s,R)};
const wipe=c=>{const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);return g};
function objEl(s,B){ // ô chữ, ảnh, băng che là phần tử thật, để che được chữ bên dưới và luôn sắc nét
  if(s.k==='l')return flEl(s,B);if(s.k==='tb')return tbEl(s,B);
  const p=s.p,e=document.createElement(s.k==='i'?'img':'div');e.className='ob ob-'+s.k;
  if(s.k==='m'){const l=Math.hypot(p[3]-p[0],p[4]-p[1]);e.style.cssText=`left:${p[0]}px;top:${p[1]-s.w/2}px;width:${l}px;height:${s.w}px;transform-origin:0 50%;transform:rotate(${Math.atan2(p[4]-p[1],p[3]-p[0])}rad)`;e.style.setProperty('--c',s.c);
    e.classList.toggle('open',OPEN.has(s.id));e.onclick=()=>{flip(s);e.classList.toggle('open',OPEN.has(s.id))};return e}
  e.style.left=p[0]+'px';e.style.top=p[1]+'px';
  if(s.k==='g'){e.style.width=p[3]-p[0]+'px';e.style.height=p[4]-p[1]+'px';e.innerHTML=grSvg(s).svg;if(B)e.onclick=()=>grEdit(B,s);return e}
  if(s.k==='t'){e.textContent=s.t;e.style.color=s.c;e.style.fontSize=s.z+'px';if(s.f)e.style.fontFamily=fontOf(s.f);if(B)e.style.maxWidth=Math.max(120,B.w-p[0])+'px'}
  else{const d=isStk(s)?'':D.ink.get(s.src)?.d;if(isStk(s))e.src=stkPic(s.src.slice(4));else if(/^data:image\/(jpeg|png|webp);base64,/.test(d||''))e.src=d;e.alt='';e.draggable=false;e.style.width=p[3]-p[0]+'px';e.style.height=p[4]-p[1]+'px'}
  return e;
}
const flip=s=>OPEN.has(s.id)?OPEN.delete(s.id):OPEN.add(s.id);
function bounds(l){
  let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const s of l){const h=(s.w||0)/2;for(let i=0;i<s.p.length;i+=3){a=Math.min(a,s.p[i]-h);b=Math.min(b,s.p[i+1]-h);c=Math.max(c,s.p[i]+h);d=Math.max(d,s.p[i+1]+h)}}return [a,b,c,d];
}
function hits(s,x,y,rad){
  const p=s.p;if(s.k==='t'||isPic(s)||s.k==='l')return x>=p[0]-rad&&x<=p[3]+rad&&y>=p[1]-rad&&y<=p[4]+rad;
  for(let i=0;i<p.length;i+=3){const j=i+3<p.length?i+3:i;if(segD(x,y,p[i],p[i+1],p[j],p[j+1])<rad+s.w/2)return true}return false;
}
// Tẩy từng phần: bỏ các điểm nằm dưới đầu tẩy, phần còn lại thành những nét riêng
function cut(s,x,y,rad){
  const p=s.p,q=[],R=rad+s.w/2;
  for(let i=0;i<p.length;i+=3){if(i){const d=Math.hypot(p[i]-p[i-3],p[i+1]-p[i-2]),n=Math.min(400,Math.floor(d/4));for(let k=1;k<n;k++){const t=k/n;q.push([r1(p[i-3]+(p[i]-p[i-3])*t),r1(p[i-2]+(p[i+1]-p[i-2])*t),p[i-1]+(p[i+2]-p[i-1])*t])}}q.push([p[i],p[i+1],p[i+2]])}
  const out=[];let cur=[];const end=()=>{if(cur.length>1)out.push({...s,p:cur.flat()});cur=[]};
  for(const a of q)if(Math.hypot(a[0]-x,a[1]-y)<R)end();else cur.push(a);end();return out;
}
// Nhận dạng hình từ một nét vẽ tay: đường thẳng, tam giác, tứ giác, elip
function toShape(p){
  const P=[];for(let i=0;i<p.length;i+=3)P.push([p[i],p[i+1]]);if(P.length<3)return null;
  let L=0;for(let i=1;i<P.length;i++)L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);if(L<24)return null;
  const A=P[0],Z=P[P.length-1],ch=Math.hypot(Z[0]-A[0],Z[1]-A[1]);
  if(ch>L*.8){if(Math.max(...P.map(q=>segD(q[0],q[1],...A,...Z)))<Math.max(6,ch*.09))return flat(line(A,Z));return null}
  if(ch>L*.25)return null;
  const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),a=Math.min(...xs),b=Math.min(...ys),c=Math.max(...xs),d=Math.max(...ys),rx=(c-a)/2,ry=(d-b)/2,cx=(a+c)/2,cy=(b+d)/2;if(rx<8||ry<8)return null;
  const off=P.reduce((m,q)=>m+Math.abs(Math.hypot((q[0]-cx)/rx,(q[1]-cy)/ry)-1),0)/P.length;if(off<.085)return ellipse(cx,cy,rx,ry);
  // góc: rút gọn đường khép kín (Douglas-Peucker) từ hai điểm xa nhau nhất
  const eps=Math.hypot(c-a,d-b)*.09,rdp=l=>{if(l.length<3)return l;let m=0,k=0;for(let i=1;i<l.length-1;i++){const v=segD(...l[i],...l[0],...l[l.length-1]);if(v>m){m=v;k=i}}return m>eps?[...rdp(l.slice(0,k+1)).slice(0,-1),...rdp(l.slice(k))]:[l[0],l[l.length-1]]};
  let far=0,fi=0;P.forEach((q,i)=>{const v=Math.hypot(q[0]-cx,q[1]-cy);if(v>far){far=v;fi=i}});const Q=[...P.slice(fi),...P.slice(0,fi+1)],V=rdp(Q).slice(0,-1);
  if(V.length===3)return flat([...V,V[0]]);
  if(V.length===4){const ax=V.every((v,i)=>{const w=V[(i+1)%4],g=Math.abs(Math.atan2(w[1]-v[1],w[0]-v[0]))%(Math.PI/2);return Math.min(g,Math.PI/2-g)<.24});return ax?rect(a,b,c,d):flat([...V,V[0]])}
  return off<.16?ellipse(cx,cy,rx,ry):null;
}
const flat=l=>l.flatMap(q=>[r1(q[0]),r1(q[1]),.5]);
function line(A,Z){const g=Math.atan2(Z[1]-A[1],Z[0]-A[0]),k=Math.round(g/(Math.PI/2))*Math.PI/2;if(Math.abs(g-k)<.07)return Math.abs(Math.cos(k))>.5?[A,[Z[0],A[1]]]:[A,[A[0],Z[1]]];return [A,Z]}
const rect=(a,b,c,d)=>flat([[a,b],[c,b],[c,d],[a,d],[a,b]]);
function ellipse(cx,cy,rx,ry){if(Math.abs(rx-ry)<.14*Math.max(rx,ry))rx=ry=(rx+ry)/2;const l=[];for(let i=0;i<=56;i++){const t=i/56*2*Math.PI;l.push([cx+rx*Math.cos(t),cy+ry*Math.sin(t)])}return flat(l)}
function arrow(A,Z){[A,Z]=line(A,Z);const g=Math.atan2(Z[1]-A[1],Z[0]-A[0]),h=Math.min(26,Math.hypot(Z[0]-A[0],Z[1]-A[1])*.35),e=k=>[Z[0]-h*Math.cos(g+k),Z[1]-h*Math.sin(g+k)];return flat([A,Z,e(.5),Z,e(-.5)])}
const FIG={line:(A,Z)=>flat(line(A,Z)),arrow,rect:(A,Z)=>rect(...A,...Z),ell:(A,Z)=>ellipse((A[0]+Z[0])/2,(A[1]+Z[1])/2,Math.abs(Z[0]-A[0])/2,Math.abs(Z[1]-A[1])/2)};
const inside=(x,y,p)=>{let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c};
const map=(s,k,ox,oy,dx,dy)=>{const q={...s,p:s.p.map((v,i)=>i%3===0?r1(ox+(v-ox)*k+dx):i%3===1?r1(oy+(v-oy)*k+dy):v),w:s.w?r1(s.w*k):s.w};if(s.z)q.z=r1(s.z*k);return s.k==='l'&&k!==1?flScale(q,k):s.k==='tb'&&k!==1?tbFix(tbScale(q,k)):q};

// o: {sc: khung cuộn, sheet, page, dims(): {w,h,max?}, id(): id trang, owner(): id ghi chú hoặc sách, on(): đang ở chế độ viết}
// Trang ghi chú xếp thành cột nên có thêm: note, vis() (trang có gần màn hình không, xa thì bỏ canvas cho nhẹ), zoom(z,x,y) (phóng cả cột)
function Board(o){
  const {sc,page}=o,mk=(t,c)=>{const e=document.createElement(t);e.className=c;page.append(e);return e};
  const under=mk('div','obs under'),base=mk('canvas','ink'),liveC=mk('canvas','live'),over=mk('div','obs over'),top=mk('div','obs top'),box=mk('div','selbox');box.hidden=true;box.innerHTML='<i></i>';
  let poke=null,S=1,R=1,st=null,raf=0,pinch=null,ed=null,glide=0,v=null;const touches=new Map,seen=()=>!o.vis||o.vis();
  const layer=(s,sel)=>sel&&s.k!=='l'&&B.fl?top:isPic(s)?under:over; // có giấy lật thì thứ đang chọn nằm trên cùng, để kéo lên giấy còn nhìn thấy
  const B={zoom:1,sel:null,w:0,h:0,base,o,
    list:()=>D.ink.get(o.id())?.s||[],
    put(s){const id=o.id(),r=D.ink.get(id)||{id,note:o.owner()};delete r.del;r.s=s;save('ink',r);if(o.note){handSoon();eqSoon();foInk()}},
    hist(){const id=o.id();if(!HIST.has(id))HIST.set(id,{u:[],r:[]});return HIST.get(id)},
    commit(add,del,j){if(!add.length&&!del.length)return;const out=new Set(del);const first=o.note&&!B.list().length;B.put([...B.list().filter(s=>!out.has(s)),...add]);if(first)srcInk(o.id(),N.note);{const z=o.fo?.();if(z&&add.some(s=>foOff(z,s)===null))o.foOpen()}const h=B.hist();h.u.push({a:add,d:del,...(j?{j:1}:{})});h.r=[];act=B},
    undo(re){B.unsel();const h=B.hist(),l=re?h.r:h.u;let x=l.pop();if(!x)return;for(;;){const out=new Set(re?x.d:x.a);B.put([...B.list().filter(s=>!out.has(s)),...(re?x.a:x.d)]);{const z=o.fo?.();if(z&&(re?x.a:x.d).some(s=>foOff(z,s)===null))o.foOpen()}(re?h.u:h.r).push(x);if(!(re?l.at(-1)?.j:x.j&&l.length))break;x=l.pop()}B.draw();toolbar()},
    fit(){
      const t=o.dims();if(!t||!sc.clientWidth)return;B.w=t.w;B.h=t.h;
      S=Math.max(.15,Math.min((sc.clientWidth-24)/t.w,t.max||9))*B.zoom;page.style.width=t.w+'px';page.style.height=t.h+'px';page.style.transform=`scale(${S})`;page.style.setProperty('--s',S);o.sheet.style.width=t.w*S+'px';{const z=o.fo?.();o.sheet.style.height=(z?.all?44:(t.h-(z?.crop||0))*S)+'px'}
      if(!seen()){B.S=S;for(const c of [base,liveC])c.width=c.height=0;under.textContent=over.textContent=top.textContent='';return}
      R=Math.min(S*(devicePixelRatio||1),Math.sqrt(9e6/(t.w*t.h)));B.S=S;
      for(const c of [base,liveC]){c.width=Math.round(t.w*R);c.height=Math.round(t.h*R);c.style.width=t.w+'px';c.style.height=t.h+'px'}
      o.fitted?.(S,R);B.draw();if(WD.cur?.b===B)requestAnimationFrame(wandPlace);
    },
    draw(){
      if(!B.w||!seen())return;const l=B.list(),skip=new Set(B.sel?.old||[]),z=o.fo?.(),up=z?new Map(l.map(s=>[s,foOff(z,s)])):null;if(B.sel&&!B.sel.old.every(s=>l.includes(s))){B.sel=null;skip.clear();queueMicrotask(toolbar)}
      gaPaint(wipe(base),z?l.flatMap(s=>{const d=up.get(s);return d===null||isObj(s)||skip.has(s)?[]:[d?map(s,1,0,0,0,-d):s]}):l.filter(s=>!skip.has(s)),R);under.textContent=over.textContent=top.textContent='';page.classList.toggle('hasfl',B.fl=l.some(s=>s.k==='l'));
      for(const s of l)if(isObj(s)&&!skip.has(s)&&s!==ed?.s&&up?.get(s)!==null){const e=objEl(s,B);if(s.k==='l'||up)e.style.top=(s.k==='m'?s.p[1]-s.w/2:s.p[1])-(up?.get(s)||0)+'px';layer(s).append(e)}for(const s of B.sel?.now||[])if(isObj(s))layer(s,1).append(objEl(s,B));
      if(ed){if(ed.tbl)ed.el.style.top=ed.s.p[1]-(z&&foOff(z,ed.s)||0)+'px';(ed.tbl&&!o.on()?under:over).append(ed.el)}B.drawSel();
    },
    drawSel(){
      const g=wipe(liveC),x=B.sel;box.hidden=!x;if(!x)return;paint(g,x.now,R);const [a,b,c,d]=bounds(x.now);box.style.cssText=`left:${a-6}px;top:${b-6}px;width:${c-a+12}px;height:${d-b+12}px`;
    },
    select(l){if(l.length)o.foOpen?.();B.settle();B.sel=l.length?{old:l,now:l}:null;act=B;B.draw();toolbar()},
    settle(){const x=B.sel;if(x&&x.now!==x.old){const {old,now}=x;B.commit(now,old,x.lift);x.old=now;x.ch=1}},
    unsel(){if(ed)ed.done();const x=B.sel;if(x){B.settle();B.sel=null;B.drop(x);B.draw();toolbar()}},
    drop(x){ // thả thứ vừa dán, vừa kéo lên một tờ giấy lật thì nó dính vào mặt đang thấy của tờ đó
      if(x.lift&&!x.ch){B.undo();B.hist().r.pop();return}if(!x.ch||x.now.some(s=>s.k==='l'||s.k==='tb'))return;const l=B.list(),to=new Map;
      for(const s of x.now){if(!flFree(s)||!l.includes(s))continue;const [a,b,c,d]=bounds([s]),f=flAt(l,(a+c)/2,(b+d)/2);if(f)to.set(f,[...(to.get(f)||[]),s])}
      if(to.size)B.commit([...to].map(([f,q])=>{const k=flSide(f);return flWith(f,k,[...(f[k]||[]),...q.map(s=>map(s,1,0,0,-f.p[0],-f.p[1]))])}),[...to].flatMap(([f,q])=>[f,...q]),1);tbDrop(B,x.now)},
    add(l){o.foOpen?.();const f=B.into;B.into=null;if(f&&l.length===1&&l[0].k==='i'){const [a,b,c,d]=bounds(l),k=Math.min(1,flW(f)*.7/(c-a),flH(f)*.7/(d-b));const x=(c-a)*k/2,y=(d-b)*k/2;l=[map(l[0],k,(a+c)/2,(b+d)/2,f.p[3]-x-10-(a+c)/2,Math.max(f.p[1]+y+4,f.p[4]-y-FROOM+8)-(b+d)/2)]}
      B.commit(l,[]);T.tool='lasso';B.sel={old:l,now:l,ch:1};B.draw();toolbar();saveT()},
    erase(){const j=B.sel.lift,l=B.sel.now===B.sel.old?B.sel.old:(B.settle(),B.sel.old);B.sel=null;B.commit([],l,j);B.draw();toolbar()},
    recolor(c){const x=B.sel;x.now=x.now.map(s=>s.k==='i'||s.k==='g'&&s.y==='p'||(s.k==='l')!==FSW.includes(c)?s:{...s,c});B.settle();B.draw();toolbar()},
    scale(k){const x=B.sel,[a,b,c,d]=bounds(x.now),m=Math.max(c-a,d-b);k=Math.max(Math.min(1,18/m),Math.min(k,Math.max(1,Math.max(B.w,B.h)/m)));x.now=x.now.map(s=>map(s,k,(a+c)/2,(b+d)/2,0,0));B.settle();B.draw();toolbar()},
    at(x,y){const z=o.fo?.();return z?y+foInv(z,x,y):y}, // chỗ nhìn thấy trên trang thành toạ độ thật
    center(){B.into=null;const f=B.sel?.now;if(f?.length===1&&f[0].k==='l'){B.into=f[0];return [(f[0].p[0]+f[0].p[3])/2,(f[0].p[1]+f[0].p[4])/2]}const r=sc.getBoundingClientRect(),q=page.getBoundingClientRect(),x=Math.max(40,Math.min(B.w-40,(r.left+r.width/2-q.left)/S));return [x,Math.max(40,Math.min(B.h-40,B.at(x,(r.top+r.height/2-q.top)/S)))]},
    zoomTo(z,cx,cy){if(o.zoom)return o.zoom(z,cx,cy);const r=sc.getBoundingClientRect(),x=(cx??r.left+r.width/2)-r.left,y=(cy??r.top+r.height/2)-r.top,k=z/B.zoom,l=sc.scrollLeft,t=sc.scrollTop;B.zoom=z;B.fit();sc.scrollLeft=(l+x)*k-x;sc.scrollTop=(t+y)*k-y},
    busy:()=>!!(st||ed),
  };
  const pt=e=>{const r=page.getBoundingClientRect(),x=(e.clientX-r.left)/S,y=(e.clientY-r.top)/S;return [x,st?.g!=null?y+st.g:B.at(x,y)]}; // st.g: trang đang gập thì cả nét dùng chung một độ dời
  const lift=s=>st?.g?map(s,1,0,0,0,-st.g):s;
  const live=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(!st)return;const g=wipe(liveC);if(st.t==='lasso'){const p=st.p;g.setTransform(R,0,0,R,0,0);g.setLineDash([7/S,6/S]);g.lineWidth=2/S;g.strokeStyle='#1f8a6e';g.fillStyle='#86e0c42e';g.beginPath();g.moveTo(p[0],p[1]);for(let i=3;i<p.length;i+=3)g.lineTo(p[i],p[i+1]);g.fill();g.stroke();g.setLineDash([])}
    else if(st.t==='tape'){st.el?.remove();if(st.p.length>3){st.el=objEl(lift({k:'m',c:st.c,w:st.w,p:st.p}));over.append(st.el)}}else if(st.t==='move')B.drawSel();else if(st.t!=='er')drawStroke(g,lift(st),R)})};
  function addPt(e){
    let [x,y]=pt(e);const p=st.p,n=p.length;if(st.snap)return;
    if(st.t==='tape'||st.t==='fig'||(st.hl&&T.straight)){if(n){const [A,Z]=st.t==='fig'?[0,0]:line([st.x,st.y],[x,y]);st.p=st.t==='fig'?FIG[T.shape]([st.x,st.y],[x,y]):[...flat([A,Z])]}else{st.x=x;st.y=y;p.push(r1(x),r1(y),.5)}return}
    if(n){const k=st.t==='lasso'?1:[1,.6,.35][T.steady];st.end=[x,y];x=p[n-3]+(x-p[n-3])*k;y=p[n-2]+(y-p[n-2])*k;if(Math.hypot(x-p[n-3],y-p[n-2])<.7)return}
    p.push(r1(x),r1(y),e.pointerType==='pen'?Math.round((e.pressure||.5)*100)/100:.5);
    if(st.t!=='lasso'&&(!st.at||Math.hypot(e.clientX-st.at[0],e.clientY-st.at[1])>5)){st.at=[e.clientX,e.clientY];clearTimeout(st.hold);const me=st;st.hold=setTimeout(()=>{if(st!==me||me.p.length<9)return; // giữ yên cuối nét: nắn thành hình
      const P=me.p,q=me.hl?flat(line([P[0],P[1]],[P[P.length-3],P[P.length-2]])):toShape(P);if(q){me.p=q;me.ln=me.hl?undefined:1;me.snap=true;live()}},550)}
  }
  let rubF=0;const rubDraw=()=>{rubF||=requestAnimationFrame(()=>{rubF=0;B.draw()})}; // tẩy nhanh thì mỗi khung hình chỉ vẽ lại một lần
  function rub(e){
    const [x,y]=pt(e),l=B.list(),keep=[],f=flAt(l,x,y),z=o.fo?.();let ch=false;if(f)return rubFlap(f,x-f.p[0],y-f.p[1]);
    for(const s of l){if(s.k==='tb'){const n=z&&foOff(z,s)===null?null:tbRub(s,x,y);if(!n){keep.push(s);continue}ch=true;if(st.add.has(s))st.add.delete(s);else st.gone.push(s);st.add.add(n);keep.push(n);continue}if(s.k==='t'&&!s.eq||isPic(s)||!hits(s,x,y,T.erW)||z&&foOff(z,s)===null){keep.push(s);continue}ch=true;const parts=T.erPart&&!isObj(s)?cut(s,x,y,T.erW):[];if(st.add.has(s))st.add.delete(s);else st.gone.push(s);for(const q of parts){keep.push(q);st.add.add(q)}}
    if(ch){B.put(keep);rubDraw()}
  }
  function rubFlap(f,x,y){ // tẩy trên giấy lật chỉ tẩy mặt đang thấy của tờ đó
    const k=flSide(f),keep=[];let ch=false;for(const s of f[k]||[]){if(isObj(s)||!hits(s,x,y,T.erW)){keep.push(s);continue}ch=true;if(T.erPart)keep.push(...cut(s,x,y,T.erW))}if(!ch)return;
    const n=flWith(f,k,keep);if(st.add.has(f))st.add.delete(f);else st.gone.push(f);st.add.add(n);B.put([...B.list().filter(s=>s!==f),n]);rubDraw();
  }
  // Nút bên thân bút (S Pen): giữ nút là tẩy. Trình duyệt báo mỗi kiểu một khác: buttons 2 hoặc 32 khi chạm, hoặc buttons 1 với lực 0 khi bút còn ở trên không,
  // hoặc chỉ có contextmenu. Vì vậy theo dõi cả lúc bút lơ lửng.
  let barrel=false,seen1=false,ctx=-1e4;
  const side=e=>{if(e.pointerType!=='pen')return false;if(e.buttons&34||e.button===2||e.button===5)return seen1=barrel=true;if(e.type==='pointermove'&&!st&&!e.pressure){barrel=!!(e.buttons&1);if(barrel)seen1=true}return barrel||(e.type==='pointerdown'&&!seen1&&e.timeStamp-ctx<1500)};
  const toEr=()=>{clearTimeout(st.hold);st.el?.remove();B.unsel();st={id:st.id,touch:false,p:[],x:st.x,y:st.y,cx:st.cx,cy:st.cy,t:'er',gone:[],add:new Set}};
  function down(e){
    if(!o.on())return;const er=side(e)||T.tool==='eraser';e.preventDefault();cancelAnimationFrame(glide);v=null;const editing=!!ed;if(ed)ed.done();document.activeElement?.blur?.();if(act!==B){act?.unsel?.();act=B;toolbar()}closePop();optsOpen(false);
    if(e.pointerType==='pen'&&!T.penOnly&&!T.penAsked){T.penOnly=T.penAsked=true;saveT();toolbar()}
    if(e.pointerType==='touch'){
      touches.set(e.pointerId,[e.clientX,e.clientY]);
      if(touches.size===2){if(st?.touch){if(st.t==='er'&&(st.gone.length||st.add.size))finishEr();clearTimeout(st.hold);st.el?.remove();if(st.t==='move')B.sel.now=st.from;st=null;B.draw()}const [a,b]=[...touches.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),z:B.zoom};
        if(B.sel&&!st){const [l,t,r,m]=bounds(B.sel.now),q=page.getBoundingClientRect(),x=((a[0]+b[0])/2-q.left)/S,y=((a[1]+b[1])/2-q.top)/S,g=30/S;if(x>l-g&&x<r+g&&y>t-g&&y<m+g)Object.assign(pinch,{from:B.sel.now,o:[(l+r)/2,(t+m)/2],m:Math.max(r-l,m-t)})}} // chụm hai ngón ngay trên thứ đang chọn: phóng to, thu nhỏ nó
      if(touches.size===1&&T.penOnly){const [x,y]=pt(e),f=flAt(B.list(),x,y);poke=f&&(flCorner(f,x,y,S)||B.sel?.now.includes(f))?{f,x:e.clientX,y:e.clientY,t:e.timeStamp}:null;const tb=!poke&&tbHot(B,x,y);if(tb)poke={tb,x:e.clientX,y:e.clientY,t:e.timeStamp}}else poke=null; // chỉ nhận bút: ngón tay vẫn lật được giấy
      if(T.penOnly||touches.size>1){base.setPointerCapture(e.pointerId);return}
    }else if(e.button!==0&&!side(e))return;
    if(st)return;if(o.fo?.()&&(!er&&['lasso','wand','chart','text'].includes(T.tool)||pt(e)[1]>B.h-6))o.foOpen(e);base.setPointerCapture(e.pointerId);
    const [x,y]=pt(e),b={id:e.pointerId,touch:e.pointerType==='touch',p:[],x,y,cx:e.clientX,cy:e.clientY,au:gaStamp()};if(o.fo?.()&&!er)b.g=y-(e.clientY-page.getBoundingClientRect().top)/S;if(e.pointerType==='pen'&&!e.pressure&&!er)b.air=e.timeStamp;
    if(!er&&B.sel){const [a,c,d,f]=bounds(B.sel.now),g=22/S;if(Math.hypot(x-d-6,y-f-6)<g*1.3){st={...b,t:'move',size:true,from:B.sel.now,o:[a,c],d0:Math.max(8,Math.hypot(d-a,f-c))};return}if(x>a-g/2&&x<d+g/2&&y>c-g/2&&y<f+g/2){st={...b,t:'move',from:B.sel.now};return}B.unsel()}
    if(er){B.unsel();st={...b,t:'er',gone:[],add:new Set};if(e.pointerType!=='pen'||e.pressure)rub(e);return}
    const fl=flAt(B.list(),x,y);if(fl&&flCorner(fl,x,y,S)){st={...b,t:'flip',fl};return}
    if(T.tool==='text'){st={...b,t:'text',fl,skip:editing};return}
    if(T.tool==='lasso'||T.tool==='wand'||T.tool==='chart')st={...b,t:'lasso',wand:T.tool==='wand'||T.tool==='chart'};
    else if(T.tool==='tape')st={...b,t:'tape',c:T.tapeC,w:T.tapeW};
    else if(T.tool==='hl'){const h=T.hls[T.hi];st={...b,t:'pen',c:h.c,w:h.w,hl:1}}
    else{const q=T.pens[T.pi];st={...b,t:T.tool==='shape'&&T.shape!=='auto'?'fig':'pen',auto:T.tool==='shape',c:q.c,w:q.w};if(T.tool==='shape'&&T.shape!=='auto')st.ln=1;else if(q.k!=='f')st.k=q.k}
    if(fl&&(st.t==='pen'||st.t==='fig'||st.t==='lasso'))st.fl=fl;
    addPt(e);live();
  }
  function move(e){
    if(touches.has(e.pointerId)&&(T.penOnly||touches.size>1)){
      const q=touches.get(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);if(st)return;
      if(pinch?.from){if(touches.size===2&&B.sel){const [a,b]=[...touches.values()],k=Math.max(Math.min(1,18/pinch.m),Math.min(8,Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.d));B.sel.now=pinch.from.map(s=>map(s,k,...pinch.o,0,0));B.draw()}return}
      const n=touches.size;if(n===1){const t=e.timeStamp,d=Math.max(1,t-(v?.t||t-16)),k=v?.6:0;v={t,x:(v?.x||0)*k+(1-k)*(e.clientX-q[0])/d,y:(v?.y||0)*k+(1-k)*(e.clientY-q[1])/d}}else v=null;sc.scrollLeft-=(e.clientX-q[0])/n;sc.scrollTop-=(e.clientY-q[1])/n;
      if(n===2&&pinch){const [a,b]=[...touches.values()],z=Math.max(.5,Math.min(4,pinch.z*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.d));if(Math.abs(z-B.zoom)>.03)B.zoomTo(z,(a[0]+b[0])/2,(a[1]+b[1])/2)}return}
    if(!st&&side(e)&&e.pressure&&e.buttons&&o.on())return down(e);
    if(!st||e.pointerId!==st.id)return;e.preventDefault();
    if(e.pointerType==='pen'){if(st.air){if(e.pressure)st.air=0;else if(e.timeStamp-st.air>80){barrel=seen1=true;toEr()}else return}else if(e.buttons&34&&st.t==='pen'&&st.p.length<30)toEr();if(st.t==='er'&&!e.pressure)return}
    st.far=Math.max(st.far||0,Math.hypot(e.clientX-st.cx,e.clientY-st.cy));
    if(st.t==='move'){const [x,y]=pt(e),k=st.size?Math.max(Math.min(1,18/st.d0),Math.min(8,Math.hypot(Math.max(1,x-st.o[0]),Math.max(1,y-st.o[1]))/st.d0)):1;if(!st.on&&Math.hypot(e.clientX-st.cx,e.clientY-st.cy)<4)return;st.on=true;
      const one=st.size&&st.from.length===1&&st.from[0].k==='l'&&st.from[0]; // một tờ giấy lật: kéo góc đổi bề ngang, bề cao tuỳ ý, chữ giữ nguyên cỡ
      B.sel.now=one?[(([w,h])=>({...one,p:[one.p[0],one.p[1],0,r1(Math.max(one.p[0]+w,Math.min(B.w,x-6))),r1(Math.max(one.p[1]+h,Math.min(B.h,y-6))),0]}))(flMin(one))]:st.from.map(s=>st.size?map(s,k,...st.o,0,0):map(s,1,0,0,x-st.x,y-st.y));
      under.querySelectorAll('.sel').forEach(x=>x.remove());for(const e of [over,top])e.querySelectorAll('.sel').forEach(x=>x.remove());if(!st.clean){st.clean=true;redrawRest()}
      for(const s of B.sel.now)if(isObj(s)){const el=objEl(s,B);el.classList.add('sel');layer(s,1).append(el)}live();return}
    if(st.t==='text'||st.t==='flip')return;
    const l=e.getCoalescedEvents?.()||[];for(const x of l.length?l:[e])st.t==='er'?rub(x):addPt(x);if(st.t!=='er')live();
  }
  function redrawRest(){const n=B.sel.now;B.sel.now=[];B.draw();B.sel.now=n}
  function finishEr(){const h=B.hist();h.u.push({a:[...st.add],d:st.gone});h.r=[]}
  function up(e){
    if(poke&&e.pointerType==='touch'){const k=poke;poke=null;if(e.type==='pointerup'&&!st&&e.timeStamp-k.t<450&&Math.hypot(e.clientX-k.x,e.clientY-k.y)<8)k.tb?tbAct(B,k.tb):flTurn(B,k.f)}
    touches.delete(e.pointerId);if(touches.size<2){if(pinch?.from&&B.sel){B.settle();B.draw();toolbar()}pinch=null}if(v&&!st&&!touches.size&&e.timeStamp-v.t<60)coast();v=null;if(!st||e.pointerId!==st.id)return;const s=st;st=null;barrel=false;clearTimeout(s.hold);s.el?.remove();const cancel=e.type==='pointercancel',far=s.far||0,tap=far<6;
    if(s.t==='er'){st=s;if(s.gone.length||s.add.size)finishEr();st=null;toolbar();return}
    if(s.t==='move'){if(cancel)B.sel.now=s.from;else if(s.on){if(s.size)flRoom();B.settle()}else if(tap&&!s.size&&B.sel.now.length===1&&B.sel.now[0].k==='l')flTurn(B,B.sel.now[0]);B.draw();toolbar();return}
    if(s.t==='flip'){if(tap&&!cancel)flTurn(B,s.fl);B.draw();return}
    if((cancel&&s.t!=='pen')||s.air){B.draw();return}
    if(tap&&!cancel){const h=tbHot(B,s.x,s.y);if(h){B.draw();return tbAct(B,h)}}
    if(s.t==='text'&&tap&&!s.fl){const q=B.list().findLast(q=>q.k==='tb'&&tbCell(q,s.x,s.y)),i=q&&tbCell(q,s.x,s.y);if(i&&i[0]<q.d.length&&!B.list().some(h=>h.k==='t'&&hits(h,s.x,s.y,0)))return B.table(q.id,...i)}
    if(s.t==='text'){if(tap&&s.fl){if(!s.skip)editFlap(s.fl)}else if(tap){const h=B.list().findLast(q=>q.k==='t'&&hits(q,s.x,s.y,4));if(h||!s.skip)edit(h,s.x,s.y)}return}
    if(s.t==='lasso'){
      if(s.wand){B.draw();const ch=T.tool==='chart';if(ch&&far<10){const h=B.list().findLast(q=>q.k==='g'&&hits(q,s.x,s.y,0));if(h)grEdit(B,h);return}if(far>=10&&s.p.length>=18){const q=[];for(let i=0;i<s.p.length;i+=3)q.push(s.p[i],s.p[i+1]);(ch?grCircle:wandBoard)(B,q)}return}
      if(s.fl){const f=B.list().includes(s.fl)&&s.fl,k=f&&flSide(f),l=f&&f[k]||[],one=tap||s.p.length<12,[fx,fy]=s.fl.p,poly=[];for(let i=0;i<s.p.length;i+=3)poly.push(s.p[i]-fx,s.p[i+1]-fy); // gỡ thứ trên giấy ra để dời, bỏ chọn thì nó dính lại
        const h=one&&l.findLast(q=>hits(q,s.x-fx,s.y-fy,8/S)),g=one?h?[h]:[]:l.filter(q=>flPicked(q,poly));
        if(g.length){const out=g.map(q=>map(q,1,0,0,fx,fy));B.commit([flWith(f,k,l.filter(q=>!g.includes(q))),...out],[f]);B.select(out);B.sel.lift=1;return}if(one){B.select(f?[f]:[]);return}}
      if(tap||s.p.length<12){const h=B.list().findLast(q=>hits(q,s.x,s.y,8/S));B.select(h?[h]:[]);return}
      const poly=[];for(let i=0;i<s.p.length;i+=3)poly.push(s.p[i],s.p[i+1]);if(tbPick(B,poly))return;
      B.select(B.list().filter(q=>flPicked(q,poly)));return}
    if(s.t==='tape'){if(tap){const h=B.list().findLast(q=>q.k==='m'&&hits(q,s.x,s.y,0));if(h)flip(h)}else if(s.p.length>3)B.commit([{k:'m',id:uid(),c:s.c,w:s.w,p:s.p}].map(k=>s.g!=null&&o.fo?.()?foFix(o.fo(),k,s.g):k),[]);B.draw();toolbar();return}
    if(s.p.length){let p=s.p;if(!s.snap&&s.t==='pen'&&!(s.hl&&T.straight)&&s.end&&!tap)p.push(r1(s.end[0]),r1(s.end[1]),p[p.length-1]);if(s.auto&&!s.snap){const q=toShape(p);if(q){p=q;s.ln=1}}
      const k={c:s.c,w:s.w,p,...s.au};if(s.hl)k.hl=1;else if(s.ln)k.ln=1;else if(s.k)k.k=s.k;if(s.t!=='fig'||!tap){const f=s.fl&&B.list().find(q=>q.id===s.fl.id);if(f){const d=flSide(f);B.commit([flWith(f,d,[...(f[d]||[]),map(k,1,0,0,-f.p[0],-f.p[1])])],[f])}else{const z=s.g!=null&&o.fo?.(),q=z?foFix(z,k,s.g):k,t=s.t==='pen'&&tbTake(B.list(),q);if(t){B.commit([t[0]],[t[1]]);tbSoon(B,t[0].id)}else{B.commit([q],[]);o.drew?.(q);if(!q.hl&&!z&&!B.sel&&!ed&&!rubF&&base.width&&seen()&&!o.fo?.()&&!gaLate()){drawStroke(base.getContext('2d'),q,R);B.drawSel();return toolbar()}}}}} // trang nhiều nét: chỉ vẽ thêm nét mới, không vẽ lại cả trang
    B.draw();toolbar();
  }
  function coast(){let {x,y}=v,t=performance.now();const step=n=>{const d=Math.min(40,n-t);t=n;sc.scrollLeft-=x*d;sc.scrollTop-=y*d;const k=Math.exp(-d/320);x*=k;y*=k;if(Math.hypot(x,y)>.03)glide=requestAnimationFrame(step)};glide=requestAnimationFrame(step)} // nhấc tay thì trang trôi thêm một chút
  function edit(s,x,y){
    const el=objEl(s||{k:'t',t:'',c:T.textC,z:T.textZ,f:T.textF,p:[r1(x),r1(Math.max(0,y-T.textZ*.7)),0,0,0,0]},B);el.classList.add('edit');el.contentEditable='plaintext-only';if(el.contentEditable!=='plaintext-only')el.contentEditable='true';el.spellcheck=false;
    const au=s?s.a&&{a:s.a}:gaStamp();let fin=false;const done=()=>{if(fin)return;fin=true;const t=el.innerText.replace(/\n$/,''),w=el.offsetWidth,h=el.offsetHeight;ed=null;el.remove();
      const l=el.offsetLeft,p=s?s.p:[parseFloat(el.style.left),parseFloat(el.style.top)],z=parseFloat(el.style.fontSize),c=el._c||s?.c||T.textC,f=el._f||s?.f||(s?'be':T.textF);
      if(t.trim()&&(t!==s?.t||z!==s.z||c!==s.c||f!==(s.f||'be')))B.commit([{k:'t',t,c,z,...(f==='be'?{}:{f}),...au,w:0,p:[p[0],p[1],0,r1(p[0]+w),r1(p[1]+h),0]}],s?[s]:[]);else if(!t.trim()&&s)B.commit([],[s]);B.draw();toolbar()};
    ed={el,s,done};el.onblur=()=>setTimeout(()=>{if(!document.activeElement?.closest?.('#inkbar,#pop'))done()},0);el.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')done()};el.onpointerdown=e=>e.stopPropagation();
    B.draw();el.focus();const r=document.createRange();r.selectNodeContents(el);r.collapse(false);getSelection().removeAllRanges();getSelection().addRange(r);toolbar();
  }
  function flRoom(){ // giấy bị kéo nhỏ quá thì cao thêm cho vừa chữ gõ
    const s=B.sel.now[0];if(B.sel.now.length>1||s.k!=='l')return;const h=Math.max(...[...objEl(s,B).querySelectorAll('.ft')].map(t=>t.textContent?FTOP+t.scrollHeight+FROOM:0));if(h>flH(s))B.sel.now=[flTall(s,h)];
  }
  const flTall=(s,h)=>{const y=Math.max(0,Math.min(s.p[1],B.h-h));return {...s,p:[s.p[0],r1(y),0,s.p[3],r1(y+h),0]}};
  function editFlap(s){ // gõ lên mặt đang thấy của giấy lật; chữ dài thì giấy cao thêm
    B.unsel();const k=flSide(s),y=flStyle(s,k),el=flEl(s,B,1),t=el.querySelector(`.f${k}>.ft`),au=s['t'+k]||'';let fin=false;
    el.classList.add('edit');t.contentEditable='plaintext-only';if(t.contentEditable!=='plaintext-only')t.contentEditable='true';t.spellcheck=false;t.setAttribute('role','textbox');t.setAttribute('aria-label',k==='a'?'Chữ mặt ngoài':'Chữ mặt dưới');
    const room=()=>Math.max(flH(s),FTOP+t.scrollHeight+FROOM),done=()=>{if(fin)return;fin=true;const v=t.innerText.replace(/\n$/,''),h=room(),n={z:t._z||y.z,c:t._c||y.c,f:t._f||y.f};ed=null;el.remove();
      if(B.list().includes(s)&&(v!==au||v&&(n.z!==y.z||n.c!==y.c||n.f!==y.f))){const x=v.trim()?{...s,['t'+k]:v,['s'+k]:n}:{...s};if(!v.trim())delete x['t'+k];B.commit([h>flH(s)?flTall(x,r1(h)):x],[s])}B.draw();toolbar()};
    ed={el,s,done,tx:t};t.oninput=()=>el.style.height=room()+'px';t.onblur=()=>setTimeout(()=>{if(!document.activeElement?.closest?.('#inkbar,#pop'))done()},0);t.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')done()};el.onpointerdown=e=>e.stopPropagation();
    el.onclick=e=>{e.stopPropagation();t.focus()};act=B;B.draw();t.focus({preventScroll:true});const r=document.createRange();r.selectNodeContents(t);r.collapse(false);getSelection().removeAllRanges();getSelection().addRange(r);toolbar();
  }
  B.flap=s=>{ed?.done();const x=B.list().find(q=>q.id===s.id);if(x)editFlap(x)};
  B.table=(id,r,c)=>{ed?.done();B.unsel();const s=tbFind(B,id);if(!s?.d[r]||c>=s.cw.length)return;act=B;const x=tbOpen(B,s,r,c);let fin=false;ed={el:x.el,s,tbl:1,done(){if(fin)return;fin=true;ed=null;x.el.remove();x.end();B.draw();toolbar()}};B.draw();x.show();toolbar()};
  B.flapOn=()=>ed?.tx&&ed.s.id;B.flapEnd=()=>ed?.done();
  B.style=(c,z,f)=>{if(ed?.tbl)return true;if(ed?.tx){const t=ed.tx;if(f){t.style.fontFamily=fontOf(f);t._f=f}if(c){t.style.color=c;t._c=c}if(z){t.style.fontSize=z+'px';t._z=z}t.focus();return true}if(ed){if(f){ed.el.style.fontFamily=fontOf(f);ed.el._f=f}if(c){ed.el.style.color=c;ed.el._c=c}if(z)ed.el.style.fontSize=z+'px';ed.el.focus();return true}return false};
  base.addEventListener('pointerdown',down);base.addEventListener('contextmenu',e=>{e.preventDefault();if(!st)ctx=e.timeStamp});base.addEventListener('pointermove',move);base.addEventListener('pointerup',up);base.addEventListener('pointercancel',up);base.addEventListener('contextmenu',e=>e.preventDefault());
  if(!o.note)new ResizeObserver(()=>{if(!st&&!ed)B.fit()}).observe(sc);
  return B;
}

/* ---- Ảnh ---- */
async function shrinkImage(file){ // vừa một bản ghi đồng bộ (tối đa khoảng 1 MB sau khi nén)
  const im=await createImageBitmap(file);let k=Math.min(1,1600/Math.max(im.width,im.height)),q=.86;
  for(;;){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);const d=c.toDataURL('image/webp',q);if(d.length<9e5||k<.1)return {d,w:im.width,h:im.height};k*=.8;q=Math.max(.6,q-.06)}
}
async function addImage(B,file){
  if(!B||!file)return;let r;try{r=await shrinkImage(file)}catch{return toast('Không đọc được ảnh này.')}
  const id='img_'+uid();save('ink',{id,note:B.o.owner(),s:[],d:r.d});const [x,y]=B.center(),k=Math.min(B.w*.5/r.w,B.h*.5/r.h,1),w=r.w*k,h=r.h*k;
  B.unsel();B.add([{k:'i',src:id,w:0,p:[r1(x-w/2),r1(y-h/2),0,r1(x+w/2),r1(y+h/2),0]}]);
}

/* ---- Thanh công cụ ---- */
const SW=['#1b2140','#5f6b7a','#d42f2f','#e8762c','#e0a100','#12805c','#1f9fb0','#2f5fd0','#7656c4','#d43f70','#8a5a3c','#f08aa8'],SWQ=['#1b2140','#d42f2f','#e8762c','#12805c','#2f5fd0','#7656c4'],HSW=['#ffd84d','#ffbe7a','#ffb0c8','#d9b8ff','#9fd0ff','#8fe3b0','#c9ec6a','#d5dbe3'],TSW=['#8fdcc0','#ffb0c8','#c9b8f5','#ffd98a'];
const ico=(i,t,a,on)=>`<button class="ib${on?' on':''}" data-o="${a}" title="${t}" aria-label="${t}"${on!==undefined?` aria-pressed="${!!on}"`:''}><svg class="ic" aria-hidden="true"><use href="#i-${i}"/></svg></button>`;
const penSvg=(q,hl)=>`<svg viewBox="0 0 26 44" aria-hidden="true"><g stroke="var(--bo)" stroke-width="1.6" stroke-linejoin="round">${hl?`<path d="M9 13 11 5.500 17 3.500V13z" fill="${q.c}"/><path d="M6.500 13h13v31h-13z" fill="#fff"/><path d="M6.500 22h13v22h-13z" fill="${q.c}"/>`
  :q.k==='b'?`<path d="M8 15 13 3l5 12z" fill="${q.c}"/><path d="M7 15h12v29H7z" fill="#fff"/><path d="M7 21h12v5H7z" fill="${q.c}"/>`:q.k==='c'?`<path d="M9.500 14 9 4.500 17 3v11z" fill="${q.c}"/><path d="M7 14h12v30H7z" fill="#fff"/><path d="M7 27h12v17H7z" fill="${q.c}"/>`
  :`<path d="M7.500 15C8 10 11 6 13 3c2 3 5 7 5.500 12z" fill="${q.c}"/><path d="M13 4v7" stroke="#fff" stroke-width="1.200"/><path d="M7 15h12v29H7z" fill="#fff"/><path d="M7 15h12v4H7z" fill="${q.c}"/>`}</g></svg>`;
const dots=(l,on,a)=>`<span class="dots">${l.map(c=>`<button data-o="${a}" data-v="${c}" style="--c:${c}" aria-label="Màu ${c}" aria-pressed="${c===on}"></button>`).join('')}</span>`;
const seg=(l,on,a)=>`<span class="seg">${l.map(([v,t,i])=>`<button data-o="${a}" data-v="${v}" title="${t}" aria-label="${t}" aria-pressed="${String(on)===String(v)}">${i?`<svg class="ic" aria-hidden="true"><use href="#i-${i}"/></svg>`:t}</button>`).join('')}</span>`;
const btn=(t,a,c='')=>`<button class="pill ${c}" data-o="${a}">${t}</button>`;
let barKey='';
function toolbar(){
  richBar();
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===N.mode));
  const nd=N.mode==='draw'&&!!N.note&&!isMind(N.note)&&!!$('#editor').offsetParent,bd=typeof RD!=='undefined'&&RD.mode==='draw'&&RD.open?.type==='pdf'&&document.body.dataset.page==='note'&&!RD.text;
  $('#inkbar').hidden=!(nd||bd);if(!nd&&act?.o.note)act=bd?RD.board:null;if(!bd&&typeof RD!=='undefined'&&act===RD.board)act=nd?N.board:null;if(!act)act=nd?N.board:bd?RD.board:null;
  document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===T.tool));$('#penonly').checked=T.penOnly;
  const h=act?.o.id()?act.hist():{u:[],r:[]};$('#undo').disabled=!h.u.length;$('#redo').disabled=!h.r.length;
  const t=T.tool,sel=act?.sel;let x='';
  if(sel?.now.every(s=>s.k==='l'))x=dots(FSW,sel.now[0].c,'selc')+(sel.now.length===1?btn(OPEN.has(sel.now[0].id)?'Đậy lại':'Lật lên','flturn')+btn('Gõ chữ','fltype'):'')+btn('Nhân đôi','dup')+btn('Chép','copy')+btn('Xoá','del','bad');
  else if(sel)x=(sel.now.every(s=>s.k==='i'||s.k==='g'&&s.y==='p')?'':dots(['#1b2140','#d42f2f','#2f5fd0','#12805c'],'','selc'))+(sel.now.some(isPic)?ico('minus','Thu nhỏ','sz-')+ico('plus','Phóng to','sz+'):'')+(sel.now.length===1&&sel.now[0].k==='tb'?btn('Gõ vào bảng','tbtype')+btn('+ Hàng','tbrow')+btn('+ Cột','tbcol'):sel.now.length===1&&sel.now[0].k==='g'?btn('Sửa số','gredit'):sel.now.some(s=>!s.hl&&(s.k==='t'||!isObj(s)))?btn('Thành biểu đồ','tochart'):'')+(act.o.note&&sel.now.every(foMarkable)?'<span class="tip">Tiêu đề</span>'+seg([[1,'1'],[2,'2'],[3,'3']],foLv(sel.now),'hhl'):'')+(act.o.note&&sel.now.every(flFree)?btn('Giấu dưới giấy lật','flwrap'):'')+btn('Nhân đôi','dup')+btn('Chép','copy')+btn('Xoá','del','bad');
  else if(t==='pen'||t==='hl'){const hl=t==='hl',l=hl?T.hls:T.pens,i=hl?T.hi:T.pi;x=`<span class="pens">${l.map((q,j)=>`<button data-o="pen" data-v="${j}" aria-pressed="${i===j}" aria-label="${hl?'Dạ quang':'Bút'} ${j+1}${hl&&tnName(q.c)?', '+tnName(q.c):''}" title="${hl&&tnName(q.c)?tnName(q.c)+'. ':''}Bấm lần nữa để đổi cỡ nét${hl?'':' và kiểu bút'}">${penSvg(q,hl)}</button>`).join('')}</span>${hl?tnPick(HLC,l[i].c,c=>`data-o="penc" data-v="${c}"`):dots(SWQ,l[i].c,'penc')}${ico('plus',hl?'Thêm dạ quang':'Thêm bút','newpen')}${hl?ico('straight','Luôn kẻ thẳng','straight',T.straight):''}`}
  else if(t==='eraser')x=seg([[false,'Cả nét'],[true,'Từng phần']],T.erPart,'erpart')+seg([[6,'Nhỏ'],[11,'Vừa'],[24,'To']],T.erW,'erw')+btn('Xoá hết trang','clear','bad');
  else if(t==='lasso')x=T.clip?btn('Dán','paste'):'<span class="tip">Khoanh quanh nét muốn chọn, hoặc chạm vào nó</span>';
  else if(t==='wand')x=`<span class="tip">Khoanh quanh câu hỏi hoặc đoạn khó, ${wandAI()} trả lời ngay bên dưới</span>`;
  else if(t==='chart')x='<span class="tip">Khoanh các con số hoặc</span>'+btn('Tự gõ số','chartnew');
  else if(t==='shape')x=seg([['auto','Tự nhận hình','auto'],['line','Đường thẳng','straight'],['arrow','Mũi tên','arrow'],['rect','Hình chữ nhật','rect'],['ell','Hình tròn','ell']],T.shape,'shape')+dots(['#1b2140','#d42f2f','#2f5fd0','#12805c'],T.pens[T.pi].c,'penc');
  else if(t==='text')x=btn('A−','tz-')+btn('A+','tz+')+btn('Phông: '+FN[T.textF][0],'tfont')+dots(['#1b2140','#d42f2f','#2f5fd0','#12805c'],T.textC,'textc');
  else if(t==='tape')x=dots(TSW,T.tapeC,'tapec')+seg([[24,'Mảnh'],[34,'Vừa'],[56,'Dày']],T.tapeW,'tapew')+(act?.list().some(s=>s.k==='m')?btn(act.list().some(s=>s.k==='m'&&!OPEN.has(s.id))?'Mở hết':'Che hết','tapes'):'');
  if(!sel)x+=favBtn();drawFavs();
  if(x!==barKey){barKey=x;$('#opts').innerHTML=x}
  $('#inkbar').style.setProperty('--pc',(t==='hl'?T.hls[T.hi]:T.pens[T.pi]).c);placeInk(bd&&(!nd||act===RD.board)?$('#rscroll'):$('#scroller'));
}
// Thanh nổi: chưa kéo thì nằm cuối khung đang viết; kéo rồi thì nhớ chỗ theo tỉ lệ của vùng làm việc
let inkPane=null,inkOpts=false;
function optsOpen(v){if(inkOpts!==v){inkOpts=v;placeInk()}}
function placeInk(pane=inkPane){placeBar(pane);twPut()}
function placeBar(pane){
  const b=$('#inkbar'),w=$('#work');inkPane=pane;if(b.hidden||!w.clientWidth)return;const V=!!T.vert;b.classList.toggle('vert',V);b.classList.toggle('slim',!V&&w.clientWidth<388);b.classList.toggle('roomy',V?w.clientHeight>=620:w.clientWidth>=600);b.style.setProperty('--ih',w.clientHeight-8+'px');{const t=$('#inkturn'),l=V?'Xoay ngang thanh bút':'Xoay dọc thanh bút';if(t.title!==l){t.title=l;t.setAttribute('aria-label',l)}}b.classList.toggle('mini',!!T.fold);b.classList.toggle('open',inkOpts||!!act?.sel);
  const W=w.clientWidth-b.offsetWidth-8,H=w.clientHeight-b.offsetHeight-8,q=w.getBoundingClientRect(),r=(pane?.offsetParent?pane:w).getBoundingClientRect();let x,y;
  if(T.bx!=null){x=4+T.bx*W;y=4+T.by*H}else if(V){x=r.left-q.left+10;y=r.top-q.top+(r.height-b.offsetHeight)/2}else{x=T.fold?r.right-q.left-b.offsetWidth-10:r.left-q.left+(r.width-b.offsetWidth)/2;y=r.bottom-q.top-b.offsetHeight-10}
  x=Math.max(4,Math.min(4+W,x));y=Math.max(4,Math.min(4+H,y));
  if(T.bx==null){const z=$('#qbtn').getBoundingClientRect(),l=q.left+x,t=q.top+y;if(z.width&&l<z.right&&l+b.offsetWidth>z.left&&t<z.bottom&&t+b.offsetHeight>z.top)y=Math.max(4,z.top-q.top-b.offsetHeight-8)} // chưa kéo thì tránh nút ghi nhanh
  b.style.left=x+'px';b.style.top=y+'px';b.classList.toggle('up',y>w.clientHeight/2);
  const o=$('#opts');if(V){ // thanh dọc: phần chọn màu, cỡ nét nằm bên cạnh, phía còn trống
    const L=x+b.offsetWidth/2<w.clientWidth/2;b.style.setProperty('--ow',Math.max(120,(L?w.clientWidth-x-b.offsetWidth:x)-12)+'px');o.style.left=L?b.offsetWidth+6+'px':-o.offsetWidth-6+'px';o.style.top=Math.max(4-y,Math.min(w.clientHeight-4-y-o.offsetHeight,0))+'px';return}
  o.style.top='';b.style.setProperty('--ow',w.clientWidth-8+'px');o.style.left=Math.max(4-x,Math.min(w.clientWidth-4-x-o.offsetWidth,(b.offsetWidth-o.offsetWidth)/2))+'px';
}
function turnInk(){T.vert=!T.vert;T.bx=T.by=null;closePop();saveT();placeInk()}
function foldInk(v){T.fold=v;inkOpts=false;closePop();saveT();placeInk()}
function dragInk(){
  const b=$('#inkbar'),w=$('#work');let d=null,moved=false;
  b.addEventListener('pointerdown',e=>{moved=false;if(!T.fold&&!e.target.closest('#inkgrip'))return;d={x:e.clientX,y:e.clientY,l:b.offsetLeft,t:b.offsetTop,id:e.pointerId}});
  addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!moved&&Math.hypot(dx,dy)<6)return;moved=true;closePop();const W=w.clientWidth-b.offsetWidth-8,H=w.clientHeight-b.offsetHeight-8,f=(v,m)=>m>0?Math.max(0,Math.min(1,(v-4)/m)):0;T.bx=f(d.l+dx,W);T.by=f(d.t+dy,H);placeInk()});
  const end=e=>{if(d&&e.pointerId===d.id){d=null;if(moved)saveT()}};addEventListener('pointerup',end);addEventListener('pointercancel',end);
  b.addEventListener('click',e=>{if(moved){moved=false;e.stopPropagation();e.preventDefault()}else if(T.fold){e.stopPropagation();foldInk(false)}},true);
  $('#inkfold').onclick=()=>foldInk(true);$('#inkturn').onclick=turnInk;$('#inkmore').onclick=e=>menu(e.currentTarget,[...($('#redo').disabled||$('#redo').offsetWidth?[]:[['Làm lại',()=>act?.undo(1)]]),...($('#addstk').offsetWidth?[]:[['Sticker',()=>stkPop($('#inkmore'))]]),...($('#addtb').offsetWidth?[]:[['Thêm bảng',()=>tbPop($('#inkmore'))]]),...($('#addimg').offsetWidth?[]:[['Chèn ảnh',()=>$('#imgf').click()]]),...($('#inkturn').offsetWidth?[]:[['Xoay dọc thanh bút',turnInk]]),...(T.order?[['Về thứ tự nút ban đầu',()=>{T.order=null;saveT();orderTools()}]]:[]),[T.penOnly?'✓ Chỉ nhận bút':'Chỉ nhận bút',()=>{T.penOnly=!T.penOnly;T.penAsked=true;saveT();toolbar()}],[T.eq?'✓ Tự tính dấu =':'Tự tính dấu =',()=>T.eq?eqSet(false):eqAsk()],...($('#inkfold').offsetWidth?[]:[['Thu nhỏ thanh',()=>foldInk(true)]])]);
  const o=new ResizeObserver(()=>placeInk());o.observe(w);o.observe(b);o.observe($('#src'));o.observe($('#scroller'));
}
const popY=(e,r)=>e.style.top=(r.bottom+8+e.offsetHeight<innerHeight-8?r.bottom+8:Math.max(8,r.top-e.offsetHeight-8))+'px'; // sát đáy thì mở lên trên
function closePop(){$('#pop').hidden=true}
function penPop(at){
  const hl=T.tool==='hl',l=hl?T.hls:T.pens,i=hl?T.hi:T.pi,q=l[i],e=$('#pop'),r=at.getBoundingClientRect();
  e.innerHTML=`<button class="ib dx" data-o="shut" title="Đóng" aria-label="Đóng"><svg class="ic" aria-hidden="true"><use href="#i-x"/></svg></button><b class="ptt">${hl?'Chỉnh dạ quang':'Chỉnh bút'}</b>${hl?'':`<div>${seg([['f','Bút máy'],['b','Bút bi'],['c','Thư pháp']],q.k,'kind')}</div>`}${hl?tnPick(HLC,q.c,c=>`data-o="color" data-v="${c}"`)+'<small class="tip">Màu khác, không có ý nghĩa riêng</small>':''}<div class="sw">${dots(hl?HSW.filter(c=>!HLC.includes(c)):SW,q.c,'color')}<label class="more" title="Màu khác"><input type="color" value="${q.c}" aria-label="Màu khác"></label></div><label class="rng">Cỡ nét<input type="range" min="${hl?8:.8}" max="${hl?60:14}" step="${hl?1:.2}" value="${q.w}" aria-label="Cỡ nét"></label><canvas width="520" height="112"></canvas>${hl?'':`<div class="rng">Chống rung ${seg([[0,'Tắt'],[1,'Nhẹ'],[2,'Mạnh']],T.steady,'steady')}</div>`}${l.length>1?btn('Bỏ khỏi thanh','rmpen','bad'):''}`;
  e.hidden=false;const w=e.offsetWidth;e.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';popY(e,r);
  const show=()=>{const g=wipe(e.querySelector('canvas')),p=[];for(let k=0;k<=40;k++)p.push(20+k*5.500,28+(hl?0:Math.sin(k/4)*14),.25+.5*Math.sin(k/40*Math.PI));drawStroke(g,{...q,k:q.k==='f'?undefined:q.k,hl:hl?1:0,p},2)};show();
  const put=()=>{saveT();toolbar();show()};
  e.querySelector('[type=color]').oninput=x=>{q.c=x.target.value;put()};e.querySelector('[type=range]').oninput=x=>{q.w=+x.target.value;put()};
  e.onclick=x=>{const b=x.target.closest('[data-o]');if(!b)return;const v=b.dataset.v;switch(b.dataset.o){case 'shut':return closePop();case 'kind':q.k=v;break;case 'color':q.c=v;break;case 'steady':T.steady=+v;break;case 'rmpen':return sure(hl?'cây dạ quang này khỏi thanh':'cây bút này khỏi thanh','',()=>{l.splice(i,1);if(hl)T.hi=0;else T.pi=0;saveT();toolbar();closePop()})}put();const a=$('#opts .pens').children[i];if(a)penPop(a)};
}
/* ---- Yêu thích: cất bút (hoặc công cụ) kèm màu, cỡ nét; chạm một cái là lấy ra. Mỗi mục là {t:công cụ, …thiết lập} trong T.fav ---- */
const FAVK={eraser:['erPart','erW'],shape:['shape'],text:['textC','textZ','textF'],tape:['tapeC','tapeW']};
const favNow=()=>{const t=T.tool;if(t==='pen'||t==='hl'){const q=t==='hl'?T.hls[T.hi]:T.pens[T.pi];return {t,k:q.k||'',c:q.c,w:q.w}}const o={t};for(const k of FAVK[t]||[])o[k]=T[k];return o};
const favSame=(a,b)=>a.t===b.t&&Object.keys({...a,...b}).every(k=>a[k]===b[k]),favAt=()=>{const n=favNow();return (T.fav||[]).findIndex(f=>favSame(f,n))};
const favBtn=()=>{const on=favAt()>=0,l=on?'Bỏ khỏi yêu thích':'Cất vào yêu thích';return `<button class="ib favb${on?' on':''}" data-o="fav" aria-pressed="${on}" title="${l}" aria-label="${l}"><svg class="ic" aria-hidden="true"><use href="#i-star"/></svg></button>`};
function favToggle(){const l=T.fav||=[],i=favAt();if(i>=0){l.splice(i,1);return toast('Đã bỏ khỏi yêu thích.')}if(l.length>=10)return toast('Khu yêu thích đã có 10 mục. Bạn bỏ bớt một mục rồi thêm nhé.');l.push(favNow());toast('Đã cất vào yêu thích.')}
function favPick(i){
  const f=T.fav[i];if(!f)return;act?.unsel();closePop();T.tool=f.t;
  if(f.t==='pen'||f.t==='hl'){ // có sẵn cây y hệt thì dùng cây đó, không thì mượn một chỗ riêng (loan) để không đổi các cây bút khác
    const l=f.t==='hl'?T.hls:T.pens;let j=l.findIndex(q=>(q.k||'')===f.k&&q.c===f.c&&q.w===f.w);if(j<0){const q={c:f.c,w:f.w,loan:1};if(f.k)q.k=f.k;j=l.findIndex(q=>q.loan);if(j<0)j=l.push(q)-1;else l[j]=q}T[f.t==='hl'?'hi':'pi']=j}
  else for(const k of FAVK[f.t]||[])T[k]=f[k];
  saveT();toolbar();optsOpen(false);
}
let favKey='';
function drawFavs(){
  const l=T.fav||[],n=favAt(),e=$('#favs'),h=l.map((f,i)=>{const b=document.querySelector(`#inkbar [data-tool="${f.t}"]`),t=b?.title||'';if(!b)return '';const c=f.c||f.textC||f.tapeC;
    return `<button data-fav="${i}" title="${esc(t)} yêu thích" aria-label="${esc(t)} yêu thích ${i+1}" aria-pressed="${i===n}">${f.t==='pen'||f.t==='hl'?penSvg(f,f.t==='hl'):b.querySelector('svg').outerHTML}${c?`<i style="background:${esc(c)};height:${f.w?Math.max(2,Math.min(8,f.t==='hl'?f.w/5:f.w)):4}px"></i>`:''}</button>`}).join('');
  if(h!==favKey){favKey=h;e.innerHTML=h;e.hidden=!h}
}
/* ---- Đổi chỗ: nhấn giữ một nút, một cây bút hoặc một mục yêu thích rồi kéo ---- */
let TORD=null;
function orderTools(){const e=$('#inkbar .tools');TORD||=[...e.children].map(b=>b.dataset.tool);const o=T.order||TORD,at=b=>{const i=o.indexOf(b.dataset.tool);return i<0?99:i};[...e.children].map((b,i)=>[at(b),i,b]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).forEach(x=>e.append(x[2]))}
function initSort(){
  const bar=$('#inkbar');let g=null,skip=false;orderTools();$('#favs').onclick=e=>{const b=e.target.closest('[data-fav]');if(b)favPick(+b.dataset.fav)};
  const lift=()=>{if(!g)return;g.on=true;g.b.classList.add('lift');bar.classList.add('sorting');closePop();try{g.box.setPointerCapture(g.id)}catch{}try{navigator.vibrate?.(12)}catch{}};
  const drop=save=>{if(!g)return;clearTimeout(g.tm);const {b,box,on,from}=g;g=null;if(!on)return;b.classList.remove('lift');bar.classList.remove('sorting');skip=true;setTimeout(()=>skip=false,80);
    const l=[...box.children],to=l.indexOf(b);if(!save||to===from){if(to!==from)box.insertBefore(b,l.filter(x=>x!==b)[from]||null);return}
    if(box.id==='favs'){T.fav.splice(to,0,T.fav.splice(from,1)[0]);favKey=''}
    else if(box.classList.contains('tools'))T.order=l.map(x=>x.dataset.tool);
    else{const p=T.tool==='hl'?T.hls:T.pens,k=T.tool==='hl'?'hi':'pi',cur=p[T[k]];p.splice(to,0,p.splice(from,1)[0]);T[k]=p.indexOf(cur);barKey=''}
    saveT();toolbar()};
  bar.addEventListener('pointerdown',e=>{skip=false;const b=e.target.closest('.tools>button,.pens>button,#favs>button');if(!b||T.fold||g||e.button>0&&e.pointerType==='mouse')return;const box=b.parentElement;g={b,box,id:e.pointerId,x:e.clientX,y:e.clientY,from:[...box.children].indexOf(b),on:false};g.tm=setTimeout(lift,380)});
  addEventListener('pointermove',e=>{if(!g||e.pointerId!==g.id)return;if(!g.on){if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>9){clearTimeout(g.tm);g=null}return}
    const V=getComputedStyle(g.box).flexDirection==='column',l=[...g.box.children].filter(x=>x!==g.b),p=V?e.clientY:e.clientX,n=l.find(x=>{const r=x.getBoundingClientRect();return p<(V?r.top+r.height/2:r.left+r.width/2)})||null;if(g.b.nextElementSibling!==n)g.box.insertBefore(g.b,n)});
  addEventListener('pointerup',e=>{if(g&&e.pointerId===g.id)drop(true)});addEventListener('pointercancel',e=>{if(g&&e.pointerId===g.id)drop(false)});
  bar.addEventListener('touchmove',e=>{if(g?.on)e.preventDefault()},{passive:false});bar.addEventListener('contextmenu',e=>e.preventDefault());
  bar.addEventListener('click',e=>{if(skip){skip=false;e.stopPropagation();e.preventDefault()}},true);
}
function setTool(t){act?.unsel();closePop();T.tool=t;saveT();toolbar()}
function doOpt(b){
  const a=b.dataset.o,v=b.dataset.v,B=act;if(a!=='pen')closePop();
  switch(a){
    case 'fav':favToggle();break;
    case 'pen':{const k=T.tool==='hl'?'hi':'pi';if(T[k]===+v){if($('#pop').hidden)penPop(b);else closePop();return}closePop();T[k]=+v;break}
    case 'newpen':{const hl=T.tool==='hl',l=hl?T.hls:T.pens;if(l.length>=10)return toast('Thanh đã có 10 bút. Bạn bỏ bớt một cây rồi thêm nhé.');l.push({...l[hl?T.hi:T.pi]});T[hl?'hi':'pi']=l.length-1;saveT();toolbar();return penPop($('#opts .pens').lastElementChild)}
    case 'straight':T.straight=!T.straight;break;case 'erpart':T.erPart=v==='true';break;case 'erw':T.erW=+v;break;case 'shape':T.shape=v;break;case 'penc':if(T.tool==='hl'){const j=T.hls.findIndex(q=>q.c===v);if(j>=0)T.hi=j;else T.hls[T.hi].c=v}else T.pens[T.pi].c=v;break; // dạ quang: đã có cây màu đó thì cầm cây đó lên
    
    case 'tapec':T.tapeC=v;break;case 'tapew':T.tapeW=+v;break;
    case 'tapes':{const l=B.list().filter(s=>s.k==='m'),o=l.some(s=>!OPEN.has(s.id));l.forEach(s=>o?OPEN.add(s.id):OPEN.delete(s.id));B.draw();break}
    case 'tfont':{const k=Object.keys(FN);T.textF=k[(k.indexOf(T.textF)+1)%k.length];B?.style(0,0,T.textF);break}case 'textc':T.textC=v;B?.style(v);break;case 'tz-':case 'tz+':T.textZ=Math.max(12,Math.min(90,T.textZ+(a==='tz+'?4:-4)));B?.style(0,T.textZ);break;
    case 'clear':{const l=B.list();if(l.length)sure('hết nét trên trang này','',()=>{B.commit([],[...l]);B.draw();toast('Đã xoá nét trên trang này',()=>B.undo())});break}
    case 'chartnew':grOpen({b:B});return;case 'gredit':grEdit(B,B.sel.now[0]);return;case 'tochart':grFromSel(B);return;
    case 'hhl':foMark(B,+v);return;case 'selc':B.recolor(v);return;case 'sz-':case 'sz+':B.scale(a==='sz+'?1.2:1/1.2);return;case 'del':B.erase();return;
    case 'tbtype':{const t=B.sel.now[0];B.unsel();if(B.o.note)setMode('type');B.table(t.id,0,0);return}case 'tbrow':case 'tbcol':{B.settle();const t=B.sel.now[0],x=B.sel;B.sel=null;const n=(a==='tbrow'?tbAddRow:tbAddCol)(B,t);B.sel=n?null:x;if(n)B.select([n]);return}
    case 'flturn':flTurn(B,B.sel.now[0]);return;case 'fltype':B.flap(B.sel.now[0]);return;case 'flwrap':flWrap(B);return;
    case 'copy':T.clip=structuredClone(B.sel.now);clipImg.clear();for(const i of mvRefs(T.clip).img){const d=D.ink.get(i)?.d;if(d)clipImg.set(i,d)}B.unsel();inkOpts=true;toast('Đã chép. Mở trang muốn dán, chọn công cụ khoanh rồi bấm Dán.');break;
    case 'dup':{const l=foFresh(B.sel.now.map(s=>map(s,1,0,0,24,24)));B.unsel();B.add(l);return}
    case 'paste':{const [x,y]=B.center(),[p,q,r,s]=bounds(T.clip);B.add(imgOwn(foFresh(T.clip.map(z=>map(z,1,0,0,x-(p+r)/2,y-(q+s)/2))),B.o.owner()));return}
  }
  saveT();toolbar();
}
const clipImg=new Map; // ảnh của phần đang chép, giữ sẵn vì ghi chú gốc có thể bị khoá trước khi dán
function imgOwn(l,note){ // dán sang ghi chú khác thì ảnh có bản riêng, để khoá ghi chú gốc không làm mất ảnh ở đây
  let t=null;for(const i of mvRefs(l).img){const r=D.ink.get(i),d=r?.d||clipImg.get(i);if(!d||r?.note===note&&r.d&&!r.del)continue;const k='img_'+uid();save('ink',{id:k,note,s:[],d});t=(t||JSON.stringify(l)).replaceAll(JSON.stringify(i),JSON.stringify(k))}return t?JSON.parse(t):l;
}
const fresh=s=>s.id?{...s,id:uid()}:s;
function initInk(){
  document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{const t=b.dataset.tool,v=t!==T.tool||!inkOpts;if(t!==T.tool)setTool(t);closePop();optsOpen(v)});dragInk();initSort();$('#opts').onclick=e=>{const b=e.target.closest('[data-o]');if(b)doOpt(b)};
  $('#inkbar').addEventListener('pointerdown',e=>{if(!e.target.closest('input,label'))e.preventDefault()});
  $('#penonly').onchange=e=>{T.penOnly=e.target.checked;T.penAsked=true;saveT()};$('#undo').onclick=()=>act?.undo();$('#redo').onclick=()=>act?.undo(1);
  $('#addstk').onclick=e=>stkPop(e.currentTarget);$('#addimg').onclick=()=>$('#imgf').click();$('#imgf').onchange=e=>{const f=e.target.files[0];e.target.value='';addImage(act,f)};
  addEventListener('pointerdown',e=>{if(!e.target.closest('#pop,#opts'))closePop()},true);
  addEventListener('paste',e=>{const f=[...e.clipboardData?.files||[]].find(f=>f.type.startsWith('image/'));if(f&&act&&!$('#inkbar').hidden&&!e.target.closest?.('dialog')){e.preventDefault();addImage(act,f)}});
  addEventListener('keydown',e=>{
    if($('#inkbar').hidden||!act||e.target.closest('input,textarea,[contenteditable]'))return;const k=e.key.toLowerCase();
    if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();act.undo(e.shiftKey)}else if(act.sel&&(k==='delete'||k==='backspace')){e.preventDefault();act.erase()}else if(k==='escape')act.unsel()});
}
