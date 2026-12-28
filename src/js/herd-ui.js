import { enter, pop, swing } from './live.js';
import { H, HS, ageStr, alive, chipRow, chipsInto, dayDiff, nDay, emptyArt, farmSp, gname, mkSheet, spArt, spOf, today, weanDate, weanList } from './herd-core.js';
import { AS, alertRow, alertSec, brState, breedView, herdAlerts, homePage, inSp, isNear, mateList, nearList, openBr, pushList, reportView, tagCard, vaccDue, xlsOut } from './herd-features.js';
import { feedView, healthView, moreView, openGroups, sickView, weightView } from './herd-ops.js';
import { $, DAYS, MON, S, el, nHd, store, ask } from './partners.js';
import { backupCard, render, summary, resetRows } from './finance-view.js';
import { applyMode, closeSheet, curMode, head, nextSheet, popCat, pushCat, segRow, sheet, showSheet, showSheetHooks } from './sheets.js';
import { fade, pageMove, rise } from './motion.js';
import { fsSlider, openNotes, storeView, xlImportView } from './herd-extra.js';
import { openFarmSettings } from './auth.js';
import { openPColors } from './box-colors.js';
import { openPush } from './push.js';
import { openReconcile } from './reconcile.js';
import { auth } from './firebase.js';
import { smartPage } from './smart-search.js';

const __fx = [];
/* ================= Mqane-style UI ================= */
export const PALETTE=['#2fb344','#f5821f','#b83fea','#1c7ed6','#e03131','#f59f00','#0ca678','#7048e8','#d6336c','#868e96'];
export const TCOL={'احمر':'#e03131','أحمر':'#e03131','برتقالي':'#f5821f','اخضر':'#2fb344','أخضر':'#2fb344','بنفسجي':'#b83fea','ازرق':'#1c7ed6','أزرق':'#1c7ed6','اصفر':'#f59f00','أصفر':'#f59f00','وردي':'#d6336c','اسود':'#444','أسود':'#444','ابيض':'#bbb','أبيض':'#bbb'};
export const tcol=a=>TCOL[a.color]||breedColor(a.breed);
export function breedColor(b){b=b||'';const bs=[...new Set(H.an.map(a=>a.breed||'').filter(Boolean))].sort();const i=bs.indexOf(b);return i<0?PALETTE[9]:PALETTE[i%9]}
export function amon(b){if(!b)return null;const d=dayDiff(b,today());return d<0?null:Math.floor(d/30.44)}
export const isAdultF=a=>a.sex==='أنثى'&&(amon(a.birth)===null||amon(a.birth)>=8),notLambF=a=>a.sex==='أنثى'&&(amon(a.birth)===null||amon(a.birth)>=6);
export const births=()=>H.br.filter(b=>b.status==='ولدت');
export function motherSet(fn){const ids=new Set(births().filter(fn).map(b=>b.femaleId));return alive().filter(a=>ids.has(a.id))}
export const HCATS=[
 ['lamb','🐣','البهم',()=>alive().filter(a=>inSp(a)&&amon(a.birth)!==null&&amon(a.birth)<6).length,{list:()=>alive().filter(a=>inSp(a)&&amon(a.birth)!==null&&amon(a.birth)<6),note:'البهم: أعمارها أقل من 6 أشهر.'}],
 ['vacc','💉','التطعيم',()=>vaccDue().length,{view:()=>{HS.hk=HS.hk||'تطعيم';return healthView()}}],
 ['sick','📋','السجل المرضي',()=>H.he.filter(h=>h.kind==='مرض'&&(h.dstatus||'تحت العلاج')==='تحت العلاج').length,{view:()=>sickView()}],
 ['fem','♀','الإناث',()=>adults('أنثى').length,{list:()=>adults('أنثى'),note:'الإناث البالغة فقط، وللبهم قسم خاص.'}],
 ['mal','♂','الذكور',()=>adults('ذكر').length,{list:()=>adults('ذكر'),note:'الذكور البالغة فقط، وللبهم قسم خاص.'}],
 ['near','🍼','قريب الولادة',()=>nearList().length,{list:()=>nearList(),note:'الإناث الدافع المتوقعة ولادتها خلال 14 يومًا.'}],
 ['push','🌱','الدافع',()=>pushList().length,{list:()=>pushList(),note:'الإناث المؤكَّد حملها.'}],
 ['mated','🐏','المقرّعة',()=>mateList().length,{list:()=>mateList(),note:'إناث مقرّعة لم يتأكد حملها بعد. افتح صفحة الرأس وأكّد الحمل أو سجّلها غير دافع.'}],
 ['mate','📒','سجل التقريع',()=>0,{view:()=>breedView()}],
 ['nopush','⭕','غير دافع',()=>alive().filter(a=>inSp(a)&&notLambF(a)&&!openBr(a.id)).length,{list:()=>alive().filter(a=>inSp(a)&&notLambF(a)&&!openBr(a.id)),note:'الإناث بعمر 6 أشهر فأكثر (عدا البهم) غير المقرّعة وغير الدافع.'}],
 ['wean','🍼','الفطام',()=>weanList().filter(inSp).length,{list:()=>weanList().filter(inSp),note:'البهم التي يحين فطامها خلال أسبوع أو فات موعده. افتح صفحة الرأس وسجّل الفطام.'}],
 ['nurs','🍼','المرضعات',()=>nursList().filter(inSp).length,{list:()=>nursList().filter(inSp),note:'إناث ولدت خلال آخر 90 يومًا.'}],
 ['twin','🐑🐑','المتاومة',()=>motherSet(b=>(b.kidsTotal||0)>=2).filter(inSp).length,{list:()=>motherSet(b=>(b.kidsTotal||0)>=2).filter(inSp),note:'إناث ولدت توأمًا أو أكثر.'}],
 ['unp','🚫','غير المنتجة',()=>unprodList().filter(inSp).length,{list:()=>unprodList().filter(inSp),note:'إناث بالغة غير دافع ولم تلد خلال آخر سنة.'}],
 ['dead','🥀','النفوق',()=>H.an.filter(a=>inSp(a)&&a.status==='نافق').length,{list:()=>H.an.filter(a=>inSp(a)&&a.status==='نافق')}],
 ['prev','🧰','الصحة الوقائية',()=>H.he.filter(h=>h.kind!=='مرض').length,{view:()=>{HS.hk=HS.hk||'all';return healthView()}}],
 ['chk','🩺','الفحوصات',()=>H.he.filter(h=>h.kind==='فحص').length,{view:()=>{HS.hk=HS.hk||'فحص';return healthView()}}],
 ['fat','⚖','تسمين',()=>fatList().length,{list:()=>fatList(),note:'الرؤوس التي يتضمن اسم حظيرتها كلمة "تسمين".'}],
 ['wts','⚖','الأوزان',()=>H.wt.length,{view:()=>weightView()}],
 ['pens','🏚','الحظائر',()=>H.gr.length,{act:()=>openGroups()}],
 ['reps','📊','التقارير',()=>0,{act:()=>openCat2('rep')}],
];
export function adults(sx){return alive().filter(a=>inSp(a)&&a.sex===sx&&!(amon(a.birth)!==null&&amon(a.birth)<6))}
export const CATM=Object.fromEntries(HCATS.map(c=>[c[0],c]));
export function nursList(){return motherSet(b=>b.birthDate&&dayDiff(b.birthDate,today())<=90)}
export function unprodList(){const rec=new Set(births().filter(b=>b.birthDate&&dayDiff(b.birthDate,today())<=365).map(b=>b.femaleId));return alive().filter(a=>isAdultF(a)&&!openBr(a.id)&&!rec.has(a.id))}
export function fatList(){const gs=new Set(H.gr.filter(g=>/تسمين/.test(g.name||'')).map(g=>g.id));return alive().filter(a=>gs.has(a.groupId))}

const pgKey=()=>(HS.cat||'')+'|'+HS.page;
// كل تنقل بين الصفحات يمر من هنا عشان الحركة ومكان النزول
function goPage(kind,set){const o=pgKey(),v=$('#hView');set();if(pgKey()===o){window.scrollTo(0,0);renderHerd();return}pageMove(v,kind,o,pgKey(),renderHerd);const t=$('#hTtl');if(t)fade(t,0,1,240)}
export function setSec(s){
  const was=document.body.dataset.sec;popCat();
  if(s==='home'&&$('#hBell')&&$('#hBell').dataset.n)swing($('#hBell svg'),350,22,'50% 10%');
  if(s==='fin'){document.body.classList.remove('nofab');document.body.dataset.sec='fin';store('sec','fin');updNav();window.scrollTo(0,0);resetRows();render();if(was!=='fin'){fade($('#fin'),0,1,200);enter($('#fin'));pop($('#add'))}return}
  document.body.dataset.sec='herd';store('sec',s);
  if(was!=='herd'){HS.page=s;HS.cat=null;updNav();window.scrollTo(0,0);renderHerd();if(was){fade($('#herd'),0,1,200);enter($('#hView'))}return}
  goPage('tab',()=>{HS.page=s;HS.cat=null;updNav()});
}
// رجوع من صفحة داخلية. pop: المتصفح رجع بنفسه، still: بدون حركة
export function leaveCat(pop,still){if(!HS.cat||document.body.dataset.sec!=='herd')return;if(!pop)popCat();if(still){HS.cat=null;renderHerd()}else goPage('back',()=>{HS.cat=null})}
export function updNav(){const sec=document.body.dataset.sec,cur=sec==='fin'?'fin':HS.page;document.body.dataset.pg=cur;document.querySelectorAll('#bnav button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.s===cur)));navInd()}
// مؤشر زجاجي يتحرك بين الأقسام ويكبر لحظة الضغط
export function navInd(){const nv=$('#bnav');if(!nv)return;let ind=nv.querySelector('.nind');if(!ind){ind=document.createElement('span');ind.className='nind';ind.setAttribute('aria-hidden','true');nv.prepend(ind);
    nv.querySelectorAll('button').forEach(b=>{b.addEventListener('pointerdown',()=>{placeInd(b);ind.classList.add('press')});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>setTimeout(()=>ind.classList.remove('press'),120)))});
    addEventListener('resize',()=>placeInd(nv.querySelector('button[aria-current="true"]')))}
  placeInd(nv.querySelector('button[aria-current="true"]'))}
export function placeInd(b){const nv=$('#bnav'),ind=nv&&nv.querySelector('.nind');if(!ind||!b)return;const r=b.getBoundingClientRect(),n=nv.getBoundingClientRect();if(!r.width||!nv.offsetWidth)return;const z=n.width/nv.offsetWidth||1,first=ind.style.opacity!=='1';
  // أول ظهور: الحبة توضع مكانها مباشرة، وبعدها تنزلق بين الأقسام
  if(first)ind.style.transition='none';ind.style.width=r.width/z+'px';ind.style.height=r.height/z+'px';ind.style.top=((r.top-n.top)/z-nv.clientTop)+'px';ind.style.transform='translateX('+((r.left-n.left)/z-nv.clientLeft)+'px)';ind.style.opacity=1;if(first){void ind.offsetWidth;ind.style.transition=''}}
export function openCat(k){HS.cq='';const c=CATM[k];if(c[4].act){leaveCat();c[4].act();return}goCat(k)}
function goCat(k){HS.hk='';pushCat();document.body.dataset.sec==='herd'?goPage('in',()=>{HS.cat=k}):(HS.cat=k)}

export function vmode(){if(!HS.vm){try{HS.vm=localStorage.getItem('hvm')||'tag';if(HS.vm==='sq')HS.vm='list'}catch(e){HS.vm='tag'}}return HS.vm}
export function vmSwitch(re){const w=el('div','vms');const cur=HS.numOnly?'num':(vmode()==='list'||vmode()==='sq'?'list':'tag');[['tag','بطاقات'],['list','قائمة'],['num','أرقام']].forEach(([k,t])=>{const b=el('button',cur===k?'on':'',t);b.type='button';b.onclick=()=>{if(k==='num')HS.numOnly=true;else{HS.numOnly=false;HS.vm=k;try{localStorage.setItem('hvm',k)}catch(e){}}re();const s=document.querySelector('#hView .vms'),g=s&&(s.nextElementSibling||s.parentElement.nextElementSibling);if(g)enter(g)};w.append(b)});return w}
export function tgMode(){const v=vmode();return HS.numOnly?true:(v==='list'||v==='sq'?'sq':'tag')}
export function gridCls(){const v=vmode();return 'tgrid'+(HS.numOnly?' num':(v==='list'||v==='sq')?' sqs':' tags')}
export function gridInto(box,list,note,noTg,ord){
  box.replaceChildren();
  if(note){const d=el('div','cdef');d.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>';d.append(el('span',null,note));box.append(d)}
  const bar=el('div','gbar');{const n=list.length,sp=el('span','gcnt');const ic=el('i','gci');ic.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>';const tx=el('span','gct');tx.append(el('small',null,'العدد'),el('b','cnt',String(n)));sp.append(ic,tx,el('em',null,n===2?'رأسين':n>=3&&n<=10?'رؤوس':'رأس'));bar.append(sp)}
  box.append(bar);bar.append(vmSwitch(()=>gridInto(box,list,note,noTg,ord)));
  if(!list.length){box.append(emptyArt('fence','لا توجد رؤوس هنا'));return}
  const g=el('div',gridCls());list.slice().sort(ord||((x,y)=>String(x.tag||'').localeCompare(String(y.tag||''),undefined,{numeric:true})||(y.createdAt||0)-(x.createdAt||0))).forEach(a=>g.append(tagCard(a,tgMode())));box.append(g);
}
export function pageHead(t){const h=el('div','pgh');const b=el('button','bk','→');b.type='button';b.onclick=()=>leaveCat();h.append(b,el('h2',null,t));return h}
export function catPage(k){
  const c=CATM[k],v=el('div');const ph=pageHead(c[2]);v.append(ph);
  if(c[4].view){v.append(c[4].view());return v}
  const all=c[4].list();
  const xb=el('button','gfb');xb.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg><span>إكسل</span>';xb.type='button';xb.onclick=()=>xlsOut(c[2],['الرقم','الرقم الثانوي','السلالة','النوع','الجنس','العمر','الفئة','الحالة','الحظيرة'],all.map(a=>{const s=a.sex==='أنثى'?brState(openBr(a.id)):null;return [a.tag||'بدون رقم',a.tag2||'',a.breed||'',spOf(a),a.sex||'',ageStr(a.birth),ageClass(amon(a.birth),spOf(a)),s?s.t:a.status,gname(a.groupId)]}));
  const sb=el('div','hsch gsr');const si=document.createElement('input');si.type='search';si.placeholder='ابحث برقم الوسم أو السلالة…';si.value=HS.cq||'';sb.append(si);
  const fb=el('button','gfb cfb');fb.type='button';fb.setAttribute('aria-label','تصفية');const fpaint=()=>{const n=cfCount(k);fb.classList.toggle('on',!!n);fb.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/></svg><span>تصفية'+(n?' ('+n+')':'')+'</span>'};fpaint();
  fb.onclick=()=>openCatFilter(k,all,()=>{fpaint();paint()});
  {const row=el('div','gsrow');row.append(sb,fb,xb);v.append(row)}
  const box=el('div');v.append(box);
  const paint=()=>{const q=(HS.cq||'').trim(),f=cfGet(k);gridInto(box,cfApply(q?all.filter(a=>[a.tag,a.tag2,a.name,a.breed,gname(a.groupId)].some(x=>x&&String(x).includes(q))):all,f),c[4].note,undefined,hfOrd(f))};
  si.oninput=()=>{HS.cq=si.value;paint()};paint();
  return v;
}

/* ---- home ---- */
export function donut(parts){const t=parts.reduce((s,p)=>s+p[1],0);let a=0;const st=parts.map(([c,n])=>{const s=a;a+=n/t*100;return c+' '+s+'% '+a+'%'}).join(',');const d=el('div','donut');d.style.background=t?'conic-gradient('+st+')':'var(--dz,#e7e2d8)';return d}

/* ---- تصفية صفحات المجموعات (البهم، الإناث، ...): الجنس، ترتيب العمر، الأضاحي، الفطام ---- */
const CF0=()=>({sex:'all',ord:'tag',adh:'all',wean:'all'});
export function cfGet(k){HS.cf=HS.cf||{};return {...CF0(),...(HS.cf[k]||{})}}
export function cfCount(k){const f=cfGet(k),d=CF0();return Object.keys(d).filter(x=>f[x]!==d[x]).length}
export function cfApply(list,f){return list.filter(a=>(f.sex==='all'||a.sex===f.sex)&&(f.wean==='all'||weanOf(a)===f.wean)&&(f.adh==='all'||(f.adh==='mark'?!!a.adhi:adhOk(a))))}
export function openCatFilter(k,all,done){
  const f=cfGet(k),sh=mkSheet('تصفية','');sh.dataset.grouped='1';sh.classList.add('hflt','bsh');
  const card=(t,n,hint)=>{const c=el('div','fgrp');c.append(el('label',null,t),n);if(hint)c.append(el('div','hint',hint));sh.append(c)};
  const chips=(x,items)=>{const b=el('div','chips');const p=()=>chipsInto(b,items,y=>f[x]===y,y=>{f[x]=y;p();cnt()});p();return b};
  // صفحة الإناث أو الذكور: الجنس معروف فما نعرضه
  if(new Set(all.map(a=>a.sex)).size>1)card('الجنس',chips('sex',[['all','الكل'],['ذكر','الذكور'],['أنثى','الإناث']]));
  card('ترتيب حسب العمر',chips('ord',[['tag','حسب الرقم'],['young','من الأصغر إلى الأكبر'],['old','من الأكبر إلى الأصغر']]));
  card('الأضاحي',chips('adh',[['all','الكل'],['mark','المعلّمة أضحية'],['yes','بسن الأضحية']]),'بسن الأضحية: الضأن 6 أشهر، الماعز سنة، الإبل 5 سنوات.');
  card('الفطام',chips('wean',[['all','الكل'],['yes','مفطوم'],['no','غير مفطوم']]));
  const go=el('button','save','عرض');go.type='button';go.id='cfGo';const rs=el('button','save alt','إعادة ضبط');rs.type='button';rs.id='cfRs';
  function cnt(){const n=cfApply(all,f).length;go.textContent=n?'عرض '+nHd(n):'لا توجد نتائج'}
  const put=x=>{HS.cf=HS.cf||{};HS.cf[k]=x;closeSheet();done()};
  go.onclick=()=>put({...f});rs.onclick=()=>put(CF0());
  sh.append(go,rs);cnt();showSheet(sh);
}

/* ---- flock page ---- */
// فلتر صفحة الحلال (نافذة تصفية): كل خيار له قيمة "الكل" افتراضية
export const HF0=()=>({st:'موجود',sex:'all',grp:'all',from:'',to:'',age:'all',col:'all',breed:'all',set:'all',wean:'all',adh:'all',ord:'tag'});
const HFK=['st','sex','grp','from','to','age','col','breed','set','wean','adh','ord'];
export function hfGet(){const d=HF0();return Object.assign(d,HS.hf||{},{st:HS.st||d.st,sex:HS.sex||d.sex,grp:HS.grp||d.grp})}
export function hfSet(f){HS.hf={...f};HS.st=f.st;HS.sex=f.sex;HS.grp=f.grp}
export const hfCount=f=>{const d=HF0();return HFK.filter(k=>k!=='to'&&(k==='from'?(f.from||f.to):f[k]!==d[k])).length};
const tagN=a=>{const m=String(a.tag||'').match(/\d+/);return m?+m[0]:null};
// سن الأضحية: الضأن 6 أشهر، الماعز سنة، الإبل 5 سنين
export const ADHM={'غنم':6,'ماعز':12,'إبل':60};
export const adhOk=a=>{const m=amon(a.birth);return m!==null&&m>=(ADHM[spOf(a)]||6)};
// مفطوم: سجل فطام، أو فات موعد فطامه بأكثر من شهر (نفس حساب تنبيه الفطام). بدون تاريخ ميلاد ما نعرف
export function weanOf(a){if(a.weanedAt)return 'yes';if(!a.birth)return '';return dayDiff(today(),weanDate(a))<-30?'yes':'no'}
const tgIds=h=>{const t=h.target||{};if(t.t==='all')return H.an.map(a=>a.id);if(t.t==='group')return H.an.filter(a=>a.groupId===t.id).map(a=>a.id);return t.ids||[]};
export const HSETS=[['lamb','البهم'],['near','قريب الولادة'],['mated','المقرّعة'],['push','الدافع'],['nopush','غير دافع'],['nurs','المرضعات'],['sick','المريضة'],['vacc','تطعيمها قريب']];
export function setIds(k){
  if(k==='lamb')return new Set(H.an.filter(a=>amon(a.birth)!==null&&amon(a.birth)<6).map(a=>a.id));
  if(k==='near')return new Set(H.br.filter(isNear).map(b=>b.femaleId));
  if(k==='mated')return new Set(H.br.filter(b=>b.status==='مقرعة').map(b=>b.femaleId));
  if(k==='push')return new Set(H.br.filter(b=>b.status==='حامل').map(b=>b.femaleId));
  if(k==='nopush')return new Set(H.an.filter(a=>notLambF(a)&&!openBr(a.id)).map(a=>a.id));
  if(k==='nurs')return new Set(nursList().map(a=>a.id));
  if(k==='sick')return new Set(H.he.filter(h=>h.kind==='مرض'&&(h.dstatus||'تحت العلاج')==='تحت العلاج').flatMap(tgIds));
  if(k==='vacc')return new Set(vaccDue().flatMap(tgIds));
  return null}
export function hfApply(list,f,q){
  const fr=f.from===''?null:+f.from,to=f.to===''?null:+f.to,S2=f.set==='all'?null:setIds(f.set);
  let l=list.filter(a=>(HS.sp==='all'||spOf(a)===HS.sp)&&(f.st==='all'||a.status===f.st)&&(f.sex==='all'||a.sex===f.sex)&&(f.grp==='all'||(f.grp==='none'?!a.groupId:a.groupId===f.grp))
    &&(fr===null&&to===null||(()=>{const n=tagN(a);return n!==null&&(fr===null||n>=fr)&&(to===null||n<=to)})())
    &&(f.age==='all'||ageClass(amon(a.birth),spOf(a))===f.age)&&(f.col==='all'||(a.color||'')===f.col)&&(f.breed==='all'||(a.breed||'غير محدد')===f.breed)
    &&(!S2||S2.has(a.id))&&(f.wean==='all'||weanOf(a)===f.wean)&&(f.adh==='all'||(f.adh==='mark'?!!a.adhi:adhOk(a)))
    &&(!q||[a.tag,a.tag2,a.name,a.breed,a.sex,gname(a.groupId)].some(x=>x&&String(x).includes(q))));
  return l}
// ترتيب العمر: اللي ما له تاريخ ميلاد آخر شي
export function hfOrd(f){if(f.ord==='tag')return null;const s=f.ord==='young'?-1:1;return (x,y)=>!x.birth-!y.birth||(x.birth&&y.birth?s*x.birth.localeCompare(y.birth):0)||String(x.tag||'').localeCompare(String(y.tag||''),undefined,{numeric:true})}
export function openHerdFilter(){
  const f=hfGet(),sh=mkSheet('تصفية',''),q=(HS.q||'').trim();sh.dataset.grouped='1';sh.classList.add('hflt','bsh');
  const card=(t,n,hint)=>{const c=el('div','fgrp');c.append(el('label',null,t),n);if(hint)c.append(el('div','hint',hint));sh.append(c);return c};
  const chips=(k,items)=>{const b=el('div','chips');const p=()=>chipsInto(b,items,x=>f[k]===x,x=>{f[k]=x;p();cnt()});p();return b};
  const sp=HS.sp==='all'?H.an:H.an.filter(a=>spOf(a)===HS.sp);
  {const r=el('div','hfr');const mk=(k,ph)=>{const i=document.createElement('input');i.type='text';i.inputMode='numeric';i.placeholder=ph;i.value=f[k];i.oninput=()=>{f[k]=i.value.replace(/\D/g,'');cnt()};return i};r.append(mk('from','من رقم'),mk('to','إلى رقم'));card('نطاق الأرقام',r)}
  card('الحالة',chips('st',[['موجود','الموجود'],['all','الكل'],['مباع','مباع'],['نافق','نافق'],['مذبوح','مذبوح']]));
  card('الجنس',chips('sex',[['all','الكل'],['ذكر','الذكور'],['أنثى','الإناث']]));
  card('ترتيب حسب العمر',chips('ord',[['tag','حسب الرقم'],['young','من الأصغر إلى الأكبر'],['old','من الأكبر إلى الأصغر']]));
  {const seen=[...new Set(sp.filter(a=>a.birth).map(a=>ageClass(amon(a.birth),spOf(a))).filter(x=>x&&x!=='—'))],ORD=['بهم','جذع','ثني','رباع','سديس','تام','حوار','مفرود','لقي','حق','فاطر'];seen.sort((a,b)=>ORD.indexOf(a)-ORD.indexOf(b));
   if(seen.length)card('السن',chips('age',[['all','الكل'],...seen.map(x=>[x,x])]),'يُحسب من تاريخ الميلاد، ولا يظهر هنا الرأس الذي ليس له تاريخ ميلاد.')}
  if(H.gr.length)card('الحظيرة',chips('grp',[['all','الكل'],...H.gr.map(g=>[g.id,g.name]),['none','بدون حظيرة']]));
  {const cs=[...new Set(sp.map(a=>a.color).filter(Boolean))];if(cs.length){const b=chips('col',[['all','الكل'],...cs.map(c=>[c,c])]);const dot=()=>b.querySelectorAll('.chip').forEach((c,i)=>{if(!i||c.querySelector('.hfd'))return;const d=el('i','hfd');d.style.background=TCOL[cs[i-1]]||'var(--mute)';c.prepend(d)});dot();new MutationObserver(dot).observe(b,{childList:true});card('لون الوسم',b)}}
  {const bs=[...new Set(sp.map(a=>a.breed||'غير محدد'))].sort();if(bs.length>1)card('السلالة',chips('breed',[['all','الكل'],...bs.map(x=>[x,x])]))}
  card('المجموعة',chips('set',[['all','الكل'],...HSETS]));
  card('الفطام',chips('wean',[['all','الكل'],['yes','مفطوم'],['no','غير مفطوم']]),'غير مفطوم: له تاريخ ميلاد، ولم يُسجَّل فطامه، ولم يتجاوز موعده بأكثر من شهر.');
  card('الأضاحي',chips('adh',[['all','الكل'],['mark','المعلّمة أضحية'],['yes','بسن الأضحية']]),'المعلّمة: التي علّمتها بنفسك من صفحة الرأس أو من العمليات الجماعية. بسن الأضحية: حسب العمر، الضأن 6 أشهر والماعز سنة والإبل 5 سنوات، وتحقق بنفسك من سلامتها من العيوب.');
  const go=el('button','save','عرض');go.type='button';go.id='hfGo';
  const rs=el('button','save alt','إعادة ضبط');rs.type='button';rs.id='hfRs';
  const xl=el('button','save alt','تصدير إكسل');xl.type='button';xl.onclick=()=>{closeSheet();setSec('fin');S.tab='sum';render();setTimeout(()=>{const b=document.querySelector('#backupCard');b&&b.scrollIntoView()},200)};
  function cnt(){const n=hfApply(H.an,f,q).length;go.textContent=n?'عرض '+nHd(n):'لا توجد نتائج'}
  go.onclick=()=>{hfSet(f);closeSheet();renderHerd()};
  rs.onclick=()=>{hfSet(HF0());closeSheet();renderHerd()};
  sh.append(go,rs,xl);cnt();showSheet(sh);
}
export function flockPage(){
  const v=el('div');
  const IC_S='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
  const IC_F='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/></svg>';
  const f=hfGet(),nf=hfCount(f);
  const fb=el('button','hic gfb');fb.type='button';fb.setAttribute('aria-label','تصفية');fb.innerHTML=IC_F;if(nf)fb.classList.add('on');
  fb.insertAdjacentHTML('beforeend','<span>تصفية'+(nf?' ('+nf+')':'')+'</span>');fb.onclick=openHerdFilter;
  const bar=el('div','hsch gsr');const si=document.createElement('input');si.type='search';si.placeholder='ابحث برقم الوسم أو السلالة…';si.value=HS.q||'';bar.append(si);
  {const ic=el('span','gsi');ic.innerHTML=IC_S;bar.prepend(ic)}bar.style.display='flex';
  {const w=el('div','gsrow');w.append(bar,fb);v.append(w)}
  v.append((()=>{const ks=[...new Set([...farmSp(),...H.an.map(spOf)])];if(ks.length<2)return el('span');const r=chipRow([['all','كل الأنواع'],...ks.map(k=>[k,k])],HS.sp,k=>{HS.sp=k;renderHerd()});r.querySelectorAll('.chip').forEach((c,i)=>{if(i){const s=el('span','si');s.innerHTML=spArt(ks[i-1]);c.prepend(s)}});return r})());
  if(nf){const c=el('button','hfclr','مسح التصفية');c.type='button';c.onclick=()=>{hfSet(HF0());renderHerd()};v.append(c)}
  const box=el('div');v.append(box);
  const paint=()=>{const q=(HS.q||'').trim(),g=hfGet();gridInto(box,hfApply(H.an,g,q),null,1,hfOrd(g));
    if(HS.st==='موجود'&&HS.grp==='all'&&!q&&!hfCount({...g,st:'موجود'}))H.gr.filter(g=>+g.count>0).forEach(g=>{const r=el('div','row');r.append(el('div','ic','🏚'),el('div','main',g.name+'، '+g.count+' رأس (بدون أرقام)'));box.append(r)})};
  si.oninput=()=>{HS.q=si.value;paint()};paint();return v;
}

/* ---- more page ---- */
export const SICO={"مطابقة البيع والذبح":"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 11l3 3 8-8\"/><path d=\"M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9\"/></svg>","الألوان":"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.2-4-7.7-9-7.7z\"/><circle cx=\"7.5\" cy=\"11\" r=\"1.2\"/><circle cx=\"10\" cy=\"7\" r=\"1.2\"/><circle cx=\"14.5\" cy=\"7\" r=\"1.2\"/></svg>","المراح والشركاء": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"9\" cy=\"8\" r=\"3.2\"/><path d=\"M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5\"/><circle cx=\"17\" cy=\"9\" r=\"2.5\"/><path d=\"M16.5 14c2.4.2 4 1.8 4.5 4.5\"/></svg>", "الحظائر": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3.5 10.5 12 4l8.5 6.5V20h-17z\"/><path d=\"M9 20v-5.5h6V20\"/></svg>", "الأوزان": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 4v16M5 20h14M6 8h12\"/><path d=\"M6 8l-3 6a3 3 0 0 0 6 0zM18 8l-3 6a3 3 0 0 0 6 0z\"/></svg>", "التنبيهات": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z\"/><path d=\"M10 20a2 2 0 0 0 4 0\"/></svg>", "ملاحظات المربي": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3.5h9l3.5 3.5v13.5H6z\"/><path d=\"M9 11h6M9 15h6M9 7h3\"/></svg>", "استيراد الحلال من إكسل": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 4v11M7.5 10.5 12 15l4.5-4.5\"/><path d=\"M4.5 15v4.5h15V15\"/></svg>", "حساب العليقة": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 21V10\"/><path d=\"M12 10c0-3 2-5.5 5-6-.2 3.2-2.2 5.6-5 6zM12 14c0-3-2-5.5-5-6 .2 3.2 2.2 5.6 5 6z\"/></svg>", "مستودع الأعلاف": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3.5 9 12 4.5 20.5 9v11h-17z\"/><path d=\"M7.5 20v-7h9v7M7.5 16h9\"/></svg>", "صيدليتي": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"7\" width=\"16\" height=\"13\" rx=\"2.5\"/><path d=\"M9 7V4.5h6V7M12 10.5v6M9 13.5h6\"/></svg>", "أصول المراح": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14.5 6.5a4 4 0 0 1 5 5l-9 9-3-3 9-9z\"/><path d=\"M4 20l3-3\"/></svg>", "الإدارة المالية": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3.5\" y=\"6\" width=\"17\" height=\"12.5\" rx=\"2.5\"/><path d=\"M3.5 10h17M7.5 14.5h3\"/></svg>", "التقارير": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 20V10M10 20V5M15 20v-7M20 20V8\"/></svg>", "النسخ الاحتياطي": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 9z\"/><path d=\"M12 11.5v5M9.8 13.7 12 11.5l2.2 2.2\"/></svg>", "تسجيل الخروج": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 4.5H6.5v15H14\"/><path d=\"M10.5 12h10M17 8.5l3.5 3.5-3.5 3.5\"/></svg>"};
export function morePage(){
  const v=el('div');
  const items=[['🔔','إشعارات الجوال',()=>openPush()],['🎛','المظهر والخط',()=>openAppearance()],['👥','المراح والشركاء',()=>openFarmSettings()],['🎨','الألوان',()=>openPColors()],['🧾','مطابقة البيع والذبح',()=>openReconcile()],['📊','التقارير',()=>openCat2('rep')],['💰','الإدارة المالية',()=>openCat2('fsum')],['🌽','حساب العليقة',()=>openCat2('feed')],['📥','استيراد الحلال من إكسل',()=>openCat2('xlimp')],['💾','النسخ الاحتياطي',()=>{const f=el('div');f.append(head('النسخ الاحتياطي'));f.append(backupCard('backup'));showSheet(f)}],['🏪','مستودع الأعلاف',()=>openCat2('store')],['🧰','أصول المراح',()=>{HS.mk='asset';openCat2('more')}],['💊','صيدليتي',()=>{HS.mk='pharm';openCat2('more')}],['📝','ملاحظات المربي',()=>openNotes()],['⚖','الأوزان',()=>openCat('wts')],['🏚','الحظائر',()=>openGroups()],['⏰','التنبيهات',()=>openBell()],['🚪','تسجيل الخروج',async ()=>{if(await ask('تسجيل الخروج؟'))auth.signOut()}]];
  const IT={};items.forEach(x=>IT[x[1]]=x);
  const GR=[['المراح',[['المراح والشركاء','الاسم، أنواع الحلال، الشركاء وحصصهم'],['الألوان','لون كل شريك والصندوق وبطاقة الرصيد']]],
    ['الحلال',[['الحظائر','توزيع الحلال على الحظائر'],['الأوزان','سجل الأوزان والنمو'],['التنبيهات','الولادات والفطام والتطعيم القريبة'],['ملاحظات المربي','ملاحظاتك على المراح'],['استيراد الحلال من إكسل','نقل بياناتك من تطبيق آخر']]],
    ['الأعلاف والمستلزمات',[['حساب العليقة','خلطة العلف وتكلفتها'],['مستودع الأعلاف','الوارد والمصروف من العلف'],['صيدليتي','الأدوية واللقاحات'],['أصول المراح','المعدات والممتلكات']]],
    ['المالية والتقارير',[['الإدارة المالية','الملخص وتصدير إكسل وPDF'],['مطابقة البيع والذبح','البيع بمبلغ والذبح بدون مبلغ'],['التقارير','الولادات والنفوق والدافع'],['النسخ الاحتياطي','احفظ نسخة أو استرجعها']]],
    ['التطبيق',[['إشعارات الجوال','تنبيهات الولادات والتطعيمات والتطبيق مغلق'],['المظهر والخط','الوضع الغامق، حجم الخط، نوع التاريخ']]]];
  const go=fn=>()=>{window.__fullSheet=true;try{fn()}finally{setTimeout(()=>{window.__fullSheet=false},0)}};
  const row=(x,sub)=>{const b=el('button','srow');b.type='button';const tx=el('span','st');tx.append(el('b',null,x[1]));if(sub)tx.append(el('small',null,sub));const ic=el('i');if(SICO[x[1]])ic.innerHTML=SICO[x[1]];else ic.append(el('span',null,x[0]));const ch=el('em');ch.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6 8.5 12l6 6"/></svg>';b.append(ic,tx,ch);b.onclick=go(x[2]);return b};
  GR.forEach(([g,rs])=>{v.append(el('div','sgl',g));const c=el('div','sgrp');rs.forEach(([t,sub])=>{if(IT[t])c.append(row(IT[t],sub))});v.append(c)});
  v.append(el('div','dbgv','الإصدار '+APPV));
  {const lo=IT['تسجيل الخروج'];const c=el('div','sgrp out');const b=row(lo);b.onclick=lo[2];c.append(b);v.append(c)}
  return v;
}
export const EXTRA={ss:['البحث الذكي',()=>smartPage()],xlimp:['استيراد من إكسل',()=>xlImportView()],fsum:['الإدارة المالية',()=>{const v=summary();v.append(backupCard('export'));return v}],rep:['التقارير',()=>reportView()],store:['مستودع الأعلاف',()=>storeView()],feed:['حساب العليقة',()=>feedView()],more:['المستلزمات',()=>moreView()]};
export function openCat2(k){goCat('x:'+k)}
// التنبيهات: أقسام حسب الأهمية، والمتشابه (3 وفوق) يتجمع في صف واحد ينفتح
export function openBell(){
  const f=mkSheet('التنبيهات',''),al=herdAlerts(),NM={b:'ولادة متوقعة',w:'فطام',m:'تأكيد حمل'};if(!al.length)f.append(el('div','empty','لا توجد تنبيهات'));
  const mk=a=>{const r=alertRow(a),o=r.onclick;r.onclick=()=>nextSheet(o);return r};
  AS.forEach(t=>{const L=al.filter(a=>alertSec(a)===t);if(!L.length)return;
    const h=el('div','alh'+(t===AS[0]?' bad':''));h.append(el('b',null,t),el('span',null,String(L.length)));const c=el('div','alc'),done={};
    L.forEach(a=>{const G=NM[a.k]?L.filter(x=>x.k===a.k):[a];if(G.length<3){c.append(mk(a));return}if(done[a.k])return;done[a.k]=1;
      const r=alertRow({...a,t:NM[a.k]+'، '+nHd(G.length),s:a.k==='m'?'أقدمها مقرّعة منذ '+nDay(-a.d):a.d<0?'أقدمها متأخر '+nDay(-a.d):a.d===0?'كلها اليوم':'أقربها بعد '+nDay(a.d)}),box=el('div','alg');box.hidden=true;
      r.classList.add('grpd');r.setAttribute('aria-expanded','false');r.onclick=()=>{box.hidden=!box.hidden;r.setAttribute('aria-expanded',String(!box.hidden))};G.forEach(x=>box.append(mk(x)));c.append(r,box)});
    f.append(h,c)});
  showSheet(f)}
/* المظهر والخط والتاريخ: صفحة لحالها بدل ما تاخذ أول الإعدادات */
export function openAppearance(){
  const f=mkSheet('المظهر والخط',''),card=(t,...n)=>{const c=el('div','fgrp');c.append(el('label',null,t),...n);f.append(c)};f.dataset.grouped='1';
  card('المظهر',segRow([['light','فاتح'],['dark','غامق']],curMode(),m=>{store('mode',m);applyMode(m)}));
  card('حجم الخط (لهذا الجهاز فقط)',fsSlider());
  card('التاريخ',segRow([['0','ميلادي'],['1','هجري']],store('hijri')==='1'?'1':'0',k=>{store('hijri',k);renderHerd();render()}));
  showSheet(f)}

let wait=false; // أول ما توصل البيانات ندخّل الصفحة بحركة
export function renderHerd(){
  if(document.body.dataset.sec!=='herd')return;
  $('#hToday').textContent=dfull(today());updNav();
  {const t=$('#hTtl');const xs=typeof HS.cat==='string'&&HS.cat.startsWith('x:');let nm=null;try{if(xs){const e=EXTRA[HS.cat.slice(2)];nm=e&&e[0]}else if(HS.cat&&CATM[HS.cat])nm=CATM[HS.cat][2]}catch(e){}
   if(t)t.textContent=nm||(HS.page==='more'?'الإعدادات':HS.page==='home'?'الرئيسية':'الحلال');document.body.classList.toggle('subpg',!!nm)}document.body.classList.toggle('nofab',HS.page==='more'||(typeof HS.cat==='string'&&HS.cat.startsWith('x:')));
  const bl=$('#hBell');if(bl){const n=herdAlerts().length;bl.dataset.n=n>99?'99+':String(n||'')}
  const v=$('#hView');v.replaceChildren();
  if(!Object.values(H.loaded).every(Boolean)){v.append(el('div','empty','جارٍ التحميل…'));wait=true;return}
  if(wait){wait=false;queueMicrotask(()=>enter(v))}
  if(HS.cat&&HS.cat.startsWith('x:')){const e=EXTRA[HS.cat.slice(2)];v.append(pageHead(e[0]),e[1]());return}
  if(HS.cat){v.append(catPage(HS.cat));return}
  v.append(HS.page==='flock'?flockPage():HS.page==='more'?morePage():homePage());
}

/* ---- animal page ---- */
export function shrink(file,max=720,q=.62){return new Promise((res,rej)=>{const r=new FileReader();r.onerror=rej;r.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',q))};im.src=r.result};r.readAsDataURL(file)})}
/* ================= التاريخ الهجري (عرض فقط) ================= */
export const HJ=()=>store('hijri')==='1';
const HF=new Map(); // إنشاء المنسّق ثقيل، فنحتفظ به
export function hjf(i,o){const[y,m,d]=i.split('-').map(Number);try{const k=JSON.stringify(o);let f=HF.get(k);if(!f)HF.set(k,f=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',o));return f.format(new Date(y,m-1,d))}catch(e){return i}}
export function dstr(i){if(!i)return 'بدون تاريخ';
  if(HJ()){const yr=hjf(i,{year:'numeric'}),cy=hjf(today(),{year:'numeric'});return hjf(i,{day:'numeric',month:'long'})+(yr!==cy?' '+yr:'')}
  const[y,m,d]=i.split('-').map(Number);return d+' '+MON[m-1]+(y!==new Date().getFullYear()?' '+y:'')}
export function dfull(i){if(!i)return 'بدون تاريخ';
  if(HJ())return hjf(i,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const[y,m,d]=i.split('-').map(Number);return DAYS[new Date(y,m-1,d).getDay()]+' '+d+' '+MON[m-1]+' '+y}
// تحت كل خانة تاريخ نعرض مقابله بالهجري
export function hjHints(root){if(!HJ())return;(root||document).querySelectorAll('input[type=date]').forEach(i=>{if(i.dataset.hj)return;i.dataset.hj='1';const h=el('div','hjh');const up=()=>{h.textContent=i.value?'يوافق '+hjf(i.value,{day:'numeric',month:'long',year:'numeric'}):''};i.addEventListener('change',up);i.addEventListener('input',up);i.after(h);up()})}
__fx.push(()=>{showSheetHooks.push(()=>hjHints(sheet));});

/* ================= الأعمار حسب النوع ================= */
export function ageClass(m,sp){if(m===null||m===undefined)return '—';
  if(sp==='إبل'){const y=Math.floor(m/12);return ['حوار','مفرود','لقي','حق','جذع','ثني','رباع','سديس'][y]||'فاطر'}
  return m<6?'بهم':m<12?'جذع':m<24?'ثني':m<36?'رباع':m<48?'سديس':'تام'}

export function init_herd_ui() { __fx.forEach(f => f()); }
