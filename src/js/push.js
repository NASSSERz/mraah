import { FARM, FID, el, store, toast, why } from './partners.js';
import { auth, fc } from './firebase.js';
import { H, dayDiff, mkSheet, nDay, nid, today, ymd } from './herd-core.js';
import { openBell, setSec } from './herd-ui.js';
import { showSheet } from './sheets.js';
import { vOn } from './vaccines.js';

const __fx = [];
/* ================= إشعارات الجوال =================
   الجهاز يحفظ عنوانه في farms/<المراح>/push، ومهمة يومية في GitHub (tools/notify) تقرا المواعيد وترسل.
   المفتاح العام والحالة تكتبها المهمة في push/_state، فما فيه أي مفتاح في الكود. */
export const PKINDS=[['b','الولادات','قبلها بثلاثة أيام، وفي يومها، وعند التأخر'],['h','التطعيم والعلاج','قبل الموعد بيوم، وفي يومه، وعند فواته'],['v','مواسم التحصين','عند بدء موعد اللقاح، وقبل انتهائه بأسبوع'],['w','الفطام','يوم الفطام']];
const devId=()=>{let k=store('pushId');if(!k)store('pushId',k=nid('d'));return k};
const flag=()=>'push:'+FID+':'+((auth.currentUser||{}).uid||'');
const isIOS=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const installed=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
export const pushCan=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const readSt=()=>fc('push').doc('_state').get().then(d=>d.exists?d.data():null);
const reg=()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(new Error('sw')),8000))]);
const same=(buf,b64)=>buf&&btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')===b64;
const bytes=b=>Uint8Array.from(atob(b.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const kinds=()=>{const k=(store('pushK')||'b,h,v,w').split(',').filter(Boolean);return vOn()?k:k.filter(x=>x!=='v')};
// يشترك (أو يجدد إذا تغيّر المفتاح) ويحفظ عنوان الجهاز
async function subscribe(key){
  const r=await reg();let s=await r.pushManager.getSubscription();
  if(s&&!same(s.options&&s.options.applicationServerKey,key)){await s.unsubscribe();s=null}
  if(!s)s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(key)});
  const j=s.toJSON();await fc('push').doc(devId()).set({endpoint:j.endpoint,keys:j.keys,uid:auth.currentUser.uid,kinds:kinds(),at:Date.now()},{merge:true});
  store(flag(),'1')}
export async function pushOff(){store(flag(),'');await fc('push').doc(devId()).delete()}
// خروج أو مغادرة: هالجهاز ما عاد توصله بيانات المراح. ما نعلّق الخروج إذا ما فيه شبكة
export async function pushBye(keep){if(!FID||store(flag())!=='1')return;
  const go=async()=>{await pushOff();if(!keep&&pushCan()){const s=await(await reg()).pushManager.getSubscription();if(s)await s.unsubscribe()}};
  try{await Promise.race([go(),new Promise(ok=>setTimeout(ok,2500))])}catch(e){}}
export function openPush(){
  const f=mkSheet('إشعارات الجوال',''),box=el('div');f.append(box);f.dataset.grouped='1';
  const note=(t,...n)=>{const c=el('div','fgrp');c.append(el('b','pht',t),...n);box.append(c);return c};
  if(isIOS()&&!installed())note('افتح التطبيق من الشاشة الرئيسية',el('p','phs','لا يسمح الآيفون بالإشعارات إلا للتطبيق المضاف إلى الشاشة الرئيسية. من Safari اضغط مشاركة، ثم "إضافة إلى الشاشة الرئيسية"، وافتح حلالي من الأيقونة.'));
  else if(!pushCan())note('جهازك لا يدعم الإشعارات',el('p','phs','حدّث نظام الجوال أو المتصفح، ثم أعد المحاولة.'));
  else{const w=el('div','empty','جارٍ التحميل…');box.append(w);readSt().then(st=>{if(w.isConnected){w.remove();panel(st)}}).catch(x=>{w.textContent=why(x&&x.code)})}
  const sw=(t,sub,on,fn)=>{const b=el('button','lsr'),x=el('span','lst');b.type='button';b.setAttribute('role','switch');x.append(el('b',null,t));if(sub)x.append(el('small',null,sub));b.append(x,el('i','lsw2'));
    const set=v=>{b.setAttribute('aria-pressed',String(v));b.setAttribute('aria-checked',String(v))};set(on);
    b.onclick=async()=>{if(b.disabled)return;const v=b.getAttribute('aria-pressed')!=='true';b.disabled=true;try{if(await fn(v)!==false)set(v)}catch(x){toast(why(x&&x.code),1)}b.disabled=false};return b};
  function panel(st){
    if(!st||!st.key){note('الخدمة غير مفعّلة بعد',el('p','phs','يفعّلها مالك التطبيق مرة واحدة، ثم يظهر لك زر التشغيل هنا.'));return}
    const more=el('div'),c=el('div','fgrp'),on=()=>store(flag())==='1'&&Notification.permission==='granted';
    const draw=()=>{more.replaceChildren();if(!on())return;
      const k=el('div','fgrp');k.append(el('label',null,'أنواع الإشعارات'));
      PKINDS.forEach(([id,t,s])=>{if(id==='v'&&!vOn())return;k.append(sw(t,s,kinds().includes(id),async v=>{const old=store('pushK'),cur=(old||'b,h,v,w').split(',').filter(Boolean),n=v?[...cur,id]:cur.filter(x=>x!==id);store('pushK',n.join(',')||',');try{await fc('push').doc(devId()).set({kinds:kinds()},{merge:true})}catch(x){store('pushK',old||'b,h,v,w');throw x}}))});
      const t=el('button','bigbtn','تجربة إشعار على هذا الجوال');t.type='button';t.onclick=async()=>{try{await(await reg()).showNotification('حلالي',{body:'الإشعارات تعمل على هذا الجوال ✓',icon:'icon-192.png',lang:'ar',dir:'rtl',tag:'halali-try'})}catch(x){toast('تعذّر عرض الإشعار. راجع إعدادات الإشعارات في الجوال.',1)}};
      more.append(k,t)};
    c.append(sw('إشعارات هذا الجوال','تصلك مرة يوميًا عند وجود موعد',on(),async v=>{
      if(!v){await pushOff();draw();return}
      // لازم طلب الإذن يكون أول شي بعد الضغطة، وإلا الآيفون يرفضه
      const p=await Notification.requestPermission();
      if(p!=='granted'){toast('الإذن مغلق. فعّله من إعدادات الجوال، ثم الإشعارات، ثم حلالي.',1);return false}
      try{await subscribe(st.key)}catch(x){if(x&&x.code)throw x;toast('تعذّر التشغيل. تحقق من الاتصال ثم أعد المحاولة.',1);return false}
      draw()}));
    box.append(c,more);draw();
    const d=st.last?dayDiff(st.last,today()):null;
    if(d!==null&&d>2)box.append(el('p','phs late','خدمة الإرسال متوقفة منذ '+nDay(d)+'، فلن تصلك إشعارات حتى تعود. تواصل مع مالك التطبيق.'));
    else if(d!==null)box.append(el('p','phs','آخر فحص للمواعيد: '+(d<=0?'اليوم':d===1?'أمس':'قبل يومين')+'.'))}
  showSheet(f)}
// الضغط على الإشعار يفتح صفحة التنبيهات بعد ما تجهز البيانات
function goBell(n=0){if(FARM&&Object.values(H.loaded).every(Boolean)){setSec('home');openBell()}else if(n<120)setTimeout(()=>goBell(n+1),250)}
// كل ما فتح التطبيق: نمسح رقم الأيقونة، ونجدد عنوان الجهاز إذا تغيّر
function refresh(n=0){if(!FARM||!auth.currentUser){if(n<60)setTimeout(()=>refresh(n+1),1000);return}
  if(!pushCan()||store(flag())!=='1'||Notification.permission!=='granted'||store('pushDay')===FID+ymd(new Date()))return;
  readSt().then(st=>st&&st.key&&subscribe(st.key)).then(()=>store('pushDay',FID+ymd(new Date()))).catch(()=>{})}
__fx.push(()=>{
  const clr=()=>{if(!document.hidden&&navigator.clearAppBadge)navigator.clearAppBadge().catch(()=>{})};clr();document.addEventListener('visibilitychange',clr);
  if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.t==='bell')goBell()});
  if(location.hash==='#bell'){history.replaceState(history.state,'',location.pathname+location.search);goBell()}
  refresh()});

export function init_push() { __fx.forEach(f => f()); }
