# خطة إضافة Tabby Webhook

## الهدف
عند إتمام العميلة عملية الدفع في Tabby، يصلنا إشعار تلقائي يُحدّث `payment_status` في `enrollment_forms` دون الاعتماد على رجوع المستخدمة إلى الموقع.

## المكونات

### 1) Edge Function جديدة: `tabby-webhook`
- Endpoint عام (بدون JWT) يستقبل `POST` من Tabby.
- يتحقق من التوقيع عبر Header مخصص (`X-Tabby-Signature` مثلاً) نُسجّله عند تسجيل الـ webhook — القيمة تُحفظ كـ secret باسم `TABBY_WEBHOOK_SECRET`.
- يقرأ `order.reference_id` من جسم الطلب (وهو `enrollment_id` الذي أرسلناه لتابي).
- يحوّل حالة Tabby إلى حالتنا:
  - `AUTHORIZED` / `CLOSED` → `paid`
  - `REJECTED` / `EXPIRED` → `failed`
  - غير ذلك → يبقى `pending`
- يحدّث `enrollment_forms` باستخدام `service_role`:
  - `payment_status`
  - `paid_amount` (من `amount`)
  - `webhook_received_at = now()`
- يرد `200 OK` دائماً بعد المعالجة الناجحة.

### 2) تعديل قاعدة البيانات
لا تغييرات هيكلية — الأعمدة `payment_status`, `paid_amount`, `webhook_received_at` موجودة بالفعل في `enrollment_forms`.

### 3) سكربت تسجيل الـ webhook (مرة واحدة)
Edge function مساعدة `tabby-register-webhook` (تُستدعى يدوياً من لوحة الأدمن أو مرة واحدة):
- تنادي `POST https://api.tabby.ai/api/v1/webhooks`
- Headers:
  - `Authorization: Bearer ${TABBY_SECRET_KEY}`
  - `X-Merchant-Code: ${TABBY_MERCHANT_CODE}`
- Body:
```json
{
  "url": "https://hfnwxpqnhznbkvnhiihq.supabase.co/functions/v1/tabby-webhook",
  "header": { "title": "X-Tabby-Signature", "value": "<TABBY_WEBHOOK_SECRET>" }
}
```
- إضافة زر في `AdminPayments.tsx`: "تسجيل Webhook تابي" يستدعي الدالة ويعرض النتيجة.

### 4) الأسرار المطلوبة
- `TABBY_WEBHOOK_SECRET` — قيمة عشوائية تُولَّد تلقائياً (نستخدم `generate_secret`).

## ملاحظات تقنية
- الـ webhook لا يحتاج JWT، لذا يستخدم `verify_jwt = false` (وهو الافتراضي).
- التحقق من التوقيع: مقارنة الـ Header المخصص بقيمة `TABBY_WEBHOOK_SECRET` — إذا لم تتطابق نرد `401`.
- استخدام `service_role` داخل الدالة لتجاوز RLS عند التحديث.
- URL الـ webhook = `${SUPABASE_URL}/functions/v1/tabby-webhook`.

## الملفات
- إنشاء: `supabase/functions/tabby-webhook/index.ts`
- إنشاء: `supabase/functions/tabby-register-webhook/index.ts`
- تعديل: `src/components/admin/AdminPayments.tsx` (زر التسجيل)
- إضافة secret: `TABBY_WEBHOOK_SECRET` عبر `generate_secret`

هل توافقين على هذه الخطة؟
