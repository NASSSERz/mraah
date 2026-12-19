// يبني التطبيق وينسخ الناتج إلى app/ (المجلد اللي يخدمه GitHub Pages)
import fs from 'node:fs';
import { execSync } from 'node:child_process';
execSync('npx vite build', { stdio: 'inherit' });
fs.rmSync('app', { recursive: true, force: true });
fs.cpSync('dist', 'app', { recursive: true });
console.log('تم: app/ محدّث من src/');
