/* ---- Knowledge: Tiếng Anh (từ vựng, ngữ pháp, bài đọc, phân tích câu, trò chơi) và Cái khác ----
   Nội dung soạn sẵn nằm trong một file riêng của người dùng, không có trong mã nguồn. Bản web: file nạp vào D.days, mỗi phần là {id:'kb-…', kb:{k:'w'|'gram'|'book'|'ex', l:[…]}}.
   Bản artifact: file nằm cạnh trang, đọc thẳng; khi web dùng chung Neon thì chép vào Neon cho web nhận (kbShare).
   Mục "Cái khác": {id:'kn-…', c, kn:{t:tên, g:nhóm, x:nội dung}}. */
const KN={sec:'en',tab:'voc',q:'',g:null,ed:null,open:new Set},KB={sig:null,busy:null,err:false,w:[],gram:[],book:[],ex:{},mine:null};
const KNT=[['voc','Từ vựng'],['gram','Ngữ pháp'],['read','Bài đọc'],['ana','Phân tích câu'],['game','Trò chơi']];
const kbOk=()=>KB.w.length>0||KB.gram.length>0;
function kbFill(l){
  const by=k=>l.filter(r=>r.kb.k===k).sort((a,b)=>a.id<b.id?-1:1),t=new Map;for(const r of by('w')){const o=t.get(r.kb.t)||{t:r.kb.t,n:r.kb.tn,e:r.kb.te,l:[]};o.l.push(...r.kb.l);t.set(r.kb.t,o)}
  KB.w=[...t.values()].sort((a,b)=>a.t-b.t);KB.gram=by('gram').flatMap(r=>r.kb.l);KB.book=by('book').flatMap(r=>r.kb.l);KB.ex=Object.fromEntries(by('ex').map(r=>[r.kb.lv,new Map(r.kb.l.map(x=>[x.id,x]))]));
}
function kbSync(){
  if(ART){if(KB.sig||KB.busy||KB.err||$('#vocpage').hidden&&!live('days').some(r=>r.gr))return;KB.busy=fetch('so-tu.json').then(r=>{if(!r.ok)throw Error('kb '+r.status);return r.json()}).then(o=>{KB.sig='file';kbFill(o.days.filter(r=>r.kb));KB.mine={app:o.app,v:o.v,days:o.days.filter(r=>!r.kb),docs:o.docs||[]}}).catch(e=>{console.warn('kho',e);KB.err=true}).finally(()=>{KB.busy=null;vocChanged()});return}
  const l=live('days').filter(r=>r.kb),s=l.map(r=>r.id+r.u).join();if(s!==KB.sig){KB.sig=s;kbFill(l)}
}
const kbLeft=()=>KB.mine?KB.mine.days.filter(r=>!D.days.has(r.id)).length+KB.mine.docs.filter(r=>!D.docs.has(r.id)).length:0;
function kbCard(){
  if(ART){if(KB.busy)return '<p role="status">Đang mở kho bài học…</p>';if(KB.err)return '<div class="kcard"><p>Chưa mở được kho bài học.</p><button class="btn" data-kn="retry">Thử lại</button></div>';const n=kbLeft();return n?`<div class="kcard"><p><b>Mang sổ cũ sang đây</b><br>Các từ bạn đang học bên Sổ Từ Chăm Chỉ, lịch ôn, sách đang đọc và câu đã phân tích.</p><button class="btn pri" data-kn="mine">Mang sang</button></div>`:''}
  if(!kbOk()&&Y.neon)return '<div class="kcard"><p><b>Kho từ và bài ngữ pháp đang chờ chuyển sang</b><br>Bạn mở artifact một lần, kho sẽ tự hiện ở đây sau khoảng một phút. Không cần chọn file.</p></div>';
  return kbOk()?'':'<div class="kcard"><p><b>Mang Sổ Từ Chăm Chỉ sang</b><br>Chọn file so-tu.json để có kho từ, bài ngữ pháp và các từ bạn đang học. Chỉ cần làm một lần, máy khác tự nhận khi đã đăng nhập.</p><label class="btn pri">Chọn file<input type="file" id="kbf" accept=".json,application/json"></label></div>';
}
async function kbTake(text){try{const r=restoreJSON(text);await flush();kbSync();renderVoc();vocBadge();toast(`Đã mang sang ${r.n} phần${r.bad?`, bỏ qua ${r.bad} phần hỏng`:''}.`)}catch(e){console.warn('kho',e);toast(e instanceof SyntaxError?'File này bị hỏng.':'Không đọc được file: '+e.message)}}
/* ---- Khung trang ---- */
const knBusy=()=>KN.sec==='other'?!!KN.ed||!!document.activeElement?.closest?.('#knform'):KN.tab==='gram'?GM.v==='quiz':KN.tab==='read'?!!RG.cur||RG.busy:KN.tab==='ana'?SA.busy||document.activeElement?.id==='satext':KN.tab==='game'?PG.v==='play':false;
const knDeep=()=>KN.sec==='en'&&(KN.tab==='voc'?VO.v!=='list':KN.tab==='gram'?GM.v!=='list':KN.tab==='read'?!!RG.cur:KN.tab==='game'?PG.v!=='menu':false);
function knHead(){
  const h=$('#knhead');h.hidden=knDeep();if(h.hidden)return;const g=KB.gram.length?gmDue().length:0,n={voc:vDue().length,gram:g};
  h.innerHTML=`<div class="kh"><h1>Knowledge</h1><div class="seg" role="group" aria-label="Phần">${[['en','Tiếng Anh'],['other','Cái khác']].map(([k,t])=>`<button data-ks="${k}" aria-pressed="${KN.sec===k}">${t}</button>`).join('')}</div></div>${KN.sec==='en'?`<div class="ktabs" role="group" aria-label="Mục">${KNT.map(([k,t])=>`<button class="pill${KN.tab===k?' on':''}" data-kt="${k}" aria-pressed="${KN.tab===k}">${t}${n[k]?` <i>${n[k]}</i>`:''}</button>`).join('')}</div>${kbCard()}`:''}`;
}
function knBody(e){if(KN.sec==='other')return drawKn(e);({gram:drawGm,read:drawRg,ana:drawSa,game:drawPg})[KN.tab](e)}
const knTop=()=>$('#vocpage').scrollTop=0;
function knGo(tab){KN.sec='en';KN.tab=tab;meta('ktab',tab);renderVoc();knTop()}
/* ---- Kho từ soạn sẵn ---- */
const vHave=()=>{const s=new Set;for(const r of vocs()){s.add(foldS(r.vo.w));for(const x of r.vo.fam||[])s.add(foldS(x.w))}return s};
const kbWord=i=>{for(const t of KB.w){const x=t.l.find(x=>x.i===i);if(x)return x}return null};
const kbVo=({i,...vo})=>structuredClone(vo),KBM=new WeakMap,kbMean=x=>{let s=KBM.get(x);if(s==null)KBM.set(x,s=foldS(x.w+' '+vMean(x)));return s}; // nhớ lại chữ đã bỏ dấu để tìm nhanh
function packRows(){
  if(!KB.w.length)return `<p class="empty">${KB.busy?'Đang mở kho từ…':ART?'Chưa mở được kho từ.':'Kho từ sẽ hiện ở đây khi kho bài học đã sang.'}</p>`;
  const q=foldS(VO.q.trim()),T=KB.w.find(t=>t.t===VO.tp),have=vHave();
  if(!T&&!q)return `<div class="ktop">${KB.w.map(t=>{const n=t.l.filter(x=>have.has(foldS(x.w))).length;return `<button data-kn="topic" data-t="${t.t}"><b>${esc(t.n)}</b><span>${esc(t.e)}</span><small>${n?`${n}/${t.l.length} từ đã có trong sổ`:t.l.length+' từ'}</small></button>`}).join('')}</div>`;
  const l=(T?T.l:KB.w.flatMap(t=>t.l)).filter(x=>!q||kbMean(x).includes(q)),max=VO.max||100,free=T&&!q?l.filter(x=>!have.has(foldS(x.w))):[];
  return `${T?`<div class="kbar"><button class="btn" data-kn="topics">${icn('left')}Chủ đề</button><h2>${esc(T.n)}</h2>${free.length?`<button class="btn" data-kn="ten">Thêm ${Math.min(10,free.length)} từ tiếp theo</button>`:''}</div>`:''}${l.length?`<ul class="vl">${l.slice(0,max).map(x=>`<li><button class="vt" data-kn="word" data-i="${esc(x.i)}"><b lang="en">${esc(x.w)}${x.lv?` <i>${esc(x.lv)}</i>`:''}</b><span>${esc(vMean(x))}</span><small>${esc([x.p,x.k,x.col?'bài học đầy đủ':''].filter(Boolean).join(' · '))}</small></button>${vSay(x.w)}${have.has(foldS(x.w))?'<em>Đã có</em>':`<button class="btn" data-kn="add" data-i="${esc(x.i)}" aria-label="Thêm ${esc(x.w)} vào sổ">Thêm</button>`}</li>`).join('')}</ul>${l.length>max?`<button class="btn" data-kn="more">Xem thêm ${Math.min(100,l.length-max)} từ</button>`:''}`:'<p class="empty">Không có từ nào khớp.</p>'}`;
}
function kbAdd(l){const got=l.map(x=>({id:'v'+x.i,c:Date.now(),u:D.days.get('v'+x.i)?.u,vo:{...kbVo(x),pr:{'':vNew()}}}));for(const r of got)save('days',r);vocChanged();toast(got.length>1?`Đã thêm ${got.length} từ vào sổ và lịch ôn.`:`Đã thêm "${got[0].vo.w}" vào sổ và lịch ôn.`,()=>{for(const r of got){r.del=1;save('days',r)}vocChanged()})}
/* ---- Cái khác ---- */
const kns=()=>live('days').filter(r=>r.kn),knGroups=()=>[...new Set(kns().map(r=>r.kn.g).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
function drawKn(e){
  if(KN.ed){const r=D.days.get(KN.ed),m=r?.kn||{t:'',g:KN.g||'',x:''};e.innerHTML=`<button class="btn vback" data-kn="kback">${icn('left')}Cái khác</button><form id="knform" class="vw kform" novalidate><h1>${r?'Sửa mục':'Thêm mục'}</h1><label>Tên<input name="t" maxlength="200" value="${esc(m.t)}"></label><label>Nhóm<input name="g" maxlength="40" list="kngl" placeholder="Ví dụ: Excel, nấu ăn, sức khoẻ" value="${esc(m.g||'')}"></label><datalist id="kngl">${knGroups().map(g=>`<option value="${esc(g)}">`).join('')}</datalist><label>Nội dung<textarea name="x" rows="10">${esc(m.x||'')}</textarea></label><p id="knerr" class="err" role="alert" hidden></p><div class="ra"><button class="btn pri">Lưu</button><button type="button" class="btn" data-kn="kback">Bỏ</button></div></form>`;return}
  const all=kns().sort((a,b)=>b.c-a.c),gs=knGroups();if(KN.g&&!gs.includes(KN.g))KN.g=null;
  if(!$('#knlist'))e.innerHTML=`<div class="vtool"><button class="btn pri" data-kn="new">${icn('plus')}Thêm mục</button><input id="knq" type="search" placeholder="Tìm trong phần này" aria-label="Tìm trong Cái khác"></div><div id="kngs" class="ktabs"></div><section id="knlist"></section>`;
  $('#knq').hidden=!all.length;if(document.activeElement!==$('#knq'))$('#knq').value=KN.q;$('#kngs').innerHTML=gs.length?[[null,'Tất cả'],...gs.map(g=>[g,g])].map(([g,t])=>`<button class="pill${KN.g===g?' on':''}" data-kg="${esc(g||'')}" aria-pressed="${KN.g===g}">${esc(t)}</button>`).join(''):'';knList();
}
function knList(){
  const q=foldS(KN.q.trim()),all=kns(),l=all.filter(r=>(!KN.g||r.kn.g===KN.g)&&(!q||foldS([r.kn.t,r.kn.g,r.kn.x].join(' ')).includes(q))).sort((a,b)=>b.c-a.c);
  $('#knlist').innerHTML=l.length?l.map(r=>`<details class="vg" data-kid="${esc(r.id)}"${KN.open.has(r.id)?' open':''}><summary><span>${esc(r.kn.t)}</span><small>${esc(r.kn.g||'')}</small></summary><div class="kx">${esc(r.kn.x||'Chưa có nội dung.').replace(/https?:\/\/[^\s<]+/g,u=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`)}</div><div class="ra"><button class="btn" data-kn="kedit" data-i="${esc(r.id)}">Sửa</button><button class="btn" data-kn="kcopy" data-i="${esc(r.id)}">Chép</button><button class="btn" data-kn="kdel" data-i="${esc(r.id)}">Xoá</button></div></details>`).join(''):`<p class="empty">${all.length?'Không có mục nào khớp.':'Phần này để dành cho những kiến thức khác. Khi nào cần, bạn bấm Thêm mục.'}</p>`;
}
/* ---- Bấm và gõ ---- */
function initKn(){
  $('#sax').onclick=()=>$('#sadlg').close();$('#sadlg').onclick=v=>{const s=v.target.closest('[data-vsay]');if(s)return vSpeak(s.dataset.vsay);const b=v.target.closest('[data-sa]');if(b)saClick(b)};$('#sadlg').onclose=()=>{if(SA.busy){SA.run++;SA.busy=false}};
  const P=$('#vocpage');meta('ktab').then(t=>{if(KNT.some(([k])=>k===t)&&KN.tab==='voc'&&VO.v==='list'){KN.tab=t;renderVoc()}}).catch(()=>{});
  P.addEventListener('change',async v=>{if(v.target.id==='kbf'){const f=v.target.files[0];v.target.value='';if(f)kbTake(await f.text())}if(v.target.id==='saimg'){const f=v.target.files[0];v.target.value='';if(f)saPic(f)}});
  P.addEventListener('toggle',v=>{const i=v.target.dataset?.kid;if(i)v.target.open?KN.open.add(i):KN.open.delete(i)},true);
  P.addEventListener('input',v=>{const t=v.target;if(t.id==='knq'){KN.q=t.value;knList()}else if(t.id==='gmq'){GM.q=t.value;gmList()}else if(t.id==='satext')SA.text=t.value;else if(t.dataset.rb)rgType(t);else if(t.dataset.xk)pgCell(t)});
  P.addEventListener('submit',v=>{const f=v.target;v.preventDefault();if(f.id==='gmans')return gmAnswer(f.a.value);if(f.id==='pgans')return pgEnd(vCheck(f.a.value,PG.cur.w)>0,f.a.value);if(f.id!=='knform')return;
    const t=f.t.value.trim();$('#knerr').hidden=!!t;if(!t){$('#knerr').textContent='Bạn gõ tên cho mục này nhé.';return f.t.focus()}const o=D.days.get(KN.ed),r=o||{id:'kn-'+uid(),c:Date.now()};r.kn={t,g:f.g.value.trim(),x:f.x.value.trim()};save('days',r);KN.ed=null;KN.open.add(r.id);renderVoc();knTop();toast('Đã lưu.')});
  P.addEventListener('keydown',v=>{if(v.target.dataset?.xk)pgKey(v)});
  document.addEventListener('keydown',v=>{if(P.hidden||v.ctrlKey||v.metaKey||v.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(v.target.tagName)||document.querySelector('dialog[open]'))return;if(KN.sec==='en'&&KN.tab==='game'&&PG.v==='play'&&PG.g==='hang'&&/^[a-z]$/i.test(v.key))pgLetter(v.key.toLowerCase());else if(KN.sec==='en'&&KN.tab==='gram'&&GM.v==='quiz'&&/^[1-4]$/.test(v.key))gmPick(+v.key-1)});
  P.addEventListener('click',v=>{
    const q=s=>v.target.closest(s);let b;
    if(b=q('[data-ks]')){KN.sec=b.dataset.ks;KN.ed=null;renderVoc();return knTop()}if(b=q('[data-kt]'))return knGo(b.dataset.kt);if(b=q('[data-kg]')){KN.g=b.dataset.kg||null;return renderVoc()}
    if(b=q('[data-gm]'))return gmClick(b);if(b=q('[data-rg]'))return rgClick(b);if(b=q('[data-sa]'))return saClick(b);if(b=q('[data-pg]'))return pgClick(b);
    if(!(b=q('[data-kn]')))return;const a=b.dataset.kn,i=b.dataset.i,r=D.days.get(i);
    if(a==='retry'){KB.err=false;kbSync();return renderVoc()}if(a==='mine')return kbTake(JSON.stringify(KB.mine));
    if(a==='topic'||a==='topics'){VO.tp=+b.dataset.t||null;VO.q='';VO.max=100;renderVoc();return knTop()}if(a==='more'){VO.max=(VO.max||100)+100;return void($('#vlist').innerHTML=vRows())}
    if(a==='ten'){const have=vHave();return kbAdd(KB.w.find(t=>t.t===VO.tp).l.filter(x=>!have.has(foldS(x.w))).slice(0,10))}if(a==='add')return kbAdd([kbWord(i)]);
    if(a==='word'){const x=kbWord(i),o=vHas(x.w);Object.assign(VO,o?{v:'word',id:o.id,draft:null,pk:null}:{v:'word',id:null,draft:kbVo(x),pk:i},{err:'',open:new Set});renderVoc();return knTop()}
    if(a==='new'){KN.ed='new';renderVoc();return knTop()}if(a==='kback'){KN.ed=null;return renderVoc()}if(a==='kedit'){KN.ed=i;renderVoc();return knTop()}
    if(a==='kcopy')return copyText(`${r.kn.t}\n${r.kn.x||''}`.trim(),'Đã chép.');if(a==='kdel'){r.del=1;save('days',r);knList();return toast(`Đã xoá "${r.kn.t}"`,()=>{delete r.del;save('days',r);renderVoc()})}
  });
}
