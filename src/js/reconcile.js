import { FARM, MEM, S, el, fmt, set_FARM, set_MEM, toast, why, ask } from './partners.js';
import { H, commit } from './herd-core.js';
import { head, nextSheet, showSheet } from './sheets.js';
import { dstr } from './herd-ui.js';
import { applyPColors } from './box-colors.js';

/* مطابقة البيع والذبح: البيع لازم عليه فلوس، والذبح بدون فلوس */
export function openReconcile(){
  const inc=(S.inc||[]),tagsIn=d=>new Set((String(d||'').match(/\d+/g)||[]));
  const incOf=a=>{if(a.saleId){const r=inc.find(x=>x.id===a.saleId);if(r)return r}return inc.find(x=>(x.animals||[]).includes(a.id))||(a.tag?inc.find(x=>/بيع|مبيع/.test(x.desc||'')&&tagsIn(x.desc).has(String(a.tag))):null)};
  const sold=H.an.filter(a=>a.status==='مباع'),sl=H.an.filter(a=>a.status==='مذبوح');
  const soldNo=sold.filter(a=>!incOf(a)&&!(+a.salePrice>0)),soldYes=sold.filter(a=>incOf(a)||+a.salePrice>0),slMoney=sl.filter(a=>incOf(a)||+a.salePrice>0);
  const linked=new Set();sold.concat(sl).forEach(a=>{const r=incOf(a);if(r)linked.add(r.id)});
  const saleInc=inc.filter(x=>(x.src==='herd'||/بيع|مبيع/.test(x.desc||''))&&!linked.has(x.id));
  const f=el('div');f.append(head('مطابقة البيع والذبح'));
  f.append(el('p','hint','يجب أن يكون للبيع مبلغ في المالية، وأن يكون الذبح بلا مبلغ. هنا تظهر الحالات غير المطابقة.'));
  const sm=el('div','rcsum');const kv=(l,v,c)=>{const b=el('div','rck '+(c||''));b.append(el('b',null,String(v)),el('small',null,l));sm.append(b)};
  kv('مباع بمبلغ',soldYes.length,'ok');kv('مباع بدون مبلغ',soldNo.length,soldNo.length?'warn':'');kv('مذبوح',sl.length);kv('مذبوح بمبلغ',slMoney.length,slMoney.length?'bad':'');f.append(sm);
  const sec=(t,arr,row,empty)=>{const g=el('div','fgrp');g.append(el('label',null,t));if(!arr.length)g.append(el('div','empty',empty));arr.forEach(x=>g.append(row(x)));f.append(g);return g};
  const nm=a=>'#'+(a.tag||'—')+' '+(a.color||'')+(a.breed?' · '+a.breed:'');
  const g1=sec('مباع بدون مبلغ (غالباً ذبح)',soldNo,a=>{const r=el('div','rcr');r.append(el('span',null,nm(a)));const b=el('button','rcb','تحويل إلى مذبوح');b.type='button';b.onclick=async()=>{b.disabled=true;try{await commit([['animals',a.id,{status:'مذبوح',endNote:'ذبيحة'},true]]);r.remove();toast('تم التحويل إلى مذبوح ✓')}catch(x){b.disabled=false;toast(why(x&&x.code))}};r.append(b);return r},'كل المباع له مبلغ ✓');
  if(soldNo.length>1){const all=el('button','save','تحويل الكل إلى مذبوح ('+soldNo.length+')');all.type='button';all.onclick=async()=>{if(!await ask('تحويل '+soldNo.length+' رأس من مباع إلى مذبوح؟'))return;all.disabled=true;try{await commit(soldNo.map(a=>['animals',a.id,{status:'مذبوح',endNote:'ذبيحة'},true]));toast('تم ✓');nextSheet(openReconcile,'same')}catch(x){all.disabled=false;toast(why(x&&x.code))}};g1.append(all)}
  sec('مذبوح وله مبلغ (يجب أن يكون مباعًا)',slMoney,a=>{const r=el('div','rcr');const m=incOf(a);r.append(el('span',null,nm(a)+(m?' · '+fmt(m.amount)+' ريال':'')));const b=el('button','rcb','تحويل إلى مباع');b.type='button';b.onclick=async()=>{b.disabled=true;try{await commit([['animals',a.id,Object.assign({status:'مباع'},m?{saleId:m.id}:{},m&&m.date&&!a.soldAt?{soldAt:m.date}:{},m&&!(+a.salePrice>0)?{salePrice:Math.round((+m.amount||0)/Math.max(1,(m.animals||[]).length))}:{}),true]]);r.remove();toast('تم التحويل إلى مباع ✓')}catch(x){b.disabled=false}};r.append(b);return r},'لا يوجد ✓');
  sec('مبيعات في المالية غير مرتبطة برأس',saleInc,x=>{const r=el('div','rcr');r.append(el('span',null,(x.desc||'بيع')+' · '+dstr(x.date)),el('b',null,fmt(x.amount)+' ريال'));return r},'كل المبيعات مربوطة ✓');
  showSheet(f,true)}
export function setFarm(f){
  set_FARM(f);const m=f.members||{};
  set_MEM(Object.keys(m).map(id=>({id,...m[id]})).sort((a,b)=>(a.order||0)-(b.order||0)||(a.name||'').localeCompare(b.name||'')));
  document.querySelectorAll('.fname').forEach(x=>x.textContent=f.name||'مراحي');document.querySelectorAll('.topbar').forEach(x=>x.dataset.farm=f.name||'مراحي');document.title=(f.name?f.name+'، ':'')+'حلالي';
  try{applyPColors()}catch(e){}
}
