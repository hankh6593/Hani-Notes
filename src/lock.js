/* ---- Khoá ghi chú bằng mã số ----
   Ghi chú có khoá được mã hoá thật: trong D, IndexedDB, Neon/Firestore và file sao lưu chỉ còn "vỏ"
     notes: {id, book, c, u, name: tên hiện ở ngoài (có thể trống), pages:[một trang rỗng], lk:{v, k: bao khoá, d: nội dung}}
     ink:   {id, note, u, s:[], lk:{k: id khoá, d}} (nét viết và ảnh của ghi chú đó)
   Nội dung nén rồi mã bằng AES-GCM với một khoá ngẫu nhiên. Bao khoá giữ khoá đó hai lần: gói bằng mã số (w) và gói bằng mã dự phòng (r), đều qua PBKDF2.
   Bao khoá đang dùng ở bản ghi 'khoa' trong kho days (kh); mỗi ghi chú cũng mang theo một bản nên file sao lưu tự mở được.
   Đã nhập mã thì bản đọc được chỉ nằm trong bộ nhớ: KH.open (ghi chú) và KH.ink (nét, ảnh; D.ink.get tự lấy ở đây trước).
   Mã khác: noteRd(id) để lấy bản đọc và sửa được (null nếu đang khoá), rồi save() như thường; khTake chặn lại và mã hoá. live('notes') không có ghi chú khoá, nên phần mới tự giấu. */
const KH={open:new Map,ink:new Map,keys:new Map,dirty:new Map,keep:new Map,job:Promise.resolve(),t:0,busy:false,raw:0,at:Date.now(),miss:0,wait:0};
const KHIDLE=5*6e4,KHN=6e5,KHMIN=6;
const raw=(s,id)=>Map.prototype.get.call(D[s],id);
D.ink.get=id=>KH.ink.get(id)||raw('ink',id);
const isLocked=n=>!!raw('notes',n?.id??n)?.lk;
const noteOf=id=>KH.open.get(id)?.n||raw('notes',id);
const noteRd=id=>{const n=noteOf(id);return n&&!n.lk?n:null};
/* ---- Mã hoá ---- */
const khRnd=n=>crypto.getRandomValues(new Uint8Array(n));
async function khSealB(key,bytes){const iv=khRnd(12),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes)),b=new Uint8Array(12+c.length);b.set(iv);b.set(c,12);return b64(b)}
async function khOpenB(key,s){const b=unb64(s);return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12)))}
const khPack=async(mk,o)=>khSealB(mk,await zip(o)),khUnpack=async(mk,s)=>unzip(await khOpenB(mk,s));
const khMk=b=>crypto.subtle.importKey('raw',b,'AES-GCM',true,['encrypt','decrypt']);
async function khWrap(code,salt,n){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(code.normalize('NFC')),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:unb64(salt),iterations:n},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
const KHABC='23456789ABCDEFGHJKLMNPQRSTUVWXYZ',khCode=()=>[...khRnd(20)].map((x,i)=>(i&&i%5===0?'-':'')+KHABC[x&31]).join(''),khClean=s=>s.toUpperCase().replace(/[^A-Z0-9]/g,'');
async function khPin(env,mk,pin){const s=b64(khRnd(16));return {...env,n:KHN,s,w:await khSealB(await khWrap(pin,s,KHN),new Uint8Array(await crypto.subtle.exportKey('raw',mk))),t:/\D/.test(pin)?1:0}}
async function khNew(pin){ // khoá mới: trả về mã dự phòng để hiện đúng một lần
  const b=khRnd(32),mk=await khMk(b),code=khCode(),rs=b64(khRnd(16)),env=await khPin({v:1,id:uid(),rs,rn:KHN,r:await khSealB(await khWrap(khClean(code),rs,KHN),b)},mk,pin);return {mk,env,code};
}
async function khTry(env,code,rec){try{return await khMk(await khOpenB(await khWrap(rec?khClean(code):code,rec?env.rs:env.s,rec?env.rn:env.n),rec?env.r:env.w))}catch{return null}}
const khEnv=()=>{const r=raw('days','khoa');return r&&!r.del&&r.kh||[...D.notes.values()].find(n=>n.lk&&!n.del)?.lk.k||null};
/* ---- Lưu: save() gọi vào đây trước ---- */
function khTake(s,x){
  if(x.lk)return false;const id=s==='notes'?x.id:x.note,r=raw('notes',id);if(!r?.lk)return false;
  const o=KH.open.get(id);if(!o){toast('Ghi chú này đang khoá nên chưa sửa được. Bạn mở khoá rồi làm lại nhé.');return true}
  const e=raw(s,x.id);if(e)e.u=Math.max(Date.now(),(e.u||0)+1); // để đồng bộ biết máy này vừa sửa, dù chưa mã hoá xong
  if(s==='notes'){o.n=x;if(x.del){r.del=1;khDrop(id)}}else KH.ink.set(x.id,x);
  x.u=e?.u||Date.now();KH.dirty.set(s+'/'+x.id,[s,x,o]);onStatus('saving');peekSeen(x.id);KH.t||=setTimeout(khSeal,300);return true;
}
const khStubN=(n,env,d,r)=>({id:n.id,book:n.book,c:n.c,u:Math.max(n.u||0,r?.u||0),name:r?.lk?r.name:'',pages:[{id:'lk',tpl:'linev',f:{}}],lk:{v:1,k:env,d},...(r?.del?{del:1}:{})});
const khStubI=(x,env,d)=>({id:x.id,note:x.note,u:Math.max(x.u||0,raw('ink',x.id)?.u||0),s:[],lk:{k:env.id,d,...(KH.keep.has(x.id)?{o:KH.keep.get(x.id)}:{})},...(x.del?{del:1}:{})});
function khSeal(){
  clearTimeout(KH.t);KH.t=0;return KH.job=KH.job.then(async()=>{
    while(KH.dirty.size){const q=[...KH.dirty];KH.dirty.clear();KH.busy=true;
      try{const l=await Promise.all(q.map(async([,[s,x,o]])=>[s,x,o,await khPack(o.mk,x)]));
        for(const [s,x,o,d] of l){if(!isLocked(s==='notes'?x.id:x.note))continue;const y=s==='notes'?khStubN(x,o.env,d,raw('notes',x.id)):khStubI(x,o.env,d);save(s,y);x.u=y.u}
      }catch(e){console.error('khoa',e);for(const [k,v] of q)if(!KH.dirty.has(k))KH.dirty.set(k,v);onStatus('error');KH.t||=setTimeout(khSeal,5000);return false}finally{KH.busy=false}}
    return true});
}
function khDrop(id){KH.open.delete(id);for(const [k,x] of KH.ink)if(x.note===id){KH.ink.delete(k);KH.keep.delete(k);HIST.delete(k)}}
/* ---- Mở ---- */
async function khLoad(id){
  for(let k=0;k<4;k++){
    const r=raw('notes',id),key=KH.keys.get(r?.lk?.k.id);if(!r?.lk||!key)return false;const of=r.lk.of||id,st=[...D.ink.values()].filter(x=>x.note===of&&x.lk);
    const n=await khUnpack(key.mk,r.lk.d),keep=new Map,more=[];
    const ink=await Promise.all(st.map(async x=>{const y=await khUnpack((KH.keys.get(x.lk.k)||key).mk,x.lk.d),has=new Set((y.s||[]).map(a=>JSON.stringify(a))),add=l=>{for(const a of l||[]){const j=JSON.stringify(a);if(!has.has(j)){has.add(j);y.s.push(a);more.push(y)}}};add(x.s); // nét của máy khác viết cùng lúc
      for(const a of x.lk.o||[])try{add((await khUnpack((KH.keys.get(a.k)||key).mk,a.d)).s);more.push(y)}catch{keep.set(x.id,[...(keep.get(x.id)||[]),a])}y.u=x.u;if(x.del)y.del=1;else delete y.del;return y}));
    if(raw('notes',id)!==r||st.some(x=>raw('ink',x.id)!==x))continue; // vừa có bản mới về
    let N1=n,I1=ink;if(of!==id){let t=JSON.stringify([n,ink]);for(const i of new Set([...n.pages.map(p=>p.id),...ink.map(x=>x.id)]))t=t.replaceAll(JSON.stringify(i),JSON.stringify((i.startsWith('img_')?'img_':'')+uid()));[N1,I1]=JSON.parse(t)}
    Object.assign(N1,{id,book:r.book,c:r.c,u:r.u});delete N1.del;for(const [a] of KH.ink)if(KH.ink.get(a).note===id&&!KH.dirty.has('ink/'+a))KH.ink.delete(a);
    KH.open.set(id,{n:N1,mk:key.mk,env:r.lk.k});for(const x of I1){x.note=id;if(keep.has(x.id))KH.keep.set(x.id,keep.get(x.id));if(!KH.dirty.has('ink/'+x.id))KH.ink.set(x.id,x)}
    if(of!==id){for(const x of I1)save('ink',x);save('notes',N1)}else for(const y of new Set(more))save('ink',y);
    return true}
  return false;
}
async function khAsk(id){ // mở một ghi chú khoá, hỏi mã nếu cần. Trả về true khi đã đọc được
  const r=raw('notes',id);if(!r||r.del)return false;if(!r.lk||KH.open.has(id))return true;KH.at=Date.now();
  if(!KH.keys.has(r.lk.k.id)&&!await khEnter(r.lk.k,'Mở ghi chú khoá',r.name?cutName(r.name):''))return false;
  try{if(await khLoad(id)){khBtn();return true}}catch(e){console.error('khoa',e)}toast('Chưa mở được ghi chú này. Có thể dữ liệu chưa về đủ, bạn thử lại sau một chút nhé.');return false;
}
// Dữ liệu vừa đổi từ máy khác hoặc tab khác. Ghi chú đang mở thì đọc lại; khoá đã bỏ hoặc đã xoá thì thôi giữ bản trong bộ nhớ
function khRemote(got){
  if(got.kh)return;const ids=new Set;for(const [s,id] of got)if(s==='notes'&&KH.open.has(id))ids.add(id);else if(s==='ink'){const n=raw('ink',id)?.note;if(KH.open.has(n))ids.add(n)}
  for(const id of ids){const r=raw('notes',id);if(!r?.lk||r.del){khDrop(id);for(const [k,[s,x]] of KH.dirty)if((s==='notes'?x.id:x.note)===id)KH.dirty.delete(k);continue}
    khSeal().then(()=>KH.open.has(id)&&khLoad(id)).then(ok=>{if(!ok)return;const l=[['notes',id],...[...KH.ink.values()].filter(x=>x.note===id).map(x=>['ink',x.id])];l.kh=1;onRemote(l)}).catch(e=>console.error('khoa',e))}
}
/* ---- Khoá lại ---- */
async function khShut(say){
  if(!KH.keys.size&&!KH.open.size)return true;
  const mine=N.note&&KH.open.has(N.note.id),pk=PK.id&&KH.open.has(PK.id);if(mine){N.board.unsel();if(isMind(N.note))mindDone()}
  if(await khSeal()===false||KH.dirty.size){toast('Chưa lưu xong nên chưa khoá lại được. App sẽ thử lại.');return false}
  if(mine||pk)document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  for(const id of [...KH.open.keys()]){for(const p of KH.open.get(id).n.pages){HIST.delete(p.id);MI.hist.delete(p.id)}khDrop(id)}KH.keys.clear();
  if(pk){peekClose(mine);$('#pkname b').textContent=''}
  if(mine){wandOff();wandShut();gaHalt();$('#toast').hidden=true;for(const v of N.views){if(act===v.board)act=null;v.sheet.remove()}N.views=[];N.note=null;N.shown=N.at=null;$('#nname').value=$('#nname').placeholder='';tgHead();
    mindOpen(null);MI.els.forEach(e=>e.remove());MI.els.clear();$('#gpages').textContent=$('#toc').textContent='';FO.rows=[];if(document.body.dataset.page==='note'){renderSide();renderPage();$('#notepage').classList.toggle('focus',split())}}
  khBtn();pnChanged();if(say)toast('Đã khoá lại. Lần sau mở cần nhập mã.');return true;
}
function khIdle(){if((KH.keys.size||KH.open.size)&&!GA.st&&Date.now()-KH.at>KHIDLE)khShut()}
/* ---- Khoá một ghi chú, bỏ khoá, đổi mã ---- */
function khInks(n){ // nét và ảnh thuộc về ghi chú này; ảnh còn dùng ở chỗ khác thì để nguyên
  const pg=new Set(n.pages.map(p=>p.id)),own=x=>pg.has(x.id)||x.note===n.id,all=[...D.ink.values()],mine=all.filter(own),src=new Set,els=new Set;
  for(const x of mine)for(const i of mvRefs(x.s).img)src.add(i);for(const p of n.pages)for(const m of p.mm||[])if(m.g)src.add(m.g);
  for(const x of [...all,...KH.ink.values()])if(!own(x)&&!x.del)for(const i of mvRefs(x.s).img)els.add(i);for(const m of live('notes'))if(m!==n)for(const p of m.pages)for(const y of p.mm||[])if(y.g)els.add(y.g);
  for(const r of live('days')){if(r.pi?.g)els.add(r.pi.g);for(const i of r.cap?.img||[])els.add(i)}
  return [...new Set([...mine,...[...src].map(i=>raw('ink',i)).filter(Boolean)])].filter(x=>!els.has(x.id)&&!x.lk);
}
async function khLock(n,label,{mk,env}){
  for(let k=0;k<5;k++){
    const l=khInks(n),sig=()=>n.u+'|'+khInks(n).map(x=>x.id+x.u).join(),was=sig();for(const x of l)x.note=n.id;
    const enc=async o=>{const j=JSON.stringify(o),d=await khPack(mk,o);if(JSON.stringify(await khUnpack(mk,d))!==j)throw Error('verify');return d}; // đọc thử lại trước khi bỏ bản thường
    const [d,...di]=await Promise.all([n,...l].map(enc));if(sig()!==was||raw('notes',n.id)!==n)continue;
    KH.keys.set(env.id,{mk,env});KH.open.set(n.id,{n,mk,env});
    l.forEach((x,i)=>{KH.ink.set(x.id,x);const y=khStubI(x,env,di[i]);save('ink',y);x.u=y.u});const y=khStubN(n,env,d);y.name=label;save('notes',y);n.u=y.u;
    for(const r of live('days'))if(r.pi?.k==='n'&&r.pi.n===n.id&&r.pi.t){r.pi.t='';save('days',r)} // tên ghi chú từng chép sang bảng ghim
    KH.at=Date.now();await flush();return true}
  return false;
}
async function khOff(id){
  if(await khSeal()===false||!KH.open.has(id))return toast('Chưa bỏ khoá được. Bạn thử lại nhé.');const {n}=KH.open.get(id),l=[...KH.ink.values()].filter(x=>x.note===id);
  for(const [k,[s,x]] of KH.dirty)if((s==='notes'?x.id:x.note)===id)KH.dirty.delete(k);
  KH.open.delete(id);for(const x of l){KH.ink.delete(x.id);KH.keep.delete(x.id)}KH.raw=1;try{for(const x of l)save('ink',x);save('notes',n)}finally{KH.raw=0}
  renderSide();khBtn();toast('Đã bỏ khoá. Ghi chú này lại tìm được như thường.');
}
async function khPinSet(key,pin){ // đổi mã số: chỉ gói lại khoá, không phải mã hoá lại nội dung
  await khSeal();const env=await khPin(key.env,key.mk,pin);KH.keys.set(env.id,{mk:key.mk,env});for(const o of KH.open.values())if(o.env.id===env.id)o.env=env;
  for(const r of [...D.notes.values()])if(r.lk?.k.id===env.id)save('notes',{...r,lk:{...r.lk,k:env}});const k=raw('days','khoa');if(!k||k.del||k.kh?.id===env.id)save('days',{id:'khoa',u:k?.u||0,kh:env});await flush();
}
/* ---- Hộp thoại ---- */
const khInp=(n,l,t)=>`<label>${l}<input name="${n}" type="text" class="khpin" ${t?'':'inputmode="numeric"'} autocomplete="off" autocapitalize="off" spellcheck="false" data-lpignore="true"></label>`;
function khDlg(html,ok,init){ // ok(form, báo lỗi) trả về giá trị thật thì đóng hộp và trả về giá trị đó
  return new Promise(res=>{const g=$('#khdlg');let out=null,busy=false;g.querySelector('#khbody').innerHTML=html;const f=g.querySelector('form'),er=g.querySelector('.err'),say=t=>{er.textContent=t;er.hidden=!t};
    g.onclose=()=>{g.onclose=null;g.querySelector('#khbody').textContent='';res(out)};g.querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>g.close());
    const abc=g.querySelector('[data-abc]');if(abc)abc.onclick=()=>{const on=f.querySelector('.khpin').inputMode!=='numeric';f.querySelectorAll('.khpin').forEach(i=>i.inputMode=on?'numeric':'text');abc.textContent=on?'Dùng cả chữ':'Chỉ dùng số';f.querySelector('.khpin').focus()};
    f.onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;const b=f.querySelector('.pri');b.disabled=true;say('');try{const v=await ok(f,say);if(v&&g.open){out=v;g.close()}}catch(x){console.error('khoa',x);say('Chưa làm được. Bạn thử lại nhé.')}finally{busy=false;b.disabled=false}};
    init?.(g,f);if(!g.open)g.showModal();f.querySelector('input:not([type=checkbox])')?.focus()})}
const khActs=(ok,more='')=>`<p class="err" role="alert" hidden></p><div class="acts">${more}<button type="button" class="btn" data-no>Thôi</button><button class="btn pri">${ok}</button></div>`;
const khTwo=(f,say)=>{const a=f.a.value.trim(),b=f.b.value.trim();if(a.length<KHMIN){say(`Mã cần ít nhất ${KHMIN} ký tự.`);f.a.focus();return ''}if(/^(.)\1+$/.test(a)||'01234567890'.includes(a)||'09876543210'.includes(a)){say('Mã này dễ đoán quá. Bạn chọn mã khác nhé.');f.a.focus();return ''}if(a!==b){say('Hai lần nhập chưa giống nhau.');f.b.select();return ''}return a};
async function khGuess(envs,code,rec,say){ // thử mã; sai 5 lần thì chờ 30 giây
  const left=Math.ceil((KH.wait-Date.now())/1000);if(left>0){say(`Bạn chờ ${left} giây rồi thử lại nhé.`);return null}
  for(const env of envs){const mk=code&&await khTry(env,code,rec);if(mk){KH.miss=0;const key={mk,env};KH.keys.set(env.id,key);KH.at=Date.now();return key}}
  if(++KH.miss>=5){KH.miss=0;KH.wait=Date.now()+3e4;say('Sai 5 lần rồi. Bạn chờ 30 giây rồi thử lại nhé.')}else say(rec?'Mã dự phòng chưa đúng.':'Mã chưa đúng.');return null;
}
async function khEnter(env,title,name){ // trả về {mk, env} hoặc null
  const cur=raw('days','khoa')?.kh,envs=[...(cur?.id===env.id&&cur.w!==env.w?[cur]:[]),env];
  const r=await khDlg(`<h2>${title}</h2><form class="g" novalidate>${name?`<p>${esc(name)}</p>`:''}${khInp('a','Mã số',envs[0].t)}${khActs('Mở','<button type="button" class="btn khlost" data-lost>Quên mã?</button>')}</form>`,async(f,say)=>{const k=await khGuess(envs,f.a.value.trim(),false,say);if(!k)f.a.select();return k},(g,f)=>{g.querySelector('[data-lost]').onclick=()=>{KH.lost=true;g.close()}});
  if(KH.lost){KH.lost=false;return khLost(envs)}return r;
}
async function khLost(envs){
  const key=await khDlg(`<h2>Quên mã số</h2><form class="g" novalidate><p>Nhập mã dự phòng 20 ký tự app đã đưa lúc bạn đặt mã lần đầu. Xong bạn sẽ đặt mã số mới.</p><label>Mã dự phòng<input name="a" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX"></label><p class="hint">Mất cả mã số lẫn mã dự phòng thì không ai mở được nữa.</p>${khActs('Tiếp')}</form>`,(f,say)=>khGuess(envs,f.a.value,true,say));
  if(!key)return null;await khChange(key,'Đặt mã số mới');return KH.keys.get(key.env.id)||key;
}
async function khChange(key,title='Đổi mã số'){
  const ok=await khDlg(`<h2>${title}</h2><form class="g" novalidate><p>Mã mới dùng cho mọi ghi chú khoá. Mã dự phòng cũ vẫn dùng được.</p>${khInp('a','Mã số mới, ít nhất 6 số')}${khInp('b','Nhập lại mã mới')}<button type="button" class="lk" data-abc>Dùng cả chữ</button>${khActs('Lưu mã mới')}</form>`,async(f,say)=>{const p=khTwo(f,say);if(!p)return false;await khPinSet(key,p);return true});
  if(ok)toast('Đã đổi mã số cho mọi ghi chú khoá.');return ok;
}
const khSaveCode=code=>khDlg(`<h2>Cất mã dự phòng</h2><form class="g" novalidate><p>Quên mã số thì chỉ mã này mở lại được. App chỉ hiện một lần.</p><p class="khcode">${code}</p><div class="khtwo"><button type="button" class="btn" data-cp>Chép mã</button><button type="button" class="btn" data-dl>Tải thành file</button></div><p class="hint">Cất ở chỗ khác với app, ví dụ chép ra giấy.</p><label class="khck"><input type="checkbox" name="c"> Mình đã cất mã dự phòng</label><p class="err" role="alert" hidden></p><div class="acts"><button class="btn pri">Khoá ghi chú</button></div></form>`,(f,say)=>{if(f.c.checked)return true;say('Bạn cất mã rồi đánh dấu vào ô trên nhé.')},g=>{
  g.querySelector('[data-cp]').onclick=async e=>{try{await navigator.clipboard.writeText(code);e.target.textContent='Đã chép'}catch{getSelection().selectAllChildren(g.querySelector('.khcode'))}};
  g.querySelector('[data-dl]').onclick=()=>saveFile('ma-du-phong-ghi-chu.txt',`Mã dự phòng để mở ghi chú khoá trong app Lịch và ghi chú:\n\n${code}\n\nDùng khi quên mã số: mở ghi chú khoá, bấm "Quên mã?" rồi nhập mã này.\n`,'text/plain')});
async function khStart(n){ // nút ổ khoá trên một ghi chú chưa khoá
  if(!globalThis.crypto?.subtle||!globalThis.CompressionStream)return toast('Trình duyệt này chưa mã hoá được. Bạn mở bằng Chrome bản mới nhé.');
  if(GA.st&&GA.note===n.id)return toast('Bạn dừng ghi âm trước rồi khoá nhé.');N.board.unsel();if(isMind(n))mindDone();
  const env=khEnv(),key=env&&KH.keys.get(env.id),au=gaList(n.id).length,tk=live('tasks').filter(t=>t.nl?.n===n.id).length;
  const warn=[au?`${au} đoạn ghi âm của ghi chú này chỉ được giấu, chưa mã hoá.`:'',tk?`${tk} việc lấy từ ghi chú này vẫn hiện tên ngoài lịch.`:'','File sao lưu đã tải trước đây vẫn còn bản chưa khoá.'].filter(Boolean);
  let made=null;const got=await khDlg(`<h2>Khoá ghi chú này</h2><form class="g" novalidate><p>Chữ, nét viết và ảnh được mã hoá. Ghi chú không còn hiện trong ô tìm, Đoạn tô, Hỏi lại, Bầu trời, Nhìn lại.</p>
    ${env?key?'':khInp('a','Mã số bạn đang dùng',env.t):khInp('a','Đặt mã số, ít nhất 6 số')+khInp('b','Nhập lại mã số')+'<button type="button" class="lk" data-abc>Dùng cả chữ</button><p class="hint">Một mã dùng chung cho mọi ghi chú khoá. Mã dài hoặc có chữ thì khó bị dò hơn.</p>'}
    <label>Tên hiện ở ngoài, ai cầm máy cũng thấy<input name="l" type="text" maxlength="80" autocomplete="off" placeholder="Để trống thì hiện: Ghi chú đã khoá"></label><ul class="khwarn">${warn.map(w=>`<li>${w}</li>`).join('')}</ul>${khActs(env?'Khoá':'Tiếp',env&&!key?'<button type="button" class="btn khlost" data-lost>Quên mã?</button>':'')}</form>`,async(f,say)=>{
      const label=f.l.value.trim();if(!env){const p=khTwo(f,say);if(!p)return false;made=await khNew(p);return {label,key:made}}
      const k=key||await khGuess([env],f.a.value.trim(),false,say);return k&&{label,key:k}},g=>{const b=g.querySelector('[data-lost]');if(b)b.onclick=()=>{KH.lost=true;g.close()}});
  if(KH.lost){KH.lost=false;if(await khLost([env]))khStart(n);return}if(!got)return;
  if(made&&!await khSaveCode(made.code))return toast('Chưa khoá, vì mã dự phòng chưa được cất.');
  if(N.note!==n&&noteRd(n.id)!==n)return toast('Ghi chú vừa đổi. Bạn bấm khoá lại nhé.');
  try{if(made)save('days',{id:'khoa',u:raw('days','khoa')?.u||0,kh:made.env});if(!await khLock(n,got.label,got.key))throw Error('busy')}catch(e){console.error('khoa',e);return toast('Chưa khoá được. Ghi chú vẫn như cũ, bạn thử lại nhé.')}
  N.q=$('#q').value='';renderSide();khBtn();pnChanged();skyChanged();toast('Đã khoá. Để yên 5 phút thì app tự khoá lại.',null,['Khoá lại ngay',()=>khShut(1)]);
}
async function khLabel(id){const r=raw('notes',id);ask('Tên hiện ở ngoài',r.name||'',v=>{const x=raw('notes',id);if(x?.lk){save('notes',{...x,name:v.slice(0,80)});renderSide()}})}
function khMenu(){
  const n=N.note;if(!n)return;if(!isLocked(n))return khStart(n);const id=n.id;
  menu($('#khbtn'),[['Khoá lại ngay',()=>khShut(1)],['Đổi tên hiện ở ngoài',()=>khLabel(id)],['Đổi mã số',async()=>{const e=KH.open.get(id)?.env,k=e&&await khEnter(e,'Nhập mã đang dùng');if(k)khChange(k)}],['Bỏ khoá ghi chú này',async()=>{const e=KH.open.get(id)?.env;if(e&&await khEnter(e,'Nhập mã để bỏ khoá'))khOff(id)}]]);
}
function khBtn(){const b=$('#khbtn');if(!b)return;const on=isLocked(N.note),l=on?'Ghi chú này có khoá':'Khoá ghi chú bằng mã số';b.hidden=!N.note;b.classList.toggle('on',on);b.title=l;b.setAttribute('aria-label',l);b.querySelector('use').setAttribute('href',on?'#i-unlock':'#i-lock')}
function initLock(){
  document.querySelector('svg symbol').parentNode.insertAdjacentHTML('beforeend','<symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="10.500" width="14" height="9.500" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500M12 14.500v2"/></symbol><symbol id="i-unlock" viewBox="0 0 24 24"><rect x="5" y="10.500" width="14" height="9.500" rx="2.500"/><path d="M8 10.500V7.500a4 4 0 0 1 7.700-1.500M12 14.500v2"/></symbol>');
  $('#nsend').insertAdjacentHTML('beforebegin',`<button class="ib" id="khbtn" hidden>${icn('lock')}</button>`);document.body.insertAdjacentHTML('beforeend','<dialog id="khdlg" aria-label="Khoá ghi chú"><div id="khbody"></div></dialog>');
  $('#khbtn').onclick=khMenu;const hand=()=>{if(Date.now()-KH.at>KHIDLE)khIdle();KH.at=Date.now()};for(const e of ['pointerdown','keydown','wheel','touchmove'])addEventListener(e,hand,{capture:true,passive:true});
  setInterval(khIdle,15000);document.addEventListener('visibilitychange',()=>{if(document.hidden)khSeal().then(flush);else khIdle()});
  addEventListener('pagehide',()=>khSeal().then(flush));addEventListener('beforeunload',e=>{if(KH.dirty.size||KH.busy){khSeal().then(flush);e.preventDefault()}});
}
