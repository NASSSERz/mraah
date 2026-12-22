import { el } from './partners.js';
import { H, dayDiff, today } from './herd-core.js';
import { dstr } from './herd-ui.js';
import { VPROG, vOf } from './vaccines.js';

/* ================= أسماء اللقاحات والعلاجات: اختيار بدل الكتابة ================= */
const DEF={'علاج':['بنسلين','إيفرمكتين','مضاد حيوي','فيتامين','خافض حرارة'],'تجريع':['دود','كوكسيديا','مقوي'],'فحص':['فحص عام','فحص حمل','فحص بروسيلا'],
  'مرض':['إسهال','التهاب رئوي','جرب','حمى قلاعية','جدري','عرج','نفاخ','التهاب ضرع']};
// نفس الاسم لو اختلفت الهمزة أو التاء أو "ال"
export const nrm=s=>String(s||'').replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^\p{L}\p{N} ]/gu,' ').trim().split(/\s+/).map(w=>w.length>4?w.replace(/^ال/,''):w).join(' ');
export const pharmOf=n=>H.it.find(i=>i.type==='pharm'&&nrm(i.name)===nrm(n))||null;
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
    const i=kind==='علاج'||kind==='تجريع'?pharmOf(inp.value):null;if(!i)return;const d=i.expiry?dayDiff(today(),i.expiry):null;
    tip.textContent=d!==null&&d<0?'انتبه: منتهي في صيدليتك من '+dstr(i.expiry):'في صيدليتك: '+(i.qty||0)+' '+(i.unit||'')+(d!==null?'، ينتهي '+dstr(i.expiry):'')};
  inp.addEventListener('input',()=>{note();onPick&&onPick()});
  // set: بعد تعبئة القيمة من الكود. kindChanged: إذا الاسم المختار ما يخص النوع الجديد نمسحه
  const has=()=>nameList(kindOf()).some(n=>nrm(n)===nrm(canon(kindOf(),inp.value)));
  const api={set(){own=!!inp.value.trim()&&!has();if(!own&&inp.value)inp.value=canon(kindOf(),inp.value);paint()},kindChanged(){if(!own&&inp.value&&!has())inp.value='';paint();onPick&&onPick()}};
  api.set();return api}
