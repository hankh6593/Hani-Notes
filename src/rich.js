/* ---- Ô chữ gõ có định dạng như Word ----
   Chữ thường vẫn nằm ở p.f[k] như trước, nên tìm kiếm, Hỏi lại và bản app cũ đọc được y nguyên.
   Định dạng nằm riêng ở p.fs[k]={r:[[từ,đến,kiểu]],p:{số dòng:kiểu đoạn}}; ô không định dạng thì không có gì thêm.
   Kiểu chữ: b đậm, i nghiêng, u gạch chân, s gạch ngang, c màu, h nền, f mã phông (bảng FN), z cỡ.
   Kiểu đoạn: h tiêu đề 1-3, l danh sách ('b' chấm, 'n' số, 'c' ô tick, xem tick.js), d thụt vào, a canh ('c' giữa, 'r' phải), g:1 tiêu đề đang gập (fold.js).
   Trong máy, một ô là các dòng [{p:kiểu đoạn, r:[[chữ, kiểu]], e:kiểu chờ của dòng trống}]. */
const RT={el:null,a:0,b:0,back:false,pop:''};
const RHEX=/^#[0-9a-f]{6}$/i,RZW=/\u200b/g,isO=v=>v&&typeof v==='object'&&!Array.isArray(v);
function okRun(s,cell){const o={};if(!isO(s))return o;for(const k of ['b','i','u','s'])if(s[k])o[k]=1;else if(s[k]===0&&(k==='b'||k==='i'))o[k]=0;for(const k of ['c','h'])if(RHEX.test(s[k]))o[k]=s[k].toLowerCase();if(Object.hasOwn(FN,s.f))o.f=s.f;if(!cell&&Number.isFinite(s.z)&&s.z>=8&&s.z<=96)o.z=s.z;return o}
function okPar(p,cell){const o={};if(cell||!isO(p))return o;if([1,2,3].includes(p.h)){o.h=p.h;if(p.g)o.g=1}if(['b','n','c'].includes(p.l))o.l=p.l;if(o.l==='c'){if(p.x)o.x=1;if(p.t&&typeof p.t==='string')o.t=p.t}if(Number.isInteger(p.d)&&p.d>0)o.d=Math.min(6,p.d);if(p.a==='c'||p.a==='r')o.a=p.a;return o}
const keyS=s=>Object.keys(s).sort().map(k=>k+s[k]).join(),lineT=l=>l.r.map(x=>x[0]).join(''),textOf=ls=>ls.map(lineT).join('\n');
function tidyRuns(r){const o=[];for(const [t,s] of r){if(!t)continue;const l=o[o.length-1];if(l&&keyS(l[1])===keyS(s))l[0]+=t;else o.push([t,s])}return o}
function toLines(t,fs,cell){
  let at=0;const rs=(Array.isArray(fs?.r)?fs.r:[]).filter(x=>Array.isArray(x)&&Number.isInteger(x[0])&&Number.isInteger(x[1])&&x[0]>=0&&x[1]>x[0]).map(x=>[x[0],x[1],okRun(x[2],cell)]).sort((a,b)=>a[0]-b[0]),ps=isO(fs?.p)?fs.p:{};
  return String(t||'').split('\n').map((s,i)=>{const r=[],z=at+s.length;let p=at;for(const x of rs){if(x[1]<=p||x[0]>=z)continue;const a=Math.max(p,x[0]),b=Math.min(z,x[1]);if(a>p)r.push([s.slice(p-at,a-at),{}]);r.push([s.slice(a-at,b-at),x[2]]);p=b}
    if(p<z)r.push([s.slice(p-at),{}]);at=z+1;return {p:okPar(ps[i],cell),r:tidyRuns(r)}});
}
function toFs(ls){ // null nếu không có định dạng nào
  const r=[],p={};let at=0;ls.forEach((l,i)=>{if(Object.keys(l.p).length)p[i]=l.p;for(const [t,s] of l.r){if(Object.keys(s).length){const q=r[r.length-1];if(q&&q[1]===at&&keyS(q[2])===keyS(s))q[1]=at+t.length;else r.push([at,at+t.length,s])}at+=t.length}at++});
  const o={};if(r.length)o.r=r;if(Object.keys(p).length)o.p=p;return r.length||o.p?o:null;
}
function cutLines(ls,at){ // chia tại một vị trí; dòng bị cắt có mặt ở cả hai phần
  const L=[],R=[];ls.forEach(l=>{const n=lineT(l).length;if(at<0)R.push(l);else if(at>n)L.push(l);else{const a=[],b=[];let k=at;for(const [t,s] of l.r){a.push([t.slice(0,Math.max(0,k)),s]);b.push([t.slice(Math.max(0,k)),s]);k-=t.length}L.push({p:l.p,r:tidyRuns(a),e:l.e});R.push({p:l.p,r:tidyRuns(b),e:l.e})}at-=n+1});return [L,R];
}
function putLines(ls,a,b,ins){ // thay đoạn a..b bằng các dòng ins
  const L=cutLines(ls,a)[0],R=cutLines(ls,b)[1],x=ins.map(l=>({...l})),h=L.pop(),t=R.shift(),f=x[0],n=lineT(h).length;
  x[0]={p:n||x.length===1&&!Object.keys(f.p).length?h.p:f.p,r:tidyRuns([...h.r,...f.r]),e:f.e||h.e};const z=x[x.length-1];x[x.length-1]={...z,r:tidyRuns([...z.r,...t.r])};return [...L,...x,...R];
}
function swapText(ls,v){ // chữ bị thay từ bên ngoài (chép đoạn sách, thêm dòng): giữ định dạng của phần không đổi
  const o=textOf(ls);if(o===v)return ls;let a=0,z=0;const m=Math.min(o.length,v.length);while(a<m&&o[a]===v[a])a++;while(z<m-a&&o[o.length-1-z]===v[v.length-1-z])z++;
  const out=putLines(ls,a,o.length-z,v.slice(a,v.length-z).split('\n').map(t=>({p:{},r:t?[[t,{}]]:[]})));
  const A=o.slice(0,a).split('\n').length-1,Z=o.slice(o.length-z).split('\n').length-1; // kiểu đoạn đi theo dòng cũ
  out.forEach((l,i)=>{const e=out.length-1-i;if(i<A)l.p=ls[i].p;else if(e<Z)l.p=ls[ls.length-1-e].p;else if(i===A&&(a===0||o[a-1]==='\n')&&v.slice(a,v.length-z).endsWith('\n'))l.p={}});return out;
}
/* Dựng ra trang. Chiều cao mỗi dòng luôn là bội số của dòng kẻ, nên chữ to vẫn nằm trên dòng kẻ */
const HZ=[1,1.7,1.3,1.1],baseZ=f=>Math.min(22,f.rh*.58);
const runCss=s=>[s.b?'font-weight:700':s.b===0&&'font-weight:500',s.i?'font-style:italic':s.i===0&&'font-style:normal',(s.u||s.s)&&`text-decoration:${s.u?'underline ':''}${s.s?'line-through':''}`,s.c&&'color:'+s.c,s.h&&'background-color:'+s.h,s.f&&'font-family:'+fontOf(s.f),s.z&&`font-size:${s.z}px`].filter(Boolean).join(';');
/* Kiểu của người dùng: bản ghi 'kieu' trong kho days, ks={0: chữ thường, 1-3: tiêu đề}, dùng chung cho mọi ghi chú và đồng bộ như dữ liệu khác.
   Chữ được định dạng riêng thì phần riêng đó thắng; b:0, i:0 nghĩa là bỏ đậm, nghiêng của kiểu. */
const okSty=(v,h)=>{const o={...(h?{b:1}:{}),...okRun(v)};delete o.h;return o};
const styles=()=>{const r=D.days.get('kieu'),k=r&&!r.del&&isO(r.ks)?r.ks:{};return HZ.map((_,h)=>okSty(k[h],h))};
const styZ=(y,h,f)=>y.z||r1(baseZ(f)*HZ[h]),lineRows=(z,f)=>Math.max(1,Math.ceil(z*1.2/f.rh-.02));
const areaFit=f=>{const y=styles()[0],z=styZ(y,0,f);return {z,n:lineRows(z,f)}}; // cỡ chữ thường và số dòng kẻ nó chiếm, để tính một trang chứa được bao nhiêu
function lineEls(ls,f,Y=styles()){
  const cell=f.kind==='cell',base=cell?0:baseZ(f),num=[];
  return ls.map(l=>{
    const sc=cell?null:srcIn(lineT(l));if(sc)sc.dot=lineT(l)[0]==='•';
    const e=document.createElement('div'),p=l.p,d=p.d||0;let room=0;const Q=Y[p.h||0],q=runCss({...Q,z:0});e.className='ln';if(cell)e.style.cssText=q;if(Object.keys(p).length)e.dataset.p=JSON.stringify({...p,g:undefined});if(p.g)e.dataset.g='';if(!cell&&p.h&&lineT(l).trim())e.classList.add('hd');
    if(p.l==='n'){num.length=d+1;num[d]=(num[d]||0)+1;e.dataset.n=(d%2?String.fromCharCode(97+(num[d]-1)%26):num[d])+'.'}else if(p.l){num.length=Math.min(num.length,d+1);if(num.length>d)num[d]=0;if(p.l==='c')room=tkLine(e,p);else e.dataset.n='•◦▪'[d%3]}else num.length=0;
    if(!cell){const hz=styZ(Q,p.h||0,f),z=Math.max(...(l.r.length?l.r.map(x=>x[1].z||hz):[l.e?.z||hz])),k=lineRows(z,f),pad=(p.l?1.5*hz:0)+d*1.5*base,y=r1((k-1)*f.rh/2-(z-base)*.35*(k>1?1:.6));
      e.style.cssText=[k>1?`line-height:${r1(k*f.rh)}px`:'',p.h||Q.z?`font-size:${hz}px`:'',q,y?`top:${y}px`:'',pad?`padding-left:${r1(pad)}px`:'',room?`padding-right:${room}px;--t:${r1(k*f.rh)}px`:'',p.a?`text-align:${p.a==='c'?'center':'right'}`:''].filter(Boolean).join(';')}
    const run=(t,s)=>{if(!Object.keys(s).length)return document.createTextNode(t);const x=document.createElement('span');x.dataset.s=JSON.stringify(s);x.style.cssText=runCss(s);x.append(t);return x};
    if(sc){ // nguồn: srcd, srcm, srcl là chỗ chạm để xem
      const mk=(c,...x)=>{const q=document.createElement(c==='srcm'?'i':'span');q.className=c;q.append(...x);return q},vis=lineT(l).slice(0,sc.a)+lineT(l).slice(sc.b),list=p.l&&p.l!=='c'&&!sc.dot;
      if(list){e.classList.add('srcl');e._rh=f.rh}else if(!sc.dot&&sc.all){e.append(mk('srcm'));e.style.minHeight=f.rh+'px'}
      for(const [t,s,k] of srcCut(l.r,sc))e.append(k?mk(k==='src'&&sc.pre?'src pre':k,run(t,s)):run(t,s));
      if(sc.pre&&!vis.slice(2))e.append('\u200b');if(!list&&!sc.dot&&!sc.all)e.append(mk('srcm'));
    }else if(l.r.length)for(const [t,s] of l.r)e.append(run(t,s));else{const br=document.createElement('br');if(l.e&&Object.keys(l.e).length){e.append(run('\u200b',l.e))}else e.append(br)}
    return e});
}
const jsn=t=>{try{return JSON.parse(t)}catch{return null}};
const RBLOCK=/^(DIV|P|LI|H[1-6]|TR|UL|OL|BLOCKQUOTE|PRE|TABLE|SECTION|ARTICLE|HEADER|FOOTER|FIGURE)$/;
function readLines(root,cell,own=true){ // đọc lại từ trang, hoặc từ đoạn dán ở nơi khác (own=false)
  const out=[];let cur=null,br=false;const open=p=>{cur={p:okPar(p,cell),r:[]};out.push(cur);br=false},shut=()=>{cur=null;br=false};
  const put=(t,s,p)=>{if(!cur)open(p);if(br){const q=cur.p;open(q)}cur.r.push([t,s])};
  const walk=(n,s,p,d)=>{
    if(n.nodeType===3){const zw=own&&n.data.includes('\u200b');let t=n.data.replace(RZW,'').replace(/\u00a0/g,' ').replace(/\r/g,'');if(!own){t=t.replace(/\s+/g,' ');if(!cur||!cur.r.length||br)t=t.replace(/^ /,'')}if(!t){if(zw){if(!cur)open(p);if(!lineT(cur))cur.e=s}return}t.split('\n').forEach((x,i)=>{if(i){if(!cur)open(p);open(cur.p)}if(x)put(x,s,p)});return}
    if(n.nodeType!==1||/^(STYLE|SCRIPT|HEAD|TITLE|META|TEMPLATE)$/.test(n.tagName))return;const g=n.tagName;
    if(g==='BR'){if(!cur)open(p);else if(br){open(cur.p)}if(own&&!lineT(cur))cur.e=s;br=true;return}
    if(RBLOCK.test(g)){const mine=own&&n.classList.contains('ln');shut();if(mine){p=okPar({...jsn(n.dataset.p||'null'),g:n.hasAttribute('data-g')},cell);open(p)}
      else if(!own){if(/^H/.test(g)&&g!=='HEADER')p={h:Math.min(3,+g[1])};else if(g==='UL'||g==='OL'){d++;p={l:g==='UL'?'b':'n',d:d-1}}else if(g==='LI'&&!p.l)p={l:'b'}}
      for(const c of n.childNodes)walk(c,s,p,d);shut();return}
    if(own){if(n.dataset.s)s=okRun(jsn(n.dataset.s),cell)}
    else{s={...s};const y=n.style;if(/^(B|STRONG)$/.test(g))s.b=1;if(/^(I|EM)$/.test(g))s.i=1;if(g==='U')s.u=1;if(/^(S|STRIKE|DEL)$/.test(g))s.s=1;if(y.fontWeight)/bold/.test(y.fontWeight)||+y.fontWeight>=600?s.b=1:delete s.b;if(y.fontStyle)y.fontStyle==='italic'?s.i=1:delete s.i;if(/underline/.test(y.textDecoration))s.u=1;if(/line-through/.test(y.textDecoration))s.s=1}
    for(const c of n.childNodes)walk(c,s,p,d)};
  for(const c of root.childNodes)walk(c,{},{},0);for(const l of out){l.r=tidyRuns(l.r);if(l.r.length||!l.e||!Object.keys(l.e).length)delete l.e}if(own)tkOnce(out);
  if(!own)for(const l of out){const k=l.r[l.r.length-1];if(k)k[0]=k[0].replace(/ $/,'')}
  return out.length?out:[{p:{},r:[]}];
}
const segOf=e=>{const o=[],none=!e.textContent.replace(RZW,'');const go=(n,s)=>{for(const c of n.childNodes){if(c.nodeType===3){const t=c.data.replace(RZW,'');if(!t){if(none&&c.data)o.push(['br '+s,'']);continue}const l=o[o.length-1];if(l&&l[0]===s)l[1]+=t;else o.push([s,t])}else if(c.tagName==='BR')o.push(['br '+s,'']);else go(c,s+'|'+c.tagName+(c.className||'')+(c.dataset.s||'')+c.style.cssText)}};go(e,'');return JSON.stringify(o)};
const sameLine=(a,b)=>a.nodeName==='DIV'&&a.className===b.className&&a.dataset.p===b.dataset.p&&a.dataset.n===b.dataset.n&&a.style.cssText===b.style.cssText&&segOf(a)===segOf(b);
const usedH=e=>[...e.childNodes].reduce((s,x)=>s+(x.offsetHeight||0),0); // không dùng scrollHeight vì tiêu đề được dời xuống cho sát dòng kẻ
class RichBox extends HTMLElement{ // cư xử như textarea với phần mã cũ: value, selectionStart, setSelectionRange
  get cell(){return this._f.kind==='cell'}
  get lines(){return this._l||[{p:{},r:[]}]}
  get value(){return textOf(this.lines)}
  set value(v){const o=this.lines,l=swapText(o,String(v??'').replace(/\r/g,''));if(l!==o){const k=l.findIndex((x,i)=>!o[i]||lineT(x)!==lineT(o[i]));this._chg=k<0?l.length-1:k;this.show(l);if(this._u)richNote(this,o,'')}eqBase(this)}
  get fs(){return toFs(this.lines)}
  load(t,fs){this.show(toLines(t,fs,this.cell));eqBase(this)}
  show(ls,a,b){ // chỉ thay những dòng khác đi, để bàn phím và con trỏ không bị giật
    this._l=ls;const w=lineEls(ls,this._f),c=[...this.childNodes];let ch=w.length!==c.length;w.forEach((e,i)=>{if(!c[i]){this.append(e);ch=true}else if(!sameLine(c[i],e)){c[i].replaceWith(e);ch=true}else c[i].toggleAttribute('data-g',e.hasAttribute('data-g'))});for(const x of c.slice(w.length))x.remove();
    this.toggleAttribute('data-empty',!this.value);if(a!=null)this.setSelectionRange(a,b??a);foShown(this);return ch;
  }
  off(n,o){ // vị trí trên trang thành số ký tự
    if(n===this){let s=0;const k=this.childNodes;for(let i=0;i<o&&i<k.length;i++)s+=k[i].textContent.replace(RZW,'').length+1;return Math.min(s,this.value.length)}
    let l=n;while(l&&l.parentNode!==this)l=l.parentNode;if(!l)return 0;let s=0;for(let p=l.previousSibling;p;p=p.previousSibling)s+=p.textContent.replace(RZW,'').length+1;const r=document.createRange();r.selectNodeContents(l);r.setEnd(n,o);return s+r.toString().replace(RZW,'').length;
  }
  sel(){const s=getSelection();if(!s.rangeCount||!this.contains(s.anchorNode))return null;const r=s.getRangeAt(0);return [this.off(r.startContainer,r.startOffset),this.off(r.endContainer,r.endOffset)]}
  get selectionStart(){return this.sel()?.[0]??this.value.length}
  get selectionEnd(){return this.sel()?.[1]??this.value.length}
  spot(at){let l=this.firstChild;for(;l.nextSibling;l=l.nextSibling){const n=l.textContent.replace(RZW,'').length;if(at<=n)break;at-=n+1}const w=document.createTreeWalker(l,NodeFilter.SHOW_TEXT);let t,q=null;if(!at&&l.textContent==='\u200b')at=1;while(t=w.nextNode()){q=t;if(at<=t.data.length){const h=at&&t.parentElement.closest('.src'); // không để con trỏ nằm trong phần đang ẩn
      if(h&&!h.closest('.srcon')){let x;while((x=w.nextNode())&&x.parentElement.closest('.src'));if(x)return [x,x.data==='\u200b'?1:0];const b=document.createTreeWalker(l,NodeFilter.SHOW_TEXT);let y=null;while((x=b.nextNode())&&!x.parentElement.closest('.src'))y=x;if(y)return [y,y.data.length]}
      return [t,at]}at-=t.data.length}if(q)return [q,q.data.length];const b=l.querySelector('br');return [b?b.parentNode:l,0]}
  setSelectionRange(a,b=a){if(!this.firstChild)return;const x=this.spot(a),y=a===b?x:this.spot(b);getSelection().setBaseAndExtent(...x,...y)}
  measure(t){const c=document.createElement('div');c.className=this.className;c.style.cssText=this.style.cssText+';height:0;visibility:hidden';c.append(...lineEls(swapText(this.lines,t),this._f));this.parentNode.append(c);const h=usedH(c);c.remove();return h}
}
customElements.define('rich-box',RichBox);
function richMake(f){
  const e=document.createElement('rich-box');e._f=f;e.className='tf '+f.kind;e.contentEditable='true';e.spellcheck=false;e.setAttribute('role','textbox');e.setAttribute('aria-multiline',f.kind==='area');e.setAttribute('aria-label',f.k);
  if(f.kind==='area'){e.style.lineHeight=f.rh+'px';e.style.fontSize=baseZ(f)+'px'}e._u=[];e._r=[];
  e.addEventListener('compositionstart',()=>e._c=true);e.addEventListener('compositionend',()=>{e._c=false;richSync(e,'insertText');if(eqRich(e))richSaid(e)});
  e.addEventListener('beforeinput',v=>richBefore(e,v));e.addEventListener('copy',v=>richCopy(e,v));e.addEventListener('cut',v=>{const q=e.sel();if(q&&q[0]!==q[1]&&foHit(e,...q))return v.preventDefault();if(richCopy(e,v)){const [a,b]=e.sel();richDo(e,putLines(e.lines,a,b,[{p:{},r:[]}]),a)}});e.addEventListener('paste',v=>richPaste(e,v));
  e.addEventListener('keydown',v=>richKey(e,v));e.addEventListener('focus',()=>{if(!e.firstChild)e.show(e.lines);RT.el=e;richBar()});e.addEventListener('blur',()=>{if(e._c){e._c=false;if(eqRich(e))richSaid(e)}if(e.textContent.includes('\u200b')){const l=e._l;e.replaceChildren();e.show(l)}richBar()});return e;
}
function richNote(e,old,kind){ // ghi vào lịch sử hoàn tác; gõ liền nhau thì gộp thành một bước
  const n=Date.now(),join=kind&&kind===e._k&&n-e._t<1500&&n-e._t0<8000&&e._u.length;if(!join){e._u.push({l:old,s:[RT.a,RT.b]});e._t0=n;if(e._u.length>80)e._u.shift()}e._r=[];e._k=kind;e._t=n;
}
const richSaid=e=>{e.dispatchEvent(new Event('input',{bubbles:true}));richBar()};
function richDo(e,ls,a,b){const old=e.lines;e.show(ls,a,b);richNote(e,old,'');[RT.a,RT.b]=[a,b??a];richSaid(e)}
function richUndo(e,re){const from=re?e._r:e._u,to=re?e._u:e._r,x=from.pop();if(!x)return;to.push({l:e.lines,s:[RT.a,RT.b]});const n=textOf(x.l).length;e._k='';e.focus({preventScroll:true});e.show(x.l,Math.min(n,x.s[0]),Math.min(n,x.s[1]));eqBase(e);richSaid(e)}
// Sau mỗi lần gõ: đọc lại từ trang, chỉ sửa trang khi trình duyệt để lại thứ khác với bản chuẩn
function richSync(e,type){
  if(e._own)return;const old=e.lines,ls=readLines(e,e.cell),s=e.sel();let fix=ls,at=null;
  if(!e._c&&/^insert/.test(type||'')&&!e.cell&&s&&s[0]===s[1]){ // gõ "- " hoặc "1. " ở đầu dòng thì thành danh sách
    let c=s[0],i=0;while(i<ls.length-1&&c>lineT(ls[i]).length)c-=lineT(ls[i++]).length+1;const l=ls[i],m=/^(?:([-*•])|1[.)]|(\[ ?[xX]?\])) /.exec(lineT(l));
    if(m&&c===m[0].length&&(!l.p.l||m[2]&&l.p.l!=='c')){e._l=ls;richNote(e,old,'gõ');fix=cutLines(ls,s[0]-c)[0];fix.pop();fix=[...fix,...cutLines(ls,s[0])[1]];const k=i;fix[k]={...fix[k],p:{...l.p,h:undefined,l:m[2]?'c':m[1]?'b':'n',x:/x/i.test(m[2]||'')}};if(m[2])tkHint();fix[k].p=okPar(fix[k].p);at=s[0]-c;richNote(e,ls,'');e.show(fix,at);[RT.a,RT.b]=[at,at];return true}
  }
  if(/^delete/.test(type||'')&&ls.length===1&&!lineT(ls[0])&&RT.b-RT.a>1)ls[0]={p:{},r:[]}; // chọn hết rồi xoá thì về chữ thường
  if(JSON.stringify(ls)!==JSON.stringify(old)){e._l=ls;richNote(e,old,/^delete/.test(type||'')?'xoá':'gõ')}
  if(!e._c){const w=lineEls(ls,e._f),c=e.childNodes;if(w.length!==c.length||w.some((x,i)=>!sameLine(c[i],x))){if(s)e.show(ls,...s);else e.show(ls)}}else e._l=ls;
  e.toggleAttribute('data-empty',!e.value);const q=e.sel();if(q)[RT.a,RT.b]=q;
}
const lineAt=(ls,at)=>{let i=0;while(i<ls.length-1&&at>lineT(ls[i]).length)at-=lineT(ls[i++]).length+1;return [i,at]};
// Con trỏ ở cuối phần chữ đang thấy, nguồn ẩn nằm ngay sau: Enter thì xuống dưới cả nguồn, không cắt nguồn sang dòng mới
const srcEnd=(e,[a,b])=>{if(a!==b||SR.on)return [a,b];const [i,c]=lineAt(e.lines,a),t=lineT(e.lines[i]),x=srcIn(t);if(x&&!x.pre&&c>=x.a&&x.b>=t.trimEnd().length)a=b=a-c+t.length;return [a,b]};
function richBefore(e,v){
  const t=v.inputType,s=e.sel();if(!s)return;if(!e._c)[RT.a,RT.b]=s;
  const f={formatBold:'b',formatItalic:'i',formatUnderline:'u',formatStrikeThrough:'s'}[t];if(f){v.preventDefault();return richToggle(f)}
  if(t.startsWith('format')){v.preventDefault();return}if(t==='historyUndo'||t==='historyRedo'){v.preventDefault();return richUndo(e,t==='historyRedo')}
  if(v.isComposing||!v.cancelable)return;if(foGuard(e,v,s))return;
  if(t==='insertParagraph'||t==='insertLineBreak'){
    v.preventDefault();if(e.cell)return;const [a,b]=srcEnd(e,s),sty=nowStyle(e),ls=putLines(e.lines,a,b,[{p:{},r:[]}]),[i,c]=lineAt(ls,a),l=ls[i],n=lineT(l).length;
    if(!n&&(l.p.l||l.p.d))return richDo(e,ls.map((x,k)=>k===i?{...x,p:l.p.d?okPar({...l.p,d:l.p.d-1}):{}}:x),a); // dòng trống trong danh sách: lùi ra ngoài
    const [L,R]=cutLines(ls,a),h=l.p.h;L[i]={...L[i],p:h&&c===0&&n?{}:c===0&&n?tkNew(l.p):l.p};R[0]={...R[0],p:h&&c===n?okPar({a:l.p.a}):c===0&&n?l.p:tkNew(l.p)};if(!R[0].r.length&&!h&&Object.keys(sty).length)R[0].e=sty;return richDo(e,[...L,...R],a+1)}
  if(t==='deleteContentBackward'&&s[0]===s[1]&&!e.cell){const [i,c]=lineAt(e.lines,s[0]),p=e.lines[i].p,x=srcIn(lineT(e.lines[i]));if(x?.pre&&c>=2&&c<=x.b&&!SR.on){v.preventDefault();const o=s[0]-c;return richDo(e,putLines(e.lines,o,o+x.b,[{p:{},r:[]}]),o)}if(c===0&&(p.l||p.d||p.h)){v.preventDefault();const q={...p};if(q.l)delete q.l;else if(q.d)q.d--;else delete q.h;richDo(e,e.lines.map((x,k)=>k===i?{...x,p:okPar(q)}:x),s[0])}}
  // Xoá qua ranh giới dòng thì tự ghép, vì Chrome làm mất kiểu chữ của dòng dưới
  if(t.startsWith('delete')||(t==='insertText'&&s[0]!==s[1])){let [a,b]=s;if(a===b){const g=v.getTargetRanges?.()[0];if(g&&e.contains(g.startContainer)&&e.contains(g.endContainer))[a,b]=[e.off(g.startContainer,g.startOffset),e.off(g.endContainer,g.endOffset)];
      if(t==='deleteContentBackward'&&a===b&&lineAt(e.lines,s[0])[1]===0)a=Math.max(0,b-1);if(t==='deleteContentForward'&&a===b)b=Math.min(e.value.length,a+1)}
    if(a!==b&&lineAt(e.lines,a)[0]!==lineAt(e.lines,b)[0]){v.preventDefault();const y=nowStyle(e),x=t==='insertText'?v.data||'':'',all=a===0&&b===e.value.length;let ls=putLines(e.lines,a,b,[{p:{},r:x?[[x,y]]:[]}]);if(all&&!x)ls=[{p:{},r:[]}];richDo(e,ls,a+x.length)}}
}
function richKey(e,v){
  if(v.isComposing)return;const k=v.key.toLowerCase(),c=v.ctrlKey||v.metaKey;
  if(c&&!v.altKey&&(k==='z'||k==='y')){v.preventDefault();return richUndo(e,k==='y'||v.shiftKey)}
  if(c&&!v.altKey&&!v.shiftKey&&'biu'.includes(k)&&k.length===1){v.preventDefault();return richToggle(k)}
  if(c&&v.key==='Enter'&&!e.cell&&tkKey(e))return v.preventDefault();
  if(v.key==='Tab'&&!c&&!v.altKey&&!e.cell){const s=e.sel(),l=s&&e.lines[lineAt(e.lines,s[0])[0]];if(l?.p.l){v.preventDefault();richPar(p=>({...p,d:(p.d||0)+(v.shiftKey?-1:1)}))}}
}
/* Chép, dán: trong app thì giữ nguyên định dạng, từ nơi khác thì giữ đậm, nghiêng, tiêu đề, danh sách; bỏ màu và phông lạ */
function sliceLines(e,a,b){const ls=cutLines(cutLines(e.lines,b)[0],a)[1];return ls}
function richCopy(e,v){
  const s=e.sel();if(!s||s[0]===s[1])return false;v.preventDefault();const ls=sliceLines(e,...s),w=document.createElement('div'),x=document.createElement('div');x.dataset.hani='1';x.append(...lineEls(ls,e._f));w.append(x);
  v.clipboardData.setData('text/html',w.innerHTML);v.clipboardData.setData('text/plain',ls.length>1?[...x.children].map((d,i)=>'  '.repeat(ls[i].p.d||0)+(d.dataset.n?d.dataset.n+' ':'')+lineT(ls[i])).join('\n'):textOf(ls));return true;
}
function richPaste(e,v){
  const c=v.clipboardData,h=c?.getData('text/html')||'',t=(c?.getData('text/plain')||'').replace(/\r\n?/g,'\n');if(!h&&!t)return;const s=e.sel();if(!s)return;v.preventDefault();
  let ls=null;if(h){const d=new DOMParser().parseFromString(h,'text/html').body,o=d.querySelector('[data-hani]');ls=o?tkPaste(readLines(o,e.cell)):readLines(d,e.cell,false);if(!textOf(ls).trim())ls=null}
  if(!ls){const y=nowStyle(e);ls=t.split('\n').map(x=>({p:{},r:x?[[x,y]]:[]}))}
  if(e.cell)ls=[{p:{},r:tidyRuns(ls.filter(l=>l.r.length).flatMap((l,i)=>i?[[' ',{}],...l.r]:l.r).map(([t,s])=>[t,okRun(s,true)]))}];
  ls=ls.map(l=>l.p.g?{...l,p:okPar({...l.p,g:0})}:l);richDo(e,putLines(e.lines,...s,ls),s[0]+textOf(ls).length);
}
/* ---- Lệnh của thanh định dạng ---- */
function nowStyle(e){ // kiểu chữ tại con trỏ
  const [a,b]=[RT.a,RT.b];if(a===b){const s=getSelection(),n=s.rangeCount&&e.contains(s.anchorNode)?s.anchorNode:e.spot(a)[0],x=(n.nodeType===3?n.parentNode:n).closest?.('[data-s]');return x&&e.contains(x)?okRun(jsn(x.dataset.s),e.cell):{}}
  let at=0;for(const l of e.lines){for(const [t,s] of l.r){if(at+t.length>a)return s;at+=t.length}at++}return {};
}
function richOn(){ // ô đang gõ, đưa con trỏ về chỗ cũ nếu vừa bấm ra ngoài
  const e=RT.el;if(!e?.isConnected||N.mode!=='type'){toast('Bạn chạm vào chỗ muốn gõ trên trang trước nhé.');return null}
  if(document.activeElement!==e){const {a,b}=RT;e.focus({preventScroll:true});e.setSelectionRange(a,b)}else{const s=e.sel();if(s)[RT.a,RT.b]=s}return e;
}
function richRun(fn){ // áp dụng cho phần đang chọn, hoặc cho chữ sắp gõ
  const e=richOn();if(!e)return;if(e._c){e._c=false;richSync(e)}const {a,b}=RT;
  if(a!==b){const Y=styles();let at=0;const ls=e.lines.map(l=>{const r=[];for(const [t,s] of l.r){const x=Math.max(0,Math.min(t.length,a-at)),y=Math.max(0,Math.min(t.length,b-at));r.push([t.slice(0,x),s],[t.slice(x,y),okRun(fn({...s},Y[l.p.h||0]),e.cell)],[t.slice(y),s]);at+=t.length}at++;return {...l,r:tidyRuns(r)}});return richDo(e,ls,a,b)}
  const s=okRun(fn({...nowStyle(e)},paraSty(e)),e.cell),[i,c]=lineAt(e.lines,a),l=e.lines[i];
  if(!l.r.length){e.show(e.lines.map((x,k)=>k===i?{...x,e:s}:x),a);return richBar()}
  const [L,R]=cutLines([l],c),box=e.childNodes[i],w=lineEls([{...l,r:L[0].r}],e._f)[0],z=lineEls([{...l,r:R[0].r}],e._f)[0],g=document.createElement('span');if(!L[0].r.length)w.replaceChildren();
  g.textContent='\u200b';g.dataset.s=JSON.stringify(s);g.style.cssText=runCss(s);box.replaceChildren(...w.childNodes,g,...(R[0].r.length?z.childNodes:[]));getSelection().collapse(g.firstChild,1);richBar();
}
const paraSty=(e,Y=styles())=>Y[e.lines[lineAt(e.lines,RT.a)[0]].p.h||0],fullStyle=e=>({...paraSty(e),...nowStyle(e)}); // kiểu của đoạn cộng phần định dạng riêng
function richHas(k){const e=RT.el,{a,b}=RT;const Y=styles();if(a===b)return !!fullStyle(e)[k];let at=0,any=false;for(const l of e.lines){const y=Y[l.p.h||0];for(const [t,s] of l.r){if(at<b&&at+t.length>a){any=true;if(!(s[k]??y[k]))return false}at+=t.length}at++}return any}
function richToggle(k){if(!richOn())return;const on=richHas(k);richRun((s,y)=>{if(!on===!!y[k])delete s[k];else s[k]=on?0:1;return s})}
const parRange=e=>[lineAt(e.lines,RT.a)[0],lineAt(e.lines,RT.b)[0]];
function richPar(fn,clean){
  const e=richOn();if(!e)return;if(e.cell)return toast('Kiểu đoạn chỉ dùng được ở phần ghi nhiều dòng.');const {a,b}=RT,[i,j]=parRange(e);let da=0,db=0;
  const ls=e.lines.map((l,k)=>{if(k<i||k>j)return l;const n={...l,p:okPar(fn({...l.p}))};if(clean){const m=/^\s*[-•*] /.exec(lineT(l));if(m){n.r=cutLines([l],m[0].length)[1][0].r;if(k===i)da=m[0].length;db+=m[0].length}}return n});
  const st=lineT(e.lines[i]).length?a-lineAt(e.lines,a)[1]:a;richDo(e,ls,Math.max(st,a-da),Math.max(st,b-db));
}
function richList(k){const e=richOn();if(!e||e.cell)return richPar(p=>p);const [i,j]=parRange(e),on=e.lines.slice(i,j+1).every(l=>l.p.l===k);richPar(p=>{if(on)delete p.l;else{p.l=k;delete p.h}return p},!on);if(k==='c'&&!on)tkHint()}
const RCOL=['#1b2140','#5f6b7a','#d42f2f','#e8762c','#b8860b','#12805c','#1f9fb0','#2f5fd0','#7656c4','#d43f70','#8a5a3c','#8c1a38'],RHL=['#fff0a8','#ffd9b8','#ffd3e0','#e4d5ff','#cfe5ff','#c9f2dc'],RZ=[12,14,16,18,20,22,24,28,32,40,48,60];
const RST=[[0,'Chữ thường'],[1,'Tiêu đề 1'],[2,'Tiêu đề 2'],[3,'Tiêu đề 3']];
const fontName=k=>(FN[k]||FN.be)[0];
function richBar(){
  const b=$('#rtbar'),e=RT.el;if(!b)return;b.hidden=N.mode!=='type'||!N.note||isMind(N.note);if(b.hidden)return richShut();const live=!!e?.isConnected&&N.views.some(v=>v.sheet.contains(e)),s=live?fullStyle(e):{},p=live?e.lines[lineAt(e.lines,RT.a)[0]].p:{},cell=live&&e.cell;
  const set=(k,v)=>{const x=b.querySelector(`[data-r="${k}"]`),t=x.querySelector('span');if(t.textContent!==v)t.textContent=v};set('st',RST[p.h||0][1]);set('f',fontName(s.f||'be'));set('z',live?String(Math.round(s.z||(cell?parseFloat(e.style.fontSize)||20:baseZ(e._f)*HZ[p.h||0]))):'Cỡ');
  for(const k of 'bius')b.querySelector(`[data-r="${k}"]`).setAttribute('aria-pressed',live&&richHas(k));for(const k of ['b','n','c'])b.querySelector(`[data-r="l${k}"]`).setAttribute('aria-pressed',p.l===k);
  b.querySelector('[data-r=c]').style.setProperty('--c',s.c||'#1b2140');b.querySelector('[data-r=h]').style.setProperty('--c',s.h||'#fff0a8');for(const k of ['st','z','lb','ln','lc','in','out','al'])b.querySelector(`[data-r="${k}"]`).disabled=cell;
  b.querySelector('[data-r=al] use').setAttribute('href',`#i-al${p.a||'l'}`);b.querySelector('[data-r=undo]').disabled=!live||!e._u.length;b.querySelector('[data-r=redo]').disabled=!live||!e._r.length;
}
function richShut(){const e=$('#rtpop');if(e&&!e.hidden){e.hidden=true;$('#rtbar').querySelectorAll('[aria-expanded=true]').forEach(b=>b.setAttribute('aria-expanded',false))}RT.pop=''}
function richPop(k,at){
  if(RT.pop===k)return richShut();richShut();if(!richOn())return;const e=RT.el,s=fullStyle(e),Y=styles(),p=e.lines[lineAt(e.lines,RT.a)[0]].p,x=$('#rtpop'),it=(v,on,css,t)=>`<button data-v="${v}" aria-pressed="${on}" style="${css}">${esc(t)}</button>`;
  const sw=(l,on,none)=>`<div class="dots">${l.map(c=>`<button data-v="${c}" style="--c:${c}" aria-label="Màu ${c}" aria-pressed="${c===on}"></button>`).join('')}<label class="more" title="Màu khác"><input type="color" value="${on||l[0]}" aria-label="Màu khác"></label></div><button data-v="">${none}</button>`;
  x.innerHTML=k==='st'?RST.map(([v,t])=>`<div class="rsty">${it(v,(p.h||0)===v,`${esc(runCss({...Y[v],z:0}))};font-size:${Math.min(30,Math.max(14,Math.round((Y[v].z||22*HZ[v])*.72)))}px`,t)}<button class="ib" data-es="${v}" title="Sửa kiểu ${t}" aria-label="Sửa kiểu ${t}">${icn('pen')}</button></div>`).join(''):k==='f'?Object.keys(FN).map(v=>it(v,(s.f||'be')===v,`font-family:${esc(fontOf(v))}`,fontName(v))).join(''):k==='z'?`<div class="rz">${RZ.map(v=>it(v,s.z===v,'',v)).join('')}</div>${it('',!s.z,'','Cỡ mặc định')}`:k==='c'?sw(RCOL,s.c,'Màu mặc định'):tnPick(TNR,s.h,c=>`data-v="${c}"`)+sw(RHL.filter(c=>!TNR.includes(c)),s.h,'Bỏ nền');
  x.hidden=false;RT.pop=k;at.setAttribute('aria-expanded',true);const r=at.getBoundingClientRect();x.style.left=Math.max(8,Math.min(innerWidth-x.offsetWidth-8,r.left))+'px';x.style.top=r.bottom+6+'px';x.style.maxHeight=Math.max(140,(visualViewport?visualViewport.offsetTop+visualViewport.height:innerHeight)-r.bottom-16)+'px';
  x.onclick=v=>{const q=v.target.closest('[data-es]');if(q){richShut();return styOpen(+q.dataset.es)}const b=v.target.closest('[data-v]');if(b){richShut();richSet(k,b.dataset.v)}};const c=x.querySelector('[type=color]');if(c)c.onchange=()=>{richShut();richSet(k,c.value)};
}
const richSet=(k,v)=>k==='st'?richPar(p=>{if(+v)return {a:p.a,h:+v};delete p.h;return p}):richRun((s,y)=>{const base=k==='f'?y.f||'be':k==='c'?y.c||RCOL[0]:'';if(v&&v!==base)s[k]=k==='z'?+v:v;else delete s[k];return s});
function richCmd(b){
  const k=b.dataset.r;if(['st','f','z','c','h'].includes(k))return richPop(k,b);richShut();
  if(k==='stk')return stkPop(b);if(k.length===1)return richToggle(k);if(k==='lb'||k==='ln'||k==='lc')return richList(k[1]);if(k==='in'||k==='out')return richPar(p=>({...p,d:(p.d||0)+(k==='in'?1:-1)}));
  if(k==='al')return richPar(p=>{p.a={c:'r',r:undefined}[p.a||'']??(p.a?undefined:'c');return p});
  if(k==='chart')return grTyped();if(k==='table')return tbPop(b);
  if(k==='clr'){const e=richOn();if(!e)return;if(RT.a===RT.b)return e.cell?richRun(()=>({})):richPar(()=>({}));richRun(()=>({}));if(!e.cell)richPar(()=>({}));return}
  const e=richOn();if(e)richUndo(e,k==='redo');
}
/* ---- Khung sửa kiểu: đổi một kiểu thì mọi chữ đang dùng kiểu đó đổi theo, ở mọi ghi chú ---- */
const KD={h:0,ks:[]};
function styOpen(h){KD.h=h;KD.ks=styles();styDraw();$('#stydlg').showModal()}
function styDraw(){
  const h=KD.h,y=KD.ks[h],z=Math.round(y.z||22*HZ[h]),e=RT.el,live=!!e?.isConnected,f={kind:'area',rh:43},m=(k,t)=>`<button type="button" class="ib" data-k="${k}" aria-pressed="${!!y[k]}" title="${t}" aria-label="${t}"><b class="g-${k}">${k.toUpperCase()}</b></button>`,g=$('#stybox');
  g.innerHTML=`<div class="seg" id="stytab">${RST.map(([v,t])=>`<button type="button" data-h="${v}" aria-pressed="${v===h}">${t}</button>`).join('')}</div><div class="fields" id="styview" aria-hidden="true"><div class="tf"></div></div>
  <div id="styf" role="group" aria-label="Phông chữ">${Object.keys(FN).map(v=>`<button type="button" class="pill" data-f="${v}" aria-pressed="${(y.f||'be')===v}" style="font-family:${esc(fontOf(v))}">${fontName(v)}</button>`).join('')}</div>
  <div class="styr"><button type="button" class="ib" data-z="-1" title="Nhỏ hơn" aria-label="Nhỏ hơn">${icn('minus')}</button><b role="status" aria-label="Cỡ chữ">${z}</b><button type="button" class="ib" data-z="1" title="To hơn" aria-label="To hơn">${icn('plus')}</button><i></i>${m('b','Đậm')}${m('i','Nghiêng')}${m('u','Gạch chân')}</div>
  <div class="dots">${RCOL.map(c=>`<button type="button" data-c="${c}" style="--c:${c}" aria-label="Màu ${c}" aria-pressed="${c===(y.c||RCOL[0])}"></button>`).join('')}<label class="more" title="Màu khác"><input type="color" value="${y.c||RCOL[0]}" aria-label="Màu khác"></label></div>
  <div class="styr">${live?`<button type="button" class="pill" data-take>Lấy theo chữ ở con trỏ</button>`:''}<button type="button" class="pill" data-reset>Về mặc định</button></div>`;
  const v=g.querySelector('.tf');v.style.cssText='line-height:43px;font-size:22px';v.append(...lineEls([...(h?[{p:{h},r:[['Chuyến đi Đà Lạt',{}]]}]:[]),{p:{},r:[['Mình đi 3 ngày, nhớ mang áo ấm.',{}]]}],f,KD.ks));
  g.querySelector('[type=color]').onchange=x=>{KD.ks[h].c=x.target.value.toLowerCase();styDraw()};
}
function styPut(ks){ // chỉ lưu phần khác mặc định
  const r=rec('kieu'),o={};ks.forEach((y,h)=>{const x={...y};if(x.f==='be')delete x.f;if(x.c===RCOL[0])delete x.c;if(h&&x.b)delete x.b;for(const k of h?['i']:['b','i'])if(!x[k])delete x[k];if(Object.keys(x).length)o[h]=x});r.ks=o;save('days',r);richStyled();
}
function richStyled(){ // vẽ lại các ô đang mở sau khi kiểu đổi, ở máy này hoặc máy khác
  for(const v of N.views)for(const e of v.fields.children){if(e.tagName!=='RICH-BOX'||e._c)continue;const s=e===document.activeElement&&e.sel();if(s)e.show(e.lines,...s);else e.show(e.lines);if(e.cell)fit(e)}richBar();foFonts();
}
function initSty(){
  document.body.insertAdjacentHTML('beforeend','<dialog id="stydlg" aria-labelledby="styh"><h2 id="styh">Sửa kiểu chữ</h2><p class="hint">Chữ đang dùng kiểu này sẽ đổi theo, ở mọi ghi chú.</p><div id="stybox"></div><div class="acts"><button type="button" class="btn" id="styno">Thôi</button><button type="button" class="btn pri" id="styok">Lưu</button></div></dialog>');
  const g=$('#stydlg');$('#styno').onclick=()=>g.close();
  $('#styok').onclick=()=>{const old=styles();g.close();styPut(KD.ks);toast('Đã đổi kiểu chữ trong mọi ghi chú.',()=>styPut(old))};
  $('#stybox').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,y=KD.ks[KD.h],k=['h','f','z','k','c'].find(k=>k in d);
    if(k==='h')KD.h=+d.h;else if(k==='f')y.f=d.f;else if(k==='c')y.c=d.c;else if(k==='k')y[d.k]=y[d.k]?0:1;else if(k==='z')y.z=Math.max(10,Math.min(72,Math.round(y.z||22*HZ[KD.h])+(+d.z)));
    else if('take' in d){const x=RT.el,{a}=RT;KD.ks[KD.h]=okSty({...fullStyle(x),...(!x.cell&&!fullStyle(x).z?{z:Math.round(22*HZ[x.lines[lineAt(x.lines,a)[0]].p.h||0])}:{})},KD.h)}else KD.ks[KD.h]=okSty({},KD.h);
    const at=k&&k!=='h'?`[data-${k}="${d[k]}"]`:k?`[data-h="${d.h}"]`:null;styDraw();if(at)$('#stybox '+at)?.focus()};
}
function initRich(){
  initSty();
  const I={al:'M4 6h16M4 10h10M4 14h16M4 18h10',ac:'M4 6h16M7 10h10M4 14h16M7 18h10',ar:'M4 6h16M10 10h10M4 14h16M10 18h10',ul:'M9.500 6.500H20M9.500 12H20M9.500 17.500H20M4.800 6.500h.01M4.800 12h.01M4.800 17.500h.01',ol:'M10 6.500h10M10 12h10M10 17.500h10M4 5l1.500-1v5M3.800 14.500c.4-1.300 2.700-1.300 2.700.2 0 1.100-2.700 2-2.700 3.300h2.900',in:'M4 5.500h16M11 10h9M11 14h9M4 18.500h16M4 9.500l3 2.500-3 2.500',out:'M4 5.500h16M11 10h9M11 14h9M4 18.500h16M7 9.500 4 12l3 2.500',tick:'M8.500 4h7a4.500 4.500 0 0 1 4.500 4.500v7a4.500 4.500 0 0 1-4.500 4.500h-7A4.500 4.500 0 0 1 4 15.500v-7A4.500 4.500 0 0 1 8.500 4M8.300 12.300l2.700 2.700 5-5.500',clr:'M6 5h12M12 5l-2.500 9M4 19h9M15.500 14.500l5 5M20.500 14.500l-5 5'};
  document.querySelector('symbol').parentNode.insertAdjacentHTML('beforeend',Object.entries({'i-all':I.al,'i-alc':I.ac,'i-alr':I.ar,'i-ul':I.ul,'i-ol':I.ol,'i-in':I.in,'i-out':I.out,'i-clr':I.clr,'i-tick':I.tick}).map(([k,d])=>`<symbol id="${k}" viewBox="0 0 24 24"><path d="${d}"/></symbol>`).join(''));
  const m=(k,t,c)=>`<button class="pill ${c}" data-r="${k}" title="${t}" aria-label="${t}" aria-haspopup="true" aria-expanded="false"><span></span><i></i></button>`,i=(k,t,c)=>`<button class="ib" data-r="${k}" title="${t}" aria-label="${t}">${c||icn(k)}</button>`,l=(k,t,h)=>i(k,t,`<b class="g-${k}">${h}</b>`);
  $('#editor .head').insertAdjacentHTML('afterend',`<div id="rtbar" role="toolbar" aria-label="Định dạng chữ" hidden>${m('st','Kiểu chữ','w1')}${m('f','Phông chữ','w2')}${m('z','Cỡ chữ','w3')}${l('b','Đậm (Ctrl+B)','B')}${l('i','Nghiêng (Ctrl+I)','I')}${l('u','Gạch chân (Ctrl+U)','U')}${l('s','Gạch ngang','S')}${l('c','Màu chữ','A')}${l('h','Màu nền chữ','A')}${i('lb','Gạch đầu dòng',icn('ul'))}${i('ln','Đánh số',icn('ol'))}${i('lc','Ô tick (gõ [] ở đầu dòng)',icn('tick'))}${i('out','Lùi ra')}${i('in','Thụt vào')}${i('al','Canh trái, giữa, phải',icn('all'))}${i('clr','Xoá định dạng')}${i('stk','Sticker')}${i('chart','Số thành biểu đồ')}${i('undo','Hoàn tác (Ctrl+Z)')}${i('redo','Làm lại')}</div>`);
  document.body.insertAdjacentHTML('beforeend','<div id="rtpop" hidden></div>');const b=$('#rtbar'),x=$('#rtpop'),keep=e=>{if(!e.target.closest('label'))e.preventDefault()}; // giữ con trỏ và bàn phím ở ô đang gõ
  b.addEventListener('mousedown',keep);x.addEventListener('mousedown',keep);b.onclick=e=>{const t=e.target.closest('[data-r]');if(t)richCmd(t)};b.addEventListener('scroll',richShut,{passive:true});
  addEventListener('pointerdown',e=>{if(!e.target.closest?.('#rtbar,#rtpop'))richShut()},true);addEventListener('keydown',e=>{if(e.key==='Escape'&&RT.pop){e.stopPropagation();richShut()}},true);
  document.addEventListener('selectionchange',()=>{const e=document.activeElement;if(e?.tagName!=='RICH-BOX'||e._c)return;const s=e.sel();if(s&&(s[0]!==RT.a||s[1]!==RT.b||RT.el!==e)){RT.el=e;[RT.a,RT.b]=s;e._k='';richBar()}});
  const V=window.visualViewport,put=()=>{b.style.transform='';if(!V||b.hidden||V.scale>1.05||V.offsetTop<1)return;const r=b.getBoundingClientRect();if(r.top<V.offsetTop)b.style.transform=`translateY(${V.offsetTop-r.top}px)`}; // bàn phím ảo đẩy trang lên thì thanh vẫn ở trong tầm nhìn
  V?.addEventListener('resize',put);V?.addEventListener('scroll',put);
}
