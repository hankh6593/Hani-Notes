/* ---- Chỉ để ba việc hôm nay: bấm một nút ở khung Việc cần làm, chọn tối đa ba việc, phần còn lại cất vào Kho việc ----
   Chỉ là cách hiện, không đụng tới việc nào: bản ghi của ngày trong D.days có o3:1, ba việc chọn nằm ở `top` (chính là Việc chính). Sang ngày mới thì bản ghi khác nên mọi việc tự hiện lại.
   Kho nằm gập ngay trong khung Việc cần làm, cố ý KHÔNG hiện số đếm. Việc tới hạn hôm nay, ngày mai hoặc đã quá hạn không bị cất (o3Soon); việc có giờ hẹn vẫn ở Lịch trình, khung đó đang ẩn thì cũng hiện ở đây.
   Phần mới nào ở trang Hôm nay có liệt kê hay đếm việc thì bỏ qua việc có o3Hid(t). Chạy trên máy, không AI. */
const O3N=3,O3={ids:new Set,all:false,more:false};
const o3On=()=>!!rec(today()).o3,o3Pool=()=>{const T=today();return openT().filter(t=>!t.date||t.date<=T)};
const o3Due=t=>!!t.due&&t.due<=addD(today(),1),o3Timed=t=>t.date===today()&&t.start!=null;
const o3Hid=t=>o3On()&&!(rec(today()).top||[]).includes(t.id)&&!o3Due(t)&&!o3Timed(t);
function o3Soon(){ // việc không được chọn nhưng phải cho thấy: hạn hôm nay, hạn mai, rồi tới quá hạn (mới nhất trước)
  const T=today(),top=rec(T).top||[],k=t=>t.due===T?0:t.due>T?1:2,due=o3Pool().filter(t=>o3Due(t)&&!top.includes(t.id)).sort((a,b)=>k(a)-k(b)||b.due.localeCompare(a.due)||score(b)-score(a));
  const at=bxOff().has('line')?live('tasks').filter(t=>t.date===T&&!t.done&&!wtOn(t)&&!top.includes(t.id)&&!due.includes(t)&&(t.ev?t.start==null||t.start+t.est>nowMin():t.start!=null)).sort((a,b)=>(a.start??-1)-(b.start??-1)):[];
  return {at,due};
}
function o3List({old,op,un,dn},body){ // phần dưới ô thêm việc khi đang chỉ để ba việc
  const {at,due}=o3Soon(),T=today(),l=O3.more?due:due.slice(0,3),li=t=>`<li class="${high(t)?'urgent':''}" data-id="${esc(t.id)}">${t.ev?'':check(t)}<button data-a="edit"><strong>${esc(t.t)}</strong><small>${[o3Timed(t)?hm(t.start):t.ev&&'Cả ngày',t.due&&!t.ev&&o3Due(t)&&(t.due<T?`<b class="late">Quá hạn từ ${rel(t.due)}</b>`:`<b>Hạn ${rel(t.due)}</b>`)].filter(Boolean).join(' · ')}</small>${ktLine(t)}</button>${ktBtn(t)}</li>`;
  const top=rec(T).top||[],f=x=>x.filter(t=>!top.includes(t.id)&&!due.includes(t)),r={old:f(old),op:f(op),un:f(un),dn:f(dn)};
  return (at.length?`<h3>Có hẹn hôm nay</h3><ul class="o3s">${at.map(li).join('')}</ul>`:'')+(due.length?`<h3>Sắp tới hạn nên vẫn để đây</h3><ul class="o3s">${l.map(li).join('')}</ul>${l.length<due.length?'<button class="lk" data-a="o3more">Xem thêm việc gần hạn</button>':''}`:'')+
   `<details class="o3k" ${cal.showKho?'open':''}><summary>${sv('book')}<span>Kho việc<small>Việc đã cất vẫn còn nguyên, chạm để mở</small></span></summary>${r.old.length+r.op.length+r.un.length+r.dn.length?body(r):'<p class="empty">Kho đang trống.</p>'}</details>`;
}
/* Nút ở đầu khung Việc cần làm: ít việc thì không cần nên tự ẩn */
function o3Btn(){const b=$('#do3'),on=o3On();b.hidden=!on&&o3Pool().length<=O3N;b.dataset.a=on?'o3off':'o3';b.textContent=on?'Hiện lại hết':'Chỉ để ba việc'}
const o3Fin=l=>o3On()&&l.length&&l.every(t=>t.done)?'<div class="o3f"><p><b>Xong hết việc đã chọn rồi!</b> Nghỉ được rồi, còn sức thì lấy thêm.</p><button class="btn" data-a="o3">Chọn thêm việc</button></div>':'';
/* ---- Bảng chọn ba việc ---- */
function o3Open(){
  const T=today(),on=o3On(),p=o3Pool(),mine=(rec(T).top||[]).filter(id=>p.some(t=>t.id===id));if(!p.length)return toast('Không còn việc nào để chọn.');
  O3.ids=new Set(mine.length||on?mine.slice(0,O3N):topOf().l.map(t=>t.id));O3.all=false;
  O3.l=p.sort((a,b)=>O3.ids.has(b.id)-O3.ids.has(a.id)||score(b)-score(a)).map(t=>t.id); // giữ nguyên thứ tự lúc đang chọn
  o3Draw();$('#o3dlg').showModal();$('#o3dlg').scrollTop=0;
}
function o3Draw(){
  const full=O3.ids.size>=O3N,l=O3.l.map(id=>D.tasks.get(id)).filter(t=>t&&!t.del&&!t.done),v=O3.all?l:l.slice(0,8);
  $('#o3l').innerHTML=v.map(t=>{const on=O3.ids.has(t.id);return `<li><label class="${!on&&full?'off':''}"><input type="checkbox" data-o3="${esc(t.id)}" ${on?'checked':''}><span><b>${esc(t.t)}</b><small>${[o3Timed(t)&&hm(t.start),t.due&&(t.due<today()?`quá hạn từ ${rel(t.due)}`:`hạn ${rel(t.due)}`),dur(t.est)].filter(Boolean).join(' · ')}</small></span></label></li>`}).join('');
  $('#o3a').hidden=v.length===l.length;$('#o3ok').disabled=!O3.ids.size;$('#o3m').textContent=full?'Đủ ba việc rồi. Muốn đổi thì bỏ chọn một việc.':'Chọn một, hai hoặc ba việc.';
}
function o3Set(f,msg){ // đổi bản ghi của hôm nay, có hoàn tác
  const T=today(),r=rec(T),old=[r.top,r.o3];f(r);save('days',r);renderDay();
  toast(msg,()=>{const r=rec(T);[r.top,r.o3]=old;save('days',r);renderDay()});
}
function o3Save(){
  $('#o3dlg').close();const was=o3On();cal.showKho=false;O3.more=false;
  o3Set(r=>{r.top=[...(r.top||[]).filter(id=>{const t=D.tasks.get(id);return t&&!t.del&&t.done}),...O3.l.filter(id=>{const t=D.tasks.get(id);return O3.ids.has(id)&&t&&!t.del&&!t.done})];r.o3=1},was?'Đã đổi việc chính hôm nay.':'Phần còn lại đã nằm trong Kho việc.');
  $('#dtop').scrollIntoView({block:'nearest'});
}
const o3Off=()=>o3Set(r=>{r.o3=0},'Mọi việc đã hiện lại.');
function initOnly(){
  document.body.insertAdjacentHTML('beforeend',`<dialog id="o3dlg" aria-labelledby="o3h"><h2 id="o3h">Hôm nay làm ba việc nào?</h2><p class="hint">Phần còn lại cất vào Kho việc, mai tự hiện lại. Việc có giờ hẹn và việc sắp tới hạn vẫn để bạn thấy.</p><ul id="o3l"></ul><button type="button" class="lk" id="o3a">Xem thêm việc khác</button><div class="acts"><p id="o3m" role="status"></p><button type="button" class="btn pri" id="o3ok">Cất phần còn lại</button></div></dialog>`);
  $('#o3l').onchange=e=>{const id=e.target.dataset.o3;if(!id)return;if(!e.target.checked)O3.ids.delete(id);else if(O3.ids.size<O3N)O3.ids.add(id);o3Draw();document.querySelector(`[data-o3="${CSS.escape(id)}"]`)?.focus()};
  $('#o3a').onclick=()=>{O3.all=true;o3Draw()};$('#o3ok').onclick=o3Save;
}
