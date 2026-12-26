// فحص قبل أي رفع: eslint (اسم غير معرّف، استيراد خاطئ) + ترتيب تقييم الوحدات + تطابق رقم الإصدار
import { execSync } from 'node:child_process';
const run = c => execSync(c, { stdio: 'inherit' });
try { run('npx eslint -c eslint.config.mjs src/js'); run('node tools/check-eval-order.mjs'); run('node tools/version.mjs'); console.log('الفحص تمام'); }
catch { console.error('\nالفحص فشل'); process.exit(1); }
