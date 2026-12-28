import { FARMS, FP, FV, LF, auth, fc, fref, fs, lower, newMid, set_FARMS, showLogin, stamp, lastDoc, lastRef } from './firebase.js';
import { $, BOX, BOXALIAS, FARM, MEM, S, el, nOp, num, store, toast, why, ask } from './partners.js';
import { esc } from './export.js';
import { openFarm, stopData } from './data-sync.js';
import { H, HS, farmSp, spPick } from './herd-core.js';
import { closeSheet, head, nextSheet, showSheet } from './sheets.js';
import { render } from './finance-view.js';
import { leaveCat, renderHerd } from './herd-ui.js';
import { pushBye } from './push.js';

const __fx = [];
/* ---- شاشات الدخول والتسجيل ---- */
export function authErr(c){return /email-already-in-use/.test(c)?'هذا البريد الإلكتروني مسجّل مسبقًا. سجّل الدخول.':/weak-password/.test(c)?'كلمة السر ضعيفة، اجعلها 6 أحرف أو أكثر.':/invalid-email/.test(c)?'البريد الإلكتروني غير صحيح.':/invalid|wrong|user-not-found|credential/.test(c)?'البريد الإلكتروني أو كلمة السر غير صحيحة.':/too-many/.test(c)?'محاولات كثيرة. انتظر بضع دقائق ثم أعد المحاولة.':/network/.test(c)?'لا يوجد اتصال بالإنترنت.':/operation-not-allowed/.test(c)?'التسجيل مغلق حاليًا.':'تعذّر إتمام العملية ('+c+').'}
export function viewLogin(mode){
  mode=mode||'in';
  const IM='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>',IL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><path d="M12 14.5v2"/></svg>',IEo='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/></svg>',IEs='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.7M6.6 6.7C4 8.4 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  LF.innerHTML='<div class="emb"><img src="emblem.png" alt="" decoding="async"></div><h2 class="wm wimg"><img src="wordmark.png" alt="حلالي" decoding="async"></h2>'+'<p>'+(mode==='up'?'أنشئ حسابك وسجّل حلالك من أول يوم':mode==='reset'?'اكتب بريدك الإلكتروني لنرسل لك رابط تغيير كلمة السر':'إدارة الحلال والمصروفات والشركاء')+'</p>'+
    '<div class="lcard"><label class="fl0" for="em">البريد الإلكتروني</label><div class="fld"><span class="fi">'+IM+'</span><input id="em" type="email" name="email" autocomplete="username" placeholder="اكتب بريدك الإلكتروني" inputmode="email" autocapitalize="none" required></div>'+
    (mode==='reset'?'':'<label class="fl0" for="pw">كلمة السر</label><div class="fld"><span class="fi">'+IL+'</span><input id="pw" type="password" name="password" autocomplete="'+(mode==='up'?'new-password':'current-password')+'" placeholder="'+(mode==='up'?'6 أحرف على الأقل':'اكتب كلمة السر')+'" minlength="6" required><button type="button" class="eye" aria-label="إظهار كلمة السر">'+IEs+'</button></div>')+
    (mode==='in'?'<button type="button" class="lnk sm" data-m="reset">نسيت كلمة السر؟</button>':'')+
    '<button type="submit" id="lbtn">'+(mode==='up'?'إنشاء الحساب':mode==='reset'?'أرسل رابط الاسترجاع':'دخول')+'</button><div class="er" id="ler"></div><div class="ok" id="lok"></div></div>'+
    (mode==='in'?'<div class="alt">ليس لديك حساب؟ <button type="button" class="lnk" data-m="up">أنشئ حسابًا</button></div>':'<button type="button" class="lnk" data-m="in">العودة إلى تسجيل الدخول</button>');
  {const ey=LF.querySelector('.eye');if(ey)ey.onclick=()=>{const p=$('#pw'),sh=p.type==='password';p.type=sh?'text':'password';ey.innerHTML=sh?IEo:IEs;ey.setAttribute('aria-label',sh?'إخفاء كلمة السر':'إظهار كلمة السر')}}
  LF.querySelectorAll('.lnk').forEach(b=>b.onclick=()=>viewLogin(b.dataset.m));
  LF.onsubmit=async e=>{e.preventDefault();const er=$('#ler'),ok=$('#lok'),b=$('#lbtn'),em=$('#em').value.trim();er.textContent='';ok.textContent='';b.disabled=true;
    try{
      if(mode==='reset'){await auth.sendPasswordResetEmail(em);ok.textContent='أرسلنا رابطًا إلى بريدك الإلكتروني، افتحه لتغيير كلمة السر.'}
      else if(mode==='up'){const r=await auth.createUserWithEmailAndPassword(em,$('#pw').value);try{await r.user.sendEmailVerification()}catch(x){}}
      else await auth.signInWithEmailAndPassword(em,$('#pw').value);
    }catch(x){er.textContent=authErr(x&&x.code||'')}
    b.disabled=false};
  showLogin(true);
}
export function gateErr(e){
  LF.innerHTML='<div class="lg warn">⚠️</div><h2>تعذر التحميل</h2><p>'+esc(why(e&&e.code))+'</p><button type="button" id="gr">إعادة المحاولة</button><button type="button" class="lnk" id="go">تسجيل الخروج</button>';
  LF.onsubmit=e=>e.preventDefault();$('#gr').onclick=()=>auth.currentUser&&afterLogin(auth.currentUser);$('#go').onclick=()=>auth.signOut();showLogin(true);
}
export async function afterLogin(u){
  LF.innerHTML='<div class="emb"><img src="emblem.png" alt="" decoding="async"></div><h2 class="wm wimg"><img src="wordmark.png" alt="حلالي" decoding="async"></h2><p class="ldp"><span class="spn"></span>جارٍ التحميل…</p>';LF.onsubmit=e=>e.preventDefault();showLogin(true);
  const em=lower(u.email);let farms=[],invs=[];
  try{farms=(await fs.collection('farms').where('memberUids','array-contains',u.uid).get()).docs.map(d=>({id:d.id,...d.data()}))}catch(e){return gateErr(e)}
  try{if(em)invs=(await fs.collection('farms').where('inviteEmails','array-contains',em).get()).docs.map(d=>({id:d.id,...d.data()})).filter(f=>!(f.memberUids||[]).includes(u.uid))}catch(e){}
  set_FARMS(farms);
  if(invs.length)return viewInvites(u,invs);
  if(!farms.length)return viewCreate(u);
  const last=store('fid'),f=farms.find(x=>x.id===last)||farms[0];openFarm(f.id);
}
export function viewInvites(u,invs){
  const verified=u.emailVerified;
  LF.innerHTML='<div class="lg">🤝</div><h2>لديك دعوة</h2><p>'+(verified?'اختر المراح الذي تريد الانضمام إليه شريكًا.':'قبل الانضمام، أكّد بريدك الإلكتروني من الرابط المرسل إليك، ثم اضغط "تم التأكيد".')+'</p><div id="ivl"></div><div class="er" id="ler"></div><div class="ok" id="lok"></div>'+
    (verified?'':'<button type="button" id="vr">تم التأكيد</button><button type="button" class="lnk" id="vs">إعادة إرسال رابط التأكيد</button>')+
    '<button type="button" class="lnk" id="sk">'+(FARMS.length?'تخطَّ وافتح مراحي':'أنشئ مراحًا جديدًا بدلًا من ذلك')+'</button><button type="button" class="lnk" id="go">تسجيل الخروج</button>';
  LF.onsubmit=e=>e.preventDefault();
  const l=$('#ivl'),er=$('#ler');
  invs.forEach(f=>{const mid=(f.pendingInvites||{})[lower(u.email)],me=(f.members||{})[mid]||{};
    const b=el('button','fl');b.type='button';b.append(el('span',null,'🐑 '+(f.name||'مراح')+(me.share!=null?'، حصتك '+me.share+'%':'')));b.disabled=!verified;
    b.onclick=async()=>{er.textContent='';b.disabled=true;
      try{await fref(f.id).update(new FP('members',mid,'uid'),u.uid,new FP('pendingInvites',lower(u.email)),FV.delete(),'memberUids',FV.arrayUnion(u.uid),'inviteEmails',FV.arrayRemove(lower(u.email)));store('fid',f.id);afterLogin(u)}
      catch(x){er.textContent=why(x&&x.code);b.disabled=false}};l.append(b)});
  if(!verified){
    $('#vr').onclick=async()=>{er.textContent='';try{await u.reload();await u.getIdToken(true);const v=auth.currentUser;if(v.emailVerified)afterLogin(v);else er.textContent='لم يُؤكَّد البريد الإلكتروني بعد. افتح الرابط المرسل إليك (وتحقق من البريد غير المرغوب).'}catch(x){er.textContent=why(x&&x.code)}};
    $('#vs').onclick=async()=>{try{await u.sendEmailVerification();$('#lok').textContent='أرسلنا الرابط.'}catch(x){er.textContent=authErr(x&&x.code||'')}}}
  $('#sk').onclick=()=>{if(FARMS.length){const f=FARMS.find(x=>x.id===store('fid'))||FARMS[0];openFarm(f.id)}else viewCreate(u,true)};
  $('#go').onclick=()=>auth.signOut();
  showLogin(true);
}
export function viewCreate(u,back){
  LF.innerHTML='<div class="emb sm"><img src="emblem.png" alt=""></div><h2>ابدأ مراحك</h2><p>يبدأ المراح فارغًا، ويمكنك إضافة شركائك لاحقًا من الإعدادات.</p>'+
    '<input id="fn" class="rtl" type="text" placeholder="اسم المراح أو اسمك" required maxlength="60"><input id="mn" class="rtl" type="text" placeholder="اسمك" required maxlength="40">'+
    '<span class="sl">ما نوع الحلال لديك؟ يمكنك اختيار أكثر من نوع.</span><div id="spk"></div>'+
    '<button type="submit" id="lbtn">إنشاء المراح</button><div class="er" id="ler"></div>'+
    ((FARMS.length||back)?'<button type="button" class="lnk" id="bk">رجوع</button>':'')+'<button type="button" class="lnk" id="go">تسجيل الخروج</button>';
  $('#go').onclick=()=>auth.signOut();if($('#bk'))$('#bk').onclick=()=>afterLogin(u);
  const sps=['غنم'];spPick($('#spk'),sps,true);
  LF.onsubmit=async e=>{e.preventDefault();const er=$('#ler'),b=$('#lbtn'),name=$('#fn').value.trim(),me=$('#mn').value.trim();
    if(!name||!me){er.textContent='اكتب اسم المراح واسمك.';return}
    b.disabled=true;er.textContent='';
    try{const ref=fs.collection('farms').doc(),mid=newMid();
      await ref.set({name,species:sps.slice(),ownerUid:u.uid,plan:'free',createdAt:Date.now(),members:{[mid]:{name:me,email:lower(u.email),uid:u.uid,share:100,role:'owner',order:0}},memberUids:[u.uid],pendingInvites:{},inviteEmails:[]});
      FARMS.push({id:ref.id});openFarm(ref.id)}
    catch(x){er.textContent=why(x&&x.code);b.disabled=false}};
  showLogin(true);
}

/* ---- إعدادات المراح والشركاء ---- */
export const isOwner=()=>!!(FARM&&auth.currentUser&&FARM.ownerUid===auth.currentUser.uid);
export const myMember=()=>MEM.find(m=>auth.currentUser&&m.uid===auth.currentUser.uid);
export const hasRecs=id=>S.exp.some(e=>e.payer===id)||S.wd.some(e=>e.payer===id)||S.inc.some(e=>e.payer===id);
export function openFarmSettings(){
  if(!FARM)return;
  const own=isOwner(),f=el('div');f.append(head('المراح والشركاء'));
  const q=s=>f.querySelector(s),box=el('div');f.append(box);
  const nameL=el('label',null,'اسم المراح'),nameI=el('input');nameI.type='text';nameI.value=FARM.name||'';nameI.disabled=!own;nameI.maxLength=60;
  box.append(nameL,nameI);
  const spv=farmSp().slice(),spb=el('div');box.append(el('label',null,'أنواع الحلال'),spb);spPick(spb,spv,true);if(!own)spb.querySelectorAll('button').forEach(b=>b.disabled=true);
  const wr=el('div','row2');const w1=el('div'),w2=el('div');const wi=el('input'),wc=el('input');
  [wi,wc].forEach(x=>{x.type='text';x.inputMode='numeric';x.disabled=!own});wi.value=FARM.weanDays||60;wc.value=FARM.weanCamel||300;
  w1.append(el('label',null,'عمر الفطام: غنم وماعز (يوم)'),wi);w2.append(el('label',null,'عمر الفطام: إبل (يوم)'),wc);wr.append(w1,w2);box.append(wr);
  box.append(el('label',null,'الشركاء وحصصهم (%)'));
  const list=el('div');box.append(list);const inputs={},names={};
  // إذا غيّر حصة شريك، الباقي من 100 يتوزع على الباقين بنفس نسبهم
  const rebalance=id=>{const act=MEM.filter(x=>!x.disabled&&x.id!==id);if(!act.length)return;
    let v=num(inputs[id].value);if(!(v>=0))return;if(v>100){v=100;inputs[id].value=100}
    const rest=Math.round((100-v)*100)/100,cur=act.map(x=>Math.max(0,num(inputs[x.id].value)||0)),cs=cur.reduce((a,b)=>a+b,0);
    let used=0;act.forEach((x,k)=>{let p=k===act.length-1?Math.round((rest-used)*100)/100:Math.round((cs>0?cur[k]/cs*rest:rest/act.length)*100)/100;used+=p;inputs[x.id].value=p})};
  MEM.forEach(m=>{const r=el('div','mem'),nm=el('div','nm');
    const st=m.disabled?'موقوف':m.uid?(m.role==='owner'?'المالك':'شريك'):'لم يسجّل بعد';
    if(own){const ni=el('input','mnm');ni.type='text';ni.value=m.name||'';ni.maxLength=40;ni.placeholder='اسم الشريك';ni.setAttribute('aria-label','اسم '+(m.name||'الشريك'));names[m.id]=ni;nm.append(ni)}
    else nm.append(el('b',null,m.name||'—'));
    nm.append(el('small',null,st+'، '+(m.email||'بلا بريد إلكتروني')));
    if(own&&!m.uid&&!m.disabled){const eb=el('button','emlnk',m.email?'✉️ تغيير البريد الإلكتروني':'✉️ أضف بريده الإلكتروني ليتمكن من الدخول');eb.type='button';
      eb.onclick=()=>{if(nm.querySelector('.emrow'))return;eb.remove();const rw=el('div','emrow');const ei=el('input');ei.type='email';ei.inputMode='email';ei.autocomplete='off';ei.autocapitalize='none';ei.placeholder='name@gmail.com';ei.style.direction='ltr';ei.value=m.email||'';
        const ok=el('button','save','أرسل الدعوة');ok.type='button';const ee=el('div','err');
        ok.onclick=async()=>{ee.textContent='';const em=lower(ei.value);
          if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){ee.textContent='البريد الإلكتروني غير صحيح.';return}
          if(MEM.some(x=>x.id!==m.id&&lower(x.email)===em)){ee.textContent='هذا البريد الإلكتروني مسجّل لشريك آخر.';return}
          const args=['members.'+m.id+'.email',em];const old=lower(m.email||'');
          if(old&&old!==em&&(FARM.pendingInvites||{})[old])args.push(new FP('pendingInvites',old),FV.delete());
          args.push(new FP('pendingInvites',em),m.id);
          ok.disabled=true;try{await fref().update(...args);if(old&&old!==em)await fref().update('inviteEmails',FV.arrayRemove(old));await fref().update('inviteEmails',FV.arrayUnion(em));
            toast('تم ✓');nextSheet(()=>inviteNote(m.name||'الشريك',em))}catch(x){ee.textContent=why(x&&x.code)}ok.disabled=false};
        rw.append(ei,ee,ok);nm.append(rw);ei.focus()};nm.append(eb)}
    const i=el('input');i.type='text';i.inputMode='decimal';i.value=m.share!=null?m.share:'';i.disabled=!own||!!m.disabled;inputs[m.id]=i;r.append(nm,i);
    if(own&&!m.disabled)i.addEventListener('input',()=>rebalance(m.id));
    if(own&&m.role!=='owner'){const x=el('button','chip','✕');x.type='button';x.setAttribute('aria-label','حذف الشريك');x.onclick=()=>removeMember(m);r.append(x)}
    else if(own){const sp=el('span','chip');sp.style.visibility='hidden';sp.textContent='✕';r.append(sp)}
    list.append(r)});
  const er=el('div','err');
  if(own){
    const sv=el('button','save','حفظ الإعدادات');sv.type='button';
    sv.onclick=async()=>{er.textContent='';const nm=nameI.value.trim();if(!nm){er.textContent='اكتب اسم المراح.';return}
      const sh={};let tot=0;for(const m of MEM){const v=num(inputs[m.id].value);if(!(v>=0)){er.textContent='حصة '+m.name+' يجب أن تكون رقمًا.';return}sh[m.id]=Math.round(v*100)/100;tot+=sh[m.id]}
      if(Math.abs(tot-100)>0.01){er.textContent='يجب أن يكون مجموع الحصص 100٪ (حاليًا '+Math.round(tot*100)/100+'٪).';return}
      for(const m of MEM){if(names[m.id]&&!names[m.id].value.trim()){er.textContent='اكتب اسم كل شريك.';return}}
      const wd=Math.round(num(wi.value)),wcm=Math.round(num(wc.value));if(!(wd>=7&&wd<=400)||!(wcm>=30&&wcm<=800)){er.textContent='يجب أن يكون عمر الفطام رقمًا بالأيام (غنم 7 إلى 400، إبل 30 إلى 800).';return}
      const upd={name:nm,species:spv.slice(),weanDays:wd,weanCamel:wcm};MEM.forEach(m=>{upd['members.'+m.id+'.share']=sh[m.id];if(names[m.id])upd['members.'+m.id+'.name']=names[m.id].value.trim()});
      sv.disabled=true;try{await fref().update(upd);toast('تم الحفظ ✓');closeSheet()}catch(x){er.textContent=why(x&&x.code)}sv.disabled=false};
    box.append(er,sv);
    // دعوة شريك
    box.append(el('label',null,'إضافة شريك'));
    const pn1=el('input');pn1.type='text';pn1.placeholder='اسم الشريك';pn1.maxLength=40;
    const pe=el('input');pe.type='text';pe.inputMode='email';pe.autocomplete='off';pe.placeholder='بريده الإلكتروني (للدخول إلى التطبيق)';pe.style.direction='ltr';pe.autocapitalize='none';
    const ib=el('button','save alt','➕ أضف الشريك');ib.type='button';const ie=el('div','err');
    ib.onclick=async()=>{ie.textContent='';const nm=pn1.value.trim(),em=lower(pe.value);
      if(!nm){ie.textContent='اكتب اسم الشريك.';return}
      if(em&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){ie.textContent='البريد الإلكتروني غير صحيح.';return}
      if(em&&MEM.some(m=>lower(m.email)===em)){ie.textContent='هذا البريد الإلكتروني مسجّل لأحد الشركاء.';return}
      const mid=newMid(),n=MEM.length+1,eq=Math.floor(10000/n)/100;
      const upd={['members.'+mid]:{name:nm,email:em,uid:null,share:Math.round((100-eq*(n-1))*100)/100,role:'partner',order:MEM.length}};
      MEM.forEach(m=>upd['members.'+m.id+'.share']=eq);
      ib.disabled=true;
      try{const args=[];Object.keys(upd).forEach(k=>args.push(k,upd[k]));
        if(em)args.push(new FP('pendingInvites',em),mid,'inviteEmails',FV.arrayUnion(em));
        await fref().update(...args);
        toast('تمت الإضافة ✓ وأصبحت الحصص متساوية، ويمكنك تعديلها.');closeSheet();
        if(em)setTimeout(()=>inviteNote(nm,em),300)}
      catch(x){ie.textContent=why(x&&x.code)}ib.disabled=false};
    box.append(pn1,pe,ie,ib);
    box.append(el('div','hint','إذا لم تُدخل بريدًا إلكترونيًا، يُضاف الشريك إلى الحسابات فقط ولا يدخل التطبيق. وإذا أدخلته، يسجّل في التطبيق بالبريد نفسه ويقبل الدعوة.'));
  }else box.append(el('div','hint','المالك وحده يستطيع تعديل الحصص وإضافة الشركاء.'));
  // استيراد البيانات القديمة
  if(own&&!FARM.importedAt){const ib=el('div');box.append(ib);
    fs.collection('expenses').limit(1).get().then(sn=>{if(sn.empty)return;const b=el('button','save alt','📥 استيراد بياناتي القديمة');b.type='button';b.onclick=()=>openImport();ib.append(b)}).catch(()=>{})}
  // تبديل وإنشاء ومغادرة
  if(FARMS.length>1){const b=el('button','save alt','🔁 تبديل المراح');b.type='button';b.onclick=()=>{closeSheet();const u=auth.currentUser;stopData();afterLoginPick(u)};box.append(b)}
  const nb=el('button','save alt','➕ إنشاء مراح جديد');nb.type='button';nb.onclick=()=>{closeSheet();const u=auth.currentUser;stopData();viewCreate(u,true)};box.append(nb);
  if(!own){const lb=el('button','act danger','🚪 مغادرة المراح');lb.type='button';lb.onclick=async()=>{if(!await ask('مغادرة "'+(FARM.name||'')+'"؟ تبقى بياناتك المسجلة لدى الشركاء، ولا يمكنك العودة إلا بدعوة جديدة.'))return;await pushBye(true);
    try{await fref().update({memberUids:FV.arrayRemove(auth.currentUser.uid)});store('fid','');closeSheet()}catch(x){toast(why(x&&x.code),1)}};box.append(lb)}
  showSheet(f,true);
}
export async function afterLoginPick(u){
  LF.innerHTML='<div class="emb sm"><img src="emblem.png" alt=""></div><h2>اختر المراح</h2><div id="fl2"></div><button type="button" class="lnk" id="go">تسجيل الخروج</button>';LF.onsubmit=e=>e.preventDefault();
  FARMS.forEach(f=>{const b=el('button','fl');b.type='button';b.append(el('span',null,'🐑 '+(f.name||'مراح')));b.onclick=()=>openFarm(f.id);$('#fl2').append(b)});
  $('#go').onclick=()=>auth.signOut();showLogin(true);
}
export function inviteNote(nm,em){
  const f=el('div');f.append(head('إرسال الدعوة إلى '+nm));
  f.append(el('p','hint','اطلب من '+nm+' فتح رابط التطبيق وإنشاء حساب جديد بالبريد الإلكتروني '+em+'، وسيجد الدعوة بانتظاره.'));
  const b=el('button','save','📤 مشاركة الرابط');b.type='button';
  b.onclick=async()=>{const t='انضم إلى مراح "'+(FARM.name||'')+'" في تطبيق حلالي. سجّل بالبريد الإلكتروني '+em+':\n'+location.origin+location.pathname;
    try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);toast('تم نسخ الرابط ✓')}}catch(e){}};
  f.append(b);showSheet(f);
}
export async function removeMember(m){
  if(hasRecs(m.id)||H.he.some(h=>h.payer===m.id)||H.it.some(i=>i.payer===m.id)){
    if(!await ask(m.name+' لديه عمليات مسجلة، لذا لا يمكن حذفه حفاظًا على صحة الحسابات. هل تريد إيقاف دخوله إلى المراح بدلًا من ذلك؟ (يمكنك جعل حصته 0)'))return;
    const args=['members.'+m.id+'.disabled',true];if(m.uid)args.push('memberUids',FV.arrayRemove(m.uid));
    if(m.email&&(FARM.pendingInvites||{})[lower(m.email)])args.push(new FP('pendingInvites',lower(m.email)),FV.delete(),'inviteEmails',FV.arrayRemove(lower(m.email)));
    try{await fref().update(...args);toast('تم إيقاف دخوله');closeSheet()}catch(x){toast(why(x&&x.code),1)}return}
  if(!await ask('حذف '+m.name+' من الشركاء؟ ستُوزَّع حصته على البقية بالنسب نفسها.'))return;
  const rest=MEM.filter(x=>x.id!==m.id),rs=rest.reduce((s,x)=>s+(+x.share||0),0);
  const args=['members.'+m.id,FV.delete()];
  rest.forEach((x,i)=>{const v=rs>0?Math.round((+x.share||0)/rs*10000)/100:Math.round(10000/rest.length)/100;args.push('members.'+x.id+'.share',v)});
  if(m.uid)args.push('memberUids',FV.arrayRemove(m.uid));
  if(m.email&&(FARM.pendingInvites||{})[lower(m.email)])args.push(new FP('pendingInvites',lower(m.email)),FV.delete(),'inviteEmails',FV.arrayRemove(lower(m.email)));
  try{await fref().update(...args);toast('تم الحذف');closeSheet()}catch(x){toast(why(x&&x.code),1)}
}
export function openImport(){
  const f=el('div');f.append(head('استيراد البيانات القديمة'));
  f.append(el('p','hint','سننسخ جميع بياناتك القديمة (المصروفات والمبيعات والسحوبات والحلال) إلى هذا المراح، ولن تُحذف البيانات القديمة. حدّد الشريك المقابل لكل اسم قديم:'));
  const names=['ناصر','عبدالعزيز'],sels={};
  names.forEach(n=>{const r=el('div','mem');r.append(el('div','nm',n));const s=el('select');s.append(new Option('— اختر —',''));MEM.forEach(m=>s.append(new Option(m.name,m.id)));
    const g=MEM.find(m=>(m.name||'').replace(/\s/g,'').includes(n));if(g)s.value=g.id;sels[n]=s;r.append(s);f.append(r)});
  f.append(el('div','hint','إذا لم يكن شريكك موجودًا، فأضفه أولًا من "المراح والشركاء" (حتى لو لم يسجّل في التطبيق بعد)، ثم عُد إلى هنا.'));
  const er=el('div','err'),b=el('button','save','📥 ابدأ الاستيراد');b.type='button';
  b.onclick=async()=>{const map={};for(const n of names){if(!sels[n].value){er.textContent='حدّد الشريك المقابل للاسم '+n+'.';return}map[n]=sels[n].value}
    if(new Set(Object.values(map)).size<names.length){er.textContent='يجب أن يقابل كل اسم شريكًا مختلفًا.';return}
    if((S.exp.length||S.inc.length||S.wd.length)&&!await ask('في المراح عمليات مسجلة، وسيضيف الاستيراد البيانات القديمة إليها. هل تريد المتابعة؟'))return;
    b.disabled=true;er.textContent='';b.textContent='جارٍ الاستيراد…';
    try{const n=await importOld(map);toast('تم الاستيراد: '+nOp(n)+' ✓');closeSheet()}catch(x){er.textContent=why(x&&x.code);b.disabled=false;b.textContent='ابدأ الاستيراد'}};
  f.append(er,b);showSheet(f,true);
}
export async function importOld(map){
  const cols=['expenses','income','withdrawals','animals','groups','health','breeding','weights','items'],ops=[];
  for(const c of cols){const sn=await fs.collection(c).get();sn.docs.forEach(d=>{const x={...d.data()};
    if(typeof x.payer==='string'){const p=x.payer;x.payer=BOXALIAS.includes(p)?BOX:p==='AN'?'ALL':(map[p]||p)}ops.push([c,d.id,x])})}
  for(let i=0;i<ops.length;i+=400){const b=fs.batch();ops.slice(i,i+400).forEach(([c,id,x])=>b.set(fc(c).doc(id),stamp(c,x)));const lt=lastDoc(ops.slice(i,i+400).map(o=>o[0]));if(lt)b.set(lastRef(),lt,{merge:true});await b.commit()}
  await fref().update({importedAt:Date.now()});
  return ops.length;
}
__fx.push(()=>{auth.onAuthStateChanged(u=>{
  stopData();render();
  if(!u){viewLogin('in');return}
  afterLogin(u);
});});
__fx.push(()=>{$('#out').onclick=async ()=>{if(await ask('تسجيل الخروج؟')){await pushBye();auth.signOut()}};});
__fx.push(()=>{if('serviceWorker' in navigator){const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(rg=>{rg.update();document.addEventListener('visibilitychange',()=>{if(!document.hidden)rg.update()})}).catch(()=>{});
  // أول ما تنزل نسخة جديدة نعيد تحميل الصفحة مرة وحدة عشان التعديلات تبان على طول
  let rl=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||rl)return;rl=true;location.reload()})}});

// نقيس ارتفاع الشريط العلوي الثابت عشان المحتوى يبدأ تحته، ونضيف ظل خفيف إذا نزلت
__fx.push(()=>{(function(){const R=document.documentElement,tbs=()=>[...document.querySelectorAll('.hd .topbar')];
  const sync=()=>{const t=tbs().find(x=>x.offsetHeight>0);if(t)R.style.setProperty('--tbh',Math.ceil(t.offsetHeight)+'px')};
  const scr=()=>{const y=window.scrollY>4;tbs().forEach(t=>t.classList.toggle('scr',y))};
  try{const ro=new ResizeObserver(sync);tbs().forEach(t=>ro.observe(t))}catch(e){}
  addEventListener('resize',sync);addEventListener('scroll',scr,{passive:true});addEventListener('load',sync);addEventListener('pageshow',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});try{document.fonts&&document.fonts.ready.then(sync)}catch(e){}[100,300,800,1500,3000].forEach(t=>setTimeout(sync,t));sync();
})();});

// منع التكبير بالإصبعين والضغط المزدوج في آيفون
__fx.push(()=>{['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));});
__fx.push(()=>{document.addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1)e.preventDefault()},{passive:false});});

// زر رجوع في الشريط العلوي للصفحات الفرعية (مثل آيفون)
__fx.push(()=>{(function(){const t=document.getElementById('hTtl');const tb=t&&t.closest('.topbar');if(!tb||tb.querySelector('.tbk'))return;const b=document.createElement('button');b.type='button';b.className='tbk';b.setAttribute('aria-label','رجوع');b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';b.onclick=()=>leaveCat();tb.prepend(b)})();});

export function init_auth() { __fx.forEach(f => f()); }
