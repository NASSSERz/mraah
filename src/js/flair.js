import { anim, calm } from './motion.js';
import { el } from './partners.js';

/* ================= لمسات الحركة (1.5.0) =================
   خط الرصيد، الحلقات، العدّاد، شريط الأسبوع. عرض فقط: لا تحفظ شيئًا ولا تغيّر البيانات.
   كل حركة تتوقف مع "تقليل الحركة" في الجهاز، ويبقى الشكل النهائي ظاهرًا. */
const NS='http://www.w3.org/2000/svg',SPRING='cubic-bezier(.34,1.56,.64,1)',DRAW='cubic-bezier(.4,0,.2,1)';
const sv=(t,a)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);return n};

/* ---------- خط بياني صغير: يُرسم من البداية للنهاية، ثم نقطة تنبض عند آخر قيمة ---------- */
export function spark(vals,W=240,H=46){
  const s=sv('svg',{viewBox:'0 0 '+W+' '+H,class:'spk','aria-hidden':'true',preserveAspectRatio:'none'});
  if(!vals||vals.length<2)return s;const mn=Math.min(...vals),mx=Math.max(...vals),rg=mx-mn||1;
  const P=vals.map((v,i)=>[+(i*W/(vals.length-1)).toFixed(1),+(H-5-(v-mn)/rg*(H-12)).toFixed(1)]),line='M'+P.map(p=>p.join(',')).join(' L'),e=P[P.length-1];
  s.append(sv('path',{class:'sfa',d:line+' L'+W+','+H+' L0,'+H+' Z'}),sv('path',{class:'sln',d:line,'vector-effect':'non-scaling-stroke'}),sv('circle',{class:'spu',cx:e[0],cy:e[1],r:4}),sv('circle',{class:'sdt',cx:e[0],cy:e[1],r:4}));
  s.dataset.k=line;return s}
export function sparkPlay(s,wait=0){if(!s)return;const ln=s.querySelector('.sln');if(!ln)return;s.classList.remove('live');
  if(calm()){s.classList.add('live');return}
  let L=300;try{L=ln.getTotalLength()||L}catch(e){}
  anim(ln,[{strokeDasharray:L,strokeDashoffset:L},{strokeDasharray:L,strokeDashoffset:0}],1300,{delay:wait,easing:DRAW,fill:'backwards'});
  anim(s.querySelector('.sfa'),[{opacity:0},{opacity:0,offset:.4},{}],1300,{delay:wait,easing:'ease',fill:'backwards'});
  anim(s.querySelector('.sdt'),[{opacity:0,scale:'0'},{}],420,{delay:wait+1150,easing:SPRING,fill:'backwards'});
  clearTimeout(s.__t);s.__t=setTimeout(()=>s.classList.add('live'),wait+1300)}

/* ---------- حلقة نسب: أجزاء ملوّنة تكتمل حول المركز ---------- */
// parts: [[لون، قيمة]...]. size بالبكسل. of: المجموع الكامل للحلقة (لو أكبر من مجموع الأجزاء يبقى الباقي فارغًا)
export function ring(parts,size=92,sw=10,mid,of){
  const r=50-sw/2-1,C=2*Math.PI*r,t=Math.max(of||0,parts.reduce((s,p)=>s+(+p[1]||0),0)),w=el('div','rng');w.style.setProperty('--rs',size+'px');
  const s=sv('svg',{viewBox:'0 0 100 100','aria-hidden':'true'});s.append(sv('circle',{class:'rtr',cx:50,cy:50,r,'stroke-width':sw}));
  let a=0;if(t)parts.forEach(([c,n])=>{n=+n||0;if(!n)return;const L=n/t*C,gap=parts.filter(p=>+p[1]).length>1?Math.min(2.5,L/3):0;
    const k=sv('circle',{class:'rar',cx:50,cy:50,r,'stroke-width':sw,'stroke-dasharray':(L-gap)+' '+C,'stroke-dashoffset':-a});k.style.stroke=c;k.dataset.l=L-gap;k.dataset.c=C;s.append(k);a+=L});
  w.append(s);if(mid!==undefined&&mid!==null){const b=el('b','rmid');if(typeof mid==='string'||typeof mid==='number')b.textContent=String(mid);else b.append(mid);w.append(b)}return w}
export function ringPlay(root,wait=0){if(!root||calm())return;const rs=root.matches&&root.matches('.rng')?[root]:root.querySelectorAll('.rng');
  rs.forEach(w=>{let d=wait;w.querySelectorAll('.rar').forEach(k=>{const L=+k.dataset.l,C=+k.dataset.c;anim(k,[{strokeDasharray:'0 '+C},{strokeDasharray:L+' '+C}],1100,{delay:d,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});d+=140})})}

/* ---------- عدّاد زائد وناقص حول خانة رقم ---------- */
// يبقى الإدخال اليدوي كما هو. الضغط يغيّر القيمة ويطلق حدث input حتى يتحدث النموذج كالعادة
export function stepper(inp,min=0,max=99999){if(!inp||inp.dataset.stp)return;inp.dataset.stp='1';
  const w=el('div','stp'),mk=(t,l,d)=>{const b=el('button','stb',t);b.type='button';b.setAttribute('aria-label',l);b.onclick=()=>go(d,b);return b};
  const mi=mk('−','إنقاص',-1),pl=mk('+','زيادة',1);
  const cur=()=>{const x=parseInt(String(inp.value).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)),10);return isNaN(x)?min:x};
  const upd=()=>{const v=cur();mi.disabled=v<=min;pl.disabled=v>=max};
  const go=(d,b)=>{const v=Math.max(min,Math.min(max,cur()+d));if(String(v)===String(inp.value).trim())return;inp.value=String(v);upd();
    if(!calm()){anim(inp,[{translate:'0 '+(d>0?'45%':'-45%'),opacity:.15},{translate:'0 0',opacity:1}],320,{easing:SPRING});anim(b,[{scale:'1'},{scale:'.84'},{scale:'1'}],240,{easing:'ease-out'})}
    inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}))};
  inp.before(w);w.append(pl,inp,mi);inp.addEventListener('input',upd);upd();return w}

/* ---------- شريط الأسبوع: الحبة تنزلق إلى اليوم المختار ---------- */
// days: [{d:'YYYY-MM-DD',n:'أحد',x:'29',full:'الأحد 29 ديسمبر',ev:[نصوص]}], on: عند الضغط على سطر المواعيد
export function weekStrip(title,days,at,onTap){
  const w=el('section','wks'),hd=el('div','wkh');hd.append(el('b',null,title),el('small',null,'النقطة: موعد'));w.append(hd);
  const g=el('div','wkd'),pill=el('i','wkp');pill.setAttribute('aria-hidden','true');g.append(pill);
  const txt=el('button','wkt');txt.type='button';txt.setAttribute('aria-live','polite');let cur=-1;
  const bs=days.map((x,i)=>{const b=el('button',x.today?'tod':'');b.type='button';b.setAttribute('aria-label',x.full+(x.ev.length?'، '+x.ev.length+' مواعيد':''));
    b.append(el('small',null,x.n),el('b',null,x.x));if(x.ev.length)b.append(el('u'));b.onclick=()=>set(i,true);g.append(b);return b});
  const place=(i,move)=>{const b=bs[i];if(!b||!b.offsetWidth)return;if(!move||calm())pill.style.transition='none';pill.style.width=b.offsetWidth+'px';pill.style.transform='translateX('+b.offsetLeft+'px)';if(!move||calm()){void pill.offsetWidth;pill.style.transition=''}};
  const set=(i,move)=>{const was=cur;cur=i;bs.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));place(i,move&&was>=0);const x=days[i];
    txt.replaceChildren(el('b',null,x.full+': '),document.createTextNode(x.ev.length?x.ev.slice(0,3).join('، ')+(x.ev.length>3?'، و'+(x.ev.length-3)+' غيرها':''):'لا توجد مواعيد'));
    txt.disabled=!x.ev.length;if(move&&!calm())anim(txt,[{opacity:0,translate:'0 6px'},{}],260,{easing:'ease-out'})};
  txt.onclick=()=>onTap&&onTap(days[cur]);w.append(g,txt);
  set(Math.max(0,at),false);
  // الحبة تحتاج المقاسات بعد ما تظهر الصفحة
  requestAnimationFrame(()=>place(cur,false));const ro=window.ResizeObserver?new ResizeObserver(()=>place(cur,false)):null;if(ro)ro.observe(g);
  return w}
