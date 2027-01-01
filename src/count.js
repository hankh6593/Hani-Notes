/* ---- Đếm ngược ngày quan trọng: sinh nhật, hạn nộp, ngày ký hợp đồng. Chạy trên máy, không AI.
   Mỗi ngày là một bản ghi trong D.days: {id, c, cd:{t:tên, d:ngày, k:loại 'b'|'h'|'k'|'x', y:1 nếu lặp hằng năm}}.
   Ngày giỗ là k:'x' kèm g:1 (để bản app cũ còn mở ở máy khác vẫn đọc được). Ngày âm lịch có thêm l:[ngày, tháng, năm hoặc 0, 1 nếu tháng nhuận]; d khi đó là ngày dương tính được lúc lưu.
   Ngày âm lặp hằng năm luôn tính theo tháng thường, không theo tháng nhuận; tháng không có ngày 30 thì lấy ngày 29.
   Trang Hôm nay chỉ hiện ba ngày gần nhất (#dcount), còn lại nằm trong hộp "Ngày quan trọng". Ngày không lặp mà đã qua thì tự rời trang Hôm nay.
   Số tuổi, số năm chỉ hiện khi năm đã chọn nhỏ hơn năm lưu, vì nhiều người chọn ngày của năm nay do không nhớ năm gốc. ---- */
const CDK=[['b','Sinh nhật',1,'Sinh nhật mẹ'],['g','Ngày giỗ',1,'Giỗ ông nội'],['h','Hạn nộp',0,'Nộp báo cáo quý'],['k','Ký hợp đồng',0,'Ký hợp đồng thuê nhà'],['x','Ngày khác',0,'Kỷ niệm ngày cưới']],CD={id:null,k:'b',yt:false,l:false,lt:false},cdK=m=>m.g?'g':m.k;
const okCd=x=>x.cd==null||typeof x.cd==='object'&&typeof x.cd.t==='string'&&typeof x.cd.d==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.cd.d)&&CDK.some(k=>k[0]===x.cd.k)&&(x.cd.l==null||okL(x.cd.l,Number.isInteger)&&cdOkL(x.cd.l));
function cdOkL([d,m,y]){return d>0&&d<31&&m>0&&m<13&&(!y||y>=1900&&y<=2198)}
function cdLun([d,m,y,r],rep,T=today()){ // ngày dương của một ngày âm: có năm mà không lặp thì đúng ngày đó, còn lại là lần sắp tới
  if(y&&!rep)return amTo(d,m,y,r);for(let v=Math.max(amOf(T).y,y||0);;v++){const s=amTo(d,m,v,rep?0:r);if(s>=T)return s}
}
function cdNext(m,T=today()){ // ngày sắp tới; 29/2 ở năm không nhuận thì tính là 28/2
  if(m.l&&m.y)return cdLun(m.l,1,T);if(!m.y||m.d>=T)return m.d;const [,mo,d]=m.d.split('-').map(Number),at=y=>iso(new Date(y,mo-1,Math.min(d,new Date(y,mo,0).getDate()))),y=+T.slice(0,4);return at(y)>=T?at(y):at(y+1);
}
const cdLeft=(d,T=today())=>Math.round((day(d)-day(T))/864e5);
const cdYear=s=>`${DOW[day(s).getDay()]} ${dm(s)}${s.slice(0,4)!==today().slice(0,4)?'/'+s.slice(0,4):''}`;
function cdInfo(r){
  const m=r.cd,at=cdNext(m),n=cdLeft(at),yr=+m.d.slice(0,4),L=m.l&&amOf(at),age=!m.y?0:L?m.l[2]&&L.y-m.l[2]:yr<new Date(r.c).getFullYear()?+at.slice(0,4)-yr:0;
  return {r,m,at,n,sub:cdYear(at)+(L?` · ${L.d}/${L.m} âm${L.r?" (tháng nhuận)":""}`:'')+(age>0?` · tròn ${age} ${m.k==='b'?'tuổi':'năm'}`:'')};
}
const cdAll=()=>live('days').filter(r=>r.cd).map(cdInfo).sort((a,b)=>a.at.localeCompare(b.at)||a.r.c-b.r.c);
const cdSay=n=>n===0?'hôm nay':n===1?'ngày mai':n>0?`còn ${n} ngày`:`đã qua ${-n} ngày`;
const cdBox=({r,m,n,sub})=>`<button type="button" class="cdi cd-${cdK(m)} ${n===0?'now':''} ${n<0?'past':''}" data-cd="${esc(r.id)}" aria-label="${esc(`${m.t}, ${cdSay(n)}, ${sub}`)}"><i>${n===0?'<em>Hôm nay</em>':n===1?'<em>Ngày mai</em>':`<b>${Math.abs(n)}</b><em>${n<0?'ngày trước':'ngày nữa'}</em>`}</i><span><strong>${esc(m.t)}</strong><small>${sub}</small></span></button>`;
function cdDraw(){ // dải trên trang Hôm nay; gọi từ renderDay
  const e=$('#dcount'),all=cdAll(),l=all.filter(x=>x.n>=0).slice(0,3);e.classList.toggle('none',!l.length);
  const h=l.map(cdBox).join('')+(all.length?`<button type="button" class="cdmore" data-cda="all">Tất cả<small>${all.length} ngày</small></button>`:`<button type="button" class="lk" data-cda="new">${icn('plus')}Thêm ngày quan trọng để đếm ngược</button>`);
  if(e._h!==h)e.innerHTML=e._h=h;if($('#cdall').open)cdList();
}
function cdList(){
  const l=cdAll(),a=l.filter(x=>x.n>=0),z=l.filter(x=>x.n<0).reverse();
  $('#cdl').innerHTML=(a.map(cdBox).join('')||`<p class="empty">${z.length?'Không còn ngày nào sắp tới.':'Chưa có ngày nào. Thêm sinh nhật, hạn nộp hay ngày ký hợp đồng, app sẽ đếm giúp bạn.'}</p>`)+(z.length?`<h3>Đã qua</h3>${z.map(cdBox).join('')}`:'');
}
function cdPreview(){
  const f=$('#cdf'),e=$('#cdsay'),y=f.y.checked,L=CD.l?cdForm():null,ly=L&&(L[2]||amOf(today()).y);
  {const on=!!L&&!y&&amLeap(ly)===L[1];$('#cdr').hidden=!on;$('#cdr b').textContent=on?`Tháng ${L[1]} nhuận`:'';if(!on)f.r.checked=false}
  const m=cdRead();if(!m){e.textContent=CD.l?(f.ld.value&&f.lm.value?'Ngày âm từ 1 tới 30, tháng từ 1 tới 12.':'Gõ ngày và tháng âm. Nhớ năm thì gõ thêm, app tính luôn số năm.'):CD.k==='b'?'Chọn đúng năm sinh thì app tính luôn tuổi.':'';return}
  const x=cdInfo({c:(D.days.get(CD.id)||{}).c||Date.now(),cd:m}),s=cdSay(x.n);
  const no30=m.l?.[0]===30&&(y?' Năm nào tháng này chỉ có 29 ngày thì app tính vào ngày 29.':amOf(m.d).d===29?' Tháng này chỉ có 29 ngày nên app lấy ngày 29.':'')||'';
  e.textContent=x.n<0?'Ngày này đã qua. Bật Lặp lại hằng năm nếu muốn đếm tới lần sau.':`${s[0].toUpperCase()+s.slice(1)}, ${x.sub}.${no30}`;
}
const amSay=o=>`${o.d}/${o.m}${o.r?' nhuận':''}`;
const cdForm=()=>{const f=$('#cdf'),l=[f.ld,f.lm,f.ln].map(i=>/^\d+$/.test(i.value.trim())?+i.value:i.value.trim()?NaN:0);return l.every(Number.isInteger)&&cdOkL(l)?[...l,f.r.checked?1:0]:null};
function cdRead(){ // phần ngày của biểu mẫu; null khi chưa đủ hoặc sai
  const f=$('#cdf'),y=f.y.checked?1:0,k=CD.k==='g'?{k:'x',g:1}:{k:CD.k};if(CD.l){const l=cdForm();return l&&{d:l[2]?amTo(...l):cdLun(l,y),...k,y,l}}
  const d=f.d.value;return /^\d{4}-\d\d-\d\d$/.test(d)&&d>='1900-02-01'&&d<'2199'?{d,...k,y}:null;
}
function cdCal(l,conv){ // đổi giữa dương lịch và âm lịch; conv: đổi luôn ngày đang có
  const f=$('#cdf'),old=conv&&l!==CD.l?cdRead():null;CD.l=l;if(old){if(l){const o=amOf(old.d);f.ld.value=o.d;f.lm.value=o.m;f.ln.value=old.d<today()?o.y:'';cdPreview();f.r.checked=!!o.r&&!f.y.checked}else f.d.value=old.d}
  $('#cdsol').hidden=l;$('#cdlun').hidden=!l;document.querySelectorAll('#cdcal button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.l==='1')===l));
}
function cdKind(k){const x=CDK.find(x=>x[0]===k);CD.k=k;document.querySelectorAll('#cdk button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));$('#cdf').t.placeholder=x[3];if(!CD.yt)$('#cdf').y.checked=!!x[2];if(!CD.lt&&!$('#cdf').d.value&&!$('#cdf').ld.value)cdCal(k==='g')}
function cdEdit(r){
  const f=$('#cdf'),m=r?.cd;f.reset();CD.id=r?.id||null;CD.yt=CD.lt=!!r;cdCal(!!m?.l);cdKind(m?cdK(m):'b');if(m){f.t.value=m.t;f.y.checked=!!m.y;if(m.l){[f.ld.value,f.lm.value]=m.l;f.ln.value=m.l[2]||''}else f.d.value=m.d}
  $('#cdh').textContent=r?'Sửa ngày quan trọng':'Thêm ngày quan trọng';$('#cddel').hidden=!r;cdPreview();if(m?.l?.[3]){f.r.checked=true;cdPreview()}$('#cddlg').showModal();if(!r)f.t.focus();
}
function cdSave(){
  const f=$('#cdf'),t=f.t.value.trim(),m=cdRead();if(!t){toast('Bạn đặt tên cho ngày này nhé.');return f.t.focus()}if(!m){toast(CD.l?'Bạn gõ ngày và tháng âm nhé.':'Bạn chọn ngày nhé.');return (CD.l?f.ld:f.d).focus()}
  const o=CD.id&&D.days.get(CD.id),r={...(o||{id:CD.id||uid(),c:Date.now()}),cd:{t,...m}};delete r.del;save('days',r);$('#cddlg').close();renderDay();if($('#cdall').open)cdList();
  const n=cdInfo(r).n;toast(`Đã lưu "${t.length>40?t.slice(0,40)+'…':t}", ${cdSay(n)}`);
}
function initCount(){
  document.body.insertAdjacentHTML('beforeend',`<dialog id="cdall" aria-labelledby="cdah"><h2 id="cdah">Ngày quan trọng</h2><div id="cdl"></div><div class="acts"><button type="button" class="btn" data-cda="shut">Đóng</button><button type="button" class="btn pri" data-cda="new">${icn('plus')}Thêm ngày</button></div></dialog>
  <dialog id="cddlg" aria-labelledby="cdh"><h2 id="cdh"></h2><form id="cdf" novalidate><div id="cdk" role="group" aria-label="Loại">${CDK.map(([k,n])=>`<button type="button" class="pill" data-k="${k}">${n}</button>`).join('')}</div><label>Tên<input name="t" autocomplete="off" maxlength="120"></label><div id="cdcal" class="seg" role="group" aria-label="Loại lịch"><button type="button" data-l="0">Dương lịch</button><button type="button" data-l="1">Âm lịch</button></div><label id="cdsol">Ngày<input type="date" name="d" min="1900-02-01" max="2198-12-31"></label><div id="cdlun" hidden><label>Ngày âm<input name="ld" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="10"></label><label>Tháng âm<input name="lm" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="3"></label><label>Năm<input name="ln" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Nếu nhớ"></label></div><label class="row" id="cdr" hidden><input type="checkbox" name="r"><b></b></label><label class="row"><input type="checkbox" name="y">Lặp lại hằng năm</label><p id="cdsay" role="status"></p><div class="acts"><button type="button" class="btn del" id="cddel">Xoá</button><button type="button" class="btn" id="cdx">Đóng</button><button class="btn pri">Lưu</button></div></form></dialog>`);
  const f=$('#cdf'),hit=e=>{const b=e.target.closest('[data-cd],[data-cda]');if(!b)return;const a=b.dataset.cda;if(a==='all'){cdList();$('#cdall').showModal();$('#cdall').scrollTop=0}else if(a==='shut')$('#cdall').close();else if(a==='new')cdEdit();else{const r=D.days.get(b.dataset.cd);if(r&&!r.del)cdEdit(r)}};
  $('#dcount').onclick=$('#cdall').onclick=hit;
  $('#cdk').onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k){cdKind(k);cdPreview()}};$('#cdcal').onclick=e=>{const b=e.target.closest('[data-l]');if(b){CD.lt=true;cdCal(b.dataset.l==='1',true);cdPreview()}};f.oninput=e=>{if(e.target.name==='y')CD.yt=true;cdPreview()};f.onsubmit=e=>{e.preventDefault();cdSave()};$('#cdx').onclick=()=>$('#cddlg').close();
  $('#cddel').onclick=()=>{const r=D.days.get(CD.id);if(r)sure(cutName(r.cd.t),'',()=>{const x=D.days.get(r.id);x.del=1;save('days',x);$('#cddlg').close();renderDay();if($('#cdall').open)cdList()})};
}
