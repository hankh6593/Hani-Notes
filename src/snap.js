/* ---- Chụp một khung trên trang PDF rồi đưa hình sang ghi chú hoặc chép ---- */
const SNP={on:false,r:null,back:false,pic:null};
async function snapOn(){
  const d=RD.open;if(!d||d.type!=='pdf'||SNP.on)return snapEnd();wandOff();wandShut();let back=false;clearPick();$('#rpanel').hidden=true;
  if(RD.text){back=true;RD.text=false;await goTo(RD.i);if(RD.open!==d||RD.text||!RD.p)return} // dạng chữ không có hình trang gốc: mở trang gốc trong lúc chụp
  const s=$('#rscroll'),e=$('#rsnap');Object.assign(SNP,{on:true,r:null,back});act?.unsel();closePop();document.body.classList.add('snapping');$('#rcam').setAttribute('aria-pressed',true);
  e.style.cssText=`left:${s.offsetLeft}px;top:${s.offsetTop}px;width:${s.offsetWidth}px;height:${s.offsetHeight}px`;e.hidden=false;snapDraw();
}
function snapEnd(quiet){
  if(!SNP.on)return;const b=SNP.back;Object.assign(SNP,{on:false,r:null,back:false});$('#rsnap').hidden=true;document.body.classList.remove('snapping');$('#rcam').setAttribute('aria-pressed',false);
  if(b&&!quiet&&RD.open){RD.text=true;goTo(RD.i)}
}
function snapDraw(done){
  const r=SNP.r,b=$('#snbox'),m=$('#snbar'),e=$('#rsnap');$('#sntip').hidden=!!r;b.hidden=!r;m.hidden=!r||!done;if(!r)return;
  b.style.cssText=`left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;if(!done)return;
  const W=e.clientWidth,H=e.clientHeight,y=r.y+r.h+8+m.offsetHeight<H-4?r.y+r.h+8:r.y-m.offsetHeight-8>4?r.y-m.offsetHeight-8:H-m.offsetHeight-8;
  m.style.left=Math.max(6,Math.min(W-m.offsetWidth-6,r.x+r.w/2-m.offsetWidth/2))+'px';m.style.top=y+'px';
}
async function snapPic(){ // vẽ lại đúng khung đã chọn từ file PDF nên hình nét hơn ảnh chụp màn hình, kèm nét đã viết trên trang
  const q=RD.page.getBoundingClientRect(),o=$('#rsnap').getBoundingClientRect(),S=q.width/RD.pw,r=SNP.r,x0=Math.max(0,(o.left+r.x-q.left)/S),y0=Math.max(0,(o.top+r.y-q.top)/S),w=Math.min(RD.pw,(o.left+r.x+r.w-q.left)/S)-x0,h=Math.min(RD.ph,(o.top+r.y+r.h-q.top)/S)-y0;
  return w<8||h<8?null:pagePic(x0,y0,w,h);
}
async function pagePic(x0,y0,w,h){ // khung tính theo toạ độ trang (RD.pw x RD.ph)
  const p=RD.p,f=Math.max(1,Math.min(3,1500/Math.max(w,h))),c=document.createElement('canvas');c.width=Math.round(w*f);c.height=Math.round(h*f);const i=RD.i;
  await p.render({canvas:c,viewport:p.getViewport({scale:RD.k*f,offsetX:-x0*f,offsetY:-y0*f})}).promise;
  const l=RD.board.list(),g=c.getContext('2d');if(l.some(s=>!s.k||'bc'.includes(s.k))){const t=document.createElement('canvas'),R=Math.min(f,Math.sqrt(9e6/(RD.pw*RD.ph)));t.width=Math.round(RD.pw*R);t.height=Math.round(RD.ph*R);paint(t.getContext('2d'),l.filter(s=>!isObj(s)),R);g.globalCompositeOperation='multiply';g.drawImage(t,x0*R,y0*R,w*R,h*R,0,0,c.width,c.height)}
  return {blob:await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('blob')),'image/png')),w,h,i};
}
async function snapGo(a){
  if(a==='x')return snapEnd();const d=RD.open;if(!SNP.r||!d)return;
  if(a==='copy'){const p=snapPic();try{if(!window.ClipboardItem)throw Error('none');await navigator.clipboard.write([new ClipboardItem({'image/png':p.then(x=>x.blob)})]);toast('Đã chép hình. Bạn dán vào chỗ cần nhé.');snapEnd()}catch(e){console.warn('copy',e);toast('Trình duyệt không cho chép hình. Bạn bấm Sang ghi chú nhé.')}return}
  let r;try{const p=await snapPic();if(!p)return toast('Khung nhỏ quá. Bạn khoanh lại rộng hơn nhé.');r={...await shrinkImage(p.blob),pw:p.w,ph:p.h,ref:refOf(1)}}catch(e){console.error('snap',e);return toast('Chưa chụp được khung này. Bạn thử lại nhé.')}
  if(RD.open===d){snapEnd();picToNote(r)}
}
function picToNote(r){
  const d=RD.open;if(!d)return;if(d.plain){RD.wait=()=>picToNote(r);return setPlain(d,false)}if(!N.note){RD.wait=()=>picToNote(r);return noteFor(d)}
  if(isMind(N.note)){const id='img_'+uid();save('ink',{id,note:N.note.id,s:[],d:r.d});mindQuote('Hình'+r.ref,{g:id});return toast('Đã đưa hình sang mindmap.')}
  {const i=N.views.findIndex(v=>v.id===RD.last?.page);if(i>=0&&i!==N.page&&shareOf(N.views[i])>80)setPage(i)}
  N.board.unsel();nearViews();nameBook();const cap='• Hình'+r.ref;
  const put=force=>{
    const B=N.board,L=RD.last?.page===pg().id?RD.last:null,all=areas(),f=L&&all.find(x=>x.k===L.k)||all[0],W=f?f.w:B.w-120,k=Math.min(W/r.pw,(f?f.h:B.h)*.55/r.ph,B.w/RD.pw*1.15),w=r.pw*k,h=r.ph*k;let x,y,e,was;
    if(f){e=elOf(f.k);was=e.value;const used=was.trim()?heightOf(e,was.trimEnd()):0,bot=Math.max(f.y+used,inkBottom(f));if(!force&&bot+f.rh*2+h>f.y+f.h)return false;
      if(L)L.at=1e9;intoArea(cap,true);x=f.x+Math.min(24,(f.w-w)/2);y=f.y+heightOf(e,e.value.trimEnd())+6}
    else if(template(pg().tpl).fields.some(z=>z.kind==='cell')){[x,y]=B.center();x-=w/2;y-=h/2}
    else{const l=B.list(),b=l.length?bounds(l)[3]:40;if(!force&&b+h+80>B.h)return false;if(!intoBlank(cap)&&!force)return false;const z=B.list();x=60;y=(z.length?bounds(z)[3]:40)+10}
    const id='img_'+uid(),o={k:'i',src:id,w:0,p:[r1(x),r1(y),0,r1(x+w),r1(y+h),0]};save('ink',{id,note:N.note.id,s:[],d:r.d});B.commit([o],[]);B.draw();toolbar();
    const v=curView(),sc=$('#scroller'),Y=v.sheet.offsetTop+(y+h)*B.S;if(Y>sc.scrollTop+sc.clientHeight-20||v.sheet.offsetTop+y*B.S<sc.scrollTop){N.hold=true;sc.scrollTop=Y-sc.clientHeight*.8;nearViews()}
    toast('Đã đưa hình sang ghi chú.');return true};
  if(!put()){const n=N.note,i=n.pages.findIndex((p,k)=>k>N.page&&p.tpl===pg().tpl&&!Object.keys(p.f).some(k=>k!=='title'&&k!=='date')&&!D.ink.get(p.id)?.s.length);if(i>0){N.page=i;renderPage()}else addPage();put(true)}
}
function initSnap(){
  const e=$('#rsnap');let p=null;$('#rcam').onclick=()=>SNP.on?snapEnd():snapOn();
  const at=v=>{const r=e.getBoundingClientRect(),q=RD.page.getBoundingClientRect();return [Math.max(0,q.left-r.left,Math.min(e.clientWidth,q.right-r.left,v.clientX-r.left)),Math.max(0,q.top-r.top,Math.min(e.clientHeight,q.bottom-r.top,v.clientY-r.top))]};
  e.addEventListener('pointerdown',v=>{if(v.target.closest('#snbar')||p||v.button>0&&v.pointerType==='mouse')return;v.preventDefault();e.setPointerCapture(v.pointerId);p={id:v.pointerId,a:at(v)}});
  e.addEventListener('pointermove',v=>{if(p?.id!==v.pointerId)return;const [x,y]=at(v),[a,b]=p.a;SNP.r={x:Math.min(a,x),y:Math.min(b,y),w:Math.abs(x-a),h:Math.abs(y-b)};snapDraw()});
  const up=v=>{if(p?.id!==v.pointerId)return;p=null;if(SNP.r&&(SNP.r.w<14||SNP.r.h<14))SNP.r=null;snapDraw(true)};e.addEventListener('pointerup',up);e.addEventListener('pointercancel',up);e.addEventListener('contextmenu',v=>v.preventDefault());
  $('#snbar').onclick=v=>{const b=v.target.closest('[data-sn]');if(b)snapGo(b.dataset.sn)};$('#sntip button').onclick=()=>snapEnd();
  addEventListener('keydown',v=>{if(v.key==='Escape'&&SNP.on){v.stopPropagation();snapEnd()}},true);
  new ResizeObserver(()=>{if(SNP.on&&($('#rscroll').offsetWidth!==e.offsetWidth||$('#rscroll').offsetHeight!==e.offsetHeight))snapEnd()}).observe($('#rscroll'));
}
