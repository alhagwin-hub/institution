import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { verifyPaymobHmac } from "./hmac.ts";

import { matchesCharge } from "../_shared/paymentRules.ts";

type JsonRecord = Record<string, unknown>;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function safeLog(level: "info" | "warn" | "error", code: string, context: JsonRecord = {}) {
  const allowed = {
    code,
    transaction_id: context.transaction_id ?? null,
    order_id: context.order_id ?? null,
    enrollment_id: context.enrollment_id ?? null,
  };
  console[level]("Paymob webhook", allowed);
}

function isRecord(value: unknown): value is JsonRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function paymentStatus(object: JsonRecord): "paid" | "pending" | "failed" | "refunded" | "voided" {
  if (object.is_refunded === true) return "refunded";
  if (object.is_voided === true) return "voided";
  if (object.pending === true) return "pending";
  if (object.success === true && object.error_occured !== true) return "paid";
  return "failed";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const hmacSecret = Deno.env.get("PAYMOB_HMAC_SECRET") ?? "";
  const serviceUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!hmacSecret || !serviceUrl || !serviceKey) {
    safeLog("error", "configuration_missing");
    return json({ error: "temporarily_unavailable" }, 503);
  }

  let payload: JsonRecord;
  try {
    const raw = await req.text();
    if (raw.length > 1_000_000) return json({ error: "payload_too_large" }, 413);
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return json({ error: "invalid_payload" }, 400);
    payload = parsed;
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  const object = payload.obj;
  if (!isRecord(object)) return json({ error: "invalid_payload" }, 400);

  const transactionId = String(object.id ?? "");
  const order = isRecord(object.order) ? object.order : {};
  const paymobOrderId = String(order.id ?? "");
  // Checkout sends "<enrollment uuid>-<timestamp>" so each attempt has a unique reference.
  const merchantOrderId = String(order.merchant_order_id ?? "");
  const enrollmentId = merchantOrderId.slice(0, 36);
  const receivedHmac = new URL(req.url).searchParams.get("hmac") ?? "";

  if (!(await verifyPaymobHmac(object, receivedHmac, hmacSecret))) {
    safeLog("warn", "invalid_hmac", { transaction_id: transactionId, order_id: paymobOrderId });
    return json({ error: "invalid_signature" }, 401);
  }

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(enrollmentId)) {
    safeLog("warn", "invalid_merchant_reference", { transaction_id: transactionId, order_id: paymobOrderId });
    return json({ error: "unknown_order" }, 422);
  }

  const amountCents = Number(object.amount_cents);
  if (!Number.isSafeInteger(amountCents) || amountCents < 0 || !transactionId || !paymobOrderId) {
    safeLog("warn", "invalid_transaction_fields", { transaction_id: transactionId, order_id: paymobOrderId, enrollment_id: enrollmentId });
    return json({ error: "invalid_transaction" }, 422);
  }

  const supabase = createClient(serviceUrl, serviceKey);
  const { data: existing, error: readError } = await supabase
    .from("enrollment_forms")
    .select("id, paymob_transaction_id, paymob_order_id, expected_amount_cents, payment_status")
    .eq("id", enrollmentId)
    .maybeSingle();

  if (readError) {
    safeLog("error", "order_lookup_failed", { transaction_id: transactionId, order_id: paymobOrderId, enrollment_id: enrollmentId });
    return json({ error: "processing_failed" }, 500);
  }
  if (!existing) {
    safeLog("warn", "order_not_found", { transaction_id: transactionId, order_id: paymobOrderId, enrollment_id: enrollmentId });
    return json({ error: "unknown_order" }, 404);
  }
  if (["paid", "refunded", "voided"].includes(existing.payment_status ?? "") && existing.paymob_transaction_id && existing.paymob_transaction_id !== transactionId) {
    safeLog("warn", "transaction_mismatch", { transaction_id: transactionId, order_id: paymobOrderId, enrollment_id: enrollmentId });
    return json({ error: "transaction_mismatch" }, 409);
  }

  if (!existing.paymob_order_id || existing.paymob_order_id !== paymobOrderId) return json({ error: "order_mismatch" }, 409);
  if (!matchesCharge(existing.expected_amount_cents, amountCents, object.currency)) {
    safeLog("warn", "amount_currency_mismatch", { enrollment_id: enrollmentId });
    return json({ error: "amount_currency_mismatch" }, 422);
  }
  const status = paymentStatus(object);
  if (["refunded", "voided"].includes(existing.payment_status ?? "") && status !== existing.payment_status) return json({ ok: true });
  // An older pending/failure notification must not undo settlement or a refund.
  if (["paid", "refunded", "voided"].includes(existing.payment_status ?? "") && ["pending", "failed"].includes(status)) return json({ ok: true });
  const { error: updateError } = await supabase
    .from("enrollment_forms")
    .update({
      payment_status: status,
      ...(status === "paid" ? { paid_amount: (amountCents / 100).toFixed(2) } : {}),
      payment_provider: "paymob",
      paymob_transaction_id: transactionId,
      paymob_order_id: paymobOrderId,
      webhook_received_at: new Date().toISOString(),
    })
    .eq("id", enrollmentId)
    .eq("paymob_order_id", paymobOrderId)
    .eq("payment_status", existing.payment_status ?? "pending");

  if (updateError) {
    safeLog("error", "order_update_failed", { transaction_id: transactionId, order_id: paymobOrderId, enrollment_id: enrollmentId });
    return json({ error: "processing_failed" }, 500);
  }

  safeLog("info", "processed", { transaction_id: transactionId, order_id: paymobOrderId, enrollment_id: enrollmentId });
  return json({ ok: true });
});