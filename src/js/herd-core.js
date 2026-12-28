import { $, FARM, IC, MEM, PIDS, S, WHO, db, el, fmt, nHd, num, payQ, pl, pn, splitAmt, store, toast, why, ask, solo } from './partners.js';
import { SYNCED, auth, fc, goneDoc, goneRef, lastDoc, lastRef, stamp } from './firebase.js';
import { localApply } from './data-sync.js';
import { renderHerd, setSec } from './herd-ui.js';
import { openGroupForm, openGroups, openHealth, openSale, openWeights } from './herd-ops.js';
import { closeSheet, nextSheet, showSheet } from './sheets.js';
import { iconize, svgOf } from './icons.js';
import { openList } from './lists.js';
import { openSmart } from './smart-entry.js';
import { openBatch } from './batch.js';
import { openAnimalPage, openBreeding } from './herd-features.js';
import { openCredit } from './credits.js';
import { openForm } from './forms.js';
import { esc } from './export.js';
import { agMid, ageClassField, colorChips } from './herd-extra.js';
import { breedPick, listField } from './lists.js';
import { pushBye } from './push.js';
import { stepper } from './flair.js';

const __fx = [];
/* ---- data (Firebase) ---- */
/* ===================== إدارة الحلال ===================== */
export const H={an:[],gr:[],he:[],br:[],wt:[],it:[],fl:[],loaded:{an:false,gr:false,he:false,br:false,wt:false,it:false,fl:false}};
export const HC={an:'animals',gr:'groups',he:'health',br:'breeding',wt:'weights',it:'items',fl:'feedlog'};
export const HS={page:'home',tab:'flock',q:'',st:'موجود',sex:'all',grp:'all',hk:'all',sp:'all'};
export const pad2=n=>String(n).padStart(2,'0');
export const ymd=d=>d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());
export const today=()=>ymd(new Date());
export const pd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
export const addDays=(s,n)=>{const x=pd(s||today());x.setDate(x.getDate()+n);return ymd(x)};
export const dayDiff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
export const nid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
export const GEST=150;
export const HKINDS=[['تطعيم','💉'],['علاج','💊'],['تجريع','🧪'],['فحص','🩺'],['مرض','🤒'],['أخرى','📌']];
export const HKI=Object.fromEntries(HKINDS);
export const SXI={'ذكر':'♂','أنثى':'♀'};
export const ART={sheep:'<svg viewBox="4 8 52 38" aria-hidden="true"><g fill="none" stroke="#1F2A1E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path fill="#E3E9F1" d="M20 20c-1-4 3-7 6-5 1-4 7-5 9-1 2-3 8-3 9 1 4-1 7 3 5 6 3 2 2 7-2 8 0 4-4 6-7 4-2 3-7 3-9 0-3 2-8 1-8-3-4 0-6-4-3-7z"/><path fill="#4F6D8F" d="M20 23c-2-3-7-3-9 0-2 3-2 7 1 8 3 1 6-1 7-3z"/><path d="M14 22.5l-4-2M26 35v8M31 35v8M42 35v8M47 34v9"/></g></svg>',goat:'<svg viewBox="6 6 50 44" aria-hidden="true"><g fill="none" stroke="#1F2A1E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path fill="#EFE2EA" d="M23 24c5-2 17-2 23 0 3 1 4 5 3 8-1 3-4 4-8 4H27c-4 0-6-2-6-6 0-3 1-5 2-6z"/><path fill="#EFE2EA" d="M24 25l-6-9c-1-2-4-2-6-1l-3 3c-1 2 0 3 2 4l5 1 2 5z"/><path stroke="#8A5A7A" d="M16 15c1-4 4-6 8-6"/><path d="M10 21c-1 3 0 6 2 7M13 16.5l-3-1M49 26l3-4M27 36v12M31 36v12M42 36v12M46 35v13"/></g></svg>',camel:'<svg viewBox="8 6 62 58" aria-hidden="true"><g fill="none" stroke="#1F2A1E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path fill="#F1E0C2" d="M30 41c-3-9 2-17 10-19 4-6 10-6 13 0 4-1 8 2 9 7 2 5 1 10-2 12-4 2-27 3-30 0z"/><path fill="#F1E0C2" d="M32 36c-3-3-5-9-7-16-1-4-3-7-7-7h-5c-2 0-3 2-2 3l4 2c2 1 3 2 3 4l3 12c1 3 3 5 5 6z"/><path d="M14 13l-1-3M34 41v20M39 42v19M55 42v19M60 41v20M62 30l4 6"/></g></svg>',fence:'<svg viewBox="0 2 54 42" aria-hidden="true"><g fill="none" stroke="#1F2A1E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path fill="#E6D3B8" d="M4 10l3-4 3 4v30H4zM24 10l3-4 3 4v30h-6zM44 10l3-4 3 4v30h-6z"/><path d="M10 18h14M30 18h14M10 30h14M30 30h14M1 40h52"/></g></svg>',hay:'<svg viewBox="0 2 34 22" aria-hidden="true"><g fill="none" stroke="#1F2A1E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="30" height="18" rx="3" fill="#E9CF8A"/><path d="M12 4v18M22 4v18M5 9h4M15 14h4M25 9h4M6 18h3M26 18h3"/></g></svg>',sack:'<svg viewBox="4 2 26 28" aria-hidden="true"><g fill="none" stroke="#1F2A1E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path fill="#E8DFC9" d="M8 6c4-2 14-2 18 0l-2 3c3 4 4 10 3 15-1 3-4 4-10 4S8 27 7 24c-1-5 0-11 3-15z"/><path d="M10 9h14M13 18c2-2 6-2 8 0"/></g></svg>',trough:'<svg viewBox="0 3 38 23" aria-hidden="true"><g fill="none" stroke="#1F2A1E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path fill="#BFD7E6" d="M2 6h34l-4 12H6z"/><path d="M8 18v6M30 18v6M6 10c4 2 8-2 12 0s8-2 12 0"/></g></svg>'};
__fx.push(()=>{ART.sheep='<span class="emo">🐑</span>';__fx.push(()=>{});ART.goat='<span class="emo">🐐</span>';__fx.push(()=>{});ART.camel='<span class="emo">🐪</span>';});
export const SPECIES=[['غنم','sheep','--sheep'],['ماعز','goat','--goat'],['إبل','camel','--camel']];
export const SPK=Object.fromEntries(SPECIES.map(x=>[x[0],x[1]]));
export const farmSp=()=>{const a=FARM&&Array.isArray(FARM.species)?FARM.species.filter(k=>SPK[k]):[];return a.length?a:['غنم']};
export const spOf=a=>(a&&SPK[a.species])?a.species:farmSp()[0];
export const spArt=k=>ART[SPK[k]||'sheep'];
export const gestOf=id=>spOf(aById(id))==='إبل'?390:GEST;
export function emptyArt(kind,title,text){const d=el('div','empty art');d.innerHTML=ART[kind]||'';d.append(el('b',null,title));if(text)d.append(document.createTextNode(text));return d}
export function spPick(box,cur,multi,onChange){box.replaceChildren();box.classList.add('spc');SPECIES.forEach(([k,id,cv])=>{const b=document.createElement('button');b.type='button';b.style.setProperty('--sp','var('+cv+')');b.innerHTML=ART[id];b.append(document.createTextNode(k));b.setAttribute('aria-pressed',String(multi?cur.includes(k):cur[0]===k));b.onclick=()=>{let n;if(multi){n=cur.includes(k)?cur.filter(x=>x!==k):[...cur,k];if(!n.length)return}else n=[k];cur.splice(0,cur.length,...n);spPick(box,cur,multi,onChange);onChange&&onChange(cur)};box.append(b)})}
export function arN(n,one,two,few,many){n=+n;if(n===1)return one;if(n===2)return two;return n+' '+(n>=3&&n<=10?few:many)}
export function nMon(m){return arN(m,'شهر','شهرين','أشهر','شهر')}
export function nYr(y){return arN(y,'سنة','سنتين','سنوات','سنة')}
export function nDay(d){return arN(d,'يوم','يومين','أيام','يومًا')}
export function ageStr(b){if(!b)return 'العمر غير معروف';const d=dayDiff(b,today());if(d<0)return 'غير معروف';if(d===0)return 'مولود اليوم';if(d<30)return nDay(d);const m=Math.floor(d/30.4);if(m<24)return nMon(m);const y=Math.floor(m/12),r=m%12;return nYr(y)+(r?' و'+nMon(r):'')}
export const aById=id=>H.an.find(a=>a.id===id);
export const gById=id=>H.gr.find(g=>g.id===id);
export const weanDays=a=>spOf(a)==='إبل'?(+(FARM&&FARM.weanCamel)||300):(+(FARM&&FARM.weanDays)||60);
export const weanDate=a=>a&&a.birth?addDays(a.birth,weanDays(a)):'';
// يحتاج فطام: موجود، له تاريخ ولادة، ما انفطم، وموعده خلال أسبوع أو فات
export function weanLeft(a){if(!a||a.status!=='موجود'||!a.birth||a.weanedAt)return null;const d=dayDiff(today(),weanDate(a));return d<-30?null:d} // اللي فات موعده بأكثر من شهر نعتبره انفطم
export function weanList(){return alive().filter(a=>{const d=weanLeft(a);return d!==null&&d<=7})}
export async function openWean(a,back){if(!a)return;if(!await ask('تم فطام '+alabel(a)+'؟'))return;
  try{await commit([['animals',a.id,{weanedAt:today()},true]]);toast('تم تسجيل الفطام ✓');if(back)setTimeout(back,80)}catch(x){toast(why(x&&x.code),1)}}
export const alabel=a=>a?((a.tag?'#'+a.tag+(a.color?' '+a.color:''):'بدون رقم')+(a.name?'، '+a.name:'')):'غير معروف';
export const gname=id=>{const g=gById(id);return g?g.name:'بدون حظيرة'};
export function lastWeights(){const m={};H.wt.slice().sort((x,y)=>(x.date||'').localeCompare(y.date||'')||(x.createdAt||0)-(y.createdAt||0)).forEach(w=>{(m[w.animalId]=m[w.animalId]||[]).push(w)});return m}
export const alive=()=>H.an.filter(a=>a.status==='موجود');
export const pregOf=id=>H.br.find(b=>b.femaleId===id&&b.status==='حامل');
export function dbw(){if(!db)throw {code:'unavailable'};return db}
export async function commit(ops){ // ops: [col,id,data,merge?] or [col,id,null] for delete
  const d=dbw();
  const ps=[];
  // كل كتابة تحمل وقت الخادم (stamp)، وكل حذف يترك أثر في _gone. 200 عملية بالدفعة لأن الحذف صار عمليتين
  for(let i=0;i<ops.length;i+=200){const b=d.batch();ops.slice(i,i+200).forEach(([c,id,x,mg])=>{const r=fc(c).doc(id);if(x===null){b.delete(r);if(SYNCED.includes(c))b.set(goneRef(c,id),goneDoc(c,id))}else if(mg)b.set(r,stamp(c,x),{merge:true});else b.set(r,stamp(c,x))});
    const lt=lastDoc(ops.slice(i,i+200).flatMap(([c,,x])=>x===null?[c,'_gone']:[c]));if(lt)b.set(lastRef(),lt,{merge:true});ps.push(b.commit())}
  localApply(ops);
  // لا ننتظر تأكيد السيرفر: الكتابة تنحفظ محلياً فوراً وتتزامن لما يرجع الاتصال
  Promise.all(ps).catch(x=>toast(why(x&&x.code),1));
}

/* ---------- section switch ---------- */
__fx.push(()=>{document.querySelectorAll('#bnav button').forEach(b=>b.onclick=()=>setSec(b.dataset.s));});
__fx.push(()=>{$('#hTheme').onclick=()=>setSec('more');});
__fx.push(()=>{$('#hOut').onclick=async ()=>{if(await ask('تسجيل الخروج؟')){await pushBye();auth.signOut()}};});

/* ---------- header stats + alerts ---------- */
export function targetLabel(h){const t=h.target||{};if(t.t==='all')return 'كل القطيع';if(t.t==='group')return 'حظيرة '+gname(t.id);const ids=t.ids||[];if(ids.length===1)return alabel(aById(ids[0]));return nHd(ids.length)}
__fx.push(()=>{document.querySelectorAll('#hTabs button').forEach(b=>b.onclick=()=>{HS.tab=b.dataset.t;renderHerd()});});

/* ---------- flock ---------- */
export function chipRow(items,cur,on,cls){const r=el('div','hs');items.forEach(([k,t])=>{const c=el('button','chip'+(cls?' '+cls:''),t);c.type='button';c.setAttribute('aria-pressed',String(cur===k));c.onclick=()=>on(k);r.append(c)});return r}
export function flockView(){
  const v=el('div');
  const s=el('input','hsr');s.type='text';s.placeholder='ابحث برقم الوسم أو الاسم أو السلالة';s.value=HS.q;s.setAttribute('enterkeyhint','search');
  s.oninput=()=>{HS.q=s.value;const p=s.selectionStart;paintFlock(list);};
  v.append(s);
  v.append((()=>{const ks=[...new Set([...farmSp(),...H.an.map(spOf)])];if(ks.length<2)return el('span');const r=chipRow([['all','كل الأنواع'],...ks.map(k=>[k,k])],HS.sp,k=>{HS.sp=k;renderHerd()});r.querySelectorAll('.chip').forEach((c,i)=>{if(i){const s=el('span','si');s.innerHTML=spArt(ks[i-1]);c.prepend(s)}});return r})());
  v.append(chipRow([['موجود','الموجود'],['all','الكل'],['مباع','مباع'],['نافق','نافق'],['مذبوح','مذبوح']],HS.st,k=>{HS.st=k;renderHerd()}));
  v.append(chipRow([['all','الذكور والإناث'],['ذكر','♂ ذكور'],['أنثى','♀ إناث']],HS.sex,k=>{HS.sex=k;renderHerd()}));
  const gs=[['all','كل الحظائر'],...H.gr.map(g=>[g.id,g.name+(g.count?'، '+g.count:'')]),['none','بدون حظيرة']];
  const gr=chipRow(gs,HS.grp,k=>{HS.grp=k;renderHerd()});
  const mg=el('button','chip','⚙ الحظائر');mg.type='button';mg.onclick=openGroups;gr.append(mg);v.append(gr);
  const list=el('div');v.append(list);paintFlock(list);return v;
}
export function paintFlock(box){
  box.replaceChildren();const q=(HS.q||'').trim();
  let arr=H.an.filter(a=>(HS.sp==='all'||spOf(a)===HS.sp)&&(HS.st==='all'||a.status===HS.st)&&(HS.sex==='all'||a.sex===HS.sex)&&(HS.grp==='all'||(HS.grp==='none'?!a.groupId:a.groupId===HS.grp))&&(!q||[a.tag,a.name,a.breed,a.note].some(x=>x&&String(x).includes(q))));
  arr.sort((x,y)=>String(x.tag||'').localeCompare(String(y.tag||''),undefined,{numeric:true})||(x.createdAt||0)-(y.createdAt||0));
  if(HS.st==='موجود'||HS.st==='all'){H.gr.filter(g=>g.count>0&&(HS.grp==='all'||HS.grp===g.id)&&HS.sex==='all'&&!q).forEach(g=>{const r=el('div','row');r.append(el('div','ic','🐑'));const mn=el('button','main');mn.type='button';mn.append(el('div','d',nHd(g.count)+' بدون أرقام'),el('div','m','حظيرة '+g.name));mn.onclick=()=>openGroupForm(g);r.append(mn);box.append(r)})}
  if(!arr.length&&!box.children.length){box.append(H.an.length?el('div','empty','لا توجد نتائج.'):emptyArt(SPK[farmSp()[0]],'لم تسجّل أي حلال بعد','اضغط + وسجّل أول عملية شراء، أو سجّل الحلال الموجود لديك.'));return}
  if(arr.length)box.append(el('div','grp',nHd(arr.length)));
  const lw=lastWeights();
  arr.forEach(a=>{
    const r=el('div','row'),ic=el('div','ic');ic.innerHTML=spArt(spOf(a));r.append(ic);
    const mn=el('button','main');mn.type='button';
    mn.append(el('div','d',alabel(a)));
    const m=el('div','m');m.append(el('span','tag '+(a.sex==='ذكر'?'ml':'fm'),a.sex||'—'));
    const st=a.status==='موجود'?(pregOf(a.id)?['warn','حامل']:null):[a.status==='مباع'?'mu':'bad',a.status];
    if(st)m.append(el('span','tag '+st[0],st[1]));
    m.append(document.createTextNode((a.breed?a.breed+'، ':'')+ageStr(a.birth)+(a.groupId?'، '+gname(a.groupId):'')));mn.append(m);
    mn.onclick=()=>openAnimalPage(a.id);r.append(mn);
    const w=lw[a.id];if(w)r.append(el('div','a',w[w.length-1].kg+' كجم'));
    box.append(r)});
}

/* ---------- small UI kits ---------- */
export function mkSheet(title,html){const f=el('div');f.innerHTML='<div class="shh"><h3></h3><button class="x" type="button" aria-label="إغلاق">'+IC.x+'</button></div>'+html;iconize(f);f.querySelector('h3').textContent=title;f.querySelector('.x').onclick=closeSheet;return f}
export function chipsInto(box,items,isOn,pick){box.replaceChildren();items.forEach(([k,t])=>{const b=el('button','chip',t);b.type='button';b.setAttribute('aria-pressed',String(isOn(k)));b.onclick=()=>pick(k);box.append(b)})}
export const byTag=a=>a.slice().sort((x,y)=>!x.tag-!y.tag||String(x.tag||'').localeCompare(String(y.tag||''),undefined,{numeric:true})); // الأصغر أول، وبدون رقم آخر شي
export function payerPick(box,st,withBoth){const lb=box.previousElementSibling;if(lb&&lb.tagName==='LABEL'&&/مين دفع|الدافع/.test(lb.textContent))lb.textContent=payQ();return listField(box,{title:payQ(),items:()=>[...WHO().map(k=>({id:k,label:pl(k)})),...(withBoth&&MEM.length>1?[{id:'ALL',label:MEM.length===2?'الاثنين حسب الحصص':'كل الشركاء حسب الحصص'}]:[])],get:()=>st.payer==='AN'?'ALL':st.payer,set:k=>{st.payer=k}})}
export function payerList(p){return p==='AN'||p==='ALL'?PIDS():[p]}
export const val=(f,s)=>f.querySelector(s).value.trim();
export function breedList(){return [...new Set(H.an.map(a=>a.breed).filter(Boolean))]}
export function groupChips(box,st){return listField(box,{title:'الحظيرة',items:()=>H.gr.map(g=>({id:g.id,label:g.name})),get:()=>st.grp||'',set:k=>{st.grp=k},all:'بدون حظيرة'})}

/* ---------- add menu ---------- */
export async function herdAddMenu(){
  const M=[['buy','شراء حلال','يسجّل الرؤوس ويضيف المصروف إلى المالية تلقائياً','cart',()=>openAddAnimals('buy')],
   ['have','تسجيل حلال موجود','رؤوس لديك مسبقاً دون مصروف','sheep',()=>openAddAnimals('have')],
   ['sale','بيع حلال','يسجّل البيع ويضيف الدخل إلى المالية','coin',()=>openSale([])],
   ['hea','تطعيم / علاج','مع تكلفة اختيارية وموعد قادم','syringe',()=>openHealth()],
   ['bat','تطعيمات دفعة واحدة','أكثر من تطعيم أو علاج في مرة واحدة','clip',()=>openBatch()],
   ['wa','لصق من الواتساب','يقرأ الرسالة ويملأ النموذج تلقائياً','paste',()=>openSmart()],
   ['br','تسجيل تزاوج','الحمل وموعد الولادة المتوقعة','rings',()=>openBreeding()],
   ['wt','تسجيل أوزان','أوزان عدة رؤوس دفعة واحدة','scale',()=>openWeights()]];
  const v=await openList({title:'إضافة',menu:true,items:M.map(([id,label,sub,i])=>({id,label,sub,icon:svgOf(i)}))}),m=M.find(x=>x[0]===v);if(m)m[4]();
}
__fx.push(()=>{$('#add').onclick=()=>{if(document.body.dataset.sec==='herd')herdAddMenu();else if(S.tab==='cr')openCredit();else openForm(S.tab==='inc'||S.tab==='box'?'inc':'exp')};});
// زر + يختفي وأنت نازل ويرجع إذا طلعت، والقفزات (فتح صفحة أو رجوع) ترجّعه
__fx.push(()=>{let y0=0;const c=document.body.classList;addEventListener('scroll',()=>{const y=scrollY,d=y-y0,end=document.documentElement.scrollHeight-innerHeight;
  if(y<40||Math.abs(d)>innerHeight/2)c.remove('fabhide');else if(Math.abs(d)<8)return;else if(d>0)c.add('fabhide');else if(y<end-4)c.remove('fabhide');y0=y},{passive:true})});

/* ---------- add animals (buy / existing) ---------- */
// أول 8 أرقام فاضية (ما يستخدمها راس موجود بنفس اللون)
export function freeNums(color){const cn=c=>String(c||'').replace(/[أإآ]/g,'ا').trim(),k=cn(color),used=new Set(H.an.filter(a=>a.status==='موجود'&&cn(a.color)===k).map(a=>String(a.tag)));const o=[];for(let i=1;o.length<8&&i<5000;i++)if(!used.has(String(i)))o.push(i);return 'أرقام متاحة'+(color?' للون '+color:' بدون لون')+': '+o.join('، ')}
export function openAddAnimals(mode){
  const st={mode,sex:'أنثى',pm:'tot',payer:store('who')&&WHO().includes(store('who'))?store('who'):'',grp:'',countOnly:false};
  const f=mkSheet(mode==='buy'?'شراء حلال':'تسجيل حلال موجود',`
<div class="seg" id="md"><button type="button" data-m="buy">🛒 شراء جديد</button><button type="button" data-m="have">موجود عندي</button></div>
<div id="spw"><label>النوع</label><div id="spk"></div></div>
<div class="row2"><div><label for="n">عدد الرؤوس</label><input id="n" type="text" inputmode="numeric" value="1" size="1"></div><div><label>الجنس</label><div class="seg" id="sx"><button type="button" data-s="أنثى">أنثى</button><button type="button" data-s="ذكر">ذكر</button></div></div></div>
<label for="br">السلالة</label><input id="br" type="text" list="brl" placeholder="مثال: بربري، نعيمي" size="1"><datalist id="brl"></datalist>
<label for="tg">أرقام الوسم <small>(اختياري، افصل بينها بمسافة أو سطر)</small></label><textarea id="tg" class="hsr" placeholder="101 102 103"></textarea>
<div class="hint" id="fr" style="text-align:right"></div><label>لون الوسم</label><div id="tcl"></div>
<div id="t2w"><label for="t2">الرقم الثانوي <small>(اختياري، مثل رقم الوزارة)</small></label><input id="t2" type="text" size="1" placeholder="Ma-123456" dir="ltr"></div>
<label for="bd">تاريخ الولادة <small>(اختياري)</small></label><input id="bd" type="date"><div id="acb"></div>
<label for="dt" id="dtl">التاريخ</label><input id="dt" type="date">
<label>الحظيرة</label><div class="chips" id="gp"></div>
<label class="cnt" style="display:flex;align-items:center;gap:8px"><input id="co" type="checkbox" style="width:20px;height:20px;accent-color:var(--acc)"> سجّلها عدداً فقط دون أرقام (تُضاف إلى عدد الحظيرة)</label>
<div id="fin"><div class="seg" id="pm"><button type="button" data-p="tot">السعر الإجمالي</button><button type="button" data-p="head">سعر الرأس</button></div>
<label for="am" id="aml">المبلغ</label><input id="am" class="big-in" type="text" inputmode="decimal" placeholder="0" size="1"><div class="hint" id="ah"></div>
<label>الدافع</label><div class="chips" id="py"></div></div>
<div id="srw"><label for="sr">مصدر الرؤوس <small>(اختياري)</small></label><input id="sr" type="text" size="1" list="srl" placeholder="من السوق / من مراح فلان"><datalist id="srl"><option value="من السوق"><option value="من مراح"></datalist></div><label for="nt">ملاحظة</label><input id="nt" type="text" size="1" placeholder="مثال: من مزرعة فلان">
<div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>`);
  const q=s=>f.querySelector(s);q('#dt').value=today();
  q('#brl').innerHTML=breedList().map(b=>'<option value="'+esc(b)+'">').join('');
  st.sp=[farmSp()[0]];st.ac='';st.color='';const acf=()=>ageClassField(q('#acb'),st,q('#bd'),()=>st.sp[0]);if(farmSp().length>1)spPick(q('#spk'),st.sp,false,()=>{st.ac='';acf()});else q('#spw').style.display='none';colorChips(q('#tcl'),st);q('#bd').onchange=acf;acf();
  const paint=()=>{q('#md').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===st.mode)));
    q('#sx').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===st.sex)));
    q('#pm').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.p===st.pm)));
    q('#fin').style.display=st.mode==='buy'?'block':'none';q('#srw').style.display=st.mode==='buy'?'':'none';q('#fr').textContent=freeNums(st.color);
    const tags=q('#tg').value.split(/[\s,،;]+/).filter(Boolean);const n=tags.length||Math.max(1,Math.floor(num(q('#n').value))||1);
    const a=num(q('#am').value);q('#aml').textContent=st.pm==='head'?'سعر الرأس الواحد':'المبلغ الإجمالي';
    q('#ah').textContent=a>0?(st.pm==='head'?'الإجمالي '+fmt(a*n)+' لـ '+nHd(n):'سعر الرأس '+fmt(a/n)+' (لـ '+n+' رأس)'):'';
    if(tags.length)q('#n').value=tags.length;
    q('#t2w').style.display=n===1?'':'none';q('#dtl').textContent=st.mode==='buy'?'تاريخ الشراء':'تاريخ التسجيل';
    q('#co').parentNode.style.display=''};
  q('#md').querySelectorAll('button').forEach(b=>b.onclick=()=>{st.mode=b.dataset.m;paint()});
  q('#sx').querySelectorAll('button').forEach(b=>b.onclick=()=>{st.sex=b.dataset.s;paint()});
  q('#pm').querySelectorAll('button').forEach(b=>b.onclick=()=>{st.pm=b.dataset.p;paint()});
  ['#n','#am','#tg'].forEach(s=>q(s).oninput=paint);stepper(q('#n'),1);
  breedPick(q('#br'),()=>st.sp[0]);groupChips(q('#gp'),st);payerPick(q('#py'),st,true);paint();
  q('#sv').onclick=async()=>{
    const er=q('#er');er.textContent='';
    const tags=q('#tg').value.split(/[\s,،;]+/).filter(Boolean);
    const n=tags.length||Math.floor(num(q('#n').value))||0;
    if(n<1||n>200){er.textContent='اكتب عدد الرؤوس (من 1 إلى 200).';return}
    if(new Set(tags).size!==tags.length){er.textContent='يوجد رقم مكرر في الأرقام.';return}
    const dup=tags.find(t=>H.an.some(a=>a.tag===t&&a.status==='موجود'));if(dup){er.textContent='الرقم '+dup+' مسجل لديك مسبقاً.';return}
    if(q('#co').checked&&!st.grp){er.textContent='اختر الحظيرة التي يُضاف إليها العدد.';return}
    let total=0;
    if(st.mode==='buy'){const a=num(q('#am').value);if(!(a>0)){er.textContent='اكتب المبلغ.';return}if(!st.payer){er.textContent=(solo()?'اختر مصدر الدفع.':'اختر الدافع.');return}total=st.pm==='head'?a*n:a}
    const date=q('#dt').value||today(),now=Date.now(),breed=val(f,'#br'),bdv=q('#bd').value,mid=st.ac?agMid(st.sp[0],st.ac):null,birth=bdv||(mid!==null?addDays(today(),-Math.round(mid*30.4)):''),ageEst=!bdv&&mid!==null;
    const ops=[],ids=[];let expIds=[];
    if(st.mode==='buy'){
      const ps=payerList(st.payer);
      ps.forEach((p,i)=>{const id=nid('x')+i;expIds.push(id)});
      ps.forEach((p,i)=>ops.push(['expenses',expIds[i],{date,desc:'شراء '+n+' رأس '+st.sp[0]+(breed?' '+breed:'')+(val(f,'#nt')?'، '+val(f,'#nt'):''),amount:splitAmt(total,ps)[i],payer:p,...(ps.length>1?{grp:'g'+now.toString(36)+'b'}:{}),category:'شراء مواشي',createdAt:now+i,src:'herd',animalsN:n}]));
    }
    if(q('#co').checked){const g=gById(st.grp);ops.push(['groups',g.id,{count:firebase.firestore.FieldValue.increment(n)},true])}
    else for(let i=0;i<n;i++){const id=nid('a')+i;ids.push(id);
      ops.push(['animals',id,{tag:tags[i]||'',color:st.color||'',tag2:n===1?val(f,'#t2'):'',...(ageEst?{ageEst:true,ageClass:st.ac}:{}),species:st.sp[0],sex:st.sex,breed,birth,status:'موجود',groupId:st.grp||'',src:st.mode==='buy'?'شراء':'سابق',buyIds:expIds,buyPrice:st.mode==='buy'?Math.round(total/n):0,boughtAt:st.mode==='buy'?date:'',source:st.mode==='buy'?val(f,'#sr'):'',note:val(f,'#nt'),createdAt:now+i}])}
    if(ids.length&&expIds.length)expIds.forEach((e,i)=>{ops.find(o=>o[1]===e)[2].animals=ids});
    q('#sv').disabled=true;
    try{await commit(ops);if(st.payer&&st.payer!=='AN'&&st.payer!=='ALL')store('who',st.payer);closeSheet()}catch(x){er.textContent=why(x&&x.code)}
    q('#sv').disabled=false};
  showSheet(f,true);
}

export function init_herd_core() { __fx.forEach(f => f()); }
