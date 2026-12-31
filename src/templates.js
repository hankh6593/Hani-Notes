// Vài hàm trình duyệt đời cũ chưa có (Chrome 88 đến 98). Bản ghi của app chỉ gồm dữ liệu JSON nên chép qua JSON là đủ.
if(!window.structuredClone)window.structuredClone=v=>v===undefined?v:JSON.parse(JSON.stringify(v));
if(!Object.hasOwn)Object.hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
for(const [n,f] of [['at',function(i){i=Math.trunc(i)||0;return this[i<0?this.length+i:i]}],['findLastIndex',function(f){for(let i=this.length-1;i>=0;i--)if(f(this[i],i,this))return i;return -1}],['findLast',function(f){for(let i=this.length-1;i>=0;i--)if(f(this[i],i,this))return this[i]}]])if(!Array.prototype[n])Object.defineProperty(Array.prototype,n,{value:f,writable:true,configurable:true});
if(!String.prototype.at)Object.defineProperty(String.prototype,'at',{value:Array.prototype.at,writable:true,configurable:true});
if(window.AbortSignal&&!AbortSignal.timeout)AbortSignal.timeout=ms=>{const c=new AbortController;setTimeout(()=>c.abort(),ms);return c.signal};
// Template trang giấy, vẽ lại theo các file PDF. Toạ độ: ngang 1600x1000, dọc 1000x1600.
const C={ink:'#1b2140',head:'#4d6785',mute:'#7d8aa3',line:'#aebfd6',soft:'#d3dce9',dark:'#8098b8',blue:'#3a4bd0',tint:'#eef0ff'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FONT='"Be Vietnam Pro",system-ui,sans-serif';
const measure=document.createElement('canvas').getContext('2d');
function wrapText(s,w,size){
  measure.font=`400 ${size}px ${FONT}`;const out=[];let cur='';
  for(const word of s.split(' ')){const n=cur?cur+' '+word:word;if(cur&&measure.measureText(n).width>w){out.push(cur);cur=word}else cur=n}
  out.push(cur);return out;
}
function Builder(){
  const h=[],f=[];
  const b={h,f,
    hl(x,y,w,c=C.line,t=1.5,dash){h.push(`<i style="left:${x}px;top:${y-t/2}px;width:${w}px;border-top:${t}px ${dash?'dashed':'solid'} ${c}"></i>`)},
    vl(x,y,ht,c=C.soft,t=1.5,dash){h.push(`<i style="left:${x-t/2}px;top:${y}px;height:${ht}px;border-left:${t}px ${dash?'dashed':'solid'} ${c}"></i>`)},
    box(x,y,w,ht,css){h.push(`<i style="left:${x}px;top:${y}px;width:${w}px;height:${ht}px;${css}"></i>`)},
    t(x,y,s,size=13,wt=400,c=C.mute){h.push(`<span style="left:${x}px;top:${y}px;font-size:${size}px;font-weight:${wt};color:${c}">${esc(s)}</span>`)},
    fld(k,x,y,w,ht,o={}){f.push({k,x,y,w,h:ht,...o})},
    area(k,x,y,w,rows,rh){b.fld(k,x,y,w,rows*rh,{kind:'area',rh})},
    lined(k,x,y,w,rows,rh,c=C.line){for(let i=1;i<=rows;i++)b.hl(x,y+i*rh,w,c);b.area(k,x,y,w,rows,rh)},
    table(k,x,y,w,cols,rows,rh,o={}){
      const widths=cols.map(c=>c[1]*w);let cx=x;
      cols.forEach((c,i)=>{
        if(i)b.vl(cx,y-(o.up||0),rows*rh+(o.up||0),o.vc||C.soft,1.5,o.dash);
        for(let r=0;r<rows;r++){
          if(c[2]==='check')b.fld(`${k}.${r}.${c[0]}`,cx,y+r*rh,widths[i],rh,{kind:'check'});
          else b.fld(`${k}.${r}.${c[0]}`,cx,y+r*rh,widths[i],rh,{kind:'cell',t:k,r,rows,c:c[0]});
        }
        cx+=widths[i];
      });
      for(let r=1;r<=rows;r++)b.hl(x,y+r*rh,w,o.lc||C.line);
    }};
  return b;
}
function titleBar(b){
  b.t(20,18,'TITLE',12);b.t(1262,18,'DATE',12);
  b.fld('title',20,28,1220,40,{kind:'cell',big:1});b.fld('date',1262,28,318,40,{kind:'cell'});
  b.hl(20,68,1220);b.hl(1262,68,318);b.hl(20,80,1560,C.dark,2);
}
function noteCols(b,dashed){
  titleBar(b);const y=80,x=20,m=541,r=1580;
  if(dashed){
    const rh=69;for(let i=1;i<=13;i++){b.hl(x,y+i*rh,r-x)}
    for(let i=0;i<13;i++){b.hl(x,y+(i+.5)*rh,m-x,C.soft);b.hl(m,y+(i+.5)*rh,r-m,C.line,1.5,1)}
    b.area('left',x,y,m-x-6,26,34.5);b.area('right',m+10,y,r-m-10,26,34.5);
  }else{
    for(let i=1;i<=22;i++)b.hl(x,y+i*40.8,r-x);
    b.area('left',x,y,m-x-6,22,40.8);b.area('right',m+10,y,r-m-10,22,40.8);
  }
  b.vl(m,y,897,C.dark,2);
}
function wordTable(b,cols){
  titleBar(b);let x=20;
  for(const c of cols){b.t(x+7,85,c[3],13,700,C.head);x+=c[1]*1560}
  b.hl(20,107,1560,C.dark,2);b.table('t',20,107,1560,cols,21,41.6,{up:27});
}
function questions(b,n,sub,columns){
  b.t(20,24,`CÂU HỎI GỢI Ý · TRANG ${n}`,20,700,C.head);b.t(340,29,sub,14);b.hl(20,61,1560,C.dark,2);
  columns.forEach((secs,i)=>{
    const x=20+i*528,w=503;let y=76;if(i)b.vl(x-13,70,900);
    for(const [head,qs] of secs){
      b.t(x,y,head,16,700,C.head);b.hl(x,y+29,w,C.dark);y+=39;
      qs.forEach((q,j)=>{b.t(x,y,j+1+'.',17,600,C.mute);for(const l of wrapText(q,w-30,17)){b.t(x+27,y,l,17,400,C.head);y+=25}y+=9});
      y+=18;
    }
    b.t(x,y,'GHI CHÚ NHANH',12);y+=16;
    const rows=Math.floor((980-y)/40.5);b.lined('n'+i,x,980-rows*40.5,w,rows,40.5);
  });
}
function reqHead(b,title,sub,first='KHÁCH / DỰ ÁN'){
  b.t(20,20,title,20,700,C.head);measure.font=`700 20px ${FONT}`;b.t(36+measure.measureText(title).width,26,sub,13);
  const v=first==='DỰ ÁN';let x=v?912:1090;b.t(x,27,first,12);x+=v?52:102;
  const w=v?390:86;b.fld('project',x,10,w,36,{kind:'cell'});b.hl(x,46,w);x+=w+14;
  b.t(x,27,'VERSION',12);b.fld('version',x+60,10,v?90:62,36,{kind:'cell'});b.hl(x+60,46,v?90:62);
  if(!v){x+=136;b.t(x,27,'NGÀY',12);b.fld('date',x+42,10,1580-x-42,36,{kind:'cell'});b.hl(x+42,46,1580-x-42)}
}
function sect(b,x,y,w,title,sub){
  b.t(x,y-27,title,15,700,C.head);measure.font=`700 15px ${FONT}`;if(sub)b.t(x+12+measure.measureText(title).width,y-24,sub,12);
  b.hl(x,y,w,C.dark,2);
}
const VR=31.4;
function vSec(b,n,title,x,y,w){
  b.box(x,y-12,24,24,`background:${C.blue};border-radius:50%`);b.h.push(`<span style="left:${x}px;top:${y-9}px;width:24px;text-align:center;font-size:12px;font-weight:700;color:#fff">${n}</span>`);
  b.t(x+34,y-14,title,19,700,C.ink);measure.font=`700 19px ${FONT}`;const o=46+measure.measureText(title).width;b.hl(x+o,y,w-o,'#e6e9f3');
}
function vTable(b,k,x,y,w,cols,rows){ // y = đầu dòng tiêu đề
  b.box(x,y,w,24,`background:${C.tint};border-top:1.5px solid ${C.ink};border-bottom:2px solid ${C.ink}`);
  let cx=x;for(const c of cols){b.t(cx+7,y+4,c[3],12,700,C.blue);cx+=c[1]*w}
  b.table(k,x,y+24,w,cols,rows,VR,{up:24,dash:1,vc:'#c9cee0',lc:'#d5d9e8'});
}
function vHead(b,x,y,w){
  b.box(x,y,w,122,`border:2px solid ${C.ink};border-radius:16px`);const L='#5c6387';
  b.t(x+20,y+45,'WORD',13,700,L);b.fld('word',x+76,y+22,w-280,44,{kind:'cell',big:1});b.hl(x+76,y+66,w-280,C.ink,2);
  b.t(x+w-186,y+45,'POS',13,700,L);b.fld('pos',x+w-148,y+26,128,40,{kind:'cell'});b.hl(x+w-148,y+66,128,C.ink,2);
  b.t(x+20,y+90,'IPA /',13,700,L);const iw=w*.29;b.fld('ipa',x+66,y+74,iw,34,{kind:'cell'});b.hl(x+66,y+108,iw,'#c9cee0');b.t(x+74+iw,y+90,'/',13,700,L);
  const tx=x+100+iw;b.t(tx,y+90,'TOPIC',13,700,L);const tw=x+w-190-tx-56;b.fld('topic',tx+56,y+74,tw,34,{kind:'cell'});b.hl(tx+56,y+108,tw,'#c9cee0');
  b.t(x+w-172,y+90,'CEFR',13,700,L);b.fld('cefr',x+w-124,y+74,104,34,{kind:'cell'});b.hl(x+w-124,y+108,104,'#c9cee0');
}
const fam=[['w',.21,0,'WORD'],['i',.21,0,'/IPA/'],['p',.12,0,'POS'],['m',.46,0,'MEANING']],
 syn=[['w',.19,0,'SYNONYM'],['i',.19,0,'/IPA/'],['p',.1,0,'POS'],['m',.52,0,'NUANCE / DIFFERENCE']],
 ant=[['w',.24,0,'ANTONYM'],['i',.22,0,'/IPA/'],['p',.12,0,'POS'],['m',.42,0,'MEANING']],
 two=l=>[['w',.54,0,l],['m',.46,0,'MEANING']];
function vGrammar(b,x,y,w,ht){
  b.box(x,y,w,ht,'border:1.5px solid #c9cee0;border-radius:14px');const cw=w/2-32,rh=(ht-8)/4;
  [0,1].forEach(i=>['FORMULA','MEANING','EXPLANATION','EXAMPLE'].forEach((l,j)=>{
    const cx=x+16+i*(cw+32),cy=y+j*rh+4;b.t(cx,cy+rh/2-9,l,12,700,j?C.blue:C.ink);
    b.fld(`g.${i}.${l.toLowerCase()}`,cx+96,cy,cw-96,rh,{kind:'cell'});if(j<3)b.hl(cx,cy+rh,cw,j?'#d5d9e8':C.ink,j?1.5:2);
  }));
}
// Bản dọc: vừa nửa màn hình khi mở cạnh sách hoặc clip
function headP(b){b.t(20,18,'TITLE',13);b.t(742,18,'DATE',13);b.fld('title',20,30,700,42,{kind:'cell',big:1});b.fld('date',742,30,238,42,{kind:'cell'});b.hl(20,72,700);b.hl(742,72,238);b.hl(20,86,960,C.dark,2)}
function colsP(b,m){const rh=43,n=34;headP(b);for(let i=1;i<=n;i++)b.hl(20,86+i*rh,960);if(m){b.vl(m,86,n*rh,C.dark,2);b.area('left',20,86,m-26,n,rh);b.area('right',m+8,86,972-m,n,rh)}else b.area('right',20,86,960,n,rh)}
function tableP(b,cols){headP(b);let x=20;for(const c of cols){b.t(x+7,92,c[3],14,700,C.head);x+=c[1]*960}b.hl(20,116,960,C.dark,2);b.table('t',20,116,960,cols,33,44,{up:30})}
const TPL={
 linev:{n:'Dòng kẻ (dọc)',w:1000,h:1600,b:b=>colsP(b)},
 notev:{n:'Ghi chú 2 cột (dọc)',w:1000,h:1600,b:b=>colsP(b,300)},
 vocabv:{n:'Từ vựng (dọc)',w:1000,h:1600,b:b=>tableP(b,[['w',.4,0,'WORD'],['p',.16,0,'LOẠI TỪ'],['m',.44,0,'NGHĨA']])},
 grammarv:{n:'Ngữ pháp (dọc)',w:1000,h:1600,b:b=>tableP(b,[['g',.5,0,'GRAMMAR / SENTENCE'],['m',.5,0,'NGHĨA']])},
 note:{n:'Ghi chú 2 cột (dòng nét đứt)',w:1600,h:1000,b:b=>noteCols(b,1)},
 plain:{n:'Ghi chú 2 cột (dòng trơn)',w:1600,h:1000,b:b=>noteCols(b)},
 vocab:{n:'Từ vựng (bảng)',w:1600,h:1000,b:b=>wordTable(b,[['w',.334,0,'WORD'],['p',.166,0,'LOẠI TỪ'],['m',.5,0,'NGHĨA']])},
 grammar:{n:'Ngữ pháp',w:1600,h:1000,b:b=>wordTable(b,[['g',.5,0,'GRAMMAR / SENTENCE'],['m',.5,0,'NGHĨA']])},
 word:{n:'Chi tiết 1 từ (ngang)',w:1600,h:1000,b(b){
  const x=23,w=762,X=813,W=764;vHead(b,x,23,w);
  vSec(b,1,'Meaning',x,168,w);b.lined('mean',x,184,w,3,VR,'#d5d9e8');
  vSec(b,2,'Word Family',x,299,w);vTable(b,'fam',x,315,w,fam,3);
  vSec(b,3,'Examples',x,457,w);b.lined('ex',x,472,w,3,VR,'#d5d9e8');
  vSec(b,4,'Synonyms & Nuance',x,590,w);vTable(b,'syn',x,606,w,syn,6);
  vSec(b,5,'Antonyms',x,841,w);vTable(b,'ant',x,857,w,ant,3);
  vSec(b,6,'Collocations',X,35,W);vTable(b,'col',X,51,W,two('COLLOCATION'),6);
  vSec(b,7,'Phrasal Verbs',X,286,W);vTable(b,'phr',X,302,W,two('PHRASAL VERB'),4);
  vSec(b,8,'Idioms',X,474,W);vTable(b,'idi',X,490,W,two('IDIOM'),9);
  vSec(b,9,'Grammar Structures',X,820,W);vGrammar(b,X,838,W,137)}},
 wordp:{n:'Chi tiết 1 từ (dọc)',w:1000,h:1600,b(b){
  const x=24,w=952,W=465,X=511;vHead(b,x,24,w);
  vSec(b,1,'Meaning',x,170,w);b.lined('mean',x,184,w,3,VR,'#d5d9e8');
  vSec(b,2,'Word Family',x,303,w);vTable(b,'fam',x,319,w,fam,3);
  vSec(b,3,'Examples',x,462,w);b.lined('ex',x,476,w,3,VR,'#d5d9e8');
  vSec(b,4,'Synonyms & Nuance',x,594,w);vTable(b,'syn',x,610,w,syn,7);
  vSec(b,5,'Antonyms',x,878,W);vTable(b,'ant',x,894,W,ant,3);
  vSec(b,6,'Collocations',x,1036,W);vTable(b,'col',x,1052,W,two('COLLOCATION'),10);
  vSec(b,7,'Phrasal Verbs',X,878,W);vTable(b,'phr',X,894,W,two('PHRASAL VERB'),5);
  vSec(b,8,'Idioms',X,1099,W);vTable(b,'idi',X,1115,W,two('IDIOM'),8);
  vSec(b,9,'Grammar Structures',x,1415,w);vGrammar(b,x,1432,w,140)}},
 rq1:{n:'Requirement · Câu hỏi 1',w:1600,h:1000,b:b=>questions(b,1,'Bối cảnh · Mục tiêu · Stakeholders · Phạm vi',[
  [['BỐI CẢNH & VẤN ĐỀ',['Anh/chị kể giúp quy trình hiện tại đang làm như thế nào, từ đầu đến cuối?','Vấn đề lớn nhất đang gặp là gì? Xảy ra khi nào, bao lâu một lần?','Vấn đề này ảnh hưởng tới ai và gây thiệt hại gì (thời gian, tiền, khách hàng)?','Hiện tại đang xử lý tạm bằng cách nào? Đang dùng công cụ, hệ thống nào?','Đã từng thử giải pháp nào chưa? Vì sao chưa hiệu quả?','Vì sao cần giải quyết ngay lúc này?']]],
  [['BUSINESS GOALS',['Khi dự án thành công thì điều gì sẽ thay đổi?','Đo thành công bằng chỉ số nào? Con số mục tiêu và thời hạn cụ thể?','Mục tiêu này phục vụ chiến lược nào của công ty?','Nếu chỉ đạt được một mục tiêu, anh/chị chọn mục tiêu nào?','Nếu không làm dự án này thì hậu quả là gì?']]],
  [['STAKEHOLDERS',['Ai là người ra quyết định cuối cùng và phê duyệt?','Ai trực tiếp sử dụng hệ thống? Bao nhiêu người, gồm những nhóm nào?','Ai cung cấp dữ liệu hoặc bị ảnh hưởng gián tiếp?','Ai có thể lo ngại hoặc phản đối thay đổi này?','Khi cần làm rõ nghiệp vụ thì liên hệ ai, qua kênh nào?']],['PHẠM VI (IN / OUT OF SCOPE)',['Giai đoạn này bắt buộc phải có những gì?','Những gì chắc chắn KHÔNG làm trong giai đoạn này?','Phần nào có thể để sang giai đoạn sau?','Phạm vi gồm những phòng ban, chi nhánh, nền tảng nào?']]]])},
 rf1:{n:'Requirement · Customer requirements',w:1600,h:1000,b(b){
  reqHead(b,'CUSTOMER REQUIREMENTS','Ghi nhận yêu cầu khách hàng','DỰ ÁN');b.hl(20,53,1560,C.dark,2);
  const c=(l,k,x,y,w)=>{b.t(x+5,y+3,l,11);b.fld(k,x+90,y+2,w-94,38,{kind:'cell'})};
  c('TÊN KHÁCH','customer',20,53,592);c('CÔNG TY','company',612,53,624);c('NGÀY','date',1236,53,344);b.vl(612,56,34);b.vl(1236,56,34);b.hl(20,94,1560);
  c('ĐIỆN THOẠI','phone',20,94,469);c('EMAIL','email',489,94,699);b.vl(489,97,34);b.vl(1188,97,34);b.t(1193,97,'GIỚI TÍNH',11);
  ['Nam','Nữ','Khác'].forEach((g,i)=>{b.fld('sex.'+i,1270+i*100,97,34,36,{kind:'check'});b.t(1304+i*100,105,g,14,400,C.head)});b.hl(20,135,1560,C.dark,2);
  [['bg','BỐI CẢNH & VẤN ĐỀ','Background · Pain points'],['goal','BUSINESS GOALS','Mục tiêu kinh doanh · KPI'],['stake','STAKEHOLDERS','Ai · vai trò · mức ảnh hưởng']].forEach((s,i)=>{const x=20+i*525;sect(b,x,170,510,s[1],s[2]);b.lined(s[0],x,170,510,11,41)});
  sect(b,20,659,772,'IN SCOPE','Trong phạm vi');b.lined('in',20,659,772,8,40);sect(b,808,659,772,'OUT OF SCOPE','Ngoài phạm vi');b.lined('out',808,659,772,8,40)}},
 rq2:{n:'Requirement · Câu hỏi 2',w:1600,h:1000,b:b=>questions(b,2,'Functional requirements',[
  [['KHÁM PHÁ TÍNH NĂNG',['Người dùng cần làm được những việc gì với hệ thống?','Mô tả giúp từng bước một ngày làm việc điển hình của người dùng.','Đầu vào là gì, ai nhập? Kết quả đầu ra mong muốn là gì?','Có những vai trò nào? Mỗi vai trò được xem, thêm, sửa, xoá gì?','Cần thông báo, báo cáo hay xuất file gì? Cho ai, bao lâu một lần?','Cần kết nối với hệ thống nào khác (ERP, CRM, thanh toán, email...)?']]],
  [['QUY TẮC NGHIỆP VỤ & NGOẠI LỆ',['Có quy tắc, công thức, điều kiện duyệt nào phải tuân theo?','Nếu dữ liệu sai hoặc thiếu thì hệ thống xử lý thế nào?','Trường hợp đặc biệt, ngoại lệ nào hay xảy ra?','Trạng thái của đối tượng (đơn hàng, hồ sơ...) thay đổi qua những bước nào?','Có bước nào cần phê duyệt nhiều cấp không?']]],
  [['TIÊU CHÍ CHẤP NHẬN',['Làm sao biết tính năng này đã chạy đúng?','Cho mình một ví dụ cụ thể với dữ liệu thật được không?','Khi nào thì anh/chị coi tính năng này là "xong"?']],['ƯU TIÊN (MoSCoW)',['Bỏ tính năng này thì hệ thống còn dùng được không? Không → Must.','Quan trọng nhưng chờ được → Should. Có thì tốt → Could. Chưa cần lúc này → Won\'t.','Tính năng nào mang lại giá trị lớn nhất, sớm nhất?']]]])},
 rf2:{n:'Requirement · Functional',w:1600,h:1000,b(b){
  reqHead(b,'FUNCTIONAL REQUIREMENTS','Yêu cầu chức năng · User story: Là <ai>, tôi muốn <gì>, để <lợi ích>');sect(b,20,78,1560,'DANH SÁCH YÊU CẦU');
  [[24,'ID'],[73,'YÊU CẦU / USER STORY · ACCEPTANCE CRITERIA'],[1071,'ƯU TIÊN'],[1176,'GHI CHÚ · NGUỒN']].forEach(a=>b.t(a[0],80,a[1],11));
  b.table('t',20,97,1560,[['id',.031],['req',.64],['pri',.067],['note',.262]],22,40.1,{up:19})}},
 rq3:{n:'Requirement · Câu hỏi 3',w:1600,h:1000,b:b=>questions(b,3,'Non-functional · Constraints · Assumptions',[
  [['HIỆU NĂNG & QUY MÔ',['Bao nhiêu người dùng cùng lúc, giờ cao điểm là khi nào?','Thời gian phản hồi bao lâu thì chấp nhận được?','Lượng dữ liệu hiện tại là bao nhiêu, mỗi năm tăng thêm bao nhiêu?']],['BẢO MẬT & TUÂN THỦ',['Dữ liệu nào nhạy cảm? Ai được phép xem?','Cách đăng nhập mong muốn (tài khoản, SSO, xác thực 2 lớp)?','Có quy định nào phải tuân thủ (bảo vệ dữ liệu cá nhân, ngành nghề)?','Có cần lưu lịch sử thao tác (audit log) không?']]],
  [['KHẢ DỤNG & SAO LƯU',['Hệ thống có cần chạy 24/7 không? Ngừng tối đa bao lâu thì chấp nhận được?','Sao lưu bao lâu một lần? Khi sự cố cần khôi phục trong bao lâu?']],['TRẢI NGHIỆM & TƯƠNG THÍCH',['Dùng trên thiết bị, trình duyệt nào? Có cần mobile hay offline không?','Cần hỗ trợ những ngôn ngữ nào?','Người dùng quen công nghệ ở mức nào? Có cần đào tạo không?']]],
  [['CONSTRAINTS',['Ngân sách dự kiến là bao nhiêu?','Có deadline cứng không? Vì sao là mốc đó?','Có bắt buộc dùng công nghệ, nhà cung cấp hay hạ tầng nào không?','Có giới hạn về nhân sự, hợp đồng, pháp lý nào không?']],['ASSUMPTIONS',['Điều gì mình đang mặc định là đúng mà chưa kiểm chứng?','Dữ liệu cũ đã sạch và sẵn sàng chuyển sang hệ thống mới chưa?','Dự án phụ thuộc vào đội hoặc bên thứ ba nào?']]]])},
 rf3:{n:'Requirement · Non-functional',w:1600,h:1000,b(b){
  reqHead(b,'NON-FUNCTIONAL & CONSTRAINTS','Yêu cầu phi chức năng · Ràng buộc · Giả định');
  sect(b,20,78,896,'NON-FUNCTIONAL','Performance · Security · Usability · Availability · Compatibility');b.t(24,80,'LOẠI',11);b.t(146,80,'YÊU CẦU · CHỈ SỐ ĐO',11);
  b.table('t',20,97,896,[['type',.135],['req',.865]],22,40.1,{up:19});
  sect(b,932,78,648,'CONSTRAINTS','Ràng buộc: ngân sách, thời gian, công nghệ, pháp lý');b.lined('con',932,78,648,11,40);
  sect(b,932,558,648,'ASSUMPTIONS','Giả định · Phụ thuộc');b.lined('asm',932,558,648,10,42)}},
 rq4:{n:'Requirement · Câu hỏi 4',w:1600,h:1000,b:b=>questions(b,4,'Open questions · Risks · Next steps',[
  [['CÂU HỎI MỞ',['Còn điểm nào mình hiểu chưa chắc chắn?','Câu hỏi nào khách chưa trả lời được? Ai sẽ trả lời, khi nào?','Có tài liệu, biểu mẫu, ảnh màn hình hiện tại nào gửi mình được không?']]],
  [['RISKS',['Điều gì có thể làm dự án chậm hoặc thất bại?','Phụ thuộc nào nằm ngoài tầm kiểm soát của hai bên?','Người dùng có thể ngại thay đổi không? Cần chuẩn bị gì?','Nếu rủi ro xảy ra thì phương án dự phòng là gì?']],['CHỐT BUỔI GẶP · NEXT STEPS',['Tóm tắt lại những điểm đã thống nhất để khách xác nhận.','Ai làm gì, hạn khi nào?','Lịch gặp tiếp theo? Requirement được xác nhận qua email hay ký duyệt?','Kênh liên lạc ưu tiên của khách là gì?']]],
  [['MẸO KHI PHỎNG VẤN',['Hỏi câu mở trước ("kể giúp mình..."), câu đóng sau (có/không).','Hỏi "vì sao?" vài lần để tìm ra vấn đề gốc.','Luôn xin ví dụ cụ thể và số liệu thật.','Nhắc lại bằng lời của mình để kiểm tra đã hiểu đúng.','Ghi nguyên văn những câu nói quan trọng của khách.']]]])},
 rf4:{n:'Requirement · Open questions',w:1600,h:1000,b(b){
  reqHead(b,'OPEN QUESTIONS & NEXT STEPS','Câu hỏi mở · Rủi ro · Việc cần làm');
  sect(b,20,78,848,'OPEN QUESTIONS','Cần làm rõ với khách');b.t(24,80,'CÂU HỎI',11);b.t(730,80,'AI TRẢ LỜI',11);b.t(829,80,'XONG',11);
  b.table('q',20,97,848,[['q',.832],['who',.118],['ok',.05,'check']],22,40.1,{up:19});
  sect(b,884,78,696,'RISKS','Rủi ro · Ảnh hưởng · Cách xử lý');b.lined('risk',884,78,696,9,40);
  sect(b,884,476,696,'NEXT STEPS','Action items');b.t(888,478,'VIỆC CẦN LÀM',11);b.t(1424,478,'NGƯỜI LÀM',11);b.t(1514,478,'HẠN',11);
  b.table('n',884,496,696,[['do',.77],['who',.13],['due',.1]],12,40.2,{up:20})}},
 mind:{n:'Mindmap',w:1000,h:700,b(b){ // hình mẫu lúc chọn; ghi chú mindmap có khung riêng ở mind.js
  const L=[['#d3f3e6','#3fae8c',1,150],['#fff0c2','#d9a521',1,350],['#dcecff','#5b97dd',1,550],['#ffe0e8','#e0708f',0,220],['#e9e1fd','#8f74d6',0,480]];
  b.h.push(`<svg viewBox="0 0 1000 700" width="1000" height="700" style="position:absolute;left:0;top:0"><g fill="none" stroke-width="9" stroke-linecap="round">${L.map(([,c,r,y])=>`<path stroke="${c}" d="M500 350C${r?620:380} 350 ${r?590:410} ${y} ${r?690:310} ${y}"/>`).join('')}</g>${L.map(([f,c,r,y])=>`<rect x="${r?690:90}" y="${y-42}" width="220" height="84" rx="36" fill="${f}" stroke="${c}" stroke-width="6"/><rect x="${r?740:140}" y="${y-7}" width="120" height="14" rx="7" fill="${c}"/>`).join('')}<rect x="365" y="280" width="270" height="140" rx="60" fill="#86e0c4" stroke="#2b5649" stroke-width="7"/><rect x="425" y="340" width="150" height="20" rx="10" fill="#2b5649"/></svg>`)}},
 flow:{n:'Sơ đồ các bước',w:1000,h:700,b(b){b.h.push('<svg viewBox="0 0 1000 700" width="1000" height="700" style="position:absolute;left:0;top:0"><g fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path stroke="#2b5649" d="M500 150v60m-14-16 14 16 14-16"/><path stroke="#3fae8c" d="M500 370v20q0 30-30 30H290q-30 0-30 30v40m-14-16 14 16 14-16"/><path stroke="#e0708f" d="M500 370v20q0 30 30 30h180q30 0 30 30v40m-14-16 14 16 14-16"/></g><rect x="370" y="50" width="260" height="100" rx="46" fill="#86e0c4" stroke="#2b5649" stroke-width="6"/><rect x="430" y="93" width="140" height="14" rx="7" fill="#2b5649"/><path d="M340 215h320l60 77-60 78H340l-60-78z" fill="#fff0c2" stroke="#d9a521" stroke-width="6" stroke-linejoin="round"/><rect x="390" y="285" width="220" height="14" rx="7" fill="#d9a521"/><rect x="120" y="495" width="280" height="110" rx="30" fill="#d3f3e6" stroke="#3fae8c" stroke-width="6"/><rect x="180" y="543" width="160" height="14" rx="7" fill="#3fae8c"/><rect x="600" y="495" width="280" height="110" rx="30" fill="#ffe0e8" stroke="#e0708f" stroke-width="6"/><rect x="660" y="543" width="160" height="14" rx="7" fill="#e0708f"/></svg>')}},
 quad:{n:'Bốn ô so sánh',w:1000,h:700,b(b){b.h.push('<svg viewBox="0 0 1000 700" width="1000" height="700" style="position:absolute;left:0;top:0"><rect x="85" y="60" width="400" height="280" rx="40" fill="#ffe0e8" stroke="#e0708f" stroke-width="6"/><rect x="125" y="104" width="190" height="14" rx="7" fill="#e0708f"/><rect x="121" y="150" width="328" height="62" rx="18" fill="#fff" stroke="#e0708f" stroke-width="6"/><rect x="121" y="228" width="328" height="62" rx="18" fill="#fff" stroke="#e0708f" stroke-width="6"/><rect x="515" y="60" width="400" height="280" rx="40" fill="#d3f3e6" stroke="#3fae8c" stroke-width="6"/><rect x="555" y="104" width="190" height="14" rx="7" fill="#3fae8c"/><rect x="551" y="150" width="328" height="62" rx="18" fill="#fff" stroke="#3fae8c" stroke-width="6"/><rect x="551" y="228" width="328" height="62" rx="18" fill="#fff" stroke="#3fae8c" stroke-width="6"/><rect x="85" y="365" width="400" height="280" rx="40" fill="#fff0c2" stroke="#d9a521" stroke-width="6"/><rect x="125" y="409" width="190" height="14" rx="7" fill="#d9a521"/><rect x="121" y="455" width="328" height="62" rx="18" fill="#fff" stroke="#d9a521" stroke-width="6"/><rect x="121" y="533" width="328" height="62" rx="18" fill="#fff" stroke="#d9a521" stroke-width="6"/><rect x="515" y="365" width="400" height="280" rx="40" fill="#dcecff" stroke="#5b97dd" stroke-width="6"/><rect x="555" y="409" width="190" height="14" rx="7" fill="#5b97dd"/><rect x="551" y="455" width="328" height="62" rx="18" fill="#fff" stroke="#5b97dd" stroke-width="6"/><rect x="551" y="533" width="328" height="62" rx="18" fill="#fff" stroke="#5b97dd" stroke-width="6"/></svg>')}},
 fish:{n:'Xương cá',w:1000,h:700,b(b){b.h.push('<svg viewBox="0 0 1000 700" width="1000" height="700" style="position:absolute;left:0;top:0"><path d="M130 350H700" stroke="#47716a" stroke-width="12" stroke-linecap="round"/><path d="M140 350 60 280q30 70 0 140z" fill="#86e0c4" stroke="#2b5649" stroke-width="6" stroke-linejoin="round"/><path d="M420 350 330 150M365 228h-90M390 284h-90" stroke="#3fae8c" stroke-width="8" stroke-linecap="round"/><rect x="230" y="105" width="200" height="80" rx="30" fill="#d3f3e6" stroke="#3fae8c" stroke-width="6"/><path d="M420 350 330 550M365 472h-90M390 416h-90" stroke="#e0708f" stroke-width="8" stroke-linecap="round"/><rect x="230" y="515" width="200" height="80" rx="30" fill="#ffe0e8" stroke="#e0708f" stroke-width="6"/><path d="M650 350 560 150M595 228h-90M620 284h-90" stroke="#d9a521" stroke-width="8" stroke-linecap="round"/><rect x="460" y="105" width="200" height="80" rx="30" fill="#fff0c2" stroke="#d9a521" stroke-width="6"/><path d="M650 350 560 550M595 472h-90M620 416h-90" stroke="#5b97dd" stroke-width="8" stroke-linecap="round"/><rect x="460" y="515" width="200" height="80" rx="30" fill="#dcecff" stroke="#5b97dd" stroke-width="6"/><rect x="690" y="275" width="250" height="150" rx="60" fill="#86e0c4" stroke="#2b5649" stroke-width="6"/><rect x="745" y="343" width="140" height="14" rx="7" fill="#2b5649"/></svg>')}},
 venn:{n:'Vòng tròn giao nhau',w:1000,h:700,b(b){b.h.push('<svg viewBox="0 0 1000 700" width="1000" height="700" style="position:absolute;left:0;top:0"><g stroke-width="7"><ellipse cx="370" cy="360" rx="270" ry="250" fill="#5b97dd" fill-opacity=".22" stroke="#5b97dd"/><ellipse cx="630" cy="360" rx="270" ry="250" fill="#e0708f" fill-opacity=".22" stroke="#e0708f"/></g><rect x="150" y="290" width="170" height="64" rx="20" fill="#fff" stroke="#5b97dd" stroke-width="6"/><rect x="150" y="376" width="170" height="64" rx="20" fill="#fff" stroke="#5b97dd" stroke-width="6"/><rect x="420" y="290" width="160" height="64" rx="20" fill="#fff" stroke="#3fae8c" stroke-width="6"/><rect x="420" y="376" width="160" height="64" rx="20" fill="#fff" stroke="#3fae8c" stroke-width="6"/><rect x="680" y="290" width="170" height="64" rx="20" fill="#fff" stroke="#e0708f" stroke-width="6"/><rect x="680" y="376" width="170" height="64" rx="20" fill="#fff" stroke="#e0708f" stroke-width="6"/></svg>')}},
 mindv:{n:'Mindmap tự vẽ',w:2000,h:1300,demo:'<svg viewBox="0 0 2000 1300" width="2000" height="1300" style="position:absolute;left:0;top:0"><g fill="none" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"><path stroke="#e0708f" d="M1215 600c120-20 90-250 250-270M1470 330c10-130 390-130 380 10s-400 130-376-22M1570 345c20-50 40 40 70-10s50 40 80-10 40 20 60 0"/><path stroke="#5b97dd" d="M1215 700c130 20 80 260 250 270M1480 960c30-140 400-110 370 20s-390 110-368-34M1580 975c20-50 40 40 70-10s50 40 90-10"/><path stroke="#e08a45" d="M785 600c-130-20-90-250-250-270M530 320c-10-120-390-120-380 10s390 130 378-26M250 335c20-50 40 40 70-10s50 40 80-10"/><path stroke="#8f74d6" d="M785 700c-130 30-90 250-250 260M530 950c0-130-400-120-380 20s400 110 378-34M240 965c20-50 40 40 70-10s50 40 80-10 40 20 60 0"/></g></svg>',b(b){ // trang giấy rộng có sẵn ý giữa, khung và nét nối do người dùng tự vẽ
  b.box(0,0,2000,1300,'background:radial-gradient(circle,#cfe9df 2px,#0000 2.6px) 0 0/40px 40px');b.box(790,560,420,180,'box-sizing:border-box;border-radius:90px;background:#d3f3e6;border:5px solid #3fae8c');
  b.h.push('<svg viewBox="0 0 100 100" width="96" height="96" style="position:absolute;left:952px;top:476px" aria-hidden="true"><use href="#i-bunny"/></svg>');b.fld('title',820,590,360,120,{kind:'cell',big:1,al:'center'})}},
 blank:{n:'Trang trắng',w:1600,h:1000,b(b){b.area('text',24,20,1552,24,40)}},
};
const REQ=['rq1','rf1','rq2','rf2','rq3','rf3','rq4','rf4'];
const PICK=['linev','notev','vocabv','grammarv','note','plain','vocab','grammar','word','wordp','req','blank']; // req = bộ 8 trang
const tplCache={};
function template(id){
  if(!Object.hasOwn(TPL,id))id='blank';
  if(!tplCache[id]){const b=Builder();TPL[id].b(b);tplCache[id]={...TPL[id],html:b.h.join(''),fields:b.f}}
  return tplCache[id];
}
