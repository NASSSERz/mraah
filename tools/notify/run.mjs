// يمر على كل مراح فيه أجهزة مشتركة، ويرسل مواعيد اليوم. الاتصال (api) والإرسال (send) يجون من برّا عشان ينفحص بدون شبكة
import { due, message } from './due.mjs';
// عناوين خدمات الإشعارات المعروفة بس: العنوان يكتبه جهاز المستخدم، فما نرسل لأي مكان
const HOSTS = /^https:\/\/([\w-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;
export async function run({ api, send, key, today, log = console.log }) {
  const n = { farms: 0, sent: 0, gone: 0, failed: 0 };
  for (const farm of await api.list('farms')) try {
    const base = 'farms/' + farm.id, docs = await api.list(base + '/push'), st = docs.find(d => d.id === '_state') || {};
    const mem = farm.memberUids || [], subs = [], seen = new Set();
    for (const d of docs) { if (d.id === '_state') continue;
      if (!HOSTS.test(d.endpoint || '') || !d.keys || !mem.includes(d.uid) || seen.has(d.endpoint)) { await api.del(base + '/push/' + d.id); n.gone++; continue; }
      seen.add(d.endpoint); if (subs.length < 20) subs.push(d); }
    if (subs.length) { n.farms++;
      const [an, he, br] = await Promise.all(['animals', 'health', 'breeding'].map(c => api.list(base + '/' + c)));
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
