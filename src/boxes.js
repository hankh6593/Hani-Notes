/* ---- Khung trên trang Hôm nay: chọn khung nào hiện, khung nào ẩn; khung nhỏ gập còn một dòng ----
   Mỗi khung là phần tử có data-bx trong index.html và một dòng trong BXL. Khung nhỏ là <details class="bx">: gập lại thì BXS cho biết một dòng tóm tắt.
   Ẩn hay hiện: bản ghi {id:'khung', off:[mã]} trong D.days, dùng chung mọi máy, chỉ nhớ khung bị ẩn nên khung mới tự hiện. Gập hay mở: localStorage `khung`, riêng từng máy.
   Việc cần làm luôn hiện. Khung màu vàng (nên hỏi lại, việc chưa xong cuối ngày) là lời nhắc nên không nằm trong danh sách này. Ẩn khung không đụng tới dữ liệu. */
const BXL=[['Phần chính',[['top','Việc chính','star'],['line','Lịch trình hôm nay','cal'],['tasks','Việc cần làm','check']]],
 ['Đầu trang',[['num','Tiến độ hôm nay','past'],['three','Mình có 3 phút','bolt'],['inbox','Hộp chờ','note']]],
 ['Khung nhỏ, chạm để mở',[['wait','Đang chờ','turn'],['up','Sắp tới','cal'],['count','Ngày quan trọng','star'],['read','Đọc 1 phút','book'],['book','Sách đang đọc','flag'],['en','Năng lượng','day'],['time','Thời gian','past'],['week','Tuần này','cup'],['sum','Tổng kết ngày','note']]]];
const bxOff=()=>{const o=rec('khung').off,s=new Set(Array.isArray(o)?o:[]);if(RD.nobite)s.add('read');s.delete('tasks');return s}; // nobite: cách ẩn cũ của Đọc 1 phút, riêng từng máy
const bxOn=k=>!bxOff().has(k);
function bxSet(k,on){
  const r=rec('khung'),s=new Set(Array.isArray(r.off)?r.off:[]);if(on)s.delete(k);else s.add(k);if(k==='read'&&RD.nobite){RD.nobite=false;saveRD()}
  r.off=[...s];save('days',r);renderDay();
}
/* ---- Gập và mở ---- */
let BXF=null;
function bxFold(k,open){
  if(!BXF){try{BXF=JSON.parse(localStorage.getItem('khung'))}catch{}if(!BXF||typeof BXF!=='object')BXF=innerWidth>760?{up:1,read:1}:{}}
  if(open!==undefined){BXF[k]=open?1:0;try{localStorage.setItem('khung',JSON.stringify(BXF))}catch{}const e=document.querySelector(`details[data-bx=${k}]`);if(e)e.open=!!open}return !!BXF[k];
}
const BXS={
  wait:()=>`${$('#dwait').querySelectorAll('li').length} việc`,
  up:()=>{const t=evNext()[0],d=t&&rel(t.date);return t?`${t.date===today()?'':d[0].toUpperCase()+d.slice(1)+' '}${t.start!=null?hm(t.start)+' ':''}${esc(t.t)}`:'Chưa có gì'},
  count:()=>{const x=cdAll().find(x=>x.n>=0);return !x?'Chưa có ngày nào':x.n<2?`<b>${x.n?'Mai':'Hôm nay'}: ${esc(x.m.t)}</b>`:`${x.n} ngày nữa: ${esc(x.m.t)}`},
  read:()=>{const d=D.docs.get(BT.id);return !d?'':btOf(d.id)?.dn===today()?'Hôm nay đọc rồi':esc(d.t)},
  book:()=>{const l=[...document.querySelectorAll('#dbook li')];return l.length>1?`${l.length} cuốn`:esc(l[0]?.querySelector('.glr em')?.textContent||'')},
  en:()=>ENS.find(x=>x[0]===rec(today()).en)?.[1]||'Chưa chọn',
  time:()=>{const T=today(),C=cfgOf();return `Còn trống ${dur(Math.max(0,C.we-C.ws-live('tasks').filter(t=>t.date===T).reduce((a,t)=>a+t.est,0)))}`},
  week:()=>`Xong ${weekStat(monday(today())).done.length} việc`,
  sum:()=>rec(today()).note?'Đã ghi':'Chưa ghi gì'};
function bxDraw(){ // gọi cuối renderDay, khi các khung đã vẽ xong
  const off=bxOff(),seen=e=>!e.hidden&&!e.classList.contains('bxoff');if(o3On())off.delete('top'); // đang chỉ để ba việc thì phải thấy ba việc đó
  document.querySelectorAll('#daypage [data-bx]').forEach(e=>{const k=e.dataset.bx;e.classList.toggle('bxoff',off.has(k));
    if(e.tagName==='DETAILS'){e.hidden=e.querySelector('section').hidden;if(seen(e)){const s=e.querySelector('summary small'),h=BXS[k]();if(s._h!==h)s.innerHTML=s._h=h}}});
  const c=$('#dcols'),[a,,z]=c.children;c.classList.toggle('noline',![...a.children].some(seen));c.classList.toggle('noside',![...z.children].some(seen));
}
/* ---- Bảng chọn khung ---- */
function bxRows(){
  const off=bxOff();$('#bxrows').innerHTML=BXL.map(([g,l])=>`<h3>${g}</h3><div>${l.map(([k,n,i])=>`<label${k==='tasks'?' class="lock"':''}><input type="checkbox" data-bk="${k}"${off.has(k)?'':' checked'}${k==='tasks'?' disabled':''}>${icn(i)}<span>${n}</span></label>`).join('')}</div>`).join('');$('#bxall').hidden=!off.size;
}
function bxOpen(k){ // k: khoanh sẵn một khung, dùng khi Hướng dẫn chỉ tới khung đang ẩn
  bxRows();const d=$('#bxdlg');if(!d.open)d.showModal();d.scrollTop=0;const e=k&&d.querySelector(`[data-bk=${k}]`)?.closest('label');if(e){e.scrollIntoView({block:'center'});e.classList.add('gdhit')}
}
function bxReach(sel){ // Hướng dẫn cần chỉ một nút nằm trong khung: mở khung nếu đang gập; trả về mã khung nếu đang ẩn
  const b=document.querySelector('#daypage :is('+sel+')')?.closest('[data-bx]'),k=b?.dataset.bx;if(!k)return '';if(!bxOn(k))return k;if(b.tagName==='DETAILS'&&!b.open)bxFold(k,true);return '';
}
function initBoxes(){
  document.querySelectorAll('#daypage details.bx').forEach(e=>{const k=e.dataset.bx,n=BXL[2][1].find(x=>x[0]===k);
    e.insertAdjacentHTML('afterbegin',`<summary>${icn(n[2])}<h2>${n[1]}</h2><small></small>${icn('right')}</summary>`);e.open=bxFold(k);
    e.firstElementChild.onclick=v=>{v.preventDefault();bxFold(k,!e.open)}});
  document.body.insertAdjacentHTML('beforeend','<dialog id="bxdlg" aria-labelledby="bxh"><h2 id="bxh">Khung trên trang Hôm nay</h2><p class="hint">Bỏ chọn khung bạn không dùng. Mọi thứ trong đó vẫn còn nguyên, chọn lại là hiện ra. Khung nào đang trống thì tự ẩn.</p><div id="bxrows"></div><div class="acts"><button type="button" class="btn" id="bxall">Hiện hết</button><button type="button" class="btn pri" id="bxok">Xong</button></div></dialog>');
  $('#dbx').onclick=$('#dbx2').onclick=()=>bxOpen();$('#bxok').onclick=()=>$('#bxdlg').close();
  $('#bxrows').onchange=e=>{const k=e.target.dataset.bk;if(k){bxSet(k,e.target.checked);$('#bxall').hidden=!bxOff().size}};
  $('#bxall').onclick=()=>{if(RD.nobite){RD.nobite=false;saveRD()}const r=rec('khung');r.off=[];save('days',r);renderDay();bxRows();$('#bxok').focus()};
}
