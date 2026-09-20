import { createClient } from "npm:@supabase/supabase-js@2";
import { requireAdmin } from "../_shared/auth.ts";
import { captureTabbyPayment } from "../_shared/tabbyCapture.ts";

const TABBY_PAYMENTS_API = "https://api.tabby.ai/api/v2/payments";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

/**
 * Corner-case handler: some payments are authorized by Tabby but the customer
 * never returns to the site and the webhook may be missed. This scans recent
 * non-paid enrollments that have a Tabby payment id, re-checks their real
 * status and captures anything left AUTHORIZED.
 */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const auth = await requireAdmin(req);
  if (!auth.user) return auth.error;

  const SECRET_KEY = Deno.env.get("TABBY_SECRET_KEY") ?? "";
  if (!SECRET_KEY) return json({ error: "Tabby credentials not configured" }, 500);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: rows, error } = await supabase
    .from("enrollment_forms")
    .select("id, tabby_payment_id, payment_status")
    .not("tabby_payment_id", "is", null)
    .neq("payment_status", "paid")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return json({ error: error.message }, 500);

  const results: unknown[] = [];

  for (const row of rows ?? []) {
    const paymentId = String(row.tabby_payment_id);
    const res = await fetch(`${TABBY_PAYMENTS_API}/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `Bearer ${SECRET_KEY}` },
    });
    const payment = await res.json().catch(() => null);
    if (!res.ok || !payment) {
      results.push({ id: row.id, error: `retrieve failed (${res.status})` });
      continue;
    }

    let status = String(payment?.status ?? "UNKNOWN").toUpperCase();
    const amount = payment?.amount ? String(payment.amount) : null;
    let captured = false;

    if (status === "AUTHORIZED" && amount) {
      const cap = await captureTabbyPayment(paymentId, amount, SECRET_KEY);
      captured = cap.ok;
      if (cap.ok) status = "CLOSED";
    } else if (status === "CLOSED") {
      captured = true;
    }

    const paymentStatus =
      status === "AUTHORIZED" || status === "CLOSED"
        ? "paid"
        : status === "REJECTED"
        ? "failed"
        : status === "EXPIRED"
        ? "cancelled"
        : "pending";

    if (paymentStatus !== row.payment_status) {
      const update: Record<string, unknown> = { payment_status: paymentStatus };
      if (paymentStatus === "paid" && amount) update.paid_amount = amount;
      await supabase.from("enrollment_forms").update(update).eq("id", row.id);
    }

    results.push({ id: row.id, tabby_status: status, payment_status: paymentStatus, captured });
  }

  return json({ ok: true, checked: results.length, results });
});
