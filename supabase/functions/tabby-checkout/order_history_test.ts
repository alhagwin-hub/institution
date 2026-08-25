import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { buildOrderHistory, orderAmount, parseAmount } from "./orderHistory.ts";

const ctx = (priceByCourse = new Map<string, number>(), currentAmount = "999.00") => ({
  priceByCourse,
  currentAmount,
  shippingAddress: { city: "Riyadh", address: "X", zip: "12211" },
  buyerName: "Buyer",
  buyerEmail: "b@example.com",
  buyerPhone: "500000000",
  normalizePhone: (v: unknown) => String(v ?? ""),
});

Deno.test("parseAmount handles Arabic digits and currency text", () => {
  assertEquals(parseAmount("١٢٥٠"), 1250);
  assertEquals(parseAmount("1,250.50 SAR"), 1250.5);
  assertEquals(parseAmount("0"), null);
  assertEquals(parseAmount(null), null);
});

Deno.test("orderAmount falls back paid_amount -> course price -> current amount", () => {
  const prices = new Map([["c1", 700]]);
  assertEquals(orderAmount({ paid_amount: "300", course_id: "c1" }, prices, "999.00"), "300.00");
  assertEquals(orderAmount({ course_id: "c1" }, prices, "999.00"), "700.00");
  assertEquals(orderAmount({ course_id: "zzz" }, prices, "999.00"), "999.00");
});

Deno.test("every order in the array gets its own amount, not just the first", () => {
  const prices = new Map([["c2", 450], ["c3", 1200]]);
  const orders = [
    { id: "1", course_id: "c1", paid_amount: "300", payment_status: "paid", created_at: "2026-01-01" },
    { id: "2", course_id: "c2", payment_status: "pending", created_at: "2026-02-01" },
    { id: "3", course_id: "c3", paid_amount: "١٥٠٠", payment_status: "paid", created_at: "2026-03-01" },
    { id: "4", course_id: null, payment_status: "failed", created_at: "2026-04-01" },
  ];
  const history = buildOrderHistory(orders, ctx(prices));
  assertEquals(history.map((h) => h.amount), ["300.00", "450.00", "1500.00", "999.00"]);
  // item unit_price must mirror the same per-order amount
  assertEquals(history.map((h) => h.items[0].unit_price), ["300.00", "450.00", "1500.00", "999.00"]);
  assertEquals(history.map((h) => h.status), ["complete", "processing", "complete", "canceled"]);
});

Deno.test("amounts are not duplicated from the first order", () => {
  const orders = [
    { id: "1", paid_amount: "100", created_at: "2026-01-01" },
    { id: "2", paid_amount: "200", created_at: "2026-01-02" },
    { id: "3", paid_amount: "300", created_at: "2026-01-03" },
  ];
  const amounts = buildOrderHistory(orders, ctx()).map((h) => h.amount);
  assertEquals(new Set(amounts).size, 3);
  assertEquals(amounts, ["100.00", "200.00", "300.00"]);
});

Deno.test("empty history yields an empty array", () => {
  assertEquals(buildOrderHistory([], ctx()), []);
});
