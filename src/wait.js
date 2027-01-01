/* ---- Đang chờ người khác ----
   Việc đang đợi ai đó trả lời có t.wait:{w:chờ ai, d:từ ngày nào, n:mấy ngày thì nhắc (0 là không), a:ngày hỏi lại gần nhất}. Xong việc thì giữ nguyên wait, chỉ thôi nhắc.
   Việc đang chờ không nằm trong danh sách cần làm, không vào kế hoạch ngày (openT, todays), mà gom ở mục Đang chờ. Tới hạn hỏi lại thì hiện khung nhắc ở đầu trang Hôm nay.
   Chỉ nhắc trong app lúc mở, không gửi thông báo. Chạy trên máy, không AI. */
const WTN=3,WTO=[[1,'Sau 1 ngày'],[2,'Sau 2 ngày'],[3,'Sau 3 ngày'],[5,'Sau 5 ngày'],[7,'Sau 1 tuần'],[14,'Sau 2 tuần'],[0,'Không nhắc']];
const wtOn=t=>!!t.wait&&!t.done&&!t.ev;
const wtAll=()=>live('tasks').filter(wtOn).sort((a,b)=>a.wait.d.localeCompare(b.wait.d)||a.c-b.c);
const wtDays=d=>Math.round((day(today())-day(d))/864e5);
const wtDue=t=>wtOn(t)&&t.wait.n>0&&addD(t.wait.a||t.wait.d,t.wait.n)<=today();
const wtNew=(w,d,n=WTN)=>({w:w.trim().slice(0,80),d:d||today(),n});
function wtText(t){const w=t.wait,n=wtDays(w.d);return (n<=0?'chờ từ '+rel(w.d):`chờ ${n} ngày, từ ${n===1?rel(w.d):dm(w.d)}`)+(w.a?`, đã hỏi lại ${rel(w.a)}`:'')}
const wtTag=t=>wtOn(t)?`<b class="wt">Chờ ${esc(t.wait.w)}</b>`:'';
function wtAsked(t){change([t],`Đã ghi là hỏi lại ${t.wait.w} hôm nay. App nhắc lại sau ${t.wait.n} ngày nữa nếu vẫn chưa thấy gì.`,t=>{t.wait={...t.wait,a:today()}})}
function wtGot(t){ // có trả lời: tới lượt mình làm tiếp, nên việc về lại hôm nay (trừ khi đã hẹn ngày sau)
  const T=today(),later=t.date&&t.date>T;
  change([t],`Có trả lời rồi. "${t.t}" ${later?'vẫn hẹn '+rel(t.date):'về lại việc hôm nay'}`,t=>{delete t.wait;if(!t.date||t.date<T){t.date=T;t.start=null}});
}
/* Trang Hôm nay: khung nhắc ở trên (tối đa 3 việc lâu nhất), còn lại nằm ở mục Đang chờ; mỗi việc chỉ hiện một chỗ */
function wtDraw(){
  const l=wtAll(),due=l.filter(wtDue).slice(0,3),rest=l.filter(t=>!due.includes(t)),a=$('#dwask'),b=$('#dwait');
  a.hidden=!due.length;a.innerHTML=due.length?`<h2>Lâu rồi chưa thấy trả lời</h2><ul>${due.map(t=>`<li data-id="${esc(t.id)}"><button data-a="edit"><strong>${esc(t.wait.w)}: ${esc(t.t)}</strong><small>${esc(wtText(t))}</small></button><div><button class="btn" data-a="wasked">Đã hỏi lại</button><button class="btn" data-a="wgot">Có trả lời rồi</button></div></li>`).join('')}</ul>`:'';
  b.hidden=!rest.length;b.innerHTML=rest.length?secHead('Đang chờ')+`<ul>${rest.map(t=>`<li data-id="${esc(t.id)}">${check(t)}<button data-a="edit"><strong>${esc(t.t)}</strong><small>${esc(t.wait.w)}, ${esc(wtText(t))}${wtDue(t)?' <b class="late">nên hỏi lại</b>':''}</small></button><button class="st" data-a="wgot" aria-label="Có trả lời rồi: ${esc(t.t)}">Có trả lời</button></li>`).join('')}</ul>`:'';
}
/* Phần Đang chờ trong hộp sửa việc */
function wtForm(t){
  const f=$('#tform'),w=t.wait;f.ww.value=w?.w||'';f.ws.value=w?.d||today();const o=w&&!WTO.some(x=>x[0]===w.n)?[...WTO,[w.n,`Sau ${w.n} ngày`]]:WTO;
  f.wn.innerHTML=o.map(([n,s])=>`<option value="${n}">${s}</option>`).join('');f.wn.value=String(w?.n??WTN);wtShow();
}
function wtShow(){const f=$('#tform'),on=!!f.ww.value.trim();f.ws.closest('label').hidden=f.wn.closest('label').hidden=!on}
function wtRead(t){
  const f=$('#tform'),w=f.ww.value.trim(),o=t.wait;if(!w||f._ev){delete t.wait;return}
  t.wait=wtNew(w,f.ws.value>today()?today():f.ws.value,+f.wn.value);if(o?.a&&o.w===t.wait.w&&o.a>=t.wait.d)t.wait.a=o.a; // đổi người thì tính lại từ đầu
}
function wtNames(){ // gợi ý tên đã từng gõ
  const s=new Set;for(const t of live('tasks').sort((a,b)=>b.u-a.u)){if(t.wait)s.add(t.wait.w);if(t.who)s.add(t.who);if(s.size>=30)break}
  $('#wtl').innerHTML=[...s].map(n=>`<option value="${esc(n)}">`).join('');
}
function initWait(){document.addEventListener('focusin',e=>{if(['ww','wait'].includes(e.target.name))wtNames()});$('#tform').ww.addEventListener('input',()=>{wtShow();taskSum()})}
