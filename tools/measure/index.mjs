// قياس قراءة فقط: كم سجل وكم حجم في كل قسم، وكم توفّر استثناءات الفهارس. ما يكتب أي شي.
// المستودع عام وسجل التشغيل يقدر يشوفه أي أحد: نطبع أرقام بس، بدون أسماء ولا معرّفات ولا بيانات.
import crypto from 'node:crypto';
const raw = process.env.FIREBASE_SERVICE_ACCOUNT, EMU = process.env.MEASURE_EMU; // EMU: محاكي محلي للفحص بس
if (!raw && !EMU) { console.log('ما فيه حساب خدمة'); process.exit(0); }
const sa = EMU ? { project_id: 'maraah' } : JSON.parse(raw), P = sa.project_id, b64 = x => Buffer.from(x).toString('base64url');
let tok = EMU && Promise.resolve('owner');
const token = () => tok ||= (async () => {
  const t = Math.floor(Date.now() / 1000), h = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3600 }));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: h + '.' + crypto.sign('sha256', Buffer.from(h), sa.private_key).toString('base64url') }) });
  if (!r.ok) throw new Error('token ' + r.status); return (await r.json()).access_token; })();
const ROOT = `${EMU ? 'http://' + EMU : 'https://firestore.googleapis.com'}/v1/projects/${P}/databases/(default)/documents`;
const call = async (url, o = {}) => { const r = await fetch(url, { ...o, headers: { authorization: 'Bearer ' + await token(), 'content-type': 'application/json' } }); return { ok: r.ok, status: r.status, j: r.ok ? await r.json() : null }; };
async function list(path) { const out = []; let p = ''; do { const r = await call(`${ROOT}/${path}?pageSize=300` + (p && '&pageToken=' + encodeURIComponent(p))); if (!r.ok) throw new Error('list ' + r.status); (r.j.documents || []).forEach(d => out.push(d)); p = r.j.nextPageToken; } while (p); return out; }
async function cols(path) { const r = await call(`${ROOT}/${path}:listCollectionIds`, { method: 'POST', body: JSON.stringify({ pageSize: 100 }) }); return r.ok ? r.j.collectionIds || [] : []; }

// أحجام Firestore الرسمية (صفحة Storage size calculations)
const sz = s => Buffer.byteLength(String(s), 'utf8') + 1;
const nameSize = name => name.split('/documents/')[1].split('/').reduce((a, s) => a + sz(s), 0) + 16;
function vsize(v) { const [k, x] = Object.entries(v)[0];
  if (k === 'stringValue') return sz(x); if (k === 'bytesValue') return Buffer.from(x, 'base64').length;
  if (k === 'integerValue' || k === 'doubleValue' || k === 'timestampValue') return 8; if (k === 'geoPointValue') return 16;
  if (k === 'booleanValue' || k === 'nullValue') return 1; if (k === 'referenceValue') return nameSize(x);
  if (k === 'arrayValue') return (x.values || []).reduce((a, y) => a + vsize(y), 0);
  if (k === 'mapValue') return msize(x.fields || {}) + 32; return 8; }
const msize = f => Object.entries(f).reduce((a, [n, v]) => a + sz(n) + vsize(v), 0);
// كل فهرس تلقائي لحقل: تصاعدي وتنازلي، والمصفوفة فهرس "يحتوي" لكل عنصر، والخريطة لكل حقل داخلها. النص يدخل الفهرس أول 1500 بايت بس
function entries(f, pre, out) { for (const [n, v] of Object.entries(f)) { const [k, x] = Object.entries(v)[0], p = pre ? pre + '.' + n : n;
  if (k === 'mapValue') entries(x.fields || {}, p, out);
  else if (k === 'arrayValue') (x.values || []).forEach(y => out.push([p, Math.min(vsize(y), 1500), 'arr']));
  else { const s = Math.min(vsize(v), 1500); out.push([p, s, 'asc'], [p, s, 'desc']); } } return out; }
// الفهارس اللي نحتاجها بعد الاستثناء: وقت المزامنة u (تصاعدي)، الحالة (للمرسل)، وأعضاء المراح والدعوات
const KEEP = { _gone: ['u'], animals: ['u', 'status'], breeding: ['u', 'status'], farms: ['memberUids', 'inviteEmails'] };
const SYNCED = ['expenses', 'income', 'withdrawals', 'credits', 'animals', 'groups', 'health', 'breeding', 'weights', 'items', 'feedlog'];
SYNCED.forEach(c => { KEEP[c] = KEEP[c] || ['u']; });
const keep = (c, [p, , t]) => (KEEP[c] || []).includes(p) && (t === 'asc' || (t === 'arr' && c === 'farms'));
function measure(c, docs, parentName) {
  const r = { n: docs.length, doc: 0, idx: 0, idx2: 0, u: 0, pic: 0, picB: 0 };
  for (const d of docs) { const nm = nameSize(d.name), f = d.fields || {};
    r.doc += nm + msize(f) + 32; if (f.u) r.u++;
    const ph = f.photo && f.photo.stringValue || f.d && f.d.stringValue || ''; if (ph.length > 200) { r.pic++; r.picB += ph.length; }
    for (const e of entries(f, '', [])) { const s = nm + parentName + sz(e[0]) + e[1] + 32; r.idx += s; if (keep(c, e)) r.idx2 += s; } }
  return r; }
const kb = n => Math.round(n / 1024);
const farms = await list('farms'), all = {}, tot = { doc: 0, idx: 0, idx2: 0 };
console.log('عدد المراحات: ' + farms.length);
let i = 0;
for (const fm of farms) { i++; const base = fm.name.split('/documents/')[1], pn = nameSize(fm.name), rows = {};
  const fr = measure('farms', [fm], sz('farms') + 16); rows.farms = fr;
  const mem = ((fm.fields.memberUids || {}).arrayValue || {}).values || [];
  for (const c of await cols(base)) { const docs = await list(base + '/' + c); rows[c] = measure(c, docs, pn); }
  const sync = rows._sync ? (await list(base + '/_sync')).filter(d => !d.name.endsWith('/_last')).map(d => +((d.fields.p || {}).integerValue || 0)) : [];
  const sum = k => Object.values(rows).reduce((a, r) => a + r[k], 0);
  const f = { doc: sum('doc'), idx: sum('idx'), idx2: sum('idx2'), n: sum('n') };
  tot.doc += f.doc; tot.idx += f.idx; tot.idx2 += f.idx2;
  console.log(`\nمراح ${i}: أعضاء ${mem.length}، إصدار الأعضاء (p): ${JSON.stringify(sync)}، سجلات ${f.n}، بيانات ${kb(f.doc)} ك.ب، فهارس الآن ${kb(f.idx)} ك.ب، فهارس بعد الاستثناء ${kb(f.idx2)} ك.ب`);
  for (const [c, r] of Object.entries(rows).sort((a, b) => b[1].doc + b[1].idx - a[1].doc - a[1].idx))
    console.log(`  ${c}: ${r.n} سجل، بيانات ${kb(r.doc)}، فهارس ${kb(r.idx)} → ${kb(r.idx2)}، فيها u ${r.u}` + (r.pic ? `، صور ${r.pic} (${kb(r.picB)} ك.ب)` : ''));
  all[i] = { ...f, rows: Object.fromEntries(Object.entries(rows).map(([c, r]) => [c, r.n])) }; }
console.log(`\nالمجموع: بيانات ${kb(tot.doc)} ك.ب، فهارس الآن ${kb(tot.idx)} ك.ب، بعد الاستثناء ${kb(tot.idx2)} ك.ب`);
// هل حساب الخدمة يقدر يقرا ويعدّل إعداد الفهارس؟ (سؤال صلاحيات بس)
const perm = await call(`https://cloudresourcemanager.googleapis.com/v1/projects/${P}:testIamPermissions`, { method: 'POST', body: JSON.stringify({ permissions: ['datastore.indexes.list', 'datastore.indexes.update', 'datastore.entities.get'] }) });
console.log('\nصلاحيات حساب الخدمة: ' + (perm.ok ? JSON.stringify(perm.j.permissions || []) : 'تعذر السؤال ' + perm.status));
const ov = await call(`https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/collectionGroups/-/fields?filter=indexConfig.usesAncestorConfig:false&pageSize=200`);
console.log('استثناءات الفهارس الحالية: ' + (ov.ok ? (ov.j.fields || []).length : 'تعذر ' + ov.status));
console.log('JSON ' + JSON.stringify({ farms: farms.length, tot, all }));
