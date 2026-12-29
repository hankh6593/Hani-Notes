/* ---- Dán bài viết: đóng thành một file EPUB nhỏ, nên mọi thứ của phần đọc sách dùng được luôn ---- */
const PZ={clip:null,html:''};
const epLib=async()=>{if(!window.EPUB)await loadJs('lib/epub.js');return window.EPUB};
function cleanArt(h){ // chỉ giữ chữ, tiêu đề, danh sách, bảng; bỏ ảnh, mã và kiểu chữ của trang
  const d=new DOMParser().parseFromString(h,'text/html');d.querySelectorAll('nav,button,script,style,noscript,template,select,textarea,dialog,[hidden]').forEach(e=>e.remove());
  const b=window.EPUB.DOMPurify.sanitize(d.body,{RETURN_DOM:true,FORBID_TAGS:['style','link','form','input','button','textarea','select','iframe','audio','video','svg','math','img','picture','nav','dialog'],FORBID_ATTR:['style','class','id','name','color','bgcolor','width','height','align','hidden'],ALLOW_DATA_ATTR:false,ALLOW_ARIA_ATTR:false});
  b.querySelectorAll('a').forEach(a=>a.replaceWith(...a.childNodes));b.normalize();
  for(let i=0;i<3;i++)b.querySelectorAll('p,div,section,span,li,ul,ol,h1,h2,h3,h4,h5,h6,figure,blockquote').forEach(e=>{if(!e.textContent.trim()&&!e.querySelector('br,hr,td'))e.remove()});return b;
}
const plainArt=t=>{const s=t.replace(/\r\n?/g,'\n').trim(),two=/\n\s*\n/.test(s);return s.split(two?/\n\s*\n/:/\n/).filter(x=>x.trim()).map(x=>`<p>${esc(x.trim()).replace(/\n/g,'<br>')}</p>`).join('')};
async function artFile(t,host,url,body){
  const {JSZip}=await epLib(),z=new JSZip,o={date:new Date(Date.UTC(2000,0,1)),createFolders:false},x=s=>esc(String(s).replace(/[\u0000-\u001f\ufffe\uffff]/g,' ')),put=(n,s)=>z.file(n,s,o),toc=[];
  body.querySelectorAll('h1,h2,h3').forEach((h,i)=>{const s=h.textContent.replace(/\s+/g,' ').trim();if(s){h.id='muc-'+i;toc.push([+h.tagName[1],s.slice(0,200),h.id])}});
  const h1=body.querySelector('h1'),same=h1&&foldS(h1.textContent).trim()===foldS(t).trim();
  put('mimetype','application/epub+zip');put('META-INF/container.xml','<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="b.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  put('b.opf',`<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="i"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="i">bai-viet</dc:identifier><dc:title>${x(t)}</dc:title><dc:creator>${x(host)}</dc:creator><dc:language>en</dc:language></metadata><manifest><item id="c" href="c.xhtml" media-type="application/xhtml+xml"/><item id="n" href="n.xhtml" media-type="application/xhtml+xml" properties="nav"/></manifest><spine><itemref idref="c"/></spine></package>`);
  const lo=Math.min(...toc.map(k=>k[0])),li=toc.map(([l,s,id])=>{const d=l-lo;return '<ol><li>'.repeat(d)+`<a href="c.xhtml#${id}">${x(s)}</a>`+'</li></ol>'.repeat(d)}).map(s=>`<li>${s}</li>`).join('');
  put('n.xhtml',`<html><body><nav epub:type="toc"><ol>${li}</ol></nav></body></html>`);
  put('c.xhtml',`<html><body>${same?'':`<h1>${x(t)}</h1>`}${body.innerHTML}${url?`<p>Nguồn: ${x(url)}</p>`:''}</body></html>`);
  return new File([await z.generateAsync({type:'blob',compression:'DEFLATE'})],'bai-viet.epub',{type:'application/epub+zip'});
}
function pasteArt(clip){
  const f=$('#pzform');f.reset();$('#pzbox').replaceChildren();$('#pzerr').hidden=true;PZ.clip=clip||null;if(clip){f.url.value=clip.url;if(!clip.auto&&!/^Clip /.test(clip.t))f.t.value=clip.t}
  $('#pzdlg').showModal();$('#pzbox').focus();epLib().catch(()=>pzErr('Chưa tải được phần đọc bài. Bạn kiểm tra mạng rồi thử lại.'));
}
const pzErr=s=>{$('#pzerr').textContent=s;$('#pzerr').hidden=!s};
async function pzPaste(e){
  e.preventDefault();const c=e.clipboardData,h=c.getData('text/html'),t=c.getData('text/plain'),box=$('#pzbox');if(!h&&!t.trim())return pzErr('Bộ nhớ tạm chưa có chữ. Bạn chép nội dung bài trước nhé.');
  try{await epLib()}catch{return pzErr('Chưa tải được phần đọc bài. Bạn kiểm tra mạng rồi dán lại.')}
  let b=cleanArt(h||plainArt(t));if(!b.textContent.trim())b=cleanArt(plainArt(t));
  const s=getSelection(),d=document.createDocumentFragment();d.append(...b.childNodes);
  if(box.textContent.trim()&&s.rangeCount&&box.contains(s.anchorNode)){const r=s.getRangeAt(0);r.deleteContents();r.insertNode(d);r.collapse(false)}else box.replaceChildren(d);
  pzErr('');const f=$('#pzform');if(!f.t.value.trim())f.t.value=artName(box);
}
const artName=b=>{const h=b.querySelector('h1,h2'),s=(h?.textContent.trim()||[...b.querySelectorAll('p,div,li')].map(x=>x.textContent.trim()).find(Boolean)||b.textContent).replace(/\s+/g,' ').trim();return s.length>90?s.slice(0,90).replace(/\s+\S*$/,'')+'…':s};
async function pzSave(e){
  e.preventDefault();const f=$('#pzform'),go=$('#pzgo'),raw=f.url.value.trim(),c=raw?clipOf(raw):null;if(!$('#pzbox').textContent.trim())return pzErr('Bạn dán nội dung bài vào ô bên trên trước nhé.');if(raw&&!c)return pzErr('Địa chỉ trang chưa đúng. Bạn sửa lại hoặc để trống.');
  go.disabled=true;try{await epLib();const b=cleanArt($('#pzbox').innerHTML),t=(f.t.value.trim()||artName(b)).slice(0,200),n=PZ.clip?.note,file=await artFile(t,c?new URL(c.url).hostname.replace(/^www\./,''):'',c?.url||'',b);
    $('#pzdlg').close();await addBooks([file],{web:1,...(c?{url:c.url}:{}),...(n&&D.notes.get(n)&&!D.notes.get(n).del?{note:n}:{})})}
  catch(x){console.error('paste',x);pzErr('Chưa mở được bài này. Bạn kiểm tra mạng rồi thử lại.')}finally{go.disabled=false}
}
function initPaste(){$('#addart').onclick=()=>pasteArt();$('#pzbox').addEventListener('paste',pzPaste);$('#pzbox').addEventListener('drop',e=>e.preventDefault());$('#pzform').oninput=()=>pzErr('');$('#pzform').onsubmit=pzSave;$('#pzclose').onclick=()=>$('#pzdlg').close()}
