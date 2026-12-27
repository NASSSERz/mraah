import { MON, el } from './partners.js';
import { H, addDays, dayDiff, nDay, targetLabel, today } from './herd-core.js';
import { HJ, dstr, hjf } from './herd-ui.js';
import { doneHealth, openHealth } from './herd-ops.js';
import { VPROG, vWins } from './vprog.js';
import { svgOf } from './icons.js';
import { ring, ringPlay } from './flair.js';

/* ================= تقويم التطعيمات: شهر كامل، المسجل والموعد القادم. عرض بس، ما يحفظ شي ================= */
let CM='',CS='',RK=''; // يوم داخل الشهر المعروض، واليوم المختار
const DN=['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
const wd=i=>{const[y,m,d]=i.split('-').map(Number);return new Date(y,m-1,d).getDay()};
const dnum=i=>HJ()?+hjf(i,{day:'numeric'}).replace(/\D/g,''):+i.slice(8);
// أول وآخر يوم في الشهر، ميلادي أو هجري حسب إعداد التاريخ
export function calRange(i){const a=addDays(i,1-dnum(i));let b=addDays(a,27);while(dnum(addDays(b,1))>dnum(b))b=addDays(b,1);return {a,b}}
export function calDays(a,b){const o={},t=today(),put=(d,s,h)=>{if(d>=a&&d<=b)(o[d]=o[d]||[]).push({s,h})};
  H.he.forEach(h=>{if(h.kind!=='تطعيم')return;if(h.date)put(h.date,'done',h);if(h.next&&!h.nextDone)put(h.next,h.next<t?'late':'due',h)});return o}
const title=i=>HJ()?hjf(i,{month:'long',year:'numeric'}):MON[+i.slice(5,7)-1]+' '+i.slice(0,4);
const ar=p=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg>';
const btn=(cls,lb,fn)=>{const b=el('button',cls);b.type='button';b.setAttribute('aria-label',lb);b.onclick=fn;return b};
export function vaccCalendar(sheep){
  const c=el('section','card2 vcal');if(!CM){CM=CS=today()}
  const go=i=>{CM=i;const r=calRange(i),t=today();CS=t>=r.a&&t<=r.b?t:'';paint()};
  const paint=()=>{c.replaceChildren();const {a,b}=calRange(CM),t=today(),ev=calDays(a,b);
    c.classList.add('wall');const left=Object.entries(ev).reduce((n,[,L])=>n+L.filter(e=>e.s!=='done').length,0),late=Object.values(ev).reduce((n,L)=>n+L.filter(e=>e.s==='late').length,0);
    const sm=el('div','vsum'),num=el('strong',null,String(left)),done=Object.values(ev).reduce((n,L)=>n+L.filter(e=>e.s==='done').length,0),all=done+left;
    // حلقة تقدّم الشهر: المسجل من مجموع مواعيد الشهر، والرقم في وسطها هو المتبقي
    if(all){const rg=ring([['var(--acc)',done]],112,9,num,all);rg.classList.add('vrg');sm.append(rg,el('small',null,(left?'مواعيد التطعيم المتبقية هذا الشهر'+(late?'، منها '+late+' متأخرة':''):'لا توجد مواعيد متبقية هذا الشهر')+'، والمُنجَز '+done+' من '+all));if(RK&&RK!==a)ringPlay(rg,150);RK=a}
    else sm.append(num,el('small',null,'لا توجد مواعيد متبقية هذا الشهر'));c.append(sm);
    const rg=el('div','vring');for(let i=0;i<12;i++)rg.append(el('i'));c.append(rg);
    const hd=el('div','vch'),pv=btn('vcn','الشهر السابق',()=>go(addDays(a,-1))),nx=btn('vcn','الشهر التالي',()=>go(addDays(b,1)));pv.innerHTML=ar('m9 6 6 6-6 6');nx.innerHTML=ar('m15 6-6 6 6 6');
    const tt=el('h2',null,title(a));tt.setAttribute('aria-live','polite');hd.append(pv,tt,nx);
    if(t<a||t>b){const n=btn('vct','العودة إلى الشهر الحالي',()=>go(t));n.textContent='اليوم';hd.append(n)}c.append(hd);
    const g=el('div','vcg');DN.forEach(n=>g.append(el('small',null,n)));for(let i=wd(a);i>0;i--)g.append(el('span'));
    for(let d=a;d<=b;d=addDays(d,1)){const l=ev[d]||[],k=d,x=btn('vcd'+(d===t?' tod':''),dstr(d)+(l.length?'، '+l.map(e=>(e.h.name||'تطعيم')+' '+(e.s==='done'?'مسجل':e.s==='late'?'متأخر':'موعد')).join('، '):''),()=>{CS=k;paint();const y=c.querySelector('.vcd[data-d="'+k+'"]');y&&y.focus({preventScroll:true})});
      x.dataset.d=d;x.setAttribute('aria-pressed',String(d===CS));
      if(l.length){const st=['late','due','done'].find(s=>l.some(e=>e.s===s)),ic=el('span','vic '+st),bd=el('em',null,String(dnum(d)));ic.innerHTML=svgOf('syringe',20);ic.append(bd);if(l.length>1)ic.append(el('sup',null,String(l.length)));x.classList.add('has');x.append(ic)}
      else x.append(el('b',null,String(dnum(d))));g.append(x)}
    c.append(g);
    const lg=el('div','vcl');[['done','مسجل'],['due','موعد قادم'],['late','متأخر']].forEach(([s,n])=>{const x=el('span');x.append(el('u',s),document.createTextNode(n));lg.append(x)});c.append(lg);
    if(sheep){const m=VPROG.filter(v=>vWins(v,a).some(w=>w.a<=b&&w.b>=a)).map(v=>v.n);if(m.length){const s=el('p','vcs');s.append(el('b',null,'لقاحات هذا الشهر: '),document.createTextNode(m.join('، ')));c.append(s)}}
    if(!CS)return;const l=ev[CS]||[],o=el('div','vce');o.append(el('b','vcy',CS===t?'اليوم، '+dstr(CS):dstr(CS)));
    l.forEach(({s,h})=>{const r=btn('vrow','',()=>s==='done'?openHealth(null,h):doneHealth(h));r.removeAttribute('aria-label');const x=el('span','vtx'),n=dayDiff(t,h.next||t);
      x.append(el('b',null,h.name||'تطعيم'),el('small',null,targetLabel(h)+(s==='done'?'':'، اضغط لتسجيله')));r.append(x,el('span','vst '+s,s==='done'?'مسجل ✓':s==='late'?'متأخر '+nDay(-n):n?'بعد '+nDay(n):'اليوم'));o.append(r)});
    if(!l.length)o.append(el('p','vcz','لا يوجد تطعيم في هذا اليوم'));
    if(CS<t){const ad=btn('medadd','',()=>{window._pf={k:'health',kind:'تطعيم',name:'',t:'all',ids:[],gid:'',cost:'',payer:'',date:CS,next:''};openHealth()});ad.removeAttribute('aria-label');ad.textContent='+ تسجيل تطعيم في هذا التاريخ';o.append(ad)}
    c.append(o)};
  paint();return c}
