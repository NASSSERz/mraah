const C='maraah-app-v144';
// مكتبات Firebase نحفظها من أول زيارة عشان التطبيق يفتح بدون شبكة
const LIBS=['app','auth','firestore'].map(n=>'https://www.gstatic.com/firebasejs/10.12.2/firebase-'+n+'-compat.js');
// نطلب الملفات الخارجية بوضع cors: بدونه الرد يكون معتم (ok=false) وما ينحفظ
const ext=u=>fetch(u,{mode:'cors',credentials:'omit'});
const find=r=>caches.match(r,{ignoreVary:true});
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(k=>Promise.all(LIBS.map(u=>ext(u).then(r=>r.ok&&k.put(u,r)).catch(()=>{})))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('maraah-app')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url),same=u.origin===location.origin;
  if(!same&&!/gstatic|cdnjs|fonts/.test(u.host))return;
  // ملفات التطبيق نفسها نطلبها بدون كاش المتصفح عشان التحديث يوصل على طول
  const net=()=>(same?fetch(u.href,{cache:'no-store',credentials:'same-origin'}):ext(u.href)).then(res=>{if(res&&res.ok){const c=res.clone();e.waitUntil(caches.open(C).then(k=>k.put(r,c)).catch(()=>{}))}return res});
  // ملفات اسمها يتغير مع كل نسخة (assets) والمكتبات والخطوط: من المحفوظ على طول
  if(!same||/\/assets\//.test(u.pathname)){e.respondWith(find(r).then(m=>m||net()));return}
  // الباقي: الشبكة أولاً، وإذا تأخرت أكثر من 3 ثواني نعرض النسخة المحفوظة
  const n=net();n.catch(()=>{});
  const slow=new Promise(ok=>setTimeout(ok,3000)).then(()=>find(r)).then(m=>m||n);
  e.respondWith(Promise.race([n,slow]).catch(()=>find(r).then(m=>m||n)));
});
