# مراح طويق / حلالي

## الشكل
- جذر المستودع (`index.html` و`assets/` و`sw.js`...): **حلالي**، ناتج البناء ولا يُعدَّل يدوياً. الرابط: nassserz.github.io/mraah/ ويخدمه GitHub Pages من الفرع الرئيسي.
- `/app/`: صفحة تحويل صغيرة للرابط القديم.
- `src/`: مصدر حلالي.
  - `index.html` الهيكل، و`public/` ملفات تنسخ كما هي (boot.js، sw.js، manifest، الصور، firestore.rules)
  - `css/` الأنماط (الترتيب في `js/main.js` مهم)
  - `js/` وحدات ES، كل وحدة تستورد اللي تحتاجه صراحةً:
    `partners` الأساس (لا يستورد شي) · `finance-view` · `sheets` · `forms` · `export` ·
    `herd-core` · `herd-ops` · `herd-ui` · `herd-features` · `herd-extra` · `smart-entry` ·
    `credits` · `firebase` · `box-colors` · `reconcile` · `data-sync` · `auth` · `main` (نقطة الدخول)
- `tests/`: اختبارات pytest + playwright على النسخة المبنية (قاعدة بيانات وهمية في `harness.py`).
- `tools/`: أدوات الفحص والإصدار.

## الأوامر
| أمر | وظيفته |
|---|---|
| `npm install` | تثبيت الأدوات |
| `npm run dev` | تشغيل محلي للتطوير |
| `npm run check` | eslint (اسم غير معرّف/استيراد خاطئ) + ترتيب تقييم الوحدات |
| `npm test` | يبني ويشغّل الاختبارات |
| `npm run release` | يبني وينسخ الناتج إلى جذر المستودع |

## طريقة الشغل
1. فرع جديد من `main`.
2. عدّل في `src/` فقط.
3. `npm run check && npm test && npm run release`.
4. ارفع (مع الملفات الناتجة)؛ الـ CI يتأكد إنها تطابق `src/`.
5. بعد الموافقة يندمج في `main` ويظهر على GitHub Pages.

## قواعد مهمة
- `partners.js` هو أول وحدة تُقيَّم، فلا يستورد من غيره (يستخدمه الباقي وقت التحميل).
- كود البداية داخل كل وحدة يشتغل من `init_*` بعد تحميل الوحدات كلها، بنفس الترتيب القديم.
- لتغيير متغير مشترك من وحدة ثانية استخدم دوال `set_*` (استيراد الـ let للقراءة فقط).
