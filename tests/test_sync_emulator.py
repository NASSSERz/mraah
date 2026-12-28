"""المزامنة الموفّرة على Firestore حقيقي (المحاكي المحلي): الجوال يحفظ البيانات ويطلب الجديد بس.
يحتاج محاكي Firestore شغال على FIRESTORE_EMULATOR (مثلًا 127.0.0.1:8080)، وإلا يتخطى.
تشغيله: java -jar cloud-firestore-emulator.jar --host 127.0.0.1 --port 8080  (أو firebase emulators:start --only firestore)"""
import json, os, time, urllib.request
import pytest
from playwright.sync_api import sync_playwright
from harness import APP

EMU = os.environ.get('FIRESTORE_EMULATOR', '')
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
pytestmark = pytest.mark.skipif(not EMU, reason='محاكي Firestore غير مشغّل (FIRESTORE_EMULATOR)')
BASE = f'http://{EMU}/v1/projects/maraah/databases/(default)/documents'
NOPROXY = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def rest(method, path, body=None):
    r = urllib.request.Request(BASE + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                               headers={'Authorization': 'Bearer owner', 'Content-Type': 'application/json'})
    with NOPROXY.open(r) as f:
        return json.loads(f.read() or b'{}')


def val(v):
    if isinstance(v, bool): return {'booleanValue': v}
    if isinstance(v, (int, float)): return {'integerValue': str(v)} if isinstance(v, int) else {'doubleValue': v}
    if isinstance(v, list): return {'arrayValue': {'values': [val(x) for x in v]}}
    if isinstance(v, dict): return {'mapValue': {'fields': {k: val(x) for k, x in v.items()}}}
    return {'stringValue': str(v)}


def seed(docs):
    """كتابة مثل النسخة القديمة: بدون الحقل u"""
    name = 'projects/maraah/databases/(default)/documents/'
    for i in range(0, len(docs), 400):
        rest('POST', ':commit', {'writes': [{'update': {'name': name + p, 'fields': {k: val(x) for k, x in d.items()}}} for p, d in docs[i:i + 400]]})


def listing(col):
    out, tok = {}, ''
    while True:
        j = rest('GET', f'/farms/f1/{col}?pageSize=300' + (f'&pageToken={tok}' if tok else ''))
        for d in j.get('documents', []): out[d['name'].split('/')[-1]] = d['fields']
        tok = j.get('nextPageToken')
        if not tok: return out


def newer(col, ms):
    """كم سجل يرجّعه طلب "الجديد بس" (هذا اللي ينحسب قراءات)"""
    ts = time.strftime('%Y-%m-%dT%H:%M:%S', time.gmtime(ms / 1000)) + '.%03dZ' % (ms % 1000)
    j = rest('POST', '/farms/f1:runQuery', {'structuredQuery': {'from': [{'collectionId': col}], 'where': {'fieldFilter': {'field': {'fieldPath': 'u'}, 'op': 'GREATER_THAN', 'value': {'timestampValue': ts}}}}})
    return len([x for x in j if 'document' in x])


SDK = {k: open(os.path.join(ROOT, 'node_modules/firebase', f'firebase-{k}-compat.js'), encoding='utf-8').read() for k in ('app', 'firestore')}
# Firestore الحقيقي موجّه للمحاكي، والدخول مقلّد (المستخدم u1)
EMU_JS = ";(()=>{const f=firebase.firestore,h=EMU.split(':');const w=function(...a){const i=f.apply(this,a);if(!i.__e){i.__e=1;i.useEmulator(h[0],+h[1])}return i};" \
         "for(const k of Object.getOwnPropertyNames(f))if(!['length','name','prototype','caller','arguments'].includes(k))Object.defineProperty(w,k,Object.getOwnPropertyDescriptor(f,k));firebase.firestore=w})();"
AUTH_JS = "firebase.auth=()=>({onAuthStateChanged(){},signOut(){},currentUser:{uid:'u1',email:'a@b.c',getIdToken:async()=>'t'}});"


def open_page(ctx, errs):
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PE ' + str(e)))
    pg.route('**/*gstatic.com/**firebase-app-compat.js', lambda r: r.fulfill(body=SDK['app'], content_type='text/javascript'))
    pg.route('**/*gstatic.com/**firebase-firestore-compat.js', lambda r: r.fulfill(body=f"const EMU='{EMU}';" + SDK['firestore'] + EMU_JS, content_type='text/javascript'))
    pg.route('**/*gstatic.com/**firebase-auth-compat.js', lambda r: r.fulfill(body=AUTH_JS, content_type='text/javascript'))
    for pat in ('**/*cdnjs*/**', '**/fonts.googleapis.com/**'):
        pg.route(pat, lambda r: r.fulfill(body='', content_type='text/plain'))
    pg.goto(APP); pg.wait_for_function("()=>typeof openFarm==='function'")
    return pg


def start(pg):
    pg.evaluate("()=>openFarm('f1')")
    pg.wait_for_function("()=>H.loaded.an&&H.loaded.wt&&S.loaded.exp&&S.loaded.cr&&H.an.length>0", timeout=30000)
    pg.wait_for_timeout(1500)


def ids(pg, js):
    return sorted(pg.evaluate(f"()=>{js}.map(x=>x.id)"))


def test_delta_sync_real_firestore():
    NOPROXY.open(  # يمسح المحاكي
        urllib.request.Request(f'http://{EMU}/emulator/v1/projects/maraah/databases/(default)/documents', method='DELETE'))
    seed([('farms/f1', {'name': 'تجربة', 'ownerUid': 'u1', 'memberUids': ['u1'], 'plan': 'free', 'members': {'p1': {'name': 'ناصر', 'uid': 'u1', 'share': 100, 'order': 1}}})]
         + [(f'farms/f1/animals/a{i:03}', {'tag': str(i), 'sex': 'أنثى', 'status': 'موجود', 'species': 'غنم', 'createdAt': i}) for i in range(300)]
         + [(f'farms/f1/expenses/e{i:03}', {'date': '2026-12-01', 'desc': 'علف', 'amount': 10 + i, 'payer': 'p1', 'category': 'أعلاف', 'createdAt': i}) for i in range(200)]
         + [('farms/f1/groups/g1', {'name': 'حظيرة 1', 'count': 0, 'createdAt': 1})])
    errs = []
    with sync_playwright() as p:
        br = p.chromium.launch()
        A = br.new_context(viewport={'width': 393, 'height': 852}, service_workers='block')
        a = open_page(A, errs); start(a)
        # أول فتح: قراءة كاملة، وتسجيل نقطة البداية
        assert a.evaluate("()=>[H.an.length,S.exp.length,syncMode().length]") == [300, 200, 0]
        a.wait_for_function("()=>Object.keys(localStorage).filter(k=>k.startsWith('sy:f1:')).length>=11", timeout=15000)
        # تعديلات من هالجهاز: إضافة مصروف، حذف رأس، تعديل رأس
        a.evaluate("()=>commit([['expenses','x1',{date:'2026-12-28',desc:'دواء',amount:55,payer:'p1',category:'أدوية',createdAt:Date.now()}],['animals','a001',null],['animals','a002',{name:'زينة'},true]])")
        a.wait_for_timeout(1500)
        assert 'x1' in ids(a, 'S.exp') and 'a001' not in ids(a, 'H.an')

        # جهاز ثاني (نسخة جوال فاضية): يقرأ كامل، ويعدّل
        br2 = p.chromium.launch(); B = br2.new_context(service_workers='block'); b = open_page(B, errs); start(b)
        assert b.evaluate("()=>[H.an.length,S.exp.length]") == [299, 201]
        b.evaluate("()=>commit([['expenses','y1',{date:'2026-12-28',desc:'نقل',amount:70,payer:'p1',category:'أخرى',createdAt:Date.now()}],['expenses','e005',null],['animals','a007',{name:'غزال'},true]])")
        b.wait_for_timeout(2000)
        br2.close()

        # الجهاز الأول يرجع يفتح التطبيق: من نسخته + الجديد بس
        a.reload(); a.wait_for_function("()=>typeof openFarm==='function'"); start(a)
        assert a.evaluate("()=>syncMode().length") == 11, a.evaluate("()=>syncMode()")
        srv_an, srv_ex = listing('animals'), listing('expenses')
        assert ids(a, 'H.an') == sorted(srv_an) and ids(a, 'S.exp') == sorted(srv_ex)
        assert 'y1' in srv_ex and 'e005' not in srv_ex and 'a001' not in srv_an
        assert a.evaluate("()=>aById('a007').name") == 'غزال' and a.evaluate("()=>aById('a002').name") == 'زينة'
        st = a.evaluate("()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('sy:f1:')).map(k=>[k.slice(6),JSON.parse(localStorage[k])]))")
        # اللي ينطلب من الخادم عند الفتح: السجلات المعدّلة بس، مو 500 سجل
        asked = {c: newer(c, st[c]['t']) for c in ('animals', 'expenses', 'groups')}
        assert asked['animals'] <= 3 and asked['expenses'] <= 3 and asked['groups'] == 0, asked

        # بدون اتصال: الكتابة تبان فورًا، وتوصل الخادم لما يرجع الاتصال
        a.evaluate("()=>fs.disableNetwork()")
        a.evaluate("()=>commit([['expenses','z1',{date:'2026-12-28',desc:'ماء',amount:5,payer:'p1',category:'أخرى',createdAt:Date.now()}],['expenses','e010',null]])")
        a.wait_for_timeout(800)
        assert 'z1' in ids(a, 'S.exp') and 'e010' not in ids(a, 'S.exp')
        a.evaluate("()=>fs.enableNetwork()"); a.wait_for_timeout(2500)
        srv_ex = listing('expenses'); assert 'z1' in srv_ex and 'e010' not in srv_ex
        assert 'expenses~e010' in listing('_gone')

        # صورة الرأس في سجل مستقل وتنزل لما تنفتح صفحته
        a.evaluate("""async()=>{const c=document.createElement('canvas');c.width=40;c.height=40;c.getContext('2d').fillRect(0,0,40,40);
          await commit([['photos','a003',{d:c.toDataURL('image/jpeg'),v:7}],['animals','a003',{photo:'',pic:7},true]])}""")
        a.wait_for_timeout(1200)
        a3 = listing('animals')['a003']; assert a3['photo'] == {'stringValue': ''} and a3['pic'] == {'integerValue': '7'}
        a.evaluate("()=>openAnimalPage('a003')"); a.wait_for_function("()=>document.querySelector('#sheet .snp img')", timeout=10000)

        # عضو ثاني ما حدّث للنسخة الجديدة: نرجع للقراءة الكاملة
        rest('PATCH', '/farms/f1?updateMask.fieldPaths=memberUids', {'fields': {'memberUids': val(['u1', 'u2'])}})
        a.reload(); a.wait_for_function("()=>typeof openFarm==='function'"); start(a)
        assert a.evaluate("()=>syncMode().length") == 0
        assert ids(a, 'S.exp') == sorted(listing('expenses'))
        br.close()
    assert errs == [], errs
