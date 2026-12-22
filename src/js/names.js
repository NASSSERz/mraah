import { el, num } from './partners.js';
import { H, dayDiff, today } from './herd-core.js';
import { dstr } from './herd-ui.js';
import { VPROG, vOf } from './vaccines.js';

/* ================= أسماء اللقاحات والعلاجات: اختيار بدل الكتابة ================= */
const DEF={'علاج':['بنسلين','إيفرمكتين','مضاد حيوي','فيتامين','خافض حرارة'],'تجريع':['دود','كوكسيديا','مقوي'],'فحص':['فحص عام','فحص حمل','فحص بروسيلا'],
  'مرض':['إسهال','التهاب رئوي','جرب','حمى قلاعية','جدري','عرج','نفاخ','التهاب ضرع']};
// نفس الاسم لو اختلفت الهمزة أو التاء أو "ال"
export const nrm=s=>String(s||'').replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^\p{L}\p{N} ]/gu,' ').trim().split(/\s+/).map(w=>w.length>4?w.replace(/^ال/,''):w).join(' ');
// لو الدواء مسجل أكثر من مرة: نبدأ باللي فيه كمية وما انتهى، والأقرب انتهاء أول
export const pharmOf=n=>{const k=nrm(n),t=today(),bad=i=>(+i.qty>0?0:2)+(i.expiry&&i.expiry<t?1:0);return k?H.it.filter(i=>i.type==='pharm'&&nrm(i.name)===k).sort((a,b)=>bad(a)-bad(b)||(a.expiry||'9').localeCompare(b.expiry||'9'))[0]||null:null};
export const qf=n=>String(Math.round((+n||0)*100)/100);
export const usedTxt=h=>h.used>0?'استخدم '+qf(h.used)+' '+(h.usedUnit||''):'';
// عمليات تعديل كمية الصيدلية: ترجع المستخدم القديم وتخصم الجديد
export function stockOps(old,item,used){const d={};if(old&&old.usedItem&&old.used>0)d[old.usedItem]=+old.used;if(item&&used>0)d[item.id]=(d[item.id]||0)-used;
  return Object.keys(d).filter(id=>Math.abs(d[id])>1e-9&&H.it.some(i=>i.id===id)).map(id=>['items',id,{qty:firebase.firestore.FieldValue.increment(d[id])},true])}
// خانة "كم استخدمت": تطلع بس إذا الدواء المختار موجود في الصيدلية
export function useField(after,nameOf,edit){
  const w=el('div','usef'),l=el('label',null,'كم استخدمت؟ '),sm=el('small'),i=el('input'),h=el('div','hint');i.id='us';i.type='text';i.inputMode='decimal';i.placeholder='0';i.size=1;l.htmlFor='us';l.append(sm);w.append(l,i,h);after.after(w);
  if(edit&&edit.used>0)i.value=qf(edit.used);
  const item=()=>{const n=nameOf(),o=edit&&edit.usedItem?H.it.find(x=>x.id===edit.usedItem&&nrm(x.name)===nrm(n)):null;return o||pharmOf(n)};
  const have=x=>(+x.qty||0)+(edit&&edit.usedItem===x.id?+edit.used||0:0);
  const paint=()=>{const x=item();w.style.display=x?'':'none';if(!x)return;const u=num(i.value)||0,r=have(x)-u;sm.textContent='('+(x.unit||'الكمية')+'، اختياري)';h.textContent=u>0?(r<0?'المتوفر '+qf(have(x))+' '+(x.unit||'')+' بس':'يبقى في الصيدلية '+qf(r)+' '+(x.unit||'')):'';h.classList.toggle('vwn',r<0)};
  i.addEventListener('input',paint);
  // read: يرجع {err} أو {rec,ops} للحفظ
  return {paint,read(){const x=item(),u=x?num(i.value)||0:0;if(x&&u>have(x)+1e-9)return {err:'المتوفر من '+x.name+' '+qf(have(x))+' '+(x.unit||'')+' بس. عدّل الكمية في الصيدلية إذا عندك أكثر.'};
    return {rec:{used:u,usedItem:u>0?x.id:'',usedUnit:u>0?x.unit||'':''},ops:stockOps(edit,x,u)}}}}
export function nameList(kind){const out=[],seen=new Set(),add=n=>{n=String(n||'').trim();if(kind==='تطعيم'){const v=vOf(n);if(v)n=v.n}const k=nrm(n);if(k&&!seen.has(k)){seen.add(k);out.push(n)}};
  if(kind==='تطعيم'){VPROG.forEach(v=>add(v.n));add('البروسيلا')}
  if(kind==='علاج'||kind==='تجريع')H.it.filter(i=>i.type==='pharm').forEach(i=>add(i.name));
  const used={};H.he.filter(h=>h.kind===kind&&h.name).forEach(h=>used[h.name]=(used[h.name]||0)+1);Object.keys(used).sort((a,b)=>used[b]-used[a]).slice(0,12).forEach(add);
  (DEF[kind]||[]).forEach(add);return out}
// الاسم المعتمد إذا المكتوب نفسه، وإلا يرجع المكتوب
export function canon(kind,name){const v=kind==='تطعيم'?vOf(name):null;if(v)return v.n;const k=nrm(name);return nameList(kind).find(n=>nrm(n)===k)||String(name||'').trim()}
function dist(a,b){let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]}
export function closeTo(kind,name){const k=nrm(name);if(k.length<3)return '';let best='',bd=k.length>5?3:2;nameList(kind).forEach(n=>{const d=dist(k,nrm(n));if(d>0&&d<bd){bd=d;best=n}});return best}
// يحوّل خانة الاسم لأزرار، و"اسم ثاني" يفتح الكتابة. onPick يشتغل مع كل تغيير
export function namePick(inp,kindOf,onPick){
  const box=el('div','chips npk'),tip=el('div','hint vwn');inp.before(box);inp.after(tip);inp.placeholder='اكتب الاسم';let own=false;
  const paint=()=>{const kind=kindOf(),ls=nameList(kind),cur=nrm(inp.value);box.replaceChildren();
    const chip=(t,on,fn)=>{const b=el('button','chip',t);b.type='button';b.setAttribute('aria-pressed',String(on));b.onclick=fn;box.append(b)};
    ls.forEach(n=>chip(n,!own&&nrm(n)===cur,()=>{own=false;inp.value=n;paint();onPick&&onPick()}));
    chip('اسم ثاني',own,()=>{own=true;inp.value='';paint();onPick&&onPick();inp.focus()});
    inp.style.display=own?'':'none';note()};
  const note=()=>{tip.replaceChildren();const kind=kindOf();
    if(own){const c=canon(kind,inp.value),s=c!==inp.value.trim()?c:closeTo(kind,inp.value);if(inp.value.trim()&&s){const b=el('button','nfix','تقصد '+s+'؟');b.type='button';b.onclick=()=>{own=false;inp.value=s;paint();onPick&&onPick()};tip.append(b)}return}
    const i=kind==='مرض'||kind==='فحص'?null:pharmOf(inp.value);if(!i)return;const d=i.expiry?dayDiff(today(),i.expiry):null;
    tip.textContent=d!==null&&d<0?'انتبه: منتهي في صيدليتك من '+dstr(i.expiry):'في صيدليتك: '+qf(i.qty)+' '+(i.unit||'')+(d!==null?'، ينتهي '+dstr(i.expiry):'')};
  inp.addEventListener('input',()=>{note();onPick&&onPick()});
  // set: بعد تعبئة القيمة من الكود. kindChanged: إذا الاسم المختار ما يخص النوع الجديد نمسحه
  const has=()=>nameList(kindOf()).some(n=>nrm(n)===nrm(canon(kindOf(),inp.value)));
  const api={tip,set(){own=!!inp.value.trim()&&!has();if(!own&&inp.value)inp.value=canon(kindOf(),inp.value);paint()},kindChanged(){if(!own&&inp.value&&!has())inp.value='';paint();onPick&&onPick()}};
  api.set();return api}
