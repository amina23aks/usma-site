# دخول الأدمن بحساب Google

اعتمدت المالكة Google للحساب المحدّد، مع تفعيل التحقق بخطوتين أو Passkey عند Google.
صفحة كلمة سر الموقع القديمة أصبحت تحوّل إلى `/setup/auth`؛ لا نحتاج بصمة كلمة سر.

1. افتحي https://myaccount.google.com/security بحساب الأدمن نفسه، وفعّلي
   Validation en deux étapes، واضبطي طرق الاسترجاع عندك. Google هو الذي يقرّر متى
   يطلب تحققًا إضافيًا؛ الموقع لا يفعّل هذا الإعداد ولا يتحقق من حالته بدلًا عنك.
2. افتحي https://console.cloud.google.com/auth/overview واختاري مشروع Google Cloud
   أو أنشئي مشروع USMA Admin. في Google Auth Platform، Branding ثم Get started:
   اسم التطبيق USMA Admin، إيميل الدعم والتواصل حسابك، وAudience من نوع External.
3. في Audience ثم Test users، أضيفي حساب الأدمن الفعلي. في Data Access اكتفي
   بصلاحيات openid/email/profile، بلا Gmail أو Drive.
4. Clients ثم Create client، النوع Web application، الاسم USMA Admin Web.
   في Authorized redirect URIs أضيفي الرابطين منفصلين:

```text
https://usma-site-git-feat-admin-news-amina23aks-projects.vercel.app/api/auth/callback/google
https://usma-site.vercel.app/api/auth/callback/google
```

5. بعد Create احتفظي بـClient ID وClient secret خصوصيًا. لا ترسليهما في المحادثة.
   هذا التسجيل يربط الموقع بـGoogle ولا ينشئ قاعدة بيانات أو حساب بريد جديدًا.
6. افتحي `/setup/auth` في Preview واضغطي Générer les secrets de session.
   يظهر سر Preview وسر Production مختلفان، يتم توليدهما داخل المتصفح فقط.
7. Vercel ثم المشروع ثم Settings ثم Environment Variables:

| الاسم | Preview | Production |
| --- | --- | --- |
| ADMIN_EMAIL | بريد الأدمن المحدّد | نفس البريد |
| GOOGLE_CLIENT_ID | Client ID من Google | نفس القيمة |
| GOOGLE_CLIENT_SECRET | Client secret من Google | نفس القيمة |
| NEXTAUTH_SECRET | السر المولّد لـPreview | السر المولّد لـProduction |
| NEXTAUTH_URL | https://usma-site-git-feat-admin-news-amina23aks-projects.vercel.app | https://usma-site.vercel.app |

الاسم ADMIN_EMAIL بالمفرد، وقيمته بريد واحد. إعدادات قاعدة البيانات تبقى كما هي.
لا نحتاج ADMIN_PASSWORD_HASH أو كلمة سر Gmail في Vercel. احفظي ثم أعيدي نشر
آخر Deployment لفرع feat/admin-news. بعد Ready افتحي `/connexion`.

## قاعدة البيانات وخطأ الصورة

Google لا يحتاج SQL. جدول الحماية request_limits يجب أن تكون هجرته مطبّقة من
المرحلة السابقة. في Neon SQL Editor على neondb افحصي:

```sql
SELECT current_database(), to_regclass('public.request_limits');
```

إذا ظهر الجدول، صلاحياته هناك:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.request_limits TO usma_preview_app;
```

داخل pgAdmin المحلي على usma_dev، الحساب usma_dev_app مختلف عن حساب Neon.
لا تنشئي حساب Neon محليًا لحل خطأ اسم الدور. لا نعيد إنشاء القاعدة.

## الاختبار والدمج

زر Continuer avec Google يفتح Google، ثم تختارين الحساب المصرّح به وتدخلين الإدارة.
حساب آخر لا يدخل. أنشئي مسودة، افحصي رابطها كزائر فيرجع 404، انشريها فتظهر،
اسحبيها فتختفي. حدّثي اللوحة لتثبتي الحفظ، ثم اخرجي وتحققي أن الإدارة تطلب الدخول.
بعد نجاح التجربة وتجهيز متغيرات Production، ادمجي PR #3 إلى master من GitHub؛
هذا ينشر الكود. git pull ينزّل نسخة فقط. قاعدة الديمو واحدة مشتركة للنسختين.

نجاح الاختبارات المحلية لا يثبت دخول Google الحقيقي أو تفعيل MFA في حساب المالكة؛
هذه خطوات خاصة يجب تجربتها بعد الإعداد. إعداد موظفين منفصلين والاسترجاع والمراقبة
ومراجعة الأمان يأتي قبل تسليم نسخة رسمية للنادي.
