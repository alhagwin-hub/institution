import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { captureTabbyPayment } from "../_shared/tabbyCapture.ts";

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

    let status: string = String(data?.status ?? "UNKNOWN").toUpperCase();
    const enrollmentId: string | undefined = data?.order?.reference_id;
    const paidAmount: string | null = data?.amount ? String(data.amount) : null;

    // Tabby only settles money after an explicit capture of an AUTHORIZED payment.
    let captured = false;
    if (status === "AUTHORIZED" && paidAmount) {
      const cap = await captureTabbyPayment(paymentId, paidAmount, SECRET_KEY);
      captured = cap.ok;
      if (cap.ok) status = "CLOSED";
    } else if (status === "CLOSED") {
      captured = true;
    }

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
      const update: Record<string, unknown> = {
        payment_status: paymentStatus,
        tabby_payment_id: paymentId,
      };
      if (paymentStatus === "paid" && paidAmount) update.paid_amount = paidAmount;
      await supabase.from("enrollment_forms").update(update).eq("id", enrollmentId);
    }

    return json({
      payment_id: paymentId,
      tabby_status: status,
      payment_status: paymentStatus,
      captured,
      rejection_reason: data?.rejection_reason ?? null,
      amount: data?.amount ?? null,
      enrollment_id: enrollmentId ?? null,
    });
  } catch (e) {
    console.error("tabby-verify error", e);
    return json({ error: "Unexpected error" }, 500);
  }
});
