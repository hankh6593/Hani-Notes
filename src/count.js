/* ---- Đếm ngược ngày quan trọng: sinh nhật, hạn nộp, ngày ký hợp đồng. Chạy trên máy, không AI.
   Mỗi ngày là một bản ghi trong D.days: {id, c, cd:{t:tên, d:ngày, k:loại 'b'|'h'|'k'|'x', y:1 nếu lặp hằng năm}}.
   Trang Hôm nay chỉ hiện ba ngày gần nhất (#dcount), còn lại nằm trong hộp "Ngày quan trọng". Ngày không lặp mà đã qua thì tự rời trang Hôm nay.
   Số tuổi, số năm chỉ hiện khi năm đã chọn nhỏ hơn năm lưu, vì nhiều người chọn ngày của năm nay do không nhớ năm gốc. ---- */
const CDK=[['b','Sinh nhật',1,'Sinh nhật mẹ'],['h','Hạn nộp',0,'Nộp báo cáo quý'],['k','Ký hợp đồng',0,'Ký hợp đồng thuê nhà'],['x','Ngày khác',0,'Kỷ niệm ngày cưới']],CD={id:null,k:'b',yt:false};
const okCd=x=>x.cd==null||typeof x.cd==='object'&&typeof x.cd.t==='string'&&typeof x.cd.d==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.cd.d)&&CDK.some(k=>k[0]===x.cd.k);
function cdNext(m,T=today()){ // ngày sắp tới; 29/2 ở năm không nhuận thì tính là 28/2
  if(!m.y||m.d>=T)return m.d;const [,mo,d]=m.d.split('-').map(Number),at=y=>iso(new Date(y,mo-1,Math.min(d,new Date(y,mo,0).getDate()))),y=+T.slice(0,4);return at(y)>=T?at(y):at(y+1);
}
const cdLeft=(d,T=today())=>Math.round((day(d)-day(T))/864e5);
const cdYear=s=>`${DOW[day(s).getDay()]} ${dm(s)}${s.slice(0,4)!==today().slice(0,4)?'/'+s.slice(0,4):''}`;
function cdInfo(r){
  const m=r.cd,at=cdNext(m),n=cdLeft(at),yr=+m.d.slice(0,4),age=m.y&&yr<new Date(r.c).getFullYear()?+at.slice(0,4)-yr:0;
  return {r,m,at,n,sub:cdYear(at)+(age>0?` · tròn ${age} ${m.k==='b'?'tuổi':'năm'}`:'')};
}
const cdAll=()=>live('days').filter(r=>r.cd).map(cdInfo).sort((a,b)=>a.at.localeCompare(b.at)||a.r.c-b.r.c);
const cdSay=n=>n===0?'hôm nay':n===1?'ngày mai':n>0?`còn ${n} ngày`:`đã qua ${-n} ngày`;
const cdBox=({r,m,n,sub})=>`<button type="button" class="cdi cd-${m.k} ${n===0?'now':''} ${n<0?'past':''}" data-cd="${esc(r.id)}" aria-label="${esc(`${m.t}, ${cdSay(n)}, ${sub}`)}"><i>${n===0?'<em>Hôm nay</em>':n===1?'<em>Ngày mai</em>':`<b>${Math.abs(n)}</b><em>${n<0?'ngày trước':'ngày nữa'}</em>`}</i><span><strong>${esc(m.t)}</strong><small>${sub}</small></span></button>`;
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
  const f=$('#cdf'),d=f.d.value,e=$('#cdsay');if(!d){e.textContent=CD.k==='b'?'Chọn đúng năm sinh thì app tính luôn tuổi.':'';return}
  const x=cdInfo({c:(D.days.get(CD.id)||{}).c||Date.now(),cd:{d,k:CD.k,y:f.y.checked?1:0}}),s=cdSay(x.n);
  e.textContent=x.n<0?'Ngày này đã qua. Bật Lặp lại hằng năm nếu muốn đếm tới lần sau.':`${s[0].toUpperCase()+s.slice(1)}, ${x.sub}`;
}
function cdKind(k){const x=CDK.find(x=>x[0]===k);CD.k=k;document.querySelectorAll('#cdk button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));$('#cdf').t.placeholder=x[3];if(!CD.yt)$('#cdf').y.checked=!!x[2]}
function cdEdit(r){
  const f=$('#cdf'),m=r?.cd;f.reset();CD.id=r?.id||null;CD.yt=!!r;cdKind(m?.k||'b');if(m){f.t.value=m.t;f.d.value=m.d;f.y.checked=!!m.y}
  $('#cdh').textContent=r?'Sửa ngày quan trọng':'Thêm ngày quan trọng';$('#cddel').hidden=!r;cdPreview();$('#cddlg').showModal();if(!r)f.t.focus();
}
function cdSave(){
  const f=$('#cdf'),t=f.t.value.trim(),d=f.d.value;if(!t){toast('Bạn đặt tên cho ngày này nhé.');return f.t.focus()}if(!/^\d{4}-\d\d-\d\d$/.test(d)){toast('Bạn chọn ngày nhé.');return f.d.focus()}
  const o=CD.id&&D.days.get(CD.id),r={...(o||{id:CD.id||uid(),c:Date.now()}),cd:{t,d,k:CD.k,y:f.y.checked?1:0}};delete r.del;save('days',r);$('#cddlg').close();renderDay();if($('#cdall').open)cdList();
  const n=cdInfo(r).n;toast(`Đã lưu "${t.length>40?t.slice(0,40)+'…':t}", ${cdSay(n)}`);
}
function initCount(){
  document.body.insertAdjacentHTML('beforeend',`<dialog id="cdall" aria-labelledby="cdah"><h2 id="cdah">Ngày quan trọng</h2><div id="cdl"></div><div class="acts"><button type="button" class="btn" data-cda="shut">Đóng</button><button type="button" class="btn pri" data-cda="new">${icn('plus')}Thêm ngày</button></div></dialog>
  <dialog id="cddlg" aria-labelledby="cdh"><h2 id="cdh"></h2><form id="cdf" novalidate><div id="cdk" role="group" aria-label="Loại">${CDK.map(([k,n])=>`<button type="button" class="pill" data-k="${k}">${n}</button>`).join('')}</div><label>Tên<input name="t" autocomplete="off" maxlength="120"></label><label>Ngày<input type="date" name="d" min="1900-01-01" max="2200-12-31"></label><label class="row"><input type="checkbox" name="y">Lặp lại hằng năm</label><p id="cdsay" role="status"></p><div class="acts"><button type="button" class="btn del" id="cddel">Xoá</button><button type="button" class="btn" id="cdx">Đóng</button><button class="btn pri">Lưu</button></div></form></dialog>`);
  const f=$('#cdf'),hit=e=>{const b=e.target.closest('[data-cd],[data-cda]');if(!b)return;const a=b.dataset.cda;if(a==='all'){cdList();$('#cdall').showModal();$('#cdall').scrollTop=0}else if(a==='shut')$('#cdall').close();else if(a==='new')cdEdit();else{const r=D.days.get(b.dataset.cd);if(r&&!r.del)cdEdit(r)}};
  $('#dcount').onclick=$('#cdall').onclick=hit;
  $('#cdk').onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k){cdKind(k);cdPreview()}};f.oninput=e=>{if(e.target.name==='y')CD.yt=true;cdPreview()};f.onsubmit=e=>{e.preventDefault();cdSave()};$('#cdx').onclick=()=>$('#cddlg').close();
  $('#cddel').onclick=()=>{const r=D.days.get(CD.id);if(r)sure(cutName(r.cd.t),'',()=>{const x=D.days.get(r.id);x.del=1;save('days',x);$('#cddlg').close();renderDay();if($('#cdall').open)cdList()})};
}
