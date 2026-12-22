import { el } from './partners.js';
import { addDays, today } from './herd-core.js';
import { HJ, dstr, hjf } from './herd-ui.js';
import { openList } from './lists.js';
import { MNS, calBtn, calHead, calRange, calTitle, dnum, wd } from './vcal.js';

const __fx=[];
/* ================= اختيار التاريخ =================
   خانة التاريخ الأصلية تبقى (مخفية) وفيها القيمة، وفوقها زر يفتح قائمة: أزرار سريعة، تقويم، أو تكتبه. */
const val=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
const CAL='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
const FUT=/قادم|متابعة|استحقاق|صلاحية|انتهاء|متوقعة/;
export function dateLabel(v){if(!v)return '';const t=today();return (v===t?'اليوم، ':v===addDays(t,-1)?'أمس، ':v===addDays(t,1)?'بكرة، ':'')+dstr(v)}
const lat=s=>String(s||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
// 22/12 أو 22-12-2026 أو 22122026، وبالأرقام العربية. يرجع YYYY-MM-DD أو فاضي
export function readDate(s){const n=lat(s).trim().replace(/[^\d]+$/,'');let m=n.match(/^(\d{1,2})[^\d]+(\d{1,2})(?:[^\d]+(\d{2}|\d{4}))?$/)||n.match(/^(\d{2})(\d{2})(\d{4})$/);let d,o,y;
  if(m){d=+m[1];o=+m[2];y=m[3]?+m[3]:+today().slice(0,4);if(y<100)y+=2000}else{m=n.match(/^(\d{4})[^\d]+(\d{1,2})[^\d]+(\d{1,2})$/);if(!m)return '';y=+m[1];o=+m[2];d=+m[3]}
  if(y<1990||y>2100||o<1||o>12||d<1||d>new Date(y,o,0).getDate())return '';return y+'-'+String(o).padStart(2,'0')+'-'+String(d).padStart(2,'0')}
const mnum=i=>HJ()?+hjf(i,{month:'numeric'}).replace(/\D/g,''):+i.slice(5,7);
export function pickDate({title,value,opt,fut}){let cur=value||today(),yr=false;
  return openList({title,items:[],body:(box,end)=>{const paint=()=>{box.replaceChildren();const t=today(),r=calRange(cur);
    const ch=el('div','dpc');(fut?[['بعد أسبوع',7],['بعد أسبوعين',14],['بعد شهر',30],['بعد 6 أشهر',180]]:[['اليوم',0],['أمس',-1],['قبل أمس',-2],['قبل أسبوع',-7]]).forEach(([l,n])=>{const d=addDays(t,n),b=el('button','chip'+(d===value?' on':''),l);b.type='button';b.onclick=()=>end(d);ch.append(b)});box.append(ch);
    if(yr){ // شهور السنة، والأسهم تنقل سنة
      let a=r.a;while(mnum(a)>1)a=calRange(addDays(a,-1)).a;const ms=[];let x=a;for(let i=0;i<12;i++){const z=calRange(x);ms.push(z.a);x=addDays(z.b,1)}
      const nx=x,pick=mnum(cur);const move=s=>{let q=s;for(let i=1;i<pick;i++)q=addDays(calRange(q).b,1);cur=q;paint()};
      let p=a;const prev=()=>{for(let i=0;i<12;i++)p=calRange(addDays(p,-1)).a;move(p)};
      box.append(calHead(calTitle(a,true),prev,()=>move(nx),()=>{yr=false;paint()},'السنة'));
      const g=el('div','dpm');ms.forEach((s,i)=>{const b=el('button','chip'+(i+1===pick?' on':''),HJ()?hjf(s,{month:'long'}):MNS()[i]);b.type='button';b.onclick=()=>{cur=s;yr=false;paint()};g.append(b)});box.append(g)}
    else{
      box.append(calHead(calTitle(r.a),()=>{cur=addDays(r.a,-1);paint()},()=>{cur=addDays(r.b,1);paint()},()=>{yr=true;paint()},'الشهر'));
      box.append(calGridOf(r,t,value,end))}
    const ft=el('div','dpf');
    if(!HJ()){const i=el('input','dpt');i.type='text';i.inputMode='numeric';i.maxLength=10;i.autocomplete='off';i.placeholder='أو اكتبه: 22/12/2026';i.setAttribute('aria-label','اكتب التاريخ: يوم/شهر/سنة');const ok=calBtn('dpo','اعتماد التاريخ المكتوب',()=>{const v=readDate(i.value);if(v)end(v)});ok.textContent='تم';ok.disabled=true;i.onfocus=()=>setTimeout(()=>i.isConnected&&i.scrollIntoView({block:'end'}),350);i.oninput=e=>{/* الشرطة تنضاف لحالها، لوحة الأرقام ما فيها شرطة */if(!/^delete/.test(e.inputType||'')){const n=lat(i.value);if(/^(\d{2}|\d{1,2}\/\d{2})$/.test(n))i.value=n+'/'}ok.disabled=!readDate(i.value)};i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok.click()}};ft.append(i,ok)}
    if(opt&&value){const c=calBtn('dpx','مسح التاريخ',()=>end(''));c.textContent='مسح التاريخ';ft.append(c)}
    if(ft.children.length)box.append(ft)};paint()}})}
function calGridOf(r,t,value,end){const g=el('div','vcg');['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'].forEach(n=>g.append(el('small',null,n)));for(let i=wd(r.a);i>0;i--)g.append(el('span'));
  for(let d=r.a;d<=r.b;d=addDays(d,1)){const k=d,b=calBtn('vcd'+(d===t?' tod':''),dstr(d),()=>end(k));b.dataset.d=d;b.setAttribute('aria-pressed',String(d===value));b.append(el('b',null,String(dnum(d))));g.append(b)}return g}
let seq=0;
function dress(i){if(i.dataset.dp)return;i.dataset.dp='1';const b=el('button','pkf dtb'),tx=el('span'),ic=el('i');b.type='button';b.id='dtb'+(++seq);b.setAttribute('aria-haspopup','dialog');ic.innerHTML=CAL;b.append(tx,ic);
  const l=(i.id&&i.parentNode.querySelector('label[for="'+i.id+'"]'))||(i.previousElementSibling&&i.previousElementSibling.tagName==='LABEL'?i.previousElementSibling:null);if(l)l.htmlFor=b.id;
  const name=()=>l?l.textContent.replace(/\(.*?\)/g,'').trim():'التاريخ';
  const paint=()=>{const v=val.get.call(i);tx.textContent=v?dateLabel(v):'اختر';b.classList.toggle('ph',!v);b.setAttribute('aria-label',name()+': '+tx.textContent)};
  Object.defineProperty(i,'value',{configurable:true,get(){return val.get.call(this)},set(v){val.set.call(this,v);paint()}});
  i.addEventListener('input',paint);i.addEventListener('change',paint);
  if(i.classList.contains('fv')){i.classList.remove('fv');b.classList.add('fv')}
  i.classList.add('dth');i.tabIndex=-1;i.setAttribute('aria-hidden','true');i.before(b);paint();
  b.onclick=async()=>{const full=l?l.textContent:'',fut=FUT.test(full),v=await pickDate({title:name(),value:i.value,fut,opt:fut||/اختياري|^من|^إلى/.test(full)});if(v===undefined||v===i.value)return;i.value=v;['input','change'].forEach(n=>i.dispatchEvent(new Event(n,{bubbles:true})))}}
__fx.push(()=>{const all=n=>{if(n.nodeType!==1)return;if(n.matches('input[type=date]'))dress(n);else n.querySelectorAll('input[type=date]').forEach(dress)};all(document.body);new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(all))).observe(document.body,{childList:true,subtree:true})});
export function init_date_pick(){__fx.forEach(f=>f())}
