import { el } from './partners.js';
import { svgOf } from './icons.js';

/* ================= رأس صفحة الحيوان (طريقة السناب) =================
   الصورة ثابتة فوق والمحتوى يطلع عليها، ولما يوصل الشريط يصير فيه الاسم.
   السحب لتحت، أو الضغط على الصورة، يكبّرها كاملة. كل القياسات من متغير واحد: --snh */
const NM=96,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function headHero(f,{photo,file,tag,col,title,sub,onBack,onMore}){
  // الصورة ممكن توصل بعدين (تنزل من الخادم لما تنفتح الصفحة)
  const later=photo&&typeof photo.then==='function'?photo:null;if(later)photo='';
  const bar=el('div','snb'),hb=el('div','hbar'),btn=(l,i,fn)=>{const b=el('button','glass');b.type='button';b.setAttribute('aria-label',l);b.innerHTML=i;b.onclick=fn;return b};
  hb.append(btn('رجوع','<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',onBack),el('b','snt',title),btn('خيارات الرأس',svgOf('dots',22),onMore));bar.append(hb);
  const ph=el('div','snp'),nm=el('div','snn'),tx=el('div','snx');
  tx.append(el('h2',null,title));if(sub)tx.append(el('small',null,sub));nm.append(tag,tx);
  const cam=el('label','glass snm');cam.setAttribute('aria-label',photo?'تغيير الصورة':'إضافة صورة');cam.innerHTML=svgOf('camera',20);cam.append(file);nm.append(cam);f.classList.toggle('nop',!photo);
  let im=null,H0=0,max=0,open=false,cur=0,topc='';
  const box=()=>f.closest('.sheet'),root=document.documentElement;
  // لون أعلى الصورة: شريط الساعة ياخذه عشان الصورة تبان واصلة لفوق
  const tint=h=>{if(!im||!im.naturalWidth)return;try{const w=im.naturalWidth,n=im.naturalHeight,k=Math.max(ph.clientWidth/w,h/n),c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.drawImage(im,0,Math.max(0,(n-h/k)/2),w,Math.max(1,n*.04),0,0,1,1);const d=x.getImageData(0,0,1,1).data;topc='rgb('+d[0]+','+d[1]+','+d[2]+')';f.style.setProperty('--topc',topc)}catch(e){}};
  const paint=()=>{const b=box();if(!b||!f.isConnected)return;const st=Math.max(0,b.scrollTop),end=Math.max(1,cur-bar.offsetHeight-NM/2),on=st>=end;
    f.style.setProperty('--snd',clamp(st/end,0,1).toFixed(3));bar.classList.toggle('on',on);root.style.setProperty('--sbc',on?'var(--bg)':topc||(photo?col:'var(--bg)'))};
  const set=h=>{cur=h;f.style.setProperty('--snh',h.toFixed(1)+'px')};
  const size=()=>{const b=box();if(!b||!b.clientWidth)return;const w=b.clientWidth;H0=im?Math.min(w,b.clientHeight*.48):bar.offsetHeight+NM;max=im&&im.naturalWidth?Math.max(H0,Math.min(w*im.naturalHeight/im.naturalWidth,b.clientHeight*.78)):H0;if(max-H0<24)max=H0;set(open?max:H0);tint(cur);paint()};
  const toggle=o=>{open=o&&max>H0;set(open?max:H0);tint(cur);paint()};
  if(photo){im=new Image();im.alt='صورة الرأس';im.onload=size;im.src=photo;ph.append(im);ph.onclick=()=>toggle(!open)}
  if(photo)ph.append(el('i','sng'),el('i','snk'));
  if(later)later.then(src=>{if(!src||!f.isConnected||im)return;photo=src;f.classList.remove('nop');cam.setAttribute('aria-label','تغيير الصورة');
    im=new Image();im.alt='صورة الرأس';im.onload=size;im.src=src;ph.append(im,el('i','sng'),el('i','snk'));ph.onclick=()=>toggle(!open)});
  // السحب لتحت وإحنا في أول الصفحة
  let y0=0,x0=0,pull=false,ok=false;const zoom=()=>parseFloat(root.style.zoom)||1;
  f.addEventListener('touchstart',e=>{const b=box();ok=!!b&&b.scrollTop<=0&&max>H0&&!open&&e.touches.length===1;pull=false;y0=e.touches[0].clientY;x0=e.touches[0].clientX},{passive:true});
  f.addEventListener('touchmove',e=>{if(!ok)return;const dy=(e.touches[0].clientY-y0)/zoom(),dx=(e.touches[0].clientX-x0)/zoom();
    if(!pull){if(Math.abs(dx)>Math.abs(dy)||dy<0){ok=false;return}if(dy<6)return;pull=true;f.classList.add('pull')}
    if(e.cancelable)e.preventDefault();const g=max-H0,d=Math.max(0,dy)*.8;set(H0+(d<g?d:g+(d-g)*.15))},{passive:false});
  const end=()=>{if(!pull)return;pull=ok=false;f.classList.remove('pull');toggle(cur-H0>(max-H0)*.3)};
  f.addEventListener('touchend',end);f.addEventListener('touchcancel',end);
  // لو نزل وهي مكبّرة نرجّعها لحجمها بدون ما يتحرك المحتوى
  let t=0;const off=()=>{document.removeEventListener('scroll',fn,true);removeEventListener('resize',rs)};
  const fn=e=>{if(!f.isConnected){off();return}if(e.target!==box())return;paint();clearTimeout(t);
    if(open)t=setTimeout(()=>{const b=box(),g=max-H0;if(!b||!open||b.scrollTop<g)return;f.classList.add('pull');const y=b.scrollTop;toggle(false);b.scrollTop=y-g;requestAnimationFrame(()=>f.classList.remove('pull'))},180)};
  const rs=()=>f.isConnected?size():off();
  document.addEventListener('scroll',fn,true);addEventListener('resize',rs);
  f.append(ph,bar,nm);f.style.setProperty('--topc',col);return size}
