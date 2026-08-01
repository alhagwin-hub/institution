import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const TABBY_API = "https://api.tabby.ai/api/v2/checkout";

// Place of business where the courses are taught (overridable via site_settings)
const DEFAULT_BUSINESS_ADDRESS = {
  city: "Riyadh",
  address: "Bright Future Building Institute for Higher Training, King Fahd Road",
  zip: "12211",
};

// Map internal payment statuses to Tabby-approved order history statuses
const TABBY_ORDER_STATUS: Record<string, string> = {
  paid: "complete",
  pending: "processing",
  failed: "canceled",
  cancelled: "canceled",
  refunded: "refunded",
  unknown: "unknown",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const SECRET_KEY = Deno.env.get("TABBY_SECRET_KEY") ?? "";
    const PUBLIC_KEY = Deno.env.get("TABBY_PUBLIC_KEY") ?? "";
    const MERCHANT_CODE = Deno.env.get("TABBY_MERCHANT_CODE") ?? "";

    if (!PUBLIC_KEY || !MERCHANT_CODE) {
      return new Response(
        JSON.stringify({ error: "Tabby credentials not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const body = await req.json().catch(() => ({}));
    const enrollmentId: string | undefined = body?.enrollment_id;
    if (!enrollmentId) {
      return new Response(
        JSON.stringify({ error: "enrollment_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: enrollment, error: enrErr } = await supabase
      .from("enrollment_forms")
      .select("id, full_name_ar, full_name_en, email, phone, course_title, course_id")
      .eq("id", enrollmentId)
      .maybeSingle();

    if (enrErr || !enrollment) {
      return new Response(
        JSON.stringify({ error: "Enrollment not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Fetch course price
    let amount = "0.00";
    if (enrollment.course_id) {
      const { data: course } = await supabase
        .from("courses")
        .select("price")
        .eq("id", enrollment.course_id)
        .maybeSingle();
      const rawPrice = String(course?.price ?? "0")
        // Arabic-Indic digits → ASCII
        .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
        // Persian digits → ASCII
        .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
      const priceNum = parseFloat(rawPrice.replace(/[^\d.]/g, ""));
      if (!isNaN(priceNum) && priceNum > 0) amount = priceNum.toFixed(2);
    }

    if (parseFloat(amount) <= 0) {
      return new Response(
        JSON.stringify({ error: "Course price is missing or invalid" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const origin = req.headers.get("origin") || req.headers.get("referer") || "";
    const returnBase = `${origin}/courses/${enrollment.course_id}?payment=tabby`;

    const payload = {
      payment: {
        amount,
        currency: "SAR",
        description: enrollment.course_title || "دورة تدريبية",
        buyer: {
          phone: enrollment.phone || "500000000",
          email: enrollment.email || "noemail@example.com",
          name: enrollment.full_name_en || enrollment.full_name_ar || "Student",
        },
        order: {
          reference_id: enrollment.id,
          items: [
            {
              title: enrollment.course_title || "Course",
              quantity: 1,
              unit_price: amount,
              category: "Education",
            },
          ],
        },
        shipping_address: {
          city: "Riyadh",
          address: "N/A",
        },
      },
      lang: "ar",
      merchant_code: MERCHANT_CODE,
      merchant_urls: {
        success: `${returnBase}&status=success`,
        cancel: `${returnBase}&status=cancel`,
        failure: `${returnBase}&status=failure`,
      },
    };

    const authKey = SECRET_KEY || PUBLIC_KEY;

    const res = await fetch(TABBY_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authKey}`,
      },
      body: JSON.stringify(payload),
    });

    const raw = await res.text();
    let data: any;
    try { data = JSON.parse(raw); } catch { data = { raw }; }

    if (!res.ok) {
      console.error("Tabby error", res.status, raw);
      return new Response(
        JSON.stringify({ error: "Tabby request failed", http_status: res.status, details: data }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const rejectionReason = data?.rejection_reason;
    if (rejectionReason) {
      return new Response(JSON.stringify({ rejection_reason: rejectionReason }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const webUrl = data?.configuration?.available_products?.installments?.[0]?.web_url;
    if (!webUrl) {
      return new Response(
        JSON.stringify({ error: "Tabby did not return a checkout URL", details: data }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(JSON.stringify({ web_url: webUrl }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Unexpected error", e);
    return new Response(
      JSON.stringify({ error: (e as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});