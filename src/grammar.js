/* ---- Ngữ pháp: bài học, tóm tắt theo sách, bài tập có lịch ôn ----
   Bài học và bài tập lấy từ KB. Kết quả mỗi bài: {id:'gr-<bài>', c, gr:{n:số lần làm, last, best, r, iv, due, sets:{phần:điểm cao nhất}, wrong:[câu còn sai]}} */
const GML=[['A1','Căn bản'],['A2','Sơ cấp'],['B1','Trung cấp'],['B2','Trên trung cấp'],['C1','Cao cấp'],['C2','Thành thạo']],GMS=[1,3,7,16,35,80],GMOK=.8,GMN=10;
const GMK={mc:'Chọn đáp án',type:'Điền từ',pick:'Chọn câu đúng',order:'Xếp thành câu',re:'Viết lại câu'};
const GM={v:'list',lv:'A1',by:'lv',q:'',id:null,bk:null,z:null,res:null},GMP=new Map; // GMP: vị trí đáp án lần trước, để lần sau đổi chỗ
const gmRec=id=>{const r=D.days.get('gr-'+id);return r&&!r.del?r.gr:null},gmById=id=>KB.gram.find(x=>x.id===id);
const gmDue=()=>{const n=Date.now();return KB.gram.filter(x=>{const p=gmRec(x.id);return p?.n&&p.due<=n})};
const gmPass=p=>Object.values(p?.sets||{}).filter(v=>v>=GMOK).length;
const gmB=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>'),gmGap=s=>esc(s).replace(/___/g,'<u></u>').replace(' → ','<br>→ ');
function gmSave(id,f){const k='gr-'+id,r=D.days.get(k)||{id:k,c:Date.now()};if(r.del||!r.gr){delete r.del;r.gr={n:0,best:0,last:0,r:0,iv:0,due:Date.now(),sets:{},wrong:[]}}f(r.gr);save('days',r)}
const mergeGr=(a,b)=>{const n=a.t>=b.t?a:b,o=n===a?b:a,s={...(n.sets||{})};for(const [k,v] of Object.entries(o.sets||{}))s[k]=Math.max(s[k]||0,v);return {...n,sets:s,best:Math.max(a.best||0,b.best||0)}};
const gmRow=x=>{const p=gmRec(x.id);return `<li><button class="vt" data-gm="open" data-i="${esc(x.id)}"><b lang="en">${esc(x.t)} <i>${esc(x.lv)}</i></b><span>${esc(x.vn)}</span><small>${!p?.n?p?'Đang làm dở':'Chưa học':`Qua ${gmPass(p)}/${GMN} phần · ${p.due<=Date.now()?'Đến lượt ôn':vWhen(p)}`}</small></button></li>`};
const gmSecs=()=>KB.book.flatMap(c=>c.s.map(s=>({...s,c})));
/* ---- Trang danh sách ---- */
function drawGm(e){
  if(!KB.gram.length){e.innerHTML=`<p class="empty">${KB.busy?'Đang mở bài ngữ pháp…':ART?'Chưa mở được bài ngữ pháp.':'Bài ngữ pháp sẽ hiện ở đây sau khi bạn mang Sổ Từ Chăm Chỉ sang.'}</p>`;return}
  if(GM.v==='les'&&gmById(GM.id))return gmLesson(e);if(GM.v==='bk'&&gmSecs().some(s=>s.id===GM.bk))return gmBook(e);if(GM.v==='quiz'&&GM.z)return gmQuiz(e);if(GM.v==='done'&&GM.res)return gmDone(e);GM.v='list';
  const d=gmDue().length;if($('#gmlist')&&document.activeElement===$('#gmq'))return gmList();
  e.innerHTML=`${d?`<section class="kcard"><p><b>${d} bài đến lượt ôn</b><br>Mỗi bài 5 câu, tối đa 4 bài một lượt.</p><button class="btn pri" data-gm="due">Ôn ngay</button></section>`:''}<div class="vtool"><div class="seg">${[['lv','Theo cấp độ'],['bk','Tóm tắt theo sách']].map(([k,t])=>`<button data-gm="by" data-i="${k}" aria-pressed="${GM.by===k}">${t}</button>`).join('')}</div>${GM.by==='lv'?`<input id="gmq" type="search" placeholder="Tìm bài, ví dụ: câu bị động" aria-label="Tìm bài ngữ pháp" value="${esc(GM.q)}">`:''}</div><section id="gmlist"></section>`;gmList();
}
function gmList(){
  const e=$('#gmlist');if(!e)return;
  if(GM.by==='bk'){const used=new Set(gmSecs().flatMap(s=>s.l)),rest=KB.gram.filter(x=>!used.has(x.id));e.innerHTML=KB.book.map(c=>`<h2>Chương ${esc(c.n)}. ${esc(c.t)}</h2><ul class="vl">${c.s.map(s=>`<li><button class="vt" data-gm="bk" data-i="${esc(s.id)}"><b>${esc(s.t)}</b><small>${s.l.filter(i=>gmRec(i)).length}/${s.l.length} bài đã học · trang ${esc(s.p)} trong sách</small></button></li>`).join('')}</ul>`).join('')+(rest.length?`<h2>Nâng cao</h2><ul class="vl">${rest.map(gmRow).join('')}</ul>`:'');return}
  const q=foldS(GM.q.trim()),l=KB.gram.filter(x=>q?foldS([x.t,x.vn,...x.form.map(f=>f.f),...(x.tb||[]).map(t=>t.t)].join(' ')).includes(q):x.lv===GM.lv);
  e.innerHTML=`${q?'':`<div class="ktabs">${GML.map(([k,t])=>{const a=KB.gram.filter(x=>x.lv===k);return `<button class="pill${GM.lv===k?' on':''}" data-gm="lv" data-i="${k}" aria-pressed="${GM.lv===k}">${k} ${t} <small>${a.filter(x=>gmRec(x.id)).length}/${a.length}</small></button>`}).join('')}</div>`}${l.length?`<ul class="vl">${l.map(gmRow).join('')}</ul>${q?'':`<button class="btn" data-gm="mix">Bài tập tổng hợp ${esc(GM.lv)}</button>`}`:'<p class="empty">Không có bài nào khớp.</p>'}`;
}
function gmBook(e){
  const A=gmSecs(),i=A.findIndex(s=>s.id===GM.bk),s=A[i];
  e.innerHTML=`<button class="btn vback" data-gm="list">${icn('left')}Ngữ pháp</button><article class="vw"><header><div><h1>${esc(s.t)}</h1><p>Chương ${esc(s.c.n)}. ${esc(s.c.t)} · trang ${esc(s.p)}</p></div></header>${s.g.map((g,j)=>`${g.h?`<h2>${j+1}. ${esc(g.h)}</h2>`:''}<ul class="gl">${g.r.map(([a,x])=>`<li>${gmB(a)}${x?`<p lang="en">${esc(x)}</p>`:''}</li>`).join('')}</ul>`).join('')}<h2>Bài học và bài tập</h2><ul class="vl">${s.l.map(gmById).filter(Boolean).map(gmRow).join('')}</ul></article><div class="ra">${A[i-1]?`<button class="btn" data-gm="bk" data-i="${esc(A[i-1].id)}">Mục trước</button>`:''}${A[i+1]?`<button class="btn" data-gm="bk" data-i="${esc(A[i+1].id)}">Mục sau</button>`:''}</div>`;
}
const gmForm=L=>(L.tb||[]).map(t=>`<div class="gtb"><h3>${esc(t.t)}</h3><table><thead><tr>${(t.h||['Chủ ngữ','Công thức','Ví dụ']).map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>${t.g.map(g=>`<tbody><tr><th colspan="${(t.h||[1,2,3]).length}" scope="colgroup">${esc(g.n)}</th></tr>${g.r.map(c=>`<tr>${c.map(x=>`<td>${gmB(x)}</td>`).join('')}</tr>`).join('')}</tbody>`).join('')}</table></div>`).join('')+(L.form||[]).map(x=>`<p class="gf"><b>${esc(x.f)}</b>${x.vn?`<br>${esc(x.vn)}`:''}</p>`).join('');
function gmLesson(e){
  const L=gmById(GM.id),p=gmRec(L.id),st=p?.sets||{},i=KB.gram.indexOf(L),nx=[...Array(GMN).keys()].find(k=>!(st[k]>=GMOK)),wr=(p?.wrong||[]).length,bk=gmSecs().find(s=>s.l.includes(L.id));
  e.innerHTML=`<button class="btn vback" data-gm="list">${icn('left')}Ngữ pháp</button><article class="vw"><header><div><h1 lang="en">${esc(L.t)}</h1><p>${esc(L.vn)} · ${esc(L.lv)}${p?.n?` · ${vWhen(p)}`:''}</p>${bk?`<button class="pill" data-gm="bk" data-i="${esc(bk.id)}">Tóm tắt: ${esc(bk.t)}</button>`:''}</div></header>
  <h2>Khi nào dùng</h2><ul class="gl">${L.use.map(x=>`<li>${gmB(x)}</li>`).join('')}</ul><h2>Công thức</h2>${gmForm(L)}${(L.note||[]).map(x=>`<p>${gmB(x)}</p>`).join('')}
  <h2>Ví dụ</h2><ul class="vx">${L.ex.map(x=>`<li><p lang="en">${vMark(x.en)} ${vSay(vPlain(x.en))}</p>${x.vn?`<details><summary>Dịch</summary>${esc(x.vn)}</details>`:''}</li>`).join('')}</ul>
  <h2>Lỗi hay gặp</h2><ul class="gl gbad">${L.bad.map(b=>`<li><s lang="en">${esc(b.no)}</s><p lang="en"><b>${esc(b.ok)}</b></p><p>${esc(b.why)}</p></li>`).join('')}</ul>
  <h2>Bài tập</h2><p>${GMN} phần, mỗi phần khoảng 10 câu. Đúng từ 80% là qua phần.</p><div class="gset">${[...Array(GMN).keys()].map(k=>`<button data-gm="set" data-i="${k}" class="${st[k]>=GMOK?'ok':st[k]!=null?'part':''}"><b>Phần ${k+1}</b><small>${st[k]!=null?Math.round(st[k]*100)+'%':'Chưa làm'}</small></button>`).join('')}</div>
  <div class="ra">${nx!=null?`<button class="btn pri" data-gm="set" data-i="${nx}">${Object.keys(st).length?`Làm tiếp phần ${nx+1}`:'Bắt đầu phần 1'}</button>`:''}<button class="btn" data-gm="rand">Luyện 20 câu ngẫu nhiên</button>${wr?`<button class="btn" data-gm="wrong">Làm lại ${wr} câu sai</button>`:''}</div></article>
  <div class="ra">${KB.gram[i-1]?`<button class="btn" data-gm="open" data-i="${esc(KB.gram[i-1].id)}">Bài trước</button>`:''}${KB.gram[i+1]?`<button class="btn" data-gm="open" data-i="${esc(KB.gram[i+1].id)}">Bài sau</button>`:''}</div>`;
}
/* ---- Bài tập ---- */
const gmItems=L=>(KB.ex[L.lv]?.get(L.id)?.q||[]).map(q=>({q,L}));
function gmStart(mode,ls,part){
  let l=[];if(mode==='set')l=gmItems(ls[0]).filter(x=>x.q.s===part);else if(mode==='rand')l=vMix(gmItems(ls[0])).slice(0,20);else if(mode==='wrong'){const w=new Set(gmRec(ls[0].id)?.wrong||[]);l=vMix(gmItems(ls[0]).filter(x=>w.has(x.q.i))).slice(0,20)}else if(mode==='due')for(const L of ls)l.push(...vMix(gmItems(L)).slice(0,5));else l=vMix(ls.flatMap(gmItems)).slice(0,15);
  if(!l.length)return toast('Chưa có câu nào cho phần này.');GM.z={mode,ls,part,l:vMix(l),i:0,ok:0,res:{},miss:[],cur:null};GM.v='quiz';renderVoc();knTop();
}
function gmCur(){
  const z=GM.z;if(z.cur)return z.cur;const {q,L}=z.l[z.i],c={q,L};
  if(q.k==='mc'||q.k==='pick'){c.os=vMix([q.a[0],...q.w]);const k=L.id+q.i,i=c.os.indexOf(q.a[0]);if(GMP.get(k)===i&&c.os.length>1){const j=(i+1)%c.os.length;[c.os[i],c.os[j]]=[c.os[j],c.os[i]]}GMP.set(k,c.os.indexOf(q.a[0]))}
  else if(q.k==='order'){c.ws=q.a[0].split(' ');c.t=vMix(c.ws.map((_,i)=>i));if(c.t.every((x,i)=>x===i))c.t.reverse();c.used=[]}
  return z.cur=c;
}
const gmNorm=s=>vNormG(s).replace(/\bcan't\b|\bcannot\b/g,'can not').replace(/\bwon't\b/g,'will not').replace(/n't\b/g,' not').replace(/'m\b/g,' am').replace(/'re\b/g,' are').replace(/'ll\b/g,' will').replace(/'ve\b/g,' have').replace(/\s+/g,' ').trim(),vNormG=s=>foldS(String(s)).replace(/[’‘]/g,"'").replace(/\s+/g,' ').replace(/[.?!,]+$/,'').trim();
function gmQuiz(e){
  const z=GM.z,c=gmCur(),q=c.q,d=c.done,one=['set','rand','wrong'].includes(z.mode);
  const act=q.k==='mc'||q.k==='pick'?`<div class="vo4">${c.os.map((o,i)=>`<button class="btn${d?o===q.a[0]?' ok':c.given===o?' no':'':''}" data-gm="pick" data-i="${i}"${d?' disabled':''} lang="en">${esc(o)}</button>`).join('')}</div>`
   :q.k==='order'?`<div class="gslot" aria-live="polite">${c.used.map((w,j)=>`<button data-gm="unput" data-i="${j}"${d?' disabled':''}>${esc(c.ws[w])}</button>`).join('')||'<span>Bấm các từ theo đúng thứ tự</span>'}</div>${d?'':`<div class="gbank">${c.t.map(i=>`<button data-gm="put" data-i="${i}"${c.used.includes(i)?' disabled':''}>${esc(c.ws[i])}</button>`).join('')}</div><div class="ra"><button class="btn pri" data-gm="check"${c.used.length<c.ws.length?' disabled':''}>Kiểm tra</button><button class="btn" data-gm="idk">Không biết</button></div>`}`
   :d?'':`<form id="gmans"><input name="a" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Câu trả lời" placeholder="Gõ phần còn thiếu"><button class="btn pri">Kiểm tra</button><button type="button" class="btn" data-gm="idk">Không biết</button></form>`;
  const rule=q.r!=null?KB.ex[c.L.lv]?.get(c.L.id)?.w?.[q.r]:'';
  e.innerHTML=`<div class="vbar"><button class="ib" data-gm="stop" aria-label="Dừng làm bài">×</button><progress max="${z.l.length}" value="${z.i+(d?1:0)}"></progress><small>${z.i+1}/${z.l.length}</small></div><section class="vcard"><small>${GMK[q.k]||''}${z.mode==='set'?` · Phần ${z.part+1}`:one?'':` · ${esc(c.L.t)}`}</small><p class="vq">${gmGap(q.p)}</p>${act}${d?`<div class="vfb ${c.ok?'ok':'no'}" role="status"><b>${c.ok?'Đúng rồi!':'Chưa đúng'}</b>${!c.ok&&c.given?`<p>Bạn trả lời: ${esc(c.given)}</p>`:''}<p>Đáp án: <strong lang="en">${esc(q.a[0])}</strong></p>${[q.y,rule].filter(Boolean).map(t=>`<p>${esc(t)}</p>`).join('')}</div><div class="ra"><button class="btn pri" id="gmnext" data-gm="next">${z.i+1<z.l.length?'Tiếp':'Xem kết quả'}</button></div>`:''}<details class="vg"><summary>Công thức của bài</summary>${gmForm(c.L)}</details></section>`;
  if(d)$('#gmnext').focus({preventScroll:true});else if(!COARSE)$('#gmans')?.a.focus();
}
function gmEnd(given,ok){
  const z=GM.z,c=z.cur;if(!c||c.done)return;Object.assign(c,{done:1,given,ok});const r=z.res[c.L.id]||=[0,0];r[1]++;if(ok){r[0]++;z.ok++}else z.miss.push(c);
  const p=gmRec(c.L.id),had=(p?.wrong||[]).includes(c.q.i);if(z.mode!=='mix'&&(ok?had:!had))gmSave(c.L.id,g=>{g.wrong=ok?g.wrong.filter(x=>x!==c.q.i):[...(g.wrong||[]),c.q.i];g.t=Date.now()});renderVoc();
}
function gmAnswer(v){const c=GM.z?.cur;if(!c||c.done||!v.trim())return;const g=gmNorm(v);gmEnd(v.trim(),c.q.a.some(a=>gmNorm(a)===g))}
function gmPick(i){const c=GM.z?.cur;if(c?.os&&!c.done&&c.os[i]!=null)gmEnd(c.os[i],c.os[i]===c.q.a[0])}
function gmFinish(){ // chỉ làm hết mới tính vào lịch ôn
  const z=GM.z,now=Date.now();if(['set','rand','due'].includes(z.mode))for(const [id,[ok,n]] of Object.entries(z.res))gmSave(id,p=>{const sc=ok/n,was=!p.n||p.due<=now;p.n++;p.last=sc;p.best=Math.max(p.best||0,sc);p.t=now;if(sc<GMOK){p.r=0;p.iv=1;p.due=now+vDay}else if(was){p.r++;p.iv=GMS[Math.min(p.r,GMS.length)-1];p.due=now+p.iv*vDay}if(z.mode==='set')p.sets={...(p.sets||{}),[z.part]:Math.max(p.sets?.[z.part]||0,sc)}});
  GM.res=z;GM.z=null;GM.v='done';vocBadge();renderVoc();knTop();
}
function gmDone(e){
  const z=GM.res,L=z.ls[0],n=z.l.length,pass=z.ok/n>=GMOK,one=['set','rand','wrong'].includes(z.mode),st=gmRec(L.id)?.sets||{},np=z.mode==='set'&&pass?[...Array(GMN).keys()].map(i=>(z.part+1+i)%GMN).find(i=>!(st[i]>=GMOK)):null;
  e.innerHTML=`<div class="vdone"><svg class="bun" aria-hidden="true"><use href="#i-bunny"/></svg><h1>Đúng ${z.ok}/${n} câu</h1><p>${z.mode==='set'?pass?`Bạn đã qua ${gmPass(gmRec(L.id))}/${GMN} phần của bài này.`:'Cần đúng từ 80% để qua phần này. Bạn đọc lại lời giải rồi làm lại nhé.':z.mode==='mix'?'Bài tổng hợp không làm thay đổi lịch ôn.':z.mode==='wrong'?`Còn ${(gmRec(L.id)?.wrong||[]).length} câu sai cần luyện.`:'Lịch ôn đã được cập nhật.'}</p><div class="ra">${np!=null?`<button class="btn pri" data-gm="set" data-i="${np}">Phần ${np+1}</button>`:''}<button class="btn" data-gm="again">Làm lại</button><button class="btn" data-gm="${one?'open':'list'}" data-i="${esc(L.id)}">${one?'Về bài học':'Về ngữ pháp'}</button></div></div>${z.miss.length?`<h2>Câu cần xem lại</h2><ul class="gl gbad">${z.miss.map(c=>`<li>${c.q.k==='pick'?'':`<p>${gmGap(c.q.p)}</p>`}${c.given?`<s lang="en">${esc(c.given)}</s>`:''}<p lang="en"><b>${esc(c.q.a[0])}</b></p>${c.q.y?`<p>${esc(c.q.y)}</p>`:''}</li>`).join('')}</ul>`:''}`;
}
function gmClick(b){
  const a=b.dataset.gm,i=b.dataset.i,L=gmById(GM.id),go=o=>{Object.assign(GM,o);renderVoc();knTop()},c=GM.z?.cur;
  if(a==='by')return go({by:i});if(a==='lv'){GM.lv=i;return gmList()}if(a==='open')return go({v:'les',id:i});if(a==='bk')return go({v:'bk',bk:i});if(a==='list')return go({v:'list'});
  if(a==='due')return gmStart('due',vMix(gmDue()).slice(0,4));if(a==='mix')return gmStart('mix',KB.gram.filter(x=>x.lv===GM.lv));if(a==='set')return gmStart('set',[L],+i);if(a==='rand'||a==='wrong')return gmStart(a,[L]);if(a==='again'){const z=GM.res;if(z.mode==='wrong'&&!(gmRec(z.ls[0].id)?.wrong||[]).length)return go({v:'les',id:z.ls[0].id});return gmStart(z.mode,z.ls,z.part)}
  if(a==='stop'){const z=GM.z;GM.z=null;return go(['set','rand','wrong'].includes(z.mode)?{v:'les',id:z.ls[0].id}:{v:'list'})}
  if(a==='pick')return gmPick(+i);if(a==='idk')return gmEnd('',false);if(a==='next'){const z=GM.z;z.cur=null;if(++z.i>=z.l.length)return gmFinish();renderVoc();return knTop()}
  if(!c||c.done)return;if(a==='put'){c.used.push(+i);return renderVoc()}if(a==='unput'){c.used.splice(+i,1);return renderVoc()}if(a==='check'){const v=c.used.map(k=>c.ws[k]).join(' ');return gmEnd(v,v===c.q.a[0])}
}
