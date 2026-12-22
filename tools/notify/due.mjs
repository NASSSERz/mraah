// وش المواعيد اللي تستاهل إشعار اليوم. حساب بس: بدون شبكة وبدون واجهة.
// القواعد نفسها حقت جرس التطبيق (herdAlerts وvAlerts)، وtests/test_notify.py يتأكد إنهم متطابقين
import { VPROG, vWins } from '../../src/js/vprog.js';
const ms = s => { const [y, m, d] = String(s).split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const dayDiff = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
export const addDays = (s, n) => new Date(ms(s) + n * 864e5).toISOString().slice(0, 10);
const isDay = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const arN = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n + ' ' + (n >= 3 && n <= 10 ? few : many);
const nDay = d => arN(d, 'يوم', 'يومين', 'أيام', 'يوم');
const nHd = n => arN(n, 'رأس واحد', 'رأسين', 'رؤوس', 'رأس');
// متى نذكّر (أيام على الموعد، والسالب بعده)
const AT = { b: [3, 0, -3], h: [1, 0, -2], w: [0] };

/** كل المواعيد القريبة: {k,id,d,t} مثل الجرس */
export function items({ farm = {}, an = [], he = [], br = [] }, today) {
  const out = [], sp = (Array.isArray(farm.species) ? farm.species : []).filter(k => ['غنم', 'ماعز', 'إبل'].includes(k))[0] || 'غنم';
  const spOf = a => ['غنم', 'ماعز', 'إبل'].includes(a.species) ? a.species : sp, live = an.filter(a => a.status === 'موجود'), by = new Map(an.map(a => [a.id, a]));
  const lab = a => a ? (a.tag ? 'رقم ' + a.tag : 'بدون رقم') + (a.name ? ' (' + a.name + ')' : '') : 'غير معروف';
  for (const b of br) { const f = by.get(b.femaleId); if (b.status !== 'حامل' || !isDay(b.expected) || f && f.status !== 'موجود') continue;
    const d = dayDiff(today, b.expected); if (d <= 21) out.push({ k: 'b', id: b.id, d, t: 'ولادة ' + lab(f), g: 'ولادة' }); }
  for (const h of he) { if (!isDay(h.next) || h.nextDone) continue; const d = dayDiff(today, h.next); if (d <= 14) out.push({ k: 'h', id: h.id, d, t: h.name || h.kind }); }
  for (const a of live) { if (!isDay(a.birth) || a.weanedAt) continue;
    const d = dayDiff(today, addDays(a.birth, spOf(a) === 'إبل' ? +farm.weanCamel || 300 : +farm.weanDays || 60)); if (d <= 7 && d >= -30) out.push({ k: 'w', id: a.id, d, t: 'فطام ' + lab(a), g: 'فطام' }); }
  const sheep = live.filter(a => spOf(a) === 'غنم');
  if (sheep.length) for (const v of VPROG) { const w = vWins(v, today).find(x => x.a <= today && today <= x.b); if (!w) continue;
    const recs = he.filter(h => h.kind === 'تطعيم' && h.date && v.re.test(h.name || '')), got = new Set(), from = addDays(w.a, -30);
    for (const h of recs) if (h.date >= from && h.date <= today) { const t = h.target || {}; for (const a of sheep) if (t.t === 'all' || t.t === 'group' && a.groupId === t.id || t.t === 'ids' && (t.ids || []).includes(a.id)) got.add(a.id); }
    if (got.size >= sheep.length * .8 || recs.some(h => isDay(h.next) && !h.nextDone && dayDiff(today, h.next) <= 14)) continue;
    out.push({ k: 'v', id: v.k, d: dayDiff(today, w.b), s: dayDiff(today, w.a), t: 'وقت تطعيم ' + v.n }); }
  return out;
}

/** اللي وصل وقت تذكيره من آخر تشغيل (gap أيام)، فلو فات يوم ما يضيع شي ولو اشتغلت مرتين ما يتكرر */
export function due(data, today, last) {
  const gap = isDay(last) ? Math.min(Math.max(dayDiff(last, today), 0), 7) : 1;
  const hit = (d, ts) => ts.some(t => d <= t && d + gap > t);
  return items(data, today).filter(x => x.k === 'v' ? hit(x.s, [0]) || hit(x.d, [7]) : hit(x.d, AT[x.k])).sort((a, b) => a.d - b.d);
}

const when = x => x.k === 'v' ? (x.d ? 'باقي ' + nDay(x.d) + ' على نهاية وقته' : 'آخر يوم في وقته') : x.d < 0 ? 'فات موعده من ' + nDay(-x.d) : x.d === 0 ? 'اليوم' : x.d === 1 ? 'بكرة' : 'بعد ' + nDay(x.d);
/** نص الإشعار، أو null إذا ما فيه شي يخص اللي اختاره صاحب الجهاز */
export function message(list, kinds, today) {
  const L = list.filter(x => !Array.isArray(kinds) || kinds.includes(x.k)); if (!L.length) return null;
  const rows = [], done = new Set();
  for (const x of L) { const same = x.g ? L.filter(y => y.k === x.k && y.d === x.d) : [x], key = x.k + x.d;
    if (same.length < 3) { rows.push(x.t + ': ' + when(x)); continue; } if (done.has(key)) continue; done.add(key); rows.push(x.g + ' ' + nHd(same.length) + ': ' + when(x)); }
  const body = rows.length > 4 ? [...rows.slice(0, 3), 'و' + arN(rows.length - 3, 'تنبيه ثاني', 'تنبيهين', 'تنبيهات', 'تنبيه') + ' غيرها'] : rows;
  return { title: rows.length === 1 ? 'تذكير من حلالي' : 'مواعيد حلالك', body: body.join('\n'), n: L.length, tag: 'halali-' + today };
}
