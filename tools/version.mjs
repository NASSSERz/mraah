// رقم إصدار حلالي: مكانه ثلاثة ملفات ولازم تكون متطابقة
//   package.json (version) + src/public/boot.js (APPV) + src/public/sw.js (اسم الكاش)
// node tools/version.mjs            يفحص التطابق (جزء من npm run check)
// node tools/version.mjs patch      1.0.0 → 1.0.1  (إصلاح أو تعديل صغير)
// node tools/version.mjs minor      1.0.1 → 1.1.0  (ميزة جديدة)
// node tools/version.mjs major      1.1.0 → 2.0.0  (تغيير كبير)
// node tools/version.mjs 1.2.3      رقم محدد
// تحديث الجوالات ما يعتمد على مقارنة الأرقام: أي تغيير في sw.js يخلي الجوال ينزّل النسخة الجديدة
import fs from 'node:fs';
const F = { pkg: 'package.json', boot: 'src/public/boot.js', sw: 'src/public/sw.js' };
const SEM = /^\d+\.\d+\.\d+$/;
const read = () => {
  const pkg = JSON.parse(fs.readFileSync(F.pkg, 'utf8')).version;
  const boot = (fs.readFileSync(F.boot, 'utf8').match(/^const APPV='([^']*)';/m) || [])[1];
  const sw = (fs.readFileSync(F.sw, 'utf8').match(/^const C='maraah-app-v([^']*)';/m) || [])[1];
  return { pkg, boot, sw };
};
const arg = process.argv[2];
const v = read();
if (!arg) {
  const bad = !SEM.test(v.pkg || '') || v.boot !== v.pkg || v.sw !== v.pkg;
  if (bad) { console.error('رقم الإصدار مو متطابق أو مو بصيغة x.y.z:', v, '\nاستخدم: npm run bump patch'); process.exit(1); }
  console.log('الإصدار ' + v.pkg);
  process.exit(0);
}
let next;
if (SEM.test(arg)) next = arg;
else {
  if (!SEM.test(v.pkg)) { console.error('الرقم الحالي مو بصيغة x.y.z:', v.pkg); process.exit(1); }
  const [a, b, c] = v.pkg.split('.').map(Number);
  next = { patch: `${a}.${b}.${c + 1}`, minor: `${a}.${b + 1}.0`, major: `${a + 1}.0.0` }[arg];
  if (!next) { console.error('استخدم: patch أو minor أو major أو رقم مثل 1.2.3'); process.exit(1); }
}
const sub = (f, re, s) => { const t = fs.readFileSync(f, 'utf8'); if (!re.test(t)) throw new Error('ما لقيت الرقم في ' + f); fs.writeFileSync(f, t.replace(re, s)); };
sub(F.pkg, /("version":\s*")[^"]*(")/, `$1${next}$2`);
// package-lock فيه الرقم مرتين (أعلى الملف وتحت packages[""])
if (fs.existsSync('package-lock.json')) { const l = JSON.parse(fs.readFileSync('package-lock.json', 'utf8')); l.version = next; if (l.packages && l.packages['']) l.packages[''].version = next; fs.writeFileSync('package-lock.json', JSON.stringify(l, null, 2) + '\n'); }
sub(F.boot, /^const APPV='[^']*';/m, `const APPV='${next}';`);
sub(F.sw, /^const C='maraah-app-v[^']*';/m, `const C='maraah-app-v${next}';`);
console.log(v.pkg + ' → ' + next + '\nبعدها: npm run release');
