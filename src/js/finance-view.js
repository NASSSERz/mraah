import { enter, roll } from './live.js';
import { $, BOX, BOXALIAS, CATS, CICON, IC, MEM, MON, S, WHO, calc, ck, cls, el, fmt, nMov, nOp, newer, pn, renderDash, sh, sorted, zero, ask, pl, solo, WDN } from './partners.js';
import { dstr, renderHerd } from './herd-ui.js';
import { rise } from './motion.js';
import { openActions, openDetail, sheet } from './sheets.js';
import { H, emptyArt, ymd } from './herd-core.js';
import { crLeft, creditView } from './credits.js';
import { fc, fnm, fs, lastDoc, lastRef, stamp } from './firebase.js';
import { localApply } from './data-sync.js';
import { doExcel, pdfPicker } from './export.js';
import { openBillActions, openBillView } from './forms.js';
import { spark, sparkPlay } from './flair.js';

const __fx = [];
/* ---- rows ---- */
// سجلات العملية المفصلة (bill) تطلع سطر واحد بمجموعها. get يطلع السجل من العنصر، وwrap يرجّع العنصر المجمّع
export function bundle(arr,get=x=>x,wrap=b=>b){const m=new Map(),out=[];arr.forEach(it=>{const e=get(it);if(!e||!e.bill){out.push(it);return}let b=m.get(e.bill);
  if(!b){b={id:'bill:'+e.bill,bill:e.bill,isBill:true,date:e.date,desc:e.billDesc||'',amount:0,payers:[],lns:new Set(),createdAt:e.createdAt};m.set(e.bill,b);out.push(wrap(b,it))}
  b.amount+=+e.amount||0;if(!b.payers.includes(e.payer))b.payers.push(e.payer);b.lns.add(e.ln||0)});return out}
const nLn=n=>n===1?'بند واحد':n===2?'بندان':n<11?n+' بنود':n+' بند';
function billRow(b,signed,inBox){
  const r=el('div','row bill'+(seen&&!seen.has(b.id)?' fresh':''));r.append(el('div','ic','🧾'));
  const main=el('button','main');main.type='button';main.append(el('div','d',b.desc||'عملية مفصلة'));
  const m=el('div','m',dstr(b.date)+'، '+nLn(b.lns.size));if(signed)m.prepend(el('span','tag X','شراء'));m.append(el('span','tag mu','مفصلة'));
  if(!inBox)b.payers.forEach(p=>m.append(el('span','tag '+cls(p),pl(p))));main.append(m);main.onclick=()=>openBillView(b.bill);
  r.append(main,el('div','a','−'+fmt(b.amount)));
  const d=el('button','dots');d.type='button';d.setAttribute('aria-label','خيارات');d.innerHTML=IC.dots;d.onclick=ev=>{ev.stopPropagation();openBillActions(b.bill)};r.append(d);return r}
export function row(e,type,signed,inBox){
  if(e.isBill)return billRow(e,signed,inBox);
  const r=el('div','row'+(seen&&!seen.has(e.id)?' fresh':''));
  r.append(el('div','ic',type==='inc'?'💰':type==='wd'?'💸':(CICON[e.category]||'🧾')));
  const main=el('button','main');main.type='button';
  main.append(el('div','d',e.desc||(type==='inc'?'بيع':type==='wd'?(solo()?WDN:'سحب من الصندوق'):(e.category||'مصروف'))));
  const m=el('div','m',dstr(e.date)+(type==='exp'&&e.category?'، '+e.category:''));
  if(signed)m.prepend(el('span','tag '+(type==='exp'?'X':type==='inc'?'I':'B'),type==='exp'?'شراء':type==='inc'?'بيع':solo()?'سحب شخصي':'سحب'));
  if(type!=='inc'&&!(inBox&&type==='exp')&&!(type==='wd'&&solo()))m.append(el('span','tag '+cls(e.payer),type==='exp'?pl(e.payer):pn(e.payer)));if(e.src==='herd')m.append(el('span','tag mu','🐑 حلال'));main.append(m);
  main.onclick=()=>openDetail(e,type);
  const sign=type==='inc'?'+':'−';
  r.append(main,el('div','a'+(type==='inc'?' in':''),sign+fmt(+e.amount||0)));
  const b=el('button','dots');b.type='button';b.setAttribute('aria-label','خيارات');b.innerHTML=IC.dots;
  b.onclick=ev=>{ev.stopPropagation();openActions(e,type)};r.append(b);return r;
}
/* قائمة عمليات وحدة بفواصل، وفوقها سطر العدد والمجموع */
// نرسم 60 عملية، والباقي ينضاف لحاله قبل ما توصل له بالسحب. shown يحفظ كم انعرض عشان التحديث ما يرجّعك لفوق
const PAGE=60,shown=new Map();let sig='';
export function resetRows(){shown.clear()}
export function rows(arr,mk,key){
  const c=el('div','rows'),f=document.createDocumentFragment();let n=0;f.append(c);
  const add=to=>{to=Math.min(to,arr.length);const p=document.createDocumentFragment();for(;n<to;n++)p.append(mk(arr[n]));c.append(p)};
  add(Math.max(PAGE,shown.get(key)||0));if(n>=arr.length)return f;
  const m=el('button','rmore');m.type='button';const lb=()=>{m.textContent='عرض المزيد (باقي '+fmt(arr.length-n)+')'};lb();f.append(m);
  const more=()=>{add(n+PAGE);shown.set(key,n);if(n>=arr.length){io&&io.disconnect();m.remove()}else{lb();if(io){io.unobserve(m);io.observe(m)}}};
  const io=window.IntersectionObserver?new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting))more()},{rootMargin:'1200px 0px'}):null;
  if(io)io.observe(m);m.onclick=more;return f}
export function cnt(n,sum){const c=el('div','cntl');c.append(el('span',null,n),el('span',null,'المجموع '+fmt(sum)+' ريال'));return c}
export function list(type){
  const v=el('div');let arr=sorted(S[type]);
  if(type==='exp'){
    const ch=el('div','chips');
    [['all','الكل'],...WHO().map(k=>[k,pl(k)])].forEach(([k,t])=>{const c=el('button','chip',t);c.type='button';c.setAttribute('aria-pressed',S.flt===k);c.onclick=()=>{S.flt=k;render()};ch.append(c)});
    v.append(ch);if(S.flt!=='all')arr=arr.filter(e=>e.payer===S.flt);
  }
  if(!S.loaded[type]){v.append(el('div','empty','جارٍ التحميل…'));return v}
  if(!arr.length){v.append(type==='exp'?emptyArt('sack','لا توجد مصروفات','اضغط + لتسجيل أول مصروف: علف أو علاج أو راتب.'):emptyArt('hay','لا توجد مبيعات','عند البيع سجّل المبلغ ليُضاف إلى الصندوق.'));return v}
  if(type==='exp')arr=bundle(arr);
  v.append(cnt(nOp(arr.length),arr.reduce((s,e)=>s+(+e.amount||0),0)),rows(arr,e=>row(e,type),type));return v;
}

/* ---- summary ---- */
export function table(head,rows){
  const t=el('table'),th=el('tr');head.forEach(h=>th.append(el('th',null,h)));t.append(th);
  rows.forEach(r=>{const tr=el('tr');r.forEach(c=>tr.append(el('td',null,c)));t.append(tr)});return t;
}
export function summaryData(){
  const cat={},mon={};CATS.forEach(c=>cat[c]=zero());
  S.exp.forEach(e=>{const a=+e.amount||0;
    const c=e.category||'أخرى',k=e.date?e.date.slice(0,7):'';cat[c]=cat[c]||zero();
    const m=mon[k]=mon[k]||zero();sh(cat[c],e,a);sh(m,e,a)});
  return{cat,mon};
}
export function monthOps(k){
  const v=el('div'),inM=e=>(e.date||'').slice(0,7)===k;
  const ex=S.exp.filter(inM),inc=S.inc.filter(inM),sm=a=>a.reduce((s,e)=>s+(+e.amount||0),0);
  v.append(el('div','grp',`مصروفات ${fmt(sm(ex))}، مبيعات ${fmt(sm(inc))}، ${nOp(bundle(ex).length+inc.length)}`));
  const all=bundle([...ex.map(e=>({e,type:'exp'})),...inc.map(e=>({e,type:'inc'}))].sort((x,y)=>newer(x.e,y.e)),x=>x.e,(b,x)=>({e:b,type:x.type}));
  if(!all.length)v.append(el('div','empty','لا توجد عمليات في هذا الشهر.'));
  if(all.length)v.append(rows(all,({e,type})=>row(e,type,true),'m:'+k));return v;
}
export function monthName(k){if(!k)return 'بدون تاريخ';const[y,m]=k.split('-');return MON[+m-1]+' '+y}
export function sbar(parts){const b=el('div','sbar');parts.forEach(([v,c])=>{if(v>0){const i=el('i',c);i.style.flex=v+' 1 0%';b.append(i)}});return b}
export function shareBar(p){const b=el('div','sbar'),i=el('i','cS');i.style.width=Math.max(p,2)+'%';b.append(i);return b}
export const vsum=v=>WHO().reduce((s,p)=>s+(v[p]||0),0);
export const whoTxt=v=>WHO().filter(p=>v[p]>0).map(p=>pn(p)+' '+fmt(v[p])).join('، ');
export function legend(){const l=el('div','lgd');WHO().forEach(p=>{const s=el('span');s.append(el('b','dt d'+ck(p)),pn(p));l.append(s)});return l}
export function sec(t,sub){const c=el('section','card2'),h=el('div','sh2');h.append(el('h2',null,t));if(sub)h.append(el('span',null,sub));c.append(h);return c}
export function kv(l,v,cls){const r=el('div','kv'+(cls?' '+cls:''));r.append(el('span',null,l),el('strong',null,v));return r}
export function summary(){
  const v=el('div'),c=calc(),{cat,mon}=summaryData();
  let card=sec('نظرة عامة');
  const g=el('div','pc3');
  if(solo()){g.classList.add('pc2');const me=MEM[0].id,box=(t,ls)=>{const p=el('div','pc'),h=el('div','pn');h.append(el('b','dt d'+ck(t===BOX?BOX:me)),t===BOX?'الصندوق':'مالي الخاص');p.append(h);ls.forEach(([l,x])=>{const r=el('div','pl');r.append(el('span',null,l),el('strong',null,fmt(x)));p.append(r)});g.append(p)};
    box(me,[['دفعتُ منه',c.P[me]||0],['سحبتُ إليه',c.W[me]||0]]);
    box(BOX,[['الرصيد الحالي',c.box],['المقبوض من المبيعات',c.R[BOX]],['المدفوع منه',c.P[BOX]+c.wt]])}
  else WHO().forEach(n=>{const d='d'+ck(n);
    const p=el('div','pc'),h=el('div','pn');h.append(el('b','dt '+d),pn(n));p.append(h);
    const l1=el('div','pl');l1.append(el('span',null,n===BOX?'مدفوعات':'دفع'),el('strong',null,fmt(n===BOX?c.P[n]+c.wt:c.P[n])));
    const l2=el('div','pl');l2.append(el('span',null,n===BOX?'مبيعات':'سحب'),el('strong',null,fmt(n===BOX?c.R[n]:c.W[n])));
    p.append(l1,l2);g.append(p)});
  card.append(g);
  const net=el('div','net');net.append(el('span',null,'الصافي (المبيعات − المصروفات)'),el('strong',null,fmt(c.ti-c.te)));card.append(net);
  v.append(card);
  {const oc=(S.cr||[]).filter(c=>crLeft(c)>0);if(oc.length){const a=sec('الآجل','متبقي');a.append(kv('مستحقات لنا',fmt(oc.filter(c=>c.type==='recv').reduce((t,c)=>t+crLeft(c),0))+' ريال'),kv('مستحقات علينا',fmt(oc.filter(c=>c.type==='pay').reduce((t,c)=>t+crLeft(c),0))+' ريال'));v.append(a)}}

  card=sec('المصروفات حسب التصنيف','الإجمالي '+fmt(c.te));
  let rows=Object.keys(cat).map(k=>({k,v:cat[k],t:vsum(cat[k])})).filter(x=>x.t>0);
  const GK=['أعلاف','رواتب','أعلاف ورواتب'],KL={'أعلاف':'أعلاف','رواتب':'رواتب','أعلاف ورواتب':'غير مفصّل (أعلاف + رواتب)'};
  const gr=rows.filter(x=>GK.includes(x.k));
  if(gr.length){rows=rows.filter(x=>!GK.includes(x.k));
    const gv=zero();WHO().forEach(p=>gv[p]=gr.reduce((s,x)=>s+(x.v[p]||0),0));
    rows.push({k:'أعلاف ورواتب',v:gv,t:gr.reduce((s,x)=>s+x.t,0),kids:GK.map(k=>gr.find(x=>x.k===k)).filter(Boolean)})}
  rows.sort((x,y)=>y.t-x.t);
  const tt=rows.reduce((s,x)=>s+x.t,0)||1,mx=Math.max(...rows.map(x=>x.t),1);
  if(rows.length)card.append(legend());
  if(!rows.length)card.append(el('div','empty','لا توجد مصروفات.'));
  rows.forEach(x=>{
    const it=el('div','crow'+(x.kids?' hasKids':'')),top=el('div','ctop'),nm=el('span','cn'),pc=Math.round(x.t/tt*100);
    nm.append(el('span','ci',CICON[x.k]||'🏷️'),x.k);top.append(nm,el('strong','ca2',fmt(x.t)));
    const ok='c:'+x.k,isOpen=S.open.has(ok);
    if(x.kids){const ch=el('span','chev');ch.innerHTML=IC.chev;top.append(ch);if(isOpen)it.classList.add('open');top.onclick=()=>{isOpen?S.open.delete(ok):S.open.add(ok);render()}}
    const pb=el('div','sbar2'),fl=el('div','fill');fl.style.width=Math.max(4,x.t/mx*100)+'%';
    WHO().forEach(p=>{const val=x.v[p]||0;if(val>0){const seg=el('i','s'+ck(p));seg.style.flex=val+' 1 0%';fl.append(seg)}});pb.append(fl);
    const pr=el('div','prow');pr.append(pb,el('em',null,pc+'%'));
    it.append(top,pr,el('div','csub',whoTxt(x.v)));
    if(x.kids&&isOpen){const ks=el('div','kids');x.kids.forEach(kd=>{const r=el('div','kid'),t=el('div','kt');t.append(el('span',null,KL[kd.k]),el('strong',null,fmt(kd.t)));r.append(t,el('div','ks',whoTxt(kd.v)));ks.append(r)});it.append(ks)}
    card.append(it)});
  v.append(card);

  card=sec('حسب الشهر','اضغط على الشهر لعرض عملياته');
  const inc={};S.inc.forEach(e=>{const k=e.date?e.date.slice(0,7):'';inc[k]=(inc[k]||0)+(+e.amount||0)});
  const ks=[...new Set([...Object.keys(mon),...Object.keys(inc)])].sort((a,b)=>!a?1:!b?-1:b.localeCompare(a));
  const hd=el('div','mh3');['الشهر','مصروفات','مبيعات',''].forEach(t=>hd.append(el('span',null,t)));card.append(hd);
  ks.forEach(k=>{
    const m=mon[k]||zero(),tot=vsum(m),open=S.open.has(k);
    const item=el('div','mitem'),b=el('button','mrow3');b.type='button';b.setAttribute('aria-expanded',open);
    b.append(el('b',null,monthName(k)),el('span',null,fmt(tot)),el('span','in',fmt(inc[k]||0)));
    const ch=el('span','chev');ch.innerHTML=IC.chev;b.append(ch);
    b.onclick=()=>{open?S.open.delete(k):S.open.add(k);render()};
    item.append(b);if(open){const o=el('div','mops');o.append(monthOps(k));item.append(o)}
    card.append(item)});
  v.append(card);
  if(MEM.length>1)v.append(el('p','note','تحتسب التسوية ما دفعه كل شريك من ماله الخاص وما سحبه من الصندوق، ويتحمل كل شريك نصيبه حسب حصته.'));return v;
}
export function boxView(){
  const v=el('div'),c=calc(),card=sec('حركة الصندوق','الرصيد '+fmt(c.box)),g=el('div','pc3');
  [['مبيعات','+'+fmt(c.R[BOX]),'k-in'],['مصروفات','−'+fmt(c.P[BOX]),'k-out'],[solo()?'سحوبات شخصية':'سحوبات','−'+fmt(c.wt),'k-wd']].forEach(([l,x,k])=>{const p=el('div','pc '+k);p.append(el('div','tl',l),el('div','bv',x));g.append(p)});
  card.append(g);v.append(card);
  {const ch=el('div','chips');[['all','الكل'],['inc','مبيعات'],['exp','مصروفات'],['wd',solo()?'سحوبات شخصية':'سحوبات']].forEach(([k,t])=>{const b=el('button','chip',t);b.type='button';b.setAttribute('aria-pressed',String((S.bflt||'all')===k));b.onclick=()=>{S.bflt=k;render()};ch.append(b)});v.append(ch)}
  const all=[...S.inc.map(e=>({e,type:'inc'})),...S.exp.filter(e=>e.payer===BOX).map(e=>({e,type:'exp'})),...S.wd.map(e=>({e,type:'wd'}))].filter(x=>(S.bflt||'all')==='all'||x.type===S.bflt).sort((x,y)=>newer(x.e,y.e));
  const allB=bundle(all,x=>x.e,(b,x)=>({e:b,type:x.type}));
  if(!(S.loaded.exp&&S.loaded.inc&&S.loaded.wd))v.append(el('div','empty','جارٍ التحميل…'));
  else if(!all.length)v.append(emptyArt('trough','الصندوق فارغ',solo()?'تُضاف المبيعات إلى الصندوق، ويُخصم منه ما تسحبه إلى مالك الخاص.':'تُضاف المبيعات إلى الصندوق، وتُخصم منه السحوبات.'));
  else{v.append(el('div','grp',nMov(allB.length)));v.append(rows(allB,({e,type})=>row(e,type,true,true),'box'))}
  return v;
}
// العمليات اللي انرسمت قبل: الجديدة بس تلمع لحظة. ومع خروجك من الحساب ترجع من الصفر
let seen=null;const NUMS=['#cashV','#cashIn','#cashOut','#tExp','#tInc','#tMon'];
export function render(){
  if(!(S.loaded.exp&&S.loaded.inc&&S.loaded.wd))seen=null;
  {const g=S.tab+'|'+S.flt+'|'+S.bflt;if(g!==sig){sig=g;resetRows()}}
  const ns=NUMS.map($),old=ns.map(n=>n.textContent);renderDash();
  cashSpark();
  // رقم تغير وأنت تشوفه: يتحرك
  if(seen)ns.forEach((n,i)=>{if(n.textContent!==old[i])roll(n)});
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===S.tab));
  const vw=S.tab==='sum'?summary():S.tab==='box'?boxView():S.tab==='cr'?creditView():list(S.tab);
  if(S.tab==='sum')vw.append(backupCard('export'));
  $('#view').replaceChildren(vw);
  if(S.loaded.exp&&S.loaded.inc&&S.loaded.wd)seen=new Set([S.exp,S.inc,S.wd].flatMap(a=>a.flatMap(e=>e.bill?[e.id,'bill:'+e.bill]:[e.id])));
  if(typeof renderHerd==='function')renderHerd();
}
// خط رصيد الصندوق في بطاقة الرصيد: الرصيد في نهاية كل شهر من آخر 8 أشهر (عرض فقط)
export function boxSeries(n=8){if(!(S.loaded.exp&&S.loaded.inc&&S.loaded.wd))return [];
  const mv=[];S.inc.forEach(e=>mv.push([(e.date||'').slice(0,7),+e.amount||0]));S.exp.forEach(e=>{if(e.payer===BOX)mv.push([(e.date||'').slice(0,7),-(+e.amount||0)])});S.wd.forEach(e=>mv.push([(e.date||'').slice(0,7),-(+e.amount||0)]));
  const ks=mv.map(x=>x[0]).filter(k=>/^\d{4}-\d\d$/.test(k)).sort();if(!ks.length)return [];
  const d=new Date(),out=[];for(let i=n-1;i>=0;i--){const x=new Date(d.getFullYear(),d.getMonth()-i,1),k=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0');if(k<ks[0])continue;out.push(mv.reduce((s,[m,a])=>m&&m<=k?s+a:s,0))}
  return out.length>=2?out:[]}
function cashSpark(){const c=document.querySelector('#fin .cash');if(!c)return;const vs=boxSeries();let s=c.querySelector('svg.spk');
  if(vs.length<2){if(s)s.remove();return}const nw=spark(vs);if(s&&s.dataset.k===nw.dataset.k)return;
  if(s)s.replaceWith(nw);else{const v=c.querySelector('.v');(v||c).after(nw)}
  if(document.body.dataset.sec==='fin')sparkPlay(nw,s?0:250);else nw.classList.add('live')}
// يرجع false إذا المستخدم ألغى المشاركة (مو خطأ، فما نطلع له رسالة)
export async function saveFile(blob,fn){
  const file=new File([blob],fn,{type:blob.type});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:fn});return true}
    catch(e){if(e&&e.name==='AbortError')return false;
      // الآيفون يرفض المشاركة إذا طال التجهيز بعد الضغطة، فننزّل الملف بدلها
      if(!(e&&e.name==='NotAllowedError'))throw e}}
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=fn;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return true
}
export function backupCard(only){
  const c=el('div','card');c.id='backupCard';c.style.padding='14px';
  c.innerHTML='<div style="font-weight:700;margin-bottom:4px">النسخ الاحتياطي</div><div style="color:var(--mute);font-size:calc(14px*var(--fs,1));margin-bottom:12px;line-height:1.6">نزّل نسخة كاملة من بياناتك واحتفظ بها، ويمكنك استرجاعها عند الحاجة.</div><div style="display:flex;gap:8px"><button id="bk" class="bkb">⬇ نسخة احتياطية</button><button id="rs" class="bkb">⬆ استرجاع</button></div><button id="xl" class="bkb" style="width:100%;margin-top:8px">📊 تنزيل البيانات بصيغة إكسل</button><button id="pdf" class="bkb" style="width:100%;margin-top:8px">📄 تصدير PDF</button><input type="file" id="rf" accept=".json,application/json" hidden><div id="bkm" style="font-size:calc(14px*var(--fs,1));margin-top:10px;min-height:16px"></div>';
  const m=c.querySelector('#bkm'),say=(t,bad)=>{window.__bk=[t,bad];m.textContent=t;m.style.color=bad?'var(--bad)':'var(--mute)'};if(window.__bk)say(window.__bk[0],window.__bk[1]);
  c.querySelector('#bk').onclick=async()=>{
    try{const d={app:'maraah',version:1,date:new Date().toISOString(),expenses:S.exp,income:S.inc,withdrawals:S.wd,credits:S.cr||[],animals:H.an,groups:H.gr,health:H.he,breeding:H.br,weights:H.wt,items:H.it,feedlog:H.fl||[]};
      // صور الرؤوس في سجل مستقل: تنزل مع النسخة بس
      try{d.photos=(await fc('photos').get()).docs.map(x=>({id:x.id,...x.data()}))}catch(e){}
      if(await saveFile(new Blob([JSON.stringify(d,(k,v)=>k==='u'?undefined:v)],{type:'application/json'}),'نسخة_'+fnm()+'_'+ymd(new Date())+'.json'))say('تم تجهيز النسخة.')}
    catch(e){if(!(e&&e.name==='AbortError'))say('تعذّر الحفظ. تحقق من الاتصال ثم أعد المحاولة.',1)}};
  c.querySelector('#xl').onclick=doExcel;c.querySelector('#pdf').onclick=()=>pdfPicker(say);const rf=c.querySelector('#rf');c.querySelector('#rs').onclick=()=>rf.click();
  if(only==='export'){c.firstElementChild.textContent='التصدير';c.children[1].textContent='نزّل حساباتك بصيغة إكسل أو PDF.';['#bk','#rs'].forEach(x=>{const e=c.querySelector(x);if(e)e.style.display='none'})}
  if(only==='backup'){c.firstElementChild.style.display='none';['#xl','#pdf'].forEach(x=>{const e=c.querySelector(x);if(e)e.style.display='none'});c.style.boxShadow='none';c.style.border='0';c.style.padding='0'}
  rf.onchange=async()=>{
    const f=rf.files[0];rf.value='';if(!f)return;
    try{const d=JSON.parse(await f.text());
      if(d.app!=='maraah'||!Array.isArray(d.expenses)||!Array.isArray(d.income)||!Array.isArray(d.withdrawals))throw 0;
      const n=d.expenses.length+d.income.length+d.withdrawals.length+(d.credits||[]).length+['animals','groups','health','breeding','weights','items','feedlog'].reduce((x,k)=>x+(d[k]||[]).length,0);
      if(!await ask('استرجاع '+n+' عملية من النسخة؟ \n\nتنبيه: أي عملية موجودة بالمعرّف نفسه ستعود إلى قيمتها في النسخة، وسيُفقد أي تعديل أجريته عليها بعد تاريخ النسخة. لن يُحذف شيء.'))return;
      say('جارٍ الاسترجاع…');
      const ops=[];for(const [col,arr] of [['expenses',d.expenses],['income',d.income],['withdrawals',d.withdrawals],['credits',d.credits||[]],['animals',d.animals||[]],['groups',d.groups||[]],['health',d.health||[]],['breeding',d.breeding||[]],['weights',d.weights||[]],['items',d.items||[]],['feedlog',d.feedlog||[]],['photos',d.photos||[]]])arr.forEach(o=>{const {id,...rest}=o;if(BOXALIAS.includes(rest.payer))rest.payer=BOX;if(id)ops.push([col,id,rest])});
      for(let i=0;i<ops.length;i+=400){const b=fs.batch();ops.slice(i,i+400).forEach(([col,id,x])=>b.set(fc(col).doc(id),stamp(col,x)));const lt=lastDoc(ops.slice(i,i+400).map(o=>o[0]));if(lt)b.set(lastRef(),lt,{merge:true});await b.commit()}
      localApply(ops);
      say('تم الاسترجاع ✓')}
    catch(e){say('الملف ليس نسخة احتياطية صالحة، ولم يتم الاسترجاع.',1)}};
  return c;
}
__fx.push(()=>{document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{if(S.tab===b.dataset.t)return;S.tab=b.dataset.t;render();rise($('#view'));enter($('#view'))});});
// تحديثات قاعدة البيانات تجي ورا بعض، فنجمعها في رسمة وحدة. والمالية ما تنرسم إلا وهي مفتوحة (setSec يرسمها إذا فتحتها)
let lt=0;
export function liveRender(){if(!lt)lt=setTimeout(()=>{lt=0;liveNow()},30)}
const paintNow=()=>document.body.dataset.sec==='herd'?renderHerd():render();
function liveNow(){const a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')&&a.type!=='file'&&!(typeof sheet!=='undefined'&&sheet.contains(a))&&document.body.contains(a)){if(!a.__rr){a.__rr=1;a.addEventListener('blur',()=>{a.__rr=0;setTimeout(paintNow,0)},{once:true})}return}paintNow()}

export function init_finance_view() { __fx.forEach(f => f()); }
