// اتصال Firestore عن طريق REST بحساب الخدمة، ومفاتيح الإشعارات
import crypto from 'node:crypto';
const b64 = x => Buffer.from(x).toString('base64url');
/** مفتاح الإشعارات مشتق من حساب الخدمة، فما نحتاج سر ثاني. إذا تغيّر الحساب تتجدد الأجهزة أول ما تفتح التطبيق */
export function pushKeys(pem) {
  const k = Buffer.from(crypto.hkdfSync('sha256', pem, 'halali', 'web-push-vapid', 32)), e = crypto.createECDH('prime256v1'); e.setPrivateKey(k);
  return { publicKey: e.getPublicKey('base64url'), privateKey: k.toString('base64url') };
}
export const dec = v => { const [k, x] = Object.entries(v)[0]; return k === 'integerValue' || k === 'doubleValue' ? +x : k === 'nullValue' ? null : k === 'arrayValue' ? (x.values || []).map(dec) : k === 'mapValue' ? decF(x.fields) : x; };
export const decF = (f = {}) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, dec(v)]));
const enc = v => typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) };
export function firestore(sa, test) { // test: {base, token} للمحاكي المحلي في الاختبارات بس
  const root = `${test ? test.base : 'https://firestore.googleapis.com/v1/'}projects/${sa.project_id}/databases/(default)/documents/`; let tok = test && Promise.resolve(test.token);
  const auth = () => tok ||= (async () => {
    const t = Math.floor(Date.now() / 1000), h = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3600 }));
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', signal: AbortSignal.timeout(20000), body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: h + '.' + crypto.sign('sha256', Buffer.from(h), sa.private_key).toString('base64url') }) });
    if (!r.ok) throw Object.assign(new Error('token'), { status: 'token ' + r.status }); return (await r.json()).access_token; })();
  const call = async (path, o = {}) => { const r = await fetch(path[0] === ':' ? root.slice(0, -1) + path : root + path, { ...o, signal: AbortSignal.timeout(30000), headers: { authorization: 'Bearer ' + await auth(), 'content-type': 'application/json' } });
    if (!r.ok) throw Object.assign(new Error('firestore'), { status: 'firestore ' + r.status }); return r.json(); };
  return {
    async list(col) { const out = []; let p = ''; do { const j = await call(col + '?pageSize=300' + (p && '&pageToken=' + encodeURIComponent(p))); (j.documents || []).forEach(d => out.push({ ...decF(d.fields), id: d.name.split('/').pop() })); p = j.nextPageToken; } while (p); return out; },
    /** استعلام مضبوط: شرط مساواة اختياري وحقول محددة بس (بدون الصور)، فالقراءة والتنزيل أقل */
    async query(parent, col, { eq, fields } = {}) {
      const q = { from: [{ collectionId: col }] };
      if (eq) q.where = { fieldFilter: { field: { fieldPath: eq[0] }, op: 'EQUAL', value: enc(eq[1]) } };
      if (fields) q.select = { fields: fields.map(f => ({ fieldPath: f })) };
      const j = await call(parent + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: q }) });
      return (j || []).filter(x => x.document).map(x => ({ ...decF(x.document.fields), id: x.document.name.split('/').pop() })); },
    /** مثل query، ومعها وقت القراءة عند الخادم (t بالملي ثانية) وشرط "أحدث من" اختياري: gt = [الحقل، وقت ISO] */
    async scan(parent, col, { eq, gt, fields } = {}) {
      const q = { from: [{ collectionId: col }] }, fs = [];
      if (eq) fs.push({ fieldFilter: { field: { fieldPath: eq[0] }, op: 'EQUAL', value: enc(eq[1]) } });
      if (gt) fs.push({ fieldFilter: { field: { fieldPath: gt[0] }, op: 'GREATER_THAN', value: { timestampValue: gt[1] } } });
      if (fs.length) q.where = fs.length === 1 ? fs[0] : { compositeFilter: { op: 'AND', filters: fs } };
      if (fields) q.select = { fields: fields.map(f => ({ fieldPath: f })) };
      const j = await call(parent + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: q }) }) || [];
      return { docs: j.filter(x => x.document).map(x => ({ ...decF(x.document.fields), id: x.document.name.split('/').pop() })), t: Math.min(...j.map(x => Date.parse(x.readTime)).filter(x => x > 0)) }; },
    /** عدد السجلات (قراءة وحدة لكل ألف سجل) */
    async count(parent, col) {
      const j = await call(parent + ':runAggregationQuery', { method: 'POST', body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: col }] }, aggregations: [{ alias: 'n', count: {} }] } }) });
      return +((((j || [])[0] || {}).result || {}).aggregateFields || {}).n?.integerValue; },
    /** يكتب سجل كامل: نص أو رقم */
    put: (path, o) => call(path, { method: 'PATCH', body: JSON.stringify({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? { integerValue: String(v) } : enc(v)])) }) }),
    /** سجلات بعينها (مثل الأمهات اللي ما طلعت في "موجود") */
    async get(paths, fields) { if (!paths.length) return [];
      const name = p => root.slice(root.indexOf('projects/')) + p;
      const j = await call(':batchGet', { method: 'POST', body: JSON.stringify({ documents: paths.map(name), ...(fields ? { mask: { fieldPaths: fields } } : {}) }) });
      return (j || []).filter(x => x.found).map(x => ({ ...decF(x.found.fields), id: x.found.name.split('/').pop() })); },
    del: path => call(path, { method: 'DELETE' }),
    patch: (path, o) => call(path + '?' + Object.keys(o).map(k => 'updateMask.fieldPaths=' + k).join('&'), { method: 'PATCH', body: JSON.stringify({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)])) }) }),
  };
}
