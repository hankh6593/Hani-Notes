/* ---- Họp xong ra việc: xem lại việc rút từ cuộc họp rồi đưa vào lịch. Dùng chung hộp thoại, bước xem lại và bước lưu với say.js ----
   Việc nằm ở r.mt.td: {k:khoá, t, w:người làm, est, d:ngày, s:'HH:MM', due, ev, u, rp, nt:ghi chú, q:câu gốc, at:giây, id:việc đã tạo, ok:đã thêm mà không giữ id}.
   SY.mt là id cuộc họp đang duyệt. Dòng có sg là giờ do app gợi ý, d0 là ngày gốc. */
const mtKey=x=>x.k||x.t,mtLive=x=>{const t=x.id&&D.tasks.get(x.id);return t&&!t.del?t:null},mtDone=x=>x.id?!!mtLive(x):!!x.ok,mtLeft=r=>(r.mt.td||[]).filter(x=>!mtDone(x));
const mtNorm=s=>foldS(String(s).toLowerCase()).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
// Đọc phần "viec" AI trả về. Câu gốc chỉ giữ khi tìm thấy thật trong lời chép. Việc đã thêm thì giữ lại, không rút lần nữa
function mtTodos(v,r){
  const lines=r.mt.x.map(([s,t])=>[s,mtNorm(t)]),had=(r.mt.td||[]).filter(mtDone),seen=new Set(had.map(x=>mtNorm(x.t))),out=[];
  for(const x of Array.isArray(v?.viec)?v.viec:[]){
    const t=syStr(x?.ten,200),n=mtNorm(t);if(!t||seen.has(n))continue;seen.add(n);
    const g=/^(\d{1,2}):(\d\d)$/.exec(syStr(x.gio,5)),s=g&&+g[1]<24&&+g[2]<60?pad(+g[1])+':'+g[2]:'',q=syStr(x.cau,300),nq=mtNorm(q),at=nq.length>7?lines.find(l=>l[1].includes(nq)):null;
    out.push({k:uid(),t,w:syStr(x.nguoi,60),est:Number.isFinite(x.phut)&&x.phut>=5&&x.phut<=1440?Math.round(x.phut):30,d:syIso(x.ngay)||null,s,due:syIso(x.han)||null,ev:x.sukien===true,u:x.gap===true,rp:SRP[x.lap]||'',nt:syStr(x.ghichu,1000),...(at?{q,at:at[0]}:{})});
  }
  return [...had,...out.slice(0,40)];
}
const mtHad=r=>{const l=(r.mt.td||[]).filter(mtDone);return l.length?`\nCác việc sau đã lưu rồi, đừng ghi lại: ${JSON.stringify(l.map(x=>x.t))}.`:''};
function mtRow(x,T){
  const past=!!x.d&&x.d<T,late=!!x.due&&x.due<T,d=past?'':x.d||'',s=past?'':x.s||'';
  return {on:true,k:mtKey(x),t:x.t,d:d||(s||x.rp?T:''),d0:d,s,est:x.est,due:late?'':x.due||'',ev:!!x.ev,u:!!x.u,rp:x.rp||'',note:x.nt||'',w:x.w||'',q:x.q||'',at:x.at,old:[past?`Trong cuộc họp hẹn ngày ${dm(x.d)}${x.s?' lúc '+x.s:''}, đã qua.`:'',late?`Hạn ${dm(x.due)} đã qua.`:''].filter(Boolean).join(' ')};
}
/* ---- Tìm giờ trống cho việc chưa có giờ: ưu tiên ngày thường, trước 18 giờ, mỗi ngày không quá 5 tiếng việc ---- */
function mtSlot(r,rows){
  const T=today(),a=r.d0||T,z=r.d0||r.due||addD(T,6),c=cfgOf(),on=rows.filter(x=>x!==r&&x.on&&x.d&&x.s);
  for(const easy of [true,false])for(let d=a,i=0;d<=z&&i<31;d=addD(d,1),i++){
    const w=day(d).getDay(),l=on.filter(x=>x.d===d);if(easy&&!r.d0&&(w===0||w===6))continue;
    if(easy&&!r.d0&&timed(d).filter(t=>!t.ev&&!t.done).reduce((n,t)=>n+t.est,0)+l.filter(x=>!x.ev).reduce((n,x)=>n+x.est,0)+r.est>CAP.m)continue;
    const s=fitIn(r.est,[...busyOn(d),...l.map(x=>[syMin(x.s),syMin(x.s)+x.est+(x.est>=45?15:0)])],fromOf(d),easy?Math.min(c.we,1080):c.we);if(s!=null)return {d,s};
  }
  return null;
}
function mtFill(){if(!SY.auto)return;for(const r of SY.rows.filter(r=>r.on&&!r.s&&!r.tch&&!r.ev&&!r.old&&!r.rp).sort((a,b)=>(a.d0||a.due||'9').localeCompare(b.d0||b.due||'9')||b.u-a.u)){const x=mtSlot(r,SY.rows);r.sg=!!x;r.full=!x;if(x){r.d=x.d;r.s=pad(Math.floor(x.s/60))+':'+pad(x.s%60)}}}
const mtUnfit=r=>{if(r.sg){r.d=r.d0;r.s=''}r.sg=r.full=false};
/* ---- Tên của mình: chọn một lần, app bỏ chọn việc của người khác ---- */
const mtMe=()=>{const m=rec('cfg').cfg?.me;return typeof m==='string'?m:''},mtSame=(w,me)=>` ${mtNorm(w)} `.includes(` ${mtNorm(me)} `);
const mtNames=()=>[...new Map(SY.rows.filter(r=>r.w).map(r=>[mtNorm(r.w),r.w])).values()];
function mtMine(){const me=mtMe(),hit=me&&mtNames().some(w=>mtSame(w,me));SY.me=hit?me:'';for(const r of SY.rows){mtUnfit(r);r.on=!hit||!r.w||mtSame(r.w,me)}mtFill()}
function mtAsk(id){
  const r=mtOf(id),T=today(),l=r?mtLeft(r):[];if(!l.length||$('#saydlg').open)return;
  Object.assign(SY,{st:'',part:'',msg:'',raw:false,pic:null,mt:id,rows:l.map(x=>mtRow(x,T))});try{SY.auto=localStorage.getItem('hopgio')!=='0'}catch{SY.auto=true}
  mtMine();sayDraw();$('#toast').hidden=true;$('#saydlg').showModal();$('#saydlg').scrollTop=0;
}
// Tóm tắt xong: đang xem đúng cuộc họp đó thì mở luôn hộp duyệt, không thì chỉ nhắc
function mtOffer(id){
  const r=mtOf(id),n=r?mtLeft(r).length:0,a=document.activeElement;if(!n)return;
  if(!document.hidden&&!$('#meetpage').hidden&&MT.view===id&&!document.querySelector('dialog[open]')&&!a?.matches('textarea,input'))return mtAsk(id);
  toast(`"${r.mt.t}" có ${n} việc chờ bạn duyệt`,null,['Duyệt',()=>mtAsk(id)]);
}
const mtWarn=r=>!SY.mt||r.old?'':r.ev&&!r.d?'Chưa rõ ngày hẹn, bạn điền ngày nhé.':r.ev&&!r.s?'Chưa rõ giờ hẹn, bạn điền giờ nhé.':r.full&&!r.s?'Không còn giờ trống trước hạn, việc sẽ nằm ở danh sách chưa có giờ.':'';
function mtTop(){
  const e=$('#saymt');e.hidden=!SY.mt||!SY.rows;if(e.hidden)return e.replaceChildren();const l=mtNames();
  e.innerHTML=`${l.length?`<p id="mwl">Bạn là ai trong cuộc họp này?</p><div class="mwho" role="group" aria-labelledby="mwl">${[['','Lấy việc của mọi người'],...l.map(w=>[w,w])].map(([k,n])=>`<button type="button" class="btn" data-mw="${esc(k)}" aria-pressed="${k?!!SY.me&&mtSame(k,SY.me):!SY.me}">${esc(n)}</button>`).join('')}</div>`:''}<label class="mauto"><input type="checkbox" id="mauto" ${SY.auto?'checked':''}>Tự tìm giờ trống cho việc chưa có giờ</label>`;
}
const mtFrom=r=>`${r.w||r.q?`<small class="syq">${r.w?`<b>${esc(r.w)}</b> `:''}${r.q?`“${esc(r.q)}” ${mclock(r.at)}`:''}</small>`:''}`;
function mtInput(k,r,i){ // người dùng tự sửa ngày giờ thì thôi gợi ý
  if(k==='d'||k==='s'){r.tch=true;r.sg=r.full=false;document.querySelector(`#sayrows li[data-i="${i}"] .sysg`)?.remove()}
  if(k==='on'&&r.on){mtUnfit(r);mtFill();sayDraw();document.querySelector(`#sayrows li[data-i="${i}"] [data-k=on]`)?.focus()}
}
function mtMark(id,pairs){ // [[khoá, id việc, có lặp không]]
  const r=mtOf(id);if(!r)return;for(const [k,tid,rp] of pairs){const x=r.mt.td?.find(x=>mtKey(x)===k&&!mtDone(x));if(!x)continue;if(rp)x.ok=1;else x.id=tid}save('days',r);drawMeet();
}
function mtUnmark(id,pairs){const r=mtOf(id);if(!r)return;for(const [k] of pairs){const x=r.mt.td?.find(x=>mtKey(x)===k);if(x){delete x.id;delete x.ok}}save('days',r);drawMeet()}
const mtWhen=(d,s)=>`${rel(d)}${s?' lúc '+s:''}`;
function mtList(m){
  const n=m.td.filter(x=>!mtDone(x)).length;
  return `<section><h2>Việc cần làm</h2><ul class="mtd">${m.td.map((x,i)=>{const t=mtLive(x),ok=mtDone(x),st=t?t.done?'Đã làm xong':t.date?'Đã vào lịch, '+mtWhen(t.date,t.start!=null?hm(t.start):''):'Đã vào danh sách việc':ok?'Đã thêm':[x.d&&mtWhen(x.d,x.s),x.due&&'hạn '+dm(x.due),dur(x.est)].filter(Boolean).join(' · ');return `<li class="${ok?'ok':''}"><span><b>${esc(t?t.t:x.t)}</b><small>${[x.w,st].filter(Boolean).map(esc).join(' · ')}</small></span>${t?`<button class="lk" data-m="task" data-i="${i}" aria-label="Mở việc ${esc(t.t)}">Mở</button>`:''}</li>`}).join('')}</ul>${n?`<button class="btn pri" data-m="todo">Duyệt ${n} việc rồi đưa vào lịch</button>`:''}</section>`;
}
function initMeetTask(){
  const e=$('#saymt');e.onclick=v=>{const b=v.target.closest('[data-mw]');if(!b)return;const r=rec('cfg');r.cfg={...cfgOf(),me:b.dataset.mw};save('days',r);mtMine();sayDraw();[...e.querySelectorAll('[data-mw]')].find(x=>x.dataset.mw===b.dataset.mw)?.focus()};
  e.onchange=v=>{if(v.target.id!=='mauto')return;SY.auto=v.target.checked;try{localStorage.setItem('hopgio',SY.auto?'1':'0')}catch{}SY.rows.forEach(mtUnfit);mtFill();sayDraw();$('#mauto').focus()};
}
