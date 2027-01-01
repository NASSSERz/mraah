import { enter } from './live.js';
import { svgOf } from './icons.js';
import { headHero } from './head-hero.js';
import { openList } from './lists.js';
import { H, HKI, HS, aById, addDays, ageStr, alabel, alive, chipRow, commit, dayDiff, farmSp, gestOf, gname, lastWeights, mkSheet, nDay, nid, openWean, pregOf, spArt, spOf, targetLabel, today, val, weanLeft } from './herd-core.js';
import { closeSheet, nextSheet, showSheet } from './sheets.js';
import { S, el, fmt, nHd, toast, why, ask, notice } from './partners.js';
import { openVacc, vAlerts } from './vaccines.js';
import { headField, heldBy, heldTxt, listField } from './lists.js';
import { needXlsx } from './export.js';
import { rise } from './motion.js';
import { HCATS, ageClass, amon, births, donut, dstr, openBell, openCat, openCat2, renderHerd, setSec, shrink, tcol } from './herd-ui.js';
import { doneHealth, openAnimal, openHealth, openItem, openSick, openWeights, summaryReport } from './herd-ops.js';
import { colorChips, feedItems, feedLow, feedQty, openFeedItem } from './herd-extra.js';
import { saveFile } from './finance-view.js';
import { fc, fnm } from './firebase.js';

/* ================= التقريع ← الدافع ← الولادة ================= */
// حالات سجل التقريع المحفوظة: مقرعة، حامل (= دافع)، ولدت، لم تحمل (= غير دافع)، أجهضت
export const BRL={'مقرعة':'مقرّعة','حامل':'دافع','ولدت':'ولدت','لم تحمل':'غير دافع','أجهضت':'أجهضت'};
export const brl=s=>BRL[s]||s;
export const mateOf=id=>H.br.find(b=>b.femaleId===id&&b.status==='مقرعة');
export const openBr=id=>pregOf(id)||mateOf(id);
export const NEARD=14;
export const isNear=b=>b&&b.status==='حامل'&&b.expected&&dayDiff(today(),b.expected)<=NEARD;
export const ramName=b=>b.maleId?alabel(aById(b.maleId)):(b.ramTag?'#'+b.ramTag+' (خارجي)':'غير معروف');
// نص حالة الأنثى: "دافع 37 يوم"، "مقرّعة منذ 5 أيام"، "قريب الولادة"
export function brState(b){if(!b)return null;const d=Math.max(0,dayDiff(b.date,today()));
  if(b.status==='مقرعة')return {t:'مقرّعة منذ '+nDay(d),c:d>=35?'warn':''};
  if(b.status==='حامل'){const r=dayDiff(today(),b.expected);return isNear(b)?{t:r<0?'متأخرة '+nDay(-r):r===0?'الولادة اليوم':'قريب الولادة، بعد '+nDay(r),c:r<0?'bad':'warn'}:{t:'دافع '+nDay(d),c:'ok'}}
  return null}

export const brNoMate=b=>!!(b&&(b.noMate||b.note==='من ملف إكسل'));
export function openDafe(femaleId,edit){
  const fid=edit?edit.femaleId:femaleId;
  const f=mkSheet(edit?'تعديل الدافع':'تسجيل دافع',`<label for="dd">تاريخ الدافع <small>(تاريخ تأكيد الحمل)</small></label><input id="dd" type="date">
<label for="ex">الولادة المتوقعة <small>(يمكنك تعديلها)</small></label><input id="ex" type="date">
<label for="nt">ملاحظة</label><input id="nt" type="text" size="1"><div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>`);
  const q=x=>f.querySelector(x);const g=gestOf(fid);let touched=!!edit;
  q('#dd').value=edit?(edit.confirmedAt||edit.date):today();q('#ex').value=edit?edit.expected||'':addDays(q('#dd').value,g);q('#nt').value=edit?edit.note||'':'';
  q('#ex').oninput=()=>touched=true;q('#dd').onchange=()=>{if(!touched)q('#ex').value=addDays(q('#dd').value||today(),g)};
  q('#sv').onclick=async()=>{const d=q('#dd').value||today(),ex=q('#ex').value||addDays(d,g);if(ex<d){q('#er').textContent='يجب أن تكون الولادة المتوقعة بعد تاريخ الدافع.';return}
    const id=edit?edit.id:nid('b');const rec=edit?{date:d,confirmedAt:d,expected:ex,note:val(f,'#nt')}:{femaleId:fid,maleId:'',ramTag:'',date:d,confirmedAt:d,expected:ex,status:'حامل',noMate:true,note:val(f,'#nt'),createdAt:Date.now()};
    q('#sv').disabled=true;try{await commit([['breeding',id,rec,true]]);closeSheet();toast('تم تسجيل الدافع ✓');setTimeout(()=>openAnimalPage(fid,'preg'),120)}catch(x){q('#er').textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f,true);
}
export function openBreeding(femaleId,edit){
  const st={f:edit?edit.femaleId:femaleId||'',m:edit?edit.maleId||'':'',s:edit?edit.status:'مقرعة'};
  const f=mkSheet(edit?'تعديل التقريع':'تسجيل تقريع',`<label>الأنثى</label><div id="fb"></div><label>الفحل</label><div id="mb"></div>
<div id="rtw"><label for="rt">رقم الفحل إن كان خارجيًا <small>(اختياري)</small></label><input id="rt" type="text" size="1" placeholder="مثال: 12"></div>
<label for="dt">تاريخ التقريع</label><input id="dt" type="date">
${edit&&!['مقرعة','حامل'].includes(edit.status)?'':'<label>الحالة</label><div class="chips" id="ss"></div>'}
<div class="hint" id="exh" style="text-align:right"></div>
<label for="nt">ملاحظة</label><input id="nt" type="text" size="1"><div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>${edit?'<button class="save alt" id="dl" type="button" style="color:var(--bad)">حذف السجل</button>':''}`);
  const q=x=>f.querySelector(x);q('#dt').value=edit?edit.date:today();q('#nt').value=edit?edit.note||'':'';q('#rt').value=edit?edit.ramTag||'':'';
  const exp=()=>addDays(q('#dt').value||today(),gestOf(st.f));
  const hint=()=>{q('#exh').textContent=st.f?'الولادة المتوقعة: '+dstr(exp())+' (بعد '+nDay(gestOf(st.f))+' من التقريع)':''};
  q('#dt').onchange=hint;
  const ss=q('#ss');if(ss){listField(ss,{title:'الحالة',items:()=>[{id:'مقرعة',label:'مقرّعة (لم يتأكد الحمل)'},{id:'حامل',label:'دافع (الحمل مؤكد)'}],get:()=>st.s,set:k=>{st.s=k}})}
  const fem=alive().filter(a=>a.sex==='أنثى'&&(!openBr(a.id)||a.id===st.f)),mal=alive().filter(a=>a.sex==='ذكر');
  // المسجل من قبل يظل ظاهر حتى لو انباع
  [[fem,st.f],[mal,st.m]].forEach(([l,id])=>{const a=id&&aById(id);if(a&&!l.includes(a))l.push(a)});
  const rt=()=>{q('#rtw').style.display=st.m?'none':''};
  headField(q('#fb'),'الأنثى',fem,()=>st.f,v=>{st.f=v;hint()});headField(q('#mb'),'الفحل',mal,()=>st.m,v=>{st.m=v;rt()},'غير معروف / خارجي');rt();hint();
  q('#sv').onclick=async()=>{if(!st.f){q('#er').textContent='اختر الأنثى.';return}
    const id=edit?edit.id:nid('b'),date=q('#dt').value||today(),rec={femaleId:st.f,maleId:st.m,ramTag:st.m?'':val(f,'#rt'),date,expected:exp(),status:st.s,note:val(f,'#nt'),createdAt:edit?edit.createdAt||Date.now():Date.now()};
    if(st.s==='حامل'&&!(edit&&edit.confirmedAt))rec.confirmedAt=today();
    q('#sv').disabled=true;try{await commit([['breeding',id,rec,true]]);closeSheet();toast(st.s==='حامل'?'تم تسجيل الدافع ✓':'تم تسجيل التقريع ✓')}catch(x){q('#er').textContent=why(x&&x.code)}q('#sv').disabled=false};
  if(edit)q('#dl').onclick=async()=>{if(!await ask('حذف سجل التقريع؟'))return;try{await commit([['breeding',edit.id,null]]);closeSheet()}catch(x){q('#er').textContent=why(x&&x.code)}};
  showSheet(f,true);
}
// تغيير حالة السجل: تأكد الحمل / غير دافع / إجهاض
export async function brSet(b,status,done){const msg={'حامل':'تأكيد الحمل وتسجيلها دافعًا؟','لم تحمل':'تسجيلها غير دافع؟ ستعود جاهزة لتقريع جديد.','أجهضت':'تسجيل الإجهاض؟ ستعود جاهزة لتقريع جديد.'}[status];
  if(!await ask(msg))return;const x={status};if(status==='حامل')x.confirmedAt=today();else x.endAt=today();
  commit([['breeding',b.id,x,true]]).then(()=>{toast(status==='حامل'?'تم تأكيد الحمل ✓':'تم ✓');done&&done()}).catch(e=>notice(why(e&&e.code)))}
export function openBirth(b){
  const PK=window._pk||null;window._pk=null;const mom=aById(b.femaleId),kids=PK&&PK.kids&&PK.kids.length?PK.kids:[{sex:'أنثى',tag:'',dead:false}];
  const f=mkSheet('تسجيل ولادة',`<div class="hint" style="text-align:right;color:var(--ink)">الأم: <b id="mm"></b><br>الفحل: <b id="fm"></b></div><label for="dt">تاريخ الولادة</label><input id="dt" type="date"><label>المواليد</label><div id="ks"></div>
<button type="button" class="kadd" id="ak"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>إضافة مولود</button><label>لون الوسم</label><div id="kcl"></div><div class="hint">يُضاف المواليد إلى الحلال مرتبطين بالأم والأب. الرقم اختياري، ويمكنك تخصيص أرقام لهم لاحقًا.</div><div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ الولادة</button>`);
  const q=x=>f.querySelector(x);q('#mm').textContent=alabel(mom);q('#fm').textContent=ramName(b);q('#dt').value=(PK&&PK.date)||today();
  const paint=()=>{const ks=q('#ks');ks.replaceChildren();kids.forEach((k,i)=>{const r=el('div','kcard');
    const hd=el('div','khd');hd.append(el('b','',kids.length>1?'المولود '+(i+1):'المولود'));
    if(kids.length>1){const x=el('button','kx');x.type='button';x.setAttribute('aria-label','حذف المولود');x.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';x.onclick=()=>{kids.splice(i,1);paint()};hd.append(x)}
    const sg=el('div','kseg');[['أنثى','♀ أنثى'],['ذكر','♂ ذكر']].forEach(([v,t])=>{const o=el('button','',t);o.type='button';o.setAttribute('aria-pressed',String(k.sex===v));o.onclick=()=>{k.sex=v;paint()};sg.append(o)});
    const rw=el('div','krow');const t=document.createElement('input');t.type='text';t.inputMode='numeric';t.placeholder='رقم الوسم (اختياري)';t.value=k.tag;t.oninput=()=>k.tag=t.value.trim();
    const d=el('button','kdead','نافق');d.type='button';d.setAttribute('aria-pressed',String(k.dead));d.onclick=()=>{k.dead=!k.dead;paint()};rw.append(t,d);
    r.append(hd,sg,rw);ks.append(r)})};paint();
  const kst={color:''};colorChips(q('#kcl'),kst);
  q('#ak').onclick=()=>{kids.push({sex:'أنثى',tag:'',dead:false});paint()};
  q('#sv').onclick=async()=>{const er=q('#er');er.textContent='';
    if(!kids.length){er.textContent='أضف مولودًا واحدًا على الأقل.';return}
    const tags=kids.map(k=>k.tag).filter(Boolean),cn=c=>String(c||'').replace(/[أإآ]/g,'ا').trim(),kc=cn(kst.color);
    if(new Set(tags).size!==tags.length){er.textContent='يوجد رقم مكرر بين المواليد.';return}
    const dup=tags.find(t=>H.an.some(a=>String(a.tag)===t&&a.status==='موجود'&&cn(a.color)===kc));
    if(dup){er.textContent='الرقم '+dup+(kst.color?' '+kst.color:' بدون لون')+' مستخدم مسبقًا. اختر لون الوسم أو غيّر الرقم.';return}
    const date=q('#dt').value||today(),now=Date.now(),ops=[],ids=[];
    kids.forEach((k,i)=>{const id=nid('a')+i;ids.push(id);ops.push(['animals',id,{tag:k.tag,color:k.tag?kst.color:'',sex:k.sex,breed:mom&&mom.breed||'',species:spOf(mom),name:mom&&(mom.name||mom.tag)?(k.sex==='ذكر'?'ولد ':'بنت ')+(mom.name||'#'+mom.tag):'',birth:date,status:k.dead?'نافق':'موجود',endAt:k.dead?date:'',groupId:mom&&mom.groupId||'',src:'ولادة',motherId:b.femaleId,fatherId:b.maleId||'',birthId:b.id,createdAt:now+i}])});
    ops.push(['breeding',b.id,{femaleId:b.femaleId,maleId:b.maleId||'',date:b.date||date,expected:b.expected||date,createdAt:b.createdAt||now,status:'ولدت',birthDate:date,kids:ids,kidsTotal:kids.length,kidsDead:kids.filter(k=>k.dead).length},true]);
    q('#sv').disabled=true;try{await commit(ops);closeSheet();toast('تم تسجيل الولادة ✓ '+nHd(kids.length))}catch(x){er.textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f,true);
}
export async function openBreedActions(b){
  const info=[],kv=(l,v)=>info.push([l,v]),s=brState(b);kv('الحالة',s?s.t:brl(b.status));kv('الفحل',ramName(b));kv('تاريخ التقريع',dstr(b.date));
  if(b.status==='مقرعة'||b.status==='حامل')kv('الولادة المتوقعة',dstr(b.expected));
  if(b.confirmedAt)kv('تأكيد الحمل',dstr(b.confirmedAt));if(b.birthDate)kv('تاريخ الولادة',dstr(b.birthDate)+'، '+nHd(b.kidsTotal||0));if(b.endAt&&b.status!=='ولدت')kv('التاريخ',dstr(b.endAt));
  const M=[b.status==='مقرعة'&&['تأكيد الحمل (دافع)','heart',()=>brSet(b,'حامل')],b.status==='حامل'&&['تسجيل ولادة','bottle',()=>openBirth(b)],
    (b.status==='مقرعة'||b.status==='حامل')&&['غير دافع','minus',()=>brSet(b,'لم تحمل')],['تعديل','edit',()=>openBreeding(null,b)],b.status==='حامل'&&['إجهاض','broken',()=>brSet(b,'أجهضت'),'bad']].filter(Boolean);
  const v=await openList({title:'تقريع '+alabel(aById(b.femaleId)),menu:true,info,items:M.map(([t,i,,cls])=>({id:t,label:t,icon:svgOf(i),cls}))}),m=M.find(x=>x[0]===v);if(m)m[2]();
}
export function breedView(){
  const v=el('div');const nb=el('button','bigbtn','+ تسجيل تقريع');nb.type='button';nb.onclick=()=>openBreeding();v.append(nb);
  const open=H.br.filter(b=>b.status==='مقرعة'||b.status==='حامل').sort((x,y)=>(x.expected||'').localeCompare(y.expected||'')),past=H.br.filter(b=>b.status!=='مقرعة'&&b.status!=='حامل').sort((x,y)=>(y.date||'').localeCompare(x.date||''));
  const mk=b=>{const r=el('div','row');r.append(el('div','ic',b.status==='حامل'?'🤰':b.status==='مقرعة'?'🐏':b.status==='ولدت'?'🍼':'—'));const mn=el('button','main');mn.type='button';mn.append(el('div','d',alabel(aById(b.femaleId))+' × '+ramName(b)));
    const m=el('div','m'),s=brState(b);if(s)m.append(el('span','tag '+s.c,s.t),document.createTextNode('الولادة '+dstr(b.expected)));else m.append(el('span','tag mu',brl(b.status)),document.createTextNode(dstr(b.birthDate||b.date)+(b.kidsTotal?'، '+nHd(b.kidsTotal):'')));mn.append(m);mn.onclick=()=>openBreedActions(b);r.append(mn);return r};
  const mt=open.filter(b=>b.status==='مقرعة'),pg=open.filter(b=>b.status==='حامل');
  if(pg.length){v.append(el('div','grp','الدافع ('+pg.length+')'));pg.forEach(b=>v.append(mk(b)))}
  if(mt.length){v.append(el('div','grp','المقرّعة، بانتظار تأكيد الحمل ('+mt.length+')'));mt.forEach(b=>v.append(mk(b)))}
  if(past.length){v.append(el('div','grp','السجل'));past.forEach(b=>v.append(mk(b)))}
  if(!open.length&&!past.length)v.append(el('div','empty','لا يوجد تقريع مسجل.'));
  return v;
}
export function herdAlerts(){
  const out=[],t=today();
  H.he.forEach(h=>{if(h.next&&!h.nextDone){const d=dayDiff(t,h.next);if(d<=14)out.push({k:'h',d,h,ic:HKI[h.kind]||'💉',t:h.name||h.kind,s:(d<0?'متأخر '+nDay(-d):d===0?'اليوم':'بعد '+nDay(d))+'، '+targetLabel(h)})}});
  H.br.forEach(b=>{const f=aById(b.femaleId);if(f&&f.status!=='موجود')return;
    if(b.status==='حامل'){const d=dayDiff(t,b.expected);if(d<=21)out.push({k:'b',d,b,ic:'🍼',t:'ولادة متوقعة: '+alabel(f),s:d<0?'متأخرة '+nDay(-d):d===0?'اليوم':'بعد '+nDay(d)})}
    else if(b.status==='مقرعة'){const g=dayDiff(b.date,t);if(g>=35)out.push({k:'m',d:-g,b,ic:'🐏',t:'تأكيد الحمل: '+alabel(f),s:'مقرّعة منذ '+nDay(g)+'، أكّد الحمل إن ثبت'})}});
  alive().forEach(a=>{const d=weanLeft(a);if(d!==null&&d<=7)out.push({k:'w',d,a,ic:'🍼',t:'فطام: '+alabel(a),s:d<0?'متأخر '+nDay(-d):d===0?'اليوم':'بعد '+nDay(d)})});
  feedItems().filter(feedLow).forEach(i=>out.push({k:'f',d:0,i,ic:'🌾',t:i.name+' قارب على النفاد',s:'المتوفر '+feedQty(i)+' '+(i.unit||'')+'، الحد '+i.min}));
  out.push(...vAlerts());
  return out.sort((x,y)=>AS.indexOf(alertSec(x))-AS.indexOf(alertSec(y))||x.d-y.d);
}
// قسم التنبيه: المتأخر أول، ثم اليوم، ثم اللي ينتظر قرارك، ثم القريب
export const AS=['متأخر','اليوم','يحتاج قرارك','قريب'];
export const alertSec=a=>a.k==='m'||a.k==='f'?AS[2]:a.k==='v'?AS[3]:a.d<0?AS[0]:a.d===0?AS[1]:AS[3];
export function alertRow(a){const b=el('button','al');b.type='button';b.innerHTML='<span class="ai"></span><span class="at"><b></b><span></span></span>';b.querySelector('.ai').append(el('span',null,a.ic));b.querySelector('b').textContent=a.t;const sp=b.querySelector('.at span');sp.textContent=a.s;if(a.d<0&&a.k!=='m')sp.style.color='var(--bad)';b.onclick=()=>a.k==='h'?doneHealth(a.h):a.k==='v'?openVacc(a.v):a.k==='m'?openBreedActions(a.b):a.k==='f'?openFeedItem(a.i):a.k==='w'?openWean(a.a,()=>renderHerd()):openBirth(a.b);return b}

/* ================= فلتر النوع في الرئيسية ================= */
export const inSp=a=>!HS.hsp||HS.hsp==='all'||spOf(a)===HS.hsp;
export const spList=()=>[...new Set([...farmSp(),...H.an.map(spOf)])];
export function nearList(){const ids=new Set(H.br.filter(isNear).map(b=>b.femaleId));return alive().filter(a=>ids.has(a.id)&&inSp(a))}
export function mateList(){const ids=new Set(H.br.filter(b=>b.status==='مقرعة').map(b=>b.femaleId));return alive().filter(a=>ids.has(a.id)&&inSp(a))}
export function pushList(){return alive().filter(a=>pregOf(a.id)&&inSp(a))}
export function vaccDue(){return H.he.filter(h=>h.kind==='تطعيم'&&h.next&&!h.nextDone&&dayDiff(today(),h.next)<=14)}
// تكلفة الرأس: كل المصروفات (بدون السحوبات) على عدد الرؤوس الموجودة، واليومية من آخر 30 يوم
export function costPerHead(n){if(!n)return null;const all=S.exp.reduce((s,e)=>s+(+e.amount||0),0),from=addDays(today(),-30),m=S.exp.filter(e=>(e.date||'')>=from).reduce((s,e)=>s+(+e.amount||0),0);return {all:all/n,day:m/30/n}}
export function statCards(){
  const F=a=>inSp(a)&&(HS.hb==='all'||(a.breed||'غير محدد')===HS.hb),al=alive().filter(F);
  const un=(HS.hb==='all'&&(!HS.hsp||HS.hsp==='all'))?H.gr.reduce((s,g)=>s+(+g.count||0),0):0;
  const bs=births().filter(b=>{const f=aById(b.femaleId);return !f||F(f)});
  const kids=H.an.filter(a=>a.src==='ولادة'&&F(a));
  const cards=[];const row=(l,x,cls)=>{const r=el('div','sr'+(cls?' '+cls:''));r.append(el('span',null,l),el('strong',null,String(x)));return r};
  const card=(ic,t,...ch)=>{const c=el('div','hc');const h=el('div','hch');h.append(el('i',null,ic),el('b',null,t));c.append(h);const g=el('div','srs');ch.forEach(x=>{if(x.classList.contains('big'))h.append(x);else if(x.classList.contains('sr'))g.append(x);else c.append(x)});if(g.children.length)h.after(g);cards.push(c);return c};
  const lg=(r,c)=>{r.classList.add('lgd');r.style.setProperty('--lc',c);return r};const n=al.length+un,cp=costPerHead(n);
  card('🐑','إجمالي عدد الحلال',row('رأس',n,'big'),row('ذكور / إناث',al.filter(a=>a.sex==='ذكر').length+' / '+al.filter(a=>a.sex==='أنثى').length),row('تكلفة الرأس',cp?fmt(cp.all)+' ريال':'—'),row('التكلفة اليومية',cp?cp.day.toFixed(2)+' ريال':'—'),el('div','hint hcn','تكلفة الرأس = كل مصروفات المراح ÷ عدد الرؤوس الموجودة، والتكلفة اليومية من مصروفات آخر 30 يومًا.'));
  const tw=bs.filter(b=>(b.kidsTotal||0)>=2).length;
  card('👯','المتاومة',row('عدد الولادات',bs.length),row('توأم أو أكثر',tw),row('نسبة المتاومة',bs.length?(tw/bs.length*100).toFixed(1)+' ٪':'0 ٪'));
  const mt=H.br.filter(b=>b.status==='مقرعة'&&aById(b.femaleId)&&F(aById(b.femaleId))&&aById(b.femaleId).status==='موجود').length,pg=al.filter(a=>pregOf(a.id)).length,nr=al.filter(a=>isNear(pregOf(a.id))).length;
  const c3=card('🐏','التقريع والدافع');const bx=el('div','two three');for(const [l,x] of [['مقرّعة',mt],['دافع',pg],['قريب الولادة',nr]]){const t=el('div','tb');t.append(el('b',null,String(x)),el('span',null,l));bx.append(t)}c3.append(bx,el('div','hint hcn','قريب الولادة: ولادتها المتوقعة خلال '+nDay(NEARD)+'.'));
  const y0=addDays(today(),-365),dd=H.an.filter(a=>F(a)&&a.status==='نافق'&&(a.endAt||'')>=y0),dk=kids.filter(a=>a.status==='نافق').length,tot=al.length+dd.length;
  card('🥀','النفوق',row('آخر 12 شهرًا',dd.length),row('النسبة',tot?(dd.length/tot*100).toFixed(1)+' ٪':'0 ٪'),row('المواليد',kids.length),row('نفوق المواليد',dk+(kids.length?' ('+(dk/kids.length*100).toFixed(1)+' ٪)':'')));
  const ab=H.br.filter(b=>b.status==='أجهضت'&&(!aById(b.femaleId)||F(aById(b.femaleId)))).length;
  const c5=card('🍼','الولادات',lg(row('عدد الولادات',bs.length),'var(--acc)'),lg(row('عدد الإجهاض',ab),'#c4783a'));c5.querySelector('.srs').append(donut([['var(--acc)',bs.length],['#c4783a',ab]]));
  const km=kids.filter(a=>a.sex==='ذكر').length,kf=kids.filter(a=>a.sex==='أنثى').length;
  const c6=card('🐑','المواليد',lg(row('الإناث',kf),'#9dc209'),lg(row('الذكور',km),'#c4783a'));c6.querySelector('.srs').append(donut([['#9dc209',kf],['#c4783a',km]]));
  const tb={};al.forEach(a=>{const k=a.breed||'غير محدد';(tb[k]=tb[k]||{m:0,f:0})[a.sex==='ذكر'?'m':'f']++});
  const c8=card('⚥','التصنيف');const tbl=el('div','tbl');tbl.append(el('span'),el('span',null,'ذكور'),el('span',null,'إناث'));Object.entries(tb).forEach(([k,x])=>tbl.append(el('span','bn',k),el('span','cl',String(x.m)),el('span','cl',String(x.f))));c8.append(tbl);
  return cards;
}
export const HGR=[
 ['يحتاج متابعة',['near','wean','vacc','sick','mated','nopush']],
 ['القطيع',['fem','mal','lamb','push','nurs','twin','unp','fat','pens']],
 ['السجلات',['mate','prev','chk','wts','dead','reps']]];
export function homePage(){
  const v=el('div');HS.hb=HS.hb||'all';HS.hsp=HS.hsp||'all';
  const wrap=el('section','hwrap');
  const sels=el('div','hsels');
  const mkSel=(lbl,opts,cur,on)=>{const s=el('label','hsel');s.append(el('span',null,lbl));const sl=document.createElement('select');opts.forEach(([k,t])=>{const o=document.createElement('option');o.value=k;o.textContent=t;sl.append(o)});sl.value=cur;sl.onchange=()=>on(sl.value);s.append(sl);return s};
  const sps=spList();if(sps.length>1)sels.append(mkSel('نوع الحلال',[['all','الكل'],...sps.map(k=>[k,k])],HS.hsp,x=>{HS.hsp=x;HS.hb='all';renderHerd()}));
  const brs=[...new Set(H.an.filter(inSp).map(a=>a.breed||'غير محدد'))].sort();
  sels.append(mkSel('السلالة',[['all','الكل'],...brs.map(b=>[b,b])],HS.hb,x=>{HS.hb=x;renderHerd()}));wrap.append(sels);
  const car=el('div','hcar'),cs=statCards();
  const trk=el('div','hctr');cs.forEach(c=>trk.append(c));car.append(trk);
  const dots=el('div','dots');let ci=0;
  const fitH=()=>{cs.forEach(c=>c.style.height='');const m=Math.max(0,...cs.map(c=>c.offsetHeight));if(m){cs.forEach(c=>c.style.height=m+'px');car.style.height=m+'px'}};const goC=(i,anim=true)=>{ci=Math.max(0,Math.min(cs.length-1,i));trk.style.transition=anim?'':'none';trk.style.transform='translateX('+(ci*100)+'%)';if(!anim)fitH();[...dots.children].forEach((d,j)=>d.className=j===ci?'on':'')};
  cs.forEach((_,i)=>{const d=el('i',i?'':'on');d.onclick=()=>goC(i);dots.append(d)});
  {let x0=0,y0=0,dx=0,drag=null;
   car.addEventListener('touchstart',e=>{const t=e.touches[0];x0=t.clientX;y0=t.clientY;dx=0;drag=null},{passive:true});
   car.addEventListener('touchmove',e=>{const t=e.touches[0],ddx=t.clientX-x0,ddy=t.clientY-y0;if(drag===null&&(Math.abs(ddx)>6||Math.abs(ddy)>6))drag=Math.abs(ddx)>Math.abs(ddy);if(!drag)return;if(e.cancelable)e.preventDefault();dx=ddx;const w=car.getBoundingClientRect().width||1;let pc=dx/w*100;if((ci===0&&dx<0)||(ci===cs.length-1&&dx>0))pc/=3;trk.style.transition='none';trk.style.transform='translateX(calc('+(ci*100)+'% + '+pc+'%))'},{passive:false});
   car.addEventListener('touchend',()=>{if(drag){const w=car.getBoundingClientRect().width||1;goC(Math.abs(dx)>w*.18?ci+(dx>0?1:-1):ci)}drag=null},{passive:true});
   car.addEventListener('touchcancel',()=>{if(drag)goC(ci);drag=null},{passive:true});
   requestAnimationFrame(()=>requestAnimationFrame(()=>goC(0,false)));addEventListener('resize',()=>car.isConnected&&goC(ci,false))}
  wrap.append(car,dots);v.append(wrap);
  {const sb=el('button','bigbtn','🔎 البحث الذكي: اكتب رقم الرأس لعرض ملفه كاملًا');sb.type='button';sb.onclick=()=>openCat2('ss');v.append(sb)}
  const s=el('div','hsch');const si=document.createElement('input');si.type='search';si.placeholder='ابحث برقم أو كلمة دلالية';si.setAttribute('enterkeyhint','search');const sb=el('button','hsgo');sb.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';sb.type='button';sb.setAttribute('aria-label','بحث');const go=()=>{HS.q=si.value.trim();setSec('flock')};sb.onclick=go;si.onkeydown=e=>{if(e.key==='Enter')go()};s.append(sb,si);v.append(s);
  // المربعات ثلاث مجموعات، وأي مربع جديد ما له مجموعة يطلع في السجلات
  const inG=new Set(HGR.flatMap(x=>x[1]));HGR.forEach(([gt,ks],gi)=>{v.append(el('h2','hsec',gt));
   const g=el('div','cats hcats');[...ks,...(gi===HGR.length-1?HCATS.map(c=>c[0]).filter(k=>!inG.has(k)&&k!=='ss'):[])].map(k=>HCATS.find(c=>c[0]===k)).forEach(([k,,t,cnt])=>{const b=el('button','cat');b.type='button';b.dataset.g=TGRP[k]||'herd';const n=cnt();const top=el('div','ct');const i=el('span','cic');i.innerHTML=tIcon(k);top.append(i);const c=el('b','cn',n?String(n):k==='mate'||k==='reps'?'':'—');if(!n)c.classList.add('z');top.append(c);b.append(top,el('span','cl',t));b.onclick=()=>openCat(k);g.append(b)});v.append(g)});
  // تنبيه مختصر فوق الصفحة بدل قائمة التنبيهات تحت (القائمة كاملة في الجرس)
  const al=herdAlerts();if(al.length){const a=al[0],bn=el('button','abn'+(a.d<0&&a.k!=='m'?' late':''));bn.type='button';
    const tx=el('span','abt');tx.append(el('b',null,a.t),el('small',null,a.s));bn.append(el('span','abi',a.ic),tx);
    if(al.length>1)bn.append(el('span','abc','+'+(al.length-1)));bn.append(el('span','abch','‹'));
    bn.onclick=()=>al.length>1?openBell():alertRow(a).click();v.prepend(bn)}
  return v;
}

/* ================= بطاقة الرأس ================= */
// شعار الوسم: شكل وسم الأذن ومكتوب عليه الرقم
export function tagInk(col){let h=(col||'#2fb344').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);return (0.299*r+0.587*g+0.114*b)/255>.62?'#1d1d1b':'#fff'}
// نفس شكل الرقم في بطاقات الحلال، بحجم أكبر
export function headTag(n,col){const g=el('div','gtag htg'+(String(n||'').length>3?' sm':''),n||'—');g.style.background=col;g.style.color=tagInk(col);return g}
export function earTag(n,col){const lum=(h=>{h=(h||'#2fb344').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);return (0.299*r+0.587*g+0.114*b)/255})(col);
  const w=el('div','etag');w.innerHTML='<svg viewBox="0 0 64 76" aria-hidden="true"><path d="M24 2h16a6 6 0 0 1 6 6v8h8a8 8 0 0 1 8 8v42a8 8 0 0 1-8 8H10a8 8 0 0 1-8-8V24a8 8 0 0 1 8-8h8V8a6 6 0 0 1 6-6z" fill="'+(col||'#2fb344')+'"/><path d="M6 66V26" stroke="rgba(255,255,255,.28)" stroke-width="2" stroke-linecap="round"/><circle cx="32" cy="10" r="4.2" fill="var(--card)"/><circle cx="32" cy="10" r="4.2" fill="none" stroke="rgba(0,0,0,.18)"/></svg>';
  const t=el('b',null,n||'—');t.style.color=lum>.62?'#1d1d1b':'#fff';if(String(n||'').length>3)t.classList.add('sm');w.append(t);return w}

// أيقونات خطية موحدة لمربعات الرئيسية
export const TI={
 sheep:'<path d="M6.5 10a3 3 0 0 1 5-2.2A3 3 0 0 1 17 9.5a2.6 2.6 0 0 1 .3 5.2H6.7a2.4 2.4 0 0 1-.2-4.7z"/><path d="M8.5 14.7v3.5M11.5 14.7v3.5M14.5 14.7v3.5"/><path d="M17.5 10.5c1.3-.6 2.5 0 3 1"/>',
 syringe:'<path d="m18 2 4 4M17 7l3-3M19 9l-9.6 9.6a2.1 2.1 0 0 1-3 0l-1-1a2.1 2.1 0 0 1 0-3L15 5M9.5 11.5l3 3M5.5 18.5 2 22M14 4l6 6"/>',
 clip:'<rect x="5" y="4.5" width="14" height="17" rx="2.5"/><path d="M9 3h6v3H9zM12 10.5v6M9 13.5h6"/>',
 fem:'<circle cx="12" cy="9" r="5"/><path d="M12 14v7M9 18h6"/>',
 male:'<circle cx="10" cy="14" r="5"/><path d="m13.5 10.5 6-6M15 4.5h4.5V9"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4M12 13.5v3l2 1.2"/>',
 heart:'<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
 rings:'<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',
 book:'<path d="M5 4h9.5A3.5 3.5 0 0 1 18 7.5V21H8.5A3.5 3.5 0 0 1 5 17.5z"/><path d="M5 17.5A3.5 3.5 0 0 1 8.5 14H18M9 8h5"/>',
 minus:'<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12h7"/>',
 bottle:'<path d="M10 2.5h4M10.5 2.5v3M13.5 2.5v3"/><rect x="8" y="5.5" width="8" height="16" rx="2.5"/><path d="M8 11h3M8 15h3"/>',
 drop:'<path d="M12 3s6.5 6.8 6.5 11.3a6.5 6.5 0 0 1-13 0C5.5 9.8 12 3 12 3z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
 twins:'<circle cx="8.5" cy="8" r="3"/><circle cx="16" cy="9" r="2.5"/><path d="M3 20a5.5 5.5 0 0 1 11 0M14 20a4 4 0 0 1 7 0"/>',
 slash:'<circle cx="12" cy="12" r="8.5"/><path d="m6 18 12-12"/>',
 broken:'<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/><path d="m12 7.2-1.6 3.3 3 1.8-1.4 3.2"/>',
 shield:'<path d="M12 3 19 6v6c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6z"/><path d="M12 9v6M9 12h6"/>',
 steth:'<path d="M6 3v6a5 5 0 0 0 10 0V3"/><path d="M11 14v2.5a4 4 0 0 0 8 0V14"/><circle cx="19" cy="12" r="2"/>',
 scale:'<path d="M12 4v16M6 20h12M5 7.5h14"/><path d="m7 7.5-3 6.5h6zM17 7.5l-3 6.5h6z"/>',
 barn:'<path d="M3.5 11 12 4l8.5 7v9.5h-17z"/><path d="M9 20.5v-6h6v6M9 14.5l6 6M15 14.5l-6 6"/>',
 chart:'<path d="M4 20.5h16M6.5 17v-6M11 17V6M15.5 17v-8M20 17v-4"/>',
 edit:'<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
 trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
 coin:'<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.9 2.5 2-1.1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5V8M12 16v1.5"/>',
 knife:'<path d="M14 3 4 13l3 3 10-10c1.5-1.5 1.5-3.5 0-5z"/><path d="m7 16 2 5 3-1-2-4"/>'
};
export const TMAP={lamb:'sheep',vacc:'syringe',sick:'clip',fem:'fem',mal:'male',near:'cal',push:'heart',mated:'rings',mate:'book',nopush:'minus',nop:'minus',wean:'bottle',nurs:'drop',twin:'twins',unp:'slash',dead:'broken',prev:'shield',chk:'steth',fat:'scale',wts:'scale',pens:'barn',reps:'chart',birth:'bottle',abort:'broken',sold:'chart'};
export const TGRP={push:'br',mated:'br',mate:'br',near:'br',nopush:'br',twin:'br',nurs:'br',wean:'herd',lamb:'herd',fem:'herd',mal:'herd',vacc:'hl',sick:'hl',prev:'hl',chk:'hl',dead:'loss',unp:'loss',fat:'tool',wts:'tool',pens:'tool',reps:'tool'};
export function tIcon(k){return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(TI[TMAP[k]]||TI.sheep)+'</svg>'}
export function youngAge(a){if(!a.birth)return '';const d=dayDiff(a.birth,today());if(d<0)return '';if(d<60)return nDay(d);const m=amon(a.birth);return m!==null&&m<12?Math.floor(m)+' '+(Math.floor(m)>=3&&Math.floor(m)<=10?'أشهر':'شهر'):''}
export function tagCard(a,compact,own){
  const col=tcol(a),b=el('button','tg'+(compact===true?'':' tgl'));b.type='button';b.style.setProperty('--tc2',col);
  const s=a.status==='موجود'&&a.sex==='أنثى'?brState(openBr(a.id)):null;
  if(compact===true){b.classList.add('tnum','tnc');const g=el('div','gtag',a.tag||'—');g.style.background=col;g.style.color=tagInk(col);if(String(a.tag||'').length>3)g.classList.add('sm');b.append(g);if(s)b.append(el('i','bdot '+s.c))}
  else if(compact==='tag'){b.classList.remove('tgl');b.classList.add('tgk');
    const hd=el('div','kt');{const g=el('div','gtag',a.tag||'—');g.style.background=col;g.style.color=tagInk(col);if(String(a.tag||'').length>3)g.classList.add('sm');hd.append(g)}const nm=el('div','kh');nm.append(el('div','kb',a.breed||'سلالة غير محددة'));
    const m=el('div','km');m.append(document.createTextNode([a.sex||'—',a.birth?ageClass(amon(a.birth),spOf(a)):'',youngAge(a)].filter(Boolean).join('، ')));nm.append(m);hd.append(nm);b.append(hd);
    const ft=el('div','kf');if(a.status==='موجود'&&a.purpose)ft.append(el('span','kst',a.purpose));if(s)ft.append(el('span','kst '+s.c,s.t));else if(a.status!=='موجود')ft.append(el('span','kst bad',a.status));else{const w=weanLeft(a);if(w!==null&&w<=7)ft.append(el('span',w<0?'kst bad':'kst warn',w<0?'فطام متأخر':'فطام قريب'))}
    if(!own){const mo=a.motherId&&aById(a.motherId);if(mo&&amon(a.birth)!==null&&amon(a.birth)<12)ft.append(el('span','kst kmo','الأم '+(mo.tag||'بدون رقم')))}
    if(ft.childNodes.length)nm.append(ft)}
  else if(compact==='sq'){b.classList.remove('tgl');b.classList.add('tlr');
    const sq=el('span','tsqn',a.tag||'—');sq.style.background=col;sq.style.color=(typeof tagInk==='function'?tagInk(col):'#fff');
    const tx=el('span','tlt');const l1=el('span','tl1');l1.append(el('b',null,a.breed||'سلالة غير محددة'));const sub=[a.sex,a.birth?ageClass(amon(a.birth),spOf(a)):''].filter(Boolean).join('، ');if(sub)l1.append(el('small',null,' ('+sub+')'));
    const g=a.groupId&&H.gr.find(x=>x.id===a.groupId);tx.append(l1,el('span','tl2',g?g.name:'بدون حظيرة'));b.append(sq,tx);
    let pl=null;if(s)pl=el('span','kst '+s.c,s.t);else if(a.status!=='موجود')pl=el('span','kst bad',a.status);else{const w=weanLeft(a);if(w!==null&&w<=7)pl=el('span',w<0?'kst bad':'kst warn',w<0?'فطام متأخر':'فطام قريب')}
    if(pl)b.append(pl);else{const ch=el('span','tch');ch.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6 8.5 12l6 6"/></svg>';b.append(ch)}}
  else{
    const body=el('div','tgb');body.append(el('span','tp','وسم: '+(a.tag||'بدون رقم')),el('b',null,a.breed||(a.name||'سلالة غير محددة')));
    const m=el('span','tm');m.append(el('i','sx'+(a.sex==='ذكر'?' m':a.sex==='أنثى'?'':' u')),document.createTextNode([a.sex||'الجنس غير محدد',ageStr(a.birth)+(a.ageEst&&a.birth?' تقريباً':''),a.birth?ageClass(amon(a.birth),spOf(a)):''].filter(Boolean).join('، ')));body.append(m);
    if(s)body.append(el('span','tag bst '+s.c,s.t));
    if(a.status!=='موجود')body.append(el('em',null,a.status));b.append(body);
    if(spList().length>1){const sd=el('div','tgs');const si=el('span','si');si.innerHTML=spArt(spOf(a));sd.append(si);b.append(sd)}
  }
  const rb=a.status==='مباع'?'مباع':a.purpose||'';if(rb&&compact!=='sq'&&compact!=='tag')b.append(el('span','rib',rb))
  b.onclick=()=>openAnimalPage(a.id);return b;
}

/* ================= صفحة الرأس ================= */
export function openAssignTag(a,back){
  const f=mkSheet('تخصيص رقم',`<div class="hint" style="text-align:right;color:var(--ink)">${a.sex==='ذكر'?'مولود ذكر':'مولودة أنثى'}، ولادة ${dstr(a.birth)}</div><label for="tg">رقم الوسم</label><input id="tg" class="big-in" type="text" inputmode="numeric" size="1" placeholder="مثال: 125"><label for="cl">لون الوسم <small>(اختياري)</small></label><input id="cl" type="text" size="1" placeholder="مثال: أخضر"><div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ الرقم</button>`);
  const q=x=>f.querySelector(x);q('#cl').value=a.color||'';
  q('#sv').onclick=async()=>{const t=val(f,'#tg');if(!t){q('#er').textContent='اكتب الرقم.';return}if(H.an.some(x=>x.id!==a.id&&x.tag===t&&x.status==='موجود')){q('#er').textContent='هذا الرقم مسجل لرأس آخر.';return}
    q('#sv').disabled=true;try{await commit([['animals',a.id,{tag:t,color:val(f,'#cl')},true]]);closeSheet();toast('تم تخصيص الرقم ✓');if(back)setTimeout(back,80)}catch(x){q('#er').textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f);
}
/* صورة الرأس محفوظة في سجل مستقل (photos) وتنزل لما تنفتح صفحته بس، فما تنقرا مع القطيع كل مرة.
   الصور القديمة داخل سجل الرأس (photo) تبقى تنعرض مثل ما هي. v يتأكد إن النسخة المحفوظة في الجوال هي الأحدث */
const PIC=new Map();
export function loadPic(id,v){const k=id+':'+v;if(PIC.has(k))return Promise.resolve(PIC.get(k));const r=fc('photos').doc(id),dat=d=>d&&d.exists?d.data()||{}:{};
  return r.get({source:'cache'}).then(d=>dat(d).v===v?d:r.get(),()=>r.get()).then(d=>{const s=dat(d).d||'';if(s)PIC.set(k,s);return s}).catch(()=>'')}
export function openAnimalPage(id,tab){
  const a=aById(id);if(!a)return;const fem=a.sex==='أنثى',sp=spOf(a),ob=fem?openBr(id):null;
  tab=tab||(fem?'prod':'vacc');if(tab==='mate'&&fem&&ob&&ob.status==='حامل')tab='preg';
  const reopen=()=>{nextSheet(()=>openAnimalPage(id,tab),'same')};
  const f=el('div','apg');const col=tcol(a);
  const ic=n=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+n+'</svg>';
  const m=amon(a.birth),fi=document.createElement('input');fi.type='file';fi.accept='image/*';fi.hidden=true;
  fi.onchange=async()=>{const fl=fi.files[0];if(!fl)return;try{const d=await shrink(fl),v=Date.now();PIC.set(id+':'+v,d);await commit([['photos',id,{d,v}],['animals',id,{photo:'',pic:v},true]]);reopen()}catch(e){notice('تعذّر حفظ الصورة. '+why(e&&e.code))}};
  const size=headHero(f,{photo:a.photo||(a.pic?loadPic(id,a.pic):''),file:fi,tag:headTag(a.tag,col),col,title:a.breed||sp,sub:[a.name,a.tag?'':'بدون رقم',a.sex||'الجنس غير محدد',m!==null&&ageClass(m,sp)+(a.ageEst?' تقريباً':''),sp,a.tag2&&'الرقم الثانوي '+a.tag2].filter(Boolean).join('، '),onBack:closeSheet,onMore:()=>openAnimal(id,tab)});
  const w=el('div','snw');f.append(w);
  // ===== الشرائح =====
  const chips=el('div','idch');const chip=(t,c)=>chips.append(el('span','idchip'+(c?' '+c:''),t));
  if(a.status!=='موجود')chip(a.status,'bad');else{const s0=brState(ob);if(s0)chip(s0.t,s0.c)}
  {const hw=a.status==='موجود'&&heldBy(id,today());if(hw)chip(heldTxt(hw),'hold')}
  if(a.purpose)chip(a.purpose,'dark');
  if(chips.children.length)w.append(chips);
  // نفتح النموذج، وبعد الحفظ أو الرجوع نرجع لنفس الصفحة والتبويب
  const go=fn=>{nextSheet(fn);window.__retAnimal=id;window.__retTab=tab};
  // ===== المعلومات =====
  const lw=lastWeights()[id];
  const info=el('div','sni');const bx=(l,v,cls,svg,fn)=>{const x=el(fn?'button':'div','snc'+(cls?' '+cls:''));const ii=el('span','sic');ii.innerHTML=ic(svg);const tx=el('div','stx');tx.append(el('small',null,l),el('b',null,v));x.append(ii,tx);if(fn){x.type='button';x.onclick=fn;const c=el('span','snv');c.innerHTML=ic('<path d="m14 6-6 6 6 6"/>');x.append(c)}if(fn)x.classList.add('wide');info.append(x);return x};
  const IC_CAL='<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',IC_CLK='<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',IC_BARN='<path d="M3.5 11 12 4l8.5 7v9.5h-17z"/><path d="M9 20.5v-6h6v6"/>',IC_W='<path d="M12 4v16M6 20h12M5 7.5h14"/><path d="m7 7.5-3 6.5h6zM17 7.5l-3 6.5h6z"/>',IC_B='<path d="M10 2.5h4M10.5 2.5v3M13.5 2.5v3"/><rect x="8" y="5.5" width="8" height="16" rx="2.5"/>',IC_P='<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>';
  bx('تاريخ الولادة',a.birth?(a.ageEst?'تقريبي، '+dstr(a.birth):dstr(a.birth)):'—','',IC_CAL);
  bx('العمر',m===null?'—':ageStr(a.birth),'',IC_CLK);
  bx('الحظيرة',gname(a.groupId),'',IC_BARN);
  if(lw)bx('آخر وزن',lw[lw.length-1].kg+' كجم','',IC_W);
  if(a.birth&&a.status==='موجود'){if(a.weanedAt)bx('الفطام','فُطم '+dstr(a.weanedAt),'',IC_B);else{const wd=weanLeft(a);if(wd!==null&&wd<=60){bx('الفطام',wd<0?'متأخر '+nDay(-wd):wd===0?'اليوم':'بعد '+nDay(wd),wd<=0?'bad':'',IC_B,()=>openWean(a,()=>openAnimalPage(a.id)))}}}
  if(a.adhi)bx('الأضحية','معلّم أضحية','','<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>');
  if(a.src==='ولادة'||a.motherId||a.fatherId){const mo=aById(a.motherId),fa=aById(a.fatherId);if(mo)bx('الأم',alabel(mo),'',IC_P,()=>nextSheet(()=>openAnimalPage(mo.id)));if(fa)bx('الأب',alabel(fa),'',IC_P,()=>nextSheet(()=>openAnimalPage(fa.id)));}
  if(a.buyPrice)bx('سعر الشراء',fmt(a.buyPrice)+' ريال','','<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M14.5 9.5c-.5-1-4.5-1.3-4.5.6 0 2.2 4.6 1 4.6 3.4 0 1.900-4.300 1.700-4.900.4"/>');
  {const ft=info.querySelectorAll('.snc:not(.wide)');if(ft.length%2)ft[ft.length-1].classList.add('wide')}
  w.append(info);
  const kids=H.an.filter(x=>fem?x.motherId===id:x.fatherId===id);
  // ===== السجلات: كلها في شريط واحد يتحرك يمين ويسار =====
  const T={prod:[fem?'إنتاجها':'إنتاجه','sheep'],births:['الولادات','bottle'],mate:['التقريع','rings'],preg:['الدافع','heart'],vacc:['التطعيم','syringe'],sick:['العلاج','pill'],weight:['الأوزان','scale'],health:['الوقائية','drop'],notes:['ملاحظات','doc']};
  const main=fem?['prod',ob&&ob.status==='حامل'?'preg':'mate','vacc','sick']:['vacc','sick','prod','mate'],more=Object.keys(T).filter(k=>!main.includes(k)&&(fem||(k!=='births'&&k!=='preg')));
  const tb=el('div','snav');tb.setAttribute('role','group');tb.setAttribute('aria-label','السجلات');const body=el('div','abody');
  const pickTab=k=>{if(!k||tab===k)return;tab=k;paint();rise(body);enter(body)};
  const nav=()=>{if(!tb.children.length)[...main,...more].forEach(k=>{const b=el('button','snq'),c=el('span','sno');b.type='button';b.dataset.k=k;c.innerHTML=svgOf(T[k][1],22);b.append(c,el('small',null,T[k][0]));b.onclick=()=>pickTab(k);tb.append(b)});
    [...tb.children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===tab)));const on=tb.querySelector('[aria-pressed=true]');if(on&&tb.clientWidth){const r=on.getBoundingClientRect(),t=tb.getBoundingClientRect();if(r.left<t.left+20)tb.scrollLeft-=t.left+56-r.left;else if(r.right>t.right-20)tb.scrollLeft+=r.right-t.right+56}};
  const mine=fn=>H.he.filter(h=>fn(h)&&(h.target&&(h.target.t==='all'||(h.target.t==='ids'&&(h.target.ids||[]).includes(id))||(h.target.t==='group'&&h.target.id===a.groupId)))).sort((x,y)=>(y.date||'').localeCompare(x.date||''));
  const rowsOf=(arr,fn,empty)=>{arr.length?arr.forEach(x=>body.append(fn(x))):body.append(el('div','empty',empty||'لا توجد سجلات'))};
  const hrow=h=>{const r=el('button','arow');r.type='button';r.append(el('span',null,(HKI[h.kind]||'💉')+' '+(h.name||h.kind)),el('small',null,dstr(h.date)+(h.next&&!h.nextDone?'، القادم '+dstr(h.next):'')+(h.dstatus?'، '+h.dstatus:'')));r.onclick=()=>go(()=>h.kind==='مرض'?openSick(null,h):openHealth(null,h));return r};
  const addBtn=(t,fn)=>{const b=el('button','bigbtn',t);b.type='button';b.onclick=()=>go(fn);body.append(b)};
  const brRow=b=>{const r=el('button','arow');r.type='button';const s=brState(b);r.append(el('span',null,(fem?'':alabel(aById(b.femaleId))+'، ')+(s?s.t:brl(b.status))+(b.kidsTotal?'، '+nHd(b.kidsTotal):'')),el('small',null,'تقريع '+dstr(b.date)));r.onclick=()=>{openBreedActions(b)};return r};
  const kidRow=k=>{const r=el('div','arow kid');const ic=el('span','si');ic.innerHTML=spArt(spOf(k));const t=el('span');t.append(ic,document.createTextNode(' '+(k.tag?'#'+k.tag:'بدون رقم')+'، '+(k.sex||'')+(k.status!=='موجود'?'، '+k.status:'')));
    const sub=el('small',null,'ولادة '+dstr(k.birth)+(fem?'':(k.motherId?'، الأم '+alabel(aById(k.motherId)):'')));const l=el('div','kl');l.append(t,sub);l.onclick=()=>{nextSheet(()=>openAnimalPage(k.id))};r.append(l);
    if(!k.tag&&k.status==='موجود'){const b=el('button','chip asg','تخصيص رقم');b.type='button';b.onclick=()=>{nextSheet(()=>openAssignTag(k,()=>openAnimalPage(id,'prod')))};r.append(b)}return r};
  const paint=()=>{nav();body.replaceChildren();
    if(tab==='vacc'){addBtn('+ إضافة تطعيم',()=>{window._hk='تطعيم';openHealth([id])});
      const vs=mine(h=>h.kind==='تطعيم'),up=vs.filter(h=>h.next&&!h.nextDone).sort((x,y)=>x.next.localeCompare(y.next));
      if(up.length){body.append(el('div','grp','التطعيمات القادمة'));up.forEach(h=>{const d=dayDiff(today(),h.next),c=el('div','vcard'+(d<0?' late':''));
        const t=el('div','vt');t.append(el('b',null,h.name||'تطعيم'),el('span','vd',d<0?'متأخر '+nDay(-d):d===0?'اليوم':'بعد '+nDay(d)));
        c.append(t,el('small',null,'الموعد '+dstr(h.next)+'، تكرار التطعيم'));
        const ac=el('div','vac');const dn=el('button','chip','✓ تم التطعيم');dn.type='button';dn.onclick=()=>go(()=>doneHealth(h));
        const stp=el('button','chip','✕ إيقاف التكرار');stp.type='button';stp.onclick=async ()=>{if(!await ask('إيقاف تكرار '+(h.name||'التطعيم')+'؟ سيبقى في السجل.'))return;commit([['health',h.id,{nextDone:true},true]]).then(reopen)};
        ac.append(dn,stp);c.append(ac);body.append(c)})}
      body.append(el('div','grp','السجل'));rowsOf(vs,h=>{const r=hrow(h);if(h.note||h.target&&h.target.t!=='ids'){const n=el('small','vn',[h.target&&h.target.t!=='ids'?'تم التطعيم لـ'+targetLabel(h)+(h.cost?' بقيمة '+fmt(h.cost)+' ريال':''):'',h.note||''].filter(Boolean).join('، '));r.append(n);r.classList.add('col')}return r},'لا يوجد تطعيم مسجل')}
    else if(tab==='health'){addBtn('+ تجريع / فحص / علاج وقائي',()=>{window._hk='تجريع';openHealth([id])});rowsOf(mine(h=>h.kind!=='مرض'&&h.kind!=='تطعيم'),hrow)}
    else if(tab==='sick'){addBtn('+ تسجيل حالة مرضية',()=>openSick([id]));rowsOf(mine(h=>h.kind==='مرض'||h.kind==='علاج'),hrow,'لا توجد أمراض مسجلة')}
    else if(tab==='weight'){addBtn('+ تسجيل وزن',()=>openWeights([id]));rowsOf((lw||[]).slice().reverse(),w=>{const r=el('div','arow');r.append(el('span',null,w.kg+' كجم'),el('small',null,dstr(w.date)));return r},'لا توجد أوزان مسجلة')}
    else if(tab==='notes'){addBtn('+ إضافة ملاحظة',()=>openItem('note',null,id));rowsOf(H.it.filter(i=>i.type==='note'&&i.animalId===id).sort((x,y)=>(y.date||'').localeCompare(x.date||'')),n=>{const r=el('button','arow');r.type='button';r.append(el('span',null,n.text),el('small',null,dstr(n.date)));r.onclick=()=>go(()=>openItem('note',n));return r},'لا توجد ملاحظات')}
    else if(tab==='mate'){
      if(fem){
        const kv0=(c,l,x)=>{const r=el('div','kv');r.append(el('span',null,l),el('strong',null,x));c.append(r)};
        if(a.status!=='موجود'){rowsOf([],null,'الرأس '+a.status+'.')}
        else if(ob&&ob.status==='مقرعة'){const c=el('div','bcard '+(brState(ob)||{c:''}).c);const s=brState(ob);c.append(el('div','bst2',s.t));
          kv0(c,'الفحل',ramName(ob));kv0(c,'تاريخ التقريع',dstr(ob.date));kv0(c,'الولادة المتوقعة',dstr(ob.expected));
          const acts=el('div','bacts');const ab=(t,cls,fn)=>{const b=el('button','bab '+cls,t);b.type='button';b.onclick=fn;acts.append(b)};
          ab('✓ تأكيد الحمل','ok',()=>brSet(ob,'حامل',reopen));ab('غير دافع','mu',()=>brSet(ob,'لم تحمل',reopen));
          const ed=el('button','bed');ed.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/></svg>تعديل';ed.type='button';ed.onclick=()=>{nextSheet(()=>openBreeding(null,ob))};
          const dl=el('button','bed del');dl.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>حذف';dl.type='button';dl.onclick=async ()=>{if(!await ask('حذف سجل التقريع؟'))return;commit([['breeding',ob.id,null]]).then(reopen)};
          const er=el('div','bedr');er.append(ed,dl);c.append(acts,er);body.append(c)}
        else if(ob){const c=el('div','hint');c.textContent='هذه الأنثى دافع حاليًا، وتفاصيلها في تبويب الدافع.';body.append(c);const g=el('button','bigbtn','عرض الدافع');g.type='button';g.onclick=()=>{tab='preg';paint()};body.append(g)}
        else addBtn('+ تسجيل تقريع',()=>openBreeding(id));
        const all=H.br.filter(b=>b.femaleId===id&&!brNoMate(b)).sort((x,y)=>(y.date||'').localeCompare(x.date||''));
        if(all.length){body.append(el('div','grp','سجل التقريع'));const tl=el('div','tline');all.forEach(b=>{const g=el('button','tlg');g.type='button';g.onclick=()=>{openBreedActions(b)};
          const res=b.status==='مقرعة'?['بانتظار تأكيد الحمل','']:b.status==='لم تحمل'?['غير دافع','mu']:b.status==='أجهضت'?['أجهضت','bad']:b.status==='ولدت'?['ولدت','ok']:['دافع','ok'];
          const r=el('div','tli');r.append(el('span',null,'تقريع'+(b.maleId||b.ramTag?'، '+ramName(b):'')),el('small',null,dstr(b.date)));g.append(r);
          const r2=el('div','tli '+res[1]);r2.append(el('span',null,res[0]),el('small',null,''));g.append(r2);tl.append(g)});body.append(tl)}
        else if(!ob)body.append(el('div','empty','لا يوجد تقريع مسجل'));
      }else rowsOf(H.br.filter(b=>b.maleId===id).sort((x,y)=>(y.date||'').localeCompare(x.date||'')),brRow,'لا يوجد تقريع مسجل لهذا الفحل')}
    else if(tab==='preg'){
      const kv0=(c,l,x)=>{const r=el('div','kv');r.append(el('span',null,l),el('strong',null,x));c.append(r)};
      if(a.status!=='موجود'){rowsOf([],null,'الرأس '+a.status+'.')}
      else if(ob&&ob.status==='حامل'){const c=el('div','bcard '+(brState(ob)||{c:''}).c);const s=brState(ob);c.append(el('div','bst2',s.t));
        kv0(c,'تاريخ الدافع',dstr(ob.confirmedAt||ob.date));if(!brNoMate(ob)){kv0(c,'الفحل',ramName(ob));kv0(c,'تاريخ التقريع',dstr(ob.date))}kv0(c,'الولادة المتوقعة',dstr(ob.expected));
        const acts=el('div','bacts');const ab=(t,cls,fn)=>{const b=el('button','bab '+cls,t);b.type='button';b.onclick=fn;acts.append(b)};
        ab('تسجيل ولادة','ok',()=>{nextSheet(()=>openBirth(ob))});ab('إجهاض','bad',()=>brSet(ob,'أجهضت',reopen));ab('غير دافع','mu',()=>brSet(ob,'لم تحمل',reopen));
        const ed=el('button','bed');ed.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/></svg>تعديل';ed.type='button';ed.onclick=()=>{nextSheet(()=>brNoMate(ob)?openDafe(null,ob):openBreeding(null,ob))};
        const dl=el('button','bed del');dl.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>حذف';dl.type='button';dl.onclick=async ()=>{if(!await ask('حذف سجل الدافع؟'))return;commit([['breeding',ob.id,null]]).then(reopen)};
        const er=el('div','bedr');er.append(ed,dl);c.append(acts,er);body.append(c)}
      else if(ob){const c=el('div','bcard');c.append(el('div','bst2','مقرّعة، لم يتأكد الحمل'));kv0(c,'تاريخ التقريع',dstr(ob.date));
        const acts=el('div','bacts');const b1=el('button','bab ok','✓ تأكيد الحمل');b1.type='button';b1.onclick=()=>brSet(ob,'حامل',reopen);acts.append(b1);c.append(acts);body.append(c)}
      else addBtn('+ تسجيل دافع',()=>openDafe(id));
      const all=H.br.filter(b=>b.femaleId===id&&(b.confirmedAt||b.status!=='مقرعة')&&b!==ob).sort((x,y)=>((y.confirmedAt||y.date)||'').localeCompare((x.confirmedAt||x.date)||''));
      if(all.length){body.append(el('div','grp','سجل الدافع'));const tl=el('div','tline');all.forEach(b=>{const g=el('button','tlg');g.type='button';g.onclick=()=>{openBreedActions(b)};
        const ev=[b.confirmedAt||brNoMate(b)?['دافع',b.confirmedAt||b.date,'ok']:null,b.status==='ولدت'?['ولدت بتاريخ',b.birthDate,'ok']:b.status==='أجهضت'?['أجهضت بتاريخ',b.endAt||'','bad']:b.status==='لم تحمل'?['غير دافع',b.endAt||'','mu']:null].filter(Boolean);
        if(!ev.length)return;ev.forEach(([l,d,c])=>{const r=el('div','tli '+c);r.append(el('span',null,l+(l==='ولدت بتاريخ'&&b.kidsTotal?' ('+nHd(b.kidsTotal)+')':'')),el('small',null,d?dstr(d):'—'));g.append(r)});tl.append(g)});body.append(tl)}
    }
    else if(tab==='births'){const bs=H.br.filter(b=>b.femaleId===id&&(b.status==='ولدت'||b.status==='أجهضت')).sort((x,y)=>(y.birthDate||y.endAt||y.date||'').localeCompare(x.birthDate||x.endAt||x.date||''));
      if(bs.length){const tw=bs.filter(b=>(b.kidsTotal||0)>=2).length,tk=bs.reduce((s,b)=>s+(b.kidsTotal||0),0);body.append(el('div','hint',nHd(tk)+'، عدد الولادات: '+bs.filter(b=>b.status==='ولدت').length+(tw?'، منها '+tw+' متاومة':'')))}
      if(!bs.length)body.append(el('div','empty','لا توجد ولادات مسجلة'));
      bs.forEach((b,i)=>{const d=document.createElement('details');d.className='bev';if(!i)d.open=true;const sm=document.createElement('summary');sm.append(el('span',null,'📅 '+dstr(b.birthDate||b.endAt||b.date)),el('span','bk2',b.status==='ولدت'?nHd(b.kidsTotal||0)+((b.kidsTotal||0)>=2?'، متاومة':''):'إجهاض'));d.append(sm);
        const kv=(l,x)=>{const r=el('div','kv');r.append(el('span',null,l),el('strong',null,x));d.append(r)};
        kv('الفحل',b.maleId?alabel(aById(b.maleId)):'خارج التطبيق'+(b.ramTag?' #'+b.ramTag:''));
        if(b.status==='ولدت'){const ks=H.an.filter(k=>k.birthId===b.id||(b.kids||[]).includes(k.id));kv('عدد الوفيات',String(b.kidsDead!=null?b.kidsDead:ks.filter(k=>k.status==='نافق'&&k.endAt===b.birthDate).length));
          if(ks.length){const g=el('div','tgrid');ks.forEach(k=>{const c=tagCard(k);c.onclick=()=>{nextSheet(()=>openAnimalPage(k.id))};g.append(c)});d.append(g)}}
        const eb=el('button','bed','تفاصيل الولادة');eb.type='button';eb.onclick=()=>{openBreedActions(b)};d.append(eb);body.append(d)})}
    else if(tab==='prod'){const ub=fem?H.br.filter(b=>b.femaleId===id&&b.status==='ولدت').map(b=>{const ln=H.an.filter(k=>k.birthId===b.id||(b.kids||[]).includes(k.id)||(k.motherId===id&&k.birth&&k.birth===b.birthDate)).length;return{b,n:Math.max(0,(b.kidsTotal||0)-ln)}}).filter(x=>x.n>0):[];const un=ub.reduce((s,x)=>s+x.n,0);const tot=kids.length+un;
      if(tot){const nt=kids.filter(k=>!k.tag&&k.status==='موجود').length+un;const h=el('div','hct');h.append(el('b',null,fem?'مواليدها':'مواليده'),el('span',null,nHd(tot)+(nt?'، منها '+nt+' بدون رقم':'')));body.append(h)}
      const pg=el('div','tgrid tags pgrid');
      kids.slice().sort((x,y)=>(y.birth||'').localeCompare(x.birth||'')).forEach(k=>{const c=tagCard(k,'tag',fem);c.onclick=()=>{nextSheet(()=>openAnimalPage(k.id))};pg.append(c)});
      ub.sort((x,y)=>(y.b.birthDate||'').localeCompare(x.b.birthDate||'')).forEach(({b,n})=>{const c=el('button','tg tgk');c.type='button';const hd=el('div','kt');const g=el('div','gtag','؟');g.style.background='#B9B3A8';g.style.color='#fff';hd.append(g);const nm=el('div','kh');nm.append(el('div','kb','بدون رقم'),el('div','km',nHd(n)+((b.kidsTotal||0)>=2?'، متاومة':'')));const ft=el('div','kf');ft.append(el('span','kst',dstr(b.birthDate)));nm.append(ft);hd.append(nm);c.append(hd);c.onclick=()=>{openBreedActions(b)};pg.append(c)});
      if(pg.children.length)body.append(pg);else body.append(el('div','empty','لا يوجد إنتاج مسجل'));
      const nt=kids.filter(k=>!k.tag&&k.status==='موجود');if(nt.length){body.append(el('div','grp','بدون رقم'));nt.forEach(k=>body.append(kidRow(k)))}}
  };
  w.append(tb,body);paint();showSheet(f,true);size();nav();
}

/* ================= التقارير ================= */
export const RP={from:'',to:'',pre:'all',cat:''};
export function rpIn(d){return !!d&&(!RP.from||d>=RP.from)&&(!RP.to||d<=RP.to)}
export async function xlsOut(name,head,rows){await needXlsx();if(typeof XLSX==='undefined'){toast('تعذّر تحميل ملف الإكسل. تحقق من الاتصال.',1);return}
  const wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};const ws=XLSX.utils.aoa_to_sheet([head,...rows]);ws['!cols']=head.map(()=>({wch:16}));XLSX.utils.book_append_sheet(wb,ws,name.slice(0,28));
  try{const buf=XLSX.write(wb,{bookType:'xlsx',type:'array'});await saveFile(new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),fnm()+'_'+name.replace(/\s+/g,'_')+'.xlsx')}
  catch(e){if(!(e&&e.name==='AbortError'))toast('تعذّر حفظ ملف الإكسل. أعد المحاولة.',1)}}
export const brDate=b=>b.birthDate||b.endAt||b.date;
// عملية البيع المرتبطة بالرأس: من رقم البيع أو من قائمة الرؤوس في الدخل أو في البيع الآجل
export function saleOf(a){const inc=S.inc||[],cr=S.cr||[];
  if(a.saleId){const r=inc.find(x=>x.id===a.saleId)||cr.find(x=>x.id===a.saleId);if(r)return r}
  const r=inc.find(x=>(x.animals||[]).includes(a.id))||cr.find(x=>(x.animals||[]).includes(a.id));if(r)return r;
  // بيع مسجل يدوياً باسم الرأس مثل «بيع بربر 120»: يُعتمد فقط إن كان هو الوحيد الذي يذكر هذا الرقم ولا يرتبط برأس آخر
  if(!a.tag)return null;const t=String(a.tag);const m=inc.filter(x=>!(x.animals||[]).length&&/بيع|مبيع/.test(x.desc||'')&&(String(x.desc||'').match(/\d+/g)||[]).includes(t));
  return m.length===1&&!H.an.some(o=>o!==a&&(o.saleId===m[0].id||(o.status==='مباع'&&String(o.tag)===t)))?m[0]:null}
// تاريخ البيع وسعر الرأس: من الرأس نفسه، وإن نقصا فمن عملية البيع المرتبطة
export function soldInfo(a){const own=+a.salePrice>0?+a.salePrice:0;const r=a.soldAt&&own?null:saleOf(a);const n=r?Math.max(1,(r.animals||[]).length):1;
  return{d:a.soldAt||(r&&r.date)||'',p:own||(r?Math.round((+r.amount||+r.total||0)/n):0)}}
const rpSold=a=>{const d=soldInfo(a).d;return d?rpIn(d):(!RP.from&&!RP.to)};
const sexT=a=>a.sex||'غير محدد';
export const RCATS=[
 ['dead','🥀','النفوق',()=>H.an.filter(a=>a.status==='نافق'&&rpIn(a.endAt)),['الرقم','السلالة','الجنس','النوع','تاريخ النفوق','السبب'],a=>[a.tag||'بدون رقم',a.breed||'',sexT(a),spOf(a),a.endAt||'',a.endNote||'']],
 ['birth','🍼','الولادات',()=>H.br.filter(b=>b.status==='ولدت'&&rpIn(b.birthDate)),['الأم','الفحل','تاريخ الولادة','عدد المواليد','نفوق المواليد'],b=>[alabel(aById(b.femaleId)),ramName(b),b.birthDate||'',b.kidsTotal||0,b.kidsDead||0],b=>b.kidsTotal||0,'مولود'],
 ['push','🤰','الدافع',()=>H.br.filter(b=>b.status==='حامل'&&rpIn(b.date)),['الأم','الفحل','تاريخ التقريع','الولادة المتوقعة'],b=>[alabel(aById(b.femaleId)),ramName(b),b.date||'',b.expected||'']],
 ['nop','⭕','غير دافع',()=>H.br.filter(b=>b.status==='لم تحمل'&&rpIn(b.date)),['الأنثى','الفحل','تاريخ التقريع','التاريخ'],b=>[alabel(aById(b.femaleId)),ramName(b),b.date||'',b.endAt||'']],
 ['abort','💔','الإجهاض',()=>H.br.filter(b=>b.status==='أجهضت'&&rpIn(b.endAt||b.date)),['الأنثى','الفحل','تاريخ التقريع','تاريخ الإجهاض'],b=>[alabel(aById(b.femaleId)),ramName(b),b.date||'',b.endAt||'']],
 ['sick','📋','الحالات المرضية',()=>H.he.filter(h=>h.kind==='مرض'&&rpIn(h.date)),['المرض','الرؤوس','التاريخ','الحالة'],h=>[h.name||'مرض',targetLabel(h),h.date||'',h.dstatus||'تحت العلاج']],
 ['twin','👯','المتاومة',()=>H.br.filter(b=>b.status==='ولدت'&&(b.kidsTotal||0)>=2&&rpIn(b.birthDate)),['الأم','تاريخ الولادة','عدد المواليد'],b=>[alabel(aById(b.femaleId)),b.birthDate||'',b.kidsTotal||0]],
 ['mate','🐏','المقرّعة',()=>H.br.filter(b=>rpIn(b.date)),['الأنثى','الفحل','تاريخ التقريع','الحالة'],b=>[alabel(aById(b.femaleId)),ramName(b),b.date||'',brl(b.status)]],
 ['sold','💰','مبيعات الحلال',()=>H.an.filter(a=>a.status==='مباع'&&rpSold(a)),['الرقم','السلالة','الجنس','تاريخ البيع','سعر البيع','سعر الشراء'],a=>{const x=soldInfo(a);return[a.tag||'بدون رقم',a.breed||'',sexT(a),x.d||'—',x.p,+a.buyPrice||0]},a=>soldInfo(a).p,'ريال'],
];
export function reportView(){
  const v=el('div');
  const rc=el('section','card2 rpc');rc.append(el('h2',null,'دورة إنتاجية'));
  const y=new Date().getFullYear(),pres=[['year','هذه السنة',[y+'-01-01',today()]],['6m','آخر 6 أشهر',[addDays(today(),-182),today()]],['all','الكل',['','']]];
  const setPre=k=>{const p=pres.find(x=>x[0]===k);RP.pre=k;if(p)[RP.from,RP.to]=p[2];renderHerd()};
  if(!RP.pre)RP.pre='all';
  rc.append(chipRow(pres.map(p=>[p[0],p[1]]),RP.pre,setPre));
  const rr=el('div','row2');const mk=(l,k)=>{const d=el('div');const i=document.createElement('input');i.type='date';i.value=RP[k];i.onchange=()=>{RP[k]=i.value;RP.pre='custom';renderHerd()};d.append(el('label',null,l+(RP[k]?'':(k==='from'?' (من البداية)':' (حتى اليوم)'))),i);rr.append(d)};mk('من','from');mk('إلى','to');rc.append(rr);v.append(rc);
  const g=el('div','cats rcats');RCATS.forEach(c=>{const n=c[3]().length;const b=el('button','cat');b.type='button';if(RP.cat===c[0])b.classList.add('on');b.dataset.k=c[0];b.append(el('b','rn',String(n)),el('span',null,c[2]));if(!n)b.classList.add('z');b.onclick=()=>{RP.cat=RP.cat===c[0]?'':c[0];renderHerd();setTimeout(()=>{const x=document.querySelector('.rlist');x&&x.scrollIntoView({behavior:'smooth',block:'start'})},60)};g.append(b)});v.append(g);
  if(RP.cat){const c=RCATS.find(x=>x[0]===RP.cat),arr=c[3](),sec=el('section','card2 rlist');
    const h=el('div','sh2');h.append(el('h2',null,c[1]+' '+c[2]));sec.append(h);
    const sum=el('div','rsum');sum.append(el('b',null,String(arr.length)),el('span',null,c[0]==='birth'||c[0]==='twin'?'ولادة':c[0]==='sick'?'حالة':c[0]==='mate'||c[0]==='push'||c[0]==='nop'||c[0]==='abort'?'سجل':'رأس'));
    if(c[6]){const t=arr.reduce((s,x)=>s+c[6](x),0);sum.append(el('b',null,fmt(t)),el('span',null,c[7]))}sec.append(sum);
    if(c[0]==='sold')sec.append(el('p','hint','يعرض هذا التقرير الرؤوس المرقّمة المبيعة. أما المبيعات في المالية فتشمل كل مبلغ مقبوض، ومنه بيع الحظائر بلا أرقام والمبالغ المسجلة يدوياً. لمراجعة المبيعات غير المرتبطة برأس افتح «مطابقة البيع والذبح» من الإعدادات.'));
    if(!arr.length)sec.append(el('div','empty','لا توجد سجلات في هذه الفترة.'));
    else{const tw=el('div','rtw');const t=el('table','rtb');const th=el('tr');c[4].forEach(x=>th.append(el('th',null,x)));t.append(th);arr.forEach(x=>{const tr=el('tr');c[5](x).forEach((y,i)=>{const td=el('td',null,/^\d{4}-\d\d-\d\d$/.test(String(y))?dstr(y):typeof y==='number'?fmt(y):String(y));tr.append(td)});t.append(tr)});tw.append(t);sec.append(tw);
      const xb=el('button','bigbtn','📥 تصدير إكسل');xb.type='button';xb.onclick=()=>xlsOut(c[2],c[4],arr.map(c[5]));sec.append(xb)}
    v.append(sec)}
  v.append(el('div','grp','ملخص عام'));v.append(summaryReport());
  return v;
}
