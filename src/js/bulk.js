import { H, aById, addDays, alabel, alive, commit, gestOf, groupChips, mkSheet, nid, today, val } from './herd-core.js';
import { headsField, listField, wdWarn } from './lists.js';
import { openBr } from './herd-features.js';
import { closeSheet, showSheet } from './sheets.js';
import { ask, nHd, toast, why } from './partners.js';

/* عمليات جماعية على عدة رؤوس مرة وحدة: نفوق، ذبح، نقل حظيرة، حذف، تقريع، دافع.
   الحذف ما ينرجع، فيطلب تأكيد صريح فيه العدد. */
export const BULK = [
  ['death', '🥀 نفوق'], ['slaughter', '🔪 ذبح'], ['move', '🏠 نقل لحظيرة'],
  ['mate', '💞 تقريع'], ['preg', '💚 دافع'], ['adh', '🐑 أضحية'], ['unadh', '↩ إزالة الأضحية'], ['del', '🗑 حذف'],
];

export function openBulk(kind) {
  const st = { k: kind || 'death', sel: new Set(), grp: '', m: '' };
  const f = mkSheet('عملية جماعية', `<label>العملية</label><div class="chips" id="bk"></div>
<label>الرؤوس</label><div id="hds"></div>
<div id="ex"></div><div class="hint vwn" id="wn" role="status"></div><div class="err" id="er"></div><button class="save" id="sv" type="button">تنفيذ</button>`);
  const q = x => f.querySelector(x);
  const ids = () => [...st.sel].filter(i => aById(i));
  const needFem = () => st.k === 'mate' || st.k === 'preg';
  const extra = () => {
    const ex = q('#ex'); ex.replaceChildren();
    const k = st.k, dt = () => '<label for="dt">التاريخ</label><input id="dt" type="date">';
    if (k === 'death' || k === 'slaughter') ex.innerHTML = dt() + '<label for="nt">ملاحظة / السبب</label><input id="nt" type="text" size="1">';
    else if (k === 'move') ex.innerHTML = '<label>الحظيرة</label><div class="chips" id="gp"></div>';
    else if (k === 'adh' || k === 'unadh') ex.innerHTML = '<div class="hint">' + (k === 'adh' ? 'يضع علامة الأضحية على الرؤوس المختارة، فتظهر في تصفية الحلال ضمن الأضاحي.' : 'يزيل علامة الأضحية من الرؤوس المختارة.') + '</div>';
    else if (k === 'mate') ex.innerHTML = dt() + '<label>الفحل</label><div id="mb"></div>';
    else if (k === 'preg') ex.innerHTML = dt();
    else ex.innerHTML = '<div class="hint">الحذف يزيل الرؤوس من التطبيق نهائياً، وهو يختلف عن البيع والنفوق. استخدمه لتصحيح أخطاء الإدخال فقط.</div>';
    const d = ex.querySelector('#dt'); if (d) { d.value = today(); d.onchange = warn; }
    if (k === 'move') groupChips(ex.querySelector('#gp'), st);
    if (k === 'mate') listField(ex.querySelector('#mb'), { title: 'الفحل', items: () => alive().filter(a => a.sex === 'ذكر').map(a => ({ id: a.id, label: alabel(a) })), get: () => st.m, set: v => { st.m = v }, all: 'بدون / خارجي' });
  };
  const warn = () => { const d = q('#dt'); q('#wn').textContent = st.k === 'slaughter' && ids().length ? wdWarn(ids(), d ? d.value || today() : today()) : ''; };
  const kp = () => {
    const b = q('#bk'); b.replaceChildren();
    BULK.forEach(([k, l]) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = l; x.setAttribute('aria-pressed', String(k === st.k)); x.onclick = () => { st.k = k; kp(); extra(); warn(); }; b.append(x); });
  };
  kp(); extra(); headsField(q('#hds'), st.sel, warn);

  q('#sv').onclick = async () => {
    const L = ids(), er = q('#er'), k = st.k; er.textContent = '';
    if (!L.length) { er.textContent = 'اختر رأساً واحداً على الأقل.'; return; }
    const date = (q('#dt') && q('#dt').value) || today(), ops = [];
    if (needFem() && L.some(i => aById(i).sex !== 'أنثى')) { er.textContent = 'اختر إناثاً فقط.'; return; }
    if (k === 'death' || k === 'slaughter') {
      const w = k === 'slaughter' ? wdWarn(L, date) : '';
      if (w && !await ask(w + '. هل تريد متابعة الذبح؟')) return;
      const s = k === 'death' ? 'نافق' : 'مذبوح', note = val(f, '#nt');
      L.forEach(i => ops.push(['animals', i, { status: s, endAt: date, endNote: note }, true]));
    } else if (k === 'move') {
      if (!st.grp) { er.textContent = 'اختر الحظيرة.'; return; }
      L.forEach(i => ops.push(['animals', i, { groupId: st.grp }, true]));
    } else if (k === 'mate' || k === 'preg') {
      const m = st.m && aById(st.m);
      L.forEach(i => {
        const open = openBr(i);
        if (k === 'preg' && open) ops.push(['breeding', open.id, { status: 'حامل', confirmedAt: date, expected: open.expected || addDays(open.date, gestOf(i)) }, true]);
        else if (k === 'preg') ops.push(['breeding', nid('b'), { femaleId: i, maleId: '', ramTag: '', date, confirmedAt: date, expected: addDays(date, gestOf(i)), status: 'حامل', noMate: true, createdAt: Date.now() }]);
        else if (open) return;
        else ops.push(['breeding', nid('b'), { femaleId: i, maleId: m ? m.id : '', ramTag: '', date, expected: addDays(date, gestOf(i)), status: 'مقرعة', createdAt: Date.now() }]);
      });
      if (!ops.length) { er.textContent = 'لكل الإناث المختارة تقريع مفتوح.'; return; }
    } else if (k === 'adh' || k === 'unadh') {
      L.forEach(i => ops.push(['animals', i, { adhi: k === 'adh' }, true]));
    } else if (k === 'del') {
      if (!await ask('حذف ' + nHd(L.length) + ' نهائياً؟ لا يمكن التراجع عن الحذف.')) return;
      L.forEach(i => ops.push(['animals', i, null]));
    }
    q('#sv').disabled = true;
    try { await commit(ops); closeSheet(); toast('تم التنفيذ على ' + nHd(ops.length) + ' ✓'); } catch (x) { er.textContent = why(x && x.code); }
    q('#sv').disabled = false;
  };
  showSheet(f);
}
