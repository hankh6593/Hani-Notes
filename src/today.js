// Trang Hôm nay: tiến độ, dòng thời gian, việc chính, việc cần làm, sắp tới, phân bổ thời gian, tổng kết ngày. Tổng kết tuần nằm cuối file.
let dayR='d';
const sv=i=>`<svg class="ic" aria-hidden="true"><use href="#i-${i}"/></svg>`;
const todays=()=>{const T=today(),z=day(addD(T,1)).getTime(),a=day(T).getTime();return live('tasks').filter(t=>!t.ev&&!wtOn(t)&&(t.date===T||(!t.date&&t.due===T)||(t.done&&t.doneAt>=a&&t.doneAt<z)))};
const evNext=()=>{const T=today(),n=nowMin(),z=addD(T,7);return live('tasks').filter(t=>t.ev&&t.date&&t.date>=T&&t.date<=z&&(t.date>T||t.start==null||t.start>n)).sort((a,b)=>a.date.localeCompare(b.date)||(a.start??-1)-(b.start??-1))};
const topOf=()=>{const l=(rec(today()).top||[]).map(id=>D.tasks.get(id)).filter(t=>t&&!t.del&&!wtOn(t));return l.length?{l,mine:true}:{l:openT().filter(t=>!t.date||t.date<=today()).sort((a,b)=>score(b)-score(a)).slice(0,3),mine:false}};
const bxHead=x=>x?`<header>${x}</header>`:''; // khung nhỏ: tên đã nằm ở dòng gập (src/boxes.js)
const secHead=(t,x='')=>`<header><h2>${t}</h2>${x}</header>`;
const stat=t=>`<button class="st s${prOf(t)}" data-a="st" title="Đổi trạng thái">${t.done?'Xong':t.pr?'Đang làm':'Cần làm'}</button>`;
function row(t){
  const top=(rec(today()).top||[]).includes(t.id);
  return `<li class="task ${hue(t)} ${high(t)?'urgent':''} ${t.done?'done':''}" data-id="${esc(t.id)}">${check(t)}<button class="body" data-a="edit"><span>${esc(t.t)}</span><small>${t.start!=null&&t.date===today()?`<b>${hm(t.start)}</b>`:''}${chips(t)}</small></button>${subBtn(t)}${stat(t)}${t.done?`<button class="ib cup ${impOf(t.id)?'on':''}" data-a="imp" title="Ghi thành tích" aria-label="Ghi thành tích ${esc(t.t)}">${sv('cup')}</button>`:`<button class="ib star ${top?'on':''}" data-a="star" aria-pressed="${top}" title="Việc chính hôm nay" aria-label="Chọn làm việc chính">${sv('star')}</button>${ktBtn(t,`<button class="ib" data-a="focus" title="Tập trung" aria-label="Tập trung vào ${esc(t.t)}">${sv('go')}</button>`)}`}${ktRow(t)}${subBox(t)}</li>`;
}
function renderDay(){
  if($('#daypage').hidden)return;const T=today(),d=new Date,n=nowMin(),R=rec(T),C=cfgOf(),ts=todays(),O=o3On(),cn=O?[...new Set([...topOf().l,...ts.filter(t=>t.done)])]:ts,done=cn.filter(t=>t.done).length,pc=cn.length?Math.round(done/cn.length*100):0,up=evNext(),h=d.getHours();
  const [g,e]=h<11?['Chào buổi sáng!','☀️']:h<14?['Chào buổi trưa!','🌤️']:h<18?['Chào buổi chiều!','🌤️']:['Chào buổi tối!','🌙'];
  $('#dhello').innerHTML=`<div><h1>${g} <span aria-hidden="true">${e}</span></h1><p>${['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'][d.getDay()]}, ${d.getDate()} tháng ${d.getMonth()+1}</p></div>`;
  $('#dnum').innerHTML=`<p><b>${pc}%</b><span><b>${done}/${cn.length}</b> việc đã xong</span><span>tập trung <b>${dur(focDay(T))}</b></span></p><div class="pbar" role="progressbar" aria-label="Tiến độ hôm nay" aria-valuenow="${pc}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pc}%"></i></div>`;
  const en=R.en||'',sug=en?openT().filter(t=>enOf(t)===en&&!o3Hid(t)&&(!t.date||t.date<=T)).sort((a,b)=>score(b)-score(a)).slice(0,3):[];
  $('#den').innerHTML=`${enSeg(en)}${en?`<p class="ensug"><b>Hợp với:</b> ${ENS.find(x=>x[0]===en)[2]}.${sug.length?` ${sug.map(t=>`<button class="lk" data-id="${esc(t.id)}" data-a="edit">${esc(t.t)}</button>`).join('')}`:' Chưa có việc nào loại này.'}</p>`:''}`;
  const L=leftovers(),old=openT().filter(t=>t.date&&t.date<T);
  $('#dask').hidden=!L.length;$('#dask').innerHTML=L.length?`<div><b>Còn ${L.length} việc chưa xong hôm nay</b><p>Bạn có muốn chuyển sang ngày mai không? App sẽ tìm giờ trống cho từng việc.</p><ul>${L.slice(0,4).map(t=>`<li>${esc(t.t)} <small>${dur(t.est)}</small></li>`).join('')}${L.length>4?`<li><small>và ${L.length-4} việc nữa</small></li>`:''}</ul></div><div class="acts"><button class="btn" data-a="keep">Để đó</button><button class="btn pri" data-a="late">Tìm giờ ngày mai</button></div>`:'';
  wtDraw();cdDraw();glDay();btDraw();const top=topOf();
  $('#dtop').innerHTML=secHead('Việc chính',O?'<button class="lk" data-a="o3">Đổi việc</button>':!top.mine&&top.l.length?'<button class="lk" data-a="pin">Chọn các việc này</button>':'')+(top.l.length?`${top.mine?'':'<p class="hint">App gợi ý theo hạn và ưu tiên.</p>'}<ol>${top.l.map(t=>`<li class="${t.done?'done':''}" data-id="${esc(t.id)}">${check(t)}<button data-a="edit"><strong>${esc(t.t)}</strong><small>${dur(t.est)}${t.due?` · hạn ${rel(t.due)}`:''}${subN(t)?` · ${subTag(t)}`:''}</small>${ktLine(t)}</button>${t.done?'':ktBtn(t,`<button class="ib" data-a="focus" title="Tập trung" aria-label="Tập trung vào ${esc(t.t)}">${sv('go')}</button>`)}</li>`).join('')}</ol>${o3Fin(top.l)}`:'<p class="empty">Bấm ngôi sao cạnh một việc để chọn, tối đa 3 việc.</p>');
  // dòng thời gian
  const day0=timed(T).sort((a,b)=>a.start-b.start||b.est-a.est),all=live('tasks').filter(t=>t.date===T&&t.start==null&&t.ev);let c=C.ws,o='',now=false;const N=()=>{if(!now){now=true;o+=`<li class="now"><time>${hm(n)}</time><span>Bây giờ</span></li>`}};
  const gap=(a,b)=>{if(n>=a&&n<b){if(n-a>=30)o+=`<li class="gap past"><time>${hm(a)}</time><span>Trống ${dur(n-a)}</span></li>`;N();a=up15(n)}else if(n<a)N();if(b-a>=30)o+=b<=n?`<li class="gap past"><time>${hm(a)}</time><span>Trống ${dur(b-a)}</span></li>`:`<li class="gap"><time>${hm(a)}</time><button data-gap="${a}" data-len="${b-a}">Trống ${dur(b-a)}<span>${sv('plus')}</span></button></li>`};
  day0.forEach((t,i)=>{if(t.start>c)gap(c,t.start);else if(n<t.start)N();const z=t.start+t.est,on=n>=t.start&&n<z,cl=day0.some((x,j)=>j!==i&&x.start<z&&x.start+x.est>t.start);if(on)now=true;o+=`<li class="it ${t.ev?'evt':''} ${t.done||(t.ev&&z<=n)?'done':''} ${on?'on':''} a${areaOf(t)}" data-id="${esc(t.id)}"><time>${hm(t.start)}</time><div>${t.ev?'':check(t)}<button data-a="edit"><strong>${esc(t.t)}</strong><small>${on?'<b>Đang diễn ra</b> ':''}${hm(t.start)} – ${hm(Math.min(1440,z))}${t.ev?' · sự kiện':subN(t)?` · ${subTag(t)}`:''}${cl?' <b class="late">trùng giờ</b>':''}</small></button>${apBtn(t,'ib apd')}${t.done?'':ktBtn(t,t.ev?'':`<button class="ib" data-a="focus" title="Tập trung" aria-label="Tập trung vào ${esc(t.t)}">${sv('go')}</button>`)}</div></li>`;c=Math.max(c,z)});
  if(c<C.we)gap(c,C.we);N();
  $('#dline').innerHTML=secHead('Lịch trình hôm nay','<button class="lk" data-a="urgent">Có việc đột xuất</button>')+all.map(t=>`<p class="alld" data-id="${esc(t.id)}"><button data-a="edit">Cả ngày: ${esc(t.t)}</button></p>`).join('')+`<ol>${o}</ol>`;
  const op=ts.filter(t=>!t.done).sort((a,b)=>score(b)-score(a)),dn=ts.filter(t=>t.done).sort((a,b)=>b.doneAt-a.doneAt);
  const un=openT().filter(t=>!t.date&&!ts.includes(t)).sort((a,b)=>score(b)-score(a)).slice(0,30);
  const kp=subKeep(),ct=n=>O?'':` (${n})`,body=({old,op,un,dn})=>(old.length?`<h3>Còn từ hôm trước <button class="lk" data-a="rollall">Chuyển về hôm nay</button></h3><ul>${old.map(row).join('')}</ul>`:'')+(op.length?`${old.length?'<h3>Hôm nay</h3>':''}<ul>${op.map(row).join('')}</ul>`:O?'':`<p class="empty">${dn.length?'Hôm nay xong hết rồi!':'Chưa có việc nào cho hôm nay. Thêm ở ô phía trên, hoặc bấm Lên kế hoạch để lấy từ danh sách.'}</p>`)+(un.length?`<details class="un" ${cal.showUn?'open':''}><summary>Chưa xếp lịch${ct(un.length)}</summary><ul>${un.map(t=>row(t).replace(stat(t),'<button class="st" data-a="today">Hôm nay</button>')).join('')}</ul></details>`:'')+(dn.length?`<details ${cal.showDone2?'open':''}><summary>Đã xong${ct(dn.length)}</summary><ul>${dn.map(row).join('')}</ul></details>`:'');
  const li={old,op,un,dn};$('#dlist').innerHTML=O?o3List(li,body):body(li);o3Btn();
  const dt=$('#dlist details:not(.un):not(.o3k)'),du=$('#dlist .un'),dk=$('#dlist .o3k');if(dk)dk.ontoggle=()=>cal.showKho=dk.open;if(dt)dt.ontoggle=()=>cal.showDone2=dt.open;if(du)du.ontoggle=()=>cal.showUn=du.open;kp();
  $('#dup').innerHTML=bxHead(`${mailStale()?'<button class="lk" data-a="gcal">Cập nhật Google Lịch</button>':''}<button class="lk" data-a="newev">Thêm sự kiện</button>`)+(up.length?`<ul class="ups">${up.filter((t,i)=>!t.rid||up.findIndex(x=>x.rid===t.rid)===i).slice(0,5).map(t=>`<li data-id="${esc(t.id)}"><button data-a="edit"><time>${t.date===T?'Hôm nay':t.date===addD(T,1)?'Mai':rel(t.date)}${t.start!=null?` ${hm(t.start)}`:''}</time><strong>${esc(t.t)}</strong></button>${apBtn(t,'ib apd')}</li>`).join('')}</ul>`:'<p class="empty">Không có sự kiện nào trong 7 ngày tới.</p>');
  $('#dtime').innerHTML=bxHead(`<div class="seg">${[['d','Hôm nay'],['w','Tuần này']].map(([k,v])=>`<button data-dr="${k}" aria-pressed="${dayR===k}">${v}</button>`).join('')}</div>`)+timeBars(dayR==='d'?[T]:Array.from({length:7},(_,i)=>addD(monday(T),i)))+`<button class="lk" data-a="hours">Ngày của bạn: ${hm(C.ws)} – ${hm(C.we)}</button>`;
  const w=weekStat(monday(T)),wd=d.getDay();
  if(!$('#dweek .newg input')?.value)$('#dweek').innerHTML=`<p>Xong <b>${w.done.length}</b> việc, tập trung <b>${dur(w.foc)}</b>.${wd===0||wd===6?' Cuối tuần rồi, xem lại một chút nhé.':''}</p>${goalList(w)}<button class="btn ${wd===0||wd===6?'pri':''}" data-a="week">Tổng kết tuần</button>`;
  const dl=live('tasks').filter(t=>t.dl?.includes(T)).length;$('#dsum').textContent=cn.length||focDay(T)?`Bạn đã xong ${done}/${cn.length} việc, tập trung ${dur(focDay(T))}${dl?`, dời ${dl} việc`:''}.`:'Hôm nay chưa ghi nhận việc nào.';
  if(document.activeElement!==$('#dnote'))$('#dnote').value=R.note||'';bxDraw();
}
function timeBars(ds){
  const l=live('tasks').filter(t=>t.date&&ds.includes(t.date)),C=cfgOf(),g=AREAS.map(([k,n])=>[k,n,l.filter(t=>areaOf(t)===k).reduce((s,t)=>s+t.est,0)]),free=ds.reduce((s,d)=>s+Math.max(0,C.we-C.ws-l.filter(t=>t.date===d).reduce((a,t)=>a+t.est,0)),0),r=[...g,['f','Còn trống',free]],mx=Math.max(1,...r.map(x=>x[2]));
  return `<div class="tbars">${r.map(([k,n,m])=>`<div class="tbr"><span>${n}</span><div><i class="a${k}" style="width:${m/mx*100}%"></i></div><b>${dur(m)}</b></div>`).join('')}</div>`;
}
/* ---- Tổng kết tuần ---- */
let wkAt=null;
function weekStat(m){
  const ds=Array.from({length:7},(_,i)=>addD(m,i)),z=addD(m,7),a=day(m).getTime(),b=day(z).getTime(),all=live('tasks').filter(t=>!t.ev),inW=d=>d&&d>=m&&d<z;
  const done=all.filter(t=>t.done&&t.doneAt>=a&&t.doneAt<b),late=all.filter(t=>(t.dl||[]).some(inW)),plan=all.filter(t=>!wtOn(t)&&(inW(t.date)&&t.date<=today())||late.includes(t)),ok=plan.filter(t=>t.done&&t.doneAt<b);
  const F=ds.map(focDay),tops=ds.flatMap(d=>(rec(d).top||[]).map(id=>D.tasks.get(id))).filter((t,i,l)=>t&&!t.del&&l.indexOf(t)===i),goals=rec('w'+m).goals||[];
  return {m,ds,done,late,plan,ok,pct:plan.length?Math.round(ok.length/plan.length*100):null,F,foc:F.reduce((s,x)=>s+x,0),by:ds.map(d=>done.filter(t=>iso(new Date(t.doneAt))===d).length),tops,goals};
}
const goalList=w=>`<ul class="goals" data-w="${w.m}">${w.goals.map((g,i)=>`<li><label><input type="checkbox" data-gi="${i}" ${g.d?'checked':''}><span>${esc(g.t)}</span></label><button class="ib" data-gx="${i}" aria-label="Bỏ mục tiêu này">×</button></li>`).join('')}</ul><form class="newg" data-w="${w.m}"><input placeholder="Thêm mục tiêu tuần" aria-label="Thêm mục tiêu tuần" autocomplete="off"><button class="add" aria-label="Thêm">${sv('plus')}</button></form>`;
function tips(w){
  const o=[],many=w.late.filter(t=>!t.done&&(t.delays||0)>=2),n=w.ds.filter(d=>d<=today()).length,avg=Math.round(w.done.length/n*10)/10;
  if(w.pct!=null&&w.pct<60)o.push(`Bạn làm được ${w.pct}% kế hoạch. Tuần tới thử xếp khoảng ${Math.max(1,Math.round(avg))} việc mỗi ngày, vừa với sức tuần này.`);
  if(many.length)o.push(`"${many[0].t}" đã dời ${many[0].delays} lần. Thử chia thành các bước nhỏ, hoặc bỏ hẳn nếu không còn cần.`);
  const over=w.done.filter(t=>focOf(t.id)>t.est*1.3);if(over.length)o.push(`"${over[0].t}" mất ${dur(focOf(over[0].id))} thay vì ${dur(over[0].est)}. Việc tương tự nên để dư giờ hơn.`);
  if(!w.foc&&w.done.length)o.push('Tuần này chưa có giờ tập trung nào. Thử một hiệp 25 phút cho việc chính mỗi sáng.');
  else if(w.foc){const i=w.F.indexOf(Math.max(...w.F));o.push(`Bạn tập trung nhiều nhất vào ${DOW[day(w.ds[i]).getDay()]} (${dur(w.F[i])}). Xếp việc khó vào ngày này.`)}
  if(!live('tasks').some(t=>w.ds.includes(t.date)&&areaOf(t)==='x'))o.push('Chưa có buổi vận động nào trong lịch tuần này.');
  if(w.pct!=null&&w.pct>=85)o.push(`Hoàn thành ${w.pct}% kế hoạch, nhịp này đang hợp với bạn.`);return o.slice(0,4);
}
function drawWeek(){
  const w=weekStat(wkAt),mx=Math.max(1,...w.F),li=(l,f)=>`<ul class="wl">${l.map(f).join('')}</ul>`,hit=w.tops.filter(t=>t.done),gd=w.goals.filter(g=>g.d),T=tips(w);
  $('#wkh').textContent=`${dm(w.ds[0])} – ${dm(w.ds[6])}`;$('#wknext').disabled=addD(wkAt,7)>today();
  $('#wkb').innerHTML=`<div class="tiles"><div><b>${w.done.length}</b>việc đã xong</div><div><b>${dur(w.foc)}</b>tập trung</div><div><b>${w.pct==null?'–':w.pct+'%'}</b>kế hoạch hoàn thành</div><div><b>${w.late.length}</b>việc bị dời</div></div>
  <section><h3>Thời gian tập trung từng ngày</h3><div class="wbars">${w.ds.map((d,i)=>`<div title="${dur(w.F[i])}, xong ${w.by[i]} việc"><small>${w.F[i]?dur(w.F[i]):''}</small><i style="height:${Math.max(w.F[i]?4:1,w.F[i]/mx*90)}px"></i><span>${DOW[day(d).getDay()]}</span></div>`).join('')}</div></section>
  <section><h3>Mục tiêu đã đạt được</h3>${hit.length||gd.length?li([...gd.map(g=>g.t),...hit.map(t=>t.t)],t=>`<li class="yes">${esc(t)}</li>`):'<p class="empty">Chưa có. Mục tiêu tuần và việc chính đã xong sẽ hiện ở đây.</p>'}</section>
  <section><h3>Mục tiêu của tuần</h3>${goalList(w)}</section>
  <section><h3>Việc bị trì hoãn</h3>${w.late.length?li(w.late.slice(0,12),t=>`<li>${esc(t.t)} <small>${t.done?'đã xong':`dời ${t.delays} lần`}</small></li>`):'<p class="empty">Không dời việc nào.</p>'}</section>
  <section><h3>Thời gian trong lịch</h3>${timeBars(w.ds)}</section><section><h3>Gợi ý cho tuần tới</h3>${T.length?li(T,t=>`<li>${esc(t)}</li>`):'<p class="empty">Dùng thêm vài ngày nữa rồi app sẽ có gợi ý.</p>'}</section>`;
}
function goalEvents(el,redraw){
  const g=(k,f)=>{const r=rec('w'+k);r.goals=structuredClone(r.goals||[]);f(r.goals);save('days',r);redraw()};
  el.addEventListener('submit',e=>{const f=e.target.closest('.newg');if(!f)return;e.preventDefault();const v=f.querySelector('input').value.trim();if(!v)return;f.querySelector('input').value='';g(f.dataset.w,l=>l.push({t:v,d:false}));el.querySelector('.newg input')?.focus()});
  el.addEventListener('change',e=>{const i=e.target.dataset.gi;if(i!=null)g(e.target.closest('[data-w]').dataset.w,l=>l[i].d=e.target.checked)});
  el.addEventListener('click',e=>{const b=e.target.closest('[data-gx]');if(b)g(b.closest('[data-w]').dataset.w,l=>l.splice(+b.dataset.gx,1))});
}
function star(t){const r=rec(today()),l=[...(r.top||[])].filter(id=>{const x=D.tasks.get(id);return x&&!x.del&&!wtOn(x)}),i=l.indexOf(t.id);if(i>=0)l.splice(i,1);else if(l.filter(id=>!D.tasks.get(id).done).length>=3)return o3On()?toast('Đã đủ 3 việc chính.',null,['Đổi việc',o3Open]):toast('Đã đủ 3 việc chính. Bỏ bớt một việc rồi chọn thêm nhé.');else l.push(t.id);r.top=l;save('days',r);renderDay();if(i<0&&o3On())toast(`Đã đưa "${t.t}" lên Việc chính`,()=>star(t))}
function initDay(){
  const p=$('#daypage');goalEvents(p,renderDay);goalEvents($('#wkdlg'),()=>{drawWeek();renderDay()});
  $('#dplan').onclick=()=>planDay();$('#dadd').innerHTML=$('#add').innerHTML.replace(/ id="new?\w*"| id="duet"/g,'');$('#dadd').t.placeholder='Thêm việc cho hôm nay';quickAdd($('#dadd'),today);
  $('#dnote').oninput=e=>{const r=rec(today());r.note=e.target.value;save('days',r)};
  p.addEventListener('click',e=>{
    const q=s=>e.target.closest(s);let b;if(b=q('[data-en]'))return setEn(b.dataset.en);if(b=q('[data-dr]')){dayR=b.dataset.dr;return renderDay()}
    if(b=q('[data-gap]'))return editTask(newTask({date:today(),start:+b.dataset.gap,est:Math.min(60,+b.dataset.len)}));
    const a=q('[data-a]')?.dataset.a,t=D.tasks.get(q('[data-id]')?.dataset.id);
    if(a==='o3')return o3Open();if(a==='o3off')return o3Off();if(a==='o3more'){O3.more=true;return renderDay()}
    if(a==='rollall'){const l=openT().filter(t=>t.date&&t.date<today());return change(l,`Đã dời ${l.length} việc sang hôm nay`,t=>{t.date=today();t.start=null;wasDelayed(t)})}
    if(a==='pin'){const r=rec(today());r.top=topOf().l.map(t=>t.id);save('days',r);return renderDay()}if(a==='late')return askLate(leftovers());if(a==='keep'){const r=rec(today());r.keep=[...(r.keep||[]),...leftovers().map(t=>t.id)];save('days',r);return renderDay()}
    if(a==='urgent')return openUrgent();if(a==='gcal')return pullGoogle(true);if(a==='newev')return editTask(newTask({ev:true,date:today(),start:Math.min(1380,up15(nowMin())),est:60}));if(a==='week'){wkAt=monday(today());drawWeek();return $('#wkdlg').showModal()}if(a==='hours')return fuSet();
    if(!t||subClick(e,t))return;if(a==='done')return toggleDone(t);if(a==='wasked')return wtAsked(t);if(a==='wgot')return wtGot(t);if(a==='ap')return apOpen(t.id);if(a==='kit')return ktStart(t.id);if(a==='star')return star(t);if(a==='imp')return impFrom(t);if(a==='today')return change([t],`Đã chuyển "${t.t}" vào hôm nay`,t=>{t.date=today();t.start=null});if(a==='focus')return startFocus(t);if(a==='st')return change([t],'',t=>setPr(t,t.done?'0':t.pr?'2':'1'));if(a==='edit')editTask(t);
  });
  $('#wkprev').onclick=()=>{wkAt=addD(wkAt,-7);drawWeek()};$('#wknext').onclick=()=>{wkAt=addD(wkAt,7);drawWeek()};$('#wkx').onclick=()=>$('#wkdlg').close();$('#hx').onclick=()=>$('#hdlg').close();
  $('#hform').onsubmit=e=>{e.preventDefault();const f=e.target,m=v=>{const [h,n]=v.split(':').map(Number);return h*60+n},a=m(f.ws.value||'08:00'),z=m(f.we.value||'22:00');if(z-a<60)return toast('Giờ kết thúc phải sau giờ bắt đầu ít nhất 1 giờ.');const r=rec('cfg');r.cfg={...cfgOf(),ws:a,we:z,lu:f.lu.checked?1:0,fu:f.fu.checked?1:0,mx:f._mx||360};save('days',r);$('#hdlg').close();renderDay()};
}
