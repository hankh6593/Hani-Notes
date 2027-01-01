function show(p){if(p==='meet'){RD.tab='meet';p='note';$('#notepage').classList.toggle('focus',innerWidth<900)} /* Họp là một mục trong Ghi chú */act?.unsel();wandOff();wandShut();closePop();gkShut();$('#toast').hidden=true;$('#calpage').hidden=p!=='cal';$('#notepage').hidden=p!=='note';$('#planpage').hidden=p!=='plan';$('#daypage').hidden=p!=='day';$('#imppage').hidden=p!=='imp';$('#linkpage').hidden=p!=='link';$('#mailpage').hidden=p!=='mail';$('#meetpage').hidden=true;$('#vocpage').hidden=p!=='voc';$('#askpage').hidden=p!=='ask';$('#skypage').hidden=p!=='sky';if(p!=='pin')pnDone();$('#pinpage').hidden=p!=='pin';$('#pastpage').hidden=p!=='past';if(p!=='tint'&&!$('#tintpage').hidden)tnClear();$('#tintpage').hidden=p!=='tint';if(p!=='feed'&&!$('#feedpage').hidden)feClear();$('#feedpage').hidden=p!=='feed';$('#helppage').hidden=p!=='help';if(p==='help')renderGuide();document.body.dataset.page=p;dimSync();document.querySelectorAll('nav [data-p]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===p));moreShut();if(p==='day')renderDay();else if(p==='imp')renderImp();else if(p==='link')renderLinks();else if(p==='mail')renderMail();else if(p==='voc')renderVoc();else if(p==='ask')renderAsk();else if(p==='sky')renderSky();else if(p==='pin')renderPin();else if(p==='past')renderPast();else if(p==='tint')renderTint();else if(p==='feed')renderFeed();else if(p==='cal')renderCal();else if(p==='plan')renderPlans();else{renderSide();renderPage();cvSync()}gaBar();ktBar();twPut();meta('tab',p==='note'&&RD.tab==='meet'?'meet':p)}
// Lưu một file về máy. Trong artifact, trang phải nhờ Claude lưu giúp; trả về false nếu người dùng không lưu
async function saveFile(name,data,type){
  if(ART){const d=await CL.saver;if(!d){toast('Ở đây không tải file được. Bạn mở trang này bằng trình duyệt trên máy tính nhé.');return false}
    try{await d.save({filename:name,data:new Blob([data],{type})});return true}catch(e){if(e?.code!=='declined')toast(e?.code==='rate_limited'?'Đang có một file chờ lưu. Bạn thử lại sau một chút nhé.':'Chưa lưu được file. Bạn thử lại nhé.');return false}}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);return true;
}
// Menu trên điện thoại: bốn trang chính nằm dưới đáy; tấm "Thêm" có đủ mọi trang, chia nhóm gập được như menu trên máy tính (.ng trong index.html)
function moreShut(){$('#nsheet').hidden=true;const b=$('#nmore');b.setAttribute('aria-expanded',false);navDraw()}
function initMore(){
  const e=$('#nsheet'),b=$('#nmore'),src=k=>k==='sync'?$('#bopen'):document.querySelector(`nav [data-p=${k}]`);
  b.onclick=()=>{if(!e.hidden)return moreShut();closePop();
    const it=(k,t)=>`<button data-to="${k}"${document.body.dataset.page===k?' aria-current="page"':''}${k==='sync'&&$('#status').classList.contains('bad')?' class="bad"':''}>${src(k).querySelector('svg').outerHTML}<span>${t||esc(src(k).querySelector('span').textContent.trim())}</span></button>`;
    e.innerHTML=`<div class="ntop"><button data-find>${icn('search')}<span>Tìm hoặc thêm việc</span></button><button class="ib dx" data-shut title="Đóng" aria-label="Đóng">${icn('x')}</button></div><div class="nlst">`+[...document.querySelectorAll('nav .ng:not(.off)')].map(g=>{const k=g.dataset.ng,n=esc(g.getAttribute('aria-label'));return `<div role="group" aria-label="${n}"${k?` data-ng="${k}"`:''}>${k?`<button class="nh" data-gf="${k}"><span>${n}</span>${icn('right')}</button>`:''}${[...g.querySelectorAll('[data-p]')].filter(b=>!b.hidden&&!b.classList.contains('off')).map(b=>it(b.dataset.p)).join('')}</div>`}).join('')+`</div><div class="nft">${it('help')}${it('sync','Tài khoản')}<button data-pick>${icn('tune')}<span>Sửa menu</span></button></div>`;ngDraw();
    e.hidden=false;b.setAttribute('aria-expanded',true);e.querySelector('[data-find]').focus({preventScroll:true})};
  e.onclick=v=>{const gf=v.target.closest('[data-gf]');if(gf)return ngFlip(gf.dataset.gf);if(v.target.closest('[data-shut]')){moreShut();return b.focus()}if(v.target.closest('[data-pick]'))return navOpen();if(v.target.closest('[data-find]'))return fdOpen();const t=v.target.closest('[data-to]');if(t){moreShut();src(t.dataset.to).click()}};
  addEventListener('pointerdown',v=>{if(!e.hidden&&!v.target.closest('#nsheet,#nmore'))moreShut()},true);
  addEventListener('keydown',v=>{if(v.key==='Escape'&&!e.hidden){moreShut();b.focus()}});
}
let saveState='saved';
function showStatus(){const e=$('#status'),t=syncText();e.textContent=saveState==='saved'?t||'Đã lưu':{saving:'Đang lưu…',error:'Chưa lưu được!'}[saveState];e.classList.toggle('bad',saveState==='error'||Y.state==='denied');$('#sstate').textContent=t;$('#nmore').classList.toggle('need',e.classList.contains('bad'))}
onStatus=s=>{saveState=s;showStatus()};onSaved=()=>pushSoon();
onRemote=got=>{ // dữ liệu đổi từ tab khác hoặc máy khác
  khRemote(got);
  if(got.some(g=>['tasks','plans','days'].includes(g[0]))){renderDay();ktBar();renderImp();drawMail();capChanged();drawMeet();gaBar();vocChanged();tkSoon();if(Y.ready&&got.some(g=>D[g[0]].get(g[1])?.rp))rpSoon()}
  if(got.some(g=>g[0]==='docs')&&!CV.on)renderDay();if(got.some(g=>g[1]==='menu')){navDraw();if($('#navdlg').open)navRows()}if($('#bxdlg').open&&got.some(g=>g[1]==='khung'))bxRows();
  if(got.some(g=>['days','docs','notes','tasks'].includes(g[0])))renderLinks();
  if(got.some(g=>g[0]==='tasks'||g[0]==='plans')){if(!drag&&!$('#calpage').hidden)renderCal();if(!pd)renderPlans();frChanged()}
  if(got.some(g=>g[1]==='kieu'))richStyled();
  skyChanged();pnChanged();for(const [s,id] of got){pastSeen(s,raw(s,id));peekSeen(id)}pastChanged();tnChanged();feChanged(got);
  const inks=got.filter(g=>g[0]==='ink').map(g=>g[1]);for(const id of inks)HIST.delete(id); // nét đã đổi nên bỏ lịch sử hoàn tác cũ
  if(N.note){const cur=pg()?.id,n=noteRd(N.note.id);if(!n&&isLocked(N.note))toast('Ghi chú này vừa được khoá ở máy khác.');N.note=n&&!n.del?n:null;if(N.note){const i=n.pages.findIndex(p=>p.id===cur);N.page=i>=0?i:Math.min(N.page,n.pages.length-1)}}
  if(RD.open&&got.some(g=>g[1]===RD.open.id)){const d=D.docs.get(RD.open.id);if(!d||d.del)closeDoc();else{RD.open=d;if(d.toc)RD.toc=d.toc;glChip();paintMarks();if(!$('#rpanel').hidden)panel()}}
  if(inks.includes(RD.board?.o.id()))RD.board.draw();
  if($('#notepage').hidden)return;if(got.some(g=>g[0]!=='ink'&&g[0]!=='tasks'))renderSide();
  if(!N.note||got.some(g=>g[1]===N.note.id)){
    renderPage(); // giữ nguyên chỗ cuộn và ô đang gõ
    for(const v of N.views)if(inks.includes(v.id))v.board.draw();
  }else{const l=N.views.filter(v=>inks.includes(v.id));l.forEach(v=>v.board.draw());if(l.length)toolbar();foInk()}
};
async function backupInfo(){const t=await meta('backup');$('#binfo').textContent=t?`Lần sao lưu gần nhất: ${new Date(t).toLocaleString('vi-VN')}.`:'Bạn chưa sao lưu lần nào.';
  $('#bopen').classList.toggle('need',(live('tasks').length+live('notes').length)>3&&(!t||Date.now()-t>7*864e5))}
if(!ART&&(location.protocol==='https:'||location.hostname==='localhost')){ // bản web: cài được lên màn hình chính, mở được khi mất mạng
  const l=document.createElement('link');l.rel='manifest';l.href='manifest.webmanifest';document.head.append(l);navigator.serviceWorker?.register('sw.js').catch(console.error);
}
(async()=>{
  try{await openStore()}catch(e){console.error(e);onStatus('error');$('#nostore').hidden=false}
  await Promise.all([400,600,700].map(w=>document.fonts.load(w+' 16px "Be Vietnam Pro"','Aạ'))).catch(()=>{});
  if((db||ART)&&!D.books.size)['Ghi chú chung','Từ vựng','Ngữ pháp','Requirement'].forEach((n,i)=>save('books',{id:'book'+i,n,c:i+1,u:0},true)); // id cố định để hai máy không tạo sổ trùng
  initCal();initNotes();initTags();initMove();initTick();initAppt();initKit();initSend();initLock();initFlap();initTable();initShelf();initMind();initHand();initChart();initPlans();initSubs();initWait();initCalc();initEq();initRead();initGoal();initCards();initPeek();initSnap();initWand();initShort();initPlanner();initDay();initBoxes();initOnly();initImp();initCount();initThree();initLinks();initMail();initMeet();initGa();initRepeat();initSay();initMeetTask();initCalPen();initFree();initFull();initVoc();initKn();initAsk();initSky();initPin();initPast();initTint();initFeed();const shared=initCap();initFocus();if(ART)initClaude();PL.id=await meta('plan').catch(()=>{});const last=await meta('lastNote').catch(()=>{});{const n=last&&noteRd(last);if(n&&!n.del)N.note=n}
  document.querySelectorAll('nav [data-p]').forEach(b=>b.onclick=()=>show(b.dataset.p));
  initMore();navInit();initFind();initLearn();initHold();initNet();initLookup();initDim();
  $('#bopen').onclick=()=>{backupInfo();$('#bdlg').showModal()};$('#bclose').onclick=()=>$('#bdlg').close();
  $('#bsave').onclick=async()=>{if(!await saveFile(`lich-ghi-chu-${today()}.json`,backupJSON(),'application/json'))return;await meta('backup',Date.now());backupInfo()};
  $('#bload').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const r=restoreJSON(await f.text());await flush();if(N.note){N.note=noteRd(N.note.id);if(!N.note||N.note.del)N.note=null;else N.page=Math.min(N.page,N.note.pages.length-1)}HIST.clear();richStyled();$('#bdlg').close();show(document.body.dataset.page);toast(`Đã gộp ${r.n} mục từ file sao lưu${r.bad?`, bỏ qua ${r.bad} mục hỏng`:''}.`)}catch(x){toast('Không đọc được file: '+(x instanceof SyntaxError?'file bị hỏng.':x.message))}};
  // Giao diện: kieu = cute | pro. Dễ thương giữ màu ở mau, Chuyên nghiệp giữ nền ở nen (sang | toi | may), nên đổi qua lại không mất lựa chọn cũ
  const LK={},lk=(k,v)=>{if(v===undefined){try{return LK[k]??localStorage.getItem(k)}catch{return LK[k]}}LK[k]=v;try{localStorage.setItem(k,v)}catch{}};
  const theme=()=>{skinOn(LK);const e=document.documentElement.dataset,pro=e.kieu==='pro',on=(q,k,v)=>document.querySelectorAll(q+' button').forEach(b=>b.setAttribute('aria-pressed',b.dataset[k]===v));
    on('#looks','look',pro?'pro':'cute');on('#shade','nen',lk('nen')||'may');on('#themes','th',e.th);$('#shade').hidden=!pro;$('#themes').hidden=pro;
    document.querySelector('[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--side').trim();dimSync()};
  const pick=(k,v)=>{if(!v)return;lk(k,v);theme();const p=document.body.dataset.page;if(p)show(p==='note'&&RD.tab==='meet'?'meet':p)}; // vẽ lại trang vì cỡ chữ đổi
  theme();$('#looks').onclick=e=>pick('kieu',e.target.closest('[data-look]')?.dataset.look);$('#shade').onclick=e=>pick('nen',e.target.closest('[data-nen]')?.dataset.nen);$('#themes').onclick=e=>pick('mau',e.target.closest('[data-th]')?.dataset.th);
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);addEventListener('storage',e=>{if(['kieu','nen','mau'].includes(e.key))theme()});
  $('#sync').hidden=!syncOn;$('#blocal').hidden=syncOn&&!ART;$('#sin').onclick=()=>FB.signIn().catch(e=>{console.error(e);if(!/popup-closed|cancelled/.test(e.code))toast(e.code==='auth/popup-blocked'?'Chrome đã chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên rồi thử lại.':'Chưa đăng nhập được: '+(e.code||e.message))});$('#sout').onclick=()=>FB.signOut();
  if(db)onStatus('saved');backupInfo();{const t=await meta('tab').catch(()=>{}),last=await meta('opened').catch(()=>{}),rd=D.docs.get(await meta('src').catch(()=>{})),T=today();meta('opened',T);show((last===T||t==='note'&&rd&&!rd.del&&Date.now()-Math.max(rd.u||0,rd.t2||0)<216e5)&&['note','pin','plan','cal','imp','link','meet','voc','ask','sky','past','tint','feed','help',...(ART?[]:['mail'])].includes(t)?t:'day');remind(); /* lần mở đầu tiên trong ngày thì vào trang Hôm nay, trừ khi vừa đọc sách trong 6 giờ qua (đọc khuya quá nửa đêm) */const s=await meta('src').catch(()=>{});if(document.body.dataset.page==='note'&&RD.tab!=='meet'&&s&&D.docs.get(s)&&!D.docs.get(s).del)openDoc(s);else{const k=await meta('peek').catch(()=>{});if(k&&!isLocked(k)&&document.body.dataset.page==='note'&&RD.tab!=='meet'&&!split())peekOpen(k)}}
  shared?.();odBack();if(db)tamTidy();
  if(db||ART)startSync().catch(syncFail);
})();

/* ---- Nút X trên mọi bảng: gắn lúc bảng mở, nên bảng thêm sau này cũng tự có. Bấm X giống hệt bấm phím Esc ---- */
{const open=HTMLDialogElement.prototype.showModal,X='<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg>';
HTMLDialogElement.prototype.showModal=function(){
  if(!this.querySelector(':scope>.dx')){const b=document.createElement('button');b.type='button';b.className='ib dx';b.title='Đóng';b.setAttribute('aria-label','Đóng');b.innerHTML=X;b.onclick=e=>{e.stopPropagation();if(this.dispatchEvent(new Event('cancel',{cancelable:true})))this.close()};this.prepend(b)}
  open.call(this);const t=$('#toast');if(!t.hidden)this.append(t); // nút Hoàn tác vẫn bấm được khi bảng mở ra, và không mất theo khi bảng đóng
  this.addEventListener('close',()=>{if(this.contains(t))(document.querySelector('dialog[open]')||document.body).append(t)},{once:true})}}
/* ---- Hỏi lại trước khi xoá: sure('trang 3','…',()=>xoá). Mọi thao tác xoá trong app đi qua đây; tẩy nét bút thì không ---- */
function sure(what,more,go){const g=$('#dedlg');$('#deh').textContent=`Xoá ${what}?`;$('#dep').textContent=more||'';$('#dep').hidden=!more;$('#deno').onclick=()=>g.close();$('#deok').onclick=()=>{g.close();go()};if(!g.open)g.showModal();$('#deno').focus()}
const cutName=(s,n=60)=>{s=String(s||'').replace(/\s+/g,' ').trim();return `"${s.length>n?s.slice(0,n)+'…':s}"`};
