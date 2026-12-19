import pytest
from playwright.sync_api import sync_playwright
from harness import page

@pytest.fixture()
def app():
    errs=[]
    with sync_playwright() as p:
        pg=page(p,errs)
        pg.errs=errs
        yield pg
        assert errs==[], errs   # أي خطأ جافاسكربت أثناء الاختبار يفشله
