/* ---- Link: kho link theo nhóm ----
   Mỗi link là một bản ghi trong D.days: {id:'l…', c, lk:{u:địa chỉ, t:tên, k:tên nhóm, n:ghi chú, pin}}. 'lkbo'.keep giữ các link tìm thấy trong app mà người dùng đã bỏ qua. */
const LC=['Công việc','Học tiếng Anh','Đọc sau','Video','Công cụ'],LV={k:null,q:'',ed:null};
const linkRecs=()=>live('days').filter(r=>r.lk);
const linkCats=()=>[...new Set([...linkRecs().map(r=>r.lk.k).filter(Boolean),...LC])].sort((a,b)=>a.localeCompare(b,'vi'));
function linkUrl(s){s=String(s||'').trim();if(!s||/\s/.test(s))return '';if(!/^[a-z][a-z0-9+.-]*:/i.test(s)||/^[^/:]+\.[^/:]+:\d/.test(s))s='https://'+s;try{const u=new URL(s);return /^https?:$/.test(u.protocol)&&(u.hostname.includes('.')||u.hostname==='localhost')?u.href:''}catch{return ''}}
const linkHost=u=>{try{return new URL(u).hostname.replace(/^www\.|^m\./,'')}catch{return ''}};
const linkKey=u=>{try{const x=new URL(u);for(const k of [...x.searchParams.keys()])if(/^(utm_|fbclid|gclid|si$)/.test(k))x.searchParams.delete(k);return (x.hostname.replace(/^www\.|^m\./,'')+x.pathname.replace(/\/+$/,'')+x.search)}catch{return u}};
const linkHas=u=>linkRecs().find(r=>linkKey(r.lk.u)===linkKey(u));
const linkGuess=u=>/(^|\.)(youtube\.com|youtu\.be|vimeo\.com|tiktok\.com)$/.test(linkHost(u))?'Video':'';
function linkName(u){ // không tải được tiêu đề trang khác, nên đoán tên từ địa chỉ
  try{const x=new URL(u),p=decodeURIComponent(x.pathname.split('/').filter(Boolean).at(-1)||'').replace(/\.(html?|php|aspx?)$/i,'').replace(/[-_+]+/g,' ').trim();return /\p{L}{3}/u.test(p)&&p.includes(' ')?p[0].toUpperCase()+p.slice(1,120):linkHost(u)}catch{return u}
}
const newLink=(u,t='',k='',n='')=>({id:'l'+uid(),c:Date.now(),lk:{u,t:t.trim().slice(0,300)||linkName(u),k:k||linkGuess(u),n}});
const linkDel=(r,v)=>{r=D.days.get(r.id)||r;if(v)r.del=1;else delete r.del;save('days',r);renderLinks()};
/* Link nằm rải rác trong việc, ghi chú, hộp chờ, thành tích và clip */
function foundLinks(){
  const have=new Set(linkRecs().map(r=>linkKey(r.lk.u))),no=new Set(rec('lkbo').keep||[]),out=new Map;
  const take=(s,src,t='')=>{for(const m of String(s||'').matchAll(/https?:\/\/[^\s<>"'|]+/gi)){const u=linkUrl(m[0].replace(/[).,;:!?\]]+$/,'')),k=u&&linkKey(u);if(u&&linkHost(u)!=='mail.google.com'&&!have.has(k)&&!no.has(k)&&!out.has(k))out.set(k,{u,src,t})}};
  for(const d of live('docs'))if(d.type==='clip')take(d.url,'Clip',d.t);
  for(const t of live('tasks'))take(t.t+'\n'+(t.note||''),`Việc: ${t.t}`);
  for(const n of live('notes')){const s=`Ghi chú: ${plainName(n)}`;for(const p of n.pages)for(const k in p.f)if(typeof p.f[k]==='string')take(p.f[k],s);for(const p of n.pages)for(const x of D.ink.get(p.id)?.s||[])if(x.k==='t')take(x.t,s)}
  for(const r of imps())take(r.imp.link,`Thành tích: ${r.imp.t}`);
  return [...out.values()];
}
const catOpts=(v,none='Chưa phân nhóm')=>`<option value="">${none}</option>${linkCats().map(k=>`<option ${k===v?'selected':''}>${esc(k)}</option>`).join('')}<option value="+">+ Nhóm mới…</option>`;
const catPick=(e,done)=>{if(e.value!=='+')return done?.();e.value='';ask('Tên nhóm mới','',v=>{v=v.trim().slice(0,40);if(!v||v==='+')return;const o=[...e.options].find(o=>o.value.toLowerCase()===v.toLowerCase());if(o)e.value=o.value;else{e.add(new Option(v,v),e.options[e.options.length-1]);e.value=v}done?.()})};
function linkRow(r){
  const m=r.lk,h=linkHost(m.u);return `<li data-id="${esc(r.id)}"><a href="${esc(m.u)}" target="_blank" rel="noopener noreferrer"><i class="lav c${[...h].reduce((s,c)=>s+c.charCodeAt(0),0)%5}" aria-hidden="true">${esc((h[0]||'?').toUpperCase())}</i><span><b>${esc(m.t)}</b><small>${esc(h)} · ${dm(iso(new Date(r.c)))}</small>${m.n?`<em>${esc(m.n)}</em>`:''}</span></a><button class="ib star ${m.pin?'on':''}" data-l="pin" aria-pressed="${!!m.pin}" title="Ghim lên đầu" aria-label="Ghim ${esc(m.t)}">${icn('star')}</button><button class="ib" data-l="more" title="Sửa" aria-label="Sửa ${esc(m.t)}">${icn('more')}</button></li>`;
}
function renderLinks(){
  if($('#linkpage').hidden)return;const all=linkRecs().sort((a,b)=>(b.lk.pin||0)-(a.lk.pin||0)||b.c-a.c),q=foldS(LV.q.trim()),n=k=>all.filter(r=>(r.lk.k||'')===k).length,used=[...new Set(all.map(r=>r.lk.k||''))].sort((a,b)=>!a-!b||a.localeCompare(b,'vi'));
  if(LV.k!=null&&!used.includes(LV.k))LV.k=null;const f=foundLinks();
  $('#lcats').innerHTML=all.length?`<button class="pill ${LV.k==null?'on':''}" data-lc="*" aria-pressed="${LV.k==null}">Tất cả ${all.length}</button>${used.map(k=>`<button class="pill ${LV.k===k?'on':''}" data-lc="${esc(k)}" aria-pressed="${LV.k===k}">${esc(k||'Chưa phân nhóm')} ${n(k)}</button>`).join('')}${LV.k?'<button class="pill" data-lren>Sửa nhóm này</button>':''}`:'';
  $('#lq').hidden=all.length<6&&!LV.q;const c=$('#lform').k,v=c.value;c.innerHTML=catOpts(v||LV.k||'','Nhóm');
  $('#lfound').innerHTML=f.length?`<details ${LV.open?'open':''}><summary>Có ${f.length} link đang nằm trong app, chưa lưu vào đây</summary><ul>${f.slice(0,40).map((x,i)=>`<li><div><b>${esc(x.t||linkName(x.u))}</b><small>${esc(linkHost(x.u))} · ${esc(x.src.slice(0,80))}</small></div><button class="btn" data-lf="skip" data-i="${i}">Bỏ qua</button><button class="btn pri" data-lf="take" data-i="${i}">Lưu</button></li>`).join('')}</ul>${f.length>1?`<button class="btn" data-lf="all">Lưu cả ${f.length} link</button>`:''}</details>`:'';LV.f=f;
  const d=$('#lfound details');if(d)d.ontoggle=()=>LV.open=d.open;
  const l=all.filter(r=>(LV.k==null||(r.lk.k||'')===LV.k)&&(!q||q.split(/\s+/).every(t=>foldS([r.lk.t,r.lk.u,r.lk.n||'',r.lk.k||''].join(' ')).includes(t))));
  $('#llist').innerHTML=l.length?used.filter(k=>l.some(r=>(r.lk.k||'')===k)).map(k=>`${LV.k==null?`<h2>${esc(k||'Chưa phân nhóm')}</h2>`:''}<ul>${l.filter(r=>(r.lk.k||'')===k).map(linkRow).join('')}</ul>`).join(''):`<p class="empty">${all.length?'Không có link nào khớp.':'Chưa có link nào. Dán link vào ô phía trên để lưu.'}</p>`;
}
function editLink(r){const f=$('#lkform'),m=r.lk;LV.ed=r;f.u.value=m.u;f.t.value=m.t;f.n.value=m.n||'';f.k.innerHTML=catOpts(m.k||'');$('#lkdlg').showModal()}
function saveNew(r){ // đã có thì mở link cũ, không lưu trùng
  const o=linkHas(r.lk.u);if(o){toast('Link này đã có rồi.',null,['Xem',()=>editLink(o)]);return false}
  save('days',r);renderLinks();toast(`Đã lưu "${r.lk.t}"${r.lk.k?` vào ${r.lk.k}`:''}`,()=>linkDel(r,1),['Sửa',()=>editLink(D.days.get(r.id))]);return true;
}
function capLink(r){ // từ hộp chờ: phần chữ còn lại thành tên và ghi chú
  const u=linkUrl(capUrl(r.cap)),rest=r.cap.x.replace(capUrl(r.cap),'').split('\n').map(s=>s.trim()).filter(Boolean);if(!u)return toast('Không đọc được link này.');
  const o=linkHas(u),n=newLink(u,rest[0]||'','',rest.slice(1).join('\n'));if(o)return toast('Link này đã có rồi.',null,['Bỏ khỏi hộp chờ',()=>capDel(r,1)]);
  const pic=r.cap.img||r.cap.ink;save('days',n);if(!pic)capDel(r,1);renderLinks();toast(`Đã lưu "${n.lk.t}"${n.lk.k?` vào ${n.lk.k}`:''}${pic?'. Hình vẫn ở Hộp chờ':''}`,()=>{linkDel(n,1);if(!pic)capDel(r,0)},['Chọn nhóm',()=>editLink(D.days.get(n.id))]);
}
function initLinks(){
  const f=$('#lform'),e=$('#lkform');
  f.onsubmit=v=>{v.preventDefault();const raw=f.u.value.trim();if(!raw)return f.u.focus();const m=raw.match(/https?:\/\/\S+/i),u=linkUrl(m?m[0]:raw);if(!u){toast('Địa chỉ này chưa đúng. Ví dụ: example.com/bai-viet');return f.u.focus()}
    if(saveNew(newLink(u,f.t.value||(m?raw.replace(m[0],'').trim():''),f.k.value))){f.u.value=f.t.value='';f.u.focus()}};
  f.k.onchange=()=>catPick(f.k);e.k.onchange=()=>catPick(e.k);$('#lq').oninput=v=>{LV.q=v.target.value;renderLinks()};
  $('#linkpage').addEventListener('click',v=>{
    const q=s=>v.target.closest(s);let b;if(b=q('[data-lc]')){LV.k=b.dataset.lc==='*'?null:b.dataset.lc;f.k.value='';return renderLinks()}
    if(b=q('[data-lren]')){const k=LV.k,set=to=>{const l=linkRecs().filter(r=>r.lk.k===k);for(const r of l){r.lk.k=to;save('days',r)}LV.k=to||null;f.k.value='';renderLinks();toast(to?`Đã đổi tên nhóm thành "${to}"`:`Đã bỏ nhóm "${k}", link vẫn còn.`,()=>{for(const r of l){r.lk.k=k;save('days',r)}LV.k=k;f.k.value='';renderLinks()})};return menu(b,[['Đổi tên nhóm',()=>ask('Tên nhóm',k,x=>{x=x.trim().slice(0,40);if(x&&x!==k&&x!=='+')set(x)})],['Bỏ nhóm, giữ link',()=>set('')]])}
    if(b=q('[data-lf]')){const a=b.dataset.lf,x=LV.f[b.dataset.i];if(a==='take')return saveNew(newLink(x.u,x.t));if(a==='skip'){const put=g=>{const r=rec('lkbo');r.keep=g(r.keep||[]);save('days',r);renderLinks()},k=linkKey(x.u);put(l=>[...l,k]);return toast('Đã bỏ qua link này.',()=>put(l=>l.filter(i=>i!==k)))}
      const l=LV.f.map(x=>newLink(x.u,x.t));for(const r of l)save('days',r);renderLinks();return toast(`Đã lưu ${l.length} link`,()=>{for(const r of l)linkDel(r,1)})}
    const r=D.days.get(q('[data-id]')?.dataset.id);if(!r?.lk)return;const a=q('[data-l]')?.dataset.l;if(a==='pin'){if(r.lk.pin)delete r.lk.pin;else r.lk.pin=1;save('days',r);renderLinks()}else if(a==='more')editLink(r)});
  e.onsubmit=v=>{v.preventDefault();const u=linkUrl(e.u.value),r=LV.ed;if(!u){toast('Địa chỉ này chưa đúng.');return e.u.focus()}const o=linkHas(u);if(o&&o.id!==r.id){toast('Link này đã có rồi.');return e.u.focus()}
    r.lk={...r.lk,u,t:e.t.value.trim()||linkName(u),k:e.k.value,n:e.n.value.trim()};save('days',r);$('#lkdlg').close();renderLinks();toast('Đã lưu link.')};
  $('#lkx').onclick=()=>$('#lkdlg').close();$('#lkdel').onclick=()=>{const r=LV.ed;sure(cutName(r.lk.t),'',()=>{$('#lkdlg').close();linkDel(r,1);toast(`Đã xoá "${r.lk.t}"`,()=>linkDel(r,0))})};
  $('#lkcopy').onclick=()=>navigator.clipboard?.writeText(e.u.value).then(()=>toast('Đã chép link.'),()=>toast('Trình duyệt không cho chép.'));
}
