/* ---- Trang trên menu: chọn trang nào hiện, trang ít dùng thì cất đi. Danh sách lấy thẳng từ nav .ng trong index.html nên trang thêm sau này tự có mặt.
   Lưu trong D.days, bản ghi {id:'menu', off:[tên trang]}: chỉ nhớ trang bị cất, trang mới luôn hiện. Dữ liệu của trang bị cất giữ nguyên. ---- */
/* Nhóm gập: .ng[data-ng] gập lại thì chỉ còn trang đang mở. Nhóm đang gập nhớ ở localStorage `nhom`, menu thu nhỏ còn hình ở `menunho` (màn hẹp và màn rộng nhớ riêng); cả hai riêng từng máy. */
const NV={},nvGet=(k,d)=>{if(!(k in NV)){try{NV[k]=JSON.parse(localStorage.getItem(k))}catch{}NV[k]??=d}return NV[k]},nvSet=(k,v)=>{NV[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const ngShut=()=>nvGet('nhom',['viec']),ngFlip=g=>{const l=ngShut();nvSet('nhom',l.includes(g)?l.filter(x=>x!==g):[...l,g]);ngDraw()};
function ngDraw(){document.querySelectorAll('[data-ng]').forEach(g=>{const s=ngShut().includes(g.dataset.ng);g.classList.toggle('shut',s);g.querySelector('.nh').setAttribute('aria-expanded',!s)})}
const nvNarrow=matchMedia('(max-width:1000px)'),nvKey=()=>nvNarrow.matches?'hep':'rong',nvMini=()=>nvGet('menunho',{})[nvKey()]??nvNarrow.matches;
function nvDraw(){const m=nvMini(),b=$('#nmini'),t=m?'Mở rộng menu':'Thu nhỏ menu';document.documentElement.toggleAttribute('data-nho',m);b.title=t;b.setAttribute('aria-label',t);b.setAttribute('aria-expanded',!m);
  document.querySelectorAll('nav :is([data-p],.nh,#bopen)').forEach(e=>{if(m)e.title=e.querySelector('span').textContent;else e.removeAttribute('title')});dispatchEvent(new Event('resize'))}
const navAll=()=>[...document.querySelectorAll('nav .ng [data-p]')].filter(b=>!b.hidden),navName=b=>(b.querySelector('span')||b).textContent.trim(),navOff=()=>new Set((rec('menu').off||[]).filter(k=>k!=='day'));
function navDraw(){ // .off: bị cất. .inbar: bốn trang nằm ở đáy trên điện thoại, trang chính bị cất thì trang kế tiếp thế chỗ
  const off=navOff(),l=navAll(),main=['day','cal','note','voc'],on=l.filter(b=>!off.has(b.dataset.p)),bar=[...on.filter(b=>main.includes(b.dataset.p)),...on.filter(b=>!main.includes(b.dataset.p))].slice(0,4);
  for(const b of l){b.classList.toggle('off',off.has(b.dataset.p));b.classList.toggle('inbar',bar.includes(b))}
  document.querySelectorAll('nav .ng').forEach(g=>g.classList.toggle('off',![...g.querySelectorAll('[data-p]')].some(b=>on.includes(b))));$('#nmore').classList.toggle('on',!bar.some(b=>b.dataset.p===document.body.dataset.page));
}
function navRows(){
  const off=navOff();$('#navrows').innerHTML=[...document.querySelectorAll('nav .ng')].map(g=>{const l=[...g.querySelectorAll('[data-p]')].filter(b=>!b.hidden);return l.length?`${g.dataset.ng?`<h3>${esc(g.getAttribute('aria-label'))}</h3>`:''}<div>${l.map(b=>{const k=b.dataset.p;return `<label${k==='day'?' class="lock"':''}><input type="checkbox" data-np="${esc(k)}"${off.has(k)?'':' checked'}${k==='day'?' disabled':''}>${b.querySelector('svg').outerHTML}<span>${esc(navName(b))}</span></label>`}).join('')}</div>`:''}).join('');
}
function navOpen(){moreShut();if($('#bdlg').open)$('#bdlg').close();navRows();$('#navdlg').showModal()}
function navInit(){
  document.querySelectorAll('nav .nh').forEach(b=>b.onclick=()=>ngFlip(b.parentNode.dataset.ng));$('#nmini').onclick=()=>{nvSet('menunho',{...nvGet('menunho',{}),[nvKey()]:!nvMini()});nvDraw()};nvNarrow.addEventListener('change',nvDraw);ngDraw();nvDraw();
  document.body.insertAdjacentHTML('beforeend','<dialog id="navdlg" aria-labelledby="navh"><h2 id="navh">Trang trên menu</h2><p class="hint">Bỏ chọn trang bạn ít dùng để cất nó khỏi menu. Mọi thứ trong trang đó vẫn còn nguyên, chọn lại là hiện ra.</p><div id="navrows"></div><div class="acts"><button type="button" class="btn pri" id="navok">Xong</button></div></dialog>');
  $('#navok').onclick=()=>$('#navdlg').close();$('#navopen').onclick=navOpen;
  $('#navrows').onchange=e=>{const k=e.target.dataset.np;if(!k)return;const r=rec('menu'),s=new Set(r.off||[]);if(e.target.checked)s.delete(k);else s.add(k);r.off=[...s];save('days',r);navDraw()};navDraw();
}
