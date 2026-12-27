import { enter } from './live.js';
import { $, BOXN, CICON, COL, IC, S, WDN, db, el, fmt, pl, pn, solo, store, toast, why, ask, notice } from './partners.js';
import { openAnimalPage } from './herd-features.js';
import { dfull, dstr, leaveCat, setSec } from './herd-ui.js';
import { openForm } from './forms.js';
import { aById, commit } from './herd-core.js';
import { fsSlider } from './herd-extra.js';
import { listBack, openList } from './lists.js';
import { iconize, svgOf } from './icons.js';
import { IN, OUT, anim, calm, slideIn, slideOut } from './motion.js';

const __fx = [];
/* ---- sheets ---- */
export const ov=$('#ov'),sheet=$('#sheet');
export function fitSheet(){const v=window.visualViewport;if(!v)return;const z=parseFloat(document.documentElement.style.zoom)||1,vh=v.height/z;ov.style.top=(v.offsetTop/z)+'px';ov.style.height=vh+'px';ov.style.bottom='auto';const it=($('#sbar')&&$('#sbar').offsetHeight)||0;const mh=Math.round(Math.min(vh*.94,vh-it-10));sheet.style.maxHeight=mh+'px';sheet.style.height=sheet.dataset.fixed?Math.min(620,mh)+'px':'';if(sheet.dataset.full){sheet.style.maxHeight=vh+'px';sheet.style.height=vh+'px'}}
// بعد طلوع الكيبورد: إذا الخانة اللي نكتب فيها تغطّت، نحرّك الصفحة لين تبان
export function showField(){const a=document.activeElement;if(!a||!sheet.contains(a)||!/INPUT|TEXTAREA/.test(a.tagName))return;const r=a.getBoundingClientRect(),b=sheet.getBoundingClientRect();if(r.top<b.top+8||r.bottom>b.bottom-8)a.scrollIntoView({block:'center'})}
/* كل صفحة تنفتح تاخذ خطوة في سجل المتصفح، عشان زر الرجوع أو السحب من الطرف يسكّرها بدل ما يطلع من التطبيق */
export const PG=()=>matchMedia('(max-width:699px)').matches;
export let pendBack=null,ignorePop=false;export const hasSt=()=>!!(history.state&&history.state.hs);
export const showSheetHooks=[];
export function showSheet(n,fixed){const was=ov.classList.contains('on');if(pendBack){clearTimeout(pendBack);pendBack=null}else if(!was&&!hasSt()){try{history.pushState({hs:1},'')}catch(_){}}
  if(fixed)sheet.dataset.fixed='1';else delete sheet.dataset.fixed;if(n&&n.classList&&(n.classList.contains('apg')||(window.__fullSheet||PG())&&!n.classList.contains('bsh')))sheet.dataset.full='1';else delete sheet.dataset.full;sheet.replaceChildren(n);sheet.querySelectorAll('input:not([autocomplete])').forEach(i=>{i.autocomplete='off'});sheet.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(i=>{if(!i.labels.length&&!i.getAttribute('aria-label'))i.setAttribute('aria-label',i.placeholder)});if(sheet.dataset.full&&!n.classList.contains('apg')){const x=sheet.querySelector('.shh .x');if(x){x.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';x.setAttribute('aria-label','رجوع');x.parentNode.prepend(x)}}iconize(n);try{groupSheet(n)}catch(e){}sheet.style.transform='';ov.classList.add('on');document.documentElement.classList.add('lock');fitSheet();sheet.scrollTop=0;if(n.classList.contains('apg'))window.__retAnimal=window.__retTab=null;enterSheet(was);showSheetHooks.forEach(h=>h())}

// bsh: نافذة من تحت فوق الصفحة حتى في الجوال (مثل التصفية)، ما تصير صفحة كاملة
// تجميع حقول النماذج في بطاقات (مثل الصفحات الأنيقة): كل عنوان + حقوله في بطاقة
export function groupSheet(n){if(!n||!n.children||n.dataset.grouped)return;const kids=[...n.children];if(n.querySelectorAll('label').length<2||n.classList.contains('apg')||n.querySelector('.atabs'))return;n.dataset.grouped='1';
  let g=null;kids.forEach(k=>{const stop=k.classList.contains('shh')||k.classList.contains('save')||k.classList.contains('err')||k.tagName==='BUTTON'&&k.classList.contains('save');
    if(k.tagName==='LABEL'){g=el('div','fgrp');k.before(g);g.append(k);return}
    if(k.tagName==='DIV'&&!k.classList.contains('fgrp')&&!k.classList.contains('seg')&&k.querySelector(':scope > label, :scope > div > label')){if(g&&g.children.length===1&&g.firstChild.tagName==='LABEL'){g.append(k);g=null;return}if(k.classList.contains('row2')){g=el('div','fgrp');k.before(g);g.append(k);return}k.classList.add('fgrp');g=null;return}
    if(stop){g=null;return}
    if(g)g.append(k)});rowize(n)}
/* الحقول القصيرة صف واحد: الاسم يمين والقيمة يسار. واللي ورا بعض يصيرون بطاقة وحدة */
const primary=(k,seg)=>{if(!k)return false;const one=k.matches('button.pkf')||k.tagName==='DIV'&&k.firstElementChild&&k.firstElementChild.matches('button.pkf')&&k.children.length===1;
  return one||k.matches('input:not(.big-in):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file])')||!!seg&&k.classList.contains('seg')};
const asRow=(w,seg)=>{const l=w.firstElementChild,c=l&&l.nextElementSibling;if(!l||l.tagName!=='LABEL'||!primary(c,seg)||[...w.children].slice(2).some(x=>x.matches('label,.row2,.seg,textarea')))return false;w.classList.add('fr');c.classList.add('fv');if(c.matches('input[type=text]:not([placeholder])'))c.placeholder='اكتب هنا';return true};
export function rowize(n){n.querySelectorAll('.fgrp').forEach(w=>{
    w.querySelectorAll('.whf').forEach(x=>asRow(x));w.querySelectorAll('.row2').forEach(r=>{const k=[...r.children];if(k.length&&k.every(x=>asRow(x,true)))r.classList.add('frs')});
    if(w.classList.contains('fr')||asRow(w))return;
    // بطاقة فيها أكثر من حقل: كل عنوان مع حقله صف
    [...w.querySelectorAll(':scope > label, :scope > div:not(.seg) > label')].forEach(l=>{if(l.closest('.fr'))return;const c=l.nextElementSibling;if(!primary(c))return;const r=el('div','fr'),h=c.nextElementSibling;l.before(r);r.append(l,c);asRow(r);if(h&&h.classList.contains('hint'))r.append(h)})});
  let run=[];const flush=()=>{if(run.length>1){const c=el('div','fcard');run[0].before(c);c.append(...run)}run=[]};
  [...n.children].forEach(k=>{const rows=k.classList.contains('fgrp')&&(k.classList.contains('fr')||[...k.children].every(x=>x.matches('.frs,.fr')));if(rows){k.classList.add('frg');run.push(k)}else flush()});flush()}
// سحب النافذة لتحت عشان تتسكر
__fx.push(()=>{(function(){let y0=0,dy=0,on=false,st=0;
  sheet.addEventListener('touchstart',e=>{if(sheet.dataset.full)return;const t=e.touches[0],r=sheet.getBoundingClientRect();const z=parseFloat(document.documentElement.style.zoom)||1;const inHead=(t.clientY/ (1))-r.top*1<80*z;on=inHead||sheet.scrollTop<=0;y0=t.clientY;dy=0;st=sheet.scrollTop;if(!inHead&&st>0)on=false},{passive:true});
  sheet.addEventListener('touchmove',e=>{if(!on)return;const d=e.touches[0].clientY-y0;if(d<=0||sheet.scrollTop>0){if(dy){dy=0;sheet.style.transition='';sheet.style.transform=''}return}dy=d;if(e.cancelable)e.preventDefault();sheet.style.transition='none';sheet.style.transform='translateY('+d+'px)'},{passive:false});
  sheet.addEventListener('touchend',()=>{if(!on)return;on=false;if(dy>110){sheet.style.transition='transform .2s ease';sheet.style.transform='translateY(110%)';setTimeout(()=>{closeSheet();sheet.style.transition='';sheet.style.transform=''},180)}else{sheet.style.transition='transform .2s ease';sheet.style.transform='';setTimeout(()=>sheet.style.transition='',220)}dy=0},{passive:true});
})();});
/* النافذة المسكّرة تطلع من الشاشة بحركة: ننقل محتواها لنسخة (ghost) والنافذة الأصلية تفضى للي بعدها */
let ghost=null,hold='',still=false;
const dropGhost=()=>{if(ghost){ghost.remove();ghost=null}};
function takeGhost(){dropGhost();if(!ov.classList.contains('on')||!sheet.firstChild)return;const y=sheet.scrollTop,g=el('div','ov on gov'),s=el('div','sheet gsheet');g.inert=true;g.setAttribute('aria-hidden','true');
  g.style.cssText=ov.style.cssText;s.style.cssText=sheet.style.cssText;s.dataset.y=y;['full','fixed'].forEach(k=>{if(sheet.dataset[k])s.dataset[k]=sheet.dataset[k]});s.append(...sheet.childNodes);g.append(s);ov.after(g);s.scrollTop=y;ghost=g}
function exitGhost(){const g=ghost;if(!g||g.dataset.go)return;g.dataset.go='1';const s=g.firstChild;g.classList.add('go');
  if(s.style.transform)s.style.visibility='hidden';else slideOut(s,s.dataset.full?'translateX(-100%)':'translateY(100%)');
  anim(g,[{},{backgroundColor:'rgba(0,0,0,0)'}],OUT,{fill:'forwards'});setTimeout(()=>{g.remove();if(ghost===g)ghost=null},OUT)}
// دخول النافذة: لوحدها، أو بدال اللي قبلها، أو تبان تحتها إذا كنا راجعين
function enterSheet(was){const g=ghost,full=!!sheet.dataset.full;if(was)return;
  if(g&&(g.dataset.go||hold==='back')){exitGhost();return}
  if(g&&hold==='same'){const y=+g.firstChild.dataset.y||0;dropGhost();sheet.scrollTop=y;return}
  if(g){g.classList.add('un');if(!calm())anim(g.firstChild,[{transform:'none'},{transform:g.firstChild.dataset.full?'translateX(25%)':'none'}],IN,{fill:'forwards'});setTimeout(()=>{g.remove();if(ghost===g)ghost=null},IN)}
  anim(ov,[{backgroundColor:'rgba(0,0,0,0)'},{}],IN);slideIn(sheet,full?'translateX(-100%)':'translateY(100%)');enter(sheet,70)}
/* نافذة بدال نافذة: القديمة تبقى تحت لين تغطيها الجديدة. how: next (قدّام)، back (راجعين)، same (تحديث نفس الصفحة) */
export function nextSheet(fn,how='next'){hold=how;try{closeSheet()}finally{setTimeout(()=>{hold=how;try{fn()}finally{hold='';if(!ov.classList.contains('on'))exitGhost()}},0)}}
export function closeSheet(){if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();if(still)dropGhost();else takeGhost();const h=hold;hold='';
  ov.classList.remove('on');if(hasSt()&&!pendBack)pendBack=setTimeout(()=>{pendBack=null;if(!ov.classList.contains('on')&&hasSt()){ignorePop=true;history.back()}},h?60:0);document.documentElement.classList.remove('lock');ov.style.top=ov.style.height=ov.style.bottom='';sheet.style.maxHeight='';sheet.style.height='';delete sheet.dataset.fixed;delete sheet.dataset.full;sheet.replaceChildren();
  if(h)return;
  // إذا كنا في خيار من صفحة رأس، نرجع لصفحته
  if(window.__retAnimal){const r=window.__retAnimal;setTimeout(()=>{if(window.__retAnimal!==r)return;const rt=window.__retTab;window.__retAnimal=null;window.__retTab=null;if(!ov.classList.contains('on')&&typeof openAnimalPage==='function'){hold='back';try{openAnimalPage(r,rt||undefined)}finally{hold=''}}exitGhost()},40)}
  else exitGhost()}
// صفحات الأقسام لها خطوة في سجل المتصفح برضو، فالرجوع يرجّع للي قبلها بدل ما يطلع من التطبيق
const catSt=()=>!!(history.state&&history.state.hc);
export function pushCat(){if(catSt())return;try{hasSt()?history.replaceState({hc:1},''):history.pushState({hc:1},'')}catch(_){}}
export function popCat(){if(catSt()){ignorePop=true;history.back()}}
// إذا المتصفح نفسه حرّك الرجوع (السحب من الطرف) ما نعيد الحركة
__fx.push(()=>{addEventListener('popstate',e=>{/* رجوع سويناه إحنا (إغلاق نافذة): ما يقفل سؤال التأكيد اللي انفتح بعدها */if(ignorePop){ignorePop=false;e.stopImmediatePropagation();return}if(listBack())return;still=!!e.hasUAVisualTransition;try{if(ov.classList.contains('on')){if(pendBack){clearTimeout(pendBack);pendBack=null}closeSheet2()}else leaveCat(true,still)}finally{still=false}});});
export function closeSheet2(){const h=pendBack;pendBack=1;try{closeSheet()}finally{if(pendBack===1)pendBack=null}}
__fx.push(()=>{if(window.visualViewport){visualViewport.addEventListener('resize',()=>{if(ov.classList.contains('on')){fitSheet();showField()}});visualViewport.addEventListener('scroll',()=>{if(ov.classList.contains('on'))fitSheet()})}});
export const isField=t=>t&&t.closest&&t.closest('input,textarea,select');
__fx.push(()=>{sheet.addEventListener('pointerdown',e=>{const a=document.activeElement;if(a&&/INPUT|TEXTAREA/.test(a.tagName)&&!isField(e.target))a.blur()});});
// السحب بالإصبع يقفل الكيبورد. أما تحريك المتصفح للصفحة وقت طلوع الكيبورد فما يقفله (كان يطلع ويختفي على طول)
__fx.push(()=>{let y0=0,drag=false;const O={passive:true};
  sheet.addEventListener('touchstart',e=>{y0=e.touches[0].clientY;drag=false},O);
  sheet.addEventListener('touchmove',e=>{if(Math.abs(e.touches[0].clientY-y0)>10)drag=true},O);
  ['touchend','touchcancel'].forEach(t=>sheet.addEventListener(t,()=>{drag=false},O));
  sheet.addEventListener('scroll',()=>{if(!drag)return;const a=document.activeElement;if(a&&/INPUT|TEXTAREA/.test(a.tagName)&&a.type!=='date')a.blur()},O);});
__fx.push(()=>{sheet.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();e.target.blur()}});});
__fx.push(()=>{ov.onclick=e=>{if(e.target===ov)closeSheet()};});
__fx.push(()=>{document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});});
export function head(t){const h=el('div','shh');h.append(el('h3',null,t));const x=el('button','x');x.type='button';x.setAttribute('aria-label','إغلاق');x.innerHTML=IC.x;x.onclick=closeSheet;h.append(x);return h}

export function openDetail(e,type){
  const f=el('div');f.append(head('تفاصيل العملية'));
  const hd=el('div','dhead');
  hd.append(el('div','dic',type==='inc'?'💰':type==='wd'?'💸':(CICON[e.category]||'🧾')),el('div','dam',(type==='inc'?'+':'−')+fmt(+e.amount||0)),el('div','dty',type==='inc'?'بيع':type==='wd'?(solo()?WDN:'سحب من الصندوق'):'شراء'));f.append(hd);
  const L=el('div','dl'),add=(k,v)=>{if(!v)return;const r=el('div','dr');r.append(el('span','dk',k),el('span','dv',v));L.append(r)};
  add('التفاصيل',e.desc||'—');add('التاريخ',dfull(e.date));if(type==='exp'&&solo())add('مصدر الدفع',pl(e.payer));else if(type!=='inc'&&!(type==='wd'&&solo()))add(type==='wd'?'الساحب':'الدافع',pn(e.payer));else add('تدخل إلى',BOXN);if(type==='exp')add('التصنيف',e.category);
  const mates=e.grp?S[type].filter(x=>x.grp===e.grp&&x.id!==e.id):[];
  if(mates.length)add('دفعة مشتركة',mates.map(x=>pn(x.payer)+' '+fmt(+x.amount||0)).join('، '));
  f.append(L);
  const b=el('button','save alt','إغلاق');b.type='button';b.onclick=closeSheet;f.append(b);showSheet(f);
}
export async function openActions(e,type){
  const mates=e.grp?S[type].filter(x=>x.grp===e.grp&&x.id!==e.id):[];
  const v=await openList({title:e.desc||'العملية',menu:true,info:[['المبلغ',fmt(+e.amount||0)+' ريال'],['التاريخ',dstr(e.date)]],items:[{id:'ed',label:'تعديل',icon:svgOf('edit')},{id:'del',label:'حذف',icon:svgOf('trash'),cls:'bad'}]});
  if(v==='ed')return openForm(type,e);if(v!=='del')return;
  if(!db){notice('غير متاح في هذا العرض.');return}
  const ops=[[COL[type],e.id,null],...mates.map(x=>[COL[type],x.id,null])];
  const sold=e.src==='herd'&&type==='inc'&&Array.isArray(e.animals)?e.animals.map(aById).filter(x=>x&&x.saleId===e.id):[];
  if(!await ask(sold.length?'حذف البيع؟ هذا البيع مسجل من قسم الحلال، وبحذفه تعود '+sold.length+' رأس إلى حالة "موجود".'
    :e.src==='herd'?'حذف العملية من المالية فقط؟ هذه العملية مرتبطة بقسم الحلال، وحذفها من هنا لا يعدّل سجلات الحلال. الأفضل تعديلها من هناك.'
    :'حذف العملية؟'+(mates.length?' سيُحذف معها نصيب '+mates.map(x=>pn(x.payer)).join(' و')+'.':'')))return;
  if(sold.length){const FD=firebase.firestore.FieldValue.delete();sold.forEach(x=>ops.push(['animals',x.id,{status:'موجود',saleId:FD,salePrice:FD,soldAt:FD},true]))}
  try{await commit(ops);toast('تم الحذف')}catch(x){notice(why(x&&x.code))}
}
/* ---- المظهر وحجم الخط ---- */
export const FS={n:1,l:1.15,xl:1.3};
export function sysDark(){try{return matchMedia('(prefers-color-scheme: dark)').matches}catch(e){return false}}
export function curMode(){let m=store('mode');if(m!=='light'&&m!=='dark'){const sk=store('skin');m=(sk==='night'||sk==='gold')?'dark':(sk?'light':(sysDark()?'dark':'light'));if(sk){store('mode',m);try{localStorage.removeItem('skin')}catch(e){}}}return m}
export function applyMode(m){const r=document.documentElement;r.removeAttribute('data-skin');r.setAttribute('data-theme',m);r.style.colorScheme=m;document.querySelectorAll('meta[name="theme-color"]').forEach(x=>x.content=m==='dark'?'#171715':'#F7F3EB')}
export function segRow(opts,cur,on){const g=el('div','seg');opts.forEach(([k,t])=>{const b=el('button',null,t);b.type='button';b.setAttribute('aria-pressed',k===cur);b.onclick=()=>{on(k);g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))};g.append(b)});return g}
__fx.push(()=>{applyMode(curMode());});
__fx.push(()=>{$('#theme').onclick=()=>setSec('more');});

export function init_sheets() { __fx.forEach(f => f()); }
