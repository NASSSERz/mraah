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



def test_herd_list_sorted_by_tag_asc(app):
    seed(app, [['animals', f'a{t}', {'tag': str(t), 'color': 'أحمر', 'sex': 'ذكر', 'breed': 'بربر', 'status': 'موجود', 'birth': '2025-01-01', 'createdAt': i}] for i, t in enumerate([14, 41, 12, 20, 18, 101])])
    app.evaluate("()=>{setSec('herd');HS.page='flock';render()}")
    app.wait_for_timeout(500)
    tags = app.evaluate("()=>[...document.querySelectorAll('.gtag')].map(e=>e.textContent.trim())")
    assert tags[:6] == ['12', '14', '18', '20', '41', '101'], tags


def _pick(app, name):
    app.locator('#sheet .npk .chip', has_text=name).first.click()


def _open_health(app):
    app.evaluate("()=>openHealth()"); app.wait_for_timeout(300)
    app.evaluate("()=>{document.querySelector('#sheet [data-t=all]').click()}")


def test_keyboard_stays_open_when_page_scrolls_itself(app):
    """طلوع الكيبورد يصغّر الشاشة ويحرّك الصفحة: الخانة لازم تظل مفعّلة وظاهرة"""
    _open_health(app)
    app.click('#sheet #co')
    app.set_viewport_size({'width': 393, 'height': 430})   # الكيبورد طلع
    app.wait_for_timeout(300)
    app.evaluate("()=>{document.querySelector('#sheet').scrollTop+=25}")   # تحريك من المتصفح مو من الإصبع
    app.wait_for_timeout(200)
    assert app.evaluate("()=>document.activeElement.id") == 'co'
    r = app.evaluate("()=>{const r=document.querySelector('#sheet #co').getBoundingClientRect();return [r.top,r.bottom,visualViewport.height]}")
    assert r[0] >= 0 and r[1] <= r[2], r
    app.keyboard.type('150')
    assert app.input_value('#sheet #co') == '150'


def test_finger_scroll_still_closes_keyboard(app):
    _open_health(app)
    app.click('#sheet #co')
    app.set_viewport_size({'width': 393, 'height': 430}); app.wait_for_timeout(300)
    app.evaluate("""()=>{const s=document.querySelector('#sheet');const t=(n,y)=>{const o=new Touch({identifier:1,target:s,clientX:100,clientY:y});
      s.dispatchEvent(new TouchEvent(n,{bubbles:true,cancelable:true,touches:n==='touchend'?[]:[o],changedTouches:[o]}))};
      t('touchstart',300);t('touchmove',240);s.scrollTop-=60}""")
    app.wait_for_timeout(200)
    assert app.evaluate("()=>document.activeElement.id") != 'co'


def test_phone_number_is_not_saved_as_cost(app):
    """التعبئة التلقائية ممكن تحط رقم الجوال في التكلفة"""
    _open_health(app)
    _pick(app, 'الجدري'); app.fill('#sheet #co', '0500000000')
    app.evaluate("()=>{document.querySelector('#sheet #py button').click();document.querySelector('#sheet #sv').click()}")
    app.wait_for_timeout(300)
    assert 'جوال' in app.inner_text('#sheet #er')
    assert store(app, 'health') == [] and store(app, 'expenses') == []


def test_flock_page_with_untagged_count(app):
    """حظيرة فيها عدد رؤوس بدون أرقام كانت تطيّح صفحة الحلال كلها"""
    seed(app, ANIMALS + [['groups', 'g1', {'name': 'حظيرة الفحول', 'count': 4, 'createdAt': 1}]])
    app.evaluate("()=>setSec('flock')"); app.wait_for_timeout(300)
    assert 'حظيرة الفحول، 4 رأس' in app.inner_text('#hView')


def test_delete_asks_inside_app(app):
    """الحذف يسأل بنافذة التطبيق: إلغاء ما يحذف، وحذف يحذف"""
    seed(app, [['groups', 'g1', {'name': 'حظيرة', 'count': 0, 'createdAt': 1}]])
    app.evaluate("()=>openGroupForm(H.gr[0])"); app.wait_for_timeout(150)
    app.click('#sheet #dl'); app.click('.dlg .dlgn'); app.wait_for_timeout(150)
    assert len(store(app, 'groups')) == 1 and app.locator('.dlg').count() == 0
    app.click('#sheet #dl'); app.click('.dlg .dlgy'); app.wait_for_timeout(200)
    assert store(app, 'groups') == [] and app.locator('.dlg').count() == 0


def test_edit_health_keeps_payer(app):
    seed(app, [['health', 'h1', {'date': '2026-12-08', 'kind': 'تطعيم', 'name': 'الجدري', 'target': {'t': 'all'}, 'cost': 450, 'payer': 'p1', 'next': '', 'createdAt': 1, 'expIds': []}]])
    app.evaluate("()=>openHealth(null,H.he[0])"); app.wait_for_timeout(150)
    app.fill('#sheet #nt', 'ملاحظة'); app.click('#sheet #sv'); app.wait_for_timeout(300)
    h = store(app, 'health')[0]
    assert h['note'] == 'ملاحظة' and h['payer'] == 'p1'
    assert [e['amount'] for e in store(app, 'expenses')] == [450]


def _vacc_rows(app):
    app.evaluate("()=>{setSec('home');openCat('vacc')}"); app.wait_for_timeout(200)
    return app.evaluate("()=>Object.fromEntries([...document.querySelectorAll('.vrow')].map(r=>[r.querySelector('b').textContent,r.querySelector('.vst').textContent]))")


def test_vaccine_program(app):
    """برنامج التحصينات: الحالة حسب الشهر، والتسجيل يعبّي النموذج، والفاصل ينبّه"""
    app.clock.set_fixed_time('2026-10-10T09:00:00')
    seed(app, ANIMALS + [['health', 'h1', {'date': '2026-10-01', 'kind': 'تطعيم', 'name': 'حمى قلاعية', 'target': {'t': 'all'}, 'cost': 0, 'next': '', 'createdAt': 1, 'expIds': []}]])
    r = _vacc_rows(app)
    assert r['الجدري'] == 'وقته الحين' and r['حمى قلاعية'] == 'تم ✓' and r['الطاعون'] == 'أبريل أو مايو', r
    assert r['التسمم الدموي'] == 'فات موعده', r
    assert 'وقت تطعيم الجدري' in app.evaluate("()=>herdAlerts().map(a=>a.t)")
    app.locator('.vrow', has_text='الجدري').first.click(); app.wait_for_timeout(200)
    assert app.input_value('#sheet #nm') == 'الجدري' and app.input_value('#sheet #nx') == '2027-10-01'
    assert 'الفاصل قليل' in app.inner_text('#sheet #vw')      # 9 أيام بعد القلاعية، والمطلوب 21
    app.fill('#sheet #dt', '2026-10-22'); app.dispatch_event('#sheet #dt', 'change')
    assert app.inner_text('#sheet #vw') == ''
    app.fill('#sheet #dt', '2026-10-10'); app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert _vacc_rows(app)['الجدري'] == 'تم ✓'


def test_vaccine_on_one_head_is_not_whole_flock(app):
    app.clock.set_fixed_time('2026-10-10T09:00:00')
    seed(app, ANIMALS + [['health', 'h1', {'date': '2026-10-05', 'kind': 'تطعيم', 'name': 'جدري', 'target': {'t': 'ids', 'ids': ['a1']}, 'cost': 0, 'next': '', 'createdAt': 1, 'expIds': []}]])
    assert _vacc_rows(app)['الجدري'] == 'وقته الحين (1 من 2)'


PHARM = [['items', 'p1', {'type': 'pharm', 'name': 'أوكسي تتراسيكلين', 'qty': 3, 'unit': 'علبة', 'expiry': '2026-01-01', 'createdAt': 1}]]


def test_health_name_is_linked_to_kind(app):
    """الاسم اختيار مربوط بالنوع: لقاحات للتطعيم، والصيدلية للعلاج"""
    app.clock.set_fixed_time('2026-12-22T09:00:00')
    seed(app, ANIMALS + PHARM); _open_health(app)
    assert not app.is_visible('#sheet #nm')
    _pick(app, 'الطاعون')
    assert app.input_value('#sheet #nx') == '2027-04-01'          # الموعد من البرنامج
    app.locator('#sheet #kd .chip', has_text='علاج').click()
    assert app.input_value('#sheet #nm') == '' and app.input_value('#sheet #nx') == ''
    assert app.locator('#sheet .npk .chip', has_text='الطاعون').count() == 0
    _pick(app, 'أوكسي تتراسيكلين')
    assert 'منتهي' in app.inner_text('#sheet .npk ~ .vwn >> nth=0')
    app.click('#sheet #sv'); app.wait_for_timeout(300)
    h = store(app, 'health')[0]
    assert (h['kind'], h['name']) == ('علاج', 'أوكسي تتراسيكلين')


def test_mistyped_name_is_corrected(app):
    seed(app, ANIMALS); _open_health(app)
    _pick(app, 'اسم ثاني'); app.fill('#sheet #nm', 'الطاعن')
    assert app.inner_text('#sheet .nfix') == 'تقصد الطاعون؟'
    app.click('#sheet .nfix')
    assert app.input_value('#sheet #nm') == 'الطاعون' and not app.is_visible('#sheet #nm')
    _pick(app, 'اسم ثاني'); app.fill('#sheet #nm', 'جدري الاغنام')
    app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert store(app, 'health')[0]['name'] == 'الجدري'            # نفس اللقاح ينحفظ باسم واحد


def test_picker_sorted_by_tag(app):
    seed(app, [['animals', f'a{t}', {'tag': str(t), 'sex': 'ذكر', 'status': 'موجود', 'createdAt': i}] for i, t in enumerate([14, 86, 12, 101])])
    app.evaluate("()=>openHealth()"); app.wait_for_timeout(200)
    t = app.evaluate("()=>[...document.querySelectorAll('#sheet .pk label')].map(l=>l.textContent.match(/#(\\d+)/)[1])")
    assert t == ['12', '14', '86', '101']


def test_used_medicine_is_deducted(app):
    """كم استخدمت: تنخصم من الصيدلية، والتعديل يصحح الفرق، والحذف يرجعها، وما تقدر تستخدم أكثر من المتوفر"""
    qty = lambda: store(app, 'items')[0]['qty']
    seed(app, ANIMALS + PHARM); _open_health(app)
    assert not app.is_visible('#sheet #us')                       # تطعيم بدون دواء من الصيدلية
    app.locator('#sheet #kd .chip', has_text='علاج').click(); _pick(app, 'أوكسي تتراسيكلين')
    app.fill('#sheet #us', '5'); app.click('#sheet #sv'); app.wait_for_timeout(150)
    assert 'المتوفر' in app.inner_text('#sheet #er') and qty() == 3 and store(app, 'health') == []
    app.fill('#sheet #us', '٢'); assert 'يبقى في الصيدلية 1' in app.inner_text('#sheet .usef')
    app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert qty() == 1 and store(app, 'health')[0]['used'] == 2
    app.evaluate("()=>openHealth(null,H.he[0])"); app.wait_for_timeout(200)
    app.fill('#sheet #us', '0.5'); app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert qty() == 2.5
    app.evaluate("()=>openHealth(null,H.he[0])"); app.wait_for_timeout(200)
    app.click('#sheet #dl'); app.click('.dlg .dlgy'); app.wait_for_timeout(300)
    assert qty() == 3 and store(app, 'health') == []


def test_sick_case_deducts_medicine(app):
    seed(app, ANIMALS + PHARM)
    app.evaluate("()=>openSick(['a1'])"); app.wait_for_timeout(200)
    _pick(app, 'إسهال'); _pick(app, 'أوكسي تتراسيكلين'); app.fill('#sheet #us', '1')
    app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert store(app, 'items')[0]['qty'] == 2 and store(app, 'health')[0]['treat'] == 'أوكسي تتراسيكلين'
