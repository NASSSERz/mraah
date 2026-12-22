import { MON, el } from './partners.js';
import { addDays, dayDiff, today } from './herd-core.js';
import { HJ, dfull, dstr, hjf } from './herd-ui.js';
import { openList } from './lists.js';
import { calRange } from './vcal.js';

const __fx=[];
/* ================= اختيار التاريخ =================
   خانة التاريخ الأصلية تبقى (مخفية) وفيها القيمة، وفوقها زر يفتح قائمة: أزرار سريعة، وبكرة لليوم والشهر والسنة. */
const val=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
const CAL='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
const FUT=/قادم|متابعة|استحقاق|صلاحية|انتهاء|متوقعة/;
export function dateLabel(v){if(!v)return '';const t=today();return (v===t?'اليوم، ':v===addDays(t,-1)?'أمس، ':v===addDays(t,1)?'بكرة، ':'')+dstr(v)}
const num=(i,k)=>+hjf(i,{[k]:'numeric'}).replace(/\D/g,'');
const parts=i=>HJ()?[num(i,'year'),num(i,'month'),num(i,'day')]:i.split('-').map(Number);
// أول وآخر يوم في شهر معيّن. الهجري: نقدّر نص الشهر من شهر اليوم ونقرا حدوده
function monthOf(y,m){if(!HJ())return calRange(y+'-'+String(m).padStart(2,'0')+'-01');const t=today(),[a,b]=parts(t);return calRange(addDays(calRange(t).a,Math.round(((y-a)*12+m-b)*29.5306)+14))}
/* بكرة وحدة: تلف باللمس، والضغط على رقم يوديك له. loop يخليها تدور بدون نهاية */
function wheel(name,items,at,loop,onMove,onStop){
  const w=el('div','whl'),n=items.length,R=loop?7:1,mid=Math.floor(R/2)*n,all=[];w.tabIndex=0;w.setAttribute('role','spinbutton');w.setAttribute('aria-label',name);
  for(let r=0;r<R;r++)items.forEach(t=>{const d=el('div','whi'),x=el('span',null,t);d.append(x);w.append(d);all.push(x)});
  // المسافة من نفس القياس اللي يستخدمه السحب، عشان تضبط مع تكبير الخط
  const h=()=>(w.scrollHeight-w.clientHeight)/(all.length-1)||1,pos=()=>w.scrollTop/h(),idx=()=>Math.max(0,Math.min(all.length-1,Math.round(pos())));
  let last=[],touch=false,tm=0,raf=0;
  const draw=()=>{raf=0;const p=pos(),c=Math.round(p),now=[];for(let k=c-4;k<=c+4;k++){const x=all[k];if(!x)continue;const d=k-p,a=Math.min(3,Math.abs(d));x.style.transform='rotateX('+(-d*22).toFixed(1)+'deg) scale('+(1-a*.06).toFixed(3)+')';x.style.opacity=(1-a*.27).toFixed(2);x.classList.toggle('on',k===c);now.push(x)}
    last.forEach(x=>{if(!now.includes(x))x.classList.remove('on')});last=now;w.setAttribute('aria-valuetext',items[idx()%n]);w.setAttribute('aria-valuenow',String(idx()%n+1))};
  const go=(k,smooth)=>w.scrollTo({top:k*h(),behavior:smooth&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'instant'});
  const stop=()=>{if(touch||!w.isConnected)return;if(loop){const k=idx(),c=mid+k%n;if(c!==k)go(c)}onStop()};
  w.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(()=>{draw();onMove()});clearTimeout(tm);tm=setTimeout(stop,130)},{passive:true});
  w.addEventListener('touchstart',()=>{touch=true},{passive:true});['touchend','touchcancel'].forEach(e=>w.addEventListener(e,()=>{touch=false;clearTimeout(tm);tm=setTimeout(stop,130)},{passive:true}));
  w.onclick=e=>{const k=all.indexOf(e.target.closest('.whi')&&e.target.closest('.whi').firstChild);if(k>=0)go(k,true)};
  w.onkeydown=e=>{const s={ArrowUp:-1,ArrowDown:1}[e.key];if(s){e.preventDefault();go(idx()+s)}};
  return {el:w,start:()=>{go(mid+at);draw()},get:()=>idx()%n,
    // أقرب نسخة من العنصر k
    to:k=>go(idx()-idx()%n+k,true),dim:m=>all.forEach((x,i)=>x.classList.toggle('no',i%n>=m))}}
export function pickDate({title,value,opt,fut,at}){
  return openList({title,items:[],at,body:(box,end,hd)=>{const t=today(),v=value||t,[y,m,d]=parts(v),ty=parts(t)[0];
    const ch=el('div','dpc');(fut?[['بعد أسبوع',7],['بعد أسبوعين',14],['بعد شهر',30],['بعد 6 أشهر',180]]:[['اليوم',0],['أمس',-1],['قبل أمس',-2],['قبل أسبوع',-7]]).forEach(([l,n])=>{const k=addDays(t,n),b=el('button','chip'+(k===value?' on':''),l);b.type='button';b.dataset.d=k;b.onclick=()=>end(k);ch.append(b)});
    const y0=Math.min(y,ty-20),y1=Math.max(y,ty+10),ys=[];for(let i=y0;i<=y1;i++)ys.push(String(i));
    const ms=HJ()?Array.from({length:12},(_,i)=>hjf(monthOf(ty,i+1).a,{month:'long'})):MON,ds=Array.from({length:HJ()?30:31},(_,i)=>String(i+1));
    let key='',mr=null;const range=()=>{const a=y0+Y.get(),b=M.get()+1,k=a+'-'+b;if(k!==key){key=k;mr=monthOf(a,b);D.dim(dayDiff(mr.a,mr.b)+1)}return mr};
    const cur=()=>{const r=range();return addDays(r.a,Math.min(D.get(),dayDiff(r.a,r.b)))};
    const tx=el('p','dpv');const live=()=>{const c=cur();tx.textContent=dfull(c);[...ch.children].forEach(b=>b.classList.toggle('on',b.dataset.d===c))};
    // يوم ما هو موجود في الشهر (31 فبراير) يرجع لآخر يوم فيه
    const fix=()=>{const r=range(),n=dayDiff(r.a,r.b);if(D.get()>n)D.to(n);live()};
    const D=wheel('اليوم',ds,d-1,true,live,fix),M=wheel('الشهر',ms,m-1,true,live,fix),Y=wheel('السنة',ys,y-y0,false,live,fix);
    const g=el('div','whg');g.append(D.el,M.el,Y.el);const ok=el('button','dpk','تم');ok.type='button';ok.onclick=()=>end(cur());hd.append(ok);box.append(tx,g,ch);
    if(opt&&value){const c=el('button','dpx','مسح التاريخ');c.type='button';c.onclick=()=>end('');box.append(c)}
    [D,M,Y].forEach(w=>w.start());live()}})}
let seq=0;
function dress(i){if(i.dataset.dp)return;i.dataset.dp='1';const b=el('button','pkf dtb'),tx=el('span'),ic=el('i');b.type='button';b.id='dtb'+(++seq);b.setAttribute('aria-haspopup','dialog');ic.innerHTML=CAL;b.append(tx,ic);
  const l=(i.id&&i.parentNode.querySelector('label[for="'+i.id+'"]'))||(i.previousElementSibling&&i.previousElementSibling.tagName==='LABEL'?i.previousElementSibling:null);if(l)l.htmlFor=b.id;
  const name=()=>l?l.textContent.replace(/\(.*?\)/g,'').trim():'التاريخ';
  const paint=()=>{const v=val.get.call(i);tx.textContent=v?dateLabel(v):'اختر';b.classList.toggle('ph',!v);b.setAttribute('aria-label',name()+': '+tx.textContent)};
  Object.defineProperty(i,'value',{configurable:true,get(){return val.get.call(this)},set(v){val.set.call(this,v);paint()}});
  i.addEventListener('input',paint);i.addEventListener('change',paint);
  if(i.classList.contains('fv')){i.classList.remove('fv');b.classList.add('fv')}
  i.classList.add('dth');i.tabIndex=-1;i.setAttribute('aria-hidden','true');i.before(b);paint();
  b.onclick=async()=>{const full=l?l.textContent:'',fut=FUT.test(full),v=await pickDate({at:b,title:name(),value:i.value,fut,opt:fut||/اختياري|^من|^إلى/.test(full)});if(v===undefined||v===i.value)return;i.value=v;['input','change'].forEach(n=>i.dispatchEvent(new Event(n,{bubbles:true})))}}
__fx.push(()=>{const all=n=>{if(n.nodeType!==1)return;if(n.matches('input[type=date]'))dress(n);else n.querySelectorAll('input[type=date]').forEach(dress)};all(document.body);new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(all))).observe(document.body,{childList:true,subtree:true})});
export function init_date_pick(){__fx.forEach(f=>f())}
