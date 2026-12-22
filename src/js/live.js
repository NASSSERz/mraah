import { anim, calm } from './motion.js';

const __fx=[];
/* ================= الحركة داخل الصفحة =================
   تشتغل لما تفتح صفحة أو تضغط زر، مهوب مع كل تحديث للبيانات. كلها قصيرة وما توقف الضغط.
   "تقليل الحركة" في الجوال يوقفها. */
const SPRING='cubic-bezier(.34,1.45,.5,1)',SOFT='cubic-bezier(.22,.8,.3,1)',NUM=/^[+−-]?\d[\d,]*%?$/;
// القطع الظاهرة على الشاشة بس، ومعها تأخيرها: من فوق لتحت ومن اليمين لليسار. القطعة الكبيرة ننزل لقطعها
function pieces(root){const H=innerHeight,out=[];const walk=(n,d)=>{for(const c of n.children){if(out.length>=70)return;const r=c.getBoundingClientRect();if(!r.width||!r.height||r.bottom<0||r.top>H)continue;
  if(d<5&&c.children.length&&r.height>H*.3&&!c.matches('button,svg,label,.hcar,.htb'))walk(c,d+1);else out.push([c,Math.round(Math.max(0,r.top)/H*260+(innerWidth-r.right)/innerWidth*70)])}};walk(root,0);const m=Math.min(...out.map(x=>x[1]));out.forEach(x=>{x[1]-=m});return out}
// الرقم يطلع خانة خانة. النص نفسه ما يتغير، ويرجع نص عادي بعد الحركة
export function roll(n,wait=0){if(calm()||!n||n.children.length)return;const t=n.textContent;if(!NUM.test(t))return;
  const w=document.createElement('span');w.className='rol';[...t].forEach((ch,i)=>{const s=document.createElement('span');s.textContent=ch;w.append(s);anim(s,[{opacity:0,translate:'0 .55em'},{opacity:1,translate:'0 0'}],380,{delay:wait+i*28,easing:SPRING,fill:'backwards'})});
  n.replaceChildren(w);setTimeout(()=>{if(w.parentNode===n)n.textContent=t},wait+t.length*28+420)}
// دخول محتوى الصفحة: القطع ورا بعض، ثم الأرقام والأشرطة
export function enter(root,wait=0){if(!root||calm())return;const ps=pieces(root);
  ps.forEach(([p,t])=>anim(p,[{opacity:0,translate:'0 18px',scale:'.97'},{}],380,{delay:wait+t,easing:SOFT,fill:'backwards'}));
  let k=0;ps.forEach(([p,t])=>{const at=wait+t;
    [p,...p.querySelectorAll('b,strong,bdi,span,.bv')].forEach(n=>{if(k<14&&!n.children.length&&NUM.test(n.textContent)&&!n.closest('.gtag,.etag,.fab')&&parseFloat(getComputedStyle(n).fontSize)>=20){k++;roll(n,at+80)}});
    [p,...p.querySelectorAll('.fill,.sbar,.split')].forEach(n=>{if(n.matches('.fill,.sbar,.split')){n.style.transformOrigin='100% 50%';anim(n,[{scale:'0 1'},{scale:'1 1'}],650,{delay:at+120,easing:SOFT,fill:'backwards'})}});
    [p,...p.querySelectorAll('.empty.art')].forEach(n=>{const s=n.matches('.empty.art')&&n.querySelector('svg');if(s)pop(s,at+120)})})}
export const pop=(n,wait=0,from='.6')=>calm()?null:anim(n,[{scale:from,opacity:.2},{}],420,{delay:wait,easing:SPRING,fill:'backwards'});
// الوسم يتأرجح من فتحته كأنه معلّق، والجرس يهتز
export function swing(n,wait=0,deg=9,origin='50% -4px'){if(!n||calm())return;n.style.transformOrigin=origin;anim(n,[0,-1,.7,-.45,.25,-.1,0].map(x=>({rotate:x*deg+'deg'})),900,{delay:wait,easing:'ease-in-out'})}
/* الاختيار ينزلق من زر لزر في الشرايط */
const GRP='.seg,.tabs,.vms',ON='[aria-pressed=true],[aria-selected=true],.vms>.on';
function glide(g,a,to){const p=g.getBoundingClientRect(),b=to.getBoundingClientRect(),z=p.width/g.offsetWidth||1,c=getComputedStyle(to),s=document.createElement('i');if(!a.width||!b.width||Math.abs(a.left-b.left)<2)return;
  g.querySelectorAll(':scope>.gldi').forEach(x=>x.remove());s.className='gldi';s.setAttribute('aria-hidden','true');
  s.style.cssText='left:'+((b.left-p.left)/z-g.clientLeft+g.scrollLeft)+'px;top:'+((b.top-p.top)/z-g.clientTop)+'px;width:'+b.width/z+'px;height:'+b.height/z+'px;background:'+c.backgroundColor+';border-radius:'+c.borderTopLeftRadius+';box-shadow:'+c.boxShadow;
  g.classList.add('gld');g.append(s);anim(s,[{translate:(a.left-b.left)/z+'px '+(a.top-b.top)/z+'px',width:a.width/z+'px'},{translate:'0 0'}],320,{easing:SOFT});
  setTimeout(()=>{s.remove();if(!g.querySelector(':scope>.gldi'))g.classList.remove('gld')},310)}
__fx.push(()=>{
  // سفاري الآيفون ما يشغّل شكل "مضغوط" إلا إذا الصفحة تسمع اللمس
  document.addEventListener('touchstart',()=>{},{passive:true});
  let was=null;
  document.addEventListener('click',e=>{was=null;if(calm())return;const b=e.target.closest&&e.target.closest('button');if(!b)return;const g=b.parentElement&&b.parentElement.matches(GRP)?b.parentElement:null;
    if(g){const o=[...g.children].find(x=>x.matches(ON));if(o&&o!==b)was={g,i:[...document.querySelectorAll(GRP)].indexOf(g),n:g.children.length,t:g.textContent,r:o.getBoundingClientRect()}}
    else if(b.closest('#bnav')&&b.getAttribute('aria-current')!=='true'){const s=b.querySelector('svg');anim(s,[{scale:'.7',translate:'0 3px'},{scale:'1.16',translate:'0 -3px',offset:.55},{scale:'1',translate:'0 0'}],460,{easing:'ease-out'})}
    else if(b.matches('.fab'))anim(b.querySelector('svg'),[{rotate:'0deg'},{rotate:'90deg'}],320,{easing:SPRING})},true);
  document.addEventListener('click',()=>{const w=was;was=null;if(!w)return;let g=w.g;
    // الصفحة انرسمت من جديد: نفس الشريط في نفس الترتيب
    if(!g.isConnected){g=document.querySelectorAll(GRP)[w.i];if(!g||g.children.length!==w.n||g.textContent!==w.t)return}
    const to=[...g.children].find(x=>x.matches(ON));if(to)glide(g,w.r,to)});
});
export function init_live(){__fx.forEach(f=>f())}
