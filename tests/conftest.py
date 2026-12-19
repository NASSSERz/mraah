import functools, http.server, os, subprocess, threading
import pytest
from playwright.sync_api import sync_playwright
from harness import page

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

@pytest.fixture(scope='session', autouse=True)
def server():
    """يبني التطبيق (vite) ويشغّل خادم محلي على dist"""
    subprocess.run(['npx', 'vite', 'build'], cwd=ROOT, check=True, capture_output=True)
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=os.path.join(ROOT, 'dist'))
    handler.log_message = lambda *a, **k: None
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 4173), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    yield
    srv.shutdown()

@pytest.fixture()
def app():
    errs = []
    with sync_playwright() as p:
        pg = page(p, errs)
        pg.errs = errs
        yield pg
        assert errs == [], errs   # أي خطأ جافاسكربت أثناء الاختبار يفشله
