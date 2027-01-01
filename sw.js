// Có mạng thì lấy bản mới nhất, mất mạng thì mở bản đã lưu. Dữ liệu người dùng nằm ở IndexedDB, không đi qua đây.
const S='chia-se',C='app-v2',F=['./','firebase.js','manifest.webmanifest','icon-192.png','icon-512.png','lib/pdf.min.mjs','lib/pdf.worker.min.mjs','lib/epub.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k!==C&&k!==S).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Nút Chia sẻ của Android gửi chữ, link, ảnh tới đây bằng POST. Cất nguyên gói vào ngăn riêng rồi mở app; app lấy ra ở shareTake (src/capture.js), lưu xong mới xoá gói.
async function shared(r){
  let ok=1;try{await (await caches.open(S)).put('chia-se/'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),new Response(await r.blob(),{headers:{'Content-Type':r.headers.get('Content-Type')}}))}catch(e){console.error(e);ok=0}
  return Response.redirect('./?chia='+ok,303);
}
self.addEventListener('fetch',e=>{
  if(e.request.method==='POST'){const u=new URL(e.request.url);if(u.origin===location.origin&&u.searchParams.has('chia'))e.respondWith(shared(e.request));return}
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  const nav=e.request.mode==='navigate',key=nav?'./':e.request;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&!r.redirected){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(key,k)))}return r}).catch(()=>caches.match(key)));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l[0]?l[0].focus():clients.openWindow('./')))});
