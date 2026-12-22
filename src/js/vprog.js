/* برنامج التحصينات: بيانات وحساب بس، بدون واجهة ولا استيراد. يستخدمه التطبيق ومرسل الإشعارات (tools/notify) */
// doses: كل جرعة في السنة وأشهرها المسموحة (بالترتيب)
export const VPROG=[
 {k:'fmd',n:'حمى قلاعية',re:/قلاعي/,rep:'كل 4 إلى 6 أشهر',doses:[[3],[9]]},
 {k:'pox',n:'الجدري',re:/جدري/,rep:'سنوياً',doses:[[10]]},
 {k:'ent',n:'التسمم المعوي',re:/معوي/,rep:'كل 6 أشهر',doses:[[3],[9,10]]},
 {k:'hem',n:'التسمم الدموي',re:/دموي/,rep:'كل 6 أشهر أو سنوياً',doses:[[3,4],[9]]},
 {k:'ppr',n:'الطاعون',re:/طاعون/,rep:'سنوياً',doses:[[4,5]]},
 {k:'ccpp',n:'أبو رمح (الكفت)',re:/رمح|كفت/,rep:'سنوياً',doses:[[10,11]]},
];
const p2=n=>String(n).padStart(2,'0');
// كل مواعيد اللقاح من السنة اللي فاتت للسنة الجاية بالنسبة لليوم t
export const vWins=(v,t)=>{const y=+t.slice(0,4),out=[];for(let i=y-1;i<=y+1;i++)v.doses.forEach(ms=>{const m=ms[ms.length-1];out.push({ms,a:i+'-'+p2(ms[0])+'-01',b:i+'-'+p2(m)+'-'+p2(new Date(Date.UTC(i,m,0)).getUTCDate())})});return out.sort((x,z)=>x.a.localeCompare(z.a))};
