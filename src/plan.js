// Dự án: bảng cột, danh sách, lịch trình, biểu đồ. Việc trong dự án là việc bình thường trong D.tasks, có thêm:
// plan (dự án), bk (cột), ord (thứ tự), pr (1 = đang làm), pri (1 quan trọng, -1 thấp; gấp vẫn là urgent), from (ngày bắt đầu), who, lb:[nhãn], subs:[{t,d}].
const PL={id:null,view:'board',by:'bk',q:'',open:new Set};
const COLS=['#86e0c4','#ffb0c8','#c9b8f5','#9fd0ff','#ffd98a','#ffbe9a'],LBS=[['Hồng','#ffc2d4'],['Vàng','#ffe08a'],['Xanh lá','#a8e8c0'],['Xanh dương','#b3d7ff'],['Tím','#d6c8fb'],['Cam','#ffcfa3']];
const PRI=[['u','Cao'],['0','Vừa'],['-1','Thấp']],priOf=t=>high(t)?'u':String(t.pri||0),setPri=(t,v)=>{t.urgent=v==='u';t.pri=v==='u'?0:+v};
const prOf=t=>t.done?'2':t.pr?'1':'0',PRN=[['0','Cần làm'],['1','Đang làm'],['2','Xong']];
const setPr=(t,v)=>{if(v==='2'){if(!t.done){t.done=true;t.doneAt=Date.now()}}else{t.done=false;t.doneAt=null;t.pr=+v}};
const BYS={bk:'Theo cột',pr:'Theo tiến độ',due:'Theo hạn',pri:'Theo ưu tiên',lb:'Theo nhãn'};
const plans=()=>live('plans').sort((a,b)=>a.c-b.c),plan=()=>{const p=D.plans.get(PL.id);return p&&!p.del?p:null};
const tasksOf=(id,every)=>{const l=live('tasks').filter(t=>t.plan===id&&!t.ev).sort((a,b)=>(a.ord??a.c)-(b.ord??b.c));if(every||!l.some(t=>t.rid))return l; // việc lặp lại: bảng chỉ hiện lượt gần nhất chưa làm
  const near=new Map;for(const t of l)if(t.rid&&!t.done&&!(near.get(t.rid)?.rd<=t.rd))near.set(t.rid,t);return l.filter(t=>!t.rid||t.done||near.get(t.rid)===t)};
const bkOf=(p,t)=>p.bks.some(b=>b.id===t.bk)?t.bk:p.bks[0]?.id;
const isLateP=t=>!t.done&&t.due&&t.due<today();
const lbName=(p,i)=>p.lb?.[i]||LBS[i][0];
const planDot=t=>{const p=t.plan&&D.plans.get(t.plan);return p&&!p.del?`<b class="pd"><i style="background:${COLS[p.col]||COLS[0]}"></i>${esc(p.n)}</b>`:''};

function groups(p){
  const T=today(),wk=addD(monday(T),6);
  return {bk:()=>p.bks.map(b=>({k:b.id,n:b.n,is:t=>bkOf(p,t)===b.id,set:t=>t.bk=b.id})),
    pr:()=>PRN.map(([k,n])=>({k,n,is:t=>prOf(t)===k,set:t=>setPr(t,k)})),pri:()=>PRI.map(([k,n])=>({k,n,is:t=>priOf(t)===k,set:t=>setPri(t,k)})),
    due:()=>[{k:'late',n:'Trễ hạn',is:t=>isLateP(t)},{k:'d0',n:'Hôm nay',is:t=>t.due===T,set:t=>t.due=T},{k:'d1',n:'Ngày mai',is:t=>t.due===addD(T,1),set:t=>t.due=addD(T,1)},{k:'wk',n:'Trong tuần',is:t=>t.due>addD(T,1)&&t.due<=wk},{k:'far',n:'Sau đó',is:t=>t.due>addD(T,1)&&t.due>wk},{k:'no',n:'Không có hạn',is:t=>!t.due,set:t=>t.due=null},{k:'past',n:'Đã qua, đã xong',is:t=>t.done&&t.due&&t.due<T}],
    lb:()=>[...LBS.map((l,i)=>({k:'l'+i,n:lbName(p,i),is:t=>(t.lb||[]).includes(i),set:t=>t.lb=[...new Set([...(t.lb||[]),i])]})),{k:'l-',n:'Không có nhãn',is:t=>!t.lb?.length,set:t=>t.lb=[]}]}[PL.by]();
}
const priTag=t=>high(t)?'<b class="u">Ưu tiên cao</b>':t.pri===-1?'<b>Ưu tiên thấp</b>':'';
function card(p,t){
  const s=t.subs||[],d=s.filter(x=>x.d).length;
  return `<div class="pc ${t.done?'done':''}" data-id="${esc(t.id)}" tabindex="0" role="button">${t.lb?.length?`<div class="lbs">${t.lb.map(i=>LBS[i]?`<i style="background:${LBS[i][1]}">${esc(lbName(p,i))}</i>`:'').join('')}</div>`:''}<div class="pt">${check(t)}<strong>${esc(t.t)}</strong></div>${s.length&&!t.done?`<div class="subs">${s.filter(x=>!x.d).slice(0,3).map(x=>`<button data-sub="${s.indexOf(x)}"><i></i>${esc(x.t)}</button>`).join('')}</div>`:''}<small>${wtTag(t)}${priTag(t)}${t.pr&&!t.done?'<b class="go">Đang làm</b>':''}${t.due?`<b class="${isLateP(t)?'late':''}">Hạn ${rel(t.due)}</b>`:''}${t.date&&!t.done?`<b>Lịch ${rel(t.date)}</b>`:''}${s.length?`<b>${d}/${s.length} việc con</b>`:''}${t.who?`<b class="who">${esc(t.who)}</b>`:''}</small></div>`;
}
function renderPlans(){
  if($('#planpage').hidden)return;let p=plan();if(!p&&PL.id){PL.id=null}if(!PL.id&&plans()[0]&&innerWidth>=760){PL.id=plans()[0].id;p=plan()}
  $('#planpage').classList.toggle('has',!!p);
  $('#plist').innerHTML=plans().map(x=>{const l=tasksOf(x.id),d=l.filter(t=>t.done).length;return `<button class="pitem" data-plan="${esc(x.id)}" ${x===p?'aria-current="true"':''}><i style="background:${COLS[x.col]||COLS[0]}"></i><span>${esc(x.n)}<small>${l.length?`Xong ${d}/${l.length}`:'Chưa có việc'}</small></span></button>`}).join('')||'<p class="empty">Chưa có dự án nào.</p>';
  $('#pnone').hidden=!!p;$('#pmain').hidden=!p;if(!p)return;
  $('#pname').textContent=p.n;document.querySelectorAll('#pviews [data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===PL.view));$('#pby span').textContent=BYS[PL.by];$('#pby').setAttribute('aria-label','Chia cột: '+BYS[PL.by]);$('#pby').hidden=PL.view!=='board';
  const f=foldS(PL.q).trim(),l=tasksOf(p.id).filter(t=>!f||foldS([t.t,t.note,t.who,t.wait?.w,...(t.subs||[]).map(s=>s.t),...(t.lb||[]).map(i=>lbName(p,i))].join(' ')).includes(f)),el=$('#pbody'),sx=el.scrollLeft,sy=el.scrollTop,cs=new Map([...el.querySelectorAll('.pcol')].map(c=>[c.dataset.g,c.querySelector('.cards')?.scrollTop]));
  if(el.querySelector('.newc input')===document.activeElement&&document.activeElement?.value)return;
  el.className='v-'+PL.view;el.innerHTML=({board,grid:gridV,time,chart})[PL.view](p,l);el.scrollLeft=sx;el.scrollTop=sy;
  if(PL.view==='board')el.querySelectorAll('.pcol').forEach(c=>{const s=cs.get(c.dataset.g),x=c.querySelector('.cards');if(s&&x)x.scrollTop=s});
}
function board(p,l){
  return groups(p).filter(g=>PL.by!=='due'||g.set||l.some(g.is)).map(g=>{const a=l.filter(g.is),o=a.filter(t=>!t.done),d=a.filter(t=>t.done),k=PL.by+g.k,all=PL.by==='pr'&&g.k==='2',show=all||PL.open.has(k);
    return `<section class="pcol" data-g="${esc(g.k)}"><header><b>${esc(g.n)}</b><span>${all?d.length:o.length}</span>${PL.by==='bk'?`<button class="ib" data-bk="${esc(g.k)}" aria-label="Sửa cột ${esc(g.n)}">⋯</button>`:''}</header>${g.set&&!all?`<form class="newc"><input placeholder="Thêm việc" aria-label="Thêm việc vào ${esc(g.n)}" autocomplete="off"><button class="add" aria-label="Thêm"><svg class="ic" aria-hidden="true"><use href="#i-plus"/></svg></button></form>`:''}<div class="cards">${o.map(t=>card(p,t)).join('')}${d.length&&!all?`<button class="fold" data-fold="${esc(k)}">${show?'Ẩn':'Hiện'} ${d.length} việc đã xong</button>`:''}${show?d.map(t=>card(p,t)).join(''):''}</div></section>`}).join('')+(PL.by==='bk'?'<button class="pcol addcol" data-addcol><svg class="ic" aria-hidden="true"><use href="#i-plus"/></svg>Thêm cột</button>':'');
}
function gridV(p,l){
  if(!l.length)return '<p class="empty">Chưa có việc nào.</p>';
  return `<table><thead><tr><th>Việc</th><th>Cột</th><th>Tiến độ</th><th>Ưu tiên</th><th>Bắt đầu</th><th>Hạn</th><th>Người làm</th></tr></thead><tbody>${l.map(t=>`<tr data-id="${esc(t.id)}" class="${t.done?'done':''}"><td><div class="pt">${check(t)}<button data-open><strong>${esc(t.t)}</strong></button></div></td><td>${esc(p.bks.find(b=>b.id===bkOf(p,t))?.n||'')}</td><td>${PRN[+prOf(t)][1]}</td><td>${PRI.find(x=>x[0]===priOf(t))[1]}</td><td>${t.from?dm(t.from):''}</td><td class="${isLateP(t)?'late':''}">${t.due?dm(t.due):''}</td><td>${esc(t.who||'')}</td></tr>`).join('')}</tbody></table>`;
}
function time(p,l){ // mỗi hàng một việc, thanh ngang từ ngày bắt đầu tới hạn
  const has=l.filter(t=>t.from||t.due||t.date),no=l.length-has.length;if(!has.length)return '<p class="empty">Việc có ngày bắt đầu hoặc hạn sẽ hiện thành thanh ở đây.</p>';
  const R=t=>{const a=t.from||t.date||t.due,b=t.due||t.date||a;return a<b?[a,b]:[b,a]},all=has.map(R);let a=monday(all.reduce((m,r)=>r[0]<m?r[0]:m,today())),z=all.reduce((m,r)=>r[1]>m?r[1]:m,addD(today(),14));const N=(x,y)=>Math.round((day(y)-day(x))/864e5);
  if(N(a,z)>370)a=monday(addD(today(),-28));z=addD(monday(z),6);if(N(a,z)>370)z=addD(a,370);const n=N(a,z)+1,W=26,x=d=>Math.max(0,Math.min(n,N(a,d)));let h='';
  for(let i=0;i<n;i+=7)h+=`<span style="left:${i*W}px;width:${7*W}px">${dm(addD(a,i))}</span>`;
  return `<div class="tl" style="--n:${n};--w:${W}px"><div class="tlh"><b>Tuần từ</b><div>${h}</div></div>${p.bks.map(b=>{const k=has.filter(t=>bkOf(p,t)===b.id).sort((q,r)=>R(q)[0].localeCompare(R(r)[0]));return k.length?`<h3>${esc(b.n)}</h3>${k.map(t=>{const [s,e]=R(t),w=Math.max(1,x(e)-x(s)+1)*W;return `<div class="tlr" data-id="${esc(t.id)}"><button data-open>${esc(t.t)}</button><div><i class="tn" style="left:${x(today())*W+W/2}px"></i><button data-open class="tb ${t.done?'fin':isLateP(t)?'lt':t.pr?'on':''}" style="left:${x(s)*W}px;width:${w-4}px" title="${esc(t.t)}: ${dm(s)} đến ${dm(e)}" aria-label="${esc(t.t)}, ${dm(s)} đến ${dm(e)}"></button></div></div>`}).join('')}`:''}).join('')}</div>${no?`<p class="empty">${no} việc chưa có ngày nên không hiện ở đây.</p>`:''}`;
}
const ST=[['Xong','c-ok',t=>t.done],['Đang làm','c-on',t=>!t.done&&!isLateP(t)&&t.pr],['Trễ hạn','c-lt',t=>isLateP(t)],['Chưa bắt đầu','c-no',t=>!t.done&&!isLateP(t)&&!t.pr]];
function chart(p,l){
  if(!l.length)return '<p class="empty">Thêm vài việc rồi biểu đồ sẽ hiện ở đây.</p>';const pct=Math.round(l.filter(t=>t.done).length/l.length*100);
  const rows=(g,max)=>g.map(([n,a])=>`<div class="br"><span>${esc(n)}</span><div class="bt">${ST.map(([s,c,f])=>{const k=a.filter(f).length;return k?`<i class="${c}" style="flex:${k}" title="${esc(n)}, ${s}: ${k} việc"></i>`:''}).join('')}${a.length<max?`<u style="flex:${max-a.length}"></u>`:''}</div><b>${a.length}</b></div>`).join('');
  const box=(t,g)=>`<section><h3>${t}</h3>${rows(g,Math.max(1,...g.map(x=>x[1].length)))}</section>`,who=[...new Set(l.map(t=>t.who).filter(Boolean))];
  return `<div class="tiles"><div><b>${pct}%</b>đã xong</div>${ST.map(([n,c,f])=>`<div><b>${l.filter(f).length}</b><span><i class="${c}"></i>${n}</span></div>`).join('')}</div><div class="charts">${box('Theo cột',p.bks.map(b=>[b.n,l.filter(t=>bkOf(p,t)===b.id)]))}${box('Theo ưu tiên',PRI.map(([k,n])=>[n,l.filter(t=>priOf(t)===k)]))}${who.length?box('Theo người làm',[...who.map(w=>[w,l.filter(t=>t.who===w)]),['Chưa giao',l.filter(t=>!t.who)]].filter(x=>x[1].length)):''}</div>`;
}

/* Kéo thẻ: chuột kéo ngay, ngón tay và bút giữ một chút rồi kéo để vẫn cuộn được bảng */
let pd=null;
function pdDown(e){
  if(e.button||PL.view!=='board')return;const el=e.target.closest('.pc');if(!el||e.target.closest('.ck,[data-sub]'))return;const t=D.tasks.get(el.dataset.id);if(!t)return;
  pd={t,el,x:e.clientX,y:e.clientY,id:e.pointerId,on:0};if(e.pointerType!=='mouse'){const g=pd;g.touch=1;g.tm=setTimeout(()=>{if(pd===g){pdStart(g);try{navigator.vibrate?.(12)}catch{}}},300)}
}
function pdStart(g){g.on=1;g.cx??=g.x;g.cy??=g.y;document.body.classList.add('dragging');const r=g.el.getBoundingClientRect();g.dx=g.x-r.left;g.dy=g.y-r.top;g.gh=g.el.cloneNode(true);g.gh.className+=' fly';g.gh.style.width=r.width+'px';document.body.append(g.gh);g.el.classList.add('lift');g.slot=document.createElement('div');g.slot.className='slot';g.slot.style.height=Math.min(120,r.height)+'px';
  g.tick=setInterval(()=>{const b=$('#pbody'),r=b.getBoundingClientRect(),c=g.slot.closest('.cards');if(g.cx>r.right-50)b.scrollLeft+=12;else if(g.cx<r.left+50)b.scrollLeft-=12;if(c){const q=c.getBoundingClientRect();if(g.cy>q.bottom-40)c.scrollTop+=9;else if(g.cy<q.top+30)c.scrollTop-=9}},30);pdTo(g)}
function pdTo(g){
  g.gh.style.transform=`translate(${g.cx-g.dx}px,${g.cy-g.dy}px) rotate(1.5deg)`;const c=document.elementFromPoint(g.cx,g.cy)?.closest('.pcol[data-g]');g.to=null;if(!c||!groups(plan()).find(x=>x.k===c.dataset.g)?.set)return g.slot.remove();
  g.to=c.dataset.g;const box=c.querySelector('.cards'),l=[...box.querySelectorAll('.pc:not(.lift):not(.done)')],n=l.find(x=>{const r=x.getBoundingClientRect();return g.cy<r.top+r.height/2});g.before=n?.dataset.id;if(n)n.before(g.slot);else{const f=box.querySelector('.fold');f?f.before(g.slot):box.append(g.slot)}
}
function pdMove(e){const g=pd;if(!g||e.pointerId!==g.id)return;g.cx=e.clientX;g.cy=e.clientY;if(!g.on){if(Math.hypot(g.cx-g.x,g.cy-g.y)<7)return;if(g.touch){clearTimeout(g.tm);pd=null;return}pdStart(g)}e.preventDefault();pdTo(g)}
function pdEnd(e,cancel){
  const g=pd;if(!g||(e&&e.pointerId!==g.id))return;pd=null;clearTimeout(g.tm);if(!g.on)return;swallow=Date.now();clearInterval(g.tick);g.gh.remove();g.slot.remove();document.body.classList.remove('dragging');
  const p=plan(),gr=g.to&&!cancel&&groups(p).find(x=>x.k===g.to);if(!gr)return renderPlans();
  const l=tasksOf(p.id).filter(t=>t!==g.t&&!t.done&&gr.is(t)),i=g.before?l.findIndex(t=>t.id===g.before):l.length,o=t=>t.ord??t.c,a=l[i-1],b=l[i],ord=a&&b?(o(a)+o(b))/2:a?o(a)+1000:b?o(b)-1000:g.t.ord??g.t.c;
  change([g.t],gr.is(g.t)?'':`Đã chuyển "${g.t.t}" sang ${gr.n}`,t=>{gr.set(t);t.ord=ord});
}
function newPlan(){ask('Dự án mới','',n=>{const p={id:uid(),n,c:Date.now(),col:plans().length%COLS.length,bks:['Cần làm','Đang làm','Chờ phản hồi'].map(n=>({id:uid(),n})),lb:{}};save('plans',p);PL.id=p.id;PL.view='board';PL.by='bk';renderPlans()})}
function menu(at,items){ // bảng chọn nhỏ dưới nút
  const e=$('#pop'),r=at.getBoundingClientRect();(at.closest('dialog')||document.body).append(e);e.innerHTML=`<div class="menu">${items.map((x,i)=>`<button data-m="${i}" class="${x[2]||''}">${esc(x[0])}</button>`).join('')}</div>`;e.hidden=false;e.style.left=Math.max(8,Math.min(innerWidth-e.offsetWidth-8,r.right-e.offsetWidth))+'px';popY(e,r);
  e.onclick=x=>{const b=x.target.closest('[data-m]');if(b){closePop();items[+b.dataset.m][1]()}};
}
function setBy(k){PL.by=k;try{localStorage.setItem('pby',k)}catch{}document.activeElement?.blur?.();$('#pbody').scrollLeft=0;renderPlans()} // bảng chọn của app, không dùng <select>: trong app Android ô chọn của hệ thống có thể không mở
function planMenu(at){const p=plan();menu(at,[['Đổi tên',()=>ask('Tên dự án',p.n,n=>{p.n=n;save('plans',p);renderPlans()})],['Đổi màu',()=>{p.col=((p.col||0)+1)%COLS.length;save('plans',p);renderPlans()}],['Đặt tên nhãn',()=>labelDlg(p)],['Xoá dự án',()=>{
  const n=tasksOf(p.id).length,l=tasksOf(p.id,true),rs=rules().filter(r=>r.rp.k.plan===p.id);sure(`dự án ${cutName(p.n)}`,n?`${n} việc trong dự án này cũng bị xoá.`:'',()=>{p.del=1;save('plans',p);for(const r of rs){r.del=1;save('days',r)}l.forEach(t=>{t.del=1;save('tasks',t)});PL.id=null;renderPlans();toast(`Đã xoá "${p.n}" và ${n} việc`,()=>{for(const r of rs){const y=D.days.get(r.id);delete y.del;save('days',y)}delete p.del;save('plans',p);l.forEach(t=>{const y=D.tasks.get(t.id);delete y.del;save('tasks',y)});PL.id=p.id;renderPlans()})})},'bad']])}
function bkMenu(at,id){const p=plan(),i=p.bks.findIndex(b=>b.id===id),put=()=>{save('plans',p);renderPlans()},mv=d=>{const [b]=p.bks.splice(i,1);p.bks.splice(i+d,0,b);put()};menu(at,[['Đổi tên',()=>ask('Tên cột',p.bks[i].n,n=>{p.bks[i].n=n;put()})],...(i?[['Đưa sang trái',()=>mv(-1)]]:[]),...(i<p.bks.length-1?[['Đưa sang phải',()=>mv(1)]]:[]),...(p.bks.length>1?[['Xoá cột',()=>{
  const l=tasksOf(p.id,true).filter(t=>bkOf(p,t)===id);sure(`cột ${cutName(p.bks[i].n)}`,l.length?`${l.length} việc trong cột sẽ chuyển sang cột "${p.bks[i?i-1:1].n}".`:'',()=>{const [b]=p.bks.splice(i,1),to=p.bks[Math.max(0,i-1)];l.forEach(t=>{t.bk=to.id;save('tasks',t)});put();toast(`Đã xoá cột "${b.n}"${l.length?`, ${l.length} việc chuyển sang "${to.n}"`:''}`,()=>{p.bks.splice(i,0,b);l.forEach(t=>{const y=D.tasks.get(t.id);y.bk=id;save('tasks',y)});put()})})},'bad']]:[])])}
function labelDlg(p){const f=$('#lform');f.innerHTML=LBS.map((l,i)=>`<label class="row"><i class="lbd" style="background:${l[1]}"></i><input name="l${i}" value="${esc(p.lb?.[i]||'')}" placeholder="${l[0]}" aria-label="Tên nhãn ${l[0]}"></label>`).join('')+'<div class="acts"><button class="btn pri">Lưu</button></div>';f.onsubmit=e=>{e.preventDefault();p.lb={};LBS.forEach((l,i)=>{const v=f['l'+i].value.trim();if(v)p.lb[i]=v});save('plans',p);$('#ldlg').close();renderPlans()};$('#ldlg').showModal()}

/* Phần dự án trong hộp sửa việc */
let subs=[];
function planFields(t){
  const f=$('#tform');f.plan.innerHTML='<option value="">Không thuộc dự án</option>'+plans().map(p=>`<option value="${esc(p.id)}">${esc(p.n)}</option>`).join('');f.plan.value=D.plans.get(t.plan)?.del?'':t.plan||'';f.pri.value=priOf(t);f.pr.value=prOf(t);f.from.value=t.from||'';f.who.value=t.who||'';subs=structuredClone(t.subs||[]);f._lb=new Set(t.lb||[]);
  $('#whol').innerHTML=[...new Set(live('tasks').map(x=>x.who).filter(Boolean))].map(w=>`<option value="${esc(w)}">`).join('');fillPlan(t.bk);drawSubs();
}
function fillPlan(bk){const f=$('#tform'),p=D.plans.get(f.plan.value);$('#inplan').hidden=!p;if(!p)return;f.bk.innerHTML=p.bks.map(b=>`<option value="${esc(b.id)}">${esc(b.n)}</option>`).join('');f.bk.value=p.bks.some(b=>b.id===bk)?bk:p.bks[0].id;$('#tlb').innerHTML=LBS.map((l,i)=>`<button type="button" data-lb="${i}" aria-pressed="${f._lb.has(i)}" style="--c:${l[1]}">${esc(lbName(p,i))}</button>`).join('')}
function drawSubs(){$('#subl').innerHTML=subs.map((s,i)=>`<div><input type="checkbox" data-sd="${i}" ${s.d?'checked':''} aria-label="Xong"><input data-st="${i}" value="${esc(s.t)}" aria-label="Mục ${i+1}"><button type="button" class="ib" data-sx="${i}" aria-label="Bỏ mục này">×</button></div>`).join('')}
function readPlan(t){const f=$('#tform'),old=t.plan;setPri(t,f.pri.value);const v=$('#newsub').value.trim();if(v)subs.push({t:v,d:false});t.subs=subs.filter(s=>s.t.trim());t.plan=f.plan.value||null;setPr(t,f.pr.value);if(t.plan){t.bk=f.bk.value;t.from=f.from.value||null;t.who=f.who.value.trim();t.lb=[...f._lb].sort();if(old!==t.plan)t.ord=Date.now()}}
function initPlans(){
  try{const k=localStorage.getItem('pby');if(BYS[k])PL.by=k}catch{}
  $('#newplan').onclick=$('#newplan2').onclick=newPlan;$('#plist').onclick=e=>{const b=e.target.closest('[data-plan]');if(b){PL.id=b.dataset.plan;PL.q=$('#pq').value='';renderPlans();meta('plan',PL.id)}};$('#pback').onclick=()=>{PL.id=null;renderPlans()};
  $('#pviews').onclick=e=>{const v=e.target.dataset.v;if(v){PL.view=v;$('#pbody').scrollTo(0,0);renderPlans()}};$('#pby').onclick=e=>menu(e.currentTarget,Object.entries(BYS).map(([k,n])=>[n,()=>setBy(k),k===PL.by?'on':'']));$('#pq').oninput=e=>{PL.q=e.target.value;renderPlans()};$('#pmenu').onclick=e=>planMenu(e.currentTarget);
  const el=$('#pbody');el.addEventListener('pointerdown',pdDown);addEventListener('pointermove',pdMove,{passive:false});addEventListener('pointerup',e=>pdEnd(e));addEventListener('pointercancel',e=>pdEnd(e,1));el.addEventListener('touchmove',e=>{if(pd?.on)e.preventDefault()},{passive:false});el.addEventListener('contextmenu',e=>{if(e.target.closest('.pc')&&matchMedia('(pointer:coarse)').matches)e.preventDefault()});el.addEventListener('dragstart',e=>e.preventDefault());
  el.addEventListener('submit',e=>{e.preventDefault();const i=e.target.querySelector('input'),v=i.value.trim(),k=e.target.closest('.pcol').dataset.g;if(!v)return;const p=plan(),t=newTask({t:v,plan:p.id,bk:p.bks[0].id,ord:Date.now()});groups(p).find(g=>g.k===k).set(t);i.value='';save('tasks',t);renderPlans();el.querySelector(`.pcol[data-g="${CSS.escape(k)}"] input`)?.focus()});
  el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.pc'))editTask(D.tasks.get(e.target.dataset.id))});
  el.addEventListener('click',e=>{if(Date.now()-swallow<60)return;const q=s=>e.target.closest(s);let b;if(b=q('[data-bk]'))return bkMenu(b,b.dataset.bk);if(b=q('[data-fold]')){const k=b.dataset.fold;PL.open.has(k)?PL.open.delete(k):PL.open.add(k);return renderPlans()}
    if(q('[data-addcol]'))return ask('Cột mới','',n=>{const p=plan();p.bks.push({id:uid(),n});save('plans',p);renderPlans();el.scrollLeft=1e6});
    const t=D.tasks.get(q('[data-id]')?.dataset.id);if(!t)return;if(q('.ck'))return toggleDone(t);if(b=q('[data-sub]'))return subTick(t,+b.dataset.sub);if(q('.pc,[data-open]'))editTask(t)});
  const f=$('#tform');f.plan.onchange=()=>fillPlan();$('#tlb').onclick=e=>{const b=e.target.closest('[data-lb]');if(!b)return;const i=+b.dataset.lb;f._lb.has(i)?f._lb.delete(i):f._lb.add(i);b.setAttribute('aria-pressed',f._lb.has(i))};
  const add=()=>{const i=$('#newsub'),v=i.value.trim();if(v){subs.push({t:v,d:false});i.value='';drawSubs()}i.focus()};$('#addsub').onclick=add;$('#newsub').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();add()}};
  $('#subl').addEventListener('input',e=>{const d=e.target.dataset;if(d.st)subs[+d.st].t=e.target.value;if(d.sd)subs[+d.sd].d=e.target.checked});$('#subl').onclick=e=>{const b=e.target.closest('[data-sx]');if(b){subs.splice(+b.dataset.sx,1);drawSubs()}};
}
