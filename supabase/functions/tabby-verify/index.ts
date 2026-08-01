import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const TABBY_PAYMENTS_API = "https://api.tabby.ai/api/v2/payments";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const SECRET_KEY = Deno.env.get("TABBY_SECRET_KEY") ?? "";
    if (!SECRET_KEY) return json({ error: "Tabby credentials not configured" }, 500);

    const body = await req.json().catch(() => ({}));
    const paymentId: string | undefined = body?.payment_id;
    if (!paymentId || typeof paymentId !== "string" || paymentId.length > 100) {
      return json({ error: "payment_id is required" }, 400);
    }

    const res = await fetch(`${TABBY_PAYMENTS_API}/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `Bearer ${SECRET_KEY}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error("Tabby retrieve payment failed", res.status, JSON.stringify(data));
      return json({ error: "Unable to verify payment", details: data }, 502);
    }

    const status: string = String(data?.status ?? "UNKNOWN").toUpperCase();
    const enrollmentId: string | undefined = data?.order?.reference_id;

    // Map Tabby payment status → internal payment status
    const paymentStatus =
      status === "AUTHORIZED" || status === "CLOSED"
        ? "paid"
        : status === "REJECTED"
        ? "failed"
        : status === "EXPIRED"
        ? "cancelled"
        : "pending";

    if (enrollmentId) {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );
      await supabase
        .from("enrollment_forms")
        .update({ payment_status: paymentStatus, tabby_payment_id: paymentId })
        .eq("id", enrollmentId);
    }

    return json({
      payment_id: paymentId,
      tabby_status: status,
      payment_status: paymentStatus,
      rejection_reason: data?.rejection_reason ?? null,
      amount: data?.amount ?? null,
      enrollment_id: enrollmentId ?? null,
    });
  } catch (e) {
    console.error("tabby-verify error", e);
    return json({ error: "Unexpected error" }, 500);
  }
});
