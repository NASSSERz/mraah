// يمر على كل مراح فيه أجهزة مشتركة، ويرسل مواعيد اليوم. الاتصال (api) والإرسال (send) يجون من برّا عشان ينفحص بدون شبكة
import { dayDiff, due, message } from './due.mjs';
// عناوين خدمات الإشعارات المعروفة بس: العنوان يكتبه جهاز المستخدم، فما نرسل لأي مكان
const HOSTS = /^https:\/\/([\w-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;
// الحقول اللي يحتاجها حساب المواعيد بس. الصور والملاحظات ما تنزل
const AF = ['status', 'birth', 'weanedAt', 'species', 'tag', 'name', 'groupId'], HF = ['next', 'nextDone', 'name', 'kind', 'date', 'target'], BF = ['femaleId', 'status', 'expected'];
/** بدل قراءة كل القطيع والسجلات: الموجود من الحلال، والحوامل، والعلاجات. وأمهات الحوامل اللي ما طلعت (نافقة أو مباعة) نجيبها بعينها */
export async function slim(api, base) {
  const [an, he, br] = await Promise.all([api.query(base, 'animals', { eq: ['status', 'موجود'], fields: AF }), api.query(base, 'health', { fields: HF }), api.query(base, 'breeding', { eq: ['status', 'حامل'], fields: BF })]);
  const have = new Set(an.map(a => a.id)), miss = [...new Set(br.map(b => b.femaleId).filter(id => id && !have.has(id)))];
  return [an.concat(await api.get(miss.map(id => base + '/animals/' + id), AF)), he, br];
}
/** أقل إصدار عند أعضاء المراح: 1 وفوق = كل كتابة فيها وقت الخادم (u) وكل حذف له أثر في _gone */
export async function level(api, base, mem) {
  const m = new Map((await api.list(base + '/_sync')).map(d => [d.id, +d.p || 0]));
  return Math.min(...(mem.length ? mem : ['?']).map(u => m.get(u) || 0));
}
const CV = 1, KEEP = 30, MARGIN = +process.env.HALALI_SYNC_MARGIN || 10 * 60e3, CHUNK = 800000, COLS = ['animals', 'health', 'breeding'];
/** نسخة مختصرة من القطيع والعلاجات والتلقيح محفوظة عند المراح (_ncache)، وكل يوم نقرأ الجديد بس.
    ونقارن العدد بالخادم، ولو اختلف أو صار لها 30 يوم نبنيها من جديد */
export async function cached(api, base, today) {
  const F = [AF, HF, BF], parts = (await api.list(base + '/_ncache')).filter(d => /^c\d+$/.test(d.id)).sort((a, b) => a.id.slice(1) - b.id.slice(1));
  let c = null, changed = false;
  try { const k = +(parts[0] || {}).k; if (k && parts.length >= k) { const o = JSON.parse(parts.slice(0, k).map(d => d.j).join('')); if (o.v === CV) c = o; } } catch { c = null; }
  if (c && dayDiff(c.built, today) <= KEEP && dayDiff(c.built, today) >= 0) {
    const since = new Date(c.t).toISOString(), at = ms => Date.parse(ms) || 0;
    const rs = await Promise.all([...COLS.map((col, i) => api.scan(base, col, { gt: ['u', since], fields: [...F[i], 'u'] })), api.scan(base, '_gone', { gt: ['u', since], fields: ['c', 'i', 'u'] })]);
    COLS.forEach((col, i) => rs[i].docs.forEach(d => { const { id, ...x } = d; c[col][id] = x; changed = true; }));
    rs[3].docs.forEach(g => { const m = c[g.c]; if (m && m[g.i] && at(m[g.i].u) <= at(g.u)) { delete m[g.i]; changed = true; } });
    const t = Math.min(...rs.map(r => r.t)) - MARGIN; if (Number.isFinite(t) && t > c.t) { c.t = t; }
    const n = await Promise.all(COLS.map(col => api.count(base, col)));
    if (COLS.some((col, i) => n[i] !== Object.keys(c[col]).length)) c = null;
  } else c = null;
  if (!c) {
    const rs = await Promise.all(COLS.map((col, i) => api.scan(base, col, { fields: [...F[i], 'u'] })));
    c = { v: CV, built: today, t: Math.min(...rs.map(r => r.t)) - MARGIN };
    if (!Number.isFinite(c.t)) c.t = 0;
    COLS.forEach((col, i) => { c[col] = Object.fromEntries(rs[i].docs.map(({ id, ...x }) => [id, x])); }); changed = true;
  }
  if (changed) { const s = JSON.stringify(c), k = Math.ceil(s.length / CHUNK) || 1;
    for (let i = 0; i < k; i++) await api.put(base + '/_ncache/c' + i, { j: s.slice(i * CHUNK, (i + 1) * CHUNK), k }); }
  const arr = col => Object.entries(c[col]).map(([id, x]) => ({ ...x, id }));
  return [arr('animals'), arr('health'), arr('breeding')];
}
export async function run({ api, send, key, today, log = console.log }) {
  const n = { farms: 0, sent: 0, gone: 0, failed: 0 };
  for (const farm of await api.list('farms')) try {
    const base = 'farms/' + farm.id, docs = await api.list(base + '/push'), st = docs.find(d => d.id === '_state') || {};
    const mem = farm.memberUids || [], subs = [], seen = new Set();
    for (const d of docs) { if (d.id === '_state') continue;
      if (!HOSTS.test(d.endpoint || '') || !d.keys || !mem.includes(d.uid) || seen.has(d.endpoint)) { await api.del(base + '/push/' + d.id); n.gone++; continue; }
      seen.add(d.endpoint); if (subs.length < 20) subs.push(d); }
    if (subs.length) { n.farms++;
      const lv = await level(api, base, mem);
      // عضو على إصدار قديم (كتاباته بدون وقت): النسخة المحفوظة ما يوثق فيها، فنمسحها ونقرأ مثل قبل
      if (!lv && api.scan) for (const d of await api.list(base + '/_ncache')) await api.del(base + '/_ncache/' + d.id);
      const [an, he, br] = lv && api.scan ? await cached(api, base, today) : api.query ? await slim(api, base) : await Promise.all(['animals', 'health', 'breeding'].map(c => api.list(base + '/' + c)));
      const list = due({ farm, an, he, br }, today, st.last);
      for (const s of subs) {
        const m = message(list, s.kinds, today) || (s.hi ? null : { title: 'حلالي', body: 'تم تفعيل الإشعارات. سنذكّرك بالمواعيد هنا.', n: 0, tag: 'halali-hi' });
        if (!m) continue;
        const code = await send({ endpoint: s.endpoint, keys: s.keys }, m);
        if (code === 404 || code === 410) { await api.del(base + '/push/' + s.id); n.gone++; }
        else if (code >= 200 && code < 300) { n.sent++; if (!s.hi) await api.patch(base + '/push/' + s.id, { hi: true }); }
        else { n.failed++; log('خدمة الإشعارات ردت بـ ' + code); }
      } }
    if (st.key !== key || st.last !== today) await api.patch(base + '/push/_state', { key, last: today });
  } catch (e) { n.failed++; log('تعذّر مراح: ' + (e.status || e.name)); } // المستودع عام: ما نطبع أسماء ولا بيانات
  log(`أُرسل ${n.sent}، مراحات فيها أجهزة ${n.farms}، أجهزة انحذفت ${n.gone}، فشل ${n.failed}`);
  return n;
}
