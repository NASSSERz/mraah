import { FB, FV, SYNCED, auth, farmUnsub, fc, fref, fs, persistP, set_farmUnsub, set_started, set_unsubs, showLogin, started, unsubs } from './firebase.js';
import { $, BOX, BOXALIAS, FARM, FID, S, set_FARM, set_FID, set_MEM, set_db, store, toast, why } from './partners.js';
import { liveRender, render } from './finance-view.js';
import { H, HC } from './herd-core.js';
import { afterLogin, gateErr } from './auth.js';
import { setFarm } from './reconcile.js';
import { fade } from './motion.js';

/* شاشة البداية تبقى لين توصل بيانات الصفحة، عشان ما تطلع صفحة فاضية بعدها. وأقصى انتظار ثانيتين ونص */
let hold=0,going=0;
const ready=()=>document.body.dataset.sec==='herd'?Object.values(H.loaded).every(Boolean):S.loaded.exp&&S.loaded.inc&&S.loaded.wd;
function reveal(force){const g=$('#login');if(going||!hold||!FID||!g.classList.contains('on')||!(force||ready()))return;clearTimeout(hold);hold=0;going=1;const id=FID;
  setTimeout(()=>{if(FID!==id){going=0;return}fade(g,1,0,260);setTimeout(()=>{going=0;g.getAnimations().forEach(a=>a.cancel());if(FID===id)showLogin(false)},250)},force?0:40)}

/* ================= المزامنة الموفّرة =================
   قبل: كل فتح للتطبيق يقرأ كل سجلات المراح من الخادم، والقراءة تنحسب على كل سجل.
   الحين: الجوال يحفظ السجلات عنده، وعند الفتح يطلب من الخادم اللي تغيّر من آخر مرة بس (الحقل u = وقت الخادم عند الكتابة).
   الحذف يترك أثر صغير في _gone عشان الأجهزة الثانية تعرف.
   _sync/_last فيه آخر وقت تغيّر فيه كل قسم: الجوال ما يسأل الخادم إلا عن القسم اللي تغيّر من آخر مرة.
   مرة باليوم نقارن عدد السجلات عند الخادم بعددها في الجوال (رخيص: قراءة وحدة لكل ألف سجل)، ولو اختلف نقرأ القسم كامل.
   وكل 90 يوم، أو لو ضاعت النسخة المحفوظة، قراءة كاملة للاحتياط.
   مستويات حسب أقدم إصدار عند أعضاء المراح (_sync/{uid}.p): 0 قراءة كاملة مثل قبل، 1 الجديد بس من كل الأقسام، 2 الأقسام اللي تغيّرت بس. */
const PROTO=2,FULL_EVERY=90*864e5,MARGIN=10*60e3;
const FINK={expenses:'exp',income:'inc',withdrawals:'wd',credits:'cr'};
const slot=c=>{if(FINK[c])return [S,FINK[c]];const k=Object.keys(HC).find(x=>HC[x]===c);return k?[H,k]:null};
const ms=v=>v&&typeof v.toMillis==='function'?v.toMillis():0;
const norm=(c,id,d)=>{const o={id,...d};if(FINK[c]&&BOXALIAS.includes(o.payer))o.payer=BOX;return o};
let gen=0,M={},G={},DM={},ST={},LV=0,LAST={},ON={};
// للفحص: أي مجموعة تقرأ الجديد بس
export const syncMode=()=>Object.keys(DM).filter(c=>DM[c]);
// للفحص: الأقسام اللي سألنا الخادم عنها في هالجلسة، وفحص العدد الحين
export const syncOn=()=>Object.keys(ON).filter(c=>ON[c]);
export function syncCheck(){store('sya:'+FID,'');return audit(gen)}
const skey=c=>'sy:'+FID+':'+c;
const sget=c=>{try{return JSON.parse(store(skey(c))||'null')}catch(e){return null}};
const sput=c=>{if(ST[c])store(skey(c),JSON.stringify(ST[c]))};
// أكبر وقت شفناه لقسم (سجلات وآثار حذف). يُحفظ بس في المستوى 2، لأن المقارنة بـ _last ما تصح قبله
const seen=(c,u)=>{if(LV<2||!ST[c]||!u)return;ST[c].s=Math.max(ST[c].s||0,u)};
function publish(c){const s=slot(c);if(!s||!M[c])return;const [o,k]=s;
  o[k]=[...M[c].values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);o.loaded[k]=true;liveRender();reveal()}
function fail(c,e){const s=slot(c);if(!s)return;const [o,k]=s;o.loaded[k]=true;
  $('#status').textContent=FINK[c]?'تعذّر قراءة البيانات: '+(e&&e.code||''):why(e&&e.code)+' (الحلال)';render()}

// القراءة الكاملة (مثل قبل): المجموعة كلها، وأي حذف يوصل مباشرة
function full(c,my,T0){const L0=ms(LAST[c]);
  unsubs.push(fc(c).onSnapshot(sn=>{if(my!==gen)return;M[c]=new Map(sn.docs.map(d=>[d.id,norm(c,d.id,d.data())]));
    // أول نسخة من الخادم: نسجّل من وين نبدأ المرة الجاية
    if(T0&&sn.metadata&&!sn.metadata.fromCache){const docs=sn.docs;T0.then(t=>{if(my!==gen||!t)return;let mx=t;docs.forEach(d=>{const u=ms(d.get('u'));if(u>mx)mx=u});
      ST[c]={t:Math.max((ST[c]||{}).t||0,mx-MARGIN),n:M[c].size,f:Date.now()};seen(c,Math.max(mx,L0));sput(c)})}
    publish(c)},e=>{if(my===gen)fail(c,e)}))}

// الجديد بس: السجلات اللي وقتها بعد آخر مزامنة. الباقي من نسخة الجوال
function delta(c,my){const L0=ms(LAST[c]);
  const q=fc(c).where('u','>',firebase.firestore.Timestamp.fromMillis(ST[c].t));
  unsubs.push(q.onSnapshot(sn=>{if(my!==gen)return;const m=M[c],g=G[c];let mx=0;
    // "removed" نتجاهله: السجل يطلع من النتيجة وقت تعديله في هالجهاز قبل ما يوصل الخادم، والحذف الحقيقي يوصل من _gone
    sn.docChanges().forEach(ch=>{if(ch.type==='removed')return;const d=ch.doc;if(d.metadata.hasPendingWrites)return;const u=ms(d.get('u'));
      if(g&&g.has(d.id)&&g.get(d.id)>=u)return;m.set(d.id,norm(c,d.id,d.data()));if(u>mx)mx=u});
    if(!sn.metadata.fromCache){ST[c].t=Math.max(ST[c].t,mx-MARGIN);ST[c].n=m.size;seen(c,Math.max(mx,L0));sput(c)}
    publish(c)},e=>{if(my===gen)fail(c,e)}))}

// آثار الحذف من الأجهزة الثانية. نتقدم في الوقت بس بعد ما تنمسح السجلات من نسخة الجوال
function gone(my,since){const L0=ms(LAST._gone);
  unsubs.push(fc('_gone').where('u','>',firebase.firestore.Timestamp.fromMillis(since)).onSnapshot(sn=>{if(my!==gen)return;const hit=new Set(),ps=[];let mx=0;
    sn.docChanges().forEach(ch=>{if(ch.type==='removed'||ch.doc.metadata.hasPendingWrites)return;const x=ch.doc.data()||{},c=x.c,id=x.i,u=ms(x.u);if(u>mx)mx=u;if(!DM[c]||!id||!u)return;seen(c,u);
      (G[c]=G[c]||new Map()).set(id,u);const cur=M[c].get(id);
      if(cur&&ms(cur.u)<=u){M[c].delete(id);hit.add(c);
        // ننسّي نسخة الجوال هالسجل: نسأل الخادم عنه مرة، فيعرف إنه انحذف
        ps.push(fc(c).doc(id).get({source:'server'}))}});
    hit.forEach(c=>{if(ST[c]){ST[c].n=M[c].size;sput(c)}publish(c)});
    if(!sn.metadata.fromCache)Promise.all(ps).then(()=>{if(my!==gen)return;ST._gone={...ST._gone,t:Math.max((ST._gone||{}).t||0,mx-MARGIN)};seen('_gone',Math.max(mx,L0));SYNCED.forEach(c=>{if(DM[c])sput(c)});sput('_gone')},()=>{})},()=>{}))}

// وقت الخادم الحين: نكتبه في سجل الحساب ونقراه. بدون اتصال نرجع 0 فما نسجّل شي، والمرة الجاية قراءة كاملة
function srvNow(){const u=auth.currentUser;if(!u)return Promise.resolve(0);const r=fc('_sync').doc(u.uid);
  const go=r.set({p:PROTO,at:FV.serverTimestamp()},{merge:true}).then(()=>r.get({source:'server'})).then(d=>ms(d.get('at')));
  return Promise.race([go,new Promise(ok=>setTimeout(()=>ok(0),8000))]).catch(()=>0)}

// مستوى المراح: أقل رقم إصدار عند أعضائه. نسمع _sync طول الجلسة عشان _last (أي قسم تغيّر)
function level(my){
  return new Promise(ok=>{
    if(!(window.firebase&&firebase.firestore&&firebase.firestore.Timestamp)||!FARM||!auth.currentUser)return ok(0);
    persistP.then(p=>{if(!p||my!==gen)return ok(0);const u=auth.currentUser.uid;let done=0,tm=0;
      const fin=sn=>{if(done)return;done=1;clearTimeout(tm);if(!sn)return ok(0);const have=new Map(sn.docs.map(d=>[d.id,d.data()||{}]));
        if(((have.get(u)||{}).p||0)<PROTO)fc('_sync').doc(u).set({p:PROTO},{merge:true}).catch(()=>{});
        ok(Math.min(PROTO,...(FARM.memberUids||[u]).map(id=>id===u?PROTO:(have.get(id)||{}).p||0)))};
      unsubs.push(fc('_sync').onSnapshot(sn=>{if(my!==gen)return;const l=sn.docs.find(d=>d.id==='_last');LAST=l?l.data()||{}:{};
          if(!(sn.metadata&&sn.metadata.fromCache))fin(sn);else if(!tm)tm=setTimeout(()=>fin(sn),5000);
          if(done)wake(my)},()=>fin(null)))})})}

// قسم تغيّر عند الخادم بعد آخر مرة شفناه؟ (المستوى 2 بس، وأول جلسة فيه نسأل عن كل شي)
const stale=c=>LV<2||!ST[c]||ST[c].s===undefined||ms(LAST[c])>ST[c].s;
function wake(my){if(my!==gen||LV<2)return;
  SYNCED.forEach(c=>{if(DM[c]&&!ON[c]&&stale(c)){ON[c]=1;delta(c,my)}});
  if(!ON._gone&&SYNCED.some(c=>DM[c])&&stale('_gone')){ON._gone=1;gone(my,ST._gone.t)}}

// عدد السجلات عند الخادم (استعلام عدّ: قراءة وحدة لكل ألف سجل)
async function srvCount(c){const tok=await auth.currentUser.getIdToken();
  const r=await fetch((window.FS_REST||'https://firestore.googleapis.com/v1/')+'projects/'+FB.projectId+'/databases/(default)/documents/farms/'+FID+':runAggregationQuery',
    {method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+tok},body:JSON.stringify({structuredAggregationQuery:{structuredQuery:{from:[{collectionId:c}]},aggregations:[{alias:'n',count:{}}]}})});
  if(!r.ok)throw r.status;const j=await r.json(),f=((j[0]||{}).result||{}).aggregateFields||{};return +((f.n||{}).integerValue)}
// مرة باليوم: لو العدد مختلف، القسم ينقرا كامل الحين
async function audit(my){const day=new Date().toISOString().slice(0,10),k='sya:'+FID;if(store(k)===day)return;
  try{if(fs.waitForPendingWrites)await Promise.race([fs.waitForPendingWrites(),new Promise((_,no)=>setTimeout(()=>no(0),15000))]);
    const bad=[];for(const c of SYNCED){if(my!==gen)return;if(!DM[c])continue;const n=await srvCount(c);if(my!==gen)return;if(n!==M[c].size)bad.push(c)}
    store(k,day);if(!bad.length)return;const T0=srvNow();
    bad.forEach(c=>{DM[c]=false;ST[c]={...ST[c],f:0};sput(c);full(c,my,T0)})}catch(e){}}

// بعد أي كتابة من هالجهاز: ناخذ السجل من نسخة الجوال (فيها التعديل قبل ما يوصل الخادم) ونعرضه فورًا
export function localApply(ops){const by={};
  ops.forEach(([c,id])=>{if(DM[c]&&id)(by[c]=by[c]||new Set()).add(id)});
  Object.entries(by).forEach(([c,ids])=>{const my=gen;Promise.all([...ids].map(id=>fc(c).doc(id).get({source:'cache'}).then(d=>{if(my!==gen)return;
      if(d.exists)M[c].set(id,norm(c,id,d.data()));else M[c].delete(id)},()=>{})))
    .then(()=>{if(my===gen){if(ST[c]){ST[c].n=M[c].size;sput(c)}publish(c)}})})}

export async function startData(){
  set_db(fs);$('#status').textContent='';const my=++gen;M={};G={};DM={};ST={};LAST={};ON={};
  LV=await level(my);if(my!==gen)return;
  if(!LV){SYNCED.forEach(c=>full(c,my,null));return}
  // نسخة الجوال لكل مجموعة. لو ناقصة عن آخر مرة أو صار لها 90 يوم: قراءة كاملة
  const now=Date.now(),need=[];
  await Promise.all(SYNCED.map(async c=>{const s=sget(c);let cache=null;
    if(s&&s.t>0&&now-(s.f||0)<FULL_EVERY)try{cache=await fc(c).get({source:'cache'})}catch(e){cache=null}
    if(my!==gen)return;
    if(!cache||cache.size<(s.n||0)){need.push(c);return}
    ST[c]={...s};if(LV<2)delete ST[c].s;M[c]=new Map(cache.docs.map(d=>[d.id,norm(c,d.id,d.data())]));DM[c]=true}));
  if(my!==gen)return;
  const T0=need.length?srvNow():null;
  need.forEach(c=>full(c,my,T0));
  const dc=SYNCED.filter(c=>DM[c]);
  const gs=sget('_gone');ST._gone=gs&&gs.t>0?gs:{t:dc.length?Math.min(...dc.map(c=>ST[c].t)):0};if(LV<2)delete ST._gone.s;
  dc.forEach(c=>{publish(c);if(stale(c)){ON[c]=1;delta(c,my)}});
  if(dc.length&&stale('_gone')){ON._gone=1;gone(my,ST._gone.t)}
  if(dc.length)setTimeout(()=>audit(my),20000);
}
export function stopData(){
  clearTimeout(hold);hold=0;gen++;M={};G={};DM={};ST={};LAST={};ON={};LV=0;
  unsubs.forEach(f=>f());set_unsubs([]);if(farmUnsub){farmUnsub();set_farmUnsub(null)}set_started(false);
  set_FID(null);set_FARM(null);set_MEM([]);set_db(null);
  S.exp=[];S.inc=[];S.wd=[];S.cr=[];S.loaded={exp:false,inc:false,wd:false,cr:false};Object.keys(HC).forEach(k=>{H[k]=[];H.loaded[k]=false});
}
export function openFarm(id){
  stopData();set_FID(id);store('fid',id);
  set_farmUnsub(fref(id).onSnapshot(d=>{
    const u=auth.currentUser;if(!u)return;
    if(!d.exists||!(d.data().memberUids||[]).includes(u.uid)){toast('لم تعد لديك صلاحية الدخول إلى هذا المراح.',1);stopData();afterLogin(u);return}
    setFarm({id:d.id,...d.data()});
    if(!started){hold=setTimeout(()=>reveal(true),2500);set_started(true);startData()}
    liveRender();
  },e=>{stopData();const u=auth.currentUser;if(!u)return;if(e&&e.code==='permission-denied'){store('fid','');afterLogin(u)}else gateErr(e)}));
}
