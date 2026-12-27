// Gói thành web/firebase.js. App chỉ nói chuyện với Firebase qua window.FB.
import {initializeApp} from 'firebase/app';
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithCredential,signOut,onAuthStateChanged,connectAuthEmulator} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,collection,doc,query,where,orderBy,onSnapshot,runTransaction,serverTimestamp,Timestamp,Bytes,setDoc,getDoc,deleteDoc} from 'firebase/firestore';
let auth,db;
const items=uid=>collection(db,'users',uid,'items');
window.FB={
  init(cfg){const app=initializeApp(cfg);auth=getAuth(app);db=getFirestore(app);if(cfg.emulator){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(db,'127.0.0.1',8080)}},
  onUser:cb=>onAuthStateChanged(auth,u=>cb(u&&{uid:u.uid,email:u.email})),
  signIn:()=>signInWithPopup(auth,new GoogleAuthProvider()),
  signOut:()=>signOut(auth),
  listen:(uid,since,cb,err)=>onSnapshot(query(items(uid),where('s','>',Timestamp.fromMillis(since)),orderBy('s')),q=>{
    const l=q.docChanges().filter(c=>c.type!=='removed').map(c=>{const d=c.doc.data();return {key:c.doc.id,u:d.u,by:d.by,d:d.d.toUint8Array(),s:d.s?.toMillis()||0}});
    if(!q.metadata.fromCache||l.length)cb(l,!q.metadata.fromCache)},err),
  // Chỉ ghi khi bản trên máy chủ đúng là bản mình đã thấy; nếu không thì trả false để xử lý trùng trước.
  push:(uid,key,x,base)=>runTransaction(db,async t=>{const r=doc(items(uid),key),o=(await t.get(r)).data();
    if(o&&o.u!==base&&o.by!==x.by&&o.u!==x.u)return false;
    t.set(r,{u:x.u,by:x.by,d:Bytes.fromUint8Array(x.d),s:serverTimestamp()});return true}),
  // Mảnh file sách: cùng chỗ với các mục khác nên dùng chung luật bảo mật, không có trường s nên listen() không tải về
  putPart:(uid,key,b)=>setDoc(doc(items(uid),key),{d:Bytes.fromUint8Array(b)}),
  getPart:async(uid,key)=>(await getDoc(doc(items(uid),key))).data()?.d.toUint8Array(),
  delPart:(uid,key)=>deleteDoc(doc(items(uid),key)),
};
if(TEST)window.FB.testSignIn=email=>signInWithCredential(auth,GoogleAuthProvider.credential(JSON.stringify({sub:email,email,email_verified:true})));
