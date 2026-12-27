import { $, BOX, DAYS, FARM, MEM, MON, PIDS, S, WHO, calc, el, fmt, nOp, pcol, pn, shareOf, stText, solo } from './partners.js';
import { closeSheet, showSheet } from './sheets.js';
import { monthName, saveFile, summaryData, vsum } from './finance-view.js';
import { dstr } from './herd-ui.js';
import { fnm } from './firebase.js';
import { H, gname, ymd } from './herd-core.js';

/* ---- Excel ---- */

/* ---- PDF ---- */
export const SAR_PNG='data:image/png;base64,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';
export const loadJS=u=>new Promise((ok,no)=>{const x=document.createElement('script');x.src=u;x.onload=ok;x.onerror=()=>no(new Error('load'));document.head.appendChild(x)});
export const XLSX_URL='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
let xlP=null;
// أداة الإكسل ثقيلة، فنحملها بعد ما يفتح التطبيق أو وقت الحاجة
export const needXlsx=()=>typeof XLSX!=='undefined'?Promise.resolve():(xlP=xlP||loadJS(XLSX_URL).catch(()=>{xlP=null}));
if(typeof window!=='undefined')addEventListener('load',()=>setTimeout(needXlsx,5000));
export const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function tint(color){return new Promise(ok=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);x.globalCompositeOperation='source-in';x.fillStyle=color;x.fillRect(0,0,c.width,c.height);ok(c.toDataURL())};i.onerror=()=>ok('');i.src=SAR_PNG})}

export function pdfPicker(say){
  const n=el('div');
  n.innerHTML='<div class="shh"><h3>تصدير PDF</h3><button class="x" aria-label="إغلاق" id="pdfx">✕</button></div><div style="color:var(--mute);font-size:calc(13px*var(--fs,1));margin-bottom:10px">اختر ما تريد تضمينه في الملف، ويمكنك اختيار أكثر من عنصر.</div><div id="pl"></div><button id="pgo" class="bkb" style="width:100%;margin-top:12px;background:var(--acc);color:var(--on);border:0;height:50px;font-size:calc(16px*var(--fs,1))">تصدير</button>';
  const opts=[['sum','📊','الملخص الكامل',solo()?'الأرصدة والتصنيفات والأشهر':'الأرصدة وحساب الشركاء والتصنيفات والأشهر'],['inc','💰','المبيعات','سجل كل المبيعات'],...MEM.map(m=>['exp:'+m.id,'🔹',solo()?'مصروفات من مالي الخاص':'مصروفات '+m.name,solo()?'ما دفعته من مالك الخاص':'ما دفعه من ماله الخاص']),['exp:'+BOX,'🟡','مصروفات الصندوق','ما صُرف من الصندوق'],['expAll','🧾','جميع المصروفات','الشركاء والصندوق'],['wd','💸',solo()?'سحوبات شخصية':'السحوبات',solo()?'من الصندوق إلى مالك الخاص':'سحب من الصندوق']];
  const pl=n.querySelector('#pl'),chk={};
  opts.forEach(([k,ic,t,d])=>{const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;gap:12px;padding:11px 12px;margin-bottom:8px;border:1px solid var(--line);border-radius:14px;background:var(--card);cursor:pointer';
    l.innerHTML='<input type="checkbox" style="width:22px;height:22px;accent-color:var(--acc);flex:none"><span style="font-size:calc(22px*var(--fs,1))">'+ic+'</span><span style="flex:1;min-width:0"><b style="display:block;font-size:calc(15px*var(--fs,1))">'+esc(t)+'</b><span style="font-size:calc(12px*var(--fs,1));color:var(--mute)">'+d+'</span></span>';
    chk[k]=l.querySelector('input');pl.append(l)});
  chk.sum.checked=true;
  n.querySelector('#pdfx').onclick=closeSheet;
  n.querySelector('#pgo').onclick=async()=>{const sel=new Set(Object.keys(chk).filter(k=>chk[k].checked));if(!sel.size){const b=n.querySelector('#pgo');b.textContent='اختر عنصرًا واحدًا على الأقل.';setTimeout(()=>b.textContent='تصدير',1600);return}
    closeSheet();try{await doPDF(say,sel)}catch(e){if(!(e&&e.name==='AbortError'))say('تعذّر إنشاء الملف. تحقق من الاتصال ثم أعد المحاولة.',1)}};
  showSheet(n);
}
export async function doPDF(say,sel){
  say('جارٍ تجهيز الملف…');
  if(typeof html2canvas==='undefined')await loadJS('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
  if(!(window.jspdf&&window.jspdf.jsPDF))await loadJS('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  try{await document.fonts.ready}catch(e){}
  const cs=getComputedStyle(document.documentElement),h1=cs.getPropertyValue('--hd1').trim()||'#12402f',h2=cs.getPropertyValue('--hd2').trim()||'#2a8a63';
  const c=calc(),{cat,mon}=summaryData(),sar=await tint('#16241d'),sarW=await tint('#ffffff');
  const now=new Date(),dt=DAYS[now.getDay()]+' '+now.getDate()+' '+MON[now.getMonth()]+' '+now.getFullYear();
  const W=794,blocks=[];
  const mk=(html,css)=>{const d=document.createElement('div');d.dir='rtl';d.style.cssText='width:'+W+'px;box-sizing:border-box;background:#fff;color:#16241d;font-family:"IBM Plex Sans Arabic",sans-serif;'+(css||'');d.innerHTML=html;blocks.push(d);return d};
  const num=n=>'<span style="direction:ltr;unicode-bidi:isolate;display:inline-block">'+n+'</span>';
  const rs=(w,col)=>'<img src="'+(col||sar)+'" style="height:'+w+'px;width:auto;vertical-align:middle;margin-inline-end:6px">';
  // header
  const names={sum:'الملخص',inc:'المبيعات',expAll:'كل المصروفات',wd:'السحوبات'};WHO().forEach(p=>names['exp:'+p]=p===BOX?'مصروفات الصندوق':solo()?'مصروفات من مالي الخاص':'مصروفات '+pn(p));if(solo())names.wd='سحوبات شخصية';
  const sub=['sum','inc','expAll',...WHO().map(p=>'exp:'+p),'wd'].filter(k=>sel.has(k)).map(k=>names[k]).join('، ');
  const cashCard='<div style="margin-top:24px;padding:20px 24px;border-radius:26px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.4)"><div style="font-size:15px;opacity:.9">رصيد الصندوق</div>'+
    '<div style="display:flex;align-items:center;gap:12px;direction:ltr;justify-content:flex-end;margin:6px 0 14px"><img src="'+sarW+'" style="height:36px"><span style="font-size:56px;font-weight:700;line-height:1.1">'+fmt(c.box)+'</span></div>'+
    '<div style="display:flex;gap:12px"><div style="padding:8px 16px;border-radius:99px;background:rgba(255,255,255,.18);font-size:17px;font-weight:700;color:#b8f7d5">↑ '+num('+'+fmt(c.R[BOX]))+'</div><div style="padding:8px 16px;border-radius:99px;background:rgba(255,255,255,.18);font-size:17px;font-weight:700;color:#ffd0c8">↓ '+num('−'+fmt(c.P[BOX]+c.wt))+'</div></div></div>';
  mk('<div style="padding:34px 40px '+(sel.has('sum')?'40':'26')+'px;color:#fff;background:linear-gradient(160deg,'+h1+','+h2+');border-radius:0 0 34px 34px">'+
    '<div style="display:flex;justify-content:space-between;align-items:flex-end"><div><div style="font-size:40px;font-weight:700;line-height:1.2">'+esc(FARM&&FARM.name||'')+'</div><div style="font-size:15px;opacity:.9;margin-top:4px">'+esc(sub)+'</div></div><div style="font-size:14px;opacity:.85">'+esc(dt)+'</div></div>'+(sel.has('sum')?cashCard:'')+'</div>','');
  // tiles
  const SUM=sel.has('sum');
  const tile=(l,v,s)=>'<div style="flex:1;padding:14px 16px;border-radius:20px;background:#f3f6f4;border:1px solid #dbe3dd"><div style="font-size:13px;color:#5b6d63">'+l+'</div><div style="font-size:24px;font-weight:700;margin-top:4px">'+num(v)+'</div><div style="font-size:12px;color:#5b6d63;margin-top:2px">'+s+'</div></div>';
  if(SUM)mk('<div style="display:flex;gap:12px;padding:0 40px">'+tile('المصروفات',fmt(c.te),nOp(S.exp.length))+tile('المبيعات',fmt(c.ti),nOp(S.inc.length))+tile(solo()?'سحوبات شخصية':'سحب من الصندوق',fmt(c.wt),nOp(S.wd.length))+tile('الصافي',(c.ti-c.te<0?'−':'')+fmt(Math.abs(c.ti-c.te)),'المبيعات − المصروفات')+'</div>');
  // partners
  const ids=PIDS(),ptot=ids.reduce((s,k)=>s+c.P[k],0)||1;
  if(SUM&&ids.length>1)mk('<div style="margin:0 40px;padding:20px 22px;border-radius:22px;border:1px solid #dbe3dd"><div style="font-size:19px;font-weight:700;margin-bottom:12px">حساب الشركاء</div>'+
    '<div style="display:flex;height:16px;border-radius:99px;overflow:hidden">'+ids.map(k=>'<div style="flex:'+c.P[k]+' 1 0;background:'+pcol(k)+'"></div>').join('')+'</div>'+
    '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 16px;margin-top:12px;font-size:16px">'+ids.map(k=>'<div><span style="color:'+pcol(k)+'">●</span> '+esc(pn(k))+' دفع <b>'+num(fmt(c.P[k]))+'</b> ('+Math.round(c.P[k]/ptot*100)+'%، حصته '+Math.round(shareOf(k)*1000)/10+'%)</div>').join('')+'</div>'+
    '<div style="margin-top:14px;padding-top:12px;border-top:1px dashed #cdd8d1;font-size:18px;font-weight:700;color:'+h1+'">'+(c.tr.length?c.tr.map(t=>esc(pn(t.from))+' يسدد إلى '+esc(pn(t.to))+' '+rs(20,sar)+num(fmt(t.amount))).join('<br>'):'الحساب متوازن، ولا مستحقات على أحد')+'</div></div>');
  // tables
  const th=(a)=>'<tr>'+a.map(x=>'<th style="padding:9px 10px;background:'+h1+';color:#fff;font-size:13px;text-align:right;font-weight:600">'+x+'</th>').join('')+'</tr>';
  const td=(a,b)=>'<tr style="background:'+(b?'#f3f6f4':'#fff')+'">'+a.map((x,i)=>'<td style="padding:8px 10px;font-size:13px;border-bottom:1px solid #e6ece8;'+(i===0?'':'')+'">'+x+'</td>').join('')+'</tr>';
  const title=t=>'<div style="font-size:19px;font-weight:700;margin:0 0 8px">'+t+'</div>';
  const tbl=(t,head,rows,sum)=>'<div style="padding:0 40px">'+(t?title(t):'')+'<table style="width:100%;border-collapse:collapse;border-radius:14px;overflow:hidden;border:1px solid #dbe3dd">'+th(head)+rows.map((x,i)=>td(x,i%2)).join('')+(sum||'')+'</table></div>';
  const WH=WHO(),WHN=WH.map(p=>esc(pn(p)));
  const cr=Object.keys(cat).map(k=>{const v=cat[k],t=vsum(v);return t>0?[k,[esc(k),...WH.map(p=>num(fmt(v[p]||0))),'<b>'+num(fmt(t))+'</b>']]:null}).filter(Boolean);
  if(SUM)mk(tbl('المصروفات حسب التصنيف',['التصنيف',...WHN,'المجموع'],cr.map(x=>x[1])));
  const mk2=Object.keys(mon).sort().map(k=>{const v=mon[k];return [monthName(k),...WH.map(p=>num(fmt(v[p]||0))),'<b>'+num(fmt(vsum(v)))+'</b>']});
  if(SUM)mk(tbl('المصروفات حسب الشهر',['الشهر',...WHN,'المجموع'],mk2));
  const asc=a=>a.slice().sort((x,y)=>(x.date||'9').localeCompare(y.date||'9')||(x.createdAt||0)-(y.createdAt||0));
  const totRow=(n,v,cols)=>'<tr style="background:#dfeae3"><td colspan="'+(cols-1)+'" style="padding:10px;font-size:14px;font-weight:700">الإجمالي ('+nOp(n)+')</td><td style="padding:10px;font-size:15px;font-weight:700">'+num(fmt(v))+'</td></tr>';
  const chunk=(t,head,rows,tot)=>{const n=rows.length;if(!n){mk('<div style="padding:0 40px">'+title(t)+'<div style="padding:14px;border:1px solid #dbe3dd;border-radius:14px;color:#5b6d63;font-size:14px">لا توجد عمليات.</div></div>');return}
    for(let i=0;i<n;i+=20){const last=i+20>=n;mk(tbl(i===0?t:t+' (تابع)',head,rows.slice(i,i+20),last?totRow(n,tot,head.length):''))}};
  const sm=a=>a.reduce((x,e)=>x+(+e.amount||0),0);
  const expRows=(a,withPayer)=>asc(a).map(e=>withPayer?[esc(dstr(e.date)),esc(e.desc||'—'),esc(e.category||'—'),esc(pn(e.payer)),'<b>'+num(fmt(+e.amount||0))+'</b>']:[esc(dstr(e.date)),esc(e.desc||'—'),esc(e.category||'—'),'<b>'+num(fmt(+e.amount||0))+'</b>']);
  const H5=['التاريخ','الوصف','التصنيف','الدافع','المبلغ'],H4=['التاريخ','الوصف','التصنيف','المبلغ'];
  if(sel.has('expAll'))chunk('كل المصروفات',H5,expRows(S.exp,1),sm(S.exp));
  WHO().forEach(who=>{if(!sel.has('exp:'+who))return;const a=S.exp.filter(e=>e.payer===who);chunk(who===BOX?'مصروفات دُفعت من الصندوق':solo()?'مصروفات من مالي الخاص':'مصروفات '+esc(pn(who)),H4,expRows(a,0),sm(a))});
  if(sel.has('inc'))chunk('المبيعات',['التاريخ','الوصف','المبلغ'],asc(S.inc).map(e=>[esc(dstr(e.date)),esc(e.desc||'بيع'),'<b>'+num(fmt(+e.amount||0))+'</b>']),sm(S.inc));
  if(sel.has('wd'))chunk(solo()?'السحب من الصندوق إلى مالي الخاص':'السحوبات من الصندوق',['التاريخ','الوصف','الساحب','المبلغ'],asc(S.wd).map(e=>[esc(dstr(e.date)),esc(e.desc||'سحب من الصندوق'),esc(pn(e.payer)),'<b>'+num(fmt(+e.amount||0))+'</b>']),sm(S.wd));
  const host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;top:0;z-index:-1';blocks.forEach(b=>host.appendChild(b));document.body.appendChild(host);
  try{
    const {jsPDF}=window.jspdf,pdf=new jsPDF({unit:'pt',format:'a4',orientation:'p'});
    const PW=pdf.internal.pageSize.getWidth(),PH=pdf.internal.pageSize.getHeight(),k=PW/W,bot=PH-36;let y=0,pg=1;
    for(let i=0;i<blocks.length;i++){
      const cv=await html2canvas(blocks[i],{scale:2,backgroundColor:'#ffffff',useCORS:true,logging:false});
      const h=cv.height/2*k;
      if(y+h>bot&&y>0){pdf.addPage();pg++;y=0}
      pdf.addImage(cv.toDataURL('image/jpeg',.92),'JPEG',0,y,PW,h);y+=h+(i===0?14:12);
    }
    const n=pdf.getNumberOfPages();
    for(let p=1;p<=n;p++){pdf.setPage(p);pdf.setFontSize(9);pdf.setTextColor(120);pdf.text(String(p)+' / '+n,PW/2,PH-16,{align:'center'})}
    const blob=pdf.output('blob');
    if(await saveFile(blob,fnm()+'_'+(sel.has('sum')&&sel.size===1?'ملخص':'تقرير')+'_'+ymd(now)+'.pdf'))say('تم تجهيز ملف PDF.');
  }finally{host.remove()}
}
export const doExcel=async()=>{
  const st=$('#status');
    await needXlsx();if(typeof XLSX==='undefined'){st.textContent='تعذّر تحميل أداة إكسل. حدّث الصفحة ثم أعد المحاولة.';return}
  const asc=a=>a.slice().sort((x,y)=>(x.date||'').localeCompare(y.date||'')||(x.createdAt||0)-(y.createdAt||0));
  const D=i=>i?new Date(i+'T00:00:00'):'';
  const wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};
  const addSheet=(name,aoa,widths,dateCol)=>{
    const ws=XLSX.utils.aoa_to_sheet(aoa,{cellDates:true});ws['!cols']=widths.map(w=>({wch:w}));
    if(dateCol!=null)for(let r=1;r<aoa.length;r++){const c=ws[XLSX.utils.encode_cell({r,c:dateCol})];if(c&&c.t==='d')c.z='yyyy-mm-dd'}
    XLSX.utils.book_append_sheet(wb,ws,name)};
  const c=calc(),{cat,mon}=summaryData(),WH=WHO(),IDS=PIDS(),hdr=t=>[t,...WH.map(pn),'المجموع'],rv=v=>WH.map(p=>v[p]||0);
  const sum=[hdr('الملخص'),
    ['المصروفات المدفوعة',...WH.map(p=>c.P[p]||0),c.te],['المبيعات (تُضاف إلى الصندوق)',...WH.map(p=>p===BOX?c.ti:''),c.ti],['سحب من الصندوق',...WH.map(p=>p===BOX?'':(c.W[p]||0)),c.wt],['الصافي (المبيعات − المصروفات)',...WH.map(()=>''),c.ti-c.te],['رصيد الصندوق',...WH.map(p=>p===BOX?c.box:''),''],
    ...(IDS.length>1?[['الحصة',...WH.map(p=>p===BOX?'':Math.round(shareOf(p)*1000)/10+'%'),''],['الرصيد (له + / عليه −)',...WH.map(p=>p===BOX?'':Math.round(c.net[p]||0)),''],[],['التسوية',stText(c).join('، ')]]:[]),[],
    hdr('حسب التصنيف'),...Object.keys(cat).map(k=>[k,...rv(cat[k]),vsum(cat[k])]),[],
    hdr('حسب الشهر'),...Object.keys(mon).sort().map(k=>{const[y,m]=k?k.split('-'):[];return[k?MON[+m-1]+' '+y:'بدون تاريخ',...rv(mon[k]),vsum(mon[k])]})];
  addSheet('الملخص',sum,[30,...WH.map(()=>16),16]);
  addSheet('المصروفات',[['التاريخ','التفاصيل','المبلغ','الدافع','التصنيف'],...asc(S.exp).map(e=>[D(e.date),e.desc||'',+e.amount||0,pn(e.payer),e.category||''])],[13,34,12,13,18],0);
  addSheet('سحب من الصندوق',[['التاريخ','التفاصيل','المبلغ','الساحب'],...asc(S.wd).map(e=>[D(e.date),e.desc||'',+e.amount||0,pn(e.payer)])],[13,34,12,13],0);
  addSheet('المبيعات',[['التاريخ','التفاصيل','المبلغ'],...asc(S.inc).map(e=>[D(e.date),e.desc||'',+e.amount||0])],[13,34,12],0);
  if(H.an.length){addSheet('الحلال',[['الرقم','الاسم','الجنس','السلالة','تاريخ الميلاد','الحظيرة','الحالة','سعر الشراء','سعر البيع'],...H.an.map(a=>[a.tag||'',a.name||'',a.sex||'',a.breed||'',D(a.birth),gname(a.groupId),a.status||'',a.buyPrice||'',a.salePrice||''])],[10,14,8,14,13,14,10,11,11],4)}
  try{
    const buf=XLSX.write(wb,{bookType:'xlsx',type:'array'});
    const fn='حسابات_'+fnm()+'_'+ymd(new Date())+'.xlsx';
    const blob=new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    await saveFile(blob,fn);
    st.textContent='';
  }catch(e){st.textContent=e&&(e.name==='AbortError'||e.code==='declined')?'':'تعذّر حفظ الملف. أعد المحاولة.'}
};
