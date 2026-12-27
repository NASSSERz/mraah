import { auth, farmUnsub, fc, fref, fs, set_farmUnsub, set_started, set_unsubs, showLogin, started, unsubs } from './firebase.js';
import { $, BOX, BOXALIAS, FARM, FID, MEM, S, db, set_FARM, set_FID, set_MEM, set_db, store, toast, why } from './partners.js';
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

export function sub(col,key){unsubs.push(fc(col).onSnapshot(s=>{S[key]=s.docs.map(d=>{const o={id:d.id,...d.data()};if(BOXALIAS.includes(o.payer))o.payer=BOX;return o});S.loaded[key]=true;liveRender();reveal()},e=>{S.loaded[key]=true;$('#status').textContent='تعذّر قراءة البيانات: '+(e&&e.code||'');render()}))}
export function startData(){
  set_db(fs);$('#status').textContent='';
  sub('expenses','exp');sub('income','inc');sub('withdrawals','wd');sub('credits','cr');
  Object.keys(HC).forEach(k=>unsubs.push(fc(HC[k]).onSnapshot(sn=>{H[k]=sn.docs.map(d=>({id:d.id,...d.data()}));H.loaded[k]=true;liveRender();reveal()},e=>{H.loaded[k]=true;$('#status').textContent=why(e&&e.code)+' (الحلال)';render()})));
}
export function stopData(){
  clearTimeout(hold);hold=0;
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
