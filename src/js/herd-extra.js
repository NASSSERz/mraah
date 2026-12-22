import { $, FID, WHO, el, fmt, nHd, num, splitAmt, store, toast, why, ask } from './partners.js';
import { needXlsx } from './export.js';
import { GEST, H, HS, aById, addDays, alabel, chipsInto, commit, emptyArt, farmSp, mkSheet, nid, pad2, payerList, payerPick, today, val, ymd } from './herd-core.js';
import { openBr } from './herd-features.js';
import { closeSheet, fitSheet, ov, showSheet } from './sheets.js';
import { openItem } from './herd-ops.js';
import { TCOL, ageClass, amon, dstr, openBell } from './herd-ui.js';

const __fx = [];
/* ================= استيراد الحلال من إكسل (مقاني وغيره) ================= */
// يقبل أكثر من ملف مرة وحدة: التقرير الشامل (الحلال + الدافع)، الولادات (الأمهات والمواليد)، النفوق
export function xlImportView(){
  const v=el('div');const c=el('section','card2');v.append(c);
  c.append(el('h2',null,'استيراد الحلال من ملفات إكسل'));
  c.append(el('p','hint','صدّر من مقاني (أو أي تطبيق) وارفع الملفات هنا مرة وحدة. نفهم: التقرير الشامل (الحلال وتاريخ الدافع)، تقرير الولادات (الأمهات والمواليد)، تقرير النفوق، وتقرير الذبائح. الرؤوس الموجودة بنفس الرقم واللون ما تتكرر.'));
  const lb=el('label','bigbtn','📂 اختر الملفات');const fi=document.createElement('input');fi.type='file';fi.multiple=true;fi.accept='.xlsx,.xls,.csv';fi.hidden=true;lb.append(fi);c.append(lb);
  const out=el('div');v.append(out);
  fi.onchange=async()=>{const fs=[...fi.files];fi.value='';if(!fs.length)return;out.replaceChildren(el('div','hint','جارٍ قراءة الملفات…'));
    try{await needXlsx();if(typeof XLSX==='undefined')throw new Error('xlsx');const sheets=[];
      for(const f of fs){const wb=XLSX.read(await f.arrayBuffer(),{type:'array',cellDates:true});wb.SheetNames.forEach(n=>sheets.push({name:f.name+' / '+n,rows:XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:'',raw:true})}))}
      xlPreview(out,sheets)}
    catch(e){out.replaceChildren(el('div','err','ما قدرنا نقرأ الملفات. تأكد إنها ملفات إكسل وفيها سطر العناوين بأول صف.'))}};
  return v;
}
export function xlPreview(out,sheets){
  const norm=x=>String(x==null?'':x).replace(/[ـ\s]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
  const dt=v=>{if(v instanceof Date&&!isNaN(v))return ymd(v);const t=String(v||'').trim();if(/^\d{4}-\d\d-\d\d/.test(t))return t.slice(0,10);if(/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(t)){const [d,m,y]=t.split('/');return y+'-'+pad2(+m)+'-'+pad2(+d)}if(typeof v==='number'&&v>20000&&v<80000)return ymd(new Date(Math.round((v-25569)*864e5)));return ''};
  const str=v=>String(v==null?'':v).trim();const sp0=(farmSp()[0])||'غنم';
  // فهرس الرؤوس: الموجودة + الجديدة من الملفات
  const key=(t,c)=>String(t).trim()+'|'+norm(c);const idx=new Map(),byTag=new Map();
  const reg=(a)=>{idx.set(key(a.tag,a.color),a);if(!byTag.has(String(a.tag)))byTag.set(String(a.tag),[]);byTag.get(String(a.tag)).push(a)};
  H.an.forEach(a=>{if(a.tag)reg({id:a.id,tag:String(a.tag),color:a.color||'',old:a,up:{},isNew:false})});
  const find=(t,c)=>{t=str(t);if(!t)return null;const k=idx.get(key(t,c));if(k)return k;const l=byTag.get(t)||[];if(!c)return l.length===1?l[0]:(l.find(x=>x.old&&x.old.status==='موجود')||l[0]||null);return l.find(x=>!x.color)||null};
  const now=Date.now();let seq=0;const newA=[];
  const mk=(t,c,data)=>{const r={id:nid('a'),tag:str(t),color:str(c),isNew:true,rec:{tag:str(t),color:str(c),tag2:'',species:sp0,sex:'',breed:'',birth:'',status:'موجود',groupId:'',src:'سابق',buyIds:[],buyPrice:0,boughtAt:'',note:'من ملف إكسل',createdAt:now+(seq++),...data},up:{}};reg(r);newA.push(r);return r};
  const set=(r,k,v)=>{if(v===''||v==null)return;if(r.isNew){if(!r.rec[k])r.rec[k]=v}else if(!r.old[k]&&r.up[k]===undefined)r.up[k]=v};
  const st={files:[],newA:0,upd:0,push:0,births:0,links:0,dead:0,skipped:[]};const brs=[];
  const isSl=sh=>/ذبي?ح|slaught/i.test(sh.name||'')||(sh.rows[0]||[]).some(x=>/ذبح/.test(String(x||'')));
  const kind=sh=>{const h=(sh.rows[0]||[]).map(norm);return h.includes(norm('تاريخ النفوق'))||isSl(sh)?1:(h.includes(norm('رقم الام'))&&(h.includes(norm('عدد الاولاد'))||h.includes(norm('المواليد'))))?2:0};
  sheets=sheets.slice().sort((x,y)=>kind(x)-kind(y)); // الحلال أول، بعدين النفوق، بعدين الولادات
  sheets.forEach(sh=>{const hd=(sh.rows[0]||[]).map(norm);const col=(...ks)=>hd.findIndex(h=>ks.some(k=>h===norm(k)));const has=k=>col(k)>=0;
    const body=sh.rows.slice(1).filter(r=>r.some(x=>str(x))&&!/مجموع/.test(str(r[0])+str(r[1])));
    if(has('رقم الام')&&(has('عدد الاولاد')||has('المواليد'))&&has('تاريخ الولاده')){ // الولادات
      st.files.push('الولادات');const C={d:col('تاريخ الولاده'),mt:col('رقم الام'),mc:col('لون الام'),ft:col('رقم الاب'),fc:col('لون الاب'),n:col('عدد الاولاد'),dd:col('عدد الوفيات من المواليد'),k:col('المواليد')};
      body.forEach(r=>{const d=dt(r[C.d]);const mo=find(r[C.mt],C.mc>=0?r[C.mc]:'');if(!d||!mo){st.skipped.push('ولادة '+str(r[C.mt]));return}
        const fa=C.ft>=0&&str(r[C.ft])?find(r[C.ft],C.fc>=0?r[C.fc]:''):null;const alive=+str(r[C.n])||0,dead=C.dd>=0?(+str(r[C.dd])||0):0;
        const bid=nid('b');const kids=[];
        if(C.k>=0&&str(r[C.k]))str(r[C.k]).split(/[،,]/).map(x=>x.trim()).filter(Boolean).forEach(x=>{const m=x.match(/^(\D*?)\s*(\d+)$/)||x.match(/^(\d+)\s*(\D*)$/);if(!m)return;const tg=/^\d+$/.test(m[1])?m[1]:m[2],cl=/^\d+$/.test(m[1])?m[2]:m[1];
          let k=find(tg,cl);if(!k){st.gone=(st.gone||0)+1;return} // مولود مو موجود (مباع أو مذبوح)
          kids.push(k.id);
          set(k,'motherId',mo.id);if(fa)set(k,'fatherId',fa.id);set(k,'birth',d);set(k,'birthId',bid);if(k.isNew){k.rec.src='ولادة';k.rec.breed=(mo.isNew?mo.rec.breed:mo.old.breed)||''}st.links++});
        brs.push(['breeding',bid,{femaleId:mo.id,maleId:fa?fa.id:'',ramTag:'',date:addDays(d,-GEST),expected:d,status:'ولدت',birthDate:d,kids,kidsTotal:alive+dead,kidsDead:dead,note:'من ملف إكسل',createdAt:now+(seq++)}]);st.births++});
    }else if(isSl(sh)&&!has('تاريخ النفوق')){ // الذبائح
      st.files.push('الذبائح');const dc=hd.findIndex(h=>/ذبح/.test(h)&&/تاريخ/.test(h));const C={t:col('رقم الراس'),c:col('اللون'),d:dc,b:col('التصنيف','السلاله'),s:col('الجنس'),bd:col('تاريخ الولاده'),mt:col('رقم الام'),mc:col('لون الام')};
      body.forEach(r=>{const t=str(r[C.t]);if(!t)return;let a=find(t,C.c>=0?r[C.c]:'');if(!a)a=mk(t,C.c>=0?r[C.c]:'',{});
        {const br=C.b>=0?str(r[C.b]):'',sx=C.s>=0?str(r[C.s]):'',bd=C.bd>=0?dt(r[C.bd]):'';set(a,'breed',br);set(a,'sex',sx==='ذكر'||sx==='أنثى'?sx:'');set(a,'birth',bd);if(C.mt>=0&&str(r[C.mt])){const mo=find(r[C.mt],C.mc>=0?r[C.mc]:'');if(mo)set(a,'motherId',mo.id)}}
        const d=C.d>=0?dt(r[C.d]):'';if(a.isNew){a.rec.status='مذبوح';if(d)a.rec.endAt=d;a.rec.endNote='ذبيحة'}else if(a.old.status==='موجود'||(a.old.status==='مباع'&&!a.old.saleId&&!(+a.old.salePrice>0))){a.up.status='مذبوح';if(d)a.up.endAt=d;a.up.endNote='ذبيحة'}st.sl=(st.sl||0)+1});
    }else if(has('تاريخ النفوق')){ // النفوق
      st.files.push('النفوق');const C={t:col('رقم الراس'),c:col('اللون'),d:col('تاريخ النفوق'),w:col('سبب النفوق'),b:col('التصنيف','السلاله'),s:col('الجنس'),bd:col('تاريخ الولاده'),mt:col('رقم الام'),mc:col('لون الام')};
      body.forEach(r=>{const t=str(r[C.t]);if(!t)return;let a=find(t,C.c>=0?r[C.c]:'');if(!a)a=mk(t,C.c>=0?r[C.c]:'',{});
        {const br=C.b>=0?str(r[C.b]):'',sx=C.s>=0?str(r[C.s]):'',bd=C.bd>=0?dt(r[C.bd]):'';set(a,'breed',br);set(a,'sex',sx==='ذكر'||sx==='أنثى'?sx:'');set(a,'birth',bd);if(C.mt>=0&&str(r[C.mt])){const mo=find(r[C.mt],C.mc>=0?r[C.mc]:'');if(mo)set(a,'motherId',mo.id)}}
        const d=dt(r[C.d]),why0=C.w>=0?str(r[C.w]):'';if(a.isNew){a.rec.status='نافق';a.rec.endAt=d;a.rec.endNote=why0}else if(a.old.status==='موجود'){a.up.status='نافق';a.up.endAt=d;if(why0)a.up.endNote=why0}st.dead++});
    }else if(has('رقم الراس')&&(has('الجنس')||has('التصنيف')||has('تصحيح الحالة'))){ // التقرير الشامل
      st.files.push('الحلال');const C={t:col('رقم الراس'),c:col('اللون'),b:col('التصنيف','السلاله'),s:col('الجنس'),bd:col('تاريخ الولاده'),cls:col('العمر'),p:col('تاريخ الدافع'),t2:col('الرقم الثانوي'),mt:col('رقم الام'),mc:col('لون الام'),stt:col('الحالة'),fix:col('تصحيح الحالة'),sp:col('سعر البيع'),sd:col('تاريخ البيع')};
      body.forEach(r=>{const t=str(r[C.t]),sx=C.s>=0?str(r[C.s]):'',br=C.b>=0?str(r[C.b]):'',fx=C.fix>=0?str(r[C.fix]):'';if(!t||(!sx&&!br&&!fx))return;const c=C.c>=0?str(r[C.c]):'';let a=find(t,c);
        if(fx&&a&&!a.isNew&&['مباع','مذبوح','نافق','موجود'].includes(fx)&&a.old.status!==fx){a.up.status=fx;a.up.endNote=fx==='مباع'?'بيع (كان مسجل ذبيحة)':fx==='مذبوح'?'ذبيحة':'';st.fixed=(st.fixed||0)+1;if(!sx&&!br)return}
        if(!a&&fx&&!sx&&!br)return;
        const bd=C.bd>=0?dt(r[C.bd]):'',cls=C.cls>=0?str(r[C.cls]):'';
        if(!a){a=mk(t,c,{});{const sv=C.stt>=0?str(r[C.stt]):'';if(['مباع','نافق','مذبوح'].includes(sv)){a.rec.status=sv;st.endd=(st.endd||0)+1;if(sv==='مباع'){const pr=C.sp>=0?+str(r[C.sp]).replace(/[^\d.]/g,''):0,sd=C.sd>=0?dt(r[C.sd]):'';if(pr)a.rec.salePrice=pr;if(sd)a.rec.soldAt=sd}}}if(!bd&&cls){const m=agMid(sp0,cls);if(m!==null){a.rec.birth=addDays(today(),-Math.round(m*30.4));a.rec.ageEst=true;a.rec.ageClass=cls}}}
        set(a,'breed',br);set(a,'sex',sx==='ذكر'||sx==='أنثى'?sx:'');set(a,'birth',bd);set(a,'color',c);if(C.mt>=0&&str(r[C.mt])){const mo=find(r[C.mt],C.mc>=0?r[C.mc]:'');if(mo&&mo!==a){set(a,'motherId',mo.id);st.links++}}if(C.t2>=0)set(a,'tag2',str(r[C.t2]));
        const pd=C.p>=0?dt(r[C.p]):'';const st0=a.isNew?a.rec.status:a.old.status;
        if(pd&&sx!=='ذكر'&&st0==='موجود'&&!(a.old&&openBr(a.id))&&!a.preg){a.preg=1;brs.push(['breeding',nid('b'),{femaleId:a.id,maleId:'',ramTag:'',date:pd,expected:addDays(pd,GEST),status:'حامل',confirmedAt:pd,note:'من ملف إكسل',createdAt:now+(seq++)}]);st.push++}});
    }else if(sh.rows.some(r=>r.some(x=>str(x))))st.skipped.push('ورقة ما عرفناها: '+sh.name)});
  st.newA=newA.length;const updList=[...idx.values()].filter(x=>!x.isNew&&Object.keys(x.up).length);st.upd=updList.length;
  out.replaceChildren();const sm=el('section','card2');sm.append(el('h2',null,'قبل الاستيراد'));
  const kv=(l,v)=>{const r=el('div','kv');r.append(el('span',null,l),el('strong',null,v));sm.append(r)};
  kv('الملفات',st.files.join('، ')||'—');kv('رؤوس جديدة',nHd(st.newA));kv('رؤوس نكمل بياناتها',nHd(st.upd));kv('حالات دافع',nHd(st.push));kv('ولادات بأمهاتها',nHd(st.births));kv('مواليد انربطت بأمهاتها',nHd(st.links));if(st.gone)kv('مواليد مو موجودين (مباعة أو مذبوحة)',nHd(st.gone));kv('نفوق',nHd(st.dead));if(st.sl)kv('ذبائح',nHd(st.sl));if(st.endd)kv('رؤوس جديدة بحالة مباع/نافق/مذبوح',nHd(st.endd));if(st.fixed)kv('تصحيح حالة',nHd(st.fixed));
  if(st.skipped.length)sm.append(el('div','hint','ما انقرأ: '+st.skipped.slice(0,6).join('، ')+(st.skipped.length>6?'…':'')));
  sm.append(el('div','hint','المبيعات والمصاريف ما نستوردها هنا عشان ما تتكرر مع حساباتك في المالية.'));
  const er=el('div','err');const b=el('button','save','📥 استورد الحين');b.type='button';
  const total=st.newA+st.upd+st.push+st.births;if(!total){b.disabled=true;b.textContent='ما فيه شي جديد للاستيراد'}
  b.onclick=async()=>{if(!await ask('نستورد الحين؟ ما ينحذف شي من بياناتك.'))return;b.disabled=true;b.textContent='جارٍ الاستيراد…';er.textContent='';
    try{const ops=[...newA.map(r=>['animals',r.id,r.rec]),...updList.map(r=>['animals',r.id,r.up,true]),...brs];
      for(let k=0;k<ops.length;k+=400)await commit(ops.slice(k,k+400));
      toast('تم الاستيراد ✓');out.replaceChildren();const d=el('section','card2');d.append(el('h2',null,'تم الاستيراد'),el('p','hint','انضاف '+nHd(st.newA)+'، واكتملت بيانات '+nHd(st.upd)+'، وانسجلت '+nHd(st.births)+' ولادة و'+nHd(st.push)+' دافع.'));out.append(d)}
    catch(x){er.textContent=why(x&&x.code);b.disabled=false;b.textContent='📥 استورد الحين'}};
  sm.append(er,b);out.append(sm);
}

/* ================= ملاحظات المربي ================= */
export function openNotes(){
  const f=mkSheet('ملاحظات المربي','');
  const nb=el('button','bigbtn','+ ملاحظة جديدة');nb.type='button';nb.onclick=()=>{closeSheet();setTimeout(()=>openItem('note'),30)};f.append(nb);
  const arr=H.it.filter(i=>i.type==='note').sort((x,y)=>(!!y.pinned-!!x.pinned)||(y.date||'').localeCompare(x.date||'')||(y.createdAt||0)-(x.createdAt||0));
  if(!arr.length)f.append(el('div','empty','ما فيه ملاحظات. اكتب أي شي تبي تتذكره عن المراح.'));
  arr.forEach(n=>{const r=el('div','nrow'+(n.pinned?' pin':''));const a=n.animalId?aById(n.animalId):null;
    const m=el('button','nmain');m.type='button';m.append(el('div','nt',n.text),el('small',null,dstr(n.date)+(a?'، '+alabel(a):'')));m.onclick=()=>{closeSheet();setTimeout(()=>openItem('note',n),30)};
    const p=el('button','npin',n.pinned?'📌':'📍');p.type='button';p.setAttribute('aria-label',n.pinned?'إلغاء التثبيت':'تثبيت فوق');p.setAttribute('aria-pressed',String(!!n.pinned));p.onclick=()=>{commit([['items',n.id,{pinned:!n.pinned},true]]).then(()=>{closeSheet();setTimeout(openNotes,90)})};
    r.append(m,p);f.append(r)});
  showSheet(f,true);
}
__fx.push(()=>{{const IC_N='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h5"/></svg>';
  document.querySelectorAll('.hd .acts').forEach(ac=>{const b=el('button','gb nbtn');b.type='button';b.setAttribute('aria-label','ملاحظات المربي');b.innerHTML=IC_N;b.onclick=()=>{if(!FID)return;openNotes()};ac.prepend(b)})}});

/* ================= فئة العمر ولون الوسم في نماذج الرأس ================= */
export const AGC=sp=>sp==='إبل'?['حوار','مفرود','لقي','حق','جذع','ثني','رباع','سديس','فاطر']:['بهم','جذع','ثني','رباع','سديس','تام'];
// منتصف الفئة بالأشهر، نستخدمه نقدّر منه تاريخ الولادة إذا ما انعرف
export function agMid(sp,c){const i=AGC(sp).indexOf(c);if(i<0)return null;if(sp==='إبل')return i*12+6;return [3,9,18,30,42,54][i]}
export const TCOLS=['أحمر','برتقالي','أصفر','أخضر','أزرق','بنفسجي','وردي','أسود','أبيض'];
export function colorChips(box,st){box.replaceChildren();box.classList.add('chips','ccol');[['','بدون'],...TCOLS.map(c=>[c,c])].forEach(([k,t])=>{const b=el('button','chip');b.type='button';if(k){const d=el('i','cdot');d.style.background=TCOL[k];b.append(d)}b.append(document.createTextNode(t));b.setAttribute('aria-pressed',String((st.color||'')===k));b.onclick=()=>{st.color=k;colorChips(box,st)};box.append(b)})}
// فئة العمر: تختارها إذا تاريخ الولادة مو معروف. إذا كتبت التاريخ، الفئة تنحسب لحالها
export function ageClassField(box,st,dateIn,getSp){box.replaceChildren();const sp=getSp(),m=dateIn.value?amon(dateIn.value):null;
  box.append(el('label',null,'فئة العمر'));
  if(dateIn.value){st.ac='';box.append(el('div','hint',m===null?'تاريخ الولادة في المستقبل.':'من تاريخ الولادة: '+ageClass(m,sp)));return}
  const r=el('div','chips');AGC(sp).forEach(c=>{const b=el('button','chip',c);b.type='button';b.setAttribute('aria-pressed',String(st.ac===c));b.onclick=()=>{st.ac=st.ac===c?'':c;ageClassField(box,st,dateIn,getSp)};r.append(b)});box.append(r,el('div','hint','إذا ما تعرف تاريخ الولادة، اختر الفئة ونحسب تاريخ تقريبي.'))}


/* ================= مستودع الأعلاف ================= */
// الصنف: items {type:'feed',name,unit,qty0,min}. الحركات: feedlog {itemId,kind:'in'|'out',qty,price,date,note,expIds}
export const feedItems=()=>H.it.filter(i=>i.type==='feed');
export const feedLogs=id=>H.fl.filter(l=>l.itemId===id).sort((x,y)=>(y.date||'').localeCompare(x.date||'')||(y.createdAt||0)-(x.createdAt||0));
export function feedQty(i){return Math.round(((+i.qty0||0)+H.fl.filter(l=>l.itemId===i.id).reduce((s,l)=>s+(l.kind==='in'?1:-1)*(+l.qty||0),0))*100)/100}
export const feedLow=i=>(+i.min||0)>0&&feedQty(i)<=+i.min;
export const FUNITS=['كيس','بالة','كيلو','طن','حبة'];
export function storeView(){
  const v=el('div');HS.sq=HS.sq||'';
  const nb=el('button','bigbtn','+ إضافة صنف');nb.type='button';nb.onclick=()=>openFeedForm();v.append(nb);
  const all=feedItems();
  if(!all.length){v.append(emptyArt('sack','المستودع فاضي','أضف أصناف الأعلاف (شعير، برسيم، أعلاف مركزة…) وسجّل الوارد والمصروف منها.'));return v}
  const sb=el('div','hsch');const si=document.createElement('input');si.type='search';si.placeholder='ابحث عن صنف…';si.value=HS.sq;sb.append(si);v.append(sb);
  const low=all.filter(feedLow);if(low.length)v.append(el('div','hint lowh','⚠ '+low.length+' صنف قارب يخلص'));
  const box=el('div');v.append(box);
  const paint=()=>{box.replaceChildren();const q=HS.sq.trim();const arr=all.filter(i=>!q||(i.name||'').includes(q)).sort((x,y)=>(feedLow(y)-feedLow(x))||(x.name||'').localeCompare(y.name||''));
    if(!arr.length){box.append(el('div','empty','ما فيه صنف بهذا الاسم.'));return}
    arr.forEach(i=>{const r=el('div','row'),ic=el('div','ic','🌾');r.append(ic);const mn=el('button','main');mn.type='button';const qn=feedQty(i);
      mn.append(el('div','d',i.name));const m=el('div','m');m.append(document.createTextNode('المتوفر '));m.append(el('b',null,(qn%1?qn.toFixed(1):qn)+' '+(i.unit||'')));if(feedLow(i))m.append(el('span','tag bad','قارب يخلص'));else if(+i.min)m.append(el('span','tag mu','الحد '+i.min));mn.append(m);mn.onclick=()=>openFeedItem(i);r.append(mn);
      const ad=el('button','fq','−');ad.type='button';ad.setAttribute('aria-label','صرف من '+i.name);ad.onclick=()=>openFeedMove(i,'out');r.append(ad);box.append(r)})};
  si.oninput=()=>{HS.sq=si.value;paint()};paint();
  return v;
}
export function openFeedForm(edit){
  const st={unit:edit?edit.unit||'كيس':'كيس'};
  const f=mkSheet(edit?'تعديل '+edit.name:'إضافة صنف',`<label for="nm">اسم الصنف</label><input id="nm" type="text" list="fnl" size="1" placeholder="مثال: شعير"><datalist id="fnl"></datalist>
<label>الوحدة</label><div class="chips" id="un"></div>
<div class="row2"><div><label for="q0">${edit?'الكمية الافتتاحية':'الكمية الموجودة الحين'}</label><input id="q0" type="text" inputmode="decimal" size="1" placeholder="0"></div><div><label for="mn">تنبيه إذا قلّ عن <small>(اختياري)</small></label><input id="mn" type="text" inputmode="decimal" size="1" placeholder="مثال: 5"></div></div>
<div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>${edit?'<button class="save alt" id="dl" type="button" style="color:var(--bad)">حذف الصنف</button>':''}`);
  const q=x=>f.querySelector(x);q('#fnl').innerHTML=['شعير','برسيم','أعلاف مركزة','ذرة','نخالة','تبن','رودس','مكعبات'].map(n=>'<option value="'+n+'">').join('');
  if(edit){q('#nm').value=edit.name||'';q('#q0').value=edit.qty0||'';q('#mn').value=edit.min||''}
  const ug=()=>chipsInto(q('#un'),FUNITS.map(u=>[u,u]),k=>st.unit===k,k=>{st.unit=k;ug()});ug();
  q('#sv').onclick=async()=>{const nm=val(f,'#nm');if(!nm){q('#er').textContent='اكتب اسم الصنف.';return}
    if(!edit&&feedItems().some(i=>i.name===nm)){q('#er').textContent='الصنف موجود قبل.';return}
    const id=edit?edit.id:nid('i');q('#sv').disabled=true;
    try{await commit([['items',id,{type:'feed',name:nm,unit:st.unit,qty0:num(q('#q0').value)||0,min:num(q('#mn').value)||0,date:edit?edit.date||today():today(),createdAt:edit?edit.createdAt||Date.now():Date.now()},true]]);closeSheet();toast('تم الحفظ ✓')}catch(x){q('#er').textContent=why(x&&x.code)}q('#sv').disabled=false};
  if(edit)q('#dl').onclick=async()=>{if(!await ask('حذف '+edit.name+' وكل حركاته؟ مصروفات الشراء في المالية تبقى.'))return;try{await commit([['items',edit.id,null],...feedLogs(edit.id).map(l=>['feedlog',l.id,null])]);closeSheet()}catch(x){q('#er').textContent=why(x&&x.code)}};
  showSheet(f,true);
}
export function openFeedItem(i){
  const f=mkSheet(i.name,'');const qn=feedQty(i);
  const top=el('div','fstk'+(feedLow(i)?' low':''));top.append(el('small',null,'المتوفر'),el('b',null,(qn%1?qn.toFixed(1):qn)+' '+(i.unit||'')));if(+i.min)top.append(el('small',null,feedLow(i)?'قارب يخلص (الحد '+i.min+')':'التنبيه عند '+i.min));f.append(top);
  const acts=el('div','bacts');const ab=(t,cls,fn)=>{const b=el('button','bab '+cls,t);b.type='button';b.onclick=()=>{closeSheet();setTimeout(fn,30)};acts.append(b)};
  ab('＋ إضافة مخزون','ok',()=>openFeedMove(i,'in'));ab('− صرف','mu',()=>openFeedMove(i,'out'));f.append(acts);
  const logs=feedLogs(i.id),ins=logs.filter(l=>l.kind==='in'),spent=ins.reduce((s,l)=>s+(+l.price||0),0),inq=ins.reduce((s,l)=>s+(+l.qty||0),0);
  if(spent>0&&inq>0){const kv=el('div','kv');kv.append(el('span',null,'متوسط سعر ال'+(i.unit||'وحدة')),el('strong',null,fmt(spent/inq)+' ريال'));f.append(kv)}
  f.append(el('div','grp','الحركات'));
  if(!logs.length)f.append(el('div','empty','ما فيه حركات للحين.'));
  logs.forEach(l=>{const r=el('div','arow');r.append(el('span',null,(l.kind==='in'?'＋ وارد ':'− صرف ')+l.qty+' '+(i.unit||'')+(l.price?'، '+fmt(l.price)+' ريال':'')+(l.note?'، '+l.note:'')),el('small',null,dstr(l.date)));
    const x=el('button','chip','✕');x.type='button';x.setAttribute('aria-label','حذف الحركة');x.onclick=async ()=>{if(!await ask('حذف الحركة؟'+(l.expIds&&l.expIds.length?' (مصروفها في المالية بيبقى، احذفه من المالية إذا يلزم)':'')))return;commit([['feedlog',l.id,null]]).then(()=>{closeSheet();setTimeout(()=>openFeedItem(i),90)})};r.append(x);f.append(r)});
  const ed=el('button','bed','✏ تعديل الصنف');ed.type='button';ed.onclick=()=>{closeSheet();setTimeout(()=>openFeedForm(i),30)};f.append(ed);
  showSheet(f,true);
}
export function openFeedMove(i,kind){
  const st={payer:store('who')&&WHO().includes(store('who'))?store('who'):'',fin:true};const qn=feedQty(i);
  const f=mkSheet((kind==='in'?'إضافة مخزون: ':'صرف من ')+i.name,`<div class="hint" style="text-align:right">المتوفر الحين: ${qn} ${i.unit||''}</div>
<div class="row2"><div><label for="qt">الكمية (${i.unit||''})</label><input id="qt" class="big-in" type="text" inputmode="decimal" size="1" placeholder="0"></div><div><label for="dt">التاريخ</label><input id="dt" type="date"></div></div>
${kind==='in'?'<label for="pr">السعر الإجمالي <small>(اختياري)</small></label><input id="pr" type="text" inputmode="decimal" size="1" placeholder="0"><div id="fw"><label class="cnt" style="display:flex;align-items:center;gap:8px"><input id="fe" type="checkbox" checked style="width:20px;height:20px;accent-color:var(--acc)"> سجّله كمصروف أعلاف في المالية</label><div id="pyb"><label>مين دفع؟</label><div class="chips" id="py"></div></div></div>':''}
<label for="nt">ملاحظة</label><input id="nt" type="text" size="1" placeholder="${kind==='in'?'مثال: من محل فلان':'مثال: حظيرة A1'}"><div class="err" id="er"></div><button class="save" id="sv" type="button">${kind==='in'?'حفظ الوارد':'حفظ الصرف'}</button>`);
  const q=x=>f.querySelector(x);q('#dt').value=today();
  if(kind==='in'){const paint=()=>{const p=num(q('#pr').value)>0;q('#fw').style.display=p?'block':'none';q('#pyb').style.display=p&&q('#fe').checked?'block':'none'};q('#pr').oninput=paint;q('#fe').onchange=paint;payerPick(q('#py'),st,true);paint()}
  q('#sv').onclick=async()=>{const er=q('#er');er.textContent='';const n=num(q('#qt').value);if(!(n>0)){er.textContent='اكتب الكمية.';return}
    if(kind==='out'&&n>qn&&!await ask('الكمية أكثر من المتوفر ('+qn+'). تكمل؟'))return;
    const date=q('#dt').value||today(),now=Date.now(),id=nid('f'),ops=[],rec={itemId:i.id,kind,qty:n,date,note:val(f,'#nt'),createdAt:now,expIds:[]};
    if(kind==='in'){const pr=num(q('#pr').value)||0;rec.price=pr;
      if(pr>0&&q('#fe').checked){if(!st.payer){er.textContent='اختر مين دفع.';return}
        const ps=payerList(st.payer);ps.forEach((p,k)=>{const eid=nid('x')+k;rec.expIds.push(eid);ops.push(['expenses',eid,{date,desc:'شراء '+n+' '+(i.unit||'')+' '+i.name+(rec.note?'، '+rec.note:''),amount:splitAmt(pr,ps)[k],payer:p,...(ps.length>1?{grp:'g'+now.toString(36)+'f'}:{}),category:'أعلاف',createdAt:now+k,src:'herd',feedId:id}])})}}
    ops.push(['feedlog',id,rec]);q('#sv').disabled=true;
    try{await commit(ops);if(st.payer&&st.payer!=='AN'&&st.payer!=='ALL')store('who',st.payer);closeSheet();toast(kind==='in'?'انضاف للمخزون ✓':'انسجل الصرف ✓')}catch(x){er.textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f,true);
}

/* ================= حجم الخط (شريط) ================= */
export function fsVal(){const v=store('fs');const m={n:1,l:1.15,xl:1.3}[v];if(m)return m;const x=parseFloat(v);return x>=0.7&&x<=1.6?Math.min(x,1.25):1}
// حجم الخط يكبّر الواجهة كلها (الخط والبطاقات والمسافات) مثل جيمناي
export function vpComp(){const R=document.documentElement,oz=R.style.zoom;if(oz)R.style.zoom='';void R.offsetWidth;const sw=Math.min(screen.width,screen.height),iw=innerWidth;window.__baseW=iw;if(oz)R.style.zoom=oz;return (/iP(hone|od|ad)/.test(navigator.userAgent)||navigator.maxTouchPoints>1)&&iw>sw+4&&!matchMedia('(orientation:landscape)').matches?Math.min(iw/sw,2):1}
export function applyFs(){const R=document.documentElement,z=fsVal()*vpComp();R.style.removeProperty('--fs');R.style.zoom=Math.abs(z-1)<.01?'':z.toFixed(4);const zz=Math.abs(z-1)<.01?1:+z.toFixed(4);if(zz!==1){R.style.setProperty('--zh',(innerHeight/zz)+'px');R.style.setProperty('--zw',(innerWidth/zz)+'px');R.style.setProperty('--vw1',(innerWidth/zz/100)+'px')}else{R.style.removeProperty('--zh');R.style.removeProperty('--zw');R.style.removeProperty('--vw1')}try{if(typeof ov!=='undefined'&&ov.classList.contains('on'))fitSheet()}catch(e){}try{if(matchMedia('(display-mode: standalone)').matches||navigator.standalone){let sa=0;const pr=document.createElement('div');pr.style.cssText='position:fixed;top:0;visibility:hidden;padding-top:env(safe-area-inset-top,0px)';(document.body||R).append(pr);sa=parseFloat(getComputedStyle(pr).paddingTop)||0;pr.remove();R.style.setProperty('--tbtop',Math.max(6,70/z-sa).toFixed(1)+'px')}else R.style.removeProperty('--tbtop')}catch(e){}}
__fx.push(()=>{addEventListener('resize',()=>{clearTimeout(applyFs._t);applyFs._t=setTimeout(applyFs,150)});__fx.push(()=>{});addEventListener('pageshow',applyFs);});
__fx.push(()=>{applyFs();});
export function fsSlider(){const w=el('div','fsl');const cur=fsVal();
  const top=el('div','fst');const vb=el('b',null,'×'+cur.toFixed(2));top.append(el('span',null,'أصغر'),vb,el('span',null,'أكبر'));
  const r=document.createElement('input');r.type='range';r.min='0.7';r.max='1.25';r.step='0.05';r.value=String(cur);r.setAttribute('aria-label','حجم الخط');
  const pv=el('div','fsp');pv.append(el('b',null,'تجريبي: مراح طويق'),el('span',null,'رصيد الصندوق 2,046 ريال، وفيه 79 رأس.'));
  r.oninput=()=>{const x=(+r.value);store('fs',String(x));vb.textContent='×'+x.toFixed(2);applyFs()};
  const rs=el('button','bed','رجوع للحجم العادي');rs.type='button';rs.onclick=()=>{r.value='1';r.oninput()};
  w.append(top,r,pv,rs);return w}

__fx.push(()=>{$('#hBell').onclick=openBell;});

export function init_herd_extra() { __fx.forEach(f => f()); }
