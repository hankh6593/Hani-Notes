/* ---- Hai cách đọc sách, và ghi chú ngắn ----
   d.plain=1: chỉ đọc, không mở trang ghi chú bên cạnh. Ghi chú ngắn nằm ngay trong marks của sách: n là lời ghi;
   gắn vào đoạn chữ (có q) hoặc cả trang (pg:1, c:-1). Khác với ghi chú có mẫu giấy nằm ở D.notes. */
const SN={m:null,d:null,k:null};
function setPlain(d,on){
  N.board?.unsel();if(on){d.plain=1;N.note=null}else{const n=d.note&&noteRd(d.note);if(!n&&d.note&&isLocked(d.note)&&!raw('notes',d.note).del)return void khAsk(d.note).then(ok=>ok&&RD.open===d&&setPlain(d,on));if(!n||n.del)return noteFor(d);delete d.plain;N.note=n;N.page=Math.max(0,n.pages.length-1)}
  N.at=null;save('docs',d);renderSide();renderPage();layoutSplit();toolbar();if(!on){nameBook(true);const q=RD.wait;RD.wait=null;q?.()}
}
const mOrder=(a,b)=>a.i-b.i||(a.at||0)-(b.at||0);
function openShort(m){ // m: đoạn đã tô có sẵn; bỏ trống thì gắn vào đoạn đang chọn, không chọn gì thì gắn vào cả trang
  const d=RD.open,k=RD.pick;if(!d||d.type==='clip')return;flushShort();SN.d=d;SN.m=m||k?.g&&markAt(k.m,k.a,k.z)||null;SN.k=!SN.m&&k?.g?{q:pickText(),at:k.a}:null;SN.i=SN.m?SN.m.i:RD.i;if(!SN.m&&!SN.k)SN.m=marks().find(x=>x.pg&&x.i===RD.i)||null;
  const q=SN.m?.q||SN.k?.q;$('#rnq').textContent=q?`"${q.slice(0,240)}"`:`Ghi chú cho ${RD.ep?'phần':'trang'} ${SN.i}`;$('#rnt').value=SN.m?.n||'';$('#rndel').hidden=$('#rncopy').hidden=!SN.m?.n;$('#rbar').hidden=true;$('#rnote').hidden=false;$('#rnt').focus();
}
function flushShort(){ // gõ tới đâu lưu khi đóng, nên bấm ra ngoài cũng không mất chữ
  if($('#rnote').hidden)return;$('#rnote').hidden=true;const t=$('#rnt').value.trim().slice(0,5000),d=D.docs.get(SN.d.id),now=Date.now();let m=SN.m&&(d?.marks||[]).find(x=>x.id===SN.m.id);if(!d||d.del||(m?.n||'')===t)return;
  if(!m){m={id:uid(),i:SN.i,...(SN.k?{q:SN.k.q,at:SN.k.at,c:RD.hl}:{pg:1,c:-1})};d.marks=[...(d.marks||[]),m]}
  if(t){m.n=t;delete m.del}else{delete m.n;if(m.pg)m.del=1}m.u=Math.max(now,(m.u||0)+1);save('docs',d);if(RD.open===d){paintMarks();if(!$('#rpanel').hidden)panel()}toast(t?'Đã lưu ghi chú ngắn.':'Đã xoá ghi chú ngắn.');
}
/* ---- Chép ---- */
const markSrc=(d,m)=>`(${d.t}, ${d.type==='epub'?'phần':'tr.'} ${m.i})`;
const markText=(d,m)=>[m.q?`"${m.q}"`:m.c==null?`Đánh dấu ${d.type==='epub'?'phần':'trang'} ${m.i}${RD.toc.find(x=>x.ch===m.i-1)?.t?': '+RD.toc.find(x=>x.ch===m.i-1).t:''}`:'',m.n?(m.q?'Ghi chú: ':'')+m.n:''].filter(Boolean).join('\n')+' '+markSrc(d,m);
const copyText=(t,ok='Đã chép.')=>navigator.clipboard.writeText(t).then(()=>toast(ok),()=>{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();let y=false;try{y=document.execCommand('copy')}catch{}a.remove();toast(y?ok:'Trình duyệt không cho chép.')});
const copyMarks=(d,l)=>copyText(`${d.t}\n\n${l.map(m=>'• '+markText(d,m)).join('\n\n')}`,`Đã chép ${l.length} mục. Bạn dán vào đâu cũng được.`);
const marksToNote=l=>{const d=RD.open;$('#rpanel').hidden=true;sendQuote(l.map(m=>'• '+markText(d,m)).join('\n'),false)};
function markMenu(at,m){
  const d=RD.open;menu(at,[['Chép',()=>copyText(markText(d,m))],['Chép sang trang ghi chú',()=>marksToNote([m])],...(m.q||m.pg?[[m.n?'Sửa ghi chú ngắn':'Thêm ghi chú ngắn',()=>openShort(m)]]:[]),
    ['Xoá',()=>{const flip=v=>{if(v)m.del=1;else delete m.del;m.u=Math.max(Date.now(),(m.u||0)+1);save('docs',d);if(RD.open===d){paintMarks();if(!$('#rpanel').hidden)panel()}};sure(m.c==null?'đánh dấu trang này':m.pg?'ghi chú ngắn này':'phần tô này',m.n&&!m.pg?'Ghi chú ngắn của đoạn này cũng mất theo.':'',()=>{flip(1);toast(m.n?'Đã xoá cả đoạn tô và ghi chú ngắn.':'Đã xoá.',()=>flip(0))})},'bad']]);
}
const markRow=m=>`<div class="tr mr"><button data-mk="${esc(m.id)}">${m.c==null?icn('bm'):m.pg?icn('note'):`<i style="background:${HLC[m.c]||HLC[0]}"></i>`}<span>${m.n?`<b>${esc(m.n)}</b>${m.q?`<em>${esc(m.q.slice(0,200))}</em>`:''}`:esc(m.q||'Trang đánh dấu')}</span><small>${m.i}</small></button><button class="ib" data-mm="${esc(m.id)}" title="Chép, sửa, xoá" aria-label="Chép, sửa hoặc xoá">${icn('more')}</button></div>`;
const marksShown=(k=RD.ptab)=>marks().filter(m=>k==='nt'?m.n:!m.pg&&(!RD.mf||RD.mf==='all'||(RD.mf==='bm')===(m.c==null))).sort(mOrder);
function marksHtml(k){
  const all=marksShown(k);
  const tool=all.length?`<div class="ra mtool"><button class="pill" data-mall="copy">Chép tất cả (${all.length})</button><button class="pill" data-mall="note">Chép hết sang trang ghi chú</button></div>`:'';
  if(k==='nt')return `<button class="btn" data-mpg>${icn('plus')}Ghi chú cho ${RD.ep?'phần':'trang'} ${RD.i}</button>${tool}${all.map(markRow).join('')||'<p class="empty">Chưa có ghi chú ngắn nào. Chọn một đoạn chữ rồi bấm "Ghi chú ngắn", hoặc ghi cho cả trang bằng nút phía trên.</p>'}`;
  return `<div class="ra mtool">${[['all','Tất cả'],['hl','Đoạn đã tô'],['bm','Trang đánh dấu']].map(([v,t])=>`<button class="pill${(RD.mf||'all')===v?' on':''}" data-mf="${v}" aria-pressed="${(RD.mf||'all')===v}">${t}</button>`).join('')}</div>${tool}${all.map(markRow).join('')||'<p class="empty">Phần bạn tô sáng và trang đánh dấu sẽ nằm ở đây.</p>'}`;
}
function marksClick(q){ // trả true nếu đã xử lý
  let b;if(b=q('[data-mm]')){markMenu(b,marks().find(m=>m.id===b.dataset.mm));return true}if(b=q('[data-mf]')){RD.mf=b.dataset.mf;panel();return true}if(q('[data-mpg]')){$('#rpanel').hidden=true;clearPick();openShort();return true}
  if(b=q('[data-mall]')){const l=marksShown();b.dataset.mall==='copy'?copyMarks(RD.open,l):marksToNote(l);return true}return false;
}
function initShort(){$('#rnote').onsubmit=e=>{e.preventDefault();flushShort();clearPick()};$('#rnt').onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();flushShort()}};$('#rndel').onclick=()=>sure('ghi chú ngắn này','',()=>{$('#rnote').hidden=false;$('#rnt').value='';flushShort();clearPick()});$('#rncopy').onclick=()=>copyText(markText(SN.d,{...SN.m,n:$('#rnt').value.trim()}));
  $('#rplain').onclick=()=>setPlain(RD.open,true);$('#nplain').onclick=()=>{const d=RD.open;$('#ndlg').close('plain');RD.wait=null;if(d)setPlain(d,true)};addEventListener('pagehide',()=>flushShort())}
