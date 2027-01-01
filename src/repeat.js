/* ---- Việc lặp lại ----
   Quy tắc nằm trong D.days: {id:'r…', c, rp:{f:'d'|'w'|'m', wd:[0–6, 0 là Chủ Nhật], md:ngày trong tháng, from, end, v, k:{các trường chép sang từng lượt}, dd:hạn cách ngày làm mấy ngày}}.
   Mỗi lượt là một việc bình thường trong D.tasks, có thêm rid (id quy tắc) và rd (ngày của lượt), được tạo sẵn tới hết tháng sau. Id lượt và u = rp.v giống nhau trên mọi máy, nên hai máy cùng tạo cũng chỉ ra một việc.
   rx: lượt bị bỏ vì đổi quy tắc, có thể dùng lại; còn lượt người dùng tự xoá thì không tạo lại. */
const RPK=['t','note','est','start','area','en','rem','tags','urgent','pri','ev','plan','bk','who','lb','kit'];
const ruleOf=t=>{const r=t?.rid&&D.days.get(t.rid);return r?.rp&&!r.del?r:null};
const rules=()=>live('days').filter(r=>r.rp),runsOf=id=>[...D.tasks.values()].filter(t=>t.rid===id);
const lastDay=d=>{const x=day(d);return new Date(x.getFullYear(),x.getMonth()+1,0).getDate()};
const rpHit=(p,d)=>p.f==='d'||(p.f==='w'?p.wd.includes(day(d).getDay()):day(d).getDate()===Math.min(p.md,lastDay(d)));
const rpDense=p=>p.f==='d'||p.f==='w'&&p.wd.length>1;
const rpEnd=()=>{const d=day(today());return iso(new Date(d.getFullYear(),d.getMonth()+2,0))};
const rpText=p=>{if(p.f==='d')return 'Mỗi ngày';if(p.f==='m')return `Ngày ${p.md} hằng tháng`;const l=[...p.wd].sort((a,b)=>(a||7)-(b||7));return l.join()==='1,2,3,4,5'?'T2 đến T6':l.length===7?'Mỗi ngày':`${l.map(i=>DOW[i]).join(', ')} hằng tuần`};
const rpFirst=(p,d)=>{for(let i=0;i<62;i++,d=addD(d,1))if(rpHit(p,d))return d;return d};
const rpFrom=t=>Object.fromEntries([...RPK.filter(k=>t[k]!=null&&t[k]!=='').map(k=>[k,structuredClone(t[k])]),['subs',(t.subs||[]).map(s=>({t:s.t,d:false}))]]);
function rpTask(r,d,old){const p=r.rp;return {...newTask({...structuredClone(p.k),date:d,due:p.dd==null?null:addD(d,p.dd),rid:r.id,rd:d,c:r.c}),id:old?.id||`${r.id}~${d}`,...(old?.apn?{apn:old.apn}:{}),...(old?.ag?{ag:old.ag}:{}),...(old?.ap0?{ap0:old.ap0}:{})}}
function rpFill(only){ // tạo các lượt còn thiếu, từ hôm nay tới hết tháng sau
  const T=today(),z=rpEnd(),by=new Map;let n=0;for(const t of D.tasks.values())if(t.rid){let m=by.get(t.rid);if(!m)by.set(t.rid,m=new Map);const o=m.get(t.rd);if(!o||o.del)m.set(t.rd,t)}
  for(const r of only?[only]:rules()){const p=r.rp,m=by.get(r.id)||new Map;
    for(let d=p.from>T?p.from:T;d<=z&&(!p.end||d<=p.end);d=addD(d,1)){if(!rpHit(p,d))continue;const o=m.get(d);if(o&&!(o.del&&o.rx))continue;const t=rpTask(r,d,o);if(o)save('tasks',{...t,u:o.u});else save('tasks',{...t,u:p.v},true);m.set(d,t);n++}
    // Việc làm mỗi ngày: đã tới lượt mới thì bỏ lượt cũ chưa làm, để không dồn đống
    if(rpDense(p)){const cur=[...m.keys()].filter(d=>d<=T&&rpHit(p,d)).sort().at(-1);for(const [d,t] of m)if(d<cur&&!t.del&&!t.done&&!t.ev&&!t.pr&&!t.wait&&t.date<T){t.del=1;save('tasks',t);n++}}
  }
  return n;
}
let rpT=0;const rpSoon=(ms=300)=>{clearTimeout(rpT);rpT=setTimeout(()=>{if(rpFill())refresh()},ms)};
function rpSnap(...ids){ // chụp lại để hoàn tác
  const T=new Map,R=new Map(ids.map(i=>[i,D.days.has(i)?structuredClone(D.days.get(i)):null]));for(const t of D.tasks.values())if(ids.includes(t.rid))T.set(t.id,structuredClone(t));
  return more=>{for(const o of more||[])T.set(o.id,o);for(const [i,o] of R){const n=D.days.get(i);if(n)save('days',o?{...o,u:n.u}:{...n,del:1})}
    for(const t of [...D.tasks.values()])if(ids.includes(t.rid)&&!T.has(t.id))save('tasks',{...t,del:1,rx:1});for(const o of T.values()){const n=D.tasks.get(o.id);if(!n||n.u!==o.u)save('tasks',{...o,u:n?.u||0})}refresh()};
}
// Ngày mai đã có lượt mới của cùng việc thì không dời lượt hôm nay sang nữa
const rpNext=t=>{const p=ruleOf(t)?.rp;if(!p||t.ev||!rpDense(p))return false;const T=today(),d=t.date&&t.date>T?t.date:T,n=addD(d,1);return runsOf(t.rid).some(x=>x!==t&&!x.del&&!x.done&&x.date===n)};
const rpDrop=(r,from)=>{for(const t of runsOf(r.id))if(!t.del&&!t.done&&t.rd>=from){t.del=1;t.rx=1;save('tasks',t)}};
function rpSet(t,p,before){ // t: việc đã có đủ nội dung mới; p:{f,wd,md,end}. Tạo quy tắc mới, hoặc đổi quy tắc cũ từ lượt này trở đi
  let r=ruleOf(t);const rd=r&&t.rd,moved=!r||!!t.date&&t.date!==before?.date,at=moved?t.date||t.due||today():rd,dd=t.due?Math.round((day(t.due)-day(at))/864e5):null;
  if(!r)r={id:'r'+uid(),c:Date.now()};else if(moved&&p.f==='w'&&p.wd.length===1&&p.wd[0]===day(rd).getDay())p.wd=[day(t.date).getDay()]; // đổi ngày của lượt: lặp theo thứ mới
  const first=rpFirst(p,at);r.rp={f:p.f,...(p.f==='w'?{wd:p.wd}:p.f==='m'?{md:p.md}:{}),from:first,...(p.end?{end:p.end}:{}),v:Math.max(Date.now(),(r.rp?.v||0)+1),k:rpFrom(t),...(dd!=null?{dd}:{})};
  save('days',r);const date=moved||first!==rd?first:t.date||first,cur={...t,rid:r.id,rd:first,date,due:dd!=null?addD(first,dd):null};delete cur.del;delete cur.rx;
  if(rd)rpDrop(r,rd<first?rd:first);for(const x of runsOf(r.id))if(x.rd===first&&x.id!==cur.id&&!x.done)save('tasks',{...x,rid:'',rd:'',del:1});
  save('tasks',cur);rpFill(r);return r;
}
function rpStop(t){const r=ruleOf(t);if(!r)return;rpDrop(r,addD(t.rd,1));r.del=1;save('days',r)}
/* Phần Lặp lại trong hộp sửa việc */
const rpF=()=>$('#tform');
function rpForm(t){
  const f=rpF(),r=ruleOf(t),p=r?.rp;f.rp.value=!p?'':p.f==='w'?(p.wd.slice().sort().join()==='1,2,3,4,5'?'k':'w'):p.f;f._wd=new Set(p?.wd||[]);f._d0=t.date||'';f.rpend.value=p?.end||'';f._rule=r;f._rp0=rpKey(f);f.scope.value='1';rpDraw();
}
const rpKey=f=>[f.rp.value,f.rp.value==='w'?[...f._wd].sort():'',f.rpend.value].join('|');
function rpDraw(){
  const f=rpF(),v=f.rp.value,d=f.date.value||f.due.value||today();if(v==='w'&&!f._wd.size)f._wd.add(day(d).getDay());
  $('#rpwd').hidden=v!=='w';$('#rpwd').innerHTML=[1,2,3,4,5,6,0].map(i=>`<button type="button" data-wd="${i}" aria-pressed="${f._wd.has(i)}">${DOW[i]}</button>`).join('');$('#rpendl').hidden=!v;
  const ch=f._rule&&rpKey(f)!==f._rp0;$('#rpscope').hidden=!f._rule||ch;const md=day(d).getDate();
  $('#rphint').textContent=f._rule&&!v?'Lưu lại thì việc này thôi lặp. Các lượt sau được bỏ khỏi lịch, lượt đã làm vẫn còn.':ch?'Cách lặp mới áp dụng từ lượt này trở đi.':v==='m'?`Lặp vào ngày ${f._rule?.rp.f==='m'&&f.date.value===f._d0?f._rule.rp.md:md} hằng tháng.${md>28?' Tháng nào ngắn hơn thì lấy ngày cuối tháng.':''}`:v&&!f._rule&&!f.date.value?'Bắt đầu từ hôm nay. Bạn chọn Ngày làm nếu muốn bắt đầu từ ngày khác.':'';$('#rphint').hidden=!$('#rphint').textContent;taskSum();
}
function rpRead(date){ // đọc cách lặp từ hộp sửa
  const f=rpF(),v=f.rp.value,r=f._rule?.rp,d=date||today();if(!v)return null;
  return {f:v==='k'?'w':v,wd:v==='k'?[1,2,3,4,5]:[...f._wd].sort(),md:r?.f==='m'&&date===f._d0?r.md:day(d).getDate(),end:f.rpend.value&&f.rpend.value>=d?f.rpend.value:null};
}
function rpSave(t,before){ // gọi khi bấm Lưu; trả true nếu đã tự lưu xong
  const f=rpF(),r=f._rule,p=rpRead(t.date||t.due);if(!r&&!p)return false;const all=rpKey(f)!==f._rp0||f.scope.value==='2';if(r&&!all)return false;
  const undo=rpSnap(...(r?[r.id]:[]));if(!p){rpStop(before);save('tasks',t);toast(`"${t.t}" thôi lặp lại.`,()=>undo([before]));return true}
  const n=rpSet(t,p,before);toast(r?`Đã đổi từ lượt này trở đi: ${rpText(n.rp)}`:`"${t.t}" sẽ lặp: ${rpText(n.rp)}, bắt đầu ${rel(n.rp.from)}`,()=>{if(r)undo([before]);else rpUndoNew(n,before)});return true;
}
function rpUndoNew(r,before){for(const x of runsOf(r.id)){x.del=1;save('tasks',x)}r=D.days.get(r.id);r.del=1;save('days',r);if(before){const x=D.tasks.get(before.id);save('tasks',{...before,u:x?.u||0})}refresh()}
function rpDelete(t){ // xoá lượt này và các lượt sau
  const r=ruleOf(t),undo=rpSnap(r.id);rpDrop(r,t.rd);const x=D.tasks.get(t.id);if(!x.del){x.del=1;save('tasks',x)}r.del=1;save('days',r);refresh();toast(`Đã xoá "${t.t}" từ lượt này trở đi`,()=>undo());
}
function initRepeat(){
  const f=rpF();f.rp.onchange=rpDraw;f.rpend.onchange=rpDraw;f.date.addEventListener('change',()=>{if(!f._rule&&f.rp.value==='w'&&f._wd.size<2)f._wd.clear();rpDraw()});
  $('#rpwd').onclick=e=>{const i=e.target.dataset.wd;if(i==null)return;const s=f._wd;if(s.has(+i)){if(s.size>1)s.delete(+i)}else s.add(+i);rpDraw()};
  if(!syncOn)rpSoon(0);else rpSoon(8000); // có đồng bộ thì đợi nhận xong dữ liệu mới (receive gọi rpSoon), quá 8 giây vẫn chưa nối được thì tự tạo
}
