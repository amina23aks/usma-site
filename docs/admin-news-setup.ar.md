# إعداد دخول الأدمن والأخبار — دليل عملي

هذه المرحلة تضيف دخول Google وحفظ الأخبار في PostgreSQL. الكود جاهز للمراجعة على فرع `feat/admin-news`؛ تشغيل الدخول الحقيقي يحتاج منك إعداد Google والمتغيرات الخاصة. لم ينشئ الوكيل حساب Google أو بيانات اعتماد، ولم يطبّق تغييرات على قاعدة Neon الخاصة بك.

اختيارك محفوظ: قاعدة Neon واحدة مشتركة بين Preview وProduction للديمو، وقاعدة `usma_dev` منفصلة داخل حاسوبك. لا تحتاجين إنشاء مشروع Neon أو حساب قاعدة جديد.

## 1. جيبي الكود الجديد

في Terminal داخل VS Code:

```powershell
cd C:\usma\usma-site
git status
git fetch origin
git switch --track origin/feat/admin-news
npm ci
```

إذا الفرع موجود محليًا، استعملي `git switch feat/admin-news` ثم `git pull --ff-only origin feat/admin-news` بدل أمر إنشاء الفرع. احفظي تغييرات الكود قبل التبديل. ملفات الأسرار تبقى محلية ومستثناة من Git.

## 2. طبّقي migration صغيرة

تضيف هذه migration جدول `request_limits` فقط لحدود محاولات الدخول والحفظ. لا تحذف أخبارًا أو مباريات ولا تغيّر محتواها.

**المحلي — PowerShell داخل VS Code:**

```powershell
node --conditions=react-server --import tsx scripts/database.ts migrate --target usma_dev
```

**المحلي — pgAdmin، Query Tool داخل usma_dev بحساب postgres:**

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.request_limits TO usma_dev_app;
```

**Neon — PowerShell داخل VS Code، باستعمال ملف الربط الذي جهزتيه سابقًا:**

```powershell
node --conditions=react-server --import tsx scripts/database.ts migrate --env-file .env.preview.local --target neondb
```

**Neon — SQL Editor، اختاري neondb وحساب المالك:**

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.request_limits TO usma_preview_app;
```

المطلوب نجاح migration والمنح بدون خطأ. لا تعيدي إنشاء الحسابات، ولا تشغّلي reset أو drop أو seed لتجاوز خطأ.

افحصي الاتصال من VS Code:

```powershell
npm run db:check
node --conditions=react-server --import tsx scripts/database.ts check --env-file .env.preview.local
```

أعداد الأخبار والمباريات الموجودة تبقى كما هي؛ هذه migration لا تضيف أخبارًا.

## 3. جهّزي تطبيق الدخول في Google

1. افتحي https://console.cloud.google.com/ بحسابك واختاري أو أنشئي مشروعًا مثل `USMA Demo Admin`.
2. افتحي **Google Auth Platform**. في واجهة أقدم قد تجدين الإعدادات تحت **APIs & Services → OAuth consent screen / Credentials**.
3. في **Branding**، أدخلي اسم التطبيق وبريد الدعم وبريد تواصل المطوّر.
4. في **Audience**، اختاري **External** للحسابات العادية مثل Gmail. خلي الحالة **Testing**، وأضيفي بريد Google الذي ستدخلين به في **Test users**.
5. في **Data Access**، نحتاج فقط معلومات الهوية الأساسية: OpenID والبريد والملف الأساسي. لا نحتاج صلاحيات صندوق Gmail أو Drive.
6. في **Clients**، أنشئي **OAuth client ID**، النوع **Web application**، والاسم مثل `USMA Admin`.
7. في **Authorized redirect URIs**، أضيفي هذه الروابط الثلاثة بالضبط:

```text
http://localhost:3000/api/auth/callback/google
https://usma-site-git-feat-admin-news-amina23aks-projects.vercel.app/api/auth/callback/google
https://usma-site.vercel.app/api/auth/callback/google
```

الحقل **Authorized JavaScript origins** يمكن أن يبقى فارغًا لهذا المسار؛ الدخول هنا يستعمل تحويل OAuth على السيرفر. لا تضعي wildcard في روابط الرجوع.

8. احفظي، واحتفظي بقيمتي **Client ID** و**Client secret** عندك. إذا ظهر السر مرة واحدة، خزّنيه فورًا في مدير كلمات السر.

اسم تطبيق Google لا يغيّر اسم موقعك أو قاعدة PostgreSQL. وجود البريد ضمن Test users يسمح بتجربة تطبيق Google؛ وجوده ضمن `ADMIN_EMAILS` هو الذي يمنحه صلاحية الأدمن في موقعنا. أثناء Testing نحتاجه في المكانين.

## 4. افهمي القيم الخمس الجديدة

| الاسم | معناه ومن أين يأتي |
| --- | --- |
| `GOOGLE_CLIENT_ID` | معرّف التطبيق الذي أعطاه Google |
| `GOOGLE_CLIENT_SECRET` | السر الخاص بتطبيق Google |
| `NEXTAUTH_SECRET` | سر عشوائي تنشئينه لحماية جلسات الموقع؛ ليس كلمة سر Google أو PostgreSQL |
| `NEXTAUTH_URL` | رابط الموقع الذي يبدأ منه الدخول ويرجع إليه Google |
| `ADMIN_EMAILS` | بريد Google المسموح له بإدارة الموقع؛ يمكن فصل عدة عناوين بفاصلة |

لتوليد سر جلسة في Terminal الخاص بك:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

انسخي النتيجة عندك فقط. ولّدي قيمة مختلفة للمحلي وPreview وProduction. لا ترسلي الأسرار أو محتويات ملفات env في المحادثة.

## 5. أين تضعيها في VS Code؟

إذا أردت تجربة الدخول محليًا، افتحي **`.env`**، واحتفظي بإعدادات `usma_dev` الموجودة. أضيفي تحتها:

```dotenv
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET="ضعي_السر_العشوائي_هنا"
GOOGLE_CLIENT_ID="ضعي_Client_ID_هنا"
GOOGLE_CLIENT_SECRET="ضعي_Client_secret_هنا"
ADMIN_EMAILS="ضعي_بريد_Google_المسموح_هنا"
```

استبدلي النصوص التجريبية بالقيم الحقيقية، ثم احفظي وأعيدي تشغيل `npm run dev`. افتحي http://localhost:3000/connexion.

ملف **`.env.preview.local`** يبقى لأوامر قاعدة Neon فقط؛ لا يحتاج إعدادات Google. لا تنسخي ملفًا فوق الآخر.

## 6. أين تضعيها في Vercel؟

افتحي **Vercel → usma-site → Settings → Environment Variables**. إعدادات القاعدة الحالية تبقى كما هي. أضيفي القيم الخمس التالية لـ**Preview فقط**، وخصّصيها لفرع `feat/admin-news` إذا توفر اختيار الفرع:

| Key | Value |
| --- | --- |
| `NEXTAUTH_URL` | `https://usma-site-git-feat-admin-news-amina23aks-projects.vercel.app` |
| `NEXTAUTH_SECRET` | سر عشوائي جديد خاص بالـPreview |
| `GOOGLE_CLIENT_ID` | القيمة التي أعطاها Google |
| `GOOGLE_CLIENT_SECRET` | السر الذي أعطاه Google |
| `ADMIN_EMAILS` | بريد Google الذي أضفتِه في Test users |

في خانة Value لا تضعي علامتَي اقتباس ولا اسم المتغيّر قبل القيمة. إذا المتغيّر موجود بنفس البيئة، عدّليه بدل إضافة نسخة أخرى. استعملي خيار Sensitive للأسرار إذا توفر.

أعيدي نشر فرع `feat/admin-news` عبر **Redeploy**. بعد Ready، افتحي رابط الفرع الثابت:

https://usma-site-git-feat-admin-news-amina23aks-projects.vercel.app/connexion

الرابط الثابت مهم للدخول حتى يطابق الرابط الذي سجلتيه في Google. رابط النشر المؤقت قد يفتح الموقع، لكن صفحة الدخول تحوّلك إلى العنوان المضبوط قبل بدء Google.

إذا طلب Vercel تسجيل الدخول لحماية المعاينة، هذا باب منفصل عن تسجيل دخول الأدمن بحساب Google. لا تحتاجين تعطيل حماية Vercel.

## 7. ماذا تختبرين؟

1. **الدخول والصلاحيات:** ادخلي بالحساب المسموح، وافتحي `/admin`. في نافذة زائر غير مسجّل، `/admin` يرسل إلى صفحة الدخول، و`/api/admin/articles` يرفض الوصول. حساب Google غير موجود في قائمة الموقع لا يدخل للإدارة.
2. **حفظ المسودة:** اختاري Nouvel article، اكتبي عنوانًا ومقدمة ونصًا واختاري صورة، ثم Enregistrer. أعيدي تحميل الصفحة وافتحي Modifier: النص يبقى محفوظًا. الخبر غير موجود في القائمة العامة، ورابطه المباشر يعرض 404.
3. **النشر والتعديل:** اضغطي Publier، وافتحي Voir في نافذة زائر. يظهر الخبر في الأرشيف والرئيسية بعد التحديث. تعديل خبر منشور يبقيه منشورًا. إذا فتحتِه في نافذتين، لا ينبغي أن يكتب التعديل القديم فوق الجديد؛ سيظهر تنبيه تعارض.
4. **السحب والأرشفة:** اضغطي Dépublier ثم Confirmer. الخبر يعود Brouillon، يختفي من القائمة ويصبح رابطه 404. Archiver يخفيه أيضًا ويحافظ على السجل في الإدارة.
5. **الهاتف والخروج:** جرّبي عرض الهاتف والكمبيوتر، الأزرار ولوحة المفاتيح، ثم Se déconnecter. الوصول المحمي يُرفض بعد الخروج. الصورة الطولية تكون يسار النص على الكمبيوتر وفوقه في الهاتف؛ العرضية تكون فوق النص.

### كيف تبقى القصص القديمة في التصميم؟

الأخبار المرتبطة بالقاعدة تصبح هي المصدر. القصص القديمة المكتوبة داخل الكود لا تعود تلقائيًا إذا سحبتِ خبرًا أو انقطع الاتصال.

داخل `/admin`، افتحي **Conserver les récits de la maquette**، ثم **Importer les 8 récits de démonstration** إذا أردت الاحتفاظ بها. الزر ينشر القصص الناقصة بصورها الحالية. تكراره لا يكرر السجلات ولا يغيّر خبرًا موجودًا أو يحوّل مسودة موجودة إلى منشور.

هذه كتابة حقيقية في قاعدة الديمو المشتركة، لذلك تظهر القصص أيضًا في مسار أخبار Production عندما تُنشر هذه النسخة من الكود.

### تأكيد البيانات بـSQL للقراءة فقط

في Neon SQL Editor عند اختبار Vercel، أو pgAdmin داخل `usma_dev` عند اختبار المحلي:

```sql
SELECT slug, title, status, published_at, updated_at
FROM public.articles
ORDER BY updated_at DESC
LIMIT 20;
```

المسودة: DRAFT. المنشور: PUBLISHED وتاريخ نشر موجود. بعد السحب: DRAFT وتاريخ النشر NULL. لا يوجد sitemap في الديمو حاليًا؛ إضافته المنشورة فقط تأتي في مرحلة SEO.

## 8. Production بعد نجاح Preview

أضيفي نفس إعدادات Google الخمسة لـ**Production**، مع تغيير:

```text
NEXTAUTH_URL = https://usma-site.vercel.app
NEXTAUTH_SECRET = سر عشوائي جديد خاص بـProduction
```

معرّف Google وسره يمكن أن يكونا نفسهما لأننا سجلنا رابط رجوع Production في تطبيق Google. قائمة ADMIN_EMAILS هي العناوين التي تختارينها.

إعدادات PostgreSQL الحالية تبقى: APP_ENV=production، EXPECTED_DATABASE_NAME=neondb، ورابط حساب التطبيق نفسه. لا تحتاجين قاعدة ثانية أو إعادة migration بعد الدمج؛ الجدول الجديد أُضيف للقاعدة المشتركة.

بعد مراجعة Preview، ادمجي PR إلى `master` عندما تكونين جاهزة. انتظري Ready ثم اختبري:

- https://usma-site.vercel.app/api/health → status ok.
- https://usma-site.vercel.app/connexion → الدخول والخروج.
- https://usma-site.vercel.app/admin → الحفظ والنشر والسحب.

`/setup/database` يبقى 404 في Production عمدًا. بيانات التجربة لا تُحذف أو تُستورد أثناء build أو الدمج.

## 9. ما بقي من الخطة بعد هذه المرحلة؟

1. ربط المباريات والنتائج بلوحة الإدارة والصفحات العامة، مع اختبار 0–0 مقابل النتيجة المجهولة، الموعد المؤجّل وتوقيت الجزائر.
2. ربط اللاعبين والتشكيلة وصورهم المعتمدة وإدارتهم.
3. رفع الصور إلى خدمة تختارينها، بصلاحيات وحدود حجم ونوع الملفات؛ ثم إرسال نموذج التواصل الحقيقي إذا كان ضمن MVP.
4. مراجعة تجربة الهاتف والتابلت والكمبيوتر، قصّ الصور، سرعة التحميل والخطوط، التنقل بلوحة المفاتيح وتقليل الحركة، وحالات الانتظار والفراغ والأخطاء.
5. المراقبة وتسجيل الأخطاء بدون أسرار وحدود الاستعمال والتكلفة، ونسخة احتياطية مستضافة مع تجربة استرجاع فعلية، ومراجعة مستقلة للأمان قبل الإطلاق الرسمي.
6. تأكيد المحتوى والصور والشعارات والرعاة والحقائق مع النادي، وتحضير حسابات الاستضافة والدومين ومتطلبات مكان البيانات وتكاليف التشغيل للتسليم.
7. تجهيز SEO النهائي: عناوين ووصف وروابط canonical وصور مشاركة وsitemap للأخبار المنشورة فقط وSearch Console، ثم السماح بالفهرسة عندما تقرّرين الإطلاق.
8. العربية وRTL، والمتجر المستقل، كمرحلتين لاحقتين. المتجر الحالي عرض منتجات فقط، وليس نظام شراء أو دفع.

حاليًا نبقي الديمو noindex حتى تقرّري عرضه رسميًا. حفظ الأخبار شيء، وتشغيل المباريات واللاعبين والتواصل والدفع شيء آخر؛ هذه الميزات لا ندّعي اكتمالها في PR الأخبار.
