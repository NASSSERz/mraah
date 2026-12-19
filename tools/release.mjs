// يبني التطبيق وينسخ الناتج إلى جذر المستودع (الرابط: nassserz.github.io/mraah/)
import fs from 'node:fs';
import { execSync } from 'node:child_process';
execSync('npx vite build', { stdio: 'inherit' });
// نشيل ناتج البناء السابق فقط (مو src ولا tools ولا غيرها)
for (const f of fs.readdirSync('.')) {
  if (f === 'assets' || fs.existsSync('dist/' + f) && fs.statSync('dist/' + f).isFile()) fs.rmSync(f, { recursive: true, force: true });
}
fs.cpSync('dist', '.', { recursive: true });
// الرابط القديم /app/ يحوّل للجذر عشان اللي مثبّت التطبيق من الشاشة الرئيسية
fs.rmSync('app', { recursive: true, force: true });
fs.mkdirSync('app');
fs.writeFileSync('app/index.html', '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>حلالي</title><script>location.replace("../"+location.search+location.hash)</script><a href="../">حلالي</a>');
console.log('تم: الجذر محدّث من src/');
