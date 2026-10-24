import { describe, expect, it } from "vitest";
import { amountCents, matchesCharge, tabbyStatus, settledTotal } from "../../supabase/functions/_shared/paymentRules";

describe("financial validation", () => {
  it("charges 2496 SAR as 249600 minor units, not 96", () => {
    expect(amountCents("2496ر.س")).toBe(249600);
    expect(matchesCharge(249600, 9600, "SAR")).toBe(false);
  });
  it("supports Arabic and Persian prices and decimal separators", () => {
    expect(amountCents("١٬٧٢٥ ر.س")).toBe(172500);
    expect(amountCents("۲۸۳۳٫۵۰ ر.س")).toBe(283350);
  });
  it("rejects invalid, negative and over-precision prices", () => {
    for (const input of ["-96", "", "0", "1.2.3", "1.234"]) expect(amountCents(input)).toBeNull();
  });
  it("requires the expected SAR amount", () => {
    expect(matchesCharge(249600, 249600, "SAR")).toBe(true);
    expect(matchesCharge(249600, 249600, "USD")).toBe(false);
    expect(matchesCharge(null, 249600, "SAR")).toBe(false);
  });
  it("does not treat authorization as settled money", () => {
    expect(tabbyStatus("AUTHORIZED")).toBe("pending");
    expect(tabbyStatus("CLOSED")).toBe("paid");
    expect(tabbyStatus("REFUNDED")).toBe("refunded");
  });
  it("totals settled receipts only", () => {
    expect(settledTotal([
      {payment_status:"paid",paid_amount:"١٬٧٢٥ ر.س"},
      {payment_status:"captured",paid_amount:"96"},
      {payment_status:"pending",paid_amount:"2496"},
      {payment_status:"failed",paid_amount:"2496"},
      {payment_status:"refunded",paid_amount:"96"},
    ])).toBe(1821);
  });
});