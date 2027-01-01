/* ---- Bốn kiểu ghi chú bằng hình: sơ đồ các bước, bốn ô, xương cá, vòng tròn giao nhau ----
   Dùng chung mặt giấy, cách sửa, hoàn tác và cách lưu với mindmap (mind.js): một trang có tpl là tên kiểu, chữ ở p.f['m.'+id], cây ở p.mm.
   Riêng sơ đồ các bước: q:1 là câu hỏi rẽ nhánh, l là chữ trên mũi tên đi vào bước, e:1 là ý nhỏ nằm ngay dưới bước, to:[[id, chữ]] là mũi tên nối thêm tới bước khác.
   Bốn ô và vòng tròn có các vùng cố định (fix) luôn nằm ngay dưới ý giữa; vùng thiếu sau khi gộp máy thì tự thêm lại. */
const DK={
  flow:{n:'Sơ đồ các bước',r:'Bắt đầu từ đâu?',y:'Viết bước này',kid:'Bước tiếp',tip:'Chạm một bước để viết tiếp hoặc rẽ nhánh'},
  quad:{n:'Bốn ô so sánh',r:'Đặt tên bảng',y:'Ý mới',kid:'Thêm ý',fix:['q1','q2','q3','q4'],c:[1,0,2,3],h:['Ô 1','Ô 2','Ô 3','Ô 4'],tip:'Bấm Thêm ý trong ô, hoặc kéo ý qua ô khác'},
  fish:{n:'Xương cá',r:'Vấn đề là gì?',y:'Nguyên nhân',kid:'Thêm nhóm',tip:'Chạm một nhóm để thêm nguyên nhân'},
  venn:{n:'Vòng tròn giao nhau',r:'So sánh gì?',y:'Ý mới',kid:'Thêm ý',fix:['a','ab','b'],c:[3,0,1],h:['Thứ nhất','Giống nhau','Thứ hai'],tip:'Bấm dấu cộng để thêm ý, phần giữa là chỗ giống nhau'}};
const QSET=[['Gấp và quan trọng','Biết việc nào làm trước',['Gấp và quan trọng: làm ngay','Quan trọng, không gấp: xếp lịch','Gấp, không quan trọng: nhờ người khác','Không gấp, không quan trọng: bỏ bớt'],[1,0,2,3]],
  ['Chọn giữa hai cách','Ưu và nhược điểm của từng cách',['Cách 1: ưu điểm','Cách 1: nhược điểm','Cách 2: ưu điểm','Cách 2: nhược điểm'],[0,1,0,1]],
  ['SWOT','Mạnh, yếu, cơ hội, rủi ro',['Điểm mạnh','Điểm yếu','Cơ hội','Rủi ro'],[0,1,3,2]],
  ['Tự đặt tên','Bốn ô trống để bạn ghi tên',['','','',''],[1,0,2,3]]];
const mindKd=()=>MI.p?.tpl||'mind',mindName=t=>DK[t]?.n||'Mindmap',mindIc=n=>DK[n?.pages[0]?.tpl]?n.pages[0].tpl:'mind',diaFx=(p,i)=>!!DK[p?.tpl]?.fix?.includes(i);
const okTo=l=>l==null||okL(l,x=>Array.isArray(x)&&typeof x[0]==='string'&&(x[1]==null||typeof x[1]==='string'));
function diaFix(p){const k=DK[p.tpl];if(!k?.fix)return;const has=new Set((p.mm||[]).map(x=>x.i)),no=k.fix.filter(i=>!has.has(i));if(no.length)p.mm=[...(p.mm||[]),...no.map(i=>({i,p:'r',c:k.c[k.fix.indexOf(i)]}))]}
function diaStart(p,v){ // nội dung có sẵn khi vừa tạo
  if(p.tpl==='quad'){const q=QSET[v]||QSET[3];if(v<3)p.f['m.r']=q[0];p.mm=DK.quad.fix.map((i,k)=>({i,p:'r',c:q[3][k]}));q[2].forEach((t,k)=>{if(t)p.f['m.q'+(k+1)]=t})}
  else if(p.tpl==='fish')p.mm=['Con người','Cách làm','Công cụ','Môi trường'].map((t,c)=>{const i=uid();p.f['m.'+i]=t;return {i,p:'r',c}});
  else if(p.tpl==='venn'){diaFix(p);p.f['m.ab']='Giống nhau'}
}
function diaQuad(go){const g=$('#qkdlg');g.onclick=e=>{const b=e.target.closest('[data-qk]');if(b){g.close();go('quad:'+b.dataset.qk)}};g.showModal()}
/* ---- Sơ đồ các bước ---- */
const diaNext=n=>n.kids.filter(c=>!c.x.e);
function diaLab(u){if(!u.x?.q)return null;const has=new Set([...diaNext(u).map(c=>c.x.l),...(u.x.to||[]).map(t=>t[1])]);return ['Có','Không'].find(l=>!has.has(l))||null}
const diaTail=(T,i)=>{let u=T.get(i)||T.get('r');while(diaNext(u).length===1&&!u.x?.q)u=diaNext(u)[0];return u.i}; // viết tiếp vào cuối chuỗi bước
const mindHome=i=>mindKd()==='flow'?diaTail(mindTree(MI.p),i):i;
const diaOut=(mm,x)=>mm.filter(y=>y!==x).map(y=>y.p===x.i?{...y,p:x.p,...(x.l&&!y.l?{l:x.l}:{})}:y); // rút một bước ra, bước sau nối lên bước trước
function diaAsk(){ // đổi bước thành câu hỏi rẽ nhánh, có sẵn hai nhánh Có và Không
  const id=MI.sel,n=MI.T.get(id);if(!n?.up)return;mindDo(()=>{const p=MI.p,on=!n.x.q;p.mm=p.mm.map(y=>{if(y.i!==id)return y;const z={...y,q:1};if(!on)delete z.q;return z});if(!on)return;
    const ks=diaNext(n);ks.slice(0,2).forEach((c,k)=>{p.mm=p.mm.map(y=>y.i===c.i&&!y.l?{...y,l:['Có','Không'][k]}:y)});for(let k=ks.length+(n.x.to||[]).length;k<2;k++)mindMake(id)});mindShow(id);
}
function diaJoin(to){ // nối tới bước có sẵn; nối lại lần nữa thì bỏ
  const id=MI.join;MI.join=null;const n=MI.T.get(id);if(!n?.up||to===id||MI.T.get(to)?.x?.e||n.kids.some(c=>c.i===to)){mindDraw();return toast(to===id?'Bạn chọn một bước khác nhé.':'Hai bước này đã có mũi tên rồi.')}
  const l=n.x.to||[],had=l.some(t=>t[0]===to);mindSet(id,{to:had?l.length>1?l.filter(t=>t[0]!==to):null:[...l,[to,diaLab(n)]]});mindShow(id);if(had)toast('Đã bỏ mũi tên');
}
let LB=null;
function diaLabel(key){ // chữ trên mũi tên. key: id bước, hoặc "từ>tới" với mũi tên nối thêm
  mindDone();const [a,b]=key.split('>'),n=MI.T.get(a);if(!n?.up)return;const t=b&&(n.x.to||[]).find(t=>t[0]===b);if(b&&!t)return;LB={p:MI.p,a,b};$('#lbin').value=(b?t[1]:n.x.l)||'';$('#lbcut').hidden=!b;$('#lbdlg').showModal();
}
function diaLabelSet(v,cut){const {p,a,b}=LB||{};$('#lbdlg').close();const n=MI.p===p&&MI.T.get(a);if(!n?.up)return;v=v.trim().slice(0,80)||null;if(!b)return mindSet(a,{l:v});const l=n.x.to.map(t=>t[0]===b?[b,v]:t).filter(t=>!cut||t[0]!==b);mindSet(a,{to:l.length?l:null})}
/* ---- Xếp chỗ ---- */
const diaW=n=>{const k=mindKd(),o=MI.one;if(!n.up)return o?270:320;if(k==='flow')return n.x.e?o?180:226:o?200:250;if(k==='quad')return o?182:326;if(k==='fish')return o?146:n.d>1?200:210;let u=n;while(u.d>1)u=u.up;return n.d<2?190:o?200:u.i==='ab'?188:236};
const diaBtn=(i,x,y,w,c)=>`<button class="madd${w?'':' rd'}" data-add="${esc(i)}" tabindex="-1" aria-label="Thêm ý vào ${esc(mindTxt(MI.p,i)||'đây')}" style="--ml:${MCOL[c][1]};${w?`width:${r1(w)}px;`:''}transform:translate(${r1(x)}px,${r1(y)}px)">${w?'+ Thêm ý':'+'}</button>`;
const diaDet=n=>n.kids.filter(c=>c.x.e).flatMap(c=>[c,...diaFlat(c)]);
const diaFlat=n=>n.kids.flatMap(c=>[c,...diaFlat(c)]);
const DIA={
  flow(T,box,pos,o){
    const GX=MI.one?22:34,GY=62,W=new Map,end=new Map,lw=n=>n.x?.l?Math.min(150,n.x.l.length*8.5+34):0,size=n=>{const k=diaNext(n),k0=diaDet(n).map(c=>box.get(c.i)[0]),w=Math.max(box.get(n.i)[0],...k0,lw(n),k.reduce((s,c)=>s+size(c),0)+GX*Math.max(0,k.length-1));W.set(n.i,w);return w};
    const lay=(n,cx,y)=>{const [w,h]=box.get(n.i);pos.set(n.i,{x:cx-w/2,y,w,h});let b=y+h;for(const c of diaDet(n)){const [cw,ch]=box.get(c.i);pos.set(c.i,{x:cx-cw/2,y:b+6,w:cw,h:ch});b+=ch+6}end.set(n.i,b);const ks=diaNext(n);let x=cx-(ks.reduce((s,c)=>s+W.get(c.i),0)+GX*Math.max(0,ks.length-1))/2;for(const c of ks){const q=W.get(c.i);lay(c,x+q/2,b+GY);x+=q+GX}};
    const r=T.get('r');size(r);lay(r,0,-box.get('r')[1]/2);
    const lab=(key,t,x,y,c,on)=>{if(t||on)o.z+=`<button class="mlb${t?'':' no'}" data-lb="${esc(key)}" tabindex="-1" style="--mf:${MCOL[c][0]};--ml:${MCOL[c][1]};transform:translate(${r1(x)}px,${r1(y)}px) translate(-50%,-50%)" aria-label="${t?`Chữ trên mũi tên: ${esc(t)}`:'Ghi chữ trên mũi tên'}">${esc(t||'+ chữ')}</button>`};
    const all=[...pos.values()];let lane=0;
    for(const n of MI.seenL){if(n.x?.e||!end.has(n.i))continue;const q=pos.get(n.i),col=MCOL[n.c??0][1];
      if(n.x?.q){const m=Math.min(22,q.h/2),x=q.x,y=q.y,X=x+q.w,Y=y+q.h;o.d+=`<path class="rg hx${n.i===MI.sel?' on':''}" d="M${r1(x+m)} ${r1(y)}H${r1(X-m)}L${r1(X)} ${r1(y+q.h/2)}L${r1(X-m)} ${r1(Y)}H${r1(x+m)}L${r1(x)} ${r1(y+q.h/2)}Z" fill="${MCOL[n.c][0]}" stroke="${col}"/>`}
      if(n.up){const a=pos.get(n.up.i),x1=a.x+a.w/2,y1=end.get(n.up.i),x2=q.x+q.w/2,y2=q.y-3,dx=x2-x1,s=Math.sign(dx),R=Math.min(14,Math.abs(dx)/2),m=y1+18;
        o.d+=`<path stroke="${col}" stroke-width="2.600" d="M${r1(x1)} ${r1(y1)}${Math.abs(dx)<2?'':`V${r1(m-R)}Q${r1(x1)} ${r1(m)} ${r1(x1+s*R)} ${r1(m)}H${r1(x2-s*R)}Q${r1(x2)} ${r1(m)} ${r1(x2)} ${r1(m+R)}`}V${r1(y2)}m-6-7l6 7l6-7"/>`;lab(n.i,n.x.l,x2,y1+37,n.c,n.i===MI.sel)}
      for(const [to,l] of n.x?.to||[]){const b=pos.get(to);if(!b||to===n.i)continue;const y1=q.y+q.h/2,y2=b.y+b.h/2,top=Math.min(y1,y2),bot=Math.max(y1,y2),mid=all.filter(z=>z.y<bot+8&&z.y+z.h>top-8);
        const hit=s=>[[q,y1],[b,y2]].reduce((c,[e,y])=>c+all.filter(z=>z!==e&&z.y<y&&z.y+z.h>y&&(s>0?z.x>e.x:z.x<e.x)).length,0),s=hit(1)<=hit(-1)?1:-1,g=24+13*(lane++%4),X=s>0?Math.max(...mid.map(z=>z.x+z.w))+g:Math.min(...mid.map(z=>z.x))-g,xa=s>0?q.x+q.w:q.x,xb=(s>0?b.x+b.w:b.x)+s*3,v=Math.sign(y2-y1)||1,R=Math.min(14,Math.abs(y2-y1)/2);
        o.d+=`<path stroke="${col}" stroke-width="2.600" stroke-dasharray="7 7" d="M${r1(xa)} ${r1(y1)}H${r1(X-s*R)}Q${r1(X)} ${r1(y1)} ${r1(X)} ${r1(y1+v*R)}V${r1(y2-v*R)}Q${r1(X)} ${r1(y2)} ${r1(X-s*R)} ${r1(y2)}H${r1(xb)}"/><path stroke="${col}" stroke-width="2.600" d="M${r1(xb+s*7)} ${r1(y2-6)}l${-s*7} 6l${s*7} 6"/>`;o.see(X-20,top,40,bot-top);lab(n.i+'>'+to,l,X,(y1+y2)/2,n.c??0,n.i===MI.sel)}
    }
  },
  quad(T,box,pos,o){
    const W=MI.one?206:350,P=12,G=MI.one?8:14,[rw,rh]=box.get('r');pos.set('r',{x:-rw/2,y:-rh/2,w:rw,h:rh});let y=rh/2+20;const F=DK.quad.fix.map(i=>T.get(i)),tall=n=>P+box.get(n.i)[1]+diaFlat(n).reduce((s,c)=>s+box.get(c.i)[1]+8,0)+8+44+P;
    for(const row of [0,2]){const H=Math.max(MI.one?170:200,tall(F[row]),tall(F[row+1]));for(const k of [0,1]){const n=F[row+k],x=k?G/2:-W-G/2,[a,b]=MCOL[n.c];let t=y+P;const put=c=>{const [w,h]=box.get(c.i);pos.set(c.i,{x:x+P+(c.d>2?W-2*P-w:0),y:t,w,h});t+=h+8};
      o.d+=`<rect class="rg bx" x="${x}" y="${r1(y)}" width="${W}" height="${r1(H)}" fill="${b}" fill-opacity=".14" stroke="${b}" stroke-opacity=".55"/>`;put(n);diaFlat(n).forEach(put);o.z+=diaBtn(n.i,x+P,t,W-2*P,n.c);o.see(x,y,W,H);o.reg.push({i:n.i,x,y,w:W,h:H})}y+=H+G}
    MI.regAt=(x,y)=>o.reg.find(g=>x>=g.x&&x<=g.x+g.w&&y>=g.y&&y<=g.y+g.h)?.i;
  },
  venn(T,box,pos,o){
    const [rw,rh]=box.get('r');pos.set('r',{x:-rw/2,y:-rh/2,w:rw,h:rh});const F=DK.venn.fix.map(i=>T.get(i)),hd=F.map(n=>box.get(n.i)),tall=F.map(n=>diaFlat(n).reduce((s,c)=>s+box.get(c.i)[1]+8,0)+44),one=MI.one;let rx,ry,dx=0,dy=0,at,cap,top=rh/2+30;
    // Khung rộng: hai vòng nằm cạnh nhau. Khung hẹp: chồng lên nhau, phần giống ở giữa. Vòng cao thêm theo số ý.
    if(one){rx=215;ry=Math.max(200,tall[1]/.7,(tall[0]+hd[1][1]/2+8)/.85,(tall[2]+8)/.85);dy=ry/2;at=[[0,(-1.359*ry-.5*ry-hd[1][1]/2-4)/2],[0,4],[0,.93*ry]];cap=[[0,-1.5*ry],[0,-.5*ry],[0,1.5*ry]]}
    else{rx=360;ry=Math.max(270,Math.max(...tall)/1.2);dx=180;at=[[-324,0],[0,0],[324,0]];cap=[[-dx-.3*rx,-.954*ry],[0,-.866*ry],[dx+.3*rx,-.954*ry]]}
    const cy=top+hd[0][1]/2+(one?1.5*ry:ry);[[F[0],-1],[F[2],1]].forEach(([n,s])=>{const b=MCOL[n.c][1];o.d+=`<ellipse class="rg" cx="${s*dx}" cy="${r1(cy+s*dy)}" rx="${rx}" ry="${r1(ry)}" fill="${b}" fill-opacity=".17" stroke="${b}" stroke-opacity=".7"/>`});o.see(-dx-rx,cy-dy-ry,2*(dx+rx),2*(dy+ry)+(one?hd[2][1]/2:0));
    F.forEach((n,k)=>{const [w,h]=hd[k],[x,y]=cap[k];pos.set(n.i,{x:x-w/2,y:cy+y-h/2,w,h});let t=cy+at[k][1]-tall[k]/2;for(const c of diaFlat(n)){const [cw,ch]=box.get(c.i);pos.set(c.i,{x:at[k][0]-cw/2,y:t,w:cw,h:ch});t+=ch+8}o.z+=diaBtn(n.i,at[k][0]-22,t,0,n.c)});
    const inn=(x,y,s)=>((x-s*dx)/rx)**2+((y-cy-s*dy)/ry)**2<1;MI.regAt=(x,y)=>{const a=inn(x,y,-1),b=inn(x,y,1);return a&&b?'ab':a?'a':b?'b':undefined};
  },
  fish(T,box,pos,o){
    const r=T.get('r'),[rw,rh]=box.get('r');pos.set('r',{x:-rw/2,y:-rh/2,w:rw,h:rh});const K=r.kids,sp='var(--mute)',cols=[];for(let i=0;i<K.length;i+=2)cols.push([K[i],K[i+1]]);
    const B=n=>box.get(n.i),plus=(n,x,y)=>{if(!n.kids.length||MI.sel===n.i)o.z+=diaBtn(n.i,x,y,0,n.c)},sub=(c,s,x,y)=>{ // nét nối ý sâu hơn lên ý chứa nó
      const u=pos.get(c.up.i);o.d+=`<path stroke="${MCOL[c.c][1]}" stroke-width="2" d="M${r1(x)} ${r1(y)}h${s*11}V${r1(u.y+u.h-7)}"/>`};
    if(MI.one){let y=rh/2+34;const side=(n,s)=>{if(!n)return 0;const [w,h]=B(n),b=MCOL[n.c][1];pos.set(n.i,{x:s>0?26:-26-w,y,w,h});o.d+=`<path stroke="${b}" stroke-width="4" d="M${s*26} ${r1(y+h/2)}L0 ${r1(y+h/2-20)}"/>`;let t=y+h+8,end=0;for(const c of diaFlat(n)){const [cw,ch]=B(c),x=44+Math.min(3,c.d-2)*12;pos.set(c.i,{x:s>0?x:-x-cw,y:t,w:cw,h:ch});if(c.d===2){end=t+ch/2;o.d+=`<path stroke="${b}" stroke-width="2.400" d="M${s*34} ${r1(end)}H${s*x}"/>`}else sub(c,-s,s*x,t+ch/2);t+=ch+8}
        if(end)o.d+=`<path stroke="${b}" stroke-width="2.400" d="M${s*34} ${r1(y+h)}V${r1(end)}"/>`;plus(n,s>0?26+w+3:-26-w-47,y+h/2-22);return t-y};
      for(const [a,b] of cols)y+=Math.max(side(a,-1),side(b,1))+22;o.d=`<path stroke="${sp}" stroke-width="6" d="M0 0V${r1(y)}"/><path class="rg" fill="var(--acc)" stroke="var(--bo)" stroke-linejoin="round" d="M0 ${r1(y-6)}L-34 ${r1(y+38)}Q0 ${r1(y+22)} 34 ${r1(y+38)}Z"/>`+o.d;return o.see(-34,y,68,38)}
    const S=.42,CH=n=>diaFlat(n).reduce((s,c)=>s+B(c)[1]+8,0)+22,wide=n=>n?Math.max(60,...diaFlat(n).map(c=>B(c)[0]+16+(c.d-2)*24)):0,H=[0,1].map(k=>Math.max(120,...cols.map(c=>c[k]?CH(c[k]):0)));let x=-rw/2-46;const xs=[];
    for(let i=cols.length-1;i>=0;i--){xs[i]=x;const c=cols[i],p=cols[i-1];x-=Math.max(...[0,1].map(k=>Math.max(wide(c[k])+26,c[k]&&p?.[k]?(B(c[k])[0]+B(p[k])[0])/2+46:0)))}
    cols.forEach((c,i)=>[0,1].forEach(k=>{const n=c[k];if(!n)return;const s=k?1:-1,h=H[k],[w,q]=B(n),b=MCOL[n.c][1],bx=y=>xs[i]-S*Math.abs(y);o.d+=`<path stroke="${b}" stroke-width="4" d="M${r1(xs[i])} 0L${r1(bx(h))} ${s*h}"/>`;pos.set(n.i,{x:bx(h)-w/2,y:s>0?h:-h-q,w,h:q});plus(n,bx(h)+w/2+2,(s>0?h+q/2:-h-q/2)-22);
      let t=s>0?16:-CH(n)+8;for(const d of diaFlat(n)){const [cw,ch]=B(d),m=t+ch/2,X=bx(m)-16-(d.d-2)*24;pos.set(d.i,{x:X-cw,y:t,w:cw,h:ch});if(d.d===2)o.d+=`<path stroke="${b}" stroke-width="2.400" d="M${r1(X)} ${r1(m)}H${r1(bx(m))}"/>`;else sub(d,1,X,m);t+=ch+8}}));
    const e=Math.min(x,-rw/2-90)-26;o.d=`<path stroke="${sp}" stroke-width="6" d="M${r1(e)} 0H0"/><path class="rg" fill="var(--acc)" stroke="var(--bo)" stroke-linejoin="round" d="M${r1(e+6)} 0L${r1(e-44)}-38Q${r1(e-26)} 0 ${r1(e-44)} 38Z"/>`+o.d;o.see(e-44,-38,50,76);
  }};
function diaPlace(l,box){
  const pos=MI.pos=new Map,o={d:'',z:'',reg:[],x:null,see(x,y,w,h){const e=this.x;this.x=e?[Math.min(e[0],x),Math.min(e[1],y),Math.max(e[2],x+w),Math.max(e[3],y+h)]:[x,y,x+w,y+h]}};MI.regAt=null;MI.seenL=l;DIA[mindKd()](MI.T,box,pos,o);
  for(const n of l){const q=pos.get(n.i);if(q)MI.els.get(n.i).style.transform=`translate(${r1(q.x)}px,${r1(q.y)}px)`}$('#medges').innerHTML=o.d;$('#mfolds').innerHTML=o.z;MI.ext=o.x;
}
function diaBar(n){ // các nút dưới cùng cho từng kiểu
  const k=mindKd(),b=(a,i,t,c='',x='')=>`<button class="mb ${c}" data-m="${a}" title="${t}" aria-label="${t}" ${x}>${icn(i)}<span>${t}</span></button>`,fx=n&&diaFx(MI.p,n.i),ed=b('edit','text',fx?'Đổi tên':'Sửa chữ');
  if(MI.join)return `<p class="jn">Chạm vào bước cần nối tới</p>${b('nojoin','x','Thôi','pri')}`;if(!n)return (DK[k].fix?'':b('kid','plus',DK[k].kid,'pri'))+`<p>${DK[k].tip}</p>`;
  const col=n.up?`<button class="mb" data-m="col" title="Màu" aria-label="Màu" aria-expanded="${MI.pal}"><i class="mdot" style="--mf:${MCOL[n.c][0]};--ml:${MCOL[n.c][1]}"></i><span>Màu</span></button>`:'',pen=b('pen','pen','Viết tay'),img=b('img','img','Ảnh'),del=b('del','trash','Xoá');
  if(k==='flow'&&n.x?.e)return b('next','plus','Ý nhỏ','pri')+ed+pen+col+del;
  if(k==='flow')return b('kid','plus',n.x?.q?'Thêm nhánh':'Bước tiếp','pri')+(n.up?b('ask','ask','Rẽ nhánh','',`aria-pressed="${!!n.x.q}"`)+b('join','turn','Nối tới')+b('det','list','Ý nhỏ'):'')+ed+(n.up?pen+col+del:'');
  if(k==='fish')return b('kid','plus',!n.up?'Thêm nhóm':n.d===1?'Nguyên nhân':'Vì sao nữa?','pri')+(n.up?b('next','list','Ý ngang hàng'):'')+ed+(n.up?pen+img+col+del:'');
  return !n.up?ed:fx?b('kid','plus','Thêm ý','pri')+ed+col:b('next','plus','Thêm ý','pri')+ed+pen+img+col+del;
}
function diaArrow(k){ // phím mũi tên: sang ý gần nhất về phía đó
  const a=MI.pos.get(MI.sel),v=k==='ArrowUp'||k==='ArrowDown',s=k==='ArrowRight'||k==='ArrowDown'?1:-1,c=q=>[q.x+q.w/2,q.y+q.h/2];if(!a)return mindPick('r');const [x,y]=c(a);let best=null,m=1e9;
  for(const [i,q] of MI.pos){if(i===MI.sel)continue;const [u,w]=c(q),d=(v?w-y:u-x)*s,e=Math.abs(v?u-x:w-y);if(d<6||e>d*3)continue;const t=d+e*2;if(t<m){m=t;best=i}}if(best)mindPick(best);
}
function diaDropAt(x,y,no){
  const k=mindKd();for(const [i,q] of MI.pos){if(no.has(i)||x<q.x-8||x>q.x+q.w+8||y<q.y-8||y>q.y+q.h+8)continue;if(i==='r')return DK[k].fix?null:{i,w:'in'};if(diaFx(MI.p,i))return {i,w:'in'};
    const f=k==='flow'&&!MI.T.get(i).x.e?(x-q.x)/q.w:(y-q.y)/q.h;return DK[k].fix?{i,w:f<.5?'up':'dn'}:{i,w:f<.28?'up':f>.72?'dn':'in'}}
  const g=MI.regAt?.(x,y);return g?{i:g,w:'in'}:null;
}
/* ---- Đổi kiểu một chạm: cùng nội dung, xếp lại theo kiểu khác. Làm trên máy, không dùng AI ----
   Nhánh lớn của mindmap thành một bước, một ô, một xương hay một vòng. p.sv nhớ cách xếp trước đó: đổi về mà chưa thêm bớt gì thì y như cũ. */
const diaShape=l=>JSON.stringify((l||[]).map(x=>[x.i,x.p,x.s,x.c,x.l,x.q,x.e,x.to]));
function diaTree(p){ // về dạng chung: anh em là các ý kế nhau, con là ý nhỏ của ý đó
  const flow=p.tpl==='flow',nd=(c,kids)=>({x:c.x,i:c.i,t:mindTxt(p,c.i),kids}),all=n=>n.kids.map(c=>nd(c,all(c)));if(!flow)return all(mindTree(p).get('r')).filter(n=>!diaFx(p,n.i)||n.kids.length||n.t&&n.i!=='ab');
  const seq=c=>{const s=diaNext(c),det=c.kids.filter(k=>k.x.e).map(k=>nd(k,all(k)));return c.x.q||s.length>1?[nd(c,[...det,...s.flatMap(seq)])]:[nd(c,det),...s.flatMap(seq)]};const r=mindTree(p).get('r');return r.kids.flatMap(seq);
}
function diaTurn(to){
  const p=MI.p,from=p.tpl;if(to===from)return;mindDone();const pre=mindKeep(),old=new Map((p.mm||[]).map(x=>[x.i,x])),sv=p.sv,mv={},f0={};let out=[],back=false,many=0;
  if(sv?.k===to&&sv.to===diaShape(p.mm)){back=true;const un=Object.fromEntries(Object.entries(sv.m).map(([a,b])=>[b,a]));for(const x of p.mm)mv[x.i]=un[x.i]||x.i;const now=new Map(p.mm.map(x=>[mv[x.i],x]));
    out=sv.mm.map(x=>{const y=now.get(x.i),z={...x};if(y?.k)z.k=y.k;if(y?.g)z.g=y.g;return z});delete p.sv}
  else{
    const L=diaTree(p),K=DK[to],free=n=>diaFx(p,n.i)?mv[n.i]=uid():n.i,row=(n,up,o={})=>{const {z,s,e,...x}=n.x,y={...x,i:mv[n.i]||free(n),p:up,...o};for(const k in y)if(y[k]==null)delete y[k];out.push(y);return y.i},put=(l,up,o)=>l.forEach(n=>put(n.kids,row(n,up,o),o));
    if(to==='flow'){const run=(l,up)=>{for(const n of l){up=row(n,up);if(n.x.q){const a=n.kids.findIndex(c=>c.x.l),d=a<0?n.kids:n.kids.slice(0,a);put(d,up,{e:1});let g=[];const go=()=>{if(g.length)run(g,up);g=[]};if(a>=0)for(const c of n.kids.slice(a)){if(c.x.l)go();g.push(c)}go()}else put(n.kids,up,{e:1,q:null})}};run(L,'r')}
    else if(K?.fix){const leaf=!L.some(n=>n.kids.length),at={},rest=[];let l=[...L];
      if(to==='venn'){const k=l.findIndex(n=>foldS(n.t).trim()==='giong nhau');if(k>=0)[at.ab]=l.splice(k,1);if(leaf&&l.length>2)rest.push(...l);else{[at.a,at.b]=l;rest.push(...l.slice(2))}}
      else if(leaf&&l.length>4)rest.push(...l);else{l.slice(0,4).forEach((n,k)=>at[K.fix[k]]=n);rest.push(...l.slice(4))}
      const spare=to==='venn'?'ab':at.q4?'q4':'q1';many=rest.length;K.fix.forEach((i,k)=>{const n=at[i];if(!n)return out.push({i,p:'r',c:K.c[k]});mv[n.i]=i;row(n,'r',{c:n.x.c??K.c[k]});put(n.kids,i)});put(rest,spare);if(to==='venn'&&!at.ab)f0['m.ab']='Giống nhau'}
    else{L.forEach((n,k)=>{const i=row(n,'r',{c:n.x.c??k%7,...(to==='mind'?{s:k<Math.ceil(L.length/2)?1:-1}:{})});put(n.kids,i)})}
    out=out.map(x=>x.to?{...x,to:x.to.map(([i,l])=>[mv[i]||i,l])}:x);p.sv={k:from,mm:(p.mm||[]).map(({k,g,...x})=>x),m:mv,f:{}};
  }
  const f={};for(const k in p.f)if(k==='m.r'||!k.startsWith('m.'))f[k]=p.f[k];const ids=new Set(out.map(x=>x.i));
  for(const [i] of old){const t=p.f['m.'+i],n=mv[i]||i;if(t==null)continue;if(ids.has(n))f['m.'+n]=t;else if(!back)p.sv.f['m.'+i]=t}
  if(back)for(const k in sv.f)f[k]??=sv.f[k];else for(const k in f0)f[k]??=f0[k];
  if(p.ms)p.ms=p.ms.map(m=>({...m,a:mv[m.a]||m.a}));p.f=f;p.mm=out;p.tpl=to;if(!back)p.sv.to=diaShape(out);Object.assign(MI,{sel:null,pal:false,join:null});mindSaved(pre);mindDraw();mindFit(.62);sideSoon();
  toast(`Đã đổi sang ${mindName(to).toLowerCase()}`+(back||!many?'':to==='venn'?'. Vài ý nằm tạm ở phần giữa, bạn kéo sang bên cho đúng.':'. Vài ý nằm chung một ô, bạn kéo sang ô khác nếu cần.'),()=>{if(MI.p===p&&mindOn())mindUndo()});
}
function diaTurnAsk(){mindDone();const k=mindKd();$('#mtlist').innerHTML=['mind',...Object.keys(DK)].map(t=>`<button type="button" data-tk="${t}" ${t===k?'aria-current="true" disabled':''}>${icn(t)}<span><b>${mindName(t)}</b>${t===k?'<small>Đang dùng</small>':''}</span></button>`).join('');$('#mtdlg').showModal()}
function initDia(){
  $('#opensrc').insertAdjacentHTML('beforebegin',`<button class="pill" id="mturn" title="Đổi sang kiểu khác">${icn('turn')}<span>Đổi kiểu</span></button>`);$('#mturn').onclick=diaTurnAsk;
  document.body.insertAdjacentHTML('beforeend',`<dialog id="qkdlg" aria-labelledby="qkh"><h2 id="qkh">Chia bốn ô theo kiểu nào?</h2><div class="qks">${QSET.map((q,k)=>`<button type="button" data-qk="${k}"><span class="qkp">${q[3].map(c=>`<i style="background:${MCOL[c][0]};border-color:${MCOL[c][1]}"></i>`).join('')}</span><span><b>${q[0]}</b><small>${q[1]}</small></span></button>`).join('')}</div></dialog>
<dialog id="mtdlg" aria-labelledby="mth"><h2 id="mth">Đổi sang kiểu nào?</h2><p>Nội dung giữ nguyên, chỉ xếp lại. Không vừa ý thì bấm Hoàn tác.</p><div class="qks" id="mtlist"></div></dialog>
<dialog id="lbdlg" aria-labelledby="lbh"><h2 id="lbh">Chữ trên mũi tên</h2><form id="lbf"><input id="lbin" maxlength="80" autocomplete="off" aria-label="Chữ trên mũi tên"><div class="lbc">${['Có','Không','Đồng ý','Từ chối','Chưa chắc'].map(t=>`<button type="button" class="pill" data-lv="${t}">${t}</button>`).join('')}</div><div class="acts"><button type="button" class="btn" id="lbcut">Bỏ mũi tên này</button><button class="btn pri">Xong</button></div></form></dialog>`);
  $('#mtlist').onclick=e=>{const t=e.target.closest('[data-tk]')?.dataset.tk;if(t){$('#mtdlg').close();diaTurn(t)}};
  $('#lbf').onsubmit=e=>{e.preventDefault();diaLabelSet($('#lbin').value)};$('#lbcut').onclick=()=>diaLabelSet('',1);$('#lbdlg').addEventListener('click',e=>{const v=e.target.closest('[data-lv]')?.dataset.lv;if(v)diaLabelSet(v)});
}
