import { anim, calm } from './motion.js';
import { el } from './partners.js';

/* ================= لمسات الحركة (1.5.0) =================
   خط الرصيد والعدّاد. عرض فقط: لا تحفظ شيئًا ولا تغيّر البيانات.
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
