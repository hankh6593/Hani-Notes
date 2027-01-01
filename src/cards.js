/* ---- Lướt thẻ: sách cắt thành từng thẻ vài câu, vuốt lên là qua thẻ mới. Và "Đọc 1 phút" ở trang Hôm nay. Cắt trên máy, không AI ----
   Thẻ cắt từ đúng phần chữ của cách đọc thường (chương EPUB, hoặc trang PDF dựng lại bằng pdfArt), nên chỗ đang đọc dùng chung: pos:{i, f, c}, c là chữ cái thứ mấy trong phần đó.
   Mẩu ở trang Hôm nay nằm trong kho days, bản ghi 'mau-<id sách>': bt:{s:chỗ bắt đầu, x:[{k,t,p:chỗ của chữ trong sách, xem hold.js}], z:chỗ kết thúc, dn:ngày đã đọc}. Để riêng khỏi bản ghi sách cho hai máy không đè chỗ đọc của nhau,
   và máy chưa có file sách vẫn hiện được chữ. */
/* Khung vuốt dùng chung: cvFeed({t:tiêu đề, first:thẻ đầu, card(p)=>phần tử (dựng bằng cvBox), step(p,d)=>thẻ kế (d=1) hoặc trước (-1) hoặc null, info(p): gọi cvSay, move(p): vừa qua thẻ mới, shut()}).
   Mẩu sách cho chỗ khác: await btGet(id) => bt hoặc null, btHtml(bt) => HTML, btRead(d, bt): ghi là đã đọc và dời chỗ đọc, cvOpen(id, chỗ) mở lướt thẻ, btBooks()[0] là cuốn đang đọc. */
const CV={on:false,src:null,r:null,d:null,cur:null,at:{},el:{},run:0,move:false,back:null,t:0,put:null,busy:null,wide:false},CVT=200,CVM=300,CVB=850;
const CVE=/[.!?…]["”’'»)\]]*\s+(?=["“‘'«(\[–—-]*\s?[\p{Lu}\p{N}])/gu,CVA=/(?:\b(?:Mr|Mrs|Ms|Dr|St|Prof|vs|etc|e\.g|i\.e|No|TP|Th|Tr)|\b\p{Lu})\.\s*$/u;
function cvSents(t){ // các khúc [đầu, cuối] liền nhau: mỗi khúc một câu, câu quá dài thì ngắt ở dấu phẩy hoặc khoảng trắng
  const l=[];let a=0;const add=z=>{while(z-a>CVM+90){const s=t.slice(a,a+CVM);let n=Math.max(s.lastIndexOf(', '),s.lastIndexOf('; '),s.lastIndexOf(': '),s.lastIndexOf('– '),s.lastIndexOf('— '));n=n>CVM*.4?n+2:s.lastIndexOf(' ')+1||CVM;l.push([a,a+n]);a+=n}if(z>a)l.push([a,z]);a=z};
  CVE.lastIndex=0;for(let m;m=CVE.exec(t);){const z=m.index+m[0].length;if(m[0][0]==='.'&&CVA.test(t.slice(Math.max(a,z-9),z)))continue;add(z)}add(t.length);return l;
}
function cvCut(a,skip=0){ // một phần sách thành danh sách thẻ {at, g:[{el, k, a, z, n}]} | {at, im} | {at, tb}; skip: chữ cái đầu trang đã nằm ở thẻ cuối trang trước
  if(a.querySelector('.tprint'))return {l:[],m:mapOf(a)};const m=mapOf(a),T=m.t,U=[];let was=null;
  for(const x of m.at){const p=x.n.parentElement,tb=p.closest('table'),b=tb||p.closest(BLOCK),z=x.a+x.n.length;if(was&&was.el===b)was.z=z;else U.push(was={el:b,tb:!!tb,a:x.a,z})}
  for(const e of a.querySelectorAll('img,canvas')){if(e.closest('table')||(e.naturalWidth||e.width)<60||(e.naturalHeight||e.height)<60)continue;const x=m.at.findLast(x=>x.n.compareDocumentPosition(e)&4),at=x?x.a+x.n.length:0,u=U.findIndex(u=>u.z>at);U.splice(u<0?U.length:U[u].a<at?u+1:u,0,{im:e,a:at,z:at})}
  const l=[];let c=null,n=0,body=false;const flush=()=>{if(c)l.push(c);c=null;n=0;body=false},put=(u,k,p,q)=>{c||={at:p,g:[]};const s=c.g.at(-1);if(s?.el===u.el&&s.z===p)s.z=q;else c.g.push({el:u.el,k,a:p,z:q,n:p===u.a});n+=q-p};
  U.forEach((u,ui)=>{
    if(u.im){flush();l.push({at:u.a,im:u.im});return}let p=Math.max(u.a,skip);if(p>=u.z)return;const t=T.slice(p,u.z);if(!/[\p{L}\p{N}]/u.test(t))return flush();if(u.tb){flush();l.push({at:p,tb:u.el});return}
    const tag=u.el.tagName,k=/^H[1-6]$/.test(tag)?'h':tag==='LI'?'li':'p';if(k==='h'){if(body)flush();put(u,k,p,u.z);return}
    for(const [x,z] of cvSents(t)){const s=z-x,rest=t.length-z;if(body&&n+s>CVM+(rest<1?90:0))flush();put(u,k,p+x,p+z);body=true;if(n>=CVT+20&&rest>80)flush()}
    if(n>=CVT&&body)flush();
  });flush();
  const e=l.at(-1),q=l.at(-2);if(e?.g&&q?.g&&e.g[0].k!=='h'&&len(e)<60&&len(q)+len(e)<CVM+90){q.g.push(...e.g);l.pop()}return {l,m};
  function len(c){return c.g.reduce((s,g)=>s+g.z-g.a,0)}
}
/* ---- Mở sách riêng cho thẻ, không đụng tới sách đang mở cạnh ghi chú ---- */
async function cvBook(d,say){
  let f=await fileDb('readonly',o=>o.get(d.id));if(f&&d.cloud&&d.size&&f.size!==d.size)f=null;if(!f&&say&&(d.cloud||d.fb&&!ART))f=await fetchFile(d,say);if(!f&&outside(d))f=await bookFile(d,{ask:!!say,say});if(!f)throw Error('nofile');
  const r={d,lines:new Map,hy:new Set,stat:null,i:d.pos?.i||1,toc:d.toc||[],parts:new Map};if(d.type==='pdf'){r.doc=await openPdf(f);r.n=r.doc.numPages}else{r.ep=await openEpub(f);r.n=r.ep.n;if(!r.toc.length)r.toc=r.ep.toc}return r;
}
function cvFree(r){if(!r)return;for(const i of [...r.parts.keys()])cvDrop(r,i);r.dead=true;r.doc?.loadingTask.destroy()}
const cvDrop=(r,i)=>{const p=r.parts.get(i);r.parts.delete(i);p?.then(x=>x.urls.forEach(u=>URL.revokeObjectURL(u)),()=>{})};
async function cvHead(r,i){ // câu bị ngắt giữa hai trang PDF: đoạn đầu trang i thuộc về thẻ cuối trang i-1
  if(!r.doc||i<2||i>r.n)return '';const ps=async k=>{const c=await pageLines(r,k);return paragraphs(await content(r,k,c.lines,c.H),await stats(r),[])},a=(await ps(i-1)).at(-1),b=(await ps(i))[0];
  if(a?.k!=='p'||b?.k!=='p'||/[.!?…:]["”’'»)\]]*$/.test(a.t)||!/^\p{Ll}/u.test(b.t))return '';const s=cvSents(b.t)[0];return s[1]>CVM?'':b.t.slice(0,s[1]).trim();
}
function cvPart(r,i){let p=r.parts.get(i);if(!p){p=(async()=>{
  const urls=[];if(r.ep){const b=await r.ep.chapter(i-1,urls),a=document.createElement('article');a.append(...b.childNodes);await Promise.all([...a.querySelectorAll('img')].map(g=>g.decode().catch(()=>{})));return {...cvCut(a),urls}}
  const a=await pdfArt(r,i);if(!a)return {l:[{at:0,scan:i}],m:{t:''},urls};const head=await cvHead(r,i),m=mapOf(a),o=cvCut(a,head&&m.t.startsWith(head)?head.length:0),next=await cvHead(r,i+1),e=o.l.at(-1);if(next&&e?.g?.at(-1).k==='p')e.x=next;return {...o,urls};
})();p.catch(()=>r.parts.delete(i));r.parts.set(i,p)}return p}
async function cvStep(r,p,d){ // thẻ kế tiếp hoặc thẻ trước, bỏ qua phần đã ẩn trong Mục lục; {end:1}: hết sách; null: đang ở đầu sách
  if(p.end&&d>0)return null;if(!p.end){const l=(await cvPart(r,p.i)).l,k=p.k+d;if(k>=0&&k<l.length)return {i:p.i,k}}
  for(let i=p.end?r.n:p.i+d;i>=1&&i<=r.n;i+=d){if(r.dead)return null;if(r.toc.some(x=>x.hid)&&await skipped(r,i))continue;const l=(await cvPart(r,i)).l;if(l.length)return {i,k:d>0?0:l.length-1}}
  return d>0?{end:1}:null;
}
async function cvFrom(r,pos){ // thẻ chứa chỗ đang đọc. Sách chưa đọc thì bỏ qua bìa, trang bản quyền, mục lục
  let i=Math.min(r.n,Math.max(1,pos?.i||1)),c=pos?.c;if(i===1&&!c&&!pos?.f){const x=r.toc.find(x=>!x.hid&&!FRONT.test(x.t.trim()));if(x&&x.ch<r.n*.3)i=x.ch+1}
  const {l,m}=await cvPart(r,i);if(!l.length)return await cvStep(r,{i,k:-1},1);if(pos?.f>=.999&&i===r.n&&c==null)return {end:1};if(c==null)c=pos?.e?0:(pos?.f||0)*m.t.length;const k=l.findLastIndex(x=>x.at<=c+.5);return {i,k:Math.max(0,k)};
}
async function cvPos(r,p){if(p.end)return {i:r.n,f:1};const {l,m}=await cvPart(r,p.i),c=l[p.k].at;return {i:p.i,f:Math.round(c/(m.t.length||1)*1000)/1000,c}}
function cvPut(id,pos,n){const x=D.docs.get(id);if(!x||x.del)return;glRoll(x);x.pos=pos;x.pct=n>1?(pos.i-1+(x.type==='pdf'?0:pos.f))/(x.type==='pdf'?n-1:n):pos.f;CV.back=CV.log=id;save('docs',x);CV.log=null}
/* ---- Vẽ một thẻ ---- */
const cvCopy=e=>{if(e.tagName==='IMG'){const g=new Image;g.src=e.src;g.alt=e.alt;return g}const c=document.createElement('canvas');c.width=e.width;c.height=e.height;c.getContext('2d').drawImage(e,0,0);return c};
function cvText(c,m){const o=[];for(const g of c.g){const e=document.createElement(g.k==='h'?'h2':'p');if(g.k==='li'&&g.n)e.className='li';e.append(m.range(g.a,g.z).cloneContents());e.querySelectorAll('img,canvas').forEach(x=>x.remove());o.push(e)}
  if(c.x){const e=o.at(-1),t=tidy(e.textContent);if(/\p{Ll}-$/u.test(t)){const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n,z;while(n=w.nextNode())if(n.data.trim())z=n;z.data=z.data.replace(/-\s*$/,'')}else e.append(' ');e.append(c.x)}return o}
async function cvScan(r,i,box){try{const p=await r.doc.getPage(i),v0=p.getViewport({scale:1}),v=p.getViewport({scale:Math.min(3,1500/Math.max(v0.width,v0.height))}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await p.render({canvas:c,viewport:v}).promise;box.prepend(c)}catch(e){if(!r.dead)console.error('thẻ ảnh',e)}}
function cvBox(html='',cls=''){const e=document.createElement('article');e.className='kd '+cls;e.innerHTML=`<div class="kdb">${html}</div>`;return e}
async function cvCard(r,p){
  const e=cvBox(),b=e.firstChild;
  if(p.end){const g=glOn(r.d);b.innerHTML=`<h2>Hết sách rồi!</h2><p>Bạn đã đọc tới cuối "${esc(r.d.t)}".</p>${g&&!g.done?'<button class="btn pri" data-cv="done">Đã đọc xong</button>':'<button class="btn pri" data-cv="x">Đóng</button>'}`;e.classList.add('mid');return e}
  const {l,m}=await cvPart(r,p.i),c=l[p.k];
  if(c.scan){e.classList.add('pic');b.innerHTML='<small>Trang này là ảnh chụp, không có chữ để cắt, nên hiện nguyên trang.</small>';cvScan(r,c.scan,b)}
  else if(c.im){e.classList.add('pic');b.append(cvCopy(c.im))}else if(c.tb){const t=c.tb.cloneNode(true);t.querySelectorAll('canvas').forEach(x=>x.remove());b.append(t)}else{const o=cvText(c,m);o.forEach((e,k)=>{const g=c.g[k];gkAt(e,[[0,p.i,g.a,g.z]])});if(c.x)o.at(-1)._gk.push([o.at(-1).textContent.length-c.x.length,p.i+1,0,c.x.length]);b.append(...o);bhOn(b)}if(b.textContent&&!c.scan&&!c.im)gkAdd(b,{id:r.d.id})
  return e;
}
function cvFit(e){ // chữ dài thì nhỏ lại cho vừa thẻ; bảng quá dài thì cuộn trong thẻ
  let z=RD.csz||22;const b=e.firstChild,h=e.clientHeight;for(;;z--){e.style.setProperty('--cz',z+'px');if(z<=15||b.offsetHeight<=h)break}e.classList.toggle('long',b.offsetHeight>h+1)}
const cvMove=(e,y,ease)=>{e.style.transition=ease?'transform .22s ease-out':'none';e.style.transform=`translateY(${y}px)`};
async function cvSet(p,e){
  gkShut();  const S=CV.src,run=++CV.run,box=$('#kds');CV.at={};CV.el={};e||=await S.card(p);if(CV.run!==run)return;CV.cur=p;CV.el[0]=e;box.replaceChildren(e);e.removeAttribute('aria-hidden');cvMove(e,0);cvFit(e);S.info?.(p);
  for(const d of [1,-1])(CV.at[d]=Promise.resolve(S.step(p,d))).then(async q=>{if(q==null||CV.run!==run)return;const x=await S.card(q);if(CV.run!==run)return;x.setAttribute('aria-hidden',true);cvMove(x,d*box.clientHeight);box.append(x);cvFit(x);CV.el[d]=x;if(CV.drag)cvMove(x,d*box.clientHeight+CV.drag.dy)}).catch(x=>CV.run===run&&console.error('thẻ',x));
}
async function cvGo(d){
  if(CV.busy||CV.cur==null)return;const run=CV.run,box=$('#kds'),S=CV.src;CV.busy=true;
  try{const q=await CV.at[d];if(CV.run!==run)return;if(q==null){cvMove(CV.el[0],0,true);if(d<0)toast('Đây là thẻ đầu tiên.');return}
    let x=CV.el[d];if(!x){x=await S.card(q);if(CV.run!==run)return;cvMove(x,d*box.clientHeight);box.append(x);cvFit(x)}
    void x.offsetHeight;cvMove(CV.el[0],-d*box.clientHeight,true);cvMove(x,0,true);await new Promise(k=>setTimeout(k,matchMedia('(prefers-reduced-motion:reduce)').matches?0:230));if(CV.run!==run)return;
    CV.busy=false;await cvSet(q,x);CV.move=true;S.move?.(q);
  }catch(e){console.error('thẻ',e);if(CV.run===run){cvMove(CV.el[0],0,true);toast('Không mở được thẻ này. Bạn thử lại nhé.')}}finally{CV.busy=false}
}
function cvKeep(){ // nhớ chỗ đọc sau khi dừng ở một thẻ chốc lát; đóng thẻ hoặc tắt app thì nhớ ngay
  const r=CV.r,p=CV.cur;CV.put=null;clearTimeout(CV.t);cvPos(r,p).then(pos=>{if(CV.r!==r||CV.cur!==p)return;CV.put=()=>{clearTimeout(CV.t);CV.put=null;cvPut(r.d.id,pos,r.n)};CV.t=setTimeout(()=>CV.put?.(),900);cvInfo(pos)}).catch(console.error)}
function cvInfo(pos){
  const r=CV.r,p=CV.cur,d=D.docs.get(r.d.id)||r.d,i=p.end?r.n:p.i;let at=-1;r.toc.forEach((x,k)=>{if(x.ch<=i-1&&!x.hid)at=k});const ch=r.toc[at];
  if(r.ep&&!p.end)cvPart(r,i).then(({l})=>{if(CV.cur!==p)return;const n=l.length-1-p.k;$('#kdbar i').style.width=(p.k+1)/l.length*100+'%';$('#kdn').textContent=`Phần ${i}/${r.n}${n?`, còn ${n} thẻ`:', thẻ cuối'}`});
  else{const a=ch?.ch||0,z=r.toc.find((x,k)=>k>at&&x.ch>i-1)?.ch||r.n;$('#kdbar i').style.width=p.end?'100%':Math.max(3,(i-a)/Math.max(1,z-a)*100)+'%';$('#kdn').textContent=p.end?'Cuối sách':`${r.ep?'Phần':'Trang'} ${i}/${r.n}`}
  $('#kdc').textContent=ch?.t||'';const g=glOn(d),s=g&&!g.done&&glStat(d,pos||d.pos);$('#kdg').textContent=!s||s.end?'':s.todo?`Hôm nay còn ${glAbout(d)}${s.todo} trang`:'Xong phần hôm nay';
}
/* ---- Mở và đóng ---- */
const cvMsg=(t,b='')=>$('#kds').innerHTML=`<div class="rmsg"><p>${esc(t)}</p>${b}</div>`;
function cvSay(o){for(const k of ['n','c','g'])$('#kd'+k).textContent=o[k]||'';if(o.w!=null)$('#kdbar i').style.width=o.w+'%'} // n: dòng chính ở chân, c, g: hai dòng nhỏ, w: thanh tiến độ
function cvShell(t,d=null){
  closePop();const run=++CV.run;Object.assign(CV,{on:true,src:null,d,r:null,cur:null,move:false,busy:null,drag:null,put:null});
  $('#kdt').textContent=t;$('#cards [data-cv=book]').hidden=!d;cvSay({w:0});$('#cards').hidden=false;$('#cards').dataset.bg=RD.bg;document.body.classList.add('carding');for(const e of [$('#app'),document.querySelector('nav')])e.inert=true;
  $('#kds').textContent='';$('#cards').focus({preventScroll:true});twPut();return run;
}
async function cvFeed(o){if(CV.on)return;cvShell(o.t);CV.src=o;await cvSet(o.first)}
async function cvOpen(id,from){
  const d=D.docs.get(id);if(!d||d.del||d.type==='clip'||CV.on)return;if(RD.open?.id===id)posF?.();const run=cvShell(d.t,d),msg=cvMsg;msg('Đang cắt sách thành thẻ…');
  try{const r=await cvBook(d,t=>CV.run===run&&msg(`Đang tải sách về máy này: ${t}%`));if(CV.run!==run)return cvFree(r);CV.r=r;CV.src={card:p=>cvCard(r,p),step:(p,d)=>cvStep(r,p,d),info:p=>{cvInfo();if(!p.end)for(const i of [...r.parts.keys()])if(Math.abs(i-p.i)>4)cvDrop(r,i)},move:cvKeep};const p=await cvFrom(r,from||d.pos);if(CV.run!==run)return;d.t2=Date.now();save('docs',d);await cvSet(p)}
  catch(e){console.error('thẻ',e);if(CV.run===run)msg(e?.message==='nofile'?'Máy này chưa có file của sách. Bạn mở sách một lần ở đây rồi quay lại nhé.':e?.message==='offline'?'Chưa tải được sách từ tài khoản. Bạn kiểm tra mạng rồi mở lại nhé.':ODMSG[e?.message]?(e.message==='odlogin'||e.message==='pick'?'Chưa lấy được sách này. Bạn mở sách một lần ở trang Ghi chú rồi quay lại nhé.':ODMSG[e.message]):openErr(e),'<button class="btn" data-cv="x">Đóng</button>')}
}
async function cvShut(){
  if(!CV.on)return;gkShut();CV.on=false;CV.run++;const r=CV.r,p=CV.cur,moved=CV.move,S=CV.src;CV.src=null;$('#cards').hidden=true;$('#kds').textContent='';document.body.classList.remove('carding');for(const e of [$('#app'),document.querySelector('nav')])e.inert=false;if(TW.on)twShut();twPut();clearTimeout(CV.t);CV.r=null;
  if(r&&p&&moved){const id=r.d.id;if(CV.put)CV.put();else try{cvPut(id,await cvPos(r,p),r.n)}catch(e){console.error(e)}CV.put=null;btSave(id,{dn:today()});cvSync();renderDay();await btMake(r).catch(console.warn)}else renderDay();cvFree(r);S?.shut?.();
}
function cvSync(){const d=RD.open;if(!d||CV.back!==d.id||$('#notepage').hidden||!(RD.doc||RD.ep))return;CV.back=null;goTo(d.pos.i,{frac:d.pos.f,c:d.pos.c})} // sách đang mở cạnh ghi chú lật tới chỗ vừa đọc bằng thẻ
async function cvBookView(){const id=CV.d.id;await cvShut();show('note');if(RD.open?.id!==id)openDoc(id,false,true)}
function cvLook(at){const size=n=>{RD.csz=Math.min(34,Math.max(16,(RD.csz||22)+n));saveRD();Object.values(CV.el).forEach(cvFit);cvLook(at)},flip=()=>{RD.bh=!RD.bh;saveRD();cvSet(CV.cur);const a=$('#rscroll .rdx');if(a)RD.bh?bhOn(a):bhOff(a)};
  menu(at,[['Chữ to hơn',()=>size(2)],['Chữ nhỏ hơn',()=>size(-2)],...[['app','Nền trắng'],['sepia','Nền giấy ngà'],['mint','Nền mint'],['night','Nền tối']].map(([k,n])=>[n,()=>{RD.bg=k;saveRD();$('#cards').dataset.bg=k;if(RD.open)setSrcBtns()},RD.bg===k?'cur':'']),['Đậm đầu chữ: đang '+(RD.bh?'bật':'tắt'),flip]])}
function cvWord(x,y){ // chạm một từ thì mở khung tra từ
  const e=CV.el[0],gk=e?.querySelector('[data-gk]');if(gk&&gkTap(gk,x,y))return;const m=e&&mapOf(e),f=m?offAt(m,x,y):-1,w=f<0?null:wordAt(m,f);if(!w||![...m.range(...w).getClientRects()].some(b=>x>=b.left-4&&x<=b.right+4&&y>=b.top-4&&y<=b.bottom+4))return;const t=m.t.slice(...w);if(/\p{L}/u.test(t))twOpen(t);
}
function initCards(){
  $('#raa').insertAdjacentHTML('beforebegin',`<button class="ib" id="rcard" title="Đọc kiểu lướt thẻ" aria-label="Đọc kiểu lướt thẻ">${icn('cards')}</button>`);$('#rcard').onclick=()=>cvOpen(RD.open.id);
  $('#nplain').insertAdjacentHTML('afterend','<button class="btn" id="ncards"><b>Lướt từng thẻ</b><small>Mỗi thẻ vài câu, vuốt lên là qua thẻ mới</small></button>');$('#ncards').onclick=()=>{$('#nplain').click();if(RD.open)cvOpen(RD.open.id)};
  document.body.insertAdjacentHTML('beforeend',`<section id="cards" role="dialog" aria-modal="true" aria-label="Đọc kiểu lướt thẻ" tabindex="-1" hidden><header><button class="ib" data-cv="x" title="Đóng" aria-label="Đóng">${icn('x')}</button><b id="kdt"></b><button class="ib" data-cv="aa" title="Cỡ chữ và nền" aria-label="Cỡ chữ và nền">Aa</button><button class="ib" data-cv="book" title="Mở trang sách" aria-label="Mở trang sách">${icn('book')}</button></header><div id="kdbar" aria-hidden="true"><i></i></div><div id="kds" aria-live="polite"></div><footer><div><span id="kdn"></span><small id="kdc"></small><small id="kdg"></small></div><button class="ib" data-cv="up" title="Thẻ trước" aria-label="Thẻ trước">${icn('left')}</button><button class="ib" data-cv="down" title="Thẻ sau" aria-label="Thẻ sau">${icn('right')}</button></footer></section>`);
  const box=$('#cards'),s=$('#kds');box.addEventListener('click',e=>{const b=e.target.closest('[data-cv]'),k=b?.dataset.cv;if(!k)return;if(k==='x')cvShut();else if(k==='aa')cvLook(b);else if(k==='book')cvBookView();else if(k==='up')cvGo(-1);else if(k==='down')cvGo(1);else if(k==='done'){const id=CV.d.id;cvShut();glEnd(id)}});
  s.addEventListener('pointerdown',e=>{if(e.button||CV.busy||CV.cur==null||e.target.closest('button,.gkh'))return;CV.drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,dy:0,top:CV.el[0].scrollTop,on:false};try{s.setPointerCapture(e.pointerId)}catch{}});
  s.addEventListener('pointermove',e=>{const g=CV.drag;if(g?.id!==e.pointerId)return;let dy=e.clientY-g.y;if(!g.on){if(Math.hypot(dy,e.clientX-g.x)<8)return;gkShut()}g.on=true;const c=CV.el[0],max=c.scrollHeight-c.clientHeight;if(c.classList.contains('long')){const t=Math.max(0,Math.min(max,g.top-dy));c.scrollTop=t;dy+=t-g.top}g.dy=dy;cvMove(c,dy);for(const d of [1,-1])if(CV.el[d])cvMove(CV.el[d],d*s.clientHeight+dy)});
  const end=e=>{const g=CV.drag;if(g?.id!==e.pointerId)return;CV.drag=null;if(!g.on){if(e.type==='pointerup'){if(TW.on)twShut();else cvWord(e.clientX,e.clientY)}return}const fast=Math.abs(g.dy)/Math.max(1,e.timeStamp-g.t)>.45&&Math.abs(g.dy)>24;if(e.type==='pointerup'&&(fast||Math.abs(g.dy)>s.clientHeight*.16))return cvGo(g.dy<0?1:-1);cvMove(CV.el[0],0,true);for(const d of [1,-1])if(CV.el[d])cvMove(CV.el[d],d*s.clientHeight,true)};
  s.addEventListener('pointerup',end);s.addEventListener('pointercancel',end);
  let sum=0,last=0,hush=0;s.addEventListener('wheel',e=>{e.preventDefault();const c=CV.el[0],n=e.timeStamp;if(!c)return;if(c.classList.contains('long')&&(e.deltaY>0?c.scrollTop<c.scrollHeight-c.clientHeight-1:c.scrollTop>0)){c.scrollTop+=e.deltaY;hush=n+250;return}if(n-last>160){sum=0;if(hush>n+250)hush=0}last=n;if(n<hush)return;sum+=e.deltaY;if(Math.abs(sum)>30){hush=n+700;cvGo(sum>0?1:-1);sum=0}},{passive:false}); // một cú lăn hoặc vuốt bàn di là một thẻ
  addEventListener('keydown',e=>{if(!CV.on||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('dialog,#twbox,input,textarea'))return;const d={ArrowDown:1,ArrowRight:1,PageDown:1,' ':1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1}[e.key];if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!$('#pop').hidden)closePop();else cvShut()}else if(d&&!(e.key===' '&&e.target.closest?.('button'))){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)cvGo(d)}},true);
  addEventListener('resize',()=>{if(CV.on)for(const d of [0,1,-1])if(CV.el[d]){cvMove(CV.el[d],d*s.clientHeight);cvFit(CV.el[d])}});addEventListener('pagehide',()=>{if(CV.on&&CV.put){CV.put();btSave(CV.d.id,{dn:today()});flush()}});
  $('#dread').onclick=e=>{const k=e.target.closest('[data-bt]')?.dataset.bt,id=BT.id,d=D.docs.get(id),b=btOf(id);if(!k||!d)return;if(k==='more'){BT.wide=true;btDraw()}else if(k==='cards')cvOpen(id);else if(k==='pick')btPick(e.target.closest('button'));
    else if(k==='next'){const z=b.z;btRead(d,b);cvOpen(id,z)}else if(k==='done'){const was={pos:d.pos,pct:d.pct};btRead(d,b);renderDay();toast('Đã nhớ chỗ. Mai trang này hiện mẩu kế tiếp.',()=>{const x=D.docs.get(id);Object.assign(x,was);CV.back=id;save('docs',x);btSave(id,{dn:'',...b});renderDay()});btSoon(id)}};
}
/* ---- Đọc 1 phút ở trang Hôm nay ---- */
const BT={id:null,wide:false,miss:new Set,job:'',q:new Map,err:new Set},btOf=id=>{const r=D.days.get('mau-'+id);return r&&!r.del?r.bt:null};
const btSig=d=>{const p=d.pos||{i:1,f:0};return [p.i,p.c??'f'+(p.f||0),d.tocAt||0].join('|')};
const btSave=(id,v)=>{const r=D.days.get('mau-'+id),o={id:'mau-'+id,bt:{s:'',x:[],...(r&&!r.del?r.bt:{}),...v}};save('days',o)};
const btBooks=()=>docs('book').filter(d=>!(d.goal&&!d.goal.off&&d.goal.done)&&!(d.pct>=.999&&(d.pos?.f>=.97||d.pos?.e||d.type==='pdf'&&d.pos?.c==null)));
async function btMake(r){ // gom các thẻ kế tiếp thành một mẩu chừng 1 phút, dừng trước phần mới nếu đã đủ dài
  const d=D.docs.get(r.d.id);if(!d||d.del)return;const s=btSig(d),x=[];let p=await cvFrom(r,d.pos),n=0,el=null,tries=0;
  while(p&&!p.end&&n<CVB&&tries++<60){const {l,m}=await cvPart(r,p.i),c=l[p.k];
    if(c.g){if(n>CVB*.45&&c.g[0].k==='h')break;const size=c.g.reduce((a,g)=>a+g.z-g.a,0);if(n&&n+size>CVB+200)break;
      for(const g of c.g){const t=tidy(m.t.slice(g.a,g.z));if(!t)continue;const at=o=>[o,p.i,g.a,g.z];if(el===g.el&&!g.n){const e=x.at(-1);e.p.push(at(e.t.length+1));e.t+=' '+t}else x.push({k:g.k,t,p:[at(0)]});el=g.el;n+=t.length}if(c.x){const e=x.at(-1);e.t=/\p{Ll}-$/u.test(e.t)?e.t.slice(0,-1)+c.x:e.t+' '+c.x;e.p.push([e.t.length-c.x.length,p.i+1,0,c.x.length]);n+=c.x.length}}
    p=await cvStep(r,p,1)}
  const z=p&&await cvPos(r,p),y=D.docs.get(d.id);if(!y||y.del||btSig(y)!==s)return;btSave(d.id,{s,x:n>40?x:[],z:z||{i:r.n,f:1},n:r.n});
}
const btOk=d=>btOf(d.id)?.s===btSig(d),btKey=d=>d.id+btSig(d);
function btGet(id){ // mẩu kế tiếp tính từ chỗ đang đọc; đã soạn rồi thì trả ngay. null: máy chưa có file, hoặc sách là ảnh chụp
  const d=D.docs.get(id);if(!d||d.del)return Promise.resolve(null);const have=()=>{const b=btOf(id);return btOk(d)&&b.x.length?b:null};if(btOk(d))return Promise.resolve(have());
  const k=btKey(d);let p=BT.q.get(k);if(!p){p=(async()=>{let r;try{r=await cvBook(d);await btMake(r)}catch(e){if(e?.message==='nofile')BT.miss.add(id);else{console.warn('mẩu sách',e);BT.err.add(k)}}finally{cvFree(r);BT.q.delete(k)}return have()})();BT.q.set(k,p)}return p;
}
function btSoon(id){const d=D.docs.get(id);if(!d||BT.err.has(btKey(d))||BT.job===btKey(d))return;const k=BT.job=btKey(d);setTimeout(()=>btGet(id).then(()=>{if(BT.job===k)BT.job='';renderDay()}),300)} // soạn ở phía sau rồi vẽ lại trang Hôm nay
const btHtml=b=>b.x.map(x=>x.k==='h'?`<h3>${esc(x.t)}</h3>`:`<p${x.k==='li'?' class="li"':''}>${esc(x.t)}</p>`).join('');
const btRead=(d,b)=>{cvPut(d.id,b.z,b.n);btSave(d.id,{dn:today()});BT.wide=false;cvSync()};
function btPick(at){menu(at,[...btBooks().slice(0,8).map(d=>[cutT(d.t,46),()=>{d.t2=Date.now();save('docs',d);BT.wide=false;renderDay()},d.id===BT.id?'cur':'']),['Ẩn khung này',()=>{bxSet('read',false);toast('Đã ẩn. Muốn hiện lại thì bấm Chọn khung ẩn, hiện ở cuối trang này.',()=>bxSet('read',true))}]])}
const btMenu=d=>!bxOn('read')||BT.id!==d.id?[['Đọc 1 phút ở trang Hôm nay',()=>{bxSet('read',true);bxFold('read',true);d.t2=Date.now();save('docs',d);BT.err.clear();renderSide();toast('Trang Hôm nay sẽ hiện mẩu kế tiếp của cuốn này.')}]]:[];
function btDraw(){
  const e=$('#dread'),T=today(),d=!bxOn('read')?null:btBooks().find(d=>btOk(d)||btOf(d.id)?.dn===T||!BT.miss.has(d.id)||d.cloud||d.fb);if(BT.id!==(d?.id||null)){BT.id=d?.id||null;BT.wide=false}
  if(!d)return void(e.hidden=true);const b=btOf(d.id),done=b?.dn===T,fresh=btOk(d),t=`<button class="btt" data-bt="pick" aria-haspopup="true" title="Đổi sách"><b>${esc(d.t)}</b>${icn('right')}</button>`;if(!fresh&&!BT.miss.has(d.id))btSoon(d.id);
  e.hidden=!fresh&&!done&&!BT.miss.has(d.id)&&!BT.err.has(btKey(d));if(e.hidden)return;e.classList.toggle('thin',done||!fresh||!b.x.length);
  if(done||!fresh||!b.x.length)e.innerHTML=`<div class="bth"><div><span>${done?'Hôm nay đọc rồi':!fresh?'Sách đang đọc':'Sách này là ảnh chụp, không cắt được chữ'}</span>${t}</div><button class="btn${done?'':' pri'}" data-bt="cards">Đọc tiếp</button></div>`;
  else{e.innerHTML=`<div class="bth"><div>${t}</div></div><div class="btx${BT.wide?' wide':''}"${BT.wide?'':' data-bt="more"'}>${btHtml(b)}</div><div class="bta">${BT.wide?'<button class="btn" data-bt="done">Xong, mai đọc tiếp</button><button class="btn pri" data-bt="next">Đọc tiếp</button>':'<button class="btn" data-bt="cards">Lướt thẻ</button><button class="btn pri" data-bt="more">Đọc mẩu này</button>'}</div>`;gkAdd(gkTag(e.querySelector('.btx'),b),{id:d.id})}if(GK.k&&!GK.k.root.isConnected)gkClear();
}
