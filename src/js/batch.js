import { el, nHd, num, isPhone, toast, why, solo } from './partners.js';
import { H, HKINDS, addDays, commit, mkSheet, nid, payerPick, today } from './herd-core.js';
import { closeSheet, rowize, showSheet } from './sheets.js';
import { costOps } from './herd-ops.js';
import { listField, whoField } from './lists.js';
import { canon, nameList, namePick, nrm } from './names.js';
import { vOf, vState } from './vaccines.js';
import { dstr } from './herd-ui.js';
import { AD, NZ } from './smart-entry.js';

/* ================= تسجيل أكثر من تطعيم أو علاج دفعة وحدة ================= */
const pad=n=>String(n).padStart(2,'0');
function lineDate(s){let m=s.match(/(20\d\d)\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{1,2})/),y,mo,d;if(m)[,y,mo,d]=m;else{m=s.match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(20\d\d)/);if(!m)return '';[,d,mo,y]=m}
  if(+mo<1||+mo>12||+d<1||+d>31)return '';return y+'-'+pad(mo)+'-'+pad(d)}
const ALL=/(كامل|كل) (القطيع|الحلال|الرؤوس|الغنم)|القطيع كامل|الجميع/;
/* يفهم رسائل مكتوبة سطر سطر: الاسم، على مين، التاريخ، القيمة. ويتكرر.
   سطر زي "الجرب الابرة الصينية" بعد السجلات يصير ملاحظة على الجرب */
export function parseBatch(lines){
  const L=[];let c=null;const has=r=>r.date||r.cost||r.all;
  for(const raw of lines){const s=AD(raw).trim(),n=NZ(raw);if(!n)continue;const d=lineDate(s);
    if(d){if(c)c.date=d;continue}
    const m=n.match(/(?:قيمه|سعر|تكلفه|مبلغ)\D*(\d+(?:\.\d+)?)/)||n.match(/^(\d+(?:\.\d+)?) *(?:ريال|ر ?س)$/);
    if(m){if(c){c.cost=+m[1];if(/طعيم|تحصين|لقاح/.test(n))c.vac=true}continue}
    if(ALL.test(n)&&n.split(' ').length<4){if(c)c.all=true;continue}
    if(/\d/.test(n)||n.split(' ').length>5)continue;
    c={raw:s,date:'',cost:0,all:false};L.push(c)}
  const recs=L.filter(has);
  L.filter(r=>!has(r)).forEach(x=>{const k=nrm(x.raw);recs.forEach(r=>{const b=nrm(r.raw);if(b&&k.startsWith(b+' ')&&!r.note){const rest=x.raw.split(/\s+/).slice(b.split(' ').length).join(' ');if(!/مدري|ما ?ادري|ما ?اعرف/.test(NZ(rest)))r.note=rest}})});
  return recs.map(r=>{const v=vOf(r.raw),kind=v||r.vac?'تطعيم':['علاج','تجريع','فحص'].find(k=>nameList(k).some(n=>nrm(n)===nrm(r.raw)))||'تطعيم';return {kind,name:canon(kind,r.raw),date:r.date,cost:r.cost,note:r.note||''}})}

export function openBatch(list){
  const st={payer:''},R=[];let wh=null,k=0;
  const f=mkSheet('تسجيل دفعة واحدة','<div id="bw" class="fgrp"><label>الرؤوس المستهدفة</label><div id="whb"></div></div><div id="rs"></div><button class="medadd" id="ad" type="button">+ إضافة سجل آخر</button><div id="pyb" class="fgrp"><label>الدافع</label><div class="chips" id="py"></div></div><div class="err" id="er" role="alert"></div><button class="save" id="sv" type="button">حفظ</button>');
  f.dataset.grouped='1';const q=x=>f.querySelector(x),sv=q('#sv');
  const sum=()=>{const c=R.reduce((s,r)=>s+(num(r.co.value)||0),0);q('#pyb').style.display=c>0?'':'none';sv.textContent='حفظ '+(R.length===1?'السجل':R.length===2?'السجلين':R.length<11?R.length+' سجلات':R.length+' سجل')+(wh&&wh.n()?' على '+nHd(wh.n()):'')};
  const add=p=>{const x='_b'+(++k),w=el('div','fgrp brec');
    w.innerHTML='<div class="brh"><b></b><button type="button" class="medx" aria-label="حذف السجل">حذف</button></div><div class="row2"><div><label for="nmX">الاسم</label><input id="nmX" type="text" size="1"></div><div><label>النوع</label><div class="chips" id="kdX"></div></div></div><div class="row2"><div><label for="dtX">التاريخ</label><input id="dtX" type="date"></div><div><label for="coX">القيمة <small>(ريال)</small></label><input id="coX" type="text" inputmode="decimal" placeholder="0" size="1"></div></div><label for="ntX">ملاحظة</label><input id="ntX" type="text" size="1" placeholder="مثال: الشركة المصنّعة"><div class="hint" role="status"></div>'.replace(/"(\w+)X"/g,'"$1'+x+'"');
    q('#rs').append(w);const g=s=>w.querySelector('#'+s+x),r={w,kind:p.kind||'تطعيم',nm:g('nm'),dt:g('dt'),co:g('co'),nt:g('nt')};
    r.nm.value=p.name||'';r.dt.value=p.date||today();r.co.value=p.cost||'';r.nt.value=p.note||'';
    const tip=w.querySelector('.hint');r.info=()=>{const n=canon(r.kind,r.nm.value),v=r.kind==='تطعيم'?vOf(n):null,nx=v&&vState(v).nx;r.next=nx?nx.a:'';r.dup=!!n&&H.he.some(h=>h.kind===r.kind&&h.date===r.dt.value&&nrm(h.name)===nrm(n));
      tip.textContent=r.dup?'تنبيه: يوجد سجل سابق بالاسم والتاريخ نفسيهما.':r.next?'الموعد القادم '+dstr(r.next):'';tip.classList.toggle('warn',r.dup)};
    const np=namePick(r.nm,()=>r.kind,()=>r.info());listField(g('kd'),{title:'النوع',items:()=>HKINDS.filter(h=>h[0]!=='مرض').map(([id])=>({id,label:id})),get:()=>r.kind,set:v=>{r.kind=v;np.kindChanged();r.info()}});
    r.dt.onchange=r.info;r.co.oninput=sum;w.querySelector('.medx').onclick=()=>{R.splice(R.indexOf(r),1);w.remove();names();sum()};
    w.querySelectorAll('input').forEach(i=>{i.autocomplete='off'});R.push(r);r.info();names();rowize(q('#rs'))};
  const names=()=>R.forEach((r,i)=>{r.w.querySelector('.brh b').textContent='سجل '+(i+1);r.w.querySelector('.medx').style.display=R.length>1?'':'none'});
  (list&&list.length?list:[{},{}]).forEach(add);q('#ad').onclick=()=>{const l=R.at(-1);add({kind:l&&l.kind,date:l&&l.dt.value});sum();R.at(-1).w.scrollIntoView({block:'center',behavior:'smooth'})};
  wh=whoField(q('#whb'),{t:'all'},sum);payerPick(q('#py'),st,true);sum();rowize(f);
  sv.onclick=async()=>{const er=q('#er'),bad=(t,r)=>{er.textContent=t;if(r)r.w.scrollIntoView({block:'center',behavior:'smooth'})};er.textContent='';
    if(wh.err())return bad(wh.err());const target=wh.target(),now=Date.now(),ops=[],seen=new Set();let i=0;
    for(const r of R){const name=canon(r.kind,r.nm.value.trim()),cost=num(r.co.value)||0,date=r.dt.value||today(),at='سجل '+(i+1)+': ';
      if(!name)return bad(at+'اختر الاسم.',r);if(isPhone(r.co.value))return bad(at+'القيمة تبدو رقم جوال.',r);if(date>addDays(today(),1))return bad(at+'التاريخ لم يأتِ بعد.',r);
      const key=r.kind+nrm(name)+date;if(seen.has(key))return bad(at+'مكرر بالاسم والتاريخ نفسيهما.',r);seen.add(key);if(cost>0&&!st.payer)return bad((solo()?'اختر مصدر الدفع.':'اختر الدافع.'));
      const id=nid('h')+i,at0=now+i*10,rec={date,kind:r.kind,name,target,cost,payer:cost>0?st.payer:'',next:r.next||'',nextDone:false,note:r.nt.value.trim(),createdAt:at0,expIds:[]};
      ops.push(...costOps(rec,id,at0),['health',id,rec]);i++}
    // نفس اللقاح مرتين: التذكير يبقى على الأحدث بس
    const last={};ops.filter(o=>o[0]==='health'&&o[2].next).forEach(o=>{const n=o[2].name;if(!last[n]||last[n].date<o[2].date){if(last[n])last[n].nextDone=true;last[n]=o[2]}else o[2].nextDone=true});
    sv.disabled=true;try{await commit(ops);closeSheet();toast('تم حفظ السجلات ('+R.length+') ✓')}catch(x){er.textContent=why(x&&x.code)}sv.disabled=false};
  showSheet(f,true)}
