import { el } from './partners.js';
import { H, dayDiff, today } from './herd-core.js';
import { dstr } from './herd-ui.js';
import { vOf } from './vaccines.js';
import { VPROG } from './vprog.js';
import { openList, pickField } from './lists.js';

/* ================= أسماء اللقاحات والعلاجات: اختيار بدل الكتابة ================= */
const DEF={'علاج':['بنسلين','إيفرمكتين','مضاد حيوي','فيتامين','خافض حرارة'],'تجريع':['دود','كوكسيديا','مقوي'],'فحص':['فحص عام','فحص حمل','فحص بروسيلا'],
  'مرض':['إسهال','إمساك','نفاخ','حرارة','زكام','كحة','إفرازات أنفية','التهاب رئوي','خمول وضعف','جفاف','جرب','قراد','قمل','ديدان','كوكسيديا','عرج','التهاب حافر','التهاب مفاصل','التهاب عين','التهاب ضرع','خراج','إجهاض','حمى قلاعية','جدري','طاعون','تسمم معوي','تسمم دموي']};
// نفس الاسم لو اختلفت الهمزة أو التاء أو "ال"
export const nrm=s=>String(s||'').replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^\p{L}\p{N} ]/gu,' ').trim().split(/\s+/).map(w=>w.length>4?w.replace(/^ال/,''):w).join(' ');
// لو الدواء مسجل أكثر من مرة: نبدأ باللي فيه كمية وما انتهى، والأقرب انتهاء أول
export const pharmOf=n=>{const k=nrm(n),t=today(),bad=i=>(+i.qty>0?0:2)+(i.expiry&&i.expiry<t?1:0);return k?H.it.filter(i=>i.type==='pharm'&&nrm(i.name)===k).sort((a,b)=>bad(a)-bad(b)||(a.expiry||'9').localeCompare(b.expiry||'9'))[0]||null:null};
export const qf=n=>String(Math.round((+n||0)*100)/100);
export const usedTxt=h=>h.used>0?'استخدم '+qf(h.used)+' '+(h.usedUnit||''):'';
// عمليات تعديل كمية الصيدلية: ترجع المستخدم القديم وتخصم الجديد
export function stockOps(old,item,used){const d={};if(old&&old.usedItem&&old.used>0)d[old.usedItem]=+old.used;if(item&&used>0)d[item.id]=(d[item.id]||0)-used;
  return Object.keys(d).filter(id=>Math.abs(d[id])>1e-9&&H.it.some(i=>i.id===id)).map(id=>['items',id,{qty:firebase.firestore.FieldValue.increment(d[id])},true])}
export function nameList(kind){const out=[],seen=new Set(),add=n=>{n=String(n||'').trim();if(kind==='تطعيم'){const v=vOf(n);if(v)n=v.n}const k=nrm(n);if(k&&!seen.has(k)){seen.add(k);out.push(n)}};
  if(kind==='تطعيم'){VPROG.forEach(v=>add(v.n));add('البروسيلا')}
  if(kind==='علاج'||kind==='تجريع')H.it.filter(i=>i.type==='pharm').forEach(i=>add(i.name));
  const used={};H.he.filter(h=>h.kind===kind&&h.name).forEach(h=>used[h.name]=(used[h.name]||0)+1);Object.keys(used).sort((a,b)=>used[b]-used[a]).slice(0,12).forEach(add);
  (DEF[kind]||[]).forEach(add);return out}
// الاسم المعتمد إذا المكتوب نفسه، وإلا يرجع المكتوب
export function canon(kind,name){const v=kind==='تطعيم'?vOf(name):null;if(v)return v.n;const k=nrm(name);return nameList(kind).find(n=>nrm(n)===k)||String(name||'').trim()}
function dist(a,b){let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]}
export function closeTo(kind,name){const k=nrm(name);if(k.length<3)return '';let best='',bd=k.length>5?3:2;nameList(kind).forEach(n=>{const d=dist(k,nrm(n));if(d>0&&d<bd){bd=d;best=n}});return best}
// خانة الاسم: سطر يفتح قائمة حسب النوع. البحث في القائمة هو نفسه الكتابة، واللي مو موجود ينضاف. onPick يشتغل مع كل تغيير
export function namePick(inp,kindOf,onPick,title){
  const b=el('button','npk'),tip=el('div','hint vwn');inp.before(b);inp.after(tip);inp.style.display='none';b.id=inp.id+'F';const l=inp.parentNode.querySelector('label[for="'+inp.id+'"]');if(l)l.htmlFor=b.id;
  const item=(n,kind)=>{const i=kind==='مرض'||kind==='فحص'?null:pharmOf(n);return {id:n,label:n,sub:i?'في صيدليتك: '+qf(i.qty)+' '+(i.unit||''):'',bad:i&&i.expiry&&i.expiry<today()?'منتهي':''}};
  const pick=v=>{inp.value=v;paint();onPick&&onPick()};
  const put=pickField(b,async()=>{const kind=kindOf(),v=await openList({title:title||(kind==='تطعيم'?'اللقاح':kind==='مرض'?'المرض':'الاسم'),items:nameList(kind).map(n=>item(n,kind)),sel:[inp.value],search:'ابحث أو اكتب اسم جديد',
      make:q=>{const c=canon(kind,q),s=c!==q?c:closeTo(kind,q);if(nrm(c)===nrm(q)&&nameList(kind).some(n=>nrm(n)===nrm(q)))return [];return [...(s?[{id:s,label:'تقصد '+s+'؟'}]:[]),...(c===q?[{id:q,label:'أضف "'+q+'"'}]:[])]}});if(v!==undefined)pick(v)});
  const paint=()=>{const kind=kindOf(),i=kind==='مرض'||kind==='فحص'?null:pharmOf(inp.value),d=i&&i.expiry?dayDiff(today(),i.expiry):null;put(inp.value);
    tip.textContent=!i?'':d!==null&&d<0?'انتبه: منتهي في صيدليتك من '+dstr(i.expiry):'في صيدليتك: '+qf(i.qty)+' '+(i.unit||'')+(d!==null?'، ينتهي '+dstr(i.expiry):'')};
  // set: بعد تعبئة القيمة من الكود. kindChanged: الاسم اللي ما يخص النوع الجديد ينمسح
  const api={tip,set(){if(inp.value)inp.value=canon(kindOf(),inp.value);paint()},kindChanged(){if(inp.value&&!nameList(kindOf()).some(n=>nrm(n)===nrm(canon(kindOf(),inp.value))))inp.value='';paint();onPick&&onPick()}};
  api.set();return api}
