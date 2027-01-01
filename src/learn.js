/* ---- Từ đang học ngay trong sách: từ nào đang ôn trong sổ Từ vựng thì gạch chân nhẹ, chạm vào hiện nghĩa.
   Nhận cả dạng thêm s, ed, ing. Tắt trong nút Aa (RD.nolearn). Trình duyệt chưa có CSS.highlights thì không có gạch chân, chạm vẫn hiện nghĩa. ---- */
const LN={sig:'',map:new Map,hit:[]};
function lnForms(w){
  const o=[w];if(!/^[a-z]{3,}$/.test(w))return o;const e=w.at(-1)==='e',y=/[^aeiou]y$/.test(w),b=w.slice(0,-1);
  if(y)o.push(b+'ies',b+'ied');else o.push(w+(/(s|x|z|ch|sh)$/.test(w)?'es':'s'),e?w+'d':w+'ed');o.push(w+"'s",w+'’s',e?b+'ing':w+'ing');if(e&&/[aeiou]e$/.test(w))o.push(w+'ing');
  if(/[^aeiou][aeiou][bdgklmnprtv]$/.test(w))o.push(w+w.at(-1)+'ed',w+w.at(-1)+'ing');return o;
}
function lnMap(){ // chữ đầu của từ (chữ thường) => [{r,k,w:các chữ}]
  const l=vocs(),sig=l.map(r=>r.id+(r.u||r.c)+Object.values(r.vo.pr||{}).filter(vOn).length).join();if(sig===LN.sig)return LN.map;LN.sig=sig;const m=LN.map=new Map,add=(t,o)=>{const l=m.get(t)||[];l.push(o);m.set(t,l)};
  for(const r of l)for(const [k,p] of Object.entries(r.vo.pr||{})){const it=vOn(p)&&vItem(r.vo,k);if(!it?.w||/^gra:/.test(k))continue;const w=it.w.toLowerCase().replace(/\(.*?\)/g,' ').replace(/[^\p{L}\p{M}'’ -]/gu,' ').trim().split(/\s+/).filter(Boolean);if(!w.length||w.length>6||w[0].length<2)continue;for(const f of new Set(lnForms(w[0])))add(f,{r,k,w})}
  return m;
}
function lnFind(m){ // các chỗ có từ đang học trong trang: [{a,z,r,k}]
  const map=lnMap(),out=[];if(!map.size||!m)return out;const l=[...m.t.matchAll(/[\p{L}\p{M}][\p{L}\p{M}'’-]*/gu)];
  for(let i=0;i<l.length&&out.length<500;i++){const c=map.get(l[i][0].toLowerCase());if(!c)continue;let best=null;
    for(const o of c)if((!best||o.w.length>best.w.length)&&o.w.every((w,j)=>!j||l[i+j]&&lnForms(w).includes(l[i+j][0].toLowerCase())&&/^[\s-]+$/.test(m.t.slice(l[i+j-1].index+l[i+j-1][0].length,l[i+j].index))))best=o;
    if(best){const e=l[i+best.w.length-1];out.push({a:l[i].index,z:e.index+e[0].length,r:best.r,k:best.k});i+=best.w.length-1}}
  return out;
}
function lnPaint(m){ // gọi từ renderWords mỗi khi trang sách vẽ lại
  const on=RD.open&&RD.open.type!=='clip'&&!RD.nolearn;LN.hit=on?lnFind(m||textMap()):[];lnShut();if(!on)return paintHl('doc-l');
  const did=new Set(pageWords().map(x=>x.w.toLowerCase())),t=m||textMap();paintHl('doc-l',LN.hit.filter(h=>!did.has(t.t.slice(h.a,h.z).toLowerCase())).map(h=>t.range(h.a,h.z)).filter(Boolean));
}
const lnShut=()=>{const e=$('#lncard');if(e)e.hidden=true};
function lnHtml(h){const it=vItem(h.r.vo,h.k),p=h.r.vo.pr?.[h.k];if(!it)return '';const mean=h.k?it.v||'':vMean(h.r.vo);return `<div><b>${esc(it.w)}</b>${vSay(it.w)}<button type="button" class="ib" data-ln="x" title="Đóng" aria-label="Đóng">${icn('x')}</button></div>${it.p||it.k?`<small>${esc([it.p,it.k].filter(Boolean).join(' · '))}</small>`:''}<p>${esc(mean||'Từ này chưa có nghĩa trong sổ.')}</p><footer><small>${p?vWhen(p):''}</small><button type="button" class="pill" data-ln="go">Mở trong sổ từ</button></footer>`}
function lnTap(m,w,g){ // chạm vào từ đang học: hiện nghĩa cạnh từ
  const h=RD.nolearn?null:LN.hit.find(h=>h.a<=w[0]&&h.z>=w[1]);if(!h||h.r.del)return false;const t=lnHtml(h);if(!t)return false;
  const e=$('#lncard'),box=$('#src').getBoundingClientRect();e.innerHTML=t;
  e.dataset.id=h.r.id;e.hidden=false;const r=(m.range(h.a,h.z)||g).getBoundingClientRect(),y=r.bottom-box.top+8,H=e.offsetHeight;e.style.top=Math.max(6,y+H>box.height-8?r.top-box.top-H-8:y)+'px';e.style.left=Math.max(8,Math.min(box.width-e.offsetWidth-8,r.left-box.left+r.width/2-e.offsetWidth/2))+'px';return true;
}
function initLearn(){
  const e=document.createElement('div');e.id='lncard';e.hidden=true;e.setAttribute('role','status');$('#src').append(e);
  e.onclick=v=>{const s=v.target.closest('[data-vsay]');if(s)return vSpeak(s.dataset.vsay);const a=v.target.closest('[data-ln]')?.dataset.ln;if(a==='x')return lnShut();if(a==='go'){lnShut();KN.sec='en';KN.tab='voc';Object.assign(VO,{v:'word',id:e.dataset.id,draft:null,pk:null,err:'',open:new Set});show('voc')}};
  addEventListener('pointerdown',v=>{if(!e.hidden&&!e.contains(v.target))lnShut()},true);$('#rscroll').addEventListener('scroll',lnShut,{passive:true});addEventListener('keydown',v=>{if(v.key==='Escape')lnShut()});
}
