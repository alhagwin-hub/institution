const TABBY_PAYMENTS_API = "https://api.tabby.ai/api/v2/payments";

/**
 * Captures an authorized Tabby payment. Tabby only settles funds after capture,
 * so this must run as soon as a payment reaches AUTHORIZED.
 */
export async function captureTabbyPayment(
  paymentId: string,
  amount: string,
  secretKey: string,
): Promise<{ ok: boolean; status?: string; details?: unknown }> {
  if (!paymentId || !amount || !secretKey) return { ok: false, details: "missing capture inputs" };

  const res = await fetch(
    `${TABBY_PAYMENTS_API}/${encodeURIComponent(paymentId)}/captures`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ amount: String(amount) }),
    },
  );

  const raw = await res.text();
  let data: any;
  try { data = JSON.parse(raw); } catch { data = { raw }; }

  if (!res.ok) {
    console.error("Tabby capture failed", paymentId, res.status, raw);
    return { ok: false, details: data };
  }

  console.log("Tabby capture succeeded", paymentId, data?.status);
  return { ok: true, status: String(data?.status ?? "CLOSED"), details: data };
}
