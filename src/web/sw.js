// Có mạng thì lấy bản mới nhất, mất mạng thì mở bản đã lưu. Dữ liệu người dùng nằm ở IndexedDB, không đi qua đây.
const C='app-v1',F=['./','firebase.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  const nav=e.request.mode==='navigate',key=nav?'./':e.request;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&!r.redirected){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(key,k)))}return r}).catch(()=>caches.match(key)));
});
