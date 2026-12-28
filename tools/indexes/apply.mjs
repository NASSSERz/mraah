// يطبّق خطة الفهارس على Firestore (إعداد فهارس بس: ما يلمس أي سجل). أول الحقول اللي نحتاجها، وبعدها إيقاف الباقي (*)
// المستودع عام: نطبع أسماء الأقسام والحقول بس، وهي موجودة في الكود أصلًا
import crypto from 'node:crypto';
import { KEEP } from './plan.mjs';
const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) { console.log('::error::ما فيه حساب خدمة (FIREBASE_SERVICE_ACCOUNT)'); process.exit(1); }
const sa = JSON.parse(raw), b64 = x => Buffer.from(x).toString('base64url'), t = Math.floor(Date.now() / 1000);
const h = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3600 }));
const tr = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: h + '.' + crypto.sign('sha256', Buffer.from(h), sa.private_key).toString('base64url') }) });
if (!tr.ok) { console.log('::error::تعذر الدخول ' + tr.status); process.exit(1); }
const tok = (await tr.json()).access_token, API = 'https://firestore.googleapis.com/v1/';
const call = async (u, o = {}) => { const r = await fetch(API + u, { ...o, headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' } }); return { ok: r.ok, status: r.status, j: await r.json().catch(() => ({})) }; };
const base = `projects/${sa.project_id}/databases/(default)/collectionGroups/`;
async function set(cg, field, indexes) {
  const r = await call(base + cg + '/fields/' + (field === '*' ? '*' : encodeURIComponent(field)) + '?updateMask=indexConfig', { method: 'PATCH', body: JSON.stringify({ indexConfig: { indexes } }) });
  if (!r.ok) { console.log(`::error::${cg}.${field}: ${r.status} ${(r.j.error || {}).message || ''}`); process.exit(1); }
  // ننتظر العملية تخلص (بناء أو حذف الفهرس)
  for (let i = 0; i < 120 && r.j.name && !r.j.done; i++) { await new Promise(ok => setTimeout(ok, 5000)); const o = await call(r.j.name); if (o.ok && o.j.done) { if (o.j.error) { console.log(`::error::${cg}.${field}: ${o.j.error.message}`); process.exit(1); } break; } }
  console.log(`تم: ${cg}.${field} ← ${indexes.length ? indexes.map(x => x.fields[0].order || x.fields[0].arrayConfig).join('+') : 'بدون فهرس'}`);
}
for (const [cg, f] of Object.entries(KEEP)) for (const [field, ix] of Object.entries(f)) await set(cg, field, ix);
for (const cg of Object.keys(KEEP)) await set(cg, '*', []);
console.log('الفهارس مطبّقة');
