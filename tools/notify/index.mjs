// نقطة التشغيل من GitHub Actions. السر الوحيد: FIREBASE_SERVICE_ACCOUNT (ملف حساب الخدمة) في أسرار المستودع
import webpush from 'web-push';
import { firestore, pushKeys } from './cloud.mjs';
import { run } from './run.mjs';
const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) { console.log('::notice::الإشعارات ما تفعّلت: السر FIREBASE_SERVICE_ACCOUNT غير موجود'); process.exit(0); }
let sa; try { sa = JSON.parse(raw); if (!sa.private_key || !sa.client_email || !sa.project_id) throw 0; } catch { console.error('::error::السر FIREBASE_SERVICE_ACCOUNT مو ملف حساب خدمة صحيح. الصق محتوى الملف كامل'); process.exit(1); }
const { publicKey, privateKey } = pushKeys(sa.private_key), vapidDetails = { subject: 'https://nassserz.github.io/mraah/', publicKey, privateKey };
const send = (sub, m) => webpush.sendNotification(sub, JSON.stringify(m), { vapidDetails, TTL: 43200, urgency: 'high', timeout: 15000 }).then(r => r.statusCode, e => e.statusCode || 0);
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
try { const n = await run({ api: firestore(sa), send, key: publicKey, today }); if (n.failed) process.exitCode = 1; }
catch (e) { console.error('::error::ما قدرنا نقرا قاعدة البيانات (' + (e.status || e.name) + '). تأكد من صلاحية حساب الخدمة: Cloud Datastore User'); process.exit(1); }
