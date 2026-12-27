import { BOXN, FARM, MEM, PIDS, el, toast, why } from './partners.js';
import { closeSheet, head, showSheet } from './sheets.js';
import { fref } from './firebase.js';
import { render } from './finance-view.js';

/* ألوان الشركاء والصندوق وبطاقة الصندوق (يختارها المستخدم) */
export const CPAL=['#5E9E8D','#D2975D','#6F8FAF','#C0796B','#9A86B8'];
export function inkOn(c){const h=String(c||'').replace('#','');if(h.length<6)return '#fff';const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);return (0.299*r+0.587*g+0.114*b)/255>0.62?'#1F1E1C':'#fff'}
export function applyPColors(){const C=(FARM&&FARM.colors)||{};let css='';
  const one=(k,c)=>{if(!/^#[0-9a-fA-F]{6}$/.test(c||''))return;css+=`.d${k},.s${k},.c${k}{background:${c}!important;color:${inkOn(c)}!important}.tag.${k}{background:color-mix(in srgb,${c} 16%,transparent)!important;color:color-mix(in srgb,${c} 55%,var(--ink))!important}`};
  PIDS().forEach((id,i)=>one('P'+(i%6),C[id]));one('B',C.box);
  const cc=C.boxCard;if(/^#[0-9a-fA-F]{6}$/.test(cc||'')){const ink=inkOn(cc);const R=':root:not(#z):not(#zz):not(#zzz) ';css+=`${R}.cash,${R}[data-theme] .cash{background:linear-gradient(135deg,color-mix(in srgb,${cc} 72%,#fff) 0%,${cc} 100%)!important;background-image:linear-gradient(135deg,color-mix(in srgb,${cc} 72%,#fff) 0%,${cc} 100%)!important}${R}.cash .l,${R}.cash .v,${R}.cash #cashV{color:${ink}!important}${R}.cash .v .sar{background-color:${ink}!important;color:${ink}!important}`}
  let st=document.getElementById('pcols');if(!st){st=document.createElement('style');st.id='pcols';document.head.append(st)}st.textContent=css}
export function openPColors(){
  const C=Object.assign({},(FARM&&FARM.colors)||{});
  const f=el('div');f.append(head('الألوان'));f.append(el('p','hint','ألوان من هوية التطبيق تظهر بوضوح في الوضعين الفاتح والداكن. اختر لونًا لكل شريك وللصندوق ولبطاقة الرصيد.'));
  const row=(key,label,def)=>{const w=el('div','pcrow');const hd=el('div','pch');const sw=el('i','pcsw');const set=()=>{sw.style.background=C[key]||def||'transparent';sw.classList.toggle('none',!C[key]&&!def)};hd.append(sw,el('b',null,label));w.append(hd);
    const g=el('div','pcg');CPAL.forEach(c=>{const b=el('button','pcb');b.type='button';b.style.background=c;b.setAttribute('aria-label',c);b.onclick=()=>{C[key]=c;paint()};g.append(b)});
    const rs=el('button','pcrs','افتراضي');rs.type='button';rs.onclick=()=>{delete C[key];paint()};g.append(rs);w.append(g);
    const paint=()=>{set();[...g.querySelectorAll('.pcb')].forEach(b=>b.classList.toggle('on',!!C[key]&&b.style.background&&rgbHex(b.style.background)===String(C[key]).toLowerCase()))};paint();return w};
  MEM.forEach(m=>f.append(row(m.id,m.name||'شريك')));f.append(row('box',BOXN||'الصندوق'));f.append(row('boxCard','بطاقة رصيد الصندوق'));
  const er=el('div','err');const sv=el('button','save','حفظ الألوان');sv.type='button';
  sv.onclick=async()=>{sv.disabled=true;try{await fref().update({colors:C});FARM.colors=C;applyPColors();closeSheet();toast('تم حفظ الألوان ✓');try{render()}catch(e){}}catch(x){er.textContent=why(x&&x.code)}sv.disabled=false};
  f.append(er,sv);showSheet(f,true)}
export function rgbHex(c){const m=String(c).match(/\d+/g);return m?'#'+m.slice(0,3).map(x=>(+x).toString(16).padStart(2,'0')).join(''):String(c).toLowerCase()}
