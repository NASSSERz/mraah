// نقطة الدخول: الأنماط، ثم الوحدات، ثم تشغيل كود البداية بنفس ترتيب التحميل القديم
import '../css/base.css';
import '../css/herd.css';
import '../css/theme.css';
import '../css/layout.css';
import '../css/overrides.css';
import '../css/smart.css';
import '../css/motion.css';
import * as m_partners from './partners.js';
import * as m_finance_view from './finance-view.js';
import * as m_sheets from './sheets.js';
import * as m_forms from './forms.js';
import * as m_export from './export.js';
import * as m_herd_core from './herd-core.js';
import * as m_herd_ops from './herd-ops.js';
import * as m_herd_ui from './herd-ui.js';
import * as m_herd_features from './herd-features.js';
import * as m_herd_extra from './herd-extra.js';
import * as m_vaccines from './vaccines.js';
import * as m_vcal from './vcal.js';
import * as m_date_pick from './date-pick.js';
import * as m_live from './live.js';
import * as m_vprog from './vprog.js';
import * as m_push from './push.js';
import * as m_names from './names.js';
import * as m_lists from './lists.js';
import * as m_icons from './icons.js';
import * as m_head_hero from './head-hero.js';
import * as m_batch from './batch.js';
import * as m_smart_entry from './smart-entry.js';
import * as m_smart_search from './smart-search.js';
import * as m_bulk from './bulk.js';
import * as m_feed_pens from './feed-pens.js';
import * as m_credits from './credits.js';
import * as m_firebase from './firebase.js';
import * as m_box_colors from './box-colors.js';
import * as m_reconcile from './reconcile.js';
import * as m_data_sync from './data-sync.js';
import * as m_auth from './auth.js';

// مهم: الكود يستخدم onclick="..." داخل القوالب، فلازم كل الدوال تكون عامة على window (مثل النسخة القديمة)
{
  const all = [m_partners, m_finance_view, m_sheets, m_forms, m_export, m_herd_core, m_herd_ops, m_herd_ui, m_herd_features, m_herd_extra, m_vaccines, m_vcal, m_date_pick, m_live, m_vprog, m_push, m_names, m_lists, m_icons, m_head_hero, m_batch, m_smart_entry, m_smart_search, m_bulk, m_feed_pens, m_credits, m_firebase, m_box_colors, m_reconcile, m_data_sync, m_auth];
  for (const ns of all) for (const k of Object.keys(ns)) {
    if (k.startsWith('set_') || k.startsWith('init_')) continue;
    const setter = ns['set_' + k];
    Object.defineProperty(window, k, { configurable: true, get: () => ns[k], set: setter ? v => setter(v) : undefined });
  }
}

m_icons.init_icons();
m_finance_view.init_finance_view();
m_sheets.init_sheets();
m_forms.init_forms();
m_herd_core.init_herd_core();
m_herd_ui.init_herd_ui();
m_date_pick.init_date_pick();
m_live.init_live();
m_herd_extra.init_herd_extra();
m_smart_entry.init_smart_entry();
m_firebase.init_firebase();
m_auth.init_auth();
m_push.init_push();

// أي خطأ يوقف التحميل يظهر على الشاشة بدل ما يعلّق
addEventListener('error', e => showFatal(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
addEventListener('unhandledrejection', e => {
  // إلغاء المستخدم (مثل قفل نافذة المشاركة) مو خطأ
  if (e.reason && e.reason.name === 'AbortError') { e.preventDefault(); return; }
  showFatal('عملية غير مكتملة: ' + (e.reason && (e.reason.message || e.reason)));
});
function showFatal(msg) {
  let d = document.getElementById('fatal');
  if (!d) { d = document.createElement('div'); d.id = 'fatal'; d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#fff;color:#900;border:1px solid #900;border-radius:10px;padding:10px;font:12px monospace;direction:ltr;word-break:break-all'; document.body.appendChild(d); }
  d.textContent = 'خطأ: ' + msg;
}
