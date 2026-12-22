"""تشغيل التطبيق مع Firebase SDK الحقيقي (بدون الشبكة): يمسك أخطاء ترتيب التهيئة اللي الـ mock يخفيها."""
import pathlib
from playwright.sync_api import sync_playwright

FB = pathlib.Path(__file__).resolve().parent.parent / 'node_modules' / 'firebase'


def test_boots_with_real_firebase_sdk():
    app_url = 'http://127.0.0.1:4173/index.html'
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 390, 'height': 800})
        pg.on('pageerror', lambda e: errs.append(str(e)))

        def route(r):
            u = r.request.url
            for n in ('app', 'auth', 'firestore'):
                if f'firebase-{n}-compat.js' in u:
                    return r.fulfill(path=str(FB / f'firebase-{n}-compat.js'), content_type='application/javascript')
            if any(h in u for h in ('gstatic', 'googleapis', 'cdnjs')):
                return r.abort()
            r.continue_()
        pg.route('**/*', route)
        pg.goto(app_url)
        pg.wait_for_timeout(3000)
        # بدون حساب لازم تظهر شاشة الدخول وتختفي شاشة التحميل
        assert pg.evaluate("()=>document.querySelector('#login').classList.contains('on')")
        assert pg.evaluate("()=>getComputedStyle(document.querySelector('#boot')).display")=='none'
        b.close()
    assert errs == []


def test_opens_offline_after_first_visit():
    """المراح غالباً بدون شبكة: بعد أول زيارة لازم التطبيق يفتح بدون نت (مع Firebase الحقيقي)"""
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 390, 'height': 800})
        net = {'on': True}

        def route(r):
            u = r.request.url
            if not net['on']:
                return r.abort()
            for n in ('app', 'auth', 'firestore'):
                if f'firebase-{n}-compat.js' in u:
                    return r.fulfill(path=str(FB / f'firebase-{n}-compat.js'), content_type='application/javascript', headers={'access-control-allow-origin': '*'})
            if any(h in u for h in ('gstatic', 'googleapis', 'cdnjs')):
                return r.abort()
            r.continue_()
        ctx.route('**/*', route)
        pg = ctx.new_page()
        pg.goto('http://127.0.0.1:4173/index.html')
        pg.evaluate("()=>navigator.serviceWorker.ready.then(()=>1)")
        pg.wait_for_timeout(1000)
        pg.reload(); pg.wait_for_timeout(1500)
        net['on'] = False
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.reload(); pg.wait_for_timeout(5000)
        assert pg.evaluate("()=>typeof firebase==='object'&&typeof openSale==='function'"), errs
        assert pg.evaluate("()=>document.querySelector('#login').classList.contains('on')")
        b.close()
    assert errs == []
