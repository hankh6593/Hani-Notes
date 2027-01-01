/* ---- Nhãn của ghi chú: #khách, #họp, #tiếng Anh ----
   Lưu ngay ở n.kw (ô từ khoá cũ), các nhãn cách nhau bằng dấu phẩy, nên từ khoá đã gõ trước đây tự thành nhãn và máy chưa cập nhật vẫn đọc được.
   Không phân biệt hoa thường, có phân biệt dấu (họp khác hộp). Ghi chú có khoá không góp nhãn vào danh sách chung.
   TG.on: các nhãn đang lọc; chọn nhiều nhãn thì ghi chú phải có đủ. Lọc dùng chung cho cột bên và trang kệ. Tất cả chạy trên máy. */
const TG={on:new Map,all:false,id:null},TGN=8,TGH=[160,345,28,205,265,48,95,310];
const tgClean=s=>String(s||'').normalize('NFC').replace(/[,;#\s]+/g,' ').trim(),tgKey=s=>tgClean(s).toLocaleLowerCase('vi');
const tgUniq=l=>{const m=new Map;for(const x of l){const c=tgClean(x),k=tgKey(c);if(k&&!m.has(k))m.set(k,c)}return m};
const tgMap=n=>tgUniq(String(n?.kw||'').split(/[,;#\n]/)),tgHas=(n,ks)=>{const m=tgMap(n);return [...ks].every(k=>m.has(k))};
const tgText=n=>[...tgMap(n).values()].map(x=>'#'+x).join(' ');
function tgAll(l=live('notes')){const m=new Map;for(const n of l)for(const [k,t] of tgMap(n)){const x=m.get(k);if(!x)m.set(k,{k,t,c:1,u:n.u});else{x.c++;if(n.u>x.u){x.u=n.u;x.t=t}}}return [...m.values()].sort((a,b)=>b.c-a.c||a.t.localeCompare(b.t,'vi'))}
const tgNotes=()=>live('notes').filter(n=>tgHas(n,TG.on.keys())).sort((a,b)=>b.u-a.u);
const tgHue=k=>{let h=0;for(const c of k)h=(h*31+c.codePointAt(0))>>>0;return TGH[h%TGH.length]};
const tgChip=(x,on,more='')=>`<button type="button" class="tg" data-tg="${esc(x.t)}" style="--h:${tgHue(x.k)}" ${on==null?'':`aria-pressed="${!!on}"`}><span>#${esc(x.t)}</span>${more}</button>`;
const tgTitle=()=>[...TG.on.values()].map(t=>'#'+t).join(' và ');
const tgFilter=r=>r&&TG.on.size?{...r,res:r.res.filter(x=>tgHas(x.n,TG.on.keys()))}:r;
/* ---- Hàng nhãn ở cột bên và trên kệ: nhãn đang chọn đứng trước, rồi tới nhãn còn đi cùng được, nên không bao giờ lọc ra trống ---- */
function tgRow(){
  const l=tgAll(TG.on.size?tgNotes():undefined).filter(x=>!TG.on.has(x.k)),show=TG.all?l:l.slice(0,TGN),on=[...TG.on];
  if(!l.length&&!on.length)return '';
  return on.map(([k,t])=>tgChip({k,t},1,icn('x'))).join('')+(on.length===1?`<button type="button" class="tg tgo" data-tgedit title="Đổi tên hoặc xoá nhãn" aria-label="Đổi tên hoặc xoá nhãn #${esc(on[0][1])}">⋯</button>`:'')+show.map(x=>tgChip(x,0,`<small>${x.c}</small>`)).join('')+(l.length>TGN?`<button type="button" class="tg tgo" data-tgall>${TG.all?'Thu gọn':`Thêm ${l.length-TGN} nhãn`}</button>`:'');
}
function tgBar(){ // gọi đầu mỗi lần vẽ cột bên
  if(TG.on.size){const have=new Map(tgAll().map(x=>[x.k,x.t]));for(const k of [...TG.on.keys()])have.has(k)?TG.on.set(k,have.get(k)):TG.on.delete(k)}
  const e=$('#tagbar'),h=RD.tab==='notes'?tgRow():'';e.hidden=!h;if(e._h!==h)e.innerHTML=e._h=h;
}
const tgSide=()=>{const l=tgNotes();return `<p class="count">${l.length} ghi chú có ${esc(tgTitle())}</p>`+l.map(n=>`<button class="nitem tgn" ${n.id===N.note?.id?'aria-current="true"':''} data-note="${esc(n.id)}" data-p="0">${isMind(n)?icn(mindIc(n)):''}<span>${esc(plainName(n))}<small>${esc(D.books.get(n.book)?.n||'')}</small></span><small>${dm(iso(new Date(n.c)))}</small></button>`).join('')};
function tgShelf(box){ // trang kệ khi đang lọc: các ghi chú cùng nhãn từ mọi sổ
  const l=tgNotes(),row=tgRow(),key=['tg',box.clientWidth,row,...l.map(n=>n.id+n.u+(D.ink.get(n.pages[0].id)?.u||'')+D.books.get(n.book)?.n)].join();if(key===SH.key)return;SH.key=key;const bs=new Set(l.map(n=>n.book)).size;
  box.innerHTML=`<div class="bar shbar">${shBack('shelf','Về kệ sổ')}<span>Kệ sổ</span></div><div class="tghead"><h1>${esc(tgTitle())}</h1><p>${l.length} ghi chú${bs>1?` trong ${bs} sổ`:''}</p></div><div class="tgrow">${row}</div>${shGrid(l,n=>`${esc(D.books.get(n.book)?.n||'')} · ${dm(iso(new Date(n.c)))}`)}`;shThumbs(box);
}
function tgToggle(t){const k=tgKey(t);if(TG.on.has(k))TG.on.delete(k);else TG.on.set(k,tgClean(t));TG.all=false;if(!$('#shelfpage').hidden)SH.book=null;renderSide()}
function tgClear(){TG.on.clear();TG.all=false}
function tgOpen(t){openShelf();TG.on.set(tgKey(t),tgClean(t));N.q=$('#q').value='';renderSide()} // bấm nhãn trên ghi chú: mở trang các ghi chú cùng nhãn
function tgClick(e){
  const b=e.target.closest('[data-tg],[data-tgall],[data-tgedit]');if(!b)return false;const d=b.dataset;
  if('tgall' in d){TG.all=!TG.all;renderSide()}else if('tgedit' in d)tgMenu(b);else tgToggle(d.tg);return true;
}
/* ---- Đổi tên, xoá một nhãn ở mọi ghi chú ---- */
function tgEach(k,to){ // to rỗng là bỏ nhãn
  const was=[];for(const s of liveNotes()){const n=noteRd(s.id);if(!n||!tgHas(n,[k]))continue;was.push([n.id,n.kw]);n.kw=[...tgUniq([...tgMap(n)].map(([a,t])=>a===k?to:t)).values()].join(', ');save('notes',n)}return was;
}
function tgMenu(at){
  const [[k,t]]=TG.on,back=(was,kk)=>()=>{for(const [id,kw] of was){const n=noteRd(id);if(n&&!n.del){n.kw=kw;save('notes',n)}}tgClear();if(kk)TG.on.set(kk,t);tgDraw()},shut=liveNotes().some(n=>n.lk&&!noteRd(n.id))?' Ghi chú đang khoá thì không đổi.':'';
  menu(at,[['Đổi tên nhãn',()=>ask('Tên nhãn',t,v=>{const to=tgClean(v),nk=tgKey(v);if(!to||to===t)return;const was=tgEach(k,to);tgClear();TG.on.set(nk,to);tgDraw();toast(`Đã đổi thành "#${to}" ở ${was.length} ghi chú.${shut}`,back(was,k))})],
    ['Xoá nhãn này',()=>sure(`nhãn "#${t}"`,`Ghi chú vẫn còn nguyên, chỉ bỏ nhãn này.${shut}`,()=>{const was=tgEach(k,'');tgClear();tgDraw();toast(`Đã xoá nhãn "#${t}" khỏi ${was.length} ghi chú`,back(was,k))}),'bad']]);
}
const tgDraw=()=>{tgHead();renderSide()};
/* ---- Nhãn trên đầu ghi chú và bảng chọn nhãn ---- */
function tgHead(){
  const n=N.note,e=$('#ntags');if(!n){e.textContent='';e._h='';return}const m=[...tgMap(n)],h=m.map(([k,t])=>tgChip({k,t})).join('')+`<button type="button" class="tg tgadd" id="tgadd" aria-label="${m.length?'Sửa nhãn':'Thêm nhãn'}" title="${m.length?'Thêm hoặc bỏ nhãn':'Thêm nhãn'}">${icn('tag')}${m.length?'':'Thêm nhãn'}</button>`;if(e._h!==h)e.innerHTML=e._h=h;
}
function tgDlg(){TG.id=N.note.id;$('#tgq').value='';tgList();$('#tgdlg').showModal();if(matchMedia('(hover:hover) and (pointer:fine)').matches)$('#tgq').focus()}
function tgList(){
  const n=noteRd(TG.id);if(!n)return;const mine=tgMap(n),all=tgAll(),has=new Set(all.map(x=>x.k));for(const [k,t] of mine)if(!has.has(k))all.push({k,t,c:1}); // nhãn của ghi chú khoá đang mở
  const q=tgClean($('#tgq').value),f=foldS(q),k=tgKey(q),l=all.filter(x=>!f||foldS(x.t).includes(f)).sort((a,b)=>mine.has(b.k)-mine.has(a.k));
  const neu=k&&!all.some(x=>x.k===k)?`<button type="button" class="btn pri tgnew" data-tgnew>${icn('plus')}<span>Tạo nhãn #${esc(q)}</span></button>`:'';
  $('#tgl').innerHTML=neu+(all.length?'':'<p class="hint">Chưa có nhãn nào. Gõ tên nhãn ở trên, hoặc chọn nhanh:</p>')+`<div class="tgrow">${(all.length?l:['khách','họp','tiếng Anh'].map(t=>({k:tgKey(t),t}))).map(x=>tgChip(x,mine.has(x.k),mine.has(x.k)?icn('check'):x.c?`<small>${x.c}</small>`:'')).join('')}</div>`;
}
function tgPut(t,add){ // add: chỉ thêm, không bỏ
  const n=noteRd(TG.id),k=tgKey(t);if(!n||!k)return;const m=tgMap(n);if(m.has(k)){if(add)return;m.delete(k)}else m.set(k,tgAll().find(x=>x.k===k)?.t||tgClean(t));n.kw=[...m.values()].join(', ');save('notes',n);
  $('#tgq').value='';tgList();tgDraw();
}
function initTags(){
  document.querySelector('svg symbol').parentNode.insertAdjacentHTML('beforeend','<symbol id="i-tag" viewBox="0 0 24 24"><path d="M4 5.500A1.500 1.500 0 0 1 5.500 4h6.300a2 2 0 0 1 1.400.6l6.200 6.200a2 2 0 0 1 0 2.800l-5.800 5.800a2 2 0 0 1-2.800 0l-6.200-6.200a2 2 0 0 1-.6-1.400z"/><circle cx="8.500" cy="8.500" r="1.300"/></symbol>');
  document.body.insertAdjacentHTML('beforeend',`<dialog id="tgdlg" aria-labelledby="tgh"><h2 id="tgh">Nhãn của ghi chú</h2><form id="tgf" novalidate><input id="tgq" type="text" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="Gõ để tìm hoặc tạo nhãn" aria-label="Gõ để tìm hoặc tạo nhãn"></form><div id="tgl"></div><div class="acts"><button type="button" class="btn pri" id="tgok">Xong</button></div></dialog>`);
  const enter=()=>{for(const t of $('#tgq').value.split(/[,;#\n]/))tgPut(t,1);tgList()};
  $('#tagbar').onclick=tgClick;$('#ntags').onclick=e=>{if(e.target.closest('#tgadd'))return tgDlg();const t=e.target.closest('[data-tg]')?.dataset.tg;if(t)tgOpen(t)};
  $('#tgf').onsubmit=e=>{e.preventDefault();enter()};$('#tgq').oninput=e=>{if(!e.isComposing&&/[,;\n]/.test(e.target.value))enter();else tgList()};
  $('#tgl').onclick=e=>{const b=e.target.closest('[data-tg],[data-tgnew]');if(b)tgPut(b.dataset.tg??$('#tgq').value)};$('#tgok').onclick=()=>{enter();$('#tgdlg').close()};
}
