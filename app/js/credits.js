/* ===== الآجل: بيع وشراء بالدين ===== */
const crPaid=c=>S.inc.concat(S.exp).filter(x=>x.creditId===c.id).reduce((t,x)=>t+(+x.amount||0),0);
const crLeft=c=>Math.max(0,(+c.total||0)-crPaid(c));
function creditView(){
  const v=el('div'),cr=(S.cr||[]).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0));
  if(!S.loaded.cr){v.append(el('div','empty','جارٍ التحميل…'));return v}
  const open=cr.filter(c=>crLeft(c)>0),done=cr.filter(c=>crLeft(c)<=0);
  const sum=t=>open.filter(c=>c.type===t).reduce((x,c)=>x+crLeft(c),0);
  const s=sec('الآجل','المتبقي');s.append(kv('لنا عند الناس (بعنا آجل)',fmt(sum('recv'))+' ريال'),kv('علينا للناس (اشترينا آجل)',fmt(sum('pay'))+' ريال'));v.append(s);
  if(!cr.length){v.append(el('div','empty','ما فيه عمليات آجلة. اضغط + وسجّل بيع أو شراء آجل.'));return v}
  const card=c=>{const left=crLeft(c),b=el('button','card2');b.type='button';b.style.cssText='display:block;width:100%;text-align:right;font:inherit;color:inherit;margin-bottom:10px';
    const late=left>0&&c.due&&c.due<today();
    const h=el('div','sh2');h.append(el('h2',null,(c.type==='recv'?'لنا عند ':'علينا لـ ')+(c.party||'—')),el('span',null,left>0?fmt(left)+' ريال':'مسدد ✓'));b.append(h);
    b.append(kv('الإجمالي',fmt(c.total)+' ريال'));
    if(left>0&&crPaid(c)>0)b.append(kv('المسدد',fmt(crPaid(c))+' ريال'));
    if(c.due){const r=kv('الاستحقاق',dstr(c.due)+(late?' (متأخر)':''));if(late)r.style.color='var(--bad)';b.append(r)}
    if(c.desc)b.append(el('div','hint',c.desc));
    b.onclick=()=>openCreditDetail(c.id);return b};
  open.forEach(c=>v.append(card(c)));
  if(done.length){v.append(el('div','grp','المسدد'));done.forEach(c=>v.append(card(c)))}
  return v;
}
function openCredit(kind,ed){
  const st={t:ed?ed.type:(kind||'recv'),cat:(ed&&ed.cat)||'شراء مواشي'};
  const f=mkSheet(ed?'تعديل العملية الآجلة':'عملية آجلة',`<div class="seg" id="kt"><button type="button" data-k="recv">بعنا آجل (لنا)</button><button type="button" data-k="pay">اشترينا آجل (علينا)</button></div>
<label for="pt" id="ptl">المشتري</label><input id="pt" type="text" size="1" placeholder="الاسم">
<label for="am">المبلغ الإجمالي</label><input id="am" class="big-in" type="text" inputmode="decimal" placeholder="0" size="1">
<label for="ds">التفاصيل</label><input id="ds" type="text" size="1" placeholder="مثال: 5 رؤوس بربر">
<div id="cb"><label>التصنيف عند السداد</label><div class="chips" id="cc"></div></div>
<label for="dt">التاريخ</label><input id="dt" type="date"><label for="du">تاريخ الاستحقاق <small>(اختياري)</small></label><input id="du" type="date">
<div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>`);
  const q=x=>f.querySelector(x);q('#dt').value=today();
  if(ed){q('#pt').value=ed.party||'';q('#am').value=ed.total||'';q('#ds').value=ed.desc||'';q('#dt').value=ed.date||today();q('#du').value=ed.due||'';q('#kt').style.display='none'}
  const paint=()=>{q('#kt').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===st.t)));q('#ptl').textContent=st.t==='recv'?'المشتري':'البائع / الطرف';q('#cb').style.display=st.t==='pay'?'block':'none';
    chipsInto(q('#cc'),CATS.map(c=>[c,c]),k=>st.cat===k,k=>{st.cat=k;paint()})};
  q('#kt').querySelectorAll('button').forEach(b=>b.onclick=()=>{st.t=b.dataset.k;paint()});paint();
  q('#sv').onclick=async()=>{const er=q('#er');er.textContent='';const am=num(q('#am').value),party=val(f,'#pt');
    if(!party){er.textContent='اكتب الاسم.';return}if(!(am>0)){er.textContent='اكتب المبلغ.';return}
    q('#sv').disabled=true;try{const body={type:st.t,party,total:Math.round(am),date:q('#dt').value||today(),due:q('#du').value||'',desc:val(f,'#ds'),cat:st.t==='pay'?st.cat:''};await commit([ed?['credits',ed.id,body,true]:['credits',nid('c'),{...body,createdAt:Date.now()}]]);closeSheet();toast('انحفظ ✓')}catch(x){er.textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f,true);
}
function openCreditDetail(id){
  const c=(S.cr||[]).find(x=>x.id===id);if(!c)return;
  const left=crLeft(c),f=el('div');f.append(head(c.type==='recv'?'بيع آجل':'شراء آجل'));
  const s=sec(c.party||'—');s.append(kv('الإجمالي',fmt(c.total)+' ريال'),kv('المسدد',fmt(crPaid(c))+' ريال'),kv('المتبقي',fmt(left)+' ريال','b'),kv('التاريخ',dstr(c.date)));
  if(c.due)s.append(kv('الاستحقاق',dstr(c.due)));if(c.desc)s.append(el('div','hint',c.desc));f.append(s);
  const ps=S.inc.concat(S.exp).filter(x=>x.creditId===c.id).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
  if(ps.length){const p=sec('الدفعات');ps.forEach(x=>p.append(kv(dstr(x.date)+(c.type==='pay'?' · '+pn(x.payer):''),fmt(x.amount)+' ريال')));f.append(p)}
  if(left>0){const b=el('button','save',c.type==='recv'?'استلمت دفعة':'سددت دفعة');b.type='button';b.onclick=()=>openCreditPay(c.id);f.append(b)}
  const ed=el('button','bigbtn','تعديل');ed.type='button';ed.style.marginTop='10px';ed.onclick=()=>openCredit(c.type,c);f.append(ed);
  const d=el('button','bigbtn','حذف هذي العملية');d.type='button';d.style.marginTop='10px';d.onclick=async()=>{if(!confirm('تحذف هذي العملية الآجلة؟'+(ps.length?'\nالدفعات اللي انسجلت تبقى في المصروفات/المبيعات.':'')))return;try{await commit([['credits',c.id,null]]);closeSheet()}catch(x){toast(why(x&&x.code),1)}};f.append(d);
  showSheet(f,true);
}
function openCreditPay(id){
  const c=(S.cr||[]).find(x=>x.id===id);if(!c)return;const left=crLeft(c),st={payer:WHO().includes(store('who'))?store('who'):''};
  const f=mkSheet(c.type==='recv'?'استلام دفعة من '+(c.party||''):'سداد دفعة لـ '+(c.party||''),`<div class="hint">المتبقي ${fmt(left)} ريال</div>
<label for="am">المبلغ</label><input id="am" class="big-in" type="text" inputmode="decimal" size="1" placeholder="0"><label for="dt">التاريخ</label><input id="dt" type="date">
${c.type==='pay'?'<label>مين دفع؟</label><div class="chips" id="py"></div>':'<div class="hint">تدخل الصندوق.</div>'}
<div class="err" id="er"></div><button class="save" id="sv" type="button">حفظ</button>`);
  const q=x=>f.querySelector(x);q('#dt').value=today();q('#am').value=left;if(c.type==='pay')payerPick(q('#py'),st,true);
  q('#sv').onclick=async()=>{const er=q('#er');er.textContent='';const am=Math.round(num(q('#am').value)),date=q('#dt').value||today(),now=Date.now();
    if(!(am>0)){er.textContent='اكتب المبلغ.';return}if(am>left){er.textContent='المبلغ أكبر من المتبقي.';return}
    let ops=[];
    if(c.type==='recv')ops.push(['income',nid('x'),{date,desc:'تسديد من '+(c.party||'')+(c.desc?' — '+c.desc:''),amount:am,payer:BOX,createdAt:now,src:'credit',creditId:c.id}]);
    else{if(!st.payer){er.textContent='اختر مين دفع.';return}const ps=payerList(st.payer),sp=splitAmt(am,ps),g='g'+now.toString(36);
      ps.forEach((p,i)=>ops.push(['expenses',nid('x')+i,{date,desc:'تسديد لـ '+(c.party||'')+(c.desc?' — '+c.desc:''),amount:sp[i],payer:p,...(ps.length>1?{grp:g}:{}),category:c.cat||'أخرى',createdAt:now+i,src:'credit',creditId:c.id}]))}
    q('#sv').disabled=true;try{await commit(ops);closeSheet();toast('انحفظت الدفعة ✓')}catch(x){er.textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f,true);
}

/* تحويل عملية موجودة (بيع أو شراء) إلى آجل */
function openToCredit(e,type){
  const recs=e.grp?S[type].filter(x=>x.grp===e.grp):[e];if(!recs.some(x=>x.id===e.id))recs.push(e);
  const total=recs.reduce((t,x)=>t+(+x.amount||0),0),isIn=type==='inc';
  const f=mkSheet(isIn?'تحويل البيع إلى آجل':'تحويل الشراء إلى آجل',`<div class="hint">الإجمالي ${fmt(total)} ريال. اكتب كم انسدد منه فعلاً (اتركه 0 إذا ما انسدد شي).</div>
<label for="pt">${isIn?'المشتري':'البائع / الطرف'}</label><input id="pt" type="text" size="1">
<label for="pd">المسدد فعلاً <small>(اختياري)</small></label><input id="pd" type="text" inputmode="decimal" placeholder="0" size="1">
<label for="du">تاريخ الاستحقاق <small>(اختياري)</small></label><input id="du" type="date">
<div class="hint">${isIn?'المبلغ غير المسدد يطلع من المبيعات والصندوق ويتسجل في تبويب الآجل.':'المبلغ غير المسدد يطلع من المصروفات ويتسجل في تبويب الآجل.'}</div>
<div class="err" id="er"></div><button class="save" id="sv" type="button">تحويل</button>`);
  const q=x=>f.querySelector(x);q('#pt').value=e.desc||'';
  q('#sv').onclick=async()=>{const er=q('#er');er.textContent='';const party=val(f,'#pt'),paid=Math.round(num(q('#pd').value)||0);
    if(!party){er.textContent='اكتب الاسم.';return}if(paid<0||paid>=total&&total>0&&paid>total){er.textContent='المسدد أكبر من الإجمالي.';return}
    const cid=nid('c'),ops=[];
    ops.push(['credits',cid,{type:isIn?'recv':'pay',party,total,date:e.date||today(),due:q('#du').value||'',desc:e.desc||'',cat:isIn?'':(e.category||'أخرى'),src:e.src||'',animals:e.animals||[],animalsN:e.animalsN||0,createdAt:Date.now()}]);
    if(paid>0){const sp=splitAmt(paid,recs.map(r=>r.payer));recs.forEach((r,i)=>ops.push([type==='inc'?'income':'expenses',r.id,{amount:sp[i],desc:(isIn?'دفعة من ':'دفعة لـ ')+party,src:'credit',creditId:cid},true]))}
    else recs.forEach(r=>ops.push([type==='inc'?'income':'expenses',r.id,null]));
    if(isIn)H.an.filter(a=>recs.some(r=>r.id===a.saleId)).forEach(a=>ops.push(['animals',a.id,{saleId:cid},true]));
    q('#sv').disabled=true;try{await commit(ops);closeSheet();toast('تحوّلت إلى آجل ✓')}catch(x){er.textContent=why(x&&x.code)}q('#sv').disabled=false};
  showSheet(f,true);
}

const FB={apiKey:"AIzaSyA4kW4k76rGHGLuf5lRlBYGVmb-gKJEFuM",authDomain:"maraah.firebaseapp.com",projectId:"maraah",storageBucket:"maraah.firebasestorage.app",messagingSenderId:"149133905005",appId:"1:149133905005:web:79e671cf17e59276260364"};
firebase.initializeApp(FB);
{const sv=store('sec');if(['home','flock','more'].includes(sv)){document.body.dataset.sec='herd';HS.page=sv}else document.body.dataset.sec='fin';updNav()}
const auth=firebase.auth(),fs=firebase.firestore();
try{fs.enablePersistence({synchronizeTabs:true}).catch(()=>{})}catch(e){}
render();
let unsubs=[];
function showLogin(on){$('#boot').style.display='none';$('#login').classList.toggle('on',on)}
const LF=$('#lf'),FV=firebase.firestore.FieldValue,FP=firebase.firestore.FieldPath;
let farmUnsub=null,started=false,FARMS=[];
const fref=id=>fs.collection('farms').doc(id||FID);
const fnm=()=>String(FARM&&FARM.name||'المراح').replace(/[^\p{L}\p{N}]+/gu,'_');
const newMid=()=>'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const lower=e=>String(e||'').trim().toLowerCase();
function fc(n){if(!FID)throw {code:'unavailable'};return fref().collection(n)}

/* ألوان الشركاء والصندوق وبطاقة الصندوق (يختارها المستخدم) */
const CPAL=['#5E9E8D','#D2975D','#6F8FAF','#C0796B','#9A86B8'];
function inkOn(c){const h=String(c||'').replace('#','');if(h.length<6)return '#fff';const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);return (0.299*r+0.587*g+0.114*b)/255>0.62?'#1F1E1C':'#fff'}
function applyPColors(){const C=(FARM&&FARM.colors)||{};let css='';
  const one=(k,c)=>{if(!/^#[0-9a-fA-F]{6}$/.test(c||''))return;css+=`.d${k},.s${k},.c${k}{background:${c}!important;color:${inkOn(c)}!important}.tag.${k}{background:color-mix(in srgb,${c} 16%,transparent)!important;color:${c}!important}`};
  PIDS().forEach((id,i)=>one('P'+(i%6),C[id]));one('B',C.box);
  const cc=C.boxCard;if(/^#[0-9a-fA-F]{6}$/.test(cc||'')){const ink=inkOn(cc);const R=':root:not(#z):not(#zz):not(#zzz) ';css+=`${R}.cash,${R}[data-theme] .cash{background:linear-gradient(135deg,color-mix(in srgb,${cc} 72%,#fff) 0%,${cc} 100%)!important;background-image:linear-gradient(135deg,color-mix(in srgb,${cc} 72%,#fff) 0%,${cc} 100%)!important}${R}.cash .l,${R}.cash .v,${R}.cash #cashV{color:${ink}!important}${R}.cash .v .sar{background-color:${ink}!important;color:${ink}!important}`}
  let st=document.getElementById('pcols');if(!st){st=document.createElement('style');st.id='pcols';document.head.append(st)}st.textContent=css}
function openPColors(){
  const C=Object.assign({},(FARM&&FARM.colors)||{});
  const f=el('div');f.append(head('الألوان'));f.append(el('p','hint','ألوان من هوية التطبيق، تبان زينة في الفاتح والغامق. اختر لون لكل شريك وللصندوق ولبطاقة الرصيد.'));
  const row=(key,label,def)=>{const w=el('div','pcrow');const hd=el('div','pch');const sw=el('i','pcsw');const set=()=>{sw.style.background=C[key]||def||'transparent';sw.classList.toggle('none',!C[key]&&!def)};hd.append(sw,el('b',null,label));w.append(hd);
    const g=el('div','pcg');CPAL.forEach(c=>{const b=el('button','pcb');b.type='button';b.style.background=c;b.setAttribute('aria-label',c);b.onclick=()=>{C[key]=c;paint()};g.append(b)});
    const rs=el('button','pcrs','افتراضي');rs.type='button';rs.onclick=()=>{delete C[key];paint()};g.append(rs);w.append(g);
    const paint=()=>{set();[...g.querySelectorAll('.pcb')].forEach(b=>b.classList.toggle('on',!!C[key]&&b.style.background&&rgbHex(b.style.background)===String(C[key]).toLowerCase()))};paint();return w};
  MEM.forEach(m=>f.append(row(m.id,m.name||'شريك')));f.append(row('box',BOXN||'الصندوق'));f.append(row('boxCard','بطاقة رصيد الصندوق'));
  const er=el('div','err');const sv=el('button','save','حفظ الألوان');sv.type='button';
  sv.onclick=async()=>{sv.disabled=true;try{await fref().update({colors:C});FARM.colors=C;applyPColors();closeSheet();toast('انحفظت الألوان ✓');try{render()}catch(e){}}catch(x){er.textContent=why(x&&x.code)}sv.disabled=false};
  f.append(er,sv);showSheet(f,true)}
function rgbHex(c){const m=String(c).match(/\d+/g);return m?'#'+m.slice(0,3).map(x=>(+x).toString(16).padStart(2,'0')).join(''):String(c).toLowerCase()}

/* مطابقة البيع والذبح: البيع لازم عليه فلوس، والذبح بدون فلوس */
function openReconcile(){
  const inc=(S.inc||[]),tagsIn=d=>new Set((String(d||'').match(/\d+/g)||[]));
  const incOf=a=>{if(a.saleId){const r=inc.find(x=>x.id===a.saleId);if(r)return r}return inc.find(x=>(x.animals||[]).includes(a.id))||(a.tag?inc.find(x=>/بيع|مبيع/.test(x.desc||'')&&tagsIn(x.desc).has(String(a.tag))):null)};
  const sold=H.an.filter(a=>a.status==='مباع'),sl=H.an.filter(a=>a.status==='مذبوح');
  const soldNo=sold.filter(a=>!incOf(a)&&!(+a.salePrice>0)),soldYes=sold.filter(a=>incOf(a)||+a.salePrice>0),slMoney=sl.filter(a=>incOf(a)||+a.salePrice>0);
  const linked=new Set();sold.concat(sl).forEach(a=>{const r=incOf(a);if(r)linked.add(r.id)});
  const saleInc=inc.filter(x=>(x.src==='herd'||/بيع|مبيع/.test(x.desc||''))&&!linked.has(x.id));
  const f=el('div');f.append(head('مطابقة البيع والذبح'));
  f.append(el('p','hint','البيع لازم يكون عليه مبلغ في المالية، والذبح يكون بدون مبلغ. هنا يطلع لك اللي مو مطابق.'));
  const sm=el('div','rcsum');const kv=(l,v,c)=>{const b=el('div','rck '+(c||''));b.append(el('b',null,String(v)),el('small',null,l));sm.append(b)};
  kv('مباع بمبلغ',soldYes.length,'ok');kv('مباع بدون مبلغ',soldNo.length,soldNo.length?'warn':'');kv('مذبوح',sl.length);kv('مذبوح عليه مبلغ',slMoney.length,slMoney.length?'bad':'');f.append(sm);
  const sec=(t,arr,row,empty)=>{const g=el('div','fgrp');g.append(el('label',null,t));if(!arr.length)g.append(el('div','empty',empty));arr.forEach(x=>g.append(row(x)));f.append(g);return g};
  const nm=a=>'#'+(a.tag||'—')+' '+(a.color||'')+(a.breed?' · '+a.breed:'');
  const g1=sec('مباع بدون مبلغ (غالباً ذبح)',soldNo,a=>{const r=el('div','rcr');r.append(el('span',null,nm(a)));const b=el('button','rcb','حوّلها مذبوح');b.type='button';b.onclick=async()=>{b.disabled=true;try{await commit([['animals',a.id,{status:'مذبوح',endNote:'ذبيحة'},true]]);r.remove();toast('صارت مذبوح ✓')}catch(x){b.disabled=false;toast(why(x&&x.code))}};r.append(b);return r},'كل المباع عليه مبلغ ✓');
  if(soldNo.length>1){const all=el('button','save','حوّل الكل مذبوح ('+soldNo.length+')');all.type='button';all.onclick=async()=>{if(!confirm('تحوّل '+soldNo.length+' راس من مباع إلى مذبوح؟'))return;all.disabled=true;try{await commit(soldNo.map(a=>['animals',a.id,{status:'مذبوح',endNote:'ذبيحة'},true]));toast('تم ✓');closeSheet();setTimeout(openReconcile,150)}catch(x){all.disabled=false;toast(why(x&&x.code))}};g1.append(all)}
  sec('مذبوح وعليه مبلغ (لازم يكون مباع)',slMoney,a=>{const r=el('div','rcr');const m=incOf(a);r.append(el('span',null,nm(a)+(m?' · '+fmt(m.amount)+' ريال':'')));const b=el('button','rcb','حوّلها مباع');b.type='button';b.onclick=async()=>{b.disabled=true;try{await commit([['animals',a.id,Object.assign({status:'مباع'},m?{saleId:m.id}:{}),true]]);r.remove();toast('صارت مباع ✓')}catch(x){b.disabled=false}};r.append(b);return r},'ما فيه ✓');
  sec('مبيعات في المالية ما انربطت براس',saleInc,x=>{const r=el('div','rcr');r.append(el('span',null,(x.desc||'بيع')+' · '+dstr(x.date)),el('b',null,fmt(x.amount)+' ريال'));return r},'كل المبيعات مربوطة ✓');
  showSheet(f,true)}
function setFarm(f){
  FARM=f;const m=f.members||{};
  MEM=Object.keys(m).map(id=>({id,...m[id]})).sort((a,b)=>(a.order||0)-(b.order||0)||(a.name||'').localeCompare(b.name||''));
  document.querySelectorAll('.fname').forEach(x=>x.textContent=f.name||'مراحي');document.querySelectorAll('.topbar').forEach(x=>x.dataset.farm=f.name||'مراحي');document.title=(f.name?f.name+'، ':'')+'حلالي';
  try{applyPColors()}catch(e){}
}
function sub(col,key){unsubs.push(fc(col).onSnapshot(s=>{S[key]=s.docs.map(d=>{const o={id:d.id,...d.data()};if(BOXALIAS.includes(o.payer))o.payer=BOX;return o});S.loaded[key]=true;liveRender()},e=>{S.loaded[key]=true;$('#status').textContent='تعذر قراءة البيانات: '+(e&&e.code||'');render()}))}
function startData(){
  db=fs;$('#status').textContent='';
  sub('expenses','exp');sub('income','inc');sub('withdrawals','wd');sub('credits','cr');
  Object.keys(HC).forEach(k=>unsubs.push(fc(HC[k]).onSnapshot(sn=>{H[k]=sn.docs.map(d=>({id:d.id,...d.data()}));H.loaded[k]=true;liveRender()},e=>{H.loaded[k]=true;$('#status').textContent=why(e&&e.code)+' (الحلال)';render()})));
}
function stopData(){
  unsubs.forEach(f=>f());unsubs=[];if(farmUnsub){farmUnsub();farmUnsub=null}started=false;
  FID=null;FARM=null;MEM=[];db=null;
  S.exp=[];S.inc=[];S.wd=[];S.cr=[];S.loaded={exp:false,inc:false,wd:false,cr:false};Object.keys(HC).forEach(k=>{H[k]=[];H.loaded[k]=false});
}
function openFarm(id){
  stopData();FID=id;store('fid',id);
  farmUnsub=fref(id).onSnapshot(d=>{
    const u=auth.currentUser;if(!u)return;
    if(!d.exists||!(d.data().memberUids||[]).includes(u.uid)){toast('ما عاد عندك دخول على هذا المراح.',1);stopData();afterLogin(u);return}
    setFarm({id:d.id,...d.data()});showLogin(false);
    if(!started){started=true;startData()}
    liveRender();
  },e=>{stopData();const u=auth.currentUser;if(!u)return;if(e&&e.code==='permission-denied'){store('fid','');afterLogin(u)}else gateErr(e)});
}

