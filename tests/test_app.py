from harness import store, seed

ANIMALS=[['animals','a1',{'tag':'14','color':'أحمر','sex':'أنثى','breed':'بربر','status':'موجود','birth':'2023-01-01','createdAt':1}],
         ['animals','a2',{'tag':'101','color':'أخضر','sex':'ذكر','breed':'حري','status':'موجود','birth':'2025-01-01','createdAt':2}]]

def test_loads_and_renders_tabs(app):
    seed(app,ANIMALS)
    for t in ['exp','inc','box','cr','sum']:
        app.evaluate("(t)=>{S.tab=t;render()}",t)
    for s in ['home','herd','fin','more']:
        app.evaluate("(s)=>setSec(s)",s)
    assert app.evaluate("()=>H.an.length")==2

def test_credit_sale_and_payments(app):
    seed(app,ANIMALS)
    app.evaluate("()=>openSale(['a2'])")
    app.fill('#am','2000');app.fill('#by','أبو فهد');app.click('#cm button[data-c="1"]');app.fill('#pn','500');app.click('#sv');app.wait_for_timeout(400)
    cr=store(app,'credits');assert len(cr)==1 and cr[0]['total']==2000
    assert [i['amount'] for i in store(app,'income')]==[500]
    app.evaluate("(id)=>openCreditPay(id)",cr[0]['id']);app.fill('#am','1000');app.click('#sv');app.wait_for_timeout(300)
    assert app.evaluate("(id)=>crLeft(S.cr.find(c=>c.id===id))",cr[0]['id'])==500
    a=[x for x in store(app,'animals') if x['id']=='a2'][0];assert a['saleId']==cr[0]['id']

def test_credit_purchase_split_by_shares(app):
    app.evaluate("()=>openCredit('pay')");app.fill('#pt','مزرعة');app.fill('#am','3000');app.click('#sv');app.wait_for_timeout(300)
    cid=store(app,'credits')[0]['id']
    app.evaluate("(id)=>openCreditPay(id)",cid);app.fill('#am','1000')
    app.click('#py .chip:has-text("الاثنين")');app.click('#sv');app.wait_for_timeout(300)
    ex=store(app,'expenses');assert sorted(e['amount'] for e in ex)==[500,500] and len({e['grp'] for e in ex})==1

def test_convert_existing_sale_to_credit(app):
    seed(app,[['income','i1',{'date':'2026-12-03','desc':'ذبيحة','amount':1000,'payer':'box','createdAt':1}]])
    app.evaluate("()=>{S.tab='inc';render();openForm('inc',S.inc[0])}")
    app.get_by_text('حوّلها إلى بيع آجل').click();app.fill('#pt','أبو فهد');app.fill('#pd','300');app.click('#sv');app.wait_for_timeout(300)
    assert store(app,'income')[0]['amount']==300 and store(app,'credits')[0]['total']==1000

def test_box_filter(app):
    seed(app,[['income','i1',{'date':'2026-12-03','desc':'بيع','amount':1000,'payer':'box','createdAt':1}],
              ['expenses','e1',{'date':'2026-12-05','desc':'علف','amount':300,'payer':'box','category':'أعلاف','createdAt':3}],
              ['withdrawals','w1',{'date':'2026-12-06','desc':'سحب','amount':200,'payer':'p1','createdAt':4}]])
    app.evaluate("()=>{S.tab='box';render()}")
    for t,n in [('الكل','3 حركات'),('سحوبات','حركة وحدة')]:
        app.locator('#view .chip',has_text=t).first.click()
        assert n in app.inner_text('#view .grp')

def test_whatsapp_paste_parsing(app):
    seed(app,ANIMALS)
    app.evaluate("()=>openSmart()")
    app.fill('#tx','[19/12, 3:20 م] ناصر: دفعت 800 علف');app.click('#go');app.wait_for_timeout(400)
    assert app.input_value('#am')=='800'

def test_back_button_closes_page(app):
    app.evaluate("()=>openSmart()");app.wait_for_timeout(150)
    assert app.evaluate("()=>document.getElementById('ov').classList.contains('on')")
    app.go_back();app.wait_for_timeout(250)
    assert not app.evaluate("()=>document.getElementById('ov').classList.contains('on')")


def test_inline_onclick_works_in_prod_build(app):
    # الكود يستخدم onclick="..." في القوالب، لازم الدوال تكون عامة بدون أي مساعد اختبار
    assert app.evaluate("()=>typeof openSale==='function' && typeof showSheet==='function'")
    app.evaluate("()=>{const b=document.createElement('button');b.id='t1';b.setAttribute('onclick','window.__ok=1');document.body.appendChild(b)}")
    app.click('#t1')
    assert app.evaluate("()=>window.__ok")



def test_herd_list_sorted_by_tag_desc(app):
    seed(app, [['animals', f'a{t}', {'tag': str(t), 'color': 'أحمر', 'sex': 'ذكر', 'breed': 'بربر', 'status': 'موجود', 'birth': '2025-01-01', 'createdAt': i}] for i, t in enumerate([14, 41, 12, 20, 18, 101])])
    app.evaluate("()=>{setSec('herd');HS.page='flock';render()}")
    app.wait_for_timeout(500)
    tags = app.evaluate("()=>[...document.querySelectorAll('.gtag')].map(e=>e.textContent.trim())")
    assert tags[:6] == ['101', '41', '20', '18', '14', '12'], tags
