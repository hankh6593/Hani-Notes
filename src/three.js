/* ---- Mình có 3 phút: bấm nút ở đầu trang Hôm nay, app đưa đúng một thứ làm được ngay, khỏi phải nghĩ ----
   Ba loại thay phiên nhau: 't' việc nhỏ, 'b' mẩu sách đang đọc, 'w' năm từ vựng. Loại vừa đưa lần trước nhớ ở localStorage `baphut` (riêng từng máy), lần này tới loại kế tiếp.
   Không đếm giờ, không đếm số lần, không chuỗi ngày: người dùng đã từ chối mấy thứ đó. Chạy trên máy, không AI. */
const M3={k:'',seen:new Set,cur:null,run:0},M3K=['t','b','w'],M3N=5,M3B=3;
/* ---- Việc nhỏ: chắc chắn ngắn thì đứng trước, đoán theo tên thì đứng sau ---- */
const M3Q=/^(goi|nhan|tra loi|rep|reply|email|mail|gui|hoi|xac nhan|dat|huy|thanh toan|chuyen khoan|chuyen tien|dong tien|nop|in|scan|chup|tai|dang ky|check|kiem tra|mua|nhac|tuoi|don|cam on)\b/;
function m3Tasks(){
  const T=today(),n=nowMin(),o=[],go=openT().filter(t=>(!t.date||t.date<=T)&&!(t.date===T&&t.start>n)).sort((a,b)=>score(b)-score(a)); // việc đã hẹn giờ lát nữa thì để yên
  for(const t of wtAll())if(wtDue(t))o.push({r:0,id:'a'+t.id,t,ask:1});
  for(const t of go){const i=(t.subs||[]).findIndex(s=>!s.d);
    if(i>=0)o.push({r:2,id:'s'+t.id+'/'+i,t,i});else if(t.est<=5)o.push({r:1,id:t.id,t});else if(t.est<=30&&M3Q.test(foldS(t.t.toLowerCase()).trim()))o.push({r:3,id:t.id,t,g:1})}
  return o.sort((a,b)=>a.r-b.r);
}
/* ---- Năm từ: từ tới lượt ôn trước, thiếu thì thêm từ lâu chưa gặp. Từ chưa tới lượt mà vẫn nhớ thì lịch ôn giữ nguyên ---- */
function m3Words(){
  const n=Date.now(),l=[],got=new Set;
  for(const r of vocs())for(const [k,p] of Object.entries(r.vo.pr||{})){const it=vOn(p)&&vItem(r.vo,k);if(it?.w&&(k?it.v||it.n:vMean(r.vo)))l.push({id:r.id,k,p,due:p.due<=n})}
  l.sort((a,b)=>b.due-a.due||(a.due?a.p.due-b.p.due:a.p.l-b.p.l));
  return l.filter(x=>!got.has(x.id)&&got.add(x.id)).slice(0,M3N).map(({id,k,due})=>({id,k,due}));
}
/* ---- Chọn một thứ ---- */
async function m3Get(k){
  if(k==='t'){const x=m3Tasks().find(x=>!M3.seen.has(x.id));return x&&{k,...x}}
  if(k==='w'){if(M3.seen.has('w'))return;const q=m3Words();return q.length?{k,id:'w',q,i:0,open:false}:null}
  const x=await m3Book();return x&&{k,...x};
}
async function m3Next(){
  const run=++M3.run,o=(M3K.indexOf(M3.k)+1)%3,l=[...M3K.slice(o),...M3K.slice(0,o)];
  for(let turn=0;turn<2;turn++){ // hết thứ để đổi thì quay lại từ đầu
    for(const k of l){let c;try{c=await m3Get(k)}catch(e){console.warn('3 phút',k,e)}if(run!==M3.run)return;if(!c)continue;
      M3.k=k;M3.cur=c;M3.seen.add(c.id);try{localStorage.setItem('baphut',k)}catch{}return m3Draw(true)}
    if(!M3.seen.size)break;M3.seen.clear();
  }
  M3.cur=null;m3Draw(true);
}
function m3Open(){
  M3.seen.clear();M3.cur=null;try{M3.k=localStorage.getItem('baphut')||''}catch{}
  const d=$('#m3dlg');$('#m3b').innerHTML='<p role="status">Đang chọn cho bạn…</p>';if(!d.open)d.showModal();m3Next();
}
const m3Acts=(a,x='')=>`<div class="acts">${a}${x}</div>`,m3Other='<button class="btn" data-m3="other">Cái khác</button>';
function m3Task(c){
  const t=c.t,why=c.ask?wtText(t):c.i!=null?`Một bước nhỏ của "${t.t}"`:c.g?'App đoán việc này làm nhanh thôi.':`Bạn ghi việc này khoảng ${dur(t.est)}.`;
  return `<small class="m3k">${icn('check')}Một việc nhỏ</small><h2 id="m3h">${esc(c.ask?`Hỏi lại ${t.wait.w}: ${t.t}`:c.i!=null?t.subs[c.i].t:t.t)}</h2><p>${esc(why.charAt(0).toUpperCase()+why.slice(1))}</p>${t.note&&c.i==null?`<p class="m3n">${esc(t.note.slice(0,400))}</p>`:''}${m3Acts(`<button class="btn pri" data-m3="done">${c.ask?'Đã hỏi lại':'Làm xong rồi'}</button>`,m3Other+`<button class="btn" data-m3="edit">Mở việc</button>`)}`;
}
function m3Word(c){
  const x=c.q[c.i],r=D.days.get(x?.id),it=r&&!r.del&&r.vo&&vItem(r.vo,x.k);if(!it)return '';
  const g=x.k?x.k.slice(0,x.k.indexOf(':')):'',ex=g?{e:it.e||''}:(r.vo.ex||[])[0]||{e:''};
  return `<small class="m3k">${icn('abc')}Từ vựng, ${c.i+1} trên ${c.q.length}</small><h2 id="m3h" class="m3w" lang="en">${esc(it.w)} ${vSay(g==='gra'?vPlain(it.e||it.w):it.w)}</h2>${it.p||it.k?`<p class="m3p">${esc([it.p,it.k].filter(Boolean).join(' · '))}</p>`:''}${ex.e?`<p class="m3e" lang="en">${vMark(ex.e)}</p>`:''}${c.open?`<div class="m3m"><b>${esc(g?it.v||it.n:vMean(r.vo))}</b>${ex.v?`<p>${esc(ex.v)}</p>`:''}</div>${m3Acts('<button class="btn" data-m3="no">Chưa nhớ</button><button class="btn pri" data-m3="yes">Nhớ rồi</button>')}`:m3Acts('<button class="btn pri" data-m3="show">Xem nghĩa</button>',c.i?'':m3Other)}`;
}
function m3Draw(top){
  const c=M3.cur,e=$('#m3b');let h;
  if(!c)h=`<h2 id="m3h">Chưa có gì vừa 3 phút</h2><p>Khi bạn có một việc 5 phút, một cuốn sách đang đọc hoặc vài từ trong sổ từ, app sẽ chọn giúp ở đây.</p>${m3Acts('<button class="btn pri" data-m3="shut">Đóng</button>')}`;
  else if(c.end)h=`<div class="m3end"><svg class="bun" aria-hidden="true"><use href="#i-bunny"/></svg><h2 id="m3h">Xong rồi!</h2><p>Vậy là đủ cho 3 phút này.</p></div>${m3Acts('<button class="btn pri" data-m3="shut">Đóng</button><button class="btn" data-m3="other">Thêm một cái nữa</button>')}`;
  else if(c.k==='t')h=m3Task(c);
  else if(c.k==='w'){while(c.i<c.q.length&&!(h=m3Word(c)))c.i++;if(!h){c.end=1;return m3Draw(true)}}
  else h=`<small class="m3k">${icn('book')}Mẩu sách ${c.i+1} trên ${M3B}</small><p class="m3s" id="m3h">${esc(D.docs.get(c.d)?.t||'')}</p><div class="m3t">${btHtml(c.b)}</div>${m3Acts(`<button class="btn pri" data-m3="more">${c.i<M3B-1?'Đọc tiếp':'Đọc xong rồi'}</button>`,!c.i?m3Other:c.i<M3B-1?'<button class="btn" data-m3="read">Dừng ở đây</button>':'')}`;
  gkShut();e.innerHTML=h;if(c?.k==='b'&&!c.end){const t=e.querySelector('.m3t');gkTag(t,c.b);bhOn(t);gkAdd(t,{id:c.d})}if(top)$('#m3dlg').scrollTop=0;e.querySelector('.btn.pri')?.focus({preventScroll:true});
}
function m3Grade(ok){ // từ tới lượt thì tính vào lịch ôn; quên thì từ nào cũng cho gặp lại sớm
  const c=M3.cur,x=c.q[c.i],r=D.days.get(x.id),p=r?.vo?.pr?.[x.k];if(p&&(x.due||!ok)){vGrade(p,ok?4:1);save('days',r);vocChanged()}
  c.i++;c.open=false;if(c.i>=c.q.length)c.end=1;m3Draw(true);
}
function m3Act(a){
  const c=M3.cur,d=$('#m3dlg');if(a==='shut')return d.close();if(a==='other')return m3Next();if(!c)return;
  if(a==='show'){c.open=true;return m3Draw()}if(a==='yes'||a==='no')return m3Grade(a==='yes');
  if(a==='edit'){d.close();return editTask(c.t)}if(a==='more')return m3More();if(a==='read')m3Read(c);
  if(a==='done'){const t=D.tasks.get(c.t.id);if(t&&!t.del){if(c.ask)wtAsked(t);else if(c.i!=null){if(!t.subs?.[c.i]?.d)subTick(t,c.i)}else if(!t.done)toggleDone(t)}}
  c.end=1;m3Draw(true);
}
function initThree(){
  document.body.insertAdjacentHTML('beforeend','<dialog id="m3dlg" aria-labelledby="m3h"><div id="m3b"></div></dialog>');
  $('#dthree').onclick=m3Open;$('#m3dlg').addEventListener('click',e=>{const s=e.target.closest('[data-vsay]');if(s)return vSpeak(s.dataset.vsay);const b=e.target.closest('[data-m3]');if(b)m3Act(b.dataset.m3)});
  $('#m3dlg').addEventListener('close',()=>{gkShut();M3.run++;if(!$('#daypage').hidden)renderDay()});
}
/* ---- Mẩu sách (cắt ở src/cards.js, mỗi mẩu chừng 1 phút): ba mẩu liền nhau của cuốn đang đọc. Đọc tới đâu nhớ chỗ tới đó ---- */
async function m3Book(){
  for(const d of btBooks().slice(0,5)){const id='b'+d.id;if(M3.seen.has(id))continue;const b=await btGet(d.id);if(b)return {id,d:d.id,b,i:0};M3.seen.add(id)}
}
const m3Read=c=>{const d=D.docs.get(c.d);if(d&&!d.del)btRead(d,c.b)};
async function m3More(){ // đọc xong một mẩu, qua mẩu kế
  const c=M3.cur,run=++M3.run;m3Read(c);c.i++;if(c.i<M3B){document.querySelectorAll('#m3b .btn').forEach(b=>b.disabled=true);const b=await btGet(c.d).catch(()=>null);if(run!==M3.run)return;if(b){c.b=b;return m3Draw(true)}}
  c.end=1;m3Draw(true);
}
