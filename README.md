# Pulse — HabitTrack + SmartNotes + FitQuest

تطبيق ويب مستقل عن LevelUp يجمع ثلاث مساحات في واجهة واحدة:
- **HabitTrack:** إضافة عادات يومية وتسجيل إكمالها.
- **SmartNotes:** إنشاء الملاحظات وتعديلها والبحث فيها وتصنيفها.
- **FitQuest:** تحديات نشاط آمنة وسجل للأنشطة، مع عداد خطوات تقديري عبر مستشعر الحركة على الأجهزة المتوافقة، وإدخال يدوي بديل، وحساب مسافة تقديري حسب طول الخطوة.
- **إعدادات:** اختيار من 249 رمز دولة/منطقة، الاسم الظاهر، الوضع الداكن/الفاتح، هدف الخطوات، طول الخطوة، وحدة المسافة، ووقت التذكير اليومي.
- **تسجيل الدخول:** يوجد وضع تجريبي محلي، مع تجهيز ربط Supabase Auth.

## تشغيل سريع
1. فك ضغط الملف.
2. افتح `index.html` في متصفح حديث، أو شغّل مجلد المشروع باستخدام Live Server في VS Code.
3. جرّب الأقسام الثلاثة. النسخة الافتراضية تحفظ بياناتها محليًا في المتصفح، وليست مزامنة سحابية.

## تفعيل حسابات حقيقية باستخدام Supabase
1. أنشئ مشروع Supabase **مستقلًا عن مشروع LevelUp**.
2. من إعدادات API انسخ Project URL وPublishable/anon key.
3. افتح `app.js` وضع القيمتين في `SUPABASE_URL` و`SUPABASE_ANON_KEY`.
4. من Authentication فعّل Email provider واضبط إعدادات تأكيد البريد حسب اختيارك.
5. ارفع الموقع على استضافة تدعم HTTPS، وأضف رابط الموقع إلى Authentication → URL Configuration.
6. لا تستخدم `service_role` أو أي مفتاح سري في ملفات المتصفح.

**مهم:** ربط تسجيل الدخول بـ Supabase مفعّل بعد إدخال الإعدادات، لكن بيانات العادات والملاحظات والأنشطة في هذه النسخة تظل محلية في المتصفح. يلزم إضافة جداول وسياسات RLS ومزامنة CRUD إذا أردت حفظ البيانات في السحابة لكل مستخدم.

## النشر
يمكن نشر الملفات على GitHub Pages. استخدم رابط HTTPS المنشور لتجربة إشعارات المتصفح؛ دعم الإشعارات يختلف حسب المتصفح والجهاز. بعض ميزات الإشعارات لا تعمل عند فتح الملف مباشرة عبر `file://`.

## ملاحظات
- المشروع لا يقرأ موقعك الجغرافي؛ الدولة يتم اختيارها يدويًا من الإعدادات.
- لا يوجد اشتراك مدفوع أو نظام دفع في هذه النسخة.
- التحديات الرياضية اقتراحات عامة، وليست نصيحة طبية.

## إذا كانت الأزرار لا تستجيب
1. لا تنقل `index.html` وحده؛ يجب أن يكون `index.html` و`styles.css` و`app.js` في المجلد نفسه.
2. فك ضغط مجلد `Pulse` كاملًا، ثم افتحه في VS Code.
3. ثبّت إضافة **Live Server** إن لم تكن موجودة، واضغط بزر الفأرة الأيمن على `index.html` ثم **Open with Live Server**.
4. إذا استمرت المشكلة، افتح أدوات المطور بـ `F12` ثم تبويب **Console**، وانسخ أول رسالة حمراء.
5. إذا ظهرت مشكلة تحميل مكتبة Supabase من الإنترنت، يظل وضع الموقع التجريبي المحلي متاحًا؛ الحساب الحقيقي فقط يحتاج المكتبة وإعدادات Supabase.


## تحديث FitQuest والإشعارات (الإصدار 1.1.0)
- عداد الخطوات يعتمد على `DeviceMotionEvent` بطريقة تقديرية، وليس مستشعر خطوات معتمدًا. بعض الهواتف/المتصفحات لا تسمح به، أو تتطلب HTTPS وإذن المستخدم. يوجد إدخال يدوي كبديل.
- المسافة محسوبة من عدد الخطوات × طول الخطوة المضبوط في الإعدادات، ولذلك هي تقديرية.
- قائمة الدول مبنية على رموز ISO 3166-1 alpha-2 المتاحة في بيئة المشروع، وتعرض الأسماء باستخدام `Intl.DisplayNames` حسب لغة المتصفح المدعومة.
- واجهة التطبيق الحالية أساسها العربية؛ خيار الإنجليزية يغيّر تنسيق الأرقام وأسماء الدول، لكن ترجمة كل نصوص الواجهة إلى الإنجليزية لم تكتمل بعد. خيارات اللغات الأخرى معروضة كقريبًا حتى لا توحي بأنها مترجمة بالفعل.
- يظهر تنبيه تحديث أسبوعي يوم الجمعة عند فتح التطبيق، كما يمكن فحص الإصدار الحالي من الإعدادات. **لا يمكن للتطبيق نشر تحديث جديد لنفسه تلقائيًا**؛ يلزم رفع ملفات الإصدار الجديد إلى الاستضافة. إشعارات المتصفح الخلفية تحتاج خدمة Push وخادمًا، أما التذكيرات الحالية فتعمل أثناء فتح الصفحة.
- عداد الخطوات وسجلات الأنشطة في هذه النسخة محفوظة محليًا في المتصفح ولا تتزامن بعد مع Supabase.

## Subscription plans (v1.3.0)
Pulse now includes Visitor, Standard, Gold, Premium, and Elite plan cards. Visitors can browse but need to sign in to create habits/notes or record activities/steps. Standard is the free registered-user tier with local UI limits (5 habits, 10 notes). Gold/Premium/Elite are displayed as planned tiers; payment and secure server-side entitlement checks are NOT connected, so do not advertise or charge for paid access until a payment provider and server-side validation are implemented. Current plan selection is a local demo only.


## Subscription database foundation (v1.3.0)
1. In Supabase SQL Editor, run the updated `supabase-schema.sql` in the Pulse project only.
2. New accounts receive a `standard` subscription row automatically. Signed-in users can read only their own row; browser clients cannot insert/update/delete subscription records.
3. The frontend still treats paid tiers as previews until a trusted server/Edge Function and a payment provider are connected. Never grant Gold/Premium/Elite by changing localStorage or accepting a browser-supplied plan.
4. A real payment integration needs a provider account, server-side checkout creation, verified provider webhooks, and server-side entitlement checks. Do not collect or store card details in this static website.
5. The existing feature limits are still browser-side UI limits and are not security boundaries. Before commercial launch, enforce limits in server-side functions/database operations and sync app data through authenticated Supabase tables with RLS.

## Paymob + secure subscription activation (v1.4.0)

The package now includes Supabase Edge Functions for creating a Paymob Unified Checkout intention and processing Paymob transaction callbacks. Paid plans activate only after a valid HMAC-SHA512 callback and checks for successful EGP payment, expected order, and exact amount. The browser never receives the Paymob secret key or Supabase service-role key.

### Important before enabling real payments
1. In Supabase SQL Editor, run the full `supabase-schema.sql` file. It preserves existing app tables and adds `pulse_subscriptions` / `pulse_payment_orders` if missing.
2. Install the Supabase CLI and log in from a trusted computer. From this `Pulse` folder, link the project and deploy:
   - `supabase functions deploy create-paymob-payment`
   - `supabase functions deploy paymob-webhook --no-verify-jwt`
   `supabase/config.toml` also documents the intended JWT setting. The webhook must be public to receive Paymob callbacks; its HMAC verification is mandatory.
3. Add these secrets with `supabase secrets set KEY=value` (never commit these values to GitHub or paste them into `app.js`):
   - `PAYMOB_SECRET_KEY` — Paymob API secret key
   - `PAYMOB_PUBLIC_KEY` — Paymob public key for hosted checkout
   - `PAYMOB_HMAC_SECRET` — Paymob HMAC secret from dashboard
   - `PAYMOB_INTEGRATION_ID` — numeric EGP integration ID matching the key environment
   - `PAYMOB_GOLD_PRICE_PIASTERS`, `PAYMOB_PREMIUM_PRICE_PIASTERS`, `PAYMOB_ELITE_PRICE_PIASTERS` — prices in piastres (EGP × 100; e.g. EGP 100 = 10000)
   - `PAYMOB_WEBHOOK_URL` — `https://<project-ref>.supabase.co/functions/v1/paymob-webhook`
   - `PULSE_SITE_URL` — deployed Pulse site URL, without a trailing slash
   - `PULSE_SITE_ORIGIN` — exact site origin (e.g. `https://example.github.io`) for browser CORS
   Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions; do not manually put the service role key in frontend code.
4. In Paymob, configure the transaction processed callback/notification URL to the webhook URL above. Use test credentials and test integration ID first. The callback HMAC secret must correspond to that account/environment.
5. Verify a successful test payment and a failed/cancelled payment before enabling live credentials. Do not trust the redirect URL as proof of payment; only the verified server callback activates the plan.

### Subscription period / recurring billing
This implementation currently treats each successful payment as a 30-day entitlement. It is **not automatic recurring billing**: recurring renewals, cancellation, refunds/chargebacks, and failed-renewal handling require additional Paymob subscription/webhook flows and operational policy. Do not advertise auto-renewal until those are implemented. Plan prices are intentionally not hard-coded; set the amounts above before enabling checkout.

### Notes
- Paymob account approval, payment methods, and live credentials must be enabled in the Paymob dashboard. Since the account holder may need to meet age/business eligibility requirements, have a parent/guardian manage the merchant account and payments if required.
- After payment return, the app refreshes the plan on the next authenticated subscription refresh; the server callback may take a short time to arrive. Refresh the page if the plan has not updated.
- This starter does not store or process card details. Checkout is hosted by Paymob.
