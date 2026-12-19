import { $, FARM, FID, store } from './partners.js';
import { HS } from './herd-core.js';
import { updNav } from './herd-ui.js';
import { render } from './finance-view.js';

const __fx = [];
export const FB={apiKey:"AIzaSyA4kW4k76rGHGLuf5lRlBYGVmb-gKJEFuM",authDomain:"maraah.firebaseapp.com",projectId:"maraah",storageBucket:"maraah.firebasestorage.app",messagingSenderId:"149133905005",appId:"1:149133905005:web:79e671cf17e59276260364"};
firebase.initializeApp(FB); // لازم وقت التحميل مو مؤجل: auth وfs تحت تحتاجه
__fx.push(()=>{{const sv=store('sec');if(['home','flock','more'].includes(sv)){document.body.dataset.sec='herd';HS.page=sv}else document.body.dataset.sec='fin';updNav()}});
export const auth=firebase.auth(),fs=firebase.firestore();
__fx.push(()=>{try{fs.enablePersistence({synchronizeTabs:true}).catch(()=>{})}catch(e){}});
__fx.push(()=>{render();});
export let unsubs=[];
export function showLogin(on){$('#boot').style.display='none';$('#login').classList.toggle('on',on)}
export const LF=$('#lf'),FV=firebase.firestore.FieldValue,FP=firebase.firestore.FieldPath;
export let farmUnsub=null,started=false,FARMS=[];
export const fref=id=>fs.collection('farms').doc(id||FID);
export const fnm=()=>String(FARM&&FARM.name||'المراح').replace(/[^\p{L}\p{N}]+/gu,'_');
export const newMid=()=>'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
export const lower=e=>String(e||'').trim().toLowerCase();
export function fc(n){if(!FID)throw {code:'unavailable'};return fref().collection(n)}

export function set_unsubs(v) { unsubs = v; }
export function set_farmUnsub(v) { farmUnsub = v; }
export function set_started(v) { started = v; }
export function set_FARMS(v) { FARMS = v; }

export function init_firebase() { __fx.forEach(f => f()); }
