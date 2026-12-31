/* ---- Máy tính ở khung bên trái của Ghi chú, cùng chỗ với sách và clip (layoutSplit trong read.js). Tính ngay trên máy, không dùng eval.
   Phép tính giữ ở dạng thô: số viết liền, dấu phẩy thập phân, + - * / ( ) %. Dấu chấm hàng nghìn chỉ thêm lúc hiện.
   Lịch sử và trạng thái mở nằm ở localStorage 'maytinh' của từng máy; thứ cần giữ thì ghi sang ghi chú. ---- */
const CT=Object.assign({on:false,e:'',done:'',h:[],ratio:.36,tall:.56,fold:false},(()=>{try{const o=JSON.parse(localStorage.getItem('maytinh'))||{};return {on:!!o.on,ratio:o.ratio>=.2&&o.ratio<=.8?o.ratio:.36,tall:o.tall>=.2&&o.tall<=.8?o.tall:.56,h:Array.isArray(o.h)?o.h.filter(x=>x&&typeof x.e==='string'&&Number.isFinite(x.v)).slice(-60):[]}}catch{return {}}})());
const ctSave=()=>{try{localStorage.setItem('maytinh',JSON.stringify({on:CT.on,h:CT.h,ratio:CT.ratio,tall:CT.tall}))}catch{}};
const CTN=/\d+(?:,\d*)?(?:e[+-]?\d+)?/g,ctRaw=v=>String(v).replace('.',',');
const ctRound=v=>Number.isSafeInteger(v)?v:+v.toPrecision(14);
const ctNum=s=>s.includes('e')?s:s.replace(/^\d+/,d=>d.replace(/\B(?=(\d{3})+$)/g,'.'));
const ctShow=s=>s.replace(new RegExp(CTN.source+'|[-+*/]','g'),x=>/\d/.test(x)?ctNum(x):{'+':' + ','-':' − ','*':' × ','/':' ÷ '}[x]).replace(/(^|[(×÷+]) *− /g,(m,a)=>(a==='('||!a?a:a+' ')+'−').trim();
function ctFmt(v){let a=Math.abs(v);if(a>=1e15||a&&a<1e-9)return ctRaw(+v.toPrecision(10)).replace('-','−');return (v<0?'−':'')+ctNum(ctRaw(+a.toFixed(10)).includes('e')?a.toFixed(10).replace(/0+$/,'').replace('.',','):ctRaw(+a.toFixed(10)))}
// Bỏ dấu còn treo ở cuối và đóng ngoặc còn thiếu, để vừa gõ vừa thấy kết quả
function ctWhole(s){s=s.replace(/[-+*/(,]+$/,'');const n=s.split('(').length-s.split(')').length;return s+')'.repeat(Math.max(0,n))}
// 200 + 10% = 220 như máy tính bỏ túi: phần trăm đứng một mình sau dấu cộng, trừ thì tính trên số đứng trước
function ctEval(s){
  const t=s.match(new RegExp(CTN.source+'|[-+*/()%]','g'))||[];let i=0,pct=false;if(t.join('')!==s||!t.length)throw Error('sai');
  const prim=()=>{const x=t[i++];if(x==='('){const v=sum();if(t[i++]!==')')throw Error('sai');return v}if(!x||!/^\d/.test(x))throw Error('sai');return +x.replace(',','.')};
  const un=()=>{if(t[i]==='-'){i++;return -un()}if(t[i]==='+'){i++;return un()}let v=prim();pct=false;while(t[i]==='%'){i++;v/=100;pct=true}return v};
  const mul=()=>{let v=un();while(t[i]==='*'||t[i]==='/'){const o=t[i++],b=un();if(o==='/'&&!b)throw Error('chia0');v=o==='*'?v*b:v/b;pct=false}return v};
  function sum(){let v=mul();while(t[i]==='+'||t[i]==='-'){const o=t[i++];let b=mul();if(pct)b*=v;const r=o==='+'?v+b:v-b;v=Math.abs(r)<1e-13*Math.max(Math.abs(v),Math.abs(b))?0:r}pct=false;return v}
  const v=sum();if(i<t.length)throw Error('sai');if(!Number.isFinite(v))throw Error('lon');return ctRound(v)||0;
}
const ctTry=s=>{try{return {v:ctEval(ctWhole(s))}}catch(e){return {err:e.message}}};
const ctHas=s=>/[*/%+]|.-/.test(s.replace(/e[+-]/g,'e')); // có phép tính, không chỉ là một con số
function ctPress(k){
  if(k==='AC'){CT.e=CT.done='';return ctDraw()}
  if(k==='='){const s=ctWhole(CT.e);if(CT.done||!ctHas(s))return;const r=ctTry(CT.e);if(r.err)return toast({chia0:'Không chia được cho 0.',lon:'Số này lớn quá, máy tính không tính được.'}[r.err]||'Phép tính chưa đúng, bạn xem lại giúp nhé.');
    CT.h.push({e:s,v:r.v});CT.h=CT.h.slice(-60);CT.done=s;CT.e=ctRaw(r.v);ctSave();return ctDraw(true)}
  if(k==='<'){if(CT.done){CT.e=CT.done;CT.done=''}else CT.e=CT.e.replace(/(e[+-]?\d+|.)$/,'');return ctDraw()}
  const was=CT.done,num=/^[\d,]+$/.test(k);if(was&&(num||k==='('||k==='()'))CT.e='';CT.done='';let e=CT.e;const cur=e.match(/\d+(?:,\d*)?(?:e[+-]?\d+)?$/)?.[0]||'',end=/[\d,)%]$/.test(e);
  if(num){
    if(cur.includes('e'))return ctDraw();if(/[)%]$/.test(e))e+='*';
    if(k===',')e+=cur.includes(',')?'':cur?',':'0,';
    else{const room=15-cur.replace(',','').length,d=cur===''||cur==='0'?k.replace(/^0+(?=\d)/,''):k;if(room>0)e=(cur==='0'?e.slice(0,-1):e)+d.slice(0,room)}
  }else if('+-*/'.includes(k)){
    e=e.replace(/,$/,'');if(!e||e.endsWith('('))e+=k==='-'?'-':'';else if(k==='-'&&/[*/]$/.test(e))e+='-';else{e=e.replace(/[-+*/]+$/,'');e+=!e||e.endsWith('(')?(k==='-'?'-':''):k}
  }else if(k==='%'){if(end)e=e.replace(/,$/,'')+'%'}
  else{const open=e.split('(').length-e.split(')').length;if(k==='()')k=end&&open>0?')':'(';e=e.replace(/,$/,'');if(k===')'){if(end&&open>0)e+=')'}else e+=end?'*(':'('}
  if(e.length<=140)CT.e=e;ctDraw();
}
function ctDraw(log){
  const e=$('#cte'),o=$('#ctr'),r=CT.e?ctTry(CT.e):{},d=!!CT.done;$('#ctout').classList.toggle('done',d);
  e.textContent=d?ctShow(CT.done)+' =':ctShow(CT.e)||'0';o.textContent=d?ctFmt(ctEval(CT.done)):!r.err&&ctHas(ctWhole(CT.e))?'= '+ctFmt(r.v):'';
  for(const x of [e,o]){x.style.fontSize='';const w=x.parentElement.clientWidth-32,big=parseFloat(getComputedStyle(x).fontSize);if(w>0&&x.scrollWidth>w)x.style.fontSize=Math.max(17,big*w/x.scrollWidth)+'px';x.scrollLeft=1e6}
  $('#ctsend').disabled=!(d||!r.err&&ctHas(ctWhole(CT.e)));$('#ctsend').hidden=!N.note;$('#ctnote').hidden=!!N.note;
  if(log!==undefined){const l=$('#cth');l.innerHTML=CT.h.map((x,i)=>`<li><button type="button" data-cu="${i}" title="Dùng lại kết quả này"><span>${esc(ctShow(x.e))} =</span><b>${esc(ctFmt(x.v))}</b></button><button type="button" class="ib" data-cs="${i}" title="Ghi sang ghi chú" aria-label="Ghi ${esc(ctShow(x.e))} sang ghi chú">${icn('note')}</button></li>`).join('')||'<li class="empty">Bấm = xong, phép tính nằm lại ở đây.</li>';l.scrollTop=1e6;$('#ctwipe').hidden=!CT.h.length}
}
function ctToNote(x){if(!N.note)return;noteLine(`${ctShow(x.e)} = ${ctFmt(x.v)}`);if(!COARSE)$('#calc').focus({preventScroll:true})} // trả bàn phím về máy tính để tính tiếp
function ctFold(on){if(CT.fold===on)return;CT.fold=on;$('#row').classList.toggle('ctfold',on);$('#ctout').title=on?'Mở lại bàn phím số':''}
/* ---- Bật, tắt khung bên trái ---- */
function openCalc(){
  if(RD.open)closeDoc();peekClose(true);if(RD.tab==='meet')RD.tab='notes';SH.on=false;CT.on=true;ctSave();ctFold(false);$('#notepage').classList.add('focus');renderSide();layoutSplit();ctDraw(true);toolbar();fitPage();if(!COARSE)$('#calc').focus({preventScroll:true});
}
function closeCalc(){CT.on=false;ctSave();ctFold(false);$('#notepage').classList.toggle('focus',!!N.note);renderSide();layoutSplit();toolbar();fitPage()}
// Nút "Mở kế bên" trên đầu ghi chú: chọn sách, clip, máy tính, hoặc không mở gì
function sideMenu(at){
  const n=N.note,own=srcOf(n),cut=s=>s.length>34?s.slice(0,34).trim()+'…':s,name=d=>(d.type==='clip'?'Clip: ':'Sách: ')+cut(d.t),go=d=>()=>{if(d.note!==n.id||d.plain){d.note=n.id;delete d.plain;save('docs',d)}openDoc(d.id)};
  const l=[...new Set([own,...live('docs').sort((a,b)=>(b.t2||b.c||0)-(a.t2||a.c||0))].filter(Boolean))].filter(d=>d!==RD.open).slice(0,4),list=t=>()=>{if(RD.open)closeDoc();if(CT.on)closeCalc();peekClose();RD.tab=t;$('#notepage').classList.remove('focus');renderSide()};
  menu(at,[['Ghi chú khác',peekPick],...(CT.on?[]:[['Máy tính',openCalc]]),...l.map(d=>[name(d),go(d)]),['Chọn sách khác',list('books')],['Chọn clip khác',list('clips')],...(split()?[['Không mở gì',()=>PK.id?peekClose():CT.on?closeCalc():closeDoc()]]:[])]);
}
function initCalc(){
  const K=[['AC','AC','Xoá hết','f'],['()','( )','Ngoặc','f'],['%','%','Phần trăm','f'],['/','÷','Chia','o'],['7'],['8'],['9'],['*','×','Nhân','o'],['4'],['5'],['6'],['-','−','Trừ','o'],['1'],['2'],['3'],['+','+','Cộng','o'],['0'],['000','000','Ba số không'],[',',',','Dấu phẩy'],['=','=','Bằng','q']];
  $('#src').insertAdjacentHTML('afterend',`<section id="calc" aria-label="Máy tính" tabindex="-1" hidden><div class="ebar cthead"><b>Máy tính</b><button class="ib" id="ctwipe" title="Xoá các phép tính cũ" aria-label="Xoá các phép tính cũ">${icn('trash')}</button><button class="ib" id="ctflip">${icn('split')}</button><button class="ib" id="ctx" title="Đóng máy tính, giữ ghi chú" aria-label="Đóng máy tính, giữ ghi chú">${icn('x')}</button></div><ol id="cth" aria-label="Phép tính cũ"></ol><div id="ctout"><div id="cte"></div><div id="ctr" role="status"></div></div><div id="ctact"><button type="button" class="btn" id="ctsend">${icn('note')}Ghi sang ghi chú</button><button type="button" class="btn" id="ctnote" hidden>${icn('note')}Mở ghi chú kế bên</button><button type="button" class="ib" data-ck="&lt;" title="Xoá một số" aria-label="Xoá một số">${icn('bksp')}</button></div><div id="ctkeys">${K.map(([k,t,a,c])=>`<button type="button" data-ck="${k}" class="${c||''}"${a?` aria-label="${a}"`:''}>${t||k}</button>`).join('')}</div></section>`);
  const P=$('#calc');
  P.onclick=v=>{const b=v.target.closest('button'),d=b?.dataset;if(v.target.closest('#ctout'))return ctFold(false);if(!b)return;
    if(d.ck)ctPress(d.ck);else if(d.cu){const x=CT.h[+d.cu],s=ctRaw(x.v);if(CT.done)CT.e=CT.done='';CT.e+=/[\d,)%]$/.test(CT.e)?'*'+(x.v<0?`(${s})`:s):x.v<0&&CT.e?`(${s})`:s;ctDraw()}else if(d.cs)ctToNote(CT.h[+d.cs])};
  $('#ctsend').onclick=()=>{if(!CT.done)ctPress('=');if(CT.done)ctToNote({e:CT.done,v:ctEval(CT.done)})};
  $('#ctnote').onclick=()=>live('notes').length?($('#notepage').classList.remove('focus'),toast('Chọn một ghi chú trong danh sách, hoặc bấm "Ghi chú mới".')):$('#newnote').click();
  $('#ctx').onclick=closeCalc;$('#ctflip').onclick=()=>$('#rflip').onclick();
  $('#ctwipe').onclick=()=>{const old=CT.h;CT.h=[];ctSave();ctDraw(true);toast('Đã xoá các phép tính cũ.',()=>{CT.h=[...old,...CT.h].slice(-60);ctSave();ctDraw(true)})};
  // Bàn phím thật: chỉ nhận khi máy tính đang hiện và không gõ ở ô nào. Phím / ở đây là phép chia, không mở ô tìm
  addEventListener('keydown',v=>{
    if(!CT.on||!P.offsetParent||v.ctrlKey||v.metaKey||v.altKey||v.isComposing||act?.sel||document.querySelector('dialog[open]')||v.target.closest?.('input,textarea,select,[contenteditable],#pop,#mind'))return;
    const btn=v.target.closest?.('button'),k={Enter:'=','=':'=',Backspace:'<',Escape:'AC',Delete:'AC','.':',',x:'*',X:'*',':':'/'}[v.key]||(/^[\d,+\-*/()%]$/.test(v.key)?v.key:'');
    if(!k||v.key==='Enter'&&btn&&!btn.dataset.ck||v.key==='Escape'&&!P.contains(v.target)&&v.target!==document.body)return;v.preventDefault();v.stopPropagation();ctPress(k)},true);
  // Điện thoại: đang gõ ghi chú thì bàn phím số thu lại, chạm vào dòng kết quả thì mở ra
  $('#sheets').addEventListener('focusin',v=>{if(CT.on&&COARSE&&$('#row').classList.contains('tall')&&v.target.matches('[contenteditable]'))ctFold(true)});
  new ResizeObserver(()=>{if(!P.hidden)ctDraw()}).observe($('#ctout'));
  if(CT.on)$('#notepage').classList.add('focus');ctDraw(true);
}
