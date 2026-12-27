import { anim, calm } from './motion.js';
import { ringPlay, sparkPlay } from './flair.js';

const __fx=[];
/* ================= الحركة داخل الصفحة =================
   تشتغل لما تفتح صفحة أو تضغط زر، مهوب مع كل تحديث للبيانات. كلها قصيرة وما توقف الضغط.
   "تقليل الحركة" في الجوال يوقفها. */
const SPRING='cubic-bezier(.3,1.75,.45,1)',BOUNCE='cubic-bezier(.25,1.4,.4,1)',SOFT='cubic-bezier(.22,.8,.3,1)',NUM=/^[+−-]?\d[\d,]*%?$/;
// القطع الظاهرة على الشاشة بس، ومعها تأخيرها: من فوق لتحت ومن اليمين لليسار. القطعة الكبيرة ننزل لقطعها
function pieces(root){const H=innerHeight,out=[];const walk=(n,d)=>{for(const c of n.children){if(out.length>=70)return;
  // العنوان مثبت فوق (fixed): لو تحرك هو أو أي شي حوله ينفك تثبيته وينزل على المحتوى
  if(c.matches('.topbar,.fab'))continue;if(c.querySelector('.topbar')){walk(c,d);continue}
  const r=c.getBoundingClientRect();if(!r.width||!r.height||r.bottom<0||r.top>H||c.matches('.shh,.snb,.lsh'))continue; /* العنوان وزر الرجوع ثابتين */
  const at=Math.round(Math.max(0,r.top)/H*380+(innerWidth-r.right)/innerWidth*110);
  if(d<5&&c.children.length&&r.height>H*.3&&!c.matches('button,svg,label,.hcar,.htb')){if(!/^(transparent|rgba\(.*, 0\))$/.test(getComputedStyle(c).backgroundColor))out.push([c,at,1]);walk(c,d+1)}else out.push([c,at])}};walk(root,0);const m=Math.min(...out.map(x=>x[1]));out.forEach(x=>{x[1]-=m});return out}
// الرقم يطلع خانة خانة. النص نفسه ما يتغير، ويرجع نص عادي بعد الحركة
export function roll(n,wait=0){if(calm()||!n||n.children.length)return;const t=n.textContent;if(!NUM.test(t))return;
  const w=document.createElement('span');w.className='rol';[...t].forEach((ch,i)=>{const s=document.createElement('span');s.textContent=ch;w.append(s);anim(s,[{opacity:0,translate:'0 1.1em',scale:'.5'},{opacity:1,translate:'0 0',scale:'1'}],520,{delay:wait+i*42,easing:SPRING,fill:'backwards'})});
  n.replaceChildren(w);setTimeout(()=>{if(w.parentNode===n)n.textContent=t},wait+t.length*42+540)}
// دخول محتوى الصفحة: القطع ورا بعض، ثم الأرقام والأشرطة
export function enter(root,wait=0){if(!root||calm())return;const all=pieces(root),ps=all.filter(x=>!x[2]);
  // البطاقة الكبيرة تظهر مع محتواها، ما تطلع فاضية قبله
  all.forEach(([p,t,big])=>big&&anim(p,[{opacity:0},{opacity:1}],320,{delay:wait+t,easing:'ease',fill:'backwards'}));
  ps.forEach(([p,t])=>anim(p,[{opacity:0,translate:'0 56px',scale:'.84'},{opacity:1,offset:.45},{}],580,{delay:wait+t,easing:BOUNCE,fill:'backwards'}));
  let k=0;ps.forEach(([p,t])=>{const at=wait+t;
    [p,...p.querySelectorAll('b,strong,bdi,span,.bv')].forEach(n=>{if(k<14&&!n.children.length&&NUM.test(n.textContent)&&!n.closest('.gtag,.etag,.fab')&&parseFloat(getComputedStyle(n).fontSize)>=20){k++;roll(n,at+80)}});
    [p,...p.querySelectorAll('.fill,.sbar,.split')].forEach(n=>{if(n.matches('.fill,.sbar,.split')){n.style.transformOrigin='100% 50%';anim(n,[{scale:'0 1'},{scale:'1 1'}],850,{delay:at+120,easing:SOFT,fill:'backwards'})}});
    [p,...p.querySelectorAll('.rng,svg.spk')].forEach(n=>{if(n.matches('.rng'))ringPlay(n,at+120);else if(n.matches('svg.spk'))sparkPlay(n,at+200)});
    [p,...p.querySelectorAll('.empty.art')].forEach(n=>{const s=n.matches('.empty.art')&&n.querySelector('svg');if(s)pop(s,at+120)});})}
export const pop=(n,wait=0,from='.2')=>calm()?null:anim(n,[{scale:from,opacity:.2},{}],560,{delay:wait,easing:SPRING,fill:'backwards'});
// الجرس يهتز. الوسوم ثابتة
export function swing(n,wait=0,deg=20,origin='50% -4px'){if(!n||calm())return;n.style.transformOrigin=origin;anim(n,[0,-1,.7,-.45,.25,-.1,0].map(x=>({rotate:x*deg+'deg'})),1100,{delay:wait,easing:'ease-in-out'})}
/* الاختيار ينزلق من زر لزر في الشرايط */
const GRP='.seg,.tabs,.vms',ON='[aria-pressed=true],[aria-selected=true],.vms>.on';
function glide(g,a,to){const p=g.getBoundingClientRect(),b=to.getBoundingClientRect(),z=p.width/g.offsetWidth||1,c=getComputedStyle(to),s=document.createElement('i');if(!a.width||!b.width||Math.abs(a.left-b.left)<2)return;
  g.querySelectorAll(':scope>.gldi').forEach(x=>x.remove());s.className='gldi';s.setAttribute('aria-hidden','true');
  s.style.cssText='left:'+((b.left-p.left)/z-g.clientLeft+g.scrollLeft)+'px;top:'+((b.top-p.top)/z-g.clientTop)+'px;width:'+b.width/z+'px;height:'+b.height/z+'px;background:'+c.backgroundColor+';border-radius:'+c.borderTopLeftRadius+';box-shadow:'+c.boxShadow;
  g.classList.add('gld');g.append(s);anim(s,[{translate:(a.left-b.left)/z+'px '+(a.top-b.top)/z+'px',width:a.width/z+'px'},{translate:'0 0'}],440,{easing:BOUNCE});
  setTimeout(()=>{s.remove();if(!g.querySelector(':scope>.gldi'))g.classList.remove('gld')},430)}
__fx.push(()=>{
  // سفاري الآيفون ما يشغّل شكل "مضغوط" إلا إذا الصفحة تسمع اللمس
  document.addEventListener('touchstart',()=>{},{passive:true});
  // رسالة خطأ ظهرت في نموذج: هزة قصيرة تلفت النظر إليها (فكرة من مكتبات التفاعلات الدقيقة)
  new MutationObserver(ms=>{if(calm())return;for(const m of ms){const t=m.target;if(t.nodeType===1&&t.classList.contains('err')&&t.textContent.trim()){anim(t,[{translate:'0 0'},{translate:'-7px 0'},{translate:'6px 0'},{translate:'-3px 0'},{translate:'0 0'}],380,{easing:'ease-out'});break}}}).observe(document.body,{childList:true,subtree:true});
  let was=null;
  document.addEventListener('click',e=>{was=null;if(calm())return;const b=e.target.closest&&e.target.closest('button');if(!b)return;const g=b.parentElement&&b.parentElement.matches(GRP)?b.parentElement:null;
    if(g){const o=[...g.children].find(x=>x.matches(ON));if(o&&o!==b)was={g,i:[...document.querySelectorAll(GRP)].indexOf(g),n:g.children.length,t:g.textContent,r:o.getBoundingClientRect()}}
    else if(b.closest('#bnav')&&b.getAttribute('aria-current')!=='true'){const s=b.querySelector('svg');anim(s,[{scale:'.5',translate:'0 6px',rotate:'0deg'},{scale:'1.4',translate:'0 -9px',rotate:'-10deg',offset:.4},{scale:'.92',translate:'0 1px',rotate:'4deg',offset:.72},{scale:'1',translate:'0 0',rotate:'0deg'}],620,{easing:'ease-out'})}
    else if(b.matches('.fab'))anim(b.querySelector('svg'),[{rotate:'0deg'},{rotate:'180deg'}],520,{easing:SPRING})},true);
  document.addEventListener('click',()=>{const w=was;was=null;if(!w)return;let g=w.g;
    // الصفحة انرسمت من جديد: نفس الشريط في نفس الترتيب
    if(!g.isConnected){g=document.querySelectorAll(GRP)[w.i];if(!g||g.children.length!==w.n||g.textContent!==w.t)return}
    const to=[...g.children].find(x=>x.matches(ON));if(to)glide(g,w.r,to)});
});
export function init_live(){__fx.forEach(f=>f())}
