// نقطة الدخول: الأنماط، ثم الوحدات، ثم تشغيل كود البداية بنفس ترتيب التحميل القديم
import '../css/base.css';
import '../css/herd.css';
import '../css/theme.css';
import '../css/layout.css';
import '../css/overrides.css';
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
import * as m_smart_entry from './smart-entry.js';
import * as m_credits from './credits.js';
import * as m_firebase from './firebase.js';
import * as m_box_colors from './box-colors.js';
import * as m_reconcile from './reconcile.js';
import * as m_data_sync from './data-sync.js';
import * as m_auth from './auth.js';

// للاختبارات والتطوير فقط: يكشف كل الدوال والمتغيرات كأنها عامة (window.__EXPOSE__ = true قبل التحميل)
if (window.__EXPOSE__) {
  const all = [m_partners, m_finance_view, m_sheets, m_forms, m_export, m_herd_core, m_herd_ops, m_herd_ui, m_herd_features, m_herd_extra, m_smart_entry, m_credits, m_firebase, m_box_colors, m_reconcile, m_data_sync, m_auth];
  for (const ns of all) for (const k of Object.keys(ns)) {
    if (k.startsWith('set_') || k.startsWith('init_')) continue;
    const setter = ns['set_' + k];
    Object.defineProperty(window, k, { configurable: true, get: () => ns[k], set: setter ? v => setter(v) : undefined });
  }
}

m_finance_view.init_finance_view();
m_sheets.init_sheets();
m_forms.init_forms();
m_herd_core.init_herd_core();
m_herd_ui.init_herd_ui();
m_herd_extra.init_herd_extra();
m_smart_entry.init_smart_entry();
m_firebase.init_firebase();
m_auth.init_auth();
