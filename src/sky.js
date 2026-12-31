/* ---- Bầu trời: mỗi ghi chú, sách (hoặc clip), từ trong sổ từ là một ngôi sao, thứ nào liên quan thì nối với nhau ----
   Mọi thứ tính trên máy từ dữ liệu đã lưu, không gửi đi đâu và không lưu thêm gì. Vị trí tính theo id nên mở lại vẫn gần như cũ.
   Sao: {key, id, k:'n' ghi chú|'b' sách|'w' từ|'c' mục Cái khác, bài ngữ pháp đã học, t:tên, to:Map(sao → lý do nối), g:cụm, x, y, r}
   Xem theo SK.view: 'n' ghi chú và sách, 'k' kiến thức, 'a' tất cả. SK.grp: chỉ xem một cụm (sổ, sách, chủ đề) cùng các sao nối thẳng với nó. */
const SK={view:'n',grp:'',show:new Set,glist:[],nodes:[],groups:[],by:new Map,cam:{x:0,y:0,s:1},fit:1,sel:null,pt:new Map,raf:0,anim:0,sig:'',box:null};
const SKK={n:['Ghi chú','#fff0a3','note','#5c7f69'],b:['Sách','#9cf0d5','book','#3b7a6d'],w:['Từ vựng','#ffc3d3','abc','#5d7476'],c:['Kiến thức','#d9caff','star','#686f86']};
const SKV={n:['Ghi chú','nb','Mọi sổ và sách'],k:['Kiến thức','wcb','Mọi chủ đề'],a:['Tất cả','nbwc','Mọi cụm']};
const SVN=/[^\u0000-\u007f]/;
const skHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);h^=h>>>15;h=Math.imul(h,2246822507);return ((h^h>>>13)>>>0)/4294967296};
/* ---- Tìm chỗ liên quan ---- */
const skForms=w=>{const o=[w];if(!w.includes(' ')){o.push(w+'s',w+'es',w+'ed',w+'ing');if(w.endsWith('e'))o.push(w+'d',w.slice(0,-1)+'ing');if(w.endsWith('y'))o.push(w.slice(0,-1)+'ies',w.slice(0,-1)+'ied')}return o};
function skTerms(text){ // cụm hai chữ liền nhau, và từ tiếng Anh từ 5 chữ cái
  const o=new Set;for(const line of text.split('\n')){const l=lowT(line).trim().split(' '),ok=w=>w&&!HSTOP.has(w)&&!/^\d+$/.test(w);l.forEach((w,i)=>{if(ok(w)&&/^[a-z]{5,}$/.test(w))o.add(w);if(i&&ok(w)&&ok(l[i-1])&&w.length+l[i-1].length>3)o.add(l[i-1]+' '+w)})}return o;
}
const skSay=l=>{const o=[],had=new Set;for(const [,t] of l.sort((p,q)=>q[0]-p[0])){const w=t.split(' ');if(w.some(x=>had.has(x)))continue;w.forEach(x=>had.add(x));if(o.push(`"${t}"`)>1)break}return o.join(', ')}; // không kể hai cụm trùng chữ nhau
function skBuild(){
  const by=new Map,add=(k,id,t,o)=>{const n={key:k+id,id,k,t:String(t).trim()||'Chưa đặt tên',to:new Map,...o};by.set(n.key,n);return n},tie=(a,b,why,w=1)=>{if(!a||!b||a===b)return;const o=a.to.get(b);if(o&&o.w>=w)return;const v={why,w};a.to.set(b,v);b.to.set(a,v)};
  const bk=live('docs').map(d=>add('b',d.id,d.t,{d})),nt=live('notes').map(n=>{const raw=[plainName(n),n.kw||'',...n.pages.flatMap(p=>[pageText(p),handOf(p)])].join('\n');return add('n',n.id,plainName(n),{n,raw,low:lowT(raw),name:lowT(plainName(n))})}),wd=vocs().map(r=>add('w',r.id,r.vo.w,{rec:r}));
  const kc=kns().map(r=>{const raw=[r.kn.t,r.kn.x||''].join('\n');return add('c',r.id,r.kn.t,{kn:r.kn,raw,low:lowT(raw),name:lowT(r.kn.t)})}),tx=[...nt,...kc],gm=KB.gram.filter(x=>gmRec(x.id)?.n).map(x=>add('c','gr-'+x.id,x.t,{gm:x}));
  for(const n of tx)n.set=new Set(n.low.trim().split(' '));
  // Sách với ghi chú đi kèm, ghi chú có nhắc tên sách, từ đã tra trong sách
  const wordOf=new Map;for(const w of wd)wordOf.set(foldS(w.t),w);
  for(const b of bk){const d=b.d,t=b.t.replace(/\.(pdf|epub)$/i,'');tie(b,by.get('n'+d.note),'Ghi chú đi kèm',3);for(const x of d.words||[])if(!x.del)tie(b,wordOf.get(foldS(x.w)),'Từ tra trong sách này',3);
    for(const n of tx){if(n.n?.src===d.id)tie(b,n,'Ghi chú đi kèm',3);else if(t.length>3&&(t.includes(' ')?n.low.includes(lowT(t)):new RegExp(`(?<![\\p{L}\\p{N}])${t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(?![\\p{L}\\p{N}])`,'u').test(n.raw)))tie(b,n,n.n?'Ghi chú có nhắc tên sách':'Có nhắc tên sách',2)}}
  const title=new Map(bk.map(b=>[foldS(b.t.slice(0,200)),b]));for(const w of wd)if(w.rec.vo.src)tie(title.get(foldS(w.rec.vo.src)),w,'Từ tra trong sách này',3);
  // Từ với ghi chú có dùng từ đó, và với từ cùng họ, đồng nghĩa, trái nghĩa trong sổ
  for(const w of wd){const s=lowT(w.t.replace(/\(.*?\)/g,'')).trim();if(s.length>3)for(const f of skForms(s))for(const n of tx)if(f.includes(' ')?n.low.includes(' '+f+' '):n.set.has(f))tie(w,n,n.n?'Ghi chú có từ này':'Mục này có từ này',2);
    for(const g of ['fam','syn','ant'])for(const x of w.rec.vo[g]||[])tie(w,wordOf.get(foldS(x.w)),VG[g],1)}
  for(const g of gm)for(const t of [g.gm.t,g.gm.vn||''].flatMap(t=>t.split(/[()\/:,–]/)).map(t=>lowT(t)).filter(t=>t.trim().length>7&&t.trim().includes(' ')))for(const n of tx)if(n.low.includes(t))tie(g,n,'Có nhắc bài ngữ pháp này',2);
  // Ghi chú với ghi chú: nhắc tên nhau, cùng từ khoá, hoặc cùng nói về một chuyện
  const kws=new Map;for(const n of nt)for(const k of (n.n.kw||'').split(/[,;#\n]/).map(x=>x.trim()).filter(x=>x.length>1)){const f=foldS(k);kws.has(f)?kws.get(f).l.push(n):kws.set(f,{k,l:[n]})}
  for(const {k,l} of kws.values())if(l.length<=12)l.forEach((a,i)=>l.slice(i+1).forEach(b=>tie(a,b,`Cùng từ khoá "${k}"`,2)));else l.slice(1).forEach((b,i)=>tie(l[i],b,`Cùng từ khoá "${k}"`,2)); // quá nhiều thì nối thành chuỗi cho đỡ rối
  const df=new Map;for(const n of tx){n.tm=skTerms(n.raw);for(const t of n.tm)df.has(t)?df.get(t).push(n):df.set(t,[n])}
  const near=new Map,len=new Map,cap=Math.max(3,tx.length*.2),idf=l=>Math.log(1+tx.length/l.length);for(const n of tx){near.set(n,new Map);let s=0;for(const t of n.tm)s+=idf(df.get(t))**2;len.set(n,Math.sqrt(s)||1)}
  for(const [t,l] of df)if(l.length>1&&l.length<=Math.min(cap,40))for(const a of l)for(const b of l)if(a!==b){const m=near.get(a),v=m.get(b)||{s:0,t:[]};v.s+=idf(l)**2;v.t.push([idf(l)*(t.includes(' ')?1.3:1),t]);m.set(b,v)}
  for(const a of tx){const l=[...near.get(a)].map(([b,v])=>({b,v,c:v.s/len.get(a)/len.get(b)})).filter(x=>x.v.t.length>1&&x.c>.08).sort((p,q)=>q.c-p.c||(p.b.key<q.b.key?-1:1)).slice(0,3);for(const {b,v} of l)tie(a,b,`Cùng nói về ${skSay(v.t)}`,1)}
  for(const n of tx){if(tx.length<400)for(const m of tx)if(m!==n&&m.t.length>5&&m.name.trim().includes(' ')&&m.t!=='Chưa đặt tên'&&n.low.slice(n.name.length-1).includes(m.name))tie(n,m,m.n?'Có nhắc tên ghi chú':'Có nhắc tên mục này',2);delete n.raw;delete n.low;delete n.set;delete n.tm}
  SK.by=by;SK.all=[...by.values()];if(SK.sel)SK.sel=by.get(SK.sel.key)||null;
}
/* ---- Xếp chỗ: mỗi cụm là một cuốn sách, một sổ hoặc một chủ đề từ; trong cụm, sao nhiều nối nằm giữa ---- */
const skOn=n=>SK.show.has(n);
function skShow(){ // sách chỉ hiện bên Kiến thức khi có từ hoặc mục nối tới
  const k=SKV[SK.view][1],l=SK.all.filter(n=>k.includes(n.k)&&(SK.view!=='k'||n.k!=='b'||[...n.to.keys()].some(m=>m.k==='w'||m.k==='c')));SK.show=new Set(l);
  SK.glist=skGroup(l).map(g=>({k:g.k,t:g.t||g.l[0].t,n:g.l.length,l:g.l})).sort((a,b)=>a.t.localeCompare(b.t,'vi'));
  const g=SK.glist.find(g=>g.k===SK.grp);if(!g)return SK.grp='';const o=new Set(g.l);for(const n of g.l)for(const m of n.to.keys())if(skOn(m))o.add(m);SK.show=o;
}
function skLinks(n){return [...n.to].filter(([m])=>skOn(m)).sort((a,b)=>b[1].w-a[1].w||b[0].to.size-a[0].to.size||a[0].t.localeCompare(b[0].t,'vi'))}
function skGroup(l){
  const gs=new Map,join=(n,k,t)=>{let g=gs.get(k);if(!g)gs.set(k,g={k,t,l:[]});g.l.push(n);n.g=g},first=(n,k)=>skLinks(n).find(([m])=>m.k===k)?.[0];
  for(const n of l)n.deg=skLinks(n).length;
  for(const n of l)if(n.k==='b')join(n,n.key,'');
  for(const n of l)if(n.k==='n'){const s=[...n.to].filter(([m,v])=>m.k==='b'&&v.w>2&&skOn(m)).map(x=>x[0])[0],b=n.n.book;s?join(n,s.key,''):join(n,'s'+b,D.books.get(b)?.n||'Ghi chú')}
  for(const n of l)if(n.k==='w'){const m=first(n,'b')||first(n,'n'),t=n.rec.vo.src||n.rec.vo.tp||'Từ vựng';m?join(n,m.g.k,m.g.t):join(n,'t'+foldS(t),t)}
  for(const n of l)if(n.k==='c'){const t=n.gm?'Ngữ pháp':n.kn.g||'Cái khác';join(n,'t'+foldS(t),t)}
  return [...gs.values()];
}
function skLay(){
  skShow();const l=SK.nodes=SK.all.filter(skOn),G=SK.groups=skGroup(l),W=$('#sky').clientWidth||1,H=$('#sky').clientHeight||1,asp=Math.min(2.2,Math.max(.5,W/H));
  for(const g of G){g.l.sort((a,b)=>'bncw'.indexOf(a.k)-'bncw'.indexOf(b.k)||b.deg-a.deg||(a.key<b.key?-1:1));let area=0;const turn=skHash(g.k)*6.28;
    g.l.forEach((n,i)=>{const c=n.k==='b'?92:n.k==='w'?40:74,h=skHash(n.key),d=i?Math.sqrt(area)+c*.35*h:0,a=turn+i*2.399963+(h-.5)*.35;area+=c*c;n.r=n.k==='b'?24+Math.min(10,n.deg*.6):n.k==='w'?8+Math.min(4,n.deg*.6):15+Math.min(8,n.deg*.9);n.dx=Math.cos(a)*d;n.dy=Math.sin(a)*d*.9});
    g.r=Math.sqrt(area)+34}
  G.sort((a,b)=>b.r-a.r||(a.k<b.k?-1:1));const put=[];
  for(const g of G){const kin=new Map;for(const n of g.l)for(const [m] of n.to)if(m.g&&m.g!==g&&m.g.on===G)kin.set(m.g,(kin.get(m.g)||0)+1);let best=null;
    if(!put.length)best={x:0,y:0};else for(let R=20;!best;R+=30){const N=Math.max(12,Math.round(R/14));let bs=1/0;for(let i=0;i<N;i++){const a=i/N*6.2832,x=Math.cos(a)*R*asp,y=Math.sin(a)*R;if(put.some(p=>Math.hypot(p.x-x,p.y-y)<p.r+g.r))continue;let s=Math.hypot(x/asp,y);for(const [p,c] of kin)s+=Math.min(3,c)*.4*Math.hypot(p.x-x,p.y-y);if(s<bs){bs=s;best={x,y}}}}
    Object.assign(g,best,{on:G});put.push(g);for(const n of g.l){n.x=g.x+n.dx;n.y=g.y+n.dy}}
  SK.box=l.length?{x0:Math.min(...G.map(g=>g.x-g.r)),x1:Math.max(...G.map(g=>g.x+g.r)),y0:Math.min(...G.map(g=>g.y-g.r)),y1:Math.max(...G.map(g=>g.y+g.r))}:null;
}
/* ---- Vẽ ---- */
const skStar=(()=>{const p=new Path2D;for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?.58:1;p[i?'lineTo':'moveTo'](q*Math.cos(a),q*Math.sin(a))}p.closePath();return p})();
const skDust=Array.from({length:150},(_,i)=>[skHash('x'+i),skHash('y'+i),.5+skHash('r'+i)*1.3,.2+skHash('o'+i)*.55]);
const skCut=(s,n=26)=>{const a=chars(s);return a.length>n?a.slice(0,n-1).join('').trimEnd()+'…':s};
const skR=n=>Math.max(n.r*SK.cam.s,n.k==='b'?7:n.k==='w'?3:5);
function skDraw(){
  SK.raf=0;const c=$('#sky'),W=c.clientWidth,H=c.clientHeight;if(!W||$('#skypage').hidden)return;const q=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(W*q)||c.height!==Math.round(H*q)){c.width=Math.round(W*q);c.height=Math.round(H*q)}
  const x=c.getContext('2d'),{cam,sel}=SK,s=cam.s,X=n=>(n.x-cam.x)*s+W/2,Y=n=>(n.y-cam.y)*s+H/2;x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,W,H);
  for(const [a,b,r,o] of skDust){x.globalAlpha=o;x.fillStyle='#dffaf0';x.beginPath();x.arc(((a*W-cam.x*s*.08)%W+W)%W,((b*H-cam.y*s*.08)%H+H)%H,r,0,7);x.fill()}
  const near=sel?new Set([sel,...skLinks(sel).map(v=>v[0])]):null,out=n=>{const a=X(n),b=Y(n);return a<-90||a>W+90||b<-90||b>H+90};
  x.lineCap='round';x.strokeStyle='#a6f0d8';const lines=[];
  for(const n of SK.nodes)for(const [m,v] of n.to){if(n.key>m.key||!skOn(m)||out(n)&&out(m))continue;const hot=sel&&(n===sel||m===sel);const k=hot?.95:sel?.08:(n.g===m.g?.2+v.w*.1:.22)*Math.max(.3,Math.min(1,14/Math.max(n.deg,m.deg)));lines.push([k,n,m])} // sao có quá nhiều đường thì vẽ mờ bớt cho đỡ chói
  for(const [k,n,m] of lines.sort((a,b)=>a[0]-b[0])){x.globalAlpha=k;x.lineWidth=k>.9?2.4:1.3;x.beginPath();x.moveTo(X(n),Y(n));x.lineTo(X(m),Y(m));x.stroke()}
  x.lineJoin='round';const seen=[];
  for(const n of SK.nodes){if(out(n))continue;seen.push(n);const r=skR(n),a=X(n),b=Y(n),dim=near&&!near.has(n),col=SKK[n.k][dim?3:1];x.fillStyle=col;x.strokeStyle=col;if(!dim&&r>4.5){x.globalAlpha=n===sel?.3:.12;x.beginPath();x.arc(a,b,r*(n===sel?2.3:1.9),0,7);x.fill()}
    x.globalAlpha=1;x.save();x.translate(a,b);x.scale(r,r);x.lineWidth=.35;x.fill(skStar);x.stroke(skStar);
    if(r>11&&!dim){x.fillStyle='#2b5649';for(const e of [-.27,.27]){x.beginPath();x.arc(e,0,.085,0,7);x.fill()}x.fillStyle='#ff9db0';for(const e of [-.42,.42]){x.beginPath();x.ellipse(e,.17,.1,.07,0,0,7);x.fill()}x.strokeStyle='#2b5649';x.lineWidth=.07;x.beginPath();x.arc(0,.13,.1,.2,Math.PI-.2);x.stroke()}
    x.restore()}
  // Tên sao: chỗ chật thì chỉ hiện tên quan trọng hơn, phóng to sẽ thấy đủ
  const used=[],free=(a,b,w,h)=>{if(used.some(u=>a<u[0]+u[2]&&u[0]<a+w&&b<u[1]+u[3]&&u[1]<b+h))return false;used.push([a,b,w,h]);return true};x.textAlign='center';x.textBaseline='top';x.globalAlpha=1;
  const text=(t,a,b,z,col,al,bold=800,up)=>{x.font=`${bold} ${z}px Nunito,"Be Vietnam Pro",sans-serif`;const w=x.measureText(t).width;if(!free(a-w/2-3,b-1,w+6,z+4)){if(up==null||!free(a-w/2-3,up-z-4,w+6,z+4))return;b=up-z-3}x.globalAlpha=al;x.lineWidth=4;x.strokeStyle='#12403c';x.strokeText(t,a,b);x.fillStyle=col;x.fillText(t,a,b)};
  const rank=n=>(n===sel?1e6:near?.has(n)?1e5:0)+(n.k==='b'?1e3:n.k==='w'?0:100)+n.deg;
  for(const n of seen)if(n.k!=='w'){const r=skR(n);used.push([X(n)-r*.7,Y(n)-r*.7,r*1.4,r*1.4])}
  for(const n of seen.sort((a,b)=>rank(b)-rank(a))){const hot=near?.has(n);if(near&&!hot)continue;if(n.k==='w'&&!hot&&s<.6)continue;text(skCut(n.t),X(n),Y(n)+skR(n)*1.2+3,n===sel?17:n.k==='b'?16:n.k==='w'?13:14,'#eafff8',1,800,n.k==='w'?null:Y(n)-skR(n)*1.25)}
  if(!sel)for(const g of SK.groups)if(g.t&&g.l.length>1)text(skCut(g.t,30),(g.x-cam.x)*s+W/2,(g.y-g.r-cam.y)*s+H/2-8,15,'#a6f0d8',.85,900);
  x.globalAlpha=1;
}
const skSoon=()=>{SK.raf||=requestAnimationFrame(skDraw)};
/* ---- Di chuyển, phóng to ---- */
function skClamp(c){const b=SK.box;if(!b)return c;c.s=Math.min(3,Math.max(Math.min(SK.fit,1)*.7,c.s));c.x=Math.min(b.x1,Math.max(b.x0,c.x));c.y=Math.min(b.y1,Math.max(b.y0,c.y));return c}
function skGo(to){cancelAnimationFrame(SK.anim);const a={...SK.cam},b=skClamp({...a,...to}),t0=performance.now(),still=matchMedia('(prefers-reduced-motion:reduce),(update:slow)').matches;const f=t=>{const k=still?1:Math.min(1,(t-t0)/320),e=1-(1-k)**3;for(const p of ['x','y','s'])SK.cam[p]=a[p]+(b[p]-a[p])*e;skSoon();if(k<1)SK.anim=requestAnimationFrame(f)};f(still?t0+1e3:t0)}
function skFit(now){
  const c=$('#sky'),W=c.clientWidth,H=c.clientHeight,b=SK.box;if(!b||!W)return;const top=$('#skhead').offsetHeight,s=SK.fit=Math.min(1.25,(W-24)/(b.x1-b.x0),Math.max(80,H-top-30)/(b.y1-b.y0)),to={s,x:(b.x0+b.x1)/2,y:(b.y0+b.y1)/2-(top-10)/2/s};if(now){cancelAnimationFrame(SK.anim);Object.assign(SK.cam,to);skSoon()}else skGo(to);
}
function skZoom(k,px,py){cancelAnimationFrame(SK.anim);const c=$('#sky'),dx=(px??c.clientWidth/2)-c.clientWidth/2,dy=(py??c.clientHeight/2)-c.clientHeight/2,o=SK.cam.s,n=skClamp({...SK.cam,s:o*k}).s;SK.cam.x+=dx/o-dx/n;SK.cam.y+=dy/o-dy/n;SK.cam.s=n;skClamp(SK.cam);skSoon()}
function skPick(n){ // chọn sao: đưa vào giữa phần trời không bị tấm thông tin che
  SK.sel=n;skPanel();if(!n)return skSoon();const c=$('#sky'),p=$('#skinfo'),s=Math.max(SK.cam.s,.85),low=innerWidth<=760;skGo({s,x:n.x-(low?0:Math.min(p.offsetWidth,c.clientWidth/2)/2/s),y:n.y+(low?p.offsetHeight/2-$('#skhead').offsetHeight/2:0)/s});
}
function skHit(px,py){const c=$('#sky'),s=SK.cam.s;let b=null,bd=1/0;for(const n of SK.nodes){const d=Math.hypot((n.x-SK.cam.x)*s+c.clientWidth/2-px,(n.y-SK.cam.y)*s+c.clientHeight/2-py)-skR(n)*1.1;if(d<14&&d<bd){bd=d;b=n}}return b}
/* ---- Mở, tấm thông tin, tìm ---- */
function skOpen(n){
  if(n.k==='n'){show('note');return openNote(n.id)}
  if(n.k==='b'){show('note');if(RD.open?.id!==n.id)openDoc(n.id,false,true);return}
  if(n.gm){Object.assign(GM,{v:'les',id:n.gm.id});KN.sec='en';KN.tab='gram';show('voc');return knTop()}
  if(n.kn){KN.sec='other';KN.q='';KN.g=null;KN.ed=null;KN.open.add(n.id);show('voc');return [...document.querySelectorAll('#knlist [data-kid]')].find(e=>e.dataset.kid===n.id)?.scrollIntoView({block:'center'})}
  KN.sec='en';KN.tab='voc';Object.assign(VO,{v:'word',id:n.id,draft:null,pk:null,err:'',busy:'',open:new Set});VO.run++;show('voc');$('#vocpage').scrollTop=0;
}
const skDot=k=>`<i class="skd" style="--c:${SKK[k][1]}" aria-hidden="true"></i>`;
function skPanel(){
  const e=$('#skinfo'),n=SK.sel;e.hidden=!n;if(!n)return;const l=skLinks(n),sub=n.k==='n'?`Ghi chú${D.books.get(n.n.book)?.n?`, sổ ${D.books.get(n.n.book).n}`:''}`:n.k==='b'?n.d.type==='clip'?'Clip':'Sách':n.gm?`Ngữ pháp${n.gm.vn?', '+n.gm.vn:''}`:n.kn?n.kn.g||'Cái khác':vMean(n.rec.vo)||'Từ vựng';
  const ink=n.k==='n'&&n.n.pages.some(p=>drawnOn(p).length&&!handOf(p));
  e.innerHTML=`<header><div><h2${n.k==='w'?' lang="en"':''}>${esc(n.t)}</h2><small>${esc(sub)}</small></div><button class="ib" data-sk="x" aria-label="Đóng">×</button></header><button class="btn pri" data-sk="open">Mở</button>${l.length?`<h3>${l.length} sao nối với sao này</h3><ul>${l.slice(0,60).map(([m,v])=>`<li><button data-sg="${esc(m.key)}">${skDot(m.k)}<span><b>${esc(m.t)}</b><small>${esc(v.why)}</small></span></button></li>`).join('')}</ul>${l.length>60?`<p>Còn ${l.length-60} sao nữa, xem trên bầu trời.</p>`:''}`:'<p>Sao này chưa nối với sao nào.</p>'}${ink?'<p>Ghi chú này có chữ viết tay chưa đọc. Mở ra rồi bấm "Đọc chữ" để app tìm thêm chỗ liên quan.</p>':''}`;e.scrollTop=0;
}
function skFind(){
  const q=foldS($('#skq').value.trim()),e=$('#skres');e.hidden=!q;if(!q)return;const l=SK.all.filter(n=>foldS(n.t+(n.k==='w'?' '+vMean(n.rec.vo):'')).includes(q)).sort((a,b)=>foldS(b.t).startsWith(q)-foldS(a.t).startsWith(q)||b.to.size-a.to.size).slice(0,8);
  e.innerHTML=l.map(n=>`<button type="button" data-sg="${esc(n.key)}">${skDot(n.k)}<span>${esc(n.t)}</span></button>`).join('')||'<p>Không có sao nào khớp.</p>';
}
const skChips=()=>{
  $('#skv').innerHTML=Object.entries(SKV).map(([k,[t]])=>`<button type="button" data-kv="${k}" aria-pressed="${SK.view===k}">${t}</button>`).join('');
  $('#skg').innerHTML=`<option value="">${SKV[SK.view][2]}</option>${SK.glist.map(g=>`<option value="${esc(g.k)}"${g.k===SK.grp?' selected':''}>${esc(skCut(g.t,40))} (${g.n})</option>`).join('')}`;$('#skg').hidden=SK.glist.length<2;
};
const skSet=(view,grp='')=>{SK.view=view;SK.grp=grp;SK.sel=null;try{localStorage.setItem('saoxem',JSON.stringify([view,grp]))}catch{}skAll(true)};
function skAll(refit){skLay();skChips();if(SK.sel&&!skOn(SK.sel))SK.sel=null;skPanel();$('#skempty').hidden=SK.nodes.length>0;$('#skempty p').textContent=SK.view==='k'?'Chưa có sao kiến thức nào. Từ trong sổ từ, bài ngữ pháp đã học và mục trong Cái khác sẽ hiện ở đây.':'Bầu trời còn trống. Mỗi ghi chú và cuốn sách bạn lưu sẽ thành một ngôi sao ở đây.';
  $('#sky').setAttribute('aria-label',`Bầu trời có ${SK.nodes.length} ngôi sao. Dùng ô tìm để chọn một sao.`);if(refit)skFit(true);else{skClamp(SK.cam);skSoon()}}
function renderSky(){ // chỉ tính lại khi dữ liệu đổi, nên quay lại vẫn đúng chỗ đang xem
  if($('#skypage').hidden)return;kbSync();KB.busy?.then(skyChanged);let sig=KB.gram.length+';';for(const s of ['notes','docs','books','days','ink']){let u=0,c=0;for(const x of D[s].values())if(s!=='days'||x.vo||x.kn||x.gr){c++;u=Math.max(u,x.u||0)}sig+=c+'.'+u+';'}
  if(sig===SK.sig)return skSoon();const first=!SK.sig;SK.sig=sig;skBuild();skAll(first||!SK.sel);
}
let skT=0;const skyChanged=()=>{if(!$('#skypage').hidden){clearTimeout(skT);skT=setTimeout(renderSky,600)}};
function initSky(){
  try{const [v,g]=JSON.parse(localStorage.getItem('saoxem')||'[]');if(Object.hasOwn(SKV,v)){SK.view=v;SK.grp=String(g||'')}}catch{}
  $('#skypage').innerHTML=`<svg id="skmoon" viewBox="0 0 120 120" aria-hidden="true"><path d="M70 8a52 52 0 1 0 38 78A44 44 0 0 1 70 8z" fill="#fff0a3"/><svg x="38" y="38" width="50" height="50"><use href="#i-bunny"/></svg></svg><canvas id="sky" role="img"></canvas>
  <header id="skhead"><h1>Bầu trời</h1><div id="skf"><label class="find">${icn('search')}<input id="skq" type="search" placeholder="Tìm một ngôi sao" aria-label="Tìm một ngôi sao" autocomplete="off"></label><div id="skres" hidden></div></div><div id="skk"><div class="seg" id="skv" role="group" aria-label="Xem theo"></div><select id="skg" class="pill" aria-label="Chọn sổ, sách hoặc chủ đề"></select></div></header>
  <div id="skempty" hidden><svg class="bun" aria-hidden="true"><use href="#i-bunny"/></svg><p></p></div><section id="skinfo" aria-live="polite" aria-label="Sao đang chọn" hidden></section>
  <div id="skz"><button class="ib" data-z="in" aria-label="Phóng to">${icn('plus')}</button><button class="ib" data-z="out" aria-label="Thu nhỏ">${icn('minus')}</button><button class="ib" data-z="fit" title="Xem cả bầu trời" aria-label="Xem cả bầu trời">${icn('crop')}</button></div>`;
  const c=$('#sky'),P=SK.pt;let moved=0,at=null;
  new ResizeObserver(()=>{if($('#skypage').hidden||!SK.sig)return;const w=c.clientWidth;if(SK.w&&Math.abs(SK.w-w)>60&&!SK.sel)skAll(true);SK.w=w;skSoon()}).observe(c);
  c.onpointerdown=e=>{if(e.button)return;c.setPointerCapture(e.pointerId);cancelAnimationFrame(SK.anim);if(!P.size){moved=0;at=e.timeStamp}P.set(e.pointerId,[e.offsetX,e.offsetY]);if(P.size>1)moved=99;$('#skres').hidden=true};
  c.onpointermove=e=>{const o=P.get(e.pointerId);if(!o){if(e.pointerType==='mouse')c.style.cursor=skHit(e.offsetX,e.offsetY)?'pointer':'';return}const p=[e.offsetX,e.offsetY],b=[...P].find(([i])=>i!==e.pointerId)?.[1];moved+=Math.hypot(p[0]-o[0],p[1]-o[1]);
    if(b){const d0=Math.hypot(o[0]-b[0],o[1]-b[1]),d1=Math.hypot(p[0]-b[0],p[1]-b[1]);SK.cam.x-=(p[0]-o[0])/2/SK.cam.s;SK.cam.y-=(p[1]-o[1])/2/SK.cam.s;if(d0>10)skZoom(d1/d0,(p[0]+b[0])/2,(p[1]+b[1])/2)}
    else if(moved>7){SK.cam.x-=(p[0]-o[0])/SK.cam.s;SK.cam.y-=(p[1]-o[1])/SK.cam.s;skClamp(SK.cam);skSoon()}
    P.set(e.pointerId,p)};
  const up=e=>{if(!P.delete(e.pointerId)||P.size||e.type!=='pointerup'||moved>7)return;const n=skHit(e.offsetX,e.offsetY);if(n&&n===SK.sel)return skOpen(n);if(n||SK.sel)skPick(n)};c.onpointerup=up;c.onpointercancel=up;
  c.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(SK.anim);const u=e.deltaMode?18:1;if(e.ctrlKey||e.metaKey)return skZoom(Math.exp(-e.deltaY*u*.01),e.offsetX,e.offsetY);SK.cam.x+=e.deltaX*u/SK.cam.s;SK.cam.y+=e.deltaY*u/SK.cam.s;skClamp(SK.cam);skSoon()},{passive:false});
  $('#skz').onclick=e=>{const z=e.target.closest('[data-z]')?.dataset.z;if(z==='fit'){SK.sel=null;skPanel();skFit()}else if(z)skZoom(z==='in'?1.4:1/1.4)};
  $('#skv').onclick=e=>{const k=e.target.closest('[data-kv]')?.dataset.kv;if(k&&k!==SK.view){skSet(k);$(`#skv [data-kv=${k}]`).focus()}};$('#skg').onchange=e=>skSet(SK.view,e.target.value);
  const go=k=>{const n=SK.by.get(k);if(!n)return;if(!skOn(n)){const v=SK.view;skSet(v);if(!skOn(n))skSet('nb'.includes(n.k)?'n':'k')}skPick(n)}; // sao đang ẩn thì đổi sang phần có sao đó
  $('#skinfo').onclick=e=>{const g=e.target.closest('[data-sg]'),a=e.target.closest('[data-sk]')?.dataset.sk;if(g)return go(g.dataset.sg);if(a==='x')skPick(null);else if(a==='open'&&SK.sel)skOpen(SK.sel)};
  $('#skq').oninput=$('#skq').onfocus=skFind;$('#skres').onclick=e=>{const g=e.target.closest('[data-sg]');if(!g)return;$('#skres').hidden=true;$('#skq').value='';go(g.dataset.sg)};
  $('#skq').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#skres button')?.click()}};
  addEventListener('keydown',e=>{if(e.key!=='Escape'||$('#skypage').hidden)return;if(!$('#skres').hidden)$('#skres').hidden=true;else if(SK.sel)skPick(null)});
}
