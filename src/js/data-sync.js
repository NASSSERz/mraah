import { auth, farmUnsub, fc, fref, fs, set_farmUnsub, set_started, set_unsubs, showLogin, started, unsubs } from './firebase.js';
import { $, BOX, BOXALIAS, FARM, FID, MEM, S, db, set_FARM, set_FID, set_MEM, set_db, store, toast, why } from './partners.js';
import { liveRender, render } from './finance-view.js';
import { H, HC } from './herd-core.js';
import { afterLogin, gateErr } from './auth.js';
import { setFarm } from './reconcile.js';

export function sub(col,key){unsubs.push(fc(col).onSnapshot(s=>{S[key]=s.docs.map(d=>{const o={id:d.id,...d.data()};if(BOXALIAS.includes(o.payer))o.payer=BOX;return o});S.loaded[key]=true;liveRender()},e=>{S.loaded[key]=true;$('#status').textContent='تعذر قراءة البيانات: '+(e&&e.code||'');render()}))}
export function startData(){
  set_db(fs);$('#status').textContent='';
  sub('expenses','exp');sub('income','inc');sub('withdrawals','wd');sub('credits','cr');
  Object.keys(HC).forEach(k=>unsubs.push(fc(HC[k]).onSnapshot(sn=>{H[k]=sn.docs.map(d=>({id:d.id,...d.data()}));H.loaded[k]=true;liveRender()},e=>{H.loaded[k]=true;$('#status').textContent=why(e&&e.code)+' (الحلال)';render()})));
}
export function stopData(){
  unsubs.forEach(f=>f());set_unsubs([]);if(farmUnsub){farmUnsub();set_farmUnsub(null)}set_started(false);
  set_FID(null);set_FARM(null);set_MEM([]);set_db(null);
  S.exp=[];S.inc=[];S.wd=[];S.cr=[];S.loaded={exp:false,inc:false,wd:false,cr:false};Object.keys(HC).forEach(k=>{H[k]=[];H.loaded[k]=false});
}
export function openFarm(id){
  stopData();set_FID(id);store('fid',id);
  set_farmUnsub(fref(id).onSnapshot(d=>{
    const u=auth.currentUser;if(!u)return;
    if(!d.exists||!(d.data().memberUids||[]).includes(u.uid)){toast('ما عاد عندك دخول على هذا المراح.',1);stopData();afterLogin(u);return}
    setFarm({id:d.id,...d.data()});showLogin(false);
    if(!started){set_started(true);startData()}
    liveRender();
  },e=>{stopData();const u=auth.currentUser;if(!u)return;if(e&&e.code==='permission-denied'){store('fid','');afterLogin(u)}else gateErr(e)}));
}
