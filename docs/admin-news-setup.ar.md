# إعداد الدخول بالإيميل وكلمة سر الموقع

اختارت المالكة هذا الدخول بدل Google. لا نحتاج كلمة سر Gmail أو مشروع Google Cloud.
قاعدة Neon الحالية مشتركة بين Preview وProduction حسب قرار المالكة.

1. من رابط Preview افتحي `/setup/admin-password`. اختاري كلمة سر خاصة بالموقع من
   15 إلى 128 حرفًا، أعيديها، ثم اضغطي «Générer les valeurs privées».
   الحساب يتم داخل متصفحك؛ الصفحة لا ترسل كلمة السر ولا تنشئ حسابًا.
2. في Vercel، المشروع ثم Settings ثم Environment Variables، أضيفي `ADMIN_EMAIL`
   ببريدك المختار، و`ADMIN_PASSWORD_HASH` بالنتيجة، وسر جلسة `NEXTAUTH_SECRET`.
   استعملي سرين مختلفين لـPreview وProduction. لا تضعي كلمة السر الأصلية.
3. `NEXTAUTH_URL` للـPreview هو
   `https://usma-site-git-feat-admin-news-amina23aks-projects.vercel.app`،
   ولـProduction هو `https://usma-site.vercel.app`. لا تضيفي `/connexion` إليه.
4. اتركي قيم قاعدة البيانات الموجودة. `APP_ENV` يساوي `preview` للـPreview
   و`production` للإنتاج، واسم قاعدة Neon هو `neondb` لكليهما.
5. احفظي وأعيدي نشر آخر Preview لفرع `feat/admin-news`. لا يلزم إعداد Google.

## جدول الحماية وصلاحياته

إذا لم تُطبَّق الهجرة الجديدة، شغّلي مرة واحدة من كود الفرع الحالي:

```powershell
node --conditions=react-server --import tsx scripts/database.ts migrate --env-file .env.preview.local --target neondb
```

في Neon SQL Editor، اختاري `neondb` بحساب المالك ونفّذي:

```sql
SELECT current_database(), to_regclass('public.request_limits');
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.request_limits TO usma_preview_app;
```

محليًا في pgAdmin على `usma_dev`، بعد الهجرة، الحساب مختلف:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.request_limits TO usma_dev_app;
```

لا تنشئي حساب Neon داخل قاعدة الحاسوب. لا تعيدي الهجرة إذا كانت مطبقة.

## الاختبار والنشر

جرّبي كلمة سر خاطئة ثم الصحيحة. أنشئي خبرًا مسودة؛ في نافذة زائر لا يظهر، ورابطه
يرجع 404. انشريه فيظهر، اسحبيه فيختفي، ثم اخرجي من الحساب وتأكدي أن `/admin`
يطلب الدخول. البيانات محفوظة في Neon وتبقى بعد تحديث الصفحة.

بعد نجاح الاختبار، افتحي PR #3 واضغطي Merge pull request ثم Confirm merge إلى
`master`. هذا ينشر الكود على Production؛ `git pull` في VS Code ينزّل نسخة فقط.
جرّبي الدخول في رابط Production أيضًا. نفس قاعدة الديمو مشتركة، فخبر منشور من
Preview يظهر في كليهما عندما يستعملان الميزة. لا نحذف القاعدة لتنظيف أخبار التجربة.

لتغيير كلمة السر، أنشئي empreinte جديدة بالأداة، بدّلي `ADMIN_PASSWORD_HASH` وأعيدي
النشر. الجلسات القديمة تُرفض بعد التغيير. إعداد عدة محررين وMFA والاسترجاع ومراقبة
الإنتاج يأتي قبل تسليم نسخة رسمية للنادي.
