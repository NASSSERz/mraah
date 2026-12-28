// خطة فهارس Firestore: نوقف الفهارس التلقائية في كل قسم (*)، ونخلي بس اللي تحتاجه الاستعلامات.
// الاستعلامات كلها في الكود: data-sync.js (u > وقت) و auth.js (memberUids وinviteEmails يحتوي) و tools/notify (u > وقت، status =)
// أي استعلام جديد على حقل ثاني يحتاج يضاف هنا قبل ما ينشر، وإلا يرجع خطأ "يحتاج فهرس"
export const SYNCED = ['expenses', 'income', 'withdrawals', 'credits', 'animals', 'groups', 'health', 'breeding', 'weights', 'items', 'feedlog'];
const asc = f => ({ queryScope: 'COLLECTION', fields: [{ fieldPath: f, order: 'ASCENDING' }] });
const has = f => ({ queryScope: 'COLLECTION', fields: [{ fieldPath: f, arrayConfig: 'CONTAINS' }] });
export const KEEP = {
  ...Object.fromEntries(SYNCED.map(c => [c, { u: [asc('u')] }])),
  animals: { u: [asc('u')], status: [asc('status')] },
  breeding: { u: [asc('u')], status: [asc('status')] },
  _gone: { u: [asc('u')] },
  farms: { memberUids: [has('memberUids')], inviteEmails: [has('inviteEmails')] },
  _sync: {}, photos: {}, push: {}, settings: {}, _ncache: {}, meta: {},
};
/** بصيغة firestore.indexes.json (fieldOverrides) */
export const fieldOverrides = () => Object.entries(KEEP).flatMap(([cg, f]) => [
  ...Object.entries(f).map(([fieldPath, ix]) => ({ collectionGroup: cg, fieldPath, indexes: ix.map(x => ({ queryScope: x.queryScope, ...(x.fields[0].order ? { order: x.fields[0].order } : { arrayConfig: x.fields[0].arrayConfig }) })) })),
  { collectionGroup: cg, fieldPath: '*', indexes: [] }]);
