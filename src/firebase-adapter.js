// Gói thành web/firebase.js. App chỉ nói chuyện với Firebase qua window.FB.
import {initializeApp} from 'firebase/app';
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithCredential,reauthenticateWithPopup,signOut,onAuthStateChanged,connectAuthEmulator} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,collection,doc,query,where,orderBy,onSnapshot,runTransaction,serverTimestamp,Timestamp,Bytes,setDoc,getDoc,deleteDoc} from 'firebase/firestore';
import {getAI,getGenerativeModel,GoogleAIBackend,Schema} from 'firebase/ai';
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from 'firebase/app-check';
let auth,db,app,ai;
// Các mẫu Gemini có mức miễn phí và nghe, nhìn được, xếp theo thứ tự dùng. Google tính lượt riêng cho từng mẫu (trong cùng project), nên mẫu trước hết lượt thì thử mẫu sau.
// Chỉ thêm mẫu ghi "Free of charge" ở aistudio.google.com/docs/pricing và có tên ở firebase.google.com/docs/ai-logic/analyze-audio.
const MODELS=['gemini-3.5-flash-lite','gemini-helium','gemini-4-hydrogen','gemini-3.8-flash','gemini-3.1-flash-lite','gemini-3.6-flash'];
// Nhớ mẫu nào đang hết lượt tới lúc nào (localStorage gemini-nghi, riêng từng máy) để lần sau hỏi ngay mẫu còn lượt. Mẫu đang nghỉ vẫn được thử sau cùng, phòng khi nhớ sai.
const REST='gemini-nghi',rests=()=>{try{return JSON.parse(localStorage.getItem(REST))||{}}catch{return {}}};
const dayEnd=()=>{const [h,m,s]=new Date().toLocaleTimeString('en-GB',{timeZone:'America/Los_Angeles'}).split(':').map(Number);return Date.now()+864e5-((h%24)*3600+m*60+s)*1e3}; // lượt trong ngày tính lại lúc nửa đêm giờ Thái Bình Dương
function rest(model,status,details){
  const d=JSON.stringify(details||''),sec=+/"retryDelay":"([\d.]+)s"/.exec(d)?.[1]||0;
  const r=rests();r[model]=status===404||/PerDay/i.test(d)?dayEnd():Date.now()+Math.max(60,sec)*1e3;
  try{localStorage.setItem(REST,JSON.stringify(r))}catch{}
}
async function gemini(config,parts,read){
  const r=rests(),now=Date.now(),off=m=>+(r[m]>now);let last,out;
  for(const model of [...MODELS].sort((a,b)=>off(a)-off(b)))try{return read((await getGenerativeModel(ai,{model,...config}).generateContent(parts)).response.text())}
  catch(e){
    const s=e?.customErrorData?.status;last=e;
    if(s===429||s===404||s===503){if(s===429)out=e;rest(model,s,e.customErrorData.errorDetails);continue}
    if(!s||!out)break; // mất mạng, câu hỏi sai hoặc chưa đăng nhập thì đổi mẫu cũng vậy; còn khi đang đi tìm mẫu còn lượt thì bỏ qua mẫu không nhận
  }
  const s=last?.customErrorData?.status;throw Object.assign(Error(last?.message||'ai'),{status:s&&out?429:s});
}
const items=uid=>collection(db,'users',uid,'items');
const startAI=siteKey=>{if(!ai){initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(siteKey),isTokenAutoRefreshEnabled:true});ai=getAI(app,{backend:new GoogleAIBackend()})}};
window.FB={
  init(cfg){app=initializeApp(cfg);auth=getAuth(app);db=getFirestore(app);if(cfg.emulator){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(db,'127.0.0.1',8080)}},
  onUser:cb=>onAuthStateChanged(auth,u=>cb(u&&{uid:u.uid,email:u.email})),
  signIn:()=>signInWithPopup(auth,new GoogleAuthProvider()),
  signOut:()=>signOut(auth),
  // Xin quyền đọc thêm của Google cho đúng tài khoản đang đăng nhập. Trả về mã tạm, hết hạn sau khoảng 1 giờ
  async google(scopes,email){const p=new GoogleAuthProvider();for(const s of scopes)p.addScope(s);p.setCustomParameters({login_hint:email});return GoogleAuthProvider.credentialFromResult(await reauthenticateWithPopup(auth.currentUser,p)).accessToken},
  token:again=>auth.currentUser.getIdToken(again), // bản web dùng để gọi Neon
  listen:(uid,since,cb,err)=>onSnapshot(query(items(uid),where('s','>',Timestamp.fromMillis(since)),orderBy('s')),q=>{
    const l=q.docChanges().filter(c=>c.type!=='removed').map(c=>{const d=c.doc.data();return {key:c.doc.id,u:d.u,by:d.by,d:d.d.toUint8Array(),s:d.s?.toMillis()||0}});
    if(!q.metadata.fromCache||l.length)cb(l,!q.metadata.fromCache)},err),
  // Chỉ ghi khi bản trên máy chủ đúng là bản mình đã thấy; nếu không thì trả false để xử lý trùng trước.
  push:(uid,key,x,base)=>runTransaction(db,async t=>{const r=doc(items(uid),key),o=(await t.get(r)).data();
    if(o&&o.u!==base&&o.by!==x.by&&o.u!==x.u)return false;
    t.set(r,{u:x.u,by:x.by,d:Bytes.fromUint8Array(x.d),s:serverTimestamp()});return true}),
  // Hỏi Gemini, trả lời theo mẫu JSON của từng loại; images: [{data: base64, mimeType}]. App Check chỉ khởi động ở lần dịch đầu tiên.
  async ai(siteKey,prompt,kind,images=[]){
    startAI(siteKey);
    const str=Schema.string(),responseSchema=kind==='plan'?Schema.object({properties:{thutu:Schema.array({items:Schema.integer()}),lydo:Schema.array({items:str}),loikhuyen:str},optionalProperties:['lydo','loikhuyen']}):kind==='todo'?Schema.object({properties:{viec:Schema.array({items:Schema.object({properties:{ten:str,ngay:str,gio:str,phut:Schema.integer(),han:str,sukien:Schema.boolean(),gap:Schema.boolean(),lap:str,ghichu:str,khoro:Schema.boolean()},optionalProperties:['ngay','gio','phut','han','sukien','gap','lap','ghichu','khoro']})})}}):kind==='mind'?Schema.object({properties:{ten:str,y:Schema.array({items:Schema.object({properties:{c:Schema.integer(),t:str}})})}}):kind==='chart'?Schema.object({properties:{ten:str,donvi:str,muc:Schema.array({items:Schema.object({properties:{ten:str,so:str,khoro:Schema.boolean()},optionalProperties:['khoro']})})},optionalProperties:['ten','donvi']}):kind==='tb'?Schema.object({properties:{o:Schema.array({items:Schema.object({properties:{i:Schema.integer(),t:str}})})}}):kind==='eq'?Schema.object({properties:{pt:str}}):kind==='wand'?Schema.object({properties:{doc:str,tl:str}}):kind==='ask'?Schema.object({properties:{tl:str,co:Schema.boolean(),tim:Schema.array({items:str})},optionalProperties:['tim']}):kind==='sum'?Schema.object({properties:{y:str,l:Schema.array({items:str}),k:Schema.array({items:Schema.object({properties:{w:str,m:str}})})},optionalProperties:['k']}):kind==='voc'?(it=>Schema.object({properties:{p:str,k:str,lv:str,m:Schema.array({items:Schema.object({properties:{v:str,n:str},optionalProperties:['n']})}),ex:Schema.array({items:Schema.object({properties:{e:str,v:str}})}),fam:it,syn:it,ant:it,col:it},optionalProperties:['lv','fam','syn','ant','col']}))(Schema.array({items:Schema.object({properties:{w:str,p:str,k:str,v:str,e:str},optionalProperties:['p','k','e']})})):kind==='toc'?Schema.object({properties:{items:Schema.array({items:Schema.object({properties:{t:str,p:Schema.integer(),lv:Schema.integer()}})})}}):kind==='read'?Schema.object({properties:{title:str,passage:str,questions:Schema.array({items:Schema.object({properties:{q:str,options:Schema.array({items:str}),answer:Schema.integer(),explain:str},optionalProperties:['explain']})}),gist:str},optionalProperties:['gist']}):kind==='ana'?(()=>{const o=(p,q=[])=>Schema.object({properties:Object.fromEntries([...p,...q].map(k=>Array.isArray(k)?k:[k,str])),optionalProperties:q.map(k=>Array.isArray(k)?k[0]:k)}),l=items=>Schema.array({items});return o([['sentences',l(o(['text','translation_vn',['parts',l(o(['text','role'],['label_vn','modifies','vn',['words',l(o(['w','vn'],['base','pos']))]]))]],['structure','core',['clauses',l(o(['text'],['type_vn','function_vn']))],['notes_vn',l(str)],['vocab',l(o(['w','vn'],['ipa','pos']))]]))]])})():kind==='meet'?Schema.object({properties:{tieude:str,tomtat:str,quyetdinh:Schema.array({items:str}),viec:Schema.array({items:Schema.object({properties:{ten:str,nguoi:str,ngay:str,gio:str,phut:Schema.integer(),han:str,sukien:Schema.boolean(),gap:Schema.boolean(),lap:str,ghichu:str,cau:str},optionalProperties:['nguoi','ngay','gio','phut','han','sukien','gap','lap','ghichu','cau']})})},optionalProperties:['tieude','quyetdinh','viec']}):Schema.object({properties:{nghia:str,loai:str,phienam:str,dich:str},optionalProperties:['loai','phienam','dich']});
    return gemini({generationConfig:{responseMimeType:'application/json',responseSchema}},images.length?[...images.map(inlineData=>({inlineData})),prompt]:prompt,JSON.parse);
  },
  // Chép lời một đoạn ghi âm (base64). Mẫu trước hết lượt thì thử mẫu sau
  async hear(siteKey,data,mimeType,prompt){
    startAI(siteKey);return gemini({},[{inlineData:{data,mimeType}},prompt],t=>t);
  },
  // Mảnh file sách: cùng chỗ với các mục khác nên dùng chung luật bảo mật, không có trường s nên listen() không tải về
  putPart:(uid,key,b)=>setDoc(doc(items(uid),key),{d:Bytes.fromUint8Array(b)}),
  getPart:async(uid,key)=>(await getDoc(doc(items(uid),key))).data()?.d.toUint8Array(),
  delPart:(uid,key)=>deleteDoc(doc(items(uid),key)),
};
if(TEST)window.FB.testSignIn=email=>signInWithCredential(auth,GoogleAuthProvider.credential(JSON.stringify({sub:email,email,email_verified:true})));
