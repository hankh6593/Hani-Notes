/* ---- Hẹn đọc xong sách: chọn ngày, app chia ra mỗi ngày mấy trang và cho biết đang nhanh hay chậm. Tính trên máy, không AI ----
   Lưu trong bản ghi của sách: goal:{u, by:ngày hẹn, s:ngày bắt đầu, p:chỗ đọc lúc bắt đầu, day:{d:ngày, p:chỗ đọc đầu ngày đó}, len:[số chữ từng phần, chỉ EPUB], done:ngày đọc xong, off:1 nếu đã bỏ}.
   Chỉ nhớ chỗ đọc, không nhớ số trang, nên ẩn hay hiện phần nào trong Mục lục thì số trang tự tính lại.
   EPUB không có trang cố định: một trang tính bằng 1500 chữ cái, cỡ một trang sách in. */
const GLP=1500,GL={w:new Map,d:null,run:0,len:null};
const glOn=d=>d&&!d.del&&d.goal&&!d.goal.off?d.goal:null,glDays=(a,b)=>Math.round((day(b)-day(a))/864e5);
function glW(d,len=d.goal?.len){ // C[i]: số trang từ đầu sách tới hết trang (phần) i, không kể chỗ đã ẩn
  const n=len?len.length:d.n||1,toc=d.toc||[],key=[n,d.tocAt||0,toc.length,len?len.reduce((a,b)=>a+b,0):''].join(),old=GL.w.get(d.id);if(old?.key===key)return old;
  const hid=toc.some(x=>x.hid),thin=len&&len.reduce((a,b)=>a+b,0)<n*100,C=[0];let cut=0; // thin: sách toàn hình, mỗi phần tính một trang
  for(let i=1;i<=n;i++){const w=!len||thin?1:Math.max(len[i-1],150)/GLP,h=hid&&tocHid(toc,i-1,!!len)!==false;if(h)cut+=w;C.push(C[i-1]+(h?0:w))}
  const o={key,C,n,cut,tot:C[n]};GL.w.set(d.id,o);return o;
}
function glAt(d,p,W=glW(d)){ // đã đọc mấy trang nếu đang ở chỗ p; mới mở sách ở trang đầu thì tính là chưa đọc
  const i=Math.min(W.n,Math.max(1,p?.i||1));if(d.type==='pdf')return i===1&&W.n>1?0:W.C[i];
  const f=p?.e||(p?.f||0)>=.97?1:p?.f||0;return W.C[i-1]+(W.C[i]-W.C[i-1])*f;
}
function glStat(d,pos=d.pos){
  const g=glOn(d),T=today(),W=glW(d),done=glAt(d,pos,W),base=glAt(d,g.day?.d===T?g.day.p:d.pos,W),from=glAt(d,g.p,W),days=glDays(T,g.by)+1;
  const quota=Math.ceil((W.tot-base)/Math.max(1,days)-.01),goal=Math.min(W.tot,base+quota),span=Math.max(1,glDays(g.s,g.by)+1),k=glDays(g.s,T),plan=k=>from+(W.tot-from)*Math.min(1,Math.max(0,k)/span);
  const lo=plan(k),hi=plan(k+1); // đầu hôm nay đáng ra tới lo, hết hôm nay tới hi: còn ở giữa là đúng nhịp
  return {W,done,tot:W.tot,left:Math.max(0,W.tot-done),days,quota,goal,todo:goal-done>.05?Math.ceil(goal-done-.01):0,diff:done<lo-.5?-Math.ceil(lo-done-.01):done>hi+.95?Math.floor(done-hi+.01):0,end:W.tot-done<.05};
}
const glAbout=d=>d.type==='pdf'?'':'khoảng ';
function glWhere(d,s){ // chỗ cần đọc tới hôm nay
  const {C,n}=s.W;let i=1;while(i<n&&C[i]<s.goal-.01)i++;if(d.type==='pdf')return `trang ${i}`;
  const w=C[i]-C[i-1],f=w?(s.goal-C[i-1])/w:1;return f>.96?`hết phần ${i}`:`${Math.max(1,Math.round(f*100))}% phần ${i}`;
}
const glPace=s=>s.days<1?['bad',`Quá hẹn ${1-s.days} ngày`]:s.diff<0?['bad',`Chậm ${-s.diff} trang`]:s.diff>0?['good',`Nhanh ${s.diff} trang`]:['','Đúng nhịp'];
const glLeftDays=s=>s.days<1?'':s.days===1?', hôm nay là ngày cuối':`, còn ${s.days} ngày`;
const glSmall=d=>{const g=glOn(d);if(!g)return '';if(g.done)return ` · đọc xong ${dm(g.done)}`;const s=glStat(d);return ` · hẹn ${dm(g.by)}, ${s.end?'đã tới cuối':glPace(s)[1].toLowerCase()}`}; // dòng nhỏ ở danh sách sách
/* ---- Trang Hôm nay ---- */
function glDay(){
  const T=today(),l=docs('book').filter(d=>{const g=glOn(d);return g&&(!g.done||g.done===T)}).sort((a,b)=>!!a.goal.done-!!b.goal.done||a.goal.by.localeCompare(b.goal.by)),e=$('#dbook');e.hidden=!l.length;
  e.innerHTML=l.length?secHead('Sách đang đọc')+`<ul>${l.map(d=>{const g=d.goal,s=glStat(d),[c,t]=g.done?['good','Đã đọc xong']:glPace(s),pc=g.done?100:Math.min(100,Math.floor(s.done/(s.tot||1)*100)),ab=glAbout(d);
    const how=g.done?(g.done<g.by?`Sớm hơn hẹn ${glDays(g.done,g.by)} ngày.`:g.done===g.by?'Đúng ngày đã hẹn.':`Trễ hơn hẹn ${glDays(g.by,g.done)} ngày.`):s.end?'Bạn đã tới cuối sách.':s.todo?s.days<1?`Còn ${ab}${s.todo} trang nữa là hết sách.`:`Hôm nay đọc tới <b>${glWhere(d,s)}</b>, còn ${ab}${s.todo} trang.`:'Xong phần hôm nay rồi.';
    return `<li data-gl="${esc(d.id)}"><button class="glb" data-go><span class="cov ${hue(d)}">${/^data:image\/jpeg;base64,/.test(d.cover||'')?`<img src="${esc(d.cover)}" alt="">`:icn('book')}</span><span><strong>${esc(d.t)}</strong><span>${how}</span></span></button><div class="pbar" role="progressbar" aria-label="Đã đọc" aria-valuenow="${pc}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pc}%"></i></div><div class="glr"><em class="${c}">${t}</em>${g.done?'':`<small>Hẹn ${dm(g.by)}${glLeftDays(s)}</small>${s.end?'<button class="lk" data-end>Đã đọc xong</button>':'<button class="lk" data-set>Đổi hẹn</button>'}`}</div></li>`}).join('')}</ul>`:'';
}
/* ---- Nút ở thanh dưới của sách ---- */
function glChip(){
  const d=RD.open,b=$('#rgoal');if(!d||d.type==='clip')return;const g=glOn(d),s=g&&!g.done&&glStat(d,glPos()),t=!s?'':s.end?'Cuối sách':s.todo?`còn ${s.todo} tr.`:'Xong hôm nay',h=!s?'Hẹn ngày đọc xong':s.end?'Đã tới cuối sách':s.todo?`Hôm nay còn ${glAbout(d)}${s.todo} trang, đọc tới ${glWhere(d,s)}`:'Xong phần hôm nay';
  b.classList.toggle('ok',!!s&&!s.todo);if(b.title!==h){b.title=h;b.setAttribute('aria-label',h)}const x=b.lastElementChild;if(x.textContent!==t)x.textContent=t;x.hidden=!t;
}
const glFit=()=>{const s=$('#rscroll');return RD.ep&&s.scrollHeight<=s.clientHeight+1?1:0},glPos=()=>({i:RD.i,f:frac(),e:glFit()}); // e: phần ngắn nằm gọn một màn hình, mở ra là đọc hết
const glRoll=x=>{const g=glOn(x),T=today();if(g&&!g.done&&g.day?.d!==T)x.goal={...g,day:{d:T,p:x.pos}}}; // gọi trước khi ghi chỗ đọc mới: sang ngày mới thì nhớ chỗ đầu ngày
function glMerge(a,b){if(!a||!b)return a||b;const [g,o]=a.u>=b.u?[a,b]:[b,a];return o.day&&!g.off&&!g.done&&o.day.d>(g.day?.d||'')?{...g,day:o.day}:g}
/* ---- Bảng đặt hẹn ---- */
async function glLen(d){ // độ dài từng phần của EPUB, đếm một lần lúc đặt hẹn
  if(d.type==='pdf')return null;if(d.goal?.len)return d.goal.len;let ep=RD.open===d&&RD.ep;if(!ep){const f=await fileDb('readonly',o=>o.get(d.id));if(!f)throw Error('nofile');ep=await openEpub(f)}
  const l=[];for(let i=0;i<ep.n;i++)l.push(await ep.words(i).then(t=>t.length,()=>0));return l;
}
const glNow=d=>RD.open===d&&!RD.lock&&(RD.doc||RD.ep)?glPos():d.pos;
function glView(){
  const d=D.docs.get(GL.d),g=glOn(d),T=today(),by=$('#glby').value,ok=$('#glok'),m=$('#glmsg');ok.disabled=true;document.querySelectorAll('#glq button').forEach(b=>b.setAttribute('aria-pressed',addD(T,+b.dataset.d)===by));
  if(GL.len===undefined)return;const pos=glNow(d),W=glW(d,GL.len),at=glAt(d,pos,W),left=W.tot-at,ab=glAbout(d),cut=Math.round(W.cut),again=g&&!g.done&&by===g.by;
  if(left<.05)return void(m.textContent=g&&!g.done?'Bạn đã tới cuối sách. Bấm Đã đọc xong để khép lại hẹn này.':'Bạn đang ở cuối sách. Muốn đọc lại thì lật về chỗ muốn bắt đầu rồi đặt hẹn.');
  if(!by||by<T)return void(m.textContent='Bạn chọn từ hôm nay trở đi nhé.');
  const n=glDays(T,by)+1,s=again&&glStat(d,pos),q=s?s.quota:Math.ceil(left/n-.01);ok.disabled=false;
  m.innerHTML=`<b>Mỗi ngày ${ab}${q} trang</b><span>${s?`Hôm nay ${s.todo?`còn ${ab}${s.todo} trang`:'đã xong phần của mình'}. ${glPace(s)[1]}.`:`Còn ${ab}${Math.ceil(left-.01)} trang, đọc trong ${n} ngày kể cả hôm nay.`}${cut?` Không tính ${ab}${cut} trang ở các phần bạn đã ẩn.`:''}</span>${d.type==='pdf'?'':'<span>Sách EPUB không có số trang cố định, nên app tính theo độ dài chữ, cỡ một trang sách in.</span>'}`;
}
async function glOpen(id){
  const d=D.docs.get(id),g=glOn(d),run=++GL.run;if(!d||d.del)return;GL.d=id;GL.len=undefined;const live=g&&!g.done;
  $('#glt').textContent=d.t;const i=$('#glby');i.min=today();i.value=live?g.by:addD(today(),14);$('#gloff').hidden=!live;$('#glend').hidden=!live;$('#glok').textContent=live?'Lưu':'Đặt hẹn';$('#glmsg').textContent=d.type==='pdf'||g?.len?'':'Đang tính độ dài sách…';glView();if(!$('#gldlg').open)$('#gldlg').showModal();
  try{const l=await glLen(d);if(GL.run!==run)return;GL.len=l;glView()}catch(e){if(GL.run===run){if(e?.message!=='nofile')console.error('hẹn sách',e);$('#glmsg').textContent=e?.message==='nofile'?'Máy này chưa có file của sách. Bạn mở sách một lần ở đây rồi đặt hẹn nhé.':openErr(e)}}
}
function glPut(d,goal){const x=D.docs.get(d.id);if(!x||x.del)return;x.goal={...goal,u:Math.max(Date.now(),(x.goal?.u||0)+1)};save('docs',x);glShow()}
function glShow(){glChip();renderSide();renderDay()}
function glSave(){
  const d=D.docs.get(GL.d),g=glOn(d),T=today(),by=$('#glby').value;if(!d||$('#glok').disabled)return;$('#gldlg').close();if(g&&!g.done&&g.by===by)return;
  const now=glNow(d)||{i:1,f:0},p=g&&!g.done&&g.day?.d===T?g.day.p:now; // đổi hẹn giữa ngày: phần đã đọc hôm nay vẫn được tính
  glPut(d,{by,s:T,p,day:{d:T,p},...(GL.len?{len:GL.len}:{})});toast(`Đã hẹn đọc xong ngày ${dm(by)}. Trang Hôm nay sẽ nhắc mỗi ngày đọc tới đâu.`);
}
function glEnd(id){const d=D.docs.get(id),g=glOn(d);if(!g)return;glPut(d,{...g,done:today()});toast(`Đã đọc xong ${cutName(d.t)}!`,()=>glPut(d,g))}
function initGoal(){
  $('#dup').insertAdjacentHTML('beforebegin','<section id="dbook" hidden></section>');
  $('#rnext').insertAdjacentHTML('afterend',`<button class="pill" id="rgoal">${icn('flag')}<span hidden></span></button>`);$('#rgoal').onclick=()=>glOpen(RD.open.id);
  document.body.insertAdjacentHTML('beforeend',`<dialog id="gldlg" aria-labelledby="glh"><h2 id="glh">Hẹn ngày đọc xong</h2><p id="glt"></p><form id="glf" novalidate><div id="glq" role="group" aria-label="Chọn nhanh">${[[7,'1 tuần'],[14,'2 tuần'],[30,'1 tháng'],[60,'2 tháng']].map(([n,t])=>`<button type="button" class="pill" data-d="${n}">${t}</button>`).join('')}</div><label>Đọc xong vào ngày<input type="date" id="glby"></label><div id="glmsg" role="status"></div><div class="acts"><button type="button" class="btn del" id="gloff">Bỏ hẹn</button><button type="button" class="btn" id="glend">Đã đọc xong</button><button class="btn pri" id="glok">Đặt hẹn</button></div></form></dialog>`);
  $('#glq').onclick=e=>{const n=e.target.dataset.d;if(n){$('#glby').value=addD(today(),+n);glView()}};$('#glby').oninput=glView;$('#glf').onsubmit=e=>{e.preventDefault();glSave()};
  $('#glend').onclick=()=>{$('#gldlg').close();glEnd(GL.d)};
  $('#gloff').onclick=()=>{const d=D.docs.get(GL.d),g=glOn(d);if(g)sure('ngày hẹn này','Sách, chỗ đang đọc, phần đã tô và ghi chú vẫn còn nguyên.',()=>{$('#gldlg').close();glPut(d,{off:1});toast('Đã bỏ hẹn.',()=>glPut(d,g))})};
  $('#dbook').onclick=e=>{const id=e.target.closest('[data-gl]')?.dataset.gl;if(!id)return;if(e.target.closest('[data-end]'))glEnd(id);else if(e.target.closest('[data-set]'))glOpen(id);else if(e.target.closest('[data-go]'))pastOpen('book',id)};
}
const okPosG=p=>p==null||typeof p==='object'&&Number.isFinite(p.i);
const okGoal=g=>g==null||typeof g==='object'&&(!!g.off||[g.by,g.s].every(x=>typeof x==='string'&&okDate(x))&&okDate(g.done)&&okPosG(g.p)&&(g.day==null||okDate(g.day.d)&&okPosG(g.day.p))&&(g.len==null||okL(g.len,Number.isFinite)&&g.len.length>0));
