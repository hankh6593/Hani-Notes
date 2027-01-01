/* ---- Nhìn lại: kéo thanh ngày về hôm nào thì thấy hôm đó làm gì, viết gì, học từ nào ----
   Phần lớn lấy từ ngày giờ đã có sẵn trong dữ liệu (việc xong lúc nào, ghi chú tạo lúc nào, id của trang, từ, đoạn tô đều chứa giờ tạo).
   Riêng "hôm đó viết thêm vào trang nào, đọc tới trang nào, ôn từ nào" thì dữ liệu chỉ giữ lần cuối, nên app ghi thêm nhật ký vào D.days:
   {id:'lg-<ngày>-<máy>', lg:{d:ngày, n:{id ghi chú:[id trang]}, b:{id sách:[số trang]}, w:[id từ, bài ngữ pháp đã ôn]}}. Mỗi máy một bản ghi nên hai máy không đè nhau.
   Chỉ ghi cái gì đã đụng tới, không chép lại nội dung. */
const PA={at:null,ix:null,ds:[],sig:new Map,q:new Map,me:'',t:0,hush:0,st:0,rt:0,all:new Set,cw:56};
const WDAY=['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
const dayOf=t=>Number.isFinite(t)&&t>0?iso(new Date(t)):'';
const timeOf=t=>{const d=new Date(t);return d.getHours()*60+d.getMinutes()};
const bornOf=id=>{const t=/^[a-z0-9]{12,}$/.test(id||'')?parseInt(id.slice(0,8),36):0;return t>1735689600000&&t<Date.now()+864e5?t:0}; // uid() bắt đầu bằng giờ tạo; id kiểu khác thì trả 0
/* ---- Nhật ký ---- */
const paHash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(Math.imul(h,33)^s.charCodeAt(i))|0;return h+':'+s.length};
const paPage=p=>paHash(JSON.stringify([p.f,p.mm||0,...(p.ms?[p.ms]:[])])),paInk=r=>r.del?'0:0':handSig(r.s);
function pastSeen(s,x){if(!x)return;if(s==='notes')for(const p of x.pages)PA.sig.set(p.id,paPage(p));else if(s==='ink'&&!x.d)PA.sig.set('i'+x.id,paInk(x))}
function pastLog(s,x,quiet){ // gọi mỗi lần app lưu một bản ghi
  if(quiet||PA.hush||x.del)return pastSeen(s,x);
  const T=today(),put=(k,id,v)=>{const q=PA.q.get(T)||{n:{},b:{},w:[]};PA.q.set(T,q);if(k==='w')q.w.push(id);else(q[k][id]||=[]).push(v);PA.t||=setTimeout(pastFlush,1500)};
  if(s==='notes'){for(const p of x.pages){const g=paPage(p);if(PA.sig.get(p.id)!==g){PA.sig.set(p.id,g);put('n',x.id,p.id)}}}
  else if(s==='ink'){if(x.d)return;const g=paInk(x),k='i'+x.id;if((PA.sig.get(k)||'0:0')===g)return;PA.sig.set(k,g);if(D.docs.has(x.note))put('b',x.note,+x.id.slice(x.note.length+1)||1);else if(D.notes.has(x.note))put('n',x.note,x.id)}
  else if(s==='docs'){if(RD.open===x||CV.log===x.id)put('b',x.id,x.type==='clip'?1:x.pos?.i||1)}
  else if(s==='days'&&(x.gr||x.vo&&Object.values(x.vo.pr||{}).some(p=>vOn(p)&&p.l>Date.now()-3000&&p.r+(p.x||0)>0)))put('w',x.id);
}
function pastFlush(){
  clearTimeout(PA.t);PA.t=0;if(!PA.me)return;
  for(const [d,q] of PA.q){const id=`lg-${d}-${PA.me}`,old=D.days.get(id),r=old&&!old.del?old:{id,lg:{d,n:{},b:{},w:[]}},g=r.lg;let ch=0;const add=(l,v)=>{if(!l.includes(v)){l.push(v);ch=1}};
    for(const k of ['n','b'])for(const i in q[k])for(const v of q[k][i])add(g[k][i]||=[],v);for(const v of q.w)add(g.w,v);if(ch)save('days',r)}
  PA.q.clear();
}
/* ---- Gom mọi thứ vào từng ngày ---- */
function pastIndex(){
  const T=today(),ix=new Map,at=d=>{let v=ix.get(d);if(!v)ix.set(d,v={d,n:0,ev:[],done:new Map,foc:0,late:[],meet:[],imp:[],link:[],cap:[],note:'',notes:new Map,books:new Map,words:new Map,look:[],gram:new Map,read:[],ana:[],kn:[]});return v},
    ok=d=>d&&d<=T&&d>'2000',on=(t,f)=>{const d=dayOf(t);if(ok(d))f(at(d))},tick=v=>v.n++;
  const logs=live('days').filter(r=>r.lg),first=logs.reduce((m,r)=>r.lg.d<m?r.lg.d:m,'9999');
  const task=(v,t)=>{let o=v.done.get(t.id);if(!o){v.done.set(t.id,o={t,m:0,at:null});tick(v)}return o};
  for(const t of live('tasks')){
    if(t.ev){if(ok(t.date)&&(t.date<T||(t.start??0)<=nowMin())){const v=at(t.date);v.ev.push(t);tick(v)}continue}
    if(t.done)on(t.doneAt,v=>task(v,t).at=t.doneAt);for(const d of new Set(t.dl||[]))if(ok(d)&&!(t.done&&dayOf(t.doneAt)===d)){const v=at(d);v.late.push(t);tick(v)}}
  const note=(v,n)=>{let o=v.notes.get(n.id);if(!o){v.notes.set(n.id,o={n,p:new Set,neu:false});tick(v)}return o},book=(v,d)=>{let o=v.books.get(d.id);if(!o){v.books.set(d.id,o={d,p:new Set,m:[],neu:false});tick(v)}return o};
  for(const n of live('notes')){on(n.c,v=>note(v,n).neu=true);if(dayOf(n.u)<=first)on(n.u,v=>note(v,n));for(const p of n.pages){on(bornOf(p.id),v=>note(v,n).p.add(p.id));const k=D.ink.get(p.id);if(k&&!k.del&&k.s.length&&dayOf(k.u)<=first)on(k.u,v=>note(v,n).p.add(p.id))}}
  for(const d of live('docs')){on(d.c,v=>book(v,d).neu=true);if(d.t2&&dayOf(d.t2)<=first)on(d.t2,v=>book(v,d));
    for(const m of d.marks||[])if(!m.del)on(bornOf(m.id)||m.u,v=>{const o=book(v,d);o.m.push(m);o.p.add(m.i)});
    for(const x of d.words||[])if(!x.del)on(bornOf(x.id)||x.u,v=>{v.look.push({d,x});tick(v)})}
  const home=new Map;for(const n of live('notes'))for(const p of n.pages)home.set(p.id,n); // trang có thể đã chuyển sang ghi chú khác
  const word=(v,r,k)=>{let o=v.words.get(r.id);if(!o){v.words.set(r.id,o={r});tick(v)}o[k]=true},gram=(v,id)=>{const g=gmById(id.slice(3));if(g&&!v.gram.has(id)){v.gram.set(id,g);tick(v)}};
  for(const r of live('days')){
    if(/^\d{4}-\d\d-\d\d$/.test(r.id)&&ok(r.id)&&(r.note?.trim()||r.foc?.length)){const v=at(r.id);if(r.note?.trim()){v.note=r.note.trim();tick(v)}for(const f of r.foc||[]){v.foc+=f.m;const t=D.tasks.get(f.t);task(v,t&&!t.del?t:{id:f.t,t:f.n||'Việc đã xoá',gone:1}).m+=f.m}}
    else if(r.lg){if(!ok(r.lg.d))continue;const v=at(r.lg.d),l=r.lg;for(const i in l.n){const n=D.notes.get(i);if(n&&!n.del&&!n.lk&&!l.n[i].every(p=>home.has(p)&&home.get(p)!==n))note(v,n);for(const p of l.n[i]){const h=home.get(p);if(h)note(v,h).p.add(p)}}for(const i in l.b){const d=D.docs.get(i);if(d&&!d.del){const o=book(v,d);l.b[i].forEach(p=>o.p.add(p))}}for(const i of l.w){const w=D.days.get(i);if(w&&!w.del)w.vo?word(v,w,'rev'):w.gr&&gram(v,i)}}
    else if(r.vo){on(r.c,v=>word(v,r,'neu'));for(const p of Object.values(r.vo.pr||{}))if(p&&p.r+(p.x||0)>0)on(p.l,v=>word(v,r,'rev'))}
    else if(r.gr)on(r.gr.t,v=>gram(v,r.id));else if(r.imp){if(ok(r.imp.date)){const v=at(r.imp.date);v.imp.push(r);tick(v)}}
    else for(const [k,l] of [['mt','meet'],['lk','link'],['cap','cap'],['rd','read'],['an','ana'],['kn','kn']])if(r[k])on(r.c,v=>{v[l].push(r);tick(v)});
  }
  PA.first=first;return ix;
}
/* ---- Thanh ngày ---- */
function pastBar(){
  const T=today(),min=addD(T,-3650);let a=[...PA.ix.values()].filter(v=>v.n).reduce((m,v)=>v.d<m?v.d:m,T);if(a<min)a=min;if(a>addD(T,-6))a=addD(T,-6); // luôn có ít nhất một tuần để kéo
  PA.ds=[];for(let d=a;d<=T;d=addD(d,1))PA.ds.push(d);if(!PA.ds.includes(PA.at))PA.at=PA.ds.filter(d=>d<T&&PA.ix.get(d)?.n).at(-1)||T;
  const mx=Math.max(4,...PA.ds.map(d=>PA.ix.get(d)?.n||0));
  $('#pastrow').innerHTML=PA.ds.map((d,i)=>{const n=PA.ix.get(d)?.n||0,x=day(d);return `<i data-d="${d}"${n?'':' class="no"'}><em>${!i||x.getDate()===1?`Thg ${x.getMonth()+1}`:''}</em><s><u style="height:${n?Math.max(14,Math.round(Math.sqrt(n/mx)*100)):0}%"></u></s><b>${x.getDate()}</b><small>${DOW[x.getDay()]}</small></i>`}).join('');
  const p=$('#pastpick');p.min=a;p.max=T;pastMark();
}
function pastMark(){ // tô ngày đang chọn, đổi tên ngày ngay khi đang kéo
  const i=PA.ds.indexOf(PA.at),row=$('#pastrow'),x=day(PA.at),v=PA.ix.get(PA.at);row.querySelector('.on')?.classList.remove('on');row.children[i]?.classList.add('on');
  const s=$('#paststrip'),far=Math.round((day(today())-x)/864e5),name=`${WDAY[x.getDay()]}, ${x.getDate()} tháng ${x.getMonth()+1}${x.getFullYear()===new Date().getFullYear()?'':` năm ${x.getFullYear()}`}`;
  $('#pasth').textContent=name;$('#pastago').textContent=far===0?'Hôm nay':far===1?'Hôm qua':`${far} ngày trước`;$('#pastpick').value=PA.at;$('#pastprev').disabled=i<=0;$('#pastnext').disabled=i>=PA.ds.length-1;
  s.setAttribute('aria-valuemax',PA.ds.length-1);s.setAttribute('aria-valuenow',i);s.setAttribute('aria-valuetext',`${name}, ${v?.n?v.n+' mục':'chưa có gì'}`);
}
function pastGo(d,quick){ // đưa thanh về ngày d
  const i=PA.ds.indexOf(d);if(i<0)return;const s=$('#paststrip'),still=quick||matchMedia('(prefers-reduced-motion:reduce),(update:slow)').matches||Math.abs(i*PA.cw-s.scrollLeft)>4000;
  if(d!==PA.at){PA.at=d;pastMark()}PA.to=d;clearTimeout(PA.tt);PA.tt=setTimeout(()=>PA.to=null,700);s.scrollTo({left:i*PA.cw,behavior:still?'auto':'smooth'});pastSoon(still?0:260);
}
const pastSoon=(ms=140)=>{clearTimeout(PA.rt);PA.rt=setTimeout(pastBody,ms)};
/* ---- Nội dung một ngày ---- */
const paN=(n,t)=>n?`${n} ${t}`:'';
const paRanges=s=>{const l=[...s].filter(Number.isFinite).sort((a,b)=>a-b),o=[];for(const n of l){const e=o.at(-1);if(e&&n<=e[1]+1)e[1]=n;else o.push([n,n])}return o.map(([a,b])=>a===b?a:`${a}–${b}`).join(', ')};
const paCut=(s,n=140)=>{const a=chars(String(s||'').replace(/\s+/g,' ').trim());return a.length>n?a.slice(0,n).join('').trimEnd()+'…':a.join('')};
const paRow=(go,id,time,title,sub,ic)=>`<li><time>${time==null?icn(ic):hm(time)}</time><button data-go="${go}" data-id="${esc(id)}"><b>${esc(title)}</b>${sub?`<small>${sub}</small>`:''}</button></li>`;
function paMore(k,l,n,f){const all=PA.all.has(k);return (all?l:l.slice(0,n)).map(f).join('')+(l.length>n&&!all?`<li class="mo"><button class="lk" data-more="${k}">Xem thêm ${l.length-n} mục</button></li>`:'')}
function pastBody(){
  if($('#pastpage').hidden)return;const v=PA.ix.get(PA.at),box=$('#pastbody'),el=$('#pastsum');
  if(!v?.n){el.textContent='';const i=PA.ds.indexOf(PA.at),has=d=>PA.ix.get(d)?.n,b=PA.ds.slice(0,i).filter(has).at(-1),a=PA.ds.slice(i+1).find(has),to=b||a;box.innerHTML=`<div id="pastno"><svg class="bun" aria-hidden="true"><use href="#i-bunny"/></svg><p>Ngày này chưa có gì được lưu.</p>${to?`<button class="btn" data-jump="${to}">Tới ${WDAY[day(to).getDay()]} ${dm(to)}</button>`:''}</div>`;return}
  const done=[...v.done.values()],fin=done.filter(o=>o.at),notes=[...v.notes.values()],bks=[...v.books.values()],ws=[...v.words.values()],neu=ws.filter(w=>w.neu),rev=ws.filter(w=>!w.neu),learn=neu.length+v.look.filter(({x})=>!vHas(x.w)).length;
  el.textContent=[paN(fin.length,'việc đã xong'),v.foc?`tập trung ${dur(v.foc)}`:'',paN(notes.length,'ghi chú'),paN(learn,'từ mới'),paN(rev.length,'từ ôn lại')].filter(Boolean).join(' · ');
  // Làm gì: xếp theo giờ trong ngày
  const todo=[...v.ev.map(t=>[t.start??-1,paRow('task',t.id,t.start,t.t,t.start==null?'Sự kiện cả ngày':`Sự kiện, ${dur(t.est)}`,'cal')]),
    ...done.map(({t,at,m})=>[at?timeOf(at):1500,t.gone?`<li><time>${icn('clock')}</time><div><b>${esc(t.t)}</b><small>Tập trung ${dur(m)}</small></div></li>`:paRow('task',t.id,at?timeOf(at):null,t.t,[at?'Đã xong':'',m?`${at?'tập':'Tập'} trung ${dur(m)}`:''].filter(Boolean).join(', '),'clock')]),
    ...v.meet.map(r=>[timeOf(r.c),paRow('meet',r.id,timeOf(r.c),r.mt.t,`Cuộc họp, dài ${mclock(r.mt.s)}`)]),...v.link.map(r=>[timeOf(r.c),`<li><time>${hm(timeOf(r.c))}</time><a href="${esc(r.lk.u)}" target="_blank" rel="noopener noreferrer"><b>${esc(r.lk.t)}</b><small>Đã lưu link</small></a></li>`]),
    ...v.imp.map(r=>[1501,paRow('imp',r.id,null,r.imp.t,'Thành tích','cup')]),...v.late.map(t=>[1502,paRow('task',t.id,null,t.t,'Dời sang ngày khác','right')])].sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  const A=todo.length?`<section><h3>Đã làm</h3><ul class="pl">${paMore('do',todo,12,x=>x)}</ul></section>`:'';
  // Viết gì
  const pg1=o=>{const l=o.n.pages.map((p,i)=>({p,i})).filter(({p})=>o.p.has(p.id));return l.length?l:[{p:o.n.pages[0],i:0}]},shots=[];
  const nh=notes.map(o=>{const l=pg1(o),later=dayOf(o.n.u)>PA.at,mind=isMind(o.n),b=D.books.get(o.n.book)?.n;
    const pic=mind?`<p class="pt">${esc(mindOutline(o.n).split('\n').slice(0,7).join('\n'))}</p>`:`<div class="ps">${l.slice(0,3).map(({p,i})=>{const t=template(p.tpl);shots.push(p);return `<button class="th" data-go="note" data-id="${esc(o.n.id)}" data-i="${i}" style="aspect-ratio:${t.w}/${t.h}" aria-label="Mở trang ${i+1} của ${esc(plainName(o.n))}"><span class="paper" style="width:${t.w}px;height:${t.h}px">${t.html}</span></button>`}).join('')}</div>`;
    return `<li class="pn"><button data-go="note" data-id="${esc(o.n.id)}" data-i="${l[0].i}"><b>${esc(plainName(o.n))}</b><small>${[o.neu?'Ghi chú mới':'Viết thêm',b?`sổ ${esc(b)}`:'',mind?'mindmap':o.p.size?`trang ${paRanges(l.map(x=>x.i+1))}`:'',later?'sau đó có sửa tiếp':''].filter(Boolean).join(', ')}</small></button>${pic}</li>`});
  const cp=v.cap.sort((a,b)=>a.c-b.c).map(r=>`<li class="pcap"><time>${hm(timeOf(r.c))}</time><div>${r.cap.x?`<p>${esc(paCut(r.cap.x,300))}</p>`:''}${capPics(r.cap)}<small>Ghi nhanh</small></div></li>`);
  const B=(v.note?`<blockquote><small>Tổng kết ngày bạn đã viết</small>${esc(v.note)}</blockquote>`:'')+(nh.length||cp.length?`<ul class="pl">${nh.join('')}${cp.join('')}</ul>`:'');
  // Học gì
  const wb=(r,sub)=>`<li><button data-go="word" data-id="${esc(r.id)}"><b lang="en">${esc(r.vo.w)}</b><small>${esc(paCut(vMean(r.vo),70))}${sub||''}</small></button></li>`,seen=new Set,look=v.look.filter(({x})=>{const k=foldS(x.w);return !seen.has(k)&&seen.add(k)&&!neu.some(w=>foldS(w.r.vo.w)===k)});
  const wl=[neu.length?`<h4>Từ mới thêm vào sổ <i>${neu.length}</i></h4><ul class="pw">${paMore('neu',neu,12,w=>wb(w.r))}</ul>`:'',look.length?`<h4>Từ đã tra trong sách <i>${look.length}</i></h4><ul class="pw">${paMore('look',look,12,({d,x})=>`<li><button data-go="book" data-id="${esc(d.id)}" data-i="${x.i}"><b lang="en">${esc(paCut(x.w,80))}</b><small>${esc(paCut(x.m,70))}</small></button></li>`)}</ul>`:'',rev.length?`<h4>Từ đã ôn <i>${rev.length}</i></h4><ul class="pw">${paMore('rev',rev,12,w=>wb(w.r))}</ul>`:''].join('');
  const bl=bks.map(o=>{const q=o.m.filter(m=>m.q||m.n),clip=o.d.type==='clip',r=clip?'':paRanges(o.p);return `<li class="pb"><button data-go="book" data-id="${esc(o.d.id)}"><b>${esc(o.d.t)}</b><small>${[clip?'Clip':o.neu?'Sách mới thêm':'Đã đọc',r?`${o.d.type==='epub'?'phần':'trang'} ${r}`:'',paN(o.m.filter(m=>m.q&&!m.pg).length,'đoạn tô')].filter(Boolean).join(', ')}</small></button>${q.slice(0,3).map(m=>`<p>${m.q?`<q style="--c:${HLC[m.c]||HLC[0]}">${esc(paCut(m.q))}</q>`:''}${m.n?`<span>${esc(paCut(m.n))}</span>`:''}</p>`).join('')}${q.length>3?`<small>và ${q.length-3} đoạn nữa trong sách</small>`:''}</li>`}).join('');
  const other=[...[...v.gram].map(([id,g])=>paRow('gram',id.slice(3),null,g.t,'Ngữ pháp'+(g.vn?`, ${esc(g.vn)}`:''),'check')),...v.read.map(r=>paRow('read',r.id,timeOf(r.c),r.rd.t,`Bài đọc${r.rd.n?`, đúng ${r.rd.ok}/${r.rd.n}`:''}`)),...v.ana.map(r=>paRow('ana',r.id,timeOf(r.c),paCut(r.an.l.map(x=>x.text).join(' '),90),'Câu đã phân tích')),...v.kn.map(r=>paRow('kn',r.id,timeOf(r.c),r.kn.t,esc(r.kn.g||'Kiến thức khác')))];
  const C=wl+(bl?`<h4>Sách và clip</h4><ul class="pl">${bl}</ul>`:'')+(other.length?`<h4>Bài học khác</h4><ul class="pl">${other.join('')}</ul>`:'');
  box.innerHTML=`<div id="pastcols">${[A,B&&`<section><h3>Đã viết</h3>${B}</section>`,C&&`<section><h3>Đã học</h3>${C}</section>`].filter(Boolean).join('')}</div>${PA.at<=PA.first?'<p class="hint">Những ngày đầu app chưa ghi nhật ký, nên ghi chú và sách chỉ hiện ở ngày tạo và ngày mở hoặc sửa gần nhất.</p>':''}`;
  $('#pastcols').querySelectorAll('.paper').forEach((e,i)=>drawPaper(e,shots[i]));
}
function renderPast(){
  if($('#pastpage').hidden)return;PA.ix=pastIndex();const c=$('#pastrow').firstElementChild;pastBar();PA.cw=$('#pastrow').firstElementChild.offsetWidth||PA.cw;pastGo(PA.at,true);pastBody();if(!c)KB.busy?.then(()=>pastChanged());
}
let paT=0;const pastChanged=()=>{if($('#pastpage').hidden)return;clearTimeout(paT);paT=setTimeout(()=>{if(PA.down)return pastChanged();const y=$('#pastpage').scrollTop;renderPast();$('#pastpage').scrollTop=y},700)};
function pastOpen(go,id,i){
  if(go==='task'){const t=D.tasks.get(id);if(t&&!t.del)editTask(t)}else if(go==='imp')editImp(D.days.get(id));else if(go==='meet'){show('meet');openMeet(id)}else if(go==='note'){show('note');openNote(id,+i||0)}
  else if(go==='book'){const d=D.docs.get(id);if(!d||d.del)return;show('note');(async()=>{if(RD.open!==d)await openDoc(id,false,true);if(+i&&RD.open===d&&(RD.doc||RD.ep))goTo(+i)})()}
  else if(go==='word')skOpen({k:'w',id});else if(go==='gram')skOpen({k:'c',gm:gmById(id)});else if(go==='kn')skOpen({k:'c',id,kn:D.days.get(id).kn});else if(go==='read'||go==='ana'){show('voc');knGo(go)}
}
function initPast(){
  for(const n of D.notes.values())pastSeen('notes',n);for(const r of D.ink.values())pastSeen('ink',r);onSave=pastLog;
  (async()=>{let m=Y.me||await meta('device').catch(()=>{});if(!m){m=Y.me||uid();await meta('device',m).catch(()=>{});}PA.me=m;pastFlush()})();
  $('#pastpage').innerHTML=`<div id="pastwrap"><header><h1>Nhìn lại</h1><label class="btn" id="pastcal">${icn('cal')}<span>Chọn ngày</span><input type="date" id="pastpick" aria-label="Chọn ngày"></label></header>
  <div id="pastdial"><button class="ib" id="pastprev" aria-label="Ngày trước">${icn('left')}</button><div id="paststrip" role="slider" tabindex="0" aria-label="Thanh ngày" aria-valuemin="0"><div id="pastrow" aria-hidden="true"></div></div><button class="ib" id="pastnext" aria-label="Ngày sau">${icn('right')}</button></div>
  <div id="pasthead" aria-live="polite"><h2 id="pasth"></h2><span id="pastago"></span><p id="pastsum"></p></div><div id="pastbody"></div></div>`;
  const s=$('#paststrip'),pick=$('#pastpick');let dn=null,moved=0;
  s.addEventListener('scroll',()=>{if($('#pastpage').hidden||!PA.ds.length)return;const d=PA.ds[Math.max(0,Math.min(PA.ds.length-1,Math.round(s.scrollLeft/PA.cw)))];if(PA.to){if(d===PA.to)PA.to=null;return}if(d!==PA.at){PA.at=d;PA.all.clear();pastMark();pastSoon()}},{passive:true});
  s.addEventListener('pointerdown',e=>{PA.to=null;moved=0;if(e.pointerType!=='mouse'||e.button)return;dn={x:e.clientX,l:s.scrollLeft};PA.down=true}); // chạm và bút thì trình duyệt tự cuộn; chuột thì kéo tay
  addEventListener('pointermove',e=>{if(!dn)return;const x=e.clientX-dn.x;moved=Math.max(moved,Math.abs(x));if(moved>4){s.classList.add('drag');s.scrollLeft=dn.l-x}});
  addEventListener('pointerup',()=>{if(!dn)return;dn=null;PA.down=false;s.classList.remove('drag');if(moved>4)pastGo(PA.at)});
  s.onclick=e=>{const d=e.target.closest('[data-d]')?.dataset.d;if(d&&moved<5){PA.all.clear();pastGo(d)}};
  s.addEventListener('wheel',e=>{if(!e.deltaX&&e.deltaY&&!e.ctrlKey){e.preventDefault();step(e.deltaY>0?1:-1)}},{passive:false});
  const step=n=>{const i=PA.ds.indexOf(PA.at)+n;if(PA.ds[i]){PA.all.clear();pastGo(PA.ds[i])}};$('#pastprev').onclick=()=>step(-1);$('#pastnext').onclick=()=>step(1);
  s.onkeydown=e=>{const n={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,PageUp:-7,PageDown:7}[e.key],end=e.key==='Home'?PA.ds[0]:e.key==='End'?PA.ds.at(-1):null;if(!n&&!end)return;e.preventDefault();if(end)pastGo(end);else{const i=Math.max(0,Math.min(PA.ds.length-1,PA.ds.indexOf(PA.at)+n));pastGo(PA.ds[i])}};
  pick.onclick=()=>{try{pick.showPicker()}catch{}};pick.onchange=()=>{const v=pick.value;if(!v)return pastMark();PA.all.clear();pastGo(v<PA.ds[0]?PA.ds[0]:v>PA.ds.at(-1)?PA.ds.at(-1):v)};
  $('#pastbody').onclick=e=>{const q=x=>e.target.closest(x);let b;if(b=q('[data-more]')){PA.all.add(b.dataset.more);return pastBody()}if(b=q('[data-jump]'))return pastGo(b.dataset.jump);if(b=q('[data-go]'))pastOpen(b.dataset.go,b.dataset.id,b.dataset.i)};
  new ResizeObserver(()=>{if($('#pastpage').hidden||!PA.ds.length)return;const w=$('#pastrow').firstElementChild?.offsetWidth;if(w&&w!==PA.cw){PA.cw=w;pastGo(PA.at,true)}if(PA.w&&Math.abs(PA.w-s.clientWidth)>40)pastSoon();PA.w=s.clientWidth}).observe(s);
}
