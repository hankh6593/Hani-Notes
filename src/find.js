/* ---- Tìm mọi thứ một chỗ: một ô mở được từ mọi trang (nút Tìm trên menu, phím /). Gõ "thêm việc gọi anh Nam 9h mai" thì thành việc.
   Tìm và đọc câu đều chạy ngay trên máy, không cần AI, không cần mạng. ---- */
const FD={q:'',row:null,t:0,all:new Set,go:[]},FDN=5;
/* Đọc câu thành việc. Trả về hàng giống bảng Nói thành việc (say.js); go: câu bắt đầu bằng "thêm việc" nên Enter là thêm */
function fdParse(q,now=new Date){
  let s=q.normalize('NFC').replace(/\s+/g,' ').trim();const bare=!/[^\u0000-\u007f]/.test(s),T=iso(now),nm=now.getHours()*60+now.getMinutes(),W='[\\p{L}\\p{M}\\p{N}]';
  const re=p=>new RegExp(`(?<!${W}|\\d[/:.])(?:${bare?p.normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d'):p})(?!${W}|/\\d)`,'iu');let m;
  const eat=(p,ok)=>{const x=s.match(re(p));if(!x||ok&&!ok(x))return null;s=(s.slice(0,x.index)+' '+s.slice(x.index+x[0].length)).replace(/\s+/g,' ').trim();return x};
  const bn=x=>foldS(x||'');let go=false,ev=false,u=false,rp='',d='',due='',st=null,est=30,per='',set=false;
  if(m=s.match(re('(?:thêm|tạo|ghi|đặt)(?: (?:cho mình|giúp mình))?(?: (việc|lịch|sự kiện|nhắc|task))? ?:?'))){if(m.index===0&&(m[1]||/^(thêm|them)/i.test(m[0]))){const k=bn(m[1]);go=true;ev=k==='lich'||k==='su kien';s=s.slice(m[0].length).trim()}}
  if(m=s.match(re('nhắc(?: mình)?(?: việc)?')))if(m.index===0){go=true;s=s.slice(m[0].length).trim()}
  if(!s)return null;
  const LAT={sang:'s',trua:'t',chieu:'c',toi:'x',dem:'d'},PER='sáng|trưa|chiều|tối|đêm',N={mot:1,hai:2,ba:3,bon:4,tu:4,nam:5,sau:6,bay:7,tam:8,chin:9,muoi:10};
  // Lặp lại
  const own=x=>!/(khach|cua|giao|don|mua|ban|nhan|gui|dat|lay|tra) $/.test(bn(s.slice(0,x.index)));
  if(m=eat(`(?:mỗi|hằng|hàng) (?:ngày|(${PER}))`,own)){rp='d';if(m[1])per=LAT[bn(m[1])]}else if(m=eat('(?:mỗi|hằng|hàng) tháng',own))rp='m';else if(m=eat('(?:mỗi|hằng|hàng) tuần',own))rp='w';
  if(!rp&&(m=s.match(new RegExp(bare?'(?:moi|hang) (?=thu |chu nhat|t[2-7]|cn)':'(?:mỗi|hằng|hàng) (?=thứ |chủ nhật|t[2-7]|cn)','iu')))&&own(m)){rp='w';s=(s.slice(0,m.index)+s.slice(m.index+m[0].length)).trim()}
  // Bao lâu
  const len=(a,b,c)=>(+a||0)*(b?60:1)+(c?30:0),D1='(\\d{1,3}) ?(?:(tiếng|giờ đồng hồ)( rưỡi)?|phút)';
  if(m=eat(`(?:sau )?${D1} nữa`)||eat(`sau ${D1}`)){const x=new Date(now.getTime()+len(m[1],m[2],m[3])*6e4);d=iso(x);st=x.getHours()*60+Math.ceil(x.getMinutes()/5)*5;if(st>1435)st=1435;set=true}
  if(m=eat(`(?:trong |khoảng |mất )*${D1}`)){est=Math.min(1440,Math.max(5,len(m[1],m[2],m[3])))}
  // Giờ
  const H=(h,mi,half)=>+h<24&&(+mi||0)<60?+h*60+(half?30:+mi||0):null,TM='(\\d{1,2}) ?(?:h|g|giờ|:)(?: ?([0-5]\\d))?(?: ?(rưỡi))?',pp=x=>{if(x)per=LAT[bn(x)]};
  if(!set){
    if((m=eat(`(?:từ |lúc )*${TM}(?: (${PER}))? ?(?:-|–|đến|tới) ?${TM}(?: (${PER}))?`,x=>H(x[1],x[2])!=null&&H(x[5],x[6])!=null))){pp(m[4]||m[8]);st=H(m[1],m[2],m[3]);let z=H(m[5],m[6],m[7]);if(z<=st)z+=720;if(z>st)est=Math.min(1440,z-st)}
    else if(m=eat(`(?:vào |lúc |hồi )*(\\d{1,2}) ?(?:h|giờ) kém (\\d{1,2})(?: (${PER}))?`,x=>+x[1]>0&&+x[1]<24)){st=+m[1]*60-+m[2];pp(m[3])}
    else if(m=eat(`(?:vào |lúc |hồi )*${TM}(?: (${PER}))?`,x=>H(x[1],x[2])!=null)){st=H(m[1],m[2],m[3]);pp(m[4])}
  }
  // Hạn đứng ngay trước ngày
  const DL='(?:(?:hạn(?: chót)?|deadline|trước|chậm nhất)(?: là| vào| đến)? )',take=(v,h)=>{if(h)due=v;else d=v},y0=now.getFullYear();
  const dmy=(a,b,c)=>{a=+a;b=+b;let y=c?(+c<100?2000+ +c:+c):y0,x=new Date(y,b-1,a);if(x.getMonth()!==b-1||x.getDate()!==a)return '';if(!c&&iso(x)<T)x=new Date(y+1,b-1,a);return iso(x)};
  const one=()=>{
    if(m=eat(`(${DL})?(?:vào )?(?:ngày )?(\\d{1,2})(?:/| tháng )(\\d{1,2})(?:(?:/| năm )(\\d{4}|\\d\\d))?`,x=>dmy(x[2],x[3],x[4])))return take(dmy(m[2],m[3],m[4]),m[1]),1;
    if(m=eat(`(${DL})?(?:vào )?(?:(${PER}) )?(?:thứ (2|3|4|5|6|7|hai|ba|tư|năm|sáu|bảy)|t([2-7])|(chủ nhật|cn))(?: (tuần sau|tuần tới|tuần này|sau|tới|này))?`)){
      const g=m[5]?0:(+(m[3]||m[4])||N[bn(m[3])])-1,cur=now.getDay(),mon=addD(T,-((cur+6)%7)),k=bn(m[6]);pp(m[2]);
      let v=/^tuan (sau|toi)/.test(k)?addD(mon,7+(g+6)%7):addD(mon,(g+6)%7);if(!/^tuan (sau|toi)/.test(k)&&(v<T||v===T&&!/nay/.test(k)&&!(st!=null&&fix(st)>nm)))v=addD(v,7);return take(v,m[1]),1}
    if(m=eat(`(${DL})?(?:(${PER}) )?(hôm nay|nay)`,x=>/^h/i.test(x[3])||x[2]||per))return pp(m[2]),take(T,m[1]),1;
    if(m=eat(`(${DL})?(?:vào )?(?:(${PER}) )?(?:ngày )?(mai|mốt|kia)(?: (${PER})(?!${W}))?`,x=>{const w=x[3],hd=/ngay /.test(bn(x[0]));if(bn(w)==='kia'&&!hd)return false;return w[0]===w[0].toLowerCase()||x.index===0||hd||!!x[2]}))return pp(m[2]||m[4]),take(addD(T,bn(m[3])==='mai'?1:2),m[1]),1;
    if(m=eat('(\\d{1,2}|một|hai|ba|bốn|năm|sáu|bảy|mười) (ngày|tuần|tháng) nữa')){const n=+m[1]||N[bn(m[1])],x=new Date(now);if(bn(m[2])==='thang')x.setMonth(x.getMonth()+n);else x.setDate(x.getDate()+n*(bn(m[2])==='tuan'?7:1));return d=iso(x),1}
    if(m=eat(`(${DL})?(?:vào )?(?:đầu )?tuần (?:sau|tới)`))return take(addD(T,7-(now.getDay()+6)%7),m[1]),1;
    if(m=eat(`(${DL})(cuối tuần|cuối tháng)`)||eat('()(cuối tuần|cuối tháng)(?: này)?'))return take(bn(m[2])==='cuoi tuan'?addD(T,(6-now.getDay()+7)%7):iso(new Date(y0,now.getMonth()+1,0)),m[1]),1;
    if(m=eat(`(${DL})?(?:vào )?ngày (\\d{1,2})`,x=>+x[2]>0&&+x[2]<32)){let x=new Date(y0,now.getMonth(),+m[2]);if(iso(x)<T||x.getDate()!==+m[2])x=new Date(y0,now.getMonth()+1,+m[2]);return take(iso(x),m[1]),1}
    return 0};
  function fix(v){const h=Math.floor(v/60);if(per==='s')return h===12?v-720:v;if(per==='t')return h<=2?v+720:v;if(per==='c')return h<12?v+720:v;if(per==='x')return h<12&&h>=1?v+720:h===12?0:v;if(per==='d')return h===12?0:h>=8&&h<12?v+720:v;return h>=1&&h<=5?v+720:v}
  if(one()&&(!d||!due))one();
  if(!set&&st==null&&per===''&&(d||rp)&&(m=eat(`(?:vào |buổi )*(${PER})`)))pp(m[1]);
  if(st!=null&&!set)st=fix(st);
  if(!d&&!due&&st!=null)d=st>nm||rp?T:addD(T,1);if(!d&&due&&st!=null)d=due;if(!d&&rp)d=T;
  if(eat('gấp|khẩn|quan trọng|ưu tiên cao'))u=true;
  s=s.replace(/^[\s,.:;–-]+|[\s,.:;–-]+$/g,'').replace(new RegExp(bare?' (vao|luc|vao luc|tu|han)$':' (vào|lúc|vào lúc|từ|hạn)$','iu'),'').replace(/ ,/g,',').trim();if(!s)return null;
  if(/^(hop|hen|gap)( |$)/.test(foldS(s))&&st!=null)ev=true;if(st!=null)est=Math.min(est,1440-st);
  return {go,hint:go||!!(d||due||st!=null||rp),row:{on:true,t:s[0].toUpperCase()+s.slice(1),d,s:st==null?'':hm(st),est,due,ev,u,rp,note:'',old:''}};
}
/* Tìm: mọi từ phải có mặt trong cùng một mục, không cần gõ dấu. Mục có từ nằm ở tên đứng trước */
function fdFind(q){
  const toks=[...new Set(foldS(q).split(/\s+/).filter(Boolean))],out=[];if(!toks.length)return {toks,out};
  const G=(id,name,ic,l)=>{const r=[];for(const x of l){const t=foldS(x.t),b=t+' '+foldS(x.x||'');if(!toks.every(k=>b.includes(k)))continue;x.sc=toks.filter(k=>t.includes(k)).length*4+(t.startsWith(toks[0])?3:0)-(x.low||0);r.push(x)}if(r.length)out.push({id,name,ic,l:r.sort((a,b)=>b.sc-a.sc||(b.u||0)-(a.u||0))})},line=x=>x.x&&x.x.split('\n').find(s=>{const f=foldS(s);return toks.some(k=>f.includes(k))})||'';
  G('page','Trang','grid',navAll().map(b=>({t:navName(b),go:()=>show(b.dataset.p)})).concat({t:'Máy tính',s:'Mở cạnh ghi chú',x:'calculator',go:()=>{show('note');openCalc()}}));
  const near=new Map;for(const t of live('tasks'))if(t.rid&&!t.done&&!(near.get(t.rid)?.rd<=t.rd))near.set(t.rid,t); // việc lặp lại chỉ hiện lượt gần nhất
  G('task','Việc và lịch','check',live('tasks').filter(t=>!t.rid||near.get(t.rid)===t).map(t=>({t:t.t,x:[t.note,wtOn(t)?'chờ '+t.wait.w:'',t.stop?.x||'',...(t.subs||[]).map(s=>s.t)].filter(Boolean).join('\n'),s:[t.date?rel(t.date)+(t.start!=null?' '+hm(t.start):''):'',t.due?'hạn '+rel(t.due):'',wtOn(t)?'chờ '+t.wait.w:'',t.done?'đã xong':''].filter(Boolean).join(', '),low:t.done?3:0,u:t.date?day(t.date).getTime():t.c,go:()=>editTask(D.tasks.get(t.id))})));
  G('plan','Dự án','plan',plans().map(p=>({t:p.n,u:p.c,go:()=>{PL.id=p.id;meta('plan',p.id);show('plan')}})));
  {const r=search(q);if(r?.res.length)out.push({id:'note',name:'Ghi chú','ic':'note',l:r.res.map(({n,hits:[h]})=>({t:plainName(n),x:h.s,s:[D.books.get(n.book)?.n,h.w].filter(Boolean).join(', '),go:()=>{show('note');openNote(n.id,h.p,h.k)}}))})}
  G('tag','Nhãn','tag',tgAll().map(x=>({t:'#'+x.t,s:`${x.c} ghi chú`,u:x.u,go:()=>{show('note');tgOpen(x.t)}})));
  G('book','Sách và clip','book',live('docs').flatMap(o=>[{t:o.t,x:o.a||'',s:o.a||'',u:o.t2||o.c,go:()=>{show('note');openDoc(o.id,false,true)}},...(o.marks||[]).filter(m=>!m.del&&(m.q||m.n)).map(m=>({t:m.n||m.q,x:m.n&&m.q?m.q:'',s:`${o.t.slice(0,60)}, ${o.type==='epub'?'phần':'trang'} ${m.i}`,low:2,u:m.u,go:()=>askOpen({k:'book',id:o.id,i:m.i,q:m.q,at:m.at})}))]));
  const have=new Set(vocs().map(r=>foldS(r.vo.w)));
  G('voc','Từ vựng','abc',[...vocs().map(r=>({t:r.vo.w,x:vMean(r.vo),s:vMean(r.vo),u:r.c,go:()=>{KN.sec='en';KN.tab='voc';Object.assign(VO,{v:'word',id:r.id,draft:null,pk:null,err:'',open:new Set});show('voc')}})),...bookWords().filter(({x})=>oneWord(x.w)&&!have.has(foldS(x.w))).map(({d,x})=>({t:x.w,x:x.m||'',s:[x.m,d.t.slice(0,60)].filter(Boolean).join(' · '),low:1,u:x.u,go:()=>askOpen({k:'book',id:d.id,i:x.i,q:x.w,at:x.at})}))]);
  G('meet','Cuộc họp','mic',meets().map(r=>({t:r.mt.t||'Cuộc họp',x:mtPlain(r)+'\n'+(r.mt.x||[]).map(x=>x[1]).join('\n'),s:vdate(r.c),u:r.c,go:()=>askOpen({k:'meet',id:r.id})})));
  G('link','Link','link',linkRecs().map(r=>({t:r.lk.t||r.lk.u,x:[r.lk.n,r.lk.u,r.lk.k].filter(Boolean).join('\n'),s:[r.lk.k,linkHost(r.lk.u)].filter(Boolean).join(' · '),u:r.c,href:r.lk.u})));
  G('pin','Bảng ghim','pnboard',live('days').filter(r=>r.pi?.t&&!D.days.get(r.pi.b)?.del).map(r=>({t:r.pi.t.replace(/\s+/g,' ').slice(0,160),x:r.pi.t,s:D.days.get(r.pi.b)?.bd?.n||'',u:r.c,go:()=>pnGo(r.id)})));
  G('kn','Knowledge','star',kns().map(r=>({t:r.kn.t,x:r.kn.x||'',s:r.kn.g||'',u:r.c,go:()=>askOpen({g:'kn',id:r.id})})));
  G('cap','Ghi nhanh','bolt',live('days').filter(r=>r.cap?.x).map(r=>({t:capLine(r.cap).slice(0,120),x:r.cap.x,s:vdate(r.c),u:r.c,go:()=>openCap({edit:r})})));
  G('cd','Ngày quan trọng','cal',cdAll().map(x=>({t:x.m.t,x:CDK.find(k=>k[0]===cdK(x.m))[1]+(x.m.l?' âm lịch':''),s:`${cdSay(x.n)}, ${x.sub}`,u:x.r.c,low:x.n<0?3:0,go:()=>cdEdit(x.r)})));
  G('imp','Thành tích','star',live('days').filter(r=>r.imp).map(r=>({t:r.imp.t,x:IFS.map(([k])=>r.imp[k]||'').join('\n'),s:vdate(day(r.imp.date).getTime()),u:r.c,go:()=>editImp(r)})));
  {const l=gdFind(q).slice(0,20);if(l.length)out.push({id:'help',name:'Hướng dẫn',ic:'help',l:l.map(x=>({t:x.t,s:x.at,go:()=>gdOpen(x.id)}))})}
  for(const g of out)for(const x of g.l)if(g.id!=='note'&&g.id!=='page'){const l=line(x);x.h=l&&!toks.every(k=>foldS(x.t).includes(k))&&l!==x.s?l:''}else x.h=g.id==='note'&&x.x!==x.t?x.x:'';
  return {toks,out};
}
function fdAdd(){const r=FD.row;if(!r?.t.trim()){$('#fdt')?.focus();return}FD.row=null;$('#fdlg').close();SY.rows=[r];saySave()}
function fdCard(p){ // xem lại trước khi thêm: ngày giờ app đọc được sửa ngay tại đây
  const r=FD.row=p.row;if(!r.d&&!r.due&&!r.rp&&document.body.dataset.page==='day')r.d=today();
  return `<section class="fdadd" aria-label="Thêm việc"><input data-fk="t" id="fdt" value="${esc(r.t)}" aria-label="Tên việc"><div class="fdf"><label>Ngày<input type="date" data-fk="d" value="${r.d}"></label><label>Giờ<input type="time" data-fk="s" value="${r.s}"></label><label>Phút<input type="number" min="5" max="1440" step="5" data-fk="est" value="${r.est}"></label>${r.due?`<label>Hạn<input type="date" data-fk="due" value="${r.due}"></label>`:''}</div><footer><p id="fdsay">${fdSay(r)}</p><button type="button" class="btn pri" data-fd="add">Thêm việc</button></footer></section>`;
}
const fdSay=r=>esc([r.ev?'Sự kiện':'',r.d?rel(r.d)+(r.s?' lúc '+r.s:''):r.s?'hôm nay lúc '+r.s:'Chưa xếp ngày',{d:'lặp mỗi ngày',w:'lặp hằng tuần',m:'lặp hằng tháng'}[r.rp]||'',r.u?'ưu tiên cao':''].filter(Boolean).join(', ')).replace(/^./,c=>c.toUpperCase());
function fdDraw(){
  const q=$('#fdq').value.trim(),e=$('#fdres');FD.q=q;FD.row=null;FD.go=[];
  if(!q){e.innerHTML=`<p class="hint">Tìm trong việc, ghi chú, sách, từ vựng, link, cuộc họp. Không cần gõ dấu.<br>Muốn thêm việc thì gõ cả câu, ví dụ: <button type="button" class="fdex" data-fd="ex">thêm việc gọi anh Nam 9h mai</button></p><h3>Đi tới trang</h3><div class="fdpg">${navAll().map(b=>`<button type="button" class="pill" data-fp="${esc(b.dataset.p)}">${b.querySelector('svg').outerHTML}${esc(navName(b))}</button>`).join('')}</div>`;return}
  const p=fdParse(q),{toks,out}=fdFind(q),card=p&&p.go;
  e.innerHTML=(card?fdCard(p):'')+out.map(g=>{const all=FD.all.has(g.id),l=all?g.l.slice(0,60):g.l.slice(0,FDN);return `<h3>${g.name}<small>${g.l.length}</small></h3><ul>${l.map(x=>{const i=FD.go.push(x)-1,in1=`${icn(g.ic)}<span><b>${mark(x.t||'Chưa đặt tên',toks)}</b>${x.h?`<em>${mark(x.h,toks)}</em>`:''}${x.s?`<small>${esc(x.s)}</small>`:''}</span>`;return `<li>${x.href&&/^https?:/i.test(x.href)?`<a href="${esc(x.href)}" target="_blank" rel="noopener noreferrer" data-fg="${i}">${in1}</a>`:`<button type="button" data-fg="${i}">${in1}</button>`}</li>`}).join('')}</ul>${g.l.length>l.length&&!all?`<button type="button" class="pill fdmore" data-fm="${g.id}">Xem thêm ${Math.min(60,g.l.length)-l.length}</button>`:''}`}).join('')
    +(!out.length&&!card?'<p class="empty">Không tìm thấy mục nào có đủ các từ này.</p>':'')+`<div class="fdend">${!card&&p?`<button type="button" class="btn" data-fd="task">${icn('plus')}<span>Thêm việc "${esc(p.row.t.slice(0,60))}"</span></button>`:''}${card?'':`<button type="button" class="btn" data-fd="ask">${icn('ask')}<span>Hỏi lại câu này</span></button>`}</div>`;
}
function fdOpen(){if($('#fdlg').open)return;moreShut();closePop();FD.all.clear();$('#fdq').value='';fdDraw();$('#toast').hidden=true;$('#fdlg').showModal();$('#fdq').focus()}
function fdGo(x){$('#fdlg').close();x.go()}
function initFind(){
  document.body.insertAdjacentHTML('beforeend',`<dialog id="fdlg" aria-label="Tìm mọi thứ"><form id="fdf" class="find" role="search" novalidate>${icn('search')}<input id="fdq" type="search" enterkeyhint="go" autocomplete="off" placeholder="Tìm hoặc gõ câu để thêm việc" aria-label="Tìm mọi thứ, hoặc gõ câu để thêm việc"></form><div id="fdres" aria-live="polite"></div></dialog>`);
  const g=$('#fdlg'),q=$('#fdq'),e=$('#fdres');$('#fdbtn').onclick=fdOpen;
  q.oninput=()=>{clearTimeout(FD.t);FD.t=setTimeout(()=>{FD.all.clear();fdDraw()},130)};
  $('#fdf').onsubmit=v=>{v.preventDefault();clearTimeout(FD.t);if(q.value.trim()!==FD.q)fdDraw();if(FD.row)return fdAdd();const b=e.querySelector('[data-fg]');if(b)b.click()};
  q.onkeydown=v=>{if(v.key==='ArrowDown'){const b=e.querySelector('[data-fk],[data-fg],[data-fp]');if(b){v.preventDefault();b.focus()}}};
  e.onkeydown=v=>{const c=v.target.closest('[data-fg]');if(v.key==='Enter'&&v.target.dataset.fk&&!v.isComposing){v.preventDefault();return fdAdd()}if(!c||!/^Arrow(Up|Down)$/.test(v.key))return;v.preventDefault();const l=[...e.querySelectorAll('[data-fg]')],i=l.indexOf(c)+(v.key==='ArrowDown'?1:-1);(i<0?q:l[i])?.focus()};
  e.oninput=v=>{const k=v.target.dataset.fk,r=FD.row;if(!k||!r)return;r[k]=k==='est'?Math.min(1440,Math.max(5,+v.target.value||30)):v.target.value;$('#fdsay').textContent='';$('#fdsay').innerHTML=fdSay(r)};
  e.onclick=v=>{const b=v.target.closest('button,a');if(!b)return;const D1=b.dataset;
    if(D1.fg!=null){const x=FD.go[D1.fg];if(!x)return;if(x.href&&b.tagName==='A')return g.close();return fdGo(x)}
    if(D1.fp){g.close();return show(D1.fp)}if(D1.fm){FD.all.add(D1.fm);return fdDraw()}
    if(D1.fd==='add')return fdAdd();if(D1.fd==='ex'){q.value=b.textContent;fdDraw();return q.focus()}
    if(D1.fd==='task'){const p=fdParse(q.value);if(!p)return;b.closest('.fdend').remove();e.insertAdjacentHTML('afterbegin',fdCard(p));e.scrollTop=g.scrollTop=0;return $('#fdt').focus()}
    if(D1.fd==='ask'){g.close();askFrom(q.value.trim())}};
  addEventListener('keydown',v=>{if(v.key==='/'&&!v.ctrlKey&&!v.metaKey&&!v.altKey&&!v.isComposing&&!v.target.closest?.('input,textarea,select,[contenteditable]')&&!document.querySelector('dialog[open]')){v.preventDefault();fdOpen()}});
}
