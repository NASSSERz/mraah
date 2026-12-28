const C='maraah-app-v1.6.1';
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
  // الشعار والصور: من المحفوظ على طول عشان شاشة البداية ما تطلع ناقصة، ونحدّثها ورا
  if(/\.(png|jpg)$/.test(u.pathname)){e.respondWith(find(r).then(m=>{const n=net();if(m){e.waitUntil(n.catch(()=>{}));return m}return n}));return}
  // الباقي: الشبكة أولاً، وإذا تأخرت أكثر من 3 ثواني نعرض النسخة المحفوظة
  const n=net();n.catch(()=>{});
  const slow=new Promise(ok=>setTimeout(ok,3000)).then(()=>find(r)).then(m=>m||n);
  e.respondWith(Promise.race([n,slow]).catch(()=>find(r).then(m=>m||n)));
});
// إشعارات الجوال: توصل من tools/notify حتى والتطبيق مقفل. الآيفون يلغي الاشتراك إذا وصل شي وما انعرض، فدايم نعرض
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(_){}
  const n=+d.n||0;if(n&&self.navigator.setAppBadge)self.navigator.setAppBadge(n).catch(()=>{});
  e.waitUntil(self.registration.showNotification(d.title||'حلالي',{body:d.body||'افتح التطبيق لعرض التنبيهات',icon:'icon-192.png',lang:'ar',dir:'rtl',tag:d.tag||'halali'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs.find(x=>x.url.startsWith(self.registration.scope));if(!c)return self.clients.openWindow('./#bell');c.postMessage({t:'bell'});return c.focus()}))});
