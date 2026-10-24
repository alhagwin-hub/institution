/** Amounts in SAR minor units. Reject ambiguous/negative amounts instead of guessing. */
export function amountCents(value: unknown): number | null {
  const text = String(value ?? "")
    .replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/٫/g, ".").replace(/٬/g, ",")
    .replace(/[^\d.,-]/g, "").replace(/^\.+|\.+$/g, "")
    .replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const cents = Math.round(Number(text) * 100);
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

export function matchesCharge(expected: unknown, received: unknown, currency: unknown): boolean {
  const cents = Number(expected);
  return Number.isSafeInteger(cents) && cents > 0 && cents === received && currency === "SAR";
}

export function tabbyStatus(status: unknown): string {
  switch (String(status).toUpperCase()) {
    case "CLOSED": case "CAPTURED": return "paid";
    case "REFUNDED": return "refunded";
    case "REJECTED": case "FAILED": return "failed";
    case "EXPIRED": case "CANCELED": case "CANCELLED": return "cancelled";
    default: return "pending";
  }
}

export function settledTotal(rows: { payment_status: string | null; paid_amount: string | null }[]): number {
  return rows.reduce((sum, row) => ["paid", "captured"].includes(row.payment_status ?? "")
    ? sum + (amountCents(row.paid_amount) ?? 0) : sum, 0) / 100;
}