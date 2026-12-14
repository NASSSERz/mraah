const C='maraah-app-v100';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('maraah-app')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==location.origin&&!/gstatic|cdnjs|fonts/.test(u.host))return;
  // الشبكة أولاً، وإذا تأخرت أكثر من 3 ثواني نعرض النسخة المحفوظة
  const same=u.origin===location.origin;
  // ملفات التطبيق نفسها نطلبها بدون كاش المتصفح عشان التحديث يوصل على طول
  const net=(same?fetch(u.href,{cache:'no-store',credentials:'same-origin'}):fetch(r)).then(res=>{if(res&&res.ok){const c=res.clone();caches.open(C).then(k=>k.put(r,c))}return res});
  net.catch(()=>{});
  const slow=new Promise(ok=>setTimeout(ok,3000)).then(()=>caches.match(r)).then(m=>m||net);
  e.respondWith(Promise.race([net,slow]).catch(()=>caches.match(r).then(m=>m||net)));
});
