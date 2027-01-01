/* ---- Báo khi ngày đã kín: thêm hay dời việc vào ngày hết chỗ thì app nói ngay và chỉ ngày gần nhất còn trống. Chỉ nhắc, không chặn: việc đã lưu rồi mới báo. Chạy trên máy, không AI.
   Kín là một trong hai: tổng giờ việc và lịch của ngày vượt mức vừa sức (cfg.mx phút, mặc định 6 giờ), hoặc việc chưa chọn giờ không còn khoảng trống nào đủ dài trong "Ngày của bạn".
   Bận tính như Tìm giờ trống (frBusy): gồm việc lặp lại và Google Lịch, trừ việc đã xong, lịch để "Rảnh"; thêm việc đang chờ người khác cũng không tính. Hôm nay chỉ tính phần còn lại của ngày.
   Tắt hoặc đổi mức: hộp "Ngày của bạn" (cfg.fu, cfg.mx). Gọi fuAsk(ts,msg,undo,old) sau khi lưu; trả true nếu đã hiện lời báo thay cho toast. ---- */
const FUM=[240,300,360,480,600],FU={run:0};
const fuH=m=>dur(m<15?Math.max(0,Math.round(m)):Math.floor(m/15)*15),fuCap=d=>d[0].toUpperCase()+d.slice(1);
function fuDay(d,skip=new Set){ // l: phút việc và lịch còn phải làm; o: phút việc chưa có giờ; g: khoảng trống; fr: còn nhận thêm được mấy phút
  const c=cfgOf(),T=today(),n=d===T?nowMin():0,ts=live('tasks').filter(t=>t.date===d&&!skip.has(t.id)&&frBusy(t)&&!wtOn(t)),b=[];let o=0,k=0;
  for(const t of ts){if(t.start==null){if(!t.ev){o+=t.est;k++}continue}const z=Math.min(1440,t.start+t.est);if(z<=n){if(!t.ev){o+=t.est;k++}continue}b.push([Math.max(t.start,n),z]);k++}
  const l=o+1440-n-gaps(b,n,1440).reduce((s,g)=>s+g[1]-g[0],0);if(c.lu)b.push([720,780]);
  const a=fromOf(d),g=a>=c.we?[]:gaps(b,a,c.we),sum=g.reduce((s,x)=>s+x[1]-x[0],0);
  return {l,o,k,g,big:Math.max(0,...g.map(x=>x[1]-x[0])),sum,fr:Math.max(0,Math.min(c.mx-l,sum-o))};
}
// Ngày d có kín không nếu thêm việc t (việc nào đã nằm trong D.tasks thì bỏ ra trước khi tính). Ngày còn trống trơn thì không kêu, dù việc dài hơn mức
function fuOver(t,d=t.date){
  if(!cfgOf().fu||!d||d<today()||t.done||wtOn(t)||t.ev&&t.start==null)return null;
  const x=fuDay(d,new Set([t.id])),heavy=x.l>0&&x.l+t.est>cfgOf().mx,tight=t.start==null&&(t.est>x.big||x.o+t.est>x.sum);return heavy||tight?{...x,heavy}:null;
}
const fuRoom=(t,d,more=0)=>{const x=fuDay(d,new Set([t.id])),l=x.l+more;return !frAll(d).length&&(!l||l+t.est<=cfgOf().mx)&&t.est<=x.big&&x.o+more+t.est<=x.sum?x:null};
const fuOk=(t,d)=>(areaOf(t)!=='w'||![0,6].includes(day(d).getDay())||[0,6].includes(day(t.date||d).getDay()))&&!(t.rid&&runsOf(t.rid).some(x=>x.id!==t.id&&!x.del&&x.date===d)); // việc công ty không đẩy sang cuối tuần; việc lặp không sang ngày đã có lượt khác
function fuDays(t,was,n=3,more){ // các ngày gần nhất còn chỗ trong 3 tuần; việc vừa dời đi thì không gợi ý quay ngược lại
  const T=today(),d0=was&&was<t.date?addD(was,1):T,out=[];
  for(let i=0,d=d0<T?T:d0;i<21&&out.length<n;i++,d=addD(d,1)){if(d===t.date||!fuOk(t,d))continue;if(t.due&&d>t.due&&t.due>=T)break;const x=fuRoom(t,d,more?.[d]||0);if(x)out.push({d,fr:x.fr})}
  return out;
}
const fuWhy=x=>x.heavy?`Đã có ${x.k} việc và lịch, khoảng ${fuH(x.l)}. Một ngày vừa sức là khoảng ${dur(cfgOf().mx)}.`:x.sum<=x.o?'Không còn giờ trống nào.':`Chỗ trống còn lại khoảng ${fuH(Math.min(x.big,x.sum-x.o))}.`;
const fuPills=l=>l.map(r=>`<button type="button" class="fud" data-fu="${r.d}"><b>${fuCap(rel(r.d))}</b><small>trống ${fuH(r.fr)}</small></button>`).join('');
const fuNone=t=>t.due&&t.due>=today()?`Từ giờ tới hạn ${rel(t.due)} không còn ngày nào đủ chỗ.`:'Ba tuần tới chưa thấy ngày nào đủ chỗ.';
function fuStart(t,d){ // giữ giờ cũ nếu ngày mới trống giờ đó, không thì lấy khoảng trống đầu tiên
  if(t.start==null)return null;const b=timed(d).filter(x=>x.id!==t.id&&frBusy(x)&&!wtOn(x)).map(x=>[x.start,x.start+x.est]),z=t.start+t.est;
  if((d>today()||t.start>nowMin())&&!b.some(([s,e])=>s<z&&e>t.start))return t.start;if(cfgOf().lu)b.push([720,780]);return fitIn(t.est,b,fromOf(d),cfgOf().we);
}
function fuAsk(ts,msg,undo,old){
  const l=ts.map(t=>D.tasks.get(t.id)).filter(t=>t&&!t.del&&t.date),hit=l.map(t=>({t,x:fuOver(t)})).filter(r=>r.x);if(!hit.length)return false;
  const {t,x}=hit[0],one=l.length===1,was=old?.find(o=>o.id===t.id)?.date,ds=one?fuDays(t,was):[],e=$('#toast'),run=++FU.run;
  const all=one?null:fuDay(t.date),tot=all&&(all.l>cfgOf().mx?{...all,heavy:1}:x);
  toast(msg||'',null);clearTimeout(toastT);e.classList.add('ful'); // không tự tắt: người dùng cần thời gian chọn
  e.innerHTML=`${msg?`<small class="fum">${esc(msg)}</small>`:''}<p><b>${fuCap(rel(t.date))} kín rồi.</b> ${fuWhy(tot||x)}${one&&!ds.length?' '+fuNone(t):''}</p>${ds.length?`<div class="fuds" role="group" aria-label="Chuyển sang ngày khác"><span>Chuyển sang</span>${fuPills(ds)}</div>`:''}${one?'':'<div class="fuds"><button type="button" class="fud" data-fm><b>Chọn việc dời bớt</b></button></div>'}
   <div class="fua"><button type="button" data-fk>Vẫn để đó</button>${undo?'<button type="button" data-fz>Hoàn tác</button>':''}<button type="button" data-fc>Đổi mức</button></div>`;
  e.onclick=v=>{const b=v.target.closest('button');if(!b||run!==FU.run||!e.classList.contains('ful'))return;const q=b.dataset;e.hidden=true;e.classList.remove('ful');
    if('fz' in q)return undo();if('fc' in q)return fuSet();if('fm' in q)return fuSpread(l);
    if(q.fu){const k=D.tasks.get(t.id);if(!k||k.del||k.done)return toast('Việc này không còn trong lịch nữa.');const s=fuStart(k,q.fu),lost=k.start!=null&&s==null;change([k],`Đã chuyển "${k.t}" sang ${rel(q.fu)}${s!=null?' lúc '+hm(s):lost?', chưa có giờ':''}`,k=>{k.date=q.fu;k.start=s})}};
  return true;
}
/* Nhiều việc cùng dồn vào một ngày: lấy bớt việc ít gấp nhất tới khi vừa sức, tìm ngày cho từng việc, người dùng duyệt ở hộp kế hoạch rồi mới lưu */
function fuSpread(l){
  const rows=[],no=[],ex=[],more={},out=new Set,mx=cfgOf().mx,d=l.find(t=>fuOver(t))?.date;if(!d)return;
  for(const t of l.filter(t=>t.date===d&&!t.ev).sort((a,b)=>score(a,d)-score(b,d))){const x=fuDay(d,out);if(x.l<=mx&&x.o<=x.sum)break;out.add(t.id);
    const r=fuDays(t,d,21,more).filter(r=>r.d>d).map(r=>({d:r.d,s:fitIn(t.est,[...busyOn(r.d,new Set([t.id])),...ex.filter(e=>e[0]===r.d).map(e=>e.slice(1))],fromOf(r.d),cfgOf().we)})).find(r=>r.s!=null);
    if(r){ex.push([r.d,r.s,r.s+t.est]);more[r.d]=(more[r.d]||0)+t.est;rows.push({id:t.id,...r,on:true,why:'ít gấp hơn các việc còn lại'})}else no.push({id:t.id,why:fuNone(t)})}
  PP={mode:'full',d,rows,no,msg:`${fuCap(rel(d))} nhiều hơn mức vừa sức. Đây là các việc ít gấp hơn, kèm ngày còn trống. Bạn bỏ chọn việc nào muốn giữ lại.`};drawPlan();if(!$('#plandlg').open)$('#plandlg').showModal();
}
/* Trong hộp thêm, sửa việc: chọn ngày là biết ngay, chạm một ngày trống để đổi. Việc cũ không đổi ngày thì không nhắc */
function fuForm(){
  const f=$('#tform'),e=$('#tfull'),o=D.tasks.get(editing?.id),d=f.date.value,hide=()=>{e.hidden=true;e.innerHTML=''};if(!editing||!d||o&&o.date===d)return hide();
  const t={...editing,t:f.t.value,date:d,start:f.start.value?syMin(f.start.value):null,est:Math.max(5,+f.est.value||30),due:f.due.value||null,area:f.area.value||null,ev:f._ev,done:f.pr.value==='2'&&!f._ev,wait:!f._ev&&f.ww.value.trim()?{w:f.ww.value}:null},x=fuOver(t);if(!x)return hide();
  const l=fuDays(t,o?.date),h=`<p><b>${fuCap(rel(d))} kín rồi.</b> ${fuWhy(x)} ${l.length?'Bạn vẫn lưu được, hoặc đổi sang:':fuNone(t)+' Bạn vẫn lưu được.'}</p>${l.length?`<div class="fuds">${fuPills(l)}</div>`:''}`;if(e.innerHTML!==h||e.hidden){e.innerHTML=h;e.hidden=false}
}
const fuSet=()=>{const f=$('#hform'),c=cfgOf();f.ws.value=hm(c.ws);f.we.value=hm(c.we);f.lu.checked=!!c.lu;f.fu.checked=!!c.fu;fuMx(c.mx);$('#hdlg').showModal()};
const fuMx=m=>{const f=$('#hform');f._mx=m;$('#fumx').hidden=!f.fu.checked;f.querySelectorAll('[data-mx]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mx===m))};
function initFull(){
  $('#tmain').insertAdjacentHTML('afterend','<div id="tfull" role="status" hidden></div>');const f=$('#tform'),h=$('#hform');
  f.addEventListener('input',fuForm);f.addEventListener('change',fuForm);$('#tkind').addEventListener('click',fuForm);
  $('#tfull').onclick=e=>{const d=e.target.closest('[data-fu]')?.dataset.fu;if(!d)return;if(f.start.value){const s=fuStart({...editing,start:syMin(f.start.value),est:+f.est.value||30},d);f.start.value=s==null?'':hm(s)}f.date.value=d;f.date.dispatchEvent(new Event('change',{bubbles:true}));f.date.focus()};
  h.querySelector('.acts').insertAdjacentHTML('beforebegin',`<label class="row"><input type="checkbox" name="fu">Báo khi ngày đã kín</label><div id="fumx"><b class="fl">Một ngày vừa sức khoảng</b><div class="seg" role="group" aria-label="Một ngày vừa sức khoảng mấy giờ">${FUM.map(m=>`<button type="button" data-mx="${m}">${m/60} giờ</button>`).join('')}</div><p class="hint">Tính cả việc và lịch hẹn trong ngày. Quá mức này thì app báo và chỉ ngày còn trống.</p></div>`);
  h.fu.onchange=()=>fuMx(h._mx);$('#fumx').onclick=e=>{const m=e.target.closest('[data-mx]')?.dataset.mx;if(m)fuMx(+m)};
}
