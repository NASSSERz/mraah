"""إشعارات الجوال: حساب المواعيد، والمرسل، وصفحة الإعدادات، وعامل الخدمة. بدون شبكة وبدون مفاتيح حقيقية"""
import json, os, subprocess
from datetime import date, timedelta
from harness import seed, store

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
D = lambda n: (date.today() + timedelta(days=n)).isoformat()


def node(code, **data):
    r = subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', "const D=JSON.parse(process.env.DATA);" + code], cwd=ROOT,
                       env={**os.environ, 'DATA': json.dumps(data)}, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    return json.loads(r.stdout.strip().split('\n')[-1])


def flock():
    A = lambda i, **k: ['animals', i, {'tag': i[1:], 'sex': 'أنثى', 'breed': 'نعيمي', 'status': 'موجود', **k}]
    return [A('a1'), A('a2'), A('a3', status='مباع'), A('a4', birth=D(-60)), A('a5', birth=D(-58)), A('a6', birth=D(-85)), A('a7', birth=D(-120)), A('a8', birth=D(-60), weanedAt=D(-1)),
            A('a9', species='إبل', birth=D(-299)),
            *[['breeding', f'b{i}', {'femaleId': f, 'status': s, 'date': D(e - 150), 'expected': D(e)}] for i, (f, s, e) in enumerate([('a1', 'حامل', 3), ('a2', 'حامل', -2), ('a3', 'حامل', 0), ('a2', 'ولدت', 0), ('a1', 'حامل', 40)])],
            *[['health', f'h{i}', {'date': D(-90), 'kind': 'تطعيم', 'name': n, 'target': {'t': 'all'}, 'next': D(d), **x}] for i, (n, d, x) in enumerate([('الجدري', 0, {}), ('جرب', 9, {}), ('فيتامين', -4, {}), ('الطاعون', 0, {'nextDone': True}), ('حديد', 30, {})])]]


def split(ops):
    g = lambda c: [{'id': i, **d} for k, i, d in ops if k == c]
    return {'an': g('animals'), 'he': g('health'), 'br': g('breeding')}


def test_sender_matches_app_bell(app):
    """المرسل يحسب نفس تنبيهات الجرس بالضبط، في كل شهور السنة"""
    ops = flock(); seed(app, ops)
    for month in (None, '03-05', '05-28', '09-15', '10-20', '12-31'):
        t = f'{date.today().year}-{month}' if month else date.today().isoformat()
        if month:
            app.clock.set_fixed_time(t + 'T09:00:00')
        a = app.evaluate("()=>herdAlerts().filter(a=>'bhwv'.includes(a.k)).map(a=>a.k+(a.b||a.h||a.a||{id:a.v&&a.v.k}).id+':'+a.d).sort()")
        s = node("import{items}from'./tools/notify/due.mjs';console.log(JSON.stringify(items(D.f,D.t).map(x=>x.k+x.id+':'+x.d).sort()))", f=split(ops), t=t)
        assert a == s, (t, set(a) ^ set(s))


def test_due_once_and_catches_up():
    """كل موعد يوصل مرة: نفس اليوم ما يتكرر، ولو طاح المرسل يومين ما يضيع شي"""
    f = split([o for o in flock()])
    code = "import{due}from'./tools/notify/due.mjs';console.log(JSON.stringify(due(D.f,D.t,D.l).filter(x=>x.k!='v').map(x=>x.k+x.id).sort()))"
    t = D(0)
    assert node(code, f=f, t=t, l=D(-1)) == ['bb0', 'hh0', 'wa4']
    assert node(code, f=f, t=t, l=t) == []
    late = node(code, f=f, t=t, l=D(-4)); assert 'hh2' in late and 'bb1' in late and len(late) == len(set(late)), late
    seen = []
    for i in range(-10, 11):
        seen += node(code, f=f, t=D(i), l=D(i - 1))
    assert seen.count('bb0') == 3 and seen.count('hh0') == 3 and seen.count('wa4') == 1, seen


RUN = """import{run}from'./tools/notify/run.mjs';const db=D.db,sent=[],logs=[];
const api={list:async c=>Object.entries(db[c]||{}).map(([id,d])=>({...d,id})),del:async p=>{const i=p.lastIndexOf('/');delete db[p.slice(0,i)][p.slice(i+1)]},patch:async(p,o)=>{const i=p.lastIndexOf('/'),c=p.slice(0,i),k=p.slice(i+1);db[c]=db[c]||{};db[c][k]={...db[c][k],...o}}};
const send=async(s,m)=>{sent.push([s.endpoint.split('/').pop(),m]);return s.endpoint.endsWith('dead')?410:201};
const n=await run({api,send,key:'K',today:D.t,log:x=>logs.push(x)});await run({api,send,key:'K',today:D.t,log:()=>{}});console.log(JSON.stringify({n,sent,logs,push:db['farms/f1/push'],push2:db['farms/f2/push']}))"""


def test_runner_sends_only_to_members():
    """يرسل لأعضاء المراح بس، ويحذف الأجهزة الميتة واللي غادر، وما يرسل لعنوان غريب، وما يطبع بيانات"""
    db = {'farms': {'f1': {'name': 'مراح سري', 'memberUids': ['u1', 'u2']}, 'f2': {'memberUids': ['u9']}}}
    for c, i, d in flock():
        db.setdefault('farms/f1/' + c, {})[i] = d
    S = lambda n, uid='u1', host='web.push.apple.com', **k: {'endpoint': f'https://{host}/{n}', 'keys': {'p256dh': 'x', 'auth': 'y'}, 'uid': uid, 'kinds': ['b', 'h', 'w'], 'hi': True, **k}
    db['farms/f1/push'] = {'d1': S('ok'), 'd2': S('births', 'u2', kinds=['b']), 'd3': S('dead'), 'd4': S('left', 'u3'), 'd5': S('evil', host='evil.com'), 'd6': S('evil2', host='push.apple.com.evil.com'), 'd7': S('none', kinds=[], hi=False)}
    r = node(RUN, db=db, t=D(0))
    m = dict(r['sent']); assert set(m) == {'ok', 'births', 'dead', 'none'} and len(r['sent']) == 4, r['sent']
    assert m['births']['body'] == 'ولادة رقم 1: بعد 3 أيام' and m['births']['n'] == 1
    assert 'الجدري: اليوم' in m['ok']['body'] and 'فطام رقم 4: اليوم' in m['ok']['body']
    assert 'تم تفعيل' in m['none']['body'] and r['push']['d7']['hi'] is True
    assert set(r['push']) == {'d1', 'd2', 'd7', '_state'} and r['push']['_state'] == {'key': 'K', 'last': D(0)} and r['push2']['_state']['key'] == 'K'
    assert not any('سري' in x or 'رقم' in x for x in r['logs'])


def test_keys_and_encryption():
    """المفتاح ثابت لنفس الحساب، ومكتبة الإرسال تقبله وتشفّر فيه"""
    r = node("""import c from'node:crypto';import w from'web-push';import{pushKeys,decF}from'./tools/notify/cloud.mjs';
    const pem=c.generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}}).privateKey,k=pushKeys(pem),e=c.createECDH('prime256v1');e.generateKeys();
    const q=w.generateRequestDetails({endpoint:'https://web.push.apple.com/x',keys:{p256dh:e.getPublicKey('base64url'),auth:c.randomBytes(16).toString('base64url')}},'{}',{vapidDetails:{subject:'https://nassserz.github.io/mraah/',...k}});
    console.log(JSON.stringify([k.publicKey===pushKeys(pem).publicKey,k.publicKey.length,q.headers.Authorization.startsWith('vapid '),decF({a:{integerValue:'3'},b:{arrayValue:{}},c:{mapValue:{fields:{t:{stringValue:'all'}}}},d:{booleanValue:false},e:{nullValue:null}})]))""")
    assert r == [True, 87, True, {'a': 3, 'b': [], 'c': {'t': 'all'}, 'd': False, 'e': None}]


STUB = """()=>{window.__perm='default';window.Notification=class{static get permission(){return window.__perm}static async requestPermission(){return window.__perm=window.__ans||'granted'}};window.PushManager=window.PushManager||class{};
 let s=null;const key=new Uint8Array(65).fill(4);window.__un=0;const rg={pushManager:{getSubscription:async()=>s,subscribe:async o=>s={options:{applicationServerKey:o.applicationServerKey.buffer},toJSON:()=>({endpoint:'https://web.push.apple.com/abc',keys:{p256dh:'p',auth:'a'}}),unsubscribe:async()=>{s=null;window.__un++}}},showNotification:async(t,o)=>{window.__shown=o.body}};
 Object.defineProperty(navigator.serviceWorker,'ready',{get:()=>Promise.resolve(rg)});return btoa(String.fromCharCode(...key)).replace(/=+$/,'')}"""


def test_settings_page(app):
    """قبل التفعيل يوضح، وبعده: تشغيل، اختيار الأنواع، تجربة، والخروج يحذف الجهاز"""
    key = app.evaluate(STUB); seed(app, flock())
    app.evaluate("()=>openPush()"); app.wait_for_timeout(500)
    assert 'غير مفعّلة' in app.inner_text('#sheet') and app.locator('#sheet .lsr').count() == 0
    seed(app, [['push', '_state', {'key': key, 'last': D(-1)}]])
    app.evaluate("()=>{closeSheet();openPush()}"); app.wait_for_timeout(500)
    assert 'أمس' in app.inner_text('#sheet') and app.locator('#sheet .lsr').count() == 1
    app.evaluate("()=>{window.__ans='denied'}"); app.locator('#sheet .lsr').click(); app.wait_for_timeout(200)
    assert app.locator('#sheet .lsr').get_attribute('aria-pressed') == 'false' and len(store(app, 'push')) == 1
    app.evaluate("()=>{window.__ans='granted'}"); app.locator('#sheet .lsr').click(); app.wait_for_timeout(300)
    d = [x for x in store(app, 'push') if x['id'] != '_state']
    assert len(d) == 1 and d[0]['uid'] == 'u1' and d[0]['kinds'] == ['b', 'h', 'v', 'w'] and d[0]['endpoint'].endswith('abc')
    app.locator('#sheet .lsr', has_text='الفطام').click(); app.wait_for_timeout(200)
    assert [x for x in store(app, 'push') if x['id'] != '_state'][0]['kinds'] == ['b', 'h', 'v']
    app.locator('#sheet .bigbtn').click(); app.wait_for_timeout(200); assert 'تعمل' in app.evaluate("()=>window.__shown")
    app.evaluate("()=>pushBye()"); app.wait_for_timeout(200)
    assert [x['id'] for x in store(app, 'push')] == ['_state'] and app.evaluate("()=>window.__un") == 1
    seed(app, [['push', '_state', {'key': key, 'last': D(-6)}]])
    app.evaluate("()=>{closeSheet();openPush()}"); app.wait_for_timeout(500); assert 'خدمة الإرسال متوقفة' in app.inner_text('#sheet .late')


def test_worker_shows_and_opens(app):
    """عامل الخدمة: الإشعار يطلع بالنص الصحيح حتى لو وصل فاضي، ورابطه يفتح الجرس"""
    app.evaluate("()=>navigator.serviceWorker.ready.then(()=>1)"); app.wait_for_timeout(300)
    # المتصفح بدون شاشة يمنع عرض الإشعارات، فنشغّل حدث push داخل العامل ونلقط وش كان بيعرض
    got = app.context.service_workers[0].evaluate("""async L=>{const o=[];self.registration.showNotification=async(t,x)=>{o.push([t,x.body])};
      for(const d of L)self.dispatchEvent(new PushEvent('push',d?{data:d}:{}));return o}""", [json.dumps({'title': 'مواعيد حلالك', 'body': 'ولادة رقم 1: اليوم'}), ''])
    assert got == [['مواعيد حلالك', 'ولادة رقم 1: اليوم'], ['حلالي', 'افتح التطبيق لعرض التنبيهات']]
    seed(app, flock()); app.evaluate("()=>navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{t:'bell'}}))"); app.wait_for_timeout(800)
    assert app.inner_text('#sheet .shh h3') == 'التنبيهات'


def test_runner_slim_reads_same_as_full():
    """المرسل يقرأ الموجود من الحلال والحوامل بحقول محددة بس (بدون الصور)، والنتيجة نفس قراءة كل شي"""
    db = {'farms': {'f1': {'name': 'م', 'memberUids': ['u1']}}}
    for c, i, d in flock():
        db.setdefault('farms/f1/' + c, {})[i] = {**d, 'photo': 'data:image/jpeg;base64,' + 'x' * 50}
    db['farms/f1/push'] = {'d1': {'endpoint': 'https://web.push.apple.com/ok', 'keys': {'p256dh': 'x', 'auth': 'y'}, 'uid': 'u1', 'hi': True}}
    code = """import{run}from'./tools/notify/run.mjs';const reads=[];
const mk=slim=>{const db=JSON.parse(JSON.stringify(D.db)),sent=[];
 const api={list:async c=>{const r=Object.entries(db[c]||{}).map(([id,d])=>({...d,id}));reads.push([slim,c,r.length,JSON.stringify(r).length]);return r},del:async()=>{},patch:async()=>{}};
 if(slim){const pick=(d,f)=>f?Object.fromEntries(Object.entries(d).filter(([k])=>f.includes(k))):d;
  api.query=async(p,c,{eq,fields}={})=>{const r=Object.entries(db[p+'/'+c]||{}).filter(([,d])=>!eq||d[eq[0]]===eq[1]).map(([id,d])=>({...pick(d,fields),id}));reads.push([slim,c,r.length,JSON.stringify(r).length]);return r};
  api.get=async(ps,f)=>ps.map(p=>{const i=p.lastIndexOf('/'),d=(db[p.slice(0,i)]||{})[p.slice(i+1)];return d&&{...pick(d,f),id:p.slice(i+1)}}).filter(Boolean)}
 return {api,send:async(s,m)=>{sent.push(m.body);return 201},sent}};
const a=mk(0),b=mk(1);await run({api:a.api,send:a.send,key:'K',today:D.t,log:()=>{}});await run({api:b.api,send:b.send,key:'K',today:D.t,log:()=>{}});
console.log(JSON.stringify({a:a.sent,b:b.sent,reads}))"""
    r = node(code, db=db, t=D(0))
    assert r['a'] == r['b'] and r['a'], r
    full = {c: (n, s) for slim, c, n, s in r['reads'] if not slim and c != 'farms/f1/push' and c != 'farms'}
    slim = {c: (n, s) for slim, c, n, s in r['reads'] if slim and c in ('animals', 'breeding', 'health')}
    assert slim['animals'][0] < full['farms/f1/animals'][0] and slim['breeding'][0] < full['farms/f1/breeding'][0]
    assert 'photo' not in json.dumps(slim) and all(slim[c][1] < full['farms/f1/' + c][1] for c in slim)
