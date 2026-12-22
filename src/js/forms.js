import { $, BOX, CATS, COL, IC, MEM, PIDS, S, WHO, bg, calc, db, el, fmt, form, num, pn, set_form, splitAmt, store, toast, why, ask } from './partners.js';
import { closeSheet, nextSheet, showSheet } from './sheets.js';
import { commit, ymd } from './herd-core.js';
import { fc } from './firebase.js';
import { openToCredit } from './credits.js';
import { openList, pickField } from './lists.js';
import { openSmart } from './smart-entry.js';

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
<div id="catbox"><label for="catsF">التصنيف</label><button id="catsF"></button><input id="catx" size="1" type="text" autocomplete="off" placeholder="اكتب التصنيف" style="display:none"><div id="splitbox" style="display:none"><div class="row2"><div><label for="sf">الأعلاف</label><input id="sf" size="1" type="text" inputmode="decimal" autocomplete="off" placeholder="0"></div><div><label for="ss">الرواتب</label><input id="ss" size="1" type="text" inputmode="decimal" autocomplete="off" placeholder="0"></div></div><div class="hint" id="shint"></div></div></div>
<div class="err" id="err"></div><button class="save" id="save" type="button">حفظ</button>`;
  const q=s=>f.querySelector(s);
  q('#fh').textContent=e?'تعديل العملية':'تسجيل جديد';q('#fx').onclick=closeSheet;
  q('#kindrow').style.display=e?'none':'flex';
  q('#amt').value=e?(grpRecs.length>1?grpRecs.reduce((s,x)=>s+(+x.amount||0),0):e.amount):'';q('#desc').value=e?e.desc||'':'';q('#dt').value=e?e.date||'':ymd(new Date());
  q('#kindrow').querySelectorAll('button').forEach(b=>b.onclick=()=>{form.k=b.dataset.k;const l=store('who');form.ws=form.k==='inc'?[BOX]:(WHO().includes(l)?[l]:[]);paint()});
  q('#amt').oninput=paint;q('#sf').oninput=paint;q('#ss').oninput=paint;
  // مين دفع: أكثر من شريك مع بعض، أو الصندوق لحاله
  const putW=pickField(q('#whoF'),async()=>{const wd=form.k==='wd',one=!!form.edit||wd,v=await openList({title:q('#whol').textContent.split('؟')[0]+'؟',items:(wd?PIDS():WHO()).map(n=>({id:n,label:pn(n),solo:n===BOX})),sel:form.ws,multi:!one});if(v===undefined)return;form.ws=one?[v]:v;paint()});
  const cats=[],putC=pickField(q('#catsF'),async()=>{const v=await openList({title:'التصنيف',items:cats.map(c=>({id:c,label:c})),sel:[form.cat],search:'ابحث أو اكتب تصنيف جديد',make:t=>cats.includes(t)?[]:[{id:t,label:'أضف "'+t+'"'}]});if(v===undefined)return;form.cat=v;paint();if(v==='أخرى')q('#catx').focus()});
  function paint(){
    const exp=form.k==='exp',wd=form.k==='wd',inc=form.k==='inc';
    if(wd)form.ws=form.ws.filter(x=>x!==BOX).slice(0,1);
    if(inc)form.ws=[BOX];
    q('#whol').style.display=inc?'none':'block';q('#who').style.display=inc?'none':'block';
    q('#kindrow').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===form.k));
    q('#whol').textContent=wd?'مين سحب من الصندوق؟':'مين دفع؟';if(!wd&&!form.edit&&MEM.length>1)q('#whol').append(el('small',null,' (تقدر تختار أكثر من شريك)'));
    putW(form.ws.map(pn).join(' و'));q('#whoF').disabled=!!(form.edit&&grpRecs.length>1);
    const a=num(q('#amt').value);
    const multi=form.ws.length>1;
    q('#aml').textContent=multi?'المبلغ الإجمالي':'المبلغ';
    q('#ahint').textContent=multi?(a>0?'يتقسم حسب الحصص: '+splitAmt(a,form.ws).map((v,i)=>pn(form.ws[i])+' '+fmt(v)).join('، '):'اكتب المبلغ الإجمالي ويتقسم حسب حصة كل شريك'):'';
    if(form.edit){const ms=form.edit.grp?S[form.k].filter(x=>x.grp===form.edit.grp&&x.id!==form.edit.id):[];const h=[];
      if(ms.length)h.push('دفعة مشتركة: المبلغ هنا هو الإجمالي، ويتقسم من جديد حسب الحصص'+(a>0?' ('+splitAmt(a,form.ws).map((v,i)=>pn(form.ws[i])+' '+fmt(v)).join('، ')+')':'')+'.');
      if(form.edit.src==='herd')h.push('مرتبطة بقسم الحلال: تعديل المبلغ هنا ما يغيّر سعر الرأس في سجل الحلال.');
      if(h.length)q('#ahint').textContent=h.join(' ')}
    q('#catbox').style.display=exp?'block':'none';
    cats.length=0;const customs=[...new Set(S.exp.map(x=>x.category).filter(x=>x&&!CATS.includes(x)&&(x!=='أعلاف ورواتب'||(form.edit&&form.cat===x))))];
    [...(form.edit||form.k!=='exp'?[]:['أعلاف ورواتب']),...CATS.filter(c=>c!=='أخرى'),...customs,'أخرى'].forEach(c=>cats.push(c));putC(form.cat);
    q('#catx').style.display=(exp&&form.cat==='أخرى')?'block':'none';
    const combo=exp&&!form.edit&&form.cat==='أعلاف ورواتب';
    q('#splitbox').style.display=combo?'block':'none';
    if(combo){const am=num(q('#amt').value)||0,f=num(q('#sf').value)||0,sl=num(q('#ss').value)||0,h=q('#shint'),diff=am-f-sl;
      h.className='hint'+(Math.abs(diff)>0.5?' bad':'');
      h.textContent=am>0?(Math.abs(diff)<=0.5?'المجموع مطابق ✓':(diff>0?'باقي '+fmt(diff)+' من المبلغ':'زيادة '+fmt(-diff)+' عن المبلغ')):'اكتب المبلغ فوق أول'}
  }
  q('#save').onclick=async()=>{
    const a=num(q('#amt').value),er=q('#err');
    if(!form.ws.length){er.textContent=form.k==='wd'?'اختر مين سحب.':form.k==='exp'?'اختر مين دفع.':'اختر مين استلم.';return}
    if(!(a>0)){er.textContent='اكتب المبلغ كرقم أكبر من صفر.';return}
    if(!db){er.textContent='التسجيل المشترك غير متاح في هذا العرض.';return}
    const col=COL[form.k],now=Date.now();
    const combo=form.k==='exp'&&!form.edit&&form.cat==='أعلاف ورواتب';
    if(combo){const f=num(q('#sf').value)||0,sl=num(q('#ss').value)||0;
      if(f<0||sl<0||Math.abs(a-f-sl)>0.5){er.textContent='مجموع الأعلاف والرواتب لازم يساوي المبلغ.';return}
      if(!f&&!sl){er.textContent='اكتب مبلغ الأعلاف والرواتب.';return}
      q('#save').disabled=true;
      try{const parts=[['أعلاف',f],['رواتب',sl]].filter(x=>x[1]>0);const date=q('#dt').value||'',desc=q('#desc').value.trim();
        bg(Promise.all(parts.flatMap(([cn,amt],pi)=>{const g=form.ws.length>1?'g'+now.toString(36)+pi:'';
          const sp=splitAmt(amt,form.ws);return form.ws.map((w,i)=>{const d={date,desc,amount:sp[i],payer:w,category:cn,createdAt:now+pi*10+i};if(g)d.grp=g;
            return fc(col).doc('x'+now.toString(36)+pi+Math.random().toString(36).slice(2,6)+i).set(d)})})),'تم الحفظ ✓');
        if(form.ws.length===1)store('who',form.ws[0]);closeSheet();
      }catch(x){er.textContent=why(x&&x.code)}
      q('#save').disabled=false;return}
    if(form.k==='wd'&&!form.edit){const c=calc();if(a>c.box&&!await ask('المبلغ ('+fmt(a)+') أكبر من رصيد الصندوق الحالي ('+fmt(c.box)+'). الصندوق بيصير بالسالب. تكمل؟'))return}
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
        return fc(col).doc(id).set(d)})),'تم الحفظ ✓');
      if(form.ws.length===1&&form.k!=='inc')store('who',form.ws[0]);closeSheet();
    }catch(x){er.textContent=why(x&&x.code)}
    q('#save').disabled=false;
  };
  paint();
  if(form.edit&&form.k!=='wd'&&form.edit.src!=='credit'){const cb=el('button','bigbtn',form.k==='inc'?'حوّلها إلى بيع آجل':'حوّلها إلى شراء آجل');cb.type='button';cb.style.setProperty('margin-top','12px','important');const e0=form.edit,k0=form.k;cb.onclick=()=>openToCredit(e0,k0);f.append(cb)}
  if(!form.edit){const w=el('button','medadd ctr','لصق من الواتساب');w.type='button';w.onclick=()=>nextSheet(openSmart);f.querySelector('#kindrow').after(w)}
  showSheet(f,true);
}
__fx.push(()=>{$('#add').onclick=()=>openForm(S.tab==='inc'||S.tab==='box'?'inc':'exp');});

export function init_forms() { __fx.forEach(f => f()); }
