/* ---- Đậm đầu chữ: khi đọc dạng chữ (EPUB, bài dán, PDF ở Dạng chữ), mấy chữ cái đầu mỗi từ đậm hơn cho mắt có chỗ bám.
   Bật tắt trong nút Aa (RD.bh, nhớ riêng từng máy). Chỉ bọc thẻ <b class="bh"> lúc hiện, chữ không đổi nên tô màu, tra từ, tìm vẫn đúng vị trí.
   Chỗ khác hiện chữ của sách (thẻ lướt, mẩu mỗi ngày) chỉ cần gọi bhOn(khung) sau khi đặt chữ vào. Chạy trên máy, không AI. ---- */
const BH_SKIP='b,strong,h1,h2,h3,h4,h5,h6,th,pre,code,sup,sub,button,textarea,input,rt',BH_VN=/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
const BH_L=/(?:(?:\p{Script=Latin}|\p{Script=Cyrillic}|\p{Script=Greek})\p{M}*)+/gu; // chữ có dấu rời đi liền với dấu, không bị cắt đôi
// Tiếng Việt toàn từ ngắn: đậm ít chữ hơn (và nét nhẹ hơn, xem .bh.v), nếu không thì cả trang thành đậm. Từ dài hơn 7 chữ không phải tiếng Việt
const bhLen=(n,vn)=>n<2?0:n<4?1:vn&&n<8?n<7?2:3:n<5?2:Math.ceil(n*.4);
function bhVn(t){const s=t.normalize('NFC'),w=s.match(BH_L)||[];return w.length?w.filter(x=>BH_VN.test(x)).length/w.length>.2:null} // null: không có chữ
function bhOn(root){
  if(!RD.bh||!root)return;const all=bhVn(root.textContent.slice(0,20000)),seen=new Map,l=[],w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let n;n=w.nextNode();)if(n.data.trim()&&!n.parentElement.closest(BH_SKIP))l.push(n);
  for(const n of l){const box=n.parentElement.closest('p,li,td,dd,dt,blockquote,figcaption,div,article')||root;if(!seen.has(box)){const t=box===root||box.tagName==='ARTICLE'?'':box.textContent.slice(0,2000);seen.set(box,t.length<25?all:bhVn(t)??all)}
    const vn=seen.get(box),f=document.createDocumentFragment(),s=n.data;let at=0;
    for(const m of s.matchAll(BH_L)){if(m.index&&/['’\p{N}]/u.test(s[m.index-1])&&/[\p{L}\p{N}]/u.test(s[m.index-2]||''))continue; // 's, 't, 3rd
      const c=m[0].match(/\P{M}\p{M}*/gu),k=bhLen(c.length,vn);if(!k)continue;const b=document.createElement('b');b.className=vn&&c.length<8?'bh v':'bh';b.textContent=c.slice(0,k).join('');
      if(m.index>at)f.append(s.slice(at,m.index));f.append(b);at=m.index+b.textContent.length}
    if(!at)continue;if(at<s.length)f.append(s.slice(at));n.replaceWith(f)}
}
function bhOff(root){const up=new Set;for(const b of root.querySelectorAll('b.bh')){up.add(b.parentNode);b.replaceWith(...b.childNodes)}for(const p of up)p.normalize()}
const bhName=()=>RD.open?.type==='pdf'&&!RD.text?'Đậm đầu chữ (mở Dạng chữ)':'Đậm đầu chữ: đang '+(RD.bh?'bật':'tắt');
function bhFlip(){
  const s=$('#rscroll'),d=RD.open;if(!d)return;
  if(d.type==='pdf'&&!RD.text){RD.bh=true;saveRD();RD.text=true;RD.mode='read';d.view='text';save('docs',d);return goTo(RD.i)} // trang PDF gốc là hình nên không đậm từng chữ được
  RD.bh=!RD.bh;saveRD();const a=s.querySelector('.rdx');if(!a)return;const f=frac();clearPick();if(WD.cur?.kind==='book')wandShut();RD.bh?bhOn(a):bhOff(a);s.scrollTop=f*(s.scrollHeight-s.clientHeight);paintMarks();
}
