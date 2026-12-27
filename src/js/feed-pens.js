import { H, alive, commit } from './herd-core.js';
import { el, fmt, num, nHd, notice, why } from './partners.js';

/* علف الحظائر: جرام للرأس الواحد في اليوم لكل حظيرة.
   العدد يتحسب من الرؤوس الموجودة فعلاً في الحظيرة (+ المسجلة بالعدد فقط)، فإذا انتقل راس تتغير الكمية لحالها. */
export const penHeads = g => alive().filter(a => a.groupId === g.id).length + (+g.count || 0);
export const penKg = g => Math.round(penHeads(g) * (+g.feedG || 0)) / 1000;

export function penFeedCard() {
  const c = el('section', 'card2'); c.append(el('h2', null, 'علف الحظائر (جرام لكل رأس)'));
  if (!H.gr.length) { c.append(el('div', 'hint', 'أضف الحظائر أولاً، ثم حدّد جرامات العلف لكل رأس.')); return c; }
  const tot = el('div', 'kv'), paint = () => {
    const t = H.gr.reduce((s, g) => s + penKg(g), 0);
    tot.replaceChildren(el('span', null, 'إجمالي العلف يومياً'), el('strong', null, (Math.round(t * 10) / 10) + ' كجم'));
  };
  H.gr.forEach(g => {
    const r = el('div', 'wrow'); r.style.gridTemplateColumns = '1fr 80px 70px';
    const kg = el('small', null), up = () => { kg.textContent = nHd(penHeads(g)) + '، ' + (Math.round(penKg(g) * 10) / 10) + ' كجم'; };
    const i = document.createElement('input'); i.type = 'text'; i.inputMode = 'numeric'; i.placeholder = 'جرام'; i.size = 1; i.value = g.feedG || '';
    i.setAttribute('aria-label', 'جرام العلف للرأس في ' + g.name);
    i.onchange = async () => { g.feedG = Math.max(0, Math.round(num(i.value) || 0)); try { await commit([['groups', g.id, { feedG: g.feedG }, true]]); } catch (x) { notice(why(x && x.code)); } up(); paint(); };
    const nm = el('span'); nm.append(el('b', null, g.name), el('br'), kg);
    r.append(nm, i, el('small', null, 'جم/رأس')); c.append(r); up();
  });
  paint(); c.append(tot, el('div', 'hint', 'يُحسب العدد من الرؤوس الموجودة فعلاً في الحظيرة، وإذا نُقل رأس إلى حظيرة أخرى تتعدل الكميات تلقائياً.'));
  return c;
}
