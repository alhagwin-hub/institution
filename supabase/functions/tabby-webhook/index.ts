import { createClient } from "npm:@supabase/supabase-js@2";
import { captureTabbyPayment } from "../_shared/tabbyCapture.ts";

const TABBY_PAYMENTS_API = "https://api.tabby.ai/api/v2/payments";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-tabby-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const WEBHOOK_SECRET = Deno.env.get("TABBY_WEBHOOK_SECRET") ?? "";
    if (!WEBHOOK_SECRET) {
      console.error("TABBY_WEBHOOK_SECRET is not configured");
      return new Response(JSON.stringify({ error: "webhook not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const signature = req.headers.get("x-tabby-signature") ?? "";
    if (signature !== WEBHOOK_SECRET) {
      console.warn("Invalid webhook signature");
      return new Response(JSON.stringify({ error: "invalid signature" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    console.log("Tabby webhook received:", JSON.stringify(body));

    let referenceId: string | undefined =
      body?.order?.reference_id ?? body?.payment?.order?.reference_id;
    let status: string = String(body?.status ?? "").toLowerCase();
    let amount: string | undefined = body?.amount ?? body?.payment?.amount;
    const paymentId: string | undefined = body?.id ?? body?.payment?.id;

    const SECRET_KEY = Deno.env.get("TABBY_SECRET_KEY") ?? "";

    // Never trust the webhook body: retrieve the payment from Tabby to verify the real status.
    if (paymentId && SECRET_KEY) {
      const res = await fetch(`${TABBY_PAYMENTS_API}/${encodeURIComponent(paymentId)}`, {
        headers: { Authorization: `Bearer ${SECRET_KEY}` },
      });
      const raw = await res.text();
      let payment: any;
      try { payment = JSON.parse(raw); } catch { payment = null; }
      if (res.ok && payment) {
        console.log("Retrieved Tabby payment", paymentId, payment?.status);
        status = String(payment?.status ?? status).toLowerCase();
        amount = payment?.amount ?? amount;
        referenceId = payment?.order?.reference_id ?? referenceId;
      } else {
        console.error("Retrieve payment failed", paymentId, res.status, raw);
      }
    }

    // Capture as soon as Tabby authorizes the payment — otherwise funds are never settled.
    if (status === "authorized" && paymentId && amount) {
      const cap = await captureTabbyPayment(paymentId, String(amount), SECRET_KEY);
      if (cap.ok) status = "closed";
    }

    if (!referenceId) {
      return new Response(JSON.stringify({ ok: true, note: "no reference_id" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let paymentStatus: "paid" | "failed" | "pending" = "pending";
    if (["authorized", "closed", "captured"].includes(status)) paymentStatus = "paid";
    else if (["rejected", "expired", "canceled", "cancelled", "failed"].includes(status))
      paymentStatus = "failed";

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const update: Record<string, unknown> = {
      payment_status: paymentStatus,
      webhook_received_at: new Date().toISOString(),
    };
    if (amount) update.paid_amount = String(amount);
    if (paymentId) update.tabby_payment_id = paymentId;

    const { error } = await supabase
      .from("enrollment_forms")
      .update(update)
      .eq("id", referenceId);

    if (error) {
      console.error("Update failed:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true, status: paymentStatus }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Webhook error", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
