import { enter } from './live.js';
import { el, nHd, num } from './partners.js';
import { H, SXI, addDays, aById, alabel, alive, breedList, byTag, gname, nDay, pregOf, spOf, today } from './herd-core.js';
import { openBr } from './herd-features.js';
import { amon, dstr, nursList } from './herd-ui.js';
import { leave } from './motion.js';
import { svgOf } from './icons.js';
import { canon, namePick, nrm, pharmOf, picImg, qf, stockOps } from './names.js';

/* ================= قوائم الاختيار: كل خانة سطر، تضغطه وتطلع لك قائمة ================= */
let listEnd=null;
// زر الرجوع يسكّر القائمة بس، والنموذج يظل مفتوح (تستخدمها sheets.js)
export function listBack(){if(!listEnd)return false;listEnd();try{history.pushState({hs:1},'')}catch(_){}return true}
const CHEV='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
/* items: [{id,label,sub,bad}]. multi: يرجع مصفوفة. all: سطر "الكل" يفضّي الاختيار. make(q): أسطر إضافية حسب المكتوب. يرجع undefined إذا سكّرها */
export function openList({title,items,multi,many,menu,info,sel=[],all,make,search,empty,body,pop}){if(listEnd)listEnd();return new Promise(ok=>{
  const back=document.activeElement,cur=new Set(sel),w=el('div','lsw'),b=el('div','lsb'),hd=el('div','lsh'),x=el('button','lsx','إلغاء'),box=el('div','lsl');
  if(back&&back.blur)back.blur();
  b.setAttribute('role','dialog');b.setAttribute('aria-modal','true');b.setAttribute('aria-label',title);b.tabIndex=-1;x.type='button';hd.append(el('b',null,title),x);b.append(hd);
  // pop: مربع في نص الشاشة بدل قائمة من تحت
  if(pop)w.classList.add('lsp');
  // سحب المقبض لتحت يسكّر القائمة
  if(!pop){let y0=null,d=0;hd.addEventListener('touchstart',e=>{y0=e.touches[0].clientY;d=0},{passive:true});hd.addEventListener('touchmove',e=>{if(y0===null)return;d=Math.max(0,e.touches[0].clientY-y0);if(e.cancelable)e.preventDefault();b.style.translate='0 '+d+'px'},{passive:false});const up=()=>{if(y0===null)return;y0=null;if(d>90)end();else b.style.translate=''};hd.addEventListener('touchend',up);hd.addEventListener('touchcancel',up)}
  const vv=window.visualViewport,fit=()=>{if(!vv)return;const z=parseFloat(document.documentElement.style.zoom)||1;w.style.top=vv.offsetTop/z+'px';w.style.height=vv.height/z+'px'};
  const end=v=>{if(listEnd!==end)return;listEnd=null;document.removeEventListener('keydown',key,true);if(vv){vv.removeEventListener('resize',fit);vv.removeEventListener('scroll',fit)}leave(w,b);if(back&&back.isConnected&&back.tagName==='BUTTON')back.focus({preventScroll:true});ok(v)};
  const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();end()}else if(e.key==='Tab'){const bs=[...b.querySelectorAll('button,input,[tabindex="0"]')],i=bs.indexOf(document.activeElement);e.preventDefault();bs[(i+(e.shiftKey?-1:1)+bs.length)%bs.length].focus()}};
  listEnd=end;x.onclick=()=>end();w.onclick=e=>{if(e.target===w)end()};
  let q=null;if(search||make||items.length>9){q=el('input','lsq');q.type='text';q.autocomplete='off';q.placeholder=typeof search==='string'?search:'ابحث';q.setAttribute('aria-label',q.placeholder);b.append(q)}
  const okb=el('button','save');okb.type='button';okb.onclick=()=>end([...cur]);
  const pics=items.some(i=>i.img); // إذا فيه صور، كل سطر ياخذ مكان الصورة عشان الأسماء تتساوى
  const row=(it,on,fn)=>{const r=el('button','lsr'+(it.make?' mk':'')+(it.cls?' '+it.cls:''));r.type='button';if(menu&&it.on===undefined);else r.setAttribute('aria-pressed',String(menu?it.on:on));if(it.icon){const c=el('span','lsi');c.innerHTML=it.icon;r.append(c)}else if(pics&&!it.make){const c=el('span','lsi '+(it.img?'pic':'nop'));if(it.img)c.append(picImg(it.img));else c.innerHTML=svgOf('pill',20);r.append(c)}if(it.dot){const d=el('i','cdot');d.style.background=it.dot;r.append(d)}const t=el('span','lst');t.append(el('b',null,it.label));if(it.sub)t.append(el('small',null,it.sub));r.append(t);if(it.bad)r.append(el('span','lsbd',it.bad));if(!menu)r.append(el('i','lsc'));else if(it.on!==undefined)r.append(el('i','lsw2'));r.onclick=fn;box.append(r)};
  if(info){const d=el('div','lsk');info.forEach(([k,v])=>{const r=el('div','kv');r.append(el('span',null,k),el('strong',null,v));d.append(r)});b.append(d)}
  const paint=()=>{box.replaceChildren();const s=q?q.value.trim():'',k=nrm(s),ls=k?items.filter(i=>nrm(i.label+' '+(i.sub||'')+' '+(i.key||'')).includes(k)):items;
    if(s&&make)make(s).forEach(i=>row({...i,make:true},false,()=>end(i.id)));
    if(all&&!s)row({label:all},!cur.size,()=>{cur.clear();multi?paint():end('')});
    if(multi&&many&&s&&ls.length>1&&ls.some(i=>!cur.has(i.id)))row({label:'حدد النتائج كلها ('+ls.length+')',make:true},false,()=>{ls.forEach(i=>cur.add(i.id));paint()});
    // solo: خيار ما يجتمع مع غيره
    ls.forEach(i=>row(i,cur.has(i.id),()=>{if(!multi)return end(i.id);if(cur.has(i.id))cur.delete(i.id);else{items.forEach(o=>{if(i.solo||o.solo)cur.delete(o.id)});cur.add(i.id)}paint()}));
    if(!box.children.length)box.append(el('div','empty',s?'لا توجد نتائج':empty||'لا توجد خيارات'));
    okb.textContent=cur.size?'تم ('+cur.size+')':all?'تم ('+all+')':'تم'};
  if(q)q.oninput=()=>{paint();box.scrollTop=0};
  if(body)box.classList.add('lsd');b.append(box);if(multi)b.append(okb);w.append(b);document.body.append(w);document.addEventListener('keydown',key,true);if(vv){vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit)}
  body?body(box,end,hd):paint();fit();if(!pop)enter(box,60);b.focus({preventScroll:true});const on=box.querySelector('[aria-pressed=true]');if(on&&!multi)on.scrollIntoView({block:'center'})})}
// سطر الخانة نفسه. set(نص، فاضي؟)
export function pickField(b,open){b.type='button';b.classList.add('pkf');b.setAttribute('aria-haspopup','dialog');const t=el('span'),c=el('i');c.innerHTML=CHEV;b.replaceChildren(t,c);b.onclick=open;return (v,ph,dot)=>{t.textContent=v||ph||'اختر';if(dot){const d=el('i','cdot');d.style.background=dot;t.prepend(d)}b.classList.toggle('ph',!v);const r=b.getRootNode(),l=b.id&&r.querySelector&&r.querySelector('label[for="'+b.id+'"]');if(l)b.setAttribute('aria-label',l.textContent.trim()+': '+(v||ph||'اختر'))}}
// خانة اختيار جاهزة داخل box. items دالة، وget/set للقيمة. ترجع دالة تحديث
export function listField(box,{title,items,get,set,all,ph,search,make,off}){
  const b=el('button');b.id=box.id+'F';box.className='';box.replaceChildren(b);const l=box.previousElementSibling;if(l&&l.tagName==='LABEL')l.htmlFor=b.id;
  const put=pickField(b,async()=>{const v=await openList({title,items:items(),sel:[get()],all,search,make});if(v===undefined)return;set(v);paint()});
  const paint=()=>{const v=get(),i=items().find(x=>x.id===v);put(i?i.label:v||'',ph||all,i&&i.dot);b.disabled=!!(off&&off())};paint();return paint}

/* ---------- السلالة ---------- */
const BREEDS={'غنم':['نعيمي','نجدي','حري','بربري','سواكني','رفيدي'],'ماعز':['عارضي','شامي','حجازي','بيشي','جبلي']};
export function breedPick(inp,spec){const b=el('button');inp.before(b);inp.style.display='none';inp.removeAttribute('list');b.id=inp.id+'F';const l=inp.parentNode.querySelector('label[for="'+inp.id+'"]');if(l)l.htmlFor=b.id;
  const set=pickField(b,async()=>{const seen=new Set(),items=[];[...breedList(),...(BREEDS[spec()]||[])].forEach(n=>{const k=nrm(n);if(k&&!seen.has(k)){seen.add(k);items.push({id:n,label:n})}});
    const v=await openList({title:'السلالة',items,sel:[inp.value],all:'بدون تحديد',search:'ابحث أو اكتب سلالة جديدة',make:q=>seen.has(nrm(q))?[]:[{id:q,label:'أضف "'+q+'"'}]});if(v===undefined)return;inp.value=v;paint();inp.dispatchEvent(new Event('input'));inp.dispatchEvent(new Event('change'))});
  const paint=()=>set(inp.value.trim());paint();return paint}

/* ---------- على مين؟ ---------- */
export const headItem=a=>{const h=heldBy(a.id,today());return {id:a.id,label:(SXI[a.sex]||'')+' '+alabel(a),sub:[a.purpose==='فحل'?'فحل':'',a.breed,a.groupId?gname(a.groupId):'',h?heldTxt(h):''].filter(Boolean).join('، '),key:(a.sex||'')+' '+spOf(a)}};
const headTxt=ids=>!ids.length?'':ids.length===1?alabel(aById(ids[0])):ids.length<=4?ids.map(i=>{const a=aById(i);return a&&a.tag?'#'+a.tag:'بدون رقم'}).join('، '):nHd(ids.length);
// رؤوس بأرقامها. المختار من قبل يظل في القائمة حتى لو ما عاد موجود
export function headsField(b,sel,onChange){const paint=()=>set(headTxt([...sel]),'اختر الرؤوس');const set=pickField(b,async()=>{const more=[...sel].map(aById).filter(a=>a&&a.status!=='موجود');
    const v=await openList({title:'الرؤوس',items:byTag([...alive(),...more]).map(headItem),multi:true,many:true,sel:[...sel],search:'ابحث برقم أو سلالة أو حظيرة',empty:'لا توجد رؤوس مسجلة'});if(!v)return;sel.clear();v.forEach(i=>sel.add(i));paint();onChange&&onChange()});paint();return paint}
const WHOM=[['lamb','البهم',()=>alive().filter(a=>{const m=amon(a.birth);return m!==null&&m<6})],['nurs','المرضعات',()=>nursList()],['push','الدافع',()=>alive().filter(a=>pregOf(a.id))],['open','غير الدافع',()=>alive().filter(a=>a.sex==='أنثى'&&!(amon(a.birth)!==null&&amon(a.birth)<6)&&!openBr(a.id))]];
/* فلتر الرؤوس. يرجع {target(),n(),err()}. بدون فلتر = كل القطيع، وحظيرة وحدة بس = الحظيرة (مع غير المرقّم) */
export function whoField(box,init,onChange){
  const t=init||{t:'all'},F={mode:t.t==='ids'?'ids':'flt',sel:new Set(t.ids||[]),sex:'',sp:new Set(),br:new Set(),pen:new Set(t.t==='group'&&t.id?[t.id]:[]),who:new Set(),ex:new Set()};
  box.innerHTML='<div class="seg" id="tg"><button type="button" data-t="flt">مجموعة رؤوس</button><button type="button" data-t="ids">رؤوس بأرقامها</button></div><div id="tb1"><button id="hds"></button></div><div id="tb2"></div><div class="hint whn" id="whn" role="status"></div>';
  const q=x=>box.querySelector(x),g=q('#tb2'),paints=[];
  const breeds=()=>breedList().sort((a,b)=>a.localeCompare(b,'ar')),spp=[...new Set(alive().map(spOf))];
  const fld=(id,lb,items,set,o={})=>{const w=el('div','whf'),l=el('label',null,lb),b=el('button');b.id=id;l.htmlFor=id;w.append(l,b);g.append(w);
    const put=pickField(b,async()=>{const it=items(),v=await openList({title:lb,items:it,multi:true,many:!!o.search,sel:[...set],all:o.all||'الكل',search:o.search,empty:o.empty});if(!v)return;set.clear();v.forEach(i=>set.add(i));if(set!==F.ex)F.ex.clear();paint()});
    paints.push(()=>{const m=Object.fromEntries(items().map(i=>[i.id,i.label]));put(set.size?(set.size<=3?[...set].map(i=>m[i]||gname(i)).join('، '):set.size+' مختارة'):'',o.all||'الكل')})};
  const base=()=>{const who=[...F.who].map(k=>new Set(WHOM.find(x=>x[0]===k)[2]().map(a=>a.id)));return alive().filter(a=>(!F.sex||a.sex===F.sex)&&(!F.sp.size||F.sp.has(spOf(a)))&&(!F.br.size||F.br.has(a.breed))&&(!F.pen.size||F.pen.has(a.groupId||'-'))&&(!who.length||who.some(s=>s.has(a.id))))};
  {const w=el('div','whf'),l=el('label',null,'الجنس'),b=el('button');b.id='fsx';l.htmlFor='fsx';w.append(l,b);g.append(w);const put=pickField(b,async()=>{const v=await openList({title:'الجنس',items:[{id:'أنثى',label:'الإناث'},{id:'ذكر',label:'الذكور'}],sel:[F.sex],all:'الكل'});if(v===undefined)return;F.sex=v;F.ex.clear();paint()});paints.push(()=>put(F.sex==='أنثى'?'الإناث':F.sex==='ذكر'?'الذكور':'','الكل'))}
  if(spp.length>1)fld('fsp','النوع',()=>spp.map(s=>({id:s,label:s})),F.sp);
  fld('fbr','السلالة',()=>breeds().map(s=>({id:s,label:s})),F.br);
  if(H.gr.length)fld('fpn','الحظيرة',()=>[...H.gr.map(x=>({id:x.id,label:x.name,sub:nHd(alive().filter(a=>a.groupId===x.id).length+(+x.count||0))})),{id:'-',label:'بدون حظيرة'}],F.pen);
  fld('fwh','تخصيص',()=>WHOM.map(([k,n,fn])=>({id:k,label:n,sub:nHd(fn().length)})),F.who);
  fld('fex','استثناء',()=>byTag(base()).map(headItem),F.ex,{all:'بدون',search:'ابحث برقم الرأس'});
  const sum=ids=>H.gr.filter(x=>!ids||ids.has(x.id)).reduce((s,x)=>s+(+x.count||0),0);
  // كل القطيع أو حظيرة كاملة تنحفظ بنوعها عشان تشمل غير المرقّم، والباقي ينحفظ بالرؤوس
  const target=()=>{if(F.mode==='ids')return {t:'ids',ids:[...F.sel]};const pure=!F.sex&&!F.sp.size&&!F.br.size&&!F.who.size&&!F.ex.size;if(pure&&!F.pen.size)return {t:'all'};if(pure&&F.pen.size===1&&!F.pen.has('-'))return {t:'group',id:[...F.pen][0]};return {t:'ids',ids:base().filter(a=>!F.ex.has(a.id)).map(a=>a.id)}};
  const n=()=>targetN(target());
  const paint=()=>{const T=target(),k=targetN(T);box.querySelectorAll('#tg button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.t===F.mode)));q('#tb1').style.display=F.mode==='ids'?'':'none';g.style.display=F.mode==='flt'?'':'none';paints.forEach(f=>f());
    const un=F.mode==='flt'&&T.t==='ids'?sum(F.pen.size?F.pen:null):0;
    q('#whn').textContent=F.mode==='ids'?'':(k?'ينطبق على '+nHd(k):'لا توجد رؤوس بهذا الاختيار')+(un?'. وهناك '+nHd(un)+' بدون أرقام لا تشملها هذه التصفية':'');onChange&&onChange()};
  headsField(q('#hds'),F.sel,paint);box.querySelectorAll('#tg button').forEach(b=>b.onclick=()=>{F.mode=b.dataset.t;paint()});paint();
  return {target,n,err:()=>init&&init.keep&&JSON.stringify(target())===init.keep?'':F.mode==='ids'?(F.sel.size?'':'اختر رأسًا واحدًا على الأقل.'):n()?'':'لا توجد رؤوس بهذا الاختيار.'}}
export function targetIds(t){t=t||{};return t.t==='ids'?t.ids||[]:alive().filter(a=>t.t==='all'||a.groupId===t.id).map(a=>a.id)}
export function targetN(t){t=t||{};return targetIds(t).length+(t.t==='ids'?0:H.gr.filter(g=>t.t==='all'||g.id===t.id).reduce((s,g)=>s+(+g.count||0),0))}

// رأس واحد من قائمة
export const headField=(box,title,arr,get,set,all)=>listField(box,{title,items:()=>byTag(arr).sort((a,b)=>(b.purpose==='فحل')-(a.purpose==='فحل')).map(headItem),get,set,all,search:'ابحث برقم الرأس'});

/* ---------- الجرعة والخصم من الصيدلية ---------- */
const uk=x=>nrm(x&&x.unit).toLowerCase(),isBox=x=>/علب|عبو|قارور|زجاج|بطل|كرتون/.test(uk(x)),isL=x=>/^(ليتر|لتر|l)$/.test(uk(x));
const q4=n=>String(Math.round(n*1e4)/1e4);
const ids=(h,x)=>x?h.replace(/ (id|for)="(\w+)"/g,' $1="$2'+x+'"'):h; // عشان يتكرر الحقل في نفس النموذج
export function doseField(after,nameOf,edit,nOf,x=''){
  const w=el('div','usef');w.innerHTML=ids('<div class="row2"><div><label for="ds1">جرعة الرأس <small></small></label><input id="ds1" type="text" inputmode="decimal" placeholder="0" size="1"></div><div id="pkx"><label for="ds2">سعة العلبة (مل)</label><input id="ds2" type="text" inputmode="decimal" placeholder="مثال: 100" size="1"></div></div><div id="usx"><label for="us">الكمية المستخدمة <small></small></label><input id="us" type="text" inputmode="decimal" placeholder="0" size="1"></div><div class="hint" id="ush" role="status"></div>',x);after.after(w);
  const q=s=>w.querySelector(s+x),D=q('#ds1'),P=q('#ds2'),U=q('#us'),h=q('#ush');let man=false,last=null;
  if(edit){if(edit.dose>0)D.value=qf(edit.dose);if(edit.used>0){U.value=q4(edit.used);man=!(edit.dose>0)}}
  const item=()=>{const n=nameOf(),o=edit&&edit.usedItem?H.it.find(x=>x.id===edit.usedItem&&nrm(x.name)===nrm(n)):null;return o||pharmOf(n)};
  const have=x=>(+x.qty||0)+(edit&&edit.usedItem===x.id?+edit.used||0:0),dU=x=>!x||isBox(x)||isL(x)?'مل':x.unit||'';
  const per=x=>isL(x)?1000:isBox(x)?num(P.value)||0:1; // كم وحدة جرعة في وحدة الصيدلية
  const paint=()=>{const n=nameOf(),x=item();w.style.display=n?'':'none';if((x&&x.id)!==last){last=x&&x.id;P.value=x&&x.pack?qf(x.pack):''}
    q('#pkx').style.display=x&&isBox(x)?'':'none';q('#usx').style.display=x?'':'none';q('#ds1').previousElementSibling.lastChild.textContent='('+(dU(x)?dU(x)+'، ':'')+'اختياري)';if(x)U.previousElementSibling.lastChild.textContent='('+(x.unit||'الكمية')+')';
    const d=num(D.value)||0,k=nOf(),u=x?num(U.value)||0:0,r=x?have(x)-u:0,out=[];
    if(d>0&&k>1)out.push('المجموع '+qf(d*k)+' '+dU(x)+' لـ '+nHd(k));if(d>0&&x&&isBox(x)&&!per(x)&&!u)out.push('اكتب سعة العلبة بالمل كي تُخصم تلقائيًا');
    if(u>0)out.push(r<-1e-9?'المتوفر '+qf(have(x))+' '+(x.unit||'')+' فقط':'يبقى في الصيدلية '+qf(r)+' '+(x.unit||''));h.textContent=out.join('، ');h.classList.toggle('vwn',u>0&&r<-1e-9)};
  // الخصم = الجرعة × عدد الرؤوس، إلا إذا كتبه بنفسه
  const calc=()=>{const x=item(),d=num(D.value)||0,k=nOf();if(x&&!man){const p=per(x);U.value=d>0&&k&&p?q4(d*k/p):''}paint()};
  D.addEventListener('input',calc);P.addEventListener('input',calc);U.addEventListener('input',()=>{man=!!U.value.trim();paint()});paint();
  return {el:w,paint,calc,read(){const n=nameOf(),x=n?item():null,d=n?num(D.value)||0:0,u=x?num(U.value)||0:0,pk=x&&isBox(x)?num(P.value)||0:0;if(x&&u>have(x)+1e-9)return {err:'المتوفر من '+x.name+' '+qf(have(x))+' '+(x.unit||'')+' فقط. عدّل الكمية في الصيدلية إن كان لديك أكثر.'};
    const ops=stockOps(edit,x,u);if(pk>0&&pk!==+x.pack)ops.push(['items',x.id,{pack:pk},true]);
    return {rec:{dose:d,doseUnit:d>0?dU(x):'',used:u,usedItem:u>0?x.id:'',usedUnit:u>0?x.unit||'':''},ops}}}}
export const doseTxt=h=>h.dose>0?'الجرعة '+qf(h.dose)+' '+(h.doseUnit||''):'';

/* ---------- فترة التحريم ---------- */
export function wdField(after,nameOf,dateOf,edit,x=''){
  const w=el('div','usef');w.innerHTML=ids('<label for="wd">فترة التحريم بالأيام <small>(اختياري، مكتوبة على العلبة)</small></label><input id="wd" type="text" inputmode="numeric" placeholder="0" size="1"><div class="hint" id="wdh" role="status"></div><label for="wm">تحريم الحليب بالأيام <small>(اختياري)</small></label><input id="wm" type="text" inputmode="numeric" placeholder="0" size="1">',x);after.after(w);
  const i=w.querySelector('input'),h=w.querySelector('.hint'),wm=w.querySelectorAll('input')[1];let own=!!edit,from='';if(edit&&edit.wd>0)i.value=String(edit.wd);if(edit&&edit.wm>0)wm.value=String(edit.wm);
  const days=()=>Math.max(0,Math.floor(num(i.value)||0));
  const paint=()=>{const n=nameOf();w.style.display=n?'':'none';const d=days();h.textContent=d?'لا يُباع ولا يُذبح قبل '+dstr(addDays(dateOf()||today(),d))+(from?'. وهي المدة نفسها المسجلة له سابقًا':''):''};
  // نفس الدواء من قبل: نحط مدته لحالها إلا إذا المستخدم كتبها
  const fill=()=>{if(!own){const k=nrm(nameOf()),p=k&&H.he.filter(x=>x.wd>0&&nrm(x.kind==='مرض'?x.treat:x.name)===k).sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];from=p?'1':'';i.value=p?String(p.wd):''}paint()};
  i.addEventListener('input',()=>{own=true;from='';paint()});fill();
  // نحفظ الرؤوس وقت العلاج، عشان لو تغيرت حظيرة الرأس بعدين يظل عليه التحريم
  return {el:w,paint,fill,read(target,date){const d=nameOf()?days():0;if(!d){const m0=nameOf()?Math.max(0,Math.floor(num(wm.value)||0)):0;return {wd:0,wdEnd:'',...(m0?{wm:m0,wmEnd:addDays(date,m0)}:{wm:0,wmEnd:''}),...(m0&&target.t!=='ids'?{wdIds:targetIds(target)}:{})}}const same=edit&&edit.wdIds&&edit.date===date&&JSON.stringify(edit.target)===JSON.stringify(target);const mk=Math.max(0,Math.floor(num(wm.value)||0));return {wd:d,wdEnd:addDays(date,d),...(mk?{wm:mk,wmEnd:addDays(date,mk)}:{wm:0,wmEnd:''}),...(target.t==='ids'?{}:{wdIds:same?edit.wdIds:targetIds(target)})}}}}
/* ---------- إضافة علاج آخر: كل علاج ينحفظ سجل لحاله بنفس الرؤوس والتاريخ ---------- */
export function moreMeds(after,{kindOf,nOf,dateOf,firstOf,onShow}){
  const box=el('div'),add=el('button','medadd','+ إضافة علاج آخر');add.type='button';after.after(box,add);let k=0;const L=[];
  add.onclick=()=>{const x='_'+(++k),w=el('div','med'),l=el('label',null,'علاج آخر'),i=el('input'),rm=el('button','medx','حذف');i.id='nm'+x;i.type='text';i.size=1;l.htmlFor=i.id;rm.type='button';rm.setAttribute('aria-label','حذف العلاج الآخر');w.append(l,rm,i);box.append(w);
    const o={i,w},nm=()=>i.value;o.np=namePick(i,kindOf,()=>{o.uf.calc();o.wf.fill()},'العلاج');o.uf=doseField(o.np.tip,nm,null,nOf,x);o.wf=wdField(o.uf.el,nm,dateOf,null,x);w.querySelectorAll('input').forEach(n=>{n.autocomplete='off'});
    rm.onclick=()=>{L.splice(L.indexOf(o),1);w.remove();paint()};L.push(o)};
  const paint=()=>{const on=onShow();box.style.display=on?'':'none';add.style.display=on?'':'none'};paint();
  return {paint,calc(){L.forEach(o=>o.uf.calc())},dates(){L.forEach(o=>o.wf.paint())},kind(){L.forEach(o=>o.np.kindChanged());paint()},
    // read: {err} أو {ops}
    read(base,id,now){if(!onShow())return {ops:[]};const ops=[],seen=new Set([nrm(firstOf())]);let n=0;
      for(const o of L){const nm=canon(kindOf(),o.i.value);if(!nm)continue;const key=nrm(nm);if(seen.has(key))return {err:nm+' مكرر. اكتبه مرة واحدة بالجرعة الكاملة.'};seen.add(key);const u=o.uf.read();if(u.err)return u;n++;
        ops.push(...u.ops,['health',id+'m'+n,{...base,name:nm,cost:0,payer:'',next:'',nextDone:false,createdAt:now+n,expIds:[],...u.rec,...o.wf.read(base.target,base.date)}])}
      return {ops}}}}
const inWd=(h,date)=>h.wdEnd&&h.date<=date&&h.wdEnd>date;
const longest=a=>a.sort((x,y)=>y.wdEnd.localeCompare(x.wdEnd))[0]||null;
export const heldBy=(id,date)=>longest(H.he.filter(h=>inWd(h,date)&&(h.wdIds||h.target&&h.target.ids||[]).includes(id)));
export const heldPen=(gid,date)=>longest(H.he.filter(h=>inWd(h,date)&&h.target&&(h.target.t==='all'||h.target.t==='group'&&h.target.id===gid)));
const wdName=h=>(h.kind==='مرض'?h.treat:h.name)||h.kind;
export const heldTxt=h=>'تحريم حتى '+dstr(h.wdEnd);
// نص التنبيه قبل البيع أو الذبح، أو '' إذا ما فيه تحريم
export function wdWarn(ids,date){const a=ids.map(i=>[i,heldBy(i,date)]).filter(x=>x[1]);if(!a.length)return '';const L=longest(a.map(x=>x[1])),nm=a.slice(0,4).map(x=>{const y=aById(x[0]);return y&&y.tag?'#'+y.tag:'رأس بدون رقم'}).join('، ')+(a.length>4?' وغيرها':'');
  return nm+' تحت فترة التحريم ('+[...new Set(a.map(x=>wdName(x[1])))].slice(0,3).join('، ')+')، تنتهي '+dstr(L.wdEnd)+'، بعد '+nDay(Math.round((new Date(L.wdEnd)-new Date(date))/864e5))}
export function wdPenWarn(g,date){const h=heldPen(g.id,date);return h?g.name+' تحت فترة التحريم ('+wdName(h)+')، تنتهي '+dstr(h.wdEnd):''}
