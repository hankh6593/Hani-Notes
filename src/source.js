/* ---- Nguồn trong ghi chú: tên sách với số trang, tên video với thời gian ----
   Chữ của nguồn vẫn nằm nguyên trong p.f nên tìm kiếm và bản cũ không đổi; chỉ lúc dựng dòng (lineEls) mới gói vào .src để ẩn.
   Ẩn thì chạm dấu đầu dòng để xem. Hiện hết là lựa chọn riêng của từng máy (localStorage `nguon`).
   Trang có chữ viết tay từ trước (chưa có p.tight) thì chừa nguyên chỗ của nguồn, để chữ gõ không lệch khỏi nét bút. */
const SR={on:localStorage.getItem('nguon')==='1',el:null,down:null};
const cutT=(t,n)=>t.length>n?t.slice(0,n).replace(/\s+\S*$/,'')+'…':t;
const SRPRE=/^• (\(.+ \/ (?:\d+:)?\d{1,3}:\d\d\) ?)/,SRREF=/, (?:tr\.|phần) \d+\)/,SRT=/^(?:(.+) \/ (?:\d+:)?\d{1,3}:\d\d|\[(?:\d+:)?\d{1,3}:\d\d\])$/;
function srcIn(t){ // {a,b: đoạn là nguồn; pre: đứng ngay sau dấu đầu dòng; all: cả dòng là nguồn} hoặc null
  let m=SRPRE.exec(t);if(m)return {a:2,b:2+m[1].length,pre:1};
  if(m=SRT.exec(t.trim()))return !m[1]||live('docs').some(d=>d.type==='clip'&&cutT(d.t.trim(),80)===m[1])?{a:0,b:t.length,all:1}:null;
  const at=(s,k)=>({a:s&&t[s-1]===' '?s-1:s,b:k,all:!t.slice(0,s).trim()&&!t.slice(k).trim()});
  if(m=SRREF.exec(t)){ // có thể có nhiều ngoặc trong tên sách: thử từ ngoặc xa nhất ứng với tên một cuốn sách
    let e=m.index,k=e+m[0].length;for(let n;n=SRREF.exec(t.slice(k));){e=k+n.index;k=e+n[0].length}
    for(const d of live('docs'))for(const x of [cutT(d.t,60),d.t]){const s=e-x.length-1;if(s>=0&&t[s]==='('&&t.slice(s+1,e)===x)return at(s,k)}
    if(t.startsWith('• ')){let q=1,s=k-2;for(;s>=0;s--){if(t[s]===')')q++;else if(t[s]==='('&&!--q)break}if(s>=2)return at(s,k)}
    return null;
  }
  if(/^• Đánh dấu (?:trang|phần) \d+/.test(t)&&t.endsWith(')'))for(const d of live('docs')){const x=` (${cutT(d.t,60)})`;if(t.endsWith(x))return at(t.length-x.length+1,t.length)}
  return null;
}
function srcCut(runs,s){ // chia các đoạn chữ của một dòng: [chữ, kiểu, 'src' | 'srcd' (dấu đầu dòng) | '']
  const o=[],cut=[[0,1,'srcd'],[s.a,s.b,'src']];let at=0;
  for(const [t,y] of runs){let p=0;while(p<t.length){const g=at+p,c=cut.find(([a,b,k])=>g>=a&&g<b&&(k==='src'||s.dot)),z=c?c[1]:Math.min(...cut.filter(([a,,k])=>a>g&&(k==='src'||s.dot)).map(x=>x[0]),Infinity),n=Math.min(t.length,z-at);o.push([t.slice(p,n),y,c?c[2]:'']);p=n}at+=t.length}
  return o;
}
const srcPage=(e,p)=>{const ink=!!D.ink.get(p.id)?.s?.length;e.classList.toggle('srcon',SR.on);e.classList.toggle('keep',ink&&!p.tight);e.classList.toggle('lab',ink&&!!p.tight)}; // e: .fields
function srcInk(id,n){const p=n?.pages?.find(p=>p.id===id);if(!p||p.tight)return;p.tight=1;save('notes',n);const v=N.views.find(v=>v.id===id);if(v)srcPage(v.fields,p)} // nét bút đầu tiên của trang
const noteHasSrc=n=>!!n&&!isMind(n)&&n.pages.some(p=>Object.values(p.f).some(v=>typeof v==='string'&&(v.includes(')')||v.includes(':'))&&v.split('\n').some(srcIn)));
let srcT;const srcSoon=()=>{clearTimeout(srcT);srcT=setTimeout(srcBtn,300)};
function srcBtn(){const b=$('#srcb'),l=SR.on?'Ẩn nguồn (tên, số trang, thời gian)':'Hiện nguồn (tên, số trang, thời gian)';b.hidden=!noteHasSrc(N.note);b.title=l;b.setAttribute('aria-label',l);b.setAttribute('aria-pressed',SR.on)}
function srcAll(on){SR.on=on;try{localStorage.setItem('nguon',on?'1':'0')}catch{}srcShut();for(const v of N.views){const p=dataOf(v);if(p)srcPage(v.fields,p)}foFonts();srcBtn();toast(on?'Đang hiện hết tên, số trang và thời gian.':'Đã thu gọn. Chạm dấu đầu dòng để xem nguồn của dòng đó.')}
/* Dấu đầu dòng để chạm. Trang ở chế độ Viết tay có canvas che bên trên, nên tìm theo vị trí thay vì theo phần tử */
function srcHit(x,y,wide){
  const v=N.views.find(v=>v.built&&v.on&&(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)(v.page.getBoundingClientRect()));if(!v)return null;const w=wide?20:10;let best=null,bd=1e9;
  for(const e of v.fields.querySelectorAll('.srcd,.srcm,.ln.srcl')){let {left:a,right:b,top:c,bottom:d}=e.getBoundingClientRect();
    if(e.classList.contains('srcl')){const z=(parseFloat(e.style.paddingLeft)||0)*v.board.S;b=a+z;a=b-1.35*parseFloat(getComputedStyle(e).fontSize)*v.board.S;d=Math.min(d,c+e._rh*v.board.S)}
    const h=Math.max(0,(wide?30:22)-(d-c))/2;if(x<a-w||x>b+w*.4||y<c-h||y>d+h)continue;const q=Math.hypot(x-(a+b)/2,y-(c+d)/2);if(q<bd){bd=q;best={ln:e.closest('.ln'),x:a,y:d,top:c}}}
  return best;
}
function srcShut(){SR.el?.remove();SR.el=null;SR.ln=null}
function srcShow(h){
  const was=SR.ln;srcShut();if(was===h.ln)return;const t=[...h.ln.querySelectorAll('.src')].map(e=>e.textContent).join('').replace(/\u200b/g,'').trim().replace(/^\(([^]*)\)$/,'$1');if(!t)return;
  const e=document.createElement('div');e.id='srcpop';e.setAttribute('role','status');e.innerHTML=`<span>${esc(t)}</span><button class="btn" data-all>Hiện hết</button><button class="ib" aria-label="Đóng" title="Đóng">${icn('x')}</button>`;
  document.body.append(e);SR.el=e;SR.ln=h.ln;e.style.left=Math.max(8,Math.min(innerWidth-e.offsetWidth-8,h.x-10))+'px';const y=h.y+8;e.style.top=(y+e.offsetHeight>innerHeight-8?h.top-e.offsetHeight-8:y)+'px';
  e.onclick=v=>{const b=v.target.closest('button');if(!b)return;if('all' in b.dataset)srcAll(true);else srcShut()};
}
function initSource(){
  const box=$('#sheets'),ok=e=>!SR.on&&N.note&&!isMind(N.note)&&(N.mode==='type'||e.pointerType==='touch');
  $('#srcb').onclick=()=>srcAll(!SR.on);
  box.addEventListener('pointerdown',e=>{SR.down=ok(e)&&e.isPrimary!==false&&{x:e.clientX,y:e.clientY,t:e.timeStamp,h:srcHit(e.clientX,e.clientY,e.pointerType!=='mouse')};SR.eat=!!(SR.down&&SR.down.h)},true);
  box.addEventListener('mousedown',e=>{if(N.mode==='type'&&SR.eat)e.preventDefault()},true); // chạm để xem thì không bật bàn phím
  box.addEventListener('pointerup',e=>{const d=SR.down;SR.down=null;if(d?.h&&e.timeStamp-d.t<500&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<9)srcShow(d.h)},true);
  addEventListener('pointerdown',e=>{if(SR.el&&!SR.el.contains(e.target)&&!srcHit(e.clientX,e.clientY,e.pointerType!=='mouse'))srcShut()},true);
  $('#scroller').addEventListener('scroll',srcShut,{passive:true});addEventListener('resize',srcShut);addEventListener('keydown',e=>{if(e.key==='Escape'&&SR.el){e.stopPropagation();srcShut()}},true);
  box.addEventListener('input',()=>{srcShut();srcSoon()});
}
