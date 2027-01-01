/* ---- Tìm giờ trống để hẹn: chọn cần bao lâu, app liệt kê khoảng trống trong tuần, chép ra gửi cho người khác. Chạy trên máy, không AI.
   Bận là mọi việc và sự kiện có giờ trong D.tasks (gồm lượt của việc lặp lại và cuộc hẹn Google), trừ việc đã xong và lịch Google để "Rảnh" (gc.fr).
   Ngày có sự kiện cả ngày thì để tắt sẵn, người dùng tự bật. Chữ chép ra chỉ có ngày giờ, không bao giờ có tên việc.
   Giờ hẹn, nghỉ trưa, khoảng chừa lưu ở rec('cfg').cfg.fr. Chỉ xem được 4 tuần vì việc lặp và Google Lịch chỉ có sẵn tới đó. ---- */
const FR={w:0,day:{},off:new Set,txt:''},FRN=[30,45,60,90,120],FRW=['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
const frCfg=()=>({n:60,a:540,z:1080,lu:1,gap:0,...rec('cfg').cfg?.fr});
const frSet=o=>{const r=rec('cfg');r.cfg={...cfgOf(),fr:{...frCfg(),...o}};save('days',r)};
const frHm=m=>hm(m).replace(/^0/,''),frBusy=t=>!t.done&&!t.gc?.fr;
function frSlots(d,c=frCfg()){ // các khoảng trống đủ dài trong ngày d: [[từ, đến]], tròn 15 phút vào phía trong
  const T=today();if(d<T)return [];const a=d===T?Math.max(c.a,up15(nowMin())):c.a,g=c.gap?15:0,b=timed(d).filter(frBusy).map(t=>[t.start-g,t.start+t.est+g]);if(c.lu)b.push([720,780]);
  return a>=c.z?[]:gaps(b,a,c.z).map(([s,e])=>[up15(s),Math.floor(e/15)*15]).filter(([s,e])=>e-s>=c.n);
}
const frAll=d=>live('tasks').filter(t=>t.ev&&t.date===d&&t.start==null&&frBusy(t));
const frOn=d=>FR.day[d]??(![0,6].includes(day(d).getDay())&&!frAll(d).length);
const frWeek=w=>{const T=today(),m=addD(monday(T),7*w);return Array.from({length:7},(_,i)=>addD(m,i)).filter(d=>d>=T)};
const frKey=(d,s)=>`${d}|${s[0]}|${s[1]}`;
function frText(){
  const c=frCfg(),l=frWeek(FR.w).filter(frOn).map(d=>[d,frSlots(d,c).filter(s=>!FR.off.has(frKey(d,s)))]).filter(x=>x[1].length);
  return l.length?`Các khung giờ trống (cần khoảng ${c.n===90?'1 giờ 30 phút':dur(c.n)}):\n${l.map(([d,s])=>`${FRW[day(d).getDay()]} ${dm(d)}: ${s.map(x=>`${frHm(x[0])} – ${frHm(x[1])}`).join(', ')}`).join('\n')}`:'';
}
function frDraw(){
  const c=frCfg(),ds=frWeek(FR.w),m=addD(monday(today()),7*FR.w),sun=addD(m,6),q=s=>$('#frdlg '+s);
  q('.frw b').innerHTML=`${['Tuần này','Tuần sau'][FR.w]||`${FR.w} tuần nữa`}<small>${dm(m)} – ${dm(sun)}</small>`;q('[data-fw="-1"]').disabled=!FR.w;q('[data-fw="1"]').disabled=FR.w>2;
  document.querySelectorAll('#frn button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.fn===c.n));for(const k of ['a','z'])if(document.activeElement!==q(`[name=${k}]`))q(`[name=${k}]`).value=hm(c[k]);q('[name=lu]').checked=!!c.lu;q('[name=gap]').checked=!!c.gap;
  q('.frd').innerHTML=ds.map(d=>{const on=frOn(d),l=frSlots(d,c),all=frAll(d);return `<li class="${on?'':'off'}"><label><input type="checkbox" data-fd="${d}" ${on?'checked':''}>${FRW[day(d).getDay()]} ${dm(d)}</label><div>${all.length?`<small>Cả ngày: ${esc(all.map(t=>t.t).join(', '))}</small>`:''}${!on?'':l.map(s=>`<button type="button" class="pill" data-fs="${frKey(d,s)}" aria-pressed="${!FR.off.has(frKey(d,s))}">${frHm(s[0])} – ${frHm(s[1])}</button>`).join('')||'<small>Không còn khoảng nào đủ dài</small>'}</div></li>`}).join('');
  const t=frText(),e=$('#frt');if(t!==FR.txt||!t){FR.txt=t;e.value=t}$('#frnone').hidden=!!t;e.hidden=!t;$('#frcopy').disabled=!t; // chữ người dùng tự sửa chỉ bị thay khi giờ trống đổi
  const g=mailOn()&&mailHas(),p=$('#frg');p.hidden=!g;if(g)p.innerHTML=ML.busy?'Đang lấy Google Lịch…':`${ML.err?mailErr(ML.err):`Google Lịch lấy lúc ${hm(new Date(ML.at).getHours()*60+new Date(ML.at).getMinutes())} ${rel(iso(new Date(ML.at)))}.`} <button type="button" class="lk" data-fg data-net>Cập nhật</button>`;
}
function frOpen(){
  FR.w=0;FR.day={};FR.off.clear();FR.txt='';if(!frWeek(0).some(d=>frOn(d)&&frSlots(d).length))FR.w=1; // tuần này hết chỗ thì mở luôn tuần sau
  frDraw();$('#frdlg').showModal();$('#frdlg').scrollTop=0;
}
const frChanged=()=>{if($('#frdlg').open)frDraw()};
function initFree(){
  document.body.insertAdjacentHTML('beforeend',`<dialog id="frdlg" aria-labelledby="frh"><h2 id="frh">Tìm giờ trống</h2><div class="frw"><button type="button" class="ib" data-fw="-1" aria-label="Tuần trước">${icn('left')}</button><b role="status"></b><button type="button" class="ib" data-fw="1" aria-label="Tuần sau">${icn('right')}</button></div>
   <div class="frs"><span>Cần</span><div class="seg" id="frn" role="group" aria-label="Cần bao lâu">${FRN.map(n=>`<button type="button" data-fn="${n}">${n<60?n+' phút':dur(n)}</button>`).join('')}</div></div>
   <div class="frs"><span>Trong giờ</span><input type="time" name="a" step="900" aria-label="Từ giờ"><span>đến</span><input type="time" name="z" step="900" aria-label="Đến giờ"></div>
   <div class="fro"><label class="row"><input type="checkbox" name="lu">Chừa nghỉ trưa 12:00 – 13:00</label><label class="row"><input type="checkbox" name="gap">Chừa 15 phút trước và sau mỗi lịch</label></div>
   <ul class="frd"></ul><p id="frg" role="status" hidden></p><p id="frnone">Tuần này không còn khoảng trống nào đủ dài. Bạn thử thời lượng ngắn hơn hoặc xem tuần khác nhé.</p><textarea id="frt" aria-label="Đoạn sẽ chép, sửa được"></textarea>
   <div class="acts"><button type="button" class="btn" data-fx>Đóng</button><button type="button" class="btn pri" id="frcopy">Chép để gửi</button></div></dialog>`);
  $('#views').insertAdjacentHTML('beforebegin',`<button class="pill" id="frbtn" title="Tìm giờ trống để hẹn" aria-label="Tìm giờ trống để hẹn">${icn('clock')}<span>Giờ trống</span></button>`);$('#frbtn').onclick=frOpen;
  const g=$('#frdlg');
  g.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const v=b.dataset;
    if(v.fw){FR.w=Math.min(3,Math.max(0,FR.w+ +v.fw));return frDraw()}if(v.fn){frSet({n:+v.fn});return frDraw()}
    if(v.fs){FR.off.has(v.fs)?FR.off.delete(v.fs):FR.off.add(v.fs);frDraw();return g.querySelector(`[data-fs="${v.fs}"]`)?.focus()}
    if('fx' in v)return g.close();if('fg' in v){const p=pullGoogle(true);frDraw();await p;return frChanged()}
    if(b.id==='frcopy'){const t=$('#frt'),ok=()=>toast('Đã chép. Bạn dán vào Zalo hoặc email để gửi nhé.');try{await navigator.clipboard.writeText(t.value);ok()}catch{t.focus();t.select();let y=false;try{y=document.execCommand('copy')}catch{}y?ok():toast('Trình duyệt không cho chép tự động. Chữ đã được bôi đen, bạn chép tay nhé.')}}};
  g.onchange=e=>{const t=e.target,k=t.name;
    if(t.dataset.fd){const d=t.dataset.fd;FR.day[d]=t.checked;frDraw();return g.querySelector(`[data-fd="${d}"]`)?.focus()}
    if(k==='lu'||k==='gap'){frSet({[k]:t.checked?1:0});return frDraw()}
    if(k==='a'||k==='z'){const [h,m]=t.value.split(':').map(Number),x=h*60+m,c={...frCfg(),[k]:x};if(!t.value||c.z-c.a<30){if(t.value)toast('Giờ kết thúc phải sau giờ bắt đầu ít nhất 30 phút.');t.value=hm(frCfg()[k]);return}frSet({[k]:x});frDraw()}};
}
