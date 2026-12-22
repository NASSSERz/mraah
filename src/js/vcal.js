import { MON, el } from './partners.js';
import { H, addDays, dayDiff, nDay, targetLabel, today } from './herd-core.js';
import { HJ, dstr, hjf } from './herd-ui.js';
import { doneHealth, openHealth } from './herd-ops.js';
import { VPROG, vWins } from './vprog.js';

/* ================= تقويم التطعيمات: شهر كامل، المسجل والموعد القادم. عرض بس، ما يحفظ شي ================= */
let CM='',CS=''; // يوم داخل الشهر المعروض، واليوم المختار
const DN=['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
export const wd=i=>{const[y,m,d]=i.split('-').map(Number);return new Date(y,m-1,d).getDay()};
export const dnum=i=>HJ()?+hjf(i,{day:'numeric'}).replace(/\D/g,''):+i.slice(8);
// أول وآخر يوم في الشهر، ميلادي أو هجري حسب إعداد التاريخ
export function calRange(i){const a=addDays(i,1-dnum(i));let b=addDays(a,27);while(dnum(addDays(b,1))>dnum(b))b=addDays(b,1);return {a,b}}
export function calDays(a,b){const o={},t=today(),put=(d,s,h)=>{if(d>=a&&d<=b)(o[d]=o[d]||[]).push({s,h})};
  H.he.forEach(h=>{if(h.kind!=='تطعيم')return;if(h.date)put(h.date,'done',h);if(h.next&&!h.nextDone)put(h.next,h.next<t?'late':'due',h)});return o}
export const MNS=()=>MON;
export const calTitle=(i,y)=>HJ()?hjf(i,y?{year:'numeric'}:{month:'long',year:'numeric'}):(y?'':MON[+i.slice(5,7)-1]+' ')+i.slice(0,4);
export const calAr=p=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg>';
export const calBtn=(cls,lb,fn)=>{const b=el('button',cls);b.type='button';b.setAttribute('aria-label',lb);b.onclick=fn;return b};
// شريط الشهر: سهم، العنوان، سهم. pick يخلي العنوان زر يفتح الشهور
export function calHead(tx,prev,next,pick,unit='الشهر'){const hd=el('div','vch'),pv=calBtn('vcn',unit+' '+(unit==='السنة'?'السابقة':'السابق'),prev),nx=calBtn('vcn',unit+' '+(unit==='السنة'?'التالية':'التالي'),next);pv.innerHTML=calAr('m9 6 6 6-6 6');nx.innerHTML=calAr('m15 6-6 6 6 6');
  const tt=pick?calBtn('vcp',tx+'، تغيير الشهر والسنة',pick):el('h2',null,tx);if(pick){tt.innerHTML=calAr('m6 9 6 6 6-6');tt.prepend(tx)}else tt.setAttribute('aria-live','polite');hd.append(pv,tt,nx);return hd}
export function vaccCalendar(sheep){
  const c=el('section','card2 vcal');if(!CM){CM=CS=today()}
  const btn=calBtn;
  const go=i=>{CM=i;const r=calRange(i),t=today();CS=t>=r.a&&t<=r.b?t:'';paint()};
  const paint=()=>{c.replaceChildren();const {a,b}=calRange(CM),t=today(),ev=calDays(a,b);
    const hd=calHead(calTitle(a),()=>go(addDays(a,-1)),()=>go(addDays(b,1)));
    if(t<a||t>b){const n=btn('vct','رجوع لهذا الشهر',()=>go(t));n.textContent='اليوم';hd.append(n)}c.append(hd);
    const g=el('div','vcg');DN.forEach(n=>g.append(el('small',null,n)));for(let i=wd(a);i>0;i--)g.append(el('span'));
    for(let d=a;d<=b;d=addDays(d,1)){const l=ev[d]||[],k=d,x=btn('vcd'+(d===t?' tod':''),dstr(d)+(l.length?'، '+l.map(e=>(e.h.name||'تطعيم')+' '+(e.s==='done'?'مسجل':e.s==='late'?'متأخر':'موعد')).join('، '):''),()=>{CS=k;paint();const y=c.querySelector('.vcd[data-d="'+k+'"]');y&&y.focus({preventScroll:true})});
      x.dataset.d=d;x.setAttribute('aria-pressed',String(d===CS));x.append(el('b',null,String(dnum(d))));const p=el('i');['late','due','done'].forEach(s=>{if(l.some(e=>e.s===s))p.append(el('u',s))});x.append(p);g.append(x)}
    c.append(g);
    const lg=el('div','vcl');[['done','مسجل'],['due','موعد قادم'],['late','متأخر']].forEach(([s,n])=>{const x=el('span');x.append(el('u',s),document.createTextNode(n));lg.append(x)});c.append(lg);
    if(sheep){const m=VPROG.filter(v=>vWins(v,a).some(w=>w.a<=b&&w.b>=a)).map(v=>v.n);if(m.length){const s=el('p','vcs');s.append(el('b',null,'وقتها هالشهر: '),document.createTextNode(m.join('، ')));c.append(s)}}
    if(!CS)return;const l=ev[CS]||[],o=el('div','vce');o.append(el('b','vcy',CS===t?'اليوم، '+dstr(CS):dstr(CS)));
    l.forEach(({s,h})=>{const r=btn('vrow','',()=>s==='done'?openHealth(null,h):doneHealth(h));r.removeAttribute('aria-label');const x=el('span','vtx'),n=dayDiff(t,h.next||t);
      x.append(el('b',null,h.name||'تطعيم'),el('small',null,targetLabel(h)+(s==='done'?'':'، اضغط لتسجيله')));r.append(x,el('span','vst '+s,s==='done'?'مسجل ✓':s==='late'?'متأخر '+nDay(-n):n?'بعد '+nDay(n):'اليوم'));o.append(r)});
    if(!l.length)o.append(el('p','vcz','ما فيه تطعيم بهذا اليوم'));
    if(CS<t){const ad=btn('medadd','',()=>{window._pf={k:'health',kind:'تطعيم',name:'',t:'all',ids:[],gid:'',cost:'',payer:'',date:CS,next:''};openHealth()});ad.removeAttribute('aria-label');ad.textContent='+ سجّل تطعيم بهذا التاريخ';o.append(ad)}
    c.append(o)};
  paint();return c}
