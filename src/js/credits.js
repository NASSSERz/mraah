import { BOX, CATS, S, WHO, el, fmt, num, pn, splitAmt, store, toast, why, ask, solo, payQ } from './partners.js';
import { kv, sec } from './finance-view.js';
import { listField } from './lists.js';
import { H, commit, mkSheet, nid, payerList, payerPick, today, val } from './herd-core.js';
import { dstr } from './herd-ui.js';
import { closeSheet, head, showSheet } from './sheets.js';

/* ===== الآجل: بيع وشراء بالدين ===== */
// المسدد لكل عملية آجلة: ينحسب مرة وحدة لكل تحديث، بدل المرور على كل العمليات لكل دين
let pm=null,pk=[];
export const crPaid=c=>{const k=[S.inc,S.exp,S.inc.length,S.exp.length];if(!pm||k.some((x,i)=>x!==pk[i])){pm=new Map();pk=k;[S.inc,S.exp].forEach(a=>a.forEach(x=>{if(x.creditId)pm.set(x.creditId,(pm.get(x.creditId)||0)+(+x.amount||0))}))}return pm.get(c.id)||0};
export const crLeft=c=>Math.max(0,(+c.total||0)-crPaid(c));
export function creditView(){
  const v=el('div'),cr=(S.cr||[]).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0));
  if(!S.loaded.cr){v.append(el('div','empty','جارٍ التحميل…'));return v}
  const open=cr.filter(c=>crLeft(c)>0),done=cr.filter(c=>crLeft(c)<=0);
  const sum=t=>open.filter(c=>c.type===t).reduce((x,c)=>x+crLeft(c),0);
  const s=sec('الآجل','المتبقي');s.append(kv('مستحقات لنا (بيع آجل)',fmt(sum('recv'))+' ريال'),kv('مستحقات علينا (شراء آجل)',fmt(sum('pay'))+' ريال'));v.append(s);
  if(!cr.length){v.append(el('div','empty','لا توجد عمليات آجلة. اضغط + لتسجيل بيع أو شراء آجل.'));return v}
  const card=c=>{const left=crLeft(c),b=el('button','card2');b.type='button';b.style.cssText='display:block;width:100%;text-align:right;font:inherit;color:inherit;margin-bottom:10px';
    const late=left>0&&c.due&&c.due<today();
    const h=el('div','sh2');h.append(el('h2',null,(c.type==='recv'?'مستحق لنا على ':'مستحق علينا لصالح ')+(c.party||'—')),el('span',null,left>0?fmt(left)+' ريال':'مسدد ✓'));b.append(h);
    b.append(kv('الإجمالي',fmt(c.total)+' ريال'));
    if(left>0&&crPaid(c)>0)b.append(kv('المسدد',fmt(crPaid(c))+' ريال'));
    if(c.due){const r=kv('الاستحقاق',dstr(c.due)+(late?' (متأخر)':''));if(late)r.style.color='var(--bad)';b.append(r)}
    if(c.desc)b.append(el('div','hint',c.desc));
    b.onclick=()=>openCreditDetail(c.id);return b};
  open.forEach(c=>v.append(card(c)));
  if(done.length){v.append(el('div','grp','المسدد'));done.forEach(c=>v.append(card(c)))}
  return v;
}
export function openCredit(kind,ed){
  const st={t:ed?ed.type:(kind||'recv'),cat:(ed&&ed.cat)||'شراء مواشي'};
  const f=mkSheet(ed?'تعديل العملية الآجلة':'عملية آجلة',`<div class="seg" id="kt"><button type="button" data-k="recv">بيع آجل (لنا)</button><button type="button" data-k="pay">شراء آجل (علينا)</button></div>
<label for="pt" id="ptl">المشتري</label><input id="pt" type="text" size="1" placeholder="الاسم">
<label for="am">المبلغ الإجمالي</label><input id="am" class="big-in" type="text" inputmode="decimal" placeholder="0" size="1">
<label for="ds">التفاصيل</label><input id="ds" type="text" size="1" placeholder="مثال: 5 رؤوس بربر">
<div id="cb"><label>التصنيف عند السداد</label><div class="chips" id="cc"></div></div>
<label for="dt">التاريخ</label><input id="dt" type="date"><label for="du">تاريخ الاستحقاق <small>(اختياري)</small></label><input id="du" type="date">
<div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>`);
  const q=x=>f.querySelector(x);q('#dt').value=today();
  if(ed){q('#pt').value=ed.party||'';q('#am').value=ed.total||'';q('#ds').value=ed.desc||'';q('#dt').value=ed.date||today();q('#du').value=ed.due||'';q('#kt').style.display='none'}
  const paint=()=>{q('#kt').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===st.t)));q('#ptl').textContent=st.t==='recv'?'المشتري':'البائع / الطرف';q('#cb').style.display=st.t==='pay'?'block':'none'};listField(q('#cc'),{title:'التصنيف',items:()=>CATS.map(c=>({id:c,label:c})),get:()=>st.cat,set:k=>{st.cat=k}});
  q('#kt').querySelectorAll('button').forEach(b=>b.onclick=()=>{st.t=b.dataset.k;paint()});paint();
  q('#sv').onclick=async()=>{const er=q('#er');er.textContent='';const am=num(q('#am').value),party=val(f,'#pt');
    if(!party){er.textContent='اكتب الاسم.';return}if(!(am>0)){er.textContent='اكتب المبلغ.';return}
    q('#sv').disabled=true;try{const body={type:st.t,party,total:Math.round(am),date:q('#dt').value||today(),due:q('#du').value||'',desc:val(f,'#ds'),cat:st.t==='pay'?st.cat:''};await commit([ed?['credits',ed.id,body,true]:['credits',nid('c'),{...body,createdAt:Date.now()}]]);closeSheet();toast('تم الحفظ ✓')}catch(x){er.textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f,true);
}
export function openCreditDetail(id){
  const c=(S.cr||[]).find(x=>x.id===id);if(!c)return;
  const left=crLeft(c),f=el('div');f.append(head(c.type==='recv'?'بيع آجل':'شراء آجل'));
  const s=sec(c.party||'—');s.append(kv('الإجمالي',fmt(c.total)+' ريال'),kv('المسدد',fmt(crPaid(c))+' ريال'),kv('المتبقي',fmt(left)+' ريال','b'),kv('التاريخ',dstr(c.date)));
  if(c.due)s.append(kv('الاستحقاق',dstr(c.due)));if(c.desc)s.append(el('div','hint',c.desc));f.append(s);
  const ps=S.inc.concat(S.exp).filter(x=>x.creditId===c.id).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
  if(ps.length){const p=sec('الدفعات');ps.forEach(x=>p.append(kv(dstr(x.date)+(c.type==='pay'?' · '+pn(x.payer):''),fmt(x.amount)+' ريال')));f.append(p)}
  if(left>0){const b=el('button','save',c.type==='recv'?'استلام دفعة':'سداد دفعة');b.type='button';b.onclick=()=>openCreditPay(c.id);f.append(b)}
  const ed=el('button','bigbtn','تعديل');ed.type='button';ed.style.marginTop='10px';ed.onclick=()=>openCredit(c.type,c);f.append(ed);
  const d=el('button','bigbtn','حذف هذه العملية');d.type='button';d.style.marginTop='10px';d.onclick=async()=>{if(!await ask('حذف هذه العملية الآجلة؟'+(ps.length?'\nتبقى الدفعات المسجلة في المصروفات/المبيعات.':'')))return;try{await commit([['credits',c.id,null]]);closeSheet()}catch(x){toast(why(x&&x.code),1)}};f.append(d);
  showSheet(f,true);
}
export function openCreditPay(id){
  const c=(S.cr||[]).find(x=>x.id===id);if(!c)return;const left=crLeft(c),st={payer:WHO().includes(store('who'))?store('who'):''};
  const f=mkSheet(c.type==='recv'?'استلام دفعة من '+(c.party||''):'سداد دفعة لـ '+(c.party||''),`<div class="hint">المتبقي ${fmt(left)} ريال</div>
<label for="am">المبلغ</label><input id="am" class="big-in" type="text" inputmode="decimal" size="1" placeholder="0"><label for="dt">التاريخ</label><input id="dt" type="date">
${c.type==='pay'?'<label>'+payQ()+'</label><div class="chips" id="py"></div>':'<div class="hint">تُضاف إلى الصندوق.</div>'}
<div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>`);
  const q=x=>f.querySelector(x);q('#dt').value=today();q('#am').value=left;if(c.type==='pay')payerPick(q('#py'),st,true);
  q('#sv').onclick=async()=>{const er=q('#er');er.textContent='';const am=Math.round(num(q('#am').value)),date=q('#dt').value||today(),now=Date.now();
    if(!(am>0)){er.textContent='اكتب المبلغ.';return}if(am>left){er.textContent='المبلغ أكبر من المتبقي.';return}
    let ops=[];
    if(c.type==='recv')ops.push(['income',nid('x'),{date,desc:'تسديد من '+(c.party||'')+(c.desc?' — '+c.desc:''),amount:am,payer:BOX,createdAt:now,src:'credit',creditId:c.id}]);
    else{if(!st.payer){er.textContent=(solo()?'اختر مصدر الدفع.':'اختر الدافع.');return}const ps=payerList(st.payer),sp=splitAmt(am,ps),g='g'+now.toString(36);
      ps.forEach((p,i)=>ops.push(['expenses',nid('x')+i,{date,desc:'تسديد لـ '+(c.party||'')+(c.desc?' — '+c.desc:''),amount:sp[i],payer:p,...(ps.length>1?{grp:g}:{}),category:c.cat||'أخرى',createdAt:now+i,src:'credit',creditId:c.id}]))}
    q('#sv').disabled=true;try{await commit(ops);closeSheet();toast('تم حفظ الدفعة ✓')}catch(x){er.textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f,true);
}

/* تحويل عملية موجودة (بيع أو شراء) إلى آجل */
export function openToCredit(e,type){
  const recs=e.grp?S[type].filter(x=>x.grp===e.grp):[e];if(!recs.some(x=>x.id===e.id))recs.push(e);
  const total=recs.reduce((t,x)=>t+(+x.amount||0),0),isIn=type==='inc';
  const f=mkSheet(isIn?'تحويل البيع إلى آجل':'تحويل الشراء إلى آجل',`<div class="hint">الإجمالي ${fmt(total)} ريال. اكتب المبلغ المسدد منه فعلًا (اتركه 0 إن لم يُسدَّد شيء).</div>
<label for="pt">${isIn?'المشتري':'البائع / الطرف'}</label><input id="pt" type="text" size="1">
<label for="pd">المسدد فعلاً <small>(اختياري)</small></label><input id="pd" type="text" inputmode="decimal" placeholder="0" size="1">
<label for="du">تاريخ الاستحقاق <small>(اختياري)</small></label><input id="du" type="date">
<div class="hint">${isIn?'يُخصم المبلغ غير المسدد من المبيعات والصندوق ويُسجَّل في تبويب الآجل.':'يُخصم المبلغ غير المسدد من المصروفات ويُسجَّل في تبويب الآجل.'}</div>
<div class="err" id="er"></div><button class="save" id="sv" type="button">تحويل</button>`);
  const q=x=>f.querySelector(x);q('#pt').value=e.desc||'';
  q('#sv').onclick=async()=>{const er=q('#er');er.textContent='';const party=val(f,'#pt'),paid=Math.round(num(q('#pd').value)||0);
    if(!party){er.textContent='اكتب الاسم.';return}if(paid<0||paid>=total&&total>0&&paid>total){er.textContent='المسدد أكبر من الإجمالي.';return}
    const cid=nid('c'),ops=[];
    ops.push(['credits',cid,{type:isIn?'recv':'pay',party,total,date:e.date||today(),due:q('#du').value||'',desc:e.desc||'',cat:isIn?'':(e.category||'أخرى'),src:e.src||'',animals:e.animals||[],animalsN:e.animalsN||0,createdAt:Date.now()}]);
    if(paid>0){const sp=splitAmt(paid,recs.map(r=>r.payer));recs.forEach((r,i)=>ops.push([type==='inc'?'income':'expenses',r.id,{amount:sp[i],desc:(isIn?'دفعة من ':'دفعة لـ ')+party,src:'credit',creditId:cid},true]))}
    else recs.forEach(r=>ops.push([type==='inc'?'income':'expenses',r.id,null]));
    if(isIn)H.an.filter(a=>recs.some(r=>r.id===a.saleId)).forEach(a=>ops.push(['animals',a.id,{saleId:cid},true]));
    q('#sv').disabled=true;try{await commit(ops);closeSheet();toast('تم التحويل إلى آجل ✓')}catch(x){er.textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f,true);
}
