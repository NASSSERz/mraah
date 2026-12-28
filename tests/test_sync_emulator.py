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
AUTH_JS = "firebase.auth=()=>({onAuthStateChanged(){},signOut(){},currentUser:{uid:'u1',email:'a@b.c',getIdToken:async()=>'owner'}});window.FS_REST='http://'+EMU+'/v1/';"


def open_page(ctx, errs):
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PE ' + str(e)))
    pg.route('**/*gstatic.com/**firebase-app-compat.js', lambda r: r.fulfill(body=SDK['app'], content_type='text/javascript'))
    pg.route('**/*gstatic.com/**firebase-firestore-compat.js', lambda r: r.fulfill(body=f"window.EMU='{EMU}';" + SDK['firestore'] + EMU_JS, content_type='text/javascript'))
    pg.route('**/*gstatic.com/**firebase-auth-compat.js', lambda r: r.fulfill(body=f"window.EMU='{EMU}';" + AUTH_JS, content_type='text/javascript'))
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

        a.close()   # التطبيق مقفل في الجهاز الأول، ونسخته محفوظة
        # جهاز ثاني (نسخة جوال فاضية): يقرأ كامل، ويعدّل
        br2 = p.chromium.launch(); B = br2.new_context(service_workers='block'); b = open_page(B, errs); start(b)
        assert b.evaluate("()=>[H.an.length,S.exp.length]") == [299, 201]
        b.evaluate("()=>commit([['expenses','y1',{date:'2026-12-28',desc:'نقل',amount:70,payer:'p1',category:'أخرى',createdAt:Date.now()}],['expenses','e005',null],['animals','a007',{name:'غزال'},true]])")
        b.wait_for_timeout(2000)
        br2.close()

        # الجهاز الأول يرجع يفتح التطبيق: من نسخته + الجديد بس
        a = open_page(A, errs); start(a)
        assert a.evaluate("()=>syncMode().length") == 11, a.evaluate("()=>syncMode()")
        srv_an, srv_ex = listing('animals'), listing('expenses')
        assert ids(a, 'H.an') == sorted(srv_an) and ids(a, 'S.exp') == sorted(srv_ex)
        assert 'y1' in srv_ex and 'e005' not in srv_ex and 'a001' not in srv_an
        assert a.evaluate("()=>aById('a007').name") == 'غزال' and a.evaluate("()=>aById('a002').name") == 'زينة'
        st = a.evaluate("()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('sy:f1:')).map(k=>[k.slice(6),JSON.parse(localStorage[k])]))")
        # اللي ينطلب من الخادم عند الفتح: السجلات المعدّلة بس، مو 500 سجل
        asked = {c: newer(c, st[c]['t']) for c in ('animals', 'expenses', 'groups')}
        assert asked['animals'] <= 3 and asked['expenses'] <= 3 and asked['groups'] == 0, asked

        # ما نسأل الخادم إلا عن الأقسام اللي تغيّرت (حسب _sync/_last)
        on = a.evaluate("()=>syncOn()"); assert 'expenses' in on and 'animals' in on and 'groups' not in on and len(on) <= 4, on
        a.reload(); a.wait_for_function("()=>typeof openFarm==='function'"); start(a)
        assert a.evaluate("()=>[syncMode().length,syncOn().length]") == [11, 0], a.evaluate("()=>syncOn()")
        rest('POST', ':commit', {'writes': [
            {'update': {'name': 'projects/maraah/databases/(default)/documents/farms/f1/weights/w1', 'fields': {'animalId': val('a010'), 'kg': val(30), 'date': val('2026-12-28')}},
             'updateTransforms': [{'fieldPath': 'u', 'setToServerValue': 'REQUEST_TIME'}]},
            {'update': {'name': 'projects/maraah/databases/(default)/documents/farms/f1/_sync/_last', 'fields': {}}, 'updateMask': {'fieldPaths': []},
             'updateTransforms': [{'fieldPath': 'weights', 'setToServerValue': 'REQUEST_TIME'}]}]})
        a.wait_for_function("()=>H.wt.some(w=>w.id==='w1')", timeout=10000)   # تغيّر والتطبيق مفتوح: يوصل
        assert a.evaluate("()=>syncOn()") == ['weights']
        a.reload(); a.wait_for_function("()=>typeof openFarm==='function'"); start(a)
        assert a.evaluate("()=>syncOn().length") == 0 and 'w1' in ids(a, 'H.wt')
        # فحص العدد اليومي: سجل وصل بدون وقت (كأنه من إصدار قديم) يتصلّح بقراءة القسم كامل
        seed([('farms/f1/groups/g9', {'name': 'حظيرة 9', 'count': 0, 'createdAt': 2})])
        a.evaluate("()=>syncCheck()"); a.wait_for_function("()=>H.gr.some(g=>g.id==='g9')", timeout=15000)
        assert 'groups' not in a.evaluate("()=>syncMode()") and a.evaluate("()=>syncMode().length") == 10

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


def test_notify_cache_real_firestore():
    """المرسل اليومي يحفظ نسخة مختصرة عند المراح ويقرأ الجديد بس، والنتيجة نفس قراءة كل شي"""
    import subprocess
    NOPROXY.open(urllib.request.Request(f'http://{EMU}/emulator/v1/projects/maraah/databases/(default)/documents', method='DELETE'))
    D = lambda n: time.strftime('%Y-%m-%d', time.gmtime(time.time() + 86400 * n))
    name = 'projects/maraah/databases/(default)/documents/farms/f1/'
    def w(docs, dels=()):   # كتابة مثل التطبيق الجديد: وقت الخادم u، والحذف يترك أثر
        ws = [{'update': {'name': name + p, 'fields': {k: val(x) for k, x in d.items()}}, 'updateTransforms': [{'fieldPath': 'u', 'setToServerValue': 'REQUEST_TIME'}]} for p, d in docs]
        for c, i in dels:
            ws += [{'delete': name + f'{c}/{i}'}, {'update': {'name': name + f'_gone/{c}~{i}', 'fields': {'c': val(c), 'i': val(i)}}, 'updateTransforms': [{'fieldPath': 'u', 'setToServerValue': 'REQUEST_TIME'}]}]
        rest('POST', ':commit', {'writes': ws})
    seed([('farms/f1', {'name': 'م', 'memberUids': ['u1', 'u2'], 'species': ['غنم']}), ('farms/f1/_sync/u1', {'p': 2}), ('farms/f1/_sync/u2', {'p': 1}),
          ('farms/f1/push/d1', {'endpoint': 'https://web.push.apple.com/ok', 'keys': {'p256dh': 'x', 'auth': 'y'}, 'uid': 'u1', 'hi': True})])
    w([(f'animals/a{i}', {'tag': str(i), 'status': 'موجود' if i < 40 else 'مباع', 'species': 'غنم', 'birth': D(-60 if i == 3 else -400), 'photo': 'x' * 2000}) for i in range(50)]
      + [(f'breeding/b{i}', {'femaleId': f'a{i}', 'status': 'حامل', 'expected': D(i - 2)}) for i in range(8)] + [('breeding/b45', {'femaleId': 'a45', 'status': 'حامل', 'expected': D(0)})]
      + [(f'health/h{i}', {'kind': 'علاج', 'name': f'دواء {i}', 'date': D(-5), 'next': D(i - 1), 'target': {'t': 'all'}}) for i in range(5)])
    code = """import{run}from'./tools/notify/run.mjs';import{firestore}from'./tools/notify/cloud.mjs';
const real=firestore({project_id:'maraah'},{base:'http://'+D.emu+'/v1/',token:'owner'}),got=[],api={...real};let n=0;
api.scan=async(...a)=>{const r=await real.scan(...a);n+=r.docs.length;return r};
const full={...real};delete full.scan;delete full.query;
const go=async(x,t)=>{const s=[];await run({api:x,send:async(p,m)=>{s.push(m.body);return 201},key:'K',today:t,log:()=>{}});return s};
const reset=t=>real.patch('farms/f1/push/_state',{key:'K',last:new Date(Date.parse(t)-864e5).toISOString().slice(0,10)});
for(const t of D.days){await reset(t);const a=await go(api,t);await reset(t);const b=await go(full,t);const c=await real.list('farms/f1/_ncache');got.push({a,b,n,c:c.length});n=0;
 if(t===D.days[0]&&D.change)await fetch('http://'+D.emu+'/v1/projects/maraah/databases/(default)/documents:commit',{method:'POST',headers:{authorization:'Bearer owner','content-type':'application/json'},body:JSON.stringify(D.change)})}
console.log(JSON.stringify(got))"""
    def node(days, change=None):
        r = subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', "const D=JSON.parse(process.env.DATA);" + code], cwd=ROOT,
                           env={**os.environ, 'HALALI_SYNC_MARGIN': '1', 'DATA': json.dumps({'emu': EMU, 'days': days, 'change': change})}, capture_output=True, text=True)
        assert r.returncode == 0, r.stderr
        return json.loads(r.stdout.strip().split('\n')[-1])
    # اليوم الأول يبني النسخة، والثاني يقرأ الجديد بس (ولا شي تغيّر)
    r = node([D(0), D(1)])
    assert all(x['a'] == x['b'] and x['a'] for x in r) and r[0]['c'] == 1, r
    assert r[0]['n'] >= 60 and r[1]['n'] == 0, [x['n'] for x in r]
    assert 'xxxx' not in json.dumps(rest('GET', '/farms/f1/_ncache/c0'))   # الصور ما تنحفظ
    # تغيير بين اليومين: حامل جديدة، رأس انباع، علاج انحذف
    w([('breeding/b9', {'femaleId': 'a9', 'status': 'حامل', 'expected': D(2)}), ('animals/a1', {'tag': '1', 'status': 'مباع', 'species': 'غنم', 'birth': D(-400)})], [('health', 'h1')])
    r = node([D(2)])
    assert r[0]['a'] == r[0]['b'] and 0 < r[0]['n'] <= 4, r
    # عضو على إصدار قديم: النسخة تنمسح والقراءة مثل قبل
    seed([('farms/f1/_sync/u2', {'p': 0})])
    r = node([D(3)])
    assert r[0]['a'] == r[0]['b'] and r[0]['c'] == 0 and r[0]['n'] == 0, r
