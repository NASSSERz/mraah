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
    _set(app, 'pyF', 'الاثنين');app.click('#sv');app.wait_for_timeout(300)
    ex=store(app,'expenses');assert sorted(e['amount'] for e in ex)==[500,500] and len({e['grp'] for e in ex})==1

def test_convert_existing_sale_to_credit(app):
    seed(app,[['income','i1',{'date':'2026-12-03','desc':'ذبيحة','amount':1000,'payer':'box','createdAt':1}]])
    app.evaluate("()=>{S.tab='inc';render();openForm('inc',S.inc[0])}")
    app.get_by_text('تحويل إلى بيع آجل').click();app.fill('#pt','أبو فهد');app.fill('#pd','300');app.click('#sv');app.wait_for_timeout(300)
    assert store(app,'income')[0]['amount']==300 and store(app,'credits')[0]['total']==1000

def test_box_filter(app):
    seed(app,[['income','i1',{'date':'2026-12-03','desc':'بيع','amount':1000,'payer':'box','createdAt':1}],
              ['expenses','e1',{'date':'2026-12-05','desc':'علف','amount':300,'payer':'box','category':'أعلاف','createdAt':3}],
              ['withdrawals','w1',{'date':'2026-12-06','desc':'سحب','amount':200,'payer':'p1','createdAt':4}]])
    app.evaluate("()=>{S.tab='box';render()}")
    for t,n in [('الكل','3 حركات'),('سحوبات','حركة واحدة')]:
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
    # الاسم الأول الفاضي في النموذج: يفتح القائمة ويختار
    b = app.locator('#sheet .npk.ph').first if app.locator('#sheet .npk.ph').count() else app.locator('#sheet .npk').first
    b.click(); _row(app, name)


def _row(app, name):
    app.locator('.lsw:not(.bye) .lsr', has_text=name).first.click(); app.wait_for_timeout(60)


def _set(app, field, name):
    app.click(f'#sheet #{field}'); _row(app, name)


def _multi(app, field, *names):
    app.click(f'#sheet #{field}')
    for n in names: app.locator('.lsw:not(.bye) .lsr', has_text=n).first.click()
    app.click('.lsw:not(.bye) .save'); app.wait_for_timeout(60)


def _open_health(app):
    app.evaluate("()=>openHealth()"); app.wait_for_timeout(300)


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
    seed(app, ANIMALS); _open_health(app)
    _pick(app, 'الجدري'); app.fill('#sheet #co', '0500000000')
    _set(app, 'pyF', ''); app.click('#sheet #sv')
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
    app.click('#sheet #dl'); app.click('.dlg:not(.bye) .dlgn'); app.wait_for_timeout(150)
    assert len(store(app, 'groups')) == 1 and app.locator('.dlg:not(.bye)').count() == 0
    app.click('#sheet #dl'); app.click('.dlg:not(.bye) .dlgy'); app.wait_for_timeout(200)
    assert store(app, 'groups') == [] and app.locator('.dlg:not(.bye)').count() == 0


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
    assert r['الجدري'] == 'حان موعده' and r['حمى قلاعية'] == 'تم ✓' and r['الطاعون'] == 'أبريل أو مايو', r
    assert r['التسمم الدموي'] == 'فات موعده', r
    assert 'وقت تطعيم الجدري' in app.evaluate("()=>herdAlerts().map(a=>a.t)")
    app.locator('.vrow', has_text='الجدري').first.click(); app.wait_for_timeout(200)
    assert app.input_value('#sheet #nm') == 'الجدري' and app.input_value('#sheet #nx') == '2027-10-01'
    assert 'الفاصل قصير' in app.inner_text('#sheet #vw')      # 9 أيام بعد القلاعية، والمطلوب 21
    app.fill('#sheet #dt', '2026-10-22'); app.dispatch_event('#sheet #dt', 'change')
    assert app.inner_text('#sheet #vw') == ''
    app.fill('#sheet #dt', '2026-10-10'); app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert _vacc_rows(app)['الجدري'] == 'تم ✓'


def test_vaccine_on_one_head_is_not_whole_flock(app):
    app.clock.set_fixed_time('2026-10-10T09:00:00')
    seed(app, ANIMALS + [['health', 'h1', {'date': '2026-10-05', 'kind': 'تطعيم', 'name': 'جدري', 'target': {'t': 'ids', 'ids': ['a1']}, 'cost': 0, 'next': '', 'createdAt': 1, 'expIds': []}]])
    assert _vacc_rows(app)['الجدري'] == 'حان موعده (1 من 2)'


def test_vaccine_calendar(app):
    """تقويم التطعيمات: المسجل والموعد والمتأخر كل واحد بيومه، والموعد يفتح للتسجيل، والتنقل بين الشهور يشتغل"""
    app.clock.set_fixed_time('2026-10-10T09:00:00')
    H = lambda i, d, n, nx, **k: ['health', i, {'date': d, 'kind': 'تطعيم', 'name': n, 'target': {'t': 'all'}, 'cost': 0, 'next': nx, 'createdAt': 1, 'expIds': [], **k}]
    seed(app, ANIMALS + [H('h1', '2026-04-05', 'الطاعون', '2026-10-05'), H('h2', '2026-10-01', 'الجدري', '2026-11-20'), H('h3', '2026-05-01', 'حمى قلاعية', '2026-10-20'),
                         H('h4', '2026-05-02', 'التسمم المعوي', '2026-10-21', nextDone=True), H('h5', '2026-10-02', 'دواء', '', kind='علاج')])
    app.evaluate("()=>{setSec('home');openCat('vacc')}"); app.wait_for_timeout(200)
    marks = lambda: app.evaluate("()=>Object.fromEntries([...document.querySelectorAll('.vcd')].filter(x=>x.querySelector('.vic')).map(x=>[x.dataset.d,x.querySelector('.vic').className.replace('vic ','')]))")
    assert marks() == {'2026-10-01': 'done', '2026-10-05': 'late', '2026-10-20': 'due'}
    assert app.locator('.vcd').count() == 31 and 'الجدري' in app.inner_text('.vcs')
    app.click('[aria-label="الشهر التالي"]'); assert marks() == {'2026-11-20': 'due'} and app.locator('.vcd').count() == 30
    app.click('.vct'); app.click('.vcd[data-d="2026-10-20"]')
    assert 'حمى قلاعية' in app.inner_text('.vce') and 'بعد 10 أيام' in app.inner_text('.vce')
    app.click('.vce .vrow'); app.wait_for_timeout(300)
    assert app.input_value('#sheet #nm') == 'حمى قلاعية'
    app.click('#sheet #sv'); app.wait_for_timeout(400)
    assert marks() == {'2026-10-01': 'done', '2026-10-05': 'late', '2026-10-10': 'done'}
    # تسجيل بتاريخ فات
    app.click('.vcd[data-d="2026-10-03"]'); app.click('.vce .medadd'); app.wait_for_timeout(300)
    assert app.input_value('#sheet #dt') == '2026-10-03'
    app.evaluate("()=>{closeSheet();store('hijri','1');renderHerd()}"); app.wait_for_timeout(400)
    r = app.evaluate("()=>{const r=calRange(today());return [hjf(r.a,{day:'numeric'}),hjf(addDays(r.b,1),{day:'numeric'}),document.querySelectorAll('.vcd').length]}")
    assert r[:2] == ['1', '1'] and r[2] in (29, 30), r


def test_finance_many_operations(app):
    """المالية بعمليات كثيرة: ترسم جزء وتكمل مع السحب، والأعداد والمجاميع على الكل، والتحديث ما يرجعك لفوق"""
    seed(app, [['expenses', f'x{i}', {'date': f'2026-{1+i%12:02d}-{1+i%28:02d}', 'desc': f'علف {i}', 'amount': 10, 'payer': 'box', 'category': 'أعلاف', 'createdAt': i}] for i in range(200)])
    app.evaluate("()=>{setSec('fin');S.tab='exp';render()}"); app.wait_for_timeout(300)
    n = lambda: app.locator('#view .rows .row').count()
    t = app.inner_text('#view .cntl'); assert '200' in t and '2,000' in t
    assert n() == 60 and 'باقي 140' in app.inner_text('#view .rmore')
    want = app.evaluate("()=>sorted(S.exp).map(e=>e.desc)")
    for _ in range(12):
        app.evaluate("()=>scrollTo(0,document.body.scrollHeight)"); app.wait_for_timeout(120)
        if not app.locator('#view .rmore').count(): break
    assert n() == 200 and app.evaluate("()=>[...document.querySelectorAll('#view .rows .d')].map(x=>x.textContent)") == want
    # عملية جديدة وأنت تحت: مكانك ما يتغير، والمجموع يتحدث
    y = app.evaluate("()=>{scrollTo(0,6000);return scrollY}"); assert y > 3000
    seed(app, [['expenses', 'new', {'date': '2026-12-28', 'desc': 'جديد', 'amount': 5, 'payer': 'box', 'category': 'أعلاف', 'createdAt': 999}]])
    assert abs(app.evaluate("()=>scrollY") - y) < 120 and '2,005' in app.inner_text('#view .cntl')
    # تغيير التبويب يرجع لأول جزء
    app.evaluate("()=>{S.tab='box';render()}"); assert n() == 60
    # تغيير وأنت في الحلال يطلع لما تفتح المالية
    app.evaluate("()=>setSec('home')"); seed(app, [['expenses', 'new', None]]); app.evaluate("()=>{S.tab='exp';setSec('fin')}"); app.wait_for_timeout(300)
    t = app.inner_text('#view .cntl'); assert '200' in t and '2,000' in t and '−2,000' in app.inner_text('#cashOut')
    # المسدد من الآجل ينحسب بعد كل دفعة
    seed(app, [['credits', 'k1', {'type': 'pay', 'party': 'محمد', 'total': 500, 'date': '2026-01-01', 'createdAt': 1}]]); assert app.evaluate("()=>crLeft(S.cr[0])") == 500
    seed(app, [['expenses', 'p1', {'date': '2026-02-01', 'amount': 200, 'payer': 'box', 'creditId': 'k1', 'createdAt': 1}]]); assert app.evaluate("()=>crLeft(S.cr[0])") == 300
    seed(app, [['expenses', 'p1', {'amount': 450}, True]]); assert app.evaluate("()=>crLeft(S.cr[0])") == 50


def _wheel(app, name, text):
    """يلف البكرة لين العنصر المطلوب يوقف في النص"""
    app.evaluate("""([n,t])=>{const w=document.querySelector('.lsw:not(.bye) .whl[aria-label="'+n+'"]'),a=[...w.children],h=(w.scrollHeight-w.clientHeight)/(a.length-1),c=Math.round(w.scrollTop/h);
      const k=a.map((x,i)=>[Math.abs(i-c),i,x.textContent]).filter(x=>x[2]===t).sort((x,y)=>x[0]-y[0])[0][1];w.scrollTo({top:k*h,behavior:'instant'})}""", [name, text]); app.wait_for_timeout(500)


def test_date_picker(app):
    """التاريخ: أزرار سريعة وبكرة يوم/شهر/سنة. واليوم اللي ما هو بالشهر يرجع لآخره، والمحفوظ ما يتغير شكله"""
    app.clock.set_system_time('2026-12-22T09:00:00'); seed(app, ANIMALS)
    app.evaluate("()=>openForm('exp')"); app.wait_for_timeout(500)
    b = app.locator('#sheet .dtb'); v = lambda: app.input_value('#sheet #dt'); done = lambda: (app.click('.lsw:not(.bye) .dpk'), app.wait_for_timeout(350))
    now = lambda: app.evaluate("()=>[...document.querySelectorAll('.lsw:not(.bye) .whl')].map(w=>w.getAttribute('aria-valuetext'))")
    assert b.count() == 1 and b.inner_text() == 'اليوم، 22 ديسمبر'
    b.click(); app.locator('.lsw .dpc .chip', has_text='قبل أمس').click(); app.wait_for_timeout(350); assert v() == '2026-12-20' and b.inner_text() == '20 ديسمبر'
    b.click(); app.wait_for_timeout(400); assert now() == ['20', 'ديسمبر', '2026']
    x = app.locator('.lsw:not(.bye) .lsb').bounding_box(); W, HH = app.viewport_size['width'], app.viewport_size['height']   # مربع في نص الشاشة
    assert abs(x['x'] + x['width'] / 2 - W / 2) < 2 and abs(x['y'] + x['height'] / 2 - HH / 2) < 2 and x['y'] > 0
    done(); assert v() == '2026-12-20'
    b.click(); _wheel(app, 'السنة', '2024'); _wheel(app, 'الشهر', 'مارس'); _wheel(app, 'اليوم', '31'); assert '31 مارس 2024' in app.inner_text('.lsw .dpv')
    _wheel(app, 'الشهر', 'فبراير'); app.wait_for_timeout(500); assert now() == ['29', 'فبراير', '2024']; done(); assert v() == '2024-02-29' and b.inner_text() == '29 فبراير 2024'
    # الضغط على رقم يوديك له، والإلغاء ما يغير شي
    b.click(); app.wait_for_timeout(300); app.locator('.lsw .whl').nth(2).click(position={'x': 40, 'y': 150}); app.wait_for_timeout(800); assert now()[2] == '2025' and now()[0] == '28'
    app.locator('.lsx').click(); app.wait_for_timeout(350); assert v() == '2024-02-29' and app.locator('#sheet').is_visible()
    # الموعد القادم: يتغير مع زر التكرار، وينمسح
    app.evaluate("()=>{closeSheet();openHealth()}"); app.wait_for_timeout(500)
    n = app.locator('#sheet .dtb').nth(1); assert n.inner_text() == 'اختر'
    app.locator('#sheet #nq .chip', has_text='3 أشهر').click(); assert n.inner_text() == '22 مارس 2027'
    n.click(); app.click('.lsw .dpx'); app.wait_for_timeout(350); assert app.input_value('#sheet #nx') == '' and n.inner_text() == 'اختر'
    # هجري: البكرة هجرية، والمحفوظ ميلادي
    app.evaluate("()=>{store('hijri','1');closeSheet();openForm('exp')}"); app.wait_for_timeout(500)
    app.locator('#sheet .dtb').click(); app.wait_for_timeout(300); assert now() == ['13', 'رجب', '1448']
    _wheel(app, 'السنة', '1445'); _wheel(app, 'الشهر', 'رمضان'); _wheel(app, 'اليوم', '1'); done(); assert v() == '2024-03-11'


PHARM = [['items', 'p1', {'type': 'pharm', 'name': 'أوكسي تتراسيكلين', 'qty': 3, 'unit': 'علبة', 'expiry': '2026-01-01', 'createdAt': 1}]]


def test_health_name_is_linked_to_kind(app):
    """الاسم اختيار مربوط بالنوع: لقاحات للتطعيم، والصيدلية للعلاج"""
    app.clock.set_fixed_time('2026-12-22T09:00:00')
    seed(app, ANIMALS + PHARM); _open_health(app)
    assert not app.is_visible('#sheet #nm')
    _pick(app, 'الطاعون')
    assert app.input_value('#sheet #nx') == '2027-04-01'          # الموعد من البرنامج
    _set(app, 'kdF', 'علاج')
    assert app.input_value('#sheet #nm') == '' and app.input_value('#sheet #nx') == ''
    assert app.locator('#sheet .npk .chip', has_text='الطاعون').count() == 0
    _pick(app, 'أوكسي تتراسيكلين')
    assert 'منتهي' in app.inner_text('#sheet .npk ~ .vwn >> nth=0')
    app.click('#sheet #sv'); app.wait_for_timeout(300)
    h = store(app, 'health')[0]
    assert (h['kind'], h['name']) == ('علاج', 'أوكسي تتراسيكلين')


def test_mistyped_name_is_corrected(app):
    seed(app, ANIMALS); _open_health(app)
    app.click('#sheet .npk'); app.fill('.lsw:not(.bye) .lsq', 'الطاعن'); _row(app, 'هل تقصد الطاعون؟')
    assert app.input_value('#sheet #nm') == 'الطاعون' and app.locator('.lsw:not(.bye)').count() == 0
    app.click('#sheet .npk'); app.fill('.lsw:not(.bye) .lsq', 'لقاح جديد'); _row(app, 'أضف')
    assert app.input_value('#sheet #nm') == 'لقاح جديد'
    app.click('#sheet .npk'); app.fill('.lsw:not(.bye) .lsq', 'جدري الاغنام'); _row(app, 'الجدري')
    app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert store(app, 'health')[0]['name'] == 'الجدري'            # نفس اللقاح ينحفظ باسم واحد


def _png(rgb, w=900, h=1200):
    import struct, zlib
    c = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + c(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + c(b'IDAT', zlib.compress((b'\0' + bytes(rgb) * w) * h)) + c(b'IEND', b'')


def test_header_stays_during_motion(app):
    """العنوان المثبت ما يتحرك من مكانه وقت الانتقال بين الأقسام (كان ينزل على بطاقة الرصيد ثم ينط فوق)"""
    seed(app, ANIMALS)
    JS = """async s=>{const h=()=>[...document.querySelectorAll('.topbar')].find(x=>x.offsetHeight),out=[];setSec(s);
      for(let i=0;i<14;i++){out.push(Math.round(h().getBoundingClientRect().top));await new Promise(r=>setTimeout(r,60))}return out}"""
    for s in ['fin', 'home', 'fin', 'flock', 'more', 'fin']:
        assert set(app.evaluate(JS, s)) == {0}, s


def test_splash_until_data(app):
    """شاشة البداية تبقى لين توصل البيانات، وما تعلق لو تأخرت"""
    on = "()=>document.querySelector('#login').classList.contains('on')"
    app.evaluate("""()=>{const real=fs.collection.bind(fs),subs=[];window.__go=()=>subs.forEach(f=>f());stopData();setSec('home');
      fs.collection=c=>c!=='farms'?real(c):{doc:id=>({onSnapshot:f=>{setTimeout(()=>f({id,exists:true,data:()=>({name:'مراح',memberUids:['u1'],members:{}})}),5);return()=>{}},
        collection:k=>({onSnapshot:f=>{subs.push(()=>f({docs:[]}));return()=>{}}})})};
      Object.defineProperty(auth,'currentUser',{configurable:true,get:()=>({uid:'u1'})});
      document.querySelector('#login').classList.add('on');openFarm('f1')}""")
    app.wait_for_timeout(500); assert app.evaluate(on)
    app.evaluate("()=>__go()"); app.wait_for_timeout(700); assert not app.evaluate(on) and 'جارٍ' not in app.inner_text('#hView')
    app.evaluate("()=>{stopData();document.querySelector('#login').classList.add('on');openFarm('f1')}"); app.wait_for_timeout(3200); assert not app.evaluate(on)


def test_medicine_photo(app):
    """صورة العلبة: تنحفظ مصغّرة مع الدواء، وتطلع في الصيدلية وفي اختيار العلاج، وتعديل الدواء ما يضيّعها، وتنحذف"""
    seed(app, ANIMALS + PHARM + [['items', 'p2', {'type': 'pharm', 'name': 'بنسلين', 'qty': 1, 'unit': 'علبة', 'createdAt': 2}]])
    it = lambda i='p1': next(x for x in store(app, 'items') if x['id'] == i)
    app.evaluate("()=>openItem('pharm',H.it.find(i=>i.id==='p1'))"); app.wait_for_timeout(300)
    assert 'صوّر العلبة' in app.inner_text('#sheet .mph')
    app.set_input_files('#sheet .mph input', {'name': 'x.txt', 'mimeType': 'image/png', 'buffer': b'not an image'})
    app.wait_for_function("()=>document.querySelector('#sheet #er').textContent.includes('الصورة')")
    app.set_input_files('#sheet .mph input', {'name': 'a.png', 'mimeType': 'image/png', 'buffer': _png((200, 40, 40))})
    app.click('#sheet #sv'); app.wait_for_timeout(500)                 # الحفظ ينتظر الصورة
    p = it()['photo']; assert p.startswith('data:image/jpeg') and len(p) < 200000 and it()['qty'] == 3
    assert app.evaluate("async s=>{const i=new Image();i.src=s;await i.decode();return Math.max(i.width,i.height)}", p) == 640
    # التعديل العادي يخليها
    app.evaluate("()=>openItem('pharm',H.it.find(i=>i.id==='p1'))"); app.wait_for_timeout(300); assert app.locator('#sheet .mpb img').count() == 1
    app.fill('#sheet #qt', '7'); app.click('#sheet #sv'); app.wait_for_timeout(300); assert it()['photo'] == p and it()['qty'] == 7
    # الصيدلية: صورة مصغرة تكبر بالضغط
    app.evaluate("()=>{setSec('more');HS.mk='pharm';openCat2('more')}"); app.wait_for_timeout(500); assert app.locator('#hView .ic.pic img').count() == 1
    app.click('#hView .ic.pic'); assert app.locator('.lsw .bigpic').count() == 1 and app.inner_text('.lsw .lsx') == 'إغلاق' and not app.is_visible('#ov')
    app.click('.lsw .lsx'); app.wait_for_timeout(350)
    # اختيار العلاج: الصورة جنب الاسم، وبعد الاختيار تحت الخانة. والمرض ما له صور
    _open_health(app); _set(app, 'kdF', 'علاج'); app.click('#sheet .npk')
    r = app.locator('.lsw:not(.bye) .lsr'); assert r.filter(has_text='أوكسي').locator('.lsi.pic img').count() == 1
    assert app.locator('.lsw:not(.bye) .lsi.pic').count() == 1 and r.filter(has_text='بنسلين').locator('.lsi svg').count() == 1
    _row(app, 'أوكسي تتراسيكلين'); assert app.locator('#sheet .tpic img').count() == 1 and 'في صيدليتك' in app.inner_text('#sheet .vwn.hasp')
    _set(app, 'kdF', 'تطعيم'); assert app.locator('#sheet .tpic').count() == 0
    app.evaluate("()=>closeSheet()"); app.wait_for_timeout(350)
    app.evaluate("()=>openItem('pharm',H.it.find(i=>i.id==='p1'))"); app.wait_for_timeout(300)
    app.locator('#sheet .mpr .chip', has_text='حذف').click(); app.click('#sheet #sv'); app.wait_for_timeout(300); assert not it().get('photo') and it()['qty'] == 7


def test_picker_sorted_by_tag(app):
    seed(app, [['animals', f'a{t}', {'tag': str(t), 'sex': 'ذكر', 'status': 'موجود', 'createdAt': i}] for i, t in enumerate([14, 86, 12, 101])])
    app.evaluate("()=>openHealth()"); app.wait_for_timeout(200)
    app.click('#sheet [data-t=ids]'); app.click('#sheet #hds')
    t = app.evaluate("()=>[...document.querySelectorAll('.lsw:not(.bye) .lsr')].map(l=>l.textContent.match(/#(\\d+)/)[1])")
    assert t == ['12', '14', '86', '101']


def test_used_medicine_is_deducted(app):
    """كم استخدمت: تنخصم من الصيدلية، والتعديل يصحح الفرق، والحذف يرجعها، وما تقدر تستخدم أكثر من المتوفر"""
    qty = lambda: store(app, 'items')[0]['qty']
    seed(app, ANIMALS + PHARM); _open_health(app)
    assert not app.is_visible('#sheet #us')                       # تطعيم بدون دواء من الصيدلية
    _set(app, 'kdF', 'علاج'); _pick(app, 'أوكسي تتراسيكلين')
    app.fill('#sheet #us', '5'); app.click('#sheet #sv'); app.wait_for_timeout(150)
    assert 'المتوفر' in app.inner_text('#sheet #er') and qty() == 3 and store(app, 'health') == []
    app.fill('#sheet #us', '٢'); assert 'يبقى في الصيدلية 1' in app.inner_text('#sheet .usef')
    app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert qty() == 1 and store(app, 'health')[0]['used'] == 2
    app.evaluate("()=>openHealth(null,H.he[0])"); app.wait_for_timeout(200)
    app.fill('#sheet #us', '0.5'); app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert qty() == 2.5
    app.evaluate("()=>openHealth(null,H.he[0])"); app.wait_for_timeout(200)
    app.click('#sheet #dl'); app.click('.dlg:not(.bye) .dlgy'); app.wait_for_timeout(300)
    assert qty() == 3 and store(app, 'health') == []


def test_sick_case_deducts_medicine(app):
    seed(app, ANIMALS + PHARM)
    app.evaluate("()=>openSick(['a1'])"); app.wait_for_timeout(200)
    _pick(app, 'إسهال'); _pick(app, 'أوكسي تتراسيكلين'); app.fill('#sheet #us', '1')
    app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert store(app, 'items')[0]['qty'] == 2 and store(app, 'health')[0]['treat'] == 'أوكسي تتراسيكلين'


FLOCK = [['groups', 'g1', {'name': 'حظيرة A', 'count': 0}], ['groups', 'g2', {'name': 'حظيرة B', 'count': 5}],
         ['animals', 'f1', {'tag': '1', 'sex': 'أنثى', 'breed': 'نعيمي', 'groupId': 'g1', 'status': 'موجود', 'birth': '2023-01-01'}],
         ['animals', 'f2', {'tag': '2', 'sex': 'أنثى', 'breed': 'حري', 'groupId': 'g1', 'status': 'موجود', 'birth': '2023-01-01'}],
         ['animals', 'f3', {'tag': '3', 'sex': 'أنثى', 'breed': 'حري', 'groupId': 'g2', 'status': 'موجود', 'birth': '2023-01-01'}],
         ['animals', 'm1', {'tag': '4', 'sex': 'ذكر', 'breed': 'حري', 'groupId': 'g2', 'status': 'موجود', 'birth': '2023-01-01'}],
         ['animals', 'x1', {'tag': '9', 'sex': 'أنثى', 'breed': 'حري', 'groupId': 'g1', 'status': 'مباع', 'birth': '2023-01-01'}]]


def test_filter_picks_heads(app):
    """الفلتر: كل القطيع ثم حظيرة ثم جنس وسلالة واستثناء، والمباع ما يدخل"""
    seed(app, FLOCK); _open_health(app)
    n = lambda: app.inner_text('#sheet #sv')
    assert '9' in n()                                              # 4 بأرقام + 5 بدون
    _multi(app, 'fpn', 'حظيرة B'); assert '7' in n()
    _pick(app, 'الجدري'); app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert store(app, 'health')[0]['target'] == {'t': 'group', 'id': 'g2'}
    app.evaluate("()=>openHealth(null,H.he[0])"); app.wait_for_timeout(200)
    assert '7' in n() and 'حظيرة B' in app.inner_text('#sheet #fpn')   # التعديل يرجع نفس الاختيار
    _multi(app, 'fpn', 'الكل'); _set(app, 'fsx', 'الإناث'); _multi(app, 'fbr', 'حري')
    assert 'رأسين' in n() and 'بدون أرقام' in app.inner_text('#sheet #whn')
    _multi(app, 'fex', '#2'); app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert store(app, 'health')[0]['target'] == {'t': 'ids', 'ids': ['f3']}


def test_empty_filter_is_not_saved(app):
    seed(app, FLOCK); _open_health(app); _pick(app, 'الجدري'); _multi(app, 'fwh', 'البهم')
    app.click('#sheet #sv'); app.wait_for_timeout(200)
    assert 'لا توجد رؤوس' in app.inner_text('#sheet #er') and store(app, 'health') == []


def test_dose_times_heads_is_deducted(app):
    """جرعة الرأس × عدد الرؤوس ÷ محتوى العلبة"""
    seed(app, FLOCK + PHARM); _open_health(app)
    _set(app, 'kdF', 'علاج'); _pick(app, 'أوكسي تتراسيكلين')
    _set(app, 'fsx', 'الإناث')
    app.fill('#sheet #ds1', '5'); assert app.input_value('#sheet #us') == '' and 'سعة العلبة' in app.inner_text('#sheet #ush')
    app.fill('#sheet #ds2', '10'); assert app.input_value('#sheet #us') == '1.5'
    _multi(app, 'fex', '#1'); assert app.input_value('#sheet #us') == '1'      # يتغير مع عدد الرؤوس
    app.click('#sheet #sv'); app.wait_for_timeout(300)
    i, h = store(app, 'items')[0], store(app, 'health')[0]
    assert i['qty'] == 2 and i['pack'] == 10 and h['dose'] == 5 and h['doseUnit'] == 'مل' and h['used'] == 1
    app.evaluate("()=>openHealth(null,H.he[0])"); app.wait_for_timeout(200)
    app.fill('#sheet #nt', 'س'); app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert store(app, 'items')[0]['qty'] == 2                      # تعديل الملاحظة ما يخصم مرة ثانية


def test_withdrawal_blocks_sale_and_slaughter(app):
    """فترة التحريم تنبه قبل البيع والذبح، وتظل على الرأس لو انتقل من حظيرته"""
    seed(app, FLOCK); _open_health(app)
    _set(app, 'kdF', 'علاج'); _pick(app, 'بنسلين')
    _multi(app, 'fpn', 'حظيرة A'); app.fill('#sheet #wd', '10'); app.click('#sheet #sv'); app.wait_for_timeout(300)
    h = store(app, 'health')[0]
    assert h['wd'] == 10 and sorted(h['wdIds']) == ['f1', 'f2']
    app.evaluate("()=>commit([['animals','f1',{groupId:'g2'},true]])"); app.wait_for_timeout(200)
    app.evaluate("()=>openSale(['f1','f3'])"); app.wait_for_timeout(200)
    app.fill('#sheet #am', '900'); app.click('#sheet #sv'); app.wait_for_timeout(200)
    t = app.inner_text('.dlg'); assert '#1' in t and '#3' not in t and 'التحريم' in t
    app.click('.dlg:not(.bye) .dlgn'); app.wait_for_timeout(200); assert store(app, 'income') == []
    app.evaluate("d=>{document.querySelector('#sheet #dt').value=d}", h['wdEnd'])   # بعد ما تخلص المدة ما ينبه
    app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert app.locator('.dlg:not(.bye)').count() == 0 and len(store(app, 'income')) == 1
    app.evaluate("()=>openStatus(aById('f2'),'مذبوح')"); app.wait_for_timeout(200)
    assert 'التحريم' in app.inner_text('#sheet #wn')
    app.click('#sheet #sv'); app.wait_for_timeout(150); assert 'الذبح' in app.inner_text('.dlg')
    app.click('.dlg:not(.bye) .dlgy'); app.wait_for_timeout(300)
    assert app.evaluate("()=>aById('f2').status") == 'مذبوح'
    app.evaluate("()=>openHealth()"); app.wait_for_timeout(200)     # نفس الدواء: المدة تنحط لحالها
    _set(app, 'kdF', 'علاج'); _pick(app, 'بنسلين')
    assert app.input_value('#sheet #wd') == '10'


def test_back_closes_list_only(app):
    seed(app, FLOCK); _open_health(app); app.click('#sheet .npk')
    app.go_back(); app.wait_for_timeout(300)
    assert app.locator('.lsw:not(.bye)').count() == 0 and app.is_visible('#sheet #sv')
    app.go_back(); app.wait_for_timeout(300)
    assert not app.is_visible('#sheet #sv')


def test_breed_and_pen_lists(app):
    seed(app, FLOCK); app.evaluate("()=>openEditAnimal(aById('f1'))"); app.wait_for_timeout(200)
    app.click('#sheet #brF'); app.fill('.lsw:not(.bye) .lsq', 'سلالة جديدة'); _row(app, 'أضف')
    app.click('#sheet #gpF'); _row(app, 'حظيرة B')
    app.click('#sheet #sv'); app.wait_for_timeout(300)
    a = app.evaluate("()=>aById('f1')"); assert a['breed'] == 'سلالة جديدة' and a['groupId'] == 'g2'


def test_sale_heads_from_list(app):
    """البيع: البحث بالسلالة وتحديد النتائج كلها"""
    seed(app, FLOCK); app.evaluate("()=>openSale([])"); app.wait_for_timeout(200)
    app.click('#sheet #hds'); app.fill('.lsw:not(.bye) .lsq', 'حري'); _row(app, 'حدد النتائج كلها (3)')
    app.click('.lsw:not(.bye) .save'); app.fill('#sheet #am', '500')
    assert '1,500' in app.inner_text('#sheet #ah') or '1500' in app.inner_text('#sheet #ah')
    app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert sorted(store(app, 'income')[0]['animals']) == ['f2', 'f3', 'm1']


def test_breeding_from_lists(app):
    seed(app, FLOCK); app.evaluate("()=>openBreeding()"); app.wait_for_timeout(200)
    assert app.is_visible('#sheet #rt')
    app.click('#sheet #fbF'); assert app.locator('.lsw:not(.bye) .lsr').count() == 3; _row(app, '#2')
    _set(app, 'mbF', '#4'); assert not app.is_visible('#sheet #rt')     # الفحل من عندك: رقم الخارجي يختفي
    _set(app, 'ssF', 'دافع'); app.click('#sheet #sv'); app.wait_for_timeout(300)
    b = store(app, 'breeding')[0]
    assert b['femaleId'] == 'f2' and b['maleId'] == 'm1' and b['status'] == 'حامل'


def test_finance_form_lists(app):
    """مين دفع: أكثر من شريك، والصندوق ما يجتمع معهم. والتصنيف ينضاف من القائمة"""
    app.evaluate("()=>openForm('exp')"); app.wait_for_timeout(200)
    ids = app.evaluate("()=>[pn(BOX),...PIDS().map(pn)]")
    app.fill('#sheet #amt', '100'); app.click('#sheet #whoF')
    on = lambda: app.evaluate("()=>[...document.querySelectorAll('.lsw:not(.bye) .lsr[aria-pressed=true] b')].map(x=>x.textContent)")
    for n in on(): app.locator('.lsw:not(.bye) .lsr', has_text=n).first.click()
    for n in ids[1:3]: app.locator('.lsw:not(.bye) .lsr', has_text=n).first.click()
    assert sorted(on()) == sorted(ids[1:3])
    app.locator('.lsw:not(.bye) .lsr', has_text=ids[0]).first.click(); assert on() == [ids[0]]
    for n in ids[1:3]: app.locator('.lsw:not(.bye) .lsr', has_text=n).first.click()
    app.click('.lsw:not(.bye) .save'); app.click('#sheet #catsF'); app.fill('.lsw:not(.bye) .lsq', 'سباكة'); _row(app, 'أضف')
    app.click('#sheet #save'); app.wait_for_timeout(300)
    x = store(app, 'expenses'); assert len(x) == 2 and {e['category'] for e in x} == {'سباكة'} and sum(e['amount'] for e in x) == 100


def test_weights_filter_keeps_values(app):
    seed(app, FLOCK + [['animals', f'z{i}', {'tag': str(50 + i), 'sex': 'أنثى', 'groupId': 'g1', 'status': 'موجود'}] for i in range(8)])
    app.evaluate("()=>openWeights()"); app.wait_for_timeout(200)
    row = lambda t: app.locator('#sheet .wrow', has_text=t)
    row('#3').locator('input').fill('40'); _set(app, 'wgF', 'حظيرة A'); assert not row('#3').is_visible()
    row('#50').locator('input').fill('35'); app.click('#sheet #sv'); app.wait_for_timeout(300)
    assert sorted((w['animalId'], w['kg']) for w in store(app, 'weights')) == [('f3', 40), ('z0', 35)]


def test_edit_animal_lists(app):
    seed(app, FLOCK); app.evaluate("()=>openEditAnimal(aById('f1'))"); app.wait_for_timeout(200)
    app.fill('#sheet #bd', ''); app.evaluate("()=>document.querySelector('#sheet #bd').onchange()")
    _set(app, 'tclF', 'أخضر'); assert app.get_attribute('#sheet #tclF', 'aria-label') == 'لون الوسم: أخضر'
    _set(app, 'ageF', ''); _set(app, 'ppF', 'للبيع'); app.click('#sheet #sv'); app.wait_for_timeout(300)
    a = app.evaluate("()=>aById('f1')"); assert a['color'] == 'أخضر' and a['purpose'] == 'للبيع' and a['status'] == 'موجود'


def test_head_page_short_form_and_return(app):
    """من صفحة الرأس: النموذج ما يسأل عن الرأس ولا النوع، وبعد الحفظ يرجع لنفس التبويب"""
    seed(app, FLOCK); app.evaluate("()=>openAnimalPage('f1','vacc')"); app.wait_for_timeout(200)
    app.locator('#sheet .bigbtn', has_text='إضافة تطعيم').click(); app.wait_for_timeout(200)
    assert '#1' in app.inner_text('#sheet h3') and not app.is_visible('#sheet #whb') and not app.is_visible('#sheet #kdF')
    _pick(app, 'الجدري'); app.click('#sheet #sv'); app.wait_for_timeout(700)
    assert store(app, 'health')[0]['target'] == {'t': 'ids', 'ids': ['f1']}
    assert app.locator('#sheet .snav [aria-pressed=true]').inner_text() == 'التطعيم' and 'الجدري' in app.inner_text('#sheet .abody')


def test_head_menu(app):
    seed(app, FLOCK); app.evaluate("()=>openAnimalPage('m1','weight')"); app.wait_for_timeout(200)
    menu = lambda n: (app.click('#sheet .hbar .glass[aria-label="خيارات الرأس"]'), _row(app, n), app.wait_for_timeout(500))
    menu('تفحيل'); assert app.evaluate("()=>aById('m1').purpose") == 'فحل'
    assert app.locator('#sheet .snav [aria-pressed=true]').inner_text() == 'الأوزان'
    menu('تفحيل'); assert app.evaluate("()=>aById('m1').purpose") == ''
    menu('ذبح'); app.click('#sheet #sv'); app.wait_for_timeout(600)
    assert app.evaluate("()=>aById('m1').status") == 'مذبوح' and app.is_visible('#sheet .apg')
    menu('حذف'); app.click('.dlg:not(.bye) .dlgn'); app.wait_for_timeout(400); assert app.evaluate("()=>!!aById('m1')") and app.is_visible('#sheet .apg')
    menu('حذف'); app.click('.dlg:not(.bye) .dlgy'); app.wait_for_timeout(400)
    assert app.evaluate("()=>!aById('m1')") and not app.is_visible('#sheet .apg')


def test_more_than_one_medicine(app):
    """علاج آخر: سجل لحاله، ينخصم من الصيدلية، وعليه تحريمه، والمكرر ما ينحفظ"""
    seed(app, FLOCK + PHARM); app.evaluate("()=>openSick(['f1'])"); app.wait_for_timeout(200)
    _pick(app, 'إسهال'); _pick(app, 'بنسلين'); app.click('#sheet .medadd')
    _pick(app, 'بنسلين'); app.click('#sheet #sv'); app.wait_for_timeout(150)
    assert 'مكرر' in app.inner_text('#sheet #er') and store(app, 'health') == []
    app.click('#sheet .med .npk'); _row(app, 'أوكسي'); app.fill('#sheet #us_1', '1'); app.fill('#sheet #wd_1', '7')
    app.click('#sheet #sv'); app.wait_for_timeout(300)
    h = {x['kind']: x for x in store(app, 'health')}
    assert h['مرض']['treat'] == 'بنسلين' and h['علاج']['name'] == 'أوكسي تتراسيكلين' and h['علاج']['wd'] == 7
    assert store(app, 'items')[0]['qty'] == 2 and app.evaluate("()=>!!heldBy('f1',today())")


def _ghosts(app):
    g = app.evaluate("()=>[...document.querySelectorAll('.gov,.gview,.bye')].map(x=>x.className+':'+x.textContent.slice(0,40))")
    if g: print(g)
    return len(g)


def test_pages_move_and_leave_nothing(app):
    """كل انتقال فيه حركة، والصفحة القديمة تبقى تحت لين تكتمل الجديدة، وبعدها ما يبقى منها شي"""
    seed(app, FLOCK)
    app.evaluate("()=>setSec('home')"); app.wait_for_timeout(400)
    assert app.evaluate("()=>{setSec('flock');return document.querySelectorAll('.gview').length&&document.querySelector('#hView').getAnimations({subtree:true}).length}")
    app.wait_for_timeout(450); assert _ghosts(app) == 0
    assert app.evaluate("()=>{openAnimalPage('f1');return document.querySelector('#sheet').getAnimations().length}")
    app.wait_for_timeout(450)
    app.locator('#sheet .snav button', has_text='التطعيم').click(); 
    # الضغط والفحص في خطوة وحدة عشان بطء الجهاز ما يأثر
    assert app.evaluate("async()=>{document.querySelector('#sheet .bigbtn').click();await new Promise(r=>setTimeout(r,30));return !!document.querySelector('.gov .apg')&&!!document.querySelector('#sheet #sv')}"), 'صفحة الرأس تبقى تحت النموذج'
    app.wait_for_timeout(450); assert _ghosts(app) == 0
    assert app.evaluate("async()=>{closeSheet();await new Promise(r=>setTimeout(r,70));return !!document.querySelector('.gov #sv')&&!!document.querySelector('#sheet .apg')}"), 'الرجوع يبيّن الصفحة تحت النموذج'
    app.wait_for_timeout(400); assert _ghosts(app) == 0
    app.evaluate("()=>closeSheet()"); app.wait_for_timeout(400)
    assert _ghosts(app) == 0 and not app.is_visible('#ov')


def test_live_motion(app):
    """الحركة: القيم صحيحة من أول لحظة، تشتغل مع الفتح مهوب مع تحديث البيانات، وما يبقى منها شي، وتقليل الحركة يوقفها"""
    X = lambda i, a: ['expenses', f'm{i}', {'date': '2026-12-0%d' % i, 'desc': f'علف {i}', 'amount': a, 'payer': 'box', 'category': 'أعلاف', 'createdAt': i}]
    N = "document.querySelector('#hView').getAnimations({subtree:true}).length"
    seed(app, FLOCK + [X(1, 100), X(2, 250)]); app.wait_for_timeout(2100)
    app.evaluate("()=>setSec('home')"); app.wait_for_timeout(2100)
    assert app.evaluate("()=>{setSec('fin');roll(document.querySelector('#tExp'));return document.querySelector('#tExp').textContent}") == '350'
    assert app.evaluate("()=>document.querySelectorAll('.rol').length") > 0
    app.locator('.tabs [data-t=sum]').click(); assert app.evaluate("()=>S.tab") == 'sum'
    app.locator('.tabs [data-t=exp]').click(); app.wait_for_timeout(2100)
    clean = lambda: app.evaluate("()=>[document.querySelectorAll('.rol,.gldi,.gld').length,document.querySelectorAll('#view .fresh').length]")
    assert clean() == [0, 0]
    # عملية جديدة: هي بس اللي تلمع، والمجموع يتحرك
    seed(app, [X(3, 50)]); assert clean()[1] == 1 and 'علف 3' in app.inner_text('#view .fresh') and app.evaluate("()=>document.querySelector('#tExp').textContent") == '400'
    app.wait_for_timeout(1300); assert app.evaluate("()=>document.querySelectorAll('.rol').length") == 0
    app.evaluate("()=>setSec('flock')"); app.wait_for_timeout(2100)
    # الوسوم ما لها حركة خاصة فيها
    assert app.evaluate("()=>{setSec('home');setSec('flock');const h=[...document.querySelectorAll('#hView .gtag')];openAnimalPage('f1');h.push(document.querySelector('#sheet .htg'));return h.length>1&&h.every(t=>!t.getAnimations().length)}")
    app.evaluate("()=>closeSheet()"); app.wait_for_timeout(2100)
    assert app.evaluate("()=>{renderHerd();return " + N + "}") == 0
    app.emulate_media(reduced_motion='reduce'); app.evaluate("()=>setSec('fin')"); assert app.evaluate("()=>document.querySelectorAll('.rol,.gldi').length") == 0


def test_back_button_leaves_inner_page(app):
    """زر الرجوع في صفحة داخلية يرجّع للي قبلها ولنفس مكان النزول، وما يطلع من التطبيق"""
    seed(app, FLOCK); app.evaluate("()=>{document.querySelector('#hView').style.minHeight='3000px';setSec('more')}"); app.wait_for_timeout(400)
    app.evaluate("()=>window.scrollTo(0,300)"); app.evaluate("()=>openCat2('rep')"); app.wait_for_timeout(400)
    assert app.evaluate("()=>HS.cat==='x:rep'&&scrollY===0")
    app.evaluate("()=>openNotes()"); app.wait_for_timeout(400)
    app.go_back(); app.wait_for_timeout(400); assert app.evaluate("()=>HS.cat==='x:rep'") and not app.is_visible('#ov')
    app.go_back(); app.wait_for_timeout(400); assert app.evaluate("()=>!HS.cat&&HS.page==='more'&&Math.abs(scrollY-300)<2")
    app.evaluate("()=>openCat2('rep')"); app.wait_for_timeout(400)
    w = app.evaluate("()=>{leaveCat();document.getAnimations().forEach(a=>{a.pause();a.currentTime=60});return [document.documentElement.scrollWidth-innerWidth,document.querySelector('#bnav').getBoundingClientRect().left,innerWidth-document.querySelector('#bnav').getBoundingClientRect().right]}")
    assert w[0] <= 0 and abs(w[1] - w[2]) < 2, w
    app.evaluate("()=>document.getAnimations().forEach(a=>a.finish())"); app.wait_for_timeout(400)
    app.evaluate("()=>openCat2('rep')"); app.wait_for_timeout(400); app.click('#herd .tbk'); app.wait_for_timeout(400)
    assert app.evaluate("()=>!HS.cat&&!(history.state&&history.state.hc)") and _ghosts(app) == 0


def test_reduced_motion_fades(app):
    app.emulate_media(reduced_motion='reduce'); seed(app, FLOCK)
    k = app.evaluate("()=>{openAnimalPage('f1');return document.querySelector('#sheet').getAnimations().map(a=>Object.keys(a.effect.getKeyframes()[0]).join())}")
    assert k and 'opacity' in k[0] and 'transform' not in k[0]


def test_back_is_on_the_right(app):
    """التطبيق عربي: الرجوع والإلغاء والإغلاق دايم على اليمين"""
    app.set_viewport_size({'width': 393, 'height': 852}); seed(app, FLOCK); app.evaluate("()=>setSec('home')"); right = lambda sel: app.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return innerWidth-r.right<40&&r.left>innerWidth/2}", sel)
    for cat in ('x:rep', 'x:store', 'push'):
        app.evaluate("c=>c.startsWith('x:')?openCat2(c.slice(2)):openCat(c)", cat); app.wait_for_timeout(420)
        assert right('#herd .tbk'), cat
        assert app.evaluate("()=>document.querySelector('#hBell').getBoundingClientRect().right<innerWidth/2")
    app.evaluate("()=>openAnimalPage('f1')"); app.wait_for_timeout(420); assert right('#sheet .hbar [aria-label=رجوع]')
    app.click('#sheet .hbar [aria-label="خيارات الرأس"]'); app.wait_for_timeout(420); assert right('.lsw:not(.bye) .lsx'); app.click('.lsw:not(.bye) .lsx')
    app.evaluate("()=>openHealth(['f1'])"); app.wait_for_timeout(420); assert right('#sheet .shh .x')


def test_health_kinds_fit_and_not_cut(app):
    """أنواع السجل الصحي تطلع كاملة تحت العنوان، والزر يفتح نفس النوع"""
    app.set_viewport_size({'width': 375, 'height': 800}); seed(app, FLOCK); app.evaluate("()=>{setSec('home');openCat('vacc')}"); app.wait_for_timeout(500)
    m = app.evaluate("()=>{const b=[...document.querySelectorAll('.hsg .chip')],t=document.querySelector('#herd .topbar').getBoundingClientRect().bottom;return {n:b.length,top:Math.min(...b.map(x=>x.getBoundingClientRect().top))-t,cut:b.some(x=>x.scrollWidth>x.clientWidth+1),l:b.at(-1).getBoundingClientRect().left,y:getComputedStyle(document.querySelector('#herd .wrap')).overflowX}}")
    assert m['n'] == 6 and m['top'] >= 4 and not m['cut'] and m['l'] >= 16 and m['y'] == 'visible', m
    app.locator('.hsg .chip', has_text='علاج').click(); app.locator('#hView .bigbtn').first.click(); app.wait_for_timeout(450)
    assert 'علاج' in app.inner_text('#sheet #kdF')


MSG = """جدري
كامل القطيع
تاريخ2026/12/6
قيمة التطعيمة 60 ريال


جرب
كامل القطيع
تاريخ2026/12/6

قيمة التطعيمة70 ريال
ابو رمح
كامل القطيع
2026/12/20
قيمة التحصينة200

جرب
كامل القطيع
2026/12/20
قيمة التحصينة 70
تبي تحط ماركة الادوية
الجرب الابرة الصينية
ابو رمح مدري
جدري مدري"""


def test_paste_many_vaccinations(app):
    """رسالة واتساب فيها 4 تطعيمات تنحفظ دفعة وحدة، وكل واحد له تاريخه ومصروفه"""
    seed(app, FLOCK); app.evaluate("()=>openSmart()"); app.wait_for_timeout(400)
    app.fill('#sheet #tx', MSG.replace('2026/', '2025/')); app.click('#sheet #go'); app.wait_for_timeout(500)
    assert app.locator('#sheet .brec').count() == 4
    app.click('#sheet #sv'); assert 'الدافع' in app.inner_text('#sheet #er'); assert store(app, 'health') == []
    app.click('#sheet #pyF'); app.locator('.lsw:not(.bye) .lsr').first.click(); app.wait_for_timeout(300)
    app.click('#sheet #sv'); app.wait_for_timeout(600)
    h = sorted(store(app, 'health'), key=lambda x: x['createdAt'])
    assert [(x['name'], x['date'], x['cost'], x['note']) for x in h] == [('الجدري', '2025-12-06', 60, ''), ('جرب', '2025-12-06', 70, 'الابرة الصينية'), ('أبو رمح (الكفت)', '2025-12-20', 200, ''), ('جرب', '2025-12-20', 70, 'الابرة الصينية')], h
    assert all(x['target'] == {'t': 'all'} and x['kind'] == 'تطعيم' for x in h)
    e = store(app, 'expenses'); assert sorted(x['amount'] for x in e) == [60, 70, 70, 200] and {x['healthId'] for x in e} == {x['id'] for x in h}
    app.evaluate("()=>openSmart()"); app.wait_for_timeout(400); app.fill('#sheet #tx', MSG.replace('2026/', '2025/')); app.click('#sheet #go'); app.wait_for_timeout(500)
    assert app.locator('#sheet .brec .hint.warn').count() == 4, 'ينبه إنها مسجلة من قبل'


def test_batch_by_hand(app):
    seed(app, FLOCK); app.evaluate("()=>openBatch()"); app.wait_for_timeout(400)
    app.click('#sheet #nm_b1F'); _row(app, 'الجدري'); app.click('#sheet #sv'); assert 'سجل 2' in app.inner_text('#sheet #er')
    app.click('#sheet #nm_b2F'); _row(app, 'الجدري'); app.click('#sheet #sv'); assert 'مكرر' in app.inner_text('#sheet #er')
    app.locator('#sheet .brec .medx').nth(1).click(); app.click('#sheet #sv'); app.wait_for_timeout(500)
    assert [x['name'] for x in store(app, 'health')] == ['الجدري']


def test_one_identity(app):
    """القوائم دايم من تحت، والنماذج دايم شاشة كاملة بعنوان بالنص، وما فيه إيموجي في الواجهة"""
    app.set_viewport_size({'width': 393, 'height': 852}); seed(app, FLOCK + PHARM)
    app.evaluate("()=>setSec('home')"); app.wait_for_timeout(400)
    app.click('#add'); app.wait_for_timeout(400)
    assert app.locator('.lsw:not(.bye) .lsr').count() == 8 and not app.is_visible('#ov')
    _row(app, 'تسجيل أوزان'); app.wait_for_timeout(450)
    EMO = "()=>[...document.querySelectorAll('body *')].filter(e=>!e.closest('.emo,script,style,#boot,#login')&&e.checkVisibility&&e.checkVisibility()).flatMap(e=>[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.data)).filter(t=>/[\\u{1F300}-\\u{1FAFF}]/u.test(t))"
    for js in ("openWeights()", "openHealth()", "openSick()", "openBreeding()", "openSale([])", "openAddAnimals('buy')", "openGroups()", "openNotes()", "openBatch()", "openSmart()", "openForm('exp')", "openFarmSettings()", "openPColors()", "openReconcile()", "openBell()"):
        app.evaluate("j=>{closeSheet();window.eval(j)}", js); app.wait_for_timeout(420)
        g = app.evaluate("()=>{const s=document.querySelector('#sheet'),h=s.querySelector('.shh h3'),b=s.querySelector('.shh .x'),r=h.getBoundingClientRect(),x=b.getBoundingClientRect();return [s.dataset.full,Math.abs((r.left+r.right)/2-innerWidth/2)<3,innerWidth-x.right<30,s.scrollWidth<=s.clientWidth]}")
        assert g == ['1', True, True, True], (js, g)
        # أول شي تحت العنوان ما يتغطى فيه
        gap = app.evaluate("()=>{const h=document.querySelector('#sheet .shh'),n=h.nextElementSibling;return n?n.getBoundingClientRect().top-h.getBoundingClientRect().bottom:9}")
        assert gap >= 0, (js, gap)
        assert app.evaluate(EMO) == [], js
    app.evaluate("()=>closeSheet()"); app.wait_for_timeout(350)
    for js in ("setSec('home')", "openCat('vacc')", "openCat2('more')", "openCat2('rep')", "openCat2('store')", "setSec('more')", "setSec('fin')", "setSec('flock')"):
        app.evaluate("j=>{window.eval(j)}", js); app.wait_for_timeout(380); assert app.evaluate(EMO) == [], js


def test_top_never_blurred(app):
    """شروط الآيفون عشان ما يغبّش العنوان: ما فيه black-translucent، وشريط ثابت مصمت بعرض الشاشة فوق كل شي"""
    assert app.locator('meta[name="apple-mobile-web-app-status-bar-style"]').get_attribute('content') == 'default'
    app.set_viewport_size({'width': 393, 'height': 852}); seed(app, FLOCK)
    app.evaluate("()=>{Object.defineProperty(navigator,'standalone',{value:true,configurable:true});applyFs()}")
    STRIP = """()=>{const s=document.querySelector('#sbar'),c=getComputedStyle(s),r=s.getBoundingClientRect();s.style.pointerEvents='auto';
      const top=document.elementFromPoint(innerWidth/2,4)===s;s.style.pointerEvents='';
      return [c.position,c.visibility,+c.opacity,/^rgb\\(/.test(c.backgroundColor),r.top===0&&r.width>=innerWidth*.95&&r.height>10,top]}"""
    ok = ['fixed', 'visible', 1, True, True, True]
    for js in ("setSec('home')", "openCat('vacc')", "openHealth()", "closeSheet();herdAddMenu()", "setSec('fin')"):
        app.evaluate("j=>{window.eval(j)}", js); app.wait_for_timeout(420); assert app.evaluate(STRIP) == ok, js
    app.keyboard.press('Escape'); app.reload(); app.wait_for_timeout(500); assert app.evaluate(STRIP) == ok, 'شاشة الدخول'


def test_header_spacing_by_install(app):
    """التركيب الجديد: العنوان ملاصق للساعة. القديم: ينزل تحت منطقة التغبيش"""
    app.set_viewport_size({'width': 393, 'height': 852}); seed(app, FLOCK)
    app.evaluate("()=>{Object.defineProperty(navigator,'standalone',{value:true,configurable:true});applyFs();setSec('home')}")
    app.wait_for_timeout(400); T = "()=>[...document.querySelectorAll('.topbar')].flatMap(x=>[...x.querySelectorAll('button')]).find(x=>x.offsetHeight).getBoundingClientRect().top"
    assert 5 < app.evaluate(T) < 12
    app.context.new_cdp_session(app).send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': 62}})
    app.evaluate("()=>applyFs()"); app.wait_for_timeout(300); assert 76 <= app.evaluate(T) <= 80
    app.evaluate("()=>openHealth()"); app.wait_for_timeout(450)
    assert 76 <= app.evaluate("()=>document.querySelector('#sheet .shh .x').getBoundingClientRect().top") <= 80
    app.evaluate("()=>{closeSheet();openAnimalPage('f1')}"); app.wait_for_timeout(700)
    assert 76 <= app.evaluate("()=>document.querySelector('#sheet .hbar .glass').getBoundingClientRect().top") <= 80


def test_head_page_like_snap(app):
    """الصورة ثابتة فوق، والأزرار ما تتحرك، والاسم يطلع بالشريط لما ينزل، والسحب لتحت يكبّر الصورة"""
    app.set_viewport_size({'width': 393, 'height': 852}); seed(app, FLOCK)
    app.evaluate("""async()=>{const c=document.createElement('canvas');c.width=300;c.height=450;const x=c.getContext('2d');x.fillStyle='rgb(200,40,40)';x.fillRect(0,0,300,450);
      await commit([['animals','m1',{photo:c.toDataURL('image/png')},true]]);openAnimalPage('m1')}"""); app.wait_for_timeout(700)
    R = "s=>{const r=document.querySelector('#sheet '+s).getBoundingClientRect();return [Math.round(r.top),Math.round(r.height),Math.round(r.width)]}"
    r = lambda s: app.evaluate(R, s)
    on = lambda: app.evaluate("()=>document.querySelector('#sheet .snb').classList.contains('on')")
    strip = lambda: app.evaluate("()=>getComputedStyle(document.querySelector('#sbar')).backgroundColor")
    assert app.evaluate("()=>getComputedStyle(document.querySelector('#sheet .snx h2')).color") == 'rgb(255, 255, 255)'
    app.wait_for_function("()=>!document.querySelector('#sheet').getAnimations({subtree:true}).length")   # نقيس بعد ما تهدا الحركة
    assert len({b['y'] for b in [x.bounding_box() for x in app.locator('#sheet .snq').all()]}) == 1, 'الأزرار على خط واحد'
    top, h, w = r('.snp'); back = r('.hbar [aria-label=رجوع]'); assert top == 0 and w == 393 and not on() and strip() == 'rgb(200, 40, 40)'
    app.evaluate("()=>{document.querySelector('#sheet').scrollTop=120}"); app.wait_for_timeout(250)
    assert r('.snp')[0] == 0 and r('.hbar [aria-label=رجوع]') == back and not on()
    app.evaluate("()=>{document.querySelector('#sheet').scrollTop=9999}"); app.wait_for_timeout(350)
    assert on() and r('.hbar [aria-label=رجوع]') == back and app.evaluate("()=>getComputedStyle(document.querySelector('#sheet .snt')).opacity") == '1' and strip() != 'rgb(200, 40, 40)'
    app.evaluate("()=>{document.querySelector('#sheet').scrollTop=0}"); app.wait_for_timeout(350); assert not on() and r('.snp')[1] == h
    PULL = """d=>{const t=document.querySelector('#sheet .snp'),ev=(n,y)=>{const o=new Touch({identifier:1,target:t,clientX:200,clientY:y});t.dispatchEvent(new TouchEvent(n,{bubbles:true,cancelable:true,touches:n==='touchend'?[]:[o],changedTouches:[o]}))};
      ev('touchstart',200);ev('touchmove',210);ev('touchmove',200+d);ev('touchend',200+d)}"""
    app.evaluate(PULL, 30); app.wait_for_timeout(450); assert r('.snp')[1] == h, 'سحبة خفيفة ترجع'
    app.evaluate(PULL, 220); app.wait_for_timeout(450); assert r('.snp')[1] > h + 100
    app.click('#sheet .snp', position={'x': 200, 'y': 200}); app.wait_for_timeout(450); assert r('.snp')[1] == h
    app.click('#sheet .hbar [aria-label="خيارات الرأس"]'); _row(app, 'حذف الصورة'); app.click('.dlg:not(.bye) .dlgy'); app.wait_for_timeout(500)
    assert app.evaluate("()=>aById('m1').photo") == '' and app.locator('#sheet .snp img').count() == 0
    app.locator('#sheet .snav .snq', has_text='الأوزان').click(); app.wait_for_timeout(400)
    assert app.locator('#sheet .snav [aria-pressed=true]').inner_text() == 'الأوزان' and app.locator('#sheet .snav .snq').count() == 7
    app.click('#sheet .bigbtn'); app.wait_for_timeout(500); app.evaluate("()=>closeSheet()"); app.wait_for_timeout(500)
    assert app.locator('#sheet .snav [aria-pressed=true]').inner_text() == 'الأوزان'


def test_alerts_grouped(app):
    """التنبيهات أقسام، والمتشابه 3 وفوق يتجمع في صف واحد ينفتح، واللي داخله يفتح نموذجه"""
    ago = "n=>{const d=new Date();d.setDate(d.getDate()-n);return d.toISOString().slice(0,10)}"
    old, late = app.evaluate(ago, 80), app.evaluate(ago, 3)
    seed(app, [['animals', f'k{i}', {'tag': str(i), 'sex': 'أنثى', 'breed': 'نعيمي', 'status': 'موجود', 'birth': old}] for i in range(4)]
         + [['health', 'v1', {'date': old, 'kind': 'تطعيم', 'name': 'الجدري', 'target': {'t': 'all'}, 'next': late}]])
    app.evaluate("()=>openBell()"); app.wait_for_timeout(450)
    assert 'متأخر' in app.locator('#sheet .alh').first.inner_text()
    r = app.locator('#sheet .grpd'); assert r.count() == 1 and '4 رؤوس' in r.inner_text()
    assert app.locator('#sheet .alg .al:visible').count() == 0
    r.click(); assert app.locator('#sheet .alg .al:visible').count() == 4
    app.locator('#sheet .alg .al').first.click(); app.wait_for_timeout(500)
    assert 'فطام' in app.inner_text('.dlg:not(.bye)')  # كان السؤال يختفي لحاله بعد إغلاق الجرس
    app.click('.dlg:not(.bye) .dlgy'); app.wait_for_timeout(300)
    assert sum(1 for a in store(app, 'animals') if a.get('weanedAt')) == 1


def test_status_colors_and_header_level(app):
    """المتأخر أحمر مو أخضر، ورأس كل الصفحات على نفس المستوى، وما فيه زر عائم غير +"""
    old = app.evaluate("()=>{const d=new Date();d.setDate(d.getDate()-80);return d.toISOString().slice(0,10)}")
    seed(app, FLOCK + [['animals', 'kk', {'tag': '77', 'sex': 'أنثى', 'breed': 'نعيمي', 'status': 'موجود', 'birth': old}]])
    app.evaluate("()=>setSec('flock')"); app.wait_for_timeout(400)
    c = app.evaluate("()=>getComputedStyle([...document.querySelectorAll('.kst.bad')].find(x=>x.textContent==='فطام متأخر')).color.match(/\\d+/g).map(Number)")
    assert c[0] > c[1] * 2, c
    assert app.locator('.micfab').count() == 0
    tops = {}
    for js in ("openGroups()", "openFarmSettings()", "openHealth()", "openBell()", "openAppearance()", "openForm('exp')"):
        app.evaluate("j=>{closeSheet();window.eval(j)}", js); app.wait_for_timeout(420)
        tops[js] = app.evaluate("()=>Math.round(document.querySelector('#sheet .shh .x').getBoundingClientRect().top)")
    assert len(set(tops.values())) == 1, tops
    app.locator('#sheet .medadd', has_text='لصق من واتساب').click(); app.wait_for_timeout(500)
    assert app.locator('#sheet #tx').is_visible()

def test_finance_is_one_list(app):
    """المالية: عمليات في قائمة وحدة، سطر للعدد والمجموع، وحساب الشركاء ينفتح بضغطة"""
    seed(app, [['expenses', f'e{i}', {'date': f'2026-12-0{i+1}', 'desc': 'شعير', 'amount': 100, 'payer': 'p1', 'category': 'أعلاف', 'createdAt': i}] for i in range(3)])
    app.evaluate("()=>{setSec('fin');S.tab='exp';render()}"); app.wait_for_timeout(400)
    assert app.locator('#view .rows').count() == 1 and app.locator('#view .rows .row').count() == 3
    t = app.inner_text('#view .cntl'); assert '3 عمليات' in t and '300' in t
    assert '150' in app.inner_text('#stl') and not app.locator('#plg').is_visible()
    app.click('#pcard summary'); assert app.locator('#plg').is_visible()
    app.locator('#view .rows .main').first.click(); app.wait_for_timeout(400)
    assert app.locator('#sheet').is_visible()

def test_home_groups_and_plus_hides(app):
    """الرئيسية: كل المربعات موجودة في ثلاث مجموعات، وزر + يختفي نازل ويرجع طالع"""
    seed(app, [['animals', f'h{i}', {'tag': str(i), 'sex': 'أنثى', 'status': 'موجود', 'breed': 'نعيمي'}] for i in range(4)])
    app.evaluate("()=>setSec('home')"); app.wait_for_timeout(500)
    assert app.locator('.hsec').all_inner_texts() == ['يحتاج متابعة', 'القطيع', 'السجلات']
    n = app.evaluate("()=>[HCATS.length,document.querySelectorAll('.hcats .cat').length,new Set([...document.querySelectorAll('.hcats .cat .cl')].map(x=>x.textContent)).size]")
    assert n[0] == n[1] == n[2], n
    app.mouse.move(180, 400)
    for _ in range(4): app.mouse.wheel(0, 90); app.wait_for_timeout(80)
    app.wait_for_timeout(350); assert not app.locator('#add').is_visible()
    app.mouse.wheel(0, -60); app.wait_for_timeout(400); assert app.locator('#add').is_visible()
    app.click('#add'); app.wait_for_timeout(500); assert app.locator('.lsw:not(.bye) .lsr').count() >= 6

def test_form_fields_are_rows(app):
    """النماذج: الحقل القصير صف واحد (الاسم يمين والقيمة يسار)، والحفظ يشتغل مثل قبل"""
    app.evaluate("()=>openForm('exp')"); app.wait_for_timeout(500)
    bad = app.evaluate("""()=>[...document.querySelectorAll('#sheet .fr')].filter(x=>x.offsetParent).filter(x=>{
      const l=x.querySelector(':scope>label').getBoundingClientRect(),v=x.querySelector(':scope>.fv').getBoundingClientRect();
      return Math.abs((l.top+l.bottom)/2-(v.top+v.bottom)/2)>8||v.left>=l.left}).map(x=>x.textContent)""")
    assert app.locator('#sheet .fr:visible').count() >= 3 and bad == [], bad
    assert app.evaluate("()=>document.querySelectorAll('#sheet .fcard').length") >= 1
    app.evaluate("()=>{closeSheet();openBatch()}"); app.wait_for_timeout(500)
    n = app.locator('#sheet .brec').count(); app.click('#ad'); app.wait_for_timeout(300)
    assert app.locator('#sheet .brec').count() == n + 1
    assert app.evaluate("()=>[...document.querySelectorAll('#sheet .brec')].every(r=>r.querySelectorAll('.fr').length>=4)")

def test_smart_search_full_file(app):
    seed(app,[['animals','m1',{'tag':'14','color':'أحمر','sex':'أنثى','breed':'بربر','status':'موجود','birth':'2022-01-01','createdAt':1}],
              ['animals','k1',{'tag':'201','sex':'ذكر','status':'مباع','birth':'2024-03-01','motherId':'m1','soldAt':'2024-09-01','salePrice':900,'createdAt':2}],
              ['animals','k2',{'tag':'202','sex':'أنثى','status':'موجود','birth':'2024-03-01','motherId':'m1','createdAt':3}],
              ['breeding','b1',{'femaleId':'m1','date':'2023-10-01','status':'ولدت','birthDate':'2024-03-01','kidsTotal':2}]])
    t=app.evaluate("()=>{const p=smartPanel('١٤');return p?p.textContent:''}")
    assert 'الولادات' in t and 'توأم' in t and '#201' in t and 'السجل الكامل' in t and 'ولادة' in t
    assert app.evaluate("()=>smartPanel('999')")is None
    # راس مباع يظهر برقمه
    assert 'بِيعت' in app.evaluate("()=>smartPanel('201').textContent")

def test_bulk_ops(app):
    seed(app,[['animals',f'x{i}',{'tag':str(i),'sex':'أنثى','status':'موجود','createdAt':i}] for i in range(1,5)]
             +[['groups','g1',{'name':'حظيرة1'}]])
    app.evaluate("()=>openBulk('death')")
    app.evaluate("()=>{}")
    # نحدد الرؤوس مباشرة عبر الدوال: نفوق جماعي
    app.evaluate("""async()=>{await commit(['x1','x2'].map(i=>['animals',i,{status:'نافق',endAt:today(),endNote:'t'},true]))}""")
    assert sorted(a['id'] for a in store(app,'animals') if a['status']=='نافق')==['x1','x2']
    assert app.evaluate("()=>BULK.length")==8

def test_free_nums_milk_sire(app):
    seed(app,[['animals','m1',{'tag':'1','color':'أحمر','sex':'أنثى','status':'موجود','createdAt':1}],
              ['animals','m2',{'tag':'2','color':'أحمر','sex':'أنثى','status':'موجود','createdAt':2}],
              ['animals','r1',{'tag':'50','sex':'ذكر','status':'موجود','createdAt':3}],
              ['animals','k1',{'tag':'9','sex':'ذكر','status':'موجود','fatherId':'r1','motherId':'m1','createdAt':4}],
              ['health','h1',{'kind':'علاج','name':'د','date':'2000-01-01','wm':3,'wmEnd':'2999-01-01','wdIds':['m1'],'target':{'t':'ids','ids':['m1']}}]])
    assert app.evaluate("()=>freeNums('أحمر')").startswith('أرقام متاحة للون أحمر: 3، 4')
    assert 'تحريم الحليب' in app.evaluate("()=>smartPanel('1').textContent")
    app.evaluate("()=>sireReport()");app.wait_for_timeout(300)
    assert '#50' in app.evaluate("()=>document.body.innerText")

def test_pen_feed(app):
    seed(app,[['groups','g1',{'name':'أ','count':2,'feedG':500}],
              ['animals','a1',{'tag':'1','sex':'أنثى','status':'موجود','groupId':'g1','createdAt':1}],
              ['animals','a2',{'tag':'2','sex':'أنثى','status':'موجود','groupId':'g1','createdAt':2}]])
    assert app.evaluate("()=>penKg(H.gr[0])")==2.0
    app.evaluate("()=>commit([['animals','a2',{groupId:''},true]])");app.wait_for_timeout(300)
    assert app.evaluate("()=>penKg(H.gr[0])")==1.5
    app.evaluate("()=>{const v=feedView();return v.textContent}")

def test_smart_page_separate(app):
    seed(app,[['animals','a1',{'tag':'14','sex':'أنثى','status':'موجود','createdAt':1}]])
    t=app.evaluate("()=>{const v=smartPage();const i=v.querySelector('input');i.value='14';i.oninput();return v.textContent}")
    assert 'ملف الرأس' in t
    assert 'ss' in app.evaluate("()=>Object.keys(EXTRA)")
def test_smart_button_on_herd_home(app):
    seed(app,[['animals','a1',{'tag':'14','sex':'أنثى','status':'موجود','createdAt':1}]])
    app.evaluate("()=>setSec('herd')");app.wait_for_timeout(800)
    b=[x for x in app.query_selector_all('.bigbtn') if 'البحث الذكي' in x.inner_text()]
    assert len(b)==1
    b[0].click();app.wait_for_timeout(600)
    app.fill('input[type=search]','14');app.wait_for_timeout(300)
    assert 'ملف الرأس' in app.evaluate("()=>document.body.innerText")

def test_flock_filter_sheet(app):
    old = '2023-01-01'; young = __import__('datetime').date.today().replace(day=1).isoformat()
    seed(app, [['animals', 'f1', {'tag': '5', 'color': 'أحمر', 'sex': 'أنثى', 'breed': 'نعيمي', 'species': 'غنم', 'status': 'موجود', 'birth': old, 'createdAt': 1}],
               ['animals', 'f2', {'tag': '12', 'color': 'أخضر', 'sex': 'ذكر', 'breed': 'بربر', 'species': 'غنم', 'status': 'موجود', 'birth': young, 'createdAt': 2}],
               ['animals', 'f3', {'tag': '30', 'color': 'أحمر', 'sex': 'أنثى', 'breed': 'نعيمي', 'species': 'غنم', 'status': 'موجود', 'createdAt': 3, 'adhi': True}],
               ['breeding', 'b1', {'femaleId': 'f1', 'status': 'حامل', 'date': '2026-01-01', 'expected': '2999-01-01'}]])
    app.evaluate("()=>{HS.hf=null;setSec('flock')}"); app.wait_for_timeout(300)
    tags = lambda: app.evaluate("()=>[...document.querySelectorAll('#hView .gtag')].map(e=>e.textContent.trim())")
    assert tags()[:3] == ['5', '12', '30']
    app.locator('#hView .gfb').click(); app.wait_for_timeout(300)
    assert app.locator('#sheet h3').inner_text() == 'تصفية'
    # نافذة من تحت فوق الصفحة، مو صفحة جديدة (الجوال)
    assert app.evaluate("()=>!document.querySelector('#sheet').dataset.full&&document.querySelector('#sheet').getBoundingClientRect().top>40&&!!document.querySelector('#hView .gtag')")
    for t in ['نطاق الأرقام', 'السن', 'لون الوسم', 'السلالة', 'المجموعة', 'الفطام', 'الأضاحي', 'ترتيب حسب العمر']:
        assert app.locator('#sheet .fgrp > label', has_text=t).count() == 1, t
    # من الأصغر للأكبر: الصغير أول، واللي بدون تاريخ ميلاد آخر شي
    app.locator('#sheet .chip', has_text='من الأصغر إلى الأكبر').click()
    assert 'عرض' in app.inner_text('#hfGo')
    app.click('#hfGo'); app.wait_for_timeout(300)
    assert tags()[:3] == ['12', '5', '30']
    assert '(1)' in app.inner_text('#hView .gfb')
    # الدافع، ونطاق الأرقام، والأضاحي المعلّمة وبالعمر
    f = "(x)=>hfApply(H.an,{...HF0(),...x},'').map(a=>a.tag)"
    assert app.evaluate(f, {'set': 'push'}) == ['5']
    assert app.evaluate(f, {'from': '10', 'to': '40'}) == ['12', '30']
    assert app.evaluate(f, {'adh': 'mark'}) == ['30']
    assert app.evaluate(f, {'adh': 'yes'}) == ['5']
    assert app.evaluate(f, {'wean': 'no'}) == ['12']
    assert app.evaluate(f, {'col': 'أحمر', 'breed': 'نعيمي'}) == ['5', '30']
    assert app.evaluate(f, {'age': 'بهم'}) == ['12']
    # إعادة ضبط
    app.locator('#hView .gfb').click(); app.wait_for_timeout(300); app.click('#hfRs'); app.wait_for_timeout(300)
    assert tags()[:3] == ['5', '12', '30'] and '(' not in app.inner_text('#hView .gfb')

def test_mark_adhi_from_bulk(app):
    seed(app, [['animals', 'x1', {'tag': '1', 'sex': 'ذكر', 'status': 'موجود', 'createdAt': 1}]])
    app.evaluate("async()=>{await commit([['animals','x1',{adhi:true},true]])}"); app.wait_for_timeout(200)
    assert store(app, 'animals')[0]['adhi'] is True
    app.evaluate("()=>openAnimalPage('x1')"); app.wait_for_timeout(400)
    assert 'معلّم أضحية' in app.inner_text('#sheet')

def test_share_cancel_is_silent(app):
    # قفل نافذة المشاركة بالآيفون يرفض بـ AbortError: ما يطلع خطأ للمستخدم
    stub = """(name)=>{Object.defineProperty(navigator,'canShare',{value:()=>true,configurable:true});
      Object.defineProperty(navigator,'share',{value:()=>Promise.reject(new DOMException('Abort due to cancellation of share.',name)),configurable:true})}"""
    app.evaluate(stub, 'AbortError')
    assert app.evaluate("async()=>await saveFile(new Blob(['x']),'a.xlsx')") is False
    app.evaluate("()=>{Promise.reject(new DOMException('Abort due to cancellation of share.','AbortError'))}")
    app.wait_for_timeout(300)
    assert app.locator('#fatal').count() == 0
    # خطأ حقيقي يوصل للي نادى الدالة
    app.evaluate(stub, 'DataError')
    assert app.evaluate("async()=>{try{await saveFile(new Blob(['x']),'a.xlsx');return 'ok'}catch(e){return e.name}}") == 'DataError'

def test_group_page_filter(app):
    young = __import__('datetime').date.today().replace(day=1).isoformat()
    seed(app, [['animals', 'l1', {'tag': '3', 'sex': 'ذكر', 'status': 'موجود', 'birth': young, 'createdAt': 1}],
               ['animals', 'l2', {'tag': '4', 'sex': 'أنثى', 'status': 'موجود', 'birth': young, 'createdAt': 2, 'adhi': True}],
               ['animals', 'l3', {'tag': '9', 'sex': 'أنثى', 'status': 'موجود', 'birth': young, 'createdAt': 3, 'weanedAt': young}]])
    app.evaluate("()=>{setSec('home');openCat('lamb')}"); app.wait_for_timeout(400)
    tags = lambda: app.evaluate("()=>[...document.querySelectorAll('#hView .gtag')].map(e=>e.textContent.trim())")
    assert tags() == ['3', '4', '9']
    app.locator('#hView .cfb').click(); app.wait_for_timeout(300)
    assert app.evaluate("()=>!document.querySelector('#sheet').dataset.full")
    for t in ['الجنس', 'ترتيب حسب العمر', 'الأضاحي', 'الفطام']:
        assert app.locator('#sheet .fgrp > label', has_text=t).count() == 1, t
    app.locator('#sheet .chip', has_text='الإناث').click()
    assert app.inner_text('#cfGo') == 'عرض رأسين'
    app.click('#cfGo'); app.wait_for_timeout(300)
    assert tags() == ['4', '9'] and '(1)' in app.inner_text('#hView .cfb')
    assert app.evaluate("()=>cfApply(H.an,{sex:'all',ord:'tag',adh:'mark',wean:'all'}).map(a=>a.tag)") == ['4']
    assert app.evaluate("()=>cfApply(H.an,{sex:'all',ord:'tag',adh:'all',wean:'yes'}).map(a=>a.tag)") == ['9']
    app.locator('#hView .cfb').click(); app.wait_for_timeout(300); app.click('#cfRs'); app.wait_for_timeout(300)
    assert tags() == ['3', '4', '9']

def test_detailed_bill(app):
    """عملية مفصلة: فاتورة وحدة فيها كم بند، كل بند مصروف بتصنيفه، وتطلع سطر واحد في القائمة"""
    app.evaluate("()=>{setSec('fin');S.tab='exp';render();openForm('exp')}"); app.wait_for_timeout(400)
    app.click('#sheet #billb'); app.wait_for_timeout(450)
    assert app.inner_text('#sheet .shh h3') == 'عملية مفصلة'
    assert app.evaluate("()=>!document.querySelector('#sheet').dataset.full")   # نافذة من تحت، مو صفحة جديدة
    app.click('#sheet #bwF'); _row(app, 'ناصر'); app.click('.lsw:not(.bye) .save'); app.wait_for_timeout(200)
    app.click('#sheet #bpx'); app.fill('#sheet #bpt', '1100 راتب\n2340 مكعب\n٥٠٠ واصل علف من ابو زيد\n564 تمر'); app.click('#sheet #bpg')
    assert app.locator('#sheet .bln').count() == 4 and '4,504' in app.inner_text('#sheet #btot')
    # بند فيه بيان بدون مبلغ ما ينحفظ
    app.click('#sheet #bad'); app.locator('#sheet .bln').last.locator('input').first.fill('ماء')
    app.click('#sheet #bsv'); app.wait_for_timeout(200)
    assert 'بند 5' in app.inner_text('#sheet #ber') and store(app, 'expenses') == []
    app.locator('#sheet .bln').last.locator('.medx').click()
    app.click('#sheet #bsv'); app.wait_for_timeout(400)
    ex = store(app, 'expenses')
    assert len(ex) == 4 and sum(e['amount'] for e in ex) == 4504 and len({e['bill'] for e in ex}) == 1
    assert {e['payer'] for e in ex} == {'p1'} and not any('grp' in e for e in ex)
    cat = {e['desc']: e['category'] for e in ex}
    assert cat['راتب'] == 'رواتب' and cat['مكعب'] == 'أعلاف' and cat['واصل علف من ابو زيد'] == 'أعلاف' and cat['تمر'] == 'أخرى'
    # المجاميع ما تتكرر، والقائمة فيها سطر واحد
    assert app.evaluate("()=>calc().te") == 4504 and app.evaluate("()=>summaryData().cat['رواتب'].p1") == 1100
    app.evaluate("()=>{S.tab='exp';render()}"); app.wait_for_timeout(300)
    assert app.locator('#view .rows .row').count() == 1
    t = app.inner_text('#view .cntl'); assert 'عملية واحدة' in t and '4,504' in t
    assert '4 بنود' in app.inner_text('#view .rows .row')
    app.locator('#view .rows .main').first.click(); app.wait_for_timeout(400)
    assert app.locator('#sheet .bitems .dr').count() == 4 and '4,504' in app.inner_text('#sheet .dhead')
    # التعديل يكتب الفاتورة من جديد بنفس الرقم وبدون بقايا
    app.locator('#sheet .bigbtn', has_text='تعديل').click(); app.wait_for_timeout(450)
    assert app.locator('#sheet .bln').count() == 4
    app.locator('#sheet .bln').first.locator('input').nth(1).fill('1200'); app.click('#sheet #bsv'); app.wait_for_timeout(400)
    ex2 = store(app, 'expenses')
    assert len(ex2) == 4 and sum(e['amount'] for e in ex2) == 4604 and {e['bill'] for e in ex2} == {ex[0]['bill']}
    # الحذف يشيل البنود كلها
    app.evaluate("(b)=>{openBillActions(b)}", ex[0]['bill']); app.wait_for_timeout(300)
    _row(app, 'حذف'); app.wait_for_timeout(200); app.click('.dlgy'); app.wait_for_timeout(300)
    assert store(app, 'expenses') == []

def test_detailed_bill_two_partners(app):
    """البند اللي دفعه الشريكين يتقسم حسب الحصص، وكل بند دفعة مشتركة لحاله"""
    app.evaluate("()=>openBill()"); app.wait_for_timeout(400)
    app.click('#sheet #bwF'); _row(app, 'ناصر'); _row(app, 'عبدالعزيز'); app.click('.lsw:not(.bye) .save'); app.wait_for_timeout(200)
    ls = app.locator('#sheet .bln')
    ls.nth(0).locator('input').nth(0).fill('راتب'); ls.nth(0).locator('input').nth(1).fill('1000')
    ls.nth(1).locator('input').nth(0).fill('شعير'); ls.nth(1).locator('input').nth(1).fill('300')
    assert 'ناصر 650' in app.inner_text('#sheet #btot')
    app.click('#sheet #bsv'); app.wait_for_timeout(400)
    ex = store(app, 'expenses')
    assert sorted(e['amount'] for e in ex) == [150, 150, 500, 500] and len({e['grp'] for e in ex}) == 2 and len({e['bill'] for e in ex}) == 1
    app.evaluate("()=>{setSec('fin');S.tab='box';render()}"); app.evaluate("()=>{S.tab='sum';render()}"); app.wait_for_timeout(200)
    assert app.evaluate("()=>calc().P.p1") == 650

def test_single_owner_finance(app):
    """مراح فيه شخص واحد: الكلام بلسانه (جيبي/الصندوق)، الملخص بدون حصص، وبطاقة الصافي فوق"""
    app.evaluate("""()=>{setFarm({id:'f1',name:'مراح',members:{p1:{name:'سعد',order:1,share:100}}});}""")
    seed(app, [['expenses', 'e1', {'date': '2026-12-01', 'desc': 'شعير', 'amount': 300, 'payer': 'p1', 'category': 'أعلاف', 'createdAt': 1}],
               ['expenses', 'e2', {'date': '2026-12-02', 'desc': 'علاج', 'amount': 100, 'payer': 'box', 'category': 'علاجات وبيطري', 'createdAt': 2}],
               ['income', 'i1', {'date': '2026-12-03', 'desc': 'بيع', 'amount': 1000, 'payer': 'box', 'createdAt': 3}],
               ['withdrawals', 'w1', {'date': '2026-12-04', 'desc': '', 'amount': 200, 'payer': 'p1', 'createdAt': 4}]])
    app.evaluate("()=>{setSec('fin');S.tab='exp';render()}"); app.wait_for_timeout(400)
    assert not app.locator('#pcard').is_visible()
    assert app.inner_text('#tNetL') == 'الصافي: ربح' and app.inner_text('#tNet') == '600'
    chips = app.locator('#view .chips .chip').all_inner_texts(); assert chips == ['الكل', 'من مالي الخاص', 'من الصندوق'], chips
    t = app.inner_text('#view .rows'); assert 'سعد' not in t and 'من مالي الخاص' in t
    app.evaluate("()=>{S.tab='sum';render()}"); app.wait_for_timeout(300)
    s = app.inner_text('#view .pc3'); assert app.locator('#view .pc3 .pc').count() == 2
    assert 'دفعتُ منه' in s and '300' in s and 'سحبتُ إليه' in s and '200' in s and 'الرصيد الحالي' in s and '700' in s, s
    assert 'سعد' not in app.inner_text('#view') and 'التسوية' not in app.inner_text('#view')
    app.evaluate("()=>openForm('exp')"); app.wait_for_timeout(400)
    assert app.inner_text('#whol') == 'مصدر الدفع'
    app.locator('#kindrow button[data-k="wd"]').click(); app.wait_for_timeout(100)
    assert app.inner_text('#kindrow button[data-k="wd"]') == 'سحب شخصي' and not app.locator('#whoF').is_visible()
    assert 'مالي الخاص' in app.inner_text('#ahint')
    app.fill('#amt', '50'); app.click('#save'); app.wait_for_timeout(400)
    w = [x for x in store(app, 'withdrawals') if x['amount'] == 50]; assert len(w) == 1 and w[0]['payer'] == 'p1'

def test_partner_farm_keeps_split_and_gets_net(app):
    """مراح الشركاء ما تغير: حساب الشركاء والأسماء، وزادت بطاقة الصافي"""
    seed(app, [['expenses', 'e1', {'date': '2026-12-01', 'desc': 'شعير', 'amount': 500, 'payer': 'p1', 'category': 'أعلاف', 'createdAt': 1}]])
    app.evaluate("()=>{setSec('fin');S.tab='sum';render()}"); app.wait_for_timeout(400)
    assert app.inner_text('#tNetL') == 'الصافي: خسارة' and app.inner_text('#tNet') == '−500'
    assert app.locator('#view .pc3 .pc').count() == 3 and 'ناصر' in app.inner_text('#view .pc3')
    app.evaluate("()=>openForm('exp')"); app.wait_for_timeout(400)
    assert app.inner_text('#whol').startswith('الدافع')

def test_motion_flair(app):
    """1.5.x: خط رصيد الصندوق، العدّاد، علامة الحفظ، حبة الشريط السفلي. عرض فقط"""
    seed(app,ANIMALS+[['income','i1',{'date':'2026-06-10','desc':'بيع','amount':4000,'payer':'box','createdAt':1}],
                      ['expenses','e1',{'date':'2026-07-10','desc':'علف','amount':2500,'payer':'box','createdAt':2}],
                      ['health','h1',{'kind':'تطعيم','name':'الجدري','date':'2026-01-02','target':{'t':'all'},'next':'2099-01-01','createdAt':3}]])
    app.evaluate("()=>setSec('fin')"); app.wait_for_timeout(300)
    assert app.evaluate("()=>!!document.querySelector('#fin .cash svg.spk .sln')")
    assert app.evaluate("()=>boxSeries().slice(-1)[0]") == 1500
    app.evaluate("()=>setSec('home')"); app.wait_for_timeout(300)
    assert app.evaluate("()=>!document.querySelector('.wks,.rng')")   # 1.5.1: أُزيلت الحلقات وشريط الأسبوع بطلبه
    app.evaluate("()=>openAddAnimals('buy')"); app.wait_for_timeout(300)
    app.click('.stp .stb[aria-label="زيادة"]'); app.click('.stp .stb[aria-label="زيادة"]'); app.click('.stp .stb[aria-label="إنقاص"]')
    assert app.evaluate("()=>document.querySelector('#n').value") == '2'
    assert app.evaluate("()=>document.querySelector('.stp .stb[aria-label=\"إنقاص\"]').disabled") is False
    app.evaluate("()=>{closeSheet();toast('تم الحفظ ✓')}")
    assert app.evaluate("()=>[!!document.querySelector('#toastx .tck'),document.querySelector('#toastx').textContent]") == [True,'تم الحفظ']
    seed(app,[['health','h2',{'kind':'تطعيم','name':'المعوي','date':app.evaluate("()=>today()"),'target':{'t':'all'},'createdAt':4}]])
    app.evaluate("()=>{setSec('home');openCat('vacc')}"); app.wait_for_timeout(300)
    assert app.evaluate("()=>!!document.querySelector('.vsum>strong')&&!document.querySelector('.vsum .rng')")
    assert app.evaluate("()=>{const i=document.querySelector('#bnav .nind');return i&&getComputedStyle(i).display!=='none'&&parseFloat(i.style.width)>0}")


def test_sold_report_includes_heads_without_sale_date(app):
    """تقرير مبيعات الحلال: يشمل المباع الذي بلا تاريخ بيع، ويأخذ التاريخ والسعر من عملية البيع المرتبطة، ويكتب الجنس غير المحدد"""
    seed(app, [
        ['income', 'x1', {'date': '2026-12-04', 'desc': 'بيع رأسين', 'amount': 1400, 'payer': 'box', 'src': 'herd', 'animals': ['s2', 's4'], 'createdAt': 1}],
        ['animals', 's1', {'tag': '192', 'sex': 'ذكر', 'breed': 'بربر', 'status': 'مباع', 'saleId': 'x0', 'salePrice': 850, 'soldAt': '2026-12-19', 'createdAt': 1}],
        ['animals', 's2', {'tag': '120', 'breed': 'بربر', 'status': 'مباع', 'saleId': 'x1', 'createdAt': 2}],
        ['animals', 's4', {'tag': '122', 'breed': 'بربر', 'status': 'مباع', 'createdAt': 3}],
        ['animals', 's3', {'tag': '61', 'breed': 'بربر', 'status': 'مباع', 'createdAt': 4}],
        ['animals', 'a1', {'tag': '5', 'sex': 'أنثى', 'status': 'موجود', 'createdAt': 5}],
    ])
    rows = app.evaluate("()=>{RP.from='';RP.to='';const c=RCATS.find(x=>x[0]==='sold');return c[3]().map(a=>[...c[5](a)])}")
    by = {r[0]: r for r in rows}
    assert sorted(by) == ['120', '122', '192', '61']
    assert by['192'][2] == 'ذكر' and by['192'][3] == '2026-12-19' and by['192'][4] == 850
    assert by['120'][2] == 'غير محدد' and by['120'][3] == '2026-12-04' and by['120'][4] == 700
    assert by['122'][3] == '2026-12-04' and by['122'][4] == 700
    assert by['61'][3] == '—' and by['61'][4] == 0
    # مع فترة محددة لا يظهر الرأس الذي بلا تاريخ
    n = app.evaluate("()=>{RP.from='2026-12-01';RP.to='2026-12-31';const c=RCATS.find(x=>x[0]==='sold');const k=c[3]().map(a=>a.tag).sort();RP.from='';RP.to='';return k}")
    assert n == ['120', '122', '192']


def test_sold_report_reads_typed_sale_by_tag(app):
    """بيع مسجل يدوياً «بيع بربر 177» يعطي الرأس 177 تاريخه وسعره في تقرير مبيعات الحلال"""
    seed(app, [
        ['income', 'y1', {'date': '2026-12-04', 'desc': 'بيع بربر 177', 'amount': 700, 'payer': 'box', 'createdAt': 1}],
        ['income', 'y2', {'date': '2026-12-04', 'desc': 'بيع بربر 178', 'amount': 700, 'payer': 'box', 'createdAt': 2}],
        ['income', 'y3', {'date': '2026-12-05', 'desc': 'بيع بربر 178', 'amount': 700, 'payer': 'box', 'createdAt': 3}],
        ['animals', 't1', {'tag': '177', 'status': 'مباع', 'createdAt': 1}],
        ['animals', 't2', {'tag': '178', 'status': 'مباع', 'createdAt': 2}],
    ])
    rows = app.evaluate("()=>{RP.from='';RP.to='';const c=RCATS.find(x=>x[0]==='sold');return c[3]().map(a=>[...c[5](a)])}")
    by = {r[0]: r for r in rows}
    assert by['177'][3] == '2026-12-04' and by['177'][4] == 700
    assert by['178'][3] == '—' and by['178'][4] == 0   # بيعان بنفس الرقم: لا نخمّن
