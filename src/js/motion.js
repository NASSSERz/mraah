import { enter } from './live.js';
/* ================= الحركة والانتقالات =================
   الصفحة الجديدة تدخل من اليسار (اتجاه التطبيق عربي)، والرجوع يرجّعها من وين جت. */
const EASE='cubic-bezier(.32,.72,0,1)';
export const IN=340,OUT=280;
// إعداد "تقليل الحركة" في الجوال: نبدّل التحريك بتلاشي خفيف بدل ما نلغيه
export const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
export function anim(n,frames,ms,o={}){if(!n||!n.animate)return null;return n.animate(frames,{duration:ms,easing:EASE,...o})}
export const slideIn=(n,from,ms=IN)=>calm()?anim(n,[{opacity:0},{opacity:1}],180,{easing:'ease'}):anim(n,[{transform:from},{transform:'none'}],ms);
export const slideOut=(n,to,ms=OUT)=>calm()?anim(n,[{opacity:1},{opacity:0}],160,{easing:'ease',fill:'forwards'}):anim(n,[{transform:'none'},{transform:to}],ms,{fill:'forwards'});
export const fade=(n,a,b,ms=220)=>anim(n,[{opacity:a},{opacity:b}],ms,{easing:'ease',fill:b?'none':'forwards'});
export const rise=n=>calm()?fade(n,0,1,180):anim(n,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],240);
// نافذة تنسحب بعد ما تتسكر: تبقى لحظة للشكل بس، وما تستقبل ضغط
export function leave(w,box){w.classList.add('bye');w.inert=true;w.setAttribute('aria-hidden','true');if(box)slideOut(box,w.classList.contains('lsp')?'scale(.9)':'translateY(100%)',240);fade(w,1,0,240);setTimeout(()=>w.remove(),240)}

/* ---------- صفحات الأقسام ---------- */
let gv=null;const spots={};
// نقل محتوى الصفحة القديمة لنسخة تطلع من الشاشة بينما الجديدة تدخل. kind: in | back | tab
export function pageMove(v,kind,oldKey,newKey,draw){
  const z=parseFloat(document.documentElement.style.zoom)||1,y=window.scrollY;if(gv){gv.remove();gv=null}
  spots[oldKey]=y;const g=document.createElement('div');g.className='gview';g.inert=true;g.setAttribute('aria-hidden','true');
  const top=v.offsetTop,left=v.offsetLeft,w=v.offsetWidth;g.append(...v.childNodes);draw();
  const to=kind==='back'?spots[newKey]||0:0;window.scrollTo(0,to);
  g.style.cssText='top:'+(top+(window.scrollY-y)/z)+'px;left:'+left+'px;width:'+w+'px';v.after(g);gv=g;
  const o={easing:EASE,fill:'forwards'},c=calm();
  if(kind==='tab'||c){fade(g,1,0,c?160:120);c?rise(v):enter(v)}
  else{const d=kind==='in'?1:-1;anim(g,[{opacity:1,transform:'none'},{opacity:0,transform:'translateX('+d*30+'%)'}],OUT,o);anim(v,[{opacity:0,transform:'translateX('+d*-45+'%)'},{opacity:1,transform:'none',offset:1}],IN);if(kind==='in')enter(v,60)}
  setTimeout(()=>{g.remove();if(gv===g)gv=null},OUT)}
