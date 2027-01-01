const HH=56,$=s=>document.querySelector(s),pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const day=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>iso(new Date);
const addD=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return iso(d)};
const monday=s=>addD(s,-((day(s).getDay()+6)%7));
const hm=m=>`${pad(Math.floor(m/60))}:${pad(m%60)}`;
const DOW=['CN','T2','T3','T4','T5','T6','T7'];
const dm=s=>{const d=day(s);return `${d.getDate()}/${d.getMonth()+1}`};
const rel=s=>s===today()?'hôm nay':s===addD(today(),1)?'mai':s===addD(today(),-1)?'hôm qua':`${DOW[day(s).getDay()]} ${dm(s)}`;
const dur=m=>m<60?m+' phút':m%60?`${Math.floor(m/60)}g${pad(m%60)}`:m/60+' giờ';
const cal={view:innerWidth<760?'day':'week',at:today(),sort:'urgent'};
let toastT;
function toast(msg,undo,more){
  const t=$('#toast');t.classList.remove('ful');t.onclick=null;t.innerHTML=`${/^Đã xong/.test(msg)?'<svg class="bun glad" aria-hidden="true"><use href="#i-bunny"/></svg>':''}<span>${esc(msg)}</span>${undo?'<button>Hoàn tác</button>':''}${more?`<button>${more[0]}</button>`:''}`;(document.querySelector('dialog[open]')||document.body).append(t);t.hidden=false;
  if(undo)t.querySelector('button').onclick=()=>{undo();t.hidden=true};if(more)t.querySelector('button:last-child').onclick=()=>{t.hidden=true;more[1]()};clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,7000);
}
const refresh=()=>{if(!$('#calpage').hidden)renderCal();renderPlans();renderDay();renderImp();ktBar();if(!$('#meetpage').hidden)drawMeet()};
const high=t=>!!t.urgent||t.pri>0;
function change(ts,msg,fn,more,quiet){ // sửa nhiều task cùng lúc, có hoàn tác
  const old=ts.map(t=>structuredClone(t));ts.forEach(t=>{fn(t);save('tasks',t)});refresh();
  const e=ts.length===1&&ts[0];if(e&&e.ev&&!e.del&&e.start!=null&&(old[0].start!==e.start||old[0].date!==e.date||old[0].est!==e.est)&&askClash(e))return; // sự kiện vừa đổi giờ: hỏi xếp lại việc bị vướng
  const back=()=>{old.forEach(o=>{o.u=D.tasks.get(o.id)?.u||0;save('tasks',o)});refresh()};if(!quiet&&fuAsk(ts.filter((t,i)=>t.date&&t.date!==old[i].date),msg,back,old))return;
  if(msg)toast(msg,back,more);
}
function delay(t){
  if(rpNext(t)&&!t.stop)return change([t],`Mai đã có lượt mới của "${t.t}", nên app bỏ lượt này`,t=>{t.del=1});const base=t.date||t.due||today(),next=addD(base<today()?today():base,1);
  change([t],`Đã dời "${t.t}" sang ${rel(next)}`,t=>{if(t.date)t.date=next;else t.due=next;wasDelayed(t)});
}
const toggleDone=t=>change([t],t.done?'':`Đã xong "${t.t}"`,t=>{t.done=!t.done;t.doneAt=t.done?Date.now():null},!t.done&&impWorthy(t)&&!impOf(t.id)?['Ghi thành tích',()=>impFrom(t)]:null);
const isLate=t=>!t.done&&!t.ev&&t.due&&(t.date?t.date>t.due:t.due<today());
function chips(t){
  let s=wtTag(t);s+=planDot(t)+priTag(t);if(t.due)s+=`<b class="${isLate(t)?'late':''}">Hạn ${rel(t.due)}</b>`;
  s+=`<b>${dur(t.est)}</b>`;{const r=ruleOf(t);if(r)s+=`<b>Lặp: ${rpText(r.rp)}</b>`}if(t.rem!=null)s+='<b>Có nhắc</b>';if(t.delays)s+=`<b>Đã dời ${t.delays} lần</b>`;s+=(t.tags||[]).map(x=>`<b>#${esc(x)}</b>`).join('');return s;
}
const I={grip:'<svg viewBox="0 0 12 20"><g fill="currentColor"><circle cx="3" cy="4" r="1.6"/><circle cx="9" cy="4" r="1.6"/><circle cx="3" cy="10" r="1.6"/><circle cx="9" cy="10" r="1.6"/><circle cx="3" cy="16" r="1.6"/><circle cx="9" cy="16" r="1.6"/></g></svg>'};
const check=t=>`<button class="ck ${t.done?'on':''}" data-a="done" aria-label="${t.done?'Bỏ đánh dấu xong':'Đánh dấu xong'}"></button>`;
const item=t=>`<li class="task ${hue(t)} ${high(t)?'urgent':''} ${t.done?'done':''}" data-id="${esc(t.id)}"><span class="grip" title="Kéo vào lịch">${I.grip}</span>${check(t)}<button class="body" data-a="edit"><span>${esc(t.t)}</span><small>${t.date&&t.date<today()&&!t.done?`<b class="late">Lịch ${rel(t.date)}</b>`:''}${chips(t)}</small></button>${subBtn(t)}${t.done||wtOn(t)?'':'<button class="next" data-a="delay">Mai</button>'}${ktRow(t)}${ktBtn(t)}${subBox(t)}</li>`;
function greet(){
  const l=live('tasks').filter(t=>!t.ev&&!wtOn(t)&&t.date===today()),n=l.filter(t=>!t.done).length,d=new Date;
  $('#hiday').textContent=`${['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'][d.getDay()]}, ${d.getDate()} tháng ${d.getMonth()+1}`;
  $('#hitext').textContent=n?`Hôm nay còn ${n} việc`:l.length?'Hôm nay xong hết rồi!':'Hôm nay chưa có việc';$('.hi').classList.toggle('glad',!n&&l.length>0);
}
function renderTodo(){
  greet();
  const ts=live('tasks').filter(t=>(!t.ev||!t.date)&&!wtOn(t)),wl=wtAll(),big='9999';
  const now=ts.filter(t=>!t.done&&t.date===today()&&t.start==null),open=ts.filter(t=>!t.done&&!t.date),over=ts.filter(t=>!t.done&&t.date&&t.date<today());
  const by={urgent:(a,b)=>high(b)-high(a)||(a.due||big).localeCompare(b.due||big)||a.c-b.c,
    due:(a,b)=>(a.due||big).localeCompare(b.due||big)||high(b)-high(a)||a.c-b.c,est:(a,b)=>a.est-b.est||a.c-b.c}[cal.sort];
  open.sort(by);now.sort(by);over.sort((a,b)=>a.date.localeCompare(b.date));
  const done=ts.filter(t=>t.done).sort((a,b)=>b.doneAt-a.doneAt);
  const kp=subKeep();$('#list').innerHTML=(over.length?`<h3>Còn từ hôm trước <button data-a="rollall">Chuyển về hôm nay</button></h3><ul>${over.map(item).join('')}</ul>`:'')+
   (now.length?`<h3>Hôm nay, chưa có giờ</h3><ul>${now.map(item).join('')}</ul>`:'')+
   (open.length?`${over.length||now.length?'<h3>Chưa xếp lịch</h3>':''}<ul>${open.map(item).join('')}</ul>`:now.length?'':`<p class="empty">${ts.length?'Không còn việc nào chờ xếp lịch.':'Thêm việc ở ô phía trên, rồi kéo vào lịch để chọn giờ làm.'}</p>`)+
   (wl.length?`<details class="wl2" ${cal.showWait?'open':''}><summary>Đang chờ (${wl.length})</summary><ul>${wl.map(item).join('')}</ul></details>`:'')+
   (done.length?`<details class="dn" ${cal.showDone?'open':''}><summary>Đã xong (${done.length})</summary><ul>${done.slice(0,30).map(item).join('')}</ul></details>`:'');
  const d=$('#list .dn'),dw=$('#list .wl2');if(d)d.ontoggle=()=>cal.showDone=d.open;if(dw)dw.ontoggle=()=>cal.showWait=dw.open;kp();
}
function layout(ts){ // chia cột cho các việc trùng giờ
  ts.sort((a,b)=>a.start-b.start||b.est-a.est);let group=[],end=-1;const out=[];
  const close=()=>{const n=Math.max(0,...group.map(g=>g.c+1));group.forEach(g=>g.n=n);group=[]};
  for(const t of ts){const s=t.start,e=s+Math.max(t.est,25);if(s>=end)close();
    const used=new Set(group.filter(g=>g.e>s).map(g=>g.c));let c=0;while(used.has(c))c++;const g={t,s,e,c};group.push(g);out.push(g);end=Math.max(end,e)}
  close();return out;
}
const days=()=>cal.view==='day'?[cal.at]:Array.from({length:7},(_,i)=>addD(monday(cal.at),i));
const hue=t=>{let h=0;for(const c of t.rid||t.id)h=(h*31+c.charCodeAt(0))%997;return 'h'+h%4}; // màu cố định theo từng việc
const span=(a,b)=>`${hm(a)}<span> – ${hm(Math.min(1440,b))}</span>`;
const cls=t=>`${hue(t)} ${t.ev?'evt':''} ${high(t)?'urgent':''} ${t.done?'done':''} ${isLate(t)?'islate':''}`;
const chip=t=>`<div class="chip ${cls(t)}" data-id="${esc(t.id)}" tabindex="0" role="button">${t.start!=null?`<i>${hm(t.start)}</i> `:''}${esc(t.t)}</div>`;
const amTag=(d,full)=>{const o=amOf(d),x=`${o.d}/${o.m}${o.r?' nhuận':''}`;return `<em class="${o.d===1||o.d===15?'am1':''}" title="${x} âm lịch" aria-label="${x} âm lịch">${full?`${x} âm`:o.d===1?`1/${o.m}${o.r?'N':''}`:o.d}</em>`}; // mùng 1 và rằm tô đậm
let lastKey='';
function renderCal(){
  renderTodo();const ts=live('tasks').filter(t=>t.date),box=$('#cal');
  document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===cal.view));
  const at=day(cal.at);
  if(cal.view==='month'){
    $('#when').textContent=`Tháng ${at.getMonth()+1}, ${at.getFullYear()}`;
    const first=monday(iso(new Date(at.getFullYear(),at.getMonth(),1))),last=iso(new Date(at.getFullYear(),at.getMonth()+1,0));
    let h='<div class="month">'+[1,2,3,4,5,6,0].map(i=>`<b class="mh">${DOW[i]}</b>`).join('');
    for(let d=first,i=0;d<=last||i%7;d=addD(d,1),i++){
      const l=ts.filter(t=>t.date===d).sort((a,b)=>(a.start??-1)-(b.start??-1));
      h+=`<div class="mcell ${d===today()?'today':''} ${day(d).getMonth()!==at.getMonth()?'dim':''}" data-d="${d}"><button data-day="${d}">${day(d).getDate()}</button>${amTag(d)}${l.slice(0,3).map(chip).join('')}${l.length>3?`<button class="more" data-day="${d}">${l.length-3} việc nữa</button>`:''}</div>`}
    box.innerHTML=h+'</div>';lastKey='';ciPlace();return;
  }
  const ds=days(),old=$('#grid')?.scrollTop,key=cal.view;
  $('#when').textContent=cal.view==='day'?`${DOW[at.getDay()]}, ${dm(cal.at)}/${at.getFullYear()}`:day(ds[0]).getMonth()===day(ds[6]).getMonth()?`${day(ds[0]).getDate()} – ${day(ds[6]).getDate()} tháng ${day(ds[6]).getMonth()+1}`:`${dm(ds[0])} – ${dm(ds[6])}`;
  const col=`style="grid-template-columns:52px repeat(${ds.length},minmax(0,1fr))"`;
  box.innerHTML=`<div id="grid"><div class="heads" ${col}><span></span>${ds.map(d=>`<button class="${d===today()?'today':''}" data-day="${d}"><span>${DOW[day(d).getDay()]}</span><b>${day(d).getDate()}</b>${amTag(d,ds.length<2)}</button>`).join('')}
   <small>Cả ngày</small>${ds.map(d=>`<div class="allday" data-d="${d}">${ts.filter(t=>t.date===d&&t.start==null).map(chip).join('')}</div>`).join('')}</div>
   <div class="hours" ${col}><div class="gut">${Array.from({length:23},(_,i)=>`<small style="top:${(i+1)*HH}px">${pad(i+1)}:00</small>`).join('')}</div>
   ${ds.map(d=>`<div class="col ${d===today()?'today':''}" data-d="${d}">${layout(ts.filter(t=>t.date===d&&t.start!=null)).map(g=>`<div class="ev ${cls(g.t)} ${g.t.est<45?'short':''}" tabindex="0" role="button" data-id="${esc(g.t.id)}" style="top:${g.s/60*HH}px;height:${Math.max(g.t.est,25)/60*HH-2}px;left:${g.c/g.n*100}%;width:calc(${100/g.n}% - 3px)">${g.t.ev?'':check(g.t)}<strong style="-webkit-line-clamp:${Math.max(1,Math.floor((Math.max(g.t.est,25)/60*HH-20)/17))}">${esc(g.t.t)}</strong><small>${span(g.s,g.s+g.t.est)}${subN(g.t)?` · ${subTag(g.t)}`:''}${wtOn(g.t)?` · chờ ${esc(g.t.wait.w)}`:''}</small>${g.t.done||g.t.ev?'':'<button class="next" data-a="delay" title="Dời sang hôm sau">Mai</button>'}${g.n>1&&ds.length>1?'':apBtn(g.t)}<span class="rs"></span></div>`).join('')}</div>`).join('')}</div></div>`;
  $('#grid').scrollTop=key===lastKey&&old!=null?old:Math.max(0,(Math.min(new Date().getHours(),15)-1.5))*HH;lastKey=key;nowLine();ciPlace();
}
function nowLine(){
  $('#now')?.remove();const c=document.querySelector('.col.today');if(!c)return;const n=new Date,e=document.createElement('div');e.id='now';e.style.top=(n.getHours()*60+n.getMinutes())/60*HH+'px';c.append(e);
}
let shownDay=today();
setInterval(()=>{if(today()!==shownDay&&!drag){shownDay=today();rpFill();renderCal();renderDay()}else{nowLine();if(!document.querySelector('dialog[open]')&&!$('#daypage').contains(document.activeElement?.closest('input,textarea')))renderDay()}},60000);
setInterval(remind,20000);

/* Kéo thả bằng pointer events: chạy với chuột, ngón tay và bút */
let drag=null,swallow=0;
const snap=m=>Math.round(m/15)*15;
function dragDown(e){
  if(e.button)return;const el=e.target.closest('[data-id]');if(!el||e.target.closest('.ck,.next,.sub,.sbt,.apb,.ktgo'))return;
  if(e.pointerType!=='mouse'&&el.classList.contains('task')&&!e.target.closest('.grip'))return;
  const t=D.tasks.get(el.dataset.id);if(!t||t.done)return;const r=el.getBoundingClientRect();
  drag={t,el,x:e.clientX,y:e.clientY,id:e.pointerId,mode:e.target.closest('.rs')?'size':'move',off:el.classList.contains('ev')?e.clientY-r.top:12,on:0};
}
function dragMove(e){
  if(!drag||e.pointerId!==drag.id)return;const g=drag;g.cx=e.clientX;g.cy=e.clientY;
  if(!g.on){if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<6)return;g.on=1;document.body.classList.add('dragging');g.el.classList.add('lift');
    if(g.mode==='move'){g.ghost=document.createElement('div');g.ghost.className='ghost';g.ghost.textContent=g.t.t;document.body.append(g.ghost)}
    g.tick=setInterval(()=>{const b=$('#grid');if(!b)return;const r=b.getBoundingClientRect();if(g.cx<r.left||g.cx>r.right)return;if(g.cy>r.bottom-40)b.scrollTop+=10;else if(g.cy<r.top+110&&g.cy>r.top+60)b.scrollTop-=10;else return;dragTo()},30)}
  e.preventDefault();dragTo();
}
function dragTo(){
  const g=drag;
  if(g.mode==='size'){const c=g.el.parentElement.getBoundingClientRect();g.est=Math.min(1440-g.t.start,Math.max(15,snap((g.cy-c.top)/HH*60)-g.t.start));g.el.style.height=g.est/60*HH-2+'px';g.el.querySelector('small').innerHTML=span(g.t.start,g.t.start+g.est);return}
  g.ghost.style.transform=`translate(${g.cx+10}px,${g.cy+8}px)`;
  document.querySelectorAll('.over').forEach(x=>x.classList.remove('over'));$('#drop')?.remove();g.to=null;
  const z=document.elementFromPoint(g.cx,g.cy)?.closest('.heads,.col,.allday,.mcell,#todo');if(!z)return;
  if(z.id==='todo'){if(g.t.date){z.classList.add('over');g.to={list:1}}return}
  if(!z.dataset.d)return;
  if(z.classList.contains('col')){
    const s=Math.max(0,Math.min(1440-15,snap((g.cy-g.off-z.getBoundingClientRect().top)/HH*60)));g.to={d:z.dataset.d,s};
    const p=document.createElement('div');p.id='drop';p.textContent=hm(s);p.style.cssText=`top:${s/60*HH}px;height:${Math.max(25,Math.min(g.t.est,1440-s))/60*HH-2}px`;z.append(p);
  }else{z.classList.add('over');g.to={d:z.dataset.d,s:z.classList.contains('mcell')?g.t.start??null:null}}
}
function dragEnd(e,cancel){
  if(!drag||(e&&e.pointerId!==drag.id))return;const g=drag;drag=null;if(!g.on)return;swallow=Date.now();
  clearInterval(g.tick);g.ghost?.remove();$('#drop')?.remove();document.body.classList.remove('dragging');
  if(cancel)return renderCal();
  if(g.mode==='size'&&g.est)return change([g.t],'',t=>t.est=g.est);
  if(!g.to)return renderCal();
  if(g.to.list)return change([g.t],`Đã đưa "${g.t.t}" về danh sách`,t=>{t.date=null;t.start=null});
  change([g.t],`Đã xếp "${g.t.t}" vào ${rel(g.to.d)}${g.to.s!=null?' lúc '+hm(g.to.s):''}`,t=>{t.date=g.to.d;t.start=g.to.s;if(t.start!=null)t.est=Math.min(t.est,1440-t.start)});
}
const newTask=o=>({id:uid(),t:'',note:'',urgent:false,due:null,est:30,date:null,start:null,done:false,doneAt:null,delays:0,src:'me',c:Date.now(),...o});
let editing=null;
const newAt=(c,y)=>editTask(newTask({date:c.dataset.d,start:c.classList.contains('col')?Math.floor((y-c.getBoundingClientRect().top)/HH*2)*30:null})); // bấm vào ô trống
function editTask(t){
  editing=t;const f=$('#tform');f.reset();const isNew=!D.tasks.has(t.id);
  kind(!!t.ev,isNew);f.area.value=t.area||'';f.area.options[0].textContent=t.t?`Tự đoán: ${areaName(areaOf({...t,area:null}))}`:'Tự đoán';f.en.value=t.en||'';f.rem.value=t.rem??'';f.tags.value=(t.tags||[]).join(', ');f.t.value=t.t;f.note.value=t.note||'';f.due.value=t.due||'';f.est.value=t.est;f.date.value=t.date||'';f.start.value=t.start!=null?hm(t.start):'';
  {const c=t.cap&&D.days.get(t.cap);const nt=tkNote(t);$('#tcap').hidden=!c?.cap&&!t.m&&!nt;$('#tcap').innerHTML=c?.cap?capPics(c.cap):t.m?`<a href="${esc(mailUrl(t.m.id))}" target="_blank" rel="noopener noreferrer">Mở thư trong Gmail</a>`:nt?`<button type="button" class="lk" data-nl>${tkLocked(nt)?'Mở ghi chú có khoá':'Mở ghi chú '+esc(cutName(plainName(nt),40))}</button>`:''}
  planFields(t);wtForm(t);rpForm(t);ktForm(t,isNew);$('#tdel').hidden=$('#tdelay').hidden=isNew;$('#timp').hidden=isNew;$('#tfocus').hidden=isNew||t.done||!!t.ev;$('#tmore').open=false;taskSum();apDlg(t,isNew);fuForm();$('#tdlg').showModal();$('#tdlg').scrollTop=0;if(isNew)f.t.focus();
}
function kind(ev,isNew=!D.tasks.has(editing.id)){const f=$('#tform');f._ev=ev;f.classList.toggle('isev',ev);ev?$('#tmain').append($('#testl')):$('#tmoref').prepend($('#testl'));document.querySelectorAll('#tkind button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.k==='1')===ev));$('#thead').textContent=ev?(isNew?'Sự kiện mới':'Sửa sự kiện'):isNew?'Việc mới':'Sửa việc'}
/* Ô thêm việc: cùng một mẫu cho trang Hôm nay và Lịch. Có giờ thì việc vào lịch hôm nay; không có giờ thì theo ngày `date` của trang */
const quickText=f=>[['due',v=>'Hạn '+rel(v),'Hạn'],['start',v=>v,'Giờ']].forEach(([k,on,off])=>{const v=f[k].value,l=f[k].closest('.pill');l.firstChild.textContent=v?on(v):off;l.classList.toggle('on',!!v)},quickSum(f));
// Phần không bắt buộc nằm sau nút "Thêm chi tiết"; đang đóng thì nút ghi tóm tắt những gì đã chọn để không bị quên
const pickT=s=>s.options[s.selectedIndex]?.textContent||'';
const quickSum=f=>{const b=f.querySelector('.qmore'),o=f.querySelector('.opts');b.setAttribute('aria-expanded',!o.hidden);b.lastChild.textContent=o.hidden?[f.urgent.checked&&'Ưu tiên cao',f.est.value!=='30'&&pickT(f.est),f.rp.value&&pickT(f.rp),f.start.value,f.due.value&&'Hạn '+rel(f.due.value),f.wait.value.trim()&&'Chờ '+f.wait.value.trim(),ktSum(f._kit)].filter(Boolean).join(', '):''};
function taskSum(){
  const f=$('#tform'),v=k=>f[k].value,ev=f._ev;$('#tsum').textContent=$('#tmore').open?'':[
    !ev&&v('ww').trim()&&'Chờ '+v('ww').trim(),!ev&&v('pr')!=='0'&&pickT(f.pr),!ev&&v('pri')!=='0'&&'Ưu tiên '+pickT(f.pri).toLowerCase(),v('plan')&&pickT(f.plan),!ev&&v('est')!=='30'&&v('est')&&dur(+v('est')),!ev&&v('due')&&'Hạn '+rel(v('due')),v('area')&&pickT(f.area),!ev&&v('en')&&'Năng lượng '+pickT(f.en).toLowerCase(),
    v('rem')&&'Nhắc '+pickT(f.rem).toLowerCase(),v('rp')&&pickT(f.rp),ktSum(KT.ed),!ev&&v('plan')&&v('who').trim(),v('tags').split(',').map(x=>x.trim()).filter(Boolean).map(x=>'#'+x.replace(/^#/,'')).join(' '),v('note').trim().replace(/\s+/g,' ').slice(0,60)].filter(Boolean).join(', ');
}
function quickAdd(f,date){
  ktQuick(f);
  f.querySelector('.qmore').onclick=()=>{const o=f.querySelector('.opts');o.hidden=!o.hidden;quickSum(f)};
  for(const k of ['due','start']){f[k].oninput=()=>quickText(f);f[k].onclick=e=>{try{e.target.showPicker()}catch{}}}
  f.onsubmit=e=>{e.preventDefault();const v=f.t.value.trim();if(!v)return f.t.focus();const [h,m]=f.start.value.split(':').map(Number),s=f.start.value?h*60+m:null,est=+f.est.value,rv=f.rp.value,T=today(),wa=f.wait.value.trim();
    const t=newTask({t:v,urgent:f.urgent.checked,due:f.due.value||null,est:s==null?est:Math.min(est,1440-s),date:s==null&&!rv?wa?null:date():T,start:s,...(wa?{wait:wtNew(wa)}:{}),...(f._kit.length?{kit:f._kit}:{})});f.wait.value='';ktQuick(f);
    if(rv){const r=rpSet(t,{f:rv==='k'?'w':rv,wd:rv==='k'?[1,2,3,4,5]:[day(T).getDay()],md:day(T).getDate()}),x=r.rp.from;f.t.value='';f.rp.value='';f.urgent.checked=false;f.due.value=f.start.value='';f.est.value='30';quickText(f);refresh();f.t.focus();return toast(`"${v}" sẽ lặp: ${rpText(r.rp)}, bắt đầu ${rel(x)}`,()=>rpUndoNew(r),['Sửa',()=>editTask(D.tasks.get(t.id))])}
    save('tasks',t);
    f.t.value='';f.urgent.checked=false;f.due.value=f.start.value='';f.est.value='30';quickText(f);refresh();f.t.focus();if(f.id==='dadd'&&o3Hid(t))return toast(`Đã cất "${v}" vào Kho việc.`,null,['Làm hôm nay',()=>star(D.tasks.get(t.id))]);if(fuAsk([t],`Đã thêm "${v}"`,()=>{t.del=1;save('tasks',t);refresh()}))return;if(s!=null)toast(`Đã xếp vào lịch hôm nay lúc ${hm(s)}.`);else if(wa)toast(`Đã thêm vào mục Đang chờ. Sau ${WTN} ngày chưa thấy gì, app nhắc bạn hỏi lại ${wa}.`)};
}
function initCal(){
  quickAdd($('#add'),()=>null);
  const page=$('#calpage');page.addEventListener('pointerdown',dragDown);addEventListener('pointermove',dragMove,{passive:false});
  addEventListener('pointerup',e=>dragEnd(e));addEventListener('pointercancel',e=>dragEnd(e,1));addEventListener('keydown',e=>{if(e.key==='Escape'&&drag){dragEnd(null,1)}});
  page.addEventListener('dragstart',e=>e.preventDefault());
  page.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.ev,.chip'))editTask(D.tasks.get(e.target.dataset.id))});
  page.addEventListener('click',e=>{
    if(Date.now()-swallow<60)return;const a=e.target.closest('[data-a]')?.dataset.a,el=e.target.closest('[data-id]'),t=el&&D.tasks.get(el.dataset.id);
    if(a==='rollall'){const l=live('tasks').filter(t=>!t.done&&!wtOn(t)&&t.date&&t.date<today());return change(l,`Đã dời ${l.length} việc sang hôm nay`,t=>{t.date=today();t.start=null;wasDelayed(t)})}
    if(subClick(e,t))return;if(t){if(a==='done')return toggleDone(t);if(a==='ap')return apOpen(t.id);if(a==='kit')return ktStart(t.id);if(a==='delay')return delay(t);return editTask(t)}
    const d=e.target.closest('[data-day]')?.dataset.day;if(d){cal.view='day';cal.at=d;return renderCal()}
    const c=e.target.closest('.col,.allday,.mcell');if(!c)return;
    newAt(c,e.clientY);
  });
  $('#views').onclick=e=>{const v=e.target.dataset.v;if(v){cal.view=v;renderCal()}};
  const move=n=>{if(cal.view==='month'){const d=day(cal.at);cal.at=iso(new Date(d.getFullYear(),d.getMonth()+n,1))}else cal.at=addD(cal.at,n*(cal.view==='day'?1:7));renderCal()};
  $('#prev').onclick=()=>move(-1);$('#nextp').onclick=()=>move(1);$('#tod').onclick=()=>{cal.at=today();renderCal()};
  $('#sort').onchange=e=>{cal.sort=e.target.value;renderTodo()};
  $('#tform').onsubmit=e=>{e.preventDefault();const f=e.target,v=f.t.value.trim();if(!v)return f.t.focus();const t=editing,before=D.tasks.has(t.id)?structuredClone(D.tasks.get(t.id)):null;
    const [h,m]=f.start.value.split(':').map(Number),st=f.start.value?h*60+m:null;
    Object.assign(t,{t:v,note:f.note.value,due:f.due.value||null,est:Math.max(5,+f.est.value||30),date:f.date.value||(st!=null?today():null),start:st,area:f.area.value||null,en:f.en.value||null,rem:f.rem.value===''?null:+f.rem.value,tags:[...new Set(f.tags.value.split(',').map(x=>x.trim().replace(/^#/,'')).filter(Boolean))].slice(0,12)});if(f._ev)t.ev=true;else delete t.ev;
    if(t.ev&&!t.date)t.date=today();if(t.rem!=null&&'Notification' in self&&Notification.permission==='default')Notification.requestPermission().then(p=>{if(p!=='granted')toast('Trình duyệt chưa cho gửi thông báo. App vẫn nhắc ngay trong trang khi đang mở.')}).catch(()=>{});
    if(st!=null)t.est=Math.min(t.est,1440-st);readPlan(t);wtRead(t);ktRead(t);$('#tdlg').close();if(rpSave(t,before))return refresh();save('tasks',t);refresh();if(t.ev&&t.start!=null)askClash(t)};
  $('#tkind').onclick=e=>{const k=e.target.dataset.k;if(k!=null){kind(k==='1');taskSum()}};$('#tmore').ontoggle=taskSum;$('#tfocus').onclick=()=>{const t=D.tasks.get(editing.id);$('#tdlg').close();if(t)startFocus(t)};$('#timp').onclick=()=>{const t=D.tasks.get(editing.id);$('#tdlg').close();if(t)impFrom(t)};
  $('#tclose').onclick=()=>$('#tdlg').close();
  $('#tdel').onclick=()=>{const all=$('#tform')._rule&&$('#tform').scope.value==='2';sure(cutName(editing.t),all?'Các lượt sau của việc lặp lại này cũng bị xoá.':'',()=>{$('#tdlg').close();if($('#tform')._rule&&$('#tform').scope.value==='2')return rpDelete(editing);change([editing],`Đã xoá "${editing.t}"`,t=>t.del=1)})};
  $('#tdelay').onclick=()=>{$('#tdlg').close();delay(editing)};
}
