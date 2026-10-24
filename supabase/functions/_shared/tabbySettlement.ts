import { amountCents, matchesCharge, tabbyStatus } from "./paymentRules.ts";
import { captureTabbyPayment } from "./tabbyCapture.ts";

/** Only provider-retrieved payments bound to a stored order can settle an enrollment. */
export async function settleTabbyPayment(db: any, payment: any, paymentId: string, secret: string) {
  const reference = payment?.order?.reference_id;
  const { data: row, error } = await db.from("enrollment_forms")
    .select("id, tabby_payment_id, expected_amount_cents, payment_status")
    .eq("id", reference ?? "").maybeSingle();
  if (error || !row || row.tabby_payment_id !== paymentId || payment?.id !== paymentId) {
    throw new Error("payment reference mismatch");
  }
  const cents = amountCents(payment?.amount);
  if (!matchesCharge(row.expected_amount_cents, cents, payment?.currency)) {
    throw new Error("payment amount/currency requires review");
  }
  let status = String(payment.status ?? "UNKNOWN").toUpperCase();
  let captured = status === "CLOSED" || status === "CAPTURED";
  if (status === "AUTHORIZED") {
    const capture = await captureTabbyPayment(paymentId, (Number(cents) / 100).toFixed(2), secret);
    captured = capture.ok;
    if (capture.ok) status = "CLOSED";
  }
  const paymentStatus = tabbyStatus(status);
  const retainSettlement = row.payment_status === "refunded" ||
    (row.payment_status === "paid" && ["pending", "failed", "cancelled"].includes(paymentStatus));
  if (!retainSettlement) {
    const { error: updateError } = await db.from("enrollment_forms").update({
      payment_status: paymentStatus,
      payment_provider: "tabby",
      webhook_received_at: new Date().toISOString(),
      ...(paymentStatus === "paid" ? { paid_amount: (Number(cents) / 100).toFixed(2) } : {}),
    }).eq("id", row.id).eq("tabby_payment_id", paymentId).eq("payment_status", row.payment_status ?? "pending");
    if (updateError) throw new Error("payment update failed");
  }
  return { payment_id: paymentId, enrollment_id: row.id, payment_status: retainSettlement ? row.payment_status : paymentStatus,
    tabby_status: status, captured, amount: payment.amount, rejection_reason: payment.rejection_reason ?? null };
}