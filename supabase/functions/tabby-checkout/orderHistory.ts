// Pure helpers for building Tabby `order_history` entries.
// Extracted so each order's amount can be unit-tested independently.

export const TABBY_ORDER_STATUS: Record<string, string> = {
  paid: "complete",
  pending: "processing",
  failed: "canceled",
  cancelled: "canceled",
  refunded: "refunded",
  unknown: "unknown",
};

/** Parses an amount that may contain Arabic/Persian digits or currency text. */
export function parseAmount(v: unknown): number | null {
  const raw = String(v ?? "")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  const n = parseFloat(raw.replace(/[^\d.]/g, ""));
  return isNaN(n) || n <= 0 ? null : n;
}

/**
 * Resolves the amount for a single historical order:
 * 1. its own paid_amount, 2. the price of its course, 3. the current order amount.
 */
export function orderAmount(
  o: Record<string, any>,
  priceByCourse: Map<string, number>,
  currentAmount: string,
): string {
  const paid = parseAmount(o.paid_amount);
  if (paid) return paid.toFixed(2);
  const coursePrice = o.course_id ? priceByCourse.get(o.course_id) : undefined;
  if (coursePrice) return coursePrice.toFixed(2);
  return currentAmount;
}

export interface OrderHistoryContext {
  priceByCourse: Map<string, number>;
  currentAmount: string;
  shippingAddress: unknown;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  buyerDob?: string;
  normalizePhone: (v: unknown) => string;
}

export function buildOrderHistory(
  previousOrders: Record<string, any>[],
  ctx: OrderHistoryContext,
) {
  return previousOrders.map((o) => {
    const orderAmt = orderAmount(o, ctx.priceByCourse, ctx.currentAmount);
    return {
      purchased_at: new Date(o.created_at ?? Date.now()).toISOString(),
      amount: orderAmt,
      status: TABBY_ORDER_STATUS[String(o.payment_status ?? "unknown")] ?? "unknown",
      payment_method: "card",
      buyer: {
        name: o.full_name_en || o.full_name_ar || ctx.buyerName,
        email: o.email || ctx.buyerEmail,
        phone: ctx.normalizePhone(o.phone) || ctx.buyerPhone,
        ...(ctx.buyerDob ? { dob: ctx.buyerDob } : {}),
      },
      shipping_address: ctx.shippingAddress,
      items: [
        {
          reference_id: o.course_id || o.id,
          title: o.course_title || "Training course",
          description: o.course_title || "Training course",
          quantity: 1,
          unit_price: orderAmt,
          category: "Education",
          is_refundable: false,
        },
      ],
    };
  });
}
