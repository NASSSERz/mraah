const C='maraah-v1';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==location.origin&&!/gstatic|cdnjs|fonts/.test(u.host))return;
  e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(C).then(k=>k.put(r,c));return res}).catch(()=>caches.match(r)));
});
