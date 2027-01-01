/* ---- Đọc sách cho dịu mắt (src/dim.css): các thanh theo nền trang sách; điện thoại thì cất thanh khi đang kéo đọc, chạm vào trang để hiện lại.
   data-rb: màu nền đang đọc (chỉ dạng chữ và EPUB, trang PDF gốc là hình trắng nên giữ màu app). data-ra: chỉ đọc sách, không kèm ghi chú. data-rfull: đang cất thanh ---- */
function dimSync(){
  const d=RD.open,e=document.documentElement,on=!!d&&d.type!=='clip'&&document.body.dataset.page==='note',bg=on&&RD.text&&RD.bg!=='app'?RD.bg:'',alone=on&&!N.note;
  if(bg)e.dataset.rb=bg;else delete e.dataset.rb;if(alone)e.dataset.ra='';else{delete e.dataset.ra;delete e.dataset.rfull}
  const m=document.querySelector('[name=theme-color]'),c=getComputedStyle(alone&&bg?document.querySelector('nav'):e).getPropertyValue('--side').trim();if(c)m.content=c; // thanh trên cùng của điện thoại (bản web)
  twPut();
}
/* Cất hoặc hiện thanh mà dòng chữ đang đọc đứng yên trên màn hình */
function dimFull(v){
  const e=document.documentElement;if(v===('rfull' in e.dataset)||v&&(innerWidth>760||!('ra' in e.dataset)))return;
  const s=$('#rscroll'),t=s.getBoundingClientRect().top,y=s.scrollTop;if(v)e.dataset.rfull='';else delete e.dataset.rfull;
  const k=s.getBoundingClientRect().top-t;s.scrollTop=y+k;if(RD.cAt)RD.cAt.y+=k;
  if(v)try{if(!localStorage.getItem('cathanh')){localStorage.setItem('cathanh',1);toast('Chạm vào trang sách để hiện lại các thanh.')}}catch{}
}
const dimTap=()=>dimFull(!('rfull' in document.documentElement.dataset));
function initDim(){
  $('#rtoc').insertAdjacentHTML('beforebegin',`<button class="ib" id="rlook" title="Tra từ" aria-label="Tra từ">${$('#twbtn').innerHTML}</button><button class="ib" id="rquick" title="Ghi nhanh" aria-label="Ghi nhanh">${icn('bolt')}</button>`);
  const b=$('#rlook');let sel='';b.addEventListener('pointerdown',()=>{sel=twPicked()});b.addEventListener('mousedown',e=>e.preventDefault());b.onclick=()=>{const q=sel;sel='';twOpen(q)};$('#rquick').onclick=()=>$('#qbtn').click();
  const s=$('#rscroll');let y=0,t=0,down=false,mine=false;
  const rest=()=>{clearTimeout(t);t=setTimeout(()=>{ // chỉ cất khi tay đã kéo đọc tiếp và trang đã dừng, để không giật giữa chừng
    if(down||!mine)return;mine=false;if(s.scrollTop-y<40||s.scrollTop<110||s.scrollHeight-s.clientHeight-s.scrollTop<220||RD.pick||RD.lock||!$('#rpanel').hidden||!$('#rnote').hidden||!$('#pop').hidden||TW.on||WD.on||SNP.on||document.activeElement===$('#rnum'))return;dimFull(true)},220)};
  s.addEventListener('touchstart',()=>{down=true;if(!mine)y=s.scrollTop},{passive:true});
  s.addEventListener('touchmove',()=>{mine=true},{passive:true});
  for(const k of ['touchend','touchcancel'])s.addEventListener(k,()=>{down=false;rest()},{passive:true});
  s.addEventListener('scroll',()=>{if(mine)rest()},{passive:true});
  dimSync();
}
