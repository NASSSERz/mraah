import { $, BOX, CATS, COL, IC, MEM, PIDS, S, WHO, bg, calc, db, el, fmt, form, isPhone, num, pn, set_form, splitAmt, store, toast, why, ask, notice, solo, pl, payQ, WDN } from './partners.js';
import { closeSheet, head, nextSheet, rowize, showSheet } from './sheets.js';
import { commit, ymd } from './herd-core.js';
import { fc, lastDoc, lastRef, stamp } from './firebase.js';
import { localApply } from './data-sync.js';
import { openToCredit } from './credits.js';
import { openList, pickField } from './lists.js';
import { dfull, dstr } from './herd-ui.js';
import { svgOf } from './icons.js';
import { AD, NZ, openSmart } from './smart-entry.js';

const __fx = [];
/* ---- add / edit form ---- */
export function openForm(type,e){
  const last=store('who');
  const grpRecs=e&&e.grp?S[type].filter(x=>x.grp===e.grp):[];
  set_form({k:type,edit:e||null,ws:e?(grpRecs.length>1?grpRecs.map(x=>x.payer):[e.payer]):(WHO().includes(last)?[last]:[]),cat:(e&&e.category)||'أخرى'});if(!e&&S.tab==='box'&&type==='inc')form.ws=[BOX];
  const f=el('div');
  f.innerHTML=`<div class="shh"><h3 id="fh"></h3><button class="x" id="fx" type="button" aria-label="إغلاق">${IC.x}</button></div>
<div class="seg" id="kindrow"><button type="button" data-k="exp">شراء</button><button type="button" data-k="inc">بيع</button><button type="button" data-k="wd">سحب</button></div>
<label for="amt" id="aml">المبلغ</label><input id="amt" class="big-in" enterkeyhint="done" size="1" type="text" inputmode="decimal" autocomplete="off" placeholder="0">
<div class="hint" id="ahint"></div>
<label id="whol" for="whoF"></label><div id="who"><button id="whoF"></button></div>
<label for="desc">التفاصيل</label><input id="desc" enterkeyhint="done" size="1" type="text" autocomplete="off">
<label for="dt">التاريخ</label><input id="dt" type="date">
<div id="catbox"><label for="catsF">التصنيف</label><button id="catsF"></button><input id="catx" size="1" type="text" autocomplete="off" placeholder="اكتب التصنيف" style="display:none"></div>
<div class="err" id="err"></div><button class="save" id="save" type="button">حفظ</button>`;
  const q=s=>f.querySelector(s);
  q('#fh').textContent=e?'تعديل العملية':'تسجيل جديد';q('#fx').onclick=closeSheet;
  q('#kindrow').style.display=e?'none':'flex';
  q('#amt').value=e?(grpRecs.length>1?grpRecs.reduce((s,x)=>s+(+x.amount||0),0):e.amount):'';q('#desc').value=e?e.desc||'':'';q('#dt').value=e?e.date||'':ymd(new Date());
  q('#kindrow').querySelectorAll('button').forEach(b=>b.onclick=()=>{form.k=b.dataset.k;const l=store('who');form.ws=form.k==='inc'?[BOX]:(WHO().includes(l)?[l]:[]);paint()});
  q('#amt').oninput=paint;
  // مين دفع: أكثر من شريك مع بعض، أو الصندوق لحاله
  const putW=pickField(q('#whoF'),async()=>{const wd=form.k==='wd',one=!!form.edit||wd||solo(),v=await openList({title:(wd?'الشريك الساحب':payQ()),items:(wd?PIDS():WHO()).map(n=>({id:n,label:wd?pn(n):pl(n),solo:n===BOX})),sel:form.ws,multi:!one});if(v===undefined)return;form.ws=one?[v]:v;paint()});
  const cats=[],putC=pickField(q('#catsF'),async()=>{const v=await openList({title:'التصنيف',items:cats.map(c=>({id:c,label:c})),sel:[form.cat],search:'ابحث أو اكتب تصنيفًا جديدًا',make:t=>cats.includes(t)?[]:[{id:t,label:'أضف "'+t+'"'}]});if(v===undefined)return;form.cat=v;paint();if(v==='أخرى')q('#catx').focus()});
  function paint(){
    const exp=form.k==='exp',wd=form.k==='wd',inc=form.k==='inc';
    if(wd)form.ws=form.ws.filter(x=>x!==BOX).slice(0,1);
    if(wd&&solo())form.ws=[MEM[0].id];
    if(inc)form.ws=[BOX];
    const hideW=inc||(wd&&solo());q('#whol').style.display=hideW?'none':'block';q('#who').style.display=hideW?'none':'block';
    q('#kindrow').querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.k===form.k);if(b.dataset.k==='wd')b.textContent=solo()?'سحب شخصي':'سحب'});
    q('#whol').textContent=wd?'الشريك الساحب':payQ();if(!wd&&!form.edit&&MEM.length>1)q('#whol').append(el('small',null,' (يمكنك اختيار أكثر من شريك)'));
    putW(form.ws.map(wd?pn:pl).join(' و'));q('#whoF').disabled=!!(form.edit&&grpRecs.length>1);
    const a=num(q('#amt').value);
    const multi=form.ws.length>1;
    q('#aml').textContent=multi?'المبلغ الإجمالي':'المبلغ';
    q('#ahint').textContent=wd&&solo()?WDN+'، ويُخصم من رصيد الصندوق.':multi?(a>0?'يُقسَّم حسب الحصص: '+splitAmt(a,form.ws).map((v,i)=>pn(form.ws[i])+' '+fmt(v)).join('، '):'اكتب المبلغ الإجمالي ليُقسَّم حسب حصة كل شريك'):'';
    if(form.edit){const ms=form.edit.grp?S[form.k].filter(x=>x.grp===form.edit.grp&&x.id!==form.edit.id):[];const h=[];
      if(ms.length)h.push('دفعة مشتركة: المبلغ هنا هو الإجمالي، ويُعاد تقسيمه حسب الحصص'+(a>0?' ('+splitAmt(a,form.ws).map((v,i)=>pn(form.ws[i])+' '+fmt(v)).join('، ')+')':'')+'.');
      if(form.edit.src==='herd')h.push('مرتبطة بقسم الحلال: تعديل المبلغ هنا لا يغيّر سعر الرأس في سجل الحلال.');
      if(h.length)q('#ahint').textContent=h.join(' ')}
    q('#catbox').style.display=exp?'block':'none';const bb=f.querySelector('#billb');if(bb)bb.style.display=exp?'':'none';
    cats.length=0;const customs=[...new Set(S.exp.map(x=>x.category).filter(x=>x&&!CATS.includes(x)&&(x!=='أعلاف ورواتب'||(form.edit&&form.cat===x))))];
    [...CATS.filter(c=>c!=='أخرى'),...customs,'أخرى'].forEach(c=>cats.push(c));putC(form.cat);
    q('#catx').style.display=(exp&&form.cat==='أخرى')?'block':'none';
  }
  q('#save').onclick=async()=>{
    const a=num(q('#amt').value),er=q('#err');
    if(!form.ws.length){er.textContent=form.k==='wd'?'اختر الشريك الساحب.':form.k==='exp'?(solo()?'اختر مصدر الدفع.':'اختر الدافع.'):'اختر المستلم.';return}
    if(!(a>0)){er.textContent='اكتب المبلغ كرقم أكبر من صفر.';return}
    if(!db){er.textContent='التسجيل المشترك غير متاح في هذا العرض.';return}
    const col=COL[form.k],now=Date.now();
    if(form.k==='wd'&&!form.edit){const c=calc();if(a>c.box&&!await ask('المبلغ ('+fmt(a)+') أكبر من رصيد الصندوق الحالي ('+fmt(c.box)+'). سيصبح رصيد الصندوق سالبًا. هل تريد المتابعة؟'))return}
    const cat=form.k==='exp'?(form.cat==='أخرى'?(q('#catx').value.trim()||'أخرى'):form.cat):null;
    if(form.edit){
      // التعديل: نحدّث الحقول المعدلة بس (ما نمسح روابط الحلال) ونطبقه على كل أطراف الدفعة المشتركة
      const recs=form.edit.grp?S[form.k].filter(x=>x.grp===form.edit.grp):[form.edit];if(!recs.some(x=>x.id===form.edit.id))recs.push(form.edit);
      const sp=splitAmt(a,recs.map(r=>r.payer));
      const ops=recs.map((r,ri)=>{const d={date:q('#dt').value||'',desc:q('#desc').value.trim(),amount:recs.length>1?sp[ri]:a};if(cat)d.category=cat;if(r.id===form.edit.id&&recs.length===1)d.payer=form.ws[0];return[col,r.id,d,true]});
      q('#save').disabled=true;
      try{await commit(ops);closeSheet();toast('تم الحفظ ✓')}catch(x){er.textContent=why(x&&x.code)}
      q('#save').disabled=false;return}
    const grp=form.ws.length>1?'g'+now.toString(36):'',sp=splitAmt(a,form.ws);
    q('#save').disabled=true;
    try{
      bg(Promise.all(form.ws.map((w,i)=>{
        const id=form.edit?form.edit.id:'x'+now.toString(36)+Math.random().toString(36).slice(2,6)+i;
        const d={date:q('#dt').value||'',desc:q('#desc').value.trim(),amount:form.ws.length>1?sp[i]:a,payer:w,createdAt:form.edit?(form.edit.createdAt||now):now+i};
        if(grp)d.grp=grp;if(form.k==='exp')d.category=form.cat==='أخرى'?(q('#catx').value.trim()||'أخرى'):form.cat;
        const p=fc(col).doc(id).set(stamp(col,d));localApply([[col,id]]);return p}).concat(lastRef().set(lastDoc([col]),{merge:true}))),'تم الحفظ ✓');
      if(form.ws.length===1&&form.k!=='inc')store('who',form.ws[0]);closeSheet();
    }catch(x){er.textContent=why(x&&x.code)}
    q('#save').disabled=false;
  };
  paint();
  if(form.edit&&form.k!=='wd'&&form.edit.src!=='credit'){const cb=el('button','bigbtn',form.k==='inc'?'تحويل إلى بيع آجل':'تحويل إلى شراء آجل');cb.type='button';cb.style.setProperty('margin-top','12px','important');const e0=form.edit,k0=form.k;cb.onclick=()=>openToCredit(e0,k0);f.append(cb)}
  if(!form.edit){const w=el('button','medadd ctr','لصق من واتساب');w.type='button';w.onclick=()=>nextSheet(openSmart);f.querySelector('#kindrow').after(w);
    // فاتورة فيها كم بند (راتب، علف، تمر...) تنسجل مرة وحدة
    const b=el('button','medadd ctr','عملية مفصلة (عدة بنود في فاتورة واحدة)');b.type='button';b.id='billb';b.onclick=()=>nextSheet(()=>openBill());b.style.display=form.k==='exp'?'':'none';w.after(b)}
  showSheet(f,true);
}

/* ---- عملية مفصلة: فاتورة وحدة مدفوعة فيها كم بند، وكل بند بمبلغه وتصنيفه ----
   كل بند ينحفظ مصروف عادي (فالمجاميع والتقارير والصندوق تشتغل مثل قبل)، والبنود مربوطة ببعض بـ bill،
   وln رقم البند (البند اللي دفعه أكثر من شريك له سجل لكل شريك مثل الدفعة المشتركة). الآجل ما يدخل هنا: يتسجل عملية آجلة لحالها */
export const billOf=id=>S.exp.filter(x=>x.bill===id);
// يجمع سجلات الفاتورة بنود: [{desc,amount,category}] بترتيبها
export function billLines(recs){const m=new Map();recs.slice().sort((a,b)=>(a.ln||0)-(b.ln||0)||(a.createdAt||0)-(b.createdAt||0)).forEach(r=>{const k=r.ln||0,l=m.get(k);if(l)l.amount+=+r.amount||0;else m.set(k,{desc:r.desc||'',amount:+r.amount||0,category:r.category||'أخرى'})});return [...m.values()]}
const guessCat=t=>{const n=NZ(t);return /علف|شعير|برسيم|جت|نخاله|ذره|مكعب|حشيش|تبن/.test(n)?'أعلاف':/راتب|رواتب|عامل|عمال|اجره/.test(n)?'رواتب':/علاج|دواء|بيطر|دكتور|طعم|تطعيم|لقاح|سونار/.test(n)?'علاجات وبيطري':/جهاز|معده|معدات|مغذي|سياج|ماكينه|مضخه|خزان|فرش/.test(n)?'معدات وأجهزة':''};
// "1100 راتب" سطر سطر: الرقم الأول المبلغ، والباقي البيان
export function parseBillText(t){return String(t).split(/\n+/).map(x=>AD(x).replace(/[,،٬](?=\d{3})/g,'').trim()).filter(Boolean).map(x=>{const m=x.match(/\d+(?:\.\d+)?/);if(!m)return null;const desc=(x.slice(0,m.index)+' '+x.slice(m.index+m[0].length)).replace(/\s*(ريال|ر\.?س)\s*/g,' ').replace(/\s+/g,' ').trim();return {desc,amount:+m[0]}}).filter(x=>x&&x.amount>0)}
export function openBill(bid){
  const old=bid?billOf(bid):[];if(bid&&!old.length)return;
  const last=store('who'),st={ws:old.length?[...new Set(old.map(x=>x.payer))]:(WHO().includes(last)?[last]:[])},L=[];let k=0;
  const f=el('div','bsh');f.dataset.grouped='1';
  f.innerHTML=`<div class="shh"><h3></h3><button class="x" type="button" aria-label="إغلاق">${IC.x}</button></div>
<div class="hint bhint">فاتورة مدفوعة تضم عدة بنود. أما الآجل فسجّله عملية آجلة مستقلة.</div>
<div class="fgrp"><label id="bwl" for="bwF"></label><div id="bw"><button id="bwF"></button></div></div>
<div class="fgrp"><label for="bdt">التاريخ</label><input id="bdt" type="date"></div>
<div class="fgrp"><label for="bds">التفاصيل <small>(اختياري)</small></label><input id="bds" type="text" size="1" placeholder="مثال: مصروفات الأسبوع"></div>
<div id="bls"></div><button class="medadd" id="bad" type="button">+ إضافة بند</button><button class="medadd" id="bpx" type="button">لصق البنود من رسالة</button>
<div class="fgrp" id="bpb" style="display:none"><label for="bpt">البنود (كل بند في سطر)</label><textarea id="bpt" rows="4" placeholder="1100 راتب&#10;2340 مكعب"></textarea><button class="bigbtn" id="bpg" type="button">تحويل إلى بنود</button></div>
<div class="btot" id="btot" role="status"></div><div class="err" id="ber" role="alert"></div><button class="save" id="bsv" type="button">حفظ</button>`;
  const q=x=>f.querySelector(x);q('h3').textContent=bid?'تعديل العملية المفصلة':'عملية مفصلة';q('#bwl').textContent=payQ();q('.x').onclick=closeSheet;
  q('#bdt').value=old.length?old[0].date||'':ymd(new Date());q('#bds').value=old.length?old[0].billDesc||'':'';
  const putW=pickField(q('#bwF'),async()=>{const v=await openList({title:payQ(),items:WHO().map(n=>({id:n,label:pl(n),solo:n===BOX})),sel:st.ws,multi:!solo()});if(!v)return;st.ws=Array.isArray(v)?v:[v];sum()});
  const cats=()=>{const cs=[...new Set(S.exp.map(x=>x.category).filter(x=>x&&!CATS.includes(x)&&x!=='أعلاف ورواتب'))];return [...CATS.filter(c=>c!=='أخرى'),...cs,'أخرى']};
  const sum=()=>{const t=L.reduce((s,l)=>s+(num(l.am.value)||0),0),n=L.filter(l=>num(l.am.value)>0).length,b=q('#btot');
    putW(st.ws.map(pl).join(' و'));b.replaceChildren();const r=el('div','btr');r.append(el('span',null,'الإجمالي'+(n?' ('+(n===1?'بند واحد':n===2?'بندان':n<11?n+' بنود':n+' بند')+')':'')),el('strong',null,fmt(t)+' ريال'));b.append(r);
    if(st.ws.length>1&&t>0)b.append(el('div','hint','يُقسَّم كل بند حسب الحصص: '+splitAmt(t,st.ws).map((v,i)=>pn(st.ws[i])+' '+fmt(v)).join('، ')));
    L.forEach((l,i)=>{l.w.querySelector('.brh b').textContent='بند '+(i+1);l.w.querySelector('.medx').style.display=L.length>1?'':'none'})};
  const add=(p={})=>{const x='_l'+(++k),w=el('div','fgrp brec bln');
    w.innerHTML=`<div class="brh"><b></b><button type="button" class="medx" aria-label="حذف البند">حذف</button></div><div class="row2"><div><label for="ld${x}">البيان</label><input id="ld${x}" type="text" size="1" placeholder="مثال: راتب العامل"></div><div><label for="la${x}">المبلغ</label><input id="la${x}" type="text" inputmode="decimal" placeholder="0" size="1"></div></div><label for="lc${x}">التصنيف</label><button id="lc${x}"></button>`;
    q('#bls').append(w);const l={w,ds:w.querySelector('#ld'+x),am:w.querySelector('#la'+x),cat:p.category||'',set:!!p.category};
    l.ds.value=p.desc||'';l.am.value=p.amount||'';
    const putC=pickField(w.querySelector('#lc'+x),async()=>{const cs=cats(),v=await openList({title:'التصنيف',items:cs.map(c=>({id:c,label:c})),sel:[l.cat],search:'ابحث أو اكتب تصنيف جديد',make:t=>cs.includes(t)?[]:[{id:t,label:'أضف "'+t+'"'}]});if(v===undefined)return;l.cat=v;l.set=true;putC(v)});
    l.paint=()=>putC(l.cat||'أخرى');
    l.ds.oninput=()=>{if(!l.set){l.cat=guessCat(l.ds.value);l.paint()}};l.am.oninput=sum;
    w.querySelector('.medx').onclick=()=>{L.splice(L.indexOf(l),1);w.remove();sum()};
    w.querySelectorAll('input').forEach(i=>{i.autocomplete='off'});L.push(l);if(!l.set&&l.ds.value)l.cat=guessCat(l.ds.value);l.paint();rowize(q('#bls'))};
  (old.length?billLines(old):[{},{}]).forEach(add);
  q('#bad').onclick=()=>{add();sum();L.at(-1).w.scrollIntoView({block:'center',behavior:'smooth'});L.at(-1).ds.focus()};
  q('#bpx').onclick=()=>{q('#bpx').style.display='none';q('#bpb').style.display='';q('#bpt').focus()};
  q('#bpg').onclick=()=>{const ps=parseBillText(q('#bpt').value);if(!ps.length){q('#ber').textContent='لم يُعثر على بنود. اكتب كل بند في سطر: المبلغ ثم البيان.';return}q('#ber').textContent='';
    // البنود الفاضية تنشال، واللي انلصق ينضاف بعد المكتوب
    L.filter(l=>!l.ds.value.trim()&&!num(l.am.value)).forEach(l=>{L.splice(L.indexOf(l),1);l.w.remove()});ps.forEach(add);q('#bpt').value='';q('#bpb').style.display='none';q('#bpx').style.display='';sum()};
  q('#bsv').onclick=async()=>{const er=q('#ber'),sv=q('#bsv'),bad=(t,l)=>{er.textContent=t;if(l)l.w.scrollIntoView({block:'center',behavior:'smooth'})};er.textContent='';
    if(!st.ws.length)return bad((solo()?'اختر مصدر الدفع.':'اختر الدافع.'));
    const lines=[];for(const [i,l] of L.entries()){const a=num(l.am.value),d=l.ds.value.trim(),at='بند '+(i+1)+': ';
      if(!d&&!(a>0))continue;if(isPhone(l.am.value))return bad(at+'المبلغ يبدو رقم جوال.',l);if(!(a>0))return bad(at+'اكتب المبلغ.',l);lines.push({desc:d,amount:Math.round(a),category:l.cat||'أخرى'})}
    if(!lines.length)return bad('اكتب بندًا واحدًا على الأقل مع مبلغه.');
    if(!db)return bad('التسجيل المشترك غير متاح في هذا العرض.');
    const now=Date.now(),id=bid||'b'+now.toString(36)+Math.random().toString(36).slice(2,5),t0=old.length?Math.min(...old.map(x=>+x.createdAt||now)):now,date=q('#bdt').value||'',bd=q('#bds').value.trim();
    // التعديل: نشيل سجلات الفاتورة القديمة ونكتبها من جديد في دفعة وحدة
    const ops=old.map(x=>['expenses',x.id,null]);
    lines.forEach((ln,li)=>{const sp=splitAmt(ln.amount,st.ws),g=st.ws.length>1?'g'+now.toString(36)+'l'+li:'';
      st.ws.forEach((w,i)=>{const d={date,desc:ln.desc||ln.category,amount:sp[i],payer:w,category:ln.category,createdAt:t0+li*10+i,bill:id,ln:li};if(bd)d.billDesc=bd;if(g)d.grp=g;
        ops.push(['expenses','x'+now.toString(36)+li+Math.random().toString(36).slice(2,6)+i,d])})});
    sv.disabled=true;try{await commit(ops);if(st.ws.length===1)store('who',st.ws[0]);closeSheet();toast('تم حفظ العملية ✓')}catch(x){er.textContent=why(x&&x.code)}sv.disabled=false};
  sum();rowize(f);showSheet(f);
}
// تفاصيل الفاتورة: بنودها ومجموعها
export function openBillView(bid){
  const recs=billOf(bid);if(!recs.length)return;const ls=billLines(recs),tot=recs.reduce((s,x)=>s+(+x.amount||0),0),ws=[...new Set(recs.map(x=>x.payer))];
  const f=el('div','bsh');f.append(head('عملية مفصلة'));
  const hd=el('div','dhead');hd.append(el('div','dic','🧾'),el('div','dam','−'+fmt(tot)),el('div','dty',recs[0].billDesc||'شراء'));f.append(hd);
  const L=el('div','dl'),add=(k,v)=>{const r=el('div','dr');r.append(el('span','dk',k),el('span','dv',v));L.append(r)};
  add('التاريخ',dfull(recs[0].date));add(payQ(),ws.map(pn).join(' و'));f.append(L);
  const B=el('div','dl bitems');ls.forEach(l=>{const r=el('div','dr'),k=el('span','dk');k.append(el('b',null,l.desc||l.category),el('small',null,l.category));r.append(k,el('span','dv',fmt(l.amount)));B.append(r)});f.append(B);
  if(ws.length>1)f.append(el('div','hint','قُسِّم كل بند حسب الحصص: '+ws.map(w=>pn(w)+' '+fmt(recs.filter(x=>x.payer===w).reduce((s,x)=>s+(+x.amount||0),0))).join('، ')));
  const e=el('button','bigbtn','تعديل');e.type='button';e.style.marginTop='14px';e.onclick=()=>nextSheet(()=>openBill(bid));f.append(e);
  const b=el('button','save alt','إغلاق');b.type='button';b.onclick=closeSheet;f.append(b);showSheet(f);
}
export async function openBillActions(bid){
  const recs=billOf(bid);if(!recs.length)return;const tot=recs.reduce((s,x)=>s+(+x.amount||0),0),n=billLines(recs).length;
  const v=await openList({title:recs[0].billDesc||'عملية مفصلة',menu:true,info:[['المبلغ',fmt(tot)+' ريال'],['البنود',String(n)],['التاريخ',dstr(recs[0].date)]],items:[{id:'ed',label:'تعديل',icon:svgOf('edit')},{id:'del',label:'حذف',icon:svgOf('trash'),cls:'bad'}]});
  if(v==='ed')return openBill(bid);if(v!=='del')return;
  if(!db){notice('غير متاح في هذا العرض.');return}
  if(!await ask('حذف العملية المفصلة كاملة ('+(n===1?'بند واحد':n===2?'بندان':n<11?n+' بنود':n+' بند')+'، '+fmt(tot)+' ريال)؟'))return;
  try{await commit(recs.map(x=>['expenses',x.id,null]));toast('تم الحذف')}catch(x){notice(why(x&&x.code))}
}
__fx.push(()=>{$('#add').onclick=()=>openForm(S.tab==='inc'||S.tab==='box'?'inc':'exp');});

export function init_forms() { __fx.forEach(f => f()); }
