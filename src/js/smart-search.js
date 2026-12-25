import { mkSheet, H, SXI, aById, alabel, dayDiff, gname, lastWeights, nDay, spOf, today } from './herd-core.js';
import { ageStr } from './herd-core.js';
import { dstr } from './herd-ui.js';
import { brState, brl, openAnimalPage } from './herd-features.js';
import { fmt, el, nHd } from './partners.js';
import { nextSheet, showSheet } from './sheets.js';

/* ================= البحث الذكي: رقم راس يطلع ملفها الكامل =================
   يبحث في كل الرؤوس (الموجود والمباع والنافق) برقم الوسم أو الثانوي أو الاسم.
   رقم مطابق لراس وحدة = يطلع ملفها كامل تحت مربع البحث على طول.
   أكثر من راس بنفس الرقم (رقم انعاد استخدامه) = بطاقات تختار منها. */

const AR = '٠١٢٣٤٥٦٧٨٩', FA = '۰۱۲۳۴۵۶۷۸۹';
export const normQ = s => String(s == null ? '' : s).trim().replace(/^#/, '').replace(/[٠-٩]/g, c => AR.indexOf(c)).replace(/[۰-۹]/g, c => FA.indexOf(c)).toLowerCase();

// الرؤوس اللي رقمها أو اسمها يطابق البحث تماماً
export function exactHeads(q) {
  const k = normQ(q);
  if (!k) return [];
  return H.an.filter(a => [a.tag, a.tag2, a.name].some(x => x && normQ(x) === k));
}

// آخر نهاية تحريم حليب ما خلصت لهالراس
export function milkHold(a) {
  const t = today(), ends = H.he.filter(h => h.wmEnd && h.wmEnd > t && h.date <= t && (h.wdIds || (h.target && h.target.ids) || []).includes(a.id)).map(h => h.wmEnd).sort();
  return ends.length ? ends[ends.length - 1] : '';
}
const dd = (d) => (d ? dstr(d) : 'بدون تاريخ');
const gap = (a, b) => Math.abs(dayDiff(a, b));

// ===== الإحصائيات =====
export function headStats(a) {
  const fem = a.sex === 'أنثى';
  const kids = H.an.filter(x => (fem ? x.motherId === a.id : x.fatherId === a.id));
  const kst = { alive: 0, sold: 0, dead: 0, slaughtered: 0 };
  kids.forEach(k => { if (k.status === 'موجود') kst.alive++; else if (k.status === 'مباع') kst.sold++; else if (k.status === 'نافق') kst.dead++; else if (k.status === 'مذبوح') kst.slaughtered++; });
  const brs = H.br.filter(b => (fem ? b.femaleId === a.id : b.maleId === a.id));
  const births = brs.filter(b => b.status === 'ولدت').sort((x, y) => (x.birthDate || x.endAt || '').localeCompare(y.birthDate || y.endAt || ''));
  const bd = b => b.birthDate || b.endAt || b.expected || '';
  const out = { fem, kids, kst, brs, births, bd };
  out.births_n = births.length;
  out.kidsTotal = Math.max(births.reduce((s, b) => s + (b.kidsTotal || 0), 0), kids.length);
  out.twins = births.filter(b => (b.kidsTotal || 0) >= 2).length;
  out.aborts = brs.filter(b => b.status === 'أجهضت').length;
  out.open = brs.filter(b => b.status === 'لم تحمل').length;
  const ds = births.map(bd).filter(Boolean);
  out.last = ds.length ? ds[ds.length - 1] : '';
  out.avgGap = ds.length > 1 ? Math.round(gap(ds[0], ds[ds.length - 1]) / (ds.length - 1)) : null;
  const decided = brs.filter(b => b.status !== 'مقرعة').length;
  out.rate = decided ? Math.round(((births.length + brs.filter(b => b.status === 'حامل').length) / decided) * 100) : null;
  return out;
}

// ===== الخط الزمني الكامل =====
export function timeline(a) {
  const id = a.id, fem = a.sex === 'أنثى', ev = [];
  const add = (date, ico, text, sub) => { if (date) ev.push({ date, ico, text, sub: sub || '' }); };
  if (a.birth) add(a.birth, '🐣', 'الميلاد' + (a.ageEst ? ' (تقريبي)' : ''), a.motherId && aById(a.motherId) ? 'الأم ' + alabel(aById(a.motherId)) : '');
  if (a.src && a.src !== 'ولادة' && (a.buyPrice || a.src)) add(a.createdDate || '', '🛒', 'دخل المراح', a.buyPrice ? 'سعر الشراء ' + fmt(a.buyPrice) + ' ريال' : '');
  if (a.weanedAt) add(a.weanedAt, '🍼', 'الفطام');
  H.br.filter(b => (fem ? b.femaleId === id : b.maleId === id)).forEach(b => {
    const other = fem ? (b.maleId && aById(b.maleId) ? 'الفحل ' + alabel(aById(b.maleId)) : b.ramTag ? 'الفحل ' + b.ramTag : '') : (b.femaleId && aById(b.femaleId) ? alabel(aById(b.femaleId)) : '');
    add(b.date, '💞', fem ? 'تقريع' : 'تقريع ' + other, fem ? other : '');
    if (b.confirmedAt) add(b.confirmedAt, '💚', fem ? 'تأكد الحمل (دافع)' : 'تأكد حمل ' + other);
    if (b.status === 'ولدت') add(b.birthDate || b.endAt, '🍼', 'ولادة، ' + nHd(b.kidsTotal || 0), fem ? '' : other);
    else if (b.status === 'أجهضت') add(b.endAt, '⚠️', 'إجهاض');
    else if (b.status === 'لم تحمل') add(b.endAt, '➖', 'تبين إنها غير دافع');
  });
  H.he.forEach(h => {
    const t = h.target; if (!t) return;
    const mine = t.t === 'all' || (t.t === 'ids' && (t.ids || []).includes(id)) || (t.t === 'group' && t.id === a.groupId);
    if (!mine) return;
    const ico = h.kind === 'تطعيم' ? '💉' : h.kind === 'مرض' ? '🤒' : h.kind === 'علاج' ? '💊' : h.kind === 'فحص' ? '🩺' : '🧪';
    add(h.date, ico, (h.name || h.kind) + (h.kind === 'مرض' && h.dstatus ? ' (' + h.dstatus + ')' : ''), [h.treat, h.next && !h.nextDone ? 'القادم ' + dstr(h.next) : ''].filter(Boolean).join('، '));
  });
  (lastWeights()[id] || []).forEach(w => add(w.date, '⚖️', 'وزن ' + w.kg + ' كجم'));
  H.it.filter(i => i.type === 'note' && i.animalId === id).forEach(n => add(n.date, '📝', n.text || n.name || 'ملاحظة'));
  if (a.status === 'مباع') add(a.soldAt, '💰', 'انباعت', a.salePrice ? 'بسعر ' + fmt(a.salePrice) + ' ريال' : '');
  else if (a.status === 'نافق') add(a.endAt, '🥀', 'نفقت', a.endNote || '');
  else if (a.status === 'مذبوح') add(a.endAt, '🔪', 'انذبحت', a.endNote || '');
  return ev.sort((x, y) => y.date.localeCompare(x.date));
}

// ===== واجهة الملف الكامل =====
export function fileView(a, onOpen) {
  const v = el('div', 'sfile');
  const st = headStats(a), fem = st.fem, m = a.birth ? ageStr(a.birth) : '';
  const sec = (t) => { const h = el('div', 'grp', t); v.append(h); };
  const kv = (box, l, x) => { const r = el('div', 'kv'); r.append(el('span', null, l), el('strong', null, x)); box.append(r); };
  const card = (...rows) => { const c = el('div', 'card2'); rows.filter(Boolean).forEach(r => kv(c, r[0], r[1])); v.append(c); return c; };

  const sub = [SXI[a.sex] || '', a.breed, spOf(a), a.status !== 'موجود' ? a.status : '', a.groupId ? gname(a.groupId) : ''].filter(Boolean).join('، ');
  const head = el('div', 'shead');
  head.append(el('b', null, alabel(a)), el('small', null, sub));
  v.append(head);

  sec('المعلومات');
  const mo = aById(a.motherId), fa = aById(a.fatherId);
  card(
    ['تاريخ الميلاد', a.birth ? (a.ageEst ? 'تقريباً، ' : '') + dd(a.birth) : '—'],
    m && ['العمر', m],
    a.tag2 && ['الرقم الثانوي', a.tag2],
    mo && ['الأم', alabel(mo)], fa && ['الأب', alabel(fa)],
    a.source && ['المصدر', a.source],
    a.buyPrice && ['سعر الشراء', fmt(a.buyPrice) + ' ريال'],
    milkHold(a) && ['تحريم الحليب', 'لين ' + dd(milkHold(a))],
    a.status === 'مباع' && ['البيع', dd(a.soldAt) + (a.salePrice ? '، ' + fmt(a.salePrice) + ' ريال' : '')],
    (a.status === 'نافق' || a.status === 'مذبوح') && [a.status === 'نافق' ? 'النفوق' : 'الذبح', dd(a.endAt) + (a.endNote ? '، ' + a.endNote : '')],
  );

  const lw = lastWeights()[a.id];
  if (lw && lw.length) { const l = lw[lw.length - 1]; card(['آخر وزن', l.kg + ' كجم، ' + dd(l.date)], lw.length > 1 && ['أول وزن', lw[0].kg + ' كجم، ' + dd(lw[0].date)]); }

  sec(fem ? 'إنتاجها' : 'إنتاجه');
  const ob = fem ? H.br.find(b => b.femaleId === a.id && (b.status === 'مقرعة' || b.status === 'حامل')) : null;
  const bs = ob ? brState(ob) : null;
  card(
    bs && ['حالتها الحين', bs.t],
    ['الولادات', st.births_n ? st.births_n + (st.twins ? '، منها ' + st.twins + ' توأم' : '') : 'ما فيه'],
    ['إجمالي المواليد', st.kidsTotal ? nHd(st.kidsTotal) : 'ما فيه'],
    st.kids.length && ['المسجل منهم', [st.kst.alive && st.kst.alive + ' موجود', st.kst.sold && st.kst.sold + ' مباع', st.kst.dead && st.kst.dead + ' نافق', st.kst.slaughtered && st.kst.slaughtered + ' مذبوح'].filter(Boolean).join('، ')],
    st.last && ['آخر ولادة', dd(st.last) + '، قبل ' + nDay(Math.max(0, dayDiff(st.last, today())))],
    st.avgGap !== null && ['متوسط الفاصل بين الولادات', nDay(st.avgGap)],
    st.aborts && ['الإجهاض', st.aborts + (st.aborts === 1 ? ' مرة' : ' مرات')],
    st.open && ['مرات ما حملت', st.open],
    st.rate !== null && [fem ? 'نجاح التقريع' : 'نجاح تقريعاته', st.rate + '%'],
    !fem && ['عدد التقريعات', st.brs.length],
  );

  if (st.kids.length) {
    sec(fem ? 'أولادها' : 'أولاده');
    const c = el('div', 'card2');
    st.kids.slice().sort((x, y) => (y.birth || '').localeCompare(x.birth || '')).forEach(k => {
      const r = el('button', 'arow'); r.type = 'button';
      r.append(el('span', null, (k.tag ? '#' + k.tag + (k.color ? ' ' + k.color : '') : 'بدون رقم') + '، ' + (SXI[k.sex] || '') + ' ' + k.status), el('small', null, 'ولادة ' + dd(k.birth)));
      r.onclick = () => (onOpen ? onOpen(k) : nextSheet(() => openAnimalPage(k.id)));
      c.append(r);
    });
    v.append(c);
  }

  sec('السجل الكامل بالتاريخ');
  const ev = timeline(a);
  if (!ev.length) v.append(el('div', 'empty', 'ما فيه شي مسجل'));
  else {
    const tl = el('div', 'stl');
    ev.forEach(e => {
      const r = el('div', 'stli');
      const t = el('div', 'stt'); t.append(el('b', null, e.ico + ' ' + e.text)); if (e.sub) t.append(el('small', null, e.sub));
      r.append(el('span', 'std', dd(e.date)), t); tl.append(r);
    });
    v.append(tl);
  }

  const open = el('button', 'bigbtn', 'فتح صفحة الراس (للتعديل والتسجيل)'); open.type = 'button';
  open.onclick = () => nextSheet(() => openAnimalPage(a.id));
  v.append(open);
  return v;
}

const card1 = (a, on) => {
  const b = el('button', 'arow sres'); b.type = 'button';
  b.append(el('span', null, alabel(a) + '، ' + (SXI[a.sex] || '') + ' ' + (a.breed || spOf(a))), el('small', null, a.status + (a.birth ? '، ' + ageStr(a.birth) : '')));
  b.onclick = on; return b;
};

// اللوحة اللي تنحط فوق نتائج البحث. ترجع null إذا ما فيه تطابق تام
export function smartPanel(q) {
  const hits = exactHeads(q);
  if (!hits.length) return null;
  const w = el('div', 'spanel');
  w.append(el('div', 'grp', '🔎 ' + (hits.length === 1 ? 'ملف الراس' : hits.length + ' رؤوس بنفس الرقم')));
  const box = el('div');
  const show = a => { box.replaceChildren(fileView(a)); };
  if (hits.length === 1) show(hits[0]);
  else {
    const list = el('div', 'card2');
    hits.slice().sort((x, y) => (x.status === 'موجود' ? 0 : 1) - (y.status === 'موجود' ? 0 : 1)).forEach(a => list.append(card1(a, () => show(a))));
    w.append(list);
    const alive = hits.filter(a => a.status === 'موجود');
    if (alive.length === 1) show(alive[0]);
  }
  w.append(box);
  return w;
}

// تقرير إنتاج الفحول: عدد الأولاد وحالتهم لكل فحل
export function sireReport() {
  const f = mkSheet('إنتاج الفحول', '<div id="bx"></div>');
  const bx = f.querySelector('#bx');
  const sires = H.an.filter(a => a.sex === 'ذكر' && (H.an.some(k => k.fatherId === a.id) || H.br.some(b => b.maleId === a.id)));
  if (!sires.length) bx.append(el('div', 'empty', 'ما فيه فحول عليها مواليد أو تقريعات.'));
  sires.map(a => ({ a, s: headStats(a) })).sort((x, y) => y.s.kids.length - x.s.kids.length).forEach(({ a, s }) => {
    const r = el('button', 'arow'); r.type = 'button';
    r.append(el('span', null, alabel(a) + (a.status !== 'موجود' ? ' (' + a.status + ')' : '')),
      el('small', null, nHd(s.kids.length) + ' أولاد، ' + s.brs.length + ' تقريع' + (s.rate !== null ? '، نجاح ' + s.rate + '%' : '')));
    r.onclick = () => nextSheet(() => { const w = mkSheet('ملف ' + alabel(a), '<div id="fv"></div>'); w.querySelector('#fv').append(fileView(a)); showSheet(w, true); });
    bx.append(r);
  });
  showSheet(f);
}

// صفحة البحث الذكي المستقلة (داخل الحلال): رقم الراس يطلع ملفها الكامل، وما تختلط مع قائمة القطيع
export function smartPage() {
  const v = el('div'), bar = el('div', 'hsch gsr'); bar.style.display = 'flex';
  const i = document.createElement('input'); i.type = 'search'; i.placeholder = 'اكتب رقم الراس أو اسمه'; i.inputMode = 'search'; i.autocomplete = 'off';
  i.setAttribute('aria-label', 'البحث الذكي'); bar.append(i);
  const out = el('div'); v.append(bar, out);
  const go = () => {
    const q = i.value.trim(), p = q && smartPanel(q);
    out.replaceChildren(...(p ? [p] : [el('div', 'empty', q ? 'ما لقيت راس بهالرقم.' : 'اكتب رقم الراس يطلع لك ملفها كامل: الولادات والإنتاج والسجل بالتاريخ.')]));
  };
  i.oninput = go; go(); setTimeout(() => i.focus(), 150);
  return v;
}
