import { MON, el, store } from './partners.js';
import { H, addDays, alive, dayDiff, pad2, spOf, today, ymd } from './herd-core.js';
import { dstr, renderHerd } from './herd-ui.js';
import { openHealth } from './herd-ops.js';
import { spList } from './herd-features.js';

/* ================= برنامج التحصينات السنوي للأغنام ================= */
// doses: كل جرعة في السنة وأشهرها المسموحة (بالترتيب)
export const VPROG=[
 {k:'fmd',n:'حمى قلاعية',re:/قلاعي/,rep:'كل 4 إلى 6 أشهر',doses:[[3],[9]]},
 {k:'pox',n:'الجدري',re:/جدري/,rep:'سنوياً',doses:[[10]]},
 {k:'ent',n:'التسمم المعوي',re:/معوي/,rep:'كل 6 أشهر',doses:[[3],[9,10]]},
 {k:'hem',n:'التسمم الدموي',re:/دموي/,rep:'كل 6 أشهر أو سنوياً',doses:[[3,4],[9]]},
 {k:'ppr',n:'الطاعون',re:/طاعون/,rep:'سنوياً',doses:[[4,5]]},
 {k:'ccpp',n:'أبو رمح (الكفت)',re:/رمح|كفت/,rep:'سنوياً',doses:[[10,11]]},
];
export const VNOTES=['الفاصل بين كل لقاح وآخر من 14 إلى 21 يوم.','الجدري يُعطى بعد الحمى القلاعية بـ3 أسابيع.','الجدري يُعطى قبل لقاح المعوي أو أبو رمح.','التسمم الدموي ممكن سنوياً أو كل 6 أشهر.'];
export const vOf=name=>VPROG.find(v=>v.re.test(name||''))||null;
export const vSheep=()=>alive().filter(a=>spOf(a)==='غنم');
const vRecs=v=>H.he.filter(h=>h.kind==='تطعيم'&&h.date&&v.re.test(h.name||''));
const vWins=v=>{const y=+today().slice(0,4),out=[];for(let i=y-1;i<=y+1;i++)v.doses.forEach(ms=>out.push({ms,a:i+'-'+pad2(ms[0])+'-01',b:ymd(new Date(i,ms[ms.length-1],0))}));return out.sort((x,z)=>x.a.localeCompare(z.a))};
export const vMonths=ms=>ms.map(m=>MON[m-1]).join(' أو ');
// كم رأس من الغنم الموجودة أخذ اللقاح من تاريخ معيّن
function vCover(v,from){const all=vSheep(),got=new Set();vRecs(v).filter(h=>h.date>=from&&h.date<=today()).forEach(h=>{const t=h.target||{};all.forEach(a=>{if(t.t==='all'||t.t==='group'&&a.groupId===t.id||t.t==='ids'&&(t.ids||[]).includes(a.id))got.add(a.id)})});return got.size}
// الحالة: now وقته الحين، late فات قبل أقل من 45 يوم، done تم، next ما جاء وقته
export function vState(v){const t=today(),ws=vWins(v),n=vSheep().length,cur=ws.find(w=>w.a<=t&&t<=w.b),past=ws.filter(w=>w.b<t).pop(),nx=ws.find(w=>w.a>t);
  const w=cur||(past&&dayDiff(past.b,t)<=45?past:null);
  if(!w)return {s:'next',nx,got:0,n};
  const got=vCover(v,addDays(w.a,-30)),ok=n>0&&got>=n*.8;
  return {s:ok?'done':cur?'now':'late',w,nx,got,n}}
// تنبيه الفواصل: يرجع نص إذا التاريخ قريب من لقاح ثاني أو الترتيب غلط
export function vWarn(v,date,skipId){if(!v||!date)return '';
  for(const h of H.he){if(h.id===skipId||h.kind!=='تطعيم'||!h.date)continue;const o=vOf(h.name);if(!o||o===v)continue;const d=dayDiff(h.date,date),need=v.k==='pox'&&o.k==='fmd'?21:14;
    if(d>=0&&d<need)return 'الفاصل قليل: '+o.n+' كان في '+dstr(h.date)+'. الأفضل من '+dstr(addDays(h.date,need))+'.'}
  const m=+date.slice(5,7);if((v.k==='ent'||v.k==='ccpp')&&m>=9&&m<=11&&!vRecs(VPROG[1]).some(h=>h.date>=date.slice(0,4)+'-09-01'&&h.date<=date))return 'الجدري يُعطى قبل هذا اللقاح، وما هو مسجل هالموسم.';
  return ''}
export const vOn=()=>store('vprog')!=='0';
export function vAlerts(){if(!vOn()||!vSheep().length)return [];const t=today();
  return VPROG.map(v=>({v,x:vState(v)})).filter(({v,x})=>x.s==='now'&&!vRecs(v).some(h=>h.next&&!h.nextDone&&dayDiff(t,h.next)<=14)).map(({v,x})=>{const d=dayDiff(t,x.w.b);return {k:'v',d,v,ic:'💉',t:'وقت تطعيم '+v.n,s:(d?'باقي '+d+' يوم على نهاية الموعد':'آخر يوم في الموعد')+(x.got?'، تم '+x.got+' من '+x.n:'')}})}
// يفتح النموذج معبّى: الاسم، الغنم كلها، والموعد القادم حسب البرنامج
export function openVacc(v){const t=today(),x=vState(v),mix=spList().length>1,pend=vRecs(v).filter(h=>h.next&&!h.nextDone&&dayDiff(t,h.next)<=30).sort((a,b)=>a.next.localeCompare(b.next))[0]||null;
  window._pf={k:'health',kind:'تطعيم',name:v.n,t:mix?'ids':'all',ids:mix?vSheep().map(a=>a.id):[],gid:'',cost:'',payer:'',date:t,next:x.nx?x.nx.a:''};openHealth(null,null,pend)}
export function vaccProgram(){
  const c=el('section','card2 vprog');c.append(el('h2',null,'برنامج التحصينات السنوي'));
  const ord={now:0,late:1,next:2,done:3};
  VPROG.map(v=>({v,x:vState(v)})).sort((a,b)=>ord[a.x.s]-ord[b.x.s]||(a.x.nx?a.x.nx.a:'').localeCompare(b.x.nx?b.x.nx.a:'')).forEach(({v,x})=>{
    const b=el('button','vrow'),t=el('span','vtx'),part=x.got&&x.s!=='done'?' ('+x.got+' من '+x.n+')':'';b.type='button';
    t.append(el('b',null,v.n),el('small',null,v.doses.map(vMonths).join(' ثم ')+'، '+v.rep));
    const w=x.s==='now'||x.s==='late'?vWarn(v,today()):'';if(w)t.append(el('small','vw',w));
    b.append(t,el('span','vst '+x.s,x.s==='now'?'وقته الحين'+part:x.s==='late'?'فات موعده'+part:x.s==='done'?'تم ✓':vMonths(x.nx.ms)));
    b.onclick=()=>openVacc(v);c.append(b)});
  const d=document.createElement('details'),u=el('ul');d.append(el('summary',null,'ملاحظات مهمة'));VNOTES.forEach(n=>u.append(el('li',null,n)));d.append(u,el('p','hint','جدول إرشادي. اعتمد مع الطبيب البيطري المناسب لقطيعك ومنطقتك.'));c.append(d);
  const l=el('label','vtg'),i=document.createElement('input');i.type='checkbox';i.checked=vOn();i.onchange=()=>{store('vprog',i.checked?'1':'0');renderHerd()};l.append(i,document.createTextNode('نبهني إذا جاء وقت تطعيم'));c.append(l);
  return c}
