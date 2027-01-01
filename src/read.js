// Nguồn mở cạnh ghi chú: sách PDF, EPUB và clip. Thông tin nằm ở D.docs {id,t,a,type,size,n,cover,url,note,pos,pct,view,marks,toc,cloud};
// file nằm ở kho "files" trên máy và (nếu đã đăng nhập) chia mảnh trong Firestore để máy khác đọc được.
const RD={open:null,mode:'read',text:false,board:null,i:1,n:1,gen:0,size:18,bg:'app',tab:'notes',hl:0,ratio:.5,urls:[],lines:new Map,hy:new Set,toc:[],last:null};
try{Object.assign(RD,JSON.parse(localStorage.getItem('doc')||'{}'))}catch{}
const saveRD=()=>{try{localStorage.setItem('doc',JSON.stringify({size:RD.size,bg:RD.bg,ratio:RD.ratio,hl:RD.hl,lay:RD.lay,cw:RD.cw,noauto:RD.noauto,nolearn:RD.nolearn,bh:RD.bh,csz:RD.csz,nobite:RD.nobite,nostamp:RD.nostamp}))}catch{}};
const HLC=['#ffd84d','#8fe3b0','#ffb0c8','#9fd0ff'],COARSE=matchMedia('(pointer:coarse)').matches;
const docs=t=>live('docs').filter(d=>t==='clip'?d.type==='clip':d.type!=='clip').sort((a,b)=>(b.t2||b.c)-(a.t2||a.c));
const mb=n=>n<1048576?Math.max(1,Math.round(n/1024))+' KB':(n/1048576).toFixed(n<1e7?1:0).replace('.',',')+' MB';
const icn=i=>`<svg class="ic" aria-hidden="true"><use href="#i-${i}"/></svg>`;
const loadJs=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(Error('net'))};document.head.append(s)});
// Trình duyệt đời cũ (máy đọc sách, tablet cũ) thiếu các tính năng PDF.js cần: dùng bản đã hạ cú pháp và có phần bù
const oldWeb=()=>!(Promise.withResolvers&&Promise.try&&window.AbortSignal?.any&&URL.parse);
async function pdfLib(){if(!pdfjsLib){const u=new URL('lib/',document.baseURI).href,x=ART?'.js':'.mjs',get=async o=>{const m=await import(u+(o?'old-pdf':'pdf.min')+x);m.GlobalWorkerOptions.workerSrc=u+(o?'old-worker':'pdf.worker.min')+x;return m};
  try{pdfjsLib=await get(oldWeb())}catch(e){console.warn('pdf lib',e);if(oldWeb())throw Error('net');try{pdfjsLib=await get(true)}catch{throw Error('net')}}}return pdfjsLib}
async function openPdf(file){
  const L=await pdfLib(),u=new URL('lib/',document.baseURI).href,T=new L.PDFDataRangeTransport(file.size,null);let task;
  T.requestDataRange=(a,z)=>{file.slice(a,z).arrayBuffer().then(b=>T.onDataRange(a,new Uint8Array(b))).catch(e=>{console.error('pdf',e);task?.destroy()})}; // đọc từng phần, sách nặng không đầy bộ nhớ
  task=L.getDocument({range:T,length:file.size,disableAutoFetch:true,disableStream:true,rangeChunkSize:262144,cMapUrl:u+'cmaps/',cMapPacked:true,standardFontDataUrl:u+'standard_fonts/',wasmUrl:u+'wasm/',isEvalSupported:false});
  return new Promise((ok,no)=>{task.onPassword=()=>{task.destroy();no(Error('password'))};task.promise.then(ok,no)});
}
/* ---- EPUB ---- */
const dirOf=p=>p.replace(/[^/]*$/,''),xmlOf=t=>new DOMParser().parseFromString(t,'application/xml'),tagsOf=(d,n)=>[...d.getElementsByTagNameNS('*',n)];
function joinPath(base,href){let s=String(href||'').split('#')[0].split('?')[0];try{s=decodeURIComponent(s)}catch{}if(s[0]==='/')base='';const o=[];for(const p of (base+s).split('/'))if(p==='..')o.pop();else if(p&&p!=='.')o.push(p);return o.join('/')}
const htmlOf=t=>new DOMParser().parseFromString(t.replace(/<(title|script|style|a|p|div|span|i|b|em|strong|h[1-6]|td|th|li|section)(\s[^<>]*?)?\/>/gi,'<$1$2></$1>'),'text/html');
async function openEpub(file){
  if(!window.EPUB)await loadJs('lib/epub.js');const {JSZip,DOMPurify}=window.EPUB,zip=await JSZip.loadAsync(file),low={};zip.forEach(p=>low[p.toLowerCase()]=p);
  const at=p=>zip.file(p)||zip.file(low[p.toLowerCase()]||'\0'),text=p=>{const f=at(p);if(!f)throw Error('missing '+p);return f.async('string')},attr=(e,n)=>e?.getAttribute(n)||'';
  const enc=at('META-INF/encryption.xml');if(enc&&tagsOf(xmlOf(await enc.async('string')),'EncryptedData').some(d=>!/obfuscation|RC$/i.test(attr(tagsOf(d,'EncryptionMethod')[0],'Algorithm'))))throw Error('drm');
  const opfPath=joinPath('',attr(tagsOf(xmlOf(await text('META-INF/container.xml')),'rootfile')[0],'full-path')),opf=xmlOf(await text(opfPath)),base=dirOf(opfPath),items={};
  for(const i of tagsOf(opf,'item'))items[attr(i,'id')]={path:joinPath(base,attr(i,'href')),type:attr(i,'media-type'),props:attr(i,'properties')};
  const spine=tagsOf(opf,'itemref').filter(r=>attr(r,'linear')!=='no').map(r=>items[attr(r,'idref')]).filter(i=>i&&at(i.path)).map(i=>i.path);if(!spine.length)throw Error('empty');
  const one=n=>(tagsOf(opf,n)[0]?.textContent||'').trim(),chap=p=>spine.findIndex(x=>x.toLowerCase()===p.toLowerCase()),list=Object.values(items);let toc=[];
  try{const nav=list.find(i=>/\bnav\b/.test(i.props)),ncx=list.find(i=>/ncx/.test(i.type));
    if(nav){const d=htmlOf(await text(nav.path)),n=[...d.querySelectorAll('nav')].find(n=>/toc/.test(attr(n,'epub:type')||attr(n,'role')))||d.querySelector('nav');toc=[...n.querySelectorAll('a[href]')].map(a=>{let lv=0;for(let p=a.closest('ol');p&&(p=p.parentElement.closest('ol'));)lv++;const h=attr(a,'href');return {t:a.textContent.trim(),ch:chap(joinPath(dirOf(nav.path),h)),frag:h.split('#')[1]||'',lv}})}
    else if(ncx)toc=tagsOf(xmlOf(await text(ncx.path)),'navPoint').map(p=>{let lv=0;for(let q=p.parentElement;q?.localName==='navPoint';q=q.parentElement)lv++;const s=attr(tagsOf(p,'content')[0],'src');return {t:tagsOf(p,'text')[0].textContent.trim(),ch:chap(joinPath(dirOf(ncx.path),s)),frag:s.split('#')[1]||'',lv}})}catch(e){console.warn('toc',e)}
  const mime=p=>({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml'})[p.split('.').pop().toLowerCase()],image=async p=>{const f=at(p),m=mime(p);return f&&m?new Blob([await f.async('arraybuffer')],{type:m}):null};
  async function chapter(i,urls){ // bỏ kiểu chữ và mã của sách, chỉ giữ nội dung sạch
    const p=spine[i],d=htmlOf(await text(p));d.querySelectorAll('svg').forEach(s=>{const im=s.querySelector('image');if(im){const g=d.createElement('img');g.setAttribute('src',attr(im,'xlink:href')||attr(im,'href'));s.replaceWith(g)}});
    const imgs=[...d.querySelectorAll('img')],srcs=imgs.map(g=>attr(g,'src'));imgs.forEach((g,k)=>{g.removeAttribute('src');g.removeAttribute('srcset');g.setAttribute('data-k',k)});
    d.querySelectorAll('a[href]').forEach(a=>{const h=attr(a,'href');a.removeAttribute('href');if(!/^[a-z][a-z0-9+.-]*:/i.test(h)){const c=h[0]==='#'?i:chap(joinPath(dirOf(p),h));if(c>=0){a.setAttribute('data-ch',c);a.setAttribute('data-frag',h.split('#')[1]||'')}}});
    const box=DOMPurify.sanitize(d.body,{RETURN_DOM:true,FORBID_TAGS:['style','link','form','input','button','textarea','select','iframe','audio','video','svg','math'],FORBID_ATTR:['style','class','color','bgcolor','width','height','align']});
    box.querySelectorAll('[id],[name]').forEach(e=>{e.setAttribute('data-id',attr(e,'id')||attr(e,'name'));e.removeAttribute('id');e.removeAttribute('name')});
    for(const g of box.querySelectorAll('img')){const src=srcs[+attr(g,'data-k')]||'',b=/^[a-z][a-z0-9+.-]*:/i.test(src)?null:await image(joinPath(dirOf(p),src));if(b){const u=URL.createObjectURL(b);urls.push(u);g.src=u}else g.remove()}
    return box}
  async function words(i){const b=htmlOf(await text(spine[i])).body,Q='p,li,h1,h2,h3,h4,h5,h6,td,th,dd,dt,pre,figcaption,blockquote,div';b.querySelectorAll('script,style,svg').forEach(e=>e.remove());const l=[...b.querySelectorAll(Q)].filter(e=>!e.querySelector(Q));return (l.length?l:[b]).map(e=>tidy(e.textContent)).filter(Boolean).join('\n')} // chỉ lấy chữ, để tìm (ask.js)
  const cid=attr(tagsOf(opf,'meta').find(m=>attr(m,'name')==='cover'),'content'),cov=list.find(i=>/cover-image/.test(i.props))||(cid&&items[cid]);
  return {title:one('title'),author:one('creator'),toc:toc.filter(x=>x.ch>=0&&x.t),n:spine.length,chapter,words,cover:cov?await image(cov.path).catch(()=>null):null};
}
/* ---- Thêm sách, thêm clip ---- */
async function bookId(f){let a=0x811c9dc5,b=0x1234567;for(const x of new Uint8Array(await new Blob(await Promise.all([f.slice(0,65536),f.slice(Math.max(0,f.size-65536))].map(x=>x.arrayBuffer()))).arrayBuffer())){a=Math.imul(a^x,16777619);b=Math.imul(b^x,2654435761)+1|0}return 'b'+(a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')+f.size.toString(16)}
function thumb(src,w,h){const k=Math.min(1,200/w),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(src,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.7)}
async function bookFacts(file,type){
  let cover='';
  if(type==='epub'){const e=await openEpub(file);if(e.cover)try{const u=URL.createObjectURL(e.cover),g=new Image;g.src=u;await g.decode();cover=thumb(g,g.naturalWidth||200,g.naturalHeight||280);URL.revokeObjectURL(u)}catch{}return {t:e.title,a:e.author,n:e.n,cover}}
  const d=await openPdf(file);try{const m=(await d.getMetadata().catch(()=>null))?.info||{},p=await d.getPage(1),v0=p.getViewport({scale:1}),v=p.getViewport({scale:400/v0.width}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;try{await p.render({canvas:c,viewport:v}).promise;cover=thumb(c,c.width,c.height)}catch(e){console.warn('cover',e)}
    const t=String(m.Title||'').trim();return {t:/^(untitled|microsoft word|.*\.(docx?|pdf|indd|tex))/i.test(t)?'':t,a:String(m.Author||'').trim(),n:d.numPages,cover}}finally{d.loadingTask.destroy()}
}
const openErr=e=>({asset:'File sách này đang nằm riêng trong artifact. Bạn mở artifact một lần, app sẽ chép sách sang chỗ dùng chung.',drm:'Sách này có khoá bản quyền (DRM) nên app không mở được.',password:'File PDF này có mật khẩu. Bạn bỏ mật khẩu rồi thêm lại nhé.',net:'Chưa tải được phần đọc sách. Bạn kiểm tra mạng rồi thử lại.',type:'App chỉ đọc được PDF và EPUB, file này là loại khác.',mobi:'Đây là sách Kindle (MOBI, AZW3). App chỉ đọc được PDF và EPUB, bạn đổi sách sang EPUB rồi thêm lại nhé.',blank:'Máy đưa cho app một file trống. Nếu sách nằm trên mây thì bạn tải hẳn về máy rồi chọn lại.'})[e?.message]
  ||(/InvalidPDF|MissingPDF|FormatError/.test(e?.name)||/zip|^missing|^empty$/i.test(e?.message)?'File sách này bị hỏng hoặc thiếu nội dung.':`Trình duyệt trên máy này không mở được sách. Bạn thử cập nhật trình duyệt, hoặc gửi mình dòng này: ${String(e?.name||'Lỗi')}: ${String(e?.message||'').slice(0,120)} (Chrome ${navigator.userAgent.match(/Chrom\w*\/(\d+)/)?.[1]||'?'})`);
async function addBooks(files,more){
  let last;for(const f of files)try{
    toast(`Đang mở "${f.name}"…`);const s=String.fromCharCode(...new Uint8Array(await f.slice(0,1024).arrayBuffer())),type=s.includes('%PDF-')?'pdf':s.startsWith('PK')?'epub':null;if(!type)throw Error(!f.size||!s?'blank':s.slice(60,68)==='BOOKMOBI'?'mobi':'type');
    const id=await bookId(f),old=D.docs.get(id),x=old&&!old.del?null:await bookFacts(f,type);await fileDb('readwrite',o=>o.put(f,id));RD.have?.add(id);
    last=x?{id,type,t:(x.t||f.name.replace(/\.(pdf|epub)$/i,'')).slice(0,200),a:(x.a||'').slice(0,120),n:x.n,cover:x.cover,size:f.size,c:Date.now(),pos:{i:1,f:0},pct:0,marks:[],note:null,u:old?.u,...more}:old;if(x)save('docs',last);else if(outside(last)){delete last.od;delete last.ext;save('docs',last);tamDrop(last.id)}
  }catch(e){console.error('add book',e);toast(e?.name==='QuotaExceededError'?'Máy này hết chỗ để giữ file sách.':`"${f.name}": ${openErr(e)}`);if(files.length===1)return}
  if(!last)return;$('#toast').hidden=true;RD.tab='books';renderSide();openDoc(last.id);upSoon();
}
function clipOf(url){ // địa chỉ nhúng của từng trang xem clip
  let u;try{u=new URL(/^https?:\/\//i.test(url)?url:'https://'+url)}catch{return null}if(!/^https?:$/.test(u.protocol)||!u.hostname.includes('.'))return null;
  const h=u.hostname.replace(/^(www|m|music)\./,''),p=u.pathname,seg=p.split('/').filter(Boolean),q=u.searchParams;let m;
  if(h==='youtu.be'||h==='youtube.com'||h==='youtube-nocookie.com'){const id=h==='youtu.be'?seg[0]:/^(shorts|live|embed|v)$/.test(seg[0])?seg[1]:q.get('v'),t=String(q.get('t')||q.get('start')||''),list=q.get('list');m=t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);const at=m?(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0):0;
    if(id&&/^[\w-]{6,}$/.test(id))return {url:u.href,kind:'yt',name:'YouTube',src:`https://www.youtube.com/embed/${id}?enablejsapi=1&playsinline=1&rel=0${at?'&start='+at:''}${list&&/^[\w-]+$/.test(list)?'&list='+list:''}`};if(list&&/^[\w-]+$/.test(list))return {url:u.href,kind:'yt',name:'YouTube',src:`https://www.youtube.com/embed/videoseries?list=${list}&enablejsapi=1&playsinline=1`}}
  if(h==='vimeo.com'&&(m=p.match(/\/(\d{5,})(?:\/(\w+))?/)))return {url:u.href,kind:'if',name:'Vimeo',src:`https://player.vimeo.com/video/${m[1]}${m[2]?'?h='+m[2]:''}`};
  if((h==='dailymotion.com'||h==='dai.ly')&&(m=p.match(/(?:\/video)?\/(\w+)/)))return {url:u.href,kind:'if',name:'Dailymotion',src:`https://geo.dailymotion.com/player.html?video=${m[1]}`};
  if(h==='tiktok.com'&&(m=p.match(/\/video\/(\d+)/)))return {url:u.href,kind:'if',name:'TikTok',src:`https://www.tiktok.com/player/v1/${m[1]}`};
  if(h==='facebook.com'||h==='fb.watch')return {url:u.href,kind:'if',name:'Facebook',src:`https://www.facebook.com/plugins/video.php?show_text=false&href=${encodeURIComponent(u.href)}`};
  if(h==='bilibili.com'&&(m=p.match(/\/video\/(BV\w+)/)))return {url:u.href,kind:'if',name:'Bilibili',src:`https://player.bilibili.com/player.html?autoplay=0&bvid=${m[1]}`};
  if(h==='drive.google.com'&&(m=p.match(/\/file\/d\/([\w-]+)/)))return {url:u.href,kind:'if',name:'Google Drive',src:`https://drive.google.com/file/d/${m[1]}/preview`};
  if(/\.(mp4|webm|m4v|mov|ogv|mp3|m4a)$/i.test(p))return {url:u.href,kind:'file',name:h,src:u.href};
  return {url:u.href,kind:'web',name:h,src:u.href};
}
function addClip(){const f=$('#cform');f.reset();$('#cerr').hidden=true;$('#cdlg').showModal();f.url.focus()}
/* ---- Danh sách bên trái ---- */
function renderDocs(el){
  const clip=RD.tab==='clips',l=docs(clip?'clip':'book'),q=foldS(N.q).trim(),m=l.filter(d=>!q||foldS(d.t+' '+(d.a||'')).includes(q));
  el.innerHTML=m.map(d=>`<div class="ditem" ${d===RD.open?'aria-current="true"':''}><button data-doc="${esc(d.id)}"><span class="cov ${clip?'cl':''} ${hue(d)}">${/^data:image\/jpeg;base64,/.test(d.cover||'')?`<img src="${esc(d.cover)}" alt="">`:clip?icn('play'):icn('book')}</span><span class="dt"><b>${esc(d.t)}</b><small>${clip?esc(clipOf(d.url)?.name||''):`${d.web?'Bài viết':d.type==='pdf'?'PDF':'EPUB'} · ${Math.round((d.pct||0)*100)}%${outside(d)&&!RD.have?.has(d.id)?d.od?' · đọc từ OneDrive':OD.tam?.id===d.id?' · đang giữ tạm':' · không lưu trong app':RD.have&&!RD.have.has(d.id)?d.cloud?' · chưa tải về máy này':' · chưa có file trên máy này':''}${glSmall(d)}`}</small></span></button><button class="ib" data-docmenu="${esc(d.id)}" aria-label="Sửa ${esc(d.t)}">⋯</button></div>`).join('')||`<p class="empty">${l.length?'Không tìm thấy.':clip?'Dán địa chỉ clip YouTube hoặc trang khác, clip sẽ mở ngay cạnh ghi chú.':'Thêm file PDF hoặc EPUB, sách sẽ mở ngay cạnh ghi chú.'}</p>`;
}
function docMenu(at,d){
  const book=d.type!=='clip',ups=book&&!d.cloud&&RD.have?.has(d.id)&&Y.user;menu(at,[...(book?[[glOn(d)&&!d.goal.done?'Đổi ngày hẹn đọc xong':'Hẹn ngày đọc xong',()=>glOpen(d.id)],['Đọc kiểu lướt thẻ',()=>cvOpen(d.id)],...btMenu(d)]:[]),['Đổi tên',()=>ask(book?'Tên sách':'Tên clip',d.t,v=>{d.t=v;save('docs',d);renderSide();if(RD.open===d)$('#rname').textContent=v})],...(ups?[[`Lưu để đọc ở máy khác (${mb(d.size)})`,()=>{d.up=1;save('docs',d);upSoon()}]]:[]),
    ...(OD.tam?.id===d.id?[[`Xoá bản giữ tạm (${mb(OD.tam.n)})`,()=>sure('bản giữ tạm','Sách, chỗ đang đọc và phần đã tô vẫn còn trong danh sách. Lần sau mở thì chọn lại file.',async()=>{if(RD.open===d)closeDoc();OD.file.delete(d.id);await tamDrop(d.id);renderSide()})]]:[]),
    ['Đổi ghi chú đi kèm',()=>{if(RD.open===d)noteFor(d);else openDoc(d.id,true)}],['Xoá khỏi danh sách',()=>sure(cutName(d.t),(d.type==='clip'?'':outside(d)?'Phần đã tô và đánh dấu sẽ mất theo, file gốc không bị đụng tới. ':'File sách, phần đã tô và đánh dấu sẽ mất theo. ')+'Ghi chú đi kèm vẫn còn.',()=>{if(RD.open===d)closeDoc();d.del=1;save('docs',d);renderSide();let back=false;toast(`Đã xoá "${d.t}". Ghi chú vẫn còn.`,()=>{back=true;const y=D.docs.get(d.id);delete y.del;save('docs',y);renderSide()});setTimeout(()=>{if(!back&&D.docs.get(d.id)?.del){fileDb('readwrite',o=>{o.delete('tx_'+d.id);o.delete('fh_'+d.id);OD.mem.delete(d.id);OD.file.delete(d.id);tamDrop(d.id);return o.delete(d.id)}).catch(()=>{});HQ.txt.delete(d.id);RD.have?.delete(d.id);dropCloud(d)}},9000)}),'bad']]);
}
/* ---- Chia đôi: nguồn và ghi chú ---- */
const split=()=>!!RD.open||CT.on||!!PK.id; // khung bên trái: sách, clip, máy tính (calc.js) hoặc ghi chú để xem (notepeek.js)
const setRatio=()=>{const w=$('#row').style,r=CT.on?CT[isTall()?'tall':'ratio']:RD.ratio;w.setProperty('--pa',r*10+'fr');w.setProperty('--pb',(1-r)*10+'fr')};
// Sách bên trái, ghi chú bên phải; chỉ điện thoại cầm dọc mới xếp trên dưới, trừ khi người dùng tự chọn
const isTall=()=>RD.lay?RD.lay==='tb':innerWidth<600&&innerHeight>innerWidth;
function layoutSplit(){const w=$('#row'),on=split();w.classList.toggle('split',on);const tall=isTall();w.classList.toggle('tall',on&&tall);w.classList.toggle('ct',CT.on);for(const f of [$('#rflip'),$('#ctflip'),$('#pkflip')]){const l=tall?'Xếp hai bên trái phải':'Xếp trên dưới';f.title=l;f.setAttribute('aria-label',l);f.classList.toggle('stacked',tall)}setRatio();$('#src').hidden=!RD.open;$('#calc').hidden=!CT.on;$('#peek').hidden=!PK.id;$('#bar2').hidden=!on;if(CT.on)ctDraw();$('#editor').hidden=!N.note;$('#noneyet').hidden=!!N.note||on;$('#addnote').hidden=!on||!!N.note;$('#rplain').hidden=!RD.open||!N.note||RD.open.type==='clip';$('#rflip').hidden=$('#ctflip').hidden=$('#pkflip').hidden=on&&!N.note;ktBar();dimSync()}
const srcOf=n=>n&&(live('docs').find(d=>d.note===n.id)||live('docs').find(d=>d.id===n.src)); // n.src: sách hoặc clip mở cùng lần gần nhất
async function openDoc(id,choose,peek){ // peek: mở từ chỗ lấy của trang Hỏi lại, không hỏi cách đọc
  const d=D.docs.get(id);if(!d||d.del)return;SH.on=false;if(RD.tab==='meet')RD.tab=d.type==='clip'?'clips':'books';closeDoc(true);peekClose(true);if(CT.on){CT.on=false;ctSave();ctFold(false)}RD.open=d;RD.mode='read';RD.text=d.view==='text'||d.type==='epub';d.t2=Date.now();save('docs',d);meta('src',id);$('#notepage').classList.add('focus');
  $('#rribbon').hidden=$('#rwords').hidden=true;$('#rname').textContent=d.t;$('#rscroll').innerHTML='<p class="rmsg">Đang mở…</p>';
  {const c=$('#rclose'),clip=d.type==='clip',l=clip?'Đóng clip, giữ ghi chú':'Đóng, chỉ giữ ghi chú';c.title=l;c.setAttribute('aria-label',l);c.querySelector('use').setAttribute('href',clip?'#i-x':'#i-left')}for(const e of ['rmode','rtext','rcam','rask','rtoc','rmark','raa','rfoot'])$('#'+e).hidden=d.type==='clip'||(d.type==='epub'&&(e==='rmode'||e==='rtext'||e==='rcam'));$('#rtime').hidden=$('#rwin').hidden=d.type!=='clip';
  const shut=!d.plain&&d.note&&isLocked(d.note)&&!raw('notes',d.note).del&&!noteRd(d.note),n=!d.plain&&d.note&&noteRd(d.note);if(n&&!n.del){if(N.note!==n){N.note=n;N.page=Math.max(0,n.pages.length-1)}}else N.note=null;N.at=null;renderSide();renderPage();layoutSplit();setSrcBtns();nameBook(true);
  if(shut){if(!peek)khAsk(d.note).then(ok=>{const k=ok&&RD.open===d&&noteRd(d.note);if(k){N.note=k;N.page=Math.max(0,k.pages.length-1);N.at=null;renderSide();renderPage();layoutSplit();nameBook(true)}})}
  else if(choose||!N.note&&!d.plain&&!peek)noteFor(d);
  if(d.type==='clip')return showClip(d);
  const g=++RD.gen,live2=()=>RD.gen===g&&RD.open===d;
  try{let f=await fileDb('readonly',o=>o.get(d.id));if(!live2())return;
    if(f&&d.cloud&&d.size&&f.size!==d.size)f=null; // bản trên máy tải dở: lấy lại từ tài khoản
    if(!f&&(d.cloud||d.fb&&!ART)){f=await fetchFile(d,t=>{if(live2())$('#rscroll').innerHTML=`<p class="rmsg">Đang tải sách về máy này: ${t}%</p>`});if(!live2())return}
    if(!f&&outside(d)){f=await bookFile(d,{ask:true,say:t=>{if(live2())$('#rscroll').innerHTML=`<p class="rmsg">Đang lấy sách từ OneDrive: ${t}%</p>`}});if(!live2())return;BT.miss.delete(d.id)}
    if(!f){$('#rscroll').innerHTML='<div class="rmsg">'+(d.fb?'<p>Bản web chưa chép xong file sách này sang chỗ dùng chung. Bạn mở bản web một lúc rồi mở lại sách, hoặc chọn file ở đây.</p>':'<p>Máy này chưa có file của sách. Chọn lại đúng file đó, app sẽ mở tiếp chỗ bạn đang đọc.</p>')+'<button class="btn pri" id="ragain">Chọn file</button></div>';$('#ragain').onclick=()=>$('#bookf').click();return}
    RD.lines=new Map;RD.hy=new Set;RD.stat=null;RD.toc=d.toc||[];RD.finding=RD.late=false;RD.tj=RD.sv=null;
    if(d.type==='pdf'){const doc=await openPdf(f);if(!live2()){doc.loadingTask.destroy();return}RD.doc=doc;RD.n=doc.numPages}else{const ep=await openEpub(f);if(!live2())return;RD.ep=ep;RD.n=ep.n;if(!RD.toc.length)RD.toc=ep.toc}
    $('#rrange').max=RD.n;$('#rof').textContent='/ '+RD.n;RD.board.zoom=1;await goTo(Math.min(RD.n,d.pos?.i||1),{frac:d.pos?.f,c:d.pos?.c});if(d.type==='pdf'&&!RD.toc.length)findContents(d,live2);
  }catch(e){if(!live2()||outFail(d,e))return;console.error('open',e);$('#rscroll').innerHTML=`<p class="rmsg">${esc(e?.message==='offline'?'Chưa tải được sách từ tài khoản. Bạn kiểm tra mạng, đăng nhập rồi mở lại.':openErr(e))}</p>`}
}
function closeDoc(quiet){
  if(!RD.open)return;posF?.();snapEnd(true);wandOff();if(WD.cur?.kind==='book')wandShut();flushShort();RD.board.unsel();flushHl();clearPick();$('#rpanel').hidden=true;RD.gen++;RD.task?.cancel();RD.doc?.loadingTask.destroy();RD.urls.forEach(URL.revokeObjectURL);if(window.CSS?.highlights)CSS.highlights.clear();gkSoon();
  Object.assign(RD,{open:null,doc:null,ep:null,p:null,tc:null,task:null,urls:[],pw:0,yt:null});$('#rscroll').textContent='';if(!quiet){meta('src','');layoutSplit();$('#notepage').classList.toggle('focus',!!N.note) /* không còn gì bên trái thì ghi chú chiếm hết màn hình */;renderSide();toolbar();fitPage()}
}
// Mở sách hoặc clip: chọn ghi chú có sẵn, hoặc tạo ghi chú mới
function noteFor(d){
  const clip=d.type==='clip',any=live('notes').length;if(clip&&!any)return newNoteFor(d);$('#nplain').hidden=clip||!!d.plain;$('#nlist').hidden=!any;$('#nnew').innerHTML=clip?'Tạo ghi chú mới':'<b>Đọc kèm ghi chú mới</b><small>Chọn mẫu giấy, ghi chú nằm cạnh sách</small>';const g=$('#ndlg'),q=$('#nfind'),l=live('notes').sort((a,b)=>(b.id===d.note)-(a.id===d.note)||(b.src===d.id)-(a.src===d.id)||b.u-a.u);
  const draw=()=>{const t=foldS(q.value).trim(),m=l.filter(n=>!t||foldS(plainName(n)+' '+(D.books.get(n.book)?.n||'')).includes(t));$('#nlist').innerHTML=m.slice(0,80).map(n=>`<button data-n="${esc(n.id)}"><span><b>${esc(plainName(n))}</b><small>${esc(D.books.get(n.book)?.n||'')} · ${n.pages.length} trang · ${dm(iso(new Date(n.c)))}</small></span>${n.id===d.note?'<em>Đang dùng</em>':''}</button>`).join('')||'<p class="empty">Không tìm thấy ghi chú nào.</p>'};
  $('#ntitle').textContent=clip||d.plain||d.note?`Ghi chú cho "${d.t}"`:`Bạn muốn đọc "${d.t}" thế nào?`;q.value='';q.hidden=l.length<8;q.oninput=draw;draw();$('#nlist').scrollTop=0;
  $('#nlist').onclick=e=>{const id=e.target.closest('[data-n]')?.dataset.n;if(!id)return;g.close();useNote(d,D.notes.get(id))};$('#nnew').onclick=()=>{g.close('new');newNoteFor(d)};g.onclose=()=>{if(!g.returnValue&&!N.note)RD.wait=null;g.returnValue=''};if(!g.open)g.showModal();
}
function useNote(d,n,at){
  if(!n||n.del)return;delete d.plain;N.board.unsel();n.src=d.id;save('notes',n);d.note=n.id;save('docs',d);if(RD.open===d){N.note=n;N.page=at??n.pages.length-1;N.at=null}
  renderSide();renderPage();layoutSplit();if(RD.open===d)nameBook(true);const q=RD.wait;RD.wait=null;q?.();
}
function newNoteFor(d){
  pick('Chọn mẫu giấy ghi chú',t=>{const clip=d.type==='clip',id=clip?'bookclip':'booksach',b=D.books.get(id);if(!b||b.del){const k=b||{id,n:clip?'Ghi chú clip':'Ghi chú sách',c:Date.now()};delete k.del;save('books',k)}
    const n=makeNote(id,t,1);n.name=d.t;for(const p of n.pages)if(!d.auto&&template(p.tpl).fields.some(f=>f.k==='title'))p.f.title=d.t;N.zoom=1;useNote(d,n,0)},1,true);
}
function setSrcBtns(){const d=RD.open;document.querySelectorAll('[data-rm]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rm===RD.mode));document.querySelectorAll('[data-rv]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.rv==='text')===!!RD.text));$('#rmode').hidden=!d||d.type!=='pdf'||RD.text;$('#rscroll').dataset.bg=RD.bg;$('#rscroll').style.setProperty('--rs',RD.size+'px');colWidth();$('#rscroll').classList.toggle('reading',RD.mode==='read'||RD.text);$('#rscroll').classList.toggle('coarse',COARSE);RD.page.classList.toggle('draw',RD.mode==='draw');dimSync()}
/* ---- Hiện trang ---- */
const frac=()=>{const s=$('#rscroll');return s.scrollHeight>s.clientHeight?s.scrollTop/(s.scrollHeight-s.clientHeight):0};
async function goTo(i,o={}){
  const d=RD.open;if(!d)return;snapEnd(true);wandOff();if(WD.cur?.kind==='book')wandShut();flushShort();i=Math.max(1,Math.min(RD.n,i));flushHl();clearPick();RD.board.unsel();const g=++RD.gen,ok=()=>RD.gen===g&&RD.open===d,s=$('#rscroll');RD.i=i;RD.cAt=null;$('#rrange').value=i;if(document.activeElement!==$('#rnum'))$('#rnum').value=i;RD.lock=true;
  try{if(RD.ep)await drawChapter(ok);else if(RD.text)await drawText(ok);else await drawPdf(ok)}catch(e){if(!ok()||e?.name==='RenderingCancelledException')return;console.error('draw',e);s.innerHTML='<p class="rmsg">Không hiện được trang này. Bạn thử trang khác nhé.</p>'}
  if(!ok())return;bhOn(s.querySelector('.rdx'));s.scrollTop=0;setSrcBtns();toolbar();paintMarks();const top=e=>s.scrollTop+=e.getBoundingClientRect().top-s.getBoundingClientRect().top-60;
  if(o.q){const m=textMap(),f=m&&spot(m,o.q,o.at),r=f&&m.range(...f);if(r)top(r)}else if(o.frag){const e=[...s.querySelectorAll('[data-id]')].find(x=>x.dataset.id===o.frag);if(e)top(e)}
  else if(o.find&&RD.doc){const e=[...s.querySelectorAll('.rdx h1,.rdx h2,.rdx h3,.rdx p')].find(x=>sameTitle(x.textContent,o.find));if(e)top(e)}else if(o.c!=null&&s.querySelector('.rdx')){const r=o.c&&textMap()?.range(o.c,o.c+1);if(r)top(r);RD.cAt={i,y:s.scrollTop}}else if(o.frac)s.scrollTop=o.frac*(s.scrollHeight-s.clientHeight);
  requestAnimationFrame(()=>{if(ok()){RD.lock=false;keepPos()}});
}
let posT,posF=null;function keepPos(){const d=RD.open;if(!d||d.type==='clip'||RD.lock)return;const i=RD.i,f=Math.round(frac()*1000)/1000;$('#rmark').classList.toggle('on',!!pageMark());glChip();clearTimeout(posT);posF=null;const e=glFit();if(RD.cAt?.i===i&&Math.abs($('#rscroll').scrollTop-RD.cAt.y)<40)return;if(d.pos?.i===i&&Math.abs((d.pos.f||0)-f)<.02&&!d.pos.e===!e)return;const pct=RD.n>1?(i-1+(RD.ep?f:0))/(RD.ep?RD.n:RD.n-1):1;posF=()=>{clearTimeout(posT);posF=null;const x=D.docs.get(d.id);if(!x||x.del)return;const c=RD.open===d&&RD.i===i&&!RD.lock?topChar():null;glRoll(x);x.pos={i,f,...(e?{e}:{}),...(c!=null?{c}:{})};x.pct=pct;save('docs',x)};posT=setTimeout(()=>posF?.(),1200)}
function topChar(){ // chữ đầu tiên đang thấy, để cách đọc lướt thẻ mở đúng chỗ; trang PDF gốc thì không có
  const s=$('#rscroll');if(!s.querySelector('.rdx'))return null;if(s.scrollTop<5)return 0;const m=textMap(),b=s.getBoundingClientRect(),q=s.querySelector('.rdx').getBoundingClientRect();for(let y=64;y<Math.min(300,b.height);y+=24){const o=offAt(m,q.left+40,b.top+y);if(o>=0)return o}return null;
}
addEventListener('pagehide',()=>{if(posF){posF();flush()}}); // đóng sách hoặc đóng app ngay sau khi lật trang vẫn nhớ đúng chỗ
async function drawPdf(ok){
  const p=await RD.doc.getPage(RD.i);if(!ok())return;RD.task?.cancel();const v1=p.getViewport({scale:1}),s=$('#rscroll');RD.p=p;RD.pw=1000;RD.ph=Math.round(1000*v1.height/v1.width);RD.k=1000/v1.width;
  if(RD.sheet.parentElement!==s)s.replaceChildren(RD.sheet);RD.page.querySelector('.textLayer')?.remove();RD.tc=null;RD.canvas.width=1;RD.quiet=true;RD.board.fit();RD.quiet=false;await paintPdf();if(!ok())return;
  const tc=RD.tc=await p.getTextContent();if(!ok())return;const t=document.createElement('div');t.className='textLayer';t.lang='en';t.style.setProperty('--total-scale-factor',RD.k);RD.canvas.after(t);await new pdfjsLib.TextLayer({textContentSource:tc,container:t,viewport:p.getViewport({scale:RD.k})}).render();if(!ok())t.remove();p.cleanup();
}
async function paintPdf(){ // vẽ lại cho nét theo độ phóng hiện tại
  const p=RD.p,b=RD.board;if(!p||!RD.open)return;RD.task?.cancel();const px=Math.min(b.S*(devicePixelRatio||1),Math.sqrt(9e6/(RD.pw*RD.ph))),v=p.getViewport({scale:RD.k*px}),c=document.createElement('canvas');c.width=Math.floor(v.width);c.height=Math.floor(v.height);c.className='pdf';
  const t=RD.task=p.render({canvas:c,viewport:v});try{await t.promise}catch(e){if(e?.name!=='RenderingCancelledException')throw e;return}if(RD.p===p&&RD.task===t){RD.canvas.replaceWith(c);RD.canvas=c}
}
let zoomT;const refit=()=>{if(RD.quiet||!RD.p||RD.text||RD.open?.type!=='pdf')return;clearTimeout(zoomT);zoomT=setTimeout(()=>paintPdf().catch(console.error),180)};
const nextBtn=(a,t)=>{if(RD.i<RD.n){const b=document.createElement('button');b.className='btn';b.textContent=t;b.dataset.next=1;a.append(b)}};
async function drawText(ok){
  let a=await pdfArt(RD,RD.i,ok);if(!ok())return;if(!a){a=document.createElement('article');a.className='rdx';a.innerHTML='<p>Trang này là ảnh chụp, không có sẵn chữ để đổi sang dạng chữ. Bạn bấm "Trang gốc" ở phía trên để xem trang này nhé.</p>'}
  nextBtn(a,'Trang tiếp theo');$('#rscroll').replaceChildren(a);
}
async function pdfArt(r,i,ok=()=>true){ // trang PDF dựng lại thành bài chữ; null: trang là ảnh chụp. Dùng cho Dạng chữ và thẻ lướt (cards.js)
  const p=await r.doc.getPage(i),tc=await p.getTextContent(),v=p.getViewport({scale:1});if(!ok())return;const a=document.createElement('article');a.className='rdx';a.lang='en';
  if(!tc.items.some(i=>i.str&&/\p{L}{2}/u.test(i.str)))return null;
  const own=r.toc.filter(x=>x.s===i&&!x.hid);if(own.length>2){a.innerHTML=`<h1>Mục lục</h1><div class="tprint">${own.map(x=>`<button data-ch="${x.ch}" data-find="${esc(x.t)}" class="lv${Math.min(3,x.lv)}"><span>${esc(x.t)}</span><small>${x.ch+1}</small></button>`).join('')}</div>`;return a}
  let figs=[];try{figs=await figures(p,tc.items)}catch(e){console.warn('figures',e)}
  const bold={},isBold=n=>{if(!(n in bold)){let f='';try{f=p.commonObjs.has(n)?p.commonObjs.get(n).name||'':''}catch{}bold[n]=/bold|black|heavy|semibd|demi/i.test(f)}return bold[n]};
  const ls=await content(r,i,linesOf(tc.items,v.height,figs,isBold),v.height),ps=weave(paragraphs(ls,await stats(r),figs),figs),cs=await crops(p,ps.filter(x=>x.fig).map(x=>x.fig));if(!ok())return;
  let ul=null;for(const x of ps){if(x.fig){ul=null;a.append(cs.shift());continue}if(x.k==='li'){if(!ul){ul=document.createElement('ul');a.append(ul)}const e=document.createElement('li');e.textContent=x.t;if(x.in)e.style.marginLeft=x.in*1.2+'em';ul.append(e);continue}ul=null;const e=document.createElement(/^h[123]$/.test(x.k)?x.k:'p');if(x.k==='num')e.className='num';e.textContent=x.t;a.append(e)}
  return a;
}
async function drawChapter(ok){
  const urls=[],b=await RD.ep.chapter(RD.i-1,urls);if(!ok()){urls.forEach(URL.revokeObjectURL);return}RD.urls.forEach(URL.revokeObjectURL);RD.urls=urls;const a=document.createElement('article');a.className='rdx';a.lang='en';a.append(...b.childNodes);nextBtn(a,'Phần tiếp theo');$('#rscroll').replaceChildren(a);await Promise.all([...a.querySelectorAll('img')].map(g=>g.decode().catch(()=>{})));
}
async function findContents(d,ok,all=!d.od||RD.have?.has(d.id)){ // sách trên OneDrive: dò từng trang là phải lấy cả cuốn, nên đợi tới khi người dùng mở Mục lục
  RD.finding=true;RD.late=false;try{const o=await RD.doc.getOutline(),out=[];const walk=async(l,lv)=>{for(const x of l||[]){if(out.length>400||!ok2())return;let ch=-1;try{const t=typeof x.dest==='string'?await RD.doc.getDestination(x.dest):x.dest;if(t?.[0]!=null)ch=typeof t[0]==='number'?t[0]:await RD.doc.getPageIndex(t[0])}catch{}if(ch>=0&&x.title)out.push({t:x.title.trim(),ch,lv});await walk(x.items,lv+1)}},ok2=()=>RD.open===d&&RD.doc;await walk(o,0);if(!ok2())return;
    if(out.length<2&&!all){RD.late=true;return}const l=out.length>1?out:await findToc(RD,ok2);if(!ok2())return;RD.toc=l.filter(x=>!FRONT.test(x.t)).slice(0,400).map(x=>({t:x.t.slice(0,160),ch:x.ch,lv:x.lv,...(x.s?{s:x.s}:{})}));if(RD.toc.length){d.toc=RD.toc;save('docs',d)}}catch(e){console.warn('toc',e)}finally{if(RD.open===d)RD.finding=false}
  if(ok()||RD.open===d){if(!$('#rpanel').hidden)panel()}
}
/* ---- Chữ trên trang: chọn từ, chọn đoạn, tô sáng ---- */
const WCH=/[\p{L}\p{M}\p{N}'’-]/u,BLOCK='p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,dd,dt,div,article,.textLayer';
function caretAt(x,y){if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);return p&&{n:p.offsetNode,o:p.offset}}const g=document.caretRangeFromPoint?.(x,y);return g&&{n:g.startContainer,o:g.startOffset}}
function textMap(){const root=$('#rscroll .textLayer,#rscroll .rdx');return root&&mapOf(root)}
function mapOf(root){
  const lay=root.classList.contains('textLayer'),at=[];let t='',was=null;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let n;n=w.nextNode();){const p=n.parentElement;if(p.closest('button'))continue;if(!lay){const b=p.closest(BLOCK);if(was&&b!==was&&!t.endsWith('\n'))t+='\n';was=b}at.push({n,a:t.length});t+=n.data;const br=p.nextElementSibling;if(lay&&br?.tagName==='BR'){const b=br.nextElementSibling;t+=b?.style.getPropertyValue('--font-height')&&p.style.getPropertyValue('--font-height')!==b.style.getPropertyValue('--font-height')?'\n':/\s$/.test(t)?'':' '}}
  const ix=new Map(at.map(x=>[x.n,x]));return {t,at,off(n,o){const x=ix.get(n);return x?x.a+Math.min(o,n.length):-1},range(a,z){const g=document.createRange(),k=(lo=>{let hi=at.length;while(lo<hi){const i=lo+hi>>1;if(at[i].a+at[i].n.length>a)hi=i;else lo=i+1}return lo})(0),f=at[k];let j=k;while(at[j+1]?.a<z)j++;const l=at[j]?.a<z?at[j]:null;if(!f||!l)return null;g.setStart(f.n,Math.max(0,a-f.a));g.setEnd(l.n,Math.min(l.n.length,z-l.a));return g}};
}
const tidy=t=>t.replace(/(\p{Ll})-\s*\n?\s+(\p{Ll})/gu,'$1$2').replace(/\s+/g,' ').trim();
function wordAt(m,o){const t=m.t;let a=o,z=o;while(a>0&&WCH.test(t[a-1]))a--;while(z<t.length&&WCH.test(t[z]))z++;return z>a?[a,z]:null}
function sentence(m,at){const t=m.t,ends=/\n|[.!?…]["”’')\]]*\s+(?=["“‘'(\[]?[\p{Lu}0-9])/gu;let a=0,z=t.length,x;while(x=ends.exec(t)){const e=x.index+x[0].length;if(x[0]!=='\n'&&/\b(Mr|Mrs|Ms|Dr|St|vs|etc|e\.g|i\.e)\.\s*$/.test(t.slice(Math.max(0,e-8),e)))continue;if(e<=at)a=e;else{z=e;break}}while(z>a&&/\s/.test(t[z-1]))z--;while(a<z&&/\s/.test(t[a]))a++;return [Math.max(a,at-400),Math.min(z,at+400)]}
function spot(m,q,near){const ix=[];let a='';for(let i=0;i<m.t.length;i++)if(!/[\s-]/.test(m.t[i])){a+=m.t[i];ix.push(i)}let b=q.replace(/[\s-]+/g,'');if(!b)return null;if(b.length>60&&!a.includes(b))b=b.slice(0,50);let best=-1;for(let k=a.indexOf(b);k>=0;k=a.indexOf(b,k+1)){if(best<0||near!==undefined&&Math.abs(ix[k]-near)<Math.abs(ix[best]-near))best=k;if(near===undefined)break}return best<0?null:[ix[best],ix[best+b.length-1]+1]}
const paintHl=(n,g)=>{if(!window.Highlight)return;if(g?.length)CSS.highlights.set(n,new Highlight(...g));else CSS.highlights.delete(n)};
const marks=()=>(RD.open?.marks||[]).filter(m=>!m.del),pageMark=()=>marks().find(m=>m.c==null&&m.i===RD.i);
function paintMarks(){const on=!!pageMark();$('#rribbon').hidden=!on;renderWords();$('#rmark').classList.toggle('on',on);const l=marks().filter(m=>m.i===RD.i&&m.q),m=l.length?textMap():null;paintHl('doc-n',m?l.filter(x=>x.n).map(x=>spot(m,x.q,x.at)).filter(Boolean).map(f=>m.range(...f)).filter(Boolean):[]);HLC.forEach((c,k)=>paintHl('doc-h'+k,m?l.filter(x=>x.c===k).map(x=>spot(m,x.q,x.at)).filter(Boolean).map(f=>m.range(...f)).filter(Boolean):[]))}
const saveMarks=()=>{save('docs',RD.open);paintMarks();if(!$('#rpanel').hidden)panel()};
function clearPick(){RD.pick=null;$('#rbar').hidden=true;paintHl('doc-s');document.querySelectorAll('.rh').forEach(x=>x.remove())}
const offAt=(m,x,y)=>{const c=caretAt(x,y);return c?.n?.nodeType===3?m.off(c.n,c.o):-1};
function drawPick(){const k=RD.pick;k.a=Math.min(k.from[0],k.to[0]);k.z=Math.max(k.from[1],k.to[1]);k.g=k.m.range(k.a,k.z);paintHl('doc-s',k.g?[k.g]:[])}
function markAt(m,a,z){return marks().filter(x=>x.i===RD.i&&x.c!=null).find(x=>{const g=spot(m,x.q,x.at);return g&&g[0]<z&&g[1]>a})}
const barAna='<button class="pill" data-r="ana">Phân tích câu</button>',barHtml=(old,long,note)=>`${tnPick(HLC,HLC[old?.c],(c,i)=>`data-r="hl" data-v="${i}"`)}${old?`${note?'<button class="pill" data-r="send">Sang trang ghi chú</button>':''}<button class="pill bad" data-r="unhl">Bỏ tô</button>`:''}<button class="pill" data-r="short">Ghi chú ngắn</button><button class="pill" data-r="ai">Dịch</button><button class="pill" data-r="copy">Chép</button><button class="pill" data-r="pin" title="Ghim lên Bảng ghim">Ghim</button>${long?barAna:''}`; // thanh nút của đoạn đang chọn, src/hold.js cũng dùng
function pickBar(handles){
  const k=RD.pick;if(!k?.g)return;const s=$('#rscroll'),q=s.getBoundingClientRect(),r=[...k.g.getClientRects()].filter(b=>b.width>0);if(!r.length)return;const old=k.mark=markAt(k.m,k.a,k.z),b=$('#rbar');
  b.innerHTML=barHtml(old,pickText().trim().split(/\s+/).length>3,N.note);
  b.hidden=false;RD.barAt=s.scrollTop;const top=r[0].top-q.top,bot=r[r.length-1].bottom-q.top,box=$('#src').getBoundingClientRect(),y=top>b.offsetHeight+16?top-b.offsetHeight-12:Math.min(q.height-b.offsetHeight-8,bot+(handles?34:12));b.style.top=q.top-box.top+Math.max(6,y)+'px';b.style.left=Math.max(6,Math.min(box.width-b.offsetWidth-6,r[0].left-box.left+(r[0].width-b.offsetWidth)/2))+'px';
  document.querySelectorAll('.rh').forEach(x=>x.remove());if(handles)[[r[0].left,r[0].bottom],[r[r.length-1].right,r[r.length-1].bottom]].forEach(([x,y],i)=>{const h=document.createElement('div');h.className='rh';h.dataset.end=i;h.style.left=x-q.left+s.scrollLeft-22+'px';h.style.top=y-q.top+s.scrollTop-6+'px';s.append(h)});
}
const pickText=()=>tidy(RD.pick.m.t.slice(RD.pick.a,RD.pick.z));
function barAct(b){
  const k=RD.pick;if(!k)return;const t=pickText(),a=b.dataset.r;if(a==='ana'){saOpen(t.replace(/\s+/g,' ').trim());return}
  if(a==='hl'){const c=+b.dataset.v,now=Date.now();RD.hl=c;saveRD();if(k.mark){k.mark.c=c;k.mark.u=now;saveMarks()}else{RD.open.marks=[...(RD.open.marks||[]),{id:uid(),u:now,q:t,i:RD.i,at:k.a,c}];saveMarks();autoSend(t)}getSelection().removeAllRanges();return clearPick()}
  if(a==='pin'){const d=RD.open;pnFrom([{k:'q',t:t.trim().slice(0,3000),d:d.id,i:RD.i,at:k.a,s:refOf(1).trim().slice(1,-1)}]);getSelection().removeAllRanges();return clearPick()}
  if(a==='short')return openShort();if(a==='send'){sendQuote(t);getSelection().removeAllRanges();return clearPick()}
  if(a==='unhl'){const m=k.mark,un=()=>{m.del=1;m.u=Date.now();saveMarks();clearPick();return toast(m.n?'Đã bỏ tô và xoá ghi chú ngắn của đoạn này.':'Đã bỏ tô. Phần đã chép sang ghi chú vẫn còn.',()=>{delete m.del;m.u=Date.now();saveMarks()})};return m.n?sure('phần tô này','Ghi chú ngắn của đoạn này cũng mất theo.',un):un()}
  if(a==='copy'){navigator.clipboard.writeText(t.trim()+(RD.open.type==='clip'?'':' '+refOf(1).trim())).then(()=>toast('Đã chép.'),()=>toast('Trình duyệt không cho chép.'));getSelection().removeAllRanges();return clearPick()}
  if(a==='ai'){addWord(k);return pickBar(!!document.querySelector('.rh'))} // giữ nguyên thanh để tô tiếp được
}
// Nút đánh dấu: đang chọn chữ thì tô và chép đoạn đó, không thì đánh dấu trang và chép tên trang sang ghi chú
function markPage(){
  const d=RD.open,k=RD.pick;if(!d)return;
  if(k?.g){k.mark=markAt(k.m,k.a,k.z);return k.mark&&!N.note?clearPick():barAct({dataset:k.mark?{r:'send'}:{r:'hl',v:RD.hl}})}
  const m=pageMark();if(m){m.del=1;m.u=Date.now()}else d.marks=[...(d.marks||[]),{id:uid(),u:Date.now(),i:RD.i}];saveMarks();
  if(m)return toast(N.note?'Đã bỏ đánh dấu. Dòng trong ghi chú vẫn còn.':'Đã bỏ đánh dấu.');if(RD.open.plain||RD.noauto)return toast('Đã đánh dấu trang này.');
  const h=tidy((textMap()?.t.split('\n').find(x=>/\p{L}{2}/u.test(x))||'').slice(0,300)),c=RD.toc.find(x=>x.ch===RD.i-1)?.t||(h.length>90?h.slice(0,90).replace(/\s+\S*$/,'')+'…':h);
  sendQuote(`• Đánh dấu ${RD.ep?'phần':'trang'} ${RD.i}${c?': '+c:''}${refOf()}`,false);
}
const askAI=p=>ART?askInPage(p):window.open('https://www.google.com/search?udm=50&hl=vi&q='+encodeURIComponent(p),'hani-dich'); // Chế độ AI của Google Tìm kiếm, dùng lại một thẻ
/* ---- Đưa đoạn trích sang ghi chú, nối ngay dưới dòng vừa ghi ---- */
function inkBottom(f){let y=0;for(const s of D.ink.get(pg()?.id)?.s||[]){if(s.hl)continue;const [a,,c,d]=bounds([s]),x=(a+c)/2;if(x>f.x&&x<f.x+f.w&&d>f.y&&d<=f.y+f.h+40)y=Math.max(y,d)}return y}
const areas=()=>template(pg().tpl).fields.filter(f=>f.kind==='area').sort((a,b)=>b.w*b.h-a.w*a.h);
const elOf=k=>[...curView().fields.children].find(e=>e.dataset.k===k);
const heightOf=(e,text)=>e.measure(text);
function putField(e,v,at){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));RD.last={page:pg().id,k:e.dataset.k,at};if(!COARSE){e.focus({preventScroll:true});e.setSelectionRange(at,at)}const f=e._f,y0=f.y+Math.min(f.h,heightOf(e,v.slice(0,at))),fz=curView().fo,y=y0-(fz&&foAt(fz,f.x+f.w/2,y0-2)||0),sc=$('#scroller'),Y=curView().sheet.offsetTop+y*N.board.S;N.hold=true;if(Y>sc.scrollTop+sc.clientHeight-60||Y<sc.scrollTop+20){sc.scrollTop=Y-sc.clientHeight*.6;nearViews()}}
function intoArea(q,force){
  const p=pg(),L=RD.last?.page===p.id?RD.last:null,all=areas(),f=L&&all.find(x=>x.k===L.k)||all[0];if(!f)return false;const e=elOf(f.k),v=e.value;let i=v.trimEnd().length,pad='';
  if(L&&L.at<i){const z=v.indexOf('\n',L.at);if(z>=0&&z<i)i=z} // con trỏ đang ở giữa: chèn ngay dưới dòng đó
  if(i===v.trimEnd().length){const used=i?heightOf(e,v.slice(0,i)):0,ink=inkBottom(f)-f.y,n=Math.ceil((ink-used)/f.rh-.3);if(n>0)pad='\n'.repeat(Math.min(60,n))}
  const head=v.slice(0,i),tail=v.slice(i).replace(/^\n+/,'').trimEnd(),ins=(head?'\n':'')+pad+q+'\n',nv=head+ins+(tail?'\n'+tail:'');
  if(!force&&heightOf(e,nv.trimEnd()+(tail?'':'\n'))>f.h+6)return false;putField(e,nv,(head+ins).length);return true;
}
function intoTable(q,x){
  const c=template(pg().tpl).fields.filter(f=>f.kind==='cell'&&f.t!=null);if(!c.length)return null;const t=c[0].t,l=c.filter(f=>f.t===t),by=pg().f,rows=l[0].rows;let r=0;for(let i=0;i<rows;i++)if(l.some(f=>f.r===i&&by[f.k]))r=i+1;if(r>=rows)return false;
  const row=l.filter(f=>f.r===r),f=q.split(' ').length<=4?row.find(f=>f.w>90)||row[0]:row.reduce((a,b)=>b.w>a.w+1?b:a),e=elOf(f.k);e.value=q;e.dispatchEvent(new Event('input',{bubbles:true}));const set=(c,v)=>{const y=c&&c!==f&&v&&elOf(c.k);if(y&&!y.value){y.value=v;y.dispatchEvent(new Event('input',{bubbles:true}))}};if(x){set(row.at(-1),x.m);if(row.length>2)set(row[1],x.k)}const n=row[row.indexOf(f)+1];if(n&&!COARSE)elOf(n.k)?.focus({preventScroll:true});return true;
}
function intoBlank(q){const B=N.board,l=B.list(),y=l.length?bounds(l)[3]+14:60;if(y>B.h-120)return false;const s={k:'t',t:q,c:T.textC,z:22,w:0,p:[60,r1(y),0,0,0,0]},e=objEl(s,B);e.style.maxWidth=B.w-120+'px';curView().page.append(e);s.p[3]=60+e.offsetWidth;s.p[4]=r1(y+e.offsetHeight);e.remove();B.commit([s],[]);B.draw();return true}
// Tên sách: điền vào ô TITLE còn trống, và có trong từng dòng chép sang (refOf). Clip thì thêm một dòng "Clip: …" trước dòng đầu tiên
function nameBook(only){
  const d=RD.open,n=N.note;if(!d||!n||d.auto)return;let ch=false;
  for(const p of n.pages)if(!p.f.title&&template(p.tpl).fields.some(f=>f.k==='title')){p.f.title=d.t;ch=true}
  if(ch){save('notes',n);N.views.forEach(v=>fillView(v));sideSoon()}
  if(!only&&d.type==='clip'&&areas().length&&!n.pages.some(p=>Object.values(p.f).some(v=>typeof v==='string'&&v.includes(d.t))))intoArea(`Clip: ${d.t}`,true);
}
const refOf=page=>{const d=RD.open,t=cutT(d.t,60);return ` (${t}${page?`, ${RD.ep?'phần':'tr.'} ${RD.i}`:''})`};
const autoSend=t=>{if(RD.open&&!RD.open.plain&&!RD.noauto)sendQuote(t)}; // chỉ đọc, hoặc đã tắt tự chép thì phần tô chỉ nằm trong sách
function sendQuote(t,ref=true,x,named){ // named: dòng này đã có sẵn tên clip
  const d=RD.open;if(!d)return;if(d.plain){RD.wait=()=>sendQuote(t,ref,x,named);return setPlain(d,false)}if(!N.note){RD.wait=()=>sendQuote(t,ref,x,named);return noteFor(d)}
  if(isMind(N.note))return mindQuote(ref&&d.type!=='clip'?t+refOf(1):t.replace(/^• /,''));
  noteLine(t,ref&&d.type!=='clip'?`• ${t}${refOf(1)}`:t,x,named);
}
// Ghi một dòng vào ghi chú đang mở, dưới dòng vừa ghi; hết trang thì sang trang sau. q: dòng có gạch đầu dòng và tên sách, bảng thì chỉ nhận t
function noteLine(t,q=t,x,named){
  if(isMind(N.note))return mindQuote(t);
  {const i=N.views.findIndex(v=>v.id===RD.last?.page);if(i>=0&&i!==N.page&&shareOf(N.views[i])>80)setPage(i)} // dòng vừa ghi còn trên màn hình thì chép tiếp ở đó
  N.board.unsel();nearViews();nameBook(named);const tb=!areas().length&&template(pg().tpl).fields.some(f=>f.t!=null),put=f=>areas().length?intoArea(q,f):tb?intoTable(x?x.w:t,x):intoBlank(q);
  if(!put()){const n=N.note,i=n.pages.findIndex((p,k)=>k>N.page&&p.tpl===pg().tpl&&!Object.keys(p.f).some(k=>k!=='title'&&k!=='date')&&!D.ink.get(p.id)?.s.length); // sang trang sau
    if(i>0){N.page=i;renderPage()}else addPage();put(true)}
}
// Tô bằng bút dạ quang ngay trên trang PDF: lấy chữ nằm dưới nét, gộp các nét liền nhau rồi mới đưa sang ghi chú
let hlBuf=[],hlT;
function wordsUnder(s,tc=RD.tc,ph=RD.ph,K=RD.k){
  if(!tc)return [];const [a,b,c,d]=bounds([s]),H=ph/K,out=[];
  tc.items.forEach((it,n)=>{if(!it.str?.trim())return;const h=(it.height||10)*K,x=it.transform[4]*K,y=(H-it.transform[5])*K,w=it.width*K,mid=y-h*.35;if(x>c||x+w<a||mid<b||mid>d)return;
    const hit=(px)=>{const p=s.p;if(px<a+s.w/2-3||px>c-s.w/2+3)return false;for(let i=0;i<p.length;i+=3){const j=i+3<p.length?i+3:i;if(segD(px,mid,p[i],p[i+1],p[j],p[j+1])<s.w/2+h*.15)return true}return false};
    for(const m of it.str.matchAll(/\S+/g)){const L=it.str.length,x0=x+w*m.index/L,x1=x+w*(m.index+m[0].length)/L;let k=0;for(const t of [.2,.5,.8])if(hit(x0+(x1-x0)*t))k++;if(k>=2)out.push({n,o:m.index,t:m[0]})}});
  return out;
}
function drew(s){if(!s.hl)return;const w=wordsUnder(s);if(!w.length){if(RD.tc&&!RD.tc.items.some(i=>i.str?.trim()))toast('Trang này là ảnh chụp, không có chữ để chép sang ghi chú.');return}hlBuf.push(...w);clearTimeout(hlT);hlT=setTimeout(flushHl,1300)}
const hlText=b=>{const l=[...new Map(b.map(w=>[w.n+'.'+w.o,w])).values()].sort((a,b)=>a.n-b.n||a.o-b.o);return tidy(l.map((w,i)=>w.t+(l[i+1]&&l[i+1].n!==w.n&&/-$/.test(w.t)?'\n':'')).join(' '))};
function flushHl(){clearTimeout(hlT);if(!hlBuf.length)return;const t=hlText(hlBuf);hlBuf=[];if(t)autoSend(t)}
/* Chọn chữ bằng ngón tay và bút: Android luôn che bằng thanh riêng của nó, nên app tự chọn. Giữ một từ rồi kéo; bút thì kéo luôn */
function initPicking(){
  const s=$('#rscroll');let hold=0,p=null,mode='',pen=false,pinch=null;const stop=()=>{clearTimeout(hold);hold=0};
  const begin=(x,y)=>{const m=textMap(),f=m?offAt(m,x,y):-1,w=f<0?null:wordAt(m,f);if(!w)return false;clearPick();RD.pick={m,from:w,to:w};mode='hold';drawPick();return true};
  const extend=(x,y)=>{const q=s.getBoundingClientRect();if(y>q.bottom-30)s.scrollTop+=12;else if(y<q.top+30)s.scrollTop-=12;const k=RD.pick,f=offAt(k.m,x,y),w=f<0?null:wordAt(k.m,f)||[f,f];if(w){k.to=w;drawPick()}};
  const on=()=>RD.open&&RD.open.type!=='clip'&&(RD.mode==='read'||RD.text),dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  s.addEventListener('pointerdown',e=>pen=e.pointerType==='pen',true);s.addEventListener('contextmenu',e=>{if(COARSE&&on())e.preventDefault()});
  s.addEventListener('touchstart',e=>{stop();if(!on())return;if(e.touches.length===2){mode='';p=null;pinch={d:dist(e.touches),z:RD.board.zoom,s:RD.size,f:frac()};return}if(e.touches.length!==1)return;const t=e.touches[0];p={x:t.clientX,y:t.clientY,t:Date.now(),wide:s.scrollWidth>s.clientWidth+2,sx:s.scrollLeft};mode='';const h=e.target.closest('.rh');
    if(h&&RD.pick){e.preventDefault();const k=RD.pick,a=[k.a,k.a],z=[k.z,k.z];[k.from,k.to]=h.dataset.end==='0'?[z,a]:[a,z];mode='handle';$('#rbar').hidden=true;document.querySelectorAll('.rh').forEach(x=>x.style.opacity=0);return}
    p.pen=pen;hold=setTimeout(()=>{hold=0;if(begin(p.x,p.y))try{navigator.vibrate?.(12)}catch{}},380)},{passive:false});
  s.addEventListener('touchmove',e=>{if(!on())return;if(pinch&&e.touches.length===2){e.preventDefault();const k=dist(e.touches)/pinch.d;if(RD.text)textSize(pinch.s*k,pinch.f);else{const z=Math.max(1,Math.min(4,pinch.z*k));if(Math.abs(z-RD.board.zoom)>.03){const [a,b]=e.touches;RD.board.zoomTo(z,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2)}}return}
    const t=e.touches[0];if(p?.pen&&!mode){e.preventDefault();if(Math.hypot(t.clientX-p.x,t.clientY-p.y)>8){stop();if(!begin(p.x,p.y))p.pen=false}}if(mode&&RD.pick){e.preventDefault();extend(t.clientX,mode==='handle'?t.clientY-24:t.clientY)}else if(hold&&Math.hypot(t.clientX-p.x,t.clientY-p.y)>10)stop()},{passive:false});
  s.addEventListener('touchend',e=>{stop();if(pinch){if(!e.touches.length){pinch=null;saveRD()}return}if(mode){e.preventDefault();mode='';pickBar(true);return}if(p&&on()&&!p.wide&&!p.pen){const t=e.changedTouches[0],dx=t.clientX-p.x,dy=t.clientY-p.y;if(Math.abs(dx)>70&&Math.abs(dx)>2.5*Math.abs(dy)&&Date.now()-p.t<600)stepPage(dx<0?1:-1)}p=null},{passive:false});
  s.addEventListener('touchcancel',()=>{stop();if(mode){mode='';pickBar(true)}pinch=p=null});
  let press=null,held=false;s.addEventListener('mousedown',e=>{held=false;press={t:Date.now(),x:e.clientX,y:e.clientY}});
  s.addEventListener('mouseup',e=>{if(COARSE&&pen||!on())return;const q=press;press=null;const h=held=!!q&&Date.now()-q.t>380&&Math.hypot(e.clientX-q.x,e.clientY-q.y)<6;setTimeout(()=>{const g=getSelection();if(g.isCollapsed){if(h&&begin(q.x,q.y)){mode='';pickBar(false)}return}if(!s.contains(g.anchorNode))return;const r=g.getRangeAt(0),m=textMap();if(!m)return;let a=m.off(r.startContainer,r.startOffset),z=m.off(r.endContainer,r.endOffset);
    if(a<0)a=m.at.find(x=>r.comparePoint(x.n,0)>=0)?.a??-1;if(z<0){const x=m.at.findLast(x=>r.comparePoint(x.n,0)===0);z=x?x.a+x.n.length:-1}if(a<0||z<=a)return;while(a<z&&/\s/.test(m.t[a]))a++;while(z>a&&/\s/.test(m.t[z-1]))z--;if(z<=a)return;if(z-a>4000)z=a+4000;clearPick();RD.pick={m,from:[a,a],to:[z,z]};drawPick();pickBar(false)},0)});
  s.addEventListener('click',e=>{ // chạm nhẹ: chỉ mở lại đoạn đã tô hoặc từ đã tra. Nhấn giữ để hiện các nút, bấm Dịch mới tra
    if(e.target.closest('[data-next]'))return stepPage(1);const l=e.target.closest('[data-ch]');if(l)return goTo(+l.dataset.ch+1,{frag:l.dataset.frag,find:l.dataset.find});if(!on()||e.target.closest('.rh,.ob'))return;if(held){held=false;return}if(RD.pick){clearPick();return}if(!getSelection().isCollapsed)return; // chạm vào chỗ không có gì để mở: cất hoặc hiện các thanh (src/dim.js)
    const m=textMap(),f=m?offAt(m,e.clientX,e.clientY):-1,w=f<0?null:wordAt(m,f);if(!w)return dimTap();const g=m.range(...w);if(![...g.getClientRects()].some(b=>e.clientX>=b.left-4&&e.clientX<=b.right+4&&e.clientY>=b.top-4&&e.clientY<=b.bottom+4))return dimTap();
    if(lnTap(m,w,g))return;const known=pageWords().find(x=>oneWord(x.w)&&spot(m,x.w,x.at)?.[0]===w[0]);if(known){RD.wnew=known.id;RD.wopen=null;renderWords();document.querySelector(`#rwords li[data-id="${known.id}"]`)?.scrollIntoView({block:'nearest'})}
    const o=markAt(m,...w),x=o&&spot(m,o.q,o.at);if(!x)return known?0:dimTap();RD.pick={m,from:[x[0],x[0]],to:[x[1],x[1]]};drawPick();if(o.n)openShort(o);else pickBar(COARSE)});
  s.addEventListener('scroll',()=>{if(!mode&&Math.abs(s.scrollTop-RD.barAt)>4)$('#rbar').hidden=true;keepPos()});
}
function textSize(n,f=frac()){RD.size=Math.round(Math.min(44,Math.max(13,n)));const s=$('#rscroll');s.style.setProperty('--rs',RD.size+'px');s.scrollTop=f*(s.scrollHeight-s.clientHeight)}
// Bề rộng cột chữ khi đọc dạng chữ
const CW={m:['Cột chữ vừa','700px'],l:['Cột chữ rộng','1100px'],f:['Cột chữ hết khung','none']},colWidth=()=>$('#rscroll').style.setProperty('--rw',(CW[RD.cw]||CW.l)[1]);
function setCol(k){const s=$('#rscroll'),f=frac();RD.cw=k;saveRD();colWidth();s.scrollTop=f*(s.scrollHeight-s.clientHeight)}
function look(at){const t=RD.text,auto=[[RD.nolearn?'Gạch chân từ đang học: đang tắt':'Gạch chân từ đang học: đang bật',()=>{RD.nolearn=!RD.nolearn;saveRD();renderWords()}]].concat(N.note?[[RD.noauto?'Tự chép phần tô sang ghi chú: đang tắt':'Tự chép phần tô sang ghi chú: đang bật',()=>{RD.noauto=!RD.noauto;saveRD();toast(RD.noauto?'Từ giờ phần tô chỉ nằm trong sách. Muốn chép thì bấm Sang trang ghi chú.':'Từ giờ phần tô tự chép sang ghi chú.')}]]:[]);menu(at,t?[['Chữ to hơn',()=>{textSize(RD.size+2);saveRD();look(at)}],['Chữ nhỏ hơn',()=>{textSize(RD.size-2);saveRD();look(at)}],[bhName(),bhFlip],...($('#rscroll').clientWidth>740?Object.entries(CW).map(([k,[n]])=>[n,()=>setCol(k),(RD.cw||'l')===k?'cur':'']):[]),...[['app','Nền trắng'],['sepia','Nền giấy ngà'],['mint','Nền mint'],['night','Nền tối']].map(([k,n])=>[n,()=>{RD.bg=k;saveRD();setSrcBtns()},RD.bg===k?'cur':'']),...auto]:[['Phóng to',()=>{RD.board.zoomTo(Math.min(4,RD.board.zoom+.25));look(at)}],['Thu nhỏ',()=>{RD.board.zoomTo(Math.max(1,RD.board.zoom-.25));look(at)}],['Vừa khung',()=>RD.board.zoomTo(1)],[bhName(),bhFlip],...auto])}
/* ---- Clip ---- */
function showClip(d){
  const c=clipOf(d.url),s=$('#rscroll');if(!c){s.innerHTML='<p class="rmsg">Địa chỉ clip này không đúng.</p>';return}RD.sec=RD.ps=RD.st=null;RD.yt=null;RD.ck=!ART&&(c.kind==='yt'||c.kind==='file');$('#rtime').hidden=false;
  if(ART){ // artifact không cho nhúng trang khác
    $('#rwin').hidden=true;s.innerHTML=`<div class="rmsg"><p>${c.kind==='web'?'Artifact không cho mở trang khác ngay tại đây. Bạn mở trang ở thẻ mới, chép nội dung rồi dán vào app, bài sẽ hiện cạnh ghi chú này.':'Artifact không cho phát clip của trang khác ngay tại đây. Bạn mở clip ở thẻ mới rồi ghi chú bên này. Bản web thì vẫn xem được cạnh ghi chú.'}</p><a class="btn pri" href="${esc(c.url)}" target="_blank" rel="noopener">Mở ${c.kind==='web'?'trang':'clip ở'} ${esc(c.name)}</a>${c.kind==='web'?'<button class="btn" id="clippz">Dán nội dung trang</button>':''}</div>`;const z=$('#clippz');if(z)z.onclick=()=>pasteArt(d);return}
  const tail=RD.ck?autoRow():null;
  if(c.kind==='file'){const v=document.createElement('video');v.controls=true;v.playsInline=true;v.src=c.src;v.className='clip';s.replaceChildren(v,tail);v.onpause=()=>pauseSoon(()=>v.isConnected&&v.paused&&!v.seeking&&!v.ended);v.onerror=()=>{s.innerHTML='<p class="rmsg">Không phát được clip này trong app. Bạn bấm "Mở cửa sổ riêng" nhé.</p>'}}
  else{const f=document.createElement('iframe');f.className='clip'+(c.kind==='web'?' web':'');f.title=d.t;f.allow='autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write';f.referrerPolicy='strict-origin-when-cross-origin';if(c.kind==='web')f.sandbox='allow-scripts allow-same-origin allow-forms allow-popups allow-presentation';f.src=c.src;s.replaceChildren(f,...(tail?[tail]:[]));
    if(c.kind==='yt'){RD.yt=f;f.onload=()=>f.contentWindow.postMessage(JSON.stringify({event:'listening',id:d.id,channel:'widget'}),'https://www.youtube.com')}
    if(c.kind==='web'){const n=document.createElement('p');n.className='rmsg low';n.textContent='Nếu khung trên trống hoặc báo lỗi thì trang này không cho xem trong app khác. Bạn bấm "Mở cửa sổ riêng", clip sẽ nằm nửa trái màn hình. ';const z=document.createElement('button');z.className='btn';z.textContent='Dán nội dung trang';z.onclick=()=>pasteArt(d);n.append(z);s.append(n)}}
}
function clipMsg(e){if(!RD.yt||e.source!==RD.yt.contentWindow||e.origin!=='https://www.youtube.com')return;let m;try{m=JSON.parse(e.data)}catch{return}const i=m?.info;if(i==null)return;{const p=m.event==='onStateChange'?i:i.playerState;if(Number.isFinite(p)&&p!==RD.ps){const was=RD.ps;RD.ps=p;if(p===2&&(was===1||was===3))pauseSoon(()=>RD.ps===2)}}if(Number.isFinite(i.currentTime))RD.sec=i.currentTime;const t=i.videoData?.title,d=RD.open;if(t&&d?.auto){d.t=String(t).slice(0,200);delete d.auto;setTimeout(()=>nameBook(true),0);save('docs',d);$('#rname').textContent=d.t;const n=noteRd(d.note);if(n&&/^Clip /.test(n.name||'')){n.name=d.t;save('notes',n);if(N.note===n)$('#nname').value=n.name}renderSide()}}
// Mốc clip trong ghi chú: "Tên video / 12:34". Bấm nút thì chèn, hoặc tự chèn khi clip dừng (RD.nostamp: đã tắt)
const clipSec=()=>{const v=$('#rscroll video');return Math.floor(v?v.currentTime:RD.sec??-1)};
const stampText=s=>{const h=Math.floor(s/3600),m=Math.floor(s/60)%60,t=cutT(RD.open.t.trim(),80);return `${t} / ${h?h+':'+pad(m):m}:${pad(s%60)}`};
const inkN=()=>(D.ink.get(pg()?.id)?.s||[]).length;
const stampLine=s=>N.note&&!isMind(N.note)&&areas().length?`• (${s}) `:s; // nguồn đứng sau dấu đầu dòng, ý của mình viết tiếp cùng dòng
function putStamp(q){if(!N.note||RD.open.plain)return sendQuote(q,false,null,true);sendQuote(q=stampLine(q),false,null,true);const L=RD.last,e=N.note&&!isMind(N.note)&&L?.page===pg()?.id&&areas().length&&elOf(L.k);if(e&&e.value.includes(q)){const at=e.value.lastIndexOf(q)+q.length;RD.last={...L,at};if(!COARSE)e.setSelectionRange(at,at);return RD.st={q,page:L.page,k:L.k,v:e.value,n:inkN()}}const o=N.note&&!isMind(N.note)&&!areas().length&&N.board.list().at(-1);RD.st=o?.k==='t'&&o.t===q?{q,page:pg().id,o}:null}
function stamp(){
  if(!RD.ck)return ask('Clip đang dừng ở phút nào? Ví dụ 12:34','',v=>{const m=v.match(/^(?:(\d{1,2}):)?(\d{1,3}):([0-5]?\d)$/);if(!m||m[1]&&+m[2]>59)return toast('Bạn ghi thời gian dạng 12:34 hoặc 1:05:20 nhé.');putStamp(stampText((+m[1]||0)*3600+ +m[2]*60+ +m[3]))}); // trang khác không cho app biết đang ở phút nào
  const s=clipSec();if(s<0)return toast('Bạn bấm phát clip trước, rồi app mới biết đang ở giây thứ mấy.');putStamp(stampText(s));
}
let pauseT;function pauseSoon(still){clearTimeout(pauseT);const d=RD.open;pauseT=setTimeout(()=>{if(RD.open===d&&still())autoStamp()},600)} // tua clip cũng làm clip dừng chốc lát
function autoStamp(){
  const d=RD.open,s=clipSec();if(RD.nostamp||s<0||!N.note||d.plain||isMind(N.note)||document.body.dataset.page!=='note'||document.querySelector('dialog[open]'))return;
  const a=areas().length;if(!a&&template(pg().tpl).fields.some(f=>f.t!=null))return; // giấy dạng bảng: chỉ chèn khi bấm nút
  const t=stampText(s),q=stampLine(t),m=RD.st;
  if(m?.o&&m.page===pg().id){ // giấy trắng: mốc là một ô chữ nằm trên trang
    const l=N.board.list();if(m.q===q&&l.includes(m.o))return;
    if(l.at(-1)===m.o){const o={...m.o,t:q,p:[...m.o.p]};N.board.commit([o],[m.o]);N.board.draw();RD.st={...m,q,o};return}
  }else if(m&&m.page===pg().id){const e=elOf(m.k),v=e?.value,i=v?v.lastIndexOf(m.q):-1;
    if(i>=0&&m.q===q)return;
    if(i>=0&&v===m.v&&inkN()===m.n){putField(e,v.slice(0,i)+q+v.slice(i+m.q.length),i+q.length);m.q=q;m.v=e.value;return}} // mốc trước chưa ghi gì: đổi giờ, không thêm dòng
  putStamp(t);
}
function autoRow(){
  const l=document.createElement('label');l.className='cauto';l.innerHTML='<input type="checkbox"><span>Dừng clip thì tự chèn tên và thời gian vào ghi chú</span>';
  const b=l.firstChild;b.checked=!RD.nostamp;b.onchange=()=>{RD.nostamp=!b.checked;saveRD()};return l;
}
/* ---- File sách trên tài khoản: các mảnh 900 KB, không có trường s nên không lẫn vào luồng đồng bộ ---- */
const PART=9e5,AUTO=25*1048576;let upT,upBusy=false;const partKey=(d,i)=>`file_${d.id}_${i}`;
const upSoon=(ms=1500)=>{clearTimeout(upT);upT=setTimeout(upFiles,ms)};
async function upFiles(){
  if(upBusy||!Y.ready||!Y.user||!navigator.onLine)return;const u=Y.user;upBusy=true;
  try{for(const d of docs('book')){if(outside(d)&&!RD.have?.has(d.id)||d.cloud&&!(ART&&d.asset)||!(d.size<=AUTO||d.up)||d.size>2e8)continue;let f=await fileDb('readonly',o=>o.get(d.id));if(!f&&ART&&d.asset)f=await fetchFile(d,()=>{});if(!f)continue;const n=Math.ceil(f.size/PART),big=d.size>5e6;
    if(neo()){if(d.size>NB.maxFile(d)){if(d.up){delete d.up;save('docs',d);toast(`"${d.t}" nặng quá nên chỉ nằm trên máy này.`)}continue}const r=await NB.putFile(d,f,t=>big&&toast(`Đang lưu "${d.t}" vào tài khoản: ${t}%`)),x=D.docs.get(d.id);if(x&&!x.del){Object.assign(x,r);delete x.up;delete x.asset;save('docs',x);if(big)toast(`Đã lưu "${x.t}". Máy khác mở là đọc được.`);renderSide()}continue}
    for(let i=0;i<n;i+=3){if(big||d.up)toast(`Đang lưu "${d.t}" vào tài khoản: ${Math.round(i/n*100)}%`);await Promise.all([i,i+1,i+2].filter(k=>k<n).map(async k=>FB.putPart(u.uid,partKey(d,k),new Uint8Array(await f.slice(k*PART,(k+1)*PART).arrayBuffer()))));if(Y.user!==u||d.del)return}
    const x=D.docs.get(d.id);if(x&&!x.del){x.cloud=n;delete x.up;save('docs',x);if(big)toast(`Đã lưu "${x.t}". Máy khác mở là đọc được.`);renderSide()}}}catch(e){console.warn('up',e);if(/size limit|disk full|53100/i.test(`${e?.message} ${e?.code}`))toast('Kho Neon đã đầy nên sách này chỉ nằm trên máy này.');if(e?.code==='resource-exhausted')toast('Kho miễn phí của Firebase hôm nay đã hết lượt. App sẽ lưu sách tiếp vào lần mở sau.')}finally{upBusy=false}
}
async function fetchFile(d,say){
  if(!Y.user)await new Promise(r=>setTimeout(r,2500));if(!Y.user||!navigator.onLine)throw Error('offline');let l=[];
  if(d.asset){if(!ART)throw Error('asset');const r=await fetch('/_blob/'+d.asset);if(!r.ok)throw Error('offline');l=[await r.blob()]}
  else if(neo()&&d.cloud)l=await NB.getFile(d,say);
  else{const n=d.cloud||d.fb;for(let i=0;i<n;i+=3){say(Math.round(i/n*100));const p=await Promise.all([i,i+1,i+2].filter(k=>k<n).map(k=>FB.getPart(Y.user.uid,partKey(d,k))));if(p.some(x=>!x))throw Error('offline');l.push(...p)}}
  const f=new Blob(l,{type:d.type==='pdf'?'application/pdf':'application/epub+zip'});await fileDb('readwrite',o=>o.put(f,d.id)).catch(console.warn);RD.have?.add(d.id);renderSide();if(!d.cloud)upSoon();return f;
}
async function dropCloud(d){if(!d.cloud||!Y.user)return;try{if(neo())await(d.asset?ART&&CL.assets?.delete(d.asset):NB.delFile(d));else for(let i=0;i<d.cloud;i++)await FB.delPart(Y.user.uid,partKey(d,i));const x=D.docs.get(d.id);if(x?.del){x.cloud=0;save('docs',x)}}catch(e){console.warn('drop',e)}}
const mergeMarks=(a,b)=>{const m=new Map;for(const x of [...(a||[]),...(b||[])])if(x?.id&&!(m.get(x.id)?.u>=x.u))m.set(x.id,x);return [...m.values()]};

function initRead(){
  const pgE=RD.page=$('#rpage');RD.sheet=$('#rsheet');RD.canvas=document.createElement('canvas');RD.canvas.className='pdf';pgE.append(RD.canvas);
  RD.board=Board({sc:$('#rscroll'),sheet:RD.sheet,page:pgE,dims:()=>RD.open?.type==='pdf'&&!RD.text&&RD.pw?{w:RD.pw,h:RD.ph,max:1.5}:null,id:()=>RD.open&&RD.open.id+'_'+RD.i,owner:()=>RD.open.id,on:()=>RD.mode==='draw',fitted:refit,drew});
  $('#stabs').onclick=e=>{const t=e.target.dataset.st;if(t){if(t==='meet')$('#notepage').classList.remove('focus');RD.tab=t;renderSide();meta('tab',t==='meet'?'meet':'note')}};$('#addbook').onclick=e=>addBookMenu(e.currentTarget);$('#bookf').onchange=e=>{const f=[...e.target.files];e.target.value='';if(f.length)addBooks(f)};$('#addclip').onclick=addClip;initPaste();$('#cclose').onclick=()=>$('#cdlg').close();
  $('#cform').onsubmit=e=>{e.preventDefault();const f=e.target,c=clipOf(f.url.value.trim());$('#cerr').hidden=!!c;if(!c)return;$('#cdlg').close();const n=f.t.value.trim(),d={id:uid(),type:'clip',url:c.url,t:n||`Clip ${c.name}`,c:Date.now(),note:null,marks:[]};if(!n)d.auto=1;save('docs',d);RD.tab='clips';openDoc(d.id)};
  $('#rclose').onclick=()=>closeDoc();$('#rmode').onclick=e=>{const m=e.target.dataset.rm;if(!m)return;if(m==='read')RD.board.unsel();RD.mode=m;clearPick();act=m==='draw'?RD.board:null;setSrcBtns();toolbar();if(m==='draw'&&!T.fold)optsOpen(true)};
  $('#rtext').onclick=e=>{const v=e.target.closest('[data-rv]')?.dataset.rv;if(!v||(v==='text')===!!RD.text)return;RD.text=v==='text';RD.mode='read';RD.open.view=RD.text?'text':'page';save('docs',RD.open);goTo(RD.i)};$('#rtoc').onclick=()=>{const p=$('#rpanel');if(!p.hidden)return void(p.hidden=true);if(RD.late&&RD.open){const d=RD.open;findContents(d,()=>RD.open===d,true)}panel()};$('#raa').onclick=e=>look(e.currentTarget);$('#rtime').onclick=stamp;$('#rflip').onclick=()=>{RD.lay=isTall()?'lr':'tb';saveRD();layoutSplit()};
  $('#rwin').onclick=()=>window.open(RD.open.url,'hani-clip',`popup,left=0,top=0,width=${Math.round(screen.availWidth/2)},height=${screen.availHeight}`);
  $('#rmark').onclick=markPage;
  $('#rpanel').onclick=panelClick;$('#rpanel').onchange=tocOffset;
  $('#rbar').addEventListener('pointerdown',e=>e.preventDefault());$('#rbar').onclick=e=>{const b=e.target.closest('[data-r]');if(b)barAct(b)};
  $('#rprev').onclick=()=>stepPage(-1);$('#rnext').onclick=()=>stepPage(1);$('#rrange').oninput=e=>$('#rnum').value=e.target.value;$('#rrange').onchange=e=>goTo(+e.target.value);$('#rnum').onchange=e=>{goTo(parseInt(e.target.value)||RD.i);e.target.blur()};
  $('#addnote').onclick=()=>RD.open.type==='clip'?noteFor(RD.open):setPlain(RD.open,false);$('#nclose').onclick=()=>$('#ndlg').close();$('#opensrc').onclick=e=>sideMenu(e.currentTarget);
  const b=$('#bar2');b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);document.body.classList.add('sizing')};b.onpointermove=e=>{if(!b.hasPointerCapture(e.pointerId))return;let r=$('#row').getBoundingClientRect(),v=$('#row').classList.contains('tall')?(e.clientY-r.top)/r.height:(e.clientX-r.left)/r.width;v=Math.max(.2,Math.min(.8,v));if(CT.on)CT[isTall()?'tall':'ratio']=v;else RD.ratio=v;setRatio()};b.onpointerup=b.onpointercancel=()=>{document.body.classList.remove('sizing');saveRD();ctSave()};
  $('#sheets').addEventListener('focusin',e=>{if(e.target._f?.kind==='area')track(e.target)});const track=e=>RD.last={page:viewOf(e)?.id,k:e.dataset.k,at:e.selectionEnd};for(const t of ['input','keyup','pointerup'])$('#sheets').addEventListener(t,e=>{if(e.target._f?.kind==='area')track(e.target)});document.addEventListener('selectionchange',()=>{const a=document.activeElement;if(a?._f?.kind==='area')track(a)});
  addEventListener('message',clipMsg);addEventListener('resize',()=>{if(split())layoutSplit()});initPicking();initWords();
  addEventListener('keydown',e=>{if(!RD.open||RD.open.type==='clip'||document.body.dataset.page!=='note'||RD.tab==='meet'||e.target.closest('input,textarea,[contenteditable],dialog')||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowRight'||e.key==='PageDown')stepPage(1);else if(e.key==='ArrowLeft'||e.key==='PageUp')stepPage(-1);else return;e.preventDefault()});
  const w=$('#notepage');w.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault()});w.addEventListener('drop',e=>{const f=[...e.dataTransfer?.files||[]].filter(f=>/\.(pdf|epub)$/i.test(f.name));if(f.length){e.preventDefault();addBooks(f)}});
  fileDb('readonly',o=>o.getAllKeys()).then(k=>{RD.have=new Set(k);renderDay();if(RD.tab!=='notes')renderSide()}).catch(()=>RD.have=new Set);
}
