/* ---- Việc con ----
   Danh sách nhỏ trong một việc, lưu ở t.subs:[{t,d}] (d: đã xong). Mở ra tích, thêm ngay dưới việc ở trang Hôm nay và Lịch; sửa chữ, bỏ bớt thì trong hộp sửa việc (src/plan.js).
   Việc lặp lại: thêm ở đây chỉ vào lượt đó; lượt mới lấy danh sách từ quy tắc lặp và chưa tích mục nào (rpFrom). */
const SB={open:new Set,v:new Map}; // việc đang mở danh sách, chữ đang gõ dở
const subN=t=>t.subs?.length?`${t.subs.filter(s=>s.d).length}/${t.subs.length}`:'';
const subTag=t=>t.subs?.length?`${subN(t)} việc con`:'';
const subLines=v=>v.split(/\r?\n/).map(x=>x.replace(/^\s*(?:[-*•–]\s*)?(?:\[[ xX]?\]\s*)?/,'').trim()).filter(Boolean).slice(0,100);
const subBtn=t=>t.ev||t.done&&!t.subs?.length?'':`<button class="sbt ${subN(t)?'has':''}" data-a="subs" aria-expanded="${SB.open.has(t.id)}" title="Việc con" aria-label="Việc con của ${esc(t.t)}${subN(t)?', xong '+subN(t):''}">${sv('list')}${subN(t)}</button>`;
function subBox(t){
  if(t.ev||!SB.open.has(t.id)||t.done&&!t.subs?.length)return '';
  return `<div class="sub">${(t.subs||[]).map((s,i)=>`<button class="sbl" role="checkbox" aria-checked="${!!s.d}" data-a="sd" data-i="${i}"><i></i><span>${esc(s.t)}</span></button>`).join('')}${t.done?'':`<form class="subnew subadd"><input value="${esc(SB.v.get(t.id)||'')}" placeholder="Thêm việc con" aria-label="Thêm việc con cho ${esc(t.t)}" autocomplete="off" enterkeyhint="done"><button class="add" aria-label="Thêm việc con">${sv('plus')}</button></form>${ruleOf(t)?'<small>Thêm ở đây chỉ vào lượt này. Muốn các lượt sau cũng có thì bấm vào tên việc để sửa.</small>':''}`}</div>`;
}
const subField=id=>[...document.querySelectorAll(`.task[data-id="${CSS.escape(id)}"] .subnew input`)].find(x=>x.offsetParent);
function subKeep(){ // vẽ lại danh sách mà không mất chỗ đang gõ
  const a=document.activeElement,id=a?.closest?.('.subnew')&&a.matches('input')&&a.closest('[data-id]').dataset.id,s=id&&a.selectionStart;
  return ()=>{const i=id&&subField(id);if(i&&i!==document.activeElement){i.focus({preventScroll:true});i.setSelectionRange(s,s)}};
}
function subTick(t,i){
  const s=t.subs?.[i];if(!s)return;const on=!s.d,all=on&&!t.done&&t.subs.every((x,k)=>k===i||x.d);
  change([t],all?`Hết việc con của "${t.t}" rồi`:'',t=>{t.subs=structuredClone(t.subs);t.subs[i].d=on},all?['Xong cả việc',()=>{const x=D.tasks.get(t.id);if(x&&!x.done)toggleDone(x)}]:null);
}
function subAdd(t,v){const l=subLines(v);if(l.length)change([t],l.length>1?`Đã thêm ${l.length} việc con`:'',t=>{t.subs=[...(t.subs||[]),...l.map(t=>({t,d:false}))]});return l.length}
function subClick(e,t){ // trả true nếu bấm vào phần việc con
  const b=e.target.closest('.sub,.sbt');if(!b||!t)return false;const i=e.target.closest('[data-a="sd"]')?.dataset.i;
  if(i!=null)subTick(t,+i);else if(b.matches('.sbt')){const on=!SB.open.has(t.id);SB.open[on?'add':'delete'](t.id);refresh();const f=on&&!t.subs?.length&&subField(t.id);if(f)f.focus();else document.querySelectorAll(`.task[data-id="${CSS.escape(t.id)}"] .sbt`).forEach(x=>x.offsetParent&&x.focus())}
  return true;
}
function initSubs(){
  const at=e=>e.target.closest?.('.subnew')&&D.tasks.get(e.target.closest('[data-id]')?.dataset.id);
  document.addEventListener('input',e=>{const t=at(e);if(t)SB.v.set(t.id,e.target.value)});
  document.addEventListener('submit',e=>{const t=at(e);if(!t)return;e.preventDefault();const i=e.target.querySelector('input'),v=i.value;SB.v.delete(t.id);i.value='';subAdd(t,v);subField(t.id)?.focus()});
  document.addEventListener('paste',e=>{ // dán nhiều dòng: mỗi dòng một việc con
    const v=e.clipboardData?.getData('text/plain')||'';if(subLines(v).length<2)return;const t=at(e);
    if(t){e.preventDefault();subAdd(t,v)}else if(e.target.id==='newsub'){e.preventDefault();subs.push(...subLines(v).map(t=>({t,d:false})));drawSubs()}});
  $('#subl').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.dataset.st){e.preventDefault();$('#newsub').focus()}});
}
