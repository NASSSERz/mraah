import { H, addDays, alabel, alive, commit, mkSheet, nid, payerList, payerPick, pregOf, today, val } from './herd-core.js';
import { BOX, CATS, MEM, el, num, splitAmt, store, why, notice } from './partners.js';
import { closeSheet, nextSheet, showSheet } from './sheets.js';
import { headItem, listField, openList } from './lists.js';
import { openBatch, parseBatch } from './batch.js';
import { openBirth } from './herd-features.js';
import { openHealth, openWeights } from './herd-ops.js';
import { auth, fc } from './firebase.js';
import { shrink } from './herd-ui.js';

const __fx = [];
/* ================= إدخال بالصوت / النص / الصورة ================= */
export const AD=s=>String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
export const NZ=s=>AD(s).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[\u064B-\u0652\u0640]/g,'').replace(/[،,؛;؟?!]/g,' ').replace(/\s+/g,' ').trim();
export const COLW=['احمر','برتقالي','اخضر','بنفسجي','ازرق','اصفر','وردي'],COLR=COLW.join('|');
export function pDate(n){if(/(^| )امس( |$)/.test(n))return addDays(today(),-1);const m=n.match(/قبل (\d+) (?:يوم|ايام)/);if(m)return addDays(today(),-(+m[1]));return today()}
export function pPayer(n){if(MEM.length>1&&/مناصفه|الاثنين|الشريكين|نص ونص|حسب الحصص|كل الشركاء/.test(n))return 'ALL';const ns=n.replace(/ /g,'');const m=MEM.find(x=>x.name&&ns.includes(NZ(x.name).replace(/ /g,'')));if(m)return m.id;if(/الكاش|الصندوق/.test(n))return BOX;return ''}
export function pMoney(n){let m=n.match(/(\d+(?:\.\d+)?)\s*(?:الف|الاف)/);if(m)return Math.round(+m[1]*1000);m=n.match(/(\d+(?:\.\d+)?)\s*(?:ريال|ر\.?س)/);if(m)return +m[1];if(/الفين/.test(n))return 2000;if(/(^| )الف( |$)/.test(n))return 1000;return 0}
export function findAn(tag,color){let l=alive().filter(a=>String(a.tag)===String(tag));if(color&&l.length>1){const f=l.filter(a=>NZ(a.color||'')===color);if(f.length)l=f}return l}
export function parseSmart(text){
  const n=NZ(text),nums=[...n.matchAll(/\d+(?:\.\d+)?/g)].map(x=>x[0]);
  const res={text,n,date:pDate(n)};
  const isW=/وزن|كيلو|كجم|(^| )kg( |$)/.test(n),isB=/ولدت|ولاده|(^| )ولد( |$)|مولود|مواليد|جابت/.test(n),isH=/طعم|تطعيم|لقاح|علاج|عالج|جدري|تجريع|جرع|دواء|حقن|فحص|سونار|بنسلين|ايفرمكتين|مضاد/.test(n),isE=/دفع|صرف|مصروف|علف|راتب|رواتب|شري|فاتوره|تكلفه|ريال/.test(n);
  const isEq=/جهاز|معدات|معده|ماكينه|مغذي/.test(n);res.intent=isB?'birth':(isW&&!/دفع|مصروف|فاتوره/.test(n))?'weight':isH&&!isEq&&!/(^| )(علف|راتب|رواتب)/.test(n)?'health':isE?'expense':'';
  if(res.intent==='birth'){
    const mt=n.match(/(?:ولدت|ولاده|جابت|ولد|نعجه|الانثي|الام|رقم)\s*(?:رقم\s*)?(\d+)/);const mother=mt?mt[1]:nums[0];res.mother=mother;
    const cm=mother&&n.match(new RegExp('(?:^|\\s)'+mother+'\\s+('+COLR+')'));res.mcolor=cm?cm[1]:'';
    const kn=n.replace(new RegExp('(?:ولدت|ولاده|جابت|الانثي|نعجه|الام|رقم)\\s*(?:رقم\\s*)?'+mother+'(?:\\s+('+COLR+'))?'),' ').replace(/(?:^| )الانثي(?= |$)/,' ');const kids=[];const re=/(\d+)?\s*(ذكور|ذكرين|ذكر|ولدين|ولد|اناث|انثيين|انثتين|انثي|بنتين|بنت)(?=\s|$)/g;let m;
    while((m=re.exec(kn))){const w=m[2];let c=1;const sx=/^(ذكور|ذكرين|ذكر|ولدين|ولد)$/.test(w)?'ذكر':'أنثى';if(/ين$/.test(w))c=2;else if(/^(ذكور|اناث)$/.test(w))c=(m[1]&&+m[1]<6)?+m[1]:2;for(let i=0;i<c;i++)kids.push({sex:sx,tag:'',dead:false})}
    if(/توام/.test(n)&&kids.length<2){while(kids.length<2)kids.push({sex:kids[0]?kids[0].sex:'أنثى',tag:'',dead:false})}
    const ix=n.search(/ارقام|رقمهم|رقمه|رقمها|ورقمه|ورقمها|ورقمهم/);
    if(ix>=0){[...n.slice(ix).matchAll(/\d+/g)].map(x=>x[0]).filter(x=>x!==mother).forEach((t,i)=>{if(kids[i])kids[i].tag=t})}
    res.kids=kids.length?kids:[{sex:'أنثى',tag:'',dead:false}];
  }
  else if(res.intent==='weight'){
    const prs=[];const re=new RegExp('(\\d+)\\s*(?:('+COLR+')\\s*)?\\D{0,18}?(\\d+(?:\\.\\d+)?)\\s*(?:كيلو|كجم|kg|كغ)','g');let m;while((m=re.exec(n)))prs.push({tag:m[1],color:m[2]||'',kg:+m[3]});
    res.pairs=prs;
  }
  else if(res.intent==='health'){
    res.kind=/تطعيم|طعم|لقاح|جدري|حمي/.test(n)?'تطعيم':/تجريع|جرع|دود|ايفرمكتين/.test(n)?'تجريع':/فحص|سونار/.test(n)?'فحص':'علاج';
    const names=['جدري','حمي الوادي','تسمم معوي','انتروتوكسيميا','طفيليات','دود','بنسلين','ايفرمكتين','فيتامين','مضاد حيوي'];res.name=names.find(x=>n.includes(x))||'';
    res.cost=pMoney(n);res.payer=res.cost?pPayer(n):'';
    const gm=n.match(/(?:حظيره|حظايره)\s+([^\s\d]+(?:\s*\d+)?)/);res.group=gm?gm[1].trim():'';
    res.all=/كل القطيع|الجميع|كل الحلال|كل الرؤوس|كلهم|القطيع كله/.test(n);
    const rest=n.replace(/\d+(?:\.\d+)?\s*(?:ريال|الف|الاف)/g,' ');
    res.tags=res.group||res.all?[]:[...rest.matchAll(new RegExp('(\\d+)\\s*('+COLR+')?','g'))].map(x=>({tag:x[1],color:x[2]||''}));
  }
  else if(res.intent==='expense'){
    res.amount=pMoney(n)||(nums.length?Math.max(...nums.map(Number)):0);res.payer=pPayer(n);
    res.cat=/علف|شعير|برسيم|جت|نخاله|ذره/.test(n)?'أعلاف':/راتب|رواتب|عامل|عمال/.test(n)?'رواتب':/جهاز|معده|معدات|مغذي|سياج|ماكينه|مضخه|خزان|فرش/.test(n)?'معدات وأجهزة':/علاج|دواء|بيطر|دكتور|طعم|تطعيم|سونار/.test(n)?'علاجات وبيطري':/شري.*(راس|رؤوس|حلال|نعجه|خروف|ذبيحه)|مواشي|اغنام/.test(n)?'شراء مواشي':'أخرى';
    res.desc=text.replace(/\s+/g,' ').trim().slice(0,80);
  }
  return res;
}
export async function chooseOne(title,items,cb){const v=await openList({title,items:items.map(headItem)}),a=v&&items.find(x=>x.id===v);if(a)cb(a)}
export function applySmart(r){
  nextSheet(()=>{
  if(r.intent==='birth'){
    const ms=r.mother?findAn(r.mother,r.mcolor).filter(a=>a.sex==='أنثى'):[];
    if(!ms.length){notice('ما لقيت أنثى برقم '+(r.mother||'؟')+'. تأكد من الرقم وجرب مرة ثانية.');return}
    const go=m=>{const pb=pregOf(m.id);const b=pb||{id:nid('b'),femaleId:m.id,maleId:'',date:r.date,expected:r.date,status:'حامل',createdAt:Date.now()};window._pk={kids:r.kids,date:r.date};openBirth(b)};
    ms.length>1?chooseOne('أي أنثى برقم '+r.mother+'؟',ms,go):go(ms[0]);
  }
  else if(r.intent==='weight'){
    if(!r.pairs.length){notice('ما فهمت الأوزان. مثال: الرأس 41 وزنه 38 كيلو');return}
    const ids=[],pw={},amb=[];r.pairs.forEach(p=>{const l=findAn(p.tag,p.color);if(l.length===1){ids.push(l[0].id);pw[l[0].id]=p.kg}else if(l.length>1){l.forEach(a=>ids.push(a.id));amb.push(p.tag)}});
    if(!ids.length){notice('ما لقيت الرؤوس برقم '+r.pairs.map(p=>p.tag).join(' و'));return}
    window._pwt=pw;window._pwd=r.date;openWeights([...new Set(ids)]);window._pwt=null;
    if(amb.length)setTimeout(()=>notice('فيه أكثر من رأس بنفس الرقم ('+amb.join(' ،')+'). اكتب الوزن للرأس الصحيح بنفسك.'),400);
  }
  else if(r.intent==='health'){
    let t='ids',ids=[],gid='';
    if(r.all)t='all';else if(r.group){const g=H.gr.find(x=>NZ(x.name||'').includes(NZ(r.group))||NZ(r.group).includes(NZ(x.name||'')));if(g){t='group';gid=g.id}}
    if(t==='ids'){r.tags.forEach(x=>findAn(x.tag,x.color).forEach(a=>ids.push(a.id)));ids=[...new Set(ids)]}
    window._pf={k:'health',kind:r.kind,name:r.name,t,ids,gid,cost:r.cost,payer:r.payer,date:r.date};
    openHealth();window._pf=null;
  }
  else if(r.intent==='expense')openSmartExpense(r);
  });
}
export function openSmartExpense(r){
  const st={payer:r.payer||'',cat:r.cat||'أخرى'};
  const f=mkSheet('تأكيد المصروف',`<label for="am">المبلغ</label><input id="am" class="big-in" style="font-size:26px!important" type="text" inputmode="decimal" size="1"><label for="ds">التفاصيل</label><input id="ds" type="text" size="1"><label for="dt">التاريخ</label><input id="dt" type="date"><label>التصنيف</label><div class="chips" id="ct"></div><label>مين دفع؟</label><div class="chips" id="py"></div><div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ المصروف</button>`);
  const q=x=>f.querySelector(x);q('#am').value=r.amount||'';q('#ds').value=r.desc||'';q('#dt').value=r.date||today();
  listField(q('#ct'),{title:'التصنيف',items:()=>CATS.map(c=>({id:c,label:c})),get:()=>st.cat,set:k=>{st.cat=k}});payerPick(q('#py'),st,true);
  q('#sv').onclick=async()=>{const er=q('#er');er.textContent='';const am=num(q('#am').value);if(!(am>0)){er.textContent='اكتب المبلغ.';return}if(!st.payer){er.textContent='اختر مين دفع.';return}
    const date=q('#dt').value||today(),now=Date.now(),ps=payerList(st.payer);
    q('#sv').disabled=true;try{await commit((()=>{const sp=splitAmt(am,ps);return ps.map((p,i)=>['expenses',nid('x')+i,{date,desc:val(f,'#ds')||st.cat,amount:sp[i],payer:p,...(ps.length>1?{grp:'g'+now.toString(36)}:{}),category:st.cat,createdAt:now+i}])})());closeSheet()}catch(x){er.textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f,true);
}
/* ---- AI photo service (optional) ---- */
export const aiUrl=()=>(store('aiurl')||'').trim(),gKey=()=>(store('gkey')||'').trim();
export async function syncKey(k){try{if(k===undefined){if(gKey())return;const d=await fc('settings').doc('ai').get();const v=d.exists&&d.data().gkey;if(v)store('gkey',String(v).trim())}else{await fc('settings').doc('ai').set({gkey:k})}}catch(e){}}
export const PHOTO_PROMPT=`انت تساعد في تطبيق لإدارة مراح أغنام. الصورة فيها عملية واحدة (ورقة مكتوبة بخط اليد، أو فاتورة، أو رسالة واتساب).
حوّلها لجملة عربية قصيرة وبسيطة بإحدى هذي الصيغ فقط، واكتب الجملة بس بدون أي شرح:
- مولود: "ولدت 14 ذكر وأنثى ورقمهم 90 و91"
- مصروف: "دفعت [اسم الشريك] 800 علف" (الدافع: اسم الشريك أو الكاش. التصنيف مثل: علف، رواتب، علاج، معدات)
- تطعيم/علاج: "طعمنا 101 و102 جدري 60 ريال دفعها ناصر" أو "طعمنا كل حظيرة A1 جدري"
- وزن: "الرأس 101 وزنه 38 كيلو والرأس 102 وزنه 40 كيلو"
اكتب الأرقام بالأرقام الإنجليزية. لو ما قدرت تفهم الصورة اكتب: غير واضح.`;
export async function readPhoto(file){
  const img=await shrink(file,1400,.7),b64=img.split(',')[1];
  if(gKey()){
    const cand=[(store('gmodel')||'').trim(),'gemini-3.5-flash-lite','gemini-3.8-flash','gemini-3.6-flash','gemini-2.5-flash'].filter((x,k,a)=>x&&a.indexOf(x)===k);
    const body=JSON.stringify({contents:[{parts:[{text:PHOTO_PROMPT},{inline_data:{mime_type:'image/jpeg',data:b64}}]}],generationConfig:{temperature:0,maxOutputTokens:1024}});
    let r=null,last='';
    for(const m of cand){
      const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),20000);
      try{r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(m)+':generateContent',{method:'POST',signal:ac.signal,headers:{'Content-Type':'application/json','x-goog-api-key':gKey()},body})}
      catch(e){clearTimeout(tm);r={ok:false,status:ac.signal.aborted?'بطيء، انتهت المهلة':'ما فيه اتصال'};continue}
      clearTimeout(tm);
      if(r.ok){const jj=await r.clone().json().catch(()=>({}));const cc=(jj.candidates||[])[0]||{};const tt=((cc.content||{}).parts||[]).map(x=>x.text||'').join('').trim();if(tt){store('gmodel',m);break}last=(jj.promptFeedback&&jj.promptFeedback.blockReason)||cc.finishReason||'EMPTY';r={ok:false,status:'empty'};continue}
      if(r.status===503||r.status===500){await new Promise(z=>setTimeout(z,1500));continue}
      if(r.status!==404)break;
    }
    if(!r.ok)throw {msg:r.status===429?'انتهى الحد المجاني، جرب بعد شوي':r.status===400||r.status===403?'المفتاح غير صحيح':r.status===503||r.status===500?'خدمة جوجل مشغولة الحين، جرب بعد دقيقة':r.status==='empty'?'جوجل ما رجّع نص ('+last+'). جرب صورة أوضح أو اكتب النص':'خطأ '+r.status};
    const j=await r.json().catch(()=>({}));const t=(((j.candidates||[])[0]||{}).content||{parts:[]}).parts.map(x=>x.text||'').join('').trim();
    return {text:t==='غير واضح'?'':t,unclear:t==='غير واضح'};
  }
  const url=aiUrl();if(!url)throw {msg:'noai'};
  const tok=await auth.currentUser.getIdToken();
  const ctx={animals:alive().slice(0,200).map(a=>({tag:a.tag,color:a.color||'',sex:a.sex})),groups:H.gr.map(g=>g.name),cats:CATS,today:today()};
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({image:b64,context:ctx})});
  if(!r.ok)throw {msg:'http '+r.status};return await r.json();
}
export function waLines(t){ // يقسم رسائل الواتساب ويشيل التاريخ والوقت ويطلع اسم المرسل
  return String(t||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).map(x=>{
    let who='';const m=x.match(/^\[?[\d\/\.\-، ,:apmAPMصمـ]+\]?\s*[-–]?\s*([^:]{1,25}):\s*(.+)$/);
    let body=x;if(m){who=m[1].trim();body=m[2].trim()}else{const m2=x.match(/^([^:]{1,20}):\s*(.+)$/);if(m2&&!/\d/.test(m2[1])){who=m2[1].trim();body=m2[2].trim()}}
    return {who,body}}).filter(x=>x.body&&!/^(‎?تم حذف|‎?<|صورة|image omitted|المرفق)/i.test(x.body));
}
export function openSmart(){
  const f=mkSheet('إضافة من نص (واتساب)',`
<div class="hint" style="text-align:right;color:var(--ink)">الصق رسالة أو أكثر من قروب الواتساب، وأنا أعبي لك النموذج وتراجعه قبل الحفظ.</div>
<textarea class="hsr" id="tx" rows="6" style="min-height:130px" placeholder="الصق هنا، مثال: دفعت ناصر 800 علف"></textarea>
<div class="err" id="er"></div>
<div id="ls"></div>
<button class="save" id="go" type="button">فهّم وعبّي النموذج</button>
<details style="margin-top:14px"><summary style="cursor:pointer;color:var(--mute)">أمثلة</summary><div class="hint" style="text-align:right;line-height:1.9">• ولدت 14 ذكر وأنثى ورقمهم 90 و91<br>• دفعت ${(MEM[0]||{}).name||'أحمد'} 800 علف<br>• طعمنا كل حظيرة A1 جدري<br>• طعمنا 41 و42 جدري 60 ريال دفعها ${(MEM[1]||MEM[0]||{}).name||'أحمد'}<br>• الرأس 41 وزنه 38 كيلو والرأس 42 وزنه 40 كيلو<br>• أكثر من تطعيم، كل معلومة بسطر: جدري / كامل القطيع / 2026/12/6 / القيمة 60</div></details>`);
  const q=x=>f.querySelector(x),msg=t=>{q('#er').textContent=t};
  const parse=l=>{const r=parseSmart(l.body);if(r.intent&&!r.payer&&l.who){const ns=NZ(l.who).replace(/ /g,'');const m=MEM.find(x=>x.name&&ns.includes(NZ(x.name).replace(/ /g,'')));if(m&&(r.intent==='expense'||r.intent==='health'))r.payer=m.id}return r};
  q('#go').onclick=()=>{msg('');q('#ls').replaceChildren();
    const ls=waLines(q('#tx').value);if(!ls.length){msg('الصق النص أول.');return}
    // رسالة مكتوبة سطر سطر فيها تطعيم أو أكثر
    const bt=parseBatch(ls.map(l=>l.body));if(bt.length){nextSheet(()=>openBatch(bt));return}
    const ok=ls.map(l=>({l,r:parse(l)})).filter(x=>x.r.intent);
    if(!ok.length){msg('ما فهمت العملية. اذكر: ولدت / دفعت / طعمنا / وزنه.');return}
    if(ok.length===1){applySmart(ok[0].r);return}
    msg('لقيت '+ok.length+' عمليات. اختر وحدة، وبعد ما تحفظها ارجع للباقي.');
    ok.forEach(({l,r})=>{const b=el('button','arow');b.type='button';b.append(el('span',null,l.body),el('small',null,({birth:'مولود',expense:'مصروف',health:'تطعيم/علاج',weight:'وزن'})[r.intent]||''));b.onclick=()=>applySmart(r);q('#ls').append(b)})};
  showSheet(f,true);
}
__fx.push(()=>{(function(){const b=el('button','micfab');b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="3" width="8" height="4" rx="1.2"/><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2M8 12h8M8 16h5"/></svg>';b.type='button';b.setAttribute('aria-label','إضافة من نص الواتساب');b.onclick=openSmart;document.body.append(b)})();});

export function init_smart_entry() { __fx.forEach(f => f()); }
