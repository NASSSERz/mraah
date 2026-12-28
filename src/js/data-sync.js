import { FV, SYNCED, auth, farmUnsub, fc, fref, fs, persistP, set_farmUnsub, set_started, set_unsubs, showLogin, started, unsubs } from './firebase.js';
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
   الحذف يترك أثر صغير في _gone عشان الأجهزة الثانية تعرف. وكل 14 يوم، أو لو ضاعت النسخة المحفوظة، قراءة كاملة للاحتياط.
   لو فيه عضو في المراح ما فتح هالإصدار بعد (كتاباته بدون u)، نقرأ كامل مثل قبل لين يحدّث الكل. */
const PROTO=1,FULL_EVERY=14*864e5,MARGIN=10*60e3;
const FINK={expenses:'exp',income:'inc',withdrawals:'wd',credits:'cr'};
const slot=c=>{if(FINK[c])return [S,FINK[c]];const k=Object.keys(HC).find(x=>HC[x]===c);return k?[H,k]:null};
const ms=v=>v&&typeof v.toMillis==='function'?v.toMillis():0;
const norm=(c,id,d)=>{const o={id,...d};if(FINK[c]&&BOXALIAS.includes(o.payer))o.payer=BOX;return o};
let gen=0,M={},G={},DM={},ST={};
// للفحص: أي مجموعة تقرأ الجديد بس
export const syncMode=()=>Object.keys(DM).filter(c=>DM[c]);
const skey=c=>'sy:'+FID+':'+c;
const sget=c=>{try{return JSON.parse(store(skey(c))||'null')}catch(e){return null}};
const sput=c=>{if(ST[c])store(skey(c),JSON.stringify(ST[c]))};
function publish(c){const s=slot(c);if(!s||!M[c])return;const [o,k]=s;
  o[k]=[...M[c].values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);o.loaded[k]=true;liveRender();reveal()}
function fail(c,e){const s=slot(c);if(!s)return;const [o,k]=s;o.loaded[k]=true;
  $('#status').textContent=FINK[c]?'تعذّر قراءة البيانات: '+(e&&e.code||''):why(e&&e.code)+' (الحلال)';render()}

// القراءة الكاملة (مثل قبل): المجموعة كلها، وأي حذف يوصل مباشرة
function full(c,my,T0){
  unsubs.push(fc(c).onSnapshot(sn=>{if(my!==gen)return;M[c]=new Map(sn.docs.map(d=>[d.id,norm(c,d.id,d.data())]));
    // أول نسخة من الخادم: نسجّل من وين نبدأ المرة الجاية
    if(T0&&sn.metadata&&!sn.metadata.fromCache){const docs=sn.docs;T0.then(t=>{if(my!==gen||!t)return;let mx=t;docs.forEach(d=>{const u=ms(d.get('u'));if(u>mx)mx=u});
      ST[c]={t:Math.max((ST[c]||{}).t||0,mx-MARGIN),n:M[c].size,f:Date.now()};sput(c)})}
    publish(c)},e=>{if(my===gen)fail(c,e)}))}

// الجديد بس: السجلات اللي وقتها بعد آخر مزامنة. الباقي من نسخة الجوال
function delta(c,my){
  const q=fc(c).where('u','>',firebase.firestore.Timestamp.fromMillis(ST[c].t));
  unsubs.push(q.onSnapshot(sn=>{if(my!==gen)return;const m=M[c],g=G[c];let mx=0;
    // "removed" نتجاهله: السجل يطلع من النتيجة وقت تعديله في هالجهاز قبل ما يوصل الخادم، والحذف الحقيقي يوصل من _gone
    sn.docChanges().forEach(ch=>{if(ch.type==='removed')return;const d=ch.doc;if(d.metadata.hasPendingWrites)return;const u=ms(d.get('u'));
      if(g&&g.has(d.id)&&g.get(d.id)>=u)return;m.set(d.id,norm(c,d.id,d.data()));if(u>mx)mx=u});
    if(!sn.metadata.fromCache){ST[c].t=Math.max(ST[c].t,mx-MARGIN);ST[c].n=m.size;sput(c)}
    publish(c)},e=>{if(my===gen)fail(c,e)}))}

// آثار الحذف من الأجهزة الثانية. نتقدم في الوقت بس بعد ما تنمسح السجلات من نسخة الجوال
function gone(my,since){
  unsubs.push(fc('_gone').where('u','>',firebase.firestore.Timestamp.fromMillis(since)).onSnapshot(sn=>{if(my!==gen)return;const hit=new Set(),ps=[];let mx=0;
    sn.docChanges().forEach(ch=>{if(ch.type==='removed'||ch.doc.metadata.hasPendingWrites)return;const x=ch.doc.data()||{},c=x.c,id=x.i,u=ms(x.u);if(u>mx)mx=u;if(!DM[c]||!id||!u)return;
      (G[c]=G[c]||new Map()).set(id,u);const cur=M[c].get(id);
      if(cur&&ms(cur.u)<=u){M[c].delete(id);hit.add(c);
        // ننسّي نسخة الجوال هالسجل: نسأل الخادم عنه مرة، فيعرف إنه انحذف
        ps.push(fc(c).doc(id).get({source:'server'}))}});
    hit.forEach(c=>{if(ST[c]){ST[c].n=M[c].size;sput(c)}publish(c)});
    if(!sn.metadata.fromCache&&mx)Promise.all(ps).then(()=>{if(my!==gen)return;ST._gone={t:Math.max((ST._gone||{}).t||0,mx-MARGIN)};sput('_gone')},()=>{})},()=>{}))}

// وقت الخادم الحين: نكتبه في سجل الحساب ونقراه. بدون اتصال نرجع 0 فما نسجّل شي، والمرة الجاية قراءة كاملة
function srvNow(){const u=auth.currentUser;if(!u)return Promise.resolve(0);const r=fc('_sync').doc(u.uid);
  const go=r.set({p:PROTO,at:FV.serverTimestamp()},{merge:true}).then(()=>r.get({source:'server'})).then(d=>ms(d.get('at')));
  return Promise.race([go,new Promise(ok=>setTimeout(()=>ok(0),8000))]).catch(()=>0)}

// هل كل أعضاء المراح على هالإصدار؟ كل حساب يعلّم نفسه في _sync
async function canDelta(){
  if(!(await persistP)||!(window.firebase&&firebase.firestore&&firebase.firestore.Timestamp)||!FARM)return false;
  const u=auth.currentUser;if(!u)return false;
  try{const sn=await fc('_sync').get(),have=new Map(sn.docs.map(d=>[d.id,d.data()||{}]));
    if(((have.get(u.uid)||{}).p||0)<PROTO)fc('_sync').doc(u.uid).set({p:PROTO},{merge:true}).catch(()=>{});
    return (FARM.memberUids||[u.uid]).every(id=>id===u.uid||((have.get(id)||{}).p||0)>=PROTO)}
  catch(e){return false}}

// بعد أي كتابة من هالجهاز: ناخذ السجل من نسخة الجوال (فيها التعديل قبل ما يوصل الخادم) ونعرضه فورًا
export function localApply(ops){const by={};
  ops.forEach(([c,id])=>{if(DM[c]&&id)(by[c]=by[c]||new Set()).add(id)});
  Object.entries(by).forEach(([c,ids])=>{const my=gen;Promise.all([...ids].map(id=>fc(c).doc(id).get({source:'cache'}).then(d=>{if(my!==gen)return;
      if(d.exists)M[c].set(id,norm(c,id,d.data()));else M[c].delete(id)},()=>{})))
    .then(()=>{if(my===gen){if(ST[c]){ST[c].n=M[c].size;sput(c)}publish(c)}})})}

export async function startData(){
  set_db(fs);$('#status').textContent='';const my=++gen;M={};G={};DM={};ST={};
  const ok=await canDelta();if(my!==gen)return;
  if(!ok){SYNCED.forEach(c=>full(c,my,null));return}
  // نسخة الجوال لكل مجموعة. لو ناقصة عن آخر مرة أو صار لها 14 يوم: قراءة كاملة
  const now=Date.now(),need=[];
  await Promise.all(SYNCED.map(async c=>{const s=sget(c);let cache=null;
    if(s&&s.t>0&&now-(s.f||0)<FULL_EVERY)try{cache=await fc(c).get({source:'cache'})}catch(e){cache=null}
    if(my!==gen)return;
    if(!cache||cache.size<(s.n||0)){need.push(c);return}
    ST[c]={...s};M[c]=new Map(cache.docs.map(d=>[d.id,norm(c,d.id,d.data())]));DM[c]=true}));
  if(my!==gen)return;
  const T0=need.length?srvNow():null;
  need.forEach(c=>full(c,my,T0));
  const dc=SYNCED.filter(c=>DM[c]);
  dc.forEach(c=>{publish(c);delta(c,my)});
  const gs=sget('_gone');if(gs&&gs.t>0)ST._gone=gs;
  if(dc.length)gone(my,ST._gone?ST._gone.t:Math.min(...dc.map(c=>ST[c].t)));
}
export function stopData(){
  clearTimeout(hold);hold=0;gen++;M={};G={};DM={};ST={};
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
