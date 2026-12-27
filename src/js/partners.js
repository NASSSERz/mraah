/* ---- الشركاء: كل مراح له أعضاء بحصص، والدافع يتخزن برقم العضو أو 'box' للكاش ---- */
export const nHd=n=>n===1?'رأس واحد':n===2?'رأسين':(n>=3&&n<=10)?n+' رؤوس':n+' رأس';
export const nOp=n=>n===1?'عملية واحدة':n===2?'عمليتان':(n>=3&&n<=10)?n+' عمليات':n+' عملية';
export const nMov=n=>n===1?'حركة واحدة':n===2?'حركتان':(n>=3&&n<=10)?n+' حركات':n+' حركة';
export const BOX='box',BOXN='الصندوق',BOXALIAS=['الصندوق','صندوق الكاش','الكاش','box'];
export let FID=null,FARM=null,MEM=[];
export const PIDS=()=>MEM.map(m=>m.id);
export const WHO=()=>[...PIDS(),BOX];
export const mById=id=>MEM.find(m=>m.id===id);
// مراح فيه شخص واحد: الكلام بلسانه (جيبي / الصندوق) وبدون حصص ولا تسوية
export const solo=()=>MEM.length===1;
export const pn=p=>p===BOX?BOXN:(solo()&&mById(p)?'مالي الخاص':((mById(p)||{}).name||(p?String(p):'—')));
// اسم الدافع في قوائم الاختيار والوسوم: للمالك الواحد "من جيبي" و"من الصندوق"
export const pl=p=>solo()?(p===BOX?'من الصندوق':'من مالي الخاص'):pn(p);
export const payQ=()=>solo()?'مصدر الدفع':'الدافع';
export const WDN='سحب من الصندوق إلى مالي الخاص';
export const ck=p=>p===BOX?'B':'P'+(Math.max(0,PIDS().indexOf(p))%6);
export const PCOL=['#2B5C7E','#8A5F12','#7A4F86','#1E7A6E','#B0522E','#5F6B63'];
export const pcol=p=>{const C=(FARM&&FARM.colors)||{};const u=p===BOX?C.box:C[p];return /^#[0-9a-fA-F]{6}$/.test(u||'')?u:(p===BOX?'#2F6B3A':PCOL[Math.max(0,PIDS().indexOf(p))%6])};
// الحصة كنسبة من مجموع الحصص (عشان الحساب يبقى صحيح حتى لو المجموع مو 100 بالضبط)
export const shareOf=id=>{const m=mById(id);if(!m)return 0;const t=MEM.reduce((s,x)=>s+(+x.share||0),0);return t>0?(+m.share||0)/t:1/MEM.length};
export const zero=()=>{const o={};WHO().forEach(k=>o[k]=0);return o};
// يقسم المبلغ على الأعضاء حسب حصصهم، والأخير ياخذ الباقي عشان المجموع يطابق
export function splitAmt(total,ids){
  total=Math.round(+total||0);if(ids.length<2)return [total];
  const ws=ids.map(shareOf),sm=ws.reduce((a,b)=>a+b,0),w=sm>0?ws.map(x=>x/sm):ids.map(()=>1/ids.length);
  let acc=0;return ids.map((id,i)=>{if(i===ids.length-1)return total-acc;const v=Math.round(total*w[i]);acc+=v;return v});
}
// أقل عدد تحويلات بين الشركاء لتصفية الحساب
export function transfers(net){
  const cr=[],dr=[];Object.keys(net).forEach(k=>{const v=Math.round(net[k]*100)/100;if(v>0.5)cr.push([k,v]);else if(v<-0.5)dr.push([k,-v])});
  cr.sort((a,b)=>b[1]-a[1]);dr.sort((a,b)=>b[1]-a[1]);const out=[];let i=0,j=0;
  while(i<dr.length&&j<cr.length){const m=Math.min(dr[i][1],cr[j][1]);out.push({from:dr[i][0],to:cr[j][0],amount:m});dr[i][1]-=m;cr[j][1]-=m;if(dr[i][1]<0.5)i++;if(cr[j][1]<0.5)j++}
  return out;
}
export function stText(c){if(MEM.length<2)return [];if(!c.tr.length)return ['الحساب متوازن، ولا مستحقات على أحد'];return c.tr.map(t=>pn(t.from)+' يسدد إلى '+pn(t.to)+' '+fmt(t.amount))}
export const CATS=['أعلاف','رواتب','علاجات وبيطري','شراء مواشي','معدات وأجهزة','أخرى'];
export const CICON={'أعلاف':'🌾','رواتب':'👷','أعلاف ورواتب':'🌾','علاجات وبيطري':'💊','شراء مواشي':'🐑','معدات وأجهزة':'🛠️','أخرى':'🧾'};
export const MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
export const DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
export const IC={chev:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',dots:'<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>',x:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'};
export const S={exp:[],inc:[],wd:[],cr:[],tab:'exp',flt:'all',open:new Set(),loaded:{exp:false,inc:false,wd:false}};
export const COL={exp:'expenses',inc:'income',wd:'withdrawals'};
export let db=null,dl=null,form=null;
export const $=s=>document.querySelector(s);
const NF=new Intl.NumberFormat('en-US');export const fmt=n=>NF.format(Math.round(n));
export const num=s=>parseFloat(String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[,،٬]/g,'').replace(/٫/g,'.').replace(/[^\d.]/g,''));
export const isPhone=s=>/^05\d{8}$/.test(String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s/g,'')); // رقم جوال انكتب بالغلط في خانة مبلغ
export function el(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null){const i=icoOf&&typeof x==='string'?icoOf(x):null;i?e.append(...i):e.textContent=x}return e}
let icoOf=null;export function set_icoOf(f){icoOf=f}
export function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
// الأحدث أول. التاريخ YYYY-MM-DD فالمقارنة العادية تكفي وأسرع بكثير من localeCompare
export const newer=(x,y)=>{const a=x.date||'',b=y.date||'';return a<b?1:a>b?-1:(y.createdAt||0)-(x.createdAt||0)};
export function sorted(a){return a.slice().sort(newer)}
export const cls=p=>ck(p);
export const sh=(o,e,a)=>{if(e.payer in o)o[e.payer]+=a};
export function toast(t,bad){let d=document.getElementById('toastx');if(!d){d=document.createElement('div');d.id='toastx';d.style.cssText='pointer-events:none;position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9999;max-width:90%;padding:10px 16px;border-radius:10px;font-size:calc(14px*var(--fs,1));color:#fff;box-shadow:0 4px 16px rgba(0,0,0,.25);transition:opacity .3s;text-align:center';document.body.appendChild(d)}if(d.animate)d.animate([{opacity:0,translate:'0 60px',scale:'.7'},{}],{duration:480,easing:'cubic-bezier(.3,1.75,.45,1)'});if(bad)d.textContent=t;else{d.innerHTML='<svg class="tck" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m7.5 12.5 3 3 6-6.5"/></svg>';d.append(String(t).replace(/\s*✓\s*$/,''))}d.classList.toggle('ok',!bad);d.style.background=bad?'#b3261e':'#1f6f4f';d.style.opacity='1';clearTimeout(d.__t);d.__t=setTimeout(()=>{d.style.opacity='0'},bad?6000:2200)}
// نافذة تأكيد وتنبيه بشكل التطبيق (بدل confirm/alert حقت المتصفح). ask ترجع وعد: صح إذا وافق
let dlgEnd=null;
export function dialogBox(msg,yes,no,danger){if(dlgEnd)dlgEnd(false);return new Promise(ok=>{
  const w=el('div','dlg'),b=el('div','dlgb'),t=el('p',null,msg),r=el('div','dlgr'),y=el('button','dlgy'+(danger?' bad':''),yes),back=document.activeElement;
  b.setAttribute('role','alertdialog');b.setAttribute('aria-modal','true');b.setAttribute('aria-label',msg);y.type='button';r.append(y);
  const end=v=>{if(dlgEnd!==end)return;dlgEnd=null;removeEventListener('popstate',pop);document.removeEventListener('keydown',key,true);w.classList.add('bye');w.inert=true;setTimeout(()=>w.remove(),160);if(back&&back.isConnected&&back.tagName==='BUTTON')back.focus({preventScroll:true});ok(v)},pop=()=>end(false);
  const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();end(false)}else if(e.key==='Tab'){const bs=[...r.children],i=bs.indexOf(document.activeElement);e.preventDefault();bs[(i+(e.shiftKey?-1:1)+bs.length)%bs.length].focus()}};
  dlgEnd=end;y.onclick=()=>end(true);if(no){const n=el('button','dlgn',no);n.type='button';n.onclick=()=>end(false);r.append(n)}
  w.onclick=e=>{if(e.target===w)end(false)};b.append(t,r);w.append(b);document.body.append(w);addEventListener('popstate',pop);document.addEventListener('keydown',key,true);(danger?r.lastChild:y).focus({preventScroll:true})})}
export const ask=msg=>{const del=/^ت?حذف/.test(msg);return dialogBox(msg,del?'حذف':'نعم','إلغاء',del)};
export const notice=msg=>dialogBox(msg,'حسنًا');
export function bg(p,ok){Promise.resolve(p).catch(x=>toast(why(x&&x.code),1));if(ok)toast(ok)}
export const part=(t,n,i)=>{t=Math.round(t);if(n<2)return t;const h=Math.round(t/2);return i===0?h:t-h};

export function why(code){return code==='permission-denied'?'لا تملك صلاحية الوصول إلى هذه البيانات. تأكد من تسجيل الدخول بالحساب الصحيح.':code==='resource-exhausted'?'بلغت حد الاستخدام المجاني لهذا اليوم. حاول غدًا.':code==='unauthenticated'?'انتهت جلسة الدخول. سجّل الدخول مرة أخرى.':'تعذّر الحفظ. تحقق من الاتصال ثم أعد المحاولة.'}

export function calc(){
  const P=zero(),R={[BOX]:0},W={};PIDS().forEach(k=>W[k]=0);let te=0,ti=0,wt=0;
  S.exp.forEach(e=>{const a=+e.amount||0;te+=a;sh(P,e,a)});
  S.inc.forEach(e=>{const a=+e.amount||0;ti+=a;R[BOX]+=a});
  S.wd.forEach(e=>{const a=+e.amount||0;wt+=a;if(e.payer in W)W[e.payer]+=a});
  // التسوية: كل شريك عليه حصته من مصروفات الشركاء ومن السحوبات
  const tp=PIDS().reduce((s,k)=>s+P[k],0),tw=PIDS().reduce((s,k)=>s+W[k],0),net={};
  PIDS().forEach(k=>{const sh=shareOf(k);net[k]=(P[k]-sh*tp)-(W[k]-sh*tw)});
  return{P,R,W,wt,te,ti,net,tr:transfers(net),box:R[BOX]-P[BOX]-wt};
}
export function renderDash(){
  const d=new Date();$('#today').textContent=DAYS[d.getDay()]+' '+d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear();
  if(!S.loaded.exp||!S.loaded.inc||!S.loaded.wd){$('#stl').textContent='جارٍ التحميل…';return}
  const c=calc();
  $('#cashV').textContent=fmt(c.box);$('#cashIn').textContent='+'+fmt(c.R[BOX]);$('#cashOut').textContent='−'+fmt(c.P[BOX]+c.wt);
  {const nt=c.ti-c.te,w=$('#tNetW');if(w){$('#tNet').textContent=(nt<0?'−':'')+fmt(Math.abs(nt));$('#tNetL').textContent=nt<0?'الصافي: خسارة':nt>0?'الصافي: ربح':'الصافي';w.classList.toggle('neg',nt<0);w.classList.toggle('pos',nt>0)}}
  {const po=document.querySelector('.cash .pill.dn');if(po)po.title=solo()?'مصروفات من الصندوق + ما سحبته إلى مالك الخاص':'مصروفات من الصندوق + سحوبات الشركاء'}
  $('#tExp').textContent=fmt(c.te);$('#tExpS').textContent=nOp(S.exp.length);
  $('#tInc').textContent=fmt(c.ti);$('#tIncS').textContent=nOp(S.inc.length);
  const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
  const sm=a=>a.filter(e=>(e.date||'').slice(0,7)===k).reduce((s,e)=>s+(+e.amount||0),0);
  $('#tMl').textContent='مصروفات '+MON[d.getMonth()];$('#tMon').textContent=fmt(sm(S.exp));$('#tMonS').textContent='مبيعات '+fmt(sm(S.inc));
  $('#pcard').style.display=MEM.length>1?'':'none';
  const ids=PIDS(),tot=ids.reduce((s,k)=>s+c.P[k],0)||1,sp=$('#split'),lg=$('#plg');sp.replaceChildren();lg.replaceChildren();
  ids.forEach(k=>{const i=el('i','s'+ck(k));i.style.flex=c.P[k]+' 1 0%';sp.append(i);
    const s=el('span');s.append(el('b','dt d'+ck(k),String(pn(k)||'؟').trim().charAt(0)),pn(k)+' دفع ',el('strong',null,fmt(c.P[k])),'\u00a0',(()=>{const m=el('em');m.append('(',el('bdi',null,Math.round(c.P[k]/tot*100)+'٪'),')، وحصته ',el('bdi',null,Math.round(shareOf(k)*1000)/10+'٪'));return m})());lg.append(s)});
  const st=$('#stl');st.textContent='';
  if(!c.tr.length)st.textContent='الحساب متوازن';
  else c.tr.forEach((t,i)=>{if(i)st.append(el('br'));st.append(pn(t.from)+' يسدد إلى '+pn(t.to)+' ');st.append(el('b',null,fmt(t.amount)))})
}

export function set_form(v) { form = v; }
export function set_FARM(v) { FARM = v; }
export function set_MEM(v) { MEM = v; }
export function set_db(v) { db = v; }
export function set_FID(v) { FID = v; }
