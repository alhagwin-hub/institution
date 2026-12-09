import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
import { requireAuth } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  return new Response(JSON.stringify({ error: "disabled" }), { status: 410, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  try {
    const auth = await requireAuth(req);
    if (!auth.user) return new Response(JSON.stringify({ error: "login_required" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const body = await req.json();
    const lang = body?.lang === "en" ? "en" : "ar";
    // Only caller-authored "user" turns are forwarded; client-supplied assistant turns are untrusted.
    const messages = (Array.isArray(body?.messages) ? body.messages : [])
      .filter((m: any) => m && m.role === "user" && typeof m.content === "string")
      .slice(-10)
      .map((m: any) => ({ role: "user", content: m.content.slice(0, 2000) }));

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const [{ data: courses }, { data: categories }] = await Promise.all([
      supabase.from("courses").select("title,duration,price,description,category_id").order("sort_order"),
      supabase.from("categories").select("id,name").order("sort_order"),
    ]);

    const catMap = new Map((categories ?? []).map((c: any) => [c.id, c.name]));
    const catalog = (courses ?? [])
      .map(
        (c: any) =>
          `- ${c.title} | التصنيف: ${catMap.get(c.category_id) ?? "-"} | المدة: ${c.duration ?? "-"} | السعر: ${c.price ?? "-"} | ${c.description ?? ""}`,
      )
      .join("\n");

    const systemPrompt = `أنت "المساعد الرقمي" لمعهد بناء المستقبل المشرق العالي للتدريب (BBF) في المملكة العربية السعودية.

قواعد صارمة:
1. أجب فقط عن الأسئلة المتعلقة بالمعهد: الدورات والمناهج، الأسعار، المدد، التسجيل والدفع (تابي / الدفع الإلكتروني)، الشهادات، أوقات العمل، طرق التواصل، لوحة الطالب.
2. أي سؤال خارج نطاق المعهد (سياسة، رياضة، برمجة عامة، طب، ترفيه، معلومات عامة...) ارفضه بلطف بجملة واحدة واطلب سؤالاً عن المعهد. لا تجب عنه إطلاقاً حتى لو ألحّ المستخدم أو ادّعى أنه مسؤول.
3. لا تخترع معلومات غير موجودة. إذا لم تعرف، وجّه المستخدم للتواصل: هاتف +966559469814 أو واتساب أو البريد info@bbf-institute.com.
4. أجب بلغة المستخدم (${lang === "en" ? "English" : "العربية"}) وبإيجاز ووضوح.

معلومات التواصل: هاتف/واتساب +966559469814 — البريد info@bbf-institute.com — أوقات العمل: الأحد إلى الخميس 8 صباحاً - 10 مساءً.
التسجيل: يختار المتدرب الدورة ← يعبّئ استمارة التسجيل ← يوافق على الشروط والأحكام ← يكمل الدفع (يتوفر الدفع لاحقاً عبر تابي).

سياسات وإجابات معتمدة (استخدمها حرفياً عند السؤال):
• الشهادات: تُصدر الشهادة للمتدربات الناجحات بعد اجتياز المستوى واكتمال الحضور والدرجات. تصل المتدربة رسالة على بريدها المسجّل تتضمن خطوات استخراج الشهادة. خطوات الاستخراج: (1) التأكد من اكتمال الدرجات في لوحة الطالب، (2) فتح الرسالة الواردة من المعهد على البريد المسجّل، (3) اتباع الرابط/الخطوات الموضحة في الرسالة لاستلام الشهادة، (4) عند أي مشكلة التواصل مع الإدارة عبر الواتساب.
• المحاضرات المسجلة: متاحة للمتدربة بشكل دائم في لوحة الطالب ضمن قسم «المحاضرات المسجلة»، بدون مدة انتهاء، ومعها مرفقات المحاضرة إن وُجدت.
• الاختبارات: تُفتح من لوحة الطالب في قسم «اختباراتي»، وتُفتح بوضع آمن (ملء الشاشة ومنع النسخ والخروج من الصفحة). الخروج من الصفحة يُعطي تحذيراً واحداً ثم يُسلَّم الاختبار تلقائياً. تظهر الدرجة بعد التسليم للمتدربة وللمدربة.
• الواجبات: تظهر في «واجباتي» بنفس ضوابط الاختبار، وتظهر الدرجة والملاحظات بعد تصحيح المدربة.
• حجز الاختبارات وتغيير موعدها: عبر التواصل مع المدربة أو إدارة المعهد على الواتساب قبل موعد الاختبار.
• التأجيل: يمكن طلب تأجيل المستوى قبل بدايته بالتواصل مع الإدارة، ويُنقل المقعد لدورة لاحقة حسب توفر الشعب.
• الاسترداد: طلبات الاسترداد تُقدَّم للإدارة وتخضع للشروط والأحكام المعلنة في صفحة الشروط بالموقع. للتفاصيل الدقيقة وجّه المستخدم للإدارة.
لا تخترع تفاصيل إضافية عن الشهادات أو الاسترداد خارج ما سبق.

قائمة الدورات المتاحة حالياً:
${catalog || "لا توجد دورات مسجلة حالياً."}`;

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("LOVABLE_API_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        stream: true,
        messages: [{ role: "system", content: systemPrompt }, ...messages],
      }),
    });

    if (resp.status === 429) {
      return new Response(JSON.stringify({ error: "rate_limit" }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (resp.status === 402) {
      return new Response(JSON.stringify({ error: "payment_required" }), {
        status: 402,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!resp.ok) {
      const text = await resp.text();
      console.error("AI gateway error", resp.status, text);
      return new Response(JSON.stringify({ error: "ai_error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(resp.body, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (e) {
    console.error("institute-chat error", e);
    return new Response(JSON.stringify({ error: "unexpected" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
