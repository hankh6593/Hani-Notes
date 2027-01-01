/* ---- Âm lịch Việt Nam, tính theo giờ UTC+7 (công thức thiên văn rút gọn của Jean Meeus, cách xếp tháng của Hồ Ngọc Đức). Chạy trên máy, không cần mạng.
   Không dùng lịch có sẵn của trình duyệt vì đó là lịch Trung Quốc (UTC+8), có năm lệch một ngày hoặc cả tháng (Tết 1985, 2007, 2030).
   amOf('2027-02-06') → {d,m,y,r:1 nếu tháng nhuận}; amTo(d,m,y,r) → ngày dương; tháng không có ngày 30 thì lấy ngày 29. ---- */
const AMC=new Map,amJ=s=>{const [y,m,d]=s.split('-').map(Number);return Math.round(Date.UTC(y,m-1,d)/864e5)+2440588},amI=j=>new Date((j-2440588)*864e5).toISOString().slice(0,10);
function amMoon(k){ // ngày (số Julius, giờ Việt Nam) có trăng non thứ k tính từ 1/1/1900
  const T=k/1236.85,T2=T*T,T3=T2*T,R=Math.PI/180,s=x=>Math.sin(x*R),M=359.2242+29.10535608*k-.0000333*T2-.00000347*T3,N=306.0253+385.81691806*k+.0107306*T2+.00001236*T3,F=21.2964+390.67050646*k-.0016528*T2-.00000239*T3;
  const c=(.1734-.000393*T)*s(M)+.0021*s(2*M)-.4068*s(N)+.0161*s(2*N)-.0004*s(3*N)+.0104*s(2*F)-.0051*s(M+N)-.0074*s(M-N)+.0004*s(2*F+M)-.0004*s(2*F-M)-.0006*s(2*F+N)+.001*s(2*F-N)+.0005*s(2*N+M);
  const dt=T<-11?.001+.000839*T+.0002261*T2-.00000845*T3-.000000081*T*T3:-.000278+.000265*T+.000262*T2;
  return Math.floor(2415020.75933+29.53058868*k+.0001178*T2-.000000155*T3+.00033*s(166.56+132.87*T-.009173*T2)+c-dt+.5+7/24);
}
function amSun(j){ // mặt trời đang ở cung thứ mấy (0–11) lúc nửa đêm đầu ngày j
  const T=(j-.5-7/24-2451545)/36525,R=Math.PI/180,M=(357.5291+35999.0503*T-.0001559*T*T-.00000048*T*T*T)*R;
  const L=280.46645+36000.76983*T+.0003032*T*T+(1.9146-.004817*T-.000014*T*T)*Math.sin(M)+(.019993-.000101*T)*Math.sin(2*M)+.00029*Math.sin(3*M);return Math.floor((L%360+360)%360/30);
}
const am11=y=>{const k=Math.floor((amJ(y+'-12-31')-2415021)/29.530588853);return amSun(amMoon(k))>=9?k-1:k}; // tháng 11 là tháng chứa đông chí
function amSeg(y){ // các tháng từ tháng 11 năm y-1 tới hết tháng 10 năm y; đủ 13 tháng thì tháng đầu tiên không có trung khí là tháng nhuận
  if(AMC.has(y))return AMC.get(y);const a=am11(y-1),n=am11(y)-a,s=Array.from({length:n+1},(_,i)=>amMoon(a+i));let lp=-1,m=10,yr=y-1;if(n>12)for(let i=1;i<n&&lp<0;i++)if(amSun(s[i])===amSun(s[i+1]))lp=i;
  const l=s.slice(0,n).map((j,i)=>{if(i!==lp&&++m>12){m=1;yr=y}return {m,y:yr,r:i===lp?1:0,j,n:s[i+1]-j}});AMC.set(y,l);return l;
}
const amMonths=y=>[...amSeg(y),...amSeg(y+1)].filter(x=>x.y===y),amLeap=y=>amMonths(y).find(x=>x.r)?.m||0;
function amOf(s){const j=amJ(s),y=+s.slice(0,4),x=[...amSeg(y),...amSeg(y+1)].find(x=>j>=x.j&&j<x.j+x.n);return {d:j-x.j+1,m:x.m,y:x.y,r:x.r}}
function amTo(d,m,y,r=0){const l=amMonths(y),x=l.find(x=>x.m===m&&x.r===r)||l.find(x=>x.m===m);return amI(x.j+Math.min(d,x.n)-1)}
