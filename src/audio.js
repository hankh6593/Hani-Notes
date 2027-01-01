/* ---- Ghi âm theo nét bút: vừa viết vừa ghi, sau này chạm vào nét nào thì nghe lại lúc viết nét đó ----
   Mỗi lần ghi là một bản ghi trong D.days: {id:'a…', c, au:{n:id ghi chú, s:số giây, ty:kiểu file, g:[[giây bắt đầu, số byte, độ dài]], cl:số khúc đã lên tài khoản, cs:'n' Neon | 'f' Firestore, ns:[ghi chú khác cũng nghe được, nếu có trang chuyển sang đó]}}.
   Tiếng được cắt thành từng khúc GASEG giây (app tắt ngang thì chỉ mất khúc cuối), nằm ở kho files, khoá au_<id>_<khúc>; trên tài khoản mỗi khúc là một mảnh của file_<id>.
   Nét viết trong lúc ghi có thêm a:[id bản ghi, giây], xem gaStamp trong ink.js. */
const GA={on:null,st:'',t0:0,gen:0,listen:false,sel:null,pl:null,src:'',rate:1,mem:new Map,job:Promise.resolve(),up:false,halt:null,el:null,drag:false};
const GASEG=80,GACAP=150e6,GALEAD=2; // GALEAD: nghe sớm hơn nét bút 2 giây, vì người ta thường nghe xong mới viết
const gaOf=id=>{const r=D.days.get(id);return r?.au&&!r.del?r:null},gaLen=r=>r.au.s||0,gaSec=()=>(performance.now()-GA.t0)/1000;
const gaIn=(r,n)=>r.au.n===n||!!r.au.ns?.includes(n); // ns: ghi chú khác có trang từng nằm trong ghi chú đã ghi (move.js)
const gaList=n=>live('days').filter(r=>r.au&&gaIn(r,n)&&r.au.g.length&&r.id!==GA.on).sort((a,b)=>b.c-a.c);
const gaStamp=()=>GA.st==='on'?{a:[GA.on,r1(gaSec())]}:{};
const gaCur=()=>{if(!N.note)return null;const l=gaList(N.note.id),r=gaOf(GA.sel);return r&&r.id!==GA.on&&(l.includes(r)||GA.pl?.id===r.id)?r:l[0]||null};
const gaKey=(id,k)=>`au_${id}_${k}`,gaMine=async(id,k)=>GA.mem.get(gaKey(id,k))||(db2?await fileDb('readonly',o=>o.get(gaKey(id,k))):null)||null;
const gaWhen=r=>{const d=new Date(r.c);return `${dm(iso(d))} ${hm(d.getHours()*60+d.getMinutes())}`};
async function gaPut(id,k,b){try{await fileDb('readwrite',o=>o.put(b,gaKey(id,k)))}catch(e){console.warn('ghi am',e);GA.mem.set(gaKey(id,k),b)}}
/* ---- Ghi ---- */
async function gaStart(){
  const n=N.note;if(GA.st||!n||isMind(n))return;if(MT.from||MT.st==='open')return toast('App đang nghe cuộc họp ở mục Họp. Bạn kết thúc bên đó trước nhé.');
  if(!self.MediaRecorder||!navigator.mediaDevices?.getUserMedia)return toast('Trình duyệt này chưa ghi âm được. Bạn mở bằng Chrome nhé.');
  gaHalt();gaListen(false);GA.st='open';gaBar();let mic,ctx;
  try{mic=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:true,autoGainControl:true}});
    const type=['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t)),id='a'+uid(),ty=(type||'audio/webm').split(';')[0];let cur=null;
    const begin=()=>{const at=gaSec(),l=[],m=new MediaRecorder(mic,{...(type?{mimeType:type}:{}),audioBitsPerSecond:24000});m.ondataavailable=e=>{if(e.data.size)l.push(e.data)};
      const end=new Promise(ok=>m.onstop=()=>ok(gaSec()-at));m.start();
      GA.job=GA.job.then(()=>end).then(async d=>{const r=D.days.get(id),b=new Blob(l,{type:ty});if(!r||!b.size||d<.3)return;await gaPut(id,r.au.g.length,b);r.au.g.push([r1(at),b.size,r1(d)]);r.au.s=r1(at+d);save('days',r)}).catch(e=>console.warn('ghi am',e));return {m,at}};
    GA.t0=performance.now();cur=begin();GA.on=id;GA.st='on';GA.note=n.id;save('days',{id,c:Date.now(),au:{n:n.id,s:0,ty,g:[]}});
    const next=()=>{const o=cur;cur=begin();if(o.m.state!=='inactive')o.m.stop()},hid=()=>{if(document.hidden){if(gaSec()-cur.at>3)next()}else wake()};
    let lock=null,over=false;const wake=()=>navigator.wakeLock?.request('screen').then(l=>{if(over)l.release();else{lock?.release();lock=l}},()=>{});wake();document.addEventListener('visibilitychange',hid);
    let an=null,buf;try{ctx=new AudioContext;an=ctx.createAnalyser();an.fftSize=1024;buf=new Float32Array(1024);ctx.createMediaStreamSource(mic).connect(an);ctx.resume()}catch{an=null}
    const tick=setInterval(()=>{if(gaSec()-cur.at>=GASEG)next();let v=0;if(an){an.getFloatTimeDomainData(buf);for(const x of buf)v+=x*x;v=Math.min(1,Math.sqrt(v/1024)*7)}for(const e of document.querySelectorAll('.gadot'))e.style.setProperty('--lv',v.toFixed(2));for(const e of document.querySelectorAll('.gaclk'))e.textContent=mclock(gaSec())},200);
    GA.halt=async()=>{over=true;clearInterval(tick);document.removeEventListener('visibilitychange',hid);if(cur.m.state!=='inactive')cur.m.stop();await GA.job;mic.getTracks().forEach(t=>t.stop());ctx?.close().catch(()=>{});lock?.release()};
    for(const t of mic.getTracks())t.onended=()=>{if(GA.on===id&&GA.st==='on')gaStop('Micro vừa bị ngắt nên app đã dừng ghi. Phần đã ghi vẫn còn.')};
    let told=1;try{told=localStorage.getItem('ghiam');localStorage.setItem('ghiam',1)}catch{}if(!told)toast('Đang ghi âm. Bạn báo mọi người biết, và giữ app mở nhé.');
  }catch(e){console.warn('ghi am',e?.name||e);mic?.getTracks().forEach(t=>t.stop());ctx?.close().catch(()=>{});GA.st='';GA.on=null;toast(mtErr(e))}
  gaBar();
}
async function gaStop(msg){
  if(GA.st!=='on')return;const id=GA.on;GA.st='stop';gaBar();try{await GA.halt()}catch(e){console.warn('ghi am',e)}GA.halt=null;GA.on=null;GA.st='';const r=D.days.get(id);
  if(!r?.au.g.length){if(r){r.del=1;save('days',r)}toast('Không ghi được tiếng nào. Bạn kiểm tra micro rồi thử lại nhé.')}
  else{GA.sel=id;toast(msg||`Đã lưu ${mclock(gaLen(r))} ghi âm. Bật "Chạm để nghe" rồi chạm vào nét chữ.`)}
  gaBar();gaUpSoon();
}
/* ---- Nghe lại ---- */
async function gaGet(r,k){
  const had=await gaMine(r.id,k);if(had)return had;const a=r.au;if(!(a.cl>k))throw {far:1};if(!Y.user||!navigator.onLine)throw {off:1};
  let b;if(a.cs==='n'){const x=await NT.partGet('file_'+r.id,k);b=x[0]&&unb64(x[0].d)}else b=await FB.getPart?.(Y.user.uid,`file_${r.id}_${k}`);
  if(!b)throw {off:1};b=new Blob([b],{type:a.ty});await gaPut(r.id,k,b);return b;
}
const gaMeta=e=>new Promise((ok,no)=>{e.onloadedmetadata=()=>ok();e.onerror=()=>no(e.error||Error('audio'))});
async function gaPlay(id,t){
  const r=gaOf(id);if(!r?.au.g.length||GA.st)return;const g=r.au.g,k=Math.max(0,g.findLastIndex(x=>x[0]<=t)),gen=++GA.gen,e=GA.el||=gaEl(),key=gaKey(id,k);t=Math.max(g[k][0],Math.min(t,gaLen(r)));
  GA.sel=id;GA.pl={id,k,t,on:true,wait:true,note:N.note?.id};gaBar();gaDim();
  try{
    if(GA.src!==key){e.pause();const b=await gaGet(r,k);if(gen!==GA.gen)return;URL.revokeObjectURL(e.src);GA.src=key;const m=gaMeta(e);e.src=URL.createObjectURL(b);await m;if(gen!==GA.gen)return}
    e.playbackRate=GA.rate;e.currentTime=Math.max(0,t-g[k][0]);await e.play();if(gen!==GA.gen)return;GA.pl.wait=false;gaBar();
  }catch(x){if(gen!==GA.gen||x?.name==='AbortError')return;console.warn('nghe lai',x);if(x?.name!=='NotAllowedError')GA.src='';GA.pl.on=GA.pl.wait=false;gaBar();
    toast(x?.far?'Đoạn này còn nằm trên máy đã ghi, chưa lên tài khoản. Bạn mở app trên máy đó một lúc nhé.':x?.off?'Đang mất mạng nên chưa tải được đoạn ghi âm này.':x?.name==='NotAllowedError'?'Đã tải xong. Bạn bấm nút nghe lần nữa nhé.':'Chưa nghe được đoạn này.')}
}
function gaEl(){
  const e=new Audio;e.preload='auto';e.onended=()=>{const p=GA.pl,r=p&&gaOf(p.id);if(!r||!p.on)return;const n=r.au.g[p.k+1];if(n)return gaPlay(p.id,n[0]);p.on=false;p.t=gaLen(r);gaBar();gaDim()};
  setInterval(()=>{const p=GA.pl;if(!p?.on||p.wait||e.paused)return;const r=gaOf(p.id);if(!r)return gaHalt();p.t=Math.min(gaLen(r),r.au.g[p.k][0]+e.currentTime);gaTime();gaDim()},120);return e;
}
function gaPause(){const p=GA.pl;if(!p)return;GA.gen++;p.on=p.wait=false;GA.el?.pause();gaBar();gaDim()}
function gaHalt(){if(!GA.pl)return;GA.gen++;GA.pl=null;GA.el?.pause();gaDim()}
// Lúc nghe, nét chưa tới lượt thì mờ đi rồi rõ dần theo tiếng. Trả về hàm cho biết nét nào chưa tới
function gaLate(){const p=GA.pl,r=p&&(p.on||GA.listen)&&gaOf(p.id);if(!r||p.t>=gaLen(r))return null;const t=p.t+GALEAD+.2;return s=>s.a?.[0]===p.id&&s.a[1]>t}
function gaDim(){const f=gaLate();for(const v of N.views){if(!v.on||v.board.busy())continue;const n=f?v.board.list().filter(f).length:0;if(n!==(v.late||0)){v.late=n;v.board.draw()}}}
function gaPaint(g,l,R){ // thay cho paint(): vẽ nét chưa tới lượt thật nhạt
  const f=gaLate(),late=f?l.filter(f):[];if(!late.length)return paint(g,l,R);
  paint(g,late,R);g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-in';g.fillStyle='rgba(0,0,0,.22)';g.fillRect(0,0,g.canvas.width,g.canvas.height);g.globalCompositeOperation='source-over';paint(g,l.filter(s=>!f(s)),R);
}
function gaListen(v){if(GA.listen===v)return;GA.listen=v;$('#sheets').classList.toggle('listen',v);if(v)N.board.unsel();gaBar();gaDim()}
const gaDist=(s,x,y)=>{const p=s.p;if(isObj(s)&&s.k!=='m')return Math.hypot(Math.max(p[0]-x,0,x-p[3]),Math.max(p[1]-y,0,y-p[4]));let d=1e9;for(let i=0;i<p.length;i+=3){const j=i+3<p.length?i+3:i;d=Math.min(d,segD(x,y,p[i],p[i+1],p[j],p[j+1]))}return Math.max(0,d-(s.w||0)/2)};
function gaTap(e){
  if(!GA.listen)return;e.preventDefault();e.stopPropagation();const v=viewOf(e.target);if(!v)return;const r=v.page.getBoundingClientRect(),S=v.board.S,x=(e.clientX-r.left)/S,y=v.board.at(x,(e.clientY-r.top)/S);
  let best=null,d=26/S,old=false;for(const s of v.board.list()){const q=gaDist(s,x,y);if(q>=d)continue;if(s.a&&(gaOf(s.a[0])||!best)){best=s;d=q}else if(!s.a)old=true}
  if(!best)return old&&toast('Nét này viết lúc không ghi âm.');if(!gaOf(best.a[0]))return toast('Đoạn ghi âm của nét này không còn nữa.');gaPlay(best.a[0],Math.max(0,best.a[1]-GALEAD));
}
/* ---- Đưa lên tài khoản, dọn dẹp ---- */
let gaT;const gaUpSoon=(ms=1500)=>{clearTimeout(gaT);gaT=setTimeout(gaUp,ms)};
async function gaPurge(r){ // xoá hẳn tiếng của một bản ghi đã xoá
  const n=neo();if(r.au.cl){if(!Y.ready||!Y.user)return;if(r.au.cs==='n'){if(!n)return;await NT.partDel('file_'+r.id)}else{if(!FB.delPart)return;for(let k=0;k<r.au.cl;k++)await FB.delPart(Y.user.uid,`file_${r.id}_${k}`)}}
  for(const k of GA.mem.keys())if(k.startsWith(`au_${r.id}_`))GA.mem.delete(k);if(db2)await fileDb('readwrite',o=>o.delete(IDBKeyRange.bound(`au_${r.id}_`,`au_${r.id}_\uffff`)));
  const x=D.days.get(r.id);if(x?.del&&(x.au.cl||x.au.g.length)){x.au.cl=0;x.au.g=[];save('days',x)}
}
async function gaUp(){
  if(GA.up)return;GA.up=true;const u=Y.user,n=neo(),all=[...D.days.values()].filter(r=>r.au&&r.id!==GA.on);
  try{
    for(const r of all){if(!r.del&&[r.au.n,...(r.au.ns||[])].every(i=>{const o=D.notes.get(i);return o?.del&&Date.now()-o.u>7*864e5})){r.del=1;save('days',r)}else if(r.del&&Date.now()-r.u>6e4&&(r.au.g.length||r.au.cl))await gaPurge(r)} // ghi chú xoá đã một tuần thì bỏ tiếng của nó
    if(!Y.ready||!u||!navigator.onLine)return;let sum=all.reduce((a,r)=>a+(r.del||!r.au.cl?0:r.au.g.reduce((b,g)=>b+g[1],0)),0);
    for(const r of all.sort((a,b)=>a.c-b.c)){const a=r.au,cs=n?'n':'f',N1=a.g.length,size=a.g.reduce((b,g)=>b+g[1],0);if(r.del||!N1||a.cl>=N1&&(a.cs===cs||cs==='f'))continue;if(!a.cl&&sum+size>GACAP)continue;if(!await gaMine(r.id,0))continue;
      let k=0;for(;k<N1;k++){const b=await gaMine(r.id,k);if(!b||Y.user!==u||neo()!==n||D.days.get(r.id)?.del)break;const d=new Uint8Array(await b.arrayBuffer());if(n)await NT.partPut('file_'+r.id,k,b64(d));else await FB.putPart(u.uid,`file_${r.id}_${k}`,d)}
      const x=D.days.get(r.id);if(k===N1&&x){if(!a.cl)sum+=size;x.au.cl=N1;x.au.cs=cs;save('days',x);if(x.del)await gaPurge(x)}}
    GA.bad=0;
  }catch(e){console.warn('ghi am len',e);if(/size limit|disk full|53100/i.test(`${e?.message} ${e?.code}`))toast('Kho Neon đã đầy nên đoạn ghi âm này chỉ nằm trên máy này.');else if((GA.bad=(GA.bad||0)+1)<6)gaUpSoon(6e4*GA.bad)}finally{GA.up=false}
}
function gaDel(r){sure(`đoạn ghi âm ${gaWhen(r)}`,'Nét viết vẫn còn, chỉ không nghe lại được nữa.'+(r.au.ns?.length?' Ghi chú khác có trang viết lúc ghi đoạn này cũng không nghe được nữa.':''),()=>{gaHalt();gaListen(false);const x=D.days.get(r.id);x.del=1;save('days',x);gaBar();toast('Đã xoá đoạn ghi âm.',()=>{const y=D.days.get(r.id);delete y.del;save('days',y);gaBar()});setTimeout(()=>{const y=D.days.get(r.id);if(y?.del)gaPurge(y).catch(e=>console.warn('ghi am',e))},9000)})}
/* ---- Thanh ghi và nghe, nằm ngay dưới tên ghi chú ---- */
const gaSvg=p=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}" fill="currentColor" stroke="none"/></svg>`,GAPLAY='M8 5v14l11-7z',GASTOP='M7 5h4v14H7zM13 5h4v14h-4z';
function gaTime(){const r=gaCur(),b=$('#gabar');if(!r||GA.drag||!b.querySelector('#gar'))return;const t=GA.pl?.id===r.id?GA.pl.t:0;b.querySelector('#gar').value=t;b.querySelector('#gan').textContent=`${mclock(t)} / ${mclock(gaLen(r))}`}
function gaBar(){
  const page=document.body.dataset.page==='note'&&RD.tab!=='meet',n=page?N.note:null,b=$('#gabar'),chip=$('#gachip'),rn=GA.on&&D.notes.get(GA.note);if(!b)return;
  if(GA.st==='on'&&(!rn||rn.del))return void gaStop('Ghi chú đã bị xoá nên app dừng ghi âm.');if(GA.pl&&GA.pl.note!==n?.id)gaHalt();
  const rec=!!GA.st,here=rec&&n&&(GA.st==='open'||GA.note===n.id),r=n&&!isMind(n)&&!rec?gaCur():null,many=n?gaList(n.id).length:0;if(GA.listen&&!r)return gaListen(false);
  const m=$('#gabtn');m.hidden=!n||isMind(n);m.disabled=GA.st==='open'||GA.st==='stop';m.classList.toggle('rec',GA.st==='on');m.title=GA.st==='on'?'Dừng ghi âm':'Ghi âm trong lúc viết';m.setAttribute('aria-label',m.title);
  chip.hidden=!(GA.st==='on'&&!here);if(!chip.hidden)chip.querySelector('.ganame').textContent=plainName(rn);
  const p=GA.pl?.id===r?.id?GA.pl:null,h=here?`<i class="gadot"></i><b class="gaclk">${mclock(GA.st==='on'?gaSec():0)}</b><span class="gatip" role="status">${{open:'Đang mở micro…',on:'Đang ghi âm. Bạn cứ viết, app nhớ từng nét.',stop:'Đang lưu…'}[GA.st]}</span><button class="btn" data-ga="stop" ${GA.st==='on'?'':'disabled'}>Dừng</button>`
    :r?`<button class="ib gap" data-ga="play" aria-label="${p?.on?'Tạm dừng':'Nghe lại'}" title="${p?.on?'Tạm dừng':'Nghe lại'}">${gaSvg(p?.on?GASTOP:GAPLAY)}</button><input type="range" id="gar" min="0" max="${gaLen(r)}" step="0.1" value="0" aria-label="Kéo tới chỗ muốn nghe"><span id="gan"></span><button class="pill gaw" data-ga="rate" aria-label="Tốc độ nghe">${String(GA.rate).replace('.',',')}×</button>${many>1?`<button class="pill gaw" data-ga="pick" aria-haspopup="true" aria-label="Chọn đoạn ghi âm">${gaWhen(r)}</button>`:''}<button class="pill gatap" data-ga="tap" aria-pressed="${GA.listen}">Chạm để nghe</button><button class="ib" data-ga="del" title="Xoá đoạn ghi âm" aria-label="Xoá đoạn ghi âm"><svg class="ic" aria-hidden="true"><use href="#i-trash"/></svg></button>`:'';
  b.hidden=!h;b.classList.toggle('rec',!!here);if(b._h!==h){const f=b.contains(document.activeElement)&&document.activeElement.dataset.ga;b._h=h;b.innerHTML=h;if(f)b.querySelector(`[data-ga="${f}"]`)?.focus()}gaTime();
}
function initGa(){
  $('#opensrc').insertAdjacentHTML('beforebegin','<button class="ib" id="gabtn" hidden><svg class="ic" aria-hidden="true"><use href="#i-mic"/></svg></button>');$('#editor .head').insertAdjacentHTML('afterend','<div id="gabar" role="group" aria-label="Ghi âm" hidden></div>');
  document.body.insertAdjacentHTML('beforeend','<div id="gachip" role="group" aria-label="Đang ghi âm" hidden><i class="gadot"></i><b class="gaclk"></b><button class="ganame" title="Về ghi chú đang ghi"></button><button class="btn">Dừng</button></div>');
  $('#gabtn').onclick=()=>GA.st==='on'?gaStop():gaStart();$('#gachip .btn').onclick=()=>gaStop();$('#gachip .ganame').onclick=()=>{const id=GA.note;RD.tab='notes';show('note');openNote(id)};
  const b=$('#gabar');b.onclick=e=>{const t=e.target.closest('[data-ga]'),a=t?.dataset.ga,r=gaCur();if(a==='stop')return gaStop();if(!a||!r)return;const p=GA.pl?.id===r.id?GA.pl:null;
    if(a==='play'){if(p?.on)gaPause();else gaPlay(r.id,p&&p.t<gaLen(r)-.3?p.t:0)}
    else if(a==='rate'){const l=[1,1.25,1.5,2,.75];GA.rate=l[(l.indexOf(GA.rate)+1)%l.length];if(GA.el)GA.el.playbackRate=GA.rate;gaBar()}
    else if(a==='tap')gaListen(!GA.listen);else if(a==='del')gaDel(r);
    else if(a==='pick')menu(t,gaList(N.note.id).slice(0,30).map(x=>[`${x===r?'✓ ':''}${gaWhen(x)} · dài ${mclock(gaLen(x))}`,()=>{gaHalt();GA.sel=x.id;gaBar()}]))};
  b.addEventListener('input',e=>{if(e.target.id!=='gar')return;GA.drag=true;const r=gaCur();$('#gan').textContent=`${mclock(+e.target.value)} / ${mclock(gaLen(r))}`});
  b.addEventListener('change',e=>{if(e.target.id!=='gar')return;GA.drag=false;const r=gaCur(),t=+e.target.value;if(GA.pl?.on)gaPlay(r.id,t);else{GA.sel=r.id;GA.pl={id:r.id,k:0,t,on:false,note:N.note.id};gaTime();gaDim()}});
  $('#sheets').addEventListener('click',gaTap,true);for(const e of [...document.querySelectorAll('[data-mode]'),$('#inkbar')])e.addEventListener('click',()=>gaListen(false),true); // cầm bút hoặc gõ tiếp thì thôi chế độ chạm để nghe
  addEventListener('beforeunload',e=>{if(GA.on)e.preventDefault()});addEventListener('online',()=>gaUpSoon());gaUpSoon(8000);
}
