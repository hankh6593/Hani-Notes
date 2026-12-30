// Phần bù cho trình duyệt đời cũ (máy đọc sách Boox, tablet cũ): dùng chung cho lib/old-pdf.js và lib/old-worker.js.
import 'core-js/actual';
if(self.AbortSignal&&!AbortSignal.any)AbortSignal.any=l=>{const c=new AbortController;for(const s of l){if(s.aborted){c.abort(s.reason);break}s.addEventListener('abort',()=>c.abort(s.reason),{once:true,signal:c.signal})}return c.signal};
if(self.AbortSignal&&!AbortSignal.timeout)AbortSignal.timeout=ms=>{const c=new AbortController;setTimeout(()=>c.abort(),ms);return c.signal};
