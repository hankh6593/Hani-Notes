// Chế độ tập trung: một việc, đồng hồ đếm ngược, tạm dừng, xong. Giờ tính theo đồng hồ máy nên đóng trang rồi mở lại vẫn đúng.
const FM={'25':[25,5,'25 / 5'],'50':[50,10,'50 / 10'],'t':[0,0,'Theo việc']};
let F=null,fTick=0,wake=null,audio=null;
const fSave=()=>{try{F?localStorage.setItem('taptrung',JSON.stringify(F)):localStorage.removeItem('taptrung')}catch{}};
const fMode=()=>{try{return FM[localStorage.getItem('pomo')]?localStorage.getItem('pomo'):'25'}catch{return '25'}};
const focOf=id=>live('days').reduce((s,r)=>s+(r.foc||[]).filter(f=>f.t===id).reduce((a,f)=>a+f.m,0),0),focDay=d=>(rec(d).foc||[]).reduce((s,f)=>s+f.m,0);
const fLeft=()=>F.run?Math.max(0,F.end-Date.now()):F.left,fRan=(t=Date.now())=>F.ph==='w'?F.acc+(F.run?Math.max(0,Math.min(t,F.end)-F.since):0):0;
function fLen(){const t=D.tasks.get(F.id);return F.mode==='t'?Math.max(5,(t?.est||30)-focOf(F.id)):FM[F.mode][0]}
function startFocus(t){
  if(F&&F.id!==t.id)fLog();if(!F||F.id!==t.id){F={id:t.id,mode:fMode(),ph:'w',cyc:0,acc:0,run:1};F.left=fLen()*6e4;F.len=F.left;F.since=Date.now();F.end=F.since+F.left}
  if(!t.pr&&!t.done){t.pr=1;save('tasks',t);refresh()}try{audio||=new AudioContext;audio.resume()}catch{}
  fSave();fShow(true);
}
function fLog(){ // ghi số phút đã tập trung vào ngày bắt đầu
  const ms=fRan(),m=Math.round(ms/6e4),t=D.tasks.get(F.id);if(m>=1&&t){const s=Date.now()-ms,r=rec(iso(new Date(s)));r.foc=[...(r.foc||[]),{id:uid(),t:t.id,n:t.t,a:areaOf(t),s:Math.round(s),m}];save('days',r)}
  F.acc=0;F.since=Date.now();
}
function fPause(){if(F.run){F.left=fLeft();F.acc=fRan();F.run=0}else{F.run=1;F.since=Date.now();F.end=F.since+F.left}fSave();fDraw()}
function fEnd(done){const t=D.tasks.get(F.id);fLog();F=null;fSave();fShow(false);refresh();if(done&&t&&!t.done)toggleDone(t)}
function fPhase(){ // hết một chặng
  const late=Date.now()-F.end>6e4;
  if(F.ph==='w'){F.acc=fRan(F.end);F.run=0;fLog();F.cyc++;const b=F.mode==='t'?0:FM[F.mode][1]*(F.cyc%4?1:3);chime();ping('Hết giờ tập trung',b?`Nghỉ ${b} phút nhé.`:'Bạn đã dùng hết thời gian dự kiến.');
    if(b&&!late){F.ph='b';F.left=F.len=b*6e4;F.run=1;F.since=Date.now();F.end=F.since+F.left}else{F.ph='w';F.left=F.len=fLen()*6e4}}
  else{F.ph='w';F.run=0;F.left=F.len=fLen()*6e4;if(!late){chime();ping('Hết giờ nghỉ','Sẵn sàng thì bấm Bắt đầu.')}}
  fSave();if(!$('#daypage').hidden)renderDay();
}
function chime(){try{const c=audio;if(!c)return;[660,880].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+i*.28;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.18,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g).connect(c.destination);o.start(t);o.stop(t+.65)})}catch{}try{navigator.vibrate?.([120,80,120])}catch{}}
function fDraw(){
  if(!F){$('#fpill').hidden=true;document.title='Lịch và ghi chú';return}const t=D.tasks.get(F.id);if(!t||t.del){F=null;fSave();return fShow(false)}
  if(F.run&&Date.now()>=F.end)fPhase();const s=Math.ceil(fLeft()/1000),txt=`${pad(Math.floor(s/60))}:${pad(s%60)}`,on=!$('#focus').hidden,sum=focOf(t.id)+Math.floor(fRan()/6e4),br=F.ph==='b';
  $('#fpill').hidden=on;$('#fpill span').textContent=txt;document.title=`${txt} ${br?'Nghỉ':t.t}`;if(!on)return;
  $('#focus').classList.toggle('rest',br);$('#fphase').textContent=br?'Giờ nghỉ':F.run?'Đang tập trung':F.acc?'Đang tạm dừng':F.cyc?'Sẵn sàng cho hiệp tiếp theo':'Sẵn sàng';$('#ftitle').textContent=t.t;$('#fclock').textContent=txt;$('#fring').style.strokeDashoffset=(1-fLeft()/F.len)*100;
  $('#fbar i').style.width=Math.min(100,sum/t.est*100)+'%';$('#fsum').textContent=`Đã tập trung ${dur(sum)} trên ${dur(t.est)} dự kiến${F.mode==='t'?'':` · Hiệp ${F.cyc%4+(br?0:1)||4}/4`}`;
  $('#fpause').textContent=br?'Bỏ qua giờ nghỉ':F.run?'Tạm dừng':F.acc?'Tiếp tục':'Bắt đầu';$('#fmodes').innerHTML=Object.entries(FM).map(([k,v])=>`<button data-fm="${k}" aria-pressed="${k===F.mode}">${v[2]}</button>`).join('');
}
async function keepOn(v){try{if(v&&!wake){wake=await navigator.wakeLock?.request('screen');wake?.addEventListener('release',()=>wake=null)}else if(!v){await wake?.release();wake=null}}catch{wake=null}}
function fShow(v){$('#focus').hidden=!v;for(const e of document.querySelectorAll('#app,nav'))e.inert=v;keepOn(v);clearInterval(fTick);if(F)fTick=setInterval(fDraw,500);fDraw();if(v)$('#fpause').focus()}
function initFocus(){
  $('#fpause').onclick=()=>{if(F.ph==='b'){F.ph='w';F.run=0;F.left=F.len=fLen()*6e4;F.acc=0}fPause()};$('#fdone').onclick=()=>fEnd(true);$('#fstop').onclick=()=>{const t=D.tasks.get(F.id);fEnd(false);if(t&&!t.done)toast('Đã dừng.',null,['Ghi chỗ đang dở',()=>ktStop(t.id)])};$('#fhide').onclick=()=>fShow(false);$('#fpill').onclick=()=>fShow(true);
  $('#fmodes').onclick=e=>{const k=e.target.dataset.fm;if(!k||k===F.mode)return;if(F.ph==='w')fLog();F.mode=k;try{localStorage.setItem('pomo',k)}catch{}F.ph='w';F.cyc=0;F.acc=0;F.left=F.len=fLen()*6e4;F.since=Date.now();F.end=F.since+F.left;fSave();fDraw()};
  $('#focus').addEventListener('keydown',e=>{if(e.key==='Escape')fShow(false)});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&F&&!$('#focus').hidden)keepOn(true)});
  try{F=JSON.parse(localStorage.getItem('taptrung'))}catch{}if(F&&(!FM[F.mode]||!D.tasks.get(F.id)))F=null;if(F)fShow(false);
}
/* ---- Nhắc nhở: trình duyệt chỉ nhắc được khi app đang mở (kể cả mở ở tab khác) ---- */
const REM=[['','Không nhắc'],['0','Đúng giờ'],['5','Trước 5 phút'],['10','Trước 10 phút'],['30','Trước 30 phút'],['60','Trước 1 giờ'],['1440','Trước 1 ngày']];
async function ping(title,body,tag='tt'){
  if(!('Notification' in self)||Notification.permission!=='granted')return;const o={body,tag,icon:'icon-192.png',lang:'vi'};
  try{const r=await navigator.serviceWorker?.getRegistration();if(r)await r.showNotification(title,o);else new Notification(title,o)}catch(e){console.warn('notify',e)}
}
const remAt=t=>{const d=t.date||t.due;return d?day(d).getTime()+((t.date&&t.start!=null?t.start:540)-t.rem)*6e4:null}; // không có giờ thì tính từ 9:00
function remind(){
  const n=Date.now();let seen;try{seen=JSON.parse(localStorage.getItem('danhac'))||{}}catch{seen={}}let ch=false;
  for(const t of live('tasks')){if(t.done||t.rem==null)continue;const a=remAt(t),k=t.id+'/'+a;if(a==null||a>n||n-a>15*6e4||seen[k])continue;seen[k]=n;ch=true;const w=t.date&&t.start!=null?`${rel(t.date)} lúc ${hm(t.start)}`:t.date?rel(t.date):`Hạn ${rel(t.due)}`;ping(t.t,w,t.id);toast(`Nhắc: ${t.t}, ${w}`)}
  if(ch){for(const k in seen)if(n-seen[k]>3*864e5)delete seen[k];try{localStorage.setItem('danhac',JSON.stringify(seen))}catch{}}
}
