import { vaccCalendar } from './vcal.js';
import { stepper } from './flair.js';
import { svgOf } from './icons.js';
import { H, HKI, HKINDS, HS, SXI, aById, addDays, alabel, alive, breedList, chipRow, chipsInto, commit, dayDiff, emptyArt, gById, groupChips, lastWeights, mkSheet, nDay, nid, payerList, payerPick, openWean, pregOf, spArt, spOf, spPick, targetLabel, today, val, weanLeft } from './herd-core.js';
import { vOf, vState, vWarn, vaccProgram } from './vaccines.js';
import { openBatch } from './batch.js';
import { openBulk } from './bulk.js';
import { penFeedCard } from './feed-pens.js';
import { sireReport } from './smart-search.js';
import { canon, namePick, photoField, picBtn, picOf, qf, stockOps, usedTxt } from './names.js';
import { breedPick, doseField, doseTxt, headField, headsField, heldTxt, listField, moreMeds, openList, wdField, wdPenWarn, wdWarn, whoField } from './lists.js';
import { BOX, S, el, fmt, isPhone, nHd, num, splitAmt, store, toast, why, ask, notice, solo } from './partners.js';
import { closeSheet, nextSheet, showSheet } from './sheets.js';
import { TI, openAnimalPage, spList } from './herd-features.js';
import { dstr, renderHerd } from './herd-ui.js';
import { esc } from './export.js';
import { agMid, ageClassField, colorChips } from './herd-extra.js';

/* ---------- sale ---------- */
export function openSale(pre){
  const st={sel:new Set(pre),pm:'head',mode:'tag',gid:'',cr:false};
  const f=mkSheet('بيع حلال',`
<div class="seg" id="sm"><button type="button" data-m="tag">رؤوس بأرقامها</button><button type="button" data-m="grp">من عدد الحظيرة</button></div>
<div id="bx1"><label for="hds">الرؤوس المباعة</label><button id="hds"></button><div class="hint" id="cn"></div></div>
<div id="bx2" style="display:none"><label>الحظيرة</label><div class="chips" id="gg"></div><label for="gn">العدد المباع</label><input id="gn" type="text" inputmode="numeric" class="hsr" size="1" placeholder="0"></div>
<div class="seg" id="pm"><button type="button" data-p="head">سعر الرأس</button><button type="button" data-p="tot">الإجمالي</button></div>
<label for="am" id="aml">سعر الرأس</label><input id="am" class="big-in" type="text" inputmode="decimal" placeholder="0" size="1"><div class="hint" id="ah"></div>
<label for="by">المشتري / التفاصيل</label><input id="by" type="text" size="1" placeholder="مثال: بيع بربر">
<label for="dt">التاريخ</label><input id="dt" type="date">
<label>طريقة الدفع</label><div class="seg" id="cm"><button type="button" data-c="0">نقداً</button><button type="button" data-c="1">آجل</button></div>
<div id="cbx" style="display:none"><label for="pn">المدفوع الآن <small>(اختياري)</small></label><input id="pn" type="text" inputmode="decimal" placeholder="0" size="1"><label for="du">تاريخ الاستحقاق <small>(اختياري)</small></label><input id="du" type="date"><div class="hint">يُسجَّل المبلغ في صفحة المالية ضمن تبويب الآجل، ويدخل الصندوق عند السداد.</div></div>
<div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ البيع</button>`);
  const q=s=>f.querySelector(s);q('#dt').value=today();
  const count=()=>st.mode==='tag'?st.sel.size:Math.floor(num(q('#gn').value))||0;
  const paint=()=>{q('#sm').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===st.mode)));
    q('#pm').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.p===st.pm)));
    q('#bx1').style.display=st.mode==='tag'?'block':'none';q('#bx2').style.display=st.mode==='grp'?'block':'none';
    const n=count(),a=num(q('#am').value);q('#aml').textContent=st.pm==='head'?'سعر الرأس الواحد':'المبلغ الإجمالي';
    q('#cn').textContent=st.mode==='tag'?(n?'المختار: '+nHd(n):''):'';
    q('#ah').textContent=a>0&&n?(st.pm==='head'?'الإجمالي '+fmt(a*n)+' لـ '+nHd(n):'سعر الرأس '+fmt(a/n)):''};
  q('#sm').querySelectorAll('button').forEach(b=>b.onclick=()=>{st.mode=b.dataset.m;paint()});
  q('#pm').querySelectorAll('button').forEach(b=>b.onclick=()=>{st.pm=b.dataset.p;paint()});
  q('#am').oninput=paint;q('#gn').oninput=paint;stepper(q('#gn'),0);
  const cpaint=()=>{q('#cm').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.c==='1')===st.cr)));q('#cbx').style.display=st.cr?'block':'none'};
  q('#cm').querySelectorAll('button').forEach(b=>b.onclick=()=>{st.cr=b.dataset.c==='1';cpaint()});cpaint();
  headsField(q('#hds'),st.sel,paint);
  listField(q('#gg'),{title:'الحظيرة',items:()=>H.gr.filter(g=>g.count>0).map(g=>({id:g.id,label:g.name,sub:nHd(+g.count)+' بدون أرقام'})),get:()=>st.gid,set:k=>{st.gid=k}});
  paint();
  q('#sv').onclick=async()=>{
    const er=q('#er');er.textContent='';const n=count(),a=num(q('#am').value);
    if(!n){er.textContent=st.mode==='tag'?'اختر رأساً واحداً على الأقل.':'اكتب العدد المباع.';return}
    if(!(a>0)){er.textContent='اكتب المبلغ.';return}
    {const d=q('#dt').value||today(),g=st.mode==='grp'?gById(st.gid):null,w=st.mode==='tag'?wdWarn([...st.sel],d):g?wdPenWarn(g,d):'';if(w&&!await ask(w+'. هل تريد متابعة البيع؟'))return}
    const total=st.pm==='head'?a*n:a,date=q('#dt').value||today(),now=Date.now(),iid=nid('x'),ops=[];
    let desc=val(f,'#by')||'بيع';
    if(st.mode==='tag'){
      const as=[...st.sel].map(aById).filter(Boolean);
      if(!val(f,'#by')){const br=[...new Set(as.map(x=>x.breed).filter(Boolean))].join(' و');desc='بيع '+nHd(n)+(br?' '+br:'')}
      if(as.length<=6&&as.every(x=>x.tag))desc+=' ('+as.map(x=>x.tag).join('، ')+')';
      ops.push(['income',iid,{date,desc,amount:Math.round(total),payer:BOX,createdAt:now,src:'herd',animals:[...st.sel]}]);
      as.forEach(x=>ops.push(['animals',x.id,{status:'مباع',saleId:iid,salePrice:Math.round(total/n),soldAt:date},true]));
    }else{
      const g=gById(st.gid);if(!g){er.textContent='اختر الحظيرة.';return}
      if(n>(+g.count||0)){er.textContent='العدد أكبر من الموجود في الحظيرة ('+g.count+').';return}
      desc=val(f,'#by')||('بيع '+n+' رأس من '+g.name);
      ops.push(['income',iid,{date,desc,amount:Math.round(total),payer:BOX,createdAt:now,src:'herd',animalsN:n}]);
      ops.push(['groups',g.id,{count:firebase.firestore.FieldValue.increment(-n)},true]);
    }
    if(st.cr){const io=ops.find(o=>o[0]==='income');if(io){const d0=io[2],paid=Math.min(Math.round(num(q('#pn').value)||0),d0.amount),party=val(f,'#by')||'مشتري';ops.splice(ops.indexOf(io),1);ops.push(['credits',iid,{type:'recv',party,total:d0.amount,date,due:q('#du').value||'',desc:d0.desc,src:'herd',animals:d0.animals||[],animalsN:d0.animalsN||0,createdAt:now}]);if(paid>0)ops.push(['income',iid+'p',{date,desc:'دفعة من '+party,amount:paid,payer:BOX,createdAt:now+1,src:'credit',creditId:iid}])}}
    q('#sv').disabled=true;
    try{await commit(ops);closeSheet();if(st.cr)toast('تم تسجيل البيع الآجل ✓')}catch(x){er.textContent=why(x&&x.code)}
    q('#sv').disabled=false};
  showSheet(f,true);
}

/* ---------- animal detail ---------- */
export function animalCost(a){
  let c=+a.buyPrice||0;
  H.he.forEach(h=>{if(h.cost>0&&h.target&&h.target.t==='ids'&&(h.target.ids||[]).includes(a.id))c+=h.cost/h.target.ids.length});
  return Math.round(c);
}
// خيارات الرأس: قائمة فوق صفحته. بعد أي خيار نرجع لنفس الصفحة والتبويب
export async function openAnimal(id,tab){
  const a=aById(id);if(!a)return;const live=a.status==='موجود',ram=a.purpose==='فحل';
  const ic=k=>svgOf(k);
  const del=async()=>{if(!await ask('حذف '+alabel(a)+'؟'))return;
    const ops=[['animals',a.id,null],...H.wt.filter(w=>w.animalId===a.id).map(w=>['weights',w.id,null])];
    const ex=(a.buyIds||[]).map(id=>S.exp.find(x=>x.id===id)).filter(Boolean);
    if(ex.length){const only=ex.every(x=>!Array.isArray(x.animals)||x.animals.length<=1);
      if(only){if(await ask('هل تريد حذف مصروف شراء هذا الرأس من المالية أيضاً؟ ('+fmt(ex.reduce((t,x)=>t+(+x.amount||0),0))+')'))ex.forEach(x=>ops.push(['expenses',x.id,null]))}
      else notice('ملاحظة: مصروف الشراء في المالية يشمل رؤوساً أخرى، لذا لن يُحذف. عدّله من المالية عند الحاجة.')}
    try{await commit(ops);toast('تم الحذف');return true}catch(x){notice(why(x&&x.code))}};
  const M=[live&&['sale','بيع','coin',()=>openSale([id])],['edit','تعديل','edit',()=>openEditAnimal(a)],(a.photo||a.pic)&&['nopic','حذف الصورة','image',async()=>{if(!await ask('حذف الصورة؟'))return;try{await commit([['animals',id,{photo:'',pic:0},true],...(a.pic?[['photos',id,null]]:[])])}catch(x){notice(why(x&&x.code))}}],live&&['kill','ذبح','knife',()=>openStatus(a,'مذبوح')],
    live&&weanLeft(a)!==null&&['wean','الفطام','sheep',()=>openWean(a)],
    live&&a.sex==='ذكر'&&['ram','تفحيل','rings',async()=>{try{await commit([['animals',id,{purpose:ram?'':'فحل'},true]]);toast(ram?'أُلغي التفحيل ✓':'أصبح فحلاً ✓')}catch(x){notice(why(x&&x.code))}},{on:ram}],
    live&&['adhi',a.adhi?'إزالة علامة الأضحية':'علامة أضحية','tag',async()=>{try{await commit([['animals',id,{adhi:!a.adhi},true]]);toast(a.adhi?'أُزيلت علامة الأضحية ✓':'أُضيفت علامة الأضحية ✓')}catch(x){notice(why(x&&x.code))}},{on:!!a.adhi}],
    live&&['dead','نفوق','broken',()=>openStatus(a,'نافق'),{cls:'bad'}],['del','حذف','trash',del,{cls:'bad'}]].filter(Boolean);
  const v=await openList({title:alabel(a),menu:true,items:M.map(m=>({id:m[0],label:m[1],icon:ic(m[2]),...(m[4]||{})}))});const m=M.find(x=>x[0]===v);if(!m)return;
  // هذي تسأل فوق الصفحة وهي مفتوحة، وبعدها نحدّثها أو نسكّرها إذا انحذف الرأس
  if(['ram','adhi','wean','nopic','del'].includes(v)){const gone=await m[3]();gone===true?closeSheet():nextSheet(()=>openAnimalPage(id,tab),'same');return}
  nextSheet(()=>{window.__fullSheet=true;try{m[3]()}finally{window.__fullSheet=false}});window.__retAnimal=id;window.__retTab=tab||null;
}
export function openStatus(a,s){
  const f=mkSheet(s==='مذبوح'?'ذبح '+alabel(a):'نفوق '+alabel(a),`<div class="hint vwn" id="wn" role="status"></div><label for="dt">التاريخ</label><input id="dt" type="date">
${s==='مذبوح'?'<label for="am">مبلغ الذبيحة <small>(اختياري، يضاف كدخل في المالية)</small></label><input id="am" class="big-in" type="text" inputmode="decimal" placeholder="0" size="1"><label for="ds">التفاصيل</label><input id="ds" type="text" size="1" value="ذبيحة">':''}
<label for="nt">ملاحظة / السبب</label><input id="nt" type="text" size="1">
<div class="err" id="er"></div><button class="save" id="sv" type="button">تأكيد</button>`);
  const q=x=>f.querySelector(x);q('#dt').value=today();
  const wn=()=>s==='مذبوح'?wdWarn([a.id],q('#dt').value||today()):'',wp=()=>{q('#wn').textContent=wn()};q('#dt').onchange=wp;wp();
  q('#sv').onclick=async()=>{if(wn()&&!await ask(wn()+'. هل تريد متابعة الذبح؟'))return;const date=q('#dt').value||today(),ops=[['animals',a.id,{status:s,endAt:date,endNote:val(f,'#nt')},true]];
    if(s==='مذبوح'){const am=num(q('#am').value);if(am>0){const iid=nid('x');ops.push(['income',iid,{date,desc:val(f,'#ds')||'ذبيحة',amount:am,payer:BOX,createdAt:Date.now(),src:'herd',animals:[a.id]}]);ops[0][2].saleId=iid;ops[0][2].salePrice=am}}
    q('#sv').disabled=true;try{await commit(ops);closeSheet()}catch(x){q('#er').textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f);
}
export function openEditAnimal(a){
  const st={sex:a.sex,grp:a.groupId||'',status:a.status,sp:[spOf(a)],color:a.color||'',ac:a.ageEst?(a.ageClass||''):''};
  const f=mkSheet('تعديل '+alabel(a),`<div class="row2"><div><label for="tg">رقم الوسم</label><input id="tg" type="text" size="1"></div><div><label for="nm">الاسم</label><input id="nm" type="text" size="1"></div></div>
<label>لون الوسم</label><div id="tcl"></div>
<label for="t2">الرقم الثانوي <small>(اختياري، مثل رقم الوزارة)</small></label><input id="t2" type="text" size="1" placeholder="Ma-123456" dir="ltr">
<label>النوع</label><div id="spk"></div>
<label>الجنس</label><div class="seg" id="sx"><button type="button" data-s="أنثى">أنثى</button><button type="button" data-s="ذكر">ذكر</button></div>
<label for="br">السلالة</label><input id="br" type="text" list="brl" size="1"><datalist id="brl"></datalist>
<label for="bd">تاريخ الولادة <small>(اختياري)</small></label><input id="bd" type="date"><div id="acb"></div>
<label>الحظيرة</label><div class="chips" id="gp"></div><label>الغرض <small>(اختياري، يظهر شريطاً على البطاقة)</small></label><div class="chips" id="pp"></div><label>الحالة</label><div class="chips" id="stc"></div>
<label for="nt">ملاحظة</label><input id="nt" type="text" size="1">
<div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>`);
  const q=x=>f.querySelector(x);q('#tg').value=a.tag||'';q('#nm').value=a.name||'';q('#br').value=a.breed||'';q('#bd').value=a.ageEst?'':(a.birth||'');q('#nt').value=a.note||'';q('#t2').value=a.tag2||'';
  q('#brl').innerHTML=breedList().map(b=>'<option value="'+esc(b)+'">').join('');
  const ps=()=>q('#sx').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===st.sex)));ps();
  q('#sx').querySelectorAll('button').forEach(b=>b.onclick=()=>{st.sex=b.dataset.s;ps()});
  const acf=()=>ageClassField(q('#acb'),st,q('#bd'),()=>st.sp[0]);groupChips(q('#gp'),st);breedPick(q('#br'),()=>st.sp[0]);spPick(q('#spk'),st.sp,false,()=>{st.ac='';acf()});colorChips(q('#tcl'),st);q('#bd').onchange=acf;acf();
  st.pp=a.purpose||'';listField(q('#pp'),{title:'الغرض',items:()=>[['تربية','تربية'],['وليمة','وليمة / للذبح'],['للبيع','للبيع'],['فحل','فحل']].map(([id,label])=>({id,label})),get:()=>st.pp,set:k=>{st.pp=k},all:'بدون'});
  listField(q('#stc'),{title:'الحالة',items:()=>['موجود','مباع','نافق','مذبوح'].map(x=>({id:x,label:x})),get:()=>st.status,set:k=>{st.status=k}});
  q('#sv').onclick=async()=>{const tg=val(f,'#tg');if(tg&&H.an.some(x=>x.id!==a.id&&x.tag===tg&&x.status==='موجود'&&st.status==='موجود')){q('#er').textContent='الرقم '+tg+' مسجل لرأس آخر.';return}
    if(st.status!==a.status&&/مباع|مذبوح/.test(st.status)){const w=wdWarn([a.id],today());if(w&&!await ask(w+'. هل تريد المتابعة؟'))return}
    if(st.status==='مباع'&&a.status!=='مباع'&&!a.saleId&&!await ask('تغيير الحالة إلى "مباع" من هنا لا يسجّل دخلاً في الصندوق، ويُفضَّل استخدام زر البيع حتى يُحتسب المبلغ. هل تريد المتابعة دون تسجيل دخل؟'))return;
    if(a.status==='مباع'&&st.status!=='مباع'&&a.saleId&&!await ask('هذا الرأس مرتبط بعملية بيع في المالية، وتغيير حالته لا يحذف الدخل. احذف البيع من المالية إن كان خاطئاً. هل تريد المتابعة؟'))return;
    const bdv=q('#bd').value,mid=st.ac?agMid(st.sp[0],st.ac):null,est=!bdv&&mid!==null,birth=bdv||(est?(a.ageEst&&a.ageClass===st.ac?a.birth:addDays(today(),-Math.round(mid*30.4))):'');
    q('#sv').disabled=true;try{await commit([['animals',a.id,{tag:tg,purpose:st.pp||'',color:st.color||'',tag2:val(f,'#t2'),ageEst:est,ageClass:est?st.ac:'',name:val(f,'#nm'),species:st.sp[0],sex:st.sex,breed:val(f,'#br'),birth,groupId:st.grp||'',status:st.status,note:val(f,'#nt')},true]]);closeSheet()}catch(x){q('#er').textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f,true);
}

/* ---------- groups ---------- */
export function openGroups(){
  const f=mkSheet('الحظائر والمجموعات','');
  if(!H.gr.length)f.append(emptyArt('fence','لا توجد حظائر','أضف حظيرة تجمع فيها حلالك.'));
  H.gr.forEach(g=>{const n=H.an.filter(a=>a.groupId===g.id&&a.status==='موجود').length;const b=el('button','act');b.type='button';b.innerHTML='<span class="mic">🏠</span><span style="flex:1"><b style="display:block"></b><small style="color:var(--mute);font-weight:400"></small></span>';b.querySelector('b').textContent=g.name;b.querySelector('small').textContent='بأرقام: '+n+(g.count?'، دون أرقام: '+g.count:'');b.onclick=()=>{nextSheet(()=>openGroupForm(g))};f.append(b)});
  const add=el('button','save','+ حظيرة جديدة');add.type='button';add.onclick=()=>{nextSheet(()=>openGroupForm())};f.append(add);
  showSheet(f);
}
export function openGroupForm(g){
  const f=mkSheet(g?'تعديل حظيرة':'حظيرة جديدة',`<label for="nm">اسم الحظيرة</label><input id="nm" type="text" size="1" placeholder="مثال: حظيرة الأمهات">
<label for="ct">عدد الرؤوس بدون أرقام</label><input id="ct" type="text" inputmode="numeric" size="1" placeholder="0">
<div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>${g?'<button class="save alt" id="dl" type="button" style="color:var(--bad)">حذف الحظيرة</button>':''}`);
  const q=x=>f.querySelector(x);if(g){q('#nm').value=g.name;q('#ct').value=g.count||''}stepper(q('#ct'),0);
  q('#sv').onclick=async()=>{const nm=val(f,'#nm');if(!nm){q('#er').textContent='اكتب اسم الحظيرة.';return}
    const id=g?g.id:nid('g');q('#sv').disabled=true;try{await commit([['groups',id,{name:nm,count:Math.max(0,Math.floor(num(q('#ct').value))||0),createdAt:g?g.createdAt||Date.now():Date.now()}]]);closeSheet()}catch(x){q('#er').textContent=why(x&&x.code)}q('#sv').disabled=false};
  if(g)q('#dl').onclick=async()=>{if(!await ask('حذف الحظيرة؟ ستبقى الرؤوس موجودة دون حظيرة.'))return;try{await commit([['groups',g.id,null],...H.an.filter(a=>a.groupId===g.id).map(a=>['animals',a.id,{groupId:''},true])]);closeSheet()}catch(x){q('#er').textContent=why(x&&x.code)}};
  showSheet(f);
}

/* ---------- health ---------- */
// مصروف السجل الصحي في المالية، مقسوم على اللي دفعوا. يعبّي rec.expIds
export function costOps(rec,id,now){if(!(rec.cost>0))return [];const ps=payerList(rec.payer),am=splitAmt(rec.cost,ps);return ps.map((p,i)=>{const eid=nid('x')+i;rec.expIds.push(eid);
  return ['expenses',eid,{date:rec.date,desc:rec.kind+' '+rec.name+'، '+targetLabel(rec),amount:am[i],payer:p,...(ps.length>1?{grp:'g'+now.toString(36)+'h'}:{}),category:'علاجات وبيطري',createdAt:now+i,src:'herd',healthId:id}]})}
export function openHealth(pre,edit,doneOf){
  const src=edit||doneOf||null;
  const st={kind:src?src.kind:(window._hk||'تطعيم'),t:src&&src.target?src.target.t:pre&&pre.length?'ids':'all',sel:new Set(src&&src.target&&src.target.ids?src.target.ids:(pre||[])),gid:src&&src.target&&src.target.id||'',payer:edit&&edit.cost>0?edit.payer||'':'',next:edit?(edit.next||''):''};
  const PF=(window._pf&&window._pf.k==='health')?window._pf:null;window._pf=null;
  if(PF){st.kind=PF.kind||st.kind;st.t=PF.t||'ids';st.sel=new Set(PF.ids||[]);st.gid=PF.gid||'';st.payer=PF.payer||''}
  // من صفحة الرأس: الرأس معروف، والنوع معروف إذا جا من تبويب التطعيم
  const one=!edit&&!doneOf&&!PF&&pre&&pre.length===1?aById(pre[0]):null,fixK=one&&window._hk==='تطعيم';
  window._hk=null;const f=mkSheet(edit?'تعديل سجل صحي':one?(fixK?'تطعيم ':'تطعيم / علاج ')+alabel(one):'تطعيم / علاج',`
<div id="kdw"><label>النوع</label><div class="chips" id="kd"></div></div>
<label for="nm">الاسم</label><input id="nm" type="text" size="1">
<div id="whw"><label>الرؤوس المستهدفة</label><div id="whb"></div></div>
<div class="row2"><div><label for="dt">التاريخ</label><input id="dt" type="date"></div><div><label for="nx">الموعد القادم</label><input id="nx" type="date"></div></div>
<div class="chips" id="nq" style="margin-top:8px"></div><div class="hint vwn" id="vw" role="status"></div>
<label for="co">التكلفة <small>(اختياري، تضاف كمصروف علاجات في المالية)</small></label><input id="co" class="big-in" style="font-size:calc(20px*var(--fs,1))!important" type="text" inputmode="decimal" placeholder="0" size="1">
<div id="pyb"><label>الدافع</label><div class="chips" id="py"></div></div>
<label for="nt">ملاحظة</label><input id="nt" type="text" size="1">
<div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>${edit?'<button class="save alt" id="dl" type="button" style="color:var(--bad)">حذف السجل</button>':''}`);
  const q=x=>f.querySelector(x);
  q('#dt').value=edit?edit.date||today():today();q('#nx').value=edit?(edit.next||''):'';q('#nm').value=src?(src.name||''):'';q('#co').value=edit&&edit.cost?edit.cost:'';q('#nt').value=edit?edit.note||'':'';
  listField(q('#kd'),{title:'النوع',items:()=>HKINDS.filter(x=>x[0]!=='مرض').map(([k])=>({id:k,label:k})),get:()=>st.kind,set:k=>{st.kind=k;np.kindChanged();mm&&mm.kind()}});let mm=null;if(fixK)q('#kdw').style.display='none';if(one)q('#whw').style.display='none';
  const nq=[['30','يتكرر بعد 30 يوماً'],['90','3 أشهر'],['180','6 أشهر'],['365','سنة'],['','بدون تكرار']];
  const ng=()=>chipsInto(q('#nq'),nq,k=>q('#nx').value===(k?addDays(q('#dt').value||today(),+k):''),k=>{q('#nx').value=k?addDays(q('#dt').value||today(),+k):'';ng()});ng();q('#nx').onchange=ng;
  const vw=()=>{q('#vw').textContent=st.kind==='تطعيم'?vWarn(vOf(q('#nm').value),q('#dt').value,edit?edit.id:''):''};q('#dt').onchange=()=>{ng();vw();wf.paint();mm&&mm.dates()};
  // اختيار لقاح من البرنامج يحط موعده القادم، إلا إذا المستخدم حدد الموعد بنفسه
  let autoNx='';const np=namePick(q('#nm'),()=>st.kind,()=>{const v=st.kind==='تطعيم'?vOf(q('#nm').value):null,nx=v&&vState(v).nx?vState(v).nx.a:'';if(!edit&&q('#nx').value===autoNx){q('#nx').value=autoNx=nx;ng()}vw();uf.calc();wf.fill()});
  const medN=()=>st.kind==='فحص'?'':q('#nm').value,sv0=q('#sv');let wh=null;
  const uf=doseField(np.tip,medN,edit,()=>wh?wh.n():0),wf=wdField(uf.el,medN,()=>q('#dt').value,edit);if(!edit)mm=moreMeds(wf.el,{kindOf:()=>st.kind,nOf:()=>wh?wh.n():0,dateOf:()=>q('#dt').value,firstOf:()=>q('#nm').value,onShow:()=>['علاج','تجريع'].includes(st.kind)});
  const paint=()=>{q('#pyb').style.display=num(q('#co').value)>0?'block':'none'};
  q('#co').oninput=paint;
  if(PF){q('#nm').value=PF.name||'';q('#co').value=PF.cost||'';q('#dt').value=PF.date||today();if(PF.next)q('#nx').value=PF.next;ng();np.set();wf.fill()}
  const t0=st.t==='ids'?{t:'ids',ids:[...st.sel]}:st.t==='group'?{t:'group',id:st.gid}:{t:'all'};
  // سجل قديم ما تغيرت رؤوسه ينحفظ حتى لو الحظيرة صارت فاضية
  wh=whoField(q('#whb'),edit?{...t0,keep:JSON.stringify(t0)}:t0,()=>{const n=wh&&!one?wh.n():0;sv0.textContent=n?'حفظ على '+nHd(n):'حفظ';if(wh){uf.calc();mm&&mm.calc()}});sv0.textContent=wh.n()&&!one?'حفظ على '+nHd(wh.n()):'حفظ';uf.paint();
  vw();payerPick(q('#py'),st,true);paint();
  q('#sv').onclick=async()=>{
    const er=q('#er');er.textContent='';const nm=canon(st.kind,val(f,'#nm')),cost=num(q('#co').value)||0;
    if(!nm){er.textContent='اختر الاسم.';return}
    if(wh.err()){er.textContent=wh.err();return}const target=wh.target();
    if(isPhone(q('#co').value)){er.textContent='التكلفة تبدو رقم جوال، تحقق منها.';return}
    if(cost>0&&!st.payer){er.textContent=(solo()?'اختر مصدر دفع التكلفة.':'اختر دافع التكلفة.');return}
    const us=uf.read();if(us.err){er.textContent=us.err;return}
    const date=q('#dt').value||today(),now=Date.now(),id=edit?edit.id:nid('h'),ops=[];
    const rec={date,kind:st.kind,name:nm,target,cost,payer:cost>0?st.payer:'',next:q('#nx').value||'',nextDone:false,note:val(f,'#nt'),createdAt:edit?edit.createdAt||now:now,expIds:[],...us.rec,...wf.read(target,date)};ops.push(...us.ops);
    if(mm){const m=mm.read({date,kind:st.kind,target,note:rec.note},id,now);if(m.err){er.textContent=m.err;return}ops.push(...m.ops)}
    if(edit&&edit.expIds)edit.expIds.forEach(e=>ops.push(['expenses',e,null]));
    ops.push(...costOps(rec,id,now));
    ops.push(['health',id,rec]);
    if(doneOf)ops.push(['health',doneOf.id,{nextDone:true},true]);
    q('#sv').disabled=true;try{await commit(ops);if(st.payer&&st.payer!=='AN'&&st.payer!=='ALL')store('who',st.payer);closeSheet()}catch(x){er.textContent=why(x&&x.code)}q('#sv').disabled=false};
  if(edit)q('#dl').onclick=async()=>{if(!await ask('حذف السجل'+(edit.expIds&&edit.expIds.length?' مع مصروفه في المالية':'')+'؟'))return;try{await commit([['health',edit.id,null],...stockOps(edit),...(edit.expIds||[]).map(e=>['expenses',e,null])]);closeSheet()}catch(x){q('#er').textContent=why(x&&x.code)}};
  showSheet(f,true);
}
export function doneHealth(h){openHealth(null,null,h)}
export function healthView(){
  const v=el('div');
  const ks=[['all','الكل'],...HKINDS.filter(x=>x[0]!=='مرض').map(([k])=>[k,k])];
  {const r=chipRow(ks,HS.hk,k=>{HS.hk=k;renderHerd()});r.className='hsg';v.append(r)}
  const hk=HS.hk==='all'?'':HS.hk,nb=el('button','bigbtn','+ تسجيل '+(hk&&hk!=='أخرى'?hk:'تطعيم / علاج'));nb.type='button';nb.onclick=()=>{if(hk)window._hk=hk;openHealth()};
  const bb=el('button','bigbtn','+ دفعة واحدة');bb.setAttribute('aria-label','تسجيل عدة سجلات دفعة واحدة');bb.type='button';bb.onclick=()=>openBatch(hk?[{kind:hk},{kind:hk}]:null);{const r=el('div','hadd');r.append(nb,bb);v.append(r)}
  if(HS.hk==='تطعيم')v.append(vaccCalendar(spList().includes('غنم')));
  if(HS.hk==='تطعيم'&&spList().includes('غنم'))v.append(vaccProgram());
  const up=H.he.filter(h=>h.next&&!h.nextDone).sort((x,y)=>x.next.localeCompare(y.next));
  if(up.length){const c=el('section','card2');c.append(el('h2',null,'📅 المواعيد القادمة'));up.slice(0,8).forEach(h=>{const d=dayDiff(today(),h.next);const b=el('button','al');b.type='button';b.innerHTML='<span class="ai"></span><span class="at"><b></b><span></span></span>';b.querySelector('.ai').append(el('span',null,HKI[h.kind]||'💉'));b.querySelector('b').textContent=(h.name||h.kind)+'، '+targetLabel(h);const s=b.querySelector('.at span');s.textContent=dstr(h.next)+'، '+(d<0?'متأخر '+nDay(-d):d===0?'اليوم':'بعد '+nDay(d));if(d<0)s.style.color='var(--bad)';b.onclick=()=>doneHealth(h);c.append(b)});v.append(c)}
  const arr=H.he.filter(h=>h.kind!=='مرض'&&(HS.hk==='all'||h.kind===HS.hk)).sort((x,y)=>(y.date||'').localeCompare(x.date||'')||(y.createdAt||0)-(x.createdAt||0));
  if(!arr.length){v.append(el('div','empty','لا توجد سجلات صحية.'));return v}
  v.append(el('div','grp','السجلات: '+arr.length+'، التكلفة '+fmt(arr.reduce((s,h)=>s+(+h.cost||0),0))));
  arr.forEach(h=>{const r=el('div','row');r.append(el('div','ic',HKI[h.kind]||'💉'));const mn=el('button','main');mn.type='button';mn.append(el('div','d',(h.name||h.kind)),el('div','m',[dstr(h.date),targetLabel(h),doseTxt(h),usedTxt(h),h.wdEnd>today()?heldTxt(h):''].filter(Boolean).join('، ')));mn.onclick=()=>h.kind==='مرض'?openSick(null,h):openHealth(null,h);r.append(mn);if(h.cost>0)r.append(el('div','a','−'+fmt(h.cost)));v.append(r)});
  return v;
}

/* ---------- breeding ---------- */
/* ---------- weights ---------- */
export function openWeights(pre){
  const arr=(pre&&pre.length?pre.map(aById).filter(Boolean):alive()).sort((x,y)=>String(x.tag||'').localeCompare(String(y.tag||''),undefined,{numeric:true}));
  const lw=lastWeights();
  const f=mkSheet('تسجيل أوزان',`<label for="dt">التاريخ</label><input id="dt" type="date"><div id="wfl"><div class="row2"><div><label>الحظيرة</label><div id="wg"></div></div><div><label for="wq">بحث</label><input id="wq" type="text" size="1" placeholder="رقم الرأس"></div></div></div><label>الوزن بالكيلو <small>(اترك الحقل فارغاً إذا لم يُوزن الرأس)</small></label><div id="ws"></div><div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ الأوزان</button>`);
  const q=x=>f.querySelector(x);q('#dt').value=(window._pwd)||today();window._pwd=null;
  if(!arr.length)q('#ws').append(el('div','empty','لا توجد رؤوس.'));
  const ins=[];arr.forEach(a=>{const r=el('div','wrow');const s=el('span',null,(SXI[a.sex]||'')+' '+alabel(a));const w=lw[a.id];if(w)s.append(el('small',null,'، آخر '+w[w.length-1].kg));const i=document.createElement('input');i.type='text';i.inputMode='decimal';i.placeholder=w?String(w[w.length-1].kg):'كجم';i.size=1;const pw=window._pwt||{};if(pw[a.id])i.value=pw[a.id];ins.push([a,i,r]);r.append(s,i);q('#ws').append(r)});
  // التصفية تخفي بس، واللي كتبته ينحفظ
  {let g='';const no=el('div','empty','لا توجد نتائج');q('#ws').append(no);const flt=()=>{const k=q('#wq').value.trim();let n=0;ins.forEach(([a,,r])=>{const on=(!g||(a.groupId||'-')===g)&&(!k||[a.tag,a.name,a.breed].some(y=>y&&String(y).includes(k)));r.style.display=on?'':'none';n+=on});no.style.display=n||!ins.length?'none':''};
    q('#wq').oninput=flt;listField(q('#wg'),{title:'الحظيرة',items:()=>[...H.gr.map(x=>({id:x.id,label:x.name})),{id:'-',label:'بدون حظيرة'}],get:()=>g,set:v=>{g=v;flt()},all:'الكل'});flt();if(arr.length<9)q('#wfl').style.display='none'}
  q('#sv').onclick=async()=>{const date=q('#dt').value||today(),now=Date.now(),ops=[];let bad=false;
    ins.forEach(([a,i],k)=>{if(!i.value.trim())return;const kg=num(i.value);if(!(kg>0&&kg<300)){bad=true;return}ops.push(['weights',nid('w')+k,{animalId:a.id,date,kg:Math.round(kg*10)/10,createdAt:now+k}])});
    if(bad){q('#er').textContent='يوجد وزن غير صحيح.';return}if(!ops.length){q('#er').textContent='اكتب وزناً واحداً على الأقل.';return}
    q('#sv').disabled=true;try{await commit(ops);closeSheet()}catch(x){q('#er').textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f,true);
}
export function weightView(){
  const v=el('div');const nb=el('button','bigbtn','⚖ تسجيل أوزان');nb.type='button';nb.onclick=()=>openWeights();v.append(nb);
  const lw=lastWeights(),al=alive().sort((x,y)=>String(x.tag||'').localeCompare(String(y.tag||''),undefined,{numeric:true}));
  const ws=al.map(a=>lw[a.id]).filter(Boolean);
  if(ws.length){const avg=ws.reduce((s,w)=>s+w[w.length-1].kg,0)/ws.length;const c=el('section','card2');c.append(el('h2',null,'نظرة عامة'));
    const kv=(l,x)=>{const r=el('div','kv');r.append(el('span',null,l),el('strong',null,x));c.append(r)};kv('رؤوس لها أوزان',ws.length+' من '+al.length);kv('متوسط الوزن',avg.toFixed(1)+' كجم');
    const gains=ws.filter(w=>w.length>1).map(w=>{const a=w[w.length-2],b=w[w.length-1],d=dayDiff(a.date,b.date);return d>0?(b.kg-a.kg)/d:null}).filter(x=>x!==null);if(gains.length)kv('متوسط النمو اليومي',Math.round(gains.reduce((s,x)=>s+x,0)/gains.length*1000)+' جم/يوم');v.append(c)}
  if(!al.length){v.append(el('div','empty','لا توجد رؤوس مسجلة.'));return v}
  v.append(el('div','grp',nHd(al.length)));
  al.forEach(a=>{const r=el('div','row'),ic=el('div','ic');ic.innerHTML=spArt(spOf(a));r.append(ic);const mn=el('button','main');mn.type='button';mn.append(el('div','d',alabel(a)));const w=lw[a.id];
    const m=el('div','m');if(w){const l=w[w.length-1];m.append(document.createTextNode(dstr(l.date)));if(w.length>1){const p=w[w.length-2],df=Math.round((l.kg-p.kg)*10)/10;m.append(el('span','tag '+(df>=0?'ok':'bad'),(df>=0?'+':'')+df+' كجم'))}}else m.textContent='لم يُوزن';mn.append(m);mn.onclick=()=>openAnimalPage(a.id);r.append(mn);if(w)r.append(el('div','a',w[w.length-1].kg+' كجم'));v.append(r)});
  return v;
}

/* ---------- sick cases ---------- */
export const SKS=['تحت العلاج','تعافى','نافق'];
export function openSick(pre,edit){
  const st={sel:new Set(edit&&edit.target&&edit.target.ids?edit.target.ids:(pre||[])),ds:edit?edit.dstatus||'تحت العلاج':'تحت العلاج',payer:edit&&edit.cost>0?edit.payer||'':''};
  const one=!edit&&pre&&pre.length===1?aById(pre[0]):null;
  const f=mkSheet(edit?'تعديل حالة مرضية':one?'حالة مرضية '+alabel(one):'تسجيل حالة مرضية',`
<label for="nm">المرض / الحالة</label><input id="nm" type="text" size="1">
<div id="hdw"><label for="hds">الرؤوس المصابة</label><button id="hds"></button></div>
<label for="sy">الأعراض</label><input id="sy" type="text" size="1">
<label for="tr">العلاج المعطى</label><input id="tr" type="text" size="1">
<div class="row2"><div><label for="dt">تاريخ الإصابة</label><input id="dt" type="date"></div><div><label for="nx">متابعة بتاريخ</label><input id="nx" type="date"></div></div>
<label>الحالة</label><div class="chips" id="ss"></div>
<label for="co">التكلفة <small>(اختياري، تضاف كمصروف في المالية)</small></label><input id="co" class="big-in" style="font-size:calc(20px*var(--fs,1))!important" type="text" inputmode="decimal" placeholder="0" size="1">
<div id="pyb"><label>الدافع</label><div class="chips" id="py"></div></div>
<div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>${edit?'<button class="save alt" id="dl" type="button" style="color:var(--bad)">حذف</button>':''}`);
  const q=x=>f.querySelector(x);
  q('#nm').value=edit?edit.name||'':'';q('#sy').value=edit?edit.symptoms||'':'';q('#tr').value=edit?edit.treat||'':'';q('#dt').value=edit?edit.date:today();q('#nx').value=edit?edit.next||'':'';q('#co').value=edit&&edit.cost?edit.cost:'';
  namePick(q('#nm'),()=>'مرض');const tp=namePick(q('#tr'),()=>'علاج',()=>{uf.calc();wf.fill()},'العلاج'),trN=()=>q('#tr').value,uf=doseField(tp.tip,trN,edit,()=>st.sel.size),wf=wdField(uf.el,trN,()=>q('#dt').value,edit),mm=edit?null:moreMeds(wf.el,{kindOf:()=>'علاج',nOf:()=>st.sel.size,dateOf:()=>q('#dt').value,firstOf:trN,onShow:()=>true});q('#dt').onchange=()=>{wf.paint();mm&&mm.dates()};
  headsField(q('#hds'),st.sel,()=>{uf.calc();mm&&mm.calc()});if(one)q('#hdw').style.display='none';
  listField(q('#ss'),{title:'الحالة',items:()=>SKS.map(x=>({id:x,label:x})),get:()=>st.ds,set:k=>{st.ds=k}});
  const paint=()=>{q('#pyb').style.display=num(q('#co').value)>0?'block':'none'};q('#co').oninput=paint;payerPick(q('#py'),st,true);paint();
  q('#sv').onclick=async()=>{const er=q('#er');er.textContent='';const nm=canon('مرض',val(f,'#nm')),cost=num(q('#co').value)||0;
    if(!nm){er.textContent='اختر اسم المرض.';return}if(!st.sel.size){er.textContent='اختر رأساً واحداً على الأقل.';return}
    if(isPhone(q('#co').value)){er.textContent='التكلفة تبدو رقم جوال، تحقق منها.';return}
    if(cost>0&&!st.payer){er.textContent=(solo()?'اختر مصدر الدفع.':'اختر الدافع.');return}
    const us=uf.read();if(us.err){er.textContent=us.err;return}
    const date=q('#dt').value||today(),now=Date.now(),id=edit?edit.id:nid('h'),ops=[...us.ops];
    const target={t:'ids',ids:[...st.sel]},rec={date,kind:'مرض',name:nm,target,symptoms:val(f,'#sy'),treat:canon('علاج',val(f,'#tr')),dstatus:st.ds,cost,payer:cost>0?st.payer:'',next:st.ds==='تحت العلاج'?(q('#nx').value||''):'',nextDone:false,createdAt:edit?edit.createdAt||now:now,expIds:[],...us.rec,...wf.read(target,date)};
    if(mm){const m=mm.read({date,kind:'علاج',target,note:'علاج '+nm},id,now);if(m.err){er.textContent=m.err;return}ops.push(...m.ops)}
    if(edit&&edit.expIds)edit.expIds.forEach(e=>ops.push(['expenses',e,null]));
    if(cost>0)payerList(st.payer).forEach((p,i,a)=>{const eid=nid('x')+i;rec.expIds.push(eid);ops.push(['expenses',eid,{date,desc:'علاج '+nm+'، '+targetLabel(rec),amount:splitAmt(cost,a)[i],payer:p,...(a.length>1?{grp:'g'+now.toString(36)+'h'}:{}),category:'علاجات وبيطري',createdAt:now+i,src:'herd',healthId:id}])});
    ops.push(['health',id,rec]);
    if(st.ds==='نافق')st.sel.forEach(aid=>{const a=aById(aid);if(a&&a.status==='موجود')ops.push(['animals',aid,{status:'نافق',endAt:date},true])});
    q('#sv').disabled=true;try{await commit(ops);closeSheet()}catch(x){er.textContent=why(x&&x.code)}q('#sv').disabled=false};
  if(edit)q('#dl').onclick=async()=>{if(!await ask('حذف الحالة'+(edit.expIds&&edit.expIds.length?' مع مصروفها':'')+'؟'))return;try{await commit([['health',edit.id,null],...stockOps(edit),...(edit.expIds||[]).map(e=>['expenses',e,null])]);closeSheet()}catch(x){q('#er').textContent=why(x&&x.code)}};
  showSheet(f,true);
}
export function sickView(){
  const v=el('div');const nb=el('button','bigbtn','+ تسجيل حالة مرضية');nb.type='button';nb.onclick=()=>openSick();v.append(nb);
  const arr=H.he.filter(h=>h.kind==='مرض').sort((x,y)=>(y.date||'').localeCompare(x.date||''));
  const act=arr.filter(h=>(h.dstatus||'تحت العلاج')==='تحت العلاج');
  const sum=el('section','card2');sum.append(el('h2',null,'نظرة عامة'));
  const kv=(l,x)=>{const r=el('div','kv');r.append(el('span',null,l),el('strong',null,x));sum.append(r)};
  kv('رؤوس تحت العلاج الآن',act.reduce((s,h)=>s+((h.target&&h.target.ids)||[]).length,0)+'');kv('حالات تعافت',String(arr.filter(h=>h.dstatus==='تعافى').length));kv('حالات نافقة',String(arr.filter(h=>h.dstatus==='نافق').length));kv('تكلفة العلاج',fmt(arr.reduce((s,h)=>s+(+h.cost||0),0)));v.append(sum);
  const cn={};arr.forEach(h=>{cn[h.name]=(cn[h.name]||0)+((h.target&&h.target.ids)||[]).length});
  const top=Object.entries(cn).sort((a,b)=>b[1]-a[1]).slice(0,5);
  if(top.length>1){const c=el('section','card2');c.append(el('h2',null,'أكثر الأمراض'));top.forEach(([n,c2])=>{const r=el('div','kv');r.append(el('span',null,n),el('strong',null,nHd(c2)));c.append(r)});v.append(c)}
  if(!arr.length){v.append(el('div','empty','لا توجد حالات مرضية مسجلة.'));return v}
  v.append(el('div','grp','السجل المرضي'));
  arr.forEach(h=>{const r=el('div','row');r.append(el('div','ic','🤒'));const mn=el('button','main');mn.type='button';mn.append(el('div','d',h.name+'، '+targetLabel(h)));
    const m=el('div','m');const ds=h.dstatus||'تحت العلاج';m.append(el('span','tag '+(ds==='تعافى'?'ok':ds==='نافق'?'bad':'warn'),ds),document.createTextNode(dstr(h.date)+(h.treat?'، '+h.treat:'')));mn.append(m);mn.onclick=()=>openSick(null,h);r.append(mn);
    if(ds==='تحت العلاج'){const b=el('button','chip','تعافى ✓');b.type='button';b.onclick=()=>commit([['health',h.id,{dstatus:'تعافى',next:''},true]]).catch(x=>notice(why(x&&x.code)));r.append(b)}
    v.append(r)});
  return v;
}

/* ---------- feed calculator ---------- */
export const FCATS=[['dry','نعاج جافة (صيانة)',3,'🐑'],['preg','نعاج حوامل (آخر الحمل)',3.6,'🤰'],['tw','مرضعات توأم',4.6,'🍼'],['one','مرضعات مفرد',4,'🍼'],['ram','كباش بالغة',3,'🐏'],['rep','بديلات / فطائم',3.4,'🐑'],['fat','تسمين',4.2,'⚖']];
export const FDEF=[['شعير',72,1.1],['برسيم / جت',28,0.7]];
export function feedState(){let s=null;try{s=JSON.parse(store('feed')||'null')}catch(e){}return s||{cats:{},ings:FDEF.map(x=>({n:x[0],p:x[1],c:x[2]}))}}
export function feedView(){
  const v=el('div'),S=feedState(),save=()=>{try{store('feed',JSON.stringify(S))}catch(e){}};
  const res=el('section','card2');
  const calc=()=>{
    let tot=0,heads=0;FCATS.forEach(([k,,pc])=>{const c=S.cats[k]||{};const n=+c.n||0,w=+c.w||0;heads+=n;tot+=n*w*pc/100});
    const pt=S.ings.reduce((s,i)=>s+(+i.p||0),0);
    res.replaceChildren(el('h2',null,'الكمية المطلوبة'));
    const kv=(l,x,b)=>{const r=el('div','kv');r.append(el('span',null,l),el('strong',null,x));if(b)r.style.fontWeight='700';res.append(r)};
    kv('عدد الرؤوس',String(heads));kv('إجمالي العلف يومياً',tot.toFixed(1)+' كجم');kv('إجمالي العلف شهرياً',Math.round(tot*30)+' كجم');
    if(Math.abs(pt-100)>0.5&&S.ings.length)res.append(el('div','hint','⚠ مجموع النسب '+pt+'٪، ويجب أن يكون 100٪'));
    let cost=0;S.ings.forEach(i=>{const d=tot*(+i.p||0)/100;cost+=d*(+i.c||0);if(i.n)kv('• '+i.n,d.toFixed(1)+' كجم/يوم، '+Math.round(d*30)+' شهرياً')});
    if(cost>0){kv('تكلفة العلف يومياً',fmt(Math.round(cost)));kv('تكلفة العلف شهرياً',fmt(Math.round(cost*30)),1);if(heads)kv('تكلفة الرأس يومياً',(cost/heads).toFixed(2))}
    res._txt=()=>'حساب العلف\nالرؤوس: '+heads+'\nيومياً: '+tot.toFixed(1)+' كجم\nشهرياً: '+Math.round(tot*30)+' كجم\n'+S.ings.filter(i=>i.n).map(i=>'- '+i.n+' '+(+i.p||0)+'٪ = '+(tot*(+i.p||0)/100).toFixed(1)+' كجم/يوم').join('\n')+(cost>0?'\nالتكلفة الشهرية: '+Math.round(cost*30):'');
  };
  v.append(penFeedCard());
  const c1=el('section','card2');c1.append(el('h2',null,'فئات القطيع'));
  const fill=el('button','bigbtn','تعبئة الأعداد من القطيع');fill.type='button';
  fill.onclick=()=>{const al=alive(),lw=lastWeights(),avg=(arr)=>{const w=arr.map(a=>lw[a.id]).filter(Boolean).map(x=>x[x.length-1].kg);return w.length?Math.round(w.reduce((s,x)=>s+x,0)/w.length):0};
    const fem=al.filter(a=>a.sex==='أنثى'),pg=fem.filter(a=>pregOf(a.id)),dry=fem.filter(a=>!pregOf(a.id)),ml=al.filter(a=>a.sex==='ذكر');
    const set=(k,arr)=>{const o=S.cats[k]||{};o.n=arr.length;if(!o.w)o.w=avg(arr)||'';S.cats[k]=o};set('dry',dry);set('preg',pg);set('ram',ml);save();renderHerd()};
  c1.append(fill);
  FCATS.forEach(([k,l,pc,ic])=>{const c=S.cats[k]=S.cats[k]||{};const r=el('div','wrow');r.append(el('span',null,ic+' '+l));
    const n=document.createElement('input');n.type='text';n.inputMode='numeric';n.placeholder='العدد';n.value=c.n||'';n.size=1;n.oninput=()=>{c.n=num(n.value)||0;save();calc()};
    const w=document.createElement('input');w.type='text';w.inputMode='decimal';w.placeholder='وزن كجم';w.value=c.w||'';w.size=1;w.oninput=()=>{c.w=num(w.value)||0;save();calc()};
    r.style.gridTemplateColumns='1fr 70px 80px';r.append(n,w);c1.append(r)});
  v.append(c1);
  const c2=el('section','card2');c2.append(el('h2',null,'مكونات الخلطة'));
  const lst=el('div');const paintI=()=>{lst.replaceChildren();S.ings.forEach((i,ix)=>{const r=el('div','wrow');r.style.gridTemplateColumns='1fr 62px 66px 30px';
    const n=document.createElement('input');n.type='text';n.placeholder='العلف';n.value=i.n;n.size=1;n.oninput=()=>{i.n=n.value;save();calc()};
    const p=document.createElement('input');p.type='text';p.inputMode='decimal';p.placeholder='%';p.value=i.p||'';p.size=1;p.oninput=()=>{i.p=num(p.value)||0;save();calc()};
    const c=document.createElement('input');c.type='text';c.inputMode='decimal';c.placeholder='سعر/كجم';c.value=i.c||'';c.size=1;c.oninput=()=>{i.c=num(c.value)||0;save();calc()};
    const x=el('button','chip','✕');x.type='button';x.onclick=()=>{S.ings.splice(ix,1);save();paintI();calc()};r.append(n,p,c,x);lst.append(r)})};paintI();
  const ad=el('button','bigbtn','+ مكوّن');ad.type='button';ad.onclick=()=>{S.ings.push({n:'',p:0,c:0});save();paintI();calc()};
  c2.append(lst,ad,el('div','hint','النسبة من الخلطة، والسعر بالريال للكيلو (اختياري). الكميات تقديرية على أساس نسبة العلف من وزن الجسم، وتختلف حسب نوع العلف.'));v.append(c2);
  calc();v.append(res);
  const sh=el('button','bigbtn','📤 مشاركة النتيجة');sh.type='button';sh.onclick=async()=>{const t=res._txt();try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);sh.textContent='✓ تم النسخ'}}catch(e){}};v.append(sh);
  return v;
}

/* ---------- reports ---------- */
export function summaryReport(){
  const v=el('div'),A=H.an,al=alive();
  const sec=(t,rows)=>{const c=el('section','card2');c.append(el('h2',null,t));rows.forEach(([l,x,b])=>{const r=el('div','kv');r.append(el('span',null,l),el('strong',null,x));if(b)r.style.fontWeight='700';c.append(r)});v.append(c)};
  const un=H.gr.reduce((s,g)=>s+(+g.count||0),0);
  sec('القطيع',[['الموجود',nHd((al.length+un)),1],['ذكور / إناث',al.filter(a=>a.sex==='ذكر').length+' / '+al.filter(a=>a.sex==='أنثى').length],['حوامل',String(H.br.filter(b=>b.status==='حامل').length)],['مباع',String(A.filter(a=>a.status==='مباع').length)],['مذبوح',String(A.filter(a=>a.status==='مذبوح').length)],['نافق',String(A.filter(a=>a.status==='نافق').length)]]);
  if(H.gr.length)sec('حسب الحظيرة',[...H.gr.map(g=>[g.name,(al.filter(a=>a.groupId===g.id).length+(+g.count||0))+' رأس']),['بدون حظيرة',al.filter(a=>!a.groupId).length+' رأس']]);
  const br={};al.forEach(a=>{const k=a.breed||'غير محدد';br[k]=(br[k]||0)+1});if(Object.keys(br).length)sec('حسب السلالة',Object.entries(br).sort((a,b)=>b[1]-a[1]).map(([k,n])=>[k,nHd(n)]));
  const ex=S.exp.filter(e=>e.src==='herd'),bought=A.filter(a=>a.buyPrice>0),sold=A.filter(a=>a.status==='مباع'&&a.salePrice>0);
  const bs=ex.filter(e=>e.category==='شراء مواشي').reduce((s,e)=>s+(+e.amount||0),0),hs=ex.filter(e=>e.category==='علاجات وبيطري').reduce((s,e)=>s+(+e.amount||0),0);
  const inc=S.inc.filter(e=>e.src==='herd').reduce((s,e)=>s+(+e.amount||0),0);
  sec('المالية للحلال',[['مشتريات حلال',fmt(bs)],['علاجات وبيطري',fmt(hs)],['مبيعات حلال',fmt(inc)],['متوسط سعر الشراء',bought.length?fmt(Math.round(bought.reduce((s,a)=>s+a.buyPrice,0)/bought.length)):'—'],['متوسط سعر البيع',sold.length?fmt(Math.round(sold.reduce((s,a)=>s+a.salePrice,0)/sold.length)):'—']]);
  const pr=sold.filter(a=>a.buyPrice>0);if(pr.length){const p=pr.reduce((s,a)=>s+a.salePrice-a.buyPrice,0);sec('أرباح الرؤوس المباعة (المسجل لها سعر شراء)',[['عدد الرؤوس',String(pr.length)],['الربح الإجمالي',fmt(Math.round(p)),1],['متوسط الربح للرأس',fmt(Math.round(p/pr.length))]])}
  const born=H.br.filter(b=>b.status==='ولدت'),kt=born.reduce((s,b)=>s+(b.kidsTotal||0),0),kl=born.reduce((s,b)=>s+(b.kids||[]).length,0);
  const fails=H.br.filter(b=>b.status==='لم تحمل'||b.status==='أجهضت').length,pg=H.br.filter(b=>b.status==='حامل').length;
  sec('التزاوج والولادات',[['ولادات',String(born.length)],['إجمالي المواليد',String(kt)],['معدل المواليد للولادة',born.length?(kt/born.length).toFixed(2):'—'],['لم تحمل / أجهضت',String(fails)],['نسبة نجاح التزاوج',(born.length+pg+fails)?Math.round((born.length+pg)/(born.length+pg+fails)*100)+'٪':'—']]);
  const dead=A.filter(a=>a.status==='نافق').length;sec('النفوق',[['نافق',String(dead)],['نسبة النفوق',A.length?(dead/A.length*100).toFixed(1)+'٪':'—']]);
  const lw=lastWeights(),gs=Object.values(lw).filter(w=>w.length>1).map(w=>{const a=w[w.length-2],b=w[w.length-1],d=dayDiff(a.date,b.date);return d>0?(b.kg-a.kg)/d:null}).filter(x=>x!==null);
  if(gs.length)sec('النمو',[['متوسط النمو اليومي',Math.round(gs.reduce((s,x)=>s+x,0)/gs.length*1000)+' جم'],['رؤوس لها قياسان',String(gs.length)]]);
  const sh=el('button','bigbtn','📤 مشاركة / نسخ الملخص');sh.type='button';sh.onclick=async()=>{const t=[...v.querySelectorAll('section')].map(s=>[...s.children].map(c=>c.tagName==='H2'?'■ '+c.textContent:[...c.children].map(x=>x.textContent).join(': ')).join('\n')).join('\n\n');try{if(navigator.share)await navigator.share({text:'تقرير الحلال\n\n'+t});else{await navigator.clipboard.writeText(t);sh.textContent='✓ تم النسخ'}}catch(e){}};v.append(sh);
  return v;
}

/* ---------- pharmacy / assets / notes ---------- */
export const ITY={pharm:['💊','الصيدلية','دواء'],asset:['🧰','أصول المراح','أصل'],note:['📝','ملاحظات','ملاحظة']};
export function openItem(type,edit,preId){
  const T=ITY[type],st={payer:''};
  const f=mkSheet(edit?'تعديل':'إضافة '+T[2],type==='note'?`
<label for="tx">الملاحظة</label><textarea class="hsr" id="tx" rows="4" style="min-height:100px"></textarea><label>على رأس معيّن؟ <small>(اختياري)</small></label><div id="pkb"></div>
<label for="dt">التاريخ</label><input id="dt" type="date"><div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>${edit?'<button class="save alt" id="dl" type="button" style="color:var(--bad)">حذف</button>':''}`:`${type==='pharm'?'<div class="mph" id="ph"></div>':''}
<label for="nm">الاسم</label><input id="nm" type="text" size="1" placeholder="${type==='pharm'?'مثال: بنسلين، إيفرمكتين':'مثال: معلف، جهاز تبريد'}">
<div class="row2"><div><label for="qt">${type==='pharm'?'الكمية المتوفرة':'العدد'}</label><input id="qt" type="text" inputmode="decimal" size="1"></div><div><label for="un">${type==='pharm'?'الوحدة':'القيمة'}</label><input id="un" type="text" size="1" ${type==='pharm'?'placeholder="علبة / مل"':'inputmode="decimal"'}></div></div>
${type==='pharm'?'<label for="pk">سعة العلبة بالمل <small>(اختياري، لحساب الجرعة)</small></label><input id="pk" type="text" inputmode="decimal" size="1" placeholder="مثال: 100"><label for="ex">تاريخ الانتهاء</label><input id="ex" type="date">':''}
<label for="dt">${type==='pharm'?'تاريخ الشراء':'تاريخ الشراء'}</label><input id="dt" type="date">
${edit?'':'<label for="co">سعر الشراء <small>(اختياري، يُضاف مصروفاً في المالية)</small></label><input id="co" class="big-in" style="font-size:calc(20px*var(--fs,1))!important" type="text" inputmode="decimal" placeholder="0" size="1"><div id="pyb"><label>الدافع</label><div class="chips" id="py"></div></div>'}
<div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>${edit?'<button class="save alt" id="dl" type="button" style="color:var(--bad)">حذف</button>':''}`);
  const q=x=>f.querySelector(x);q('#dt').value=edit?edit.date||today():today();
  const pf=type==='pharm'?photoField(q('#ph'),edit&&edit.photo,()=>q('#nm').value.trim(),t=>{q('#er').textContent=t}):null;
  const sel=new Set(edit&&edit.animalId?[edit.animalId]:(preId?[preId]:[]));
  if(type==='note'){q('#tx').value=edit?edit.text||'':'';const hs=alive(),a0=aById([...sel][0]);if(a0&&!hs.includes(a0))hs.push(a0);headField(q('#pkb'),'الرأس',hs,()=>[...sel][0]||'',v=>{sel.clear();if(v)sel.add(v)},'بدون رأس')}
  else{q('#nm').value=edit?edit.name||'':'';q('#qt').value=edit?(edit.qty?qf(edit.qty):''):'';q('#un').value=edit?(type==='pharm'?edit.unit||'':edit.value||''):'';if(type==='pharm')q('#ex').value=edit?edit.expiry||'':'';if(type==='pharm')q('#pk').value=edit&&edit.pack?qf(edit.pack):'';
    if(!edit){const paint=()=>{q('#pyb').style.display=num(q('#co').value)>0?'block':'none'};q('#co').oninput=paint;payerPick(q('#py'),st,true);paint()}}
  q('#sv').onclick=async()=>{const er=q('#er');er.textContent='';const date=q('#dt').value||today(),now=Date.now(),id=edit?edit.id:nid('i'),ops=[];let rec;
    if(type==='note'){const tx=val(f,'#tx');if(!tx){er.textContent='اكتب الملاحظة.';return}rec={type,text:tx,date,animalId:[...sel][0]||'',pinned:!!(edit&&edit.pinned),createdAt:edit?edit.createdAt||now:now}}
    else{const nm=val(f,'#nm');if(!nm){er.textContent='اكتب الاسم.';return}const cost=edit?0:(num(q('#co').value)||0);if(cost>0&&!st.payer){er.textContent=(solo()?'اختر مصدر الدفع.':'اختر الدافع.');return}
      rec={type,name:nm,qty:num(q('#qt').value)||0,date,createdAt:edit?edit.createdAt||now:now,expIds:edit?edit.expIds||[]:[]};
      if(type==='pharm'){rec.unit=val(f,'#un');rec.expiry=q('#ex').value||'';rec.pack=num(q('#pk').value)||0;q('#sv').disabled=true;const p=await pf.read();q('#sv').disabled=false;if(er.textContent)return;if(p)rec.photo=p}else rec.value=num(q('#un').value)||0;
      if(cost>0)payerList(st.payer).forEach((p,i,a)=>{const eid=nid('x')+i;rec.expIds.push(eid);ops.push(['expenses',eid,{date,desc:(type==='pharm'?'شراء دواء ':'شراء ')+nm,amount:splitAmt(cost,a)[i],payer:p,...(a.length>1?{grp:'g'+now.toString(36)+'h'}:{}),category:type==='pharm'?'علاجات وبيطري':'معدات وأجهزة',createdAt:now+i,src:'herd',itemId:id}])})}
    ops.push(['items',id,rec]);q('#sv').disabled=true;try{await commit(ops);closeSheet()}catch(x){er.textContent=why(x&&x.code)}q('#sv').disabled=false};
  if(edit)q('#dl').onclick=async()=>{if(!await ask('حذف؟'))return;const ops=[['items',edit.id,null]];
    const ex=(edit.expIds||[]).filter(id=>S.exp.some(x=>x.id===id));
    if(ex.length&&await ask('هل تريد حذف مصروف شرائه من المالية أيضاً؟'))ex.forEach(id=>ops.push(['expenses',id,null]));
    try{await commit(ops);closeSheet();toast('تم الحذف')}catch(x){q('#er').textContent=why(x&&x.code)}};
  showSheet(f,true);
}
export function moreView(){
  const v=el('div');HS.mk=HS.mk||'pharm';
  v.append(chipRow(Object.entries(ITY).map(([k,t])=>[k,t[0]+' '+t[1]]),HS.mk,k=>{HS.mk=k;renderHerd()}));
  const type=HS.mk,T=ITY[type];
  const nb=el('button','bigbtn','+ إضافة '+T[2]);nb.type='button';nb.onclick=()=>openItem(type);v.append(nb);
  const bb=el('button','bigbtn','⚡ عملية جماعية (نفوق، ذبح، نقل، تقريع، دافع، حذف)');bb.type='button';bb.onclick=()=>openBulk();v.append(bb);
  const sr=el('button','bigbtn','🐏 إنتاج الفحول');sr.type='button';sr.onclick=()=>sireReport();v.append(sr);
  const arr=H.it.filter(i=>i.type===type).sort((a,b)=>type==='pharm'?(a.expiry||'9').localeCompare(b.expiry||'9'):(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0));
  if(type==='asset'&&arr.length)v.append(el('div','grp','الأصول: '+arr.length+'، القيمة '+fmt(arr.reduce((s,i)=>s+(+i.value||0)*(+i.qty||1),0))));
  if(!arr.length){v.append(el('div','empty','لا توجد عناصر مسجلة.'));return v}
  arr.forEach(i=>{const r=el('div','row');const pic=type==='pharm'&&picOf(i);r.append(pic?picBtn(pic,i.name,'ic pic'):el('div','ic',T[0]));const mn=el('button','main');mn.type='button';
    if(type==='note'){const a=i.animalId?aById(i.animalId):null;mn.append(el('div','d',i.text),el('div','m',dstr(i.date)+(a?'، '+alabel(a):'')))}
    else{mn.append(el('div','d',i.name));const m=el('div','m');
      if(type==='pharm'){const d=i.expiry?dayDiff(today(),i.expiry):null;m.append(document.createTextNode(qf(i.qty)+' '+(i.unit||'')));if(d!==null)m.append(el('span','tag '+(d<0?'bad':d<=60?'warn':'ok'),d<0?'منتهي الصلاحية':d<=60?'ينتهي بعد '+nDay(d):'ينتهي '+dstr(i.expiry)))}
      else m.append(document.createTextNode('العدد '+(i.qty||1)+(i.value?'، القيمة '+fmt(i.value):'')+'، '+dstr(i.date)));mn.append(m)}
    mn.onclick=()=>openItem(type,i);r.append(mn);v.append(r)});
  return v;
}
