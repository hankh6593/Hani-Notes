/* ---- Gửi ghi chú: chọn cả ghi chú hoặc một trang, thành ảnh hoặc PDF ----
   Mỗi trang được dựng lại đúng như trên màn hình (cùng buildView, objEl, paint), gói vào một ảnh SVG rồi vẽ ra canvas, nên thứ gì
   nằm trên trang bằng phần tử thường hay canvas cũng tự có mặt trong hình. Mọi việc chạy trên máy; chỉ gửi khi người dùng bấm và tự chọn nơi nhận.
   Trình duyệt chỉ cho mở bảng chia sẻ ngay lúc bấm, nên hình được chuẩn bị xong trước rồi nút Gửi mới bật. */
const SD={all:true,at:0,pdf:false,run:0,files:null,made:new Map,over:new Set,url:''};
const SDMAX=10; // số ảnh Chrome cho chia sẻ một lần
const sdName=n=>[...plainName(n).replace(/[\\/:*?"<>|\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().replace(/^\.+/,'')].slice(0,60).join('').trim()||'Ghi chú';
/* ---- Dựng trang ở ngoài màn hình ---- */
function sdPaper(p,host){ // giống trang trên màn hình ở cỡ 1:1. Trả về {el,w,h,over}: over là có chữ gõ tràn khỏi ô
  const t=template(p.tpl),mk=(c,to)=>{const e=document.createElement('div');e.className=c;to.append(e);return e},page=mk('npage',host),v={p,t,bg:mk('bg',page),fields:mk('fields',page)};
  page.style.cssText=`width:${t.w}px;height:${t.h}px;overflow:hidden`;buildView(v);const l=D.ink.get(p.id)?.s||[],B={w:t.w,h:t.h},under=mk('obs under',page);
  const c=document.createElement('canvas');c.width=t.w*2;c.height=t.h*2;c.style.cssText=`width:${t.w}px;height:${t.h}px`;paint(c.getContext('2d'),l,2);page.append(c);
  const top=mk('obs over',page);for(const s of l)if(isObj(s))(isPic(s)?under:top).append(s.k==='l'?sdFlap(s):objEl(s,B));page.classList.toggle('hasfl',l.some(s=>s.k==='l'));
  const over=[...v.fields.children].some(e=>e._f?.kind==='area'&&usedH(e)>e._f.h+4);for(const e of v.fields.children)e.style.overflow='hidden';
  return {el:page,w:t.w,h:t.h,over};
}
function sdFlap(s){ // giấy lật: mặt đang thấy trên màn hình, bỏ các nút. fresh=1 để không lấy mất phần tử đang hiện trên trang
  const e=flEl(s,{S:2},1);e.querySelectorAll('button').forEach(b=>{if(!b.classList.contains('fx'))return b.remove();const x=document.createElement('span');x.className='fx';b.replaceWith(x)});return e;
}
function sdMind(host){ // mindmap và các kiểu ghi chú bằng hình: chép phần đang hiện, bỏ nút bấm và dấu đang chọn
  let a=1e9,b=1e9,c=-1e9,d=-1e9;const see=(x,y,w,h)=>{a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x+w);d=Math.max(d,y+h)};
  for(const q of MI.pos.values())see(q.x,q.y,q.w,q.h);if(MI.ext)see(MI.ext[0],MI.ext[1],MI.ext[2]-MI.ext[0],MI.ext[3]-MI.ext[1]);const r=MI.pos.get('r');if(r)see(r.x,r.y-44,1,1);
  const m=36;a-=m;b-=m;c+=m;d+=m;const w=Math.ceil(c-a),h=Math.ceil(d-b),box=document.createElement('div'),x=$('#mworld').cloneNode(true);
  box.id='mind';box.dataset.k=MI.p.tpl;box.className=MI.one?'one':'';box.style.cssText=`position:relative;display:block;width:${w}px;height:${h}px;overflow:hidden;background:var(--bg)`;x.style.transform=`translate(${-a}px,${-b}px)`;
  const no=DK[MI.p.tpl]?.y||'Ý mới';x.querySelectorAll('.mn').forEach(e=>{e.classList.remove('on','ed','aim','flash','lift');delete e.dataset.drop;const t=e.querySelector('.mt');if(t?.dataset.ph===no)delete t.dataset.ph});
  x.querySelectorAll('.mst').forEach(e=>{e.classList.remove('on');e.querySelector('i').remove()});x.querySelectorAll('#mfolds>*').forEach(e=>{if(!(e.matches('.mlb:not(.no)')||e.matches('.mz')&&/^\d+$/.test(e.textContent)))e.remove()});x.querySelectorAll('.hx.on').forEach(e=>e.classList.remove('on'));
  box.append(x);host.append(box);return {el:box,w,h};
}
/* ---- Thành hình ---- */
async function sdDraw(o){
  const {el,w,h}=o,src=[...el.querySelectorAll('canvas')],out=el.cloneNode(true);
  out.querySelectorAll('canvas').forEach((c,i)=>{const g=document.createElement('img'),s=getComputedStyle(src[i]);g.src=src[i].toDataURL();g.style.cssText=`${c.style.cssText};position:${s.position};left:${s.left};top:${s.top};mix-blend-mode:${s.mixBlendMode}`;c.replaceWith(g)});
  out.querySelectorAll('[contenteditable]').forEach(e=>e.removeAttribute('contenteditable'));
  const syms=document.createElement('div'),need=new Set([...out.querySelectorAll('use')].map(u=>u.getAttribute('href')?.slice(1)).filter(Boolean));for(const i of need){const s=document.getElementById(i);if(s)syms.append(s.cloneNode(true))}
  const css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n'),fonts=new Set([el,...el.querySelectorAll('*')].map(e=>getComputedStyle(e).fontFamily)),fam=[...fonts].join(); // chỉ kèm phông có dùng
  const sheet=css.replace(/@font-face\s*\{[^}]*\}/g,f=>{const n=f.match(/font-family:\s*"?([^;"}]+)/)?.[1];return n&&fam.includes(n)?f:''});
  // Hình gửi đi luôn nền sáng, kể cả khi app đang ở nền tối
  const R=document.documentElement,th=R.dataset.th==='toi'?'sang':R.dataset.th,b=getComputedStyle(document.body),S='http://www.w3.org/2000/svg',svg=document.createElementNS(S,'svg'),fo=document.createElementNS(S,'foreignObject'),box=document.createElement('div'),st=document.createElement('style');
  for(const [k,v] of Object.entries(R.dataset))svg.dataset[k]=v;if(th)svg.dataset.th=th;
  // Hình to nhất khoảng 16 triệu điểm để máy tính bảng không hết bộ nhớ
  const k=Math.min(Math.max(w,h)<1000?3:2,7000/w,7000/h,Math.sqrt(16e6/(w*h))),W=Math.round(w*k),H=Math.round(h*k);
  for(const [n,v] of [['width',W],['height',H],['viewBox',`0 0 ${w} ${h}`]])svg.setAttribute(n,v);fo.setAttribute('width',w);fo.setAttribute('height',h);
  st.textContent=sheet;syms.style.display='none';box.style.cssText=`width:${w}px;height:${h}px;font:${b.font};color:var(--ink);-webkit-font-smoothing:antialiased`;box.append(st,syms,out);fo.append(box);svg.append(fo);
  const xml=new XMLSerializer().serializeToString(svg).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,''),im=new Image;im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);await im.decode();
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),put=()=>{g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(im,0,0,W,H)};put();
  if(/^((?!chrome|chromium|android).)*safari/i.test(navigator.userAgent)){await new Promise(r=>setTimeout(r,250));put()} // Safari nạp phông và ảnh bên trong chậm một nhịp
  return c;
}
const sdBlob=(c,t,q)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('blob')),t,q));
async function sdPage(n,i,pdf){
  const p=n.pages[i],key=p.id+(pdf?'j':'p'),hit=SD.made.get(key);if(hit)return hit;
  const host=document.createElement('div');host.setAttribute('aria-hidden','true');host.inert=true;host.style.cssText='position:fixed;left:-30000px;top:0;pointer-events:none';document.body.append(host);
  try{const o=isMind(n)?sdMind(host):sdPaper(p,host);if(o.over)SD.over.add(i);await document.fonts?.ready;await Promise.all([...host.querySelectorAll('img')].filter(g=>g.getAttribute('src')).map(g=>g.decode().catch(()=>{})));
    const c=await sdDraw(o);let b=pdf?null:await sdBlob(c,'image/png');if(!b||b.size>4e6)b=await sdBlob(c,'image/jpeg',.92);const r={b,w:c.width,h:c.height,pw:o.w,ph:o.h};c.width=c.height=0;SD.made.set(key,r);return r;
  }finally{host.remove()}
}
/* ---- PDF: mỗi trang là một ảnh JPEG, cạnh dài bằng khổ A4 ---- */
async function sdPdf(pages,title){
  const enc=new TextEncoder,parts=[],at=[];let n=0;const add=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);n+=b.length},obj=(i,...x)=>{at[i]=n;add(i+' 0 obj\n');x.forEach(add);add('\nendobj\n')};
  add('%PDF-1.4\n');add(new Uint8Array([37,226,227,207,211,10]));const kid=i=>4+i*3,hex=[...title].flatMap(c=>c.length>1?[c.charCodeAt(0),c.charCodeAt(1)]:[c.charCodeAt(0)]).map(v=>v.toString(16).padStart(4,'0')).join('');
  obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_,i)=>kid(i)+' 0 R').join(' ')}]>>`);obj(3,`<</Title<FEFF${hex}>>>`);
  for(let i=0;i<pages.length;i++){const {b,w,h}=pages[i],k=841.89/Math.max(w,h),W=(w*k).toFixed(2),H=(h*k).toFixed(2),d=new Uint8Array(await b.arrayBuffer()),s=`q ${W} 0 0 ${H} 0 0 cm /I Do Q`,o=kid(i);
    obj(o,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${o+2} 0 R>>>>/Contents ${o+1} 0 R>>`);obj(o+1,`<</Length ${s.length}>>\nstream\n${s}\nendstream`);
    obj(o+2,`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${d.length}>>\nstream\n`,d,'\nendstream')}
  const x=n,c=at.length;add(`xref\n0 ${c}\n0000000000 65535 f \n`);for(let i=1;i<c;i++)add(String(at[i]).padStart(10,'0')+' 00000 n \n');add(`trailer\n<</Size ${c}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts,{type:'application/pdf'});
}
/* ---- Hộp thoại ---- */
const sdCan=f=>{try{return !!f?.length&&!!navigator.canShare?.({files:f})}catch{return false}};
function sdOpen(){
  const n=N.note;if(!n)return;N.board.unsel();if(isMind(n))mindDone();Object.assign(SD,{n,all:true,at:N.page,files:null});SD.made.clear();SD.over.clear();$('#sdh').textContent=`Gửi ${cutName(plainName(n))}`;
  const many=n.pages.length>1;$('#sdwhat').hidden=$('#sdpages').hidden=!many;$('#sdprev').hidden=many;$('#sdprev').removeAttribute('src');
  $('#sdpages').innerHTML=many?n.pages.map((p,i)=>{const t=template(p.tpl);return `<button type="button" data-i="${i}" aria-label="Chỉ gửi trang ${i+1}"><span class="th" style="aspect-ratio:${t.w}/${t.h}"><span class="paper" style="width:${t.w}px;height:${t.h}px">${t.html}</span></span><b>${i+1}</b></button>`}).join(''):'';
  $('#sddlg').showModal();$('#sdpages').querySelectorAll('.paper').forEach((e,i)=>drawPaper(e,n.pages[i]));sdPrep();
}
async function sdPrep(){ // chuẩn bị sẵn hình theo lựa chọn; đổi lựa chọn thì lượt cũ tự dừng
  const run=++SD.run,n=SD.n,many=n.pages.length>1,l=SD.all||!many?n.pages.map((_,i)=>i):[SD.at],go=$('#sdgo'),save=$('#sdsave'),copy=$('#sdcopy'),msg=$('#sdmsg');
  document.querySelectorAll('#sdwhat [data-all]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.all==='1')===SD.all));document.querySelectorAll('#sdkind [data-pdf]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.pdf==='1')===SD.pdf));
  $('#sdall').textContent=`Cả ghi chú (${n.pages.length} trang)`;$('#sdone').textContent=`Chỉ trang ${SD.at+1}`;document.querySelectorAll('#sdpages button').forEach((b,i)=>b.setAttribute('aria-pressed',l.includes(i)));
  SD.files=null;go.disabled=save.disabled=copy.disabled=true;copy.hidden=SD.pdf||l.length>1||!window.ClipboardItem;msg.textContent='Đang chuẩn bị…';
  try{
    const got=[];for(const i of l){if(l.length>1)msg.textContent=`Đang chuẩn bị trang ${got.length+1} trên ${l.length}…`;await new Promise(r=>setTimeout(r,0));if(run!==SD.run)return;got.push(await sdPage(n,i,SD.pdf));if(run!==SD.run)return}
    const name=sdName(n),tail=many&&!SD.all?` - trang ${SD.at+1}`:'';
    if(SD.pdf){const b=await sdPdf(got,plainName(n)+tail);if(run!==SD.run)return;SD.files=[new File([b],name+tail+'.pdf',{type:b.type})]}
    else SD.files=got.map((x,k)=>new File([x.b],name+(l.length>1?` - trang ${l[k]+1}`:tail)+(x.b.type==='image/png'?'.png':'.jpg'),{type:x.b.type}));
    if(!many){const u=SD.url;SD.url=URL.createObjectURL(got[0].b);$('#sdprev').src=SD.url;if(u)URL.revokeObjectURL(u)}
    const lots=!SD.pdf&&l.length>SDMAX,can=!lots&&sdCan(SD.files),size=SD.files.reduce((s,f)=>s+f.size,0)/1048576,cut=l.filter(i=>SD.over.has(i)).map(i=>i+1),flap=l.some(i=>(D.ink.get(n.pages[i].id)?.s||[]).some(s=>s.k==='l')),fold=isMind(n)&&(n.pages[0].mm||[]).some(x=>x.z);
    go.hidden=!can;go.disabled=save.disabled=copy.disabled=false;save.classList.toggle('pri',!can);
    msg.textContent=[lots?`Mỗi lần gửi được tối đa ${SDMAX} ảnh. Ghi chú này có ${l.length} trang, bạn chọn PDF để gửi một lần.`:`${SD.pdf?'1 file PDF':l.length+' ảnh'}, ${size<.1?'dưới 0,1':size.toFixed(1).replace('.',',')} MB.`+(can?'':' Máy này chưa mở được bảng chia sẻ, bạn lưu về máy rồi đính kèm.'),
      cut.length?`Trang ${cut.join(', ')} có chữ dài quá trang, phần tràn không nằm trong hình.`:'',flap?'Giấy lật chỉ hiện mặt đang mở trên màn hình.':'',fold?'Nhánh đang gập sẽ không hiện trong hình.':''].filter(Boolean).join(' ');
  }catch(e){if(run!==SD.run)return;console.warn('gui',e);msg.textContent='Chưa tạo được hình của ghi chú này. Bạn đóng rồi thử lại nhé.'}
}
async function sdShare(){
  if(!SD.files)return;const go=$('#sdgo');go.disabled=true;
  try{await navigator.share({files:SD.files,title:plainName(SD.n)});$('#sddlg').close()}
  catch(e){if(e?.name!=='AbortError'){console.warn('chia se',e?.name);go.hidden=true;$('#sdsave').classList.add('pri');$('#sdmsg').textContent='Chưa mở được bảng chia sẻ. Bạn bấm Lưu về máy, rồi đính kèm vào Zalo hay email nhé.'}}finally{go.disabled=!SD.files}
}
async function sdSave(){
  const l=SD.files,b=$('#sdsave');if(!l)return;b.disabled=true;let k=0;
  for(const f of l){if(!await saveFile(f.name,f,f.type))break;k++;if(l.length>1)await new Promise(r=>setTimeout(r,350))}
  b.disabled=!SD.files;if(k===l.length){$('#sddlg').close();toast(l.length>1?`Đã lưu ${k} ảnh về máy`:'Đã lưu về máy')}else if(k)$('#sdmsg').textContent=`Mới lưu được ${k} trên ${l.length} ảnh.`;
}
async function sdCopy(){
  const f=SD.files?.[0];if(!f)return;
  try{let b=f;if(f.type!=='image/png'){const m=await createImageBitmap(f),c=document.createElement('canvas');c.width=m.width;c.height=m.height;c.getContext('2d').drawImage(m,0,0);b=await sdBlob(c,'image/png')}await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);$('#sddlg').close();toast('Đã chép ảnh. Bạn dán vào Zalo hay email nhé.')}
  catch(e){console.warn('chep anh',e?.name);$('#sdmsg').textContent='Ở đây chưa chép được ảnh. Bạn bấm Lưu về máy nhé.'}
}
function initSend(){
  $('#nsend').onclick=sdOpen;$('#sdgo').onclick=sdShare;$('#sdsave').onclick=sdSave;$('#sdcopy').onclick=sdCopy;
  $('#sdwhat').onclick=e=>{const b=e.target.closest('[data-all]');if(b){SD.all=b.dataset.all==='1';sdPrep()}};$('#sdkind').onclick=e=>{const b=e.target.closest('[data-pdf]');if(b){SD.pdf=b.dataset.pdf==='1';sdPrep()}};
  $('#sdpages').onclick=e=>{const b=e.target.closest('[data-i]');if(b){SD.all=false;SD.at=+b.dataset.i;sdPrep()}};
  $('#sddlg').addEventListener('close',()=>{SD.run++;SD.files=null;SD.made.clear();$('#sdpages').textContent='';$('#sdprev').removeAttribute('src');if(SD.url){URL.revokeObjectURL(SD.url);SD.url=''}});
}
