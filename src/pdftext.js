// Chuyển vị trí chữ trên trang PDF thành tiêu đề, đoạn văn, danh sách và mục lục. Khung: [trái, trên, phải, dưới] theo đơn vị của trang.
let pdfjsLib=null;
function linesOf(items,H0,figs,boldFont){const lines=[];let cur=null;
  for(const it of items){if(it.str===undefined)continue;const h=it.height||Math.abs(it.transform[3])||10,x=it.transform[4],y=H0-it.transform[5];
    if(figs.some(f=>x+it.width/2>f[0]&&x+it.width/2<f[2]&&y-h/2>f[1]&&y-h/2<f[3]))continue;
    if(it.str.trim()&&(!cur||Math.abs(y-cur.y)>Math.max(h,cur.h)*.55||x<cur.end-Math.max(h,cur.h)*3)){cur={y,x,h,t:"",end:x,n:0,bd:0};lines.push(cur)}
    if(!cur)continue;if(it.str.trim()){if(cur.t&&!/\s$/.test(cur.t)&&x-cur.end>h*.15)cur.t+=" ";cur.end=x+it.width;cur.h=Math.max(cur.h,h);cur.n+=it.str.length;if(boldFont&&boldFont(it.fontName))cur.bd+=it.str.length}cur.t+=it.str}
  for(const l of lines)l.t=l.t.replace(/\s+/g," ").trim();return lines.filter(l=>l.t)}
// chữ của từng trang, giữ lại khi sách đang mở
async function pageLines(r,i){let c=r.lines.get(i);if(!c){const p=await r.doc.getPage(i),tc=await p.getTextContent(),v=p.getViewport({scale:1});c={H:v.height,W:v.width,lines:linesOf(tc.items,v.height,[])};r.lines.set(i,c);for(const l of c.lines)for(const w of l.t.match(/[A-Za-z]+-[a-z]+/g)||[])r.hy.add(w.toLowerCase())}return c}
// cỡ chữ chính, khoảng cách dòng và cỡ các tiêu đề, lấy từ một số trang
async function stats(r){return r.stat||(r.stat=(async()=>{const at=new Set([r.i]),n=Math.min(16,r.n);for(let k=0;k<n;k++)at.add(1+Math.floor((k+.5)*r.n/n));
  const size={},gap={},heads={},depth={};for(const i of at){const{lines}=await pageLines(r,i);let q=null;for(const l of lines){const h=Math.round(l.h*2)/2;size[h]=(size[h]||0)+l.t.length;if(q&&Math.abs(q.h-l.h)<.6&&l.y>q.y){const g=Math.round((l.y-q.y)/l.h*20)/20;if(g<2.6)gap[g]=(gap[g]||0)+l.t.length}q=l}}
  const top=o=>+(Object.entries(o).sort((a,b)=>b[1]-a[1])[0]||[0])[0],body=top(size)||10;
  for(const i of at)for(const l of (await pageLines(r,i)).lines)if(l.h>=body*1.12&&l.t.length<140){const h=Math.round(l.h);heads[h]=(heads[h]||0)+1;const m=l.t.match(NUM);if(m)depth[h]=m[1].split(".").length}
  const sizes=[];for(const h of Object.keys(heads).map(Number).sort((a,b)=>b-a))if(!sizes.length||h<sizes[sizes.length-1]*.94)sizes.push(h);
  return{hy:r.hy,body,lead:top(gap)||1.25,sizes,depth}})())}
const NUM=/^(\d{1,2}(?:\.\d{1,2}){0,4})\.?\s+[^\s\d]/,CHAP=/^(chapter|unit|part|lesson|appendix|module)\s+([\divxlc]+|one|two|three|four|five|six|seven|eight|nine|ten|[A-H])\b/i;
const BUL=/^([•▪●◦‣∙·■□➢➤►✓✔\uF000-\uF0FF]|[–—-](?=\s)|o(?=\s))\s*/,ORD=/^\(?(\d{1,2}|[a-zA-Z]|[ivx]{1,4})[.)]\s/;
function levelOf(st,t,h,bold){const big=h>=st.body*1.12;if(!big&&!bold||!/[A-Za-z]{2}/.test(t))return 0;const m=t.match(NUM);
  if(m&&(big||m[1].includes(".")))return Math.min(3,m[1].split(".").length);if(!big)return 3;if(CHAP.test(t))return 1;
  const d=st.depth[Math.round(h)];if(d)return Math.min(3,d);const k=st.sizes.findIndex(x=>h>=x*.95);return Math.min(3,(k<0?2:k)+1)}
// tiêu đề đầu trang, chân trang và số trang: dòng gần mép lặp lại ở các trang bên cạnh
const sig=t=>t.replace(/\d+/g,"#").toLowerCase();
async function content(r,i,lines,H0){const st=await stats(r),near=[];for(const d of[-2,-1,1,2])if(i+d>=1&&i+d<=r.n)near.push((await pageLines(r,i+d)).lines);
  const edge=l=>l.y<H0*.15||l.y>H0*.85;
  return lines.filter(l=>!edge(l)||!(/^[-–\s]*(page\s*)?(#|[ivxlc]{1,6})(\s*(of|\/)\s*#)?[-–\s]*$/.test(sig(l.t))||near.some(N=>N.some(q=>edge(q)&&Math.abs(q.y-l.y)<5&&(q.t===l.t||l.h<=st.body*1.12&&sig(q.t)===sig(l.t))))))}
const glue=(a,b,hy)=>hy.has(((a.match(/[A-Za-z]+-$/)||[""])[0]+(b.match(/^[a-z]+/)||[""])[0]).toLowerCase())?a+b:a.slice(0,-1)+b;
function paragraphs(lines,st,figs){const out=[];let p=null,last=null;
  for(const l of lines){let t=l.t.replace(/\s*(?:[.·․_]\s?){5,}/g," · ");const gap=last?l.y-last.y:0,bold=l.bd>l.n*.7,lv=t.length<160?levelOf(st,t,l.h,bold&&!/[.;,]$/.test(t)):0,bul=!lv&&BUL.test(t),ord=!lv&&!bul&&ORD.test(t);
    const cut=last&&figs.some(f=>f[1]>=last.y-last.h&&f[3]<=l.y+l.h*.5&&f[0]<l.end&&f[2]>l.x),right=last?Math.max(...lines.filter(q=>Math.abs(q.x-last.x)<last.h*4).map(q=>q.end)):0;
    const more=p&&p.lv&&lv&&Math.abs(l.h-last.h)<.6&&gap>0&&gap<last.h*1.7&&!NUM.test(t);
    const fresh=!more&&(!p||cut||bul||ord||gap<0||gap>last.h*Math.max(1.05,st.lead*1.2)||!!lv!==!!p.lv||lv||Math.abs(l.h-last.h)>last.h*.25
      ||(p.k==="li"||p.k==="num")&&l.x<p.x-2||last.end<right-(right-last.x)*.25||l.x-last.x>last.h*.8&&l.x-last.x<last.h*4&&p.n>1&&/[.!?:”"]$/.test(p.t));
    if(bul)t=t.replace(BUL,"");
    if(fresh){p={k:lv?"h"+lv:bul?"li":ord?"num":"p",lv,t,x:l.x,n:1,b:[l.x,l.y-l.h,l.end,l.y]};out.push(p)}
    else{p.t=/[a-z]-$/.test(p.t)&&/^[a-z]/.test(t)?glue(p.t,t,st.hy):p.t+(p.t?" ":"")+t;p.n++;p.b=[Math.min(p.b[0],l.x),p.b[1],Math.max(p.b[2],l.end),l.y]}last=l}
  const xs=[];for(const q of out)if(q.k==="li"||q.k==="num"){let d=xs.findIndex(x=>Math.abs(x-q.x)<7);if(d<0){xs.push(q.x);d=0}}xs.sort((a,b)=>a-b);
  for(const q of out)if(q.k==="li"||q.k==="num")q.in=Math.min(3,Math.max(0,xs.findIndex(x=>Math.abs(x-q.x)<7)));
  return out.filter(q=>q.t)}
// vị trí hình trong trang
async function figures(p,items){const O=pdfjsLib.OPS,v=p.getViewport({scale:1}),W=v.width,H0=v.height,ops=await p.getOperatorList(),mul=pdfjsLib.Util.transform;
  const box=(m,a,b,c,d)=>{const q=[[a,b],[c,b],[a,d],[c,d]].map(([x,y])=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]);const X=q.map(z=>z[0]),Y=q.map(z=>z[1]);return[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]};
  const and=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
  let m=v.transform,clip=[0,0,W,H0];const stack=[],pics=[],draws=[];
  const paint=new Set([O.stroke,O.closeStroke,O.fill,O.eoFill,O.fillStroke,O.eoFillStroke,O.closeFillStroke,O.closeEOFillStroke]),
    image=new Set([O.paintImageXObject,O.paintInlineImageXObject,O.paintImageMaskXObject]);
  ops.fnArray.forEach((f,k)=>{const a=ops.argsArray[k];
    if(f===O.save)stack.push([m,clip]);else if(f===O.restore||f===O.paintFormXObjectEnd){if(stack.length)[m,clip]=stack.pop()}
    else if(f===O.transform)m=mul(m,a);
    else if(f===O.paintFormXObjectBegin){stack.push([m,clip]);if(a&&a[0])m=mul(m,a[0]);if(a&&a[1])clip=and(clip,box(m,...a[1]))}
    else if(f===O.constructPath){const b=a[2]&&and(box(m,...a[2]),clip);if(b&&b[2]>=b[0]&&b[3]>=b[1]&&paint.has(a[0])&&!(b[2]-b[0]>W*.92&&b[3]-b[1]>H0*.8))draws.push({b,n:1,curve:0})}
    else if(image.has(f)){const b=and(box(m,0,0,1,1),clip);if(b[2]-b[0]>3&&b[3]-b[1]>3)pics.push(b)}});
  const join=(l,g)=>{l=l.map(x=>Object.assign({},x));for(let again=true;again;){again=false;for(let i=0;i<l.length&&!again;i++)for(let j=i+1;j<l.length;j++){const a=l[i].b,b=l[j].b;if(a[0]-g<=b[2]&&b[0]-g<=a[2]&&a[1]-g<=b[3]&&b[1]-g<=a[3]){l[i]={b:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],n:l[i].n+l[j].n,curve:l[i].curve+l[j].curve,k:l[i].k+l[j].k};l.splice(j,1);again=true;break}}}return l};
  const chars=b=>items.reduce((n,it)=>{if(!it.str)return n;const x=it.transform[4]+it.width/2,y=H0-it.transform[5]-(it.height||8)/2;return x>b[0]&&x<b[2]&&y>b[1]&&y<b[3]?n+it.str.trim().length:n},0);
  const wide=b=>b[2]-b[0]>=28&&b[3]-b[1]>=28,all=pics.slice(0,300).map(b=>({b,n:1,curve:0,k:0}));
  const art=draws.length>1500?[]:join(draws.map(d=>Object.assign({k:1},d)),6).filter(d=>d.b[2]-d.b[0]>50&&d.b[3]-d.b[1]>30&&(d.curve>2?chars(d.b)<160:d.k>5&&chars(d.b)<20));
  return join(all.filter(x=>chars(x.b)<300),2).filter(x=>wide(x.b)).concat(art).reduce((l,x)=>join(l.concat(x),0),[]).filter(x=>chars(x.b)<400&&x.b[3]>H0*.13&&x.b[1]<H0*.88).map(x=>x.b)}
function weave(ps,figs){const out=ps.map(p=>p);for(const f of figs.slice().sort((a,b)=>a[1]-b[1])){let at=-1;out.forEach((p,i)=>{if(p.b[0]<f[2]&&p.b[2]>f[0]&&(p.b[1]+p.b[3])/2<=(f[1]+f[3])/2)at=i});
    if(at<0){at=out.findIndex(p=>p.b[0]<f[2]&&p.b[2]>f[0]);at=at<0?out.length-1:at-1}out.splice(at+1,0,{fig:f,b:f})}return out}
async function crops(p,figs){if(!figs.length)return[];const v1=p.getViewport({scale:1}),least=Math.min(...figs.map(f=>f[2]-f[0]));
  const k=Math.min(3.5,Math.max(2,900/least),Math.sqrt(12e6/(v1.width*v1.height))),v=p.getViewport({scale:k}),c=document.createElement("canvas");c.width=v.width;c.height=v.height;await p.render({canvas:c,viewport:v}).promise;
  const out=figs.map(f=>{const x=Math.max(0,f[0]*k-2),y=Math.max(0,f[1]*k-2),w=Math.min(c.width-x,(f[2]-f[0])*k+4),h=Math.min(c.height-y,(f[3]-f[1])*k+4),g=document.createElement("canvas");g.width=Math.max(1,w);g.height=Math.max(1,h);g.getContext("2d").drawImage(c,x,y,w,h,0,0,g.width,g.height);
    g.className="fig";g.setAttribute("role","img");g.setAttribute("aria-label","Hình trong sách");g.style.width=Math.min(100,(f[2]-f[0])/v1.width*150)+"%";return g});c.width=0;return out}
const FRONT=/^(table of contents|contents|copyright( notice)?|revision history|acknowledge?ments?|title page|cover|half title|index|about the authors?|dedication|mục lục)$/i;
const norm=t=>foldS(t).replace(/[^a-z0-9]+/g,"");
const sameTitle=(line,title)=>{const a=norm(line),b=norm(title);return b.length>2&&(a===b||b.length>8&&a.startsWith(b.slice(0,48))||a.length>12&&b.startsWith(a))};
async function findToc(r,live){const all=[];let empty=0;
  for(let i=1;i<=r.n;i++){const c=await pageLines(r,i);if(!live())return[];all.push(c);if(!c.lines.length)empty++;if(i===25&&empty>22)return[];if(i%8===0)await new Promise(f=>setTimeout(f))}
  const DOT=/^(.*?[^\s.·…․_])\s*(?:[.·․_]\s?){3,}…?\s*(\d{1,4})$|^(.*?\S)\s*…+\s*(\d{1,4})$/,END=/^(.*?[^\s.])\s+(\d{1,4})$/,raw=[];let run=false;
  for(let i=1;i<=Math.min(40,r.n);i++){const ls=all[i-1].lines,H0=all[i-1].H,dots=ls.filter(l=>DOT.test(l.t)).length,titled=ls.some(l=>/^(table of )?contents$/i.test(l.t)),ends=ls.filter(l=>END.test(l.t)).length;
    const yes=dots>=5||run&&dots>=2||(titled||run)&&ends>=5&&ends>ls.length*.4;if(!yes){if(run)break;continue}run=true;let carry="";
    for(const l of ls){if((l.y<H0*.12||l.y>H0*.9)&&!DOT.test(l.t)){carry="";continue}const m=l.t.match(DOT)||(dots<5?l.t.match(END):null);
      if(!m){carry=/^(table of )?contents$/i.test(l.t)||l.t.length>110?"":(NUM.test(l.t)||CHAP.test(l.t)||!carry?"":carry+" ")+l.t;continue}
      const t=((m[1]||m[3]).trim()),n=+(m[2]||m[4]),full=carry&&!NUM.test(t)&&!CHAP.test(t)?carry+" "+t:t;carry="";if(!/^(figure|fig\.|table)\s*\d/i.test(full)&&/[A-Za-z]{2}/.test(full))raw.push({t:full,n,x:l.x,s:i})}}
  if(raw.length>=4){const vote={},add=o=>vote[o]=(vote[o]||0)+1;
    all.forEach((c,k)=>c.lines.forEach(l=>{if(l.y<c.H*.12||l.y>c.H*.85){const m=l.t.match(/\bpage\s+(\d{1,4})\b/i)||l.t.match(/^[-–\s]*(\d{1,4})[-–\s]*$/);if(m)add(k+1-+m[1])}}));
    if(!Object.keys(vote).length)for(const e of raw)for(let k=Math.max(...raw.map(x=>x.s));k<r.n;k++)if(all[k].lines.some(l=>sameTitle(l.t,e.t))){add(k+1-e.n);break}
    const off=+(Object.entries(vote).sort((a,b)=>b[1]-a[1])[0]||[0])[0],x0=Math.min(...raw.map(e=>e.x)),xs=[];for(const e of raw)if(!xs.some(x=>Math.abs(x-e.x)<5))xs.push(e.x);xs.sort((a,b)=>a-b);
    return raw.filter(e=>!FRONT.test(e.t)).map(e=>{const m=e.t.match(NUM);let pg=Math.min(r.n,Math.max(1,e.n+off));for(const d of[0,1,-1,2,-2,3])if(all[pg+d-1]&&pg+d>e.s&&all[pg+d-1].lines.some(l=>sameTitle(l.t,e.t))){pg+=d;break}
      return{t:e.t,ch:pg-1,lv:Math.min(3,m?m[1].split(".").length-1:xs.findIndex(x=>Math.abs(x-e.x)<5)),s:e.s}})}
  const st=await stats(r),out=[];for(let i=1;i<=r.n;i++){const ls=await content(r,i,all[i-1].lines,all[i-1].H);if(!live())return[];let q=null;
    for(const l of ls){const lv=l.t.length<130?levelOf(st,l.t,l.h,false):0;if(!lv){q=null;continue}if(q&&q.h===l.h&&l.y-q.y<l.h*1.7&&!NUM.test(l.t)){q.e.t+=" "+l.t;q.y=l.y;continue}const e={t:l.t,ch:i-1,lv:lv-1};out.push(e);q={e,h:l.h,y:l.y}}}
  let res=out.filter((e,k)=>!FRONT.test(e.t)&&!(k&&norm(out[k-1].t)===norm(e.t)));if(res.length>250)res=res.filter(e=>e.lv<2);if(res.length>400)res=res.filter(e=>!e.lv);const lo=Math.min(...res.map(e=>e.lv));res.forEach(e=>e.lv-=lo);return res.slice(0,400)}
