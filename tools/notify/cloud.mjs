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
export function firestore(sa) {
  const root = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/`; let tok;
  const auth = () => tok ||= (async () => {
    const t = Math.floor(Date.now() / 1000), h = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3600 }));
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', signal: AbortSignal.timeout(20000), body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: h + '.' + crypto.sign('sha256', Buffer.from(h), sa.private_key).toString('base64url') }) });
    if (!r.ok) throw Object.assign(new Error('token'), { status: 'token ' + r.status }); return (await r.json()).access_token; })();
  const call = async (path, o = {}) => { const r = await fetch(root + path, { ...o, signal: AbortSignal.timeout(30000), headers: { authorization: 'Bearer ' + await auth(), 'content-type': 'application/json' } });
    if (!r.ok) throw Object.assign(new Error('firestore'), { status: 'firestore ' + r.status }); return r.json(); };
  return {
    async list(col) { const out = []; let p = ''; do { const j = await call(col + '?pageSize=300' + (p && '&pageToken=' + encodeURIComponent(p))); (j.documents || []).forEach(d => out.push({ ...decF(d.fields), id: d.name.split('/').pop() })); p = j.nextPageToken; } while (p); return out; },
    del: path => call(path, { method: 'DELETE' }),
    patch: (path, o) => call(path + '?' + Object.keys(o).map(k => 'updateMask.fieldPaths=' + k).join('&'), { method: 'PATCH', body: JSON.stringify({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)])) }) }),
  };
}
