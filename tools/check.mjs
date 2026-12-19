// فحص سريع قبل الرفع: ترتيب الملفات، قواعد الكود، وأي اسم مستخدم وما هو معرّف
import fs from 'node:fs';
import { execSync } from 'node:child_process';
const html = fs.readFileSync('app/index.html', 'utf8');
const files = [...html.matchAll(/<script src="(js\/[^"?]+)/g)].map(m => 'app/' + m[1]);
const css = [...html.matchAll(/href="(css\/[^"?]+)/g)].map(m => 'app/' + m[1]);
let bad = 0;
for (const f of [...files, ...css]) if (!fs.existsSync(f)) { console.error('ملف ناقص:', f); bad++; }
const onDisk = fs.readdirSync('app/js').map(f => 'app/js/' + f);
for (const f of onDisk) if (!files.includes(f)) { console.error('ملف js موجود وما هو محمّل في index.html:', f); bad++; }
for (const f of files) { try { new Function(fs.readFileSync(f, 'utf8')); } catch (e) { console.error('خطأ صياغة في', f, '-', e.message); bad++; } }
fs.mkdirSync('.tmp', { recursive: true });
fs.writeFileSync('.tmp/bundle.js', files.map(f => fs.readFileSync(f, 'utf8')).join('\n'));
try { execSync('npx eslint --no-config-lookup -c eslint.config.mjs .tmp/bundle.js', { stdio: 'inherit' }); }
catch { bad++; }
if (bad) { console.error('\nالفحص فشل'); process.exit(1); }
console.log('الفحص تمام:', files.length, 'ملف js و', css.length, 'ملف css');
