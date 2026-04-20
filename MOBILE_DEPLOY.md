# 📱 دليل نشر تطبيق معهد بناء المستقبل المشرق

دليل خطوة-بخطوة لنشر التطبيق في **Google Play** و **App Store**.

---

## 🚀 إعداد سريع (مرة واحدة فقط)

### 1. صدّر المشروع إلى GitHub
من Lovable: **GitHub → Connect to GitHub → Create Repository**

### 2. حمّل المشروع على جهازك
```bash
git clone <your-repo-url>
cd <project-folder>
npm install
```

### 3. أضف منصات الجوال
```bash
# للأندرويد (يحتاج Android Studio)
npx cap add android

# للآيفون (يحتاج Mac + Xcode)
npx cap add ios
```

---

## 🧪 وضع التطوير (Hot Reload من Lovable)

استخدم الإعدادات الافتراضية مع hot-reload المتصل بـ Lovable:

```bash
npm run build
npx cap sync
npx cap run android   # أو: npx cap run ios
```

أي تعديل تسويه في Lovable يظهر فوراً على التطبيق ✨

---

## 🏪 وضع الإنتاج (للنشر في المتاجر)

### الخطوة 1: استبدل ملف الإعدادات بنسخة الإنتاج
```bash
# نسخة احتياطية من ملف التطوير
cp capacitor.config.json capacitor.config.dev.json

# استخدم إعدادات الإنتاج (بدون hot-reload)
cp capacitor.config.production.json capacitor.config.json
```

### الخطوة 2: ابني التطبيق وزامن
```bash
npm run build
npx cap sync
```

### الخطوة 3: ولّد الأيقونة وشاشة البداية
```bash
npm install -g @capacitor/assets
npx capacitor-assets generate --iconBackgroundColor "#0f172a" --splashBackgroundColor "#0f172a"
```
هذا يستخدم `resources/icon.png` و `resources/splash.png` لتوليد كل المقاسات تلقائياً.

---

## 🤖 النشر في Google Play

### المتطلبات:
- ✅ حساب [Google Play Developer](https://play.google.com/console/signup) — **25$ مرة واحدة**
- ✅ [Android Studio](https://developer.android.com/studio)

### الخطوات:
```bash
npx cap open android
```

في Android Studio:
1. **Build → Generate Signed Bundle / APK**
2. اختر **Android App Bundle (.aab)** ← مطلوب
3. أنشئ keystore جديد (احفظه في مكان آمن، **لا يمكن استرجاعه!**)
4. اختر **release** → ابني الـ AAB

في [Play Console](https://play.google.com/console):
1. **Create app** → املأ البيانات (الاسم، الفئة: التعليم)
2. **Production → Create new release** → ارفع ملف `.aab`
3. أضف **8 لقطات شاشة** (1080x1920) + **أيقونة** (512x512)
4. أضف رابط [سياسة الخصوصية](https://your-domain.com/privacy-policy)
5. املأ تصنيف المحتوى (PEGI / IARC)
6. **Submit for review** ⏱️ المراجعة 1-7 أيام

---

## 🍎 النشر في App Store

### المتطلبات:
- ✅ جهاز **Mac** مع [Xcode](https://apps.apple.com/app/xcode/id497799835)
- ✅ حساب [Apple Developer](https://developer.apple.com/programs/) — **99$/سنة**

### الخطوات:
```bash
npx cap open ios
```

في Xcode:
1. اختر المشروع → **Signing & Capabilities**
2. اختر **Team** (حساب Apple Developer)
3. تأكد من **Bundle Identifier**: `app.lovable.e9abca9410d8455c85222e35cfc41645`
4. غيّر الجهاز إلى **Any iOS Device (arm64)**
5. **Product → Archive**
6. عند انتهاء الـ Archive: **Distribute App → App Store Connect → Upload**

في [App Store Connect](https://appstoreconnect.apple.com):
1. **My Apps → +** → New App
2. املأ البيانات (الاسم، الفئة: Education)
3. ارفع لقطات شاشة لكل مقاس مطلوب:
   - iPhone 6.7" (1290x2796)
   - iPhone 6.5" (1242x2688)
   - iPhone 5.5" (1242x2208)
4. أضف رابط [سياسة الخصوصية](https://your-domain.com/privacy-policy)
5. اختر الـ Build المرفوع
6. **Submit for Review** ⏱️ المراجعة 24-48 ساعة عادةً

---

## 📋 قائمة التحقق قبل الإرسال

- [ ] استبدلت `capacitor.config.json` بإعدادات الإنتاج (بدون server.url)
- [ ] ولّدت الأيقونات بـ `npx capacitor-assets generate`
- [ ] أضفت رابط سياسة الخصوصية: `/privacy-policy`
- [ ] أضفت رابط الشروط والأحكام: `/terms`
- [ ] جربت التطبيق على جهاز حقيقي (وليس فقط محاكي)
- [ ] التطبيق يعمل بدون إنترنت في الشاشات الأساسية
- [ ] رفعت لقطات شاشة عالية الجودة
- [ ] كتبت وصف جذاب بالعربي والإنجليزي

---

## 🔄 التحديثات المستقبلية

كل مرة تعدّل في Lovable:
```bash
git pull
npm install
npm run build
npx cap sync
```

ثم ارفع نسخة جديدة بزيادة `versionCode` (أندرويد) أو `Build Number` (آيفون).

---

## 🆘 مشاكل شائعة

**التطبيق يفتح صفحة بيضاء**: تأكد من تشغيل `npm run build` قبل `npx cap sync`.

**Xcode يرفض التوقيع**: تأكد من اختيار الـ Team الصحيح في **Signing & Capabilities**.

**Play Store يرفض**: غالباً بسبب نقص سياسة الخصوصية أو أذونات غير مبررة.

---

📖 مرجع رسمي: [Capacitor on Lovable](https://lovable.dev/blog/2025-04-21-using-capacitor-with-lovable-for-mobile-apps)
