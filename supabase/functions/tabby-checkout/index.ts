import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { requireAuth } from "../_shared/auth.ts";
import { parseAmount, buildOrderHistory } from "./orderHistory.ts";

import { amountCents } from "../_shared/paymentRules.ts";
import { canStartCoursePayment } from "../_shared/diplomaForm.ts";

const TABBY_API = "https://api.tabby.ai/api/v2/checkout";

// Place of business where the courses are taught (overridable via site_settings)
const DEFAULT_BUSINESS_ADDRESS = {
  city: "Riyadh",
  address: "Bright Future Building Institute for Higher Training, King Fahd Road",
  zip: "12211",
};


Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const auth = await requireAuth(req);
    if (!auth.user) return auth.error;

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
    const lang: string = body?.lang === "en" ? "en" : "ar";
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
      .select(
        "id, user_id, full_name_ar, full_name_en, email, phone, course_title, course_id, payment_status, expected_amount_cents, diploma_form_accepted_at, date_of_birth, national_id, nationality, education_level, program_start_date, created_at",
      )
      .eq("id", enrollmentId)
      .maybeSingle();

    if (enrErr || !enrollment) {
      return new Response(
        JSON.stringify({ error: "Enrollment not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Ownership check: only the owner or an admin may start payment (guest forms: admin only).
    if (!enrollment.user_id || enrollment.user_id !== auth.user.id) {
      const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: auth.user.id, _role: "admin" });
      if (!isAdmin) {
        return new Response(
          JSON.stringify({ error: "forbidden" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
    }

    if (["paid", "captured"].includes(enrollment.payment_status ?? "")) {
      return new Response(JSON.stringify({ error: "already paid" }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Fetch the course and enforce the diploma form before contacting Tabby.
    let amount = "0.00";
    let courseImage: string | null = null;
    if (enrollment.course_id) {
      const { data: course } = await supabase
        .from("courses")
        .select("price, image_url, category_id")
        .eq("id", enrollment.course_id)
        .maybeSingle();
      if (course?.category_id) {
        const { data: category } = await supabase
          .from("categories")
          .select("name")
          .eq("id", course.category_id)
          .maybeSingle();
        if (!canStartCoursePayment(category?.name, enrollment.diploma_form_accepted_at)) {
          return new Response(
            JSON.stringify({ error: "diploma_form_agreement_required" }),
            { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } },
          );
        }
      }
      courseImage = course?.image_url ?? null;
      let cents = enrollment.expected_amount_cents ? Number(enrollment.expected_amount_cents) : amountCents(course?.price);
      if (cents && !enrollment.expected_amount_cents) {
        const { error } = await supabase.from("enrollment_forms").update({ expected_amount_cents: cents }).eq("id", enrollment.id).is("expected_amount_cents", null);
        if (error) throw new Error("charge snapshot save failed");
        const { data: saved } = await supabase.from("enrollment_forms").select("expected_amount_cents").eq("id", enrollment.id).single();
        cents = Number(saved?.expected_amount_cents) || null;
      }
      if (cents) amount = (cents / 100).toFixed(2);
    }

    if (parseFloat(amount) <= 0) {
      return new Response(
        JSON.stringify({ error: "Course price is missing or invalid" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const ALLOWED_ORIGINS = [
      "https://bbf.edu.sa",
      "https://www.bbf.edu.sa",
      "https://bbf-inspired-hub.lovable.app",
      "https://id-preview--e9abca94-10d8-455c-8522-2e35cfc41645.lovable.app",
    ];
    let origin = "https://bbf.edu.sa";
    try {
      const raw = req.headers.get("origin") || req.headers.get("referer") || "";
      const candidate = raw ? new URL(raw).origin : "";
      if (ALLOWED_ORIGINS.includes(candidate)) origin = candidate;
    } catch { /* fall back to default */ }
    const returnBase = `${origin}/payment/result?payment=tabby&course=${encodeURIComponent(String(enrollment.course_id))}`;

    // ---- Business (shipping) address -------------------------------------
    const { data: settingsRows } = await supabase
      .from("site_settings")
      .select("key, value")
      .in("key", ["business_city", "business_address", "business_zip"]);
    const settings = Object.fromEntries((settingsRows ?? []).map((r: any) => [r.key, r.value]));
    const shippingAddress = {
      city: settings.business_city || DEFAULT_BUSINESS_ADDRESS.city,
      address: settings.business_address || DEFAULT_BUSINESS_ADDRESS.address,
      zip: settings.business_zip || DEFAULT_BUSINESS_ADDRESS.zip,
    };

    // ---- Buyer history & order history -----------------------------------
    const buyerName = enrollment.full_name_en || enrollment.full_name_ar || "Student";
    const buyerEmail = enrollment.email || "noemail@example.com";
    // Tabby expects the local KSA format: 5XXXXXXXX
    const normalizePhone = (p: unknown) => {
      let d = String(p ?? "")
        .replace(/[٠-٩]/g, (x) => String("٠١٢٣٤٥٦٧٨٩".indexOf(x)))
        .replace(/\D/g, "");
      if (d.startsWith("00966")) d = d.slice(5);
      else if (d.startsWith("966")) d = d.slice(3);
      if (d.startsWith("0")) d = d.slice(1);
      return d || "500000000";
    };
    const buyerPhone = normalizePhone(enrollment.phone);
    const buyerDob = enrollment.date_of_birth || undefined;

    let previousOrders: any[] = [];
    if (enrollment.user_id) {
      const { data: prev } = await supabase
        .from("enrollment_forms")
        .select("id, course_id, course_title, paid_amount, payment_status, created_at, email, phone, full_name_ar, full_name_en")
        .eq("user_id", enrollment.user_id)
        .neq("id", enrollment.id)
        .order("created_at", { ascending: false })
        .limit(10);
      previousOrders = prev ?? [];
    }


    // Fallback per-order amount: use the price of that order's course when
    // paid_amount is missing, instead of reusing the current order amount.
    const priceByCourse = new Map<string, number>();
    const prevCourseIds = [...new Set(previousOrders.map((o) => o.course_id).filter(Boolean))];
    if (prevCourseIds.length) {
      const { data: prevCourses } = await supabase
        .from("courses")
        .select("id, price")
        .in("id", prevCourseIds);
      for (const c of prevCourses ?? []) {
        const p = parseAmount((c as any).price);
        if (p) priceByCourse.set((c as any).id, p);
      }
    }


    const orderHistory = buildOrderHistory(previousOrders, {
      priceByCourse,
      currentAmount: amount,
      shippingAddress,
      buyerName,
      buyerEmail,
      buyerPhone,
      buyerDob,
      normalizePhone,
    });


    // Registration date: profile creation, else first order date, else this enrollment
    let registeredSince: string | null = null;
    if (enrollment.user_id) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("created_at")
        .eq("user_id", enrollment.user_id)
        .maybeSingle();
      if (profile?.created_at) registeredSince = new Date(profile.created_at).toISOString();
    }
    if (!registeredSince && previousOrders.length) {
      const oldest = previousOrders[previousOrders.length - 1]?.created_at;
      if (oldest) registeredSince = new Date(oldest).toISOString();
    }
    if (!registeredSince) {
      registeredSince = new Date(enrollment.created_at ?? Date.now()).toISOString();
    }

    // Loyalty level = number of successfully placed orders (any payment method)
    const loyaltyLevel = previousOrders.filter((o) => o.payment_status === "paid").length;
    console.log("Tabby buyer_history", JSON.stringify({ registeredSince, loyaltyLevel, order_history_count: orderHistory.length }));

    const attachmentBody = JSON.stringify({
      education_details: {
        institution_name: "Bright Future Building Higher Training Institute",
        course_name: enrollment.course_title || "Training course",
        course_id: enrollment.course_id,
        course_start_date: enrollment.program_start_date || null,
        course_price: amount,
        currency: "SAR",
        student: {
          name_ar: enrollment.full_name_ar || null,
          name_en: enrollment.full_name_en || null,
          national_id: enrollment.national_id || null,
          nationality: enrollment.nationality || null,
          date_of_birth: enrollment.date_of_birth || null,
          education_level: enrollment.education_level || null,
          email: buyerEmail,
          phone: buyerPhone,
        },
        delivery_type: "on_site",
        campus_address: shippingAddress,
      },
    });

    const payload = {
      payment: {
        amount,
        currency: "SAR",
        description: enrollment.course_title || "دورة تدريبية",
        buyer: {
          phone: buyerPhone,
          email: buyerEmail,
          name: buyerName,
          ...(buyerDob ? { dob: buyerDob } : {}),
        },
        order: {
          reference_id: enrollment.id,
          updated_at: new Date().toISOString(),
          tax_amount: "0.00",
          shipping_amount: "0.00",
          discount_amount: "0.00",
          items: [
            {
              reference_id: enrollment.course_id || enrollment.id,
              title: enrollment.course_title || "Course",
              description: enrollment.course_title || "Training course",
              quantity: 1,
              unit_price: amount,
              discount_amount: "0.00",
              category: "Education",
              brand: "Bright Future Building Institute",
              ...(courseImage ? { image_url: courseImage } : {}),
              ...(origin && enrollment.course_id
                ? { product_url: `${origin}/courses/${enrollment.course_id}` }
                : {}),
              is_refundable: false,
            },
          ],
        },
        shipping_address: shippingAddress,
        buyer_history: {
          registered_since: registeredSince,
          loyalty_level: loyaltyLevel,
          wishlist_count: 0,
          is_social_networks_connected: false,
          is_phone_number_verified: true,
          is_email_verified: true,
        },
        order_history: Array.isArray(orderHistory) ? orderHistory : [],
        meta: {
          customer: enrollment.user_id || enrollment.id,
          order_id: enrollment.id,
        },
        attachment: {
          body: attachmentBody,
          content_type: "application/vnd.tabby.v1+json",
        },
      },
      lang,
      merchant_code: MERCHANT_CODE,
      merchant_urls: {
        success: `${returnBase}&status=success`,
        cancel: `${returnBase}&status=cancel`,
        failure: `${returnBase}&status=failure`,
      },
      token: null,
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

    const rejectionReason =
      data?.rejection_reason ??
      data?.rejection_reason_code ??
      data?.configuration?.products?.installments?.rejection_reason ??
      (data?.configuration?.products?.installments?.is_available === false
        ? "not_available"
        : null) ??
      (data?.status === "rejected" ? "not_available" : null);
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

    const paymentId = data?.payment?.id ?? null;
    const sessionId = data?.id ?? null;
    const qrCode =
      data?.configuration?.available_products?.installments?.[0]?.qr_code ?? null;

    if (!paymentId) throw new Error("missing payment reference");
    if (paymentId) {
      const { error: updErr } = await supabase
        .from("enrollment_forms")
        .update({ tabby_payment_id: paymentId, payment_provider: "tabby" })
        .eq("id", enrollment.id);
      if (updErr) throw new Error("payment reference save failed");
    }

    return new Response(JSON.stringify({ web_url: webUrl, payment_id: paymentId, session_id: sessionId, qr_code: qrCode }), {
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
