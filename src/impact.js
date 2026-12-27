/* ---- Thành tích: những việc có tác động lớn, để dành cho kỳ performance review ----
   Mỗi thành tích là một bản ghi trong D.days: {id:'i…', imp:{t,date,k,lv,sit,act,res,num,fb,link,plan,task}}. 'impbo'.keep giữ các việc đã bỏ qua khỏi phần gợi ý. */
const IKS=[['r','Khách hàng, doanh thu'],['c','Tiết kiệm chi phí, thời gian'],['q','Chất lượng, giảm rủi ro'],['p','Cải tiến quy trình'],['t','Hỗ trợ đội nhóm'],['g','Học hỏi, phát triển']];
const ILS=[['3','Lớn'],['2','Vừa'],['1','Nhỏ']];
const IFS=[['sit','Vấn đề'],['act','Mình đã làm'],['res','Kết quả'],['num','Số liệu'],['fb','Ghi nhận'],['link','Bằng chứng'],['plan','Dự án']];
const ikName=k=>IKS.find(x=>x[0]===k)?.[1]||'Khác',ilName=v=>ILS.find(x=>x[0]===String(v))?.[1]||'Vừa';
const imps=()=>live('days').filter(r=>r.imp),impOf=id=>imps().find(r=>r.imp.task===id);
const IM={y:0,k:'',q:'',ed:null};
const impWorthy=t=>!t.ev&&areaOf(t)==='w'&&(high(t)?2:0)+(t.est>=60?1:0)+(t.plan?1:0)+(focOf(t.id)>=60?1:0)>=2;
function impIdeas(y){
  const has=new Set(imps().map(r=>r.imp.task)),no=new Set(rec('impbo').keep||[]);
  return live('tasks').filter(t=>t.done&&t.doneAt&&iso(new Date(t.doneAt)).startsWith(y)&&!has.has(t.id)&&!no.has(t.id)&&impWorthy(t)).sort((a,b)=>b.doneAt-a.doneAt);
}
const impSort=(a,b)=>b.imp.date.localeCompare(a.imp.date)||b.imp.lv-a.imp.lv;
function renderImp(){
  if($('#imppage').hidden)return;const y=String(IM.y||=+today().slice(0,4)),all=imps().filter(r=>r.imp.date.startsWith(y)).sort(impSort),q=foldS(IM.q.trim());
  const l=all.filter(r=>(!IM.k||r.imp.k===IM.k)&&(!q||foldS([r.imp.t,...IFS.map(([k])=>r.imp[k]||'')].join(' ')).includes(q))),ideas=impIdeas(y);
  $('#impy').textContent=y;$('#impnext').disabled=+y>=+today().slice(0,4);
  $('#impk').innerHTML=all.length?`<button class="pill ${IM.k?'':'on'}" data-ik="" aria-pressed="${!IM.k}">Tất cả ${all.length}</button>`+IKS.map(([k,n])=>[k,n,all.filter(r=>r.imp.k===k).length]).filter(x=>x[2]).map(([k,n,c])=>`<button class="pill ${IM.k===k?'on':''}" data-ik="${k}" aria-pressed="${IM.k===k}">${n} ${c}</button>`).join(''):'';
  $('#impq').hidden=all.length<6&&!IM.q;$('#impout').disabled=!imps().length;
  $('#impidea').innerHTML=ideas.length?`<h2>Việc đã xong, có đáng ghi không?</h2><ul>${ideas.slice(0,4).map(t=>`<li data-id="${esc(t.id)}"><div><b>${esc(t.t)}</b><small>Xong ${rel(iso(new Date(t.doneAt)))}${high(t)?' · ưu tiên cao':''}${focOf(t.id)?` · tập trung ${dur(focOf(t.id))}`:''}</small></div><button class="btn" data-i="skip">Bỏ qua</button><button class="btn pri" data-i="take">Ghi lại</button></li>`).join('')}</ul>${ideas.length>4?`<p class="hint">Còn ${ideas.length-4} việc nữa.</p>`:''}`:'';
  const by={};for(const r of l){const g=Math.ceil(+r.imp.date.slice(5,7)/3);(by[g]||=[]).push(r)}
  $('#implist').innerHTML=l.length?Object.keys(by).sort((a,b)=>b-a).map(g=>`<h2>Quý ${g}</h2><ul>${by[g].map(r=>{const m=r.imp;return `<li><button data-ie="${esc(r.id)}"><span class="ilv l${esc(m.lv)}">Tác động ${ilName(m.lv).toLowerCase()}</span><b>${esc(m.t)}</b>${m.num?`<strong>${esc(m.num)}</strong>`:''}${m.res?`<span>${esc(m.res)}</span>`:''}<small>${dm(m.date)} · ${ikName(m.k)}${m.plan?` · ${esc(m.plan)}`:''}${m.res||m.num?'':' · <i>chưa ghi kết quả</i>'}</small></button></li>`}).join('')}</ul>`).join(''):`<p class="empty">${all.length?'Không có thành tích nào khớp.':`Chưa có thành tích nào trong năm ${y}. Bấm Thêm thành tích, hoặc bấm hình chiếc cúp cạnh một việc đã xong ở trang Hôm nay.`}</p>`;
}
function editImp(r,t,q){ // r: thành tích đã có; t: việc làm nguồn; q: mục ghi nhanh
  const f=$('#iform'),m=r?.imp||{t:t?.t||(q?capLine(q.cap):''),date:t?.doneAt?iso(new Date(t.doneAt)):today(),k:'',lv:t&&high(t)?3:2,act:t?[t.note,...(t.subs||[]).filter(s=>s.d).map(s=>'- '+s.t)].filter(Boolean).join('\n'):q&&q.cap.x.trim()!==capLine(q.cap)?q.cap.x.trim():'',plan:t?.plan&&D.plans.get(t.plan)?.n||'',task:t?.id};
  f.reset();IM.ed={r,task:m.task,q};for(const k of ['t','date','k','lv',...IFS.map(x=>x[0])])f[k].value=m[k]??'';if(!f.k.value)f.k.value='r';
  $('#ih').textContent=r?'Sửa thành tích':'Ghi thành tích';$('#idel').hidden=!r;$('#idlg').showModal();(r?f.res:m.t?f.sit:f.t).focus();
}
const impFrom=t=>editImp(impOf(t.id),t);
/* ---- Xuất cho kỳ review ---- */
const impRange=()=>{const f=$('#xform'),a=f.a.value||'0000',z=f.z.value||'9999';return imps().filter(r=>r.imp.date>=a&&r.imp.date<=z).sort(impSort)};
function impText(l){
  return IKS.concat([['','Khác']]).map(([k,n])=>[n,l.filter(r=>k?r.imp.k===k:!IKS.some(x=>x[0]===r.imp.k)).sort((a,b)=>b.imp.lv-a.imp.lv||a.imp.date.localeCompare(b.imp.date))]).filter(x=>x[1].length).map(([n,g])=>`## ${n}\n\n${g.map(({imp:m})=>`### ${m.t}\nNgày: ${m.date}\nMức tác động: ${ilName(m.lv)}\n${IFS.filter(([k])=>m[k]).map(([k,x])=>`${x}: ${m[k]}`).join('\n')}`.trim()).join('\n\n')}`).join('\n\n');
}
function impPrompt(l){return `Bạn giúp mình viết phần tự đánh giá cho kỳ performance review từ các thành tích dưới đây.\n\nYêu cầu:\n- Mở đầu bằng 3 đến 5 điểm nổi bật nhất, ưu tiên tác động lớn và có số liệu.\n- Sau đó viết theo từng nhóm, mỗi thành tích 2 đến 3 câu: vấn đề, mình đã làm gì, kết quả.\n- Chỉ dùng thông tin có trong danh sách, không thêm số liệu. Chỗ nào thiếu kết quả hoặc số liệu thì liệt kê riêng ở cuối để mình bổ sung.\n- Viết bằng tiếng Việt, giọng chuyên nghiệp, tự tin nhưng không nói quá.\n\nDANH SÁCH THÀNH TÍCH\n\n${impText(l)}`}
function impCSV(l){ // chữ bắt đầu bằng = + - @ thì thêm dấu cách, kẻo Excel hiểu là công thức
  const c=v=>{v=String(v??'');return `"${(/^[=+\-@]/.test(v)?' ':'')+v.replace(/"/g,'""')}"`};
  return '\ufeff'+[['Ngày','Thành tích','Nhóm','Mức tác động',...IFS.map(x=>x[1])],...l.map(({imp:m})=>[m.date,m.t,ikName(m.k),ilName(m.lv),...IFS.map(([k])=>m[k])])].map(r=>r.map(c).join(',')).join('\r\n');
}
function initImp(){
  const f=$('#iform'),x=$('#xform');f.k.innerHTML=IKS.map(([k,n])=>`<option value="${k}">${n}</option>`).join('');f.lv.innerHTML=ILS.map(([k,n])=>`<option value="${k}">${n}</option>`).join('');
  $('#impadd').onclick=()=>editImp();$('#impprev').onclick=()=>{IM.y--;IM.k='';renderImp()};$('#impnext').onclick=()=>{IM.y++;IM.k='';renderImp()};$('#impq').oninput=e=>{IM.q=e.target.value;renderImp()};
  $('#imppage').addEventListener('click',e=>{
    const q=s=>e.target.closest(s);let b;if(b=q('[data-ik]')){IM.k=b.dataset.ik;return renderImp()}if(b=q('[data-ie]'))return editImp(D.days.get(b.dataset.ie));
    if(b=q('[data-i]')){const t=D.tasks.get(q('[data-id]').dataset.id);if(b.dataset.i==='take')return impFrom(t);const put=k=>{const r=rec('impbo');r.keep=k(r.keep||[]);save('days',r);renderImp()};put(l=>[...l,t.id]);toast(`Đã bỏ qua "${t.t}"`,()=>put(l=>l.filter(i=>i!==t.id)))}
  });
  f.onsubmit=e=>{e.preventDefault();const t=f.t.value.trim();if(!t)return f.t.focus();const {r,task}=IM.ed,imp={...r?.imp,t,date:f.date.value||today(),k:f.k.value,lv:+f.lv.value};if(task)imp.task=task;for(const [k] of IFS)imp[k]=f[k].value.trim();
    save('days',{...(r||{id:'i'+uid(),c:Date.now()}),imp});$('#idlg').close();if(IM.ed.q)capDel(IM.ed.q,1);renderImp();renderDay();toast(r?'Đã lưu thành tích.':imp.res||imp.num?'Đã ghi vào Thành tích.':'Đã ghi. Khi có kết quả hoặc số liệu, bạn mở lại để bổ sung nhé.')};
  $('#ix').onclick=()=>$('#idlg').close();
  $('#idel').onclick=()=>{const r=IM.ed.r,put=d=>{const n={...(D.days.get(r.id)||r)};if(d)n.del=1;else delete n.del;save('days',n);renderImp();renderDay()};$('#idlg').close();put(1);toast(`Đã xoá "${r.imp.t}"`,()=>put(0))};
  const cnt=()=>{const n=impRange().length;$('#xn').textContent=n?`${n} thành tích trong khoảng này.`:'Không có thành tích nào trong khoảng này.';document.querySelectorAll('#xdlg [data-x]').forEach(b=>b.disabled=!n);$('#xt').hidden=true};
  $('#impout').onclick=()=>{x.a.value=`${IM.y}-01-01`;x.z.value=`${IM.y}-12-31`;cnt();$('#xdlg').showModal()};x.oninput=cnt;x.onsubmit=e=>e.preventDefault();$('#xx').onclick=()=>$('#xdlg').close();
  const down=(s,type,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)};
  $('#xdlg').addEventListener('click',e=>{const k=e.target.closest('[data-x]')?.dataset.x;if(!k)return;const l=impRange(),n=`thanh-tich-${x.a.value||'dau'}-${x.z.value||'nay'}`;
    if(k==='csv')return down(impCSV(l),'text/csv',n+'.csv');if(k==='md')return down(impText(l),'text/markdown',n+'.md');
    const s=k==='ai'?impPrompt(l):impText(l),no=()=>{const b=$('#xt');b.value=s;b.hidden=false;b.focus();b.select();$('#xn').textContent='Trình duyệt không cho chép tự động. Bạn chép đoạn dưới đây nhé.'};
    if(navigator.clipboard?.writeText)navigator.clipboard.writeText(s).then(()=>$('#xn').textContent=k==='ai'?'Đã chép. Mở Claude, dán vào rồi gửi.':`Đã chép ${l.length} thành tích.`,no);else no()});
}
