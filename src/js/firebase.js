import { $, FARM, FID, store } from './partners.js';
import { HS } from './herd-core.js';
import { updNav } from './herd-ui.js';
import { render } from './finance-view.js';

const __fx = [];
export const FB={apiKey:"AIzaSyA4kW4k76rGHGLuf5lRlBYGVmb-gKJEFuM",authDomain:"maraah.firebaseapp.com",projectId:"maraah",storageBucket:"maraah.firebasestorage.app",messagingSenderId:"149133905005",appId:"1:149133905005:web:79e671cf17e59276260364"};
firebase.initializeApp(FB); // لازم وقت التحميل مو مؤجل: auth وfs تحت تحتاجه
__fx.push(()=>{{const sv=store('sec');if(['home','flock','more'].includes(sv)){document.body.dataset.sec='herd';HS.page=sv}else document.body.dataset.sec='fin';updNav()}});
export const auth=firebase.auth(),fs=firebase.firestore();
/* الجوال يحفظ نسخة من البيانات عنده (بدون حد للحجم)، فما يحمّل عند الفتح إلا اللي تغيّر. persistP تقول هل نجح الحفظ */
let persistDone;export const persistP=new Promise(ok=>{persistDone=ok});
__fx.push(()=>{try{try{fs.settings({cacheSizeBytes:firebase.firestore.CACHE_SIZE_UNLIMITED,merge:true})}catch(e){}
  fs.enablePersistence({synchronizeTabs:true}).then(()=>persistDone(true),()=>persistDone(false))}catch(e){persistDone(false)}});
__fx.push(()=>{render();});
export let unsubs=[];
export function showLogin(on){$('#boot').style.display='none';$('#login').classList.toggle('on',on)}
export const LF=$('#lf'),FV=firebase.firestore.FieldValue,FP=firebase.firestore.FieldPath;
export let farmUnsub=null,started=false,FARMS=[];
export const fref=id=>fs.collection('farms').doc(id||FID);
export const fnm=()=>String(FARM&&FARM.name||'المراح').replace(/[^\p{L}\p{N}]+/gu,'_');
export const newMid=()=>'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
export const lower=e=>String(e||'').trim().toLowerCase();
// المجموعات اللي يحفظها الجوال ويطلب الجديد منها بس. كل كتابة فيها تحمل وقت الخادم u، وكل حذف يترك أثر في _gone
export const SYNCED=['expenses','income','withdrawals','credits','animals','groups','health','breeding','weights','items','feedlog'];
export const stamp=(c,x)=>x&&SYNCED.includes(c)?{...x,u:FV.serverTimestamp()}:x;
export const goneRef=(c,id)=>fc('_gone').doc(c+'~'+id);
export const goneDoc=(c,id)=>({c,i:id,u:FV.serverTimestamp()});
/* سجل واحد (_sync/_last) فيه آخر وقت تغيّر فيه كل قسم، فالجوال عند الفتح يسأل بس عن الأقسام اللي تغيّرت.
   ينكتب مع كل كتابة في نفس الدفعة. cols: أسماء الأقسام، و'_gone' لو فيه حذف */
export const lastRef=()=>fc('_sync').doc('_last');
export const lastDoc=cols=>{const o={};cols.forEach(c=>{if(c==='_gone'||SYNCED.includes(c))o[c]=FV.serverTimestamp()});return Object.keys(o).length?o:null};
export function fc(n){if(!FID)throw {code:'unavailable'};return fref().collection(n)}

export function set_unsubs(v) { unsubs = v; }
export function set_farmUnsub(v) { farmUnsub = v; }
export function set_started(v) { started = v; }
export function set_FARMS(v) { FARMS = v; }

export function init_firebase() { __fx.forEach(f => f()); }
